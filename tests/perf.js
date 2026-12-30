// Speed check of the server code: what each call asks of the sheet, with the tabs filled to the size of N months of use.
//   node perf.js            → 1 month and 6 months
//   node perf.js 12         → 12 months
//   node perf.js 6 --json   → the numbers as JSON
// It counts, per call of a server function: how often the spreadsheet is opened, how many times a tab is looked up, how many
// times its size is asked, how many ranges are read and how many cells they hold, and what is written. These counts are what
// costs time on Apps Script. The milliseconds printed are those of this computer and say nothing about Google's servers.
// Every row is made up: the three drivers of seed.js run a few trips, and their rows are copied back in time to fill the tabs.
const fs = require('fs'), vm = require('vm'), cp = require('child_process');
const args = process.argv.slice(2), JSONOUT = args.includes('--json'), months = args.filter(a => /^\d+$/.test(a)).map(Number);
if (months.length !== 1) {          // one process per size, so that each starts from a fresh sheet
  (months.length ? months : [1, 6]).forEach(m => process.stdout.write(cp.execFileSync(process.execPath, [__filename, String(m)].concat(JSONOUT ? ['--json'] : []), { maxBuffer: 1 << 26 })));
  process.exit(0);
}
const M = months[0];
global.window = global;
vm.runInThisContext(fs.readFileSync('mock.js', 'utf8'));
vm.runInThisContext(fs.readFileSync('seed.js', 'utf8'));
vm.runInThisContext(fs.readFileSync('../app/Code.gs', 'utf8'));
RETURN_ASK_ON = false;      // update 140: the same trips do not ask dispatch
EMPTY_PHOTOS_ON = false;      // update 138: the made-up trips go from Unloading End straight to the empty return

// ---- counters
globalThis.__memoCheck = undefined;      // the comparison of the test copy reads every kept row again: it is not what Google is asked
let C;
const reset = () => { C = { open: 0, tab: 0, size: 0, reads: 0, cells: 0, writes: 0, wcells: 0, cache: 0, props: 0, locks: 0, by: {}, who: {} }; };
reset();
let quiet = 0;          // > 0 while a counted call is inside another one of the stand-in (getDataRange asks the size itself)
const SP = __Sheet.prototype, RP = Object.getPrototypeOf(new __Sheet('x', [[1]]).getRange(1, 1)), BP = __SS.prototype;
const wrap = (o, name, fn) => { const old = o[name]; o[name] = function() { return fn.call(this, old, arguments); }; };
['getLastRow', 'getLastColumn', 'getMaxColumns', 'getMaxRows'].forEach(n => wrap(SP, n, function(old, a) { if (!quiet) C.size++; return old.apply(this, a); }));
wrap(SP, 'getDataRange', function(old, a) { C.size++; quiet++; try { return old.apply(this, a); } finally { quiet--; } });
wrap(SP, 'appendRow', function(old, a) { C.writes++; C.wcells += a[0].length; quiet++; try { return old.apply(this, a); } finally { quiet--; } });
// PERF_TRACE=1: which server functions asked for the cells (the chain of callers in Code.gs, innermost first), printed under each call
const TRACE = !!process.env.PERF_TRACE;
const who = () => { const st = (new Error().stack || '').split('\n').slice(3).filter(l => /Code\.gs|evalmachine|<anonymous>/.test(l) && !/mock\.js|perf\.js/.test(l)).map(l => (l.match(/at ([\w$.]+)/) || [])[1]).filter(Boolean);
  return st.slice(0, 4).join(' < '); };
wrap(RP, 'getValues', function(old, a) { if (!quiet) { C.reads++; C.cells += this.nr * this.nc; C.by[this.sh.name] = (C.by[this.sh.name] || 0) + this.nr * this.nc;
  if (TRACE) { const k = this.sh.name + ' · ' + who(); C.who[k] = (C.who[k] || 0) + this.nr * this.nc; } } return old.apply(this, a); });
