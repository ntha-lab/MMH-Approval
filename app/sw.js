// Lưu sẵn giao diện để app mở nhanh / dùng khi mất mạng; luôn hỏi lại máy chủ bản mới (không dùng bản cũ trong bộ nhớ trình duyệt).
const CACHE = 'mmh-approval-v37';
const SHELL = ['./', './index.html', './config.js?v=37', './data.js?v=37', './team.js?v=37', './charts.js?v=37', './budget.js?v=37', './pl.js?v=37', './logo.png', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // API: không cache
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.match(e.request)));
});
// Bấm vào thông báo → mở (hoặc chuyển tới) app
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
