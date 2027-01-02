// Rooms: who is in them, who is connected, and the game they are playing.
// Knows nothing about sockets. A connection is anything with a send method.
import { randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { applyAction, createGame, getView } from '../src/engine/index.ts';
import type { Action, GameState } from '../src/engine/index.ts';
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  FACES,
  MAX_CHAT_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MAX_WATCHERS,
  MIN_PLAYERS,
  PRIVATE_ROOM,
  REACTIONS,
  TURN_TIMES,
} from '../src/protocol.ts';
import { chooseAction } from './botBrain.ts';
import { Scores } from './scores.ts';
import { Sealer } from './seal.ts';
import type { ErrorCode, Friend, RoomState, ServerMessage, Values } from '../src/protocol.ts';

export interface Connection {
  send(message: ServerMessage): void;
  /** The connection now speaks for this seat. */
  seated(seat: Seat): void;
}

interface Member {
  id: string;
  name: string;
  face: number;
  token: string;
  connection: Connection | null;
  disconnectedAt: number | null;
  /** Set for computer players, which never have a connection. */
  bot: BotState | null;
}

interface BotState {
  /** The step it is already thinking about, so one step gets one move. */
  step: number;
  timer: NodeJS.Timeout | null;
}

/** Someone who follows the game without a seat. Not in the backups: after a restart they come back in. */
interface Spectator {
  id: string;
  name: string;
  /** The portrait they asked for, in case they take a seat. */
  face: unknown;
  token: string;
  connection: Connection | null;
  disconnectedAt: number | null;
}

interface PendingSeat {
  id: string;
  playerId: string;
  connection: Connection;
}

interface Room {
  code: string;
  /** Tells this room apart from a later one with the same code. */
  id: string;
  /** Goes up with every change. */
  revision: number;
  /** Brought back from a backup, and unchanged since. */
  justRestored: boolean;
  hostId: string;
  members: Member[];
  watchers: Spectator[];
  practice: boolean;
  turnSeconds: number | null;
  /** Runs out when the move of this step has taken too long. */
  turn: { step: number; endsAt: number; timer: NodeJS.Timeout } | null;
  game: GameState | null;
  /** Tells this game apart from others on the scoreboard. */
  gameId: string;
  seatRequests: PendingSeat[];
  lastActive: number;
}

/** What a sealed backup holds. */
interface Backup {
  savedAt: number;
  code: string;
  id: string;
  revision: number;
  hostId: string;
  members: { id: string; name: string; face: number; token: string; bot: boolean }[];
  game: GameState | null;
  gameId?: string;
  practice?: boolean;
  turnSeconds?: number | null;
}

export interface Seat {
  code: string;
  playerId: string;
}

export class RoomError extends Error {
  readonly code: ErrorCode;
  readonly values: Values | undefined;
  /** Put changing parts in `values`, as {gaps} in the message, so browsers can translate it. */
  constructor(code: ErrorCode, message: string, values?: Values) {
    super(message);
    this.code = code;
    this.values = values;
  }
}

export interface RoomLimits {
  maxRooms: number;
  /** A lobby seat is given up after this long without a connection. */
  lobbyGraceMs: number;
  /** Someone else becomes host after the host has been away this long. */
  hostGraceMs: number;
  /** A room is deleted after this long with nobody connected. Shorter if no game is on. */
  emptyRoomMs: number;
  emptyLobbyMs: number;
  backupMaxAgeMs: number;
  /** Computer players wait between these two times, so people can follow the game. */
  botDelayMs: [number, number];
  /** How long a second of the turn timer lasts. Tests make it shorter. */
  timerSecondMs: number;
}

/** Extra time for the first move, because everyone is still reading their role. */
const FIRST_MOVE_EXTRA_S = 30;
/** Beginners read the explanations while the computer players move. */
const PRACTICE_BOT_SLOWDOWN = 1.6;

const BOT_NAMES = [
  'Agnes', 'Bruno', 'Clara', 'Dmitri', 'Elsa', 'Felix', 'Greta', 'Hugo', 'Ida', 'Jasper',
  'Karin', 'Lukas',
];

const DEFAULT_LIMITS: RoomLimits = {
  maxRooms: 500,
  lobbyGraceMs: 2 * 60_000,
  hostGraceMs: 30_000,
  emptyRoomMs: 60 * 60_000,
  emptyLobbyMs: 10 * 60_000,
  backupMaxAgeMs: 2 * 60 * 60_000,
  botDelayMs: [2000, 5000],
  timerSecondMs: 1000,
};

