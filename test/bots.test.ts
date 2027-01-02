// How well the computer players judge the others, and that they only ever make valid moves.
import { expect, test } from 'vitest';
import { chooseAction } from '../server/botBrain.ts';
import { suspicionOf } from '../server/suspicion.ts';
import { applyAction, createGame, getView } from '../src/engine/index.ts';
import type { GameState } from '../src/engine/index.ts';

/** Plays with a fixed seed, calling `look` before each move. */
function play(players: number, seed: string, look: (state: GameState) => void = () => {}): GameState {
  let state = createGame({
    players: Array.from({ length: players }, (_, i) => ({ id: `p${i}`, name: `P${i}` })),
    seed,
  });
  let n = 0;
  const random = () => ((n = (n * 1103515245 + 12345 + seed.length) % 2 ** 31) / 2 ** 31);
  while (!state.winner) {
    look(state);
    const id = getView(state, null).waitingOn[0]!;
    const result = applyAction(state, id, chooseAction(getView(state, id), random)!);
    if (!result.ok) throw new Error(result.error.message);
    state = result.state;
  }
  return state;
}

test.each([5, 6, 7, 8, 9, 10])('%i computer players finish their games, and both sides can win', (n) => {
  const winners = new Set<string>();
  for (let i = 0; i < 12; i++) winners.add(play(n, `game ${i}`).winner!.team);
  expect([...winners].sort()).toEqual(['fascist', 'liberal']);
});

test('suspicion adds up, and respects what a seat knows for sure', () => {
  play(7, 'sums', (state) => {
    for (const p of state.players) {
      const { fascist, hitler } = suspicionOf(getView(state, p.id));
      const sum = (m: Map<string, number>) => [...m.values()].reduce((a, b) => a + b, 0);
      expect(sum(fascist)).toBeCloseTo(3);
      expect(sum(hitler)).toBeCloseTo(1);
      expect(fascist.get(p.id)).toBeCloseTo(p.role === 'liberal' ? 0 : 1);
      for (const other of state.players) {
        if (other.confirmedNotHitler) expect(hitler.get(other.id)).toBeCloseTo(0);
      }
    }
  });
});

test('by the end, Liberals suspect real Fascists more than each other', () => {
  let real = 0;
  let wrong = 0;
  for (let i = 0; i < 30; i++) {
    let last: GameState | null = null;
    play(7, `judge ${i}`, (state) => (last = state));
    const state = last! as GameState;
    for (const p of state.players.filter((q) => q.role === 'liberal')) {
      const { fascist } = suspicionOf(getView(state, p.id));
      const mean = (evil: boolean) => {
        const them = state.players.filter((q) => q.id !== p.id && (q.role !== 'liberal') === evil);
        return them.reduce((a, q) => a + fascist.get(q.id)!, 0) / them.length;
      };
      real += mean(true);
      wrong += mean(false);
    }
  }
  expect(real / wrong).toBeGreaterThan(1.3);
});
