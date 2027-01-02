import { once } from 'node:events';
import { mkdtemp, writeFile } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { createApp } from '../server/app.ts';
import type { AppOptions } from '../server/app.ts';
import { readFriends } from '../server/friends.ts';
import { addressOf, RateLimiter } from '../server/limits.ts';
import { cleanName } from '../server/rooms.ts';
import { Sealer } from '../server/seal.ts';

const request = (remoteAddress: string, headers: Record<string, string> = {}) =>
  ({ headers, socket: { remoteAddress } }) as unknown as IncomingMessage;

test('the proxy header counts only when the proxy is trusted', () => {
  const req = request('10.0.0.1', { 'cf-connecting-ip': '203.0.113.9' });
  expect(addressOf(req, true)).toBe('203.0.113.9');
  expect(addressOf(req, false)).toBe('10.0.0.1');
});

test('one IPv6 network counts as one address', () => {
  const of = (ip: string) => addressOf(request(ip), false);
  expect(of('2001:db8:1:2::5')).toBe(of('2001:0db8:0001:0002:ffff:1:2:3'));
  expect(of('2001:db8:1:2::5')).not.toBe(of('2001:db8:1:3::5'));
  expect(of('::ffff:203.0.113.9')).toBe('::ffff:203.0.113.9');
});

test('a rate limit opens again, and forgets old addresses', () => {
  let now = 0;
  const limiter = new RateLimiter({ max: 2, windowMs: 100 }, () => now);
  limiter.add('a');
  expect(limiter.isOver('a')).toBe(false);
  limiter.add('a');
  expect(limiter.isOver('a')).toBe(true);
  expect(limiter.isOver('b')).toBe(false);
  now = 101;
  expect(limiter.isOver('a')).toBe(false);
});

test('names cannot copy the "You" label or break the layout', () => {
  expect(() => cleanName(' yOu ')).toThrow();
  expect(cleanName('A\u202Eb')).toBe('A b');
  expect(cleanName(`Z${'\u0335'.repeat(40)}`)).toBe('Z\u0335\u0335');
  expect(cleanName('José')).toBe('José');
});

test('a sealed copy cannot be read, changed or opened with another key', () => {
  const sealer = new Sealer('one');
  const sealed = sealer.seal({ role: 'hitler' });
  expect(sealer.open(sealed)).toEqual({ role: 'hitler' });
  expect(Buffer.from(sealed, 'base64url').toString('latin1')).not.toContain('hitler');
  expect(new Sealer('two').open(sealed)).toBeNull();
  expect(new Sealer(undefined).open(sealed)).toBeNull();
  const bytes = Buffer.from(sealed, 'base64url');
  for (let i = 0; i < bytes.length; i++) {
    const changed = Buffer.from(bytes);
    changed[i]! ^= 1;
    expect(sealer.open(changed.toString('base64url'))).toBeNull();
  }
  for (const junk of ['', 'x', null, 5, {}, 'A'.repeat(5000)]) expect(sealer.open(junk)).toBeNull();
});

test('video can be fetched in parts, which Safari needs', async () => {
  const distDir = await mkdtemp(join(tmpdir(), 'site-'));
  await writeFile(join(distDir, 'film.mp4'), '0123456789');
  await writeFile(join(distDir, 'empty.txt'), '');
  const app = createApp({ distDir });
  app.server.listen(0);
  await once(app.server, 'listening');
  const base = `http://localhost:${(app.server.address() as AddressInfo).port}`;
  const get = async (range?: string, name = 'film.mp4') => {
    const res = await fetch(`${base}/${name}`, { headers: range ? { range } : {} });
    return [res.status, await res.text(), res.headers.get('content-range')];
  };

  expect(await get()).toEqual([200, '0123456789', null]);
  expect(await get('bytes=0-1')).toEqual([206, '01', 'bytes 0-1/10']);
  expect(await get('bytes=4-')).toEqual([206, '456789', 'bytes 4-9/10']);
  expect(await get('bytes=-3')).toEqual([206, '789', 'bytes 7-9/10']);
  expect(await get('bytes=8-99')).toEqual([206, '89', 'bytes 8-9/10']);
  expect(await get('bytes=10-')).toEqual([416, '', 'bytes */10']);
  expect(await get('bytes=-0')).toEqual([416, '', 'bytes */10']);
  for (const odd of ['bytes=5-2', 'bytes=0-1,4-5', 'bytes=-', 'lines=0-1']) {
    expect(await get(odd)).toEqual([200, '0123456789', null]);
  }
  expect(await get(undefined, 'empty.txt')).toEqual([200, '', null]);
  app.close();
});

