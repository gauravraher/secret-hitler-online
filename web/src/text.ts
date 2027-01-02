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
import type { Award, AwardId } from '../../src/awards.ts';
import type { RoomState } from '../../src/protocol.ts';
import { t } from './i18n.ts';


/** The strings in this block are kept in English, and translated where they are shown. */
const PARTY = { liberal: 'Liberal', fascist: 'Fascist' };
const ROLE = { ...PARTY, hitler: 'Hitler' };
const POWER: Record<Power, string> = {
  investigate: 'Investigate',
  specialElection: 'Special election',
  peek: 'Peek',
  execution: 'Execution',
};
const HELP: Record<Power, string> = {
  investigate: 'The President secretly learns which party one player belongs to.',
  specialElection: 'The President picks who runs for President next.',
  peek: 'The President secretly looks at the next three policies.',
  execution: 'The President removes one player from the game.',
};
const REASON: Record<WinReason, string> = {
  liberalPolicies: 'Five Liberal policies were enacted.',
  fascistPolicies: 'Six Fascist policies were enacted.',
  hitlerExecuted: 'Hitler was executed.',
  hitlerElected: 'Hitler was elected Chancellor after three Fascist policies.',
};
const WIN = { liberal: 'Liberals win', fascist: 'Fascists win' };
const PASSED = { liberal: 'A Liberal policy passed', fascist: 'A Fascist policy passed' };

export const partyName = (party: Party): string => t(PARTY[party]);
export const roleName = (role: Role): string => t(ROLE[role]);
export const powerName = (power: Power): string => t(POWER[power]);
export const powerHelp = (power: Power): string => t(HELP[power]);
export const winReason = (reason: WinReason): string => t(REASON[reason]);
export const winTitle = (party: Party): string => t(WIN[party]);
export const passedTitle = (party: Party): string => t(PASSED[party]);

export function countPolicies(policies: Policy[]): string {
  const fascist = policies.filter((p) => p === 'fascist').length;
  const liberal = policies.length - fascist;
  return [liberal && t('{n} Liberal', { n: liberal }), fascist && t('{n} Fascist', { n: fascist })]
    .filter(Boolean)
    .join(', ');
}

export function nameOf(view: GameView, id: string | null): string {
  if (id !== null && id === view.viewerId) return t('You');
  return view.players.find((p) => p.id === id)?.name ?? t('Someone');
}

