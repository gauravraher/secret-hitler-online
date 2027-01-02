// Messages between the browser and the server. Shared by both sides.
import type { Action, GameView } from './engine/index.ts';

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 10;
export const MAX_NAME_LENGTH = 14;
/** How many player portraits there are. At least one for each seat. */
export const FACES = 10;
/** No vowels, or letters and digits that look alike, so codes are easy to read aloud. */
export const CODE_ALPHABET = 'BCDFGHJKMNPQRTVWXYZ';
export const CODE_LENGTH = 5;
/** A friend group's own room, always at the same address and opened with a passcode. */
export const PRIVATE_ROOM = 'NYE';
export const MAX_PASSCODE_LENGTH = 40;

/** The address that opens a room. */
export function roomPath(code: string): string {
  return code === PRIVATE_ROOM ? `/${code.toLowerCase()}` : `/room/${code}`;
}

export interface RoomMember {
  id: string;
  name: string;
  connected: boolean;
  isHost: boolean;
  /** Played by the server, not a person. */
  isBot: boolean;
  /** Which portrait they use. No two people in a room share one. */
  face: number;
}

/** Someone the private room already knows. Friend number n uses portrait FACES + n. */
export interface Friend {
  name: string;
  /** A WebP picture in base64. */
  picture: string;
}

/** One friend's results in the private room. Hitler's wins count as Fascist. */
export interface ScoreRow {
  name: string;
  face: number;
  games: number;
  liberalWins: number;
  fascistWins: number;
}

export interface OpenSeat {
  id: string;
  name: string;
  face: number;
}

export interface SeatRequest {
  id: string;
  /** The player whose seat is being asked for. */
  playerId: string;
}

export interface RoomState {
  code: string;
  you: string;
  members: RoomMember[];
  /** Only the host gets these: people asking to take back a seat on a new device. */
  seatRequests: SeatRequest[];
  /** Null while the room is in the lobby. */
  game: GameView | null;
}

export type ClientMessage =
  | { type: 'create'; name: string; face?: number }
  /** Unlocks the private room's list of friends, before picking who you are. */
  | { type: 'enter'; passcode: string }
  /** The passcode is only for the private room. */
  | { type: 'join'; code: string; name: string; face?: number; passcode?: string }
  | { type: 'resume'; code: string; token: string; backup?: string }
  /** This browser's copies of the scoreboard, sent once after each `friends`. */
  | { type: 'scores'; sealed?: string | string[] }
  /** Start one player's score again from zero. Private room, host only. */
  | { type: 'resetScore'; name: string }
  | { type: 'askSeat'; code: string; playerId: string }
  | { type: 'cancelAsk' }
  | { type: 'answerSeat'; requestId: string; accept: boolean }
  | { type: 'start' }
  | { type: 'action'; step: number; action: Action }
  /** Fill one empty seat with a computer player. Host only, in the lobby. */
  | { type: 'addBot' }
  | { type: 'kick'; playerId: string }
  | { type: 'leave' }
  | { type: 'backToLobby' }
  | { type: 'ping' };

export type ErrorCode =
  | 'badMessage'
  | 'badName'
  | 'nameTaken'
  | 'noRoom'
  | 'badPasscode'
  | 'roomFull'
  | 'gameInProgress'
  | 'sessionExpired'
  | 'notHost'
  | 'notEnoughPlayers'
  | 'notInRoom'
  | 'stale'
  | 'notAllowed'
  | 'seatRefused'
  | 'tooFast'
  | 'serverFull';

export type ServerMessage =
  /** Sent once on create or join. The token lets this browser rejoin the same seat. */
  | { type: 'joined'; code: string; playerId: string; token: string }
  /** The game has started, but these players are away. Someone may ask for their own seat back. */
  | { type: 'openSeats'; code: string; seats: OpenSeat[] }
  /** Only for people who have shown the private room's passcode. */
  | { type: 'friends'; friends: Friend[] }
  /**
   * The scoreboard, and a sealed copy of it for the browser to keep. In an answer, `unread` tells
   * which of the browser's own copies could not be opened, so it must not throw those away.
   */
  | { type: 'scores'; rows: ScoreRow[]; sealed: string; unread?: number[] }
  | { type: 'seatAsked' }
  /** A sealed copy of the room for the browser to keep, in case the server restarts. */
  | { type: 'backup'; sealed: string }
  | { type: 'notice'; message: string }
  | { type: 'state'; room: RoomState }
  | { type: 'error'; code: ErrorCode; message: string }
  /** The player is no longer in the room and should not try to resume. */
  | { type: 'removed'; reason: 'kicked' | 'left' | 'replaced' }
  | { type: 'pong' };
