// Update 95 (MANU: "improve speed more like using facebook"): the board opens at once with the copy it kept, screens show their kept lists at once
// and refresh in the background, a save makes the next reading wait for the sheet, Log out wipes the copies; the driver app keeps its lists on the phone.
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ reducedMotion:'reduce', viewport:{width:1366,height:860}, timezoneId:'Asia/Manila' });
  await ctx.addInitScript(() => { window.__step95 = true; window.__step77 = true; });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('PAGEERR ' + e.message));
  await p.route(/unpkg\.com|googleapis|gstatic|openstreetmap|cdnjs/, r => r.abort());
  await p.goto('file://' + path.resolve('boardtest.html'));
  await p.waitForSelector('#loginView:not([hidden])');
  await p.evaluate(() => { setupPortal(); });
  await p.fill('#liUser', 'dispatch'); await p.fill('#liPw', 'test-pass-1'); await p.click('#liBtn');
  await p.waitForSelector('#appView:not([hidden])'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => B.data.options.keepScreens === true && !!localStorage.getItem('2c_bk:boardData')), 'after the first reading the board keeps its data on this computer (2c_bk:boardData)');
  ok(await p.evaluate(() => { const e = JSON.parse(localStorage.getItem('2c_bk:boardData')); return e.t === B.token.slice(-12) && e.b === PAGE_BUILD && e.b >= 95; }), 'the copy carries the end of the log-in token and the page version');

  // next opening: the server is slow (3 s); the board shows the kept copy at once with "Updating…"
  await p.evaluate(() => { window.__slowFns = { boardData: 3000 }; B.data = null; KEEP.mem = {}; show('loadingView'); start(); });
  await p.waitForTimeout(150);
  ok(await p.isVisible('#appView') && await p.evaluate(() => !!B.data && KEEP.kept === true), 'the next opening paints the kept copy at once, before the sheet answers');
  ok(await p.evaluate(() => $('keptChip') && $('keptChip').className === 'on'), 'a small "Updating…" chip shows while the sheet is read');
  await p.screenshot({ path: 'shots/b95-kept-open.png' });
  await p.waitForTimeout(3400);
  ok(await p.evaluate(() => KEEP.kept === false && $('keptChip').className === ''), 'when the sheet answers, the fresh data takes its place and the chip goes');

  // a screen's list: Shipments read once (slow), then opened again → at once from the copy
  await p.evaluate(() => { window.__slowFns = { boardShipments: 2500 }; window.__shipCalls = 0; const o = window.boardShipments; window.boardShipments = function() { window.__shipCalls++; return o.apply(null, arguments); }; });
  await p.evaluate(() => go('ship')); await p.waitForTimeout(2900);
  const firstOk = await p.evaluate(() => !!SP.data && __shipCalls === 1);
  ok(firstOk, 'the first opening of Shipments reads the sheet (1 reading)');
  await p.evaluate(() => { KEEP.fresh = 200; go('live'); SP.data = null; go('ship'); });      // a list read more than KEEP.fresh ago (5 s) is read again in the background
  await p.waitForTimeout(100);
  ok(await p.evaluate(() => !!SP.data), 'opening Shipments again shows its kept list at once, while the slow reading is still under way');
  await p.waitForTimeout(2800);
  ok(await p.evaluate(() => __shipCalls === 2), 'and it was read once more in the background (2 readings in all), not twice');

  // a save: the next reading waits for the sheet
  await p.evaluate(() => { window.__slowFns = {}; });
  await p.evaluate(async () => { try { await call('boardSetMaintenance', B.token, 'x', 'OK', ''); } catch (e) {} });
  ok(await p.evaluate(() => { const e = keepRead(keepKey('boardShipments', [B.token])); return !!e && e.ok === false; }), 'after a save, the kept Shipments list is marked to wait for the sheet');
  await p.evaluate(() => { window.__slowFns = { boardShipments: 1200 }; go('live'); SP.data = null; go('ship'); });
  await p.waitForTimeout(100);
  ok(await p.evaluate(() => SP.data === null), 'so the next opening does not show the list from before the save: it waits, as before');
  await p.waitForTimeout(1500);
  ok(await p.evaluate(() => !!SP.data), 'and shows the list once the sheet answers');

  // the switch off: no copy kept
  // Log out wipes the copies
  await p.evaluate(() => { window.__slowFns = {}; $('logoutBtn').onclick(); });
  ok(await p.evaluate(() => { for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i).indexOf('2c_bk:') === 0) return false; return true; }), 'Log out wipes every kept copy');
  // another log-in never sees a copy of the one before
  await p.evaluate(() => localStorage.setItem('2c_bk:boardData', JSON.stringify({ t: 'zzzzzzzzzzzz', b: PAGE_BUILD, at: Date.now(), w: Date.now(), v: { options: { keepScreens: true } } })));
  await p.fill('#liUser', 'dispatch'); await p.fill('#liPw', 'test-pass-1'); await p.click('#liBtn');
  await p.waitForSelector('#appView:not([hidden])'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => B.data && B.data.perms && B.data.perms.length > 0 && JSON.parse(localStorage.getItem('2c_bk:boardData')).t === B.token.slice(-12)), 'a copy of another log-in is not used (it is replaced by this log-in\'s data)');

  // KEEP_SCREENS = false: nothing kept, each opening waits as before
  await p.evaluate(() => { KEEP_SCREENS = false; $('logoutBtn').onclick(); });
  await p.fill('#liUser', 'dispatch'); await p.fill('#liPw', 'test-pass-1'); await p.click('#liBtn');
  await p.waitForSelector('#appView:not([hidden])'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => B.data.options.keepScreens === false && !localStorage.getItem('2c_bk:boardData') && !keptStart()), 'KEEP_SCREENS = false: no copy is kept and the board waits for the sheet, as before');
  ok(errs.length === 0, 'no page errors on the board' + (errs.length ? ': ' + errs.join(' | ') : ''));

  // ---- the ready answer of the board on the server (BOARD_READY_SECS)
  const sv = await p.evaluate(() => {
    const tok = B.token, o = {}; LIVE_ON = true;      // the ready answer goes with the live marks (bridge.js turns them off for the older checks)
    __opened.length = 0; dbMemo_ = null; const a = boardData(tok); o.firstOpened = __opened.length;
    __opened.length = 0; dbMemo_ = null; const b2 = boardData(tok); o.secondOpened = __opened.length; o.ready = !!b2.ready; o.same = JSON.stringify(Object.assign({}, b2, { ready: undefined, srv: undefined })) === JSON.stringify(Object.assign({}, a, { ready: undefined, srv: undefined }));
    liveBump_('d'); __opened.length = 0; dbMemo_ = null; const c = boardData(tok); o.afterBump = __opened.length; o.cReady = !!c.ready;
    try { boardData(tok.slice(0, -3) + 'xyz'); o.badOk = true; } catch (e) { o.badRefused = /expired/i.test(e.message); }
    BOARD_READY_SECS = 0; __opened.length = 0; dbMemo_ = null; const d0 = boardData(tok); o.offOpened = __opened.length; o.offReady = !!d0.ready; BOARD_READY_SECS = 90;
    return o;
  });
  ok(sv.firstOpened > 0 && sv.secondOpened === 0 && sv.ready && sv.same, 'a second board refresh while nothing changed gets the kept answer without opening the spreadsheet, and it is the same answer');
  ok(sv.afterBump > 0 && !sv.cReady, 'after a change (a driver\'s tap changes the live mark) the next refresh reads the sheets again');
  ok(sv.badRefused && !sv.badOk, 'a wrong or expired log-in is still refused, even with a kept answer');
  ok(sv.offOpened > 0 && !sv.offReady, 'BOARD_READY_SECS = 0: every refresh reads the sheets, as before');

  // ---- driver app: lists kept on the phone
  const d = await ctx.newPage(); const derrs = []; d.on('pageerror', e => derrs.push('PAGEERR ' + e.message));
  await d.route(/unpkg\.com|googleapis|gstatic|openstreetmap|cdnjs/, r => r.abort());
  await d.goto('file://' + path.resolve('test.html'));
  await d.waitForTimeout(400);
  const r = await d.evaluate(async () => {
    setupPortal(); const s = loginUser('2c-0001', '000000'); changePassword(s.token, '', 'secret1');
    app.token = s.token; app.init = Object.assign({}, app.init || {}, initData_());
    const v = await keepCall('getMyPay', true, null, app.token);
    const st = JSON.parse(localStorage.getItem('2c_keep') || 'null');
    const stored = !!(st && st.k && st.k.getMyPay && st.t === app.token.slice(-12) && st.b === PAGE_BUILD);
    // the app is closed and opened again: the memory is empty, the phone still has the list
    KEEP = {}; window.__slowFns = { getMyPay: 3000 }; const t0 = Date.now();
    const v2 = await keepCall('getMyPay', true, null, app.token);
    return { keepPhone: app.init.keepPhone, stored, quick: Date.now() - t0 < 300, same: JSON.stringify(v2) === JSON.stringify(v) };
  });
  ok(r.keepPhone === true && r.stored, 'the driver app keeps the Sahod list on the phone (2c_keep), with the end of the token and the page version');
  ok(r.quick && r.same, 'after the app was closed, Sahod shows the kept list at once while the slow portal is asked in the background');
  const r2 = await d.evaluate(() => { app.token = 'another-token-xxxxxxxxxxxx'; KEEP = {}; keepLoad('getMyPay'); return !KEEP.getMyPay; });
  ok(r2, 'another log-in on the phone does not get the list of the one before');
  ok(derrs.length === 0, 'no page errors in the driver app' + (derrs.length ? ': ' + derrs.join(' | ') : ''));
  await b.close();
  console.log(fails ? ('\n' + fails + ' FAILED') : 'ALL PASSED');
  process.exit(fails ? 1 : 0);
})();
