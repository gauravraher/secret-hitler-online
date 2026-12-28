import { describe, expect, it } from 'vitest';
import {
  applyAction,
  createGame,
  fascistTrack,
  getView,
  type Action,
  type ErrorCode,
  type GameState,
  type Party,
  type Policy,
  type Role,
} from './index.ts';

const L: Policy = 'liberal';
const F: Policy = 'fascist';
const COUNTS = [5, 6, 7, 8, 9, 10];

const ids = (count: number) => Array.from({ length: count }, (_, i) => `p${i}`);

/**
 * A game with known seats: p0 is the first President, p1 is Hitler, then come
 * the fascists, and everyone else is liberal.
 */
function game(count: number, setup: Partial<GameState> = {}): GameState {
  const state = createGame({
    players: ids(count).map((id) => ({ id, name: id.toUpperCase() })),
    seed: 'test',
  });
  const fascists = Math.floor((count - 3) / 2);
  state.players.forEach((p, i) => {
    p.role = i === 1 ? 'hitler' : i > 1 && i <= 1 + fascists ? 'fascist' : 'liberal';
  });
  state.presidentId = 'p0';
  state.rotationPresidentId = 'p0';
  return Object.assign(state, setup);
}

function act(state: GameState, playerId: string, action: Action): GameState {
  const result = applyAction(state, playerId, action);
  if (!result.ok) throw new Error(`${playerId} ${action.type}: ${result.error.code}`);
  return result.state;
}

function errorOf(state: GameState, playerId: string, action: unknown): ErrorCode | null {
  const result = applyAction(state, playerId, action as Action);
  return result.ok ? null : result.error.code;
}

function voteAll(state: GameState, ja: boolean): GameState {
  for (const p of state.players) {
    if (p.alive) state = act(state, p.id, { type: 'vote', ja });
  }
  return state;
}

function elect(state: GameState, chancellorId: string, ja = true): GameState {
  return voteAll(act(state, state.presidentId, { type: 'nominate', targetId: chancellorId }), ja);
}

/** Elects a government that enacts `policy`, by stacking the top of the deck. */
function govern(state: GameState, chancellorId: string, policy: Policy): GameState {
  state = structuredClone(state);
  state.drawPile.splice(0, 3, policy, policy, policy);
  state = elect(state, chancellorId);
  state = act(state, state.presidentId, { type: 'presidentDiscard', index: 0 });
  return act(state, chancellorId, { type: 'chancellorDiscard', index: 0 });
}

const types = (state: GameState) => state.log.map((entry) => entry.event.type);
const player = (state: GameState, id: string) => state.players.find((p) => p.id === id)!;

describe('setup', () => {
  it.each([
    [5, 3, 1],
    [6, 4, 1],
    [7, 4, 2],
    [8, 5, 2],
    [9, 5, 3],
    [10, 6, 3],
  ])('%i players: %i liberals, %i fascists and Hitler', (count, liberals, fascists) => {
    const { players } = createGame({ players: ids(count).map((id) => ({ id, name: id })) });
    const number = (role: Role) => players.filter((p) => p.role === role).length;
    expect([number('liberal'), number('fascist'), number('hitler')]).toEqual([
      liberals,
      fascists,
      1,
    ]);
  });

  it('uses 6 liberal and 11 fascist tiles', () => {
    const { drawPile } = game(5);
    expect(drawPile.filter((t) => t === L)).toHaveLength(6);
    expect(drawPile.filter((t) => t === F)).toHaveLength(11);
  });

  it('refuses fewer than 5 or more than 10 players, and repeated ids', () => {
    const make = (list: string[]) => () =>
      createGame({ players: list.map((id) => ({ id, name: id })) });
    expect(make(ids(4))).toThrow(RangeError);
    expect(make(ids(11))).toThrow(RangeError);
    expect(make(['a', 'b', 'c', 'd', 'a'])).toThrow('unique');
  });

  it('repeats with a seed and differs without one', () => {
    const players = ids(10).map((id) => ({ id, name: id }));
    expect(createGame({ players, seed: 'x' })).toEqual(createGame({ players, seed: 'x' }));
    expect(createGame({ players }).rng).not.toEqual(createGame({ players }).rng);
  });

  it('gives every seat an even chance of each role and of going first', () => {
    const players = ids(5).map((id) => ({ id, name: id }));
    const hitler = [0, 0, 0, 0, 0];
    const first = [0, 0, 0, 0, 0];
    for (let i = 0; i < 5000; i++) {
      const state = createGame({ players, seed: `seed-${i}` });
      hitler[state.players.findIndex((p) => p.role === 'hitler')]! += 1;
      first[state.players.findIndex((p) => p.id === state.presidentId)]! += 1;
    }
    for (const n of [...hitler, ...first]) {
      expect(n).toBeGreaterThan(850);
      expect(n).toBeLessThan(1150);
    }
  });
});

