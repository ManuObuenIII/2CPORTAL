// "Install the app": on an Android phone the 2C web pages ask to install their Android app (APK).
// Made by android/make.py from android/web/apk.js. A page asks for it in its head, before its other scripts:
//   <script src="https://app.2ctechsystems.com/apk.js" data-app="2c-driver"></script>
// It does nothing on an iPhone or a computer, and nothing inside the Android app itself.
(function () {
  var APPS = {"driver": {"name": "2C Driver", "file": "2C-Driver.apk", "color": "#d93124", "tl": true}, "board": {"name": "2C Board", "file": "2C-Board.apk", "color": "#111111", "tl": false}, "rider": {"name": "2C Rider", "file": "2C-Rider.apk", "color": "#0f766e", "tl": false}, "checker": {"name": "2C Checker", "file": "2C-Checker.apk", "color": "#c2410c", "tl": false}, "broker": {"name": "2C Broker", "file": "2C-Broker.apk", "color": "#1e40af", "tl": false}, "shipper": {"name": "2C Shipper", "file": "2C-Shipper.apk", "color": "#047857", "tl": false}, "portal": {"name": "2C Portal", "file": "2C-Portal.apk", "color": "#7f1d1d", "tl": false}, "yard": {"name": "2C Yard", "file": "2C-Yard.apk", "color": "#db3124", "tl": false}, "security": {"name": "2C Security", "file": "2C-Security.apk", "color": "#a00000", "tl": false}, "mymekaniko": {"name": "MyMekaniko", "file": "MyMekaniko.apk", "color": "#0b2f7a", "tl": false}, "calculator": {"name": "2C Calculator", "file": "2C-Calculator.apk", "color": "#d93126", "tl": false}}, LATEST = "https://github.com/ManuObuenIII/2CPORTAL/releases/latest/download/", API = "https://api.github.com/repos/ManuObuenIII/2CPORTAL/releases/latest";
  var me = document.currentScript, id = String(me && me.getAttribute("data-app") || "").replace(/^2c-/, ""), app = APPS[id], ua = navigator.userAgent || "";
  if (!app || !/Android/i.test(ua) || /2CApp\//.test(ua)) return;
  // the APK takes the place of Chrome's own "Install" on these pages
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); e.stopImmediatePropagation(); }, true);
  // Viber, Messenger and others: their browser cannot install. The page's own bar offers Chrome, and the question comes there.
  var inApp = /; wv\)|Viber|FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\//i.test(ua);
  var KEY = "2c_apk_later_" + id, later = 0;
  try { later = Number(localStorage.getItem(KEY) || 0); } catch (e) {}
  if (Date.now() - later < 24 * 3600000) return;      // "Not now": again tomorrow
  var t = function (en, tl) { return app.tl ? tl : en; };

  function el(tag, css, text) { var x = document.createElement(tag); x.style.cssText = css; if (text) x.textContent = text; return x; }
  function show() {
    var font = "font-family:system-ui,Roboto,Arial,sans-serif;";
    var back = el("div", "position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.5);display:flex;align-items:flex-end;justify-content:center;" + font);
    back.id = "apkAsk"; back.setAttribute("role", "dialog"); back.setAttribute("aria-modal", "true"); back.setAttribute("aria-labelledby", "apkAskT");
    var card = el("div", "box-sizing:border-box;width:100%;max-width:480px;max-height:100%;overflow:auto;background:#fff;color:#18181b;border-radius:20px 20px 0 0;padding:22px 20px calc(20px + env(safe-area-inset-bottom));text-align:left;font-size:16px;line-height:1.45");
    var h = el("h2", "margin:0 0 6px;font-size:20px;line-height:1.25;color:#18181b;" + font, t("Install the " + app.name + " app", "I-install ang " + app.name + " app"));
    h.id = "apkAskT";
    var p = el("p", "margin:0 0 16px;color:#3f3f46;font-size:16px;", inApp
      ? t("Open this page in Chrome to install the Android app.", "Buksan ang page na ito sa Chrome para ma-install ang Android app.")
      : t("Get the Android app for this phone. It tells you when there is a new update.", "Kunin ang Android app para sa phone na ito. Sasabihin nito kapag may bagong update."));
    var btn = "display:block;box-sizing:border-box;width:100%;min-height:50px;padding:13px;border-radius:12px;border:0;font:700 16px/1.4 system-ui,Roboto,Arial,sans-serif;text-align:center;text-decoration:none;cursor:pointer;";
    var go = el("a", btn + "background:" + app.color + ";color:#fff;", inApp ? t("Open in Chrome", "Buksan sa Chrome") : t("Install", "I-install"));
    var have = el("a", btn + "margin-top:8px;background:#f4f4f5;color:#18181b;", t("I have it, open the app", "Mayroon na, buksan ang app"));
    var no = el("button", btn + "margin-top:4px;background:transparent;color:#52525b;", t("Not now", "Mamaya na"));
    no.type = "button";
    if (inApp) go.href = "intent://" + location.host + location.pathname + location.search + "#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(location.href) + ";end";
    else go.href = LATEST + app.file;
    have.href = "intent://open#Intent;scheme=twoc;package=ph.twoc." + id + ";S.browser_fallback_url=" + encodeURIComponent(LATEST + app.file) + ";end";
    var close = function () { try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {} back.remove(); };
    no.onclick = close;
    go.onclick = function () {
      if (inApp) return;
      try { localStorage.setItem(KEY, String(Date.now())); } catch (e) {}
      h.textContent = t("Downloading. Then:", "Dina-download na. Pagkatapos:");
      var ol = el("ol", "margin:0 0 16px;padding-left:22px;color:#18181b;font-size:16px;");
      [t("Open " + app.file + " from the download message or from Downloads.", "Buksan ang " + app.file + " mula sa download message o sa Downloads."),
        t("If the phone asks, allow Chrome to install apps.", "Kung magtanong ang phone, payagan ang Chrome na mag-install ng app."),
        t("Tap Install, then Open.", "Pindutin ang Install, tapos Open.")].forEach(function (s) { ol.appendChild(el("li", "margin:0 0 6px;", s)); });
      p.replaceWith(ol);
      go.textContent = t("Download again", "I-download muli");
      no.textContent = t("Close", "Isara");
    };
    card.appendChild(h); card.appendChild(p); card.appendChild(go); if (!inApp) card.appendChild(have); card.appendChild(no);
    back.appendChild(card); document.body.appendChild(back);
    go.focus({ preventScroll: true });
  }
  function ask() { if (document.body) show(); else document.addEventListener("DOMContentLoaded", show); }
  // Not before the first APK is published: asked once per phone, then remembered.
  var OUT = "2c_apk_out", out = "";
  try { out = localStorage.getItem(OUT) || ""; } catch (e) {}
  if (out) { ask(); return; }
  if (!window.fetch) return;
  fetch(API).then(function (r) {
    if (!r.ok) return;
    try { localStorage.setItem(OUT, "1"); } catch (e) {}
    ask();
  }).catch(function () {});
})();
