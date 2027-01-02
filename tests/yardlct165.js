// Update 165 (January 1): the size and the LCT colors on the yard map.
// Run: python3 build.py && node yardlct165.js   (pictures shots/b396 to b398)
const { chromium } = require('playwright'), path = require('path'), { plan, FLAGS } = require('./yardmap128.js');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const P = plan(), b = await chromium.launch(), at = k => P.at[k];
  const open = async o => { const c = await b.newContext(Object.assign({ timezoneId: 'Asia/Manila' }, o)); await c.addInitScript(f => { window.__queue = true; f.forEach(n => { window['__step' + n] = true; }); }, FLAGS);
    const s = await c.newPage(); s.setDefaultTimeout(8000); s.errs = []; s.on('pageerror', x => s.errs.push(x.message)); await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort()); await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
    await s.evaluate(([txt, at]) => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); PREADV_ON = true; tab_('USERNAME').appendRow(['chk165', 'test-pass-7', 'Checker', '', 'owner@example.com', 'Carla Checker', '', '']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
      const H = 3600000, now = Date.now(), T = ownSheet_(PADV_SHEET, PADV_HEADERS), put = (no, size, h, o) => { const v = PADV_HEADERS.map(() => ''), f = Object.assign({ 'PA ID': 'PA-' + no, 'ADDED AT': new Date(now - 5 * 24 * H), 'CONTAINER NO.': no, 'SIZE': size, 'SHIPPING LINE': 'SAMPLE LINE', 'RETURN TO': 'MICT' }, h === null ? {} : { 'LCT': new Date(now + h * H), 'LCT SAVED AT': new Date(now - 24 * H) }, o); Object.keys(f).forEach(k => { v[PADV_HEADERS.indexOf(k)] = f[k]; }); T.appendRow(v); };
      put(at['1-7-3'], '40', 11.9); put(at['1-7-2'], '20', 12.5); put(at['2-7-3'], '20', -3); put(at['3-7-1'], '40', null); put(at['3-6-3'], '40', -3, { 'CLOSED AT': new Date(now - 30 * 24 * H) }); put(at['4-7-2'], '20', -3, { 'MAIL STATE': 'TEST' });
      // from the yard report, without a row on Pre-adviser
      const S0 = ownSheet_(SHIP_SHEET, SHIP_HEADERS), v = SHIP_HEADERS.map(() => ''), f = { 'SHIPMENT ID': 'SH-165', 'KIND': 'EMPTY', 'CONTAINER NO.': at['1-3-3'] || at['1-3-1'], 'SIZE': '40', 'SHIPPING LINE': 'SAMPLE LINE', 'DESTINATION': 'ATI', 'LCT': new Date(now + 2 * H), 'STATUS': 'AVAILABLE', 'ADDED AT': new Date(now - 48 * H) }; Object.keys(f).forEach(k => { v[SHIP_HEADERS.indexOf(k)] = f[k]; }); S0.appendRow(v);
    }, [P.txt, P.at]);
    await s.fill('#liUser', 'chk165'); await s.fill('#liPw', 'test-pass-7'); await s.click('#liBtn'); await s.waitForSelector('#ymSeg:not([hidden])');
    await s.evaluate(t => boardYardPlan(B.token, { text: t, save: true }), P.txt); await s.click('[data-ymv=map]'); await s.click('#cyRefresh'); await s.waitForFunction(n => YMAP.spots.length === n, P.n); await s.waitForTimeout(1500); return s; };
  const s = await open({ viewport: { width: 1440, height: 1150 }, deviceScaleFactor: 2 }), lv = no => s.evaluate(no => ymLctLv(no) + '|' + ymSize(no) + '|' + ymPaintOf(no, (ymOf(no) || {}).mark), no), R = at('1-3-3') || at('1-3-1');
  ok(await lv(at('1-7-3')) === 'soon|40|#ff8a00', '11.9 hours before the LCT: orange, 40 ft');
  const w = await lv(at('1-7-2')); ok(/^\|20\|/.test(w) && !/ff8a00|d90f1f/.test(w), '12.5 hours before: no color yet, 20 ft');
  ok(await lv(at('2-7-3')) === 'late|20|#d90f1f', 'past the LCT: red'); ok(await lv(R) === 'soon|40|#ff8a00', 'the LCT of the yard report counts too');
  ok(/^\|40/.test(await lv(at('3-7-1'))), 'no LCT: size only'); ok(/^\|/.test(await lv(at('3-6-3'))), 'a closed row does not count'); ok(/^\|/.test(await lv(at('4-7-2'))), 'a test row does not count');
  const key = await s.textContent('#ymKey'); ok(/12 hours or less 2LCT passed 1/.test(key) && /No size written \d+/.test(key), 'above the map: ' + key);
  ok(await s.evaluate(() => { const bad = YM_COL.filter(c => { const n = parseInt(c.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; return r > g + 20 && r > b + 20; }); return !bad.length && ymColor('SAMU1234565', 'OWNED') === YM_OWNED; }), 'no other paint is red or orange, OWNED is purple');
  // the color changes by itself as time passes
  ok(await s.evaluate(no => { const d = Date.now; Date.now = () => d() + 3600000; const a = ymLctLv(no); Date.now = () => d() + 13 * 3600000; const z = ymLctLv(no); Date.now = d; return a + z; }, at('1-7-2')) === 'soonlate', 'an hour later it is orange, 13 hours later red, without a new answer of the server');
  // what the canvas really shows
  const px = await s.evaluate(nos => nos.map(no => { const q = ymOf(no), g = YMAP.geo, c = document.querySelector('#ymCv'), k = c.width / g.W, x = ymX(g, q.l), y = ymY(g, q.b, q.t) - g.h / 2, d = c.getContext('2d').getImageData((x + 4) * k, (y - 5) * k, 6 * k, 10 * k).data; let r = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) r[j] += d[i + j]; return r.map(v => Math.round(v / (d.length / 4))); }), [at('1-7-3'), at('2-7-3')]);
  ok(px[0][0] > 150 && px[0][1] > 70 && px[0][2] < 60 && px[1][0] > 130 && px[1][1] < 60, 'drawn in orange and red: ' + JSON.stringify(px));
  await s.evaluate(() => scrollTo(0, 0)); await s.screenshot({ path: 'shots/b396-yard-lct.png' });
  await s.evaluate(no => ymSelect(no), at('2-7-3')); let i = await s.textContent('#ymInfo'); ok(/LCT passed/.test(i) && /20 ft/.test(i) && /3 hours ago/.test(i) && /MICT/.test(i), 'the card of the red one: ' + i.slice(0, 120));
  await s.evaluate(no => ymSelect(no), at('1-7-3')); i = await s.textContent('#ymInfo'); ok(/LCT in 11 hours 5\d min/.test(i), 'the card of the orange one says the time left'); await s.screenshot({ path: 'shots/b397-yard-lct-card.png' });
  ok(await s.evaluate(() => { YM_LCT_HOURS = 0; const m = boardYard(B.token, {}).map; YM_LCT_HOURS = 12; return m.spots.length > 0 && !Object.keys(m.lct).length; }), 'YM_LCT_HOURS = 0 turns it off');
  ok(await s.evaluate(() => { const f = padvItems_; padvItems_ = () => { throw new Error('x'); }; const m = boardYard(B.token, {}).map; padvItems_ = f; return m.spots.length > 0; }), 'the map still opens when Pre-adviser fails'); ok(!s.errs.length, 'no error ' + s.errs.join(' | '));
  const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll on a phone'); await p.evaluate(() => document.querySelector('#ymCard').scrollIntoView()); await p.screenshot({ path: 'shots/b398-yard-lct-phone.png', fullPage: true }); ok(!p.errs.length, 'no error on the phone ' + p.errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
