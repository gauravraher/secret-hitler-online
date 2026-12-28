// Rooms: who is in them, who is connected, and the game they are playing.
// Knows nothing about sockets. A connection is anything with a send method.
import { randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { applyAction, createGame, getView } from '../src/engine/index.ts';
import type { Action, GameState } from '../src/engine/index.ts';
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PLAYERS,
  MIN_PLAYERS,
} from '../src/protocol.ts';
import type { ErrorCode, RoomState, ServerMessage } from '../src/protocol.ts';

export interface Connection {
  send(message: ServerMessage): void;
}

interface Member {
  id: string;
  name: string;
  token: string;
  connection: Connection | null;
  disconnectedAt: number | null;
}

interface Room {
  code: string;
  hostId: string;
  members: Member[];
  game: GameState | null;
  lastActive: number;
}

export interface Seat {
  code: string;
  playerId: string;
}

export class RoomError extends Error {
  readonly code: ErrorCode;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export interface RoomLimits {
  maxRooms: number;
  /** A lobby seat is given up after this long without a connection. */
  lobbyGraceMs: number;
  /** Someone else becomes host after the host has been away this long. */
  hostGraceMs: number;
  /** A room is deleted after this long with nobody connected. */
  emptyRoomMs: number;
}

const DEFAULT_LIMITS: RoomLimits = {
  maxRooms: 500,
  lobbyGraceMs: 2 * 60_000,
  hostGraceMs: 30_000,
  emptyRoomMs: 60 * 60_000,
};

export function cleanName(raw: unknown): string {
  if (typeof raw !== 'string') throw new RoomError('badName', 'Enter a name.');
  // Control and invisible formatting characters could make two names look the same.
  const name = raw.normalize('NFKC').replace(/[\p{C}\s]+/gu, ' ').trim();
  if (!name) throw new RoomError('badName', 'Enter a name.');
  if ([...name].length > MAX_NAME_LENGTH) {
    throw new RoomError('badName', `Use at most ${MAX_NAME_LENGTH} characters for your name.`);
  }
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
  readonly #now: () => number;

  constructor(limits: Partial<RoomLimits> = {}, now: () => number = Date.now) {
    this.#limits = { ...DEFAULT_LIMITS, ...limits };
    this.#now = now;
  }

  get size(): number {
    return this.#rooms.size;
  }

  create(rawName: unknown, connection: Connection): Seat {
    const name = cleanName(rawName);
    if (this.#rooms.size >= this.#limits.maxRooms) {
      throw new RoomError('serverFull', 'The site is full right now. Try again in a few minutes.');
    }
    const room: Room = {
      code: this.#newCode(),
      hostId: '',
      members: [],
      game: null,
      lastActive: this.#now(),
    };
    this.#rooms.set(room.code, room);
    return this.#addMember(room, name, connection);
  }

  join(rawCode: unknown, rawName: unknown, connection: Connection): Seat {
    const room = this.#find(rawCode);
    const name = cleanName(rawName);
    if (room.game) {
      throw new RoomError('gameInProgress', 'That game has already started.');
    }
    if (room.members.length >= MAX_PLAYERS) {
      throw new RoomError('roomFull', `That room already has ${MAX_PLAYERS} players.`);
    }
    if (room.members.some((m) => m.name.toLowerCase() === name.toLowerCase())) {
      throw new RoomError('nameTaken', 'Someone in the room already has that name.');
    }
    return this.#addMember(room, name, connection);
  }

  /** Take back a seat after a dropped connection, a reload or a closed tab. */
  resume(rawCode: unknown, token: unknown, connection: Connection): Seat {
    const room = this.#rooms.get(normalCode(rawCode));
    const member =
      typeof token === 'string' ? room?.members.find((m) => sameToken(m.token, token)) : undefined;
    if (!room || !member) {
      throw new RoomError('sessionExpired', 'That room has closed or your seat was given up.');
    }
    const previous = member.connection;
    member.connection = connection;
    member.disconnectedAt = null;
    if (previous && previous !== connection) previous.send({ type: 'removed', reason: 'replaced' });
    this.#broadcast(room);
    return { code: room.code, playerId: member.id };
  }

  disconnect(seat: Seat, connection: Connection): void {
    const room = this.#rooms.get(seat.code);
    const member = room?.members.find((m) => m.id === seat.playerId);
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
      throw new RoomError('notEnoughPlayers', `You need at least ${MIN_PLAYERS} players.`);
    }
    room.game = createGame({
      players: room.members.map(({ id, name }) => ({ id, name })),
      seed: randomBytes(16).toString('hex'),
    });
    this.#broadcast(room);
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
    this.#broadcast(room);
  }

