// Everything before the game starts: home, create, join and the lobby.
import { useEffect, useState } from 'preact/hooks';
import { encode } from 'uqr';
import {
  CODE_ALPHABET,
  CODE_LENGTH,
  FACES,
  MAX_NAME_LENGTH,
  MAX_PASSCODE_LENGTH,
  MAX_PLAYERS,
  MIN_PLAYERS,
  PRIVATE_ROOM,
  roomPath,
  TURN_TIMES,
} from '../../src/protocol.ts';
import type { Friend, RoomState } from '../../src/protocol.ts';
import { store } from './connection.ts';
import type { ConnectionState, GameConnection } from './connection.ts';
import hero from './hero.svg?raw';
import { ChatButton } from './chat.tsx';
import { language, parts, t } from './i18n.ts';
import type { Language } from './i18n.ts';
import { LanguagePicker, SoundSwitch, WatcherList } from './sheets.tsx';
import { SEATS } from './text.ts';
import { Face, GuideLink, Scoreboard, Sheet } from './ui.tsx';

interface Profile {
  name: string;
  face: number;
}

export function useProfile(): [Profile, (change: Partial<Profile>) => void] {
  const [profile, setProfile] = useState<Profile>(
    () => store.get<Profile>('profile') ?? { name: '', face: Math.floor(Math.random() * FACES) },
  );
  return [
    profile,
    (change) => {
      const next = { ...profile, ...change };
      setProfile(next);
      store.set('profile', next);
    },
  ];
}

export function Home(props: {
  onCreate: () => void;
  onJoin: () => void;
  connection: GameConnection;
  onLanguage: (language: Language) => void;
}) {
  const [profile] = useProfile();
  return (
    <main class="home">
      <div class="hero" dangerouslySetInnerHTML={{ __html: hero }} />
      <div class="pg home-text">
        <h1>Weasels in Ties</h1>
        <p class="lead">
          {t('A hidden-role game for 5 to 10 friends. Pass laws, pick your allies and find the player hiding as Hitler.')}
        </p>
        <button class="b" onClick={props.onCreate}>
          {t('Create a room')}
        </button>
        <button class="b q" onClick={props.onJoin}>
          {t('Join with a code')}
        </button>
        <button
          class="b q"
          onClick={() =>
            props.connection.send({
              type: 'practice',
              name: profile.name.trim() || t('Player'),
              face: profile.face,
            })
          }
        >
          {t('Practise alone')}
        </button>
        <div class="row spread wrap">
          <a class="guide-link" href="/how-to-play">
            {t('How to play')}
            {language === 'en' ? '' : ' (English)'}
          </a>
          <LanguagePicker onPick={props.onLanguage} />
        </div>
        <p class="m credit">
          {t('Free, no account')}.{' '}
          {parts(
            'An unofficial adaptation of {game}, a game by Mike Boxleiter, Tommy Maranges and Mac Schubert, © 2016-2021 Goat, Wolf, & Cabbage, used under {licence}. Changed for online play, with new art and wording. This version is free and shared under the same licence.',
            {
              game: <a href="https://www.secrethitler.com">Secret Hitler</a>,
              licence: (
                <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>
              ),
            },
          )}{' '}
          <a href="/licences.txt">{t('Licences')}</a> · <a href="/privacy">{t('Privacy')}</a>
        </p>
      </div>
    </main>
  );
}

function ProfileFields({ profile, set }: { profile: Profile; set: (p: Partial<Profile>) => void }) {
  return (
    <>
      <div>
        <label for="name">{t('Your name')}</label>
        <input
          id="name"
          maxLength={MAX_NAME_LENGTH}
          autocomplete="nickname"
          enterkeyhint="go"
          value={profile.name}
          onInput={(e) => set({ name: e.currentTarget.value })}
        />
      </div>
      <div class="row your-look">
        <Face face={profile.face} size={72} />
        <div>
          <p class="strong">{t('Your seat')}</p>
          <button
            type="button"
            class="t flush underline"
            onClick={() => set({ face: (profile.face + 1) % FACES })}
          >
            {t('Change look')}
          </button>
        </div>
      </div>
    </>
  );
}

export function CreateRoom({ connection, onBack }: { connection: GameConnection; onBack: () => void }) {
  const [profile, set] = useProfile();
  return (
    <form
      class="pg in"
      onSubmit={(e) => {
        e.preventDefault();
        connection.send({ type: 'create', ...profile });
      }}
    >
      <div>
        <button type="button" class="t flush" onClick={onBack}>
          {t('Back')}
        </button>
      </div>
      <h1>{t('Create a room')}</h1>
      <p class="m">{t('You will be the host. Friends join from a link, with nothing to install.')}</p>
      <ProfileFields profile={profile} set={set} />
      <div class="end">
        <button class="b" disabled={!profile.name.trim()}>
          {t('Create room')}
        </button>
      </div>
    </form>
  );
}

