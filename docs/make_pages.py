#!/usr/bin/env python3
# The GitHub Pages of the portal (written to docs/ and to the repository's main folder, so either Pages folder works): manuobueniii.github.io/2CPORTAL/ opens 2C Driver, …/board/ opens 2C Board.
# Each page has the app's own name and icon (browser tab, phone home screen) and sends the person on to the Apps Script link.
# On a computer it goes on at once; on a phone it shows a button (so the page can be added to the home screen first);
# opened from the home screen (?app=1) it goes on at once. Run from the repository root: python3 docs/make_pages.py
import json, os, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, 'docs')
APP_URL = 'https://script.google.com/macros/s/AKfycbz0ZpE83ZWyU8OWXndN_zpI3QRpYosuowJv3iwXyu0Q8TicZfrGOgyT5wvb9gmDcKxh/exec'
PAGES = [
  dict(dir='', name='2C Driver', icon='2c-driver', color='#d93124', url=APP_URL, lang='tl',
       open='Buksan ang 2C Driver', lead='Ang app ng mga driver ng 2C Crystal Trucking.',
       home='Para may icon sa home screen: sa <b>Chrome</b>, pindutin ang <b>⋮</b> → <b>Add to Home screen</b>. Sa <b>iPhone</b>: <b>Share</b> → <b>Add to Home Screen</b>.',
       chrome='Buksan sa Chrome', inapp='Binuksan ito sa loob ng ibang app (hal. Viber). Mas maayos sa Chrome:', going='Binubuksan ang 2C Driver…'),
  dict(dir='board', name='2C Board', icon='2c-board', color='#111111', url=APP_URL + '?page=board', lang='en',
       open='Open 2C Board', lead='The office board of 2C Crystal Trucking.',
       home='For an icon on a phone\'s home screen: in <b>Chrome</b>, tap <b>⋮</b> → <b>Add to Home screen</b>. On an <b>iPhone</b>: <b>Share</b> → <b>Add to Home Screen</b>.',
       chrome='Open in Chrome', inapp='This was opened inside another app (for example Viber). It works better in Chrome:', going='Opening 2C Board…'),
]
HTML = '''<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{name}</title>
<meta name="description" content="{lead}">
<meta name="theme-color" content="{color}">
<meta name="apple-mobile-web-app-title" content="{name}">
<meta name="application-name" content="{name}">
<link rel="manifest" href="{up}{icon}.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="{up}icons/{icon}-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="{up}icons/{icon}-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="{up}icons/{icon}-180.png">
<style>
  *{{box-sizing:border-box}} html,body{{margin:0;height:100%}}
  body{{font-family:system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;background:#f4f4f5;color:#18181b;display:flex;align-items:center;justify-content:center;padding:20px}}
  .card{{background:#fff;border-radius:22px;box-shadow:0 10px 30px rgba(0,0,0,.08);padding:28px 24px;max-width:420px;width:100%;text-align:center}}
  .card img{{width:132px;height:132px;border-radius:28px;box-shadow:0 4px 14px rgba(0,0,0,.12)}}
  h1{{font-size:26px;margin:16px 0 4px}} p{{margin:8px 0;line-height:1.45}} .muted{{color:#52525b;font-size:14px}}
  .btn{{display:block;margin:18px 0 6px;padding:16px;border-radius:14px;background:{color};color:#fff;font-weight:700;font-size:18px;text-decoration:none}}
  .btn.ghost{{background:#fff;color:#18181b;border:2px solid #d4d4d8;font-size:16px;padding:12px;margin-top:10px}}
  .note{{background:#f4f4f5;border-radius:12px;padding:12px;font-size:14px;color:#3f3f46;margin-top:14px}} [hidden]{{display:none!important}}
</style>
</head>
<body>
<main class="card">
  <img src="{up}icons/{icon}-512.png" alt="{name}" width="132" height="132">
  <h1>{name}</h1>
  <p class="muted" id="lead">{lead}</p>
  <a class="btn" id="go" href="{url}">{open}</a>
  <div id="inapp" hidden><p class="muted">{inapp}</p><a class="btn ghost" id="chrome" href="#">{chrome}</a></div>
  <p class="note" id="home">{home}</p>
</main>
<script>
(function () {{
  var url = {url_js}, ua = navigator.userAgent || "", q = location.search;
  var phone = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  var fromHome = /[?&]app=1\\b/.test(q) || (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  var inApp = /Android/i.test(ua) && /\\bwv\\b|Viber|FBAN|FBAV|Messenger|Line\\/|Instagram/i.test(ua);
  if (inApp) {{
    document.getElementById("inapp").hidden = false;
    document.getElementById("chrome").href = "intent://" + location.host + location.pathname + "#Intent;scheme=https;package=com.android.chrome;end";
    return;
  }}
  if (!phone || fromHome) {{ document.getElementById("lead").textContent = {going_js}; document.getElementById("home").hidden = true; location.replace(url); }}
}})();
</script>
</body>
</html>
'''
os.makedirs(os.path.join(DOCS, 'icons'), exist_ok=True)
for f in os.listdir(os.path.join(ROOT, 'icons')):
    if f.endswith('.png') and f != '2c-logo.png':
        shutil.copyfile(os.path.join(ROOT, 'icons', f), os.path.join(DOCS, 'icons', f))
for OUT in (DOCS, ROOT):      # Settings → Pages: folder /docs or / (root), both work
  for p in PAGES:
    d = os.path.join(OUT, p['dir']); os.makedirs(d, exist_ok=True)
    up = '../' if p['dir'] else ''
    html = HTML.format(up=up, url_js=json.dumps(p['url']), going_js=json.dumps(p['going']), **p)
    open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(html)
    man = {'name': p['name'], 'short_name': p['name'], 'lang': p['lang'], 'start_url': (p['dir'] + '/' if p['dir'] else './') + '?app=1',
           'scope': (p['dir'] + '/') if p['dir'] else './', 'display': 'browser', 'background_color': '#ffffff', 'theme_color': p['color'],
           'icons': [{'src': 'icons/%s-192.png' % p['icon'], 'sizes': '192x192', 'type': 'image/png'},
                     {'src': 'icons/%s-512.png' % p['icon'], 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any'}]}
    open(os.path.join(OUT, p['icon'] + '.webmanifest'), 'w', encoding='utf-8').write(json.dumps(man, indent=2, ensure_ascii=False) + '\n')
for OUT in (DOCS, ROOT):
    open(os.path.join(OUT, '.nojekyll'), 'w').write('')
print('pages written')
