// Update 132 (December 29): 2C Checker opens on the yard map; the yard says Loading until it is read, and asks again when no answer comes.
// Run: python3 build.py && node chkmap132.js   (pictures shots/b410 to b412)
const { chromium } = require('playwright');
const path = require('path');
const { plan, FLAGS } = require('./yardmap128.js');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const P = plan(), b = await chromium.launch();
  const open = async (q, w, h, ready) => {
    const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{ width:w, height:h }, timezoneId:'Asia/Manila' });
    await c.addInitScript(f => { window.__queue = true; f.forEach(n => { window['__step' + n] = true; }); }, FLAGS);
    const s = await c.newPage(); s.setDefaultTimeout(8000); s.errs = []; s.on('pageerror', x => s.errs.push(x.message));
    await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort()); await s.goto('file://' + path.resolve('boardtest.html') + q); await s.waitForSelector('#loginView:not([hidden])');
    await s.evaluate(txt => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); OUT_NEEDS_WALLET = false; tab_('USERNAME').appendRow(['chk130','test-pass-7','Checker','','owner@example.com','Carla Checker','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
      boardYardPlan(officeLogin('chk130','test-pass-7').token, { text: txt, save: true }); window.__real = boardYard; }, P.txt);
    if (ready) await s.evaluate(ready);
    await s.fill('#liUser', 'chk130'); await s.fill('#liPw', 'test-pass-7'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); return s; };
  const see = s => s.evaluate(() => { const v = id => !!document.getElementById(id).offsetParent; return { load: v('yardWait'), title: document.getElementById('yardWaitT').textContent, again: v('yardWaitB'), map: v('ymCard'), dash: v('cyDashCard'), arr: v('cyArrCard'), tiles: v('cyTiles'),
    refresh: [...document.querySelectorAll('button')].filter(x => x.offsetParent && x.textContent.trim() === 'Refresh').length, wide: document.documentElement.scrollWidth - innerWidth }; });

  for (const [name, w, h] of [['phone',390,844],['laptop',1440,900]]) {
    console.log('— 2C Checker, ' + name + ': a slow answer');
    const s = await open('?page=checker', w, h, () => { window.__slowFns = { boardYard: 2500 }; }); await s.waitForSelector('#yardWait', { state:'visible' });
    const a = await see(s); ok(a.load && a.title === 'Loading the yard map…' && !a.again && !a.map && !a.dash && !a.arr, 'it says Loading, no empty cards ' + JSON.stringify(a)); ok(a.refresh === 1 && a.wide <= 0, 'one Refresh button');
    if (w < 500) await s.screenshot({ path:'shots/b410-checker-loading.png' });
    await s.waitForSelector('#ymCard', { state:'visible' }); const z = await see(s); ok(!z.load && z.map && !z.dash && z.wide <= 0 && await s.evaluate(() => YMAP.spots.length) === P.n, 'then the map, with ' + P.n + ' containers');
    await s.waitForTimeout(300); if (w < 500) await s.screenshot({ path:'shots/b411-checker-map.png' });
    await s.click('[data-ymv="lists"]'); const l = await see(s); ok(!l.map && l.dash && l.tiles, 'Date in / Date out is one press away');
    ok(s.errs.length === 0, 'no page error ' + s.errs.join(' | ')); await s.context().close();
  }
  console.log('— no answer ever comes to the first question');
  { const s = await open('?page=checker', 390, 844, () => { YD_WAIT = 1.5; window.__slowFns = { boardYard: 1e8 }; }); await s.waitForSelector('#yardWait', { state:'visible' });
    await s.waitForSelector('#yardWait.slow'); const a = await see(s); ok(a.title === 'Still loading…' && a.again, 'it asks again by itself and says so ' + JSON.stringify(a)); await s.screenshot({ path:'shots/b412-checker-still-loading.png' });
    await s.evaluate(() => { window.__slowFns = {}; }); await s.waitForSelector('#ymCard', { state:'visible' }); ok(true, 'the next question is answered: the map');
    // later, with the map on the screen: a lost refresh does not block the next one
    await s.evaluate(() => { YD_WAIT = 40; window.__slowFns = { boardYard: 1e8 }; KEEP.mem = {}; keepStale(); }); await s.waitForTimeout(100); await s.click('#cyRefresh'); await s.waitForTimeout(200); ok(await s.evaluate(() => YD.busy), 'a refresh with no answer');
    await s.evaluate(() => { window.__slowFns = {}; const n = YD.got; window.__got = n; }); await s.click('#cyRefresh'); await s.waitForFunction(() => YD.got > window.__got && !YD.busy); ok((await see(s)).map, 'Refresh asks anew at once'); ok(s.errs.length === 0, 'no page error ' + s.errs.join(' | ')); await s.context().close(); }
  { const s = await open('?page=checker', 390, 844, () => { YD_WAIT = .4; window.__slowFns = { boardYard: 1e8 }; }); await s.waitForSelector('#yardWait.bad', { timeout: 9000 }); const a = await see(s);
    ok(a.title === 'The yard could not be loaded' && a.again, 'after four questions without an answer it stops and says so'); await s.evaluate(() => { window.__slowFns = {}; }); await s.click('#yardWaitB'); await s.waitForSelector('#ymCard', { state:'visible' }); ok(true, 'Try again: the map'); await s.context().close(); }
  console.log('— the reading fails');
  { const s = await open('?page=checker', 390, 844, () => { window.boardYard = () => { throw new Error('Service error: Spreadsheets'); }; }); await s.waitForSelector('#yardWait.bad'); ok((await see(s)).again, 'it says so, with Try again');
    await s.evaluate(() => { window.boardYard = window.__real; }); await s.click('#yardWaitB'); await s.waitForSelector('#ymCard', { state:'visible' }); ok(true, 'Try again: the map'); await s.context().close(); }
  console.log('— the ids of the page');
  { const s = await open('?page=checker', 390, 844); await s.waitForSelector('#ymCard', { state:'visible' }); await s.evaluate(() => { CY_SELECT_ONLY = false; return loadCyard(true); }); await s.waitForFunction(() => YD.data && !YD.data.selectOnly && !YD.busy); await s.click('#cyAdd'); await s.waitForSelector('.modal');
    ok(await s.evaluate(() => [...document.querySelectorAll('.modal [id]')].every(e => document.querySelectorAll('#' + CSS.escape(e.id)).length === 1)), 'the Date in form shares no id with the loading card'); await s.context().close(); }
  console.log('— the board');
  { const s = await open('', 1440, 900); await s.evaluate(() => go('yard')); await s.waitForSelector('#cyDashCard', { state:'visible' }); const a = await see(s); ok(!a.map && a.tiles && !a.load, 'opens on the lists, as before'); await s.context().close(); }
  console.log(fails ? '\n' + fails + ' FAILED' : '\nCHECKER OPENS ON THE MAP: ALL PASSED'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.split('\n').slice(0, 8).join('\n')); process.exit(1); });
