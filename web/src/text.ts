// Every sentence the game screens build from game data, in our own words.
import type {
  GameView,
  LogEntryView,
  Party,
  Policy,
  Power,
  Role,
  WinReason,
} from '../../src/engine/index.ts';

export const PARTY_NAME: Record<Party, string> = { liberal: 'Liberal', fascist: 'Fascist' };
export const ROLE_NAME: Record<Role, string> = {
  liberal: 'Liberal',
  fascist: 'Fascist',
  hitler: 'Hitler',
};

export const POWER_NAME: Record<Power, string> = {
  investigate: 'Investigate',
  specialElection: 'Special election',
  peek: 'Peek',
  execution: 'Execution',
};

export const POWER_HELP: Record<Power, string> = {
  investigate: 'The President secretly learns which party one player belongs to.',
  specialElection: 'The President picks who runs for President next.',
  peek: 'The President secretly looks at the next three policies.',
  execution: 'The President removes one player from the game.',
};

export const WIN_REASON: Record<WinReason, string> = {
  liberalPolicies: 'Five Liberal policies were enacted.',
  fascistPolicies: 'Six Fascist policies were enacted.',
  hitlerExecuted: 'Hitler was executed.',
  hitlerElected: 'Hitler was elected Chancellor after three Fascist policies.',
};

export function countPolicies(policies: Policy[]): string {
  const fascist = policies.filter((p) => p === 'fascist').length;
  const liberal = policies.length - fascist;
  return [liberal && `${liberal} Liberal`, fascist && `${fascist} Fascist`]
    .filter(Boolean)
    .join(', ');
}

export function nameOf(view: GameView, id: string | null): string {
  if (id !== null && id === view.viewerId) return 'You';
  return view.players.find((p) => p.id === id)?.name ?? 'Someone';
}

/** One line of the history. Null for events that need no line of their own. */
export function describeEvent(view: GameView, entry: LogEntryView): string | null {
  const name = (id: string | null) => nameOf(view, id);
  const object = (id: string | null) => (id === view.viewerId ? 'you' : name(id));
  switch (entry.type) {
    case 'gameStarted':
      return `Roles were dealt. ${name(entry.presidentId)} went first.`;
    case 'nominated':
      return `${name(entry.presidentId)} nominated ${object(entry.chancellorId)} for Chancellor.`;
    case 'voteResult': {
      const yes = entry.votes.filter((v) => v.ja).length;
      return `The vote ${entry.passed ? 'passed' : 'failed'}, ${yes} to ${entry.votes.length - yes}.`;
    }
    case 'notHitler':
      return `${name(entry.playerId)} ${entry.playerId === view.viewerId ? 'are' : 'is'} confirmed not Hitler.`;
    case 'presidentDrew':
      return `You drew ${countPolicies(entry.policies)}.`;
    case 'presidentDiscarded':
    case 'chancellorDiscarded':
      return `You discarded a ${PARTY_NAME[entry.policy]} policy.`;
    case 'chancellorReceived':
      return `You were handed ${countPolicies(entry.policies)}.`;
    case 'vetoProposed':
      return `${name(entry.chancellorId)} asked for a veto.`;
    case 'vetoRefused':
      return `${name(entry.presidentId)} refused the veto.`;
    case 'vetoed':
      return 'The veto was agreed. Both policies were discarded.';
    case 'policyEnacted':
      return entry.chaos
        ? `Three governments failed, so the top policy was enacted: ${PARTY_NAME[entry.policy]}.`
        : `A ${PARTY_NAME[entry.policy]} policy was enacted.`;
    case 'deckReshuffled':
      return `The discards were shuffled back in. ${entry.drawCount} policies in the deck.`;
    case 'investigated':
      return `${name(entry.presidentId)} investigated ${object(entry.targetId)}.`;
    case 'investigationResult':
      return `You learned that ${name(entry.targetId)} belongs to the ${PARTY_NAME[entry.party]} party.`;
    case 'peeked':
      return `${name(entry.presidentId)} looked at the next three policies.`;
    case 'peekResult':
      return `Next in the deck: ${entry.policies.map((p) => PARTY_NAME[p]).join(', ')}.`;
    case 'specialElection':
      return `${name(entry.presidentId)} chose ${object(entry.targetId)} to run for President next.`;
    case 'executed':
      return `${name(entry.presidentId)} executed ${object(entry.targetId)}.`;
    case 'gameOver':
      return `${PARTY_NAME[entry.winner]}s won. ${WIN_REASON[entry.reason]}`;
  }
}

export interface Prompt {
  title: string;
  detail: string;
  /** The game is waiting for this player. */
  mine: boolean;
}

