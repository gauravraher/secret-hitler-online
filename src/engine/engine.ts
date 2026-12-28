import { createRng, randomInt, shuffle } from './rng.ts';
import {
  CHAOS_AT,
  FASCIST_POLICIES_TO_WIN,
  FASCIST_TILES,
  HITLER_ZONE,
  LIBERAL_POLICIES_TO_WIN,
  LIBERAL_TILES,
  MAX_PLAYERS,
  MIN_PLAYERS,
  canProposeVeto,
  fascistTrack,
  investigationTargets,
  livingPlayers,
  nominationTargets,
  otherLivingPlayers,
  partyOf,
  rolesFor,
} from './rules.ts';
import type {
  Action,
  ActionResult,
  ErrorCode,
  GameEvent,
  GameState,
  Phase,
  PlayerState,
  Party,
  Policy,
  WinReason,
} from './types.ts';

export interface CreateGameOptions {
  /** In seat order. */
  players: { id: string; name: string }[];
  /** For repeatable games in tests. Leave it out in real games. */
  seed?: string;
}

/** Deals roles, shuffles the deck and picks the first President at random. */
export function createGame({ players, seed }: CreateGameOptions): GameState {
  if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) {
    throw new RangeError(`Secret Hitler needs ${MIN_PLAYERS} to ${MAX_PLAYERS} players.`);
  }
  if (new Set(players.map((p) => p.id)).size !== players.length) {
    throw new Error('Player ids must be unique.');
  }

  const rng = createRng(seed);
  const roles = shuffle(rng, rolesFor(players.length));
  const drawPile = shuffle(rng, [
    ...Array<Policy>(LIBERAL_TILES).fill('liberal'),
    ...Array<Policy>(FASCIST_TILES).fill('fascist'),
  ]);
  const presidentId = players[randomInt(rng, players.length)]!.id;

  const state: GameState = {
    version: 1,
    step: 0,
    players: players.map(({ id, name }, seat) => ({
      id,
      name,
      role: roles[seat]!,
      alive: true,
      investigated: false,
      confirmedNotHitler: false,
    })),
    phase: 'nomination',
    presidentId,
    chancellorId: null,
    isSpecialElection: false,
    rotationPresidentId: presidentId,
    lastGovernment: null,
    votes: [],
    electionTracker: 0,
    policies: { liberal: 0, fascist: 0 },
    drawPile,
    discardPile: [],
    hand: [],
    vetoRefused: false,
    investigationTargetId: null,
    winner: null,
    log: [],
    rng,
  };
  record(state, { type: 'gameStarted', presidentId });
  return state;
}

