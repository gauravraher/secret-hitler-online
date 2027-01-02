// The game itself. Shows what the server sent and offers only the moves it allows.
import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useState } from 'preact/hooks';
import type {
  Action,
  GameView,
  LegalAction,
  LogEntryView,
  Party,
  PlayerView,
  Policy,
  Power,
} from '../../src/engine/index.ts';
import type { RoomState } from '../../src/protocol.ts';
import { store } from './connection.ts';
import type { ConnectionState, GameConnection } from './connection.ts';
import { ChatButton } from './chat.tsx';
import { coachText, tipFor } from './coach.ts';
import { t } from './i18n.ts';
import type { Language } from './i18n.ts';
import { Awards, RecapSheet } from './recap.tsx';
import { HistorySheet, RoleDetails, RoleSheet, RoomSheet, RulesSheet } from './sheets.tsx';
import { play } from './sound.ts';
import {
  describeEvent,
  nameOf,
  partyName,
  passedTitle,
  powerName,
  promptFor,
  roleName,
  roundNumber,
  winReason,
  winTitle,
} from './text.ts';
import { Face, faceOf, Icon, memberOf, partyClass, partyIcon, roleParty, Scoreboard } from './ui.tsx';
import type { IconName } from './ui.tsx';

/** Alert again after this long if the player has not moved. */
const REMIND_MS = 25_000;
/** The clock turns urgent for the last seconds. */
const HURRY_S = 10;

interface Props {
  room: RoomState;
  game: GameView;
  connection: GameConnection;
}

type Moment = Extract<
  LogEntryView,
  { type: 'gameStarted' | 'voteResult' | 'policyEnacted' | 'executed' }
>;

const isMoment = (e: LogEntryView): e is Moment =>
  ['gameStarted', 'voteResult', 'policyEnacted', 'executed'].includes(e.type);

/** Events that take over the screen until the player has read them. */
function useMoments(room: RoomState, game: GameView): [Moment | null, () => void] {
  const key = `seen:${room.code}`;
  const latest = game.log.at(-1)?.seq ?? 0;
  const [seen, setSeen] = useState(() => store.get<number>(key) ?? -1);
  // A lower number than we have seen means a new game began in the same room.
  const from = seen > latest ? -1 : seen;
  const pending = useMemo(() => {
    const all = game.log.filter(
      // Watchers have no role to look at.
      (e): e is Moment =>
        e.seq > from && isMoment(e) && !(e.type === 'gameStarted' && game.viewerId === null),
    );
    // After a long absence, catch up with the newest and leave the rest to the history.
    const role = all.filter((e) => e.type === 'gameStarted');
    return [...role, ...all.filter((e) => e.type !== 'gameStarted').slice(-3)];
  }, [game, from]);
  const next = pending[0] ?? null;
  return [
    next,
    () => {
      if (!next) return;
      // Finishing the last one also skips quiet events, so they are not looked at again.
      const mark = pending.length > 1 ? next.seq : latest;
      store.set(key, mark);
      setSeen(mark);
    },
  ];
}

/** A sound for each thing that happens, heard by everyone alike. */
function useSounds(game: GameView, moment: Moment | null, isMyTurn: boolean, endsAt: number | null) {
  useEffect(() => {
    if (moment?.type === 'voteResult') play('vote');
    if (moment?.type === 'policyEnacted') play(moment.policy);
    if (moment?.type === 'executed') play('out');
  }, [moment?.seq]);
  useEffect(() => {
    if (!game.winner || moment) return;
    const role = game.players.find((p) => p.id === game.viewerId)?.role;
    play(role && roleParty(role) !== game.winner.team ? 'lost' : 'won');
  }, [game.winner === null, moment === null]);
  useEffect(() => {
    if (!isMyTurn) return;
    const alert = () => {
      play('turn');
      // Browsers refuse this until the player has touched the page.
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([80, 60, 80]);
    };
    alert();
    // Once more for those who put the phone down.
    const again = setTimeout(alert, REMIND_MS);
    return () => clearTimeout(again);
  }, [isMyTurn]);
  useEffect(() => {
    if (!isMyTurn || endsAt === null) return;
    const hurry = setTimeout(() => play('hurry'), Math.max(0, endsAt - Date.now() - HURRY_S * 1000));
    return () => clearTimeout(hurry);
  }, [isMyTurn, endsAt === null, game.step]);
}

