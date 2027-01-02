// Keeps the last copy of the start page, so returning players see it at once while the free
// hosting wakes up. The page then connects by itself. Nothing else is stored.
const CACHE = 'shell';
const PATIENCE_MS = 3000;
const SCREENS = /^\/($|nye\/?$|room\/)/i;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  if (request.mode === 'navigate' && SCREENS.test(url.pathname)) {
    event.respondWith(openScreen(event));
  } else if (url.pathname.startsWith('/assets/') && !request.headers.has('range')) {
    event.respondWith(
      caches.match(request, { cacheName: CACHE }).then((kept) => kept ?? fetchAsset(event)),
    );
  }
});

/** Ours has a header that the host's own "starting up" page lacks. */
const isOurs = (response) => response?.ok && response.headers.has('X-Weasels');

async function openScreen(event) {
  const fresh = fetch(event.request);
  event.waitUntil(fresh.then(keep).catch(() => {}));
  const kept = await caches.match('/', { cacheName: CACHE });
  if (!kept) return fresh;
  const late = new Promise((resolve) => setTimeout(resolve, PATIENCE_MS));
  const response = await Promise.race([fresh, late]).catch(() => null);
  return isOurs(response) || response?.type === 'opaqueredirect' ? response : kept;
}

/** Save the page with the files it names, and drop the files of older versions. */
async function keep(response) {
  if (!isOurs(response)) return;
  const copy = response.clone();
  const html = await copy.clone().text();
  const old = await caches.match('/', { cacheName: CACHE });
  if (old && (await old.text()) === html) return;
  const files = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
  // Fetched first, so a failure leaves the old copy as it was.
  const responses = await Promise.all(files.map((file) => fetch(file)));
  if (responses.some((r) => !r.ok)) return;
  await caches.delete(CACHE);
  const cache = await caches.open(CACHE);
  await Promise.all(files.map((file, i) => cache.put(file, responses[i])));
  await cache.put('/', copy);
}

/** Fonts, languages and other files that the page asks for later. Videos stay out. */
async function fetchAsset(event) {
  const response = await fetch(event.request);
  if (response.ok && !/\.(mp4|webp)$/.test(new URL(event.request.url).pathname)) {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then((cache) => cache.put(event.request, copy)));
  }
  return response;
}
