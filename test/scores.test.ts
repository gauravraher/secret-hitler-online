import { expect, test } from 'vitest';
import type { Role } from '../src/engine/index.ts';
import { MAX_GAMES, Scores } from '../server/scores.ts';
import type { GameRecord } from '../server/scores.ts';
import { Sealer } from '../server/seal.ts';

const sealer = new Sealer('one');
const game = (id: string, winner: 'liberal' | 'fascist', players: Record<string, Role>, at = 1) =>
  ({ id, at, winner, players: Object.entries(players) }) as GameRecord;
const bookOf = (...games: GameRecord[]) => {
  const book = new Scores(sealer);
  book.add(games);
  return book;
};

test('copies from different friends join into one scoreboard, in any order', () => {
  const a = game('a', 'liberal', { Ada: 'liberal', Ben: 'hitler' });
  const b = game('b', 'fascist', { ada: 'fascist', Ben: 'liberal', Guest: 'hitler' });
  const c = game('c', 'fascist', { Ada: 'liberal', Ben: 'hitler' });
  const friends = [{ name: 'Ada', picture: '' }, { name: 'Ben', picture: '' }];
  const expected = [
    { name: 'Ada', face: 10, games: 3, liberalWins: 1, fascistWins: 1 },
    { name: 'Ben', face: 11, games: 3, liberalWins: 0, fascistWins: 1 },
  ];
  const older = bookOf(a, b).seal();
  const newer = bookOf(b, c).seal();
  for (const copies of [[older, newer], [newer, older, older]]) {
    const book = new Scores(sealer);
    for (const copy of copies) book.merge(copy);
    expect(book.rows(friends)).toEqual(expected);
    expect(book.merge(older)).toBe(false);
  }
  // Without a list of friends, everyone is ranked.
  expect(bookOf(a, b).rows([]).map((r) => r.name).sort()).toEqual(['Ada', 'Ben', 'Guest']);
});

test('only a scoreboard sealed by this server counts', () => {
  const forged = new Scores(new Sealer('two'));
  forged.add([game('x', 'liberal', { Ada: 'liberal' })]);
  const book = new Scores(sealer);
  for (const bad of [forged.seal(), undefined, 'junk', sealer.seal({ code: 'NYE' })]) {
    expect(book.merge(bad)).toBeNull();
  }
  expect(book.rows([])).toEqual([]);
});

test('a full scoreboard drops the oldest games and still fits in a message', () => {
  const roles: Role[] = ['liberal', 'liberal', 'hitler', 'fascist', 'liberal', 'fascist'];
  const id = (i: number) => Buffer.from(`${Math.random()}`).subarray(2, 8).toString('hex') + i;
  const games = Array.from({ length: MAX_GAMES + 5 }, (_, i) =>
    game(
      id(i),
      i % 3 ? 'liberal' : 'fascist',
      Object.fromEntries(
        Array.from({ length: 10 }, (_, p) => [`Friend name ${p}`, roles[Math.floor(Math.random() * 6)]!]),
      ),
      1_800_000_000 + i * 2500,
    ),
  );
  const book = bookOf(...games);
  expect(book.rows([])[0]!.games).toBe(MAX_GAMES);
  expect(JSON.stringify({ type: 'scores', sealed: book.seal() }).length).toBeLessThan(120 * 1024);
});

test('a reset clears one player, and an older copy cannot bring the score back', () => {
  const players: Record<string, Role> = { Ada: 'liberal', Ben: 'liberal' };
  const book = bookOf(game('a', 'liberal', players, 10), game('b', 'liberal', players, 20));
  const old = book.seal();
  expect(book.reset('ADA', 20)).toBe(true);
  const games = (b: Scores) => Object.fromEntries(b.rows([]).map((r) => [r.name, r.games]));
  expect(games(book)).toEqual({ Ben: 2 });
  book.merge(old);
  expect(games(book)).toEqual({ Ben: 2 });

  // The same holds on a restarted server, whichever copy arrives first.
  book.add([game('c', 'fascist', players, 30)]);
  for (const copies of [[old, book.seal()], [book.seal(), old]]) {
    const next = new Scores(sealer);
    for (const copy of copies) next.merge(copy);
    expect(games(next)).toEqual({ Ada: 1, Ben: 3 });
  }
});

test('a new key still opens copies made with the old one', () => {
  const old = bookOf(game('a', 'liberal', { Ada: 'liberal' })).seal();
  const moved = new Scores(new Sealer('new'), sealer);
  expect(moved.merge(old)).toBe(true);
  const next = new Scores(new Sealer('new'));
  expect(next.merge(moved.seal())).toBe(true);
  expect(next.rows([])).toHaveLength(1);
});
