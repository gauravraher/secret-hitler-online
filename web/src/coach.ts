// What the coach says in a practice game, for each thing that can happen.
import type { GameView, LogEntryView } from '../../src/engine/index.ts';
import { t } from './i18n.ts';

const TIPS = {
  nominateFirst:
    'You go first as President. Nobody knows anything yet, so pick anyone as your Chancellor. Then everyone votes.',
  nominate:
    'Pick someone you trust. If a Fascist policy passes, the table will wonder about both of you.',
  nominateDanger:
    'Be careful now. Three Fascist policies are down, so if your Chancellor is Hitler, the Fascists win at once.',
  waitNominate:
    'The President role moves around the table. While you wait, open History to see who voted for what.',
  vote: 'Vote yes if you trust both leaders. More than half must say yes, so a tie fails.',
  voteEarly:
    'Early on, voting yes is normal. Three failed votes in a row put the top policy into play without anyone choosing.',
  voteDanger:
    'Ask yourself if this Chancellor could be Hitler. If so, vote no, because electing Hitler now loses the game.',
  waitVote: 'Votes are shown all at once, so nobody can copy. You can change yours until the last one is in.',
  discardLiberal:
    'You drew three policies. As a Liberal, throw away a Fascist one if you have it. Your Chancellor picks from the other two.',
  discardFascist:
    'You drew three policies. Passing two Fascist ones helps your side, but it looks suspicious. Sometimes play along.',
  enactLiberal: 'Pick the policy to pass. As a Liberal, you want the Liberal one. If both are Fascist, you had no choice.',
  enactFascist: 'Pick the policy to pass. A Fascist one helps your side. You can claim that you had no choice.',
  waitSession:
    'These two choose a policy in secret. Afterwards they can say what they were dealt, and they may lie.',
  veto: 'A veto throws both policies away. It counts as a failed vote, so watch how many have failed already.',
  peek: 'You see the next three policies. Remember them: you will know if a later President lies about their cards.',
  investigate: 'You will see one player’s party card. Pick someone you can’t read. Hitler shows up as Fascist.',
  investigateResult: 'Now you know for sure. Use it when you vote, and when you pick a Chancellor.',
  special: 'You choose the next President. Pick someone you trust. After that, the order goes on as before.',
  execute:
    'You must remove one player. Look for someone who was in several Fascist governments. If you hit Hitler, the Liberals win.',
  waitPower: 'Fascist policies give the President a power. What they do with it tells you something about them.',
  out: 'You are out, but the game goes on. Watch how it ends, then see who was who.',
  passedVote: 'See who voted yes. If this government passes a Fascist policy, remember those names.',
  failedVote: 'The next player becomes President. After three failed votes in a row, the top policy passes by itself.',
  liberalPassed: 'Good news for the Liberals, and a small sign that both leaders can be trusted. Fascists sometimes play along.',
  fascistPassed:
    'One of the two may be a Fascist, or they were unlucky. The deck has 11 Fascist policies and only 6 Liberal ones.',
  executed: 'The game goes on, so that player was not Hitler. Their role stays secret until the end.',
  roleCover: 'This is a practice game with four computer players. First, look at your secret role.',
  roleLiberal: 'You are on the bigger team, but you don’t know who else is on it. Watch what people do.',
  roleFascist: 'You know who is on your team. The others must not notice, so behave like a Liberal at first.',
};

type Tip = keyof typeof TIPS;

export const coachText = (tip: Tip): string => t(TIPS[tip]);

/** The tip for the screen this player has in front of them. */
export function tipFor(game: GameView, moment: LogEntryView | null): Tip | null {
  switch (moment?.type) {
    case 'voteResult':
      return moment.passed ? 'passedVote' : 'failedVote';
    case 'policyEnacted':
      return moment.policy === 'liberal' ? 'liberalPassed' : 'fascistPassed';
    case 'executed':
      return 'executed';
  }
  const me = game.players.find((p) => p.id === game.viewerId);
  if (!me?.role) return null;
  if (!me.alive) return 'out';
  const isLiberal = me.role === 'liberal';
  const inDanger = game.board.fascist >= 3;
  const mine = game.waitingOn.includes(me.id);
  switch (game.phase) {
    case 'nomination':
      if (!mine) return 'waitNominate';
      if (inDanger && isLiberal) return 'nominateDanger';
      return game.log.length === 1 ? 'nominateFirst' : 'nominate';
    case 'voting':
      if (!mine) return 'waitVote';
      if (inDanger && isLiberal) return 'voteDanger';
      return game.board.fascist === 0 ? 'voteEarly' : 'vote';
    case 'presidentLegislation':
      return !mine ? 'waitSession' : isLiberal ? 'discardLiberal' : 'discardFascist';
    case 'chancellorLegislation':
      return !mine ? 'waitSession' : isLiberal ? 'enactLiberal' : 'enactFascist';
    case 'vetoDecision':
      return 'veto';
    case 'peek':
      return mine ? 'peek' : 'waitPower';
    case 'investigate':
      return mine ? 'investigate' : 'waitPower';
    case 'investigateResult':
      return mine ? 'investigateResult' : 'waitPower';
    case 'specialElection':
      return mine ? 'special' : 'waitPower';
    case 'execution':
      return mine ? 'execute' : 'waitPower';
    case 'gameOver':
      return null;
  }
}
