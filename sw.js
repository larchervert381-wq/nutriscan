/* Service worker : l'application fonctionne hors ligne (sauf la base produits en ligne). */
const VERSION = 'nutriscan-v1';
const SHELL = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/foods.js', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== 'nutriscan-libs').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Fichiers de l'app : réseau d'abord, cache en secours
  if (url.origin === location.origin) {
    e.respondWith(fetch(e.request).then((r) => {
      const copy = r.clone();
      caches.open(VERSION).then((c) => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
    return;
  }
  // Bibliothèques et modèle IA (versions figées) : cache d'abord
  if (/cdn\.jsdelivr\.net|tfhub\.dev|kaggle|storage\.googleapis\.com/.test(url.host)) {
    e.respondWith(caches.open('nutriscan-libs').then((c) => c.match(e.request).then((hit) => hit || fetch(e.request).then((r) => {
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }))));
  }
});
