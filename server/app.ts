// The web server: serves the built site and carries live play over WebSockets.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { WebSocketServer } from 'ws';
import type { WebSocket } from 'ws';
import type { ServerMessage } from '../src/protocol.ts';
import { parseAction } from './actions.ts';
import { RoomError, Rooms } from './rooms.ts';
import type { Connection, RoomLimits, Seat } from './rooms.ts';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; " +
    "connect-src 'self' ws: wss:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  // Room codes are in the address, so never pass it to other sites.
  'Referrer-Policy': 'no-referrer',
};

const MAX_MESSAGE_BYTES = 4096;
const MAX_CONNECTIONS = 2000;
/** Each connection may send this many messages in a burst, refilled every second. */
const BURST = 20;
const REFILL_PER_SECOND = 5;
const SWEEP_MS = 10_000;
const HEARTBEAT_MS = 30_000;

export interface AppOptions {
  distDir: string;
  limits?: Partial<RoomLimits>;
}

export function createApp({ distDir, limits }: AppOptions): { server: Server; close(): void } {
  const rooms = new Rooms(limits);
  const server = createServer((req, res) => {
    serve(distDir, req, res).catch((error: unknown) => {
      console.error('Request failed:', error);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
  });

  const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_MESSAGE_BYTES });
  const waiting = new WeakSet<WebSocket>();
  server.on('upgrade', (req, socket, head) => {
    const path = (req.url ?? '').split('?')[0];
    if (path !== '/ws' || !sameOrigin(req) || sockets.clients.size >= MAX_CONNECTIONS) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    sockets.handleUpgrade(req, socket, head, (ws) => {
      ws.on('pong', () => waiting.delete(ws));
      attach(ws, rooms);
    });
  });

  const sweeper = setInterval(() => rooms.sweep(), SWEEP_MS);
  // Phones often vanish without closing the socket, so drop any that miss a heartbeat.
  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (waiting.has(ws)) {
        ws.terminate();
        continue;
      }
      waiting.add(ws);
      ws.ping();
    }
  }, HEARTBEAT_MS);

  return {
    server,
    close() {
      rooms.close();
      clearInterval(sweeper);
      clearInterval(heartbeat);
      for (const ws of sockets.clients) ws.close(1001);
      server.close();
      server.closeIdleConnections();
    },
  };
}

function attach(ws: WebSocket, rooms: Rooms): void {
  let seat: Seat | null = null;
  let tokens = BURST;
  let refilledAt = Date.now();

  const connection: Connection = {
    send(message: ServerMessage) {
      if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message));
      // The seat is already gone or belongs to a newer connection.
      if (message.type === 'removed') seat = null;
    },
    seated(newSeat) {
      seat = newSeat;
    },
  };

  const needNoSeat = () => {
    if (seat) throw new RoomError('notAllowed', 'Leave your current room first.');
  };
  const needSeat = (): Seat => {
    if (!seat) throw new RoomError('notInRoom', 'You are not in a room.');
    return seat;
  };

  const handle = (raw: string) => {
    let message: Record<string, unknown>;
    try {
      message = JSON.parse(raw);
    } catch {
      throw new RoomError('badMessage', 'That message could not be read.');
    }
    switch (message?.type) {
      case 'create':
        needNoSeat();
        return rooms.create(message.name, message.face, connection);
      case 'join':
        needNoSeat();
        return rooms.join(message.code, message.name, message.face, connection);
      case 'resume':
        needNoSeat();
        return rooms.resume(message.code, message.token, connection);
      case 'askSeat':
        needNoSeat();
        return rooms.askSeat(message.code, message.playerId, connection);
      case 'cancelAsk':
        return rooms.forget(connection);
      case 'answerSeat':
        return rooms.answerSeat(needSeat(), message.requestId, message.accept);
      case 'start':
        return rooms.start(needSeat());
      case 'action': {
        const action = parseAction(message.action);
        if (!action) throw new RoomError('badMessage', 'That move could not be read.');
        return rooms.act(needSeat(), message.step, action);
      }
      case 'addBot':
        return rooms.addBot(needSeat());
      case 'kick':
        return rooms.kick(needSeat(), message.playerId);
      case 'leave':
        return rooms.leave(needSeat());
      case 'backToLobby':
        return rooms.backToLobby(needSeat());
      case 'ping':
        return connection.send({ type: 'pong' });
      default:
        throw new RoomError('badMessage', 'That message could not be read.');
    }
  };

  ws.on('message', (data) => {
    const now = Date.now();
    tokens = Math.min(BURST, tokens + ((now - refilledAt) / 1000) * REFILL_PER_SECOND);
    refilledAt = now;
    if (tokens < 1) {
      connection.send({ type: 'error', code: 'tooFast', message: 'Slow down a little.' });
      return;
    }
    tokens -= 1;
    try {
      handle(data.toString());
    } catch (error) {
      if (error instanceof RoomError) {
        connection.send({ type: 'error', code: error.code, message: error.message });
      } else {
        console.error('Message failed:', error);
        connection.send({
          type: 'error',
          code: 'badMessage',
          message: 'Something went wrong. Try again.',
        });
      }
    }
  });
  ws.on('error', () => ws.terminate());
  ws.on('close', () => {
    if (seat) rooms.disconnect(seat, connection);
    seat = null;
    rooms.forget(connection);
  });
}

function sameOrigin(req: IncomingMessage): boolean {
  const { origin, host } = req.headers;
  if (!origin) return true; // Not a browser.
  try {
    // Hosts are compared without ports so the Vite development proxy works.
    return new URL(origin).hostname === new URL(`http://${host}`).hostname;
  } catch {
    return false;
  }
}

async function serve(distDir: string, req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  let path: string;
  try {
    path = decodeURIComponent((req.url ?? '/').split('?')[0]!);
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (path === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
    return;
  }

  let file = normalize(join(distDir, path));
  const inside = file.startsWith(normalize(distDir) + sep);
  let found = inside && !path.includes('\0') ? await stat(file).catch(() => null) : null;
  if (!found?.isFile()) {
    // Room links such as /room/BCDFG are screens of the same page.
    if (extname(path)) {
      res.writeHead(404, SECURITY_HEADERS).end();
      return;
    }
    file = join(distDir, 'index.html');
    found = await stat(file).catch(() => null);
    if (!found) {
      res.writeHead(503, { 'Content-Type': 'text/plain' }).end('Run "npm run build" first.');
      return;
    }
  }
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME[extname(file)] ?? 'application/octet-stream',
    'Content-Length': found.size,
    // Vite puts a content hash in the names under /assets.
    'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file).on('error', () => res.destroy()).pipe(res);
}
