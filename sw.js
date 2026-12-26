/* À l'oreille, hors connexion.
   Avec internet, la dernière version en ligne est toujours prise ; sans internet, la copie gardée ici. */
const CACHE = 'a-l-oreille-2';
const FILES = ['./', 'index.html', 'app.js', 'core.js', 'songs.js', 'manifest.json', 'assets/dela.woff2', 'assets/figtree.woff2', 'assets/hand.woff2', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-180.png',
  ...[36, 42, 48, 54, 60, 66, 72, 78, 84, 90].map(m => `assets/p${m}.mp3`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (u.pathname.includes('/assets/')) { e.respondWith(caches.match(r, { ignoreSearch: true }).then(h => h || fetch(r))); return; }
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(x => { if (x.ok) { const c = x.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return x; }).catch(() => caches.match(r, { ignoreSearch: true }).then(h => h || caches.match('index.html'))));
});
