'use strict';
// Runs the five Apps Script projects in this process. They share the spreadsheets in memory, as they share DATABASE 2C today.
// Every request gets fresh globals (a new V8 context, about 3 ms for the portal), because Apps Script starts every call that way and
// the scripts count on it: who is signed in and what was read is kept in global variables for the length of one call.
const fs = require('fs'), path = require('path'), vm = require('vm'), crypto = require('crypto'), zlib = require('zlib');
const { Store, Book } = require('./store');
const G = require('./gas');
const { makeDrive } = require('./drive');
const { makeGoogle } = require('./google');
const { Remotes } = require('./remote');
const { makeMail } = require('./mail');
const { makeMaps } = require('./maps');
const pdf = require('./pdf');
const { unzip } = require('./unzip');

const REHEARSAL_HOSTS = /(^|\.)(googleapis\.com|generativelanguage\.googleapis\.com|openstreetmap\.org|project-osrm\.org)$/;   // what a rehearsal may call: reading maps, photos and prices

class Runtime {
  constructor(pool, opts) {
    this.pool = pool; this.opts = opts; this.started = Date.now();
    this.google = makeGoogle(opts); this.mailGoogle = makeGoogle(Object.assign({}, opts, opts.mail));
    this.store = new Store(pool); this.remotes = new Remotes(this.google, opts);
    this.apps = new Map(); this.triggers = new Map(); this.triggersDirty = new Set();
    this.mails = []; this.mailsToday = { day: '', n: 0 };
    this.cur = null;               // the call that runs now: { app, ctx, who }
    this.chainP = Promise.resolve(); this.waiting = 0;
    G.Blob.convert = (b, t) => pdf.convert(opts.chrome, b, t);
  }
  baseUrl() { return this.cur ? this.cur.app.cfg.publicUrl : ''; }
  mailToday() { const d = new Date().toDateString(); return this.mailsToday.day === d ? this.mailsToday.n + this.mails.length : this.mails.length; }

  async init() {
    await this.store.init(); const info = await this.store.load();
    this.drive = makeDrive(this); await this.drive.init();
    this.mail = makeMail(this); this.maps = makeMaps(this.opts);
    for (const cfg of Object.values(this.opts.apps)) {
      const app = { key: cfg.key, cfg, props: new Map(), propsDirty: new Map(), cache: new Map() };
      (await this.pool.query('select k, v from app_props where app=$1', [cfg.key])).rows.forEach(r => app.props.set(r.k, r.v));
      this.apps.set(cfg.key, app); app.services = this.services(app); this.loadCode(app);
    }
    (await this.pool.query('select id, app, fn, spec, last_run from app_triggers')).rows.forEach(r => this.triggers.set(r.id, { id: r.id, app: r.app, fn: r.fn, spec: r.spec, lastRun: r.last_run ? r.last_run.getTime() : 0 }));
    this.mailsToday = { day: new Date().toDateString(), n: Number((await this.pool.query("select count(*) n from outbox where made::date = now()::date and state <> 'held'")).rows[0].n) };
    this.remotes.onChange = id => { for (const t of this.triggers.values()) if (t.spec.book === id && this.opts.live) this.fire(t, { changeType: 'OTHER', source: { getId: () => id } }); };
    return info;
  }

  loadCode(app) {
    app.error = ''; app.scripts = []; app.templates = new Map(); app.version = '';
    try {
      const files = fs.readdirSync(app.cfg.dir).filter(f => /\.gs$/.test(f)).sort((a, b) => (b === 'Code.gs') - (a === 'Code.gs') || a.localeCompare(b));
      if (!files.length) throw new Error('no .gs file');
      const h = crypto.createHash('md5');
      for (const f of files) { const code = fs.readFileSync(path.join(app.cfg.dir, f), 'utf8'); h.update(code); app.scripts.push(new vm.Script(code, { filename: app.key + '/' + f })); }
      app.version = h.digest('hex').slice(0, 8);
      const ctx = this.context(app); app.allowed = ctx.__names;
    } catch (e) { app.error = String(e.message || e); app.scripts = []; app.allowed = new Set(); console.error('app', app.key, 'not loaded:', app.error); }
  }

