// The panels that open over the game: my role, history, rules and the room.
import { useState } from 'preact/hooks';
import type { GameView } from '../../src/engine/index.ts';
import type { RoomState } from '../../src/protocol.ts';
import type { GameConnection } from './connection.ts';
import { InviteButtons } from './lobby.tsx';
import { nameOf, PARTY_NAME, POWER_HELP, POWER_NAME, roleGoal, roundsOf } from './text.ts';
import { Face, faceOf, Icon, partyClass, RoleCard, Sheet } from './ui.tsx';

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
                {p.name} is {p.role === 'hitler' ? 'Hitler' : 'a Fascist'}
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
    <Sheet title="Your role" onClose={props.onClose}>
      <div class="stack centered">
        {open ? (
          <>
            <RoleDetails room={props.room} game={props.game} small />
            <button class="b" onClick={() => setOpen(false)}>
              Hide it
            </button>
          </>
        ) : (
          <>
            <Icon name="key" size={120} />
            <p>It stays covered until you ask, so nobody can glance at it.</p>
            <button class="b" onClick={() => setOpen(true)}>
              Show my role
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
    <Sheet title="Past governments" onClose={onClose}>
      {rounds.length === 0 && <p class="m">Nothing yet. Every vote and policy will be listed here.</p>}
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
                      {name(r.presidentId)} and {name(r.chancellorId)}
                    </b>
                    <br />
                    <span class="m small-text">
                      {r.passed ? 'Elected' : 'Rejected'} {yes.length} to {no.length}
                    </span>
                  </span>
                  <span class={`tag ${r.policy ? partyClass(r.policy) : ''}`}>
                    {r.policy
                      ? PARTY_NAME[r.policy]
                      : !r.passed
                        ? 'Failed'
                        : inSession && i === 0
                          ? 'In session'
                          : 'No policy'}
                  </span>
                </summary>
                <p>
                  <b>Yes:</b> {yes.map((v) => name(v.playerId)).join(', ') || 'nobody'}
                </p>
                <p>
                  <b>No:</b> {no.map((v) => name(v.playerId)).join(', ') || 'nobody'}
                </p>
              </details>
              {r.notes
                .filter((n) => !n.private)
                .map((n) => (
                  <p class="note">{n.text}</p>
                ))}
              {r.notes.some((n) => n.private) && (
                <details class="note private">
                  <summary>Only you saw</summary>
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

export function RulesSheet({ game, onClose }: { game?: GameView | null; onClose: () => void }) {
  return (
    <Sheet title="How to play" onClose={onClose}>
      <div class="stack rules">
        <div class="row top">
          <span class="rule-icon key">
            <Icon name="key" size={40} />
          </span>
          <div>
            <h2 class="h3">Someone is lying</h2>
            <p>
              Most players are Liberals. A few are secretly Fascists, and one more is Hitler. Fascists
              know each other and Hitler. With seven or more players, Hitler doesn’t know who they are.
            </p>
          </div>
        </div>
        <div class="row top">
          <Face face={4} size={52} />
          <div>
            <h2 class="h3">Elect two leaders</h2>
            <p>
              The President role moves around the table. The President picks a Chancellor, then
              everyone votes. A tie fails. Three failures in a row put the top policy into force.
            </p>
          </div>
        </div>
        <div class="row top">
          <span class="rule-icon F">
            <Icon name="fas" size={38} />
          </span>
          <div>
            <h2 class="h3">Pass one policy</h2>
            <p>
              The President draws three and secretly discards one. The Chancellor discards another and
              enacts the last. The deck holds 6 Liberal and 11 Fascist policies, so an honest
              government can still be unlucky.
            </p>
          </div>
        </div>
        <div class="row win-ways">
          <div class="L">
            <h2 class="h3">Liberals win</h2>
            <p>Five Liberal policies, or Hitler is executed.</p>
          </div>
          <div class="F">
            <h2 class="h3">Fascists win</h2>
            <p>Six Fascist policies, or Hitler is elected Chancellor once three have passed.</p>
          </div>
        </div>
        <div>
          <h2 class="h3">Powers</h2>
          <p class="m">
            {game
              ? 'In this game, passing these Fascist policies gives the President a power.'
              : 'Some Fascist policies give the President a power. Which ones depends on how many play.'}
          </p>
          <dl class="powers">
            {game
              ? game.board.powers.map(
                  (power, i) =>
                    power && (
                      <div key={i}>
                        <dt>
                          {i + 1}. {POWER_NAME[power]}
                        </dt>
                        <dd>{POWER_HELP[power]}</dd>
                      </div>
                    ),
                )
              : (Object.keys(POWER_NAME) as (keyof typeof POWER_NAME)[]).map((power) => (
                  <div key={power}>
                    <dt>{POWER_NAME[power]}</dt>
                    <dd>{POWER_HELP[power]}</dd>
                  </div>
                ))}
          </dl>
        </div>
        <div>
          <h2 class="h3">Good to know</h2>
          <ul>
            <li>The last elected President and Chancellor can’t be the next Chancellor. With five or fewer players left, only the last Chancellor is barred.</li>
            <li>After five Fascist policies, a Chancellor can ask to veto both policies. If the President agrees, it counts as a failed vote.</li>
            <li>You may lie about anything you saw. Executed players must stay silent.</li>
          </ul>
        </div>
      </div>
    </Sheet>
  );
}

export function RoomSheet(props: { room: RoomState; connection: GameConnection; onClose: () => void }) {
  const { room, connection } = props;
  const [sure, setSure] = useState(false);
  const isHost = room.members.some((m) => m.id === room.you && m.isHost);
  const away = room.members.filter((m) => !m.connected);
  return (
    <Sheet title={`Room ${room.code}`} onClose={props.onClose}>
      <div class="stack">
        <p>
          {away.length
            ? `Away right now: ${away.map((m) => m.name).join(', ')}. They can reopen the room link to come back.`
            : 'Everyone is here. If someone drops out, they can reopen the room link to come back.'}
        </p>
        <InviteButtons code={room.code} />
        {isHost &&
          (sure ? (
            <div class="stack">
              <p>
                <b>End this game for everyone?</b> You all go back to the lobby and can start a new one.
              </p>
              <button class="b" onClick={() => connection.send({ type: 'backToLobby' })}>
                End the game
              </button>
              <button class="b q" onClick={() => setSure(false)}>
                Keep playing
              </button>
            </div>
          ) : (
            <button class="b q" onClick={() => setSure(true)}>
              End this game
            </button>
          ))}
        {!isHost && <p class="m">Only the host can end the game early.</p>}
      </div>
    </Sheet>
  );
}
