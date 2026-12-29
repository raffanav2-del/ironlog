/* Service worker: rende l'app completamente utilizzabile offline.
   Aumenta VERSION a ogni aggiornamento dei file per far scaricare la nuova versione. */
const VERSION = 'ironlog-v1';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/native.js', './js/util.js', './js/help.js', './js/guide.js', './js/anim.js', './js/anim-ex.js', './js/store.js', './js/calc.js', './js/foods.js', './js/nutrition.js', './js/charts.js',
  './js/views/profile.js', './js/views/workout.js', './js/views/nutrition.js', './js/views/progress.js', './js/views/home.js', './js/app.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

/* Stale-while-revalidate: risponde subito dalla cache e aggiorna in background.
   Le schede pubblicate nel repository (schede/) invece vanno prima in rete, per avere sempre l'ultima versione. */
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/schede/')) {
    e.respondWith(caches.open(VERSION).then((cache) => fetch(e.request)
      .then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; })
      .catch(async () => (await cache.match(e.request, { ignoreSearch: true })) || new Response('{}', { status: 404 }))));
    return;
  }
  e.respondWith(caches.open(VERSION).then(async (cache) => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((res) => { if (res && res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => null);
    return cached || (await net) || cache.match('./index.html');
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((list) => (list[0] ? list[0].focus() : self.clients.openWindow('./index.html#workout/live'))));
});