/** Time left for the current move. */
function Clock({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [endsAt]);
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  return (
    <p class={`clock${left <= HURRY_S ? ' hurry' : ''}`} role="timer">
      {t('Time left: {time}', { time })}
    </p>
  );
}

function Coach({ tip }: { tip: Parameters<typeof coachText>[0] | null }) {
  const [isOn, setOn] = useState(true);
  if (!tip || !isOn) return null;
  return (
    <aside class="coach" aria-label={t('Coach')}>
      <p>
        <b>{t('Coach')}:</b> {coachText(tip)}
      </p>
      <button class="t" onClick={() => setOn(false)}>
        {t('Hide tips')}
      </button>
    </aside>
  );
}

export function Game({
  room,
  game,
  connection,
  state,
  onLanguage,
}: Props & { state: ConnectionState; onLanguage: (language: Language) => void }) {
  const { status, turnEndsAt } = state;
  const [moment, dismiss] = useMoments(room, game);
  const [sheet, setSheet] = useState<'role' | 'history' | 'rules' | 'room' | null>(null);
  const me = game.players.find((p) => p.id === game.viewerId);
  const act = (action: Action) => connection.send({ type: 'action', step: game.step, action });
  const mine = game.viewerId !== null && game.waitingOn.includes(game.viewerId);
  useSounds(game, moment, mine, turnEndsAt);

  useEffect(() => {
    if (!mine || game.phase === 'gameOver') return;
    document.title = `${t('Your turn')} · Weasels in Ties`;
    return () => {
      document.title = 'Weasels in Ties';
    };
  }, [mine, game.phase]);
  useEffect(() => window.scrollTo(0, 0), [moment?.seq, game.step]);

  if (moment?.type === 'gameStarted') return <RoleReveal room={room} game={game} onReady={dismiss} />;
  if (!moment && game.phase === 'gameOver') {
    return <GameOver room={room} game={game} connection={connection} />;
  }

  const legal = <T extends LegalAction['type']>(type: T) =>
    game.legalActions.find((a): a is Extract<LegalAction, { type: T }> => a.type === type);
  const shared = { room, game, act };
  const screenKey = moment ? `m${moment.seq}` : `s${game.step}`;

  let screen;
  let takeover = true;
  if (moment?.type === 'voteResult') {
    screen = <VoteResult {...shared} event={moment} onDone={dismiss} />;
  } else if (moment?.type === 'policyEnacted') {
    screen = <PolicyPassed {...shared} event={moment} onDone={dismiss} />;
  } else if (moment?.type === 'executed') {
    screen = <Executed {...shared} event={moment} onDone={dismiss} />;
  } else if (game.phase === 'voting' && legal('vote')) {
    screen = <Vote {...shared} />;
  } else if (legal('presidentDiscard') || legal('chancellorDiscard')) {
    screen = <PolicyCards {...shared} canVeto={Boolean(legal('proposeVeto'))} />;
  } else if (legal('answerVeto')) {
    screen = <VetoAnswer {...shared} />;
  } else if (legal('acknowledge') && game.phase === 'peek') {
    screen = <Peek {...shared} />;
  } else if (legal('acknowledge') && game.myInvestigation) {
    screen = <InvestigationResult {...shared} />;
  } else {
    takeover = false;
    screen = <Board {...shared} out={me?.alive === false} />;
  }

  return (
    <>
      <header class="row spread top-bar">
        <button class="room-button" onClick={() => setSheet('room')}>
          <span class="d">{t('Round {n}', { n: roundNumber(game) })}</span>
          <span class="m">{t('Room {code}', { code: room.code })}</span>
        </button>
        <nav class="row" aria-label={t('Game')}>
          {me && (
            <button class="t" onClick={() => setSheet('role')}>
              {t('My role')}
            </button>
          )}
          <button class="t" onClick={() => setSheet('history')}>
            {t('History')}
          </button>
          <button class="t" onClick={() => setSheet('rules')}>
            {t('Rules')}
          </button>
          <ChatButton />
        </nav>
      </header>
      {takeover && <Score game={game} />}
      {turnEndsAt !== null && <Clock endsAt={turnEndsAt} />}
      {room.practice && <Coach tip={tipFor(game, moment)} />}
      {status !== 'online' && (
        <div class="banner row wrap" role="status">
          <p class="grow">
            <b>{t('Reconnecting…')}</b> {t('Your seat and role are safe.')}
          </p>
          <button class="b dark mini" onClick={() => connection.retry()}>
            {t('Try again now')}
          </button>
        </div>
      )}
      {room.seatRequests.map((request) => {
        const name = nameOf(game, request.playerId);
        const answer = (accept: boolean) =>
          connection.send({ type: 'answerSeat', requestId: request.id, accept });
        return (
          <div class="banner row wrap" role="status" key={request.id}>
            <Face face={faceOf(room, request.playerId)} size={44} />
            <p class="grow">
              {t('Someone is asking for the seat of {name}. Is it really {name}?', { name })}
            </p>
            <div class="row banner-buttons">
              <button class="b dark mini" onClick={() => answer(true)}>
                {t('Let them in')}
              </button>
              <button class="b q mini" onClick={() => answer(false)}>
                {t('Refuse')}
              </button>
            </div>
          </div>
        );
      })}
      <div class="screen" key={screenKey}>
        {screen}
      </div>
      {sheet === 'role' && <RoleSheet room={room} game={game} onClose={() => setSheet(null)} />}
      {sheet === 'history' && <HistorySheet game={game} onClose={() => setSheet(null)} />}
      {sheet === 'rules' && <RulesSheet game={game} onClose={() => setSheet(null)} />}
      {sheet === 'room' && (
        <RoomSheet
          room={room}
          connection={connection}
          onLanguage={onLanguage}
          onClose={() => setSheet(null)}
        />
      )}
    </>
  );
}

