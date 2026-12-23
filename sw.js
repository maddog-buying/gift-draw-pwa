// 修改檔案後請把版本號加一，使用者才會拿到新版
const PREFIX = 'gift-draw-';
const CACHE = PREFIX + 'v2';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // 網路優先，拿到最新版；離線或超過 4 秒才用快取
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => {
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    });
    const wait = new Promise(r => setTimeout(r, 4000));
    try {
      const r = await Promise.race([net, wait]);
      if (r) return r;
    } catch {}
    return (await cache.match(e.request, { ignoreSearch: true })) || net;
  })());
});
