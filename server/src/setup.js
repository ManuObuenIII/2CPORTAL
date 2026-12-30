'use strict';
// The Google connections of the server: /setup?key=<setup key>. There are two, each a sign-in of its own:
//   data   the account that owns the Sheets, the Drive files and the Apps Script projects (OWNER_EMAIL)
//   mail   the mailbox the emails leave from (MAIL_EMAIL)
// The OAuth client comes from the Google Cloud project; what Google gives back stays in DATA_DIR, readable only by the server.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const G = require('./gas');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const page = b => `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>2C server setup</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:680px;margin:40px auto;padding:0 16px;color:#222}input{width:100%;padding:10px;margin:6px 0 14px;font:inherit;box-sizing:border-box}button{padding:10px 18px;font:inherit;background:#b3202a;color:#fff;border:0;border-radius:8px;margin:4px 0}code{background:#f1f1f1;padding:2px 5px;word-break:break-all}.ok{color:#197a35}</style></head><body>${b}</body></html>`;
const KINDS = {
  data: { file: 'google.json', who: c => c.ownerEmail, what: 'Sheets and Drive', scopes: ['https://www.googleapis.com/auth/drive', 'https://www.googleapis.com/auth/spreadsheets', 'openid', 'email'], have: c => c.googleRefreshToken },
  mail: { file: 'google-mail.json', who: c => c.mailEmail, what: 'email', scopes: ['https://www.googleapis.com/auth/gmail.modify', 'https://www.googleapis.com/auth/gmail.settings.basic', 'openid', 'email'], have: c => c.mail.googleRefreshToken },
};
function setupKey(cfg) {
  const f = path.join(cfg.dataDir, 'setup-key');
  try { return fs.readFileSync(f, 'utf8').trim(); } catch (e) { const k = crypto.randomBytes(18).toString('base64url'); fs.mkdirSync(cfg.dataDir, { recursive: true }); fs.writeFileSync(f, k, { mode: 0o600 }); return k; }
}
const same = (a, b) => { a = Buffer.from(String(a || '')); b = Buffer.from(b); return a.length === b.length && crypto.timingSafeEqual(a, b); };