interface ScreenProps {
  room: RoomState;
  game: GameView;
  act: (action: Action) => void;
}

function Score({ game }: { game: GameView }) {
  return (
    <div class="score">
      <span class="L">{t('Liberal {n} of {max}', { n: game.board.liberal, max: 5 })}</span>
      <span class="F">{t('Fascist {n} of {max}', { n: game.board.fascist, max: 6 })}</span>
    </div>
  );
}

function RoleReveal({ room, game, onReady }: { room: RoomState; game: GameView; onReady: () => void }) {
  const [shown, setShown] = useState(false);
  const role = game.players.find((p) => p.id === game.viewerId)?.role;
  if (!shown || !role) {
    return (
      <main class="pg in centered">
        <h1>{t('Your secret role')}</h1>
        <p>{t('Make sure nobody can see your screen.')}</p>
        {room.practice && <Coach tip="roleCover" />}
        <button class="role-cover" onClick={() => setShown(true)} aria-hidden="true" tabIndex={-1}>
          <Icon name="key" size={150} />
        </button>
        <div class="end">
          <button class="b" onClick={() => setShown(true)}>
            {t('Show my role')}
          </button>
        </div>
      </main>
    );
  }
  return (
    <main class="pg in centered" key="shown">
      <h1>{role === 'hitler'
          ? t('You are Hitler')
          : role === 'fascist'
            ? t('You are a Fascist')
            : t('You are a Liberal')}</h1>
      <RoleDetails room={room} game={game} />
      {room.practice && <Coach tip={role === 'liberal' ? 'roleLiberal' : 'roleFascist'} />}
      <div class="end">
        <button class="b" onClick={onReady}>
          {t('Hide it, I’m ready')}
        </button>
      </div>
    </main>
  );
}

const POWER_ICON: Record<Power, IconName> = {
  investigate: 'investigate',
  specialElection: 'special',
  peek: 'peek',
  execution: 'execute',
};

