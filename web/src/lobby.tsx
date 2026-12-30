// Everything before the game starts: home, create, join and the lobby.
import { useEffect, useState } from 'preact/hooks';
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
} from '../../src/protocol.ts';
import type { Friend, RoomState } from '../../src/protocol.ts';
import { store } from './connection.ts';
import type { ConnectionState, GameConnection } from './connection.ts';
import hero from './hero.svg?raw';
import { SEATS } from './text.ts';
import { Face, GuideLink, Scoreboard } from './ui.tsx';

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

export function Home(props: { onCreate: () => void; onJoin: () => void }) {
  return (
    <main class="home">
      <div class="hero" dangerouslySetInnerHTML={{ __html: hero }} />
      <div class="pg home-text">
        <h1>Weasels in Ties</h1>
        <p class="lead">
          A hidden-role game for 5 to 10 friends. Pass laws, pick your allies and find the player
          hiding as Hitler.
        </p>
        <button class="b" onClick={props.onCreate}>
          Create a room
        </button>
        <button class="b q" onClick={props.onJoin}>
          Join with a code
        </button>
        <div class="row spread">
          <a class="guide-link" href="/how-to-play">
            How to play
          </a>
          <span class="m small-text">Free, no account</span>
        </div>
        <p class="m credit">
          An unofficial adaptation of{' '}
          <a href="https://www.secrethitler.com">Secret Hitler</a>, a game by Mike Boxleiter, Tommy
          Maranges and Mac Schubert, © 2016-2021 Goat, Wolf, &amp; Cabbage, used under{' '}
          <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>. Changed
          for online play, with new art and wording. This version is free and shared under the same
          licence. <a href="/licences.txt">Licences</a> · <a href="/privacy">Privacy</a>
        </p>
      </div>
    </main>
  );
}

function ProfileFields({ profile, set }: { profile: Profile; set: (p: Partial<Profile>) => void }) {
  return (
    <>
      <div>
        <label for="name">Your name</label>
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
          <p class="strong">Your seat</p>
          <button
            type="button"
            class="t flush underline"
            onClick={() => set({ face: (profile.face + 1) % FACES })}
          >
            Change look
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
          Back
        </button>
      </div>
      <h1>Create a room</h1>
      <p class="m">You will be the host. Friends join from a link, with nothing to install.</p>
      <ProfileFields profile={profile} set={set} />
      <div class="end">
        <button class="b" disabled={!profile.name.trim()}>
          Create room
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
          Back
        </button>
      </div>
      <h1>{props.invitedTo ? `Join room ${props.invitedTo}` : 'Join a room'}</h1>
      {!props.invitedTo && (
        <div>
          <label for="code">Room code</label>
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
            Five letters, shown on the host’s screen.
          </p>
        </div>
      )}
      <ProfileFields profile={profile} set={set} />
      <div class="end">
        <button class="b" disabled={!profile.name.trim() || code.length < CODE_LENGTH}>
          Join room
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
          Back
        </button>
      </div>
      <h1>{friends && !typesName ? 'Who are you?' : `${PRIVATE_ROOM} private room`}</h1>
      {!friends && (
        <div>
          <label for="passcode">Passcode</label>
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
            Ask a friend in the group if you don’t have it.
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
              I’m not on the list
            </button>
          </div>
        </>
      )}
      {friends && typesName && <ProfileFields profile={profile} set={set} />}
      <div class="end">
        <button class="b" disabled={friends ? !name?.trim() : !passcode.trim()}>
          {!friends ? 'Continue' : typesName ? 'Join room' : picked ? `Join as ${picked}` : 'Pick yourself'}
        </button>
      </div>
    </form>
  );
}

export function InviteButtons({ code }: { code: string }) {
  const [status, setStatus] = useState('');
  const url = location.origin + roomPath(code);
  const canShare = typeof navigator.share === 'function';
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(''), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setStatus('Link copied');
    } catch {
      setStatus(`Copy this link: ${url}`);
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
              navigator.share({ title: 'Weasels in Ties', text: 'Join my game', url }).catch(() => {});
            }}
          >
            Share invite
          </button>
        )}
        <button type="button" class={canShare ? 'b dark quiet' : 'b dark'} onClick={copy}>
          Copy link
        </button>
      </div>
      <p class="invite-status" role="status">
        {status}
      </p>
    </div>
  );
}

