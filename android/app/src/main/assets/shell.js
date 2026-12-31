// Runs at the start of every 2C page and frame inside the Android app: the things a phone's browser does by itself
// but an app's window does not: saving files the page makes (PDF, CSV), printing, and keeping the screen on.
(function () {
  var P = window.Shell2C;
  if (!P || window.__shell2c) return;
  window.__shell2c = 1;
  window.__shell2cRadio = 1;      // this version of the app plays the radio while the phone is locked: RAD in the pages asks
  var post = function (o) { P.postMessage(JSON.stringify(o)); };

  function save(url, name) {
    fetch(url).then(function (r) { return r.blob(); }).then(function (b) {
      var f = new FileReader();
      f.onload = function () { post({ k: "save", name: name || "", type: b.type || "", data: String(f.result).split(",")[1] || "" }); };
      f.readAsDataURL(b);
    }).catch(function () { post({ k: "saveFailed" }); });
  }
  var made = function (u) { return /^(blob|data):/i.test(String(u || "")); };
  var click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (made(this.href)) { save(this.href, this.download); return; }
    return click.call(this);
  };
  window.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (a && made(a.href)) { e.preventDefault(); save(a.href, a.download); }
  }, true);
  var open = window.open;
  window.open = function (u) {
    if (/^blob:/i.test(String(u || ""))) { save(String(u), ""); return null; }
    return open.apply(window, arguments);
  };

  window.print = function () {
    var from = document.querySelectorAll("canvas"), d = document.documentElement.cloneNode(true), to = d.querySelectorAll("canvas"), i;
    for (i = 0; i < to.length; i++) { try { var g = document.createElement("img"); g.src = from[i].toDataURL(); g.className = to[i].className; g.style.cssText = to[i].style.cssText; to[i].replaceWith(g); } catch (e) {} }
    d.querySelectorAll("script,noscript,iframe").forEach(function (x) { x.remove(); });
    post({ k: "print", title: document.title || "2C", base: /^https?:/.test(document.baseURI) ? document.baseURI : "", html: "<!DOCTYPE html>" + d.outerHTML });
  };

  var locks = 0;
  var lock = {
    request: function () {
      var t = new EventTarget(); t.type = "screen"; t.released = false; t.onrelease = null;
      t.release = function () {
        if (!t.released) { t.released = true; if (--locks === 0) post({ k: "awake", on: false }); var e = new Event("release"); if (t.onrelease) t.onrelease(e); t.dispatchEvent(e); }
        return Promise.resolve();
      };
      if (++locks === 1) post({ k: "awake", on: true });
      return Promise.resolve(t);
    }
  };
  try { Object.defineProperty(navigator, "wakeLock", { value: lock, configurable: true }); } catch (e) {}
  window.addEventListener("pagehide", function () { if (locks) { locks = 0; post({ k: "awake", on: false }); } });
})();
