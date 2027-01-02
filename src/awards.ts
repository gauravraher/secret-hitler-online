// Awards for the end of a game, worked out from its full history.
import { partyOf } from './engine/rules.ts';
import type { GameView, LogEntryView, Policy } from './engine/index.ts';

export type AwardId =
  | 'hunter'
  | 'liar'
  | 'eye'
  | 'agent'
  | 'unlucky'
  | 'popular'
  | 'agreeable'
  | 'picky';

export interface Award {
  id: AwardId;
  playerId: string;
  /** How many times they did it. */
  count: number;
}

const MAX_AWARDS = 4;

interface Tally {
  id: string;
  evil: boolean;
  timesElected: number;
  timesChancellor: number;
  yes: number;
  no: number;
  /** Votes on other people's governments, and how many of them were right. */
  judged: number;
  right: number;
  /** Times they gave up a Fascist policy as a Fascist Chancellor. */
  playedAlong: number;
  /** Times they drew three Fascist policies as a Liberal President. */
  badDraws: number;
  killedHitler: number;
}

/** At most four, each for a different player, the most interesting first. Needs a finished game. */
export function awardsFor(view: GameView): Award[] {
  const roles = new Map(view.players.map((p) => [p.id, p.role!]));
  const records = new Map<string, Tally>(
    view.players.map(({ id }) => [
      id,
      {
        id,
        evil: partyOf(roles.get(id)!) === 'fascist',
        timesElected: 0,
        timesChancellor: 0,
        yes: 0,
        no: 0,
        judged: 0,
        right: 0,
        playedAlong: 0,
        badDraws: 0,
        killedHitler: 0,
      },
    ]),
  );
  const of = (id: string) => records.get(id)!;
  let government: Extract<LogEntryView, { type: 'voteResult' }> | null = null;
  let hand: Policy[] = [];
  for (const event of view.log) {
    if (event.type === 'voteResult') {
      government = event;
      const isBad = of(event.presidentId).evil || of(event.chancellorId).evil;
      for (const { playerId, ja } of event.votes) {
        const voter = of(playerId);
        if (ja) voter.yes += 1;
        else voter.no += 1;
        if (playerId === event.presidentId || playerId === event.chancellorId) continue;
        voter.judged += 1;
        if (ja !== isBad) voter.right += 1;
      }
      if (event.passed) {
        of(event.presidentId).timesElected += 1;
        of(event.chancellorId).timesElected += 1;
        of(event.chancellorId).timesChancellor += 1;
      }
    }
    if (event.type === 'presidentDrew' && government) {
      const president = of(government.presidentId);
      if (!president.evil && event.policies.every((p) => p === 'fascist')) president.badDraws += 1;
    }
    if (event.type === 'chancellorReceived') hand = event.policies;
    if (event.type === 'chancellorDiscarded' && government) {
      const chancellor = of(government.chancellorId);
      const gaveUp = event.policy === 'fascist' && hand.includes('liberal');
      if (chancellor.evil && gaveUp) chancellor.playedAlong += 1;
    }
    if (event.type === 'executed' && roles.get(event.targetId) === 'hitler') {
      of(event.presidentId).killedHitler += 1;
    }
  }

  const contests: [AwardId, (r: Tally) => number][] = [
    ['hunter', (r) => r.killedHitler],
    ['liar', (r) => (r.evil && r.timesElected >= 2 ? r.timesElected : 0)],
    // The share that was right comes first, then how many votes that was.
    ['eye', (r) => (!r.evil && r.judged >= 3 && r.right / r.judged >= 0.6 ? r.right / r.judged + r.right / 1000 : 0)],
    ['agent', (r) => r.playedAlong],
    ['unlucky', (r) => r.badDraws],
    ['popular', (r) => (r.timesChancellor >= 2 ? r.timesChancellor : 0)],
    ['agreeable', (r) => (r.no === 0 && r.yes >= 3 ? r.yes : 0)],
    ['picky', (r) => (r.no >= 2 && r.no > r.yes ? r.no : 0)],
  ];
  const awards: Award[] = [];
  const taken = new Set<string>();
  for (const [id, score] of contests) {
    const best = [...records.values()]
      .filter((r) => !taken.has(r.id) && score(r) > 0)
      .sort((a, b) => score(b) - score(a))[0];
    if (!best || awards.length === MAX_AWARDS) continue;
    taken.add(best.id);
    awards.push({ id, playerId: best.id, count: id === 'eye' ? best.right : score(best) });
  }
  return awards;
}
