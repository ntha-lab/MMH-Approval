// Lưu sẵn giao diện để app mở ngay / dùng khi mất mạng.
const CACHE = 'mmh-approval-v38';
const SHELL = ['./', './index.html', './config.js?v=38', './data.js?v=38', './team.js?v=38', './charts.js?v=38', './budget.js?v=38', './pl.js?v=38', './logo.png', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Mở nhanh: trả ngay bản đã lưu trên máy, đồng thời tải bản mới về để lần sau dùng (stale-while-revalidate).
// Bản app mới luôn đến qua sw.js (đổi tên CACHE mỗi lần phát hành) → cài lại toàn bộ giao diện → trang tự tải lại 1 lần.
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // API: không cache
  const nav = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: nav }).then(hit => {
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r && r.ok) c.put(nav ? './' : e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => c.match('./'));
  })));
});
// Bấm vào thông báo → mở (hoặc chuyển tới) app
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
