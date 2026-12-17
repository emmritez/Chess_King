const CACHE = 'chess-king-emmritez-v6';
const ASSETS = [
  './',
  './index.html',
  './logo.svg',
  './manifest.json',
  './css/global.css',
  './css/menus.css',
  './css/board.css',
  './js/sound.js',
  './js/pieces-svg.js',
  './js/timer.js',
  './js/themes.js',
  './js/history.js',
  './js/captured.js',
  './js/promotion.js',
  './js/hint.js',
  './js/chat.js',
  './js/puzzles.js',
  './js/stats.js',
  './js/profile-lang.js',
  './js/pwa-install.js',
  './js/ui-board.js',
  './js/mode-ai.js',
  './js/mode-local.js',
  './js/mode-online.js',
  './js/chess-engine.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request).then(res => res || fetch(e.request))
  );
});