export function cleanName(raw: unknown): string {
  if (typeof raw !== 'string') throw new RoomError('badName', 'Enter a name.');
  const name = raw
    .slice(0, 200)
    .normalize('NFKC')
    // Control and invisible formatting characters could make two names look the same.
    .replace(/[\p{C}\s]+/gu, ' ')
    // Long stacks of accents would spill over the rest of the screen.
    .replace(/(\p{M}{2})\p{M}+/gu, '$1')
    .trim();
  if (!name) throw new RoomError('badName', 'Enter a name.');
  if ([...name].length > MAX_NAME_LENGTH) {
    throw new RoomError('badName', 'Use at most {max} characters for your name.', {
      max: MAX_NAME_LENGTH,
    });
  }
  // The screens call each player "You" on their own phone.
  if (name.toLowerCase() === 'you') throw new RoomError('badName', 'Pick another name.');
  return name;
}

function sameToken(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

export class Rooms {
  readonly #rooms = new Map<string, Room>();
  readonly #limits: RoomLimits;
  readonly #sealer: Sealer | null;
  readonly #now: () => number;
  readonly #passcode: string;
  readonly #friends: Friend[];
  readonly #scores: Scores;
  /** Browsers whose own copy of the scores is in. Before that, a new copy could replace it. */
  readonly #sharedScores = new WeakSet<Connection>();
  /** Who may watch which room. Given out after the code, and for the private room the passcode. */
  readonly #offers = new WeakMap<Connection, { room: Room; name: string; face: unknown }>();

  constructor(
    limits: Partial<RoomLimits> = {},
    sealer: Sealer | null = null,
    now: () => number = Date.now,
    /** Opens the private room. Without one, that room stays closed. */
    passcode = '',
    friends: Friend[] = [],
    scores = new Scores(new Sealer(undefined)),
  ) {
    this.#friends = friends;
    this.#scores = scores;
    this.#passcode = normalPasscode(passcode);
    this.#sealer = sealer;
    this.#limits = { ...DEFAULT_LIMITS, ...limits };
    this.#now = now;
  }

  get size(): number {
    return this.#rooms.size;
  }

  create(rawName: unknown, face: unknown, connection: Connection): void {
    const name = cleanName(rawName);
    if (this.#rooms.size >= this.#limits.maxRooms) {
      throw new RoomError('serverFull', 'The site is full right now. Try again in a few minutes.');
    }
    this.#addMember(this.#newRoom(this.#newCode()), name, face, connection);
  }

  /** One person against the computer. The first game teaches the basics: a Liberal who goes first. */
  practice(rawName: unknown, face: unknown, connection: Connection): void {
    this.create(rawName, face, connection);
    const room = [...this.#rooms.values()].at(-1)!;
    room.practice = true;
    while (room.members.length < MIN_PLAYERS) this.#seatBot(room);
    const you = room.hostId;
    this.#deal(room, (game) =>
      game.presidentId === you && game.players.some((p) => p.id === you && p.role === 'liberal'),
    );
  }

  #newRoom(code: string): Room {
    const room: Room = {
      code,
      id: randomUUID(),
      revision: 0,
      justRestored: false,
      hostId: '',
      members: [],
      watchers: [],
      practice: false,
      turnSeconds: null,
      turn: null,
      game: null,
      gameId: '',
      seatRequests: [],
      lastActive: this.#now(),
    };
    this.#rooms.set(room.code, room);
    return room;
  }

  /** Show the private room's friends to someone who knows the passcode. */
  enter(passcode: unknown, connection: Connection): void {
    this.#checkPasscode(passcode);
    connection.send({ type: 'friends', friends: this.#friends });
  }

  /** Take in a friend's copies of the scoreboard, and show the result. */
  shareScores(sealed: unknown, connection: Connection): void {
    const copies = Array.isArray(sealed) ? sealed.slice(0, 10) : sealed === undefined ? [] : [sealed];
    const merged = copies.map((copy) => this.#scores.merge(copy));
    const isNews = merged.includes(true);
    this.#sharedScores.add(connection);
    this.#sendScores(connection, merged.flatMap((result, i) => (result === null ? [i] : [])));
    if (isNews) this.#showScores(connection);
  }

  resetScore(seat: Seat, name: unknown): void {
    const room = this.#hostRoom(seat);
    const row =
      room.code === PRIVATE_ROOM && this.#scores.rows(this.#friends).find((r) => r.name === name);
    if (!row) throw new RoomError('notAllowed', 'That player has no score to reset.');
    this.#scores.reset(row.name, Math.floor(this.#now() / 1000));
    this.#showScores();
    // Everyone is told, so no score disappears quietly.
    for (const m of room.members) {
      m.connection?.send({
        type: 'notice',
        message: 'The host reset {name}’s score.',
        values: { name: row.name },
      });
    }
  }

  #sendScores(connection: Connection, unread?: number[]): void {
    const rows = this.#scores.rows(this.#friends);
    connection.send({ type: 'scores', rows, sealed: this.#scores.seal(), unread });
  }

  #showScores(except?: Connection): void {
    for (const { connection } of this.#rooms.get(PRIVATE_ROOM)?.members ?? []) {
      if (connection && connection !== except && this.#sharedScores.has(connection)) {
        this.#sendScores(connection);
      }
    }
  }

  /** Count a finished game of the private room. */
  #score(room: Room): void {
    const { game } = room;
    if (room.code !== PRIVATE_ROOM || !game?.winner) return;
    const isBot = (id: string) => room.members.some((m) => m.id === id && m.bot);
    const people = game.players.filter((p) => !isBot(p.id));
    // Trying the game out against the computer should not count.
    if (people.length * 2 <= game.players.length) return;
    const isNew = this.#scores.add([
      {
        id: room.gameId,
        at: Math.floor(this.#now() / 1000),
        winner: game.winner.team,
        players: people.map((p) => [p.name, p.role]),
      },
    ]);
    if (isNew) this.#showScores();
  }

  join(
    rawCode: unknown,
    rawName: unknown,
    face: unknown,
    connection: Connection,
    passcode?: unknown,
  ): void {
    const isPrivate = normalCode(rawCode) === PRIVATE_ROOM;
    if (isPrivate) this.#checkPasscode(passcode);
    const name = cleanName(rawName);
    // The private room is always there: the first friend in opens it and is the host.
    const room =
      isPrivate && !this.#rooms.has(PRIVATE_ROOM)
        ? this.#newRoom(PRIVATE_ROOM)
        : this.#find(rawCode);
    // A person always matters more than a computer player.
    const isFull = room.members.length >= MAX_PLAYERS;
    const spare = isFull ? room.members.findLast((m) => m.bot) : null;
    if (room.game || (isFull && !spare)) {
      const seats = room.members
        .filter((m) => room.game && !isPresent(m))
        .map(({ id, name, face: seatFace }) => ({ id, name, face: seatFace }));
      this.#offers.set(connection, { room, name, face });
      connection.send({ type: 'openSeats', code: room.code, seats, started: room.game !== null });
      return;
    }
    if (isNameTaken(room, name)) {
      throw new RoomError('nameTaken', 'Someone in the room already has that name.');
    }
    if (spare) room.members = room.members.filter((m) => m !== spare);
    this.#addMember(room, name, face, connection);
  }

  addBot(seat: Seat): void {
    const room = this.#hostRoom(seat);
    if (room.game) throw new RoomError('notAllowed', 'You can only add players in the lobby.');
    if (room.members.length >= MAX_PLAYERS) {
      throw new RoomError('roomFull', 'The room already has {max} players.', { max: MAX_PLAYERS });
    }
    this.#seatBot(room);
    this.#changed(room);
  }

  #seatBot(room: Room): void {
    const taken = new Set([...room.members, ...room.watchers].map((m) => m.name.toLowerCase()));
    const names = BOT_NAMES.filter((n) => !taken.has(n.toLowerCase()));
    const member = this.#newMember(room, names[randomInt(names.length)]!, null);
    member.bot = { step: -1, timer: null };
    room.members.push(member);
  }

  /** Follow a room this connection was just told about. */
  watch(connection: Connection): void {
    const offer = this.#offers.get(connection);
    const room = offer && this.#rooms.get(offer.room.code);
    if (!offer || room !== offer.room) {
      throw new RoomError('noRoom', 'No room has that code. Check it and try again.');
    }
    if (room.watchers.length >= MAX_WATCHERS) {
      throw new RoomError('roomFull', 'Too many people are watching already.');
    }
    this.#offers.delete(connection);
    this.forget(connection);
    this.#addWatcher(room, offer.name, offer.face, newToken(), connection);
  }

  #addWatcher(room: Room, name: string, face: unknown, token: string, connection: Connection): void {
    const watcher: Spectator = {
      id: randomUUID(),
      name: freeName(room, name),
      face,
      token,
      connection: null,
      disconnectedAt: null,
    };
    room.watchers.push(watcher);
    this.#welcome(room, watcher, connection);
    this.#sit(room, watcher, connection);
  }

  /** A watcher joins the next game. */
  takeSeat(seat: Seat): void {
    const room = this.#rooms.get(seat.code);
    const watcher = room?.watchers.find((w) => w.id === seat.playerId);
    if (!room || !watcher?.connection) throw new RoomError('notInRoom', 'You are not in a room.');
    if (room.game) throw new RoomError('notAllowed', 'You can join when this game is over.');
    const isFull = room.members.length >= MAX_PLAYERS;
    const spare = isFull ? room.members.findLast((m) => m.bot) : null;
    if (isFull && !spare) {
      throw new RoomError('roomFull', 'The room already has {max} players.', { max: MAX_PLAYERS });
    }
    if (spare) room.members = room.members.filter((m) => m !== spare);
    room.watchers = room.watchers.filter((w) => w !== watcher);
    this.#addMember(room, watcher.name, watcher.face, watcher.connection);
  }

  /** A player sits out, for example so that someone else can play. */
  giveUpSeat(seat: Seat): void {
    const { room, member } = this.#seated(seat);
    if (room.game) throw new RoomError('notAllowed', 'You can only do that in the lobby.');
    if (!room.members.some((m) => m !== member && !m.bot)) {
      throw new RoomError('notAllowed', 'Someone has to stay at the table.');
    }
    if (room.watchers.length >= MAX_WATCHERS) {
      throw new RoomError('roomFull', 'Too many people are watching already.');
    }
    this.#removeMember(room, member.id);
    this.#addWatcher(room, member.name, member.face, member.token, member.connection!);
  }

  setTimer(seat: Seat, seconds: unknown): void {
    const room = this.#hostRoom(seat);
    if (room.game) throw new RoomError('notAllowed', 'You can only do that in the lobby.');
    if (!TURN_TIMES.includes(seconds as number | null)) {
      throw new RoomError('badMessage', 'That message could not be read.');
    }
    room.turnSeconds = seconds as number | null;
    this.#changed(room);
  }

  chat(seat: Seat, raw: unknown): void {
    const text = cleanLine(typeof raw === 'string' ? raw.slice(0, MAX_CHAT_LENGTH * 4) : '');
    if (text) this.#say(seat, { text: [...text].slice(0, MAX_CHAT_LENGTH).join('') });
  }

  react(seat: Seat, reaction: unknown): void {
    if (typeof reaction !== 'number' || !REACTIONS[reaction]) {
      throw new RoomError('badMessage', 'That message could not be read.');
    }
    this.#say(seat, { reaction });
  }

  /** Pass a message on to everyone in the room. Nothing is kept. */
  #say(seat: Seat, what: { text: string } | { reaction: number }): void {
    const room = this.#rooms.get(seat.code);
    const from = room && [...room.members, ...room.watchers].find((p) => p.id === seat.playerId);
    if (!room || !from) throw new RoomError('notInRoom', 'You are not in a room.');
    const refusal = whySilent(room.game, from.id);
    if (refusal) throw new RoomError('notAllowed', refusal);
    for (const p of [...room.members, ...room.watchers]) {
      p.connection?.send({ type: 'chat', from: from.id, name: from.name, ...what });
    }
  }

  /** Take back a seat after a dropped connection, a reload or a closed tab. */
  resume(rawCode: unknown, token: unknown, backup: unknown, connection: Connection): void {
    this.#restore(normalCode(rawCode), backup);
    const room = this.#rooms.get(normalCode(rawCode));
    const member =
      typeof token === 'string' && room
        ? [...room.members, ...room.watchers].find((m) => sameToken(m.token, token))
        : undefined;
    if (!room || !member) {
      throw new RoomError('sessionExpired', 'That room has closed or your seat was given up.');
    }
    const previous = member.connection;
    if (previous && previous !== connection) previous.send({ type: 'removed', reason: 'replaced' });
    this.#sit(room, member, connection);
  }

  /** Ask the host for an absent player's seat, for someone who changed phone or browser. */
  askSeat(rawCode: unknown, playerId: unknown, connection: Connection): void {
    const room = this.#find(rawCode);
    const member = room.members.find((m) => m.id === playerId);
    if (!room.game || !member || isPresent(member)) {
      throw new RoomError('notAllowed', 'That seat is not free.');
    }
    room.seatRequests = room.seatRequests.filter((r) => r.connection !== connection);
    if (room.seatRequests.length >= MAX_PLAYERS) {
      throw new RoomError('notAllowed', 'Too many people are asking. Try again soon.');
    }
    room.seatRequests.push({ id: randomUUID(), playerId: member.id, connection });
    connection.send({ type: 'seatAsked' });
    this.#broadcast(room);
  }

  answerSeat(seat: Seat, requestId: unknown, accept: unknown): void {
    const room = this.#hostRoom(seat);
    const request = room.seatRequests.find((r) => r.id === requestId);
    if (!request) throw new RoomError('notAllowed', 'That request has gone.');
    const member = room.members.find((m) => m.id === request.playerId);
    if (accept !== true || !member || member.connection) {
      room.seatRequests = room.seatRequests.filter((r) => r !== request);
      request.connection.send({
        type: 'error',
        code: 'seatRefused',
        message: 'The host did not give you that seat.',
      });
      this.#broadcast(room);
      return;
    }
    // A new token stops the old device from taking the seat back.
    member.token = newToken();
    this.#welcome(room, member, request.connection);
    this.#sit(room, member, request.connection);
    this.#changed(room);
    // The host could use this to look at someone's role, so everyone is told.
    for (const m of room.members) {
      m.connection?.send({
        type: 'notice',
        message: 'The host moved {name}’s seat to a new device.',
        values: { name: member.name },
      });
    }
  }

  /** Forget the seat requests of a connection that closed or changed its mind. */
  forget(connection: Connection): void {
    for (const room of this.#rooms.values()) {
      if (!room.seatRequests.some((r) => r.connection === connection)) continue;
      room.seatRequests = room.seatRequests.filter((r) => r.connection !== connection);
      this.#broadcast(room);
    }
  }

  disconnect(seat: Seat, connection: Connection): void {
    const room = this.#rooms.get(seat.code);
    const member =
      room && [...room.members, ...room.watchers].find((m) => m.id === seat.playerId);
    // A newer connection may already hold the seat.
    if (!room || !member || member.connection !== connection) return;
    member.connection = null;
    member.disconnectedAt = this.#now();
    this.#broadcast(room);
  }

  start(seat: Seat): void {
    const room = this.#hostRoom(seat);
    if (room.game) throw new RoomError('notAllowed', 'The game has already started.');
    if (room.members.length < MIN_PLAYERS) {
      throw new RoomError('notEnoughPlayers', 'You need at least {min} players.', {
        min: MIN_PLAYERS,
      });
    }
    this.#deal(room);
  }

  /** Start a game, dealing again until it is one we want. */
  #deal(room: Room, wanted: (game: GameState) => boolean = () => true): void {
    do {
      room.game = createGame({
        players: room.members.map(({ id, name }) => ({ id, name })),
        seed: randomBytes(16).toString('hex'),
      });
    } while (!wanted(room.game));
    room.gameId = randomBytes(6).toString('base64url');
    this.#changed(room);
  }

  act(seat: Seat, step: unknown, action: Action): void {
    const { room, member } = this.#seated(seat);
    if (!room.game) throw new RoomError('notAllowed', 'The game has not started.');
    if (getView(room.game, member.id).step !== step) {
      throw new RoomError('stale', 'The game has already moved on.');
    }
    const result = applyAction(room.game, member.id, action);
    if (!result.ok) throw new RoomError('notAllowed', result.error.message);
    room.game = result.state;
    this.#changed(room);
  }

  /** The host can do this at any time, so a player who never returns cannot trap the others. */
  backToLobby(seat: Seat): void {
    const room = this.#hostRoom(seat);
    room.game = null;
    for (const r of room.seatRequests) {
      r.connection.send({
        type: 'error',
        code: 'seatRefused',
        message: 'That game has ended. You can join the room now.',
      });
    }
    room.seatRequests = [];
    // Seats left empty during the game get a fresh grace period in the lobby.
    for (const m of room.members) if (m.disconnectedAt !== null) m.disconnectedAt = this.#now();
    this.#changed(room);
  }

  kick(seat: Seat, playerId: unknown): void {
    const room = this.#hostRoom(seat);
    const watcher = room.watchers.find((w) => w.id === playerId);
    if (watcher) {
      watcher.connection?.send({ type: 'removed', reason: 'kicked' });
      return this.#removeWatcher(room, watcher);
    }
    if (room.game) throw new RoomError('notAllowed', 'You can only remove players in the lobby.');
    const target = room.members.find((m) => m.id === playerId);
    if (!target || target.id === seat.playerId) {
      throw new RoomError('notAllowed', 'That player cannot be removed.');
    }
    target.connection?.send({ type: 'removed', reason: 'kicked' });
    this.#removeMember(room, target.id);
  }

  #removeWatcher(room: Room, watcher: Spectator): void {
    room.watchers = room.watchers.filter((w) => w !== watcher);
    this.#broadcast(room);
  }

  leave(seat: Seat): void {
    const watched = this.#rooms.get(seat.code);
    const watcher = watched?.watchers.find((w) => w.id === seat.playerId);
    if (watched && watcher) {
      watcher.connection?.send({ type: 'removed', reason: 'left' });
      return this.#removeWatcher(watched, watcher);
    }
    const { room, member } = this.#seated(seat);
    if (room.game && getView(room.game, null).phase !== 'gameOver') {
      throw new RoomError('notAllowed', 'You can leave once the game is over.');
    }
    member.connection?.send({ type: 'removed', reason: 'left' });
    this.#removeMember(room, member.id);
  }

  close(): void {
    for (const room of this.#rooms.values()) stopClocks(room);
  }

  #delete(room: Room): void {
    stopClocks(room);
    this.#rooms.delete(room.code);
    for (const w of room.watchers) w.connection?.send({ type: 'removed', reason: 'closed' });
  }

  /** Drop abandoned seats and rooms, and replace a missing host. Call this every so often. */
  sweep(): void {
    const now = this.#now();
    for (const room of [...this.#rooms.values()]) {
      if (room.members.some((m) => m.connection)) room.lastActive = now;
      const keepFor = room.game ? this.#limits.emptyRoomMs : this.#limits.emptyLobbyMs;
      if (now - room.lastActive > keepFor) {
        this.#delete(room);
        continue;
      }
      const strays = room.watchers.filter(
        (w) => w.disconnectedAt !== null && now - w.disconnectedAt > this.#limits.lobbyGraceMs,
      );
      for (const w of strays) this.#removeWatcher(room, w);
      // With nobody connected, keep every seat until the room itself expires.
      const connected = room.members.find((m) => m.connection);
      if (!connected) continue;
      const host = room.members.find((m) => m.id === room.hostId);
      if (host?.disconnectedAt != null && now - host.disconnectedAt > this.#limits.hostGraceMs) {
        room.hostId = connected.id;
        this.#changed(room);
      }
      if (room.game) continue;
      const gone = room.members.filter(
        (m) => m.disconnectedAt !== null && now - m.disconnectedAt > this.#limits.lobbyGraceMs,
      );
      for (const m of gone) this.#removeMember(room, m.id);
    }
  }

  #addMember(room: Room, name: string, face: unknown, connection: Connection): void {
    const member = this.#newMember(room, name, face);
    room.members.push(member);
    room.hostId ||= member.id;
    this.#welcome(room, member, connection);
    this.#sit(room, member, connection);
    this.#changed(room);
  }

  #newMember(room: Room, name: string, face: unknown): Member {
    return {
      id: randomUUID(),
      name,
      face: this.#friendFace(room, name) ?? freeFace(room, face),
      token: newToken(),
      connection: null,
      disconnectedAt: null,
      bot: null,
    };
  }

  /** Friends are known by name in the private room, and always have their own picture. */
  #friendFace(room: Room, name: string): number | null {
    if (room.code !== PRIVATE_ROOM) return null;
    const index = this.#friends.findIndex((f) => f.name.toLowerCase() === name.toLowerCase());
    return index < 0 ? null : FACES + index;
  }

  #welcome(room: Room, member: Member | Spectator, connection: Connection): void {
    connection.send({
      type: 'joined',
      code: room.code,
      playerId: member.id,
      token: member.token,
    });
  }

  #sit(room: Room, member: Member | Spectator, connection: Connection): void {
    member.connection = connection;
    member.disconnectedAt = null;
    connection.seated({ code: room.code, playerId: member.id });
    if (room.code === PRIVATE_ROOM) connection.send({ type: 'friends', friends: this.#friends });
    // Anyone else asking for this seat is too late.
    for (const r of room.seatRequests) {
      if (r.playerId === member.id && r.connection !== connection) {
        r.connection.send({
          type: 'error',
          code: 'seatRefused',
          message: 'That player is back in their seat.',
        });
      }
    }
    room.seatRequests = room.seatRequests.filter(
      (r) => r.playerId !== member.id && r.connection !== connection,
    );
    this.#broadcast(room);
  }

  #removeMember(room: Room, id: string): void {
    room.members = room.members.filter((m) => m.id !== id);
    if (room.members.every((m) => m.bot)) {
      this.#delete(room);
      return;
    }
    if (room.hostId === id) {
      room.hostId = (room.members.find((m) => m.connection) ?? room.members.find((m) => !m.bot)!).id;
    }
    this.#changed(room);
  }

  /** Rebuild a room this server has lost, from the copy a player kept. */
  #restore(code: string, sealed: unknown): void {
    if (!this.#sealer || sealed === undefined) return;
    const current = this.#rooms.get(code);
    if (current && !current.justRestored) return;
    const backup = this.#sealer.open(sealed) as Backup | null;
    if (!backup || backup.code !== code) return;
    if (this.#now() - backup.savedAt > this.#limits.backupMaxAgeMs) return;
    // Someone may have come back first with an older copy. Take the newer one if nobody has moved.
    if (current && (current.id !== backup.id || current.revision >= backup.revision)) return;
    if (!current && this.#rooms.size >= this.#limits.maxRooms) return;
    const connections = new Map(current?.members.map((m) => [m.id, m.connection]));
    if (current) stopClocks(current);
    const now = this.#now();
    this.#rooms.set(code, {
      code,
      id: backup.id,
      revision: backup.revision,
      justRestored: true,
      hostId: backup.hostId,
      members: backup.members.map((m) => ({
        ...m,
        connection: connections.get(m.id) ?? null,
        disconnectedAt: connections.get(m.id) || m.bot ? null : now,
        bot: m.bot ? { step: -1, timer: null } : null,
      })),
      watchers: current?.watchers ?? [],
      practice: backup.practice ?? false,
      turnSeconds: backup.turnSeconds ?? null,
      turn: null,
      game: backup.game,
      gameId: backup.gameId ?? backup.id,
      seatRequests: current?.seatRequests ?? [],
      lastActive: now,
    });
  }

  /** Something that must survive a restart has changed. */
  #changed(room: Room): void {
    room.revision += 1;
    room.justRestored = false;
    if (this.#sealer) {
      const backup: Backup = {
        savedAt: this.#now(),
        code: room.code,
        id: room.id,
        revision: room.revision,
        hostId: room.hostId,
        members: room.members.map(({ id, name, face, token, bot }) => ({
          id,
          name,
          face,
          token,
          bot: bot !== null,
        })),
        game: room.game,
        gameId: room.gameId,
        practice: room.practice,
        turnSeconds: room.turnSeconds,
      };
      const sealed = this.#sealer.seal(backup);
      for (const m of room.members) m.connection?.send({ type: 'backup', sealed });
    }
    this.#score(room);
    this.#broadcast(room);
  }

  #broadcast(room: Room): void {
    room.lastActive = this.#now();
    this.#startTurn(room);
    for (const p of [...room.members, ...room.watchers]) {
      p.connection?.send({ type: 'state', room: this.#stateFor(room, p.id) });
    }
    this.#wakeBots(room);
  }

  /** Start the clock when the game moves on. It stands still while nobody is here. */
  #startTurn(room: Room): void {
    const { game, turnSeconds } = room;
    const isOn = game && turnSeconds && !game.winner && room.members.some((m) => m.connection);
    if (isOn && room.turn?.step === game.step) return;
    stopTurn(room);
    if (!isOn) return;
    const seconds = turnSeconds + (game.step === 0 ? FIRST_MOVE_EXTRA_S : 0);
    const ms = seconds * this.#limits.timerSecondMs;
    room.turn = {
      step: game.step,
      endsAt: Date.now() + ms,
      timer: setTimeout(() => this.#timeUp(room), ms),
    };
  }

  /** The computer moves for everyone the game is still waiting for. */
  #timeUp(room: Room): void {
    room.turn = null;
    if (!room.game) return;
    const names: string[] = [];
    for (const id of getView(room.game, null).waitingOn) {
      const member = room.members.find((m) => m.id === id);
      const next = computerMove(room.game, id);
      if (!next) continue;
      room.game = next;
      if (member && !member.bot) names.push(member.name);
    }
    this.#changed(room);
    if (names.length === 0) return;
    for (const p of [...room.members, ...room.watchers]) {
      p.connection?.send({
        type: 'notice',
        message: 'Time ran out, so the computer moved for {names}.',
        values: { names: names.join(', ') },
      });
    }
  }

  /** Give each computer player that the game is waiting for one move, after a short think. */
  #wakeBots(room: Room): void {
    if (!room.game) return stopClocks(room);
    // With nobody watching, the game waits for people to come back.
    if (!room.members.some((m) => m.connection)) return;
    for (const member of room.members) {
      const { bot } = member;
      if (!bot) continue;
      const view = getView(room.game, member.id);
      if (bot.step === view.step || !view.waitingOn.includes(member.id)) continue;
      if (bot.timer) clearTimeout(bot.timer);
      bot.step = view.step;
      const [min, max] = this.#limits.botDelayMs;
      const wait = (min + Math.random() * (max - min)) * (room.practice ? PRACTICE_BOT_SLOWDOWN : 1);
      bot.timer = setTimeout(() => this.#playBot(room, member), wait);
    }
  }

  #playBot(room: Room, member: Member): void {
    const bot = member.bot!;
    bot.timer = null;
    const thoughtOf = bot.step;
    if (!room.game || !room.members.some((m) => m.connection)) {
      bot.step = -1; // Think again when someone is back.
      return;
    }
    if (room.game.step !== thoughtOf) return;
    const next = computerMove(room.game, member.id);
    if (!next) return;
    room.game = next;
    this.#changed(room);
  }

  #stateFor(room: Room, viewerId: string): RoomState {
    return {
      code: room.code,
      you: viewerId,
      watching: room.watchers.some((w) => w.id === viewerId),
      watchers: room.watchers.filter((w) => w.connection).map(({ id, name }) => ({ id, name })),
      practice: room.practice,
      turnSeconds: room.turnSeconds,
      msLeft: room.turn && Math.max(0, room.turn.endsAt - Date.now()),
      members: room.members.map((m) => ({
        id: m.id,
        name: m.name,
        connected: isPresent(m),
        isHost: m.id === room.hostId,
        isBot: m.bot !== null,
        face: m.face,
      })),
      seatRequests:
        viewerId === room.hostId
          ? room.seatRequests.map(({ id, playerId }) => ({ id, playerId }))
          : [],
      game: room.game ? getView(room.game, viewerId) : null,
    };
  }

  #seated(seat: Seat): { room: Room; member: Member } {
    const room = this.#rooms.get(seat.code);
    const member = room?.members.find((m) => m.id === seat.playerId);
    if (!room || !member) throw new RoomError('notInRoom', 'You are not in a room.');
    return { room, member };
  }

  #hostRoom(seat: Seat): Room {
    const { room, member } = this.#seated(seat);
    if (member.id !== room.hostId) throw new RoomError('notHost', 'Only the host can do that.');
    return room;
  }

  #find(rawCode: unknown): Room {
    const room = this.#rooms.get(normalCode(rawCode));
    if (!room) throw new RoomError('noRoom', 'No room has that code. Check it and try again.');
    return room;
  }

  #checkPasscode(typed: unknown): void {
    if (!this.#passcode) throw new RoomError('noRoom', 'This room is not open yet.');
    if (typeof typed !== 'string' || !sameToken(normalPasscode(typed), this.#passcode)) {
      throw new RoomError('badPasscode', 'That passcode is not right. Check it and try again.');
    }
  }

  #newCode(): string {
    for (;;) {
      let code = '';
      for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
      if (!this.#rooms.has(code)) return code;
    }
  }
}

