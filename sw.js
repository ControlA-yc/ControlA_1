const CACHE = 'yeonam-campus-life-1.0.3';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './css/base.css', './css/mobile.css', './css/desktop.css',
  './js/data/school.js', './js/data/academic.js', './js/pages/calendar.js', './js/core.js', './js/model.js', './js/ui.js',
  './js/pages/memos.js', './js/pages/memos-view.js', './js/pages/timetable.js', './js/pages/notices.js',
  './js/pages/meal.js', './js/pages/home.js', './js/sync.js', './js/pages/settings.js', './js/app.js',
  './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/w' || url.pathname.startsWith('/w/') || url.pathname.startsWith('/api/')) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok){
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? './index.html' : req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req.mode === 'navigate' ? './index.html' : req).then((r) => r || caches.match('./')))
  );
});

self.addEventListener('push', (event) => {
  let data = {};
  try{ data = event.data ? event.data.json() : {}; }catch(e){ data = { body: event.data && event.data.text() }; }
  event.waitUntil(self.registration.showNotification(data.title || '새 학교 공지', {
    body: data.body || '',
    icon: './icons/icon-192.png',
    badge: './icons/icon-192.png',
    tag: data.tag || ('ycl-' + (data.articleNo || Date.now())),
    data: { url: data.url || './#notices' }
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list){ if ('focus' in c) return c.focus(); }
    return clients.openWindow(target);
  }));
});
