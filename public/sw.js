const CACHE_NAME = 'we-still-have-time-v2';
const ART = ['hero','girl','star','bow','heart','flower','plant','spiritual','service','scouts','youth','choir','lc','study','mobile','selfcare','family','fun'].map(n => `/art/${n}.webp`);
const EXTRA = ['/manifest.json', '/icons/icon-192.png', '/icons/apple-touch-icon.png', ...ART];

// Save the page plus every script, style and font it needs, so one visit is enough to open offline.
async function precache() {
  const cache = await caches.open(CACHE_NAME);
  const page = await fetch('/', { cache: 'reload' });
  if (!page.ok) throw new Error('Could not load the app shell');
  const html = await page.clone().text();
  await cache.put('/', page);
  const assets = new Set(html.match(/\/_next\/static\/[^"'\\\s)]+/g) || []);
  for (const url of [...assets].filter(u => u.endsWith('.css'))) {
    const css = await (await fetch(url)).text();
    for (const [, font] of css.matchAll(/url\(([^)]+\.woff2)\)/g)) {
      const path = new URL(font.replace(/["']/g, ''), new URL(url, self.location.origin)).pathname;
      if (/(latin|arabic)/.test(path)) assets.add(path);
    }
  }
  await cache.addAll([...assets, ...EXTRA]);
}

self.addEventListener('install', event => event.waitUntil(precache().then(() => self.skipWaiting())));
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put('/', copy)); }
      return response;
    }).catch(() => caches.match('/')));
    return;
  }
  event.respondWith(caches.match(request, { ignoreVary: true }).then(cached => cached || fetch(request).then(response => {
    if (response.ok) { const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(request, copy)); }
    return response;
  })));
});