describe('who knows whom', () => {
  it.each(COUNTS)('%i players', (count) => {
    const state = game(count);
    const evil = state.players.filter((p) => p.role !== 'liberal').map((p) => p.id);
    for (const viewer of state.players) {
      const known = getView(state, viewer.id)
        .players.filter((p) => p.role)
        .map((p) => p.id);
      const knowsTeam =
        viewer.role === 'fascist' || (viewer.role === 'hitler' && count <= 6);
      expect(known).toEqual(knowsTeam ? evil : [viewer.id]);
    }
    expect(getView(state, null).players.some((p) => p.role || p.party)).toBe(false);
    expect(getView(state, 'stranger').viewerId).toBeNull();
  });
});

describe('nominations and term limits', () => {
  it('lets only the President nominate, and never themselves', () => {
    const state = game(7);
    expect(errorOf(state, 'p1', { type: 'nominate', targetId: 'p2' })).toBe('NOT_YOUR_TURN');
    expect(errorOf(state, 'p0', { type: 'nominate', targetId: 'p0' })).toBe('INVALID_TARGET');
    expect(errorOf(state, 'p0', { type: 'nominate', targetId: 'nobody' })).toBe('INVALID_TARGET');
  });

  it('bars the last elected President and Chancellor when more than five are alive', () => {
    const state = govern(game(6), 'p3', L);
    expect(state.presidentId).toBe('p1');
    expect(getView(state, 'p1').legalActions).toEqual([
      { type: 'nominate', targetIds: ['p2', 'p4', 'p5'] },
    ]);
    expect(errorOf(state, 'p1', { type: 'nominate', targetId: 'p0' })).toBe('INVALID_TARGET');
    const limited = getView(state, null).players.filter((p) => p.termLimited);
    expect(limited.map((p) => p.id)).toEqual(['p0', 'p3']);
  });

  it('bars only the last Chancellor with five alive', () => {
    const state = govern(game(5), 'p3', L);
    expect(getView(state, 'p1').legalActions).toEqual([
      { type: 'nominate', targetIds: ['p0', 'p2', 'p4'] },
    ]);
  });

  it('applies the five-player rule when a bigger game shrinks to five', () => {
    const state = govern(game(6), 'p3', L);
    player(state, 'p5').alive = false;
    expect(getView(state, 'p1').legalActions).toEqual([
      { type: 'nominate', targetIds: ['p0', 'p2', 'p4'] },
    ]);
  });

  it('keeps term limits from the last elected government after a failed one', () => {
    let state = govern(game(7), 'p3', L);
    state = elect(state, 'p4', false);
    expect(state.lastGovernment).toEqual({ presidentId: 'p0', chancellorId: 'p3' });
    expect(errorOf(state, 'p2', { type: 'nominate', targetId: 'p3' })).toBe('INVALID_TARGET');
    expect(errorOf(state, 'p2', { type: 'nominate', targetId: 'p4' })).toBeNull();
  });

  it('does not stop a term-limited player from being President', () => {
    const state = govern(game(7), 'p1', L);
    expect(state.presidentId).toBe('p1');
  });
});

