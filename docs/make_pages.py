#!/usr/bin/env python3
# The installable apps 2C Driver and 2C Board on GitHub Pages (MANU, December 13: "it should be an installable app on phone, tablet and pc").
#   manuobueniii.github.io/2CPORTAL/driver/  → 2C Driver      manuobueniii.github.io/2CPORTAL/board/ → 2C Board
#   manuobueniii.github.io/2CPORTAL/broker/  → 2C Broker (?page=track&as=broker), MANU December 14: "create also for broker's account"
#   manuobueniii.github.io/2CPORTAL/shipper/ → 2C Shipper, for the clients (?page=track&as=shipper), MANU December 14: "add also for client, name it shipper"
#   manuobueniii.github.io/2CPORTAL/login/   → 2C Portal (?page=login), update 78, MANU December 15: "I want a unified log-in": one log-in for every account
#   manuobueniii.github.io/2CPORTAL/         → goes on to driver/ (the first link that was given out)
# Each page is a web app (manifest + service worker) that a phone, a tablet or a computer can install, with its own name and icon.
# Inside, the app itself runs full screen from Apps Script (…/exec?pwa=1, in a frame that may use the GPS, the camera and the microphone).
# A bar offers "Install" where the browser can (Chrome, Edge), the steps on an iPhone or iPad, and Chrome when opened inside Viber or Facebook.
# Update 74: when the app inside sees a newer version on the server, it posts {type: "2c-reload"} to this page, which loads the app afresh.
# Update 78: an account that logs in on another app's page: the app inside posts {type: "2c-go", url} (url = the page of the account's app here, with
# ?go=<one-time code>), and this page goes there; a page opened with ?go= hands the code to the app inside, then takes it off the address bar.
# Written to docs/ and to the repository's main folder, so either Pages folder works. Run from anywhere: python3 docs/make_pages.py
import hashlib, json, os, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, 'docs')
# The deployment MANU named as the current Apps Script link (December 13, 17:45 UTC).
APP_URL = 'https://script.google.com/macros/s/AKfycbz1PzF-R9BIilic3cYtahcOgwipKzuzn73ZuiDrGViKYK9RkvIle8tkayaYkJM2JWo/exec'
APPS = [
  dict(dir='driver', id='2c-driver', name='2C Driver', icon='2c-driver', color='#d93124', lang='tl',
       url=APP_URL + '?pwa=1', direct=APP_URL, desc='Ang app ng mga driver ng 2C Crystal Trucking.',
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
  <iframe id="app" title="{name}" src="{url}" allow="geolocation *; camera *; microphone *; clipboard-read *; clipboard-write *; fullscreen *; web-share *; screen-wake-lock *; autoplay *" allowfullscreen></iframe>
</div>
<div id="splash"><img src="../icons/{icon}-512.png" alt="" width="120" height="120"><b>{name}</b><span id="msg">{going}</span><a id="direct" href="{direct}" hidden>{directText}</a></div>
<script>
(function () {{
  var T = {texts}, ID = "{id}", ua = navigator.userAgent || "";
  var $ = function (id) {{ return document.getElementById(id); }};
  // update 78: logged in on another app: the one-time code goes to the app inside, and off the address bar
  var go = (location.search.match(/[?&]go=([A-Za-z0-9]{{24,64}})(&|$)/) || [])[1];
  if (go) {{ var u0 = "{url}"; $("app").src = u0 + (u0.indexOf("?") < 0 ? "?" : "&") + "go=" + go; try {{ history.replaceState(null, "", location.pathname + location.hash); }} catch (x) {{}} }}
  var mm = function (q) {{ return !!(window.matchMedia && matchMedia(q).matches); }};
  var installed = mm("(display-mode: standalone)") || mm("(display-mode: window-controls-overlay)") || mm("(display-mode: minimal-ui)") || navigator.standalone === true;
  // the app inside: the splash goes once it has loaded; a way out when it does not
  var loaded = false;
  $("app").addEventListener("load", function () {{ loaded = true; $("splash").style.opacity = "0"; setTimeout(function () {{ $("splash").hidden = true; }}, 320); }});
  setTimeout(function () {{ if (!loaded) {{ $("msg").textContent = navigator.onLine === false ? T.offline : T.slow; $("direct").hidden = false; }} }}, 15000);
  // update 74: a new version of the app was deployed while it was open. The app inside asks for a fresh copy ("2c-reload"); only Apps Script may ask.
  window.addEventListener("message", function (e) {{
    var d = e.data, h = "";
    try {{ h = new URL(e.origin).hostname; }} catch (x) {{}}
    if (!d || !(h === "script.google.com" || h.slice(-22) === ".googleusercontent.com")) return;
    if (d.type === "2c-go") {{      // update 78: an account of another app: its page on this site, nowhere else
      var base = new URL("../", location.href).href, to = String(d.url || "");
      if (to.indexOf(base) === 0 && /^[a-z]+\\/\\?go=[A-Za-z0-9]{{24,64}}$/.test(to.slice(base.length))) location.href = to;
      return;
    }}
    if (d.type !== "2c-reload") return;
    var u = "{url}";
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
<body><p><a href="driver/">2C Driver</a> · <a href="board/">2C Board</a> · <a href="broker/">2C Broker</a> · <a href="shipper/">2C Shipper</a> · <a href="login/">2C Portal</a></p></body>
</html>
'''
SW = '''// The service worker of the 2C Driver, 2C Board, 2C Broker and 2C Shipper pages (made by docs/make_pages.py): it keeps the pages, their manifests and the icons,
// so that the apps can be installed and open at once. The apps themselves always load from Apps Script, never from here.
var CACHE = "2c-pages-{ver}";
var FILES = ["./", "./driver/", "./board/", "./broker/", "./shipper/", "./login/", "./driver/manifest.webmanifest", "./board/manifest.webmanifest", "./broker/manifest.webmanifest", "./shipper/manifest.webmanifest", "./login/manifest.webmanifest",
  "./icons/2c-driver-192.png", "./icons/2c-driver-512.png", "./icons/2c-board-192.png", "./icons/2c-board-512.png", "./icons/2c-broker-192.png", "./icons/2c-broker-512.png",
  "./icons/2c-shipper-192.png", "./icons/2c-shipper-512.png", "./icons/2c-portal-192.png", "./icons/2c-portal-512.png"];
self.addEventListener("install", function (e) {{
  e.waitUntil(caches.open(CACHE).then(function (c) {{ return c.addAll(FILES); }}).catch(function () {{}}));
  self.skipWaiting();
}});
self.addEventListener("activate", function (e) {{
  e.waitUntil(caches.keys().then(function (ks) {{ return Promise.all(ks.filter(function (k) {{ return k !== CACHE; }}).map(function (k) {{ return caches.delete(k); }})); }})
    .then(function () {{ return self.clients.claim(); }}));
}});
// this site's own files: the newest from the network, the kept copy without signal; anything else (Apps Script) is not touched
self.addEventListener("fetch", function (e) {{
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then(function (res) {{
    if (res && res.ok) {{ var copy = res.clone(); caches.open(CACHE).then(function (c) {{ c.put(r, copy); }}); }}
    return res;
  }}).catch(function () {{ return caches.match(r).then(function (m) {{ return m || caches.match(r.mode === "navigate" ? (/\\/board\\//.test(r.url) ? "./board/" : /\\/broker\\//.test(r.url) ? "./broker/" : /\\/shipper\\//.test(r.url) ? "./shipper/" : /\\/login\\//.test(r.url) ? "./login/" : "./driver/") : r); }}); }}));
}});
'''
def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8', newline='\n').write(text)
os.makedirs(os.path.join(DOCS, 'icons'), exist_ok=True)
for f in os.listdir(os.path.join(ROOT, 'icons')):
    if f.endswith('.png') and f != '2c-logo.png':
        shutil.copyfile(os.path.join(ROOT, 'icons', f), os.path.join(DOCS, 'icons', f))
pages = {}
for a in APPS:
    pages[a['dir']] = PAGE.format(texts=json.dumps(a['t'], ensure_ascii=False), close=a['t']['close'], going=a['t']['going'], directText=a['t']['direct'],
                                  **{k: v for k, v in a.items() if k != 't'})
ver = hashlib.md5(''.join(pages[k] for k in sorted(pages)).encode('utf-8') + HOME.encode('utf-8')).hexdigest()[:10]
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
