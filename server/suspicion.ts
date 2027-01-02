// Works out who is likely to be what, from everything one seat can see. It tries every way the
// roles could have been dealt and asks how well each one explains what happened in the game.
import { HITLER_ZONE, rolesFor } from '../src/engine/rules.ts';
import type { GameView, Policy, Vote } from '../src/engine/index.ts';

export interface Suspicion {
  /** Chance from 0 to 1 that this player is on the Fascist team. */
  fascist: Map<string, number>;
  /** Chance that this player is Hitler. */
  hitler: Map<string, number>;
}

interface Deal {
  hitler: number;
  /** Seats on the Fascist team, Hitler included. */
  team: Set<number>;
}


/** One government, from its nomination to its policy. */
interface Government {
  presidentId: string;
  chancellorId: string;
  /** Hitler would have won the game as its Chancellor. */
  inDanger: boolean;
  /** Empty until everyone has voted. */
  votes: Vote[];
  policy: Policy | null;
  /** What this seat saw as President or Chancellor. Null if it was neither. */
  drew: Policy[] | null;
  received: Policy[] | null;
}

/**
 * How often each pair of President and Chancellor ends up with a Fascist policy. Even an honest
 * pair is sometimes dealt three, and a Fascist pair sometimes plays along to look innocent.
 */
const FASCIST_POLICY = { none: 0.27, one: 0.7, both: 0.88 };

/** `asOutsider` ignores what this seat knows in secret, to see how the table judges it. */
export function suspicionOf(view: GameView, asOutsider = false): Suspicion {
  const ids = view.players.map((p) => p.id);
  const seat = new Map(ids.map((id, i) => [id, i]));
  const governments = governmentsOf(view);
  const weights = new Map<Deal, number>();
  let total = 0;
  for (const deal of dealsFor(ids.length)) {
    if (!isPossible(view, deal, asOutsider)) continue;
    let weight = 1;
    for (const government of governments) {
      weight *= likelihood(government, deal, seat, asOutsider ? null : view.viewerId);
    }
    weights.set(deal, weight);
    total += weight;
  }
  const fascist = new Map(ids.map((id) => [id, 0]));
  const hitler = new Map(ids.map((id) => [id, 0]));
  for (const [deal, weight] of weights) {
    const share = weight / total;
    for (const i of deal.team) fascist.set(ids[i]!, fascist.get(ids[i]!)! + share);
    hitler.set(ids[deal.hitler]!, hitler.get(ids[deal.hitler]!)! + share);
  }
  return { fascist, hitler };
}

const deals = new Map<number, Deal[]>();

function dealsFor(players: number): Deal[] {
  let all = deals.get(players);
  if (!all) {
    const size = rolesFor(players).filter((role) => role !== 'liberal').length;
    all = [];
    for (let bits = 0; bits < 1 << players; bits++) {
      const team = Array.from({ length: players }, (_, i) => i).filter((i) => bits & (1 << i));
      if (team.length !== size) continue;
      for (const hitler of team) all.push({ hitler, team: new Set(team) });
    }
    deals.set(players, all);
  }
  return all;
}

function isPossible(view: GameView, deal: Deal, asOutsider: boolean): boolean {
  return view.players.every((p, i) => {
    if (p.confirmedNotHitler && deal.hitler === i) return false;
    if (asOutsider) return true;
    if (p.role && (p.role === 'hitler') !== (deal.hitler === i)) return false;
    return !p.party || (p.party === 'fascist') === deal.team.has(i);
  });
}

function governmentsOf(view: GameView): Government[] {
  const all: Government[] = [];
  let fascistPolicies = 0;
  for (const event of view.log) {
    if (event.type === 'nominated') {
      const { presidentId, chancellorId } = event;
      const inDanger = fascistPolicies >= HITLER_ZONE;
      all.push({ presidentId, chancellorId, inDanger, votes: [], policy: null, drew: null, received: null });
    }
    if (event.type === 'policyEnacted' && event.policy === 'fascist') fascistPolicies += 1;
    const last = all.at(-1);
    if (!last) continue;
    if (event.type === 'voteResult') last.votes = event.votes;
    if (event.type === 'presidentDrew') last.drew = event.policies;
    if (event.type === 'chancellorReceived') last.received = event.policies;
    if (event.type === 'policyEnacted' && !event.chaos) last.policy = event.policy;
  }
  return all;
}

function likelihood(
  { presidentId, chancellorId, inDanger, votes, policy, drew, received }: Government,
  deal: Deal,
  seat: Map<string, number>,
  viewerId: string | null,
): number {
  const president = seat.get(presidentId)!;
  const chancellor = seat.get(chancellorId)!;
  const bad = Number(deal.team.has(president)) + Number(deal.team.has(chancellor));
  let result = 1;

  // Fascists like to nominate each other, and Hitler above all once that wins the game.
  const knowsTeam = (i: number) => deal.team.has(i) && (i !== deal.hitler || deal.team.size === 2);
  if (knowsTeam(president)) {
    if (inDanger && chancellor === deal.hitler) result *= 3;
    else result *= deal.team.has(chancellor) ? 1.2 : 0.75;
  }

  if (policy) {
    const isFascist = policy === 'fascist';
    if (viewerId === chancellorId && received) {
      // Two Fascist policies from the President: bad luck for a Liberal, a habit for a Fascist.
      const both = received.every((p) => p === 'fascist');
      const chance = deal.team.has(president) ? 0.7 : 0.27;
      result *= both ? chance : 1 - chance;
    } else if (viewerId === presidentId && drew) {
      // This seat knows if the Chancellor had a choice.
      const liberals = drew.filter((p) => p === 'liberal').length;
      if (liberals > 0 && liberals < 3) {
        const chance = deal.team.has(chancellor) ? 0.7 : 0.04;
        result *= isFascist ? chance : 1 - chance;
      }
    } else {
      const chance = [FASCIST_POLICY.none, FASCIST_POLICY.one, FASCIST_POLICY.both][bad]!;
      result *= isFascist ? chance : 1 - chance;
    }
  }

  // Fascists know who their friends are, so their votes lean towards governments with one in it.
  // Hitler often knows nobody, and votes like a Liberal.
  for (const { playerId, ja } of votes) {
    const voter = seat.get(playerId)!;
    if (voter === president || voter === chancellor || !knowsTeam(voter)) continue;
    const lean = bad > 0 ? 1.2 : 0.8;
    result *= ja ? lean : 2 - lean;
  }
  return result;
}
