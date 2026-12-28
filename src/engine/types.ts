export type Party = 'liberal' | 'fascist';
export type Role = 'liberal' | 'fascist' | 'hitler';
/** A policy tile. */
export type Policy = Party;
export type Power = 'investigate' | 'specialElection' | 'peek' | 'execution';

export type Phase =
  | 'nomination'
  | 'voting'
  | 'presidentLegislation'
  | 'chancellorLegislation'
  | 'vetoDecision'
  | 'investigate'
  | 'investigateResult'
  | 'peek'
  | 'specialElection'
  | 'execution'
  | 'gameOver';

export type WinReason =
  | 'liberalPolicies'
  | 'fascistPolicies'
  | 'hitlerExecuted'
  | 'hitlerElected';

export interface Winner {
  team: Party;
  reason: WinReason;
}

export interface Vote {
  playerId: string;
  ja: boolean;
}

export type GameEvent =
  | { type: 'gameStarted'; presidentId: string }
  | { type: 'nominated'; presidentId: string; chancellorId: string }
  | {
      type: 'voteResult';
      presidentId: string;
      chancellorId: string;
      passed: boolean;
      votes: Vote[];
    }
  /** The new Chancellor was elected with 3+ fascist policies down and is not Hitler. */
  | { type: 'notHitler'; playerId: string }
  | { type: 'presidentDrew'; policies: Policy[] }
  | { type: 'presidentDiscarded'; policy: Policy }
  | { type: 'chancellorReceived'; policies: Policy[] }
  | { type: 'chancellorDiscarded'; policy: Policy }
  | { type: 'vetoProposed'; chancellorId: string }
  | { type: 'vetoRefused'; presidentId: string }
  /** Both agreed: the two tiles are discarded and the tracker advances. */
  | { type: 'vetoed'; presidentId: string; chancellorId: string }
  | {
      type: 'policyEnacted';
      policy: Policy;
      /** True when three failed governments put the top tile into play. */
      chaos: boolean;
      presidentId: string | null;
      chancellorId: string | null;
    }
  | { type: 'deckReshuffled'; drawCount: number }
  | { type: 'investigated'; presidentId: string; targetId: string }
  | { type: 'investigationResult'; targetId: string; party: Party }
  | { type: 'peeked'; presidentId: string }
  | { type: 'peekResult'; policies: Policy[] }
  | { type: 'specialElection'; presidentId: string; targetId: string }
  | { type: 'executed'; presidentId: string; targetId: string }
  | { type: 'gameOver'; winner: Party; reason: WinReason };

export interface LogEntry {
  seq: number;
  event: GameEvent;
  /** Player ids allowed to see this entry before the game ends. `null` means everyone. */
  visibleTo: string[] | null;
}

export interface PlayerState {
  id: string;
  name: string;
  role: Role;
  alive: boolean;
  investigated: boolean;
  confirmedNotHitler: boolean;
}

/**
 * The complete, secret game state. It is plain JSON, so it can be stored and
 * restored. Never send it to a browser: send `getView` instead.
 */
export interface GameState {
  version: 1;
  /** Goes up whenever the phase or the acting player changes. */
  step: number;
  /** In seat order. Play passes to the next index. */
  players: PlayerState[];
  phase: Phase;
  presidentId: string;
  /** Nominated or elected Chancellor of the current round. */
  chancellorId: string | null;
  isSpecialElection: boolean;
  /** Whoever last became President by normal rotation. Special elections don't move it. */
  rotationPresidentId: string;
  /** Last elected government, for term limits. Cleared by chaos. */
  lastGovernment: { presidentId: string; chancellorId: string } | null;
  votes: Vote[];
  electionTracker: number;
  policies: { liberal: number; fascist: number };
  /** Index 0 is the top. */
  drawPile: Policy[];
  discardPile: Policy[];
  /** Tiles held by the President, then by the Chancellor. */
  hand: Policy[];
  vetoRefused: boolean;
  investigationTargetId: string | null;
  winner: Winner | null;
  log: LogEntry[];
  rng: [number, number, number, number];
}

