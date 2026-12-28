import type { GameState, Party, PlayerState, Power, Role } from './types.ts';

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 10;
export const LIBERAL_TILES = 6;
export const FASCIST_TILES = 11;
export const LIBERAL_POLICIES_TO_WIN = 5;
export const FASCIST_POLICIES_TO_WIN = 6;
/** From this many fascist policies on, electing Hitler as Chancellor wins the game. */
export const HITLER_ZONE = 3;
/** From this many fascist policies on, a government may veto. */
export const VETO_ZONE = 5;
/** Failed governments in a row that cause chaos. */
export const CHAOS_AT = 3;

/** Ordinary fascists, not counting Hitler. */
export function fascistCount(playerCount: number): number {
  return Math.floor((playerCount - 3) / 2);
}

export function rolesFor(playerCount: number): Role[] {
  const fascists = fascistCount(playerCount);
  return [
    'hitler',
    ...Array<Role>(fascists).fill('fascist'),
    ...Array<Role>(playerCount - fascists - 1).fill('liberal'),
  ];
}

/** Hitler knows the fascists only in 5 and 6 player games. */
export function hitlerKnowsFascists(playerCount: number): boolean {
  return playerCount <= 6;
}

/** Depends on how many players started, not on how many are alive. */
export function fascistTrack(playerCount: number): (Power | null)[] {
  if (playerCount <= 6) {
    return [null, null, 'peek', 'execution', 'execution', null];
  }
  if (playerCount <= 8) {
    return [null, 'investigate', 'specialElection', 'execution', 'execution', null];
  }
  return ['investigate', 'investigate', 'specialElection', 'execution', 'execution', null];
}

export function partyOf(role: Role): Party {
  return role === 'liberal' ? 'liberal' : 'fascist';
}

export function livingPlayers(state: GameState): PlayerState[] {
  return state.players.filter((p) => p.alive);
}

/**
 * The last elected President and Chancellor can't be Chancellor next. With five
 * or fewer players alive, only the last Chancellor is barred.
 */
export function isTermLimited(state: GameState, playerId: string): boolean {
  const last = state.lastGovernment;
  if (!last) return false;
  if (playerId === last.chancellorId) return true;
  return playerId === last.presidentId && livingPlayers(state).length > 5;
}

export function nominationTargets(state: GameState): string[] {
  return livingPlayers(state)
    .filter((p) => p.id !== state.presidentId && !isTermLimited(state, p.id))
    .map((p) => p.id);
}

export function investigationTargets(state: GameState): string[] {
  return livingPlayers(state)
    .filter((p) => p.id !== state.presidentId && !p.investigated)
    .map((p) => p.id);
}

/** Living players other than the President: for special elections and executions. */
export function otherLivingPlayers(state: GameState): string[] {
  return livingPlayers(state)
    .filter((p) => p.id !== state.presidentId)
    .map((p) => p.id);
}

export function canProposeVeto(state: GameState): boolean {
  return (
    state.phase === 'chancellorLegislation' &&
    state.policies.fascist >= VETO_ZONE &&
    !state.vetoRefused
  );
}
