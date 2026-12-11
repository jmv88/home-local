// Service worker: push notifications, and a small offline page. The app itself is not cached (it needs live
// data); when the internet (Cloudflare) is down, opening the app shows the offline page with the link to
// the same app on the home network.
const OFF = 'home-offline-1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(OFF).then(c => c.addAll(['/offline.html', '/offline.js', '/style.css', '/house.svg'])).catch(() => {})); });
self.addEventListener('activate', e => e.waitUntil(Promise.all([self.clients.claim(), caches.keys().then(ks => Promise.all(ks.filter(k => k !== OFF).map(k => caches.delete(k))))])));
const offline = () => caches.match('/offline.html').then(r => r || Response.error());
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.mode === 'navigate') return e.respondWith(fetch(q).then(r => (r.status === 502 || r.status === 504 || (r.status >= 520 && r.status <= 530)) ? offline() : r).catch(offline));
  const u = new URL(q.url);
  if (u.origin === location.origin && ['/offline.js', '/style.css', '/house.svg'].includes(u.pathname)) e.respondWith(fetch(q).catch(() => caches.match(u.pathname)));
});
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Home', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Home', { body: d.body || '', tag: d.tag, renotify: !!d.tag, icon: '/house-192.png', badge: '/house-192.png', data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => { for (const c of list) if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } return self.clients.openWindow(url); }));
});
