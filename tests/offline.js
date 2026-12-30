// Update 84: the 2C Driver page on GitHub Pages keeps the driver app on the device and opens it without signal.
// The page (driver/index.html, made by docs/make_pages.py) is served from this computer at localhost; the Apps Script web app is a stand-in:
// GET …/exec?page=app&raw=1 and POST …/exec (doPost) are answered by the real Code.gs running here in Node on the made-up sheet (mock.js, seed.js).
//   node offline.js        screenshots in shots/o*.png
const fs = require('fs'), vm = require('vm'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
global.window = global;
vm.runInThisContext(fs.readFileSync('mock.js', 'utf8'));
vm.runInThisContext(fs.readFileSync('seed.js', 'utf8'));
vm.runInThisContext(fs.readFileSync('../app/Code.gs', 'utf8'));
global.__memoCheck = undefined;
setupPortal(); DRIVER_STARTS_TRIPS = true; OFFICE_ONLY_TRIP_TYPES = []; PRETRIP_ON = false; LIVE_ON = false;
global.__indexHtml = fs.readFileSync('../app/Index.html', 'utf8');
const ROOT = path.resolve('..'), MP = fs.readFileSync('../docs/make_pages.py', 'utf8'), API = (MP.match(/^USE_NEW = True/m) ? MP.match(/NEW_URL = '([^']+)'/) : MP.match(/APP_URL = '([^']+)'/) || [])[1];      // the server every page opens: the new one after the switch
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
let calls = [], down = false, slowFn = {}, refuse = {};
(async () => {
  await new Promise(res => srv.listen(0, res));
  const BASE = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Manila', geolocation: { latitude: 14.59, longitude: 120.97 }, permissions: ['geolocation'], serviceWorkers: 'allow' });
  await ctx.addInitScript(() => { try { localStorage.setItem('2c_prof_snooze', String(Date.now())); } catch (e) {} });
  // the stand-in for Apps Script, at the address of the real deployment
  await ctx.route(u => String(u).indexOf(API) === 0, async route => {
    const rq = route.request(), H = { 'Access-Control-Allow-Origin': '*' };
    if (down) return route.abort('internetdisconnected');
    if (rq.method() === 'POST') {
      const fn = JSON.parse(rq.postData()).fn; calls.push(fn);
      if (slowFn[fn]) await new Promise(r => setTimeout(r, slowFn[fn]));
      if (refuse[fn]) return route.fulfill({ status: 200, headers: H, contentType: 'application/json', body: JSON.stringify({ ok: false, error: refuse[fn] }) });
      const out = doPost({ postData: { contents: rq.postData() || '' } });
      return route.fulfill({ status: 200, headers: H, contentType: 'application/json', body: out.getContent() });
    }
    const u = new URL(rq.url()), e = { parameter: Object.fromEntries(u.searchParams) }, out = doGet(e);
    if (out.getMimeType) return route.fulfill({ status: 200, headers: H, contentType: 'text/plain', body: out.getContent() });
    return route.fulfill({ status: 200, headers: H, contentType: 'text/html', body: '<html><body><h1 id="legacy">Apps Script page (as before)</h1></body></html>' });
  });
  await ctx.route(/unpkg\.com|googleapis|gstatic|openstreetmap|cdnjs/, r => r.abort());
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  const F = () => p.frame({ name: '' }) && p.frames().find(f => f !== p.mainFrame());
  const fr = async () => { for (let i = 0; i < 50; i++) { const f = p.frames().find(x => x !== p.mainFrame()); if (f) { try { if (await f.evaluate(() => !!document.getElementById('loginView'))) return f; } catch (e) {} } await p.waitForTimeout(100); } return null; };

  // 1. first opening, with signal: the app comes from the server, is kept, and runs on this site with doPost
  await p.goto(BASE + 'driver/');
  let f = await fr();
  ok(!!f, 'the 2C Driver page opens the app inside (from the copy fetched from the server)');
  ok(await p.evaluate(() => !document.getElementById('app').getAttribute('src') || document.getElementById('app').getAttribute('src') === 'about:blank'), 'the frame holds the kept app (srcdoc), not the Apps Script page');
  ok(await f.evaluate(() => window.__2C_OFFLINE_APP === true && location.protocol !== 'https:' || window.__2C_OFFLINE_APP === true), 'inside, google.script.run is the stand-in that calls doPost');
  ok(calls.indexOf('apiPing') > -1, 'the page asked apiPing first: ' + calls.join(', '));
  await f.waitForSelector('#loginView:not([hidden])');
  await f.fill('#liId', '2c-0001'); await f.fill('#liPw', '000000'); await f.click('#liBtn');
  await f.waitForSelector('#appView:not([hidden])', { timeout: 15000 });
  await f.waitForSelector('#pwNew'); await f.fill('#pwNew', 'secret1'); await f.fill('#pwNew2', 'secret1'); await f.click('#pwGo');
  await p.waitForTimeout(1200);
  const name = (await f.textContent('#hName')).trim();
  ok(name === 'JUAN DELA CRUZ' && calls.indexOf('portalSignIn') > -1 && calls.indexOf('changePassword') > -1, 'log-in, password change and the start of the app went through doPost: ' + name);
  await p.screenshot({ path: 'shots/o1-online.png' });
  const kept = await p.evaluate(async (suf) => { const c = await caches.open('2c-app'); const r = await c.match('./app-v1' + suf); return r ? (await r.text()).slice(0, 40) : ''; }, /^USE_NEW = True/m.test(MP) ? '-new' : '');      // one kept copy per server
  ok(/^<!--2C-RAW \d+-->/.test(kept), 'the app is kept on the device (Cache Storage "2c-app"): ' + kept.slice(0, 20));
  await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 10000 }).catch(() => {});
  ok(await p.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller)), 'the service worker keeps the page itself');
  // a tap with signal
  await f.evaluate(() => { app.plate = app.plate || 'NAA 1234'; });
  const rowsBefore = tab_('DRIVER STATUS').getLastRow();

  // 2. no signal: the page and the app open from the device, with the screen the phone saved
  down = true; await ctx.setOffline(true);
  await p.reload(); f = await fr();
  ok(!!f, 'without signal the 2C Driver page still opens the app');
  await f.waitForSelector('#appView:not([hidden])', { timeout: 15000 }).catch(() => {});
  ok((await f.textContent('#hName')).trim() === 'JUAN DELA CRUZ', 'and shows the saved screen of the driver, logged in');
  ok(/Walang signal/.test(await f.textContent('#netLine')), 'the line says there is no signal: ' + (await f.textContent('#netLine')).trim());
  // a status tap and a repair request without signal: both wait on the phone
  const btn = await f.$('#nextBtns button');
  if (btn) { await btn.click(); await p.waitForTimeout(600);
    if (await f.$('#ntTypes')) { await f.click('#ntTypes button[data-t="PORT_TALA"]'); await f.fill('#ntPickup', 'MICT'); const d = await f.$('#ntDrop'); if (d && await d.isVisible()) await d.fill('TALA CONTAINER YARD'); await f.click('#ntGo'); await p.waitForTimeout(800); }
    const cf = await f.$('#cfGo'); if (cf) { await cf.click(); await p.waitForTimeout(600); } }
  const q1 = await f.evaluate(() => outbox().length);
  ok(q1 >= 1, 'a status tap without signal goes in the line of the phone (' + q1 + ')');
  await p.screenshot({ path: 'shots/o2-offline.png' });

  // 3. signal again: what waited is sent
  down = false; await ctx.setOffline(false);
  await f.evaluate(() => { window.dispatchEvent(new Event('online')); flush(); });
  await p.waitForTimeout(2500);
  ok(await f.evaluate(() => outbox().length) === 0 && tab_('DRIVER STATUS').getLastRow() > rowsBefore, 'with signal again the line is sent and saved in DRIVER STATUS (' + (tab_('DRIVER STATUS').getLastRow() - rowsBefore) + ' row)');

  // 4. "Submitted" at once (MANU: "show submitted even though it is still encoding on the background"): with a slow portal a repair request closes at once
  slowFn = { submitMaintenanceRequest: 2500 };
  const mrows = (tab_('MAINTENANCE REQUESTS') || { getLastRow: () => 0 }).getLastRow();
  await f.evaluate(() => $('repairBtn').click()); await p.waitForTimeout(300);
  await f.click('#mtCat button'); await f.click('#mtUrg button'); await f.fill('#mtDesc', 'Gulong sa likod (test)');
  const t0 = Date.now(); await f.click('#mtGo');
  await f.waitForFunction(() => !document.querySelector('#sheetRoot .sheet'), null, { timeout: 2000 }).catch(() => {});
  const closedIn = Date.now() - t0, toastTxt = await f.evaluate(() => Array.from(document.querySelectorAll('.toast')).map(t => t.textContent).join(' | '));
  ok(closedIn < 1500 && /Naipasa ang repair request/.test(toastTxt), 'a repair request closes at once with "✓ Naipasa" while the portal is still saving (' + closedIn + ' ms): ' + toastTxt);
  ok(/ipinapadala/.test(await f.textContent('#netLine')), 'the line shows what is on its way: ' + (await f.textContent('#netLine')).trim());
  await p.screenshot({ path: 'shots/o3-submitted.png' });
  await p.waitForTimeout(3500);
  ok((tab_('MAINTENANCE REQUESTS') || { getLastRow: () => 0 }).getLastRow() === mrows + 1 && await f.evaluate(() => BG.n === 0 && !localStorage.getItem('2c_bg_fly') || localStorage.getItem('2c_bg_fly') === '{}'), 'then it is saved once, and nothing is left on its way');
  // a refusal brings the form back as it was, with the reason
  slowFn = {}; refuse = { requestCashAdvance: 'Test: may bukas pang cash advance.' };
  await f.evaluate(() => { const t = document.querySelector('.tabs button[data-go="pay"]'); if (t) t.click(); $('caBtn').click(); }); await p.waitForTimeout(300);
  await f.fill('#caAmt', '1500'); await f.fill('#caWhy', 'Pamasahe (test)'); const gc = await f.$('#caGc'); if (gc) await gc.fill('09171234567');
  await f.click('#caGo'); await p.waitForTimeout(1200);
  const back = await f.evaluate(() => { const a = document.querySelector('#caAmt'), w = document.querySelector('#caWhy'); return a && w ? a.value + '|' + w.value : ''; });
  const bad = await f.evaluate(() => Array.from(document.querySelectorAll('.toast.bad')).map(t => t.textContent).join(' | '));
  ok(back === '1500|Pamasahe (test)' && /Hindi naipasa ang cash advance request: Test: may bukas pang cash advance/.test(bad), 'a refusal brings the form back with what was typed, and says why: ' + bad);
  await p.screenshot({ path: 'shots/o4-refused.png' });
  refuse = {};
  await f.evaluate(() => closeSheet());

  // 5. a server with OFFLINE_APP = false: the page opens the app from Apps Script, as before
  OFFLINE_APP = false;
  const p2 = await (await b.newContext({ serviceWorkers: 'block' })).newPage();
  await p2.context().route(u => String(u).indexOf(API) === 0, async route => { const rq = route.request(), H = { 'Access-Control-Allow-Origin': '*' };
    if (rq.method() === 'POST') return route.fulfill({ status: 200, headers: H, contentType: 'application/json', body: doPost({ postData: { contents: rq.postData() || '' } }).getContent() });
    const u = new URL(rq.url()), out = doGet({ parameter: Object.fromEntries(u.searchParams) });
    if (out.getMimeType) return route.fulfill({ status: 200, headers: H, contentType: 'text/plain', body: out.getContent() });
    return route.fulfill({ status: 200, headers: H, contentType: 'text/html', body: '<html><body><h1 id="legacy">Apps Script page (as before)</h1></body></html>' }); });
  await p2.goto(BASE + 'driver/'); await p2.waitForTimeout(1500);
  ok(/exec\?pwa=1/.test(await p2.evaluate(() => document.getElementById('app').getAttribute('src') || '')), 'OFFLINE_APP = false: the frame opens the Apps Script page as before');
  OFFLINE_APP = true;
  ok(errs.length === 0, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.close();
  console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
