// Update 170 (January 2), ADVISED_FIRST: no import for a driver without an empty return while the CY has an empty with a valid pre-advise of the size of the
// trailer: the Dashboard, By hour, Matches and the server. Run: python3 build.py && node first170.js   (pictures shots/b546 to b548). The clock stands at January 2, 2027, 6:00 AM in Manila.
const { chromium, devices } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const STEPS = ['170','133','134','137','57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122','123','124','139','140','141','146'];
const seed = () => { setupPortal(); UPDATE_POPUP = false; __props.INCOMING_SHEET_ID = 'OFF'; mlSample(); __props.MLIST_SHEET_ID = 'MLTEST'; __props.PROPOSALS_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false;
  const w = ownSheet_(WH_SHEET, WH_HEADERS); w.appendRow(['WH-1', 'SAMPLE CLIENT', 'Address 1', '123 Mabini Street, Barangay 5, Calamba, Laguna', 'Calamba', '', '', '', 'ACTIVE', new Date(), 'x', new Date(), '', '', '']);
  const WHTO = whTo_('Address 1', '123 Mabini Street, Barangay 5, Calamba, Laguna', 'Calamba'), sh = ownSheet_(SHIP_SHEET, SHIP_HEADERS), T = (d, h, m) => new Date(2027, 0, 2 + d, h || 0, m || 0);
  // g = days since the gate pass, st = days until the last day of storage, dl = days until the preferred delivery
  const add = (id, no, o) => { const r = SHIP_HEADERS.map(() => ''), set = (k, v) => { r[SHC[k]] = v; }, E = o.kind === 'EMPTY';
    set('ADDED AT', new Date()); set('SHIPMENT ID', id); set('KIND', o.kind || 'LOADED'); set('CONTAINER NO.', no); set('SIZE', o.size || '40'); set('SHIPPING LINE', 'SAMPLE LINE'); set('CLIENT', 'SAMPLE CLIENT'); set('STATUS', 'AVAILABLE');
    if (E) { set('DESTINATION', o.to); set('LCT', o.lct); } else { set('SOURCE', 'INCOMING'); set('PORT', o.port || 'ATI South Harbor'); set('TRIP TO', 'WH-1'); set('DELIVER TO', WHTO); set('REMARKS', o.rem || ''); set('ITEM', 'CERAMIC TILES'); set('WEIGHT', '26');
      if (o.g !== undefined) set('GATE PASS', typeof o.g === 'string' ? o.g : T(-o.g)); if (o.st !== undefined) { set('STORAGE VALIDITY', T(o.st)); set('DEMURRAGE', T(o.st + 2)); } if (o.dl !== undefined) dlvAdd_([new Date(), no, 'SAMPLE CLIENT', 'WH-1', '', '', '', '', 'x'], T(o.dl, 14)); }
    if (o.bk) set('BOOKING AT', o.bk); sh.appendRow(r); };
  add('I1', 'DSHU1700010', { g: 0, st: 5, bk: T(0, 15), dl: 0 }); add('I2', 'DSHU1700026', { g: 2, st: 5, port: 'MICT', bk: T(0, 16), dl: 1 }); add('I3', 'DSHU1700031', { g: 3, st: 5, bk: T(0, 17), dl: 1, size: '20' });
  add('E4', 'DSHU1700112', { kind: 'EMPTY', to: 'MICT', lct: T(1, 15) }); add('E2', 'DSHU1700128', { kind: 'EMPTY', to: 'MICT', lct: T(1, 15), size: '20' });      // E2: no pre-advise
  window.__pa = (no, lct, x) => { const r = PADV_HEADERS.map(() => ''), set = (k, v) => { r[PAC[k]] = v; }; set('PA ID', 'PA' + no); set('ADDED AT', new Date()); set('CONTAINER NO.', no); set('SIZE', '40'); set('RETURN TO', PORTS.filter(p => /MICT/.test(p))[0]); if (lct) set('LCT', lct); set('LCT SAVED AT', new Date()); if (x) set('CLOSED AT', new Date()); ownSheet_(PADV_SHEET, PADV_HEADERS).appendRow(r); };
  window.__pa('DSHU1700112', T(1, 15));
  window.__ch = (name, type) => { const sh = ownSheet_(CHASSIS_SHEET, CHASSIS_HEADERS), pl = plateFor_(name, master_()), r = chassisRows_().filter(x => x.tractor === pl)[0]; if (r) sh.getRange(r.row, 2).setValue(type); else sh.appendRow(['CH-' + pl, type, 'ACTIVE', '', '', '', '', '', pl]); };
  window.__ch('MARIO REYES', '40 ft'); window.__ch('PEDRO SANTOS', '20 ft');
  const U = tab_('USERNAME'); U.appendRow(['disp2', 'test-pass-7', 'Dispatcher', '', 'owner@example.com', 'Dina Dispatch', '', '']); CacheService.getScriptCache().remove('2c_office_roles_v1'); };
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (opt, user) => {
    const c = await b.newContext(Object.assign({ reducedMotion:'reduce', timezoneId:'Asia/Manila' }, opt)); await c.clock.install({ time: new Date('2027-01-02T06:00:00+08:00') });
    await c.addInitScript(S => { window.__queue = true; S.forEach(n => { window['__step' + n] = true; }); window.__step20dec = window.__step84 = window.__step95 = window.__step105 = true; }, STEPS);
    const s = await c.newPage(); s.setDefaultTimeout(6000); s.on('pageerror', x => errs.push('PAGEERR ' + x.message)); s.on('console', x => { if (/SERVER ERR/.test(x.text())) errs.push(x.text()); });
    await s.route(/googleapis|gstatic|openstreetmap|unpkg|cdnjs/, r => r.abort()); await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])'); await s.addScriptTag({ path: path.resolve('mlsample.js') }); await s.evaluate(seed);
    await s.fill('#liUser', user || 'dispatch'); await s.fill('#liPw', user ? 'test-pass-7' : 'test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForSelector('#liveTable .fp, #flCards .fp', { state:'attached' }); await s.evaluate(() => go('assign')); return s; };
  const kit = s => ({ txt: q => s.innerText(q).then(t => t.replace(/\s+/g, ' ').trim()), idle: () => s.waitForFunction(() => !ASG.n && !loading, null, { timeout: 20000 }), tap: k => s.click('#asgDash [data-dk="' + k + '"]'),
    n: k => s.$eval('#asgDash [data-dk="' + k + '"]', x => Number(/(\d+)\)?$/.exec(x.textContent.replace('✓', '').trim())[1])), nos: () => s.$$eval('.dsh-c', l => l.map(x => x.dataset.no.slice(-3)).sort().join(' ')), st: no => s.$eval('.dsh-c[data-no$="' + no + '"]', x => x.className.split(' ')[1] || ''),
    shot: async (f, full) => { await s.evaluate(() => { document.querySelectorAll('.toast').forEach(x => x.remove()); }); await s.screenshot({ path: 'shots/' + f + '.png', fullPage: !!full }); } });
  const M = 'MARIO REYES', P = 'PEDRO SANTOS', give = (s, no, id, d) => s.evaluate(a => { const x = shipRows_().filter(q => q.id === a.id)[0], m = master_(); try { boardCreateDispatch(B.token, { from: 'assign', driver: a.d, plate: plateFor_(a.d, m), work: 'BYAHERO', tripType: 'PORT_WH', pickup: x.port, drop: 'WH-1', containerNo: a.no, size: x.size, shipId: a.id }); return 'saved'; } catch (e) { return e.message; } }, { no, id, d });
  const again = s => s.evaluate(() => load(false));

  console.log('— the server and the sizes');
  let s = await open({ deviceScaleFactor:2, viewport:{ width:1366, height:900 } }), { txt, idle, tap, nos, shot } = kit(s);
  ok(await s.evaluate(() => { const t = y => trailerSizes_([{ status: 'ACTIVE', tractor: 'NAA 1234', type: y }], 'naa1234').join(); return [t('40 ft'), t('20 ft'), t('Combo 20 / 40 ft'), t(''), trailerSizes_([{ status: 'OUT', tractor: 'NAA 1234', type: '40 ft' }], 'NAA 1234').join()].join('|'); }) === '40|20|20,40||', 'the size of a trailer is read from its Type');
  const F = await s.evaluate(() => B.data.plan.first); ok(F && F.outs.map(x => x.no).join() === 'DSHU1700112', 'one empty with a pre-advise; the 20 footer has none: ' + JSON.stringify(F));
  const no = await give(s, 'DSHU1700010', 'I1', M); ok(/cannot get an import yet: the empty return goes first: DSHU1700112 \(40'\) waits at TCSI/.test(no), 'the server refuses MARIO (40 ft): ' + no);

  console.log('— the dashboard');
  await s.click('#asgVw [data-w=d]'); ok(/Empty return first/.test(await txt('.dsh-dv[data-dk="drv:' + M + '"]')) && !/Empty return first/.test(await txt('.dsh-dv[data-dk="drv:' + P + '"]')), 'MARIO is marked, PEDRO (20 ft, no match) is not');
  await tap('drv:' + M); const b1 = await txt('#asgDash .dsh-bot'); ok(/Empty return first \(1\) MARIO REYES gets an import after an empty return\. 1 × 40' empty with a pre-advise waits at TCSI and fits this trailer\./i.test(b1) && !/DSHU1700010/.test(b1), 'MARIO sees the empty in place of the imports: ' + b1.slice(-420)); await shot('b546-first', true);
  await tap('drv:' + P); ok(/010/.test(await nos()), 'PEDRO gets imports: ' + await nos());

  console.log('— By hour and Matches');
  await s.click('#asgVw [data-w=h]'); await s.evaluate(() => { ASG.pm = true; ASG.h = 15; ASG.k = 'I'; ASG.sel = 'I1'; ASG.late = true; asgDraw(); });
  ok(!(await s.$('#asgSide [data-v="' + M + '"]')) && !!(await s.$('#asgSide [data-v="' + P + '"]')) && /Not shown: 1 \(empty return first\)/.test(await txt('#asgSide')), 'By hour: MARIO is not shown and it says why');
  await s.evaluate(() => { B.data.reachOnly = false; asgDraw(); }); ok(await s.$eval('#asgSide [data-v="' + M + '"]', x => x.disabled && /Empty return first\s*1 empty at TCSI/.test(x.innerText)), 'REACH_ONLY = false: shown, but cannot be tapped'); await s.evaluate(() => { B.data.reachOnly = true; asgDraw(); }); await shot('b547-hour', true);
  const bad = await s.evaluate(M => ASG.M.filter(m => m.d.name === M && !m.l.some(c => c.R)).length, M); ok(bad === 0 && await s.evaluate(() => ASG.M.length) > 0, 'Matches never gives MARIO an import alone');

  console.log('— the empty is given, then the import');
  await s.click('#asgVw [data-w=d]'); await tap('drv:' + M); if (!/MARIO/.test(await txt('.dsh-sel'))) await tap('drv:' + M);
  await tap('go:E4'); await idle(); ok(/010/.test(await nos()) && /MARIO REYES: only the containers/.test(await txt('.dsh-sel')), 'the empty is assigned, MARIO stays picked and the imports open: ' + await nos());
  await tap('go:I1'); await idle(); ok(await s.evaluate(M => dispatchList_().filter(x => x.driver === M && x.status === 'ASSIGNED').length, M) === 2, 'the server takes the import after the return');
  await s.click('#asgUndo'); await idle(); await again(s);
  ok(await give(s, 'DSHU1700026', 'I2', P) === 'saved', 'PEDRO gets an import: no 20 footer with a pre-advise'); await s.context().close();

  console.log('— no match, no size, a pre-advise that ended');
  s = await open({ viewport:{ width:1366, height:900 } }); ({ txt, idle, tap, nos, shot } = kit(s));
  const why = () => s.evaluate(M => advFirst_(M, plateFor_(M, master_())), M);
  ok(/DSHU1700112/.test(await why()), 'blocked at first'); await s.evaluate(M => { __ch(M, ''); refreshMasterData(); }, M); ok(await why() === '', 'no Type typed: the import is allowed'); await again(s); await s.click('#asgVw [data-w=d]'); ok(/Trailer size not set/.test(await txt('.dsh-dv[data-dk="drv:' + M + '"]')), 'and the card says that the size is missing');
  await s.evaluate(M => __ch(M, 'Combo 20 / 40 ft'), M); ok(/DSHU1700112/.test(await why()), 'a combo takes a 40 footer'); await s.evaluate(M => __ch(M, '20 ft'), M); ok(await why() === '', 'a 20 ft trailer has no match'); await s.evaluate(M => __ch(M, '40 ft'), M);
  await s.evaluate(() => __pa('DSHU1700112', new Date(2027, 0, 1, 12))); ok(await why() === '', 'the LCT has passed: not a valid pre-advise'); await s.evaluate(() => __pa('DSHU1700112', null)); ok(/DSHU1700112/.test(await why()), 'a return place with no LCT counts'); await s.evaluate(() => __pa('DSHU1700112', null, true)); ok(await why() === '', 'a closed pre-advise does not'); await s.evaluate(() => __pa('DSHU1700112', new Date(2027, 0, 3, 15)));

  console.log('— the empty a driver already has');
  const has = (st, x, yc, adv) => s.evaluate(a => advHas_('MARIO REYES', Object.assign({ driver: 'MARIO REYES', plate: 'NAA 1234', status: S[a.st], tripId: 'T9', containerNo: 'ZZZU1234567', ms: Date.now() - (a.x.ago || 1) * 3600000 }, a.x), [], a.yc, a.adv || {}), { st, x, yc, adv });
  const W = { tripType: 'PORT_WH', drop: 'WH-1' }, R = { tripType: 'TALA_PORT', drop: 'MICT' };
  ok(await has('OTW_DROP', R) && await has('DROPPED', R) && !(await has('DROPPED', Object.assign({ ago: 20 }, R))), 'on its way back, or returned in the last 12 hours');
  ok(await has('UNLOAD_END', W, null, { ZZZU1234567: { to: 'MICT' } }) && !(await has('UNLOAD_END', W)) && await has('OTW_EMPTY', Object.assign({ emptyReturnTo: 'MICT' }, W)) && !(await has('OTW_EMPTY', Object.assign({ emptyReturnTo: 'TCSI' }, W))), 'the empty of its delivery: with a pre-advise or on the way to the port, not when it goes to TCSI');
  ok(await has('STANDBY', R, { k: 'OUT', cargo: 'EMPTY' }) && !(await has('STANDBY', R)), 'an empty the checker loaded');
  await s.evaluate(() => { ADVISED_FIRST = false; }); await again(s); ok(!(await s.evaluate(() => B.data.plan.first)) && await give(s, 'DSHU1700010', 'I1', M) === 'saved', 'ADVISED_FIRST = false'); await s.context().close();

  console.log('— a phone');
  s = await open(devices['iPhone 13']); ({ txt, idle, tap, nos, shot } = kit(s)); await s.click('#asgVw [data-w=d]'); await tap('drv:' + M); ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('#asgDash button, #asgDash .dsh-c')].every(x => x.scrollWidth <= x.clientWidth + 1)), 'nothing is cut'); await shot('b548-phone', true);
  ok(errs.length === 0, 'no page error: ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 12).join('\n')); process.exit(1); });