test('search engines find the public pages, and never a room', async () => {
  const distDir = await mkdtemp(join(tmpdir(), 'site-'));
  for (const name of ['index', 'how-to-play', 'privacy']) {
    await writeFile(join(distDir, `${name}.html`), name);
  }
  const start = async (options: Partial<AppOptions>) => {
    const app = createApp({ distDir, siteUrl: 'https://game.example', ...options });
    app.server.listen(0);
    await once(app.server, 'listening');
    const base = `http://localhost:${(app.server.address() as AddressInfo).port}`;
    return { app, get: (path: string) => fetch(base + path, { redirect: 'manual' }) };
  };

  const { app, get } = await start({});
  const guide = await get('/how-to-play');
  expect(await guide.text()).toBe('how-to-play');
  expect(guide.headers.get('link')).toBe('<https://game.example/how-to-play>; rel="canonical"');
  expect(guide.headers.get('x-robots-tag')).toBeNull();
  const room = await get('/room/BCDFG');
  expect(await room.text()).toBe('index');
  expect(room.headers.get('x-robots-tag')).toBe('noindex');
  expect(await (await get('/robots.txt')).text()).toContain('https://game.example/sitemap.xml');
  const sitemap = await (await get('/sitemap.xml')).text();
  expect(sitemap).toContain('<loc>https://game.example/privacy</loc>');
  expect(sitemap).not.toContain('room');
  app.close();

  const moved = await start({ redirectToSite: true });
  const old = await moved.get('//evil.example/room/BCDFG?a=1');
  expect(old.status).toBe(301);
  expect(old.headers.get('location')).toBe('https://game.example//evil.example/room/BCDFG?a=1');
  expect((await moved.get('/healthz')).status).toBe(200);
  moved.app.close();
});

test('a damaged list of friends is skipped, and a wrapped one still works', async () => {
  const file = join(await mkdtemp(join(tmpdir(), 'friends-')), 'list.txt');
  expect(readFriends(file)).toEqual([]);
  await writeFile(file, '[{"name":"Ada","picture":"AA\nBB"}]\n');
  expect(readFriends(file)).toEqual([{ name: 'Ada', picture: 'AABB' }]);
  for (const bad of ['', '{}', '[{"name":"Ada"}]', '[{"name":"Ada","picture":"\\"><b>"}]', '[{"name":"Ada","pic']) {
    await writeFile(file, bad);
    expect(readFriends(file)).toEqual([]);
  }
});

test('link previews get the whole address of their picture', async () => {
  const distDir = await mkdtemp(join(tmpdir(), 'site-'));
  await writeFile(join(distDir, 'index.html'), '<meta property="og:image" content="/preview.png">');
  const app = createApp({ distDir, siteUrl: 'https://game.example' });
  app.server.listen(0);
  await once(app.server, 'listening');
  const base = `http://localhost:${(app.server.address() as AddressInfo).port}`;
  const room = await fetch(`${base}/room/BCDFG`);
  expect(await room.text()).toContain('content="https://game.example/preview.png"');
  expect(room.headers.get('x-weasels')).toBe('1');
  const head = await fetch(base, { method: 'HEAD' });
  expect([head.status, await head.text()]).toEqual([200, '']);
  app.close();
});
