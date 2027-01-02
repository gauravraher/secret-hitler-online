// Watching, practice games, the turn timer and chat.
import { expect, test } from 'vitest';
import { MAX_WATCHERS, REACTIONS } from '../src/protocol.ts';
import type { Client } from './harness.ts';
import { anyMove, connect, lobby, OPTIONS, restart, withBots } from './harness.ts';

const SECRETS = /presidentDrew|chancellorReceived|Discarded"|peekResult|investigationResult/;

async function watch(code: string, name = 'Wendy'): Promise<Client> {
  const client = await connect();
  client.send({ type: 'join', code, name });
  await client.until((all) => all.find((m) => m.type === 'openSeats'));
  client.send({ type: 'watch' });
  await client.roomWhere((r) => r.watching);
  return client;
}

const talk = (c: Client) => c.messages.filter((m) => m.type === 'chat');

test('a watcher sees a whole game without its secrets, and plays the next one', async () => {
  const { code, host } = await withBots(4);
  host.send({ type: 'start' });
  await host.roomWhere((r) => r.game !== null);
  const watcher = await watch(code);
  expect((await host.roomWhere((r) => r.watchers.length === 1)).watchers[0]!.name).toBe('Wendy');

  watcher.send({ type: 'action', step: watcher.room!.game!.step, action: { type: 'vote', ja: true } });
  await watcher.error('notInRoom');
  watcher.send({ type: 'takeSeat' });
  await watcher.error('notAllowed');
  watcher.send({ type: 'start' });

  let sent = -1;
  let nextMoveAt = 0;
  await host.until(() => {
    const game = host.room!.game!;
    // The test plays faster than people do, so stay below the message limit.
    const move = game.step === sent || Date.now() < nextMoveAt ? null : anyMove(game);
    if (move) {
      sent = game.step;
      nextMoveAt = Date.now() + 210;
      host.send({ type: 'action', step: game.step, action: move });
    }
    return game.winner ?? undefined;
  }, 20_000);
  await watcher.roomWhere((r) => r.game!.winner !== null);
  for (const m of watcher.messages) {
    if (m.type !== 'state' || !m.room.game || m.room.game.winner) continue;
    const { game } = m.room;
    expect(game.viewerId).toBeNull();
    expect(game.players.some((p) => p.role || p.party)).toBe(false);
    expect([game.myPolicies, game.myVote, game.myInvestigation]).toEqual([null, null, null]);
    expect(JSON.stringify(game.log)).not.toMatch(SECRETS);
  }
  expect(watcher.messages.some((m) => m.type === 'backup')).toBe(false);

  host.send({ type: 'backToLobby' });
  await watcher.roomWhere((r) => r.game === null);
  watcher.send({ type: 'takeSeat' });
  const room = await watcher.roomWhere((r) => !r.watching);
  expect(room.members.at(-1)).toMatchObject({ id: room.you, name: 'Wendy', isBot: false });
  expect(room.watchers).toEqual([]);
}, 30_000);

test('a full room can be watched, and a player can swap places with a watcher', async () => {
  const { code, players } = await lobby(10);
  const watcher = await watch(code, 'Player 2');
  expect(watcher.room!.watchers[0]!.name).toBe('Player 2 2');
  watcher.send({ type: 'takeSeat' });
  await watcher.error('roomFull');
  players[0]!.send({ type: 'giveUpSeat' });
  const sitting = await players[0]!.roomWhere((r) => r.watching);
  expect(sitting.members).toHaveLength(9);
  expect(sitting.members[0]!.isHost).toBe(true);
  watcher.send({ type: 'takeSeat' });
  await watcher.roomWhere((r) => r.members.length === 10 && !r.watching);

  // The one who stepped aside keeps the same key to the room.
  const { token } = players[0]!.messages.findLast((m) => m.type === 'joined')!;
  players[0]!.ws.close();
  const back = await connect();
  back.send({ type: 'resume', code, token });
  expect((await back.roomWhere(() => true)).watching).toBe(true);
});

