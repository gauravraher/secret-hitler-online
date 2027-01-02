// A server and its players for the tests that play over real sockets.
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach } from 'vitest';
import { WebSocket } from 'ws';
import { createApp } from '../server/app.ts';
import type { AppOptions } from '../server/app.ts';
import type { Action, GameView } from '../src/engine/index.ts';
import type { ClientMessage, RoomState, ServerMessage } from '../src/protocol.ts';

export const OPTIONS: AppOptions = {
  distDir: '/nonexistent',
  limits: { botDelayMs: [1, 5] },
  backupSecret: 'test secret',
};

export let app: ReturnType<typeof createApp>;
export let base: string;
let clients: Client[] = [];

export class Client {
  readonly messages: ServerMessage[] = [];
  readonly ws: WebSocket;
  #wake: () => void = () => {};

  constructor(url: string, origin?: string) {
    this.ws = new WebSocket(url, origin ? { origin } : {});
    this.ws.on('message', (data) => {
      this.messages.push(JSON.parse(data.toString()));
      this.#wake();
    });
  }

  send(message: ClientMessage | object): void {
    this.ws.send(JSON.stringify(message));
  }

  async until<T>(find: (messages: ServerMessage[]) => T | undefined, ms = 2000): Promise<T> {
    const deadline = Date.now() + ms;
    for (;;) {
      const found = find(this.messages);
      if (found !== undefined) return found;
      if (Date.now() > deadline) {
        throw new Error(`Timed out. Last: ${JSON.stringify(this.messages.at(-1))}`);
      }
      await new Promise<void>((resolve) => {
        this.#wake = resolve;
        setTimeout(resolve, 50);
      });
    }
  }

  get room(): RoomState | undefined {
    const last = this.messages.findLast((m) => m.type === 'state');
    return last?.type === 'state' ? last.room : undefined;
  }

  roomWhere(check: (room: RoomState) => boolean): Promise<RoomState> {
    return this.until(() => (this.room && check(this.room) ? this.room : undefined));
  }

  error(code: string): Promise<ServerMessage> {
    return this.until((all) => all.find((m) => m.type === 'error' && m.code === code));
  }

  joined(): Promise<{ code: string; token: string; playerId: string }> {
    return this.until((all) => all.find((m) => m.type === 'joined'));
  }
}

export async function connect(): Promise<Client> {
  const client = new Client(base);
  clients.push(client);
  await once(client.ws, 'open');
  return client;
}

export async function lobby(count: number): Promise<{ code: string; players: Client[] }> {
  const host = await connect();
  host.send({ type: 'create', name: 'Player 1' });
  const { code } = await host.joined();
  const players = [host];
  for (let i = 2; i <= count; i++) {
    const guest = await connect();
    guest.send({ type: 'join', code, name: `Player ${i}` });
    await guest.joined();
    players.push(guest);
  }
  await host.roomWhere((r) => r.members.length === count);
  return { code, players };
}

export async function startServer(options: AppOptions = OPTIONS): Promise<void> {
  app = createApp(options);
  app.server.listen(0);
  await once(app.server, 'listening');
  base = `ws://localhost:${(app.server.address() as AddressInfo).port}/ws`;
}

/** Stop the server, losing everything in its memory, and start another. */
export async function restart(options: AppOptions = OPTIONS): Promise<void> {
  for (const c of clients) c.ws.terminate();
  app.close();
  await startServer(options);
}

beforeEach(() => startServer());

afterEach(() => {
  for (const c of clients) c.ws.terminate();
  clients = [];
  app.close();
});

/** A legal move for this player, or null when there is nothing to do. */
export function anyMove(view: GameView): Action | null {
  const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)]!;
  if (!view.waitingOn.includes(view.viewerId!) || view.legalActions.length === 0) return null;
  const legal = pick(view.legalActions);
  switch (legal.type) {
    case 'vote':
      return { type: 'vote', ja: Math.random() < 0.7 };
    case 'presidentDiscard':
    case 'chancellorDiscard':
      return { type: legal.type, index: Math.floor(Math.random() * legal.handSize) };
    case 'answerVeto':
      return { type: 'answerVeto', accept: Math.random() < 0.5 };
    case 'proposeVeto':
    case 'acknowledge':
      return { type: legal.type };
    default:
      return { type: legal.type, targetId: pick(legal.targetIds) };
  }
}

export async function withBots(bots: number): Promise<{ code: string; host: Client }> {
  const { code, players } = await lobby(1);
  const host = players[0]!;
  for (let i = 0; i < bots; i++) host.send({ type: 'addBot' });
  await host.roomWhere((r) => r.members.length === bots + 1);
  return { code, host };
}
