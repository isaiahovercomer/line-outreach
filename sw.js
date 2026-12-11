// 安裝到手機桌面用的 Service Worker。
// 網頁本身：直接用上次存下來的（馬上打開，不用等網路），同時在背景抓最新版；有新版時通知頁面，跳出「有新版本」讓使用者點一下更新。
// 圖示、程式庫：直接用存下來的（很快），同時在背景更新。
const CACHE = 'outreach-v1.37.0';
const ASSETS = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/icon.svg', './img/logo.svg', './lib/modern-screenshot.js', './lib/qrcode-generator.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); // 繞過瀏覽器暫存，裝的一定是最新版
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const save = (req, res) => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; };

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // LINE 登入、後端等外部請求不經過這裡
  const isPage = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  if (isPage) {
    const net = fetch(req, { cache: 'no-cache' }).then(res => {
      if (res && res.ok) {
        const a = res.clone(), b = res.clone(), body = res.clone().text();
        e.waitUntil(caches.open(CACHE).then(async c => {
          const old = await c.match('./');
          const [was, now] = await Promise.all([old ? old.text() : '', body]);
          await Promise.all([c.put('./', a), c.put('./index.html', b)]);
          if (was && was !== now) (await self.clients.matchAll({ type: 'window' })).forEach(w => w.postMessage({ type: 'page-updated' }));
        }).catch(() => {}));
      }
      return res;
    });
    e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || net).catch(() => net));
    e.waitUntil(net.then(() => {}, () => {}));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => save(req, res)).catch(() => hit);
    return hit || net;
  }));
});
