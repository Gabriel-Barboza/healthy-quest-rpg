const CACHE_NAME = 'healthyquest-v34-3groups-guild-widget';
const ASSETS = [
  './',
  './index.html',
  './bestiario.html',
  './widget.html',
  './widget-missions.html',
  './widget-royal.html',
  './widget-royal-group.html',
  './widget-workout.html',
  './widget-water.html',
  './styles.css',
  './extras.css',
  './src/boot.js',
  './src/icons.js',
  './src/group-royal.js',
  './src/widget-cloud.js',
  './src/audio.js',
  './manifest.webmanifest',
  './icon.svg',
  './src/data.js',
  './src/sprites.js',
  './src/storage.js',
  './src/notifications.js',
  './src/app.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).pathname.startsWith('/api/')) return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      if (clients.length > 0) return clients[0].focus();
      return self.clients.openWindow('./index.html');
    })
  );
});