export function Lobby({ room, connection }: { room: RoomState; connection: GameConnection }) {
  const count = room.members.length;
  const me = room.members.find((m) => m.id === room.you);
  const host = room.members.find((m) => m.isHost);
  const missing = MIN_PLAYERS - count;
  const openSeats = Math.max(0, Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, count + 1)) - count);
  return (
    <main class="pg lobby">
      <div class="room-code">
        <div class="row spread">
          <p class="strong">{room.code === PRIVATE_ROOM ? 'Private room' : 'Room code'}</p>
          <button class="t underline" onClick={() => connection.send({ type: 'leave' })}>
            Leave
          </button>
        </div>
        <p class="d code" aria-label={[...room.code].join(' ')}>
          {room.code}
        </p>
        <InviteButtons code={room.code} />
        {room.code === PRIVATE_ROOM && (
          <p class="small-text">Friends open the link and type the group’s passcode.</p>
        )}
      </div>
      <div class="lobby-body">
        <div class="row spread">
          <h1 class="h2" aria-live="polite">
            {count} at the table
          </h1>
          <p class="m">{missing > 0 ? `${missing} more to start` : `Up to ${MAX_PLAYERS} can play`}</p>
        </div>
        <ul class="seats">
          {room.members.map((m) => (
            <li key={m.id} class={`seat can in${m.connected ? '' : ' no'}`}>
              <Face face={m.face} size={52} />
              <span class="seat-name">{m.name}</span>
              <small>
                {m.isBot
                  ? 'Computer'
                  : !m.connected
                    ? 'Away'
                    : m.id === room.you
                      ? m.isHost
                        ? 'You, host'
                        : 'You'
                      : m.isHost
                        ? 'Host'
                        : 'Joined'}
              </small>
              {me?.isHost && m.id !== me.id && (
                <button
                  class="remove"
                  aria-label={`Remove ${m.name}`}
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
              <span>Open</span>
            </li>
          ))}
        </ul>
        <Scoreboard
          onReset={me?.isHost ? (name) => connection.send({ type: 'resetScore', name }) : undefined}
        />
        <GuideLink>New to the game? Read the easy guide</GuideLink>
        <div class="end">
          {me?.isHost ? (
            <>
              <p class="m">
                {SEATS[count]
                  ? `With ${count} players: ${SEATS[count]}.`
                  : 'Players appear here as they open your link. Computer players can fill empty seats.'}
              </p>
              {count < MAX_PLAYERS && (
                <button class="b q" onClick={() => connection.send({ type: 'addBot' })}>
                  Add a computer player
                </button>
              )}
              <button class="b" disabled={missing > 0} onClick={() => connection.send({ type: 'start' })}>
                {missing > 0 ? `Waiting for ${missing} more` : `Start with ${count} players`}
              </button>
            </>
          ) : (
            <p class="strong">You’re in. {host?.name} will start the game when everyone is here.</p>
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
  return (
    <main class="pg in">
      <h1>This game has started</h1>
      <p>Were you playing? Pick your seat and the host will let you back in.</p>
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
            <span>Away</span>
          </button>
        ))}
      </div>
      <p class="m" aria-live="polite">
        {open.asked
          ? 'The host has your request. Keep this page open.'
          : 'Only players who have dropped out are listed.'}
      </p>
      <div class="end">
        <button
          class="b"
          disabled={!picked || open.asked}
          onClick={() => picked && connection.send({ type: 'askSeat', code: open.code, playerId: picked })}
        >
          {open.asked ? 'Waiting for the host' : name ? `Ask for ${name}’s seat` : 'Pick your seat'}
        </button>
        <button class="b q" onClick={() => connection.closeOpenSeats()}>
          I’m not in this game
        </button>
      </div>
    </main>
  );
}
