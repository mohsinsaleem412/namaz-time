/* اوقاتِ نماز service worker: caches the app shell so it opens offline.
   Prayer times themselves are cached by app.js in localStorage with their
   date and place, and are labelled as last-saved when shown offline.
   v16: code, styles and fonts are network-first so an update (e.g. a new
   font) reaches phones immediately instead of a stale cached copy being
   served forever; images/icons stay cache-first. Query strings (?v=22)
   are ignored when matching the cache so offline still works. */
const CACHE = 'namaz-time-v22';
const SHELL = [
  './', './index.html', './styles.css?v=22', './app.js?v=22', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-192.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './fonts/pdms-kalam.woff2',
  './fonts/pdms-saleem-quranfont.woff2?v=22',
  './fonts/pdms-saleem-quranfont.ttf?v=22',
  './images/mosque-header.webp',
  './images/wallpaper-emerald.webp?v=22', './images/wallpaper-sunset.webp?v=22',
  './images/wallpaper-blue.webp?v=22', './images/wallpaper-purple.webp?v=22'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;
  if (url.origin !== self.location.origin) return; // AlAdhan: always network, never stale here
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('./index.html', { ignoreSearch: true })));
    return;
  }
  const networkFirst = /\.(?:css|js|woff2|ttf|html|webmanifest)$/.test(url.pathname);
  if (networkFirst) {
    event.respondWith(
      fetch(event.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(event.request, copy));
        return res;
      }).catch(() => caches.match(event.request, { ignoreSearch: true }))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(hit => hit || fetch(event.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(event.request, copy));
      return res;
    }))
  );
});