test('the last person cannot step aside, and watching ends with the room', async () => {
  const { code, host } = await withBots(4);
  host.send({ type: 'giveUpSeat' });
  await host.error('notAllowed');
  host.send({ type: 'start' });
  await host.roomWhere((r) => r.game !== null);
  const [kicked, stays] = [await watch(code, 'A'), await watch(code, 'B')];
  host.send({ type: 'kick', playerId: kicked.room!.you });
  await kicked.until((all) => all.find((m) => m.type === 'removed' && m.reason === 'kicked'));
  host.send({ type: 'backToLobby' });
  await host.roomWhere((r) => r.game === null);
  host.send({ type: 'leave' });
  await stays.until((all) => all.find((m) => m.type === 'removed' && m.reason === 'closed'));
});

test('watching needs an offer first, and has a limit', async () => {
  const stranger = await connect();
  stranger.send({ type: 'watch' });
  await stranger.error('noRoom');

  const { code, host } = await withBots(4);
  host.send({ type: 'start' });
  await host.roomWhere((r) => r.game !== null);
  for (let i = 0; i < MAX_WATCHERS; i++) await watch(code, `W${i}`);
  stranger.send({ type: 'join', code, name: 'Late' });
  await stranger.until((all) => all.find((m) => m.type === 'openSeats'));
  stranger.send({ type: 'watch' });
  await stranger.error('roomFull');
});

test('the private room can be watched only with its passcode', async () => {
  await restart({ ...OPTIONS, privatePasscode: 'open' });
  const host = await connect();
  host.send({ type: 'join', code: 'NYE', name: 'Ada', passcode: 'open' });
  await host.joined();
  for (let i = 0; i < 4; i++) host.send({ type: 'addBot' });
  await host.roomWhere((r) => r.members.length === 5);
  host.send({ type: 'start' });
  await host.roomWhere((r) => r.game !== null);

  const stranger = await connect();
  stranger.send({ type: 'join', code: 'NYE', name: 'Eve', passcode: 'guess' });
  await stranger.error('badPasscode');
  stranger.send({ type: 'watch' });
  await stranger.error('noRoom');
  stranger.send({ type: 'join', code: 'NYE', name: 'Eve', passcode: 'open' });
  await stranger.until((all) => all.find((m) => m.type === 'openSeats'));
  stranger.send({ type: 'watch' });
  await stranger.roomWhere((r) => r.watching);
});

test('a practice game starts at once, and the first one makes you a Liberal President', async () => {
  for (let i = 0; i < 5; i++) {
    const client = await connect();
    client.send({ type: 'practice', name: 'Ada', face: 2 });
    const room = await client.roomWhere((r) => r.game !== null);
    expect(room.practice).toBe(true);
    expect(room.members.filter((m) => m.isBot)).toHaveLength(4);
    expect(room.game!.presidentId).toBe(room.you);
    expect(room.game!.players.find((p) => p.id === room.you)!.role).toBe('liberal');
  }
});

test('when time runs out the computer moves, and everyone is told', async () => {
  await restart({ ...OPTIONS, limits: { ...OPTIONS.limits, timerSecondMs: 2 } });
  const { players } = await lobby(5);
  players[1]!.send({ type: 'setTimer', seconds: 60 });
  await players[1]!.error('notHost');
  players[0]!.send({ type: 'setTimer', seconds: 61 });
  await players[0]!.error('badMessage');
  players[0]!.send({ type: 'setTimer', seconds: 60 });
  await players[1]!.roomWhere((r) => r.turnSeconds === 60);
  players[0]!.send({ type: 'start' });
  const first = await players[1]!.roomWhere((r) => r.game !== null);
  expect(first.msLeft).toBeGreaterThan(120);
  const president = first.members.find((m) => m.id === first.game!.presidentId)!.name;
  const notice = await players[1]!.until((all) => all.find((m) => m.type === 'notice'));
  expect(notice.values).toEqual({ names: president });
  // Nobody touches anything, and the game still ends.
  await players[1]!.until(() => players[1]!.room!.game!.winner ?? undefined, 20_000);
  expect(players[1]!.room!.msLeft).toBeNull();
}, 30_000);

