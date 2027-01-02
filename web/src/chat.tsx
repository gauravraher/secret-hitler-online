// Chat and quick reactions. Messages live only in the open page and are never saved.
import { createContext } from 'preact';
import type { ComponentChildren } from 'preact';
import { useContext, useEffect, useRef, useState } from 'preact/hooks';
import { MAX_CHAT_LENGTH, REACTIONS } from '../../src/protocol.ts';
import type { RoomState } from '../../src/protocol.ts';
import type { ChatLine, GameConnection } from './connection.ts';
import { t } from './i18n.ts';
import { play } from './sound.ts';
import { whySilent } from './text.ts';
import { Face, faceOf, Sheet } from './ui.tsx';

const BUBBLE_MS = 4500;

const Chat = createContext<{ unread: number; open: () => void }>({ unread: 0, open: () => {} });

export function ChatButton({ big }: { big?: boolean }) {
  const { unread, open } = useContext(Chat);
  return (
    <button class={big ? 'b q' : 't chat-button'} onClick={open}>
      {big ? t('Chat and reactions') : t('Chat')}
      {unread > 0 && (
        <span class="unread" aria-label={t('New messages: {n}', { n: unread })}>
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </button>
  );
}

/** Wraps the screens, so any of them can show the button, and bubbles appear over all of them. */
export function ChatLayer(props: {
  room: RoomState | null;
  lines: ChatLine[];
  connection: GameConnection;
  children: ComponentChildren;
}) {
  const { room, lines, connection } = props;
  const [isOpen, setOpen] = useState(false);
  const [read, setRead] = useState(0);
  const [gone, setGone] = useState(0);
  const last = lines.at(-1);

  useEffect(() => {
    if (!last) return;
    if (isOpen) setRead(last.id);
    if (last.from !== room?.you) play('chat');
    const timer = setTimeout(() => setGone(last.id), BUBBLE_MS);
    return () => clearTimeout(timer);
  }, [last?.id, isOpen]);
  useEffect(() => {
    if (!room) setOpen(false);
  }, [room === null]);

  const unread = lines.filter((l) => l.id > read && l.from !== room?.you).length;
  const bubbles = isOpen ? [] : lines.filter((l) => l.id > gone).slice(-3);
  return (
    <Chat.Provider value={{ unread, open: () => setOpen(true) }}>
      {props.children}
      <div class="bubbles" role="log" aria-label={t('Chat')}>
        {room &&
          bubbles.map((line) => (
            <div class="bubble in" key={line.id}>
              <Face face={faceOf(room, line.from)} size={30} />
              <span class="strong">{line.name}</span>
              <Said line={line} />
            </div>
          ))}
      </div>
      {isOpen && room && (
        <ChatSheet room={room} lines={lines} connection={connection} onClose={() => setOpen(false)} />
      )}
    </Chat.Provider>
  );
}

function Said({ line }: { line: ChatLine }) {
  return line.reaction !== undefined ? (
    <span class="reaction">{REACTIONS[line.reaction]}</span>
  ) : (
    <span class="said">{line.text}</span>
  );
}

function ChatSheet(props: {
  room: RoomState;
  lines: ChatLine[];
  connection: GameConnection;
  onClose: () => void;
}) {
  const { room, lines, connection } = props;
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const silence = whySilent(room);
  useEffect(() => end.current?.scrollIntoView({ block: 'end' }), [lines.length]);
  return (
    <Sheet title={t('Chat')} onClose={props.onClose}>
      <div class="stack chat">
        {lines.length === 0 && (
          <p class="m">{t('Say hello. Messages are not saved, and disappear when you close this page.')}</p>
        )}
        <ol class="stack tight chat-lines">
          {lines.map((line) => (
            <li class="row top" key={line.id}>
              <Face face={faceOf(room, line.from)} size={32} />
              <div>
                <span class="m small-text">{line.from === room.you ? t('You') : line.name}</span>
                <br />
                <Said line={line} />
              </div>
            </li>
          ))}
        </ol>
        {silence ? (
          <p class="chip">{silence}</p>
        ) : (
          <form
            class="stack tight chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              connection.send({ type: 'chat', text });
              setText('');
            }}
          >
            <div class="reactions">
              {REACTIONS.map((emoji, reaction) => (
                <button
                  type="button"
                  key={emoji}
                  aria-label={t('Send {emoji}', { emoji })}
                  onClick={() => {
                    connection.send({ type: 'react', reaction });
                    props.onClose();
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
            <div class="row">
              <input
                class="grow"
                aria-label={t('Message')}
                placeholder={t('Message')}
                maxLength={MAX_CHAT_LENGTH}
                autocomplete="off"
                enterkeyhint="send"
                value={text}
                onInput={(e) => setText(e.currentTarget.value)}
              />
              <button class="b mini" disabled={!text.trim()}>
                {t('Send')}
              </button>
            </div>
          </form>
        )}
        <div ref={end} />
      </div>
    </Sheet>
  );
}