function Tracks({ game }: { game: GameView }) {
  const { liberal, fascist, tracker, drawCount, discardCount, powers } = game.board;
  const slotLabel = (i: number): string => {
    if (i === 5) return t('Fascists win');
    const power = powers[i];
    const name = power ? powerName(power) : t('No power');
    return i === 4 ? t('{power}, veto unlocked', { power: name }) : name;
  };
  return (
    <div class="tracks">
      <section>
        <div class="row spread track-head">
          <h2 class="h3 lib-text">{t('Liberal {n} of {max}', { n: liberal, max: 5 })}</h2>
          <span class="m small-text">{t('Five policies win')}</span>
        </div>
        <ol class="track five">
          {Array.from({ length: 5 }, (_, i) =>
            i < liberal ? (
              <li class="slot L" key={i}>
                <Icon name="lib" size={46} label={t('Passed')} />
              </li>
            ) : (
              <li class="slot lib-empty" key={i}>
                <Icon name={i === 4 ? 'win' : 'none'} size={26} label={i === 4 ? t('Liberals win') : t('Empty')} />
              </li>
            ),
          )}
        </ol>
      </section>
      <section>
        <div class="row spread track-head">
          <h2 class="h3 fas-text">{t('Fascist {n} of {max}', { n: fascist, max: 6 })}</h2>
          {fascist < 6 && <span class="m small-text">{t('Next: {what}', { what: slotLabel(fascist) })}</span>}
        </div>
        <ol class="track six">
          {Array.from({ length: 6 }, (_, i) => {
            if (i < fascist) {
              return (
                <li class="slot F" key={i}>
                  <Icon name="fas" size={42} label={t('Passed')} />
                </li>
              );
            }
            const power = powers[i];
            const icon = i === 5 ? 'win' : power ? POWER_ICON[power] : 'none';
            return (
              <li class="slot fas-empty" key={i}>
                <Icon name={icon} size={28} label={slotLabel(i)} />
              </li>
            );
          })}
        </ol>
      </section>
      <div class="row spread counts">
        <div class="row failed">
          <span>{t('Failed votes')}</span>
          {[0, 1, 2].map((i) => (
            <span key={i} class={`dot${i < tracker ? ' on' : ''}`} aria-hidden="true" />
          ))}
          <span>{t('{n} of {max}', { n: tracker, max: 3 })}</span>
        </div>
        <span class="m">
          {t('Deck {deck}, discard {discard}', { deck: drawCount, discard: discardCount })}
        </span>
      </div>
    </div>
  );
}

function seatTag(game: GameView, p: PlayerView, away: boolean): string {
  if (!p.alive) return t('Out');
  const job = p.isPresident ? t('President') : p.isChancellor ? t('Chancellor') : '';
  if (away) return job ? t('{job}, away', { job }) : t('Away');
  if (job) return job;
  if (game.phase === 'nomination' && p.termLimited) return t('Just served');
  if (p.confirmedNotHitler) return t('Not Hitler');
  return '';
}

/** The home screen of the game. Also where a player is picked for a vote or a power. */
function Board({ room, game, act, out }: ScreenProps & { out: boolean }) {
  const [picked, setPicked] = useState<string | null>(null);
  const choice = game.legalActions.find((a) => 'targetIds' in a);
  const targets = choice && 'targetIds' in choice ? choice : null;
  const prompt = promptFor(game);
  const pickedName = picked ? nameOf(game, picked) : '';
  const verb = {
    nominate: 'Nominate {name}',
    investigate: 'Investigate {name}',
    specialElection: 'Choose {name}',
    execute: 'Execute {name}',
  };
  const news = game.log.findLast((e) => !e.private && !isMoment(e) && e.type !== 'nominated');
  const lastVote = game.log.findLast((e) => e.type === 'voteResult');
  const freshNews = news && news.seq > (lastVote?.seq ?? 0) ? describeEvent(game, news) : null;
  return (
    <>
      <main class="pg board">
        <Tracks game={game} />
        <section aria-label={t('Players')}>
          <div class="seats">
            {game.players.map((p) => {
              const can = targets?.targetIds.includes(p.id) ?? false;
              const barred = game.phase === 'nomination' && p.termLimited;
              const away = memberOf(room, p.id)?.connected === false;
              const on = picked === p.id;
              return (
                <button
                  key={p.id}
                  class={`seat${can ? ' can' : ''}${on ? ' on' : ''}${!p.alive || barred ? ' no' : ''}`}
                  disabled={!can}
                  aria-pressed={can ? on : undefined}
                  onClick={() => setPicked(p.id)}
                >
                  <Face face={faceOf(room, p.id)} size={48} />
                  <span class="seat-name">{p.id === game.viewerId ? t('You') : p.name}</span>
                  <small>{seatTag(game, p, away)}</small>
                </button>
              );
            })}
          </div>
        </section>
      </main>
      <div class={`dock${prompt.mine ? ' mine' : ''}`} aria-live="polite">
        <div>
          <div class="dock-text">
            {freshNews && <p class="m small-text news">{freshNews}</p>}
            {prompt.mine && <p class="your-turn">{t('Your turn')}</p>}
            <h1 class="h2">{prompt.title}</h1>
            <p class="m">
              {out
                ? t('You are out. Keep watching, but please don’t talk about the game or your role.')
                : prompt.detail}
            </p>
          </div>
          {targets && (
            <button
              class="b"
              disabled={!picked}
              onClick={() => picked && act({ type: targets.type, targetId: picked })}
            >
              {picked ? t(verb[targets.type], { name: pickedName }) : t('Tap a player')}
            </button>
          )}
        </div>
      </div>
    </>
  );
}