wrap(RP, 'getDisplayValues', function(old, a) { C.reads++; C.cells += this.nr * this.nc; C.by[this.sh.name] = (C.by[this.sh.name] || 0) + this.nr * this.nc; quiet++; try { return old.apply(this, a); } finally { quiet--; } });
wrap(RP, 'getValue', function(old, a) { C.reads++; C.cells++; C.by[this.sh.name] = (C.by[this.sh.name] || 0) + 1; quiet++; try { return old.apply(this, a); } finally { quiet--; } });
wrap(RP, 'setValues', function(old, a) { if (!quiet) { C.writes++; C.wcells += a[0].length * (a[0][0] || []).length; } return old.apply(this, a); });
wrap(RP, 'setValue', function(old, a) { C.writes++; C.wcells++; quiet++; try { return old.apply(this, a); } finally { quiet--; } });
['getSheetByName', 'getSheets'].forEach(n => wrap(BP, n, function(old, a) { C.tab++; return old.apply(this, a); }));
wrap(SpreadsheetApp, 'openById', function(old, a) { C.open++; return old.apply(this, a); });
wrap(CacheService, 'getScriptCache', function(old, a) { const c = old.apply(this, a); return { get: k => { C.cache++; return c.get(k); }, getAll: ks => { C.cache++; return c.getAll(ks); }, put: (k, v, t) => { C.cache++; return c.put(k, v, t); }, remove: k => { C.cache++; return c.remove(k); } }; });
wrap(PropertiesService, 'getScriptProperties', function(old, a) { const p = old.apply(this, a), o = {}; Object.keys(p).forEach(k => { o[k] = function() { C.props++; return p[k].apply(p, arguments); }; }); return o; });
wrap(LockService, 'getScriptLock', function(old, a) { C.locks++; return old.apply(this, a); });

// ---- a few real trips by the three made-up drivers
const tab = n => __DB.getSheetByName(n);
let q = 0; const qid = () => 'p' + (++q);
const cno = (pre, n) => { const t = pre + String(n).padStart(6, '0'); let v = 10, map = {}; for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { map[ch] = v; v++; if (v % 11 === 0) v++; }
  let sum = 0; for (let i = 0; i < 10; i++) sum += (/\d/.test(t[i]) ? +t[i] : map[t[i]]) * Math.pow(2, i); return t + (sum % 11 % 10); };
setupPortal();
const DELIVERED = { starts: DRIVER_STARTS_TRIPS, only: OFFICE_ONLY_TRIP_TYPES.slice() };
DRIVER_STARTS_TRIPS = true; OFFICE_ONLY_TRIP_TYPES = [];
const D = [['2c-0001', 'NAA 1234', 'JUAN DELA CRUZ'], ['2c-0002', 'NBB 5678', 'PEDRO SANTOS'], ['2c-0003', 'NCC 9012', 'MARIO REYES']].map(d => {
  let s = loginUser(d[0], '000000'); changePassword(s.token, '', 'secret1'); s = loginUser(d[0], 'secret1'); return { id: d[0], plate: d[1], name: d[2], token: s.token }; });
const off = officeLogin('dispatch', 'test-pass-1');
let clock = Date.now() - 46 * 3600000, cn = 500000;
const CPH = 'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view';
const tap = (d, status, extra) => { clock += 12 * 60000; const pod = status === 'Unloading End' ? { receivedBy: 'Rod Santos', noPhotoReason: 'Sira ang camera' } : status === 'Container Out' ? { containerPhotoUrl: CPH, sealNo: 'SL' + (clock % 1000000) } : {};      // a loaded container has its seal no. (update 56)
  return recordStatus(Object.assign({ token: d.token, plate: d.plate, status, qid: qid(), lat: 14.6, lon: 120.97, at: new Date(clock).toISOString() }, pod, extra || {})); };
const report = (d, type, drop) => { const t = getMyPendingReports(d.token)[0]; if (!t) return;
  recordTripReport({ token: d.token, qid: qid(), tripId: t.tripId, plate: d.plate, containerNo: t.containerNo, size: '40', tripType: type, pickup: 'MICT', drop, budgetReceived: 1500, dieselAmount: 600, dieselLiters: 10, expenses: [{ purpose: 'Toll', amount: 300 }] }); };
