// Update 146 (December 30): Assign trips: empties at their LCT, one import for each driver, the preferred delivery shown and needed.
// Run: python3 build.py && node assign146.js   (pictures shots/b480 to b485). The clock stands at December 30, 2026, 6:00 AM in Manila.
const { chromium, devices } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const STEPS = ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122','123','124','139','140','141','146'];
const seed = () => { setupPortal(); UPDATE_POPUP = false; __props.INCOMING_SHEET_ID = 'OFF'; mlSample(); __props.MLIST_SHEET_ID = 'MLTEST'; __props.PROPOSALS_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false; DISPATCH_CHAT = true;
  const w = ownSheet_(WH_SHEET, WH_HEADERS); w.appendRow(['WH-1', 'SAMPLE CLIENT', 'Address 1', '123 Mabini Street, Barangay 5, Calamba, Laguna', 'Calamba', '', '', '', 'ACTIVE', new Date(), 'x', new Date(), '', '', '']);
  const WHTO = whTo_('Address 1', '123 Mabini Street, Barangay 5, Calamba, Laguna', 'Calamba'), sh = ownSheet_(SHIP_SHEET, SHIP_HEADERS), T = (h, m, d) => new Date(2026, 11, 30 + (d || 0), h, m || 0);
  const add = (id, no, kind, book, dest, o) => { o = o || {}; const r = SHIP_HEADERS.map(() => ''), set = (k, v) => { r[SHC[k]] = v; };
    set('ADDED AT', new Date()); set('SHIPMENT ID', id); set('KIND', kind); set('CONTAINER NO.', no); set('SIZE', '40'); set('SHIPPING LINE', 'SAMPLE LINE'); set('CLIENT', 'SAMPLE CLIENT'); set('STATUS', 'AVAILABLE');
    if (kind === 'LOADED') { set('SOURCE', 'INCOMING'); set('PORT', o.port || 'ATI South Harbor'); set('TRIP TO', dest); if (dest === 'WH-1') set('DELIVER TO', WHTO); if (o.st) set('STORAGE VALIDITY', T(0, 0, o.st)); } else { set('DESTINATION', dest); set('LCT', T(0, 0, 5)); }
    if (book) set('BOOKING AT', book); sh.appendRow(r); };
  add('I1', 'ASGU1410011', 'LOADED', T(9), 'WH-1', { st: -3 }); add('I2', 'ASGU1410022', 'LOADED', T(9, 30), 'TCSI', { st: 1 }); add('I3', 'ASGU1410033', 'LOADED', T(9), '');
  add('E1', 'ASGU1410044', 'EMPTY', T(10), 'MICT'); add('I4', 'ASGU1410055', 'LOADED', T(13), 'WH-1', { port: 'MICT' }); add('I5', 'ASGU1410066', 'LOADED', T(15), 'TCSI');
  add('I6', 'ASGU1410077', 'LOADED', T(0), 'TCSI'); add('I7', 'ASGU1410088', 'LOADED', T(5), 'TCSI'); add('I8', 'ASGU1410099', 'LOADED', T(8, 0, 1), 'TCSI'); add('I9', 'ASGU1410103', 'LOADED', null, 'TCSI'); add('E2', 'ASGU1410111', 'EMPTY', T(16), 'MICT'); add('IA', 'ASGU1410128', 'LOADED', T(7), 'TCSI');
  add('L1', 'ASGU1410201', 'EMPTY', null, 'ATI South Harbor'); add('L2', 'ASGU1410216', 'EMPTY', null, 'MICT'); add('L3', 'ASGU1410221', 'EMPTY', null, 'MICT'); add('L4', 'ASGU1410237', 'EMPTY', null, 'MICT');
  const lc = (id, v) => shipSet_(sh, shipRows_().filter(x => x.id === id)[0].row, { 'LCT': v }); lc('L1', T(16, 30)); lc('L2', T(5, 0, 1)); lc('L3', ''); lc('L4', T(4));
  // the pre-adviser typed a later LCT for L4
  const pa = ownSheet_(PADV_SHEET, PADV_HEADERS), pr = PADV_HEADERS.map(() => ''), ps = (k, v) => { pr[PAC[k]] = v; }; ps('PA ID', 'PA-1'); ps('ADDED AT', new Date()); ps('CONTAINER NO.', 'ASGU1410237'); ps('LCT', T(18)); ps('RETURN TO', 'ATI'); ps('LCT SAVED AT', new Date()); pa.appendRow(pr);
  window.wish = (no, d) => dlvAdd_([new Date(), no, 'SAMPLE CLIENT', 'WH-1', '', '', '', '', 'x'], d); wish('ASGU1410011', T(14)); wish('ASGU1410055', T(19)); wish('ASGU1410066', T(20, 30)); wish('ASGU1410022', T(0, 0, 1));
  // JUAN is on the way to the warehouse: out of the port one hour ago; the others are free at TCSI
  const m = master_(), n = 'JUAN DELA CRUZ', plate = plateFor_(n, m), no = 'ASGU1410909', NOW = Date.now(), d = dispatchCreate_('x', { driver: n, plate, work: 'BYAHERO', tripType: 'PORT_WH', pickup: PORTS[0], drop: WHTO, containerNo: no, size: '40' }, null), st = ownSheet_(STATUS_SHEET, STATUS_HEADERS), L = ownSheet_(LIVE_SHEET, LIVE_HEADERS);
  dispatchMark_(d.row, { 'STATUS': 'ACCEPTED', 'TRIP ID': 'T-141' });
  const r = STATUS_HEADERS.map(() => ''), set = (k, v) => { r[SC[k]] = v; }; set('TIMESTAMP', new Date(NOW - 3600000)); set('PLATE', plate); set('DRIVER', n); set('STATUS', S.CONTAINER_OUT); set('TRIP ID', 'T-141'); set('TRIP TYPE', 'PORT_WH'); set('PICKUP', PORTS[0]); set('DROP / CONSIGNEE', WHTO); set('CONTAINER NO.', no); set('SIZE', '40'); set('ASSIGNMENT', 'BYAHERO'); st.appendRow(r);
  const l = LIVE_HEADERS.map(() => ''); l[0] = plate; l[1] = n; l[2] = S.CONTAINER_OUT; l[3] = 'LOADED'; l[4] = no; l[5] = WHTO; l[9] = new Date(NOW - 3600000); L.appendRow(l);
  const U = tab_('USERNAME'); U.appendRow(['disp2', 'test-pass-7', 'Dispatcher', '', 'owner@example.com', 'Dina Dispatch', '', '']); CacheService.getScriptCache().remove('2c_office_roles_v1'); };
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (opt, steps, user) => {
    const c = await b.newContext(Object.assign({ reducedMotion:'reduce', timezoneId:'Asia/Manila' }, opt)); await c.clock.install({ time: new Date('2026-12-30T06:00:00+08:00') });
    await c.addInitScript(S => { window.__queue = true; S.forEach(n => { window['__step' + n] = true; }); window.__step20dec = window.__step84 = window.__step95 = window.__step105 = true; }, steps || STEPS);
    const s = await c.newPage(); s.setDefaultTimeout(6000); s.on('pageerror', x => errs.push('PAGEERR ' + x.message)); s.on('console', x => { if (/SERVER ERR/.test(x.text()) && !/ASGU1410099 is no longer/.test(x.text())) errs.push(x.text()); });
    await s.route(/googleapis|gstatic|openstreetmap|unpkg|cdnjs/, r => r.abort()); await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])'); await s.addScriptTag({ path: path.resolve('mlsample.js') }); await s.evaluate(seed);
    await s.fill('#liUser', user || 'dispatch'); await s.fill('#liPw', user ? 'test-pass-7' : 'test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForSelector('#liveTable .fp, #flCards .fp', { state:'attached' }); return s; };
  const M = 'MARIO REYES', P = 'PEDRO SANTOS', J = 'JUAN DELA CRUZ';
  const kit = s => ({ txt: q => s.innerText(q).then(t => t.replace(/\s+/g, ' ').trim()), idle: () => s.waitForFunction(() => !ASG.n && !loading, null, { timeout: 20000 }),
    shot: async f => { await s.evaluate(() => { document.querySelectorAll('.toast').forEach(x => x.remove()); }); await s.screenshot({ path: 'shots/' + f + '.png' }); },
    disp: no => s.evaluate(n => dispatchList_().filter(x => x.containerNo === n && x.status === 'ASSIGNED').map(d => ({ id: d.id, type: d.tripType, driver: d.driver, pair: d.pair, order: d.order, pickup: d.pickup, drop: d.drop }))[0] || null, no) });

  console.log('— empties with an LCT');
  let s = await open({ deviceScaleFactor:2, viewport:{ width:1366, height:900 } }), { txt, idle, shot, disp } = kit(s);
  await s.evaluate(() => go('assign')); await s.click('#asgAp [data-p="1"]'); await s.click('#asgHrs [data-h="16"]'); await s.click('#asgMid [data-k=R]'); let mid = await txt('#asgMid');
  ok(/4:00 PM: 2 containers/.test(mid) && /ASGU1410201 40' LCT in 24 h LCT 4:30 PM · TCSI → ATI/.test(mid), 'an empty with an LCT and no booking stands at the hour of its LCT: ' + mid); ok(/1 empty return with no LCT and no booking yet/.test(mid), 'one with neither is counted'); await shot('b480-lct');
  await s.click('#asgHrs [data-h="18"]'); mid = await txt('#asgMid'); ok(/ASGU1410237.*LCT 6:00 PM · TCSI → ATI/.test(mid), 'the LCT and place of the pre-adviser count before those of the yard report: ' + mid);
  await s.click('#asgNext'); await s.click('#asgHrs [data-h="5"]').catch(() => s.click('#asgAp [data-p="0"]').then(() => s.click('#asgHrs [data-h="5"]'))); ok(/ASGU1410216.*LCT 5:00 AM/.test(await txt('#asgMid')), 'tomorrow 5:00 AM: that LCT'); await s.click('#asgPrev');

  console.log('— the preferred delivery');
  await s.click('#asgAp [data-p="0"]'); await s.click('#asgHrs [data-h="9"]'); await s.click('#asgMid [data-k=I]'); mid = await txt('#asgMid');
  ok(/ASGU1410011.*Preferred delivery: Dec 30, 2:00 PM/.test(mid), 'shown on the import: ' + mid); ok(/ASGU1410022.*Preferred delivery: Dec 31 Not yet: set the time of its preferred delivery/.test(mid), 'a day without a time is not enough'); await shot('b481-preferred');
  await s.click('#asgHrs [data-h="7"]'); ok(/ASGU1410128.*Preferred delivery: none yet Not yet: set its preferred delivery date and time on Booking first/.test(await txt('#asgMid')) && await s.$$eval('#asgMid .asg-row.off', l => l.length) === 1, 'none: it cannot be assigned');
  const say = (no, id, drv) => s.evaluate(a => { try { const x = dpShipOf(a[1]); boardCreateDispatch(B.token, Object.assign(plTripOf(x, a[2], x.pickup, plateFor_(a[2], master_())), { from: 'assign' })); return 'sent'; } catch (e) { return e.message; } }, [no, id, drv]);
  ok(/Set its preferred delivery date and time/.test(await say('', 'IA', P)), 'the server refuses it too'); ok(/JUAN DELA CRUZ already has an import delivery \(ASGU1410909\)/.test(await say('', 'I5', J)), 'and an import for a driver who is still delivering one');

  console.log('— one import for each driver');
  await s.click('#asgAp [data-p="1"]'); await s.click('#asgHrs [data-h="15"]'); ok(!(await txt('#asgTrk')).includes(J), 'JUAN is on a delivery: not offered'); await s.click('.asg-row[data-c=I5]'); await s.click('#asgTrk .asg-drv[data-v="' + M + '"]'); await idle(); ok((await disp('ASGU1410066') || {}).driver === M, 'MARIO gets one');
  await s.click('#asgHrs [data-h="13"]'); await s.click('#asgSide [data-late]'); ok(await s.$eval('#asgTrk .asg-drv[data-v="' + M + '"]', x => x.disabled && /Has an import delivery/.test(x.innerText)), 'then MARIO cannot be picked for another one'); await shot('b482-one-import');
  ok(/MARIO REYES already has an import delivery \(ASGU1410066\)/.test(await say('', 'I4', M)), 'the server refuses it');
  await s.click('#asgHrs [data-h="18"]'); await s.click('#asgMid [data-k=R]').catch(() => 0); ok(/Double/.test(await s.$eval('#asgTrk .asg-drv[data-v="' + M + '"]', x => x.innerText)), 'a return with LCT 6:00 PM: MARIO can do it before the 3:00 PM import, a double');
  await s.click('.asg-row[data-c=L4]'); await s.click('#asgTrk .asg-drv[data-v="' + M + '"]'); await idle(); const r = await disp('ASGU1410237'), i = await disp('ASGU1410066'); ok(r && r.pair === i.id && i.pair === r.id && r.order < i.order && /ATI|South Harbor/i.test(r.drop), 'on the server: the return, then the import, one double transaction: ' + JSON.stringify([r, i]));
  const dn = await txt('#asgDone'); ok(/Double transaction LCT 6:00 PM Empty return.*3:00 PM Import delivery.*Preferred delivery: Dec 30, 8:30 PM/.test(dn), 'under Assigned: ' + dn); await shot('b483-double');

  console.log('— Matches');
  await s.click('#asgVw [data-w=m]'); ok(await s.evaluate(() => ASG.M.every(m => m.l.filter(c => !c.R).length < 2) && ASG.M.every(m => !/MARIO|JUAN/.test(m.d.name) || m.l.every(c => c.R)) && ASG.M.filter(m => m.l.some(c => !c.R)).length === new Set(ASG.M.filter(m => m.l.some(c => !c.R)).map(m => m.d.name)).size), 'no driver is matched with a second import'); const mt = await txt('#asgMt'); ok(/ASGU1410128 Set its preferred delivery/.test(mt), 'the reasons: ' + mt); await shot('b484-matches');
  await s.click('#asgMt [data-all]'); await idle(); ok(await s.evaluate(() => { const o = {}; dispatchList_().filter(x => x.status === 'ASSIGNED' && TRIP_TYPES[x.tripType].cargo === 'LOADED').forEach(x => o[x.driver] = (o[x.driver] || 0) + 1); return Object.values(o).every(n => n === 1) && Object.keys(o).length === 2; }) && !(await s.$$eval('.toast.bad', l => l.length)), 'Assign all: one import each, nothing refused'); await s.context().close();
  s = await open(devices['iPhone 13']); ({ txt, idle, shot, disp } = kit(s)); await s.evaluate(() => go('assign')); await s.tap('#asgHrs [data-h="9"]'); ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'a phone: no sideways scroll'); await shot('b485-phone');
  ok(errs.length === 0, 'no page error: ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 12).join('\n')); process.exit(1); });
