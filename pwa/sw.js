/* A complete release is cached before activation. Updates wait for the owner. */
const REVISION = '__REVISION__';
const BASE = new URL('./', self.location.href);
const PREFIX = 'catgamer-pwa:' + BASE.href + ':';
const CACHE = PREFIX + REVISION;
const ASSETS = __ASSETS__.map(path => new URL(path, BASE).href);
const INDEX = new URL('index.html', BASE).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    try {
      await Promise.all(ASSETS.map(async url => {
        // Static hosts redirect /index.html to /. Fetch the canonical app URL
        // while retaining the index cache key and strict redirect checks.
        const response = await fetch(new Request(url === INDEX ? BASE.href : url, { cache: 'reload', credentials: 'same-origin', redirect: 'error' }));
        if (!response.ok || response.type === 'opaque') throw new Error('Incomplete offline release');
        // Do not mistake an authentication or error page for the actual game.
        if (url === INDEX && !(await response.clone().text()).includes('data-catgamer-pwa="' + REVISION + '"')) throw new Error('Unexpected game document');
        if (url.endsWith('.png')) {
          const bytes = new Uint8Array(await response.clone().arrayBuffer());
          if (![137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => bytes[index] === value)) throw new Error('Unexpected icon response');
        }
        if (url.endsWith('version.json') && (await response.clone().json()).revision !== REVISION) throw new Error('Mixed release files');
        if (url.endsWith('.webmanifest')) {
          const manifest = await response.clone().json();
          if (manifest.start_url !== './' || manifest.display !== 'standalone') throw new Error('Unexpected manifest response');
        }
        await cache.put(url, response);
      }));
    } catch (error) {
      await caches.delete(CACHE);
      throw error;
    }
    // No skipWaiting here: a running game must never force an update.
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== BASE.origin) return;
  url.search = ''; url.hash = '';
  const key = url.href === BASE.href ? INDEX : url.href;
  if (!ASSETS.includes(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return await cache.match(key) || fetch(request);
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
  } else if (event.data?.type === 'CACHE_STATUS' && event.ports?.[0]) {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      const complete = (await Promise.all(ASSETS.map(url => cache.match(url)))).every(Boolean);
      event.ports[0].postMessage({ type: 'CACHE_STATUS', revision: REVISION, complete });
    })());
  }
});
