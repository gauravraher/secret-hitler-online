// Small pieces shared by every screen.
import { createContext } from 'preact';
import type { ComponentChildren } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import type { Party, Role } from '../../src/engine/index.ts';
import { FACES } from '../../src/protocol.ts';
import type { Friend, RoomMember, RoomState, ScoreRow } from '../../src/protocol.ts';
import { t } from './i18n.ts';
import { roleName } from './text.ts';

export type IconName =
  | 'lib'
  | 'fas'
  | 'key'
  | 'investigate'
  | 'special'
  | 'execute'
  | 'peek'
  | 'win'
  | 'none';

export function Icon({ name, size, label }: { name: IconName; size?: number; label?: string }) {
  return (
    <svg
      viewBox={['lib', 'fas', 'key'].includes(name) ? '0 0 80 80' : '0 0 24 24'}
      width={size}
      height={size}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <use href={`#cs-${name}`} />
    </svg>
  );
}

export const Friends = createContext<Friend[]>([]);

export function Face({ face, size }: { face: number; size?: number }) {
  const friend = useContext(Friends)[face - FACES];
  if (friend) {
    return (
      <svg class="photo" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
        <image href={`data:image/webp;base64,${friend.picture}`} width="64" height="64" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <use href={`#cs-p${face % FACES}`} />
    </svg>
  );
}

export const Scores = createContext<ScoreRow[] | null>(null);

/** Only the private room has one. */
export function Scoreboard({ onReset }: { onReset?: (name: string) => void }) {
  const rows = useContext(Scores);
  const [resetting, setResetting] = useState(false);
  if (!rows) return null;
  return (
    <section class="scoreboard">
      <h2>{t('Scoreboard')}</h2>
      {rows.length === 0 ? (
        <p class="m">{t('Your first finished game will show here.')}</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">{t('Player')}</th>
              <th scope="col">{t('Games')}</th>
              <th scope="col">{t('Wins')}</th>
              <th scope="col">{t('Liberal')}</th>
              <th scope="col">{t('Fascist')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name}>
                <th scope="row">
                  <div>
                    <Face face={r.face} size={32} />
                    <span>{r.name}</span>
                  </div>
                </th>
                <td>{r.games}</td>
                <td class="strong">{r.liberalWins + r.fascistWins}</td>
                <td>{r.liberalWins}</td>
                <td>{r.fascistWins}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p class="m small-text">{t('Games count when people outnumber computer players.')}</p>
      {onReset && rows.length > 0 && (
        <div>
          <button class="t flush underline" onClick={() => setResetting(true)}>
            {t('Reset a score')}
          </button>
        </div>
      )}
      {onReset && resetting && (
        <ResetSheet rows={rows} onReset={onReset} onClose={() => setResetting(false)} />
      )}
    </section>
  );
}

function ResetSheet(props: {
  rows: ScoreRow[];
  onReset: (name: string) => void;
  onClose: () => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  return (
    <Sheet title={picked ? t('Reset the score of {name}?', { name: picked }) : t('Reset a score')} onClose={props.onClose}>
      {picked ? (
        <div class="stack">
          <p>
            {t('{name} starts again from zero. Nobody else’s score changes. You can’t undo this.', {
              name: picked,
            })}
          </p>
          <button
            class="b"
            onClick={() => {
              props.onReset(picked);
              props.onClose();
            }}
          >
            {t('Reset the score')}
          </button>
          <button class="b q" onClick={() => setPicked(null)}>
            {t('Go back')}
          </button>
        </div>
      ) : (
        <div class="stack tight">
          {props.rows.map((r) => (
            <button key={r.name} class="row seat-row slim" onClick={() => setPicked(r.name)}>
              <Face face={r.face} size={40} />
              <span class="grow">{r.name}</span>
              <span class="m">
                {t('{wins} of {games} won', { wins: r.liberalWins + r.fascistWins, games: r.games })}
              </span>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

/** Players keep their portrait in the result even after they leave the room. */
export function faceOf(room: RoomState, playerId: string): number {
  const member = room.members.find((m) => m.id === playerId);
  if (member) return member.face;
  const seat = room.game?.players.findIndex((p) => p.id === playerId) ?? 0;
  const taken = new Set(room.members.map((m) => m.face));
  const free = Array.from({ length: 10 }, (_, i) => i).filter((i) => !taken.has(i));
  return free[seat % free.length] ?? 0;
}

export function memberOf(room: RoomState, playerId: string): RoomMember | undefined {
  return room.members.find((m) => m.id === playerId);
}

export const partyClass = (party: Party) => (party === 'liberal' ? 'L' : 'F');
export const partyIcon = (party: Party): IconName => (party === 'liberal' ? 'lib' : 'fas');
export const roleParty = (role: Role): Party => (role === 'liberal' ? 'liberal' : 'fascist');

export function RoleCard({ role, small }: { role: Role; small?: boolean }) {
  const party = roleParty(role);
  return (
    <div class={`card role-card ${partyClass(party)}${small ? ' small' : ''}`}>
      <span class="card-title">{roleName(role)}</span>
      <Icon name={role === 'hitler' ? 'key' : partyIcon(party)} />
      <span class="card-note">{party === 'liberal' ? t('Liberal party') : t('Fascist party')}</span>
    </div>
  );
}

/** Opens in a new tab, so nobody loses their place in a room. */
export function GuideLink({ children }: { children: ComponentChildren }) {
  return (
    <a class="guide-link" href="/how-to-play" target="_blank" rel="noopener">
      {children}
    </a>
  );
}

/** A native dialog, so focus, Escape and the Android back gesture all work. */
export function Sheet(props: { title: string; onClose: () => void; children: ComponentChildren }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      class="sheet"
      aria-labelledby="sheet-title"
      onClose={props.onClose}
      onClick={(event) => {
        // The dialog itself is the target for its padding too, so test the position.
        const box = event.currentTarget.getBoundingClientRect();
        const { clientX: x, clientY: y } = event;
        const inside = x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
        if (event.target === event.currentTarget && !inside) event.currentTarget.close();
      }}
    >
      <div class="row spread sheet-head">
        <h1 id="sheet-title" class="h2">
          {props.title}
        </h1>
        <form method="dialog">
          <button class="t" autofocus>
            {t('Close')}
          </button>
        </form>
      </div>
      {props.children}
    </dialog>
  );
}