for (let k = 0; k < 4; k++) D.forEach(d => {
  const c1 = cno('PFMU', ++cn), c2 = cno('PFMU', ++cn);
  const dp = boardCreateDispatch(off.token, { driver: d.name, tripType: 'PORT_TALA', pickup: 'MICT', containerNo: c1, size: '40', shippingLine: 'ONE' });
  tap(d, 'On The Way Pickup', { dispatchId: dp.id }); tap(d, 'At Pickup'); tap(d, 'Container Out', { containerNo: c1, size: '40', shippingLine: 'ONE' });
  tap(d, 'On The Way Drop'); tap(d, 'At Drop'); tap(d, 'Container Dropped'); report(d, 'PORT_TALA', 'TALA CONTAINER YARD');
  tap(d, 'On The Way Pickup', { tripType: 'PORT_WH', pickup: 'MICT', drop: 'ABC Warehouse' }); tap(d, 'At Pickup'); tap(d, 'Container Out', { containerNo: c2, size: '40', shippingLine: 'CMA' });
  tap(d, 'On The Way Drop'); tap(d, 'At Drop'); tap(d, 'Unloading Start'); tap(d, 'Unloading End');
  tap(d, 'On The Way Empty Return', { emptyReturnTo: 'Tala Container Yard' }); tap(d, 'At Empty Return'); tap(d, 'Container Dropped'); report(d, 'PORT_WH', 'ABC WAREHOUSE');
  sendChat({ token: d.token, qid: qid(), text: 'Boss, mahaba ang pila sa MICT', plate: d.plate }); boardSendChat(off.token, d.name, 'Sige, ingat.');
  updateLiveLocation(d.token, d.plate, 14.6, 120.97);
});
try { requestCashAdvance({ token: D[0].token, qid: qid(), amount: 1500, reason: 'Pamasahe', plate: D[0].plate }); } catch (e) {}
try { submitMaintenanceRequest({ token: D[1].token, qid: qid(), plate: D[1].plate, category: 'Tires', urgency: 'Normal', description: 'Gulong sa likod' }); } catch (e) {}
try { sendSos({ token: D[2].token, qid: qid(), type: 'breakdown', plate: D[2].plate, lat: 14.6, lon: 120.97, note: 'Flat' }); } catch (e) {}

// ---- fill the tabs to the size of M months: the rows above, copied back in time (the newest stay at the bottom)
const PER_MONTH = { 'DRIVER STATUS': 20000, 'TRIP REPORTS': 2200, 'DISPATCH': 2200, 'DRIVER CHAT': 3000, 'DRIVER ACTIVITY': 26000, 'DELIVERY PROOF': 1100, 'ALERTS': 300, 'BOARD LOG': 4000,
  'TALA 2C MOVEMENTS': 4400, 'CA REQUESTS': 150, 'MAINTENANCE REQUESTS': 60, 'SOS': 20, 'SHIPMENTS': 2500, 'STATUS': 4000 };
const FIXED = { 'MANPOWER': 120 };
const fill = (name, n) => { const t = tab(name); if (!t || t.rows.length < 2) return; const head = t.rows[0], data = t.rows.slice(1), need = n - data.length, old = [];
  for (let i = 0; i < need; i++) { const days = 2 + Math.floor((need - 1 - i) * Math.max(1, M * 30 - 2) / need), src = data[i % data.length];
    old.push(src.map(c => c instanceof Date ? new Date(c.getTime() - days * 86400000) : c)); }
  t.rows = [head].concat(old, data); };
Object.keys(PER_MONTH).forEach(n => fill(n, PER_MONTH[n] * M));
{ const t = tab('MANPOWER'), base = t.rows[1].slice(); for (let i = t.rows.length; i <= FIXED.MANPOWER; i++) { const r = base.slice(); r[0] = 'TEST PERSON ' + i; r[1] = 'OFFICE STAFF'; r[9] = '2C-9' + String(i).padStart(3, '0'); t.rows.push(r); } }
Object.keys(__cache).forEach(k => delete __cache[k]);
DRIVER_STARTS_TRIPS = DELIVERED.starts; OFFICE_ONLY_TRIP_TYPES = DELIVERED.only;