function Vote({ room, game, act }: ScreenProps) {
  const alive = game.players.filter((p) => p.alive);
  const voted = alive.filter((p) => p.hasVoted).length;
  const leaders = [
    { id: game.presidentId, job: t('President') },
    { id: game.chancellorId!, job: t('Chancellor') },
  ];
  const next =
    game.board.fascist >= 3
      ? t('Careful: if the Chancellor is Hitler, the Fascists win now.')
      : game.board.tracker === 2
        ? t('Two votes have failed. If this one fails too, the top policy passes by itself.')
        : t('If it fails, the next player becomes President.');
  return (
    <main class="pg in">
      <h1>{t('Vote on this government')}</h1>
      <div class="government">
        {leaders.map(({ id, job }) => (
          <div key={job}>
            <Face face={faceOf(room, id)} size={68} />
            <span class="strong">{nameOf(game, id)}</span>
            <span class="m">{job}</span>
          </div>
        ))}
      </div>
      <p>{next}</p>
      <ul class="voters" aria-label={t('Who has voted')}>
        {alive.map((p) => (
          <li key={p.id} class={p.hasVoted ? '' : 'm'}>
            <Face face={faceOf(room, p.id)} size={38} />
            <span class="seat-name">{nameOf(game, p.id)}</span>
            <b>{p.hasVoted ? t('Voted') : memberOf(room, p.id)?.connected === false ? t('Away') : '…'}</b>
          </li>
        ))}
      </ul>
      <div class="end">
        <div class="row ballots">
          <button
            class={`b yes${game.myVote === true ? ' chosen' : ''}`}
            aria-pressed={game.myVote === true}
            onClick={() => act({ type: 'vote', ja: true })}
          >
            {t('Yes')}
          </button>
          <button
            class={`b nope${game.myVote === false ? ' chosen' : ''}`}
            aria-pressed={game.myVote === false}
            onClick={() => act({ type: 'vote', ja: false })}
          >
            {t('No')}
          </button>
        </div>
        <p class="m centered-text" aria-live="polite">
          {game.myVote === null
            ? t('{n} of {max} have voted. Votes are shown together.', { n: voted, max: alive.length })
            : game.myVote
              ? t('You voted yes. You can change it until everyone has voted.')
              : t('You voted no. You can change it until everyone has voted.')}
        </p>
      </div>
    </main>
  );
}

