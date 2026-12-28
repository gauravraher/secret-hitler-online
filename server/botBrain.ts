// How a computer player thinks. It gets only the view its own seat may see, like anyone else.
import type { Action, GameView, PlayerView } from '../src/engine/index.ts';

/** The bot's next move, or null when the game is not waiting for it. */
export function chooseAction(view: GameView, random: () => number = Math.random): Action | null {
  const me = view.players.find((p) => p.id === view.viewerId);
  if (!me?.role || !view.waitingOn.includes(me.id) || view.legalActions.length === 0) return null;
  const evil = me.role !== 'liberal';
  const goal = evil ? 'fascist' : 'liberal';
  const danger = view.board.fascist >= 3;

  // How fascist each player looks from the public record, plus anything this seat privately knows.
  const suspicion = new Map(view.players.map((p) => [p.id, random() * 0.6]));
  const add = (id: string | null, amount: number) => {
    if (id !== null) suspicion.set(id, (suspicion.get(id) ?? 0) + amount);
  };
  for (const event of view.log) {
    if (event.type === 'policyEnacted' && !event.chaos) {
      const sign = event.policy === 'fascist' ? 1 : -1;
      add(event.presidentId, sign * 0.8);
      add(event.chancellorId, sign);
    }
    if (event.type === 'investigationResult') add(event.targetId, event.party === 'fascist' ? 9 : -9);
  }
  const looks = (p: PlayerView) => suspicion.get(p.id) ?? 0;
  const isAlly = (p: PlayerView) => p.role === 'fascist' || p.role === 'hitler';

  const choose = (ids: string[], score: (p: PlayerView) => number): string => {
    const options = view.players.filter((p) => ids.includes(p.id));
    return options.reduce((best, p) => (score(p) > score(best) ? p : best)).id;
  };
  /** How much this bot would like someone to hold office. */
  const trust = (p: PlayerView): number => {
    if (evil) {
      if (p.role === 'hitler') return danger ? 10 : 0.5;
      return (isAlly(p) ? 1.2 : 0) + random();
    }
    return -looks(p) + (danger && p.confirmedNotHitler ? 1.5 : 0);
  };

  for (const legal of view.legalActions) {
    switch (legal.type) {
      case 'nominate':
        return { type: 'nominate', targetId: choose(legal.targetIds, trust) };
      case 'vote': {
        const leaders = view.players.filter((p) => p.isPresident || p.isChancellor);
        if (leaders.some((p) => p.id === me.id)) return { type: 'vote', ja: true };
        const chancellor = leaders.find((p) => p.isChancellor);
        // A third failure hands the choice to chance, so most votes pass at that point.
        const pressure = view.board.tracker * 0.5;
        if (evil) {
          const wanted = danger && chancellor?.role === 'hitler';
          return { type: 'vote', ja: wanted || random() < (leaders.some(isAlly) ? 0.85 : 0.55) + pressure * 0.3 };
        }
        const worry =
          leaders.reduce((sum, p) => sum + looks(p), 0) / 2 +
          (danger && !chancellor?.confirmedNotHitler ? 0.35 : 0);
        return { type: 'vote', ja: worry < 0.9 + pressure };
      }
      case 'presidentDiscard':
      case 'chancellorDiscard': {
        const hand = view.myPolicies ?? [];
        // Early on, a fascist sometimes plays along to earn trust.
        const bluff = evil && view.board.fascist < 2 && view.board.liberal < 3 && random() < 0.35;
        const keep = bluff ? 'liberal' : goal;
        const unwanted = hand.findIndex((policy) => policy !== keep);
        const veto = view.legalActions.some((a) => a.type === 'proposeVeto');
        if (veto && !hand.includes(goal)) return { type: 'proposeVeto' };
        return { type: legal.type, index: Math.max(0, unwanted) };
      }
      case 'proposeVeto':
        continue;
      case 'answerVeto': {
        const chancellor = view.players.find((p) => p.isChancellor);
        return { type: 'answerVeto', accept: evil ? false : chancellor ? looks(chancellor) < 1.5 : true };
      }
      case 'investigate':
        return {
          type: 'investigate',
          targetId: choose(legal.targetIds, (p) => (evil && isAlly(p) ? -5 : looks(p))),
        };
      case 'acknowledge':
        return { type: 'acknowledge' };
      case 'specialElection':
        return { type: 'specialElection', targetId: choose(legal.targetIds, trust) };
      case 'execute':
        return {
          type: 'execute',
          targetId: choose(legal.targetIds, (p) => {
            if (evil) return isAlly(p) ? -10 : -looks(p);
            return looks(p) - (p.confirmedNotHitler ? 3 : 0);
          }),
        };
    }
  }
  return null;
}
