// The web server: serves the built site and carries live play over WebSockets.
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import { extname, join, normalize, sep } from 'node:path';
import { WebSocketServer } from 'ws';
import type { WebSocket } from 'ws';
import type { Friend, ServerMessage } from '../src/protocol.ts';
import { parseAction } from './actions.ts';
import { addressOf, DEFAULT_ADDRESS_LIMITS, RateLimiter } from './limits.ts';
import type { AddressLimits } from './limits.ts';
import { normalPasscode, RoomError, Rooms } from './rooms.ts';
import type { Connection, RoomLimits, Seat } from './rooms.ts';
import { Scores } from './scores.ts';
import { Sealer } from './seal.ts';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
};

const SECURITY_HEADERS = {
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; " +
    "connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; " +
    "frame-ancestors 'none'",
  'Strict-Transport-Security': 'max-age=31536000',
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'X-Content-Type-Options': 'nosniff',
  // Room codes are in the address, so never pass it to other sites.
  'Referrer-Policy': 'no-referrer',
};

/** The pages people should find in a search. Rooms are private, so they are never listed. */
const PUBLIC_PAGES = ['/', '/how-to-play', '/privacy'];

const MAX_MESSAGE_BYTES = 4096;
/** Only messages that carry a sealed copy may be this long: the first one, and the scoreboard. */
const MAX_FIRST_MESSAGE_BYTES = 128 * 1024;
/** A phone that stops reading must not make the server hold data for it without end. */
const MAX_UNSENT_BYTES = 1024 * 1024;
const MAX_CONNECTIONS = 2000;
/** Each connection may send this many messages in a burst, refilled every second. */
const BURST = 20;
const REFILL_PER_SECOND = 5;
/** Connections that keep sending after this many refusals are closed. */
const MAX_REFUSALS = 50;
const SWEEP_MS = 10_000;
const HEARTBEAT_MS = 30_000;

export interface AppOptions {
  distDir: string;
  limits?: Partial<RoomLimits>;
  addressLimits?: Partial<AddressLimits>;
  /** Trust the address header set by the hosting proxy. */
  trustProxy?: boolean;
  /** Keeps games alive across restarts. Must stay the same between runs. */
  backupSecret?: string;
  /** Opens the private room. Without one, that room stays closed. */
  privatePasscode?: string;
  /** Friends the private room already knows. */
  friends?: Friend[];
  /** The main address, such as https://example.com, for search engines. */
  siteUrl?: string;
  /** Send visitors who use any other address to the main one. */
  redirectToSite?: boolean;
}

interface Guard {
  mayCreate(): boolean;
  created(): void;
  mayTryCode(): boolean;
  failedCode(): void;
  mayTryPasscode(): boolean;
  wrongPasscode(): void;
}

