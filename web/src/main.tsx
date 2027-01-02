import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-700.css';
import '@fontsource/barlow/latin-ext-500.css';
import '@fontsource/barlow/latin-ext-600.css';
import './style.css';
import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { GameConnection, store } from './connection.ts';
import type { ConnectionState } from './connection.ts';
import { PRIVATE_ROOM, roomPath } from '../../src/protocol.ts';
import { ChatLayer } from './chat.tsx';
import { Game } from './game.tsx';
import { language, preferredLanguage, setLanguage, t } from './i18n.ts';
import type { Language } from './i18n.ts';
import { AskForSeat, CreateRoom, Home, JoinPrivateRoom, JoinRoom, Lobby } from './lobby.tsx';
import { prepareSound } from './sound.ts';
import { addSprite } from './sprite.ts';
import { Face, Friends, Scores } from './ui.tsx';
import { useSlowStart, WakingUp } from './waking.tsx';

type Page = 'home' | 'create' | 'join';

const isPrivate = location.pathname.replace(/\/$/, '').toLowerCase() === roomPath(PRIVATE_ROOM);
const invitedTo = isPrivate
  ? PRIVATE_ROOM
  : (/^\/room\/([a-z]+)\/?$/i.exec(location.pathname)?.[1]?.toUpperCase() ?? null);
const socketUrl = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;

let listener: (state: ConnectionState) => void = () => {};
const connection = new GameConnection(socketUrl, invitedTo, (state) => listener(state));
const hadSeat = connection.seat !== null;

function App() {
  const [state, setState] = useState(connection.state);
  const [page, setPage] = useState<Page>(invitedTo ? 'join' : 'home');
  const [invite, setInvite] = useState(invitedTo);
  const [, setShownLanguage] = useState(language);
  const isSlow = useSlowStart(state.status !== 'online');
  const { room, notice } = state;

  useEffect(() => {
    listener = setState;
    setState(connection.state);
  }, []);

  // Keep the address a working invite link while in a room.
  useEffect(() => {
    if (room) {
      setInvite(null);
      setPage('home');
      history.replaceState(null, '', roomPath(room.code));
    } else if (page === 'home' && connection.seat === null) {
      history.replaceState(null, '', '/');
    }
  }, [room?.code, page, state]);

  // A new game starts with nothing seen.
  useEffect(() => {
    if (room && !room.game) store.set(`seen:${room.code}`, null);
  }, [room]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => connection.clearNotice(), 5000);
    return () => clearTimeout(timer);
  }, [notice?.id]);

  useWakeLock(Boolean(room?.game));

  const pickLanguage = (next: Language) => {
    store.set('language', next);
    void setLanguage(next).then(() => setShownLanguage(language));
  };

  const showsWaking = isSlow && !room && (state.isWaiting || (hadSeat && connection.seat !== null));

  let screen;
  if (state.movedAway) {
    screen = <MovedAway />;
  } else if (state.openSeats) {
    screen = <AskForSeat open={state.openSeats} connection={connection} />;
  } else if (room?.game) {
    screen = (
      <Game
        room={room}
        game={room.game}
        connection={connection}
        state={state}
        onLanguage={pickLanguage}
      />
    );
  } else if (room) {
    screen = <Lobby room={room} connection={connection} onLanguage={pickLanguage} />;
  } else if (showsWaking) {
    screen = (
      <WakingUp onBack={state.isWaiting ? () => connection.cancelWaiting() : undefined} />
    );
  } else if (hadSeat && connection.seat) {
    screen = (
      <main class="pg centered middle">
        <h1>{t('Taking you back to your seat')}</h1>
      </main>
    );
  } else if (page === 'create') {
    screen = <CreateRoom connection={connection} onBack={() => setPage('home')} />;
  } else if (page === 'join' && invite === PRIVATE_ROOM) {
    screen = (
      <JoinPrivateRoom
        connection={connection}
        friends={state.friends}
        onBack={() => {
          setInvite(null);
          setPage('home');
        }}
      />
    );
  } else if (page === 'join') {
    screen = (
      <JoinRoom
        key={invite ?? 'code'}
        connection={connection}
        invitedTo={invite}
        onBack={() => {
          setInvite(null);
          setPage('home');
        }}
      />
    );
  } else {
    screen = (
      <Home
        onCreate={() => setPage('create')}
        onJoin={() => setPage('join')}
        connection={connection}
        onLanguage={pickLanguage}
      />
    );
  }

  return (
    <Friends.Provider value={state.friends ?? []}>
      <Scores.Provider value={room?.code === PRIVATE_ROOM ? state.scores : null}>
        <ChatLayer room={room} lines={state.chat} connection={connection}>
          {screen}
        </ChatLayer>
      </Scores.Provider>
      {state.status !== 'online' && !room?.game && !state.movedAway && !showsWaking && (
        <p class="offline" role="status">
          {isSlow && !room
            ? t('Waking up the site…')
            : state.status === 'offline'
              ? t('Reconnecting…')
              : t('Connecting…')}
        </p>
      )}
      {notice && (
        <div class="toast in" role="alert" key={notice.id}>
          <p>{notice.text}</p>
          <button class="t" onClick={() => connection.clearNotice()}>
            {t('Close')}
          </button>
        </div>
      )}
    </Friends.Provider>
  );
}

function MovedAway() {
  const face = store.get<{ face: number }>('profile')?.face ?? 0;
  return (
    <main class="pg in centered middle">
      <Face face={face} size={110} />
      <h1>{t('Your seat is open somewhere else')}</h1>
      <p>{t('You can only play from one tab at a time. Moving here closes the other one.')}</p>
      <div class="end">
        <button class="b" onClick={() => connection.takeBack()}>
          {t('Play here')}
        </button>
      </div>
    </main>
  );
}

/** Keep the phone awake during a game, where the browser allows it. */
function useWakeLock(on: boolean): void {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let done = false;
    const ask = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (done) await lock.release();
      } catch {
        // Refused, for example in battery saver mode.
      }
    };
    void ask();
    document.addEventListener('visibilitychange', ask);
    return () => {
      done = true;
      document.removeEventListener('visibilitychange', ask);
      void lock?.release();
    };
  }, [on]);
}

addSprite();
prepareSound();
void setLanguage(preferredLanguage()).then(() => render(<App />, document.getElementById('app')!));
if (import.meta.env.PROD) {
  // Only makes the next visit faster, so the game does not mind if it is refused.
  navigator.serviceWorker?.register('/sw.js').catch(() => {});
}