  /** The host can do this at any time, so a player who never returns cannot trap the others. */
  backToLobby(seat: Seat): void {
    const room = this.#hostRoom(seat);
    room.game = null;
    // Seats left empty during the game get a fresh grace period in the lobby.
    for (const m of room.members) if (m.disconnectedAt !== null) m.disconnectedAt = this.#now();
    this.#broadcast(room);
  }

  kick(seat: Seat, playerId: unknown): void {
    const room = this.#hostRoom(seat);
    if (room.game) throw new RoomError('notAllowed', 'You can only remove players in the lobby.');
    const target = room.members.find((m) => m.id === playerId);
    if (!target || target.id === seat.playerId) {
      throw new RoomError('notAllowed', 'That player cannot be removed.');
    }
    target.connection?.send({ type: 'removed', reason: 'kicked' });
    this.#removeMember(room, target.id);
  }

  leave(seat: Seat): void {
    const { room, member } = this.#seated(seat);
    if (room.game && getView(room.game, null).phase !== 'gameOver') {
      throw new RoomError('notAllowed', 'You can leave once the game is over.');
    }
    member.connection?.send({ type: 'removed', reason: 'left' });
    this.#removeMember(room, member.id);
  }

  /** Drop abandoned seats and rooms, and replace a missing host. Call this every so often. */
  sweep(): void {
    const now = this.#now();
    for (const room of [...this.#rooms.values()]) {
      if (room.members.some((m) => m.connection)) room.lastActive = now;
      if (now - room.lastActive > this.#limits.emptyRoomMs) {
        this.#rooms.delete(room.code);
        continue;
      }
      // With nobody connected, keep every seat until the room itself expires.
      const connected = room.members.find((m) => m.connection);
      if (!connected) continue;
      const host = room.members.find((m) => m.id === room.hostId);
      if (host?.disconnectedAt != null && now - host.disconnectedAt > this.#limits.hostGraceMs) {
        room.hostId = connected.id;
        this.#broadcast(room);
      }
      if (room.game) continue;
      const gone = room.members.filter(
        (m) => m.disconnectedAt !== null && now - m.disconnectedAt > this.#limits.lobbyGraceMs,
      );
      for (const m of gone) this.#removeMember(room, m.id);
    }
  }

  #addMember(room: Room, name: string, connection: Connection): Seat {
    const member: Member = {
      id: randomUUID(),
      name,
      token: randomBytes(24).toString('base64url'),
      connection,
      disconnectedAt: null,
    };
    room.members.push(member);
    room.hostId ||= member.id;
    connection.send({
      type: 'joined',
      code: room.code,
      playerId: member.id,
      token: member.token,
    });
    this.#broadcast(room);
    return { code: room.code, playerId: member.id };
  }

  #removeMember(room: Room, id: string): void {
    room.members = room.members.filter((m) => m.id !== id);
    if (room.members.length === 0) {
      this.#rooms.delete(room.code);
      return;
    }
    if (room.hostId === id) {
      room.hostId = (room.members.find((m) => m.connection) ?? room.members[0]!).id;
    }
    this.#broadcast(room);
  }

  #broadcast(room: Room): void {
    room.lastActive = this.#now();
    for (const m of room.members) {
      m.connection?.send({ type: 'state', room: this.#stateFor(room, m) });
    }
  }

  #stateFor(room: Room, viewer: Member): RoomState {
    return {
      code: room.code,
      you: viewer.id,
      members: room.members.map((m) => ({
        id: m.id,
        name: m.name,
        connected: m.connection !== null,
        isHost: m.id === room.hostId,
      })),
      game: room.game ? getView(room.game, viewer.id) : null,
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

  #newCode(): string {
    for (;;) {
      let code = '';
      for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
      if (!this.#rooms.has(code)) return code;
    }
  }
}

function normalCode(raw: unknown): string {
  return typeof raw === 'string' ? raw.slice(0, 40).toUpperCase().replace(/[^A-Z]/g, '') : '';
}
