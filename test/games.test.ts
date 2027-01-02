// Whole games at every size, checking that nobody is sent a secret.
import { expect, test } from 'vitest';
import { anyMove, lobby } from './harness.ts';
import type { Client } from './harness.ts';

test.each([5, 6, 7, 8, 9, 10])(
  'plays a whole game with %i players, and nobody is sent a secret',
  async (count) => {
    const { players } = await lobby(count);
    // The test plays faster than people do, so stay below the message limit.
    const play = (p: Client) => {
      const game = p.room?.game;
      const move = game && anyMove(game);
      if (move) p.send({ type: 'action', step: game.step, action: move });
    };
    players[0]!.send({ type: 'start' });
    await Promise.all(players.map((p) => p.roomWhere((r) => r.game !== null)));

    for (let turn = 0; turn < 400; turn++) {
      const game = players[0]!.room!.game!;
      if (game.phase === 'gameOver') break;
      const actors = players.filter((p) => game.waitingOn.includes(p.room!.you));
      for (const p of actors) play(p);
      await Promise.all(players.map((p) => p.roomWhere((r) => r.game!.step > game.step)));
      await new Promise((resolve) => setTimeout(resolve, 60));
    }

    for (const p of players) {
      expect(p.room!.game!.phase).toBe('gameOver');
      for (const m of p.messages) {
        if (m.type !== 'state' || !m.room.game || m.room.game.phase === 'gameOver') continue;
        const { game } = m.room;
        const me = game.players.find((q) => q.id === m.room.you)!;
        const known = game.players.filter((q) => q.role && q.id !== me.id);
        const mayKnow = me.role === 'fascist' || (me.role === 'hitler' && count <= 6);
        if (!mayKnow) expect(known).toEqual([]);
        expect(JSON.stringify(game)).not.toMatch(/drawPile|discardPile|"hand"|visibleTo|"rng"/);
      }
      expect(p.messages.filter((m) => m.type === 'error')).toEqual([]);
    }
  },
  60_000,
);
