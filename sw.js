const APP_SHELL_VERSION = 'v13';
const CACHE_NAME = 'travel-compass-shell-' + APP_SHELL_VERSION;
const GUIDE_IMG_CACHE = 'travel-compass-guide-img-v1';
const NETWORK_TIMEOUT_MS = 3000;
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
.then((keys) => Promise.all(
keys
.filter((k) => k !== CACHE_NAME && k !== GUIDE_IMG_CACHE)
.map((k) => caches.delete(k))
))
.then(() => self.clients.claim())
.then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
.then((clients) => {
clients.forEach((client) => {
try {
client.postMessage({ type: 'TC_SW_UPDATED', version: APP_SHELL_VERSION });
} catch (e) {}
});
})
);
});
function networkFirstWithTimeout(req, isHtml) {
const ctrl = new AbortController();
const timer = setTimeout(() => ctrl.abort(), NETWORK_TIMEOUT_MS);
const netReq = new Request(req, { cache: 'no-cache' });
return fetch(netReq, { signal: ctrl.signal })
.then((res) => {
clearTimeout(timer);
if (res && res.status === 200) {
const copy = res.clone();
caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
return res;
}
if (res) return res;
throw new Error('empty_response');
})
.catch(() => {
clearTimeout(timer);
return caches.match(req)
.then((exact) => exact || caches.match(req, { ignoreSearch: true }))
.then((hit) => hit || (isHtml ? caches.match('./index.html') : undefined));
});
}
self.addEventListener('fetch', (event) => {
const req = event.request;
if (!req || req.method !== 'GET') return;
const url = new URL(req.url);
if (url.origin !== self.location.origin) return;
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
const isHtml = req.mode === 'navigate' || url.pathname.endsWith('.html') || url.pathname.endsWith('/');
const isManifest = url.pathname.endsWith('/manifest.webmanifest') || url.pathname === '/manifest.webmanifest';
const isCoreAsset = /\/core\/[^/]+\.(?:js|css)$/i.test(url.pathname);
if (isHtml || isManifest || isCoreAsset) {
event.respondWith(networkFirstWithTimeout(req, isHtml));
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
