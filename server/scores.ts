// The private room's scoreboard. The server has no lasting storage, so every friend's browser keeps
// a sealed copy of all finished games. Copies are joined game by game, which means that a copy from
// before the last few games adds what it has and never takes anything away.
import type { Role } from '../src/engine/index.ts';
import { FACES } from '../src/protocol.ts';
import type { Friend, ScoreRow } from '../src/protocol.ts';
import type { Sealer } from './seal.ts';

export interface GameRecord {
  id: string;
  /** When it ended, in seconds. */
  at: number;
  winner: 'liberal' | 'fascist';
  /** The people who played. Computer players are left out. */
  players: [name: string, role: Role][];
}

/** The oldest games go first. This many sealed games still fit in one message. */
export const MAX_GAMES = 1000;

export class Scores {
  #games = new Map<string, GameRecord>();
  /** When each player's score was last reset. Kept, so an older copy cannot undo a reset. */
  readonly #resets = new Map<string, number>();
  #sealed: string | null = null;
  readonly #sealers: [Sealer, ...Sealer[]];

  /** New copies use the first key. The others still open older copies. */
  constructor(...sealers: [Sealer, ...Sealer[]]) {
    this.#sealers = sealers;
  }

  /** True if this changed anything. */
  add(games: GameRecord[]): boolean {
    let changed = false;
    for (const game of games) {
      const known = this.#games.get(game.id);
      // The same game twice is one game: whoever recorded it first is right.
      if (known && known.at <= game.at) continue;
      this.#games.set(game.id, game);
      changed = true;
    }
    if (!changed) return false;
    this.#sealed = null;
    if (this.#games.size > MAX_GAMES) {
      const newest = [...this.#games.values()].sort((a, b) => b.at - a.at || (a.id < b.id ? -1 : 1));
      this.#games = new Map(newest.slice(0, MAX_GAMES).map((g) => [g.id, g]));
    }
    return true;
  }

  /**
   * Take in a browser's copy. Only this server can have made it, so its contents are sound.
   * True if it changed anything, and null if it could not be opened.
   */
  merge(sealed: unknown): boolean | null {
    const opened = this.#sealers.map((sealer) => sealer.open(sealed)).find((copy) => copy !== null);
    const copy = opened as { scores?: GameRecord[]; resets?: [name: string, at: number][] } | undefined;
    if (!copy?.scores) return null;
    let changed = this.add(copy.scores);
    for (const [name, at] of copy.resets ?? []) changed = this.reset(name, at) || changed;
    return changed;
  }

  /** Games that ended up to this time, in seconds, no longer count for this player. */
  reset(name: string, at: number): boolean {
    const key = name.toLowerCase();
    if ((this.#resets.get(key) ?? -1) >= at) return false;
    this.#resets.set(key, at);
    this.#sealed = null;
    return true;
  }

  seal(): string {
    this.#sealed ??= this.#sealers[0].seal({
      scores: [...this.#games.values()],
      resets: [...this.#resets],
    });
    return this.#sealed;
  }

  /** Best first. With a list of friends, guests play along but are not ranked. */
  rows(friends: Friend[]): ScoreRow[] {
    const rows = new Map<string, ScoreRow>();
    for (const game of this.#games.values()) {
      for (const [name, role] of game.players) {
        const key = name.toLowerCase();
        if (game.at <= (this.#resets.get(key) ?? -1)) continue;
        const friend = friends.findIndex((f) => f.name.toLowerCase() === key);
        if (friends.length > 0 && friend < 0) continue;
        let row = rows.get(key);
        if (!row) {
          row = {
            name: friends[friend]?.name ?? name,
            face: friend < 0 ? rows.size % FACES : FACES + friend,
            games: 0,
            liberalWins: 0,
            fascistWins: 0,
          };
          rows.set(key, row);
        }
        row.games += 1;
        const party = role === 'liberal' ? 'liberal' : 'fascist';
        if (party === game.winner) row[`${party}Wins`] += 1;
      }
    }
    const wins = (r: ScoreRow) => r.liberalWins + r.fascistWins;
    return [...rows.values()].sort(
      (a, b) => wins(b) - wins(a) || a.games - b.games || a.name.localeCompare(b.name),
    );
  }
}
