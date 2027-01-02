import { expect, test } from 'vitest';
import { awardsFor } from './awards.ts';
import { applyAction, createGame, getView } from './engine/index.ts';
import type { GameEvent, GameView, Role } from './engine/index.ts';

/** A finished game with only what awards look at. */
function finished(roles: Role[], events: GameEvent[]): GameView {
  const players = roles.map((role, i) => ({ id: `p${i}`, name: `P${i}`, role }));
  return {
    players,
    log: events.map((event, seq) => ({ seq, private: false, ...event })),
  } as unknown as GameView;
}

const vote = (president: number, chancellor: number, yes: number[], passed: boolean): GameEvent => ({
  type: 'voteResult',
  presidentId: `p${president}`,
  chancellorId: `p${chancellor}`,
  passed,
  votes: [0, 1, 2, 3, 4].map((i) => ({ playerId: `p${i}`, ja: yes.includes(i) })),
});

test('awards go to the players who earned them', () => {
  const view = finished(
    ['liberal', 'liberal', 'liberal', 'fascist', 'hitler'],
    [
      vote(0, 3, [0, 2, 3, 4], true),
      { type: 'presidentDrew', policies: ['fascist', 'fascist', 'fascist'] },
      vote(3, 4, [2, 3, 4], true),
      { type: 'chancellorReceived', policies: ['fascist', 'liberal'] },
      { type: 'chancellorDiscarded', policy: 'fascist' },
      vote(1, 0, [0, 1, 2], true),
      vote(4, 3, [3, 4], false),
      { type: 'executed', presidentId: 'p2', targetId: 'p4' },
    ],
  );
  expect(awardsFor(view)).toEqual([
    { id: 'hunter', playerId: 'p2', count: 1 },
    { id: 'liar', playerId: 'p3', count: 2 },
    { id: 'eye', playerId: 'p1', count: 3 },
    { id: 'agent', playerId: 'p4', count: 1 },
  ]);
});

test('a quiet game gives no awards', () => {
  expect(awardsFor(finished(['liberal', 'liberal', 'liberal', 'fascist', 'hitler'], []))).toEqual([]);
});

test('a real game gives at most four awards, each to someone else', () => {
  for (let i = 0; i < 20; i++) {
    let state = createGame({
      players: Array.from({ length: 8 }, (_, n) => ({ id: `p${n}`, name: `P${n}` })),
      seed: `awards ${i}`,
    });
    let n = i;
    while (!state.winner) {
      const id = getView(state, null).waitingOn[0]!;
      const legal = getView(state, id).legalActions.at(-1)!;
      n += 1;
      const result = applyAction(
        state,
        id,
        'targetIds' in legal
          ? { type: legal.type, targetId: legal.targetIds[n % legal.targetIds.length]! }
          : legal.type === 'vote'
            ? { type: 'vote', ja: n % 4 > 0 }
            : legal.type === 'answerVeto'
              ? { type: 'answerVeto', accept: n % 2 > 0 }
              : 'handSize' in legal
                ? { type: legal.type, index: 0 }
                : { type: legal.type },
      );
      if (!result.ok) throw new Error(result.error.message);
      state = result.state;
    }
    const awards = awardsFor(getView(state, 'p0'));
    expect(awards.length).toBeLessThanOrEqual(4);
    expect(new Set(awards.map((a) => a.playerId)).size).toBe(awards.length);
    for (const a of awards) expect(Number.isInteger(a.count)).toBe(true);
  }
});
