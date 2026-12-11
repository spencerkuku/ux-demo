/* 讓原型離線也能開：安裝時把頁面和它用到的檔案存起來。
   換版時改 CACHE 的名字，舊快取會在啟用時清掉。 */
const CACHE = 'wg-demo-v4';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const res = await fetch('./index.html', { cache: 'no-cache' });
    const html = await res.clone().text();
    // build 後的 JS/CSS 檔名帶雜湊，從 index.html 讀出來一起快取
    const assets = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)]
      .map((m) => m[1])
      .filter((u) => !/^(https?:)?\/\//.test(u));
    await cache.put('./index.html', res);
    await cache.addAll(['./', ...new Set(assets)]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  // 頁面：有網路就拿最新的，沒網路用快取
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        (await caches.open(CACHE)).put('./index.html', res.clone());
        return res;
      } catch (e) {
        return (await caches.match('./index.html', { ignoreVary: true })) || Response.error();
      }
    })());
    return;
  }

  // 其他檔案：先用快取，沒有才上網抓並存起來
  event.respondWith((async () => {
    // ignoreVary：有些主機回 Vary: Origin，模組 script 的請求會因此對不上快取
    const hit = await caches.match(req, { ignoreVary: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
    return res;
  })());
});