describe('voting', () => {
  it('needs more than half: a tie fails', () => {
    let state = act(game(6), 'p0', { type: 'nominate', targetId: 'p3' });
    for (const [i, id] of ids(6).entries()) state = act(state, id, { type: 'vote', ja: i < 3 });
    expect(state.phase).toBe('nomination');
    expect(state.presidentId).toBe('p1');
    expect(state.electionTracker).toBe(1);
  });

  it('passes with a bare majority', () => {
    let state = act(game(5), 'p0', { type: 'nominate', targetId: 'p3' });
    for (const [i, id] of ids(5).entries()) state = act(state, id, { type: 'vote', ja: i < 3 });
    expect(state.phase).toBe('presidentLegislation');
  });

  it('hides votes until everyone has voted, and lets players change theirs', () => {
    let state = act(game(5), 'p0', { type: 'nominate', targetId: 'p3' });
    state = act(state, 'p2', { type: 'vote', ja: true });
    state = act(state, 'p2', { type: 'vote', ja: false });
    const view = getView(state, 'p0');
    expect(view.waitingOn).toEqual(['p0', 'p1', 'p3', 'p4']);
    expect(view.players.find((p) => p.id === 'p2')).toMatchObject({
      hasVoted: true,
      lastVote: null,
    });
    expect(view.myVote).toBeNull();
    expect(getView(state, 'p2').myVote).toBe(false);

    for (const id of ['p0', 'p1', 'p3', 'p4']) state = act(state, id, { type: 'vote', ja: true });
    expect(getView(state, null).players.map((p) => p.lastVote)).toEqual([
      true, true, false, true, true,
    ]);
  });

  it('counts only the living', () => {
    const state = game(7);
    player(state, 'p6').alive = false;
    const voting = act(state, 'p0', { type: 'nominate', targetId: 'p3' });
    expect(errorOf(voting, 'p6', { type: 'vote', ja: true })).toBe('PLAYER_DEAD');
    expect(voteAll(voting, true).phase).toBe('presidentLegislation');
  });
});

describe('election tracker and chaos', () => {
  it('enacts the top tile after three failures, without a power, and clears term limits', () => {
    let state = game(9, { lastGovernment: { presidentId: 'p7', chancellorId: 'p8' } });
    state.drawPile[0] = F;
    state = elect(state, 'p3', false);
    state = elect(state, 'p3', false);
    expect(state.electionTracker).toBe(2);
    state = elect(state, 'p3', false);
    // The first fascist policy gives an investigation in a nine-player game.
    expect(state).toMatchObject({
      policies: { liberal: 0, fascist: 1 },
      electionTracker: 0,
      phase: 'nomination',
      presidentId: 'p3',
      lastGovernment: null,
    });
    expect(state.drawPile).toHaveLength(16);
    expect(getView(state, null).log).toContainEqual(
      expect.objectContaining({ type: 'policyEnacted', policy: F, chaos: true }),
    );
  });

  it('resets when a policy is enacted, not when a government is elected', () => {
    let state = game(7, { electionTracker: 2 });
    state.drawPile.splice(0, 3, L, L, L);
    state = elect(state, 'p3');
    expect(state.electionTracker).toBe(2);
    state = act(state, 'p0', { type: 'presidentDiscard', index: 0 });
    state = act(state, 'p3', { type: 'chancellorDiscard', index: 0 });
    expect(state.electionTracker).toBe(0);
  });

  it.each<[Policy, GameState['policies'], Party]>([
    [L, { liberal: 4, fascist: 0 }, 'liberal'],
    [F, { liberal: 0, fascist: 5 }, 'fascist'],
  ])('can win the game with a %s tile', (tile, policies, team) => {
    const state = game(7, { electionTracker: 2, policies });
    state.drawPile[0] = tile;
    expect(elect(state, 'p3', false).winner?.team).toBe(team);
  });

  it('reshuffles if chaos leaves fewer than three tiles', () => {
    const state = game(7, {
      electionTracker: 2,
      drawPile: [L, F, F],
      discardPile: Array<Policy>(9).fill(F),
    });
    const after = elect(state, 'p3', false);
    expect(after.drawPile).toHaveLength(11);
    expect(after.discardPile).toHaveLength(0);
  });
});