/** One line of the history. Null for events that need no line of their own. */
export function describeEvent(view: GameView, entry: LogEntryView): string | null {
  const name = (id: string | null) => nameOf(view, id);
  const isMe = (id: string) => id === view.viewerId;
  /** Who did something to whom. "You" needs its own sentence in most languages. */
  const between = (from: string, to: string, texts: [both: string, byMe: string, toMe: string]) =>
    t(texts[isMe(from) ? 1 : isMe(to) ? 2 : 0], { a: name(from), b: name(to) });
  switch (entry.type) {
    case 'gameStarted':
    case 'nominated':
    case 'voteResult':
    case 'gameOver':
      return null;
    case 'notHitler':
      return isMe(entry.playerId)
        ? t('You are confirmed not Hitler.')
        : t('{name} is confirmed not Hitler.', { name: name(entry.playerId) });
    case 'presidentDrew':
      return view.viewerId === null || view.phase === 'gameOver'
        ? t('The President drew: {policies}.', { policies: countPolicies(entry.policies) })
        : t('You drew {policies}.', { policies: countPolicies(entry.policies) });
    case 'presidentDiscarded':
      return entry.policy === 'liberal'
        ? t('The President discarded a Liberal policy.')
        : t('The President discarded a Fascist policy.');
    case 'chancellorDiscarded':
      return entry.policy === 'liberal'
        ? t('The Chancellor discarded a Liberal policy.')
        : t('The Chancellor discarded a Fascist policy.');
    case 'chancellorReceived':
      return t('The Chancellor was handed: {policies}.', { policies: countPolicies(entry.policies) });
    case 'vetoProposed':
      return isMe(entry.chancellorId)
        ? t('You asked for a veto.')
        : t('{name} asked for a veto.', { name: name(entry.chancellorId) });
    case 'vetoRefused':
      return isMe(entry.presidentId)
        ? t('You refused the veto.')
        : t('{name} refused the veto.', { name: name(entry.presidentId) });
    case 'vetoed':
      return t('The veto was agreed. Both policies were discarded.');
    case 'policyEnacted':
      if (!entry.chaos) return `${passedTitle(entry.policy)}.`;
      return entry.policy === 'liberal'
        ? t('Three governments failed, so the top policy was enacted: Liberal.')
        : t('Three governments failed, so the top policy was enacted: Fascist.');
    case 'deckReshuffled':
      return t('The discards were shuffled back in. Policies in the deck: {n}.', { n: entry.drawCount });
    case 'investigated':
      return between(entry.presidentId, entry.targetId, [
        '{a} investigated {b}.',
        'You investigated {b}.',
        '{a} investigated you.',
      ]);
    case 'investigationResult':
      return entry.party === 'liberal'
        ? t('The party card of {name} says Liberal.', { name: name(entry.targetId) })
        : t('The party card of {name} says Fascist.', { name: name(entry.targetId) });
    case 'peeked':
      return isMe(entry.presidentId)
        ? t('You looked at the next three policies.')
        : t('{name} looked at the next three policies.', { name: name(entry.presidentId) });
    case 'peekResult':
      return t('Next in the deck: {policies}.', { policies: entry.policies.map(partyName).join(', ') });
    case 'specialElection':
      return between(entry.presidentId, entry.targetId, [
        '{a} chose {b} to run for President next.',
        'You chose {b} to run for President next.',
        '{a} chose you to run for President next.',
      ]);
    case 'executed':
      return between(entry.presidentId, entry.targetId, [
        '{a} executed {b}.',
        'You executed {b}.',
        '{a} executed you.',
      ]);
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
  const values = {
    president: nameOf(view, view.presidentId),
    chancellor: nameOf(view, view.chancellorId),
  };
  const say = (title: string, detail: string): Prompt => ({
    title: t(title, values),
    detail: t(detail, values),
    mine,
  });
  switch (view.phase) {
    case 'nomination':
      return mine
        ? say('Pick your Chancellor', 'You are President. Tap a player to nominate them.')
        : say('{president} is choosing a Chancellor', 'You all vote next.');
    case 'voting':
      return mine
        ? say('Vote on this government', 'President: {president}. Chancellor: {chancellor}.')
        : {
            ...say('', 'President: {president}. Chancellor: {chancellor}.'),
            title: t('Votes still missing: {n}', { n: view.waitingOn.length }),
          };
    case 'presidentLegislation':
      return mine
        ? say('Discard one policy', 'The other two go to your Chancellor. Nobody sees what you discard.')
        : say('{president} is discarding a policy', 'The Chancellor gets the other two.');
    case 'chancellorLegislation':
      return mine
        ? say('Enact one policy', 'The other is discarded in secret.')
        : say('{chancellor} is choosing a policy to enact', 'One of two will be enacted.');
    case 'vetoDecision':
      if (mine) {
        return say('{chancellor} wants to veto', 'If you agree, both policies go and the government counts as failed.');
      }
      return view.chancellorId === view.viewerId
        ? say('{president} is deciding on a veto', 'If they refuse, you must enact one policy.')
        : say('{president} is deciding on a veto', '{chancellor} wants to reject both policies.');
    case 'investigate':
      return mine
        ? say('Investigate a player', 'Only you will see their party.')
        : say('{president} is choosing someone to investigate', 'Only the President sees the result.');
    case 'investigateResult':
      return mine
        ? say('Your investigation', 'You can tell the others the truth, or not.')
        : say('{president} is reading a party card', 'Ask what it says.');
    case 'peek':
      return mine
        ? say('The next three policies', 'Shown in the order they will be drawn.')
        : say('{president} is looking at the next three policies', 'Ask what is coming.');
    case 'specialElection':
      return mine
        ? say('Pick the next President', 'After that turn, play goes on from your left.')
        : say('{president} is picking the next President', 'Anyone else can be chosen.');
    case 'execution':
      return mine
        ? say('Execute a player', 'If it is Hitler, Liberals win. Otherwise the role stays secret.')
        : say('{president} is choosing someone to execute', 'If it is Hitler, Liberals win.');
    case 'gameOver':
      return say('Game over', '');
  }
}

/** Why you may not chat now, or null if you may. The server has the last word. */
export function whySilent(room: RoomState): string | null {
  const { game } = room;
  if (!game || game.winner) return null;
  if (room.watching) return t('You can chat when this game is over.');
  const me = game.players.find((p) => p.id === room.you);
  if (!me?.alive) return t('You are out, so please stay silent until the game is over.');
  const inSession = ['presidentLegislation', 'chancellorLegislation', 'vetoDecision'];
  if (inSession.includes(game.phase) && (me.isPresident || me.isChancellor)) {
    return t('The President and Chancellor can’t talk while they choose a policy.');
  }
  return null;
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
    return t('Pass five Liberal policies, or find Hitler and have them executed. You don’t know who to trust.');
  }
  if (role === 'fascist') return t('Protect Hitler, spread doubt and pass six Fascist policies.');
  const goal = t('Act like a Liberal. After three Fascist policies, you win if you are elected Chancellor.');
  const allies =
    view.players.length <= 6
      ? t('You and your ally know each other.')
      : t('Your allies know you, but you don’t know them.');
  return `${goal} ${allies}`;
}

const AWARDS: Record<AwardId, [title: string, reason: string]> = {
  hunter: ['Hitler hunter', 'Found and executed Hitler'],
  liar: ['Best liar', 'A Fascist the table voted into office {n} times'],
  eye: ['Sharpest eye', 'Judged the most governments right'],
  agent: ['Double agent', 'A Fascist who passed Liberal policies to fit in'],
  unlucky: ['Worst luck', 'Drew three Fascist policies at once'],
  popular: ['People’s favourite', 'Elected Chancellor {n} times'],
  agreeable: ['Never says no', 'Voted yes every single time'],
  picky: ['Hard to please', 'Voted no {n} times'],
};

export const awardTitle = (award: Award): string => t(AWARDS[award.id][0]);
export const awardReason = (award: Award): string => t(AWARDS[award.id][1], { n: award.count });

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