  /** Fresh globals of an app with its code in them. */
  context(app) {
    const box = Object.assign({}, app.services); box.Date = Date; const before = new Set(Object.keys(box));
    const ctx = vm.createContext(box, { name: app.key });
    for (const s of app.scripts) s.runInContext(ctx);
    // what the page may call: the functions of the project itself whose name does not end in _
    const names = new Set(Object.keys(box).filter(k => !before.has(k) && !/_$/.test(k) && typeof box[k] === 'function'));
    return { box, ctx, __names: names };
  }

  /** Runs one function. req: { app, fn, args | json, who: 'web' | 'owner' | 'timer', event }. Inside a script only (or through call). */
  runNow(req) {
    const app = this.apps.get(req.app); if (!app) throw new Error('Unknown app: ' + req.app);
    if (app.error) throw new Error('This app is not installed on the server yet (' + app.error + ').');
    if (req.who === 'web' && !req.page && !app.allowed.has(req.fn)) throw new Error('google.script.run.' + req.fn + ' is not a function');
    const c = this.context(app), prev = this.cur; this.cur = { app, box: c.box, ctx: c.ctx, who: req.who, fn: req.fn };
    const ms = req.who === 'web' ? this.opts.webTimeoutMs : this.opts.jobTimeoutMs;
    try {
      c.box.__a = req.json === undefined ? req.args || [] : undefined; c.box.__j = req.json; c.box.__f = req.fn; if (req.code) c.box.__code = req.code;
      const how = req.code ? CODE : req.json !== undefined ? JSON_CALL : CALL;
      return how.runInContext(c.ctx, { timeout: ms });
    } catch (e) { if (e && e.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') throw new Error('Exceeded maximum execution time'); throw e; }
    finally { this.cur = prev; }
  }
  /** One request at a time, first come first served. The changes are saved before the answer leaves. */
  call(req) {
    const run = async () => {
      let v, err, bad = false; this.waiting--;
      try { v = req.then ? req.then(this.runNow(req)) : this.runNow(req); } catch (e) { err = e; bad = true; }
      await this.save();
      if (bad) throw err; return v;
    };
    this.waiting++;
    const p = this.chainP.then(run, run); this.chainP = p.catch(() => { }); return p;
  }
  inLine(fn) { const p = this.chainP.then(fn, fn); this.chainP = p.catch(() => { }); return p; }

  async save() {
    await this.store.flush();
    for (const app of this.apps.values()) if (app.propsDirty.size) {
      const list = [...app.propsDirty]; app.propsDirty.clear();
      try { for (const [k, v] of list) { if (v === null) await this.pool.query('delete from app_props where app=$1 and k=$2', [app.key, k]); else await this.pool.query('insert into app_props (app, k, v) values ($1,$2,$3) on conflict (app, k) do update set v=excluded.v', [app.key, k, v]); } }
      catch (e) { list.forEach(([k, v]) => { if (!app.propsDirty.has(k)) app.propsDirty.set(k, v); }); throw e; }
    }
    for (const id of [...this.triggersDirty]) {
      const t = this.triggers.get(id);
      if (!t) await this.pool.query('delete from app_triggers where id=$1', [id]);
      else await this.pool.query('insert into app_triggers (id, app, fn, spec, last_run) values ($1,$2,$3,$4,to_timestamp($5/1000.0)) on conflict (id) do update set spec=excluded.spec, last_run=excluded.last_run', [id, t.app, t.fn, JSON.stringify(t.spec), t.lastRun || Date.now()]);
      this.triggersDirty.delete(id);
    }
    if (this.mails.length) {
      const list = this.mails.splice(0); const d = new Date().toDateString(); if (this.mailsToday.day !== d) this.mailsToday = { day: d, n: 0 };
      for (const m of list) { await this.pool.query("insert into outbox (app, state, to_line, subject, raw, thread, sent) values ($1,$2::text,$3,$4,$5,$6, case when $2::text='sent' then now() end)", [m.app, m.state, m.to, m.subject, m.raw, m.thread || null]); if (m.state !== 'held') this.mailsToday.n++; }
      this.mail.sendWaiting().catch(e => console.error('outbox', e.message));
    }
    await this.drive.save();
    await this.remotes.flush();
  }
  fire(t, extra) {
    return this.call({ app: t.app, fn: t.fn, args: [Object.assign({ triggerUid: t.id, authMode: 'FULL' }, extra)], who: 'timer' })
      .then(() => { t.error = ''; }, e => { t.error = String(e && e.message || e); console.log(new Date().toISOString(), 'timer', t.app, t.fn, 'failed:', t.error); });
  }

  /** One app asking another by its web address is answered here: a request to ourselves would wait for itself for ever. */
  inside(url) {
    for (const a of this.apps.values()) {
      if (a.error) continue;
      if ((a.cfg.publicUrl && url.startsWith(a.cfg.publicUrl + '/')) || a.cfg.hosts.some(h => url.startsWith('https://' + h + '/')) || a.cfg.old.some(id => url.includes('/macros/s/' + id + '/')) || (a.cfg.old.length && /\/macros\/a\/[^/]+\/s\//.test(url) && a.cfg.old.some(id => url.includes(id)))) return a;
    }
    return null;
  }
  fetch(url, opt) {
    opt = opt || {}; const a = this.inside(url);
    if (a) {
      const u = new URL(url), post = String(opt.method || (opt.payload !== undefined ? 'post' : 'get')).toLowerCase() === 'post', p = opt.payload;
      const body = p && typeof p === 'object' && !p.__blob ? new URLSearchParams(p).toString() : p && p.__blob ? p.__buf.toString('utf8') : String(p || '');
      const r = this.runNow({ app: a.key, fn: post ? 'doPost' : 'doGet', page: true, who: 'web', args: [webEvent(u.searchParams, post ? body : null, opt.contentType)] });
      const text = r && r.getContent ? r.getContent() : '', buf = Buffer.from(text), hd = { 'Content-Type': (r && r.__mime) || 'text/html' };
      return { getResponseCode: () => 200, getContentText: () => text, getContent: () => G.toSigned(buf), getBlob: () => new G.Blob(buf, hd['Content-Type'], null), getHeaders: () => hd, getAllHeaders: () => hd };
    }
    if (!this.opts.live) {
      let h = ''; try { h = new URL(url).hostname; } catch (e) { }
      if (!REHEARSAL_HOSTS.test(h)) throw new Error('Rehearsal: this server does not call ' + (h || 'other systems') + ' until it is live.');
    }
    if (!opt.payload && !opt.headers && /^https?:\/\/(localhost|127\.|10\.|192\.168\.|169\.254\.|\[|metadata)/i.test(url)) throw new Error('Address unavailable: ' + url);
    return G.curl(url, opt);
  }

  // ---------------- the Apps Script services of one app ----------------
  services(app) {
    const rt = this, o = this.opts, g = {}, wraps = new Map();
    const wrap = b => { let w = wraps.get(b); if (!w) { w = G.makeSpreadsheet(b); wraps.set(b, w); } return w; };
    const openBook = id => { id = String(id || ''); const b = rt.store.book(id) || rt.remotes.open(id); return wrap(b); };
    const dv = () => new Proxy({}, { get: (t, k) => k === 'build' ? () => ({}) : function () { return this; } });
    g.SpreadsheetApp = {
      openById: openBook, openByUrl: url => openBook((/\/d\/([\w-]+)/.exec(url) || [])[1]), open: f => openBook(f.getId()),
      getActive: () => null, getActiveSpreadsheet: () => null,        // the five are projects of their own, not bound to a sheet
      flush() { }, getUi() { throw new Error('Cannot call SpreadsheetApp.getUi() from this context.'); },
      newDataValidation: dv, newRichTextValue: dv, newTextStyle: dv, newConditionalFormatRule: dv, ProtectionType: { SHEET: 'SHEET', RANGE: 'RANGE' },
      BorderStyle: {}, WrapStrategy: { WRAP: 'WRAP', CLIP: 'CLIP', OVERFLOW: 'OVERFLOW' }, DataValidationCriteria: {},
      create: name => wrap(rt.remotes.create(String(name))),
    };

    const T = 21600, C = app.cache;
    const cache = {
      get(k) { const e = C.get(String(k)); if (!e) return null; if (e[1] < Date.now()) { C.delete(String(k)); return null; } return e[0]; },
      getAll(keys) { const r = {}; (keys || []).forEach(k => { const v = cache.get(k); if (v !== null) r[k] = v; }); return r; },
      put(k, v, ttl) { v = String(v); if (v.length > 100000 && Buffer.byteLength(v) > 102400) throw new Error('Argument too large: value'); C.set(String(k), [v, Date.now() + Math.min(Math.max(Number(ttl) || 600, 1), T) * 1000]); },
      putAll(obj, ttl) { Object.keys(obj || {}).forEach(k => cache.put(k, obj[k], ttl)); }, remove(k) { C.delete(String(k)); }, removeAll(keys) { (keys || []).forEach(k => C.delete(String(k))); },
    };
    g.CacheService = { getScriptCache: () => cache, getUserCache: () => cache, getDocumentCache: () => cache };
    if (!app.sweep) app.sweep = setInterval(() => { const now = Date.now(); for (const [k, e] of C) if (e[1] < now) C.delete(k); }, 60000).unref();

    const P = app.props, props = {
      getProperty: k => P.has(String(k)) ? P.get(String(k)) : null,
      setProperty(k, v) { k = String(k); v = String(v).replace(/\u0000/g, '').toWellFormed(); if (P.get(k) !== v) { P.set(k, v); app.propsDirty.set(k, v); } return props; },
      deleteProperty(k) { k = String(k); if (P.delete(k)) app.propsDirty.set(k, null); return props; },
      getProperties() { const r = {}; P.forEach((v, k) => { r[k] = v; }); return r; },
      setProperties(obj, only) { if (only) [...P.keys()].forEach(k => { if (!(k in obj)) props.deleteProperty(k); }); Object.keys(obj || {}).forEach(k => props.setProperty(k, obj[k])); return props; },
      deleteAllProperties() { [...P.keys()].forEach(k => props.deleteProperty(k)); return props; }, getKeys: () => [...P.keys()],
    };
    g.PropertiesService = { getScriptProperties: () => props, getUserProperties: () => props, getDocumentProperties: () => props };

    const lock = () => { let held = false; return { waitLock() { held = true; }, tryLock() { held = true; return true; }, releaseLock() { held = false; }, hasLock: () => held }; };   // one call at a time: always free
    g.LockService = { getScriptLock: lock, getUserLock: lock, getDocumentLock: lock };

    const algo = { MD2: 'md5', MD5: 'md5', SHA_1: 'sha1', SHA_256: 'sha256', SHA_384: 'sha384', SHA_512: 'sha512' }, hmac = (a, v, k) => G.toSigned(crypto.createHmac(a, G.toBuf(k)).update(G.toBuf(v)).digest());
    const b64in = s => { s = String(s).replace(/\s/g, ''); if (/[^A-Za-z0-9+/=_-]/.test(s)) throw new Error('Could not decode string.'); return s; };
    g.Utilities = {
      DigestAlgorithm: Object.fromEntries(Object.keys(algo).map(k => [k, k])), Charset: { UTF_8: 'UTF-8', US_ASCII: 'US-ASCII' }, MacAlgorithm: { HMAC_SHA_256: 'sha256', HMAC_SHA_1: 'sha1', HMAC_SHA_512: 'sha512', HMAC_MD5: 'md5' },
      formatDate: G.formatDate, parseDate: G.parseDate, getUuid: () => crypto.randomUUID(),
      formatString: (f, ...a) => { let i = 0; return String(f).replace(/%(0?)(\d*)(?:\.(\d+))?([sdif%])/g, (m, z, w, p, t) => { if (t === '%') return '%'; let v = a[i++]; v = t === 's' ? String(v) : t === 'f' ? Number(v).toFixed(p === undefined ? 6 : +p) : String(Math.trunc(Number(v))); return w ? v.padStart(+w, z || ' ') : v; }); },
      base64Encode: d => G.toBuf(d).toString('base64'), base64EncodeWebSafe: d => G.toBuf(d).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'),
      base64Decode: s => G.toSigned(Buffer.from(b64in(s), 'base64')), base64DecodeWebSafe: s => G.toSigned(Buffer.from(b64in(s), 'base64')),
      newBlob: (d, type, name) => new G.Blob(d === undefined ? Buffer.alloc(0) : G.toBuf(d), type || (typeof d === 'string' ? 'text/plain' : null), name),
      computeDigest: (a, v) => G.toSigned(crypto.createHash(algo[a] || 'md5').update(G.toBuf(v)).digest()),
      computeHmacSha256Signature: (v, k) => hmac('sha256', v, k), computeHmacSignature: hmac,
      computeRsaSha256Signature: (v, pem) => G.toSigned(crypto.createSign('RSA-SHA256').update(G.toBuf(v)).sign(String(pem))),
      sleep: ms => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.min(Number(ms) || 0, 5000)); },
      gzip: (b, name) => new G.Blob(zlib.gzipSync(G.toBuf(b)), 'application/x-gzip', name || ((b && b.getName && b.getName()) ? b.getName() + '.gz' : 'archive.gz')), ungzip: b => new G.Blob(zlib.gunzipSync(G.toBuf(b), { maxOutputLength: 300e6 }), null, (b && b.__name || '').replace(/\.gz$/, '') || null),
      unzip: b => unzip(G.toBuf(b)).map(f => new G.Blob(f.data, null, f.name)), parseCsv: (s, d) => G.parseCsv(String(s), d || ','), jsonStringify: JSON.stringify, jsonParse: JSON.parse,
    };

    // a script runs as the owner of the project; the visitor of a web page is unknown to it, as today. What only sends or reads email
    // may run as the mailbox (runsAs in apps.json).
    const effective = () => app.cfg.runsAs === 'mail' ? o.mailEmail || o.ownerEmail : o.ownerEmail, user = f => ({ getEmail: f, getUserLoginId: f, toString: f });
    g.Session = { getActiveUser: () => user(() => rt.cur && rt.cur.who !== 'web' ? effective() : ''), getEffectiveUser: () => user(effective), getScriptTimeZone: () => G.TZ, getTemporaryActiveUserKey: () => '', getActiveUserLocale: () => 'en' };
    const say = (...a) => a.map(x => typeof x === 'string' ? x : x && x.stack ? String(x.stack).split('\n').slice(0, 3).join(' | ') : (() => { try { return JSON.stringify(x); } catch (e) { return String(x); } })()).join(' ').slice(0, 2000), out = l => (...a) => { const t = say(...a); if (rt.cur && rt.cur.who === 'owner') rt.said.push(t); if (l !== 'log' || process.env.LOG_SCRIPT) console.log(new Date().toISOString(), app.key, l, t); };
    rt.said = []; g.console = { log: out('log'), info: out('log'), warn: out('warn'), error: out('error'), time() { }, timeEnd() { } };
    g.Logger = { log(...a) { out('log')(...(typeof a[0] === 'string' && a.length > 1 ? [a.slice(1).reduce((s, x) => s.replace('%s', () => String(x)), a[0])] : a)); return g.Logger; }, clear() { }, getLog: () => '' };

    const html = content => {
      const h = { __html: true, title: '', metas: [], favicon: '', getContent: () => content, setContent(c) { content = String(c); return h; }, append(s) { content += s; return h; }, appendUntrusted(s) { content += esc(s); return h; }, clear() { content = ''; return h; },
        setTitle(t) { h.title = String(t); return h; }, getTitle: () => h.title, addMetaTag(n, c) { h.metas.push([String(n), String(c)]); return h; }, setXFrameOptionsMode() { return h; }, setSandboxMode() { return h; }, setFaviconUrl(u) { h.favicon = String(u); return h; }, setWidth() { return h; }, setHeight() { return h; },
        getBlob: () => new G.Blob(Buffer.from(content), 'text/html', 'page.html'), getAs: t => new G.Blob(Buffer.from(content), 'text/html', 'page.html').getAs(t) };
      return h;
    };
    const file = name => { name = String(name).replace(/\.html$/, ''); if (!/^[\w-]+$/.test(name)) throw new Error('No HTML file named ' + name + ' was found.'); try { return fs.readFileSync(path.join(app.cfg.dir, name + '.html'), 'utf8'); } catch (e) { throw new Error('No HTML file named ' + name + ' was found.'); } };
    const template = (src, name) => {
      const t = { evaluate() { let s = app.templates.get(src); if (!s) { s = new vm.Script(compile(src), { filename: app.key + '/' + (name || 'template') }); app.templates.set(src, s); } const b = rt.cur.box, keep = b.__t; b.__t = t; b.__esc = esc; try { return html(s.runInContext(rt.cur.ctx)); } finally { b.__t = keep; } }, getRawContent: () => src };
      return t;
    };
    g.HtmlService = { createHtmlOutputFromFile: n => html(file(n)), createHtmlOutput: s => html(s && s.getDataAsString ? s.getDataAsString() : String(s || '')), createTemplateFromFile: n => template(file(n), n), createTemplate: s => template(String(s)), XFrameOptionsMode: { ALLOWALL: 'ALLOWALL', DEFAULT: 'DEFAULT' }, SandboxMode: { IFRAME: 'IFRAME', NATIVE: 'NATIVE', EMULATED: 'EMULATED' } };
    const MT = { JSON: 'application/json', TEXT: 'text/plain', JAVASCRIPT: 'application/javascript', CSV: 'text/csv', XML: 'application/xml' };
    g.ContentService = { MimeType: MT, createTextOutput: s => { let c = String(s === undefined ? '' : s); const x = { __mime: 'text/plain', getContent: () => c, setContent(v) { c = String(v); return x; }, append(v) { c += v; return x; }, setMimeType(m) { x.__mime = m; return x; }, getMimeType: () => x.__mime, downloadAsFile(n) { x.__file = n; return x; } }; return x; } };
    g.MimeType = { PDF: 'application/pdf', HTML: 'text/html', PLAIN_TEXT: 'text/plain', JPEG: 'image/jpeg', PNG: 'image/png', GIF: 'image/gif', CSV: 'text/csv', JSON: 'application/json', ZIP: 'application/zip', FOLDER: 'application/vnd.google-apps.folder', GOOGLE_SHEETS: 'application/vnd.google-apps.spreadsheet', GOOGLE_DOCS: 'application/vnd.google-apps.document', MICROSOFT_EXCEL: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };

    g.UrlFetchApp = { fetch: (url, opt) => rt.fetch(String(url), opt), fetchAll: list => list.map(r => typeof r === 'string' ? rt.fetch(r) : rt.fetch(String(r.url), r)), getRequest: (url, opt) => Object.assign({ url }, opt || {}) };

    const trig = t => ({ getHandlerFunction: () => t.fn, getUniqueId: () => t.id, getTriggerSource: () => t.spec.book ? 'SPREADSHEETS' : 'CLOCK', getEventType: () => t.spec.book ? 'ON_CHANGE' : 'CLOCK', getTriggerSourceId: () => t.spec.book || null });
    const make = (fn, spec) => { if ([...rt.triggers.values()].filter(t => t.app === app.key).length >= 20) throw new Error('This script has too many triggers.'); const t = { id: 'T' + crypto.randomBytes(8).toString('hex'), app: app.key, fn, spec, lastRun: Date.now() }; rt.triggers.set(t.id, t); rt.triggersDirty.add(t.id); return trig(t); };
    const builder = fn => {
      const s = {}, tb = { create: () => make(fn, s) }, set = (n, f) => { tb[n] = (...a) => { f(...a); return tb; }; };
      ['everyMinutes', 'everyHours', 'everyDays', 'everyWeeks', 'atHour', 'nearMinute'].forEach(k => set(k, n => { s[k] = n; })); set('onWeekDay', d => { s.weekDay = d; s.everyWeeks = s.everyWeeks || 1; }); set('inTimezone', () => { }); set('after', ms => { s.at = Date.now() + ms; }); set('at', d => { s.at = d.getTime(); });
      const sheet = id => { const ev = { create: () => make(fn, { book: String(id && id.getId ? id.getId() : id) }) }; return { onChange: () => ev, onEdit: () => ev, onOpen: () => ev, onFormSubmit: () => ev }; };
      return { timeBased: () => tb, forSpreadsheet: sheet };
    };
    g.ScriptApp = {
      getProjectTriggers: () => [...rt.triggers.values()].filter(t => t.app === app.key).map(trig), getUserTriggers: () => g.ScriptApp.getProjectTriggers(), newTrigger: fn => builder(String(fn)),
      deleteTrigger: t => { const id = t && t.getUniqueId(); if (id && rt.triggers.delete(id)) rt.triggersDirty.add(id); },
      getOAuthToken: () => rt.google.token(), getService: () => ({ getUrl: () => app.cfg.publicUrl + '/exec', isEnabled: () => true }), getScriptId: () => '2c-server-' + app.key, invalidateAuth() { },
      AuthMode: { FULL: 'FULL', LIMITED: 'LIMITED', NONE: 'NONE' }, EventType: { CLOCK: 'CLOCK', ON_CHANGE: 'ON_CHANGE' }, WeekDay: Object.fromEntries(DAYS.map(d => [d, d])),
    };
    g.DriveApp = this.drive.DriveApp; g.Maps = this.maps; g.MailApp = this.mail.mailApp(app.key); g.GmailApp = this.mail.gmailApp(app.key); g.Browser = { msgBox() { }, Buttons: {} };
    return g;
  }
}
const DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CALL = new vm.Script('(function(){var f=__f,a=__a;delete globalThis.__f;delete globalThis.__a;delete globalThis.__j;return globalThis[f].apply(null,a)})()', { filename: 'call' });
// from a page: the arguments and the answer travel as JSON, and undefined becomes null, as google.script.run does
const JSON_CALL = new vm.Script('(function(){var f=__f,a=JSON.parse(__j);delete globalThis.__f;delete globalThis.__a;delete globalThis.__j;var v=globalThis[f].apply(null,a);return v===undefined?"null":JSON.stringify(v)})()', { filename: 'call' });
const CODE = new vm.Script('(0,eval)("(function(){"+__code+"\\n})()")', { filename: 'call' });
/** <? code ?>, <?= escaped ?>, <?!= raw ?> */
function compile(src) {
  let js = 'var __o="";with(__t){', i = 0; const re = /<\?(!?=)?([\s\S]*?)\?>/g; let m;
  while ((m = re.exec(src))) { js += '__o+=' + JSON.stringify(src.slice(i, m.index)) + ';'; const c = m[2].trim().replace(/;$/, ''); js += m[1] === '!=' ? '__o+=String(' + c + ');' : m[1] ? '__o+=__esc(' + c + ');' : m[2] + '\n'; i = re.lastIndex; }
  return '(function(){' + js + '__o+=' + JSON.stringify(src.slice(i)) + ';}return __o})()';
}
/** The event of doGet and doPost */
function webEvent(q, body, type) {
  const parameter = {}, parameters = {}; for (const [k, v] of q) { if (!(k in parameter)) parameter[k] = v; (parameters[k] = parameters[k] || []).push(v); }
  const e = { parameter, parameters, queryString: q.toString(), contextPath: '', contentLength: body === null ? -1 : Buffer.byteLength(body) };
  if (body !== null) { e.postData = { contents: body, type: type || 'text/plain', length: Buffer.byteLength(body), name: 'postData' }; if (/x-www-form-urlencoded/.test(type || '')) for (const [k, v] of new URLSearchParams(body)) { if (!(k in parameter)) parameter[k] = v; (parameters[k] = parameters[k] || []).push(v); } }
  return e;
}
module.exports = { Runtime, webEvent };
