// Minimal service worker so the landing page can be installed as an app.
// It caches only the landing page and its icons; the calculator itself always loads live from Google.
var CACHE = '2c-calculator-shell-v7';
var FILES = ['./', './index.html', './manifest.json', './assets/favicon-192.png', './assets/icon-512.png', './assets/icon-512-maskable.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('2c-calculator-shell-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));   // only its own: the other 2C pages on this address keep theirs
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () { return caches.match(e.request); }));
});