export function createApp(options: AppOptions): { server: Server; close(): void } {
  const { distDir, trustProxy = false } = options;
  const rooms = new Rooms(
    options.limits,
    new Sealer(options.backupSecret),
    Date.now,
    options.privatePasscode,
    options.friends,
    scoreboard(options),
  );
  const perAddress = { ...DEFAULT_ADDRESS_LIMITS, ...options.addressLimits };
  const newConnections = new RateLimiter(perAddress.newConnections);
  const newRooms = new RateLimiter(perAddress.newRooms);
  const failedJoins = new RateLimiter(perAddress.failedJoins);
  const wrongPasscodes = new RateLimiter(perAddress.wrongPasscodes);
  const open = new Map<string, number>();
  const server = createServer((req, res) => {
    serve(options, req, res).catch((error: unknown) => {
      console.error('Request failed:', error);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
  });

  const sockets = new WebSocketServer({ noServer: true, maxPayload: MAX_FIRST_MESSAGE_BYTES });
  const waiting = new WeakSet<WebSocket>();
  server.on('upgrade', (req, socket, head) => {
    const path = (req.url ?? '').split('?')[0];
    if (path !== '/ws' || !sameOrigin(req) || sockets.clients.size >= MAX_CONNECTIONS) {
      socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
      return;
    }
    const address = addressOf(req, trustProxy);
    if ((open.get(address) ?? 0) >= perAddress.connections || newConnections.isOver(address)) {
      socket.end('HTTP/1.1 429 Too Many Requests\r\nRetry-After: 60\r\nConnection: close\r\n\r\n');
      return;
    }
    newConnections.add(address);
    sockets.handleUpgrade(req, socket, head, (ws) => {
      open.set(address, (open.get(address) ?? 0) + 1);
      ws.on('close', () => {
        const left = (open.get(address) ?? 1) - 1;
        if (left > 0) open.set(address, left);
        else open.delete(address);
      });
      ws.on('pong', () => waiting.delete(ws));
      attach(ws, rooms, {
        mayCreate: () => !newRooms.isOver(address),
        created: () => newRooms.add(address),
        mayTryCode: () => !failedJoins.isOver(address),
        failedCode: () => failedJoins.add(address),
        mayTryPasscode: () => !wrongPasscodes.isOver(address),
        wrongPasscode: () => wrongPasscodes.add(address),
      });
    });
  });

  const sweeper = setInterval(() => {
    try {
      rooms.sweep();
    } catch (error) {
      console.error('Sweep failed:', error);
    }
    for (const limiter of [newConnections, newRooms, failedJoins, wrongPasscodes]) limiter.sweep();
  }, SWEEP_MS);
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

/**
 * Scores must outlive every restart, so they never depend on a key that is made up at the start.
 * Without a lasting secret, the passcode locks them: whoever holds a copy knows it anyway.
 */
function scoreboard({ backupSecret, privatePasscode }: AppOptions): Scores {
  const byPasscode = new Sealer(
    privatePasscode ? `scores ${normalPasscode(privatePasscode)}` : undefined,
  );
  return backupSecret ? new Scores(new Sealer(backupSecret), byPasscode) : new Scores(byPasscode);
}

function attach(ws: WebSocket, rooms: Rooms, guard: Guard): void {
  let seat: Seat | null = null;
  let tokens = BURST;
  let refilledAt = Date.now();
  let refusals = 0;
  let isFirst = true;
  /** It was sent the friends, so it may answer with its copy of the scoreboard. */
  let owesScores = false;
  const chatter = new RateLimiter({ max: 8, windowMs: 10_000 });

  const connection: Connection = {
    send(message: ServerMessage) {
      if (ws.bufferedAmount > MAX_UNSENT_BYTES) ws.terminate();
      if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message));
      // The seat is already gone or belongs to a newer connection.
      if (message.type === 'removed') seat = null;
      if (message.type === 'friends') owesScores = true;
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

  /** Joining by code and asking for a seat both show whether a room exists. */
  const tryCode = (attempt: () => void) => {
    needNoSeat();
    if (!guard.mayTryCode()) {
      throw new RoomError('tooFast', 'Too many tries. Wait a minute and try again.');
    }
    try {
      attempt();
    } catch (error) {
      if (error instanceof RoomError && error.code === 'noRoom') guard.failedCode();
      if (error instanceof RoomError && error.code === 'badPasscode') guard.wrongPasscode();
      throw error;
    }
  };

  const tryPasscode = (attempt: () => void) => {
    if (!guard.mayTryPasscode()) {
      throw new RoomError('tooFast', 'Too many wrong passcodes. Try again in 10 minutes.');
    }
    tryCode(attempt);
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
        if (!guard.mayCreate()) {
          throw new RoomError('tooFast', 'You have made many rooms. Try again in a few minutes.');
        }
        rooms.create(message.name, message.face, connection);
        return guard.created();
      case 'practice':
        needNoSeat();
        if (!guard.mayCreate()) {
          throw new RoomError('tooFast', 'You have made many rooms. Try again in a few minutes.');
        }
        rooms.practice(message.name, message.face, connection);
        return guard.created();
      case 'watch':
        needNoSeat();
        return rooms.watch(connection);
      case 'takeSeat':
        return rooms.takeSeat(needSeat());
      case 'giveUpSeat':
        return rooms.giveUpSeat(needSeat());
      case 'setTimer':
        return rooms.setTimer(needSeat(), message.seconds);
      case 'chat':
      case 'react':
        if (chatter.isOver('')) throw new RoomError('tooFast', 'Slow down a little.');
        chatter.add('');
        return message.type === 'chat'
          ? rooms.chat(needSeat(), message.text)
          : rooms.react(needSeat(), message.reaction);
      case 'join':
        return (message.passcode === undefined ? tryCode : tryPasscode)(() =>
          rooms.join(message.code, message.name, message.face, connection, message.passcode),
        );
      case 'enter':
        return tryPasscode(() => rooms.enter(message.passcode, connection));
      case 'scores':
        if (!owesScores) throw new RoomError('notAllowed', 'The scoreboard is not open.');
        owesScores = false;
        return rooms.shareScores(message.sealed, connection);
      case 'resetScore':
        return rooms.resetScore(needSeat(), message.name);
      case 'resume':
        // Gives nothing away: a wrong token and a missing room get the same answer.
        needNoSeat();
        return rooms.resume(message.code, message.token, message.backup, connection);
      case 'askSeat':
        return tryCode(() => rooms.askSeat(message.code, message.playerId, connection));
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

  ws.on('message', (data, isBinary) => {
    const size = Array.isArray(data) ? Infinity : data.byteLength;
    if (isBinary || size > (isFirst || owesScores ? MAX_FIRST_MESSAGE_BYTES : MAX_MESSAGE_BYTES)) {
      ws.close(1009);
      return;
    }
    isFirst = false;
    const now = Date.now();
    tokens = Math.min(BURST, tokens + ((now - refilledAt) / 1000) * REFILL_PER_SECOND);
    refilledAt = now;
    if (tokens < 1) {
      if (++refusals > MAX_REFUSALS) return ws.terminate();
      connection.send({ type: 'error', code: 'tooFast', message: 'Slow down a little.' });
      return;
    }
    tokens -= 1;
    try {
      handle(data.toString());
    } catch (error) {
      if (error instanceof RoomError) {
        connection.send({
          type: 'error',
          code: error.code,
          message: error.message,
          values: error.values,
        });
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

async function serve(options: AppOptions, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const { distDir } = options;
  const site = options.siteUrl ? new URL(options.siteUrl) : null;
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
  if (site && options.redirectToSite && req.headers.host !== site.host) {
    // Joining the parts as text keeps a path such as //evil.com on this site.
    res.writeHead(301, { ...SECURITY_HEADERS, Location: site.origin + req.url }).end();
    return;
  }
  if (path === '/robots.txt') {
    const sitemap = site ? `Sitemap: ${site.origin}/sitemap.xml\n` : '';
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': MIME['.txt'] });
    res.end(`User-agent: *\nAllow: /\n${sitemap}`);
    return;
  }
  if (path === '/sitemap.xml' && site) {
    const urls = PUBLIC_PAGES.map((page) => `<url><loc>${site.origin}${page}</loc></url>`).join('');
    res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': 'application/xml' });
    res.end(
      '<?xml version="1.0" encoding="UTF-8"?>' +
        `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    );
    return;
  }

  const isPage = !extname(path);
  const isPublic = PUBLIC_PAGES.includes(path);
  let file = normalize(join(distDir, isPublic && path !== '/' ? `${path}.html` : path));
  const inside = file.startsWith(normalize(distDir) + sep);
  let found = inside && !path.includes('\0') ? await stat(file).catch(() => null) : null;
  if (!found?.isFile()) {
    // Room links such as /room/BCDFG are screens of the same page.
    if (!isPage) {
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
  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': MIME[extname(file)] ?? 'application/octet-stream',
    ...(isPublic && site ? { Link: `<${site.origin}${path}>; rel="canonical"` } : {}),
    ...(isPage && !isPublic ? { 'X-Robots-Tag': 'noindex' } : {}),
    // Vite puts a content hash in the names under /assets.
    'Cache-Control': path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
  };
  if (extname(file) === '.html') {
    // Link previews need the whole address of the picture, which only the server knows.
    const html = (await readFile(file, 'utf8')).replaceAll(
      'content="/',
      `content="${site?.origin ?? ''}/`,
    );
    const body = Buffer.from(html);
    // Tells our own pages apart from the one Render shows while the site wakes up. See web/public/sw.js.
    res.writeHead(200, { ...headers, 'Content-Length': body.length, 'X-Weasels': '1' });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }
  // Safari only plays video from servers that can send part of a file.
  const range = byteRange(req.headers.range, found.size);
  if (range === 'outside') {
    res.writeHead(416, { ...SECURITY_HEADERS, 'Content-Range': `bytes */${found.size}` }).end();
    return;
  }
  const { start, end } = range ?? { start: 0, end: found.size - 1 };
  res.writeHead(range ? 206 : 200, {
    ...headers,
    'Content-Length': end - start + 1,
    'Accept-Ranges': 'bytes',
    ...(range ? { 'Content-Range': `bytes ${start}-${end}/${found.size}` } : {}),
  });
  if (req.method === 'HEAD') res.end();
  else {
    const stream = createReadStream(file, range ?? {});
    // Players often hang up part way, and the file must not stay open when they do.
    res.on('close', () => stream.destroy());
    stream.on('error', () => res.destroy()).pipe(res);
  }
}

/** Reads a request for one part of a file. Anything unusual gets the whole file, as the standard allows. */
function byteRange(
  header: string | undefined,
  size: number,
): { start: number; end: number } | 'outside' | null {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? '');
  if (!match || (!match[1] && !match[2])) return null;
  // Without a first number, the second one counts back from the end.
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (match[1] && match[2] && Number(match[2]) < start) return null;
  return start >= size ? 'outside' : { start, end };
}