// ---- what is going on right now: one trip under way, one trip sent and not started, one finished trip without its report
const d1 = D[0], d2 = D[1], d3 = D[2];
clock = Date.now() - 3 * 3600000;
{ const dp = boardCreateDispatch(off.token, { driver: d1.name, tripType: 'PORT_TALA', pickup: 'MICT', containerNo: cno('PFMU', ++cn), size: '40', shippingLine: 'ONE' }); tap(d1, 'On The Way Pickup', { dispatchId: dp.id }); }
boardCreateDispatch(off.token, { driver: d2.name, tripType: 'PORT_TALA', pickup: 'MICT', containerNo: cno('PFMU', ++cn), size: '40', shippingLine: 'ONE' });
{ const c = cno('PFMU', ++cn), dp = boardCreateDispatch(off.token, { driver: d3.name, tripType: 'PORT_TALA', pickup: 'MICT', containerNo: c, size: '40', shippingLine: 'ONE' });
  tap(d3, 'On The Way Pickup', { dispatchId: dp.id }); tap(d3, 'At Pickup'); tap(d3, 'Container Out', { containerNo: c, size: '40', shippingLine: 'ONE' }); tap(d3, 'On The Way Drop'); tap(d3, 'At Drop'); tap(d3, 'Container Dropped'); }

// ---- measure
const out = [];
const run = (group, label, fn, warm) => {
  let err = '';
  if (warm !== false) { try { fn(); } catch (e) {} }          // the first call fills the caches; the second one is the usual case
  reset(); const t0 = process.hrtime.bigint();
  try { fn(); } catch (e) { err = String(e && e.message || e).slice(0, 80); }
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  const top = Object.keys(C.by).sort((a, b) => C.by[b] - C.by[a]).slice(0, 4).map(k => k + ' ' + C.by[k]);
  out.push({ group, label, open: C.open, tab: C.tab, size: C.size, reads: C.reads, cells: C.cells, writes: C.writes, wcells: C.wcells, cache: C.cache, props: C.props, locks: C.locks, ms: Math.round(ms * 10) / 10, top, err, who: C.who });
};
const day = n => fmt_(new Date(Date.now() - n * 86400000), 'yyyy-MM-dd');
run('Driver app, when it opens', 'getSession', () => getSession(d1.token));
run('Driver app, when it opens', 'getInitialAppData', () => getInitialAppData());
run('Driver app, when it opens', 'getLatestStatus', () => getLatestStatus(d1.token, d1.plate));
run('Driver app, when it opens', 'getMyPendingReports', () => getMyPendingReports(d3.token));
run('Driver app, when it opens', 'getInbox', () => getInbox(d2.token, d2.plate));
run('Driver app, when it opens', 'getTruckBans', () => getTruckBans());
run('Driver app, when it opens', 'getMyMaintenance', () => getMyMaintenance(d2.token));
run('Driver app, when it opens', 'getMyNotifications', () => getMyNotifications(d3.token, d3.plate));
run('Driver app, when it opens', 'getMyProfile', () => getMyProfile(d1.token));
if (typeof getStart === 'function') run('Driver app, when it opens', 'getStart (all of it in one)', () => getStart(d3.token, d3.plate));
run('Driver app, every minute', 'getInbox', () => getInbox(d2.token, d2.plate));
run('Driver app, every 4 minutes', 'getMyNotifications', () => getMyNotifications(d3.token, d3.plate));
run('Driver app, every 5 minutes', 'updateLiveLocation', () => updateLiveLocation(d1.token, d1.plate, 14.61, 120.98));
run('Driver app, a tap', 'recordStatus (At Pickup)', () => tap(d1, 'At Pickup'), false);
run('Driver app, a tap', 'recordStatus (Container Out)', () => tap(d1, 'Container Out', { containerNo: cno('PFMU', cn - 2), size: '40', shippingLine: 'ONE' }), false);
run('Driver app, a tap', 'recordTripReport', () => report(d3, 'PORT_TALA', 'TALA CONTAINER YARD'), false);
run('Driver app, a tap', 'sendChat', () => sendChat({ token: d1.token, qid: qid(), text: 'Nasa pila na po', plate: d1.plate }), false);
run('Driver app, screens', 'getMyTrips', () => getMyTrips(d1.token));
run('Driver app, screens', 'getMyPay', () => getMyPay(d1.token));
run('Driver app, screens', 'getChatRooms', () => getChatRooms(d1.token));
run('Driver app, screens', 'getChat (office)', () => getChat(d1.token, getChatRooms(d1.token).rooms ? getChatRooms(d1.token).rooms[0].room : undefined));
run('Driver app, screens', 'getMyCashAdvances', () => getMyCashAdvances(d1.token));
run('Driver app, screens', 'getMyReturns', () => getMyReturns(d1.token));
run('Board, log-in', 'officeLogin', () => officeLogin('dispatch', 'test-pass-1'));
run('Board, every minute', 'boardData', () => boardData(off.token));
run('Board, a click', 'boardCreateDispatch', () => boardCreateDispatch(off.token, { driver: d3.name, tripType: 'PORT_TALA', pickup: 'MICT', containerNo: cno('PFMU', ++cn), size: '40', shippingLine: 'ONE' }), false);
run('Board, a click', 'boardSendChat', () => boardSendChat(off.token, d1.name, 'Sige.'), false);
run('Board, screens', 'boardActivity (bell)', () => boardActivity(off.token));
run('Board, screens', 'boardChat', () => boardChat(off.token, d1.name));
run('Board, screens', 'boardShipments', () => boardShipments(off.token));
run('Board, screens', 'boardTrips (7 days)', () => boardTrips(off.token, day(7), day(0)));
run('Board, screens', 'boardReturns', () => boardReturns(off.token));
run('Board, screens', 'boardSummary', () => boardSummary(off.token, 0));
run('Board, screens', 'boardPayroll', () => boardPayroll(off.token, 0));
run('Board, screens', 'boardAnalytics (7 days)', () => boardAnalytics(off.token, day(7), day(0)));
run('Board, screens', 'boardFuel', () => boardFuel(off.token, 7));
run('Board, screens', 'boardWaiting', () => boardWaiting(off.token, 7));
run('Board, screens', 'boardDuty', () => boardDuty(off.token, day(7), day(0)));
run('Board, screens', 'boardDisbursements', () => boardDisbursements(off.token, {}));
run('Board, screens', 'boardBilling', () => boardBilling(off.token));
run('Board, screens', 'boardRates', () => boardRates(off.token));
run('Board, screens', 'boardMgmtFee', () => boardMgmtFee(off.token, day(30), day(0)));
run('Board, screens', 'boardTruckWork', () => boardTruckWork(off.token));
run('Board, screens', 'boardDriverProfile', () => boardDriverProfile(off.token, d1.name));
run('Board, screens', 'boardCheck (sheet check)', () => boardCheck(off.token));
run('Board, screens', 'boardProblems (problem log, update 94)', () => boardProblems(off.token));
run('The 30-minute job', 'portalTick', () => portalTick());

