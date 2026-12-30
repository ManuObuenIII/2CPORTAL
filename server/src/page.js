'use strict';
// The page of an app: what doGet returned, with google.script.run answered by this server.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Runs in the browser. Same behaviour as Apps Script: handlers with the user object, null for undefined, errors as Error.
const SHIM = function (RUN, Q) {
  var err = function (m) { var e = new Error(m); e.name = 'ScriptError'; return e; };
  var LOST = 'NetworkError: Connection failure due to HTTP ';
  function runner(ok, bad, user) {
    var api = { withSuccessHandler: function (f) { return runner(f, bad, user); }, withFailureHandler: function (f) { return runner(ok, f, user); }, withUserObject: function (o) { return runner(ok, bad, o); } };
    return new Proxy(api, { get: function (t, k) {
      if (k in t || typeof k !== 'string') return t[k];
      return function () {
        var args = Array.prototype.slice.call(arguments), body;
        var fail = function (e) { if (bad) bad(e, user); else console.error('Uncaught', e); };
        try { body = JSON.stringify({ fn: k, args: args }); } catch (e) { throw new TypeError('Failed due to illegal value in property: ' + e.message); }
        fetch(RUN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, credentials: 'omit' }).then(function (r) {
          return r.text().then(function (s) { var j; try { j = JSON.parse(s); } catch (e) { throw err(LOST + r.status); } return j; });
        }, function () { throw err(LOST + '0'); }).then(function (j) { if (j.ok) { if (ok) ok(j.v, user); } else fail(err(j.error)); }, fail);
      };
    } });
  }
  window.google = window.google || {};
  window.google.script = {
    run: runner(null, null, undefined),
    url: { getLocation: function (f) { var p = {}, ps = {}; new URLSearchParams(location.search || Q).forEach(function (v, k) { if (!(k in p)) p[k] = v; (ps[k] = ps[k] || []).push(v); }); var h = String(location.hash || '').replace(/^#/, ''); setTimeout(function () { f({ hash: h, parameter: p, parameters: ps }); }, 0); } },
    host: { close: function () { }, setHeight: function () { }, setWidth: function () { }, editor: { focus: function () { } }, origin: location.origin },
    history: { push: function (s, p, h) { history.pushState(s, '', '?' + new URLSearchParams(p || {}) + (h ? '#' + h : '')); }, replace: function (s, p, h) { history.replaceState(s, '', '?' + new URLSearchParams(p || {}) + (h ? '#' + h : '')); }, setChangeHandler: function (f) { window.addEventListener('popstate', function (e) { f({ state: e.state, location: {} }); }); } }
  };
};
function build(out, base, query, banner) {
  const js = `<script>(${SHIM})(${JSON.stringify(base + '/run')},${JSON.stringify(query).replace(/</g, '\\u003c')});</script>`;
  const head = `<meta charset="utf-8">` + (out.title ? `<title>${esc(out.title)}</title>` : '') + out.metas.map(([n, c]) => `<meta name="${esc(n)}" content="${esc(c)}">`).join('') + (out.favicon ? `<link rel="icon" href="${esc(out.favicon)}">` : '') + js;
  let h = out.getContent();
  if (out.metas.some(m => m[0].toLowerCase() === 'viewport')) h = h.replace(/<meta[^>]+name=["']viewport["'][^>]*>/i, '');
  if (out.title) h = h.replace(/<title>[\s\S]*?<\/title>/i, '');
  h = h.replace(/<base[^>]*target=["']_top["'][^>]*>/i, '');       // links open in the app's own frame rules, as the page asks with target
  const m = /<head[^>]*>/i.exec(h.slice(0, 5000));
  h = m ? h.slice(0, m.index + m[0].length) + head + h.slice(m.index + m[0].length) : '<!DOCTYPE html><html><head>' + head + '</head>' + h.replace(/^\s*<!doctype[^>]*>/i, '').replace(/^\s*<html[^>]*>/i, '');
  if (banner) { const b = `<div style="position:fixed;left:0;right:0;bottom:0;z-index:2147483647;background:#7a4b00;color:#fff;font:13px system-ui;text-align:center;padding:4px;pointer-events:none">${esc(banner)}</div>`, i = h.toLowerCase().lastIndexOf('</body>'); h = i < 0 ? h + b : h.slice(0, i) + b + h.slice(i); }
  return h;
}
module.exports = { build };