export type Action =
  | { type: 'nominate'; targetId: string }
  /** May be sent again to change the vote until the last player has voted. */
  | { type: 'vote'; ja: boolean }
  | { type: 'presidentDiscard'; index: number }
  /** Discards one tile and enacts the other. */
  | { type: 'chancellorDiscard'; index: number }
  | { type: 'proposeVeto' }
  | { type: 'answerVeto'; accept: boolean }
  | { type: 'investigate'; targetId: string }
  /** Closes the investigation result or the policy peek. */
  | { type: 'acknowledge' }
  | { type: 'specialElection'; targetId: string }
  | { type: 'execute'; targetId: string };

/** What a player may do now. Target lists hold only valid choices. */
export type LegalAction =
  | { type: 'nominate'; targetIds: string[] }
  | { type: 'vote' }
  | { type: 'presidentDiscard'; handSize: number }
  | { type: 'chancellorDiscard'; handSize: number }
  | { type: 'proposeVeto' }
  | { type: 'answerVeto' }
  | { type: 'investigate'; targetIds: string[] }
  | { type: 'acknowledge' }
  | { type: 'specialElection'; targetIds: string[] }
  | { type: 'execute'; targetIds: string[] };

export type ErrorCode =
  | 'GAME_OVER'
  | 'NOT_A_PLAYER'
  | 'PLAYER_DEAD'
  | 'WRONG_PHASE'
  | 'NOT_YOUR_TURN'
  | 'INVALID_ACTION'
  | 'INVALID_TARGET'
  | 'VETO_UNAVAILABLE';

export type ActionResult =
  | { ok: true; state: GameState }
  | { ok: false; error: { code: ErrorCode; message: string } };

export interface PlayerView {
  id: string;
  name: string;
  alive: boolean;
  /** Present only if the viewer knows this role. */
  role?: Role;
  /** Present only if the viewer knows this party. Hitler's party is fascist. */
  party?: Party;
  investigated: boolean;
  confirmedNotHitler: boolean;
  isPresident: boolean;
  /** Nominated or elected Chancellor of the current round. */
  isChancellor: boolean;
  /** Could be Chancellor under the current President. */
  eligible: boolean;
  /** Not eligible because they were in the last elected government. */
  termLimited: boolean;
  /** Has voted in the election going on now. How they voted stays hidden. */
  hasVoted: boolean;
  /** Their vote in the last finished election, or `null` if they had none. */
  lastVote: boolean | null;
}

export interface BoardView {
  liberal: number;
  fascist: number;
  /** Failed governments in a row, 0 to 2. */
  tracker: number;
  drawCount: number;
  discardCount: number;
  vetoUnlocked: boolean;
  /** Power unlocked by each fascist policy, first to sixth. */
  powers: (Power | null)[];
}

/** An event with its fields at the top level. `private` ones are for this viewer only. */
export type LogEntryView = { seq: number; private: boolean } & GameEvent;

/** Everything one player, or a spectator, may see. Safe to send to that viewer. */
export interface GameView {
  /** `null` for a spectator. */
  viewerId: string | null;
  /** Send this back with each action, and reject actions made for an older step. */
  step: number;
  phase: Phase;
  players: PlayerView[];
  presidentId: string;
  chancellorId: string | null;
  isSpecialElection: boolean;
  lastGovernment: { presidentId: string; chancellorId: string } | null;
  board: BoardView;
  /** Players the game is waiting for. */
  waitingOn: string[];
  legalActions: LegalAction[];
  /** The viewer's own vote in the current election. */
  myVote: boolean | null;
  /** Policy tiles the viewer may see right now: a legislative hand or a peek. */
  myPolicies: Policy[] | null;
  /** The investigation result on screen now, for the investigating President only. */
  myInvestigation: { targetId: string; party: Party } | null;
  winner: Winner | null;
  /** Public events, plus the viewer's own private ones. Complete once the game ends. */
  log: LogEntryView[];
}
