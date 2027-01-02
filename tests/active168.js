// Update 168: Set inactive / Set active on the addresses of a client (Masterlist, Client).
// Run: python3 build.py && node active168.js   (pictures shots/b530, b531)
const { chromium } = require('playwright'), path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, timezoneId: 'Asia/Manila' });
  await ctx.addInitScript(() => { ['__step57','__step61','__step62','__step63','__step64','__step65','__step66','__step67','__step70','__step73','__step75','__step76','__step84','__step95','__step20dec','__step105'].forEach(k => window[k] = true); });
  const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
  await p.route(/unpkg\.com|googleapis|gstatic|openstreetmap|cdnjs/, r => r.abort());
  await p.goto('file://' + path.resolve('boardtest.html')); await p.waitForSelector('#loginView:not([hidden])');
  await p.addScriptTag({ path: path.resolve('mlsample.js') });
  await p.evaluate(() => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; mlSample(); __props.MLIST_SHEET_ID = 'MLTEST'; __props.PROPOSALS_SHEET_ID = 'OFF'; propsStale_(); });
  await p.fill('#liUser', 'dispatch'); await p.fill('#liPw', 'test-pass-1'); await p.click('#liBtn'); await p.waitForFunction(() => !!B.data);
  const c = await p.evaluate(() => { const k = mlCvClientK_() || (boardMasterlist(B.token, ''), mlCvClientK_()), r = mlClientRows_().find(x => x.code);
    [1, 2].forEach(n => boardMlAddrSave(B.token, { client: r.name, code: r.code, broker: r.broker, name: 'Address ' + n, address: n + ' Sample Road, Valenzuela' })); return { k, r }; });
  await p.evaluate(() => { mlGridMemo_ = {}; mlReadMemo_ = {}; go('mlist'); }); await p.waitForFunction(() => ML.data && ML.data.tab);
  await p.click('#mlTabs [data-mlk="client"]'); await p.waitForFunction(() => !ML.busy); await p.waitForSelector('tr[data-mlb="' + c.r.broker + '"]'); await p.click('tr[data-mlb="' + c.r.broker + '"]'); await p.click('tr[data-mlcr="' + c.r.r + '"]');
  const cards = () => p.$$eval('.mlc-card[data-aid]', l => l.map(x => x.querySelector('b').textContent + (x.classList.contains('off') ? ' off' : '') + ' [' + x.querySelector('[data-mladdron]')?.textContent + ']').join(', '));
  ok(await cards() === 'Address 1 [Set inactive], Address 2 [Set inactive]', 'two active addresses: ' + await cards());
  await p.click('.mlc-card[data-aid] >> nth=0 >> [data-mladdron]'); await p.waitForFunction(() => document.querySelector('.mlc-card.off [data-mladdron]'));
  ok(await cards() === 'Address 2 [Set inactive], Address 1 off [Set active]', 'the inactive one is last, with its mark: ' + await cards());
  ok(await p.evaluate(() => mlAddrRows_().map(a => a.status).join() === 'INACTIVE,ACTIVE'), 'kept in the sheet');
  ok(/1 active, 1 inactive/.test(await p.textContent('#mlWrap')), 'the count says 1 active, 1 inactive');
  await p.locator('.mlc-card.off').scrollIntoViewIfNeeded(); await p.screenshot({ path: 'shots/b530-address-inactive.png' });
  await p.setViewportSize({ width: 390, height: 844 }); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll on a phone'); await p.locator('.mlc-card.off').scrollIntoViewIfNeeded(); await p.screenshot({ path: 'shots/b531-address-inactive-phone.png' });
  await p.click('.mlc-card.off [data-mladdron]'); await p.waitForFunction(() => !document.querySelector('.mlc-card.off') && !document.querySelector('.mlc-tag.wait'));
  ok(await p.evaluate(() => mlAddrRows_().every(a => a.status === 'ACTIVE') && whRows_().every(a => a.status === 'ACTIVE')), 'set active again');
  ok(!errs.length, 'no page error ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