describe('legislation', () => {
  it('passes three tiles to the President and two to the Chancellor, in secret', () => {
    let state = game(7);
    state.drawPile.splice(0, 3, L, F, F);
    state = elect(state, 'p3');
    expect(getView(state, 'p0').myPolicies).toEqual([L, F, F]);
    expect(getView(state, 'p3').myPolicies).toBeNull();
    expect(errorOf(state, 'p3', { type: 'presidentDiscard', index: 0 })).toBe('NOT_YOUR_TURN');
    expect(errorOf(state, 'p0', { type: 'presidentDiscard', index: 3 })).toBe('INVALID_TARGET');

    state = act(state, 'p0', { type: 'presidentDiscard', index: 1 });
    expect(getView(state, 'p3').myPolicies).toEqual([L, F]);
    expect(getView(state, 'p0').myPolicies).toBeNull();

    state = act(state, 'p3', { type: 'chancellorDiscard', index: 1 });
    expect(state.policies).toEqual({ liberal: 1, fascist: 0 });
    expect(state.discardPile).toEqual([F, F]);
    const publicTypes = getView(state, null).log.map((e) => e.type);
    expect(publicTypes).toEqual(['gameStarted', 'nominated', 'voteResult', 'policyEnacted']);
  });

  it('reshuffles the discards in when fewer than three tiles remain', () => {
    const state = game(7, {
      drawPile: [L, L, L, F, F],
      discardPile: Array<Policy>(8).fill(F),
    });
    const after = govern(state, 'p3', L);
    expect(after.drawPile).toHaveLength(12);
    expect(after.discardPile).toHaveLength(0);
    expect(types(after)).toContain('deckReshuffled');
  });

  it('does not reshuffle with exactly three tiles left', () => {
    const state = game(7, { drawPile: [L, L, L, F, F, F], discardPile: [F] });
    expect(govern(state, 'p3', L).drawPile).toEqual([F, F, F]);
  });
});

describe('presidential powers', () => {
  const none = null;
  it.each([
    [5, [none, none, 'peek', 'execution', 'execution', none]],
    [6, [none, none, 'peek', 'execution', 'execution', none]],
    [7, [none, 'investigate', 'specialElection', 'execution', 'execution', none]],
    [8, [none, 'investigate', 'specialElection', 'execution', 'execution', none]],
    [9, ['investigate', 'investigate', 'specialElection', 'execution', 'execution', none]],
    [10, ['investigate', 'investigate', 'specialElection', 'execution', 'execution', none]],
  ])('%i players', (count, track) => {
    expect(fascistTrack(count)).toEqual(track);
    for (let fascist = 0; fascist < 5; fascist++) {
      const state = game(count, { policies: { liberal: 0, fascist } });
      expect(govern(state, 'p4', F).phase).toBe(track[fascist] ?? 'nomination');
    }
  });

  it('gives no power for a liberal policy', () => {
    const state = game(7, { policies: { liberal: 0, fascist: 3 } });
    expect(govern(state, 'p4', L).phase).toBe('nomination');
  });

  it('investigation shows the party to the President only, and Hitler looks fascist', () => {
    let state = govern(game(9), 'p5', F);
    state = act(state, 'p0', { type: 'investigate', targetId: 'p1' });
    expect(getView(state, 'p0').myInvestigation).toEqual({ targetId: 'p1', party: 'fascist' });
    expect(getView(state, 'p5').myInvestigation).toBeNull();
    expect(getView(state, 'p5').log.map((e) => e.type)).not.toContain('investigationResult');

    state = act(state, 'p0', { type: 'acknowledge' });
    const seen = (viewer: string) => getView(state, viewer).players[1]!;
    expect(seen('p0').party).toBe('fascist');
    expect(seen('p0').role).toBeUndefined();
    expect(seen('p5').party).toBeUndefined();
    expect(seen('p5').investigated).toBe(true);
    expect(state.presidentId).toBe('p1');
  });

  it('never investigates the same player twice', () => {
    let state = govern(game(9), 'p5', F);
    state = act(state, 'p0', { type: 'investigate', targetId: 'p6' });
    state = govern(act(state, 'p0', { type: 'acknowledge' }), 'p7', F);
    expect(state.phase).toBe('investigate');
    expect(errorOf(state, 'p1', { type: 'investigate', targetId: 'p6' })).toBe('INVALID_TARGET');
  });

  it('peek shows the next three tiles and leaves them in place', () => {
    let state = game(5, { policies: { liberal: 0, fascist: 2 } });
    state.drawPile.splice(3, 3, L, F, L);
    state = govern(state, 'p3', F);
    expect(getView(state, 'p0').myPolicies).toEqual([L, F, L]);
    expect(getView(state, 'p3').myPolicies).toBeNull();
    state = act(state, 'p0', { type: 'acknowledge' });
    expect(elect(state, 'p2').hand).toEqual([L, F, L]);
  });

  it('peek still has three tiles when the deck runs low', () => {
    const state = game(5, {
      policies: { liberal: 0, fascist: 2 },
      drawPile: [F, F, F, L],
      discardPile: Array<Policy>(11).fill(F),
    });
    expect(getView(govern(state, 'p3', F), 'p0').myPolicies).toHaveLength(3);
  });

  it('special election picks anyone, then the order goes on from the caller', () => {
    let state = govern(game(7, { policies: { liberal: 0, fascist: 2 } }), 'p4', F);
    expect(errorOf(state, 'p0', { type: 'specialElection', targetId: 'p0' })).toBe(
      'INVALID_TARGET',
    );
    // p4 is term-limited as Chancellor but may still be President.
    state = act(state, 'p0', { type: 'specialElection', targetId: 'p4' });
    expect(state).toMatchObject({ presidentId: 'p4', isSpecialElection: true });
    state = elect(state, 'p5', false);
    expect(state).toMatchObject({ presidentId: 'p1', isSpecialElection: false });
  });

  it('special election can make the next player President twice in a row', () => {
    let state = govern(game(7, { policies: { liberal: 0, fascist: 2 } }), 'p4', F);
    state = act(state, 'p0', { type: 'specialElection', targetId: 'p1' });
    state = govern(state, 'p5', L);
    expect(state.presidentId).toBe('p1');
  });

  it('execution removes a player without revealing the role, and skips their turn', () => {
    let state = govern(game(7, { policies: { liberal: 0, fascist: 3 } }), 'p4', F);
    expect(errorOf(state, 'p0', { type: 'execute', targetId: 'p0' })).toBe('INVALID_TARGET');
    state = elect(act(state, 'p0', { type: 'execute', targetId: 'p2' }), 'p5', false);
    expect(state.presidentId).toBe('p3');
    const seen = getView(state, 'p4').players[2]!;
    expect(seen).toMatchObject({ alive: false, confirmedNotHitler: true, eligible: false });
    expect(seen.role).toBeUndefined();
    expect(seen.party).toBeUndefined();
    expect(errorOf(state, 'p3', { type: 'nominate', targetId: 'p2' })).toBe('INVALID_TARGET');
  });
});

