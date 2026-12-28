import {
  VETO_ZONE,
  canProposeVeto,
  fascistTrack,
  hitlerKnowsFascists,
  investigationTargets,
  isTermLimited,
  livingPlayers,
  nominationTargets,
  otherLivingPlayers,
  partyOf,
} from './rules.ts';
import type { GameState, GameView, LegalAction, PlayerState, PlayerView } from './types.ts';

/**
 * Builds what one viewer may see. Pass `null` for a spectator, who sees only
 * public information. Roles and the full log are revealed when the game ends.
 * Treat the result as read-only: it shares parts with the state.
 */
export function getView(state: GameState, viewerId: string | null): GameView {
  const viewer = state.players.find((p) => p.id === viewerId) ?? null;
  const over = state.phase === 'gameOver';
  const log = state.log.filter(
    (entry) =>
      over ||
      entry.visibleTo === null ||
      (viewer !== null && entry.visibleTo.includes(viewer.id)),
  );

  return {
    viewerId: viewer?.id ?? null,
    step: state.step,
    phase: state.phase,
    players: state.players.map((p) => playerView(state, viewer, p)),
    presidentId: state.presidentId,
    chancellorId: state.chancellorId,
    isSpecialElection: state.isSpecialElection,
    lastGovernment: state.lastGovernment,
    board: {
      liberal: state.policies.liberal,
      fascist: state.policies.fascist,
      tracker: state.electionTracker,
      drawCount: state.drawPile.length,
      discardCount: state.discardPile.length,
      vetoUnlocked: state.policies.fascist >= VETO_ZONE,
      powers: fascistTrack(state.players.length),
    },
    waitingOn: waitingOn(state),
    legalActions: viewer ? legalActions(state, viewer.id) : [],
    myVote: state.votes.find((v) => v.playerId === viewer?.id)?.ja ?? null,
    myPolicies: viewer ? visiblePolicies(state, viewer.id) : null,
    myInvestigation: viewer ? visibleInvestigation(state, viewer.id) : null,
    winner: state.winner,
    log: log.map(({ seq, event, visibleTo }) => ({
      seq,
      private: visibleTo !== null,
      ...event,
    })),
  };
}

/** What this player can do now. Empty when the game isn't waiting for them. */
export function legalActions(state: GameState, playerId: string): LegalAction[] {
  const player = state.players.find((p) => p.id === playerId);
  if (!player?.alive) return [];
  // Players may still change their vote while others are voting.
  if (state.phase === 'voting') return [{ type: 'vote' }];
  if (!waitingOn(state).includes(playerId)) return [];

  switch (state.phase) {
    case 'nomination':
      return [{ type: 'nominate', targetIds: nominationTargets(state) }];
    case 'presidentLegislation':
      return [{ type: 'presidentDiscard', handSize: state.hand.length }];
    case 'chancellorLegislation': {
      const actions: LegalAction[] = [
        { type: 'chancellorDiscard', handSize: state.hand.length },
      ];
      if (canProposeVeto(state)) actions.push({ type: 'proposeVeto' });
      return actions;
    }
    case 'vetoDecision':
      return [{ type: 'answerVeto' }];
    case 'investigate':
      return [{ type: 'investigate', targetIds: investigationTargets(state) }];
    case 'investigateResult':
    case 'peek':
      return [{ type: 'acknowledge' }];
    case 'specialElection':
      return [{ type: 'specialElection', targetIds: otherLivingPlayers(state) }];
    case 'execution':
      return [{ type: 'execute', targetIds: otherLivingPlayers(state) }];
    case 'gameOver':
      return [];
  }
}

function waitingOn(state: GameState): string[] {
  switch (state.phase) {
    case 'gameOver':
      return [];
    case 'voting':
      return livingPlayers(state)
        .filter((p) => !hasVoted(state, p.id))
        .map((p) => p.id);
    case 'chancellorLegislation':
      return [state.chancellorId!];
    default:
      return [state.presidentId];
  }
}

function hasVoted(state: GameState, playerId: string): boolean {
  return state.votes.some((v) => v.playerId === playerId);
}

function lastVote(state: GameState, playerId: string): boolean | null {
  for (let i = state.log.length - 1; i >= 0; i--) {
    const { event } = state.log[i]!;
    if (event.type === 'voteResult') {
      return event.votes.find((v) => v.playerId === playerId)?.ja ?? null;
    }
  }
  return null;
}

function playerView(state: GameState, viewer: PlayerState | null, p: PlayerState): PlayerView {
  const view: PlayerView = {
    id: p.id,
    name: p.name,
    alive: p.alive,
    investigated: p.investigated,
    confirmedNotHitler: p.confirmedNotHitler,
    isPresident: p.id === state.presidentId,
    isChancellor: p.id === state.chancellorId,
    eligible: nominationTargets(state).includes(p.id),
    termLimited: p.alive && isTermLimited(state, p.id),
    hasVoted: hasVoted(state, p.id),
    lastVote: lastVote(state, p.id),
  };
  if (knowsRole(state, viewer, p)) {
    view.role = p.role;
    view.party = partyOf(p.role);
  } else if (viewer && hasInvestigated(state, viewer.id, p.id)) {
    view.party = partyOf(p.role);
  }
  return view;
}

function knowsRole(state: GameState, viewer: PlayerState | null, p: PlayerState): boolean {
  if (state.phase === 'gameOver') return true;
  if (!viewer) return false;
  if (viewer.id === p.id) return true;
  if (p.role === 'liberal') return false;
  if (viewer.role === 'fascist') return true;
  return viewer.role === 'hitler' && hitlerKnowsFascists(state.players.length);
}

function hasInvestigated(state: GameState, viewerId: string, targetId: string): boolean {
  return state.log.some(
    ({ event }) =>
      event.type === 'investigated' &&
      event.presidentId === viewerId &&
      event.targetId === targetId,
  );
}

function visiblePolicies(state: GameState, viewerId: string): GameView['myPolicies'] {
  const isPresident = viewerId === state.presidentId;
  const isChancellor = viewerId === state.chancellorId;
  switch (state.phase) {
    case 'presidentLegislation':
      return isPresident ? state.hand : null;
    case 'chancellorLegislation':
      return isChancellor ? state.hand : null;
    case 'vetoDecision':
      // Both have already seen these two tiles.
      return isPresident || isChancellor ? state.hand : null;
    case 'peek':
      return isPresident ? state.drawPile.slice(0, 3) : null;
    default:
      return null;
  }
}

function visibleInvestigation(state: GameState, viewerId: string): GameView['myInvestigation'] {
  if (state.phase !== 'investigateResult' || viewerId !== state.presidentId) return null;
  const target = state.players.find((p) => p.id === state.investigationTargetId)!;
  return { targetId: target.id, party: partyOf(target.role) };
}
