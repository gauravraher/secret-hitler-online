import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { WebSocket } from 'ws';
import { createApp } from '../server/app.ts';
import type { ClientMessage, RoomState, ServerMessage } from '../src/protocol.ts';

let app: ReturnType<typeof createApp>;
let base: string;
let clients: Client[] = [];

class Client {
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

  async until<T>(find: (messages: ServerMessage[]) => T | undefined): Promise<T> {
    const deadline = Date.now() + 2000;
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

async function connect(): Promise<Client> {
  const client = new Client(base);
  clients.push(client);
  await once(client.ws, 'open');
  return client;
}

async function lobby(count: number): Promise<{ code: string; players: Client[] }> {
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

beforeEach(async () => {
  app = createApp({ distDir: '/nonexistent' });
  app.server.listen(0);
  await once(app.server, 'listening');
  base = `ws://localhost:${(app.server.address() as AddressInfo).port}/ws`;
});

afterEach(() => {
  for (const c of clients) c.ws.terminate();
  clients = [];
  app.close();
});

test('everyone in the lobby sees each player join', async () => {
  const { code, players } = await lobby(3);
  expect(code).toMatch(/^[A-Z]{5}$/);
  for (const p of players) {
    const room = await p.roomWhere((r) => r.members.length === 3);
    expect(room.members.map((m) => m.name)).toEqual(['Player 1', 'Player 2', 'Player 3']);
    expect(room.members.map((m) => m.isHost)).toEqual([true, false, false]);
  }
});

test('codes can be typed in lower case with spaces', async () => {
  const { code } = await lobby(1);
  const guest = await connect();
  guest.send({ type: 'join', code: ` ${code.toLowerCase()} `, name: 'Ada' });
  expect((await guest.joined()).code).toBe(code);
});

test('refuses wrong codes, taken names, blank names and an eleventh player', async () => {
  const { code } = await lobby(10);
  const guest = await connect();
  guest.send({ type: 'join', code: 'ZZZZ', name: 'Ada' });
  await guest.error('noRoom');
  guest.send({ type: 'join', code, name: '  \u200b ' });
  await guest.error('badName');
  guest.send({ type: 'join', code, name: 'Ada' });
  await guest.error('roomFull');

  const small = await lobby(1);
  guest.send({ type: 'join', code: small.code, name: 'PLAYER 1' });
  await guest.error('nameTaken');
});

test('only the host can start, and only with five players', async () => {
  const { players } = await lobby(4);
  players[1]!.send({ type: 'start' });
  await players[1]!.error('notHost');
  players[0]!.send({ type: 'start' });
  await players[0]!.error('notEnoughPlayers');
});

test('a removed player loses the seat and cannot take it back', async () => {
  const { code, players } = await lobby(2);
  const { token, playerId } = await players[1]!.joined();
  players[0]!.send({ type: 'kick', playerId });
  await players[1]!.until((all) => all.find((m) => m.type === 'removed'));
  await players[0]!.roomWhere((r) => r.members.length === 1);
  const again = await connect();
  again.send({ type: 'resume', code, token });
  await again.error('sessionExpired');
});

test('the next player becomes host when the host leaves', async () => {
  const { players } = await lobby(2);
  players[0]!.send({ type: 'leave' });
  const room = await players[1]!.roomWhere((r) => r.members.length === 1);
  expect(room.members[0]).toMatchObject({ name: 'Player 2', isHost: true });
});

test('bad messages get an error and do not break the connection', async () => {
  const client = await connect();
  for (const bad of ['{', 'null', '7', '{"type":"nope"}', '{"type":"join","code":{},"name":[]}']) {
    client.ws.send(bad);
  }
  await client.until((all) => (all.filter((m) => m.type === 'error').length === 5 ? true : undefined));
  client.send({ type: 'create', name: 'Ada' });
  await client.joined();
});

test('refuses connections from other websites', async () => {
  const other = new Client(base, 'https://example.com');
  const [error] = await once(other.ws, 'error');
  expect(String(error)).toContain('403');
});

test('a player who drops out mid-game returns to the same seat with the same secrets', async () => {
  const { code, players } = await lobby(5);
  players[0]!.send({ type: 'start' });
  const before = await players[2]!.roomWhere((r) => r.game !== null);
  const { token } = await players[2]!.joined();
  players[2]!.ws.terminate();
  await players[0]!.roomWhere((r) => !r.members[2]!.connected);

  const back = await connect();
  back.send({ type: 'resume', code, token });
  const after = await back.roomWhere((r) => r.members[2]!.connected);
  expect(after.you).toBe(before.you);
  expect(after.game).toEqual(before.game);

  const late = await connect();
  late.send({ type: 'join', code, name: 'Late' });
  await late.error('gameInProgress');
});

test('opening the seat elsewhere moves it there', async () => {
  const { code, players } = await lobby(2);
  const { token } = await players[1]!.joined();
  const second = await connect();
  second.send({ type: 'resume', code, token });
  await second.roomWhere((r) => r.members.length === 2);
  await players[1]!.until((all) => all.find((m) => m.type === 'removed'));
  players[1]!.ws.close();
  await once(players[1]!.ws, 'close');
  players[0]!.send({ type: 'ping' });
  await players[0]!.until((all) => all.find((m) => m.type === 'pong'));
  expect(players[0]!.room!.members[1]!.connected).toBe(true);
});

test('the host can give an absent player their seat back on a new device', async () => {
  const { code, players } = await lobby(5);
  players[0]!.send({ type: 'start' });
  const before = await players[2]!.roomWhere((r) => r.game !== null);
  const { token } = await players[2]!.joined();
  players[2]!.ws.terminate();
  await players[0]!.roomWhere((r) => !r.members[2]!.connected);

  const phone = await connect();
  phone.send({ type: 'join', code, name: 'Anything' });
  const offer = await phone.until((all) => all.find((m) => m.type === 'openSeats'));
  expect(offer.seats).toEqual([{ id: before.you, name: 'Player 3' }]);
  phone.send({ type: 'askSeat', code, playerId: before.you });
  const { seatRequests } = await players[0]!.roomWhere((r) => r.seatRequests.length === 1);
  expect(players[1]!.room!.seatRequests).toEqual([]);
  expect(phone.room).toBeUndefined();

  players[1]!.send({ type: 'answerSeat', requestId: seatRequests[0]!.id, accept: true });
  await players[1]!.error('notHost');
  players[0]!.send({ type: 'answerSeat', requestId: seatRequests[0]!.id, accept: true });
  const after = await phone.roomWhere((r) => r.members[2]!.connected);
  expect(after.you).toBe(before.you);
  expect(after.game).toEqual(before.game);
  await players[0]!.roomWhere((r) => r.seatRequests.length === 0);

  const old = await connect();
  old.send({ type: 'resume', code, token });
  await old.error('sessionExpired');
});

test('nobody can ask for the seat of a connected player', async () => {
  const { code, players } = await lobby(5);
  players[0]!.send({ type: 'start' });
  const room = await players[0]!.roomWhere((r) => r.game !== null);
  const stranger = await connect();
  stranger.send({ type: 'askSeat', code, playerId: room.members[1]!.id });
  await stranger.error('notAllowed');
});
