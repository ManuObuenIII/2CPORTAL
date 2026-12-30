#!/usr/bin/env python3
# The installable apps 2C Driver and 2C Board on GitHub Pages (MANU, December 13: "it should be an installable app on phone, tablet and pc").
#   app.2ctechsystems.com/driver/  → 2C Driver      app.2ctechsystems.com/board/ → 2C Board
#   app.2ctechsystems.com/broker/  → 2C Broker (?page=track&as=broker), MANU December 14: "create also for broker's account"
#   app.2ctechsystems.com/shipper/ → 2C Shipper, for the clients (?page=track&as=shipper), MANU December 14: "add also for client, name it shipper"
#   app.2ctechsystems.com/checker/ → 2C Checker (?page=checker), update 85, MANU December 18: "add checker own portal"
#   app.2ctechsystems.com/rider/   → 2C Rider (?page=rider), update 99, MANU December 21: "the rider gives the driver the gatepass and budget before entering the port"
#   app.2ctechsystems.com/login/   → 2C Portal (?page=login), update 78, MANU December 15: "I want a unified log-in": one log-in for every account
#   app.2ctechsystems.com/         → goes on to driver/ (the first link that was given out)
# Each page is a web app (manifest + service worker) that a phone, a tablet or a computer can install, with its own name and icon.
# Inside, the app itself runs full screen from Apps Script (…/exec?pwa=1, in a frame that may use the GPS, the camera and the microphone).
# A bar offers "Install" where the browser can (Chrome, Edge), the steps on an iPhone or iPad, and Chrome when opened inside Viber or Facebook.
# Update 74: when the app inside sees a newer version on the server, it posts {type: "2c-reload"} to this page, which loads the app afresh.
# Update 78: an account that logs in on another app's page: the app inside posts {type: "2c-go", url} (url = the page of the account's app here, with
# ?go=<one-time code>), and this page goes there; a page opened with ?go= hands the code to the app inside, then takes it off the address bar.
# Update 84 (MANU, December 18: "make it functional even at offline"): the 2C Driver page keeps the driver app itself on the device. It fetches the
# app from Apps Script (…/exec?page=app&raw=1), keeps it (Cache Storage) and opens it from there in the frame, with or without signal; the app then
# calls the portal by doPost (OFFLINE_JS, a stand-in for google.script.run). A server that is older, has OFFLINE_APP = false, or refuses doPost:
# the page opens the app from Apps Script as before.
# On an Android phone ../apk.js asks to install the Android app (APK) instead: android/README.md.
# Written to docs/ and to the repository's main folder, so either Pages folder works. Run from anywhere: python3 docs/make_pages.py
# The pages of the other systems are kept by hand, not made here: yard/, security/, mymekaniko/ and calculator/ (with calculator/portal/) in the
# root folder, the one GitHub Pages publishes (the file CNAME is there). They came from the repositories 2CYARD, 2CSECURITY, MyMekaniko and
# 2CRateCalculator, so that every system opens under app.2ctechsystems.com. Each has its own small service worker for its own folder.
import hashlib, json, os, re, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, 'docs')
# The deployment MANU named as the current Apps Script link (December 13, 17:45 UTC).
APP_URL = 'https://script.google.com/macros/s/AKfycbz1PzF-R9BIilic3cYtahcOgwipKzuzn73ZuiDrGViKYK9RkvIle8tkayaYkJM2JWo/exec'
# The same portal on the 2C server on Google Cloud (folder server/). A page opened with ?server=new on its address runs the app from there (to try it),
# with ?server=old from Apps Script. At the switch: USE_NEW = True and run this file again; from then on every page opens the new server.
NEW_URL = 'https://portal.srv.2ctechsystems.com/exec'
USE_NEW = False
APPS = [
  dict(dir='driver', id='2c-driver', name='2C Driver', icon='2c-driver', color='#d93124', lang='tl',
       url=APP_URL + '?pwa=1', direct=APP_URL, desc='Ang app ng mga driver ng 2C Crystal Trucking.', offline=True,
       t=dict(going='Binubuksan ang 2C Driver…', updating='Binubuksan ang bagong version ng 2C Driver…', slow='Matagal bumukas. Tingnan ang internet, o buksan nang diretso:', offline='Walang internet. Subukan muli kapag may signal.',
              direct='Buksan nang diretso', install='I-install ang 2C Driver sa device na ito', installBtn='I-install',
              ios='Para i-install: pindutin ang Share (⬆︎) at piliin ang Add to Home Screen.', inapp='Mas maayos ang camera at GPS sa Chrome.', chrome='Buksan sa Chrome', close='Isara')),
  dict(dir='board', id='2c-board', name='2C Board', icon='2c-board', color='#111111', lang='en',
       url=APP_URL + '?page=board&pwa=1', direct=APP_URL + '?page=board', desc='The office board of 2C Crystal Trucking.',
       t=dict(going='Opening 2C Board…', updating='Opening the new version of 2C Board…', slow='Taking long. Check the internet, or open it directly:', offline='No internet. Try again when connected.',
              direct='Open directly', install='Install 2C Board on this device', installBtn='Install',
              ios='To install: tap Share (⬆︎), then Add to Home Screen.', inapp='Works better in Chrome.', chrome='Open in Chrome', close='Close')),
  dict(dir='broker', id='2c-broker', name='2C Broker', icon='2c-broker', color='#1e40af', lang='en',
       url=APP_URL + '?page=track&as=broker&pwa=1', direct=APP_URL + '?page=track&as=broker',
       desc='The portal of the brokers of 2C Crystal Trucking: containers, billing, CY charges and e-wallet.',
       t=dict(going='Opening 2C Broker…', updating='Opening the new version of 2C Broker…', slow='Taking long. Check the internet, or open it directly:', offline='No internet. Try again when connected.',
              direct='Open directly', install='Install 2C Broker on this device', installBtn='Install',
              ios='To install: tap Share (⬆︎), then Add to Home Screen.', inapp='Works better in Chrome.', chrome='Open in Chrome', close='Close')),
  dict(dir='shipper', id='2c-shipper', name='2C Shipper', icon='2c-shipper', color='#047857', lang='en',
       url=APP_URL + '?page=track&as=shipper&pwa=1', direct=APP_URL + '?page=track&as=shipper',
       desc='The portal of the shippers of 2C Crystal Trucking: where each container is.',
       t=dict(going='Opening 2C Shipper…', updating='Opening the new version of 2C Shipper…', slow='Taking long. Check the internet, or open it directly:', offline='No internet. Try again when connected.',
              direct='Open directly', install='Install 2C Shipper on this device', installBtn='Install',
              ios='To install: tap Share (⬆︎), then Add to Home Screen.', inapp='Works better in Chrome.', chrome='Open in Chrome', close='Close')),
  dict(dir='checker', id='2c-checker', name='2C Checker', icon='2c-checker', color='#c2410c', lang='en',
       url=APP_URL + '?page=checker&pwa=1', direct=APP_URL + '?page=checker', desc='The app of the CY checker of 2C Crystal Trucking: Incoming and Outgoing, Date in and Date out.',
       t=dict(going='Opening 2C Checker…', updating='Opening the new version of 2C Checker…', slow='Taking long. Check the internet, or open it directly:', offline='No internet. Try again when connected.',
              direct='Open directly', install='Install 2C Checker on this device', installBtn='Install',
              ios='To install: tap Share (⬆︎), then Add to Home Screen.', inapp='Works better in Chrome.', chrome='Open in Chrome', close='Close')),
  dict(dir='rider', id='2c-rider', name='2C Rider', icon='2c-rider', color='#0f766e', lang='en',
       url=APP_URL + '?page=rider&pwa=1', direct=APP_URL + '?page=rider', desc='The app of the rider of 2C Crystal Trucking: gate pass and budget to the driver before the port, and the gate-in.',
       t=dict(going='Opening 2C Rider…', updating='Opening the new version of 2C Rider…', slow='Taking long. Check the internet, or open it directly:', offline='No internet. Try again when connected.',
              direct='Open directly', install='Install 2C Rider on this device', installBtn='Install',
              ios='To install: tap Share (⬆︎), then Add to Home Screen.', inapp='Works better in Chrome.', chrome='Open in Chrome', close='Close')),
  dict(dir='login', id='2c-portal', name='2C Portal', icon='2c-portal', color='#7f1d1d', lang='en',
       url=APP_URL + '?page=login&pwa=1', direct=APP_URL + '?page=login', desc='One log-in for every account of 2C Crystal Trucking: drivers, office, brokers and shippers.',
       t=dict(going='Opening 2C Portal…', updating='Opening the new version of 2C Portal…', slow='Taking long. Check the internet, or open it directly:', offline='No internet. Try again when connected.',
              direct='Open directly', install='Install 2C Portal on this device', installBtn='Install',
              ios='To install: tap Share (⬆︎), then Add to Home Screen.', inapp='Works better in Chrome.', chrome='Open in Chrome', close='Close')),
]
PAGE = '''<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{name}</title>
<meta name="description" content="{desc}">
<meta name="theme-color" content="{color}">
<script src="../apk.js" data-app="{id}"></script>
<meta name="application-name" content="{name}">
<meta name="apple-mobile-web-app-title" content="{name}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="../icons/{icon}-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="../icons/{icon}-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="../icons/{icon}-180.png">
<style>
  html,body{{margin:0;height:100%;overflow:hidden;background:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}}
  #wrap{{position:fixed;inset:0;display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)}}
  #bar{{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:8px 10px 8px 14px;background:{color};color:#fff;font-size:14px;font-weight:600;line-height:1.3}}
  #bar[hidden],#splash[hidden],#direct[hidden]{{display:none}}
  #barText{{flex:1}}
  #bar .act{{background:#fff;color:{color};border:0;border-radius:999px;padding:8px 16px;font:inherit;font-weight:700;text-decoration:none;cursor:pointer;white-space:nowrap}}
  #barX{{background:transparent;border:0;color:#fff;font-size:18px;padding:4px 8px;cursor:pointer}}
  #app{{flex:1 1 auto;width:100%;border:0;display:block}}
  #splash{{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:#fff;z-index:5;transition:opacity .3s;text-align:center;padding:24px}}
  #splash img{{width:120px;height:120px;border-radius:26px;box-shadow:0 4px 16px rgba(0,0,0,.14)}}
  #splash b{{font-size:22px;color:#18181b}} #msg{{color:#52525b;font-size:15px;max-width:340px}}
  #direct{{background:{color};color:#fff;border-radius:12px;padding:12px 20px;font-weight:700;text-decoration:none}}
</style>
</head>
<body>
<div id="wrap">
  <div id="bar" role="region" aria-label="{name}" hidden><span id="barText"></span><span id="barAct"></span><button id="barX" type="button" aria-label="{close}">✕</button></div>
  <iframe id="app" title="{name}" src="{src}" allow="geolocation *; camera *; microphone *; clipboard-read *; clipboard-write *; fullscreen *; web-share *; screen-wake-lock *; autoplay *" allowfullscreen></iframe>
</div>
<div id="splash"><img src="../icons/{icon}-512.png" alt="" width="120" height="120"><b>{name}</b><span id="msg">{going}</span><a id="direct" href="{direct}" hidden>{directText}</a></div>
<script>
(function () {{
  var T = {texts}, ID = "{id}", ua = navigator.userAgent || "";
  var $ = function (id) {{ return document.getElementById(id); }};
  // the server of the app inside: Apps Script ("old") or the 2C server on Google Cloud ("new"). ?server=new or ?server=old on the address picks one, to try it
  var SRVS = {{ old: "{oldBase}", "new": "{newBase}" }}, pick = (location.search.match(/[?&]server=(new|old)(&|$)/) || [])[1] || "", SRV = pick || "{srv}";
  var BASE = SRVS[SRV], APP = BASE + "{q}", SUF = SRV === "new" ? "-new" : "", NEW_ORIGIN = SRV === "new" ? new URL(BASE).origin : "";
  if (pick && pick !== "{srv}") {{ $("direct").href = BASE + "{qDirect}"; /*PICK*/ }}
  // update 78: logged in on another app: the one-time code goes to the app inside, and off the address bar
  var go = (location.search.match(/[?&]go=([A-Za-z0-9]{{24,64}})(&|$)/) || [])[1];
  if (go) {{ var u0 = APP; $("app").src = u0 + (u0.indexOf("?") < 0 ? "?" : "&") + "go=" + go; try {{ history.replaceState(null, "", location.pathname + (pick ? "?server=" + pick : "") + location.hash); }} catch (x) {{}} }}
  var mm = function (q) {{ return !!(window.matchMedia && matchMedia(q).matches); }};
  var installed = mm("(display-mode: standalone)") || mm("(display-mode: window-controls-overlay)") || mm("(display-mode: minimal-ui)") || navigator.standalone === true;
  // the app inside: the splash goes once it has loaded; a way out when it does not
  var loaded = false;
/*MIC*/
/*OFFLINE*/
  $("app").addEventListener("load", function () {{ loaded = true; $("splash").style.opacity = "0"; setTimeout(function () {{ $("splash").hidden = true; }}, 320); }});
  setTimeout(function () {{ if (!loaded) {{ $("msg").textContent = navigator.onLine === false ? T.offline : T.slow; $("direct").hidden = false; }} }}, 15000);
  // update 74: a new version of the app was deployed while it was open. The app inside asks for a fresh copy ("2c-reload"); only Apps Script, or the 2C server when it is the one in use, may ask.
  window.addEventListener("message", function (e) {{
    var d = e.data, h = "";
    try {{ h = new URL(e.origin).hostname; }} catch (x) {{}}
    if (!d || !(h === "script.google.com" || h.slice(-22) === ".googleusercontent.com" || (NEW_ORIGIN && e.origin === NEW_ORIGIN) || (window.__offApp && e.origin === location.origin))) return;      // update 84: the app kept on the device runs on this site
    if (d.type === "2c-go") {{      // update 78: an account of another app: its page on this site, nowhere else
      var base = new URL("../", location.href).href, to = String(d.url || "");
      if (to.indexOf(base) === 0 && /^[a-z]+\\/\\?go=[A-Za-z0-9]{{24,64}}$/.test(to.slice(base.length))) location.href = to + (pick ? "&server=" + pick : "");
      return;
    }}
    if (d.type === "2c-mic") {{ if (window.__mic) window.__mic(e, d); return; }}      // update 107: the radio
    if (d.type === "2c-push") {{ if (window.__push) window.__push(e, d); return; }}      // update 144: notifications
    if (d.type !== "2c-reload") return;
    if (window.__offApp && window.__offApp.reload()) return;      // update 84: the newest copy of the app kept on the device
    var u = APP;
    loaded = false; $("msg").textContent = T.updating || T.going; $("splash").style.opacity = "1"; $("splash").hidden = false;
    $("app").src = u + (u.indexOf("?") < 0 ? "?" : "&") + "r=" + Date.now();
  }});
  // installable: the service worker keeps this page and the icons
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("../sw.js", {{ scope: "../" }}).catch(function () {{}});
  // the bar: install, the steps on an iPhone, or Chrome inside another app
  var KEY = "2c_pwa_bar_" + ID, snoozed = false;
  try {{ snoozed = Date.now() - Number(localStorage.getItem(KEY) || 0) < 7 * 86400000; }} catch (e) {{}}
  function bar(text, act) {{ $("barText").textContent = text; $("barAct").innerHTML = ""; if (act) $("barAct").appendChild(act); $("bar").hidden = false; }}
  function button(text, tag) {{ var b = document.createElement(tag || "button"); b.className = "act"; b.textContent = text; if (!tag) b.type = "button"; return b; }}
  $("barX").onclick = function () {{ $("bar").hidden = true; try {{ localStorage.setItem(KEY, String(Date.now())); }} catch (e) {{}} }};
  var inApp = /Android/i.test(ua) && /; wv\\)|Viber|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\\//i.test(ua);
  if (inApp) {{
    var a = button(T.chrome, "a");
    a.href = "intent://" + location.host + location.pathname + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(location.href) + ";end";
    bar(T.inapp, a);
  }} else if (!installed && !snoozed) {{
    window.addEventListener("beforeinstallprompt", function (e) {{
      e.preventDefault();
      var go = button(T.installBtn);
      go.onclick = function () {{ e.prompt(); (e.userChoice || Promise.resolve({{}})).then(function (c) {{ if (c && c.outcome === "accepted") $("bar").hidden = true; }}); }};
      bar(T.install, go);
    }});
    window.addEventListener("appinstalled", function () {{ $("bar").hidden = true; }});
    if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) bar(T.ios);
  }}
}})();
</script>
</body>
</html>
'''
HOME = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>2C Driver</title>
<link rel="icon" type="image/png" sizes="192x192" href="icons/2c-driver-192.png">
<meta http-equiv="refresh" content="0; url=driver/">
<script>location.replace("driver/" + location.search + location.hash);</script>
</head>
<body><p><a href="driver/">2C Driver</a> · <a href="board/">2C Board</a> · <a href="broker/">2C Broker</a> · <a href="shipper/">2C Shipper</a> · <a href="checker/">2C Checker</a> · <a href="rider/">2C Rider</a> · <a href="login/">2C Portal</a> · <a href="yard/">2C Yard</a> · <a href="security/">2C Security</a> · <a href="mymekaniko/">MyMekaniko</a> · <a href="calculator/">2C Calculator</a></p></body>
</html>
'''
SW = '''// The service worker of the 2C Driver, 2C Board, 2C Broker and 2C Shipper pages (made by docs/make_pages.py): it keeps the pages, their manifests and the icons,
// so that the apps can be installed and open at once, also without signal. The 2C Driver page keeps the driver app itself in the cache "2c-app" (update 84),
// which this worker leaves alone, as it does the caches of the other 2C pages on this address (yard/, security/, mymekaniko/, calculator/). Requests to Apps Script are not touched.
var CACHE = "2c-pages-{ver}";
var FILES = ["./", "./driver/", "./board/", "./broker/", "./shipper/", "./checker/", "./rider/", "./login/", "./driver/manifest.webmanifest", "./board/manifest.webmanifest", "./broker/manifest.webmanifest", "./shipper/manifest.webmanifest", "./checker/manifest.webmanifest", "./rider/manifest.webmanifest", "./login/manifest.webmanifest",
  "./icons/2c-driver-192.png", "./icons/2c-driver-512.png", "./icons/2c-board-192.png", "./icons/2c-board-512.png", "./icons/2c-broker-192.png", "./icons/2c-broker-512.png",
  "./icons/2c-shipper-192.png", "./icons/2c-shipper-512.png", "./icons/2c-portal-192.png", "./icons/2c-portal-512.png", "./icons/2c-checker-192.png", "./icons/2c-checker-512.png", "./icons/2c-rider-192.png", "./icons/2c-rider-512.png"];