function VoteResult(
  props: ScreenProps & { event: Extract<Moment, { type: 'voteResult' }>; onDone: () => void },
) {
  const { room, game, event } = props;
  const yes = event.votes.filter((v) => v.ja).length;
  const no = event.votes.length - yes;
  const name = (id: string) => nameOf(game, id);
  const cleared = game.log.some((e) => e.type === 'notHitler' && e.seq === event.seq + 1);
  const values = { president: name(event.presidentId), chancellor: name(event.chancellorId) };
  return (
    <main class="pg in">
      <h1>
        {event.passed
          ? t('Elected, {yes} to {no}', { yes, no })
          : t('Rejected, {yes} to {no}', { yes, no })}
      </h1>
      <p>
        {t('President: {president}. Chancellor: {chancellor}.', values)}
        {!event.passed && ` ${t('They did not get enough votes. A tie also fails.')}`}
        {cleared && ` ${t('The Chancellor is not Hitler.')}`}
      </p>
      <ul class="seats">
        {event.votes.map((v) => (
          <li key={v.playerId} class="seat can">
            <Face face={faceOf(room, v.playerId)} size={44} />
            <span class="seat-name">{name(v.playerId)}</span>
            <span class={`d ballot ${v.ja ? 'yes' : 'nope'}`}>{v.ja ? t('Yes') : t('No')}</span>
          </li>
        ))}
      </ul>
      <div class="end">
        <button class="b" onClick={props.onDone}>
          {t('Continue')}
        </button>
      </div>
    </main>
  );
}

function BigMoment(props: {
  party: Party | null;
  title: string;
  art: ComponentChildren;
  text: string;
  onDone: () => void;
}) {
  return (
    <main class={`pg moment ${props.party ? partyClass(props.party) : ''}`}>
      <h1>{props.title}</h1>
      <div class="moment-art in">{props.art}</div>
      <p>{props.text}</p>
      <div class="end">
        <button class={props.party ? 'b dark' : 'b'} onClick={props.onDone}>
          {t('Continue')}
        </button>
      </div>
    </main>
  );
}

function PolicyPassed(
  props: ScreenProps & { event: Extract<Moment, { type: 'policyEnacted' }>; onDone: () => void },
) {
  const { game, event } = props;
  // Count from the log, because the board may already have moved on.
  const count = game.log.filter(
    (e) => e.type === 'policyEnacted' && e.policy === event.policy && e.seq <= event.seq,
  ).length;
  const power = event.policy === 'fascist' && count < 6 ? game.board.powers[count - 1] : null;
  const isPresident = event.presidentId === game.viewerId;
  const lines: string[] = [];
  if (event.chaos) {
    lines.push(t('Three governments failed, so the top policy passed by itself. No power is used.'));
  } else if (power) {
    lines.push(
      isPresident
        ? t('As President, you unlock a power: {power}.', { power: powerName(power) })
        : t('{name} unlocks a power: {power}.', {
            name: nameOf(game, event.presidentId),
            power: powerName(power),
          }),
    );
  } else {
    lines.push(t('That makes {n} of {max}.', { n: count, max: event.policy === 'liberal' ? 5 : 6 }));
  }
  if (event.policy === 'fascist' && count === 3) {
    lines.push(t('From now on, electing Hitler as Chancellor wins the game for the Fascists.'));
  }
  if (event.policy === 'fascist' && count === 5) {
    lines.push(t('Chancellors can now ask for a veto.'));
  }
  return (
    <BigMoment
      party={event.policy}
      title={passedTitle(event.policy)}
      art={<Icon name={partyIcon(event.policy)} />}
      text={lines.join(' ')}
      onDone={props.onDone}
    />
  );
}

function Executed(
  props: ScreenProps & { event: Extract<Moment, { type: 'executed' }>; onDone: () => void },
) {
  const { room, game, event } = props;
  const you = event.targetId === game.viewerId;
  const next = game.log.find((e) => e.seq > event.seq && e.type === 'gameOver');
  return (
    <BigMoment
      party={null}
      title={
        you ? t('You have been executed') : t('{name} is out', { name: nameOf(game, event.targetId) })
      }
      art={<Face face={faceOf(room, event.targetId)} />}
      text={
        next
          ? t('They were Hitler.')
          : you
            ? t('You can keep watching. Please don’t talk about the game or reveal your role.')
            : t('They were not Hitler, and their role stays secret.')
      }
      onDone={props.onDone}
    />
  );
}

