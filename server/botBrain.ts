// How a computer player thinks. It gets only the view its own seat may see, like anyone else.
import type { Action, GameView, PlayerView } from '../src/engine/index.ts';
import { rolesFor } from '../src/engine/rules.ts';
import { suspicionOf } from './suspicion.ts';

/** The bot's next move, or null when the game is not waiting for it. */
export function chooseAction(view: GameView, random: () => number = Math.random): Action | null {
  const me = view.players.find((p) => p.id === view.viewerId);
  if (!me?.role || !view.waitingOn.includes(me.id) || view.legalActions.length === 0) return null;
  const evil = me.role !== 'liberal';
  const danger = view.board.fascist >= 3;

  const known = suspicionOf(view);
  const fascist = (p: PlayerView) => known.fascist.get(p.id)!;
  const hitler = (p: PlayerView) => known.hitler.get(p.id)!;
  /** What the table thinks, without this seat's secrets. Fascists use it to blend in. */
  const publicly = evil ? suspicionOf(view, true) : known;
  const looksBad = (p: PlayerView) => publicly.fascist.get(p.id)!;
  const isAlly = (p: PlayerView) => p.id !== me.id && (p.role === 'fascist' || p.role === 'hitler');

  const choose = (ids: string[], score: (p: PlayerView) => number): string => {
    const options = view.players.filter((p) => ids.includes(p.id));
    // A little chance, so that equal choices are not always made in seat order.
    const scores = new Map(options.map((p) => [p, score(p) + random() * 0.08]));
    return options.reduce((best, p) => (scores.get(p)! > scores.get(best)! ? p : best)).id;
  };
  /** How much this bot would like someone to hold office. */
  const trust = (p: PlayerView): number => {
    if (evil) {
      if (danger && p.role === 'hitler') return 2;
      // An ally helps, but not one that the whole table already suspects.
      return (isAlly(p) && p.role !== 'hitler' ? 0.35 : 0) - looksBad(p) + random() * 0.3;
    }
    return -fascist(p) - (danger ? 2 * hitler(p) : 0);
  };

  for (const legal of view.legalActions) {
    switch (legal.type) {
      case 'nominate':
        return { type: 'nominate', targetId: choose(legal.targetIds, trust) };
      case 'vote': {
        const president = view.players.find((p) => p.isPresident)!;
        const chancellor = view.players.find((p) => p.isChancellor)!;
        if (me === president || me === chancellor) return { type: 'vote', ja: true };
        // What a Liberal in this seat would do. Fascists copy it unless there is much to win.
        const others = view.players.length - 1;
        const team = rolesFor(view.players.length).filter((role) => role !== 'liberal').length;
        const usual = team / others;
        const judge = evil ? publicly : known;
        const worry =
          (judge.fascist.get(president.id)! + judge.fascist.get(chancellor.id)!) / 2 / usual;
        const risk = danger ? judge.hitler.get(chancellor.id)! * others : 0;
        // A third failure hands the choice to chance, so most votes pass at that point.
        const patience = 1.2 + view.board.tracker * 0.2 + random() * 0.15;
        const ja = worry < patience && risk < 0.9 + view.board.tracker * 0.3;
        if (!evil) return { type: 'vote', ja };
        if (danger && chancellor.role === 'hitler') return { type: 'vote', ja: true };
        const helps = isAlly(president) || isAlly(chancellor);
        return { type: 'vote', ja: helps ? ja || random() < 0.45 : ja && random() < 0.85 };
      }
      case 'presidentDiscard':
      case 'chancellorDiscard': {
        const hand = view.myPolicies ?? [];
        const keep = evil && playsAlong(view, me, looksBad(me), random) ? 'liberal' : goalOf(me);
        const unwanted = hand.findIndex((policy) => policy !== keep);
        const veto = view.legalActions.some((a) => a.type === 'proposeVeto');
        if (veto && !hand.includes(goalOf(me))) return { type: 'proposeVeto' };
        return { type: legal.type, index: Math.max(0, unwanted) };
      }
      case 'proposeVeto':
        continue;
      case 'answerVeto': {
        // Liberals agree when there was nothing good in the hand.
        const hopeless = (view.myPolicies ?? []).every((p) => p !== goalOf(me));
        return { type: 'answerVeto', accept: hopeless };
      }
      case 'investigate':
        return {
          type: 'investigate',
          // The most is learned from someone who could be either.
          targetId: choose(legal.targetIds, (p) =>
            evil ? (isAlly(p) ? -1 : looksBad(p)) : -Math.abs(fascist(p) - 0.5),
          ),
        };
      case 'acknowledge':
        return { type: 'acknowledge' };
      case 'specialElection':
        return { type: 'specialElection', targetId: choose(legal.targetIds, trust) };
      case 'execute':
        return {
          type: 'execute',
          targetId: choose(legal.targetIds, (p) => {
            // Fascists remove whoever the table trusts most.
            if (evil) return isAlly(p) ? -5 : -looksBad(p);
            return 3 * hitler(p) + fascist(p);
          }),
        };
    }
  }
  return null;
}

const goalOf = (me: PlayerView) => (me.role === 'liberal' ? 'liberal' : 'fascist');

/** Whether a Fascist gives up a Fascist policy now to earn trust. */
function playsAlong(view: GameView, me: PlayerView, looksBad: number, random: () => number): boolean {
  const { liberal, fascist } = view.board;
  // One policy from the end, there is nothing left to hide.
  if (liberal === 4 || fascist === 5) return false;
  if (me.role === 'hitler') return random() < (fascist < 3 ? 0.55 : 0.35);
  return random() < (fascist < 2 ? 0.3 : 0.05) + (looksBad > 0.6 ? 0.1 : 0);
}
