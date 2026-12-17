const CACHE = 'chess-king-v2';
const ASSETS = [
  './',
  './index.html',
  './css/global.css',
  './css/menus.css',
  './css/board.css',
  './js/sound.js',
  './js/pieces-svg.js',
  './js/timer.js',
  './js/ui-board.js',
  './js/mode-ai.js',
  './js/mode-local.js',
  './js/mode-online.js',
  './js/chess-engine.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
});

self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request).then(res => res || fetch(e.request)));
});