function CardRow(props: {
  policies: Policy[];
  picked?: number | null;
  verb?: string;
  notes?: string[];
  onPick?: (index: number) => void;
}) {
  const { policies, picked = null, onPick } = props;
  return (
    <div class={`cards n${policies.length}`}>
      {policies.map((policy, i) => {
        const card = (
          <span class={`card ${partyClass(policy)}`}>
            <span class="card-title">{partyName(policy)}</span>
            <Icon name={partyIcon(policy)} />
            <span class="card-note">{props.notes?.[i] ?? (picked === i ? props.verb : '')}</span>
          </span>
        );
        if (!onPick) return <div key={i}>{card}</div>;
        return (
          <button
            key={i}
            class={`pick${picked === i ? ' on' : picked !== null ? ' dim' : ''}`}
            aria-pressed={picked === i}
            aria-label={`${props.verb}: ${partyName(policy)}`}
            onClick={() => onPick(i)}
          >
            {card}
          </button>
        );
      })}
    </div>
  );
}

function PolicyCards({ game, act, canVeto }: ScreenProps & { canVeto: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const cards = game.myPolicies ?? [];
  if (game.phase === 'presidentLegislation') {
    return (
      <main class="pg in">
        <h1>{t('Discard one policy')}</h1>
        <p>
          {t('Tap the card to throw away. The other two go to {name}.', {
            name: nameOf(game, game.chancellorId),
          })}
        </p>
        <CardRow policies={cards} picked={picked} verb={t('Discard')} onPick={setPicked} />
        <p class="m centered-text">{t('Nobody else sees what you drew.')}</p>
        <div class="end">
          <button
            class="b"
            disabled={picked === null}
            onClick={() => picked !== null && act({ type: 'presidentDiscard', index: picked })}
          >
            {t('Discard and pass two')}
          </button>
        </div>
      </main>
    );
  }
  const refused = game.log.at(-1)?.type === 'vetoRefused';
  return (
    <main class="pg in">
      <h1>{canVeto ? t('Enact one, or ask for a veto') : t('Enact one policy')}</h1>
      <p>
        {refused
          ? t('{name} refused the veto, so you must enact one of these.', {
              name: nameOf(game, game.presidentId),
            })
          : t('{name} passed you these two. The one you leave is discarded in secret.', {
              name: nameOf(game, game.presidentId),
            })}
      </p>
      <CardRow policies={cards} picked={picked} verb={t('Enact')} onPick={setPicked} />
      <p class="m centered-text">
        {canVeto
          ? t('A veto rejects both, if the President agrees.')
          : t('The table only sees the policy you enact.')}
      </p>
      <div class="end">
        <button
          class="b"
          disabled={picked === null}
          // The rules ask for the card to discard, which is the one that was not picked.
          onClick={() => picked !== null && act({ type: 'chancellorDiscard', index: 1 - picked })}
        >
          {t('Enact this policy')}
        </button>
        {canVeto && (
          <button class="b q" onClick={() => act({ type: 'proposeVeto' })}>
            {t('Ask for a veto')}
          </button>
        )}
      </div>
    </main>
  );
}

function VetoAnswer({ room, game, act }: ScreenProps) {
  const name = nameOf(game, game.chancellorId);
  return (
    <main class="pg in">
      <h1>{t('{name} wants to veto both policies', { name })}</h1>
      <div class="government">
        <Face face={faceOf(room, game.chancellorId!)} size={110} />
      </div>
      <p>
        {t('If you agree, both policies are thrown away and it counts as one failed vote. If you refuse, {name} must enact one.', { name })}
      </p>
      {game.board.tracker === 2 && (
        <p>
          <b>{t('Two votes have already failed, so agreeing means the top policy passes by itself.')}</b>
        </p>
      )}
      <div class="end">
        <button class="b" onClick={() => act({ type: 'answerVeto', accept: true })}>
          {t('Agree to the veto')}
        </button>
        <button class="b q" onClick={() => act({ type: 'answerVeto', accept: false })}>
          {t('Refuse')}
        </button>
      </div>
    </main>
  );
}

function Peek({ game, act }: ScreenProps) {
  return (
    <main class="pg in">
      <h1>{t('The next three policies')}</h1>
      <p>{t('Only you can see these. They stay on the deck in this order.')}</p>
      <CardRow policies={game.myPolicies ?? []} notes={[t('Next'), t('Second'), t('Third')]} />
      <div class="end">
        <button class="b" onClick={() => act({ type: 'acknowledge' })}>
          {t('Put them back')}
        </button>
      </div>
    </main>
  );
}

function InvestigationResult({ game, act }: ScreenProps) {
  const [shown, setShown] = useState(false);
  const { targetId, party } = game.myInvestigation!;
  return (
    <main class="pg in centered">
      <h1>{t('The party of {name}', { name: nameOf(game, targetId) })}</h1>
      <p>{t('Only you can see this. You may tell the truth, lie or say nothing.')}</p>
      {shown ? (
        <div class={`card role-card small ${partyClass(party)}`}>
          <span class="card-title">{partyName(party)}</span>
          <Icon name={partyIcon(party)} />
          <span class="card-note">{t('Party membership')}</span>
        </div>
      ) : (
        <div class="role-cover small">
          <Icon name="key" size={110} />
        </div>
      )}
      <p class="m">{t('This shows the party, not the role. Hitler also appears as Fascist.')}</p>
      <div class="end">
        {shown ? (
          <button class="b" onClick={() => act({ type: 'acknowledge' })}>
            {t('Hide it and continue')}
          </button>
        ) : (
          <button class="b" onClick={() => setShown(true)}>
            {t('Show the party')}
          </button>
        )}
      </div>
    </main>
  );
}

function GameOver({ room, game, connection }: Props) {
  const [sheet, setSheet] = useState<'history' | 'recap' | null>(null);
  const winner = game.winner!;
  const order = { hitler: 0, fascist: 1, liberal: 2 };
  const players = game.players.toSorted((a, b) => order[a.role!] - order[b.role!]);
  const hitler = players[0]!;
  const isHost = room.members.some((m) => m.id === room.you && m.isHost);
  const host = room.members.find((m) => m.isHost);
  const myParty = game.players.find((p) => p.id === game.viewerId)?.role;
  const won = myParty && roleParty(myParty) === winner.team;
  return (
    <main class="in over">
      <div class={`over-top ${partyClass(winner.team)}`}>
        <Icon name={partyIcon(winner.team)} size={132} />
        <h1>{winTitle(winner.team)}</h1>
        <p>
          {winReason(winner.reason)}{' '}
          {hitler.id === game.viewerId
            ? t('You were Hitler.')
            : t('{name} was Hitler.', { name: hitler.name })}
        </p>
        {myParty && <p class="outcome">{won ? t('Your side won.') : t('Your side lost.')}</p>}
      </div>
      <div class="pg">
        <h2>{t('Who was who')}</h2>
        <ul class="stack tight">
          {players.map((p) => (
            <li class="row seat-row slim" key={p.id}>
              <Face face={faceOf(room, p.id)} size={40} />
              <span class="grow">
                {p.alive
                  ? nameOf(game, p.id)
                  : t('{name}, executed', { name: nameOf(game, p.id) })}
              </span>
              <span class={`tag ${partyClass(roleParty(p.role!))}`}>{roleName(p.role!)}</span>
            </li>
          ))}
        </ul>
        <Awards room={room} game={game} />
        <button class="b q" onClick={() => setSheet('recap')}>
          {t('Share a recap card')}
        </button>
        <ChatButton big />
        <Scoreboard />
        <div class="end still">
          {isHost ? (
            <button class="b" onClick={() => connection.send({ type: 'backToLobby' })}>
              {t('Play again, same room')}
            </button>
          ) : (
            <p class="strong centered-text">{t('{name} can start another game.', { name: host?.name ?? t('The host') })}</p>
          )}
          <button class="b q" onClick={() => setSheet('history')}>
            {t('See every round')}
          </button>
          <button class="b q" onClick={() => connection.send({ type: 'leave' })}>
            {t('Leave room')}
          </button>
        </div>
      </div>
      {sheet === 'history' && <HistorySheet game={game} onClose={() => setSheet(null)} />}
      {sheet === 'recap' && (
        <RecapSheet room={room} game={game} onClose={() => setSheet(null)} />
      )}
    </main>
  );
}
