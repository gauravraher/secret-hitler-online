// Keeps one live connection to the server and takes the seat back after a drop.
import { t } from './i18n.ts';
import type { ClientMessage, Friend, OpenSeat, RoomState, ScoreRow, ServerMessage } from '../../src/protocol.ts';

export interface SavedSeat {
  code: string;
  token: string;
}

export interface ChatLine {
  id: number;
  from: string;
  name: string;
  text?: string;
  reaction?: number;
}

export interface ConnectionState {
  status: 'connecting' | 'online' | 'offline';
  room: RoomState | null;
  /** Something to tell the player. The id changes each time, even for the same text. */
  notice: { id: number; text: string } | null;
  /** A started game whose absent players may include this person. */
  openSeats: { code: string; seats: OpenSeat[]; started: boolean; asked: boolean } | null;
  /** The private room's friends, once the passcode was right. */
  friends: Friend[] | null;
  /** The private room's scoreboard, best first. */
  scores: ScoreRow[] | null;
  /** This seat was opened in another tab or on another device. */
  movedAway: boolean;
  /** What was said since this page opened, oldest first. */
  chat: ChatLine[];
  /** When the time for the current move runs out, on this device's clock. */
  turnEndsAt: number | null;
  /** The player asked for something that is waiting for the site to answer. */
  isWaiting: boolean;
}

const SEAT_KEY = 'seat';
const BACKUP_KEY = 'backup';
const SCORES_KEY = 'scores';
/** What the browser sends must stay below the server's limit for one message. */
const MAX_SCORES_LENGTH = 110_000;
const PING_MS = 20_000;
const PONG_TIMEOUT_MS = 8_000;
const MAX_RETRY_MS = 8_000;
const MAX_CHAT_LINES = 100;

/** Storage can be missing or refused, for example in private browsing. */
export const store = {
  get<T>(key: string): T | null {
    try {
      return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
    } catch {
      return null;
    }
  },
  set(key: string, value: unknown): void {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Rejoining after a reload will not work, but play goes on.
    }
  },
};

function savedScores(): string[] {
  const copies = [store.get<string | string[]>(SCORES_KEY) ?? []].flat();
  let length = 0;
  return copies.slice(0, 5).filter((copy) => (length += copy.length) < MAX_SCORES_LENGTH);
}

export class GameConnection {
  state: ConnectionState = { status: 'connecting', room: null, notice: null, openSeats: null, friends: null, scores: null, movedAway: false, chat: [], turnEndsAt: null, isWaiting: false };
  #seat: SavedSeat | null = store.get<SavedSeat>(SEAT_KEY);
  #socket: WebSocket | null = null;
  #queued: ClientMessage | null = null;
  #retries = 0;
  #retryTimer = 0;
  #pongTimer = 0;
  /** The newest copy of the scoreboard, then any that the server could not open. */
  #scoreCopies: string[] = [];
  #notices = 0;
  #lines = 0;
  readonly #listener: (state: ConnectionState) => void;
  readonly #url: string;

  /** Pass the room code from the address, so an invite wins over a seat in another room. */
  constructor(
    url: string,
    invitedTo: string | null,
    listener: (state: ConnectionState) => void,
  ) {
    if (invitedTo && this.#seat?.code !== invitedTo) this.#seat = null;
    this.#url = url;
    this.#listener = listener;
    this.#open();
    setInterval(() => this.#ping(), PING_MS);
    // A phone freezes timers while locked, so check as soon as the player looks again.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.#checkNow();
    });
    window.addEventListener('online', () => this.#checkNow());
  }

  get seat(): SavedSeat | null {
    return this.#seat;
  }

  send(message: ClientMessage): void {
    if (this.#socket?.readyState === WebSocket.OPEN) {
      this.#socket.send(JSON.stringify(message));
    } else if (['create', 'practice', 'join', 'enter'].includes(message.type)) {
      this.#queued = message;
      this.#set({ isWaiting: true });
      this.#checkNow();
    } else {
      this.#notify(t('You are offline. Reconnecting now.'));
    }
  }

  /** Forget a request that is still waiting for a connection. */
  cancelWaiting(): void {
    this.#queued = null;
    this.#set({ isWaiting: false });
  }

  closeOpenSeats(): void {
    if (this.state.openSeats?.asked) this.send({ type: 'cancelAsk' });
    this.#set({ openSeats: null });
  }

  clearNotice(): void {
    this.#set({ notice: null });
  }

  /** Try again now instead of waiting for the next retry. */
  retry(): void {
    this.#checkNow();
  }

  /** Use the seat here again after it was opened somewhere else. */
  takeBack(): void {
    this.#seat = store.get<SavedSeat>(SEAT_KEY);
    this.#set({ movedAway: false });
    this.#open();
  }

  #set(change: Partial<ConnectionState>): void {
    this.state = { ...this.state, ...change };
    this.#listener(this.state);
  }

