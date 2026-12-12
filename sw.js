// 오프라인용 캐시. 파일을 추가하면 FILES 목록에도 넣고 C 버전을 올린다
const C = 'receipts-v12';
const FILES = ['./', 'index.html', 'css/style.css', 'js/app.js', 'js/store.js', 'js/util.js', 'js/engine.js', 'js/ui.js',
  'js/modules/reading.js', 'js/modules/shopping.js', 'js/modules/ledger.js', 'js/modules/settings.js', 'manifest.webmanifest', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
// 항상 새 버전을 먼저 받고, 네트워크가 없을 때만 캐시 사용
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
