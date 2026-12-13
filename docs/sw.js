// The service worker of the 2C Driver and 2C Board pages (made by docs/make_pages.py): it keeps the two pages, their manifests and the icons,
// so that the apps can be installed and open at once. The apps themselves always load from Apps Script, never from here.
var CACHE = "2c-pages-29250f486a";
var FILES = ["./", "./driver/", "./board/", "./driver/manifest.webmanifest", "./board/manifest.webmanifest",
  "./icons/2c-driver-192.png", "./icons/2c-driver-512.png", "./icons/2c-board-192.png", "./icons/2c-board-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
    .then(function () { return self.clients.claim(); }));
});
// this site's own files: the newest from the network, the kept copy without signal; anything else (Apps Script) is not touched
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, copy); }); }
    return res;
  }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match(r.mode === "navigate" ? (/\/board\//.test(r.url) ? "./board/" : "./driver/") : r); }); }));
});