  #notify(text: string): void {
    this.#set({ notice: { id: ++this.#notices, text } });
  }

  /** The copy of this seat's room, if there is one. It must not be sent for another room. */
  #backup(): { backup?: string } {
    const saved = store.get<{ token: string; sealed: string }>(BACKUP_KEY);
    return saved && saved.token === this.#seat?.token ? { backup: saved.sealed } : {};
  }

  #saveSeat(seat: SavedSeat | null): void {
    this.#seat = seat;
    store.set(SEAT_KEY, seat);
    if (!seat) store.set(BACKUP_KEY, null);
  }

  #open(): void {
    clearTimeout(this.#retryTimer);
    clearTimeout(this.#pongTimer);
    const old = this.#socket;
    this.#socket = null;
    old?.close();

    // The free host wakes a sleeping site for a page request. A socket alone may not be enough.
    if (this.#retries > 0) fetch('/healthz', { cache: 'no-store' }).catch(() => {});
    const socket = new WebSocket(this.#url);
    this.#socket = socket;
    socket.onopen = () => {
      this.#retries = 0;
      if (this.#seat) socket.send(JSON.stringify({ type: 'resume', ...this.#seat, ...this.#backup() }));
      if (this.#queued && !this.#seat) socket.send(JSON.stringify(this.#queued));
      this.#queued = null;
      this.#set({ status: 'online', isWaiting: false });
    };
    socket.onmessage = (event) => {
      if (this.#socket === socket) this.#receive(JSON.parse(event.data as string));
    };
    socket.onclose = () => {
      if (this.#socket !== socket || this.state.movedAway) return;
      clearTimeout(this.#pongTimer);
      this.#set({ status: 'offline' });
      const wait = Math.min(MAX_RETRY_MS, 500 * 2 ** this.#retries++);
      this.#retryTimer = window.setTimeout(() => this.#open(), wait * (0.7 + Math.random() * 0.6));
    };
  }

  #receive(message: ServerMessage): void {
    switch (message.type) {
      case 'joined':
        this.#saveSeat({ code: message.code, token: message.token });
        // An earlier refusal, such as a wrong passcode, no longer matters.
        this.#set({ notice: null });
        break;
      case 'backup':
        store.set(BACKUP_KEY, { token: this.#seat?.token, sealed: message.sealed });
        break;
      case 'notice':
        this.#notify(t(message.message, message.values));
        break;
      case 'chat': {
        const { from, name, text, reaction } = message;
        const line = { id: ++this.#lines, from, name, text, reaction };
        this.#set({ chat: [...this.state.chat, line].slice(-MAX_CHAT_LINES) });
        break;
      }
      case 'friends':
        this.#set({ friends: message.friends, notice: null });
        this.#scoreCopies = savedScores();
        this.send({ type: 'scores', sealed: this.#scoreCopies });
        break;
      case 'scores':
        // An unread copy may hold real scores, so it is kept and offered again next time.
        this.#scoreCopies = [
          message.sealed,
          ...this.#scoreCopies.filter((_, i) => message.unread?.includes(i) ?? i > 0),
        ];
        store.set(SCORES_KEY, this.#scoreCopies);
        this.#set({ scores: message.rows });
        break;
      case 'openSeats':
        this.#set({ openSeats: { code: message.code, seats: message.seats, started: message.started, asked: false } });
        break;
      case 'seatAsked':
        if (this.state.openSeats) {
          this.#set({ openSeats: { ...this.state.openSeats, asked: true } });
        }
        break;
      case 'state':
        this.#set({
          room: message.room,
          openSeats: null,
          turnEndsAt: message.room.msLeft === null ? null : Date.now() + message.room.msLeft,
        });
        break;
      case 'removed':
        if (message.reason === 'replaced') {
          this.#set({ movedAway: true, room: null });
          break;
        }
        this.#saveSeat(null);
        this.#set({ room: null, chat: [] });
        if (message.reason === 'kicked') this.#notify(t('The host removed you from the room.'));
        if (message.reason === 'closed') this.#notify(t('Everyone has left, so the room has closed.'));
        break;
      case 'error':
        if (message.code === 'sessionExpired') {
          this.#saveSeat(null);
          this.#set({ room: null });
        }
        if (message.code === 'seatRefused') this.#set({ openSeats: null });
        // The newer screen is already on its way, so there is nothing to explain.
        if (message.code !== 'stale') this.#notify(t(message.message, message.values));
        break;
      case 'pong':
        clearTimeout(this.#pongTimer);
        break;
    }
  }

  #checkNow(): void {
    if (this.state.movedAway) return;
    if (this.#socket?.readyState === WebSocket.OPEN) this.#ping();
    else if (this.#socket?.readyState !== WebSocket.CONNECTING) this.#open();
  }

  #ping(): void {
    if (this.#socket?.readyState !== WebSocket.OPEN) return;
    this.#socket.send('{"type":"ping"}');
    clearTimeout(this.#pongTimer);
    this.#pongTimer = window.setTimeout(() => this.#open(), PONG_TIMEOUT_MS);
  }
}
