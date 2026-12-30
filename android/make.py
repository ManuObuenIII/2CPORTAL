#!/usr/bin/env python3
"""Makes what follows from apps.json: the icons of the Android apps, /apk.js (the "Install the app" question of the web
pages) and /apps/ (the page with every download). Run it after a change of apps.json, an icon or a file of web/.
Needs Pillow. Writes to / and /docs, like docs/make_pages.py."""
import html, json, pathlib, shutil
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
CONF = json.loads((HERE / "apps.json").read_text(encoding="utf-8"))
LATEST = "https://github.com/%s/releases/latest/download/" % CONF["repo"]


def icon(app):
    own = HERE / "icons" / (app["id"] + ".png")
    return own if own.exists() else ROOT / "icons" / ("2c-%s-512.png" % app["id"])


out = [ROOT, ROOT / "docs"]
for a in CONF["apps"]:
    img = Image.open(icon(a)).convert("RGBA")
    res = HERE / "app" / "src" / a["id"] / "res"
    for folder, name, px in (("mipmap-xxxhdpi", "ic_launcher", 192), ("mipmap-xxhdpi", "ic_launcher", 144), ("mipmap-xxxhdpi", "ic_page", 432)):
        (res / folder).mkdir(parents=True, exist_ok=True)
        img.resize((px, px), Image.LANCZOS).save(res / folder / (name + ".png"), optimize=True)
    for o in out:
        (o / "apps").mkdir(exist_ok=True)
        img.resize((192, 192), Image.LANCZOS).save(o / "apps" / (a["id"] + ".png"), optimize=True)

names = {a["id"]: {"name": a["name"], "file": a["file"], "color": a["color"], "tl": a["lang"] == "tl"} for a in CONF["apps"]}
js = (HERE / "web" / "apk.js").read_text(encoding="utf-8").replace("/*APPS*/{}", json.dumps(names, ensure_ascii=False)).replace("/*LATEST*/", LATEST).replace("/*API*/", "https://api.github.com/repos/%s/releases/latest" % CONF["repo"])
cards = "\n".join(
    '  <li><img src="%s.png" alt="" width="56" height="56"><div><b>%s</b><small>%s</small></div><a href="%s" style="background:%s" aria-label="Download %s">Download</a></li>'
    % (a["id"], html.escape(a["name"]), html.escape(a["who"]), LATEST + a["file"], a["color"], html.escape(a["name"])) for a in CONF["apps"])
page = (HERE / "web" / "apps.html").read_text(encoding="utf-8").replace("<!--CARDS-->", cards)
for o in out:
    (o / "apk.js").write_text(js, encoding="utf-8")
    (o / "apps" / "index.html").write_text(page, encoding="utf-8")
print("made", len(CONF["apps"]), "apps")
