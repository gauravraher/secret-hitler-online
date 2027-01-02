// The picture of a finished game that players can share or save.
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { awardsFor } from '../../src/awards.ts';
import type { GameView } from '../../src/engine/index.ts';
import { FACES } from '../../src/protocol.ts';
import type { Friend, RoomState } from '../../src/protocol.ts';
import { t } from './i18n.ts';
import { awardReason, awardTitle, roleName, winReason, winTitle } from './text.ts';
import { Face, faceOf, Friends, Sheet } from './ui.tsx';

/** Names without "You", because the picture is for other people. */
const plainName = (game: GameView, id: string) => game.players.find((p) => p.id === id)?.name ?? '';

export function Awards({ room, game }: { room: RoomState; game: GameView }) {
  const awards = awardsFor(game);
  if (awards.length === 0) return null;
  return (
    <section class="stack tight">
      <h2>{t('Awards')}</h2>
      <ul class="stack tight">
        {awards.map((a) => (
          <li class="row seat-row slim award" key={a.id}>
            <Face face={faceOf(room, a.playerId)} size={44} />
            <div class="grow">
              <span class="award-title">{awardTitle(a)}</span>
              <br />
              {a.playerId === game.viewerId ? t('You') : plainName(game, a.playerId)}
              <br />
              <span class="m small-text">{awardReason(a)}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const WIDTH = 1080;
const LINE = { bg: '#1b1526', panel: '#2b2239', text: '#f6f2fb', mute: '#c3b8d4', go: '#f2ec6d' };
const PARTY = { liberal: '#83beff', fascist: '#ff5a45' };

export function RecapSheet(props: { room: RoomState; game: GameView; onClose: () => void }) {
  const friends = useContext(Friends);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  useEffect(() => {
    const target = canvas.current!;
    void draw(target, props.room, props.game, friends).then(() =>
      target.toBlob(
        (blob) => blob && setFile(new File([blob], 'weasels-in-ties.png', { type: 'image/png' })),
      ),
    );
  }, []);
  const canShare = file !== null && navigator.canShare?.({ files: [file] });
  const save = () => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file!);
    link.download = file!.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  };
  return (
    <Sheet title={t('Recap card')} onClose={props.onClose}>
      <div class="stack">
        <canvas
          ref={canvas}
          class="recap"
          role="img"
          aria-label={t('A picture with the winners, the roles and the awards')}
        />
        {canShare && (
          <button
            class="b"
            onClick={() => {
              // Closing the share menu also lands here, and needs no message.
              navigator.share({ files: [file!] }).catch(() => {});
            }}
          >
            {t('Share')}
          </button>
        )}
        <button class={canShare ? 'b q' : 'b'} disabled={!file} onClick={save}>
          {t('Save picture')}
        </button>
        <p class="m small-text">{t('The picture shows everyone’s names. It is made on your device.')}</p>
      </div>
    </Sheet>
  );
}

async function draw(
  canvas: HTMLCanvasElement,
  room: RoomState,
  game: GameView,
  friends: Friend[],
): Promise<void> {
  const awards = awardsFor(game);
  const order = { hitler: 0, fascist: 1, liberal: 2 };
  const players = game.players.toSorted((a, b) => order[a.role!] - order[b.role!]);
  const rows = Math.ceil(players.length / 2);
  const awardsTop = 400 + rows * 112 + 30;
  const height = awardsTop + (awards.length ? 80 + awards.length * 124 : 0) + 110;
  canvas.width = WIDTH;
  canvas.height = height;
  const c = canvas.getContext('2d')!;
  const font = (size: number, weight = 800, family = 'Barlow Condensed') =>
    `${weight} ${size}px "${family}", sans-serif`;
  await Promise.all([font(80), font(40, 700), font(30, 600, 'Barlow'), font(30, 500, 'Barlow')].map((f) => document.fonts.load(f)))
    .catch(() => {});
  const write = (
    text: string,
    x: number,
    y: number,
    how: { size: number; color?: string; weight?: number; body?: boolean; max?: number; center?: boolean },
  ) => {
    c.fillStyle = how.color ?? LINE.text;
    c.textAlign = how.center ? 'center' : 'left';
    // Long words in some languages need a smaller size to stay in their box.
    let { size } = how;
    do {
      c.font = font(size, how.weight, how.body ? 'Barlow' : undefined);
      size -= 2;
    } while (how.max && size > 16 && c.measureText(text).width > how.max);
    c.fillText(text, x, y);
  };
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, 24);
    c.fill();
  };
  const face = async (id: string, x: number, y: number, size: number) => {
    const picture = await loadFace(faceOf(room, id), friends);
    if (!picture) return;
    c.save();
    c.beginPath();
    c.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    c.clip();
    c.drawImage(picture, x, y, size, size);
    c.restore();
  };

  const winner = game.winner!;
  c.fillStyle = LINE.bg;
  c.fillRect(0, 0, WIDTH, height);
  c.fillStyle = PARTY[winner.team];
  c.fillRect(0, 0, WIDTH, 350);
  write(t('Weasels in Ties'), WIDTH / 2, 84, { size: 46, color: LINE.bg, center: true, weight: 700 });
  write(winTitle(winner.team), WIDTH / 2, 218, { size: 132, color: LINE.bg, center: true, max: 1000 });
  write(winReason(winner.reason), WIDTH / 2, 290, { size: 36, weight: 600, body: true, color: LINE.bg, center: true, max: 1000 });

  for (const [i, p] of players.entries()) {
    const x = 50 + (i % 2) * 500;
    const y = 400 + Math.floor(i / 2) * 112;
    box(x, y, 480, 98, LINE.panel);
    await face(p.id, x + 12, y + 10, 78);
    write(p.name, x + 106, y + 46, { size: 34, weight: 600, body: true, max: 355 });
    const color = p.role === 'liberal' ? PARTY.liberal : PARTY.fascist;
    write(roleName(p.role!), x + 106, y + 82, { size: 32, weight: 700, color, max: 355 });
  }

  if (awards.length) write(t('Awards'), 50, awardsTop + 48, { size: 60 });
  for (const [i, a] of awards.entries()) {
    const y = awardsTop + 80 + i * 124;
    box(50, y, 980, 110, LINE.panel);
    await face(a.playerId, 66, y + 12, 86);
    write(`${awardTitle(a)}: ${plainName(game, a.playerId)}`, 174, y + 50, { size: 42, weight: 700, color: LINE.go, max: 840 });
    write(awardReason(a), 174, y + 90, { size: 28, weight: 500, body: true, color: LINE.mute, max: 840 });
  }
  write(location.host, WIDTH / 2, height - 42, { size: 38, weight: 700, center: true, color: LINE.mute });
}

/** A portrait as a picture that a canvas can draw. Null if it cannot be made. */
async function loadFace(index: number, friends: Friend[]): Promise<HTMLImageElement | null> {
  const friend = friends[index - FACES];
  const symbol = document.getElementById(`cs-p${index % FACES}`);
  const image = new Image(128, 128);
  image.src = friend
    ? `data:image/webp;base64,${friend.picture}`
    : `data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="128" height="128">${symbol?.innerHTML ?? ''}</svg>`,
      )}`;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  }
}
