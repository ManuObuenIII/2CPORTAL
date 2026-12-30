'use strict';
// The one Google sign-in of the server (the owner's account), used in two ways: `sync` inside a running script, which has to wait
// for the answer like Apps Script does, and `call` for work between requests, which holds nobody.
const G = require('./gas');

function makeGoogle(cfg) {
  let tok = null, exp = 0;
  const connected = !!cfg.googleRefreshToken;
  const form = () => ({ client_id: cfg.googleClientId, client_secret: cfg.googleClientSecret, refresh_token: cfg.googleRefreshToken, grant_type: 'refresh_token' });
  const take = (j, code) => {
    if (!j.access_token) throw new Error('Google sign-in failed: ' + (j.error_description || j.error || code) + (j.error === 'invalid_grant' ? '. Connect Google again on the setup page.' : ''));
    tok = j.access_token; exp = Date.now() + (j.expires_in || 3600) * 1000; return tok;
  };
  const need = () => { if (!connected) throw new Error('Google is not connected on this server yet.'); };
  function token() {
    need(); if (tok && Date.now() < exp - 60000) return tok;
    const r = G.curl(cfg.api.token, { method: 'post', payload: form(), muteHttpExceptions: true, timeout: 20 });
    return take(JSON.parse(r.getContentText() || '{}'), r.getResponseCode());
  }
  async function tokenA() {
    need(); if (tok && Date.now() < exp - 60000) return tok;
    const r = await fetch(cfg.api.token, { method: 'POST', body: new URLSearchParams(form()), signal: AbortSignal.timeout(20000) });
    return take(await r.json().catch(() => ({})), r.status);
  }
  const fail = (code, text) => { let m = String(text || '').slice(0, 300); try { m = JSON.parse(text).error.message || m; } catch (e) { } const e = new Error('Google answered ' + code + ': ' + m); e.code = code; return e; };
  function sync(method, url, body) {
    const r = G.curl(url, { method, payload: body === undefined ? undefined : JSON.stringify(body), contentType: body === undefined ? undefined : 'application/json', headers: { Authorization: 'Bearer ' + token() }, muteHttpExceptions: true, timeout: 90 });
    if (r.getResponseCode() >= 400) throw fail(r.getResponseCode(), r.getContentText());
    const t = r.getContentText(); return t ? JSON.parse(t) : {};
  }
  // "Too many requests" and server faults are tried again; a write that got no answer at all is not (it may have gone through)
  async function call(method, url, body, opt) {
    for (let i = 0; ; i++) {
      const r = await fetch(url, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: Object.assign({ Authorization: 'Bearer ' + await tokenA() }, body === undefined ? {} : { 'Content-Type': 'application/json' }), signal: AbortSignal.timeout((opt && opt.timeout) || 120000) });
      const t = await r.text();
      if (r.ok) return t ? JSON.parse(t) : {};
      if (i < ((opt && opt.tries) || 4) && (r.status === 429 || r.status >= 500)) { await new Promise(f => setTimeout(f, 1000 * 2 ** i)); continue; }
      throw fail(r.status, t);
    }
  }
  return { connected, token, tokenA, sync, call };
}
module.exports = { makeGoogle };
