import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it } from 'vitest';
import { applyAction, createGame, getView } from './index.ts';
import type { Action, GameState, LegalAction, Policy } from './index.ts';
import { createRng, randomInt, shuffle, type RngState } from './rng.ts';

// These games make millions of checks, so they use `assert`: `expect` is far slower.
const GAMES_PER_COUNT = 150;

function choose(rng: RngState, legal: LegalAction): Action {
  const coin = () => randomInt(rng, 2) === 0;
  switch (legal.type) {
    case 'nominate':
    case 'investigate':
    case 'specialElection':
    case 'execute':
      assert(legal.targetIds.length > 0);
      return {
        type: legal.type,
        targetId: legal.targetIds[randomInt(rng, legal.targetIds.length)]!,
      };
    case 'vote':
      return { type: 'vote', ja: coin() };
    case 'presidentDiscard':
    case 'chancellorDiscard':
      return { type: legal.type, index: randomInt(rng, legal.handSize) };
    case 'answerVeto':
      return { type: 'answerVeto', accept: coin() };
    case 'proposeVeto':
    case 'acknowledge':
      return { type: legal.type };
  }
}

function checkInvariants(state: GameState): void {
  const { liberal, fascist } = state.policies;
  const tiles: Policy[] = [...state.drawPile, ...state.discardPile, ...state.hand];
  assert.equal(tiles.filter((t) => t === 'liberal').length + liberal, 6);
  assert.equal(tiles.filter((t) => t === 'fascist').length + fascist, 11);
  assert(state.electionTracker < 3);
  if (state.phase === 'nomination') assert(state.drawPile.length >= 3);

  const president = state.players.find((p) => p.id === state.presidentId)!;
  if (state.phase !== 'gameOver') assert(president.alive);
}

/**
 * Changes everything the viewer shouldn't know, then checks that their view is
 * the same. Any difference would be a leak a cheater could read in the browser.
 */
function checkNoLeaks(rng: RngState, state: GameState): void {
  if (state.phase === 'gameOver') return;
  for (const viewerId of [null, ...state.players.map((p) => p.id)]) {
    const view = getView(state, viewerId);
    const altered: GameState = {
      ...state,
      rng: [1, 2, 3, 4],
      players: state.players.map((p) => ({ ...p })),
      votes: state.votes.map((v) => (v.playerId === viewerId ? v : { ...v, ja: !v.ja })),
      log: state.log.map((entry) =>
        entry.visibleTo && !entry.visibleTo.includes(viewerId ?? '')
          ? { ...entry, event: { type: 'presidentDiscarded', policy: 'liberal' } }
          : entry,
      ),
    };

    // Worked out from the rules here, not read from the view being tested.
    const isPresident = viewerId === state.presidentId;
    const isChancellor = viewerId === state.chancellorId;
    const mayKnowHand =
      (isPresident && ['presidentLegislation', 'vetoDecision'].includes(state.phase)) ||
      (isChancellor && ['chancellorLegislation', 'vetoDecision'].includes(state.phase));
    if (!mayKnowHand) altered.hand = altered.hand.map(flip);
    const peeked = isPresident && state.phase === 'peek' ? 3 : 0;
    altered.drawPile = altered.drawPile.map((t, i) => (i < peeked ? t : flip(t)));
    altered.discardPile = altered.discardPile.map(flip);

    const viewerRole = state.players.find((p) => p.id === viewerId)?.role;
    const knowsTeam =
      viewerRole === 'fascist' || (viewerRole === 'hitler' && state.players.length <= 6);
    if (!knowsTeam) {
      const investigated = state.log.flatMap(({ event }) =>
        event.type === 'investigated' && event.presidentId === viewerId ? [event.targetId] : [],
      );
      const unknown = altered.players.filter(
        (p) => p.id !== viewerId && !investigated.includes(p.id),
      );
      const roles = shuffle(rng, unknown.map((p) => p.role));
      unknown.forEach((p, i) => (p.role = roles[i]!));
    }

    const same = isDeepStrictEqual(getView(altered, viewerId), view);
    if (!same) assert.deepEqual(getView(altered, viewerId), view);
  }
}

function flip(policy: Policy): Policy {
  return policy === 'liberal' ? 'fascist' : 'liberal';
}

describe('random full games', () => {
  const reasons = new Set<string>();
  const events = new Set<string>();

  it.each([5, 6, 7, 8, 9, 10])('%i players always reach a fair end', (count) => {
    for (let n = 0; n < GAMES_PER_COUNT; n++) {
      const seed = `${count}-${n}`;
      const rng = createRng(`moves-${seed}`);
      let state = createGame({
        players: Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `P${i}` })),
        seed,
      });
      let moves = 0;
      while (state.phase !== 'gameOver') {
        assert(++moves < 2000);
        const { waitingOn } = getView(state, null);
        const actorId = waitingOn[randomInt(rng, waitingOn.length)]!;
        const { legalActions } = getView(state, actorId);
        const action = choose(rng, legalActions[randomInt(rng, legalActions.length)]!);
        const result = applyAction(state, actorId, action);
        if (!result.ok) throw new Error(`${seed}: ${JSON.stringify([action, result.error])}`);
        state = result.state;
        checkInvariants(state);
        if (n < 15) checkNoLeaks(rng, state);
      }
      reasons.add(state.winner!.reason);
      for (const entry of state.log) events.add(entry.event.type);
    }
  }, 60_000);

  it('covers every ending and every kind of event', () => {
    expect([...reasons].sort()).toEqual([
      'fascistPolicies',
      'hitlerElected',
      'hitlerExecuted',
      'liberalPolicies',
    ]);
    expect([...events].sort()).toEqual([
      'chancellorDiscarded',
      'chancellorReceived',
      'deckReshuffled',
      'executed',
      'gameOver',
      'gameStarted',
      'investigated',
      'investigationResult',
      'nominated',
      'notHitler',
      'peekResult',
      'peeked',
      'policyEnacted',
      'presidentDiscarded',
      'presidentDrew',
      'specialElection',
      'vetoProposed',
      'vetoRefused',
      'vetoed',
      'voteResult',
    ]);
  });
});