const sizes = {}; __DB.tabs.forEach(t => { sizes[t.name] = [t.rows.length - 1, (t.rows[0] || []).length]; });
if (JSONOUT) { console.log(JSON.stringify({ months: M, sizes, out })); process.exit(0); }
const pad = (s, n) => (String(s) + ' '.repeat(n)).slice(0, n), num = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
console.log('\n=== The sheet after ' + M + ' month' + (M > 1 ? 's' : '') + ' of use (made-up rows): DRIVER STATUS ' + num(sizes['DRIVER STATUS'][0]) + ' rows, TRIP REPORTS ' + num(sizes['TRIP REPORTS'][0]) +
  ', DISPATCH ' + num(sizes['DISPATCH'][0]) + ', DRIVER CHAT ' + num(sizes['DRIVER CHAT'][0]) + ', DRIVER ACTIVITY ' + num((sizes['DRIVER ACTIVITY'] || [0])[0]) + ', TALA 2C MOVEMENTS ' + num(sizes['TALA 2C MOVEMENTS'][0]) + ' ===');
console.log(pad('call', 30) + pad('opens', 7) + pad('tabs', 6) + pad('sizes', 7) + pad('reads', 7) + pad('cells read', 12) + pad('writes', 8) + 'the biggest reads');
let g = '';
out.forEach(r => { if (r.group !== g) { g = r.group; console.log('— ' + g); }
  console.log(pad('  ' + r.label, 30) + pad(r.open, 7) + pad(r.tab, 6) + pad(r.size, 7) + pad(r.reads, 7) + pad(num(r.cells), 12) + pad(r.writes, 8) + r.top.join(' · ') + (r.err ? '   !! ' + r.err : ''));
  if (TRACE) Object.keys(r.who).sort((a, b) => r.who[b] - r.who[a]).filter(k => r.who[k] >= 5000).forEach(k => console.log('      ' + pad(num(r.who[k]), 10) + k)); });
