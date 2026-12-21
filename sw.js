const CACHE_NAME = 'travel-compass-shell-v12';
const GUIDE_IMG_CACHE = 'travel-compass-guide-img-v1';
const SHELL_ASSETS = [
'./',
'./index.html',
'./guide.html',
'./manifest.webmanifest',
'./core/travel-core.css',
'./core/tc-storage.js',
'./core/tc-i18n.js',
'./core/tc-prompts.js',
'./core/crypto-vault.js',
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
.then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== GUIDE_IMG_CACHE).map((k) => caches.delete(k))))
.then(() => self.clients.claim())
);
});
self.addEventListener('fetch', (event) => {
const req = event.request;
if (!req || req.method !== 'GET') return;
const url = new URL(req.url);
if (url.origin !== self.location.origin) return;
const isHtml = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
if (isHtml) {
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
const isGuideWebp = /\/assets\/guide\/[^/]+\.webp$/i.test(url.pathname);
if (isGuideWebp) {
event.respondWith(
caches.open(GUIDE_IMG_CACHE).then((cache) => cache.match(req).then((cached) => {
if (cached) return cached;
return fetch(req).then((res) => {
if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
return res;
}).catch(() => cached);
}))
);
return;
}
event.respondWith(
caches.match(req, { ignoreSearch: true }).then((cached) => {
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