describe('veto', () => {
  const session = (setup: Partial<GameState> = {}) => {
    const state = elect(game(7, { policies: { liberal: 0, fascist: 5 }, ...setup }), 'p4');
    return act(state, 'p0', { type: 'presidentDiscard', index: 0 });
  };

  it('is locked before the fifth fascist policy', () => {
    const state = session({ policies: { liberal: 0, fascist: 4 } });
    expect(errorOf(state, 'p4', { type: 'proposeVeto' })).toBe('VETO_UNAVAILABLE');
    expect(getView(state, 'p4').legalActions).toHaveLength(1);
  });

  it('discards both tiles and advances the tracker when the President agrees', () => {
    let state = act(session(), 'p4', { type: 'proposeVeto' });
    expect(errorOf(state, 'p4', { type: 'answerVeto', accept: true })).toBe('NOT_YOUR_TURN');
    state = act(state, 'p0', { type: 'answerVeto', accept: true });
    expect(state).toMatchObject({
      phase: 'nomination',
      presidentId: 'p1',
      electionTracker: 1,
      policies: { liberal: 0, fascist: 5 },
      hand: [],
    });
    expect(state.discardPile).toHaveLength(3);
  });

  it('forces the Chancellor to enact when refused, with no second try', () => {
    let state = act(session(), 'p4', { type: 'proposeVeto' });
    state = act(state, 'p0', { type: 'answerVeto', accept: false });
    expect(state.phase).toBe('chancellorLegislation');
    expect(errorOf(state, 'p4', { type: 'proposeVeto' })).toBe('VETO_UNAVAILABLE');
    expect(errorOf(state, 'p4', { type: 'chancellorDiscard', index: 0 })).toBeNull();
  });

  it('causes chaos as the third failure, drawing from a refilled deck', () => {
    let state = session({
      electionTracker: 2,
      drawPile: [L, L, L],
      discardPile: Array<Policy>(4).fill(L),
    });
    expect(state.drawPile).toHaveLength(0);
    state = act(state, 'p4', { type: 'proposeVeto' });
    state = act(state, 'p0', { type: 'answerVeto', accept: true });
    expect(state).toMatchObject({
      policies: { liberal: 1, fascist: 5 },
      electionTracker: 0,
      lastGovernment: null,
      phase: 'nomination',
    });
    expect(state.drawPile).toHaveLength(6);
  });
});

