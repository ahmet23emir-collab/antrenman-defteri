/* Antrenman Defteri service worker.
   Uygulama dosyaları önbellekte; internet yokken önbellekten açılır.
   index.html "önce ağ" ile gelir, böylece yeni sürüm internet varken hemen alınır.
   Yeni sürüm yayınlarken VERSION'ı artır. */
var VERSION = 'v21a';
var CACHE = 'antrenman-' + VERSION;
var CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'fonts/familjen-grotesk-latin-wght-normal.woff2',
  'fonts/familjen-grotesk-latin-ext-wght-normal.woff2',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  var url = new URL(req.url);
  // Hesap ve eşitleme (Supabase): her zaman ağdan, hiç önbelleğe alınmaz.
  if (/\.supabase\.co$/.test(url.hostname) || /^\/(auth|rest)\/v1\//.test(url.pathname)) { return; }
  if (req.method !== 'GET') { return; }

  if (url.origin !== self.location.origin) { return; }

  // Sayfa: önce ağ, olmazsa önbellek.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put('index.html', copy); });
      return res;
    }).catch(function () {
      return caches.match('index.html').then(function (r) { return r || caches.match('./'); });
    }));
    return;
  }

  // Diğer dosyalar: önce önbellek.
  e.respondWith(caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    });
  }));
});
