// The panels that open over the game: my role, history, rules and the room.
import { useState } from 'preact/hooks';
import type { GameView } from '../../src/engine/index.ts';
import type { RoomState } from '../../src/protocol.ts';
import type { GameConnection } from './connection.ts';
import { InviteButtons } from './lobby.tsx';
import { LANGUAGES, language, t } from './i18n.ts';
import type { Language } from './i18n.ts';
import { isSoundOn, setSound } from './sound.ts';
import { nameOf, partyName, powerHelp, powerName, roleGoal, roundsOf } from './text.ts';
import { Face, faceOf, GuideLink, Icon, partyClass, RoleCard, Sheet } from './ui.tsx';

export function RoleDetails({ room, game, small }: { room: RoomState; game: GameView; small?: boolean }) {
  const role = game.players.find((p) => p.id === game.viewerId)?.role;
  if (!role) return null;
  const allies = game.players.filter((p) => p.role && p.id !== game.viewerId);
  return (
    <>
      <RoleCard role={role} small={small} />
      <p>{roleGoal(game, role)}</p>
      {allies.length > 0 && game.phase !== 'gameOver' && (
        <div class="row wrap center">
          {allies.map((p) => (
            <div class="row chip" key={p.id}>
              <Face face={faceOf(room, p.id)} size={36} />
              <span>
                {p.role === 'hitler'
                  ? t('{name} is Hitler', { name: p.name })
                  : t('{name} is a Fascist', { name: p.name })}
              </span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function RoleSheet(props: { room: RoomState; game: GameView; onClose: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet title={t('Your role')} onClose={props.onClose}>
      <div class="stack centered">
        {open ? (
          <>
            <RoleDetails room={props.room} game={props.game} small />
            <button class="b" onClick={() => setOpen(false)}>
              {t('Hide it')}
            </button>
          </>
        ) : (
          <>
            <Icon name="key" size={120} />
            <p>{t('It stays covered until you ask, so nobody can glance at it.')}</p>
            <button class="b" onClick={() => setOpen(true)}>
              {t('Show my role')}
            </button>
          </>
        )}
      </div>
    </Sheet>
  );
}

export function HistorySheet({ game, onClose }: { game: GameView; onClose: () => void }) {
  const rounds = roundsOf(game).reverse();
  const name = (id: string) => nameOf(game, id);
  const inSession = game.phase.endsWith('Legislation') || game.phase === 'vetoDecision';
  return (
    <Sheet title={t('Past governments')} onClose={onClose}>
      {rounds.length === 0 && <p class="m">{t('Nothing yet. Every vote and policy will be listed here.')}</p>}
      <ol class="history">
        {rounds.map((r, i) => {
          const yes = r.votes.filter((v) => v.ja);
          const no = r.votes.filter((v) => !v.ja);
          return (
            <li key={r.number}>
              <details>
                <summary class="row">
                  <span class="d m round">{r.number}</span>
                  <span class="grow">
                    <b>
                      {t('{a} and {b}', { a: name(r.presidentId), b: name(r.chancellorId) })}
                    </b>
                    <br />
                    <span class="m small-text">
                      {r.passed
                        ? t('Elected, {yes} to {no}', { yes: yes.length, no: no.length })
                        : t('Rejected, {yes} to {no}', { yes: yes.length, no: no.length })}
                    </span>
                  </span>
                  <span class={`tag ${r.policy ? partyClass(r.policy) : ''}`}>
                    {r.policy
                      ? partyName(r.policy)
                      : !r.passed
                        ? t('Failed')
                        : inSession && i === 0
                          ? t('In session')
                          : t('No policy')}
                  </span>
                </summary>
                <p>
                  <b>{t('Yes:')}</b> {yes.map((v) => name(v.playerId)).join(', ') || t('nobody')}
                </p>
                <p>
                  <b>{t('No:')}</b> {no.map((v) => name(v.playerId)).join(', ') || t('nobody')}
                </p>
              </details>
              {r.notes
                .filter((n) => !n.private)
                .map((n) => (
                  <p class="note">{n.text}</p>
                ))}
              {r.notes.some((n) => n.private) && (
                <details class="note private">
                  <summary>{game.winner ? t('What was secret') : t('Only you saw')}</summary>
                  {r.notes
                    .filter((n) => n.private)
                    .map((n) => (
                      <p>{n.text}</p>
                    ))}
                </details>
              )}
            </li>
          );
        })}
      </ol>
    </Sheet>
  );
}

export function RulesSheet({ game, onClose }: { game: GameView; onClose: () => void }) {
  return (
    <Sheet title={t('How to play')} onClose={onClose}>
      <div class="stack rules">
        <div class="row top">
          <span class="rule-icon key">
            <Icon name="key" size={40} />
          </span>
          <div>
            <h2 class="h3">{t('Someone is lying')}</h2>
            <p>
              {t('Most players are Liberals. A few are secretly Fascists, and one more is Hitler. Fascists know each other and Hitler. With seven or more players, Hitler doesn’t know who they are.')}
            </p>
          </div>
        </div>
        <div class="row top">
          <Face face={4} size={52} />
          <div>
            <h2 class="h3">{t('Elect two leaders')}</h2>
            <p>
              {t('The President role moves around the table. The President picks a Chancellor, then everyone votes. A tie fails. Three failures in a row put the top policy into force.')}
            </p>
          </div>
        </div>
        <div class="row top">
          <span class="rule-icon F">
            <Icon name="fas" size={38} />
          </span>
          <div>
            <h2 class="h3">{t('Pass one policy')}</h2>
            <p>
              {t('The President draws three and secretly discards one. The Chancellor discards another and enacts the last. The deck holds 6 Liberal and 11 Fascist policies, so an honest government can still be unlucky.')}
            </p>
          </div>
        </div>
        <div class="row win-ways">
          <div class="L">
            <h2 class="h3">{t('Liberals win')}</h2>
            <p>{t('Five Liberal policies, or Hitler is executed.')}</p>
          </div>
          <div class="F">
            <h2 class="h3">{t('Fascists win')}</h2>
            <p>{t('Six Fascist policies, or Hitler is elected Chancellor once three have passed.')}</p>
          </div>
        </div>
        <div>
          <h2 class="h3">{t('Powers')}</h2>
          <p class="m">
            {t('In this game, passing these Fascist policies gives the President a power.')}
          </p>
          <dl class="powers">
            {game.board.powers.map(
              (power, i) =>
                power && (
                  <div key={i}>
                    <dt>
                      {i + 1}. {powerName(power)}
                    </dt>
                    <dd>{powerHelp(power)}</dd>
                  </div>
                ),
            )}
          </dl>
        </div>
        <div>
          <h2 class="h3">{t('Good to know')}</h2>
          <ul>
            <li>{t('The last elected President and Chancellor can’t be the next Chancellor. With five or fewer players left, only the last Chancellor is barred.')}</li>
            <li>{t('After five Fascist policies, a Chancellor can ask to veto both policies. If the President agrees, it counts as a failed vote.')}</li>
            <li>{t('You may lie about anything you saw. Executed players must stay silent.')}</li>
          </ul>
        </div>
        <GuideLink>{t('Read the full guide')}{language === 'en' ? '' : ' (English)'}</GuideLink>
      </div>
    </Sheet>
  );
}

export function LanguagePicker({ onPick }: { onPick: (language: Language) => void }) {
  return (
    <label class="row picker">
      <span>{t('Language')}</span>
      <select value={language} onChange={(e) => onPick(e.currentTarget.value as Language)}>
        {Object.entries(LANGUAGES).map(([tag, name]) => (
          <option key={tag} value={tag} lang={tag}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function SoundSwitch() {
  const [on, setOn] = useState(isSoundOn);
  return (
    <button
      type="button"
      class="t flush underline"
      aria-pressed={on}
      onClick={() => {
        setSound(!on);
        setOn(!on);
      }}
    >
      {on ? t('Sound is on') : t('Sound is off')}
    </button>
  );
}

/** Who is watching. The host can send someone away. */
export function WatcherList({ room, connection }: { room: RoomState; connection: GameConnection }) {
  const isHost = room.members.some((m) => m.id === room.you && m.isHost);
  if (room.watchers.length === 0) return null;
  return (
    <div>
      <p class="m">{t('Watching: {n}', { n: room.watchers.length })}</p>
      <ul class="row wrap watchers">
        {room.watchers.map((w) => (
          <li class="row chip" key={w.id}>
            <span>{w.id === room.you ? t('You') : w.name}</span>
            {isHost && (
              <button
                class="t"
                aria-label={t('Remove {name}', { name: w.name })}
                onClick={() => connection.send({ type: 'kick', playerId: w.id })}
              >
                <span aria-hidden="true">×</span>
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RoomSheet(props: {
  room: RoomState;
  connection: GameConnection;
  onLanguage: (language: Language) => void;
  onClose: () => void;
}) {
  const { room, connection } = props;
  const [sure, setSure] = useState(false);
  const isHost = room.members.some((m) => m.id === room.you && m.isHost);
  const away = room.members.filter((m) => !m.connected);
  return (
    <Sheet title={t('Room {code}', { code: room.code })} onClose={props.onClose}>
      <div class="stack">
        <p>
          {away.length
            ? t('Away right now: {names}. They can reopen the room link to come back.', {
                names: away.map((m) => m.name).join(', '),
              })
            : t('Everyone is here. If someone drops out, they can reopen the room link to come back.')}
        </p>
        <p class="m">{t('Anyone else who opens the link can watch.')}</p>
        <InviteButtons code={room.code} />
        <WatcherList room={room} connection={connection} />
        <div class="row spread wrap">
          <SoundSwitch />
          <LanguagePicker onPick={props.onLanguage} />
        </div>
        {room.watching && (
          <button class="b q" onClick={() => connection.send({ type: 'leave' })}>
            {t('Stop watching')}
          </button>
        )}
        {isHost &&
          (sure ? (
            <div class="stack">
              <p>
                <b>{t('End this game for everyone?')}</b>{' '}
                {t('You all go back to the lobby and can start a new one.')}
              </p>
              <button class="b" onClick={() => connection.send({ type: 'backToLobby' })}>
                {t('End the game')}
              </button>
              <button class="b q" onClick={() => setSure(false)}>
                {t('Keep playing')}
              </button>
            </div>
          ) : (
            <button class="b q" onClick={() => setSure(true)}>
              {t('End this game')}
            </button>
          ))}
        {!isHost && !room.watching && <p class="m">{t('Only the host can end the game early.')}</p>}
      </div>
    </Sheet>
  );
}
