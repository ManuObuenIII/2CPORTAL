'use strict';
process.env.TZ = 'Asia/Manila';
// The 2C server: the portal, the yard dashboard, MyMekaniko, the security portal and the calculator, each on its own address
// (portal.<domain>, yard.<domain>, …) or under /a/<app> for tests.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const { Pool } = require('pg');
const cfg = require('./config');
const { Runtime, webEvent } = require('./runtime');
const { Scheduler, nextRun } = require('./scheduler');
const { handleSetup, setupKey } = require('./setup');
const page = require('./page');
const { startRadio } = require('./radio');

const pool = new Pool({ connectionString: cfg.databaseUrl, max: 5 }); pool.on('error', e => console.error('database', e.message));
const rt = new Runtime(pool, cfg), stats = { requests: 0, errors: 0, slow: 0 };
const times = new Map();      // how long each function took since the start, for `2c speed`
function took(app, fn, ms, failed) {
  if (!/^[A-Za-z_$][\w$]{0,60}(:[A-Za-z_][\w.-]{0,40})?$/.test(fn)) return;
  const k = app + ' ' + fn; let s = times.get(k);
  if (!s) { if (times.size >= 3000) return; times.set(k, s = { app, fn, n: 0, sum: 0, max: 0, errors: 0, last: [] }); }
  s.n++; s.sum += ms; if (ms > s.max) s.max = ms; if (failed) s.errors++; s.last.push(ms); if (s.last.length > 300) s.last.shift();
}
function speed() {
  const at = (a, p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
  return [...times.values()].map(s => { const a = s.last.slice().sort((x, y) => x - y); return { app: s.app, fn: s.fn, calls: s.n, usual: at(a, 0.5), slow: at(a, 0.9), longest: s.max, total: s.sum, errors: s.errors }; })
    .sort((x, y) => y.total - x.total);
}
const zipped = new Map();      // the big pages, packed once
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Max-Age': '86400' };

function send(res, code, body, type, extra) {
  const h = Object.assign({ 'Content-Type': type || 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' }, extra || {});
  let buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body));
  if (buf.length > 1024 && /gzip/.test(String(res.req.headers['accept-encoding'] || '')) && /json|text|javascript/.test(h['Content-Type'])) {
    if (buf.length > 200000 && /html/.test(h['Content-Type'])) { const k = crypto.createHash('md5').update(buf).digest('hex'); let z = zipped.get(k); if (!z) { z = zlib.gzipSync(buf, { level: 7 }); zipped.set(k, z); if (zipped.size > 24) zipped.delete(zipped.keys().next().value); } buf = z; }
    else buf = zlib.gzipSync(buf, { level: 4 });
    h['Content-Encoding'] = 'gzip';
  }
  h['Content-Length'] = buf.length; res.writeHead(code, h); res.end(buf);
}
function readBody(req, limit) {
  return new Promise((ok, no) => {
    const list = []; let n = 0;
    req.on('data', c => { n += c.length; if (n > limit) { no(Object.assign(new Error('Request too large'), { status: 413 })); req.destroy(); } else list.push(c); });
    req.on('end', () => ok(Buffer.concat(list).toString('utf8'))); req.on('error', no);
  });
}
const plain = e => String(e && e.message || e);
const banner = () => cfg.live ? '' : 'REHEARSAL on the new server. Nothing here changes the real sheets, and no email is sent.';
// One function that serves many actions (MyMekaniko's api(token, action, …), a posted {fn} or {action}) is listed per action
const named = (fn, args) => fn === 'api' && Array.isArray(args) && typeof args[1] === 'string' && /^[A-Za-z_][\w.-]{0,40}$/.test(args[1]) ? fn + ':' + args[1] : fn;
const posted = body => { const m = /"(?:fn|action)"\s*:\s*"([A-Za-z_][\w.-]{0,40})"/.exec(String(body || '').slice(0, 400)); return m ? 'doPost:' + m[1] : 'doPost'; };
async function timed(app, fn, f, as) {
  const t0 = Date.now(), w = rt.waiting; stats.requests++;
  let failed = false;
  try { return await f(); } catch (e) { stats.errors++; failed = true; throw e; }
  finally { const ms = Date.now() - t0; took(app, String(as || fn), ms, failed); if (ms > 3000) { stats.slow++; console.log(new Date().toISOString(), 'slow', app, fn, ms + 'ms', w ? w + ' were waiting' : ''); } }
}

async function appRequest(app, base, p, req, res, url) {
  const a = rt.apps.get(app);
  if (req.method === 'OPTIONS') return send(res, 204, '', 'text/plain', CORS);
  if (req.method === 'POST' && p === '/run') {      // google.script.run
    if (rt.waiting > 300) return send(res, 503, JSON.stringify({ ok: false, error: 'The server is busy. Try again in a moment.' }));
    let q; try { q = JSON.parse(await readBody(req, 60 * 1048576)); } catch (e) { return send(res, e.status || 400, JSON.stringify({ ok: false, error: 'The request could not be read.' })); }
    const t0 = Date.now();
    let out; try { out = '{"ok":true,"v":' + await timed(app, q.fn, () => rt.call({ app, fn: String(q.fn), json: JSON.stringify(Array.isArray(q.args) ? q.args : []), who: 'web' }), named(String(q.fn), q.args)) + '}'; }
    catch (e) { out = JSON.stringify({ ok: false, error: plain(e) }); }
    return send(res, 200, out, undefined, { 'Server-Timing': 'run;dur=' + (Date.now() - t0) });      // the browser's tools show the server's own share of the wait
  }
  if (p === '/' || p === '/exec' || p === '/dev') {
    if (a.error) return send(res, 503, 'This app is not on the server yet.', 'text/plain');
    const post = req.method === 'POST'; if (!post && req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, '', 'text/plain');
    if (p === '/' && !post) { res.writeHead(302, { Location: base + '/exec' + url.search, 'Cache-Control': 'no-store' }); return res.end(); }
    const body = post ? await readBody(req, 60 * 1048576) : null, fn = post ? 'doPost' : 'doGet';
    let r; try { r = await timed(app, fn, () => rt.call({ app, fn, page: true, args: [webEvent(url.searchParams, body, req.headers['content-type'])], who: 'web' }), post ? posted(body) : fn); }
    catch (e) { return send(res, 200, post ? JSON.stringify({ ok: false, error: plain(e) }) : '<!DOCTYPE html><meta charset="utf-8"><p style="font:16px system-ui;margin:40px">' + plain(e).replace(/</g, '&lt;') + '</p>', post ? undefined : 'text/html; charset=utf-8', CORS); }
    if (r && r.__html) return send(res, 200, page.build(r, base, url.search, banner()), 'text/html; charset=utf-8');
    if (r && r.getContent) return send(res, 200, r.getContent(), r.__mime + '; charset=utf-8', Object.assign({}, CORS, r.__file ? { 'Content-Disposition': `attachment; filename="${encodeURIComponent(r.__file)}"` } : {}));
    return send(res, 200, '', 'text/plain');
  }
  if (req.method === 'GET' && p.startsWith('/drive/')) {      // files made before the server was live
    const f = rt.drive.localFile(decodeURIComponent(p.slice(7))); if (!f) return send(res, 404, 'Not found', 'text/plain');
    const safe = /^(image\/(png|jpeg|gif|webp)|application\/pdf)$/.test(f.meta.mime || ''); return send(res, 200, fs.readFileSync(f.path), safe ? f.meta.mime : 'application/octet-stream', { 'Content-Security-Policy': 'sandbox' });
  }
  return send(res, 404, 'Not found', 'text/plain');
}

// Commands of the owner (`2c run …`): only from the machine itself, with the setup key
async function admin(req, res) {
  const ip = String(req.socket.remoteAddress || '');
  if (!/^(127\.0\.0\.1|::1|::ffff:127\.0\.0\.1)$/.test(ip) || req.headers['x-forwarded-for'] || req.headers['x-admin-key'] !== setupKey(cfg)) return send(res, 403, JSON.stringify({ ok: false, error: 'forbidden' }));
  const q = JSON.parse(await readBody(req, 1048576)), t0 = Date.now(); rt.said.length = 0;
  try {
    if (q.reload) { await rt.inLine(() => { for (const a of rt.apps.values()) rt.loadCode(a); }); return send(res, 200, JSON.stringify({ ok: true, v: state().apps })); }
    let v = await rt.call({ app: q.app, fn: q.fn, args: q.args || [], code: q.code, who: 'owner' }); if (v && typeof v.getContent === 'function') v = v.getContent();
    send(res, 200, JSON.stringify({ ok: true, ms: Date.now() - t0, v: v === undefined ? null : v, log: rt.said }));
  } catch (e) { send(res, 200, JSON.stringify({ ok: false, ms: Date.now() - t0, error: e && e.stack || String(e), log: rt.said })); }
}
const state = () => ({
  live: cfg.live, google: cfg.googleRefreshToken ? 'connected' : 'NOT connected', mail: cfg.mail.googleRefreshToken ? 'connected' : 'NOT connected', mailAddressesNotAllowedYet: rt.mail.missing(), maps: cfg.mapsHelperUrl ? 'helper' : cfg.mapsKey ? 'key' : 'NOT set', chrome: !!cfg.chrome,
  apps: Object.fromEntries([...rt.apps.values()].map(a => [a.key, a.error ? 'ERROR ' + a.error : { code: a.version, settings: a.props.size, address: a.cfg.publicUrl }])),
  sheetsHere: [...rt.store.books.values()].map(b => b.name + ' (' + b.sheets.length + ' tabs)'), sheetsInGoogle: [...rt.remotes.books.values()].map(b => b.name + (b.readAt ? ' (cells read ' + new Date(b.readAt).toLocaleTimeString('en-GB', { timeZone: 'Asia/Manila' }) + ')' : '') + (b.error ? ' ERROR ' + b.error : '')),
  sheetChangesGoogleRefused: rt.remotes.lostWrites.length ? rt.remotes.lostWrites.map(x => x.name + ': ' + x.changes + ' changes at ' + new Date(x.at).toLocaleString('en-GB', { timeZone: 'Asia/Manila' }) + ', ' + x.why) : undefined,
  timers: [...rt.triggers.values()].map(t => ({ app: t.app, fn: t.fn, next: isFinite(nextRun(t)) ? new Date(nextRun(t)).toString().slice(0, 21) : 'when its sheet changes', error: t.error || undefined })),
});

async function handle(req, res) {
  const url = new URL(req.url, 'http://x'), host = String(req.headers.host || '').split(':')[0].toLowerCase(); let p = url.pathname.replace(/\/+$/, '') || '/';
  if (p === '/health') { const bad = (await pool.query("select count(*) filter (where state='failed') f, count(*) filter (where state='sending' and made < now() - interval '1 hour') s, count(*) filter (where state='wait' and made < now() - interval '1 hour') w from outbox")).rows[0]; const errs = [...rt.apps.values()].filter(a => a.error).map(a => a.cfg.title), sheets = [...rt.remotes.books.values()].filter(b => b.error).map(b => b.name), timers = [...rt.triggers.values()].filter(t => t.error).map(t => t.app + ' ' + t.fn); const lostW = [...new Set(rt.remotes.lostWrites.filter(x => Date.now() - x.at < 26 * 3600000).map(x => x.name))];
    const warn = !cfg.live ? '' : [errs.length && 'Not running: ' + errs.join(', ') + '.', sheets.length && 'Google Sheets that cannot be read or written: ' + sheets.join(', ') + '.', lostW.length && 'Google refused changes to: ' + lostW.join(', ') + '.', timers.length && 'Timers that failed: ' + timers.join(', ') + '.', (+bad.f || +bad.s || +bad.w) && 'Emails not sent: ' + (+bad.f + +bad.s + +bad.w) + '.', (!cfg.googleRefreshToken || !cfg.mail.googleRefreshToken) && 'A Google sign-in is missing.'].filter(Boolean).join(' ');
    return send(res, 200, JSON.stringify({ ok: true, warn, live: cfg.live, up: Math.round((Date.now() - rt.started) / 1000), ...stats, waiting: rt.waiting, mail: bad, appErrors: [...rt.apps.values()].filter(a => a.error).length, sheetErrors: [...rt.remotes.books.values()].filter(b => b.error).length, memMB: Math.round(process.memoryUsage().rss / 1048576) })); }
  if (p === '/admin/run' && req.method === 'POST') return admin(req, res);
  if (p === '/admin/speed') { if (req.headers['x-admin-key'] !== setupKey(cfg) || req.headers['x-forwarded-for']) return send(res, 403, 'no', 'text/plain'); return send(res, 200, JSON.stringify({ since: new Date(rt.started).toString().slice(0, 21), rows: speed() })); }
  if (p === '/admin/state') { if (req.headers['x-admin-key'] !== setupKey(cfg) || req.headers['x-forwarded-for']) return send(res, 403, 'no', 'text/plain'); return send(res, 200, JSON.stringify(state(), null, 1)); }
  for (const a of rt.apps.values()) if (a.cfg.hosts.includes(host)) return appRequest(a.key, '', p, req, res, url);
  const onAdmin = host === cfg.adminHost || (!!cfg.adminAlso && host === cfg.adminAlso);
  if (!cfg.adminHost || onAdmin || /^(localhost|127\.0\.0\.1)$/.test(host)) {
    if (p === '/setup' || p.startsWith('/setup/')) return handleSetup(req, res, url, cfg, send, readBody);
    const m = /^\/a\/([a-z]+)(\/.*)?$/.exec(p); if (m && rt.apps.has(m[1]) && (!cfg.adminHost || !onAdmin)) return appRequest(m[1], '/a/' + m[1], m[2] || '/', req, res, url);
  }
  return send(res, 404, 'Not found', 'text/plain');
}

(async () => {
  const t0 = Date.now(), info = await rt.init(); let stopping = false;
  console.log(new Date().toISOString(), cfg.live ? 'LIVE' : 'REHEARSAL', JSON.stringify(info), 'ready in', Date.now() - t0, 'ms');
  const server = http.createServer((req, res) => { handle(req, res).catch(e => { console.error(e); try { if (!res.headersSent) send(res, e.status || 500, JSON.stringify({ ok: false, error: 'Server error' })); } catch (x) { } }); });
  server.keepAliveTimeout = 65000; server.listen(cfg.port, process.env.LISTEN || '127.0.0.1', () => console.log('listening on', cfg.port));
  if (cfg.live) new Scheduler(rt).start();
  // the live radio of the portal, in a thread of its own; who somebody is, the portal says (a private function: no page can call it)
  if (rt.apps.has('portal')) startRadio(cfg.radioPort, token => rt.call({ app: 'portal', fn: 'radioLive_', json: JSON.stringify([token]), who: 'web', page: true }), () => !stopping);
  // the sheets that stay in Google and were in use before the stop are read again now, in the background, so that no request waits for them
  rt.remotes.warm(pool, f => rt.inLine(f)).then(i => { if (i.tabs) console.log(new Date().toISOString(), 'sheets in Google ready:', i.tabs, 'tabs of', i.books, 'spreadsheets in', i.ms, 'ms'); }, e => console.error('sheets', e.message));
  let polling = false; setInterval(async () => { if (polling) return; polling = true; try { await rt.remotes.poll(f => rt.inLine(f)); await rt.remotes.remember(pool); } catch (e) { console.error('sheets', e.message); } polling = false; }, cfg.sheetsPollSeconds * 1000).unref();
  const stop = async () => { stopping = true; console.log('stopping'); server.close(); try { await rt.chainP; await rt.save(); await rt.remotes.remember(pool); } catch (e) { console.error(e); } process.exit(0); };
  process.on('SIGTERM', stop); process.on('SIGINT', stop);
})().catch(e => { console.error(e); process.exit(1); });
