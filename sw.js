// Garde l'appli dans le téléphone : elle s'ouvre tout de suite, même sans réseau (salle en sous-sol).
const CACHE = 'carnet-20261222094319';
const SHELL = ['./', './archivo.woff2', './manifest.webmanifest', './icons/icon-192-onde.png', './icons/apple-touch-icon-onde.png'];
const fresh = (u) => new Request(u, { cache: 'reload' });
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map(fresh)).then(() => c.add(fresh('./classique.html')).catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url); const own = url.origin === location.origin; if (!own && !/fonts\.(gstatic|googleapis)\.com$/.test(url.host)) return;
  // Chaque page garde sa propre place en cache ; index.html et « ./ » sont la même.
  const key = req.mode === 'navigate' ? url.origin + url.pathname.replace(/index\.html$/, '') : req;
  // Toujours dans la copie de cette version-ci : l'ancienne peut encore exister quelques instants.
  e.respondWith(caches.open(CACHE).then((c) => c.match(key)).then((hit) => hit || fetch(req).then((r) => { if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(key, copy)); } return r; })));
});
