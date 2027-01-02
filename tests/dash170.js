// Update 174 (January 2): the Dashboard of the planner on Assign trips: New, Aging, Penalty and Overstaying from the gate pass day and the storage day, the
// counts that follow each other, the drivers, Assign and Undo. Run: python3 build.py && node dash170.js   (pictures shots/b540 to b543). The clock stands at January 2, 2027, 6:00 AM in Manila.
const { chromium, devices } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const STEPS = ['170','57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122','123','124','139','140','141','146'];
const seed = () => { setupPortal(); UPDATE_POPUP = false; __props.INCOMING_SHEET_ID = 'OFF'; mlSample(); __props.MLIST_SHEET_ID = 'MLTEST'; __props.PROPOSALS_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false;
  const w = ownSheet_(WH_SHEET, WH_HEADERS); w.appendRow(['WH-1', 'SAMPLE CLIENT', 'Address 1', '123 Mabini Street, Barangay 5, Calamba, Laguna', 'Calamba', '', '', '', 'ACTIVE', new Date(), 'x', new Date(), '', '', '']);
  const WHTO = whTo_('Address 1', '123 Mabini Street, Barangay 5, Calamba, Laguna', 'Calamba'), sh = ownSheet_(SHIP_SHEET, SHIP_HEADERS), T = (d, h, m) => new Date(2027, 0, 2 + d, h || 0, m || 0);
  // g = days since the gate pass, st = days until the last day of storage, dl = days until the preferred delivery
  const add = (id, no, o) => { const r = SHIP_HEADERS.map(() => ''), set = (k, v) => { r[SHC[k]] = v; }, E = o.kind === 'EMPTY';
    set('ADDED AT', new Date()); set('SHIPMENT ID', id); set('KIND', o.kind || 'LOADED'); set('CONTAINER NO.', no); set('SIZE', o.size || '40'); set('SHIPPING LINE', 'SAMPLE LINE'); set('CLIENT', 'SAMPLE CLIENT'); set('STATUS', 'AVAILABLE');
    if (E) { set('DESTINATION', o.to); set('LCT', o.lct); } else { set('SOURCE', 'INCOMING'); set('PORT', o.port || 'ATI South Harbor'); set('TRIP TO', 'WH-1'); set('DELIVER TO', WHTO); set('REMARKS', o.rem || ''); set('ITEM', 'CERAMIC TILES'); set('WEIGHT', '26');
      if (o.g !== undefined) set('GATE PASS', typeof o.g === 'string' ? o.g : T(-o.g)); if (o.st !== undefined) { set('STORAGE VALIDITY', T(o.st)); set('DEMURRAGE', T(o.st + 2)); } if (o.dl !== undefined) dlvAdd_([new Date(), no, 'SAMPLE CLIENT', 'WH-1', '', '', '', '', 'x'], T(o.dl, 14)); }
    if (o.bk) set('BOOKING AT', o.bk); sh.appendRow(r); };
  add('N0', 'DSHU1700010', { g: 0, st: 5, rem: 'CLEAR', bk: T(0, 15), dl: 0 }); add('N2', 'DSHU1700026', { g: 2, st: 3, rem: 'X-RAY', port: 'MICT' }); add('A3', 'DSHU1700031', { g: 3, st: 3, rem: 'YELLOW', bk: T(0, 16), dl: 1, size: '20' });
  add('A9', 'DSHU1700047', { g: 9, rem: 'DEA', port: 'MICT' }); add('P2', 'DSHU1700052', { g: 1, st: 2, bk: T(0, 14), dl: 3, port: 'MICT' }); add('P0', 'DSHU1700068', { g: 6, st: 0, rem: 'CLEAR', dl: -2 });
  add('O1', 'DSHU1700073', { g: 7, st: -1, rem: 'RED = DEA', bk: T(0, 4), dl: -1, size: '45' }); add('W1', 'DSHU1700089', { g: 'Released', st: 8 }); add('X1', 'DSHU1700094', { st: 1, bk: T(0, 13) }); add('ND', 'DSHU1700107', { g: 1, st: 6, bk: T(0, 17) });
  add('E1', 'DSHU1700112', { kind: 'EMPTY', to: 'MICT', lct: T(1, 15), bk: T(0, 12) });
  const m = master_(), P = 'PEDRO SANTOS'; window.__sent = dispatchCreate_('x', { driver: P, plate: plateFor_(P, m), work: 'HUSTLING', tripType: 'TALA_PORT', pickup: TALA_YARD_NAME, drop: PORTS.filter(p => /MICT/.test(p))[0], containerNo: 'DSHU1700112', size: '40', shipId: 'E1' }, null);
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
  const M = 'MARIO REYES', P = 'PEDRO SANTOS';

  console.log('— the groups');
  let s = await open({ deviceScaleFactor:2, viewport:{ width:1366, height:900 } }), { txt, idle, tap, n, nos, st, shot } = kit(s);
  ok(await s.isVisible('#asgMid') && !(await s.isVisible('#asgDash')), 'Assign trips still opens By hour'); await s.click('#asgVw [data-w=d]'); await shot('b540-dashboard', true);
  ok(await nos() === '010 026 031 047 052 068 073 089 107', 'the containers at the port with a gate pass: ' + await nos()); ok(/1 container at the port with no gate pass yet/.test(await txt('#asgDash')), 'the one without is only counted');
  ok(await st('010') === 'NEW' && await st('026') === 'NEW', 'gate pass of today and 2 days old: New'); ok(await st('031') === 'AGE' && await st('047') === 'AGE', '3 days old, and 9 days with no storage day: Aging');
  ok(await st('052') === 'PEN' && await st('068') === 'PEN', '2 days before the last day of storage, and that day itself: Penalty'); ok(await st('073') === 'OVER', 'one day after it: Overstaying'); ok(await st('089') === '' && /1 container with no gate pass day/.test(await txt('#asgDash')), 'a gate pass with no day stands only under All');
  ok([await n('st:'), await n('st:NEW'), await n('st:AGE'), await n('st:PEN'), await n('st:OVER')].join() === '9,3,2,2,1', 'the counts');
  ok(/DSHU1700052 40' · No remark Booked Jan 2, 2:00 PM SAMPLE CLIENT CERAMIC TILES 26 tons .* Gate pass: 1 day old Storage: Jan 4 Demurrage: Jan 6 Penalty 2 days before penalty Delivery: Jan 5, 2:00 PM 3 days left/i.test(await txt('.dsh-c[data-no$="052"]')), 'a card: ' + await txt('.dsh-c[data-no$="052"]'));

  console.log('— the counts follow each other');
  const five = await Promise.all(['dlv:WITH','dlv:NONE','dlv:TODAY','dlv:TOM','dlv:UP','dlv:LATE','bk:B','bk:U'].map(n)); ok(five.join() === '5,4,1,1,1,2,5,4', 'delivery schedule and booking: ' + five);
  await tap('st:PEN'); ok(await nos() === '052 068' && await n('dlv:') === 2 && await n('bk:B') === 1 && await n('st:NEW') === 3, 'Penalty: two containers; the other lists count only those'); await tap('bk:B'); ok(await nos() === '052' && await n('st:') === 5, 'and Booked'); await tap('reset');
  await tap('port:MICT'); ok(await nos() === '010 031 068 073 089 107' && await n('port:MICT') === 3 && await n('size:40') === 4 && await n('st:NEW') === 2, 'without MICT'); await tap('size:40'); ok(await nos() === '031 073', 'without 40 footers'); await tap('gate:RED'); ok(await nos() === '031', 'without DEA'); await tap('reset'); ok(await n('st:') === 9, 'Reset');

  console.log('— the drivers');
  const pc = await txt('.dsh-dv[data-dk="drv:' + P + '"]'); ok(/MICT · 40' LCT: Jan 3, 3:00 PM Return ETA: \d+:\d\d AM ETA .*: \d+:\d\d [AP]M/.test(pc), 'PEDRO returns an empty: ' + pc); ok(/No empty to return/.test(await txt('.dsh-dv[data-dk="drv:' + M + '"]')), 'MARIO has none');
  ok(await s.evaluate(() => { const t = asgDriver; const l = [...document.querySelectorAll('.dsh-dv')].map(b => dshEtas(t(b.dataset.dk.slice(4)), [{ port: 'x', a: 'MICT' }, { port: 'y', a: 'ATI South Harbor' }])[0].at); return l.length > 1 && l.every((v, i) => v && (!i || v >= l[i - 1])); }), 'every card has an ETA, the earliest first');
  ok(await s.evaluate(P => { const d = asgDriver(P), c = dshBox(dpShipOf('P2')); return Math.abs(dshEtas(d, [{ port: 'MICT', a: c.a }])[0].at - asgTry(d, c).at) < 60000; }, P), 'the ETA on the card is the one of the container');
  ok(await s.evaluate(() => { const d = Object.assign({}, asgDriver('MARIO REYES'), { cur: null }); return dshEtas(d, [{ port: 'x', a: 'MICT' }])[0].at === null; }), 'not known: no ETA is made up');
  await tap('ret:None'); ok(!(await s.$('.dsh-dv[data-dk="drv:' + M + '"]')) && !!(await s.$('.dsh-dv[data-dk="drv:' + P + '"]')), 'the filter Return'); await tap('ret:None');
  await tap('drv:' + P); const sel = await txt('#asgDash .dsh-bot'); ok(!/DSHU1700026|DSHU1700107/.test(sel) && /DSHU1700052.*Double/.test(sel), 'PEDRO: only what PEDRO can take: ' + await nos()); ok(/4 \(not booked yet\)/.test(await txt('.dsh-sel')) && /no preferred delivery date yet/.test(await txt('.dsh-sel')), 'and why the others are not there: ' + await txt('.dsh-sel')); await shot('b541-driver', true);
  await tap('go:P2'); await idle(); let d = await s.evaluate(() => dispatchList_().filter(x => x.containerNo === 'DSHU1700052' && x.status === 'ASSIGNED')[0]); ok(d && d.driver === P && !!d.pair, 'assigned on the server, a double transaction with the return'); ok(!/052/.test(await nos()) && !(await s.$('.dsh-dv[data-dk="drv:' + P + '"]')) && /DSHU1700052/.test(await txt('#asgDone')), 'it leaves the list, PEDRO too, and stands under Assigned'); await shot('b542-assigned', true);
  await s.click('#asgUndo'); await idle(); ok(/052/.test(await nos()) && !!(await s.$('.dsh-dv[data-dk="drv:' + P + '"]')), 'Undo'); ok(await s.evaluate(() => !dispatchList_().some(x => x.containerNo === 'DSHU1700052' && x.status === 'ASSIGNED')), 'on the server too');
  await s.click('#asgVw [data-w=h]'); ok(await s.isVisible('#asgMid') && await s.isVisible('#asgSide') && !(await s.isVisible('#asgDash')), 'By hour is as before'); await s.click('#asgVw [data-w=m]'); ok(await s.isVisible('#asgMt'), 'Matches too');

  console.log('— only the drivers who reach the required time');
  await s.click('#asgVw [data-w=d]'); await tap('reset'); const J = 'JUAN DELA CRUZ', who = () => s.$$eval('.dsh-dv', l => l.map(x => (x.dataset.n || x.dataset.dk.slice(4)).split(' ')[0]).sort().join(' '));
  ok(await who() === 'JUAN MARIO PEDRO', 'nothing picked: who reaches a container here: ' + await who()); await tap('ct:P2'); ok(await nos() === '052' && await who() === 'JUAN MARIO PEDRO' && /Can be at MICT by 2:00 PM for DSHU1700052/.test(await txt('.dsh-dr')) && /ETA MICT: 7:30 AM 6 h 30 min early Assign/.test(await txt('.dsh-dv[data-n="' + M + '"]')), 'a container picked: its drivers, ETA and time left: ' + await txt('.dsh-dv[data-n="' + M + '"]')); await shot('b549-container', true);
  ok(!!(await s.$('.dsh-c')) && !(await s.$('#asgDash [data-dk="ct:O1"]')), 'a booking that has passed has no drivers'); await s.evaluate(() => { window.__e = flEta; flEta = (x, l) => { const e = __e(x, l); if (x.plate === 'NCC 9012') e.cur.ms += 7200000; return e; }; dpShipOf('P2').bookingMs = Date.parse('2027-01-02T08:00:00+08:00'); asgDraw(); });
  ok(await who() === 'JUAN PEDRO' && /Not shown: 1 \(cannot be there in time\)/.test(await txt('.dsh-dr')), 'booked at 8:00 AM: MARIO (9:30 AM) is hidden and counted: ' + await txt('.dsh-dr')); await s.evaluate(() => { dpShipOf('P2').bookingMs = Date.parse('2027-01-02T07:00:00+08:00'); asgDraw(); }); ok(await who() === '' && /No driver can be there in time/.test(await txt('.dsh-dr')), 'booked at 7:00 AM: nobody'); await s.evaluate(() => load(false)); await tap('ct:P2');
  await s.evaluate(() => { flEta = (x, l) => x.plate === 'NAA 1234' ? { cur: null, why: 'SAMPLE' } : __e(x, l); asgDraw(); }); ok(await who() === 'MARIO PEDRO' && /1 \(no known ETA\)/.test(await txt('.dsh-dr')), 'no known ETA: not shown, only counted: ' + await txt('.dsh-dr'));
  await s.click('#asgVw [data-w=h]'); await s.evaluate(() => { ASG.pm = true; ASG.h = 14; ASG.k = 'I'; ASG.sel = 'P2'; asgDraw(); }); ok(!(await s.$('#asgSide [data-late]')) && !/JUAN/.test(await txt('#asgTrk')) && /Not shown: 1 \(no known ETA\)/.test(await txt('#asgSide')), 'By hour too, with no button for the others'); await s.evaluate(() => { flEta = __e; ASG.pm = false; ASG.h = 4; ASG.sel = 'O1'; asgDraw(); }); ok(!(await s.$('#asgSide .asg-drv')) && /Set a new booking on Booking/.test(await txt('#asgSide')), 'By hour: a booking that has passed');
  await s.click('#asgVw [data-w=d]'); await tap('ct:P2'); await tap('to:' + M); await idle(); ok(await s.evaluate(M => dispatchList_().some(x => x.containerNo === 'DSHU1700052' && x.status === 'ASSIGNED' && x.driver === M), M), 'Assign from the driver'); await s.click('#asgUndo'); await idle();

  console.log('— the switches');
  await s.evaluate(() => { GATE_NEW_DAYS = 3; PENALTY_NEAR_DAYS = 0; }); await s.evaluate(() => load(false)); await s.click('#asgVw [data-w=d]'); ok(await st('031') === 'NEW' && await st('052') === 'NEW' && await st('068') === 'PEN' && /up to 3 days old/.test(await s.$eval('#asgDash', x => x.textContent)), 'GATE_NEW_DAYS and PENALTY_NEAR_DAYS');
  await s.evaluate(() => { PLANNER_DASH = false; }); await s.evaluate(() => load(false)); ok(!(await s.$('#asgVw [data-w=d]')) && await s.isVisible('#asgMid'), 'PLANNER_DASH = false'); await s.context().close();

  console.log('— a phone, a tablet, an account that only looks');
  s = await open(devices['iPhone 13']); ({ txt, idle, tap, n, nos, st, shot } = kit(s)); await s.click('#asgVw [data-w=d]'); const fits = () => s.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1 && [...document.querySelectorAll('#asgDash button, #asgDash .dsh-c, #asgVw button')].every(x => x.scrollWidth <= x.clientWidth + 1));
  ok(await fits(), 'a phone: nothing is cut'); await shot('b543-phone', true); await tap('drv:' + P); ok(await fits(), 'with a driver too'); await shot('b544-phone-driver', true); await tap('drv:' + P); await tap('ct:P2'); ok(await fits(), 'with a container picked'); await shot('b548b-phone-container', true);
  await s.context().close(); s = await open({ viewport:{ width:1024, height:700 } }); ({ txt, idle, tap, n, nos, st, shot } = kit(s)); await s.click('#asgVw [data-w=d]'); const cut = () => s.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1); for (const w of [1080, 1024, 900, 800, 780]) { await s.setViewportSize({ width: w, height: 700 }); ok(await cut(), w + ' wide'); } await s.setViewportSize({ width: 1024, height: 700 }); await shot('b545-tablet', true);
  await s.evaluate(() => { B.data.blocked = ['boardCreateDispatch']; asgDraw(); }); await tap('drv:' + P); ok(!(await s.$('#asgDash .dsh-go')) && !!(await s.$('.dsh-c')), 'an account that only looks has no Assign button');
  ok(errs.length === 0, 'no page error: ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 12).join('\n')); process.exit(1); });
