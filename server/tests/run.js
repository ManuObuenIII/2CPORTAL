'use strict';
// npm test   The server and its tools against a stand-in of Google, with two small made-up apps.
// Needs a Postgres it may empty: TEST_DATABASE_URL=postgres://user:password@localhost/c2test
process.env.TZ = 'Asia/Manila';
const fs = require('fs'), os = require('os'), path = require('path'), { spawn, spawnSync } = require('child_process'), vm = require('vm');
const { Pool } = require('pg'), { start } = require('./fake-google');
const DB = process.env.TEST_DATABASE_URL; if (!DB || !/test/.test(DB)) { console.error('Set TEST_DATABASE_URL to a database with "test" in its name. It is emptied.'); process.exit(1); }
const ROOT = path.join(__dirname, '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), '2c-test-')); let bad = 0, n = 0;
const ok = (x, what, more) => { n++; if (!x) bad++; console.log((x ? '  ok: ' : '  FAIL: ') + what + (x || more === undefined ? '' : '  ' + JSON.stringify(more))); };
const wait = ms => new Promise(f => setTimeout(f, ms));
const D = (y, m, d, h, i, s) => Date.UTC(y, m - 1, d, h || 0, i || 0, s || 0) / 864e5 + 25569;

(async () => {
  const pool = new Pool({ connectionString: DB }); await pool.query('drop schema public cascade; create schema public');
  const g = await start(0), base = 'http://127.0.0.1:' + g.port, port = 20000 + process.pid % 20000;
  const cells = rows => { const c = {}; rows.forEach((r, i) => r.forEach((v, j) => { if (v !== '') c[(i + 1) + ':' + (j + 1)] = v && typeof v === 'object' ? v : { v }; })); return c; };
  const B1 = 'BOOKONE00000000000000000000001', R1 = 'REMOTE000000000000000000000001';
  g.book(B1, 'Book one', [{ title: 'Trips', cells: cells([['Name', 'Amount', 'When', 'Phone', 'Double'], ['ANA', 5, { v: D(2026, 12, 29, 14, 30, 15), nf: { type: 'DATE_TIME' } }, { v: '0918', note: 'hi' }, { v: 10, f: '=B2*2' }], ['BEN', { v: 1234.5, nf: { type: 'NUMBER', pattern: '#,##0.00' } }, { v: D(2026, 12, 30), nf: { type: 'DATE' } }, '+63', '']]) }, { title: "Lola's tab", hidden: true, cells: cells([['x']]) }]);
  g.book(R1, 'Rates of others', [{ title: 'Rates', cells: cells([['a', 1], ['b', 2], ['c', { v: 3, f: '=B1+B2' }]]) }]);
  const src = a => ({ files: [...fs.readdirSync(path.join(__dirname, 'apps', a)).map(f => ({ name: f.replace(/\.\w+$/, ''), type: /gs$/.test(f) ? 'server_js' : 'html', source: fs.readFileSync(path.join(__dirname, 'apps', a, f), 'utf8') })), { name: 'ServerMove', type: 'server_js', source: 'var moved=1;' }] });
  const S = 'application/vnd.google-apps.script'; g.files.p1 = { id: 'p1', name: 'APP ONE', mimeType: S, body: src('one') }; g.files.p2 = { id: 'p2', name: "APP 'TWO'", mimeType: S, body: src('two') };
  const setts = () => { g.files.s1 = { id: 's1', name: '2C SERVER SETTINGS APP ONE.json', mimeType: 'application/json', createdTime: 'now', body: { project: 'APP ONE', props: { KEY: 'k', MOVED_TO: 'closed' }, triggers: ['tick', 'changed'] } }; g.files.s2 = { id: 's2', name: "2C SERVER SETTINGS APP 'TWO'.json", mimeType: 'application/json', createdTime: 'now', body: { project: "APP 'TWO'", props: { DB: B1 }, triggers: [] } }; }; setts();
  fs.writeFileSync(path.join(dir, 'apps.json'), JSON.stringify({ one: { title: 'One', project: 'APP ONE', files: ['Code.gs', 'Index.html'], timers: { tick: { everyMinutes: 1 }, changed: null }, install: { changed: 'setup' }, books: ['code:BOOK_ID'], runsAs: 'mail', mail: { preadvice_: 'preadvise', preadviceAgain_: 'preadvise' } }, two: { title: 'Two', project: "APP 'TWO'", files: ['Code.gs'], timers: {}, books: ['prop:DB'], runsAs: 'owner' } }));
  for (const [f, t] of [['google.json', 'owner'], ['google-mail.json', 'mail']]) fs.writeFileSync(path.join(dir, f), JSON.stringify({ client_id: 'c', client_secret: 's', refresh_token: t }));
  const env = Object.assign({}, process.env, { DATABASE_URL: DB, DATA_DIR: dir, APPS_JSON: path.join(dir, 'apps.json'), PORT: String(port), OWNER_EMAIL: 'owner@example.com', MAIL_EMAIL: 'mail@example.com', DOMAIN: 'example.com', ALSO_DOMAIN: 'also.test', OLD_TWO: 'OLDTWO', OAUTH_TOKEN_URL: base + '/token', SHEETS_API: base, DRIVE_API: base, GMAIL_API: base, SHEETS_POLL_SECONDS: '1', SLOW_MS: '100', PACE_MS: '0', MAIL_PREADVISE: 'Pre@example.com', LIVE: '0', MAPS_API_KEY: 'x' });
  for (const k of ['http_proxy', 'https_proxy', 'HTTP_PROXY', 'HTTPS_PROXY']) delete env[k]; env.NO_PROXY = '127.0.0.1';
  const tool = (t, ...a) => new Promise(done => { const p = spawn(process.execPath, [path.join(ROOT, 'tools', t + '.js'), ...a], { env }); let o = ''; p.stdout.on('data', c => o += c); p.stderr.on('data', c => o += c); p.on('close', code => done({ code, o })); });
  let srv; const up = async live => { env.LIVE = live ? '1' : '0'; srv = spawn(process.execPath, [path.join(ROOT, 'src/server.js')], { env }); srv.log = ''; srv.stdout.on('data', c => srv.log += c); srv.stderr.on('data', c => srv.log += c); for (let i = 0; i < 100 && !/listening/.test(srv.log); i++) await wait(100); };
  const down = () => new Promise(f => { srv.on('close', f); srv.kill('SIGTERM'); });
  const http = (p, o) => fetch('http://127.0.0.1:' + port + p, o), call = async (app, fn, ...args) => (await http('/a/' + app + '/run', { method: 'POST', body: JSON.stringify({ fn, args }) })).json();
  const byHost = (host, p, h) => new Promise(done => require('http').get({ port, path: p, headers: Object.assign({ Host: host }, h) }, r => { let b = ''; r.on('data', c => b += c); r.on('end', () => done({ code: r.statusCode, b, h: r.headers })); }));
  try {
    console.log('— a cell shows as in Google (values seen in the real sheets)');
    { const sh = (v, p) => require('../src/gas').display(v, p, 'Asia/Manila');
      ok(sh(28599.8133333333, '') === '28599.81333' && sh(20.0000051553, '') === '20.00000516' && sh(28.3618837019, '') === '28.3618837' && sh(1234567890123, '') === '1234567890123' && sh(0.5, '') === '0.5', 'a number without a format shows 10 significant digits');
      ok(sh(new Date('2026-12-29T02:56:38.731Z'), 'dd/mm/yyyy hh:mm:ss') === '29/12/2026 10:56:39' && sh(new Date('2026-12-29T02:56:38.231Z'), 'dd/mm/yyyy hh:mm:ss') === '29/12/2026 10:56:38', 'a time shows rounded to the nearest second');
      ok(sh(805920, '0.00E+00') === '8.06E+05' && sh(0.000123, '0.00E+00') === '1.23E-04', 'a scientific format shows as in Google');
      const F = require('../src/formula'), cell = (r, c) => r === 28 ? 0 : '';
      ok(F.value('=S29', cell) === '' && F.value('=S28', cell) === 0 && F.value('=S29+0', cell) === 0, 'a formula that only points at an empty cell stays empty'); }
    console.log('— a tab far longer than what is filled');
    { const L = 'LONG00000000000000000000000001', H = { headers: { Authorization: 'Bearer owner' } }, grid = require('../src/grid');
      g.book(L, 'Long', [{ title: "Big 'one'", rows: 40000, cols: 8, cells: Object.assign(cells([['h1', 'h2'], ['a', 1]]), { '30000:2': { v: 'far' } }) }]);
      const read = async () => { const meta = await (await fetch(base + '/v4/spreadsheets/' + L, H)).json(), rd = grid.reader(meta.sheets[0].properties, 'Asia/Manila', base, L); let u, asked = 0; while ((u = rd.next())) { asked++; rd.add(await (await fetch(u, H)).json()); } return { o: rd.done(), asked }; };
      let x = await read(); ok(x.o.rows[1][0] === 'a' && x.o.rows[29999][1] === 'far' && x.o.maxRows === 40000 && x.asked === 5, 'a cell far below an empty stretch is still read', [x.asked, x.o.rows.length]);
      delete g.books[L].tabs[0].cells['30000:2']; x = await read(); ok(x.o.rows.length === 2 && x.o.rows[1][1] === 1 && x.o.maxRows === 40000 && x.asked === 3, 'the reading stops where the filled rows end (3 requests, not 6)', [x.asked, x.o.rows.length]); delete g.books[L]; }
    console.log('— the tools before the move');
    let r = await tool('copy-from-sheets'); ok(r.code === 1 && /get-code/.test(r.o), 'the copy says that the code comes first', r.o); setts();
    r = await tool('fetch-apps'); ok(r.code === 0 && fs.existsSync(path.join(dir, 'apps/one/Index.html')) && !fs.existsSync(path.join(dir, 'apps/one/ServerMove.gs')), 'the code comes from Drive, without the file of the old side', r.o);
    g.files.p1.body.files[0].source += '\nfunction ('; r = await tool('fetch-apps', 'one'); ok(r.code === 1 && !/function \($/.test(fs.readFileSync(path.join(dir, 'apps/one/Code.gs'), 'utf8')), 'code that does not load is refused and the old one stays', r.o); g.files.p1.body = src('one');
    g.refuse = 3; r = await tool('copy-from-sheets'); ok(r.code === 0 && /2 tabs, 4 rows/.test(r.o) && !g.files.s1 && !g.files.s2, 'sheets and settings are copied, "too many requests" is waited out, the settings files are deleted', r.o);
    ok((await pool.query("select count(*) n from app_props where k='MOVED_TO'")).rows[0].n === '0', 'the mark of the old side stays behind');
    r = await tool('copy-from-sheets', '--check'); ok(r.code === 0 && /everything is the same/.test(r.o), 'every cell shows the same as in Google', r.o);
    const w0 = g.writes; g.cell(B1, 'Trips', 'A3').v = 'BENJIE'; r = await tool('copy-from-sheets', '--check'); ok(/1 differences/.test(r.o) && /R3C1/.test(r.o), 'a cell that differs is named', r.o); g.cell(B1, 'Trips', 'A3').v = 'BEN';
    r = await tool('writeback'); ok(r.code === 1 && g.writes === w0, 'before it is live the server refuses to write to the Sheets', r.o);

    console.log('— rehearsal'); await up(false);
    ok(/REHEARSAL/.test(srv.log), 'it starts as a rehearsal', srv.log);
    r = await byHost('one.example.com', '/exec?page=x'); ok(r.code === 200 && /REHEARSAL/.test(r.b) && /One x/.test(r.b), 'the app opens on its own address, with the rehearsal banner', r.code);
    ok((await byHost('other.example.com', '/exec')).code === 404 && (await byHost('two.example.com', '/a/one/exec')).code === 404, 'other names and the test addresses are not served there');
    ok((await byHost('server.example.com', '/setup')).code === 403 && (await byHost('server.example.com', '/admin/state')).code === 403, 'the setup page and the owner page ask for the key');
    r = await byHost('one.also.test', '/exec?page=x'); ok(r.code === 200 && /One x/.test(r.b) && (await byHost('two.also.test', '/a/one/exec')).code === 404 && (await byHost('one.other.test', '/exec')).code === 404, 'the app also opens on the second set of names (ALSO_DOMAIN), and on no third one', r.code);
    { const k = fs.readFileSync(path.join(dir, 'setup-key'), 'utf8').trim(), a = await byHost('server.also.test', '/setup?key=' + k), b = await byHost('server.example.com', '/setup?key=' + k);
      ok((await byHost('server.also.test', '/setup')).code === 403 && (await byHost('server.also.test', '/a/one/exec')).code === 404 && a.code === 200 && /https:\/\/server\.also\.test\/setup\/callback/.test(a.b) && /https:\/\/server\.example\.com\/setup\/callback/.test(b.b), 'the setup page works on both, each with its own sign-in address', a.code); }
    r = await call('one', 'read'); ok(r.ok && r.v.v[1][2] === 'D' + new Date(2026, 11, 29, 14, 30, 15).getTime() && r.v.d[1][2] === '29/12/2026 14:30:15' && r.v.d[2][1] === '1,234.50' && r.v.v[2][3] === '+63' && r.v.f === '=B2*2', 'values, dates, number formats, text and formulas are read as in Google', r);
    r = await call('one', 'add', 'CARL', '7'); ok(r.v === 4 && (await call('two', 'same')).v === 4, 'a row saved in one app is there at once in the other', r);
    r = (await call('one', 'read')).v; ok(r.v[3][1] === 7 && r.d[3][3] === '0917' && r.d[3][2] === '30/12/2026 09:05:01', 'text that is a number becomes one, an apostrophe keeps the 0', r.d[3]);
    ok((await call('one', 'count')).v === 1 && (await call('one', 'count')).v === 1, 'every call starts with fresh global variables');
    ok(!(await call('one', 'secret_')).ok && !(await call('one', 'eval', '1')).ok && !(await call('one', 'nothing')).ok, 'private and unknown functions cannot be called from a page');
    r = await http('/a/one/exec', { method: 'POST', body: '{"x":3}' }); ok((await r.json()).got === 3, 'doPost answers');
    ok((await call('one', 'sister')).v === 'two got 5', 'an old Apps Script link of a sister app is answered inside the server');
    r = await call('one', 'outside'); ok(!r.ok && /Rehearsal/.test(r.error), 'a rehearsal calls no outside system', r);
    await call('one', 'mail'); r = (await pool.query('select state from outbox')).rows; ok(r.length === 1 && r[0].state === 'held' && !g.sent.length, 'a rehearsal keeps its emails', r);
    ok((await call('one', 'other')).v[2][1] === 3, 'a sheet that stays in Google is read from there'); await call('one', 'otherSet', 9); ok(g.cell(R1, 'Rates', 'B2').v === 2 && g.writes === w0, 'and a rehearsal writes nothing to Google');
    r = await call('one', 'fail'); ok(!r.ok && r.error === 'stop' && (await call('one', 'read')).v.v[1][0] === 'half', 'an error reaches the page; what was written before it stays, as in Apps Script', r);
    const before = JSON.stringify((await call('one', 'read')).v); await down(); await up(false); ok(JSON.stringify((await call('one', 'read')).v) === before, 'after a restart everything is still there');
    for (let i = 0; i < 50 && !/sheets in Google ready/.test(srv.log); i++) await wait(100);
    { const n0 = g.reads; r = await call('one', 'other'); ok(/sheets in Google ready: 1 tabs of 1 spreadsheets/.test(srv.log) && r.v[2][1] === 3 && g.reads === n0, 'a sheet in Google that was in use is read again at the start, so the first request does not wait for it', [srv.log.split('\n').filter(l => /sheets/.test(l)), g.reads - n0]); }
    g.cell(R1, 'Rates', 'A1').v = 'changed'; g.books[R1].mod = ++g.n; for (let i = 0; i < 40 && (await call('one', 'other')).v[0][0] !== 'changed'; i++) await wait(150); ok((await call('one', 'other')).v[0][0] === 'changed', 'and a change made there afterwards is still seen'); g.cell(R1, 'Rates', 'A1').v = 'a'; g.books[R1].mod = ++g.n; for (let i = 0; i < 40 && (await call('one', 'other')).v[0][0] !== 'a'; i++) await wait(150);
    srv.kill('SIGKILL'); await wait(300); await up(false); ok(JSON.stringify((await call('one', 'read')).v) === before, 'and after a crash');
    r = await Promise.all(Array.from({ length: 60 }, (_, i) => call('one', 'add', 'P' + i, i))); ok(new Set(r.map(x => x.v)).size === 60, '60 people saving at the same moment get 60 rows'); await down();

    console.log('— a sheet in Google whose rows change while its time in Drive stays (OCL\'s dispatch sheet: IMPORTRANGE)');
    { const A1 = () => g.cell(R1, 'Rates', 'A1'), warm = async () => { for (let i = 0; i < 50 && !/sheets in Google ready/.test(srv.log); i++) await wait(100); };
      const seen = async want => { for (let i = 0; i < 40 && (await call('one', 'other')).v[0][0] !== want; i++) await wait(150); return (await call('one', 'other')).v[0][0]; };
      env.SHEETS_REREAD_SECONDS = '1'; env.SHEETS_IMPORT_SECONDS = '0'; await up(false); await warm();
      A1().v = 'late'; r = await seen('late'); ok(r === 'late', 'a change that leaves the time in Drive as it was is seen after the set time', r);
      await wait(2500); let r0 = g.reads, a0 = g.asks; await wait(2500); ok(g.reads === r0 && g.asks > a0, 'while nothing changes, a tab costs one light request and is not read again', [g.reads - r0, g.asks - a0]); await down();
      env.SHEETS_REREAD_SECONDS = '0'; env.SHEETS_IMPORT_SECONDS = '1'; await up(false); await warm();
      A1().v = 'quiet'; await wait(2500); r = (await call('one', 'other')).v[0][0]; ok(r === 'late', 'with that check switched off, only the time in Drive counts', r);
      r0 = g.reads; g.books[R1].tabs[0].cells['1:4'] = { v: 'x', f: '=IMPORTRANGE("abc","Dispatching!A30000:U100000")' }; g.books[R1].mod = ++g.n; for (let i = 0; i < 40 && g.reads === r0; i++) await wait(150); await wait(300);
      A1().v = 'imported'; r = await seen('imported'); ok(r === 'imported', 'a spreadsheet with IMPORTRANGE in a used tab is checked on its own, shorter time', r);
      delete g.books[R1].tabs[0].cells['1:4']; A1().v = 'a'; g.books[R1].mod = ++g.n; await seen('a'); await down(); delete env.SHEETS_REREAD_SECONDS; delete env.SHEETS_IMPORT_SECONDS; }

    console.log('— the switch'); setts(); g.cell(B1, 'Trips', 'A2').v = 'ANA MARIE';
    r = await tool('go-live', '--check'); ok(r.code === 0 && /READY/.test(r.o), 'the last check says ready', r.o);
    r = await tool('copy-from-sheets'); ok(r.code === 0, 'the last copy replaces the rehearsal', r.o); r = await tool('copy-from-sheets', '--check'); ok(/everything is the same/.test(r.o), 'and is the same as Google again', r.o);
    r = await tool('go-live'); ok(r.code === 0 && /MARKED LIVE/.test(r.o), 'it goes live', r.o); setts(); r = await tool('copy-from-sheets'); ok(r.code === 1 && /erase/.test(r.o) && g.files.s1, 'after that a copy from Google is refused', r.o);
    await up(true); ok(/ LIVE /.test(srv.log), 'the server is live'); await http('/admin/run', { method: 'POST', headers: { 'x-admin-key': fs.readFileSync(path.join(dir, 'setup-key'), 'utf8') }, body: JSON.stringify({ app: 'one', fn: 'setup' }) });
    r = (await pool.query('select fn, spec from app_triggers order by fn')).rows; ok(r.length === 2 && r[0].spec.book === B1 && r[1].spec.everyMinutes === 1, 'its timers are the ones the old app had', r);
    r = await call('one', 'post', base + '/hop', '{"op":"ping"}', 'text/plain'); ok(r.ok && /"v":"pong"/.test(r.v), 'a POST that Google answers with a 302 gets its answer (the maps helper)', r);
    r = await call('one', 'post', base + '/echo', '{"a":1}', 'application/json'); let e = r.ok ? JSON.parse(r.v) : {}; ok(e.method === 'POST' && e.body === '{"a":1}' && e.type === 'application/json', 'a plain POST still carries its text and type', r);
    r = await call('one', 'post', base + '/echo', { a: '1', b: 'x y' }); e = r.ok ? JSON.parse(r.v) : {}; ok(e.method === 'POST' && e.body === 'a=1&b=x+y' && /x-www-form-urlencoded/.test(e.type), 'and a form', r);
    r = await call('one', 'post', base + '/echo', null); e = r.ok ? JSON.parse(r.v) : {}; ok(e.method === 'POST' && e.body === '' && e.type === '', 'a POST with nothing in it stays a POST', r);
    r = await call('one', 'put', base + '/echo'); e = r.ok ? JSON.parse(r.v) : {}; ok(e.method === 'PUT' && e.body === 'p', 'a PUT stays a PUT', r);
    r = await call('one', 'backup'); let made = g.books[r.v] || { tabs: [] }; ok(r.ok && made.tabs.length === 1 && made.tabs[0].title === 'Trips' && (made.tabs[0].cells['1:1'] || {}).v === 'Name' && Object.keys(made.tabs[0].cells).length > 8, 'a tab copied into a new spreadsheet and named there arrives in Google with its rows (the nightly backup)', [r, made.tabs.map(t => t.title), made.tabs[0] && Object.entries(made.tabs[0].cells).slice(0, 6)]);
    r = await call('one', 'count'); ok(r.ok, 'and the next request is answered', r);
    await call('one', 'mail'); for (let i = 0; i < 30 && !g.sent.length; i++) await wait(100); ok(g.sent.length === 1 && /To: client@example.com/i.test(g.sent[0]) && /From: .*mail@example.com/i.test(g.sent[0]) && /x\.csv/.test(g.sent[0]), 'an email leaves from the mailbox, once; the held one of the rehearsal does not', g.sent.length);
    const last = () => g.sent[g.sent.length - 1]; await call('one', 'ask'); ok(/From: <mail@example.com>/.test(last()), 'an address the mailbox may not use yet: the email leaves from the mailbox', last());
    r = await byHost('localhost', '/admin/state', { 'x-admin-key': fs.readFileSync(path.join(dir, 'setup-key'), 'utf8') }); ok(JSON.parse(r.b).mailAddressesNotAllowedYet.join() === 'pre@example.com', 'and the status names it');
    { const key = fs.readFileSync(path.join(dir, 'setup-key'), 'utf8'), h = await http('/a/one/run', { method: 'POST', body: JSON.stringify({ fn: 'noSuchFunctionForSpeed', args: [] }) });
      const sp = JSON.parse((await byHost('localhost', '/admin/speed', { 'x-admin-key': key })).b), row = sp.rows.find(x => x.app === 'one' && x.fn === 'noSuchFunctionForSpeed'), ask = sp.rows.find(x => x.app === 'one' && x.fn === 'ask');
      ok(/^run;dur=\d+$/.test(h.headers.get('server-timing') || '') && row && row.calls === 1 && row.errors === 1 && ask && ask.calls >= 1 && ask.errors === 0 && ask.longest >= ask.usual && sp.rows[0].total >= sp.rows[sp.rows.length - 1].total, 'every function\'s time is kept for `2c speed`, and the answer says how long the server took', JSON.stringify(sp).slice(0, 300));
      await http('/a/one/run', { method: 'POST', body: JSON.stringify({ fn: 'api', args: ['t', 'timeIn', {}] }) }); await http('/a/one/exec', { method: 'POST', body: JSON.stringify({ action: 'status', x: 1 }) }); await http('/a/one/exec', { method: 'POST', body: JSON.stringify({ x: 2 }) });
      const by = JSON.parse((await byHost('localhost', '/admin/speed', { 'x-admin-key': key })).b).rows.map(x => x.fn);
      ok(by.includes('api:timeIn') && by.includes('doPost:status') && by.includes('doPost'), 'a function that serves many actions is listed per action', by.join());
      ok((await byHost('localhost', '/admin/speed')).code === 403 && (await byHost('localhost', '/admin/speed', { 'x-admin-key': key, 'x-forwarded-for': '1.2.3.4' })).code === 403, 'the speed list asks for the key and is not given through the web'); }
    g.sendAs = ['pre@example.com']; await down(); await up(true); await call('one', 'ask'); ok(/From: <pre@example.com>/.test(last()), 'once it may, the pre-advice leaves from its own address', last());
    r = await call('one', 'thread'); ok(r.v.join() === 'mail@example.com,line@example.com', 'the script still knows its own email from the answer', r); await call('one', 'askAgain'); ok(/From: <pre@example.com>/.test(last()) && /To: line@example.com\r/.test(last()), 'a follow-up leaves from the same address and goes to the line only', last());
    await call('one', 'mail'); for (let i = 0; i < 30 && !/x\.csv/.test(last()); i++) await wait(100); ok(/From: .*<mail@example.com>/.test(last()), 'every other email still leaves from the mailbox', last());
    await call('one', 'other'); r = await call('one', 'otherSet', 9); ok(r.ok && g.cell(R1, 'Rates', 'B2').v === 9 && g.cell(R1, 'Rates', 'B3').f === '=B1+B2', 'a sheet that stays in Google gets the changed cell and keeps its formulas', r);
    g.cell(R1, 'Rates', 'A1').v = 'typed by hand'; g.books[R1].mod = ++g.n; for (let i = 0; i < 40 && (await call('one', 'other')).v[0][0] !== 'typed by hand'; i++) await wait(150); ok((await call('one', 'other')).v[0][0] === 'typed by hand', 'what a person types there is seen');
    g.books[R1].tabs[0].title = 'Named by a person'; r = await call('one', 'otherSet', 7);
    ok(r.ok && /REFUSED what was written/.test(srv.log), 'a change that Google refuses does not fail the request, and the log says so', [r, srv.log.slice(-300)]);
    r = await call('one', 'count'); ok(r.ok, 'the requests after it are answered', r); r = JSON.parse(await (await http('/health')).text()); ok(/Google refused changes to: Rates of others/.test(r.warn), 'the owner is told by the hourly check', r.warn);
    g.books[R1].tabs[0].title = 'Rates'; g.books[R1].mod = ++g.n; r = await call('one', 'other'); ok(r.ok && r.v[1][1] === 9, 'the spreadsheet is read from Google again: the scripts see what is really there', r);
    await pool.query("update app_triggers set last_run = now() - interval '2 minutes' where fn='tick'"); await down(); await up(true); for (let i = 0; i < 80 && !(await call('one', 'ticks')).v; i++) await wait(100); ok((await call('one', 'ticks')).v === '1', 'a timer runs');
    await call('one', 'add', 'AFTER', 3); r = await tool('writeback'); ok(r.code === 0, 'the copy back to the Sheets runs', r.o);
    r = await tool('copy-from-sheets', '--check'); ok(/everything is the same/.test(r.o) && g.cell(B1, 'Trips', 'E2').f === '=B2*2' && g.cell(B1, 'Trips', 'A4').v === 'AFTER' && g.cell(B1, 'Trips', 'D4').v === '0917', 'and Google shows the same as the server, formulas and text kept', r.o);
    r = await tool('writeback'); ok(/0 tabs written/.test(r.o), 'an unchanged tab is not written again', r.o);
    r = await tool('export-xlsx', B1, path.join(dir, 'x.xlsx')); const X = new (require('exceljs').Workbook)(); await X.xlsx.readFile(path.join(dir, 'x.xlsx')); ok(X.worksheets.length === 2 && X.worksheets[0].getCell('A4').value === 'AFTER' && X.worksheets[0].getCell('E2').formula === 'B2*2', 'a spreadsheet can be saved as an Excel file', r.o);
    if (require('../src/config').chrome) { r = await call('one', 'pdf'); ok(r.ok && Buffer.from(r.v).toString() === '%PDF', 'a page becomes a PDF', r); }
    await down();

    console.log('— the file for the old Apps Script projects'); const props = {}, sent = [];
    const old = (post) => { const box = { console: { log() { } }, PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; }, getProperties: () => props }) }, Session: { getActiveUser: () => ({ getEmail: () => box.me }), getEffectiveUser: () => ({ getEmail: () => 'o@x.y' }) }, HtmlService: { XFrameOptionsMode: {}, createHtmlOutput: h => ({ h, setTitle() { return this; }, addMetaTag() { return this; }, setXFrameOptionsMode() { return this; } }) }, ContentService: { MimeType: {}, createTextOutput: t => ({ t, setMimeType() { return this; } }) }, UrlFetchApp: { fetch: (u, o) => { sent.push([u, o]); return { getContentText: () => 'new' }; } }, me: 'o@x.y' }; const c = vm.createContext(box); vm.runInContext('function doGet(){return "old"} function doPost(){return "old"} function save(){return "saved"} function portalTick(){return "ran"}', c); vm.runInContext(fs.readFileSync(path.join(ROOT, 'google/ServerMove.gs'), 'utf8'), c); return box; };
    let a = old(); ok(a.doGet() === 'old' && a.save() === 'saved', 'it changes nothing until the old app is closed'); a.me = ''; let refused = false; try { a.closeOld(); } catch (e) { refused = true; } ok(refused && !props.MOVED_TO, 'a visitor of the web page cannot close it');
    a.me = 'o@x.y'; a.closeOld(); a = old(); let msg = ''; try { a.save(); } catch (e) { msg = e.message; } ok(/moved/.test(msg) && a.portalTick() === '' && /moving/.test(a.doGet({}).h), 'closed: old pages cannot save, timers are quiet, the link says it is moving');
    a.SERVER_ADDRESS = 'https://one.example.com'; a.openNew(); a = old(); ok(/href="https:\/\/one\.example\.com\/\?page=1&#38;k=2"/.test(a.doGet({ queryString: 'page=1&k=2' }).h) && a.doPost({ queryString: '', postData: { type: 'application/json', contents: '{}' } }).t === 'new' && sent[0][0] === 'https://one.example.com/exec', 'open: the old link leads to the new address with its page, and a phone that still sends to the old link reaches the new server', a.doGet({ queryString: 'page=1&k=2' }).h);
    a.reopenOld(); a = old(); ok(a.doGet() === 'old' && a.save() === 'saved', 'taken back: the old app works as before');
  } catch (e) { bad++; console.log('  FAIL: stopped by', e.stack, srv && srv.log); }
  if (srv && srv.exitCode === null) srv.kill('SIGKILL'); g.close(); await pool.end(); fs.rmSync(dir, { recursive: true, force: true });
  console.log(bad ? `\n${bad} of ${n} FAILED` : `\nAll ${n} passed`); process.exit(bad ? 1 : 0);
})();