export function JoinRoom(props: {
  connection: GameConnection;
  invitedTo: string | null;
  onBack: () => void;
}) {
  const [profile, set] = useProfile();
  const [code, setCode] = useState(props.invitedTo ?? '');
  return (
    <form
      class="pg in"
      onSubmit={(e) => {
        e.preventDefault();
        props.connection.send({ type: 'join', code, ...profile });
      }}
    >
      <div>
        <button type="button" class="t flush" onClick={props.onBack}>
          {t('Back')}
        </button>
      </div>
      <h1>{props.invitedTo ? t('Join room {code}', { code: props.invitedTo }) : t('Join a room')}</h1>
      {!props.invitedTo && (
        <div>
          <label for="code">{t('Room code')}</label>
          <input
            id="code"
            class="code-input d"
            maxLength={CODE_LENGTH}
            autocomplete="off"
            autocapitalize="characters"
            spellcheck={false}
            aria-describedby="code-help"
            value={code}
            onInput={(e) => {
              const typed = [...e.currentTarget.value.toUpperCase()];
              const next = typed.filter((c) => CODE_ALPHABET.includes(c)).join('');
              e.currentTarget.value = next;
              setCode(next);
            }}
          />
          <p id="code-help" class="m small-text">
            {t('Five letters, shown on the host’s screen.')}
          </p>
        </div>
      )}
      <ProfileFields profile={profile} set={set} />
      <div class="end">
        <button class="b" disabled={!profile.name.trim() || code.length < CODE_LENGTH}>
          {t('Join room')}
        </button>
      </div>
    </form>
  );
}

/** First the passcode, then who you are. */
export function JoinPrivateRoom(props: {
  connection: GameConnection;
  friends: Friend[] | null;
  onBack: () => void;
}) {
  const { connection, friends } = props;
  const [profile, set] = useProfile();
  const [passcode, setPasscode] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const typesName = isGuest || friends?.length === 0;
  const name = typesName ? profile.name : picked;
  return (
    <form
      class="pg in"
      onSubmit={(e) => {
        e.preventDefault();
        if (!friends) connection.send({ type: 'enter', passcode });
        else if (name) {
          connection.send({ type: 'join', code: PRIVATE_ROOM, face: profile.face, name, passcode });
        }
      }}
    >
      <div>
        <button
          type="button"
          class="t flush"
          onClick={() => (isGuest ? setIsGuest(false) : props.onBack())}
        >
          {t('Back')}
        </button>
      </div>
      <h1>{friends && !typesName ? t('Who are you?') : `${PRIVATE_ROOM}: ${t('Private room')}`}</h1>
      {!friends && (
        <div>
          <label for="passcode">{t('Passcode')}</label>
          <input
            id="passcode"
            maxLength={MAX_PASSCODE_LENGTH}
            autocomplete="off"
            autocapitalize="none"
            spellcheck={false}
            enterkeyhint="go"
            aria-describedby="passcode-help"
            value={passcode}
            onInput={(e) => setPasscode(e.currentTarget.value)}
          />
          <p id="passcode-help" class="m small-text">
            {t('Ask a friend in the group if you don’t have it.')}
          </p>
        </div>
      )}
      {friends && !typesName && (
        <>
          <div class="seats friends">
            {friends.map((f, i) => (
              <button
                key={f.name}
                type="button"
                class={`seat can${picked === f.name ? ' on' : ''}`}
                aria-pressed={picked === f.name}
                onClick={() => setPicked(f.name)}
              >
                <Face face={FACES + i} size={72} />
                <span class="seat-name">{f.name}</span>
              </button>
            ))}
          </div>
          <div>
            <button type="button" class="t flush underline" onClick={() => setIsGuest(true)}>
              {t('I’m not on the list')}
            </button>
          </div>
        </>
      )}
      {friends && typesName && <ProfileFields profile={profile} set={set} />}
      <div class="end">
        <button class="b" disabled={friends ? !name?.trim() : !passcode.trim()}>
          {!friends
            ? t('Continue')
            : typesName
              ? t('Join room')
              : picked
                ? t('Join as {name}', { name: picked })
                : t('Pick yourself')}
        </button>
      </div>
    </form>
  );
}

