// The service worker of the 2C Driver, 2C Board, 2C Broker and 2C Shipper pages (made by docs/make_pages.py): it keeps the pages, their manifests and the icons,
// so that the apps can be installed and open at once, also without signal. The 2C Driver page keeps the driver app itself in the cache "2c-app" (update 84),
// which this worker leaves alone, as it does the caches of the other 2C pages on this address (yard/, security/, mymekaniko/, calculator/). Requests to Apps Script are not touched.
var CACHE = "2c-pages-57c5418d9f";
var FILES = ["./", "./driver/", "./board/", "./broker/", "./shipper/", "./checker/", "./rider/", "./login/", "./driver/manifest.webmanifest", "./board/manifest.webmanifest", "./broker/manifest.webmanifest", "./shipper/manifest.webmanifest", "./checker/manifest.webmanifest", "./rider/manifest.webmanifest", "./login/manifest.webmanifest",
  "./icons/2c-driver-192.png", "./icons/2c-driver-512.png", "./icons/2c-board-192.png", "./icons/2c-board-512.png", "./icons/2c-broker-192.png", "./icons/2c-broker-512.png",
  "./icons/2c-shipper-192.png", "./icons/2c-shipper-512.png", "./icons/2c-portal-192.png", "./icons/2c-portal-512.png", "./icons/2c-checker-192.png", "./icons/2c-checker-512.png", "./icons/2c-rider-192.png", "./icons/2c-rider-512.png"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf("2c-pages-") === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); })); })
    .then(function () { return self.clients.claim(); }));
});
// update 144: a notification from the portal, also with every page closed. An iPhone wants each one shown.
self.addEventListener("push", function (e) {
  var d = {}, app;
  try { d = e.data.json().data || {}; } catch (x) {}
  app = d.app === "board" ? "board" : "driver";
  e.waitUntil(self.registration.showNotification(d.t || "2C", { body: d.b || "", icon: "./icons/2c-" + app + "-192.png", tag: d.tag || undefined, renotify: !!d.tag, data: { app: app, go: d.go || "" } }));
});
self.addEventListener("notificationclick", function (e) {
  var d = e.notification.data || {}, dir = new URL(d.app + "/", self.registration.scope).href;
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    var c = cs.filter(function (x) { return x.url.indexOf(dir) === 0; })[0], fresh = function () { return self.clients.openWindow(dir + (d.go ? "?open=" + d.go : "")); };
    if (!c) return fresh();
    c.postMessage({ type: "2c-push-open", go: d.go });
    return c.focus().catch(function () {});
  }));
});
// this site's own files: the newest from the network, the kept copy without signal; anything else (Apps Script) is not touched
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(r, copy); }); }
    return res;
  }).catch(function () { return caches.match(r).then(function (m) { return m || caches.match(r.mode === "navigate" ? (/\/board\//.test(r.url) ? "./board/" : /\/broker\//.test(r.url) ? "./broker/" : /\/shipper\//.test(r.url) ? "./shipper/" : /\/checker\//.test(r.url) ? "./checker/" : /\/rider\//.test(r.url) ? "./rider/" : /\/login\//.test(r.url) ? "./login/" : "./driver/") : r); }); }));
});