async function handleSetup(req, res, url, cfg, send, readBody) {
  const key = setupKey(cfg), html = (code, b) => send(res, code, page(b), 'text/html; charset=utf-8'), at = f => path.join(cfg.dataDir, f), read = f => { try { return JSON.parse(fs.readFileSync(at(f), 'utf8')); } catch (e) { return null; } };
  const onAlso = !!cfg.adminAlso && String(req.headers.host || '').split(':')[0].toLowerCase() === cfg.adminAlso;   // the setup page opened on the second set of names
  const origin = cfg.adminHost ? 'https://' + (onAlso ? cfg.adminAlso : cfg.adminHost) : 'http://' + req.headers.host, redirect = origin + '/setup/callback', client = read('google-client.json') || (cfg.googleClientId ? { id: cfg.googleClientId, secret: cfg.googleClientSecret } : null);
  if (url.pathname !== '/setup/callback' && !same(url.searchParams.get('key'), key)) return html(403, '<h2>Setup key needed</h2><p>Open the link that <code>2c setup-link</code> prints.</p>');
  if (url.pathname === '/setup' && req.method === 'GET') return html(200, `<h2>Connect Google to the 2C server</h2>
${client ? Object.entries(KINDS).map(([k, x]) => `<h3>${k === 'data' ? '1' : '2'}. For ${x.what}: ${esc(x.who(cfg) || '(address not set)')}</h3><p>${x.have(cfg) ? '<b class="ok">Connected.</b>' : 'Not connected yet.'}</p><form method="post" action="/setup/go?key=${esc(key)}&kind=${k}"><button>${x.have(cfg) ? 'Connect again' : 'Sign in as ' + esc(x.who(cfg))}</button></form>`).join('') : ''}
<h3>${client ? 'OAuth client (saved)' : 'First: the OAuth client'}</h3><p>In Google Cloud: <b>Google Auth Platform → Clients → Create client → Web application</b>, with this redirect address:</p><p><code>${esc(redirect)}</code></p>
<form method="post" action="/setup/client?key=${esc(key)}"><label>Client ID<input name="id" required autocomplete="off"></label><label>Client secret<input name="secret" type="password" required autocomplete="off"></label><button>Save</button></form>`);
  if (url.pathname === '/setup/client' && req.method === 'POST') {
    const f = new URLSearchParams(await readBody(req, 10000)); if (!f.get('id') || !f.get('secret')) return html(400, 'Both are needed.');
    fs.writeFileSync(at('google-client.json'), JSON.stringify({ id: f.get('id').trim(), secret: f.get('secret').trim() }), { mode: 0o600 });
    return send(res, 303, '', 'text/plain', { Location: '/setup?key=' + encodeURIComponent(key) });
  }
  if (url.pathname === '/setup/go' && req.method === 'POST') {
    const kind = url.searchParams.get('kind'), x = KINDS[kind]; if (!x || !client || !x.who(cfg)) return html(400, 'Start again from the setup link.');
    const state = crypto.randomBytes(16).toString('hex'); fs.writeFileSync(at('google-pending.json'), JSON.stringify({ state, kind, at: Date.now() }), { mode: 0o600 });
    return send(res, 303, '', 'text/plain', { Location: 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: client.id, redirect_uri: redirect, response_type: 'code', scope: x.scopes.join(' '), access_type: 'offline', prompt: 'consent', state, login_hint: x.who(cfg) }) });
  }
  if (url.pathname === '/setup/callback') {
    const p = read('google-pending.json'); if (!p || !client || Date.now() - p.at > 900000 || !same(url.searchParams.get('state'), p.state)) return html(400, '<p>That sign-in did not match. Start again from the setup link.</p>');
    if (url.searchParams.get('error')) return html(400, '<p>Google said: ' + esc(url.searchParams.get('error')) + '. Start again.</p>');
    const x = KINDS[p.kind], j = JSON.parse(G.curl(cfg.api.token, { method: 'post', payload: { code: url.searchParams.get('code') || '', client_id: client.id, client_secret: client.secret, redirect_uri: redirect, grant_type: 'authorization_code' }, muteHttpExceptions: true, timeout: 30 }).getContentText() || '{}');
    fs.rmSync(at('google-pending.json'), { force: true });
    if (!j.refresh_token) return html(400, '<p>Google did not give a lasting sign-in (' + esc(j.error_description || j.error || 'no refresh token') + '). Start again.</p>');
    let email = ''; try { email = JSON.parse(Buffer.from(String(j.id_token).split('.')[1], 'base64url').toString()).email || ''; } catch (e) { }
    if (email.toLowerCase() !== String(x.who(cfg)).toLowerCase()) return html(400, '<p>You signed in as ' + esc(email || 'an unknown account') + '. This one must be ' + esc(x.who(cfg)) + '. Start again.</p>');
    const lack = x.scopes.filter(s => /^https/.test(s) && !String(j.scope || '').split(' ').includes(s)); if (lack.length) return html(400, '<p>Not every box was ticked on the Google page. Start again and allow all of them.</p>');
    fs.writeFileSync(at(x.file), JSON.stringify({ client_id: client.id, client_secret: client.secret, refresh_token: j.refresh_token, email, at: new Date().toISOString() }), { mode: 0o600 });
    html(200, '<h2>Connected</h2><p>' + esc(email) + ' is connected for ' + x.what + '. The server restarts now. After about 10 seconds open the setup link again for the next step.</p>');
    setTimeout(() => process.kill(process.pid, 'SIGTERM'), 1000); return;
  }
  return send(res, 404, 'Not found', 'text/plain');
}
module.exports = { handleSetup, setupKey };