/** Computer players are always there. */
function isPresent(member: Member): boolean {
  return member.bot !== null || member.connection !== null;
}

function stopTurn(room: Room): void {
  clearTimeout(room.turn?.timer);
  room.turn = null;
}

function stopClocks(room: Room): void {
  stopTurn(room);
  for (const { bot } of room.members) {
    if (!bot) continue;
    if (bot.timer) clearTimeout(bot.timer);
    bot.timer = null;
    bot.step = -1;
  }
}

/** The game after the computer has moved for this seat, or null if it found no move. */
function computerMove(game: GameState, playerId: string): GameState | null {
  const view = getView(game, playerId);
  // This runs on a timer, where an error would stop the whole server.
  try {
    const action = chooseAction(view);
    const result = action && applyAction(game, playerId, action);
    if (result?.ok) return result.state;
    console.error('The computer had no valid move:', view.phase, action);
  } catch (error) {
    console.error('The computer failed to move:', error);
  }
  return null;
}

/** Why this person may not chat or react now, or null if they may. */
function whySilent(game: GameState | null, id: string): string | null {
  if (!game || game.winner) return null;
  const player = game.players.find((p) => p.id === id);
  if (!player) return 'You can chat when this game is over.';
  if (!player.alive) return 'You are out, so please stay silent until the game is over.';
  const inSession = ['presidentLegislation', 'chancellorLegislation', 'vetoDecision'];
  if (inSession.includes(game.phase) && (id === game.presidentId || id === game.chancellorId)) {
    return 'The President and Chancellor can’t talk while they choose a policy.';
  }
  return null;
}

