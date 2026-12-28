// The rules engine. Keep GameState on the server, and send browsers only getView().

export { applyAction, createGame, type CreateGameOptions } from './engine.ts';
export { getView, legalActions } from './view.ts';
export { MAX_PLAYERS, MIN_PLAYERS, fascistTrack, rolesFor } from './rules.ts';
export type * from './types.ts';