describe('winning', () => {
  it.each<[string, GameState['policies'], Policy, Party]>([
    ['five liberal policies', { liberal: 4, fascist: 0 }, L, 'liberal'],
    ['six fascist policies', { liberal: 0, fascist: 5 }, F, 'fascist'],
  ])('%s', (_name, policies, tile, team) => {
    const state = govern(game(7, { policies }), 'p4', tile);
    expect(state.phase).toBe('gameOver');
    expect(state.winner).toEqual({ team, reason: `${team}Policies` });
  });

  it('Hitler elected Chancellor after three fascist policies', () => {
    const state = elect(game(7, { policies: { liberal: 0, fascist: 3 } }), 'p1');
    expect(state.winner).toEqual({ team: 'fascist', reason: 'hitlerElected' });
  });

  it('Hitler elected Chancellor earlier does not end the game or tell anyone', () => {
    const state = elect(game(7, { policies: { liberal: 0, fascist: 2 } }), 'p1');
    expect(state.phase).toBe('presidentLegislation');
    expect(types(state)).not.toContain('notHitler');
  });

  it('Hitler elected President does not end the game', () => {
    const state = game(7, { policies: { liberal: 0, fascist: 3 }, presidentId: 'p1' });
    expect(elect(state, 'p4').winner).toBeNull();
  });

  it('confirms a Chancellor is not Hitler after three fascist policies', () => {
    const state = elect(game(7, { policies: { liberal: 0, fascist: 3 } }), 'p4');
    expect(getView(state, null).players[4]!.confirmedNotHitler).toBe(true);
  });

  it('Hitler executed, which reveals every role and the whole log', () => {
    let state = govern(game(7, { policies: { liberal: 0, fascist: 3 } }), 'p4', F);
    state = act(state, 'p0', { type: 'execute', targetId: 'p1' });
    expect(state.winner).toEqual({ team: 'liberal', reason: 'hitlerExecuted' });
    const view = getView(state, null);
    expect(view.players.every((p) => p.role && p.party)).toBe(true);
    expect(view.log).toHaveLength(state.log.length);
    expect(view.log.at(-1)).toMatchObject({
      type: 'gameOver',
      winner: 'liberal',
      reason: 'hitlerExecuted',
    });
    expect(errorOf(state, 'p0', { type: 'acknowledge' })).toBe('GAME_OVER');
  });
});

describe('step', () => {
  it('goes up on every change of phase or player, but not on early votes', () => {
    let state = game(5);
    expect(state.step).toBe(0);
    state = act(state, 'p0', { type: 'nominate', targetId: 'p3' });
    expect(state.step).toBe(1);
    for (const id of ['p0', 'p1', 'p2', 'p3']) {
      state = act(state, id, { type: 'vote', ja: false });
      expect(state.step).toBe(1);
    }
    state = act(state, 'p4', { type: 'vote', ja: false });
    expect(getView(state, null).step).toBe(2);
  });
});

describe('bad input', () => {
  it.each([
    null,
    undefined,
    'vote',
    {},
    { type: 'constructor' },
    { type: 'nominate' },
    { type: 'nominate', targetId: { id: 'p3' } },
    { type: 'nominate', targetId: '__proto__' },
    { type: 'vote', ja: true },
  ])('rejects %j while waiting for a nomination', (action) => {
    expect(errorOf(game(5), 'p0', action)).not.toBeNull();
  });

  it('rejects malformed votes, indexes and answers', () => {
    const voting = act(game(5), 'p0', { type: 'nominate', targetId: 'p3' });
    expect(errorOf(voting, 'p0', { type: 'vote', ja: 'yes' })).toBe('INVALID_ACTION');
    const drawing = voteAll(voting, true);
    for (const index of ['0', 0.5, undefined]) {
      expect(errorOf(drawing, 'p0', { type: 'presidentDiscard', index })).toBe('INVALID_ACTION');
    }
    expect(errorOf(drawing, 'p0', { type: 'presidentDiscard', index: -1 })).toBe('INVALID_TARGET');
    expect(errorOf(game(5), 'stranger', { type: 'vote', ja: true })).toBe('NOT_A_PLAYER');
  });

  it('never changes the state it was given', () => {
    const state = game(5);
    const before = structuredClone(state);
    elect(state, 'p3');
    expect(state).toEqual(before);
  });
});