/** One line of text without control or invisible characters, or piles of accents. */
function cleanLine(raw: string): string {
  return (
    raw
      .normalize('NFKC')
      // Joiners hold some emoji together, so they may stay.
      .replace(/(?!\u200d)[\p{C}\s]+/gu, ' ')
      .replace(/(\p{M}{2})\p{M}+/gu, '$1')
      .trim()
  );
}

function isNameTaken(room: Room, name: string): boolean {
  return [...room.members, ...room.watchers].some(
    (p) => p.name.toLowerCase() === name.toLowerCase(),
  );
}

/** The name itself, or with a number if someone in the room has it. */
function freeName(room: Room, name: string): string {
  let free = name;
  for (let n = 2; isNameTaken(room, free); n++) {
    free = `${[...name].slice(0, MAX_NAME_LENGTH - 3).join('')} ${n}`;
  }
  return free;
}

function normalCode(raw: unknown): string {
  return typeof raw === 'string' ? raw.slice(0, 40).toUpperCase().replace(/[^A-Z]/g, '') : '';
}

/** Phones add capitals and spaces while typing, so neither counts. */
export function normalPasscode(raw: string): string {
  return raw.slice(0, 200).normalize('NFKC').replace(/\s+/g, '').toLowerCase();
}

function newToken(): string {
  return randomBytes(24).toString('base64url');
}

/** The portrait they asked for, or the first one nobody in the room has. */
function freeFace(room: Room, wanted: unknown): number {
  const taken = new Set(room.members.map((m) => m.face));
  const faces = Array.from({ length: FACES }, (_, i) => i).filter((i) => !taken.has(i));
  return faces.find((i) => i === wanted) ?? faces[0]!;
}