self.addEventListener("install", function (e) {{
  e.waitUntil(caches.open(CACHE).then(function (c) {{ return c.addAll(FILES); }}).catch(function () {{}}));
  self.skipWaiting();
}});
self.addEventListener("activate", function (e) {{
  e.waitUntil(caches.keys().then(function (ks) {{ return Promise.all(ks.filter(function (k) {{ return k.indexOf("2c-pages-") === 0 && k !== CACHE; }}).map(function (k) {{ return caches.delete(k); }})); }})
    .then(function () {{ return self.clients.claim(); }}));
}});
// update 144: a notification from the portal, also with every page closed. An iPhone wants each one shown.
self.addEventListener("push", function (e) {{
  var d = {{}}, app;
  try {{ d = e.data.json().data || {{}}; }} catch (x) {{}}
  app = d.app === "board" ? "board" : "driver";
  e.waitUntil(self.registration.showNotification(d.t || "2C", {{ body: d.b || "", icon: "./icons/2c-" + app + "-192.png", tag: d.tag || undefined, renotify: !!d.tag, data: {{ app: app, go: d.go || "" }} }}));
}});
self.addEventListener("notificationclick", function (e) {{
  var d = e.notification.data || {{}}, dir = new URL(d.app + "/", self.registration.scope).href;
  e.notification.close();
  e.waitUntil(self.clients.matchAll({{ type: "window", includeUncontrolled: true }}).then(function (cs) {{
    var c = cs.filter(function (x) {{ return x.url.indexOf(dir) === 0; }})[0], fresh = function () {{ return self.clients.openWindow(dir + (d.go ? "?open=" + d.go : "")); }};
    if (!c) return fresh();
    c.postMessage({{ type: "2c-push-open", go: d.go }});
    return c.focus().catch(function () {{}});
  }}));
}});
// this site's own files: the newest from the network, the kept copy without signal; anything else (Apps Script) is not touched
self.addEventListener("fetch", function (e) {{
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then(function (res) {{
    if (res && res.ok) {{ var copy = res.clone(); caches.open(CACHE).then(function (c) {{ c.put(r, copy); }}); }}
    return res;
  }}).catch(function () {{ return caches.match(r).then(function (m) {{ return m || caches.match(r.mode === "navigate" ? (/\\/board\\//.test(r.url) ? "./board/" : /\\/broker\\//.test(r.url) ? "./broker/" : /\\/shipper\\//.test(r.url) ? "./shipper/" : /\\/checker\\//.test(r.url) ? "./checker/" : /\\/rider\\//.test(r.url) ? "./rider/" : /\\/login\\//.test(r.url) ? "./login/" : "./driver/") : r); }}); }}));
}});
'''
def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8', newline='\n').write(text)
os.makedirs(os.path.join(DOCS, 'icons'), exist_ok=True)
for f in os.listdir(os.path.join(ROOT, 'icons')):
    if f.endswith('.png') and f != '2c-logo.png':
        shutil.copyfile(os.path.join(ROOT, 'icons', f), os.path.join(DOCS, 'icons', f))
OFF = '  // ---- update 84: the driver app kept on this device, so that it opens and works without signal ----\n  (function () {\n    var API = BASE, LEGACY = APP, CN = "2c-app", KEY = "./app-v1" + SUF, MARK = "<!--2C-RAW ";\n    var bad = 0, kept = "", newer = "", gone = false;\n    try { bad = Number(localStorage.getItem("2c_api_bad" + SUF) || 0); } catch (e) {}\n    var legacy = function () { if (gone) return; gone = true; window.__offApp = null; loaded = false; $("app").removeAttribute("srcdoc"); $("app").src = LEGACY + (go ? "&go=" + go : ""); };\n    if (!window.fetch || !window.Proxy || Date.now() - bad < 6 * 3600000) { legacy(); return; }      // an old browser, or the server refused a moment ago\n    var qs = "?pwa=1&offapp=1" + (go ? "&go=" + go : "");\n    // the stand-in for google.script.run inside the app: each call is a POST of {fn, args} to the web app (doPost in Code.gs)\n    var shim = function (API, QS) {\n      window.__2C_OFFLINE_APP = true;\n      var rpc = function (fn, args) {\n        return fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fn: fn, args: args }), credentials: "omit", redirect: "follow" })\n          .then(function (r) { if (!r.ok) throw new Error("NetworkError: HTTP " + r.status); return r.text(); }, function (e) { throw new Error("NetworkError: " + (e && e.message || e)); })\n          .then(function (t) { var j; try { j = JSON.parse(t); } catch (x) { throw new Error("NetworkError: the portal did not answer"); } if (j && j.ok) return j.v; throw new Error(j && j.error || "Server error"); });\n      };\n      var mk = function (ok, fail, uo) { return new Proxy({}, { get: function (_, k) {\n        if (k === "withSuccessHandler") return function (f) { return mk(f, fail, uo); };\n        if (k === "withFailureHandler") return function (f) { return mk(ok, f, uo); };\n        if (k === "withUserObject") return function (o) { return mk(ok, fail, o); };\n        return function () { var a = Array.prototype.slice.call(arguments).map(function (x) { return x === undefined ? null : x; });\n          rpc(String(k), a).then(function (v) { if (ok) ok(v, uo); }, function (e) { if (fail) fail(e, uo); }); };\n      } }); };\n      var q = {};\n      QS.replace(/^\\?/, "").split("&").forEach(function (kv) { if (!kv) return; var i = kv.indexOf("="); q[decodeURIComponent(i < 0 ? kv : kv.slice(0, i))] = decodeURIComponent(i < 0 ? "" : kv.slice(i + 1)); });\n      window.google = { script: { run: mk(null, null, undefined), url: { getLocation: function (cb) { setTimeout(function () { cb({ parameter: q, parameters: {}, hash: "" }); }, 0); } },\n        host: { close: function () {}, setHeight: function () {}, setWidth: function () {}, editor: { focus: function () {} } } } };\n    };\n    var SHIM = "<script>(" + shim.toString() + ")(" + JSON.stringify(API) + "," + JSON.stringify(qs) + ");<\\/script>";\n    var getKept = function () {\n      var ls = function () { try { return localStorage.getItem("2c_app_html" + SUF) || ""; } catch (e) { return ""; } };\n      if (!window.caches) return Promise.resolve(ls());\n      return caches.open(CN).then(function (c) { return c.match(KEY); }).then(function (r) { return r ? r.text() : ""; }).catch(function () { return ""; }).then(function (t) { return t || ls(); });\n    };\n    var keep = function (t) {\n      var ls = function () { try { localStorage.setItem("2c_app_html" + SUF, t); } catch (e) {} };\n      if (!window.caches) return ls();\n      caches.open(CN).then(function (c) { return c.put(KEY, new Response(t, { headers: { "Content-Type": "text/html; charset=utf-8" } })); }).then(function () { try { localStorage.removeItem("2c_app_html" + SUF); } catch (e) {} }, ls);\n    };\n    var drop = function () { try { localStorage.removeItem("2c_app_html" + SUF); } catch (e) {} if (window.caches) caches.delete(CN).catch(function () {}); };\n    var mount = function (t) {\n      var h = t.slice(t.indexOf("-->") + 3), m = /<head[^>]*>/i.exec(h);\n      h = m ? h.slice(0, m.index + m[0].length) + SHIM + h.slice(m.index + m[0].length) : SHIM + h;\n      loaded = false; kept = t; $("app").removeAttribute("src"); $("app").srcdoc = h;\n    };\n    var fetchRaw = function () { return fetch(API + "?page=app&raw=1&t=" + Date.now(), { cache: "no-store", credentials: "omit" }).then(function (r) { return r.ok ? r.text() : ""; }); };\n    var ping = function () { return fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fn: "apiPing", args: [] }), credentials: "omit" })\n      .then(function (r) { return r.text(); }).then(function (t) { try { return JSON.parse(t); } catch (x) { return { ok: false }; } }); };\n    window.__offApp = { reload: function () {      // the app saw a newer version on the server: open the newest copy\n      if (gone) return false;\n      $("msg").textContent = T.updating || T.going; $("splash").style.opacity = "1"; $("splash").hidden = false;\n      if (newer) { mount(newer); newer = ""; return true; }\n      fetchRaw().then(function (t) { if (t.indexOf(MARK) === 0) { keep(t); mount(t); } else legacy(); }, function () { if (kept) mount(kept); });\n      return true;\n    } };\n    getKept().then(function (have) {\n      if (have && have.indexOf(MARK) === 0) mount(have); else have = "";\n      Promise.all([fetchRaw().then(null, function () { return null; }), ping().then(null, function () { return null; })]).then(function (r) {\n        var t = r[0], p = r[1], rawOk = typeof t === "string" && t.indexOf(MARK) === 0, apiOk = !!(p && p.ok && p.v && p.v.offline);\n        if (rawOk && apiOk) { if (t !== have) { keep(t); if (have) newer = t; else mount(t); } return; }\n        if (t === null && !p) { if (!have) { $("msg").textContent = T.offline; $("direct").hidden = false; } return; }      // no signal: the kept app, or nothing yet\n        // the server answered, but not as an offline app (older version, OFFLINE_APP = false, doPost refused): the app from Apps Script, as before\n        if (!rawOk || p) { try { localStorage.setItem("2c_api_bad" + SUF, String(Date.now())); } catch (e) {} drop(); legacy(); }\n      });\n    });\n  })();\n'
OFF_JS = OFF
# Update 107: Google does not let a page of Apps Script use the microphone, but this page may. The radio inside asks for a recording ("2c-mic": ask, start, stop,
# cancel) and gets the sound back. Only the app in this page's own frame is answered, and one recording is never longer than 20 seconds. Nothing is kept.
MIC = re.search(r'^function micRec\(.*?^}$', open(os.path.join(ROOT, 'app', 'Index.html'), encoding='utf-8').read(), re.M | re.S).group(0)
MIC_JS = '''  // ---- update 107: the microphone for the radio of the app inside ----
  ''' + MIC.replace('\n', '\n  ') + '''
  (function () {
    var cur = null, curId = "";
    var inside = function (w) { for (var i = 0; w && i < 8; i++) { if (w === $("app").contentWindow) return true; if (w === w.parent) return false; w = w.parent; } return false; };
    window.__mic = function (e, d) {
      var from = e.source, at = e.origin, id = String(d.id || "").slice(0, 40);
      if (!id || !inside(from)) return;
      var say = function (x) { x.type = "2c-mic"; x.id = id; try { from.postMessage(x, at); } catch (err) {} };
      if (d.what === "stop") { if (cur && id === curId) cur.stop(); return; }
      if (d.what === "cancel") { if (cur && id === curId) { cur.cancel(); cur = null; } return; }
      if (d.what !== "start" && d.what !== "ask") return;
      say({ st: "here" });
      if (d.what === "ask") {
        if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) { say({ st: "fail", name: "NoRecorder" }); return; }
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) { s.getTracks().forEach(function (x) { x.stop(); }); say({ st: "rec" }); }, function (x) { say({ st: "fail", name: x && x.name || "Error", msg: x && x.message || "" }); });
        return;
      }
      if (cur) cur.cancel();
      curId = id;
      cur = micRec(Math.min(20000, Math.max(1000, Number(d.max) || 15000)), {
        rec: function () { say({ st: "rec" }); },
        data: function (r) { cur = null; say({ st: "data", data: r.data, kind: r.type, secs: r.secs }); },
        fail: function (n, m) { cur = null; say({ st: "fail", name: n, msg: m }); }
      });
    };
  })();
'''
# Update 144 (MANU, December 30: "i also want notifications on the mobile apps while the phone is locked or in the background"): this page asks for the
# permission and gets the phone's address from Google; push/config.json holds the public numbers of the Firebase project ({} = not set up, nothing is asked).
PUSH_JS = r'''  // ---- update 144: notifications while the phone is locked or the app is closed ----
  // The app inside asks ("2c-push": state, on, off, settings). The Android app (APK) answers by itself (Push.java); in a browser and on an iPhone this page
  // asks the person and gets the phone's address from Google (Firebase, ../push/). Only the app in this page's own frame is answered.
  (function () {
    var TL = document.documentElement.lang === "tl", K = "2c_push_on_" + ID, SITE = new URL("../", location.href).href, W = navigator.serviceWorker, N = window.Notification;
    var shell = window.Shell2C, native = !!shell && /2CApp\//.test(ua), ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    var cfg = null, sdk = null, app0 = null, wait = {}, seq = 0, open = "", talk = null;
    var good = function (g) { return /^[a-z]{2,12}$/.test(String(g || "")) ? String(g) : ""; };
    var inside = function (w) { for (var i = 0; w && i < 8; i++) { if (w === $("app").contentWindow) return true; if (w === w.parent) return false; w = w.parent; } return false; };
    var isOn = function () { try { return localStorage.getItem(K) === "1"; } catch (x) { return false; } };
    var setOn = function (v) { try { localStorage.setItem(K, v ? "1" : "0"); } catch (x) {} };
    var send = function (x) { x.type = "2c-push"; try { talk.w.postMessage(x, talk.o); return true; } catch (err) { return false; } };
    // a notification was tapped: the screen it is about, for the app inside (at once, or when it first asks)
    var tapped = function (g) { g = good(g); if (g && !(talk && send({ open: g }))) open = g; };
    var P = new URLSearchParams(location.search);
    if (P.has("open")) { open = good(P.get("open")); P["delete"]("open"); try { history.replaceState(null, "", location.pathname + (String(P) ? "?" + P : "") + location.hash); } catch (x) {} }
    if (W) W.addEventListener("message", function (e) { if (e.data && e.data.type === "2c-push-open") tapped(e.data.go); });
    // the Android app
    if (native) shell.onmessage = function (e) {
      var d = null; try { d = JSON.parse(e.data); } catch (x) {}
      if (!d || d.k !== "push") return;
      if (d.open) tapped(d.open);
      if (wait[d.id]) { wait[d.id](d.st); delete wait[d.id]; }
    };
    var ask = function (what) {
      return new Promise(function (done) {
        var id = "n" + (++seq); wait[id] = done;
        shell.postMessage(JSON.stringify({ k: "push", what: what, id: id }));
        if (what === "state") setTimeout(function () { if (wait[id]) { delete wait[id]; done({ can: false, why: "oldapk" }); } }, 12000);      // an Android app from before this
      });
    };
    // a browser, or 2C on the home screen of an iPhone
    var config = function () { return cfg ? Promise.resolve(cfg) : fetch(SITE + "push/config.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (c) { return (cfg = c); }, function () { return {}; }); };
    var ready = function (c) { return !!(c && c.apiKey && c.projectId && c.senderId && c.web && c.web.appId && c.web.vapidKey); };
    var script = function (f) { return new Promise(function (yes, no) { var s = document.createElement("script"); s.src = SITE + "push/" + f; s.onload = yes; s.onerror = function () { no(new Error("load")); }; document.head.appendChild(s); }); };
    var address = function (c) {
      sdk = sdk || script("firebase-app-compat.js").then(function () { return script("firebase-messaging-compat.js"); });
      sdk["catch"](function () { sdk = null; });
      return Promise.all([sdk, W.ready]).then(function (r) {
        app0 = app0 || firebase.initializeApp({ apiKey: c.apiKey, projectId: c.projectId, messagingSenderId: c.senderId, appId: c.web.appId });
        return firebase.messaging().getToken({ vapidKey: c.web.vapidKey, serviceWorkerRegistration: r[1] });
      });
    };
    var web = function () {
      return config().then(function (c) {
        var st = { can: false, on: false, kind: ios ? "iPhone" : "Browser" };
        if (!ready(c)) { st.why = "nocfg"; return st; }
        if (ios && !installed) { st.why = "install"; return st; }
        if (!N || !W || !window.PushManager) { st.why = ios ? "update" : "browser"; return st; }
        if (N.permission === "denied") { st.why = "blocked"; return st; }
        st.can = true;
        if (N.permission !== "granted" || !isOn()) return st;
        return address(c).then(function (t) { st.on = !!t; st.token = t; return st; }, function () { st.fail = true; return st; });
      });
    };
    // Apple asks that the question follows a tap on this very page. Where the tap on the app inside counts (Chrome), the question comes at once.
    var allow = function () {
      if (N.permission === "granted") return Promise.resolve(true);
      var q = function () { return new Promise(function (done) { var p = N.requestPermission(done); if (p && p.then) p.then(done, function () { done("default"); }); }).then(function (r) { return r === "granted"; }); };
      if (!ios && navigator.userActivation && navigator.userActivation.isActive) return q();
      return new Promise(function (done) {
        var bg = document.createElement("div"), box = document.createElement("div");
        bg.id = "pushAsk"; bg.setAttribute("role", "dialog"); bg.setAttribute("aria-modal", "true"); bg.setAttribute("aria-labelledby", "pushAskT");
        bg.style.cssText = "position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:20px";
        box.style.cssText = "background:#fff;color:#18181b;border-radius:18px;padding:22px 20px;max-width:360px;width:100%;box-sizing:border-box;font-size:16px;line-height:1.45;text-align:center";
        box.innerHTML = '<b id="pushAskT" style="font-size:19px"></b><p style="margin:8px 0 16px;color:#3f3f46"></p>';
        box.children[0].textContent = TL ? "Payagan ang abiso" : "Allow notifications";
        box.children[1].textContent = TL ? "Pindutin ang Ituloy, tapos Allow sa tanong ng phone." : "Tap Continue, then Allow when the phone asks.";
        var mk = function (text, css, v) {
          var b = document.createElement("button"); b.type = "button"; b.textContent = text;
          b.style.cssText = "display:block;width:100%;min-height:48px;border:0;border-radius:12px;font:700 16px system-ui,-apple-system,sans-serif;cursor:pointer;" + css;
          b.onclick = function () { bg.remove(); if (v) q().then(done); else done(false); };
          box.appendChild(b); return b;
        };
        mk(TL ? "Ituloy" : "Continue", "background:" + getComputedStyle($("bar")).backgroundColor + ";color:#fff", true).id = "pushYes";
        mk(TL ? "Huwag muna" : "Not now", "background:transparent;color:#52525b;margin-top:6px", false);
        bg.appendChild(box); document.body.appendChild(bg); $("pushYes").focus();
      });
    };
    var turnOn = function () {
      return web().then(function (st) { return !st.can ? st : allow().then(function (yes) { if (yes) setOn(true); return web().then(function (s2) { if (!yes && s2.can) s2.no = true; return s2; }); }); });
    };
    window.__push = function (e, d) {
      var id = String(d.id || "").slice(0, 40), what = String(d.what || "");
      if (!id || !inside(e.source) || ["state", "on", "off", "settings"].indexOf(what) < 0) return;
      talk = { w: e.source, o: e.origin };
      var from = talk, p;
      if (native) p = ask(what);
      else if (what === "off") { setOn(false); p = web(); }
      else p = what === "on" ? turnOn() : web();
      p.then(null, function () { return { can: false, why: "browser" }; }).then(function (st) {
        var x = { type: "2c-push", id: id, st: st }; if (open) { x.open = open; open = ""; }
        try { from.w.postMessage(x, from.o); } catch (err) {}
      });
    };
  })();
'''
pages = {}
for a in APPS:
    off = a.get('offline', False)
    q, qd, base = a['url'][len(APP_URL):], a['direct'][len(APP_URL):], NEW_URL if USE_NEW else APP_URL      # what follows …/exec, and the server every page opens
    pg = PAGE.format(texts=json.dumps(a['t'], ensure_ascii=False), close=a['t']['close'], going=a['t']['going'], directText=a['t']['direct'],
                     src='about:blank' if off else base + q, oldBase=APP_URL, newBase=NEW_URL, srv='new' if USE_NEW else 'old', q=q, qDirect=qd,
                     **dict({k: v for k, v in a.items() if k not in ('t', 'offline')}, url=base + q, direct=base + qd))
    pg = pg.replace(' /*PICK*/', '' if off else ' $("app").src = APP;')      # the kept driver app (below) opens its own server
    pages[a['dir']] = pg.replace('/*MIC*/\n', MIC_JS + PUSH_JS if a['dir'] in ('driver', 'board') else '').replace('/*OFFLINE*/\n', OFF_JS if off else '')
ver = hashlib.md5(''.join(pages[k] for k in sorted(pages)).encode('utf-8') + HOME.encode('utf-8') + SW.encode('utf-8')).hexdigest()[:10]
shutil.copytree(os.path.join(ROOT, 'push'), os.path.join(DOCS, 'push'), dirs_exist_ok=True)      # made by hand: Firebase's own files and config.json
for OUT in (DOCS, ROOT):      # Settings → Pages: folder /docs or / (root), both work
    for a in APPS:
        write(os.path.join(OUT, a['dir'], 'index.html'), pages[a['dir']])
        man = {'id': a['id'], 'name': a['name'], 'short_name': a['name'], 'description': a['desc'], 'lang': a['lang'],
               'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'any',
               'background_color': '#ffffff', 'theme_color': a['color'], 'categories': ['business', 'productivity'],
               'icons': [{'src': '../icons/%s-192.png' % a['icon'], 'sizes': '192x192', 'type': 'image/png', 'purpose': 'any'},
                         {'src': '../icons/%s-512.png' % a['icon'], 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'}]}
        write(os.path.join(OUT, a['dir'], 'manifest.webmanifest'), json.dumps(man, indent=2, ensure_ascii=False) + '\n')
    write(os.path.join(OUT, 'index.html'), HOME)
    write(os.path.join(OUT, 'sw.js'), SW.format(ver=ver))
    write(os.path.join(OUT, '.nojekyll'), '')
    for old in ('2c-driver.webmanifest', '2c-board.webmanifest'):      # the first pages (December 13) kept these beside index.html
        if os.path.exists(os.path.join(OUT, old)): os.remove(os.path.join(OUT, old))
print('pages written, version', ver)
