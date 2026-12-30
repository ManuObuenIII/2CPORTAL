// December 29: a container that leaves the port without a trip in the portal keeps its gate out (the Out column of the Incoming sheet), so that Pre-adviser lists it.
// Made-up containers. node gateout.js [path of another Code.gs]
const fs = require('fs'), vm = require('vm');
global.window = global;
['mock.js', 'seed.js', process.argv[2] || '../app/Code.gs'].forEach(f => vm.runInThisContext(fs.readFileSync(f, 'utf8')));
global.__ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) global.__bad = (global.__bad || 0) + 1; };
vm.runInThisContext(`(function(){
  var tab = function(n) { return __DB.getSheetByName(n); }, ok = __ok, DAY = 86400000, ID = 'TESTOUT', off = officeLogin('dispatch', 'test-pass-1');
  TRAVEL_ON = false; OCL_COPY_ON = false; INCOMING_BACKGROUND = true; PREADV_ON = true;
  var day = function(n) { var d = new Date(Date.now() + n * DAY); d.setHours(0, 0, 0, 0); return d; }, mm = function(d) { return fmt_(d, 'MM/dd'); }, key = function(d) { return fmt_(d, 'yyyy-MM-dd'); };
  var no = function(i) { var s = 'OUTU50000' + i, v = 'OUTU', q = s.slice(4), T = '0123456789A?BCDEFGHIJK?LMNOPQRSTU?VWXYZ', t = 0; for (var k = 0; k < 10; k++) t += T.indexOf(s[k]) * Math.pow(2, k); return s + (t % 11 % 10); };
  var N = [0, 1, 2, 3, 4, 5, 6].map(function(i) { return no(10 + i).slice(0, 11); });
  var row = function(n, out, bl) { return [n, out, day(4), day(6), '', 'N', 'SAMPLE BROKER', '40', 'GOODS', '9,000', 'SINOTRANS', bl, '', '']; };
  var inc = new __Sheet('Sheet1', [['Container No.', 'Out', 'Storage Validity', 'Demurrage', 'Gatepass Remarks', 'Port', 'Broker', 'Con. Size', 'Item', 'Wt.', 'Shipping Line', 'BL No.', 'YARD DATE', 'Overstaying']]
    .concat(N.slice(0, 6).map(function(n, i) { return row(n, '', 'B' + i); })));
  inc.maxCols = 15; var book = new __SS([inc]); book.title = 'Incoming (test)'; __BOOKS[ID] = book;
  var fresh = function() { readMemo_ = {}; dbMemo_ = null; propsStale_(); }, read = function() { fresh(); return boardIncomingSync(off.token); };
  __props.INCOMING_SHEET_ID = ID; read();
  var ship = function(n) { fresh(); return shipRows_().filter(function(s) { return s.containerNo === n; }).pop(); }, pre = function(n) { fresh(); return padvItems_().filter(function(x) { return x.containerNo === n; })[0]; };
  ok(N.slice(0, 6).every(function(n) { return ship(n).status === 'AVAILABLE' && !pre(n); }), 'six containers wait at the port, none is on Pre-adviser');
  // 0: a real day · 1: "12/28" as text · 2: TIP · 3: the wrong month · 4: stays · 5: its row is taken out of the sheet
  inc.rows[1][1] = day(-1); inc.rows[2][1] = mm(day(-2)); inc.rows[3][1] = 'TIP'; inc.rows[4][1] = mm(day(-31)); inc.rows.splice(6, 1);
  read();
  var s = N.slice(0, 6).map(ship), today = key(new Date());
  ok(s[0].status === 'GONE' && s[0].outAt instanceof Date && key(s[0].outAt) === key(day(-1)), 'a day in Out: the container is off Booking and its gate out is kept');
  ok(s[1].outAt instanceof Date && key(s[1].outAt) === key(day(-2)), 'a day typed as text too');
  ok(s[2].status === 'GONE' && s[2].outAt instanceof Date && key(s[2].outAt) === today, 'TIP: the day the portal saw it');
  ok(s[3].outAt instanceof Date && key(s[3].outAt) === today, 'a day of the wrong month: the day the portal saw it');
  ok(s[4].status === 'AVAILABLE' && !s[4].outAt && s[5].status === 'GONE' && !s[5].outAt, 'the one that waits stays; a row that was taken out of the sheet gets no gate out');
  ok([0, 1, 2, 3].every(function(i) { var p = pre(N[i]); return p && p.cyc.out && !p.cyc.back && p.state === 'READY'; }), 'the four are on Pre-adviser, ready to be asked for (SINOTRANS: at gate out)');
  ok(!pre(N[4]) && !pre(N[5]), 'the other two are not');
  // those of before the fix: GONE without a gate out
  var sh = tab(SHIP_SHEET), at = function(n) { return sh.rows.filter(function(r) { return r[SHC['CONTAINER NO.']] === n; }).pop(); };
  [0, 1, 2].forEach(function(i) { at(N[i])[SHC['OUT AT']] = ''; at(N[i])[SHC['UPDATED AT']] = new Date(Date.now() - 3 * DAY); });
  at(N[1])[SHC['UPDATED AT']] = new Date(Date.now() - 60 * DAY); INCOMING_OUT_FILL = 1;
  read(); ok(!!ship(N[0]).outAt && !ship(N[2]).outAt, 'an older one gets it at the next reading, as many as INCOMING_OUT_FILL at a time');
  read(); ok(ship(N[2]).outAt instanceof Date && key(ship(N[2]).outAt) === key(day(-3)), 'the next one at the reading after: TIP takes the day it left the list');
  read(); ok(!ship(N[1]).outAt, 'one that left 60 days ago is left alone');
  // the same number on another BL waits: it takes nothing from the older row
  inc.rows.push(row(N[0], '', 'NEWBL')); read();
  ok(ship(N[0]).status === 'AVAILABLE' && !ship(N[0]).outAt && ship(N[0]).bl === 'NEWBL', 'the container comes back on a new BL: it waits at the port again');
  var bad = globalThis.__bad || 0; console.log(bad ? bad + ' FAILED' : 'ALL PASSED'); process.exit(bad ? 1 : 0);
})();`);