/** What is happening now, and what this player should do about it. */
export function promptFor(view: GameView): Prompt {
  const mine = view.viewerId !== null && view.waitingOn.includes(view.viewerId);
  const president = nameOf(view, view.presidentId);
  const chancellor = nameOf(view, view.chancellorId);
  const say = (title: string, detail: string): Prompt => ({ title, detail, mine });
  switch (view.phase) {
    case 'nomination':
      return mine
        ? say('Pick your Chancellor', 'You are President. Tap a player to nominate them.')
        : say(`${president} is choosing a Chancellor`, 'You all vote next.');
    case 'voting': {
      const ballot = `President ${president}, Chancellor ${chancellor}`;
      const left = view.waitingOn.length;
      return mine
        ? say('Vote on this government', ballot)
        : say(`Waiting for ${left} ${left === 1 ? 'vote' : 'votes'}`, ballot);
    }
    case 'presidentLegislation':
      return mine
        ? say('Discard one policy', 'The other two go to your Chancellor. Nobody sees what you discard.')
        : say(`${president} is discarding a policy`, 'The Chancellor gets the other two.');
    case 'chancellorLegislation':
      return mine
        ? say('Enact one policy', 'The other is discarded in secret.')
        : say(`${chancellor} is choosing a policy to enact`, 'One of two will be enacted.');
    case 'vetoDecision':
      return mine
        ? say(`${chancellor} wants to veto`, 'If you agree, both policies go and the government counts as failed.')
        : say(
            `${president} is deciding on a veto`,
            view.chancellorId === view.viewerId
              ? 'If they refuse, you must enact one policy.'
              : `${chancellor} wants to reject both policies.`,
          );
    case 'investigate':
      return mine
        ? say('Investigate a player', 'Only you will see their party.')
        : say(`${president} is choosing someone to investigate`, 'Only the President sees the result.');
    case 'investigateResult':
      return mine
        ? say('Your investigation', 'You can tell the others the truth, or not.')
        : say(`${president} is reading a party card`, 'Ask what it says.');
    case 'peek':
      return mine
        ? say('The next three policies', 'Shown in the order they will be drawn.')
        : say(`${president} is looking at the next three policies`, 'Ask what is coming.');
    case 'specialElection':
      return mine
        ? say('Pick the next President', 'After that turn, play goes on from your left.')
        : say(`${president} is picking the next President`, 'Anyone else can be chosen.');
    case 'execution':
      return mine
        ? say('Execute a player', 'If it is Hitler, Liberals win. Otherwise the role stays secret.')
        : say(`${president} is choosing someone to execute`, 'If it is Hitler, Liberals win.');
    case 'gameOver':
      return say(
        view.winner ? `${PARTY_NAME[view.winner.team]}s win` : 'Game over',
        view.winner ? WIN_REASON[view.winner.reason] : '',
      );
  }
}

export const SEATS: Record<number, string> = {
  5: '3 Liberals, 1 Fascist and Hitler',
  6: '4 Liberals, 1 Fascist and Hitler',
  7: '4 Liberals, 2 Fascists and Hitler',
  8: '5 Liberals, 2 Fascists and Hitler',
  9: '5 Liberals, 3 Fascists and Hitler',
  10: '6 Liberals, 3 Fascists and Hitler',
};

export function roleGoal(view: GameView, role: Role): string {
  if (role === 'liberal') {
    return 'Pass five Liberal policies, or find Hitler and have them executed. You don’t know who to trust.';
  }
  if (role === 'fascist') return 'Protect Hitler, spread doubt and pass six Fascist policies.';
  const allies =
    view.players.length <= 6
      ? 'You and your ally know each other.'
      : 'Your allies know you, but you don’t know them.';
  return `Act like a Liberal. After three Fascist policies, you win if you are elected Chancellor. ${allies}`;
}

/** One election and everything that followed from it, for the history. */
export interface Round {
  number: number;
  presidentId: string;
  chancellorId: string;
  votes: { playerId: string; ja: boolean }[];
  passed: boolean;
  policy: Policy | null;
  /** Powers used, vetoes, and what this player privately saw. */
  notes: { text: string; private: boolean }[];
}

export function roundsOf(view: GameView): Round[] {
  const rounds: Round[] = [];
  for (const entry of view.log) {
    if (entry.type === 'voteResult') {
      rounds.push({
        number: rounds.length + 1,
        presidentId: entry.presidentId,
        chancellorId: entry.chancellorId,
        votes: entry.votes,
        passed: entry.passed,
        policy: null,
        notes: [],
      });
      continue;
    }
    const round = rounds.at(-1);
    if (!round || entry.type === 'nominated' || entry.type === 'gameOver') continue;
    if (entry.type === 'policyEnacted') {
      round.policy = entry.policy;
      if (!entry.chaos) continue;
    }
    const text = describeEvent(view, entry);
    if (text) round.notes.push({ text, private: entry.private });
  }
  return rounds;
}

export function roundNumber(view: GameView): number {
  const voted = view.log.filter((e) => e.type === 'voteResult').length;
  return view.phase === 'nomination' || view.phase === 'voting' ? voted + 1 : Math.max(1, voted);
}