export function InviteButtons({ code }: { code: string }) {
  const [status, setStatus] = useState('');
  const url = location.origin + roomPath(code);
  const [showsQr, setShowsQr] = useState(false);
  const canShare = typeof navigator.share === 'function';
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(''), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus(t('Link copied'));
    } catch {
      setStatus(t('Copy this link: {url}', { url }));
    }
  };
  return (
    <div class="invite">
      <div class="row">
        {canShare && (
          <button
            type="button"
            class="b dark"
            onClick={() => {
              // Closing the share menu also lands here, and needs no message.
              navigator.share({ title: 'Weasels in Ties', text: t('Join my game'), url }).catch(() => {});
            }}
          >
            {t('Share invite')}
          </button>
        )}
        <button type="button" class={canShare ? 'b dark quiet' : 'b dark'} onClick={copy}>
          {t('Copy link')}
        </button>
      </div>
      <div class="row spread">
        <button type="button" class="t flush underline" onClick={() => setShowsQr(true)}>
          {t('Show QR code')}
        </button>
        <p class="invite-status" role="status">
          {status}
        </p>
      </div>
      {showsQr && (
        <Sheet title={t('Scan to join')} onClose={() => setShowsQr(false)}>
          <div class="stack centered">
            <QrCode text={url} />
            <p class="d qr-code-text">{code}</p>
            <p class="m">{t('Point a phone camera at the code to open this room.')}</p>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function QrCode({ text }: { text: string }) {
  // Four empty modules around the code, which some cameras need to find it.
  const { data, size } = encode(text, { ecc: 'M', border: 4 });
  const path = data
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  return (
    <svg
      class="qr"
      viewBox={`0 0 ${size} ${size}`}
      shape-rendering="crispEdges"
      role="img"
      aria-label={t('QR code for {url}', { url: text })}
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

const timerLabel = (seconds: number | null): string =>
  seconds === null ? t('Off') : t('{n} min', { n: seconds / 60 });

export function Lobby(props: {
  room: RoomState;
  connection: GameConnection;
  onLanguage: (language: Language) => void;
}) {
  const { room, connection } = props;
  const count = room.members.length;
  const me = room.members.find((m) => m.id === room.you);
  const host = room.members.find((m) => m.isHost);
  const missing = MIN_PLAYERS - count;
  const openSeats = Math.max(0, Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, count + 1)) - count);
  const isFull = count >= MAX_PLAYERS && !room.members.some((m) => m.isBot);
  const canSitOut = !room.watching && room.members.some((m) => !m.isBot && m.id !== room.you);
  return (
    <main class="pg lobby">
      <div class="room-code">
        <div class="row spread">
          <p class="strong">{room.code === PRIVATE_ROOM ? t('Private room') : t('Room code')}</p>
          <button class="t underline" onClick={() => connection.send({ type: 'leave' })}>
            {t('Leave')}
          </button>
        </div>
        <p class="d code" aria-label={[...room.code].join(' ')}>
          {room.code}
        </p>
        <InviteButtons code={room.code} />
        {room.code === PRIVATE_ROOM && (
          <p class="small-text">{t('Friends open the link and type the group’s passcode.')}</p>
        )}
      </div>
      <div class="lobby-body">
        <div class="row spread">
          <h1 class="h2" aria-live="polite">
            {t('{n} at the table', { n: count })}
          </h1>
          <p class="m">
            {missing > 0
              ? t('{n} more to start', { n: missing })
              : t('Up to {max} can play', { max: MAX_PLAYERS })}
          </p>
        </div>
        <ul class="seats">
          {room.members.map((m) => (
            <li key={m.id} class={`seat can in${m.connected ? '' : ' no'}`}>
              <Face face={m.face} size={52} />
              <span class="seat-name">{m.name}</span>
              <small>
                {m.isBot
                  ? t('Computer')
                  : !m.connected
                    ? t('Away')
                    : m.id === room.you
                      ? m.isHost
                        ? t('You, host')
                        : t('You')
                      : m.isHost
                        ? t('Host')
                        : t('Joined')}
              </small>
              {me?.isHost && m.id !== me.id && (
                <button
                  class="remove"
                  aria-label={t('Remove {name}', { name: m.name })}
                  onClick={() => connection.send({ type: 'kick', playerId: m.id })}
                >
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </li>
          ))}
          {Array.from({ length: openSeats }, (_, i) => (
            <li key={i} class="seat open">
              <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
                <circle cx="26" cy="26" r="24" fill="none" stroke="#54466B" stroke-width="2" stroke-dasharray="5 6" />
              </svg>
              <span>{t('Open')}</span>
            </li>
          ))}
        </ul>
        <WatcherList room={room} connection={connection} />
        {canSitOut && (
          <div>
            <button class="t flush underline" onClick={() => connection.send({ type: 'giveUpSeat' })}>
              {t('Sit out and watch')}
            </button>
          </div>
        )}
        {me?.isHost ? (
          <fieldset class="timer-choice">
            <legend>{t('Time limit for each move')}</legend>
            <div class="row">
              {TURN_TIMES.map((seconds) => (
                <button
                  key={seconds}
                  class={`choice${seconds === room.turnSeconds ? ' on' : ''}`}
                  aria-pressed={seconds === room.turnSeconds}
                  onClick={() => connection.send({ type: 'setTimer', seconds })}
                >
                  {timerLabel(seconds)}
                </button>
              ))}
            </div>
            {room.turnSeconds !== null && (
              <p class="m small-text">{t('If time runs out, the computer makes that move.')}</p>
            )}
          </fieldset>
        ) : (
          room.turnSeconds !== null && (
            <p class="m">
              {t('Time limit for each move')}: {timerLabel(room.turnSeconds)}
            </p>
          )
        )}
        <Scoreboard
          onReset={me?.isHost ? (name) => connection.send({ type: 'resetScore', name }) : undefined}
        />
        <ChatButton big />
        <div class="row spread wrap">
          <SoundSwitch />
          <LanguagePicker onPick={props.onLanguage} />
        </div>
        <GuideLink>
          {t('New to the game? Read the easy guide')}
          {language === 'en' ? '' : ' (English)'}
        </GuideLink>
        <div class="end">
          {room.watching ? (
            <>
              <p class="strong">{t('You are watching this room.')}</p>
              <button
                class="b"
                disabled={isFull}
                onClick={() => connection.send({ type: 'takeSeat' })}
              >
                {isFull ? t('The table is full') : t('Take a seat')}
              </button>
            </>
          ) : me?.isHost ? (
            <>
              <p class="m">
                {SEATS[count]
                  ? t('In this game: {roles}.', { roles: t(SEATS[count]) })
                  : t('Players appear here as they open your link. Computer players can fill empty seats.')}
              </p>
              {count < MAX_PLAYERS && (
                <button class="b q" onClick={() => connection.send({ type: 'addBot' })}>
                  {t('Add a computer player')}
                </button>
              )}
              <button class="b" disabled={missing > 0} onClick={() => connection.send({ type: 'start' })}>
                {missing > 0
                  ? t('{n} more to start', { n: missing })
                  : t('Start with {n} players', { n: count })}
              </button>
            </>
          ) : (
            <p class="strong">
              {t('You’re in. {name} will start the game when everyone is here.', {
                name: host?.name ?? t('The host'),
              })}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

export function AskForSeat(props: {
  open: NonNullable<ConnectionState['openSeats']>;
  connection: GameConnection;
}) {
  const { open, connection } = props;
  const [picked, setPicked] = useState<string | null>(null);
  const name = open.seats.find((s) => s.id === picked)?.name;
  const canAsk = open.seats.length > 0;
  return (
    <main class="pg in">
      <h1>{open.started ? t('This game has started') : t('This room is full')}</h1>
      {canAsk && (
        <>
          <p>{t('Were you playing? Pick your seat and the host will let you back in.')}</p>
          <div class="stack tight">
            {open.seats.map((s) => (
              <button
                key={s.id}
                class={`row seat-row${picked === s.id ? ' on' : ''}`}
                aria-pressed={picked === s.id}
                disabled={open.asked}
                onClick={() => setPicked(s.id)}
              >
                <Face face={s.face} size={48} />
                <span class="grow strong">{s.name}</span>
                <span>{t('Away')}</span>
              </button>
            ))}
          </div>
          <p class="m" aria-live="polite">
            {open.asked
              ? t('The host has your request. Keep this page open.')
              : t('Only players who have dropped out are listed.')}
          </p>
          <button
            class="b"
            disabled={!picked || open.asked}
            onClick={() =>
              picked && connection.send({ type: 'askSeat', code: open.code, playerId: picked })
            }
          >
            {open.asked
              ? t('Waiting for the host')
              : name
                ? t('Ask for the seat of {name}', { name })
                : t('Pick your seat')}
          </button>
        </>
      )}
      <p>
        {open.started
          ? t('You can watch this game. You see what everyone at the table sees, and you can play in the next one.')
          : t('All ten seats are taken. You can watch, and take a seat when one is free.')}
      </p>
      <div class="end">
        <button
          class={canAsk ? 'b q' : 'b'}
          disabled={open.asked}
          onClick={() => connection.send({ type: 'watch' })}
        >
          {t('Watch the game')}
        </button>
        <button class="b q" onClick={() => connection.closeOpenSeats()}>
          {t('Back')}
        </button>
      </div>
    </main>
  );
}
