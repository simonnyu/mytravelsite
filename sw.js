/* Travel Compass Same-Origin Offline Shell Service Worker */
const CACHE_NAME = 'travel-compass-shell-v2';

const SHELL_ASSETS = [
  './',
  './index.html',
  './guide.html',
  './manifest.webmanifest',
  './core/travel-core.css',
  './core/crypto-vault.js',
  './core/tc-storage.js',
  './core/tc-i18n.js',
  './core/tc-views.js',
  './core/tc-sheet.js',
  './core/tc-ai-engine.js',
  './core/tc-places.js',
  './core/tc-settings.js',
  './core/tc-radar-dna.js',
  './core/tc-explore-ai.js',
  './core/tc-qr.js',
  './core/tc-companion.js',
  './core/tc-share-translate.js',
  './core/tc-share-card.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  const url = new URL(req.url);
  // 嚴格只處理同源靜態資源，所有外部 API（Gemini/OpenAI/Geoapify/TomTom/Google/氣象/匯率/Cloudflare）一律繞過
  if (url.origin !== self.location.origin) return;

  const isHtml = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
  if (isHtml) {
    // HTML 走 Network-First，確保線上推版後即時拿到最新 ?v= 版號，斷網才退回離線快取
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((m) => m || caches.match('./index.html')))
    );
    return;
  }

  // 同源 CSS / JS / manifest 走 Cache-First
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }));
    })
  );
});