class RuleError extends Error {
  readonly code: ErrorCode;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

/**
 * Applies one player's action and returns the new state. The given state is
 * never changed. `action` may come straight from the network: malformed input
 * gives an error result.
 */
export function applyAction(state: GameState, playerId: string, action: Action): ActionResult {
  const next = JSON.parse(JSON.stringify(state)) as GameState;
  try {
    perform(next, playerId, action);
    // Only a vote that isn't the last one leaves the game where it was.
    if (next.phase !== 'voting' || state.phase !== 'voting') next.step += 1;
    return { ok: true, state: next };
  } catch (error) {
    if (error instanceof RuleError) {
      return { ok: false, error: { code: error.code, message: error.message } };
    }
    throw error;
  }
}

function perform(state: GameState, playerId: string, action: Action): void {
  if (state.phase === 'gameOver') throw new RuleError('GAME_OVER', 'The game is over.');
  const player = state.players.find((p) => p.id === playerId);
  if (!player) throw new RuleError('NOT_A_PLAYER', 'You are not in this game.');
  if (!player.alive) throw new RuleError('PLAYER_DEAD', 'You have been executed.');
  if (typeof action !== 'object' || action === null) throw invalidAction();

  switch (action.type) {
    case 'nominate': {
      requireTurn(state, player, ['nomination'], state.presidentId);
      requireTarget(action.targetId, nominationTargets(state));
      state.chancellorId = action.targetId;
      state.votes = [];
      state.phase = 'voting';
      record(state, {
        type: 'nominated',
        presidentId: player.id,
        chancellorId: action.targetId,
      });
      return;
    }

    case 'vote': {
      requirePhase(state, ['voting']);
      if (typeof action.ja !== 'boolean') throw invalidAction();
      state.votes = state.votes.filter((v) => v.playerId !== player.id);
      state.votes.push({ playerId: player.id, ja: action.ja });
      if (state.votes.length === livingPlayers(state).length) resolveElection(state);
      return;
    }

    case 'presidentDiscard': {
      requireTurn(state, player, ['presidentLegislation'], state.presidentId);
      const policy = takeFromHand(state, action.index);
      state.discardPile.push(policy);
      record(state, { type: 'presidentDiscarded', policy }, [player.id]);
      state.phase = 'chancellorLegislation';
      record(state, { type: 'chancellorReceived', policies: [...state.hand] }, [
        state.chancellorId!,
      ]);
      return;
    }

    case 'chancellorDiscard': {
      requireTurn(state, player, ['chancellorLegislation'], state.chancellorId);
      const policy = takeFromHand(state, action.index);
      state.discardPile.push(policy);
      record(state, { type: 'chancellorDiscarded', policy }, [player.id]);
      enactGovernmentPolicy(state, state.hand.pop()!);
      return;
    }

    case 'proposeVeto': {
      requireTurn(state, player, ['chancellorLegislation'], state.chancellorId);
      if (!canProposeVeto(state)) {
        throw new RuleError(
          'VETO_UNAVAILABLE',
          state.vetoRefused
            ? 'The President has refused the veto. You must enact a policy.'
            : 'Veto power unlocks after five fascist policies.',
        );
      }
      state.phase = 'vetoDecision';
      record(state, { type: 'vetoProposed', chancellorId: player.id });
      return;
    }

    case 'answerVeto': {
      requireTurn(state, player, ['vetoDecision'], state.presidentId);
      if (typeof action.accept !== 'boolean') throw invalidAction();
      if (!action.accept) {
        record(state, { type: 'vetoRefused', presidentId: player.id });
        state.vetoRefused = true;
        state.phase = 'chancellorLegislation';
        return;
      }
      record(state, {
        type: 'vetoed',
        presidentId: player.id,
        chancellorId: state.chancellorId!,
      });
      state.discardPile.push(...state.hand);
      state.hand = [];
      // The session ends here, so the deck is refilled before chaos can draw from it.
      reshuffleIfLow(state);
      governmentFailed(state);
      return;
    }

    case 'investigate': {
      requireTurn(state, player, ['investigate'], state.presidentId);
      const target = requireTarget(action.targetId, investigationTargets(state), state);
      target.investigated = true;
      state.investigationTargetId = target.id;
      state.phase = 'investigateResult';
      record(state, { type: 'investigated', presidentId: player.id, targetId: target.id });
      record(
        state,
        { type: 'investigationResult', targetId: target.id, party: partyOf(target.role) },
        [player.id],
      );
      return;
    }

    case 'acknowledge': {
      requireTurn(state, player, ['investigateResult', 'peek'], state.presidentId);
      state.investigationTargetId = null;
      passPresidency(state);
      return;
    }

    case 'specialElection': {
      requireTurn(state, player, ['specialElection'], state.presidentId);
      requireTarget(action.targetId, otherLivingPlayers(state));
      record(state, {
        type: 'specialElection',
        presidentId: player.id,
        targetId: action.targetId,
      });
      startNomination(state, action.targetId, true);
      return;
    }

    case 'execute': {
      requireTurn(state, player, ['execution'], state.presidentId);
      const target = requireTarget(action.targetId, otherLivingPlayers(state), state);
      target.alive = false;
      record(state, { type: 'executed', presidentId: player.id, targetId: target.id });
      if (target.role === 'hitler') {
        endGame(state, 'liberal', 'hitlerExecuted');
        return;
      }
      // The table learns this because the game goes on.
      target.confirmedNotHitler = true;
      passPresidency(state);
      return;
    }

    default:
      throw invalidAction();
  }
}

// --- Elections -------------------------------------------------------------

function startNomination(state: GameState, presidentId: string, special: boolean): void {
  state.presidentId = presidentId;
  state.chancellorId = null;
  state.isSpecialElection = special;
  state.votes = [];
  state.vetoRefused = false;
  state.phase = 'nomination';
}

/** Moves to the next living player after the last President chosen by rotation. */
function passPresidency(state: GameState): void {
  const count = state.players.length;
  let seat = state.players.findIndex((p) => p.id === state.rotationPresidentId);
  do {
    seat = (seat + 1) % count;
  } while (!state.players[seat]!.alive);
  const presidentId = state.players[seat]!.id;
  state.rotationPresidentId = presidentId;
  startNomination(state, presidentId, false);
}

function resolveElection(state: GameState): void {
  const chancellor = state.players.find((p) => p.id === state.chancellorId)!;
  const votes = state.players.flatMap((p) => state.votes.filter((v) => v.playerId === p.id));
  // A tie fails.
  const passed = votes.filter((v) => v.ja).length * 2 > votes.length;
  record(state, {
    type: 'voteResult',
    presidentId: state.presidentId,
    chancellorId: chancellor.id,
    passed,
    votes,
  });
  state.votes = [];

  if (!passed) {
    governmentFailed(state);
    return;
  }

  state.lastGovernment = { presidentId: state.presidentId, chancellorId: chancellor.id };
  if (state.policies.fascist >= HITLER_ZONE) {
    if (chancellor.role === 'hitler') {
      endGame(state, 'fascist', 'hitlerElected');
      return;
    }
    if (!chancellor.confirmedNotHitler) {
      chancellor.confirmedNotHitler = true;
      record(state, { type: 'notHitler', playerId: chancellor.id });
    }
  }

  state.hand = state.drawPile.splice(0, 3);
  state.phase = 'presidentLegislation';
  record(state, { type: 'presidentDrew', policies: [...state.hand] }, [state.presidentId]);
}

/** A rejected or vetoed government. The third in a row causes chaos. */
function governmentFailed(state: GameState): void {
  state.electionTracker += 1;
  if (state.electionTracker >= CHAOS_AT) {
    state.lastGovernment = null;
    // No presidential power comes from a policy enacted by chaos.
    enact(state, state.drawPile.shift()!, true);
    if (state.winner) return;
    reshuffleIfLow(state);
  }
  passPresidency(state);
}

// --- Policies --------------------------------------------------------------

function enactGovernmentPolicy(state: GameState, policy: Policy): void {
  enact(state, policy, false);
  if (state.winner) return;
  // Before any power, so that a peek always has three tiles.
  reshuffleIfLow(state);

  const power =
    policy === 'fascist'
      ? fascistTrack(state.players.length)[state.policies.fascist - 1]
      : null;
  if (!power) {
    passPresidency(state);
    return;
  }
  state.phase = power;
  if (power === 'peek') {
    record(state, { type: 'peeked', presidentId: state.presidentId });
    record(state, { type: 'peekResult', policies: state.drawPile.slice(0, 3) }, [
      state.presidentId,
    ]);
  }
}

function enact(state: GameState, policy: Policy, chaos: boolean): void {
  state.policies[policy] += 1;
  state.electionTracker = 0;
  record(state, {
    type: 'policyEnacted',
    policy,
    chaos,
    presidentId: chaos ? null : state.presidentId,
    chancellorId: chaos ? null : state.chancellorId,
  });
  if (state.policies.liberal >= LIBERAL_POLICIES_TO_WIN) {
    endGame(state, 'liberal', 'liberalPolicies');
  } else if (state.policies.fascist >= FASCIST_POLICIES_TO_WIN) {
    endGame(state, 'fascist', 'fascistPolicies');
  }
}

function reshuffleIfLow(state: GameState): void {
  if (state.drawPile.length >= 3) return;
  state.drawPile = shuffle(state.rng, [...state.drawPile, ...state.discardPile]);
  state.discardPile = [];
  record(state, { type: 'deckReshuffled', drawCount: state.drawPile.length });
}

function takeFromHand(state: GameState, index: unknown): Policy {
  if (!Number.isInteger(index)) throw invalidAction();
  const policy = state.hand[index as number];
  if (!policy) throw new RuleError('INVALID_TARGET', 'Choose one of the policies in your hand.');
  state.hand.splice(index as number, 1);
  return policy;
}

// --- Helpers ---------------------------------------------------------------

function endGame(state: GameState, team: Party, reason: WinReason): void {
  state.winner = { team, reason };
  state.phase = 'gameOver';
  record(state, { type: 'gameOver', winner: team, reason });
}

function record(state: GameState, event: GameEvent, visibleTo: string[] | null = null): void {
  state.log.push({ seq: state.log.length, event, visibleTo });
}

function invalidAction(): RuleError {
  return new RuleError('INVALID_ACTION', 'That is not a valid move.');
}

function requirePhase(state: GameState, phases: Phase[]): void {
  if (!phases.includes(state.phase)) {
    throw new RuleError('WRONG_PHASE', 'You can’t do that right now.');
  }
}

function requireTurn(
  state: GameState,
  player: PlayerState,
  phases: Phase[],
  actorId: string | null,
): void {
  requirePhase(state, phases);
  if (player.id !== actorId) throw new RuleError('NOT_YOUR_TURN', 'It is not your turn.');
}

function requireTarget(targetId: string, allowed: string[]): void;
function requireTarget(targetId: string, allowed: string[], state: GameState): PlayerState;
function requireTarget(
  targetId: string,
  allowed: string[],
  state?: GameState,
): PlayerState | undefined {
  if (!allowed.includes(targetId)) {
    throw new RuleError('INVALID_TARGET', 'You can’t choose that player.');
  }
  return state?.players.find((p) => p.id === targetId);
}
