// R28：整批版本化 Service Worker（禁止無條件 skipWaiting、嚴格不跨版混讀、只清理本專案命名快取）
const CACHE_PREFIX = 'mabi-guide-v-';
const APP_VERSION = '20261230-10';
const CACHE_NAME = CACHE_PREFIX + APP_VERSION;

const VERSIONED_ASSETS = [
  'styles.css',
  'runes.js',
  'data/runes-s0.js',
  'data/class-guides.js',
  'data/class-builds.js',
  'modules/class-builds.js',
  'data/s1-systems.js',
  'data/dungeons.js',
  'data/schedule.js',
  'data/tools-catalog.js',
  'data/barter.js',
  'data/roadmap.js',
  'modules/armor-stats.js',
  'modules/rune-reserve.js',
  'modules/local-builds.js',
  'modules/build-checker.js',
  'modules/rune-center.js',
  'modules/growth-tools.js',
  'modules/class-guide.js',
  'modules/dungeon-guide.js',
  'modules/barter-finder.js',
  'modules/calculators.js',
  'modules/roadmap-view.js',
  'modules/timer-board.js',
  'modules/site-search.js',
  'modules/toolbox.js'
].map(p => `./${p}?v=${APP_VERSION}`);

const REQUIRED_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  `./favicon.svg?v=${APP_VERSION}`,
  `./assets/nekomata-a5-icon.png?v=${APP_VERSION}`,
  `./assets/nekomata-stretch.png?v=${APP_VERSION}`,
  './assets/pwa-icon-192.png',
  './assets/pwa-icon-512.png',
  ...VERSIONED_ASSETS
];

async function fillCache() {
    const cache = await caches.open(CACHE_NAME);
    const wasEmpty = !(await cache.keys()).length;
    try {
      for (const asset of REQUIRED_ASSETS) {
        const res = await fetch(new Request(asset, { cache: 'reload' }));
        if (!res.ok || res.status !== 200) {
          throw new Error(`Precache failed (${res.status}): ${asset}`);
        }
        // Pages 發布時首頁與 worker 可能在不同時間生效。
        if (asset === './' || asset === './index.html') {
          const html = await res.clone().text();
          if (!html.includes(`const APP_VERSION = '${APP_VERSION}'`) ||
              !VERSIONED_ASSETS.every(url => html.includes('"' + url.slice(2) + '"'))) {
            throw new Error('Precache HTML version mismatch');
          }
        }
        // 上游可能以 HTTP 200 回傳維護頁，不能讓它取代離線資源。
        const mime = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (asset !== './' && asset !== './index.html' &&
            (mime === 'text/html' || mime === 'application/xhtml+xml')) {
          throw new Error('Precache unexpected HTML: ' + asset);
        }
        if (/\.css\?/.test(asset) && mime !== 'text/css') {
          throw new Error('Precache stylesheet type mismatch');
        }
        if (/\.js\?/.test(asset) && !/javascript|ecmascript/i.test(mime)) {
          throw new Error('Precache script type mismatch');
        }
        await cache.put(asset, res);
      }
    } catch (err) {
      if (wasEmpty) await caches.delete(CACHE_NAME);
      throw err;
    }
}

self.addEventListener('install', event => {
  event.waitUntil(fillCache());
});

let repairing = null;
self.addEventListener('message', event => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'APPLY_UPDATE') {
    self.skipWaiting();
  } else if (data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.waitUntil((async () => {
      let complete = null;
      try {
        const readKeys = async () => (await caches.open(CACHE_NAME)).keys();
        let keys = await readKeys();
        // 只在同版網頁連線且整批消失時恢復，多分頁共用一次下載。
        if (data.repairEmpty === APP_VERSION && (!keys.length || repairing)) {
          repairing ??= fillCache().finally(() => { repairing = null; });
          await repairing.catch(() => {});
          keys = await readKeys();
        }
        const urls = new Set(keys.map(req => req.url));
        complete = REQUIRED_ASSETS.every(path => urls.has(new URL(path, self.location.href).href));
      } catch (_) { /* 無法檢查時保留未知狀態 */ }
      event.ports[0].postMessage({ version: APP_VERSION, cacheName: CACHE_NAME, complete });
    })());
  }
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const scopePath = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(scopePath)) return;

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = (await cache.match('./index.html')) || (await cache.match('./'));
      if (cached) return cached;
      return fetch(req);
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(req);
    if (cached) return cached;
    return fetch(req);
  })());
});
