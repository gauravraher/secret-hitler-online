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
import { HistorySheet, RoleDetails, RoleSheet, RoomSheet, RulesSheet } from './sheets.tsx';
import {
  describeEvent,
  nameOf,
  PARTY_NAME,
  POWER_NAME,
  promptFor,
  ROLE_NAME,
  roundNumber,
  WIN_REASON,
} from './text.ts';
import { Face, faceOf, Icon, memberOf, partyClass, partyIcon, roleParty, Scoreboard } from './ui.tsx';
import type { IconName } from './ui.tsx';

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
    const all = game.log.filter((e): e is Moment => e.seq > from && isMoment(e));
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

export function Game({ room, game, connection, status }: Props & { status: ConnectionState['status'] }) {
  const [moment, dismiss] = useMoments(room, game);
  const [sheet, setSheet] = useState<'role' | 'history' | 'rules' | 'room' | null>(null);
  const me = game.players.find((p) => p.id === game.viewerId);
  const act = (action: Action) => connection.send({ type: 'action', step: game.step, action });
  const mine = game.viewerId !== null && game.waitingOn.includes(game.viewerId);

  useEffect(() => {
    if (!mine || game.phase === 'gameOver') return;
    document.title = 'Your turn · Weasels in Ties';
    // Browsers refuse this until the player has touched the page.
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(60);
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
          <span class="d">Round {roundNumber(game)}</span>
          <span class="m">Room {room.code}</span>
        </button>
        <nav class="row" aria-label="Game">
          <button class="t" onClick={() => setSheet('role')}>
            My role
          </button>
          <button class="t" onClick={() => setSheet('history')}>
            History
          </button>
          <button class="t" onClick={() => setSheet('rules')}>
            Rules
          </button>
        </nav>
      </header>
      {takeover && <Score game={game} />}
      {status !== 'online' && (
        <div class="banner row wrap" role="status">
          <p class="grow">
            <b>Reconnecting…</b> Your seat and role are safe.
          </p>
          <button class="b dark mini" onClick={() => connection.retry()}>
            Try again now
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
              Someone is asking for {name}’s seat. Is it really {name}?
            </p>
            <div class="row banner-buttons">
              <button class="b dark mini" onClick={() => answer(true)}>
                Let them in
              </button>
              <button class="b q mini" onClick={() => answer(false)}>
                Refuse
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
      {sheet === 'room' && <RoomSheet room={room} connection={connection} onClose={() => setSheet(null)} />}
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
      <span class="L">Liberal {game.board.liberal} of 5</span>
      <span class="F">Fascist {game.board.fascist} of 6</span>
    </div>
  );
}

function RoleReveal({ room, game, onReady }: { room: RoomState; game: GameView; onReady: () => void }) {
  const [shown, setShown] = useState(false);
  const role = game.players.find((p) => p.id === game.viewerId)?.role;
  if (!shown || !role) {
    return (
      <main class="pg in centered">
        <h1>Your secret role</h1>
        <p>Make sure nobody can see your screen.</p>
        <button class="role-cover" onClick={() => setShown(true)} aria-hidden="true" tabIndex={-1}>
          <Icon name="key" size={150} />
        </button>
        <div class="end">
          <button class="b" onClick={() => setShown(true)}>
            Show my role
          </button>
        </div>
      </main>
    );
  }
  return (
    <main class="pg in centered" key="shown">
      <h1>{role === 'hitler' ? 'You are Hitler' : `You are a ${ROLE_NAME[role]}`}</h1>
      <RoleDetails room={room} game={game} />
      <div class="end">
        <button class="b" onClick={onReady}>
          Hide it, I’m ready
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
    if (i === 5) return 'Fascists win';
    const power = powers[i];
    const name = power ? POWER_NAME[power] : 'No power';
    return i === 4 ? `${name}, veto unlocked` : name;
  };
  return (
    <div class="tracks">
      <section>
        <div class="row spread track-head">
          <h2 class="h3 lib-text">Liberal {liberal} of 5</h2>
          <span class="m small-text">Five policies win</span>
        </div>
        <ol class="track five">
          {Array.from({ length: 5 }, (_, i) =>
            i < liberal ? (
              <li class="slot L" key={i}>
                <Icon name="lib" size={46} label="Passed" />
              </li>
            ) : (
              <li class="slot lib-empty" key={i}>
                <Icon name={i === 4 ? 'win' : 'none'} size={26} label={i === 4 ? 'Liberals win' : 'Empty'} />
              </li>
            ),
          )}
        </ol>
      </section>
      <section>
        <div class="row spread track-head">
          <h2 class="h3 fas-text">Fascist {fascist} of 6</h2>
          {fascist < 6 && <span class="m small-text">Next: {slotLabel(fascist).toLowerCase().replace('fascists', 'Fascists')}</span>}
        </div>
        <ol class="track six">
          {Array.from({ length: 6 }, (_, i) => {
            if (i < fascist) {
              return (
                <li class="slot F" key={i}>
                  <Icon name="fas" size={42} label="Passed" />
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
          <span>Failed votes</span>
          {[0, 1, 2].map((i) => (
            <span key={i} class={`dot${i < tracker ? ' on' : ''}`} aria-hidden="true" />
          ))}
          <span>{tracker} of 3</span>
        </div>
        <span class="m">
          Deck {drawCount}, discard {discardCount}
        </span>
      </div>
    </div>
  );
}

function seatTag(game: GameView, p: PlayerView, away: boolean): string {
  if (!p.alive) return 'Out';
  const job = p.isPresident ? 'President' : p.isChancellor ? 'Chancellor' : '';
  if (away) return job ? `${job}, away` : 'Away';
  if (job) return job;
  if (game.phase === 'nomination' && p.termLimited) return 'Just served';
  if (p.confirmedNotHitler) return 'Not Hitler';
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
    nominate: 'Nominate',
    investigate: 'Investigate',
    specialElection: 'Choose',
    execute: 'Execute',
  };
  const news = game.log.findLast((e) => !e.private && !isMoment(e) && e.type !== 'nominated');
  const lastVote = game.log.findLast((e) => e.type === 'voteResult');
  const freshNews = news && news.seq > (lastVote?.seq ?? 0) ? describeEvent(game, news) : null;
  return (
    <>
      <main class="pg board">
        <Tracks game={game} />
        <section aria-label="Players">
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
                  <span class="seat-name">{p.id === game.viewerId ? 'You' : p.name}</span>
                  <small>{seatTag(game, p, away)}</small>
                </button>
              );
            })}
          </div>
        </section>
      </main>
      <div class="dock" aria-live="polite">
        <div>
          <div class="dock-text">
            {freshNews && <p class="m small-text news">{freshNews}</p>}
            <h1 class="h2">{prompt.title}</h1>
            <p class="m">
              {out
                ? 'You are out. Keep watching, but please don’t talk about the game or your role.'
                : prompt.detail}
            </p>
          </div>
          {targets && (
            <button
              class="b"
              disabled={!picked}
              onClick={() => picked && act({ type: targets.type, targetId: picked })}
            >
              {verb[targets.type]} {pickedName}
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
    { id: game.presidentId, job: 'President' },
    { id: game.chancellorId!, job: 'Chancellor' },
  ];
  const next =
    game.board.fascist >= 3
      ? 'Careful: if the Chancellor is Hitler, the Fascists win now.'
      : game.board.tracker === 2
        ? 'Two votes have failed. If this one fails too, the top policy passes by itself.'
        : 'If it fails, the next player becomes President.';
  return (
    <main class="pg in">
      <h1>Vote on this government</h1>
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
      <ul class="voters" aria-label="Who has voted">
        {alive.map((p) => (
          <li key={p.id} class={p.hasVoted ? '' : 'm'}>
            <Face face={faceOf(room, p.id)} size={38} />
            <span class="seat-name">{nameOf(game, p.id)}</span>
            <b>{p.hasVoted ? 'Voted' : memberOf(room, p.id)?.connected === false ? 'Away' : '…'}</b>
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
            Yes
          </button>
          <button
            class={`b nope${game.myVote === false ? ' chosen' : ''}`}
            aria-pressed={game.myVote === false}
            onClick={() => act({ type: 'vote', ja: false })}
          >
            No
          </button>
        </div>
        <p class="m centered-text" aria-live="polite">
          {game.myVote === null
            ? `${voted} of ${alive.length} have voted. Votes are shown together.`
            : `You voted ${game.myVote ? 'yes' : 'no'}. You can change it until everyone has voted.`}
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
  const be = (id: string) => (id === game.viewerId ? 'are' : 'is');
  const cleared = game.log.some((e) => e.type === 'notHitler' && e.seq === event.seq + 1);
  const president = name(event.presidentId);
  const chancellor = event.chancellorId === game.viewerId ? 'you' : name(event.chancellorId);
  return (
    <main class="pg in">
      <h1>
        {event.passed ? 'Elected' : 'Rejected'}, {yes} to {no}
      </h1>
      <p>
        {event.passed
          ? `${president} ${be(event.presidentId)} President and ${chancellor} ${be(event.chancellorId)} Chancellor.`
          : `${president} and ${chancellor} did not get enough votes. A tie also fails.`}
        {cleared && ` ${name(event.chancellorId)} ${be(event.chancellorId)} not Hitler.`}
      </p>
      <ul class="seats">
        {event.votes.map((v) => (
          <li key={v.playerId} class="seat can">
            <Face face={faceOf(room, v.playerId)} size={44} />
            <span class="seat-name">{name(v.playerId)}</span>
            <span class={`d ballot ${v.ja ? 'yes' : 'nope'}`}>{v.ja ? 'Yes' : 'No'}</span>
          </li>
        ))}
      </ul>
      <div class="end">
        <button class="b" onClick={props.onDone}>
          Continue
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
          Continue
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
  const party = PARTY_NAME[event.policy];
  const power = event.policy === 'fascist' && count < 6 ? game.board.powers[count - 1] : null;
  const isPresident = event.presidentId === game.viewerId;
  const lines: string[] = [];
  if (event.chaos) {
    lines.push('Three governments failed, so the top policy passed by itself. No power is used.');
  } else if (power) {
    lines.push(
      isPresident
        ? `As President, you unlock a power: ${POWER_NAME[power].toLowerCase()}.`
        : `${nameOf(game, event.presidentId)} unlocks a power: ${POWER_NAME[power].toLowerCase()}.`,
    );
  } else {
    lines.push(`That makes ${count} of ${event.policy === 'liberal' ? 5 : 6}.`);
  }
  if (event.policy === 'fascist' && count === 3) {
    lines.push('From now on, electing Hitler as Chancellor wins the game for the Fascists.');
  }
  if (event.policy === 'fascist' && count === 5) {
    lines.push('Chancellors can now ask for a veto.');
  }
  return (
    <BigMoment
      party={event.policy}
      title={`A ${party} policy passed`}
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
      title={you ? 'You have been executed' : `${nameOf(game, event.targetId)} is out`}
      art={<Face face={faceOf(room, event.targetId)} />}
      text={
        next
          ? 'They were Hitler.'
          : you
            ? 'You can keep watching. Please don’t talk about the game or reveal your role.'
            : `${nameOf(game, event.presidentId)} executed them. They were not Hitler, and their role stays secret.`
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
            <span class="card-title">{PARTY_NAME[policy]}</span>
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
            aria-label={`${props.verb} ${PARTY_NAME[policy]} policy`}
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
        <h1>Discard one policy</h1>
        <p>Tap the card to throw away. The other two go to {nameOf(game, game.chancellorId)}.</p>
        <CardRow policies={cards} picked={picked} verb="Discard" onPick={setPicked} />
        <p class="m centered-text">Nobody else sees what you drew.</p>
        <div class="end">
          <button
            class="b"
            disabled={picked === null}
            onClick={() => picked !== null && act({ type: 'presidentDiscard', index: picked })}
          >
            Discard and pass two
          </button>
        </div>
      </main>
    );
  }
  const refused = game.log.at(-1)?.type === 'vetoRefused';
  return (
    <main class="pg in">
      <h1>{canVeto ? 'Enact one, or ask for a veto' : 'Enact one policy'}</h1>
      <p>
        {refused
          ? `${nameOf(game, game.presidentId)} refused the veto, so you must enact one of these.`
          : `${nameOf(game, game.presidentId)} passed you these two. The one you leave is discarded in secret.`}
      </p>
      <CardRow policies={cards} picked={picked} verb="Enact" onPick={setPicked} />
      <p class="m centered-text">
        {canVeto
          ? 'A veto rejects both, if the President agrees.'
          : 'The table only sees the policy you enact.'}
      </p>
      <div class="end">
        <button
          class="b"
          disabled={picked === null}
          // The rules ask for the card to discard, which is the one that was not picked.
          onClick={() => picked !== null && act({ type: 'chancellorDiscard', index: 1 - picked })}
        >
          Enact this policy
        </button>
        {canVeto && (
          <button class="b q" onClick={() => act({ type: 'proposeVeto' })}>
            Ask for a veto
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
      <h1>{name} wants to veto both policies</h1>
      <div class="government">
        <Face face={faceOf(room, game.chancellorId!)} size={110} />
      </div>
      <p>
        If you agree, both policies are thrown away and it counts as one failed vote. If you refuse,{' '}
        {name} must enact one.
      </p>
      {game.board.tracker === 2 && (
        <p>
          <b>Two votes have already failed, so agreeing means the top policy passes by itself.</b>
        </p>
      )}
      <div class="end">
        <button class="b" onClick={() => act({ type: 'answerVeto', accept: true })}>
          Agree to the veto
        </button>
        <button class="b q" onClick={() => act({ type: 'answerVeto', accept: false })}>
          Refuse
        </button>
      </div>
    </main>
  );
}

function Peek({ game, act }: ScreenProps) {
  return (
    <main class="pg in">
      <h1>The next three policies</h1>
      <p>Only you can see these. They stay on the deck in this order.</p>
      <CardRow policies={game.myPolicies ?? []} notes={['Next', 'Second', 'Third']} />
      <div class="end">
        <button class="b" onClick={() => act({ type: 'acknowledge' })}>
          Put them back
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
      <h1>{nameOf(game, targetId)}’s party</h1>
      <p>Only you can see this. You may tell the truth, lie or say nothing.</p>
      {shown ? (
        <div class={`card role-card small ${partyClass(party)}`}>
          <span class="card-title">{PARTY_NAME[party]}</span>
          <Icon name={partyIcon(party)} />
          <span class="card-note">Party membership</span>
        </div>
      ) : (
        <div class="role-cover small">
          <Icon name="key" size={110} />
        </div>
      )}
      <p class="m">This shows the party, not the role. Hitler also appears as Fascist.</p>
      <div class="end">
        {shown ? (
          <button class="b" onClick={() => act({ type: 'acknowledge' })}>
            Hide it and continue
          </button>
        ) : (
          <button class="b" onClick={() => setShown(true)}>
            Show the party
          </button>
        )}
      </div>
    </main>
  );
}

function GameOver({ room, game, connection }: Props) {
  const [history, setHistory] = useState(false);
  const winner = game.winner!;
  const order = { hitler: 0, fascist: 1, liberal: 2 };
  const players = game.players.toSorted((a, b) => order[a.role!] - order[b.role!]);
  const hitler = nameOf(game, players[0]!.id);
  const isHost = room.members.some((m) => m.id === room.you && m.isHost);
  const host = room.members.find((m) => m.isHost);
  const myParty = game.players.find((p) => p.id === game.viewerId)?.role;
  const won = myParty && roleParty(myParty) === winner.team;
  return (
    <main class="in over">
      <div class={`over-top ${partyClass(winner.team)}`}>
        <Icon name={partyIcon(winner.team)} size={132} />
        <h1>{PARTY_NAME[winner.team]}s win</h1>
        <p>
          {WIN_REASON[winner.reason]} {hitler} {hitler === 'You' ? 'were' : 'was'} Hitler.
        </p>
        {myParty && <p class="outcome">{won ? 'Your side won.' : 'Your side lost.'}</p>}
      </div>
      <div class="pg">
        <h2>Who was who</h2>
        <ul class="stack tight">
          {players.map((p) => (
            <li class="row seat-row slim" key={p.id}>
              <Face face={faceOf(room, p.id)} size={40} />
              <span class="grow">
                {nameOf(game, p.id)}
                {p.alive ? '' : ', executed'}
              </span>
              <span class={`tag ${partyClass(roleParty(p.role!))}`}>{ROLE_NAME[p.role!]}</span>
            </li>
          ))}
        </ul>
        <Scoreboard />
        <div class="end still">
          {isHost ? (
            <button class="b" onClick={() => connection.send({ type: 'backToLobby' })}>
              Play again, same room
            </button>
          ) : (
            <p class="strong centered-text">{host?.name ?? 'The host'} can start another game.</p>
          )}
          <button class="b q" onClick={() => setHistory(true)}>
            See every round
          </button>
          <button class="b q" onClick={() => connection.send({ type: 'leave' })}>
            Leave room
          </button>
        </div>
      </div>
      {history && <HistorySheet game={game} onClose={() => setHistory(false)} />}
    </main>
  );
}
