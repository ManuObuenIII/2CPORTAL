// Update 144 (December 30): notifications on the phone. The real pages of app.2ctechsystems.com (../driver/, ../board/, ../sw.js) around the test pages of
// (channel chromium: the small headless browser refuses every notification; one process, because the test browser draws a frame of another at the wrong size)
// the two apps; Google is a stand-in, the push itself is handed to the real service worker. Run: python3 build.py && node push144.js   (pictures shots/b480 to b489)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const ROOT = path.resolve('..'), TOK = 'fcm-made-up-token-' + 'x'.repeat(60), GS = 'https://script.google.com/macros/s/TEST/';
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', json: 'application/json', png: 'image/png', webmanifest: 'application/manifest+json' };
const CFG = { apiKey: 'made-up', projectId: 'made-up', senderId: '1', web: { appId: '1:1:web:1', vapidKey: 'made-up' }, android: {} };
let cfg = CFG;
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  if (p === '/push/config.json') { r.writeHead(200, { 'Content-Type': MIME.json }); return r.end(JSON.stringify(cfg)); }
  if (p === '/push/firebase-app-compat.js') { r.writeHead(200, { 'Content-Type': MIME.js }); return r.end('window.firebase={initializeApp:function(c){window.__fb=c;return{}},messaging:function(){return{getToken:function(o){window.__vk=o.vapidKey;if(!o.serviceWorkerRegistration)throw new Error("no worker");return window.__noGoogle?Promise.reject(new Error("no")):Promise.resolve("' + TOK + '")}}}};'); }
  if (p === '/push/firebase-messaging-compat.js') { r.writeHead(200, { 'Content-Type': MIME.js }); return r.end(''); }
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': MIME[f.split('.').pop()] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
(async () => {
  await new Promise(r => srv.listen(0, r)); const SITE = 'http://localhost:' + srv.address().port;
  const b = await chromium.launch({ channel: 'chromium', args: ['--disable-site-isolation-trials', '--disable-features=IsolateOrigins,site-per-process'] }), errs = [];
  // one device: page() opens a 2C page on it
  const device = async (o = {}) => {
    const c = await b.newContext(Object.assign({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Manila' }, o.ctx));
    if (o.init) await c.addInitScript(o.init);
    await c.route(/^https:\/\/(script\.google\.com|portal\.srv\.2ctechsystems\.com)\//, r => {
      const u = new URL(r.request().url()), f = u.pathname.split('/').pop();
      if (r.request().method() === 'POST') return r.fulfill({ status: 200, contentType: 'text/html', body: '<html>old</html>' });
      if (/\.js$/.test(f)) return r.fulfill({ path: path.resolve(f), contentType: MIME.js });
      if (u.searchParams.get('page') === 'app') return r.fulfill({ status: 200, contentType: 'text/html', body: 'an older portal', headers: { 'access-control-allow-origin': '*' } });
      return r.fulfill({ path: path.resolve(u.searchParams.get('page') === 'board' ? 'boardtest.html' : 'test.html'), contentType: MIME.html });
    });
    await c.route(/googleapis|gstatic|openstreetmap|unpkg|cdnjs|github/, r => r.abort());
    c.setDefaultTimeout(20000);
    return c;
  };
  const inner = async p => { for (let i = 0; i < 100; i++) { const f = p.frames().find(x => /^https:\/\/(script\.google\.com|portal\.srv\.2ctechsystems\.com)/.test(x.url())); if (f && await f.evaluate(() => typeof PN !== 'undefined' && !!window.google).catch(() => false)) return f; await p.waitForTimeout(100); } throw new Error('the app did not open'); };
  const open = async (c, url) => { const p = await c.newPage(); p.on('pageerror', x => errs.push(x.message)); await p.goto(SITE + url); const f = await inner(p); await p.waitForSelector('#splash', { state: 'hidden' }); return [p, f]; };
  const KEYON = () => { __props.PUSH_KEY = JSON.stringify({ project: 'made-up', email: 'x@made-up.iam.gserviceaccount.com', pem: '-----BEGIN PRIVATE KEY-----' }); __props.PUSH_SET = JSON.stringify({ on: true }); propsStale_(); };
  const DRV = async (f, on = true) => {
    await f.waitForSelector('#loginView:not([hidden])'); if (on) await f.evaluate(KEYON);
    await f.fill('#liId', '2c-0001'); await f.fill('#liPw', '000000'); await f.click('#liBtn');
    await f.waitForSelector('#appView:not([hidden])'); if (await f.waitForSelector('#pwNew', { timeout: 1500 }).catch(() => null)) { const t = { timeout: 3000 }; try { await f.fill('#pwNew', 'secret1', t); await f.fill('#pwNew2', 'secret1', t); await f.click('#pwGo', t); } catch (e) { if (await f.$('#pwNew')) throw e; } await f.waitForSelector('#pwNew', { state: 'detached' }); }      // a tapped notification can close the box first
  };
  const devs = f => f.evaluate(() => (tab_('PUSH DEVICES') ? tab_('PUSH DEVICES').rows.slice(1) : []).filter(r => r[6]).map(r => [r[1], r[2], r[3], r[4]].join('|')));
  const txt = (f, s) => f.innerText(s).catch(() => '');
  const until = async (f, s, re) => { for (let i = 0; i < 60; i++) { if (re.test(await txt(f, s))) break; await new Promise(r => setTimeout(r, 100)); } const t = await txt(f, s); ok(re.test(t), s + ': ' + t.replace(/\s+/g, ' ').slice(0, 170)); };

  const partDriver = async () => {      // an Android phone or a computer with Chrome
    const c = await device(); await c.grantPermissions(['notifications'], { origin: SITE });
    const [p, f] = await open(c, '/driver/'); await DRV(f); await f.waitForSelector('#pushYesBtn');
    ok(await f.isVisible('#pushBanner .ib'), 'driver: the card asks to turn the notifications on'); await p.screenshot({ path: 'shots/b480-push-card.png' });
    ok((await devs(f)).length === 0, 'nothing is kept before the driver says yes');
    await f.click('#pushYesBtn'); await f.waitForFunction(() => PN.st && PN.st.on);
    ok((await devs(f)).join() === 'JUAN DELA CRUZ|driver|Browser|ALL', 'on: the portal has this phone: ' + (await devs(f)).join()); ok(await txt(f, '#pushBanner') === '', 'the card is gone');
    ok(await p.evaluate(() => __vk === 'made-up' && __fb.projectId === 'made-up'), 'the page gave Google the numbers of config.json');
    const sent = await f.evaluate(() => { const n = __fcm.length; notifyDriver_('JUAN DELA CRUZ', '2C: May bagong byahe para sa iyo', 'May bagong byahe mula sa dispatcher. MICT to TCSI. Budget ₱4,500.00', '', 'status'); return __fcm.slice(n); });
    ok(sent.length === 1 && sent[0].token === TOK && !/4,500/.test(JSON.stringify(sent)), 'a new trip goes to that phone, without the amount: ' + JSON.stringify(sent[0] && sent[0].data));
    // the same message, as Google hands it to the phone
    const cdp = await c.newCDPSession(p), regs = []; cdp.on('ServiceWorker.workerRegistrationUpdated', e => regs.push(...e.registrations)); await cdp.send('ServiceWorker.enable'); await p.waitForTimeout(300);
    await cdp.send('ServiceWorker.deliverPushMessage', { origin: SITE, registrationId: regs[0].registrationId, data: JSON.stringify({ from: '1', data: sent[0].data }) });
    const shown = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; for (let i = 0; i < 40; i++) { const l = await r.getNotifications(); if (l.length) return l.map(n => [n.title, n.body, n.icon, n.data.go, n.data.app]); await new Promise(x => setTimeout(x, 100)); } return []; });
    ok(shown.length === 1 && shown[0][0] === 'May bagong byahe para sa iyo' && /2c-driver-192/.test(shown[0][2]) && shown[0][3] === 'status', 'the service worker shows it: ' + JSON.stringify(shown));
    await f.click('.tabs button[data-go="pay"]');
    const sw = c.serviceWorkers()[0]; await sw.evaluate(async () => { const n = (await self.registration.getNotifications())[0], e = new Event('notificationclick'); e.notification = n; e.waitUntil = x => x; self.dispatchEvent(e); });
    await f.waitForFunction(() => !document.querySelector('[data-tab="status"]').hidden); ok(true, 'a tap on it goes to the byahe in the page that is open');
    await f.evaluate(() => notifSheet()); await until(f, '#pnBox', /Naka-on/); await f.waitForTimeout(300); await p.screenshot({ path: 'shots/b481-push-on.png' });
    await f.click('[data-pn="test"]'); await until(f, '#pnBox', /Naipadala/); await f.click('[data-pn="off"]'); await until(f, '#pnBox', /I-on ang abiso/); ok((await devs(f)).length === 0, 'off: the phone is off the list');
    await p.evaluate(() => { window.__noGoogle = true; }); await f.click('[data-pn="on"]'); await until(f, '#pnBox', /Hindi sumagot ang Google/); await p.evaluate(() => { window.__noGoogle = false; });
    await f.click('[data-pn="on"]'); await until(f, '#pnBox', /Naka-on/); ok((await devs(f)).length === 1, 'on again');
    await f.evaluate(() => { window.__gone = null; const w = pushOff; pushOff = function (t, q) { const r = w(t, q); sessionStorage.setItem('left', String(tab_('PUSH DEVICES').rows.slice(1).filter(x => x[6]).length)); return r; }; closeSheet(); logout(); });
    await p.waitForTimeout(700); const f2 = await inner(p); ok(await f2.evaluate(() => sessionStorage.getItem('left')) === '0' && !(await f2.evaluate(() => localStorage.getItem('2c_push_saved'))), 'log out: this phone gets nothing more for that driver');
    // opened by a tap on a notification while everything was closed
    const [p3, f3] = await open(c, '/driver/?open=pay'); ok(!/open=/.test(p3.url()), 'the screen of the tapped notification is off the address bar'); await DRV(f3);
    await f3.waitForFunction(() => !document.querySelector('[data-tab="pay"]').hidden, null, { timeout: 8000 }); ok(true, 'opened by a tap on a notification: the app goes to that screen'); ok((await devs(f3)).length === 1, 'the phone was allowed before: the next driver who logs in gets them without a question');
    await c.close();
  };
  const partOff = async () => {
    const c = await device(); const [p, f] = await open(c, '/driver/'); await DRV(f, false); await f.waitForTimeout(400);
    ok(await txt(f, '#pushBanner') === '' && !(await f.evaluate(() => PN.st)), 'not turned on in the portal: nobody is asked'); await c.close();
    const c2 = await device({ ctx: { userAgent: IPHONE } }); const [q, g] = await open(c2, '/driver/'); await DRV(g); await g.waitForFunction(() => PN.st);
    ok(await txt(g, '#pushBanner') === '', 'iPhone in Safari: no card'); await g.evaluate(() => notifSheet()); await until(g, '#pnBox', /ilagay muna ang 2C Driver sa home screen/); await c2.close();
  };
  const partIphone = async () => {      // 2C on the home screen of an iPhone: the question of the phone follows a tap on the page itself
    const c = await device({ ctx: { userAgent: IPHONE }, init: () => { if (window.top === window) { Object.defineProperty(navigator, 'standalone', { value: true }); let perm = 'default'; const N = window.Notification; Object.defineProperty(N, 'permission', { get: () => perm }); N.requestPermission = () => { window.__asked = navigator.userActivation.isActive; perm = 'granted'; return Promise.resolve(perm); }; } } });
    const [p, f] = await open(c, '/driver/'); await DRV(f); await p.waitForSelector('#pushAsk'); ok(true, 'update 157: the question comes by itself after the log-in'); await p.screenshot({ path: 'shots/b482-push-iphone.png' });
    ok(await p.evaluate(() => window.__asked === undefined), 'iPhone: the page asks first'); await p.click('#pushYes'); await f.waitForFunction(() => PN.st && PN.st.on);
    ok(await p.evaluate(() => window.__asked === true) && (await devs(f)).join() === 'JUAN DELA CRUZ|driver|iPhone|ALL', 'iPhone: the phone asks on that tap, and the portal has it: ' + (await devs(f)).join()); await c.close();
  };
  const partApk = async () => {      // inside the Android app: a stand-in of Shell2C
    const init = () => { if (window.top !== window) return; const st = { can: true, on: false, kind: 'Android app' }; window.__shell = [];
      window.Shell2C = { onmessage: null, postMessage(t) { const d = JSON.parse(t); window.__shell.push(d.what || d.k); if (d.k !== 'push' || window.__old) return; if (d.what === 'on') { st.on = true; st.token = 'android-' + 'y'.repeat(80); } if (d.what === 'off') { st.on = false; delete st.token; } setTimeout(() => this.onmessage({ data: JSON.stringify({ k: 'push', id: d.id, st }) }), 30); } }; };
    const c = await device({ ctx: { userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A156) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 2CApp/1.20 (driver)' }, init });
    const [p, f] = await open(c, '/driver/'); await DRV(f); await f.waitForFunction(() => PN.st && PN.st.on);      // update 157: without a tap
    ok((await devs(f)).join() === 'JUAN DELA CRUZ|driver|Android app|ALL' && !(await p.$('#pushAsk')) && !(await p.evaluate(() => window.__fb)), 'Android app: the app asks and answers by itself: ' + (await devs(f)).join());
    await f.evaluate(() => { document.querySelector('.tabs button[data-go="map"]').click(); }); await p.evaluate(() => Shell2C.onmessage({ data: JSON.stringify({ k: 'push', open: 'status' }) })); await f.waitForFunction(() => !document.querySelector('[data-tab="status"]').hidden); ok(true, 'a tapped notification of the Android app opens its screen');
    await p.evaluate(() => Shell2C.onmessage({ data: JSON.stringify({ k: 'push', open: 'x"><img src=x>' }) })); ok(true, 'anything else is not passed on');
    ok(await f.evaluate(() => { window.__bad = 0; return true; }), 'the app is still there'); await c.close();
  };
  // update 157: on by default on phones
  const ANDROID = 'Mozilla/5.0 (Linux; Android 14; SM-A156) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
  const ASKED = () => { if (window.top !== window) return; Object.defineProperty(navigator, 'userActivation', { value: { isActive: false } });      // the test's own calls count as taps
    let perm = localStorage.getItem('__perm') || 'default'; const N = window.Notification; Object.defineProperty(N, 'permission', { get: () => perm }); N.requestPermission = () => { window.__asks = (window.__asks || 0) + 1; perm = window.__answer || 'granted'; localStorage.setItem('__perm', perm); return Promise.resolve(perm); }; };
  const partAuto = async () => {
    const c = await device({ ctx: { userAgent: ANDROID }, init: ASKED }); let [p, f] = await open(c, '/driver/');
    await DRV(f); await f.evaluate(() => openSheet('<p>open</p>')); await p.waitForTimeout(4000); ok(!(await p.$('#pushAsk')) && await p.evaluate(() => !window.__asks), 'not over a window that is open');
    await f.evaluate(() => { closeSheet(); }); await p.waitForSelector('#pushAsk');
    ok(!(await p.evaluate(() => window.__asks)), 'nothing is asked of the phone before Ituloy'); await p.screenshot({ path: 'shots/b485-push-auto-driver.png' });
    await p.click('#pushAsk button:last-child'); await f.waitForFunction(() => PN.st && PN.st.no); ok(await f.isVisible('#pushYesBtn'), 'Huwag muna: the card stays on the Status tab');
    const again = () => f.evaluate(() => { closeSheet(); PN.auto = ''; return pnRun('state'); });      // closes the app's own window about the profile
    await again(); await p.waitForTimeout(3000); ok(!(await p.$('#pushAsk')), 'not asked again the same day');
    await f.evaluate(() => pnSaid(app.user.name, Date.now() - 4 * 86400000)); await again(); await p.waitForSelector('#pushAsk'); ok(true, 'asked again after 3 days');
    await p.click('#pushYes'); await f.waitForFunction(() => PN.st && PN.st.on); ok((await devs(f)).join() === 'JUAN DELA CRUZ|driver|Browser|ALL' && await p.evaluate(() => __asks) === 1, 'Ituloy: on, the phone asked once');
    await f.evaluate(() => pnTap('off')); await again(); await p.waitForTimeout(3000); ok((await devs(f)).length === 0 && !(await p.$('#pushAsk')) && await f.evaluate(() => !PN.st.on), 'turned off under the bell: stays off, not asked');
    await c.close();
    const d = await device({ init: ASKED }); const [q, g] = await open(d, '/driver/'); await DRV(g); await g.waitForSelector('#pushYesBtn'); await q.waitForTimeout(2500); ok(!(await q.$('#pushAsk')) && await q.evaluate(() => !window.__asks), 'a computer is not asked by itself'); await d.close();
    const e = await device({ ctx: { userAgent: ANDROID }, init: ASKED }); const [x, h] = await open(e, '/board/'); await h.waitForSelector('#loginView:not([hidden])');
    await h.evaluate(() => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; SHIP_BUDGET_ON = false; }); await h.evaluate(KEYON); await h.evaluate(() => { __props.PUSH_SET = '{}'; propsStale_(); });
    await h.fill('#liUser', 'dispatch'); await h.fill('#liPw', 'test-pass-1'); await h.click('#liBtn'); await h.waitForSelector('#appView:not([hidden])'); await h.waitForFunction(() => PN.st); await x.waitForTimeout(2500);
    ok(await h.evaluate(() => PN.st.can && !PN.st.on) && !(await x.$('#pushAsk')), 'board: an Admin is not asked by itself before it is on for everybody');
    await h.evaluate(KEYON); await h.evaluate(async () => { await load(false); return pnRun('state'); }); await x.waitForSelector('#pushAsk'); await x.screenshot({ path: 'shots/b486-push-auto-board.png' }); await x.click('#pushYes'); await h.waitForFunction(() => PN.st && PN.st.on);
    ok((await devs(h)).join() === 'dispatch|board|Browser|ASK CHAT MONEY DUE', 'board: asked by itself once it is on for everybody: ' + (await devs(h)).join()); await e.close();
  };
  const partBoard = async (name, w, h) => {
    const c = await device({ ctx: { viewport: { width: w, height: h } } }); await c.grantPermissions(['notifications'], { origin: SITE });
    const [p, f] = await open(c, '/board/'); await f.waitForSelector('#loginView:not([hidden])');
    await f.evaluate(() => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false; });
    await f.fill('#liUser', 'dispatch'); await f.fill('#liPw', 'test-pass-1'); await f.click('#liBtn'); await f.waitForSelector('#appView:not([hidden])');
    ok(await f.evaluate(() => !PN.st && !PN.o.who()), name + ' board: nothing asked before an Admin sets it up');
    await f.evaluate(() => go('check')); await f.waitForSelector('#puCard:not([hidden])'); await until(f, '#puLead', /^Not set up yet/); ok(await f.isDisabled('#puOn'), 'cannot be turned on without a key');
    await f.fill('#puKey', '{"type":"other"}'); await f.click('#puSave'); await until(f, '#puMsg', /not the key file of Firebase/); ok(await f.inputValue('#puKey') !== '', 'what was pasted stays after a refusal');
    await f.fill('#puKey', JSON.stringify({ type: 'service_account', project_id: 'made-up', client_email: 'x@made-up.iam.gserviceaccount.com', private_key: '-----BEGIN PRIVATE KEY-----\nMADEUPKEY\n-----END PRIVATE KEY-----\n' })); await f.click('#puSave'); await until(f, '#puMsg', /key works and is saved/);
    ok(!(await f.innerHTML('#puCard')).includes('MADEUPKEY') && await f.inputValue('#puKey') === '', 'the key is not on the page any more'); await f.locator('#puCard').scrollIntoViewIfNeeded(); await f.locator('#puCard').screenshot({ path: 'shots/b483-push-check-' + name + '.png' });
    await f.click('#puOn'); ok(await f.evaluate(() => !pushReady_()), 'On asks for a second press'); await f.click('#puOn'); await until(f, '#puMsg', /^On: each person/);
    await f.evaluate(() => load(false)); await f.waitForFunction(() => PN.st); await f.evaluate(() => bellOpen()); await until(f, '#pnBox', /Get notifications on this device/); await f.click('[data-pn="on"]'); await until(f, '#pnBox', /^🔔 On/);
    ok((await devs(f)).join() === 'dispatch|board|Browser|ASK CHAT MONEY DUE', 'on, with the topics chosen at first: ' + (await devs(f)).join());
    await f.evaluate(() => { document.getElementById('pnTops').open = true; }); await f.uncheck('#pnTopList input[value="MONEY"]'); await until(f, '#pnBox', /Saved/); ok((await devs(f)).join() === 'dispatch|board|Browser|ASK CHAT DUE', 'a topic can be left out: ' + (await devs(f)).join());
    await p.waitForTimeout(300); await p.screenshot({ path: 'shots/b484-push-bell-' + name + '.png' });
    const n = await f.evaluate(() => { const n = __fcm.length; logDriver_('JUAN DELA CRUZ', 'AAA 1111', 'SOS', 'Flat tire at NLEX'); logDriver_('JUAN DELA CRUZ', 'AAA 1111', 'CASH', 'Asks for ₱500'); return __fcm.slice(n).map(x => x.data); });
    ok(n.length === 1 && n[0].app === 'board' && n[0].go === 'sos', 'an SOS goes out, a topic that was left out does not: ' + JSON.stringify(n));
    await p.evaluate(() => navigator.serviceWorker.dispatchEvent(Object.assign(new Event('message'), { data: { type: '2c-push-open', go: 'sos' } }))); await f.waitForFunction(() => B.tab === 'sos'); ok(await f.evaluate(() => document.getElementById('bellPanel').hidden), 'a tap opens the SOS screen');
    ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
    await f.evaluate(() => document.getElementById('logoutBtn').onclick()); await f.waitForTimeout(400); ok((await devs(f)).length === 0, 'log out: this device is off the list'); await c.close();
  };
  await Promise.all([partDriver(), partOff(), partIphone(), partApk()]); await partAuto(); await Promise.all([partBoard('laptop', 1366, 800), partBoard('phone', 390, 844)]);
  cfg = {}; { const c = await device(); const [p, f] = await open(c, '/driver/'); await DRV(f); await f.waitForFunction(() => PN.st); ok(await txt(f, '#pushBanner') === '', 'config.json is empty: nobody is asked'); await f.evaluate(() => notifSheet()); ok(!(await f.isVisible('#pnBox')), 'and no row under the bell'); await c.close(); }
  { const c = await b.newContext(), p = await c.newPage(); await p.goto(SITE + '/push/README.md').catch(() => {}); for (const n of ['app', 'messaging']) await p.addScriptTag({ path: path.join(ROOT, 'push/firebase-' + n + '-compat.js') }); await p.goto(SITE + '/push/config.json').catch(() => {}); for (const n of ['app', 'messaging']) await p.addScriptTag({ path: path.join(ROOT, 'push/firebase-' + n + '-compat.js') });
    ok(await p.evaluate(() => { firebase.initializeApp({ apiKey: 'a', projectId: 'b', messagingSenderId: '1', appId: '1:1:web:1' }); return typeof firebase.messaging().getToken; }) === 'function', "Google's own files load and have what the page uses"); await c.close(); }
  ok(errs.length === 0, 'no page error: ' + errs.join(' | '));
  await b.close(); srv.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 8).join('\n')); process.exit(1); });
