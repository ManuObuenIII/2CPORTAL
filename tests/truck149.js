// Update 149 (December 31): only containers for 2C trucks on Booking: the Trucking of OCL's sheet is followed after the copy too.
// Run: python3 build.py && node truck149.js   (picture shots/b500). Every container and name is made up.
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: { width: 1366, height: 900 }, timezoneId: 'Asia/Manila' })).newPage();
  await p.addInitScript(() => { for (let i = 20; i < 150; i++) window['__step' + i] = true; });
  p.on('pageerror', e => errs.push(e.message)); await p.route(/unpkg\.com|googleapis|gstatic|openstreetmap|cdnjs/, r => r.abort());
  await p.goto('file://' + path.resolve('boardtest.html')); await p.waitForSelector('#loginView:not([hidden])');
  await p.evaluate(() => {
    setupPortal(); UPDATE_POPUP = false; OCL_COPY_ON = true; OCL_TRUCKING_FOLLOW = true; INCOMING_WRITE = 'ALL'; SHIP_BUDGET_ON = false;
    __props.OCL_SHEET_ID = 'TESTOCL149SHEET0000000000'; __props.INCOMING_SHEET_ID = 'TESTINC149SHEET0000000000'; propsStale_();
    const day = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
    window.N = [1, 2, 3, 4, 5, 6].map(i => 'TRKU149000' + i);
    const o = (no, tr, bl) => [no, 'Juan', '', '', '', '', day(-1), day(3), day(5), tr, '', 'KMC', 'N', 'Sample Consignee', '40', 'Goods', '9,000', 'SAMPLE LINE', bl, '', ''];
    window.ocl = new __Sheet('Sheet1', [['Container No.', '', 'Booking Date', 'Booking Time', 'Storage Time', 'Gateout', 'Gatepass', 'Storage Validity', 'Demurrage', 'Trucking', '', 'Client', 'Port', 'Consignee', 'Con. Size', 'Item', 'Wt.', 'Shipping Line', 'BL No.', 'YARD DATE', 'STORAGE PENALTY START'],
      o(N[0], '2C', 'B1'), o(N[1], '2C', 'B2'), o(N[2], '2C', 'B3'), o(N[4], 'DT', 'OLDBL'), o(N[5], 'CNY', 'B6')]);
    const i = (no, bl) => [no, '', day(3), day(5), '', 'N', 'KMC', '40', 'Goods', '9,000', 'SAMPLE LINE', bl, '', ''];
    window.inc = new __Sheet('Incoming', [['Container No.', 'Out', 'Storage Validity', 'Demurrage', 'Gatepass Remarks', 'Port', 'Broker', 'Con. Size', 'Item Description', 'Wt.', 'Shipping Line', 'BL No.', 'YARD DATE', 'Overstaying'],
      i(N[3], 'B4'), i(N[4], 'NEWBL'), i(N[5], 'B6')]);      // 4: typed by the office only · 5: on another BL in OCL's sheet · 6: another trucker's from the start
    let bk = new __SS([ocl]); bk.title = '2c Copy Dispatch (made-up)'; __BOOKS[__props.OCL_SHEET_ID] = bk; bk = new __SS([inc]); bk.title = 'Incoming (made-up)'; __BOOKS[__props.INCOMING_SHEET_ID] = bk;
    window.truck = (no, v) => { ocl.rows.find(r => r[0] === no)[9] = v; };
    window.read = () => { readMemo_ = {}; dbMemo_ = null; propsStale_(); return boardIncomingSync(B.token); };
    window.list = () => { readMemo_ = {}; dbMemo_ = null; return boardShipments(B.token).available.filter(x => /^TRKU149/.test(x.containerNo)).map(x => x.containerNo.slice(-1)).sort().join(''); };
    window.ship = no => { readMemo_ = {}; dbMemo_ = null; return shipRows_().filter(s => s.containerNo === no); };
  });
  await p.fill('#liUser', 'dispatch'); await p.fill('#liPw', 'test-pass-1'); await p.click('#liBtn'); await p.waitForSelector('#appView:not([hidden])'); await p.waitForFunction(() => !!B.data);
  let r = await p.evaluate(() => { const x = read(); return { l: list(), o: x.incoming.others, inc: inc.rows.length }; });
  ok(r.l === '12345', 'the 2C rows, the one the office typed and the one on another BL are on Booking; the CNY one is not: ' + r.l);
  ok(r.o.length === 1 && r.o[0].trucking === 'CNY' && !r.o[0].trip, 'the reading names the one left out');
  // a booking is typed on 1; 2 is sent to a driver; then all three go to another trucker
  r = await p.evaluate(() => {
    const s = ship(N[0])[0]; shipSet_(tab_(SHIP_SHEET), s.row, { 'BOOKING AT': new Date(2027, 0, 5, 17, 0), 'BOOKING BY': 'DINA' });
    const q = ship(N[1])[0], n = 'MARIO REYES', d = dispatchCreate_('x', { driver: n, plate: plateFor_(n, master_()), work: 'BYAHERO', tripType: 'PORT_TALA', pickup: PORTS[0], drop: TALA_YARD_NAME, containerNo: N[1], size: '40' }, null);
    shipSet_(tab_(SHIP_SHEET), q.row, { 'STATUS': 'ASSIGNED', 'DISPATCH ID': d.id, 'DRIVER': n, 'ASSIGNED AT': new Date() });
    truck(N[0], 'DT'); truck(N[1], 'DT'); truck(N[2], '');
    const osnap = JSON.stringify(ocl.rows), rows = inc.rows.length, x = read();
    return { l: list(), o: x.incoming.others, m: x.message, a: ship(N[0]), b: ship(N[1]), c: ship(N[2]), same: osnap === JSON.stringify(ocl.rows), rows: inc.rows.length === rows, kept: !('trucks' in x.incoming.ocl.last) }; });
  ok(r.l === '45' && r.a[0].status === 'GONE' && r.c[0].status === 'GONE', 'DT and an empty Trucking leave Booking: ' + r.l);
  ok(r.b[0].status === 'ASSIGNED' && r.o.some(x => /2$/.test(x.no) && x.trip && x.trucking === 'DT'), 'the one with a trip stays with its driver and is named');
  ok(r.same && r.rows && r.kept && /2 taken off/.test(r.m), 'nothing is written into OCL\'s sheet and no row leaves the Incoming sheet: ' + r.m);
  await p.evaluate(() => go('ship')); await p.click('#spIncRead'); await p.waitForSelector('#spIncOthers', { state: 'attached' }); await p.waitForTimeout(300);
  await p.evaluate(() => { document.querySelectorAll('.toast').forEach(x => x.remove()); document.querySelector('#spIncCard').scrollIntoView({ block: 'center' }); });
  const t = await p.evaluate(() => document.querySelector('#spIncOthers').textContent + ' | ' + document.querySelector('#spIncOthersTrip').textContent);
  ok(/TRKU1490001 \(DT\), TRKU1490003 \(Trucking empty\)|TRKU1490006/.test(t) && /Has a trip.*TRKU1490002 \(DT\)/.test(t), 'the card says it: ' + t); await p.screenshot({ path: 'shots/b500-trucking.png' });
  // OCL's sheet cannot be read, or the row is no longer in it: the last answer counts
  r = await p.evaluate(() => { const id = __props.OCL_SHEET_ID, k = __BOOKS[id], rows = ocl.rows.slice(), o = {}; delete __BOOKS[id]; const x = read(); o.f = x.incoming.ocl.last.ok; o.l = list(); __BOOKS[id] = k;
    ocl.rows = rows.filter(q => q[0] !== N[0]); read(); o.l2 = list(); ocl.rows = rows; return o; });
  ok(r.f === false && r.l === '45' && r.l2 === '45', 'OCL\'s sheet not readable, or the row gone from it: they stay off (' + r.l + ', ' + r.l2 + ')');
  r = await p.evaluate(() => { truck(N[0], '2C'); read(); const l = list(), a = ship(N[0]); read(); return { l, n: a.length, st: a[0].status, bk: a[0].bookingAt instanceof Date && a[0].bookingAt.getHours(), by: a[0].bookingBy, file: a[0].file, l2: list(), n2: ship(N[0]).length }; });
  ok(r.l === '145' && r.l2 === '145' && r.n === 1 && r.n2 === 1 && r.st === 'AVAILABLE' && r.bk === 17 && r.by === 'DINA' && r.file === 'Incoming sheet', '2C again: the same row is back with its booking: ' + JSON.stringify(r));
  r = await p.evaluate(() => { OCL_TRUCKING_FOLLOW = false; read(); const l = list(); OCL_TRUCKING_FOLLOW = true; read(); return [l, list()]; });
  ok(r[0] === '13456' && r[1] === '145', 'the switch off: as before; on again: only 2C (' + r + ')');
  ok(!errs.length, 'no page errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
