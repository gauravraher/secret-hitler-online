import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { WebSocket } from 'ws';
import { createApp } from '../server/app.ts';
import type { AppOptions } from '../server/app.ts';
import type { Action, GameView } from '../src/engine/index.ts';
import type { ClientMessage, RoomState, ServerMessage } from '../src/protocol.ts';

const OPTIONS: AppOptions = {
  distDir: '/nonexistent',
  limits: { botDelayMs: [1, 5] },
  backupSecret: 'test secret',
};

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

async function startServer(options: AppOptions = OPTIONS): Promise<void> {
  app = createApp(options);
  app.server.listen(0);
  await once(app.server, 'listening');
  base = `ws://localhost:${(app.server.address() as AddressInfo).port}/ws`;
}

/** Stop the server, losing everything in its memory, and start another. */
async function restart(options: AppOptions = OPTIONS): Promise<void> {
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

test('everyone in the lobby sees each player join', async () => {
  const { code, players } = await lobby(3);
  expect(code).toMatch(/^[A-Z]{5}$/);
  for (const p of players) {
    const room = await p.roomWhere((r) => r.members.length === 3);
    expect(room.members.map((m) => m.name)).toEqual(['Player 1', 'Player 2', 'Player 3']);
    expect(room.members.map((m) => m.isHost)).toEqual([true, false, false]);
  }
});

test('a chosen portrait is kept unless someone already has it', async () => {
  const host = await connect();
  host.send({ type: 'create', name: 'Ada', face: 4 });
  const { code } = await host.joined();
  for (const [name, face] of [['Ben', 4], ['Cy', 7], ['Di', 99]] as const) {
    const guest = await connect();
    guest.send({ type: 'join', code, name, face });
    await guest.joined();
  }
  const room = await host.roomWhere((r) => r.members.length === 4);
  expect(room.members.map((m) => m.face)).toEqual([4, 0, 7, 1]);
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
  expect(offer.seats).toEqual([{ id: before.you, name: 'Player 3', face: 2 }]);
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

/** A legal move for this player, or null when there is nothing to do. */
function anyMove(view: GameView): Action | null {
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

test.each([5, 6, 7, 8, 9, 10])(
  'plays a whole game with %i players, and nobody is sent a secret',
  async (count) => {
    const { players } = await lobby(count);
    // The test plays faster than people do, so stay below the message limit.
    const play = (p: Client) => {
      const game = p.room?.game;
      const move = game && anyMove(game);
      if (move) p.send({ type: 'action', step: game.step, action: move });
    };
    players[0]!.send({ type: 'start' });
    await Promise.all(players.map((p) => p.roomWhere((r) => r.game !== null)));

    for (let turn = 0; turn < 400; turn++) {
      const game = players[0]!.room!.game!;
      if (game.phase === 'gameOver') break;
      const actors = players.filter((p) => game.waitingOn.includes(p.room!.you));
      for (const p of actors) play(p);
      await Promise.all(players.map((p) => p.roomWhere((r) => r.game!.step > game.step)));
      await new Promise((resolve) => setTimeout(resolve, 60));
    }

    for (const p of players) {
      expect(p.room!.game!.phase).toBe('gameOver');
      for (const m of p.messages) {
        if (m.type !== 'state' || !m.room.game || m.room.game.phase === 'gameOver') continue;
        const { game } = m.room;
        const me = game.players.find((q) => q.id === m.room.you)!;
        const known = game.players.filter((q) => q.role && q.id !== me.id);
        const mayKnow = me.role === 'fascist' || (me.role === 'hitler' && count <= 6);
        if (!mayKnow) expect(known).toEqual([]);
        expect(JSON.stringify(game)).not.toMatch(/drawPile|discardPile|"hand"|visibleTo|"rng"/);
      }
      expect(p.messages.filter((m) => m.type === 'error')).toEqual([]);
    }
  },
  60_000,
);

async function withBots(bots: number): Promise<{ code: string; host: Client }> {
  const { code, players } = await lobby(1);
  const host = players[0]!;
  for (let i = 0; i < bots; i++) host.send({ type: 'addBot' });
  await host.roomWhere((r) => r.members.length === bots + 1);
  return { code, host };
}

test.each([4, 9])('one person can play a whole game with %i computer players', async (bots) => {
  const { host } = await withBots(bots);
  expect(new Set(host.room!.members.map((m) => m.name)).size).toBe(bots + 1);
  expect(new Set(host.room!.members.map((m) => m.face)).size).toBe(bots + 1);
  host.send({ type: 'start' });
  const deadline = Date.now() + 25_000;
  let sentFor = -1;
  while (host.room?.game?.phase !== 'gameOver' && Date.now() < deadline) {
    const game = host.room?.game;
    const move = game && game.step !== sentFor ? anyMove(game) : null;
    if (move && game) {
      sentFor = game.step;
      host.send({ type: 'action', step: game.step, action: move });
      // Stay below the message limit, which adding the computer players has partly used up.
      await new Promise((resolve) => setTimeout(resolve, 210));
    }
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  expect(host.messages.filter((m) => m.type === 'error')).toEqual([]);
  expect(host.room?.game?.phase).toBe('gameOver');
  host.send({ type: 'backToLobby' });
  await host.roomWhere((r) => r.game === null && r.members.length === bots + 1);
}, 30_000);

test('computer players wait while nobody is connected, then carry on', async () => {
  const { code, host } = await withBots(5);
  const { token } = await host.joined();
  host.send({ type: 'start' });
  await host.roomWhere((r) => r.game !== null);
  host.ws.terminate();
  await new Promise((resolve) => setTimeout(resolve, 100));
  const back = await connect();
  back.send({ type: 'resume', code, token });
  const { game } = await back.roomWhere((r) => r.game !== null);
  if (!game!.waitingOn.includes(back.room!.you)) {
    await back.until(() => (back.room!.game!.step > game!.step ? true : undefined));
  }
});

test('only the host adds computer players, and a person takes a seat from one', async () => {
  const { code, host } = await withBots(8);
  const guest = await connect();
  guest.send({ type: 'join', code, name: 'Guest' });
  await guest.joined();
  guest.send({ type: 'addBot' });
  await guest.error('notHost');
  host.send({ type: 'addBot' });
  await host.error('roomFull');
  const second = await connect();
  second.send({ type: 'join', code, name: 'Second' });
  const room = await second.roomWhere((r) => r.members.length === 10);
  expect(room.members.filter((m) => m.isBot).length).toBe(7);
  // The room does not live on, or get a computer host, once the people have gone.
  host.send({ type: 'leave' });
  const after = await second.roomWhere((r) => r.members.length === 9);
  expect(after.members.find((m) => m.isHost)!.isBot).toBe(false);
});

function lastBackup(client: Client): string {
  const found = client.messages.findLast((m) => m.type === 'backup');
  if (found?.type !== 'backup') throw new Error('No backup was sent');
  return found.sealed;
}

test('a game carries on after the server restarts', async () => {
  const { code, players } = await lobby(5);
  players[0]!.send({ type: 'start' });
  await Promise.all(players.map((p) => p.roomWhere((r) => r.game !== null)));
  const early = lastBackup(players[1]!);
  const { game } = players[0]!.room!;
  const president = players.find((p) => p.room!.you === game!.presidentId)!;
  president.send({ type: 'action', step: game!.step, action: anyMove(president.room!.game!)! });
  await Promise.all(players.map((p) => p.roomWhere((r) => r.game!.phase === 'voting')));
  const before = players.map((p) => p.room!);
  const seats = await Promise.all(players.map((p) => p.joined()));
  const backups = players.map(lastBackup);

  await restart();
  const back = [];
  // The second player missed the last move, and comes back first.
  for (const i of [1, 0, 2, 3, 4]) {
    const client = await connect();
    client.send({ type: 'resume', code, token: seats[i]!.token, backup: i === 1 ? early : backups[i]! });
    await client.roomWhere((r) => r.members[i]!.connected);
    back[i] = client;
  }
  for (const [i, client] of back.entries()) {
    const room = await client!.roomWhere((r) => r.members.every((m) => m.connected));
    expect(room).toEqual(before[i]);
  }
  for (const client of back) {
    client!.send({ type: 'action', step: client!.room!.game!.step, action: { type: 'vote', ja: true } });
  }
  await back[0]!.roomWhere((r) => r.game!.phase === 'presidentLegislation');

  // An old copy cannot turn back a game that has moved on.
  const cheat = await connect();
  cheat.send({ type: 'resume', code, token: seats[1]!.token, backup: early });
  expect((await cheat.roomWhere(() => true)).game!.phase).toBe('presidentLegislation');
});

test('a copy from another server or a made-up copy opens nothing', async () => {
  const { code, players } = await lobby(2);
  const { token } = await players[0]!.joined();
  const backup = lastBackup(players[0]!);
  await restart({ ...OPTIONS, backupSecret: 'another secret' });
  for (const copy of [backup, 'nonsense', undefined]) {
    const client = await connect();
    client.send({ type: 'resume', code, token, backup: copy });
    await client.error('sessionExpired');
  }
});

test('one address cannot fill the server with rooms or connections', async () => {
  await restart({
    ...OPTIONS,
    addressLimits: { connections: 5, newRooms: { max: 3, windowMs: 60_000 } },
  });
  for (let i = 0; i < 3; i++) await lobby(1);
  const fourth = await connect();
  fourth.send({ type: 'create', name: 'Ada' });
  await fourth.error('tooFast');
  await connect();
  const [error] = await once(new Client(base).ws, 'error');
  expect(String(error)).toContain('429');
});

test('guessing room codes is stopped, even over new connections', async () => {
  const { code } = await lobby(1);
  await restart({ ...OPTIONS, addressLimits: { failedJoins: { max: 6, windowMs: 60_000 } } });
  for (let i = 0; i < 2; i++) {
    const client = await connect();
    for (let k = 0; k < 3; k++) client.send({ type: 'join', code, name: 'Ada' });
    await client.until((all) => (all.length === 3 ? true : undefined));
  }
  const third = await connect();
  third.send({ type: 'join', code, name: 'Ada' });
  await third.error('tooFast');
});

test('floods, huge messages and binary data close the connection, and the server goes on', async () => {
  const flood = await connect();
  for (let i = 0; i < 200; i++) flood.ws.send('{"type":"ping"}');
  await once(flood.ws, 'close');

  const huge = await connect();
  huge.send({ type: 'ping' });
  huge.ws.send(JSON.stringify({ type: 'join', name: 'x'.repeat(10_000) }));
  expect((await once(huge.ws, 'close'))[0]).toBe(1009);

  const binary = await connect();
  binary.ws.send(Buffer.from([1, 2, 3]));
  expect((await once(binary.ws, 'close'))[0]).toBe(1009);

  await lobby(2);
});

test('everyone is told when the host moves a seat', async () => {
  const { code, players } = await lobby(5);
  players[0]!.send({ type: 'start' });
  const { members } = await players[0]!.roomWhere((r) => r.game !== null);
  players[2]!.ws.terminate();
  await players[0]!.roomWhere((r) => !r.members[2]!.connected);
  const other = await connect();
  other.send({ type: 'askSeat', code, playerId: members[2]!.id });
  const { seatRequests } = await players[0]!.roomWhere((r) => r.seatRequests.length === 1);
  players[0]!.send({ type: 'answerSeat', requestId: seatRequests[0]!.id, accept: true });
  const notice = await players[4]!.until((all) => all.find((m) => m.type === 'notice'));
  expect(notice.message).toContain('Player 3');
});

test('the private room opens only with its passcode, and is there again after everyone leaves', async () => {
  await restart({ ...OPTIONS, privatePasscode: 'Test Words 7' });
  const enter = async (name: string, passcode?: string) => {
    const client = await connect();
    client.send({ type: 'join', code: 'NYE', name, passcode });
    return client;
  };
  await (await enter('Eve')).error('badPasscode');
  await (await enter('Eve', 'wrong')).error('badPasscode');

  const host = await enter('Ada', ' test words 7 ');
  expect((await host.joined()).code).toBe('NYE');
  await (await enter('Eve', 'wrong')).error('badPasscode');
  const guest = await enter('Ben', 'testwords7');
  const room = await guest.roomWhere((r) => r.members.length === 2);
  expect(room.members.map((m) => m.isHost)).toEqual([true, false]);

  for (let i = 0; i < 3; i++) host.send({ type: 'addBot' });
  await host.roomWhere((r) => r.members.length === 5);
  host.send({ type: 'start' });
  await host.roomWhere((r) => r.game !== null);
  guest.ws.close();
  await host.roomWhere((r) => r.members.some((m) => !m.connected));
  // Who is playing is private too.
  const stranger = await enter('Eve', 'wrong');
  await stranger.error('badPasscode');
  expect(stranger.messages.some((m) => m.type === 'openSeats')).toBe(false);
  await (await enter('Ben', 'testwords7')).until((all) => all.find((m) => m.type === 'openSeats'));

  host.send({ type: 'backToLobby' });
  await host.roomWhere((r) => r.game === null);
  host.send({ type: 'kick', playerId: room.members[1]!.id });
  host.send({ type: 'leave' });
  await host.until((all) => all.find((m) => m.type === 'removed'));
  const next = await enter('Cy', 'testwords7');
  expect((await next.roomWhere(() => true)).members).toHaveLength(1);
});

test('the private room stays closed without a passcode, and guesses run out', async () => {
  const early = await connect();
  early.send({ type: 'join', code: 'NYE', name: 'Eve', passcode: '' });
  await early.error('noRoom');

  await restart({
    ...OPTIONS,
    privatePasscode: 'right',
    addressLimits: { wrongPasscodes: { max: 2, windowMs: 60_000 } },
  });
  const guesser = await connect();
  for (const passcode of ['a', 'b', 'right']) {
    guesser.send({ type: 'join', code: 'NYE', name: 'Eve', passcode });
  }
  await guesser.error('tooFast');
  expect(guesser.messages.some((m) => m.type === 'joined')).toBe(false);
});

test('friends of the private room get their picture, and only the passcode shows them', async () => {
  const friends = [{ name: 'Ada', picture: 'AAAA' }, { name: 'Ben', picture: 'BBBB' }];
  await restart({ ...OPTIONS, privatePasscode: 'open up', friends });
  const listed = (c: Client) => c.until((all) => all.find((m) => m.type === 'friends'));

  const stranger = await connect();
  stranger.send({ type: 'enter', passcode: 'guess' });
  await stranger.error('badPasscode');
  stranger.send({ type: 'create', name: 'Ben' });
  // Outside the private room, the same name is nobody special.
  expect((await stranger.roomWhere(() => true)).members[0]!.face).toBeLessThan(10);
  expect(stranger.messages.some((m) => m.type === 'friends')).toBe(false);

  const ben = await connect();
  ben.send({ type: 'enter', passcode: 'open up' });
  expect(await listed(ben)).toEqual({ type: 'friends', friends });
  ben.send({ type: 'join', code: 'NYE', name: 'ben', passcode: 'open up' });
  const { code, token } = await ben.joined();
  const guest = await connect();
  guest.send({ type: 'join', code: 'NYE', name: 'Cy', face: 3, passcode: 'open up' });
  const room = await guest.roomWhere((r) => r.members.length === 2);
  expect(room.members.map((m) => m.face)).toEqual([11, 3]);

  // A reload starts with no pictures, so they are sent again.
  const again = await connect();
  again.send({ type: 'resume', code, token });
  await listed(again);
});

// A site without the secret once lost every score whenever it went to sleep.
test.each(['test secret', undefined])('the scoreboard survives a restart with secret %s', async (backupSecret) => {
  const friends = ['Ada', 'Ben', 'Cy', 'Di'].map((name) => ({ name, picture: 'AAAA' }));
  const options = { ...OPTIONS, backupSecret, privatePasscode: 'open', friends };
  await restart(options);
  const enter = async (name: string, sealed?: string) => {
    const client = await connect();
    client.send({ type: 'join', code: 'NYE', name, passcode: 'open' });
    await client.joined();
    client.send({ type: 'scores', sealed });
    await client.until(() => scoresOf(client));
    return client;
  };
  const scoresOf = (c: Client) => {
    const last = c.messages.findLast((m) => m.type === 'scores');
    return last?.type === 'scores' ? last : undefined;
  };

  const people: Client[] = [];
  for (const { name } of friends) people.push(await enter(name));
  const [ada] = people as [Client];
  expect(scoresOf(ada)!.rows).toEqual([]);
  ada.send({ type: 'addBot' });
  await ada.roomWhere((r) => r.members.length === 5);
  ada.send({ type: 'start' });
  await Promise.all(people.map((p) => p.roomWhere((r) => r.game !== null)));
  const sentFor = new Map<Client, number>();
  while (ada.room!.game!.phase !== 'gameOver') {
    for (const p of people) {
      const game = p.room!.game!;
      const move = sentFor.get(p) === game.step ? null : anyMove(game);
      if (!move) continue;
      sentFor.set(p, game.step);
      p.send({ type: 'action', step: game.step, action: move });
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const { rows, sealed } = await ada.until(() => (scoresOf(ada)!.rows.length ? scoresOf(ada) : undefined));
  expect(rows.map((r) => r.name).sort()).toEqual(['Ada', 'Ben', 'Cy', 'Di']);
  const { winner, players } = ada.room!.game!;
  for (const row of rows) {
    const role = players.find((p) => p.name === row.name)!.role;
    const won = (role === 'liberal' ? 'liberal' : 'fascist') === winner!.team;
    expect([row.games, row.liberalWins + row.fascistWins]).toEqual([1, won ? 1 : 0]);
  }

  await restart(options);
  const newcomer = await enter('Ben');
  expect(scoresOf(newcomer)!.rows).toEqual([]);
  await enter('Ada', sealed);
  // The others see it too, and are given a copy.
  await newcomer.until(() => (scoresOf(newcomer)!.rows.length === 4 ? true : undefined));

  // A copy that cannot be opened is named, so the browser keeps it.
  const mixed = await connect();
  mixed.send({ type: 'enter', passcode: 'open' });
  await mixed.until((all) => all.find((m) => m.type === 'friends'));
  mixed.send({ type: 'scores', sealed: ['locked with a lost key', sealed] });
  expect((await mixed.until(() => scoresOf(mixed))).unread).toEqual([0]);

  // Only the host resets a score, and everyone sees it.
  const last = await enter('Cy', sealed);
  last.send({ type: 'resetScore', name: 'Ada' });
  await last.error('notHost');
  newcomer.send({ type: 'resetScore', name: 'Nobody' });
  await newcomer.error('notAllowed');
  newcomer.send({ type: 'resetScore', name: 'Ada' });
  await last.until(() => (scoresOf(last)!.rows.length === 3 ? true : undefined));
  await last.until((all) => all.find((m) => m.type === 'notice'));
  expect(scoresOf(last)!.rows.map((r) => r.name)).not.toContain('Ada');

  const stranger = await connect();
  stranger.send({ type: 'scores', sealed });
  await stranger.error('notAllowed');
}, 60_000);
