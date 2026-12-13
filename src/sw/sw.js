/**
 * GPCountdown service worker (template). The build fills in VERSION and SHELL_FILES
 * (vite.config.ts > serviceWorker) and writes the result to dist/sw.js.
 *
 * It keeps only the app's own files (the "shell": the page and its built JS/CSS) so the app
 * opens without a connection. It never stores race data: requests to Jolpica, OpenF1, /api/,
 * /content/ and analytics go straight to the network, exactly as without a service worker.
 * Offline, the page shows its own saved calendar, labelled "Offline · last updated …".
 */
const VERSION = 'dev';
const SHELL_FILES = [];

const CACHE = `gp-shell-${VERSION}`;
// The app's pages. A page is kept by its address so it can open offline.
const PAGES = ['/', '/store', '/lights-out', '/privacy'];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL_FILES))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('gp-shell-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Other sites (race data, fonts) and anything not listed below: the network, untouched
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    if (PAGES.includes(url.pathname)) event.respondWith(page(request, url.pathname));
    return;
  }
  // Built files have the content's fingerprint in their name, so a kept copy is always right
  if (url.pathname.startsWith('/assets/') && SHELL_FILES.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname).then(kept => kept || fetch(request)));
  }
});

/** Network first, so a page is never older than the site; the kept copy only when offline. */
async function page(request, path) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected) await cache.put(path, response.clone());
    return response;
  } catch (err) {
    const kept = (await cache.match(path)) || (await cache.match('/'));
    if (kept) return kept;
    throw err;
  }
}