test('without a timer, the game waits', async () => {
  const { players } = await lobby(5);
  players[0]!.send({ type: 'start' });
  const room = await players[0]!.roomWhere((r) => r.game !== null);
  expect([room.turnSeconds, room.msLeft]).toEqual([null, null]);
});

test('chat and reactions reach everyone in the room, cleaned up', async () => {
  const { players } = await lobby(3);
  players[1]!.send({ type: 'chat', text: '  hi\u202E\n there 👩‍🚀 ' });
  players[1]!.send({ type: 'react', reaction: 2 });
  for (const p of players) {
    await p.until(() => (talk(p).length === 2 ? true : undefined));
    expect(talk(p)[0]).toMatchObject({ name: 'Player 2', text: 'hi there 👩‍🚀' });
    expect(talk(p)[1]).toMatchObject({ name: 'Player 2', reaction: 2 });
  }
  players[1]!.send({ type: 'chat', text: 'x'.repeat(900) });
  const long = await players[0]!.until(() => talk(players[0]!)[2]);
  expect(long.type === 'chat' && long.text).toHaveLength(160);
  for (const bad of [REACTIONS.length, -1, 'length', null]) {
    players[2]!.send({ type: 'react', reaction: bad });
  }
  await players[2]!.until((all) => (all.filter((m) => m.type === 'error').length === 4 ? true : undefined));
  for (let i = 0; i < 9; i++) players[0]!.send({ type: 'chat', text: `${i}` });
  await players[0]!.error('tooFast');
  const outsider = await connect();
  outsider.send({ type: 'chat', text: 'hello' });
  await outsider.error('notInRoom');
});

test('those who must stay silent cannot chat', async () => {
  const { code, players } = await lobby(5);
  players[0]!.send({ type: 'start' });
  const { game } = await players[0]!.roomWhere((r) => r.game !== null);
  const watcher = await watch(code);
  watcher.send({ type: 'chat', text: 'I know!' });
  await watcher.error('notAllowed');

  const of = (id: string) => players.find((p) => p.room!.you === id)!;
  const president = of(game!.presidentId);
  await president.roomWhere((r) => r.game !== null);
  const target = president.room!.game!.legalActions[0]!;
  const chancellorId = 'targetIds' in target ? target.targetIds[0]! : '';
  president.send({ type: 'action', step: game!.step, action: { type: 'nominate', targetId: chancellorId } });
  for (const p of players) {
    const { game: now } = await p.roomWhere((r) => r.game!.phase === 'voting');
    p.send({ type: 'action', step: now!.step, action: { type: 'vote', ja: true } });
  }
  await president.roomWhere((r) => r.game!.phase === 'presidentLegislation');
  president.send({ type: 'chat', text: 'Two Fascist, one Liberal' });
  await president.error('notAllowed');
  of(chancellorId).send({ type: 'react', reaction: 0 });
  await of(chancellorId).error('notAllowed');
  const other = players.find((p) => ![president, of(chancellorId)].includes(p))!;
  other.send({ type: 'chat', text: 'Hurry up' });
  await president.until(() => talk(president)[0]);
});

test('the timer and practice mode survive a restart', async () => {
  const host = await connect();
  host.send({ type: 'practice', name: 'Ada' });
  await host.roomWhere((r) => r.game !== null);
  const { code, token } = await host.joined();
  const { sealed } = host.messages.findLast((m) => m.type === 'backup')!;
  await restart();
  const back = await connect();
  back.send({ type: 'resume', code, token, backup: sealed });
  expect((await back.roomWhere((r) => r.game !== null)).practice).toBe(true);
});
