// Update 106 (the main board took 48 to 62 seconds): the reading of the Incoming sheet does not hold up the board, a slow refresh is not followed by a
// second one for nothing, the safety refresh is every 3 minutes while the live refresh works, and the problem log says how long the server worked.
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 }, timezoneId: 'Asia/Manila' });
  await ctx.addInitScript(() => { ['__step57','__step61','__step62','__step63','__step64','__step65','__step66','__step67','__step70','__step73','__step75','__step76','__step84','__step95','__step105','__step106'].forEach(k => window[k] = true);
    const si = window.setInterval; window.__min = []; window.setInterval = function(f, ms) { if (ms === 60000) window.__min.push(f); return si.apply(window, arguments); }; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/unpkg\.com|googleapis|gstatic|openstreetmap|cdnjs/, r => r.abort());
  await p.goto('file://' + path.resolve('boardtest.html')); await p.waitForSelector('#loginView:not([hidden])');
  await p.evaluate(() => {
    setupPortal(); LIVE_ON = true; LIVE_BOARD_SECONDS = 2; BOARD_READY_SECS = 0; __props.OCL_SHEET_ID = 'OFF'; __props.INCOMING_SHEET_ID = 'INCTEST'; propsStale_();
    const cno = (pre, n) => { const t = pre + String(n).padStart(6, '0'); let v = 10, map = {}; for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { map[ch] = v; v++; if (v % 11 === 0) v++; }
      let sum = 0; for (let i = 0; i < 10; i++) sum += (/\d/.test(t[i]) ? +t[i] : map[t[i]]) * Math.pow(2, i); return t + (sum % 11 % 10); };
    const day = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
    window.C1 = cno('FASU', 100001); window.C2 = cno('FASU', 100002);
    window.incRow = no => [no, '', day(3), day(5), '', 'N', 'SAMPLE BROKER A', '40', 'SAMPLE GOODS', '20,000', 'ONE', 'BL' + no.slice(-4), '', ''];
    window.inc = new __Sheet('Sheet1', [['Container No.', 'Out', 'Storage Validity', 'Demurrage', 'Gatepass Remarks', 'Port', 'Broker', 'Con. Size', 'Item Description', 'Wt.', 'Shipping Line', 'BL No.', 'YARD DATE', 'Overstaying'], incRow(C1)]); inc.maxCols = 20;
    const book = new __SS([inc]); book.title = 'Incoming (test)'; __BOOKS['INCTEST'] = book;
    window.log = []; ['boardData', 'boardIncomingTick'].forEach(f => { const o = window[f]; window[f] = function() { const n0 = __opened.length, i0 = log.length; log.push(f); const r = o.apply(this, arguments); log[i0] = f + ':' + __opened.slice(n0).filter(x => String(x) === 'INCTEST').length; return r; }; });
  });
  await p.fill('#liUser', 'dispatch'); await p.fill('#liPw', 'test-pass-1'); await p.click('#liBtn'); await p.waitForSelector('#appView:not([hidden])'); await p.waitForFunction(() => !!B.data);
  const first = await p.evaluate(() => ({ due: B.data.incomingDue, list: B.data.ship.list.map(x => x.containerNo) }));
  ok(first.due === true && first.list.length === 0, 'the first answer comes without the reading, and says that one is due');
  await p.waitForFunction(() => B.data.ship.list.some(x => x.containerNo === C1), null, { timeout: 15000 }).catch(() => {});
  let L = await p.evaluate(() => ({ log: log.slice(), has: B.data.ship.list.some(x => x.containerNo === C1), due: B.data.incomingDue }));
  ok(L.has && L.due === false, 'the container of the sheet shows by itself a few seconds later');
  ok(L.log.filter(x => /^boardData/.test(x)).every(x => x === 'boardData:0') && L.log.some(x => /^boardIncomingTick:[1-9]/.test(x)), 'no refresh of the board opened the Incoming sheet; the question on the side did (' + L.log.join(' ') + ')');
  const again = await p.evaluate(() => { const o = {}, s = __opened.length; o.r = boardIncomingTick(B.token); o.n = __opened.slice(s).filter(x => x === 'INCTEST').length;
    const st = JSON.parse(__cache['2c_incoming_state_v1']); st.atMs -= 4 * 60000; __cache['2c_incoming_state_v1'] = JSON.stringify(st);
    __cache['2c_incoming_busy_v1'] = '1'; o.busy = boardIncomingTick(B.token); delete __cache['2c_incoming_busy_v1'];
    o.bd = boardData(B.token).incomingDue; o.bs = boardShipments(B.token).incomingDue; inc.rows.push(incRow(C2)); o.tick = boardIncomingTick(B.token); o.free = !__cache['2c_incoming_busy_v1'];
    try { boardIncomingTick('x'); } catch (e) { o.bad = e.message; } return o; });
  ok(again.r.ran === false && again.n === 0 && again.busy.ran === false, 'it is not read twice within 3 minutes, nor by two boards at the same time');
  ok(again.bd === true && again.bs === true && again.tick.ran && again.tick.changed && again.free, 'after 3 minutes the board and Booking say that it is due again, and a new row counts as a change');
  ok(/log in|session/i.test(again.bad || ''), 'without a log-in it is refused: ' + again.bad);
  await p.waitForFunction(() => B.data.ship.list.some(x => x.containerNo === C2), null, { timeout: 15000 }).catch(() => {});
  ok(await p.evaluate(() => B.data.ship.list.some(x => x.containerNo === C2)), 'the live refresh brings the new container');

  console.log('— the refresh of every minute');
  await p.waitForTimeout(2500);
  const m = await p.evaluate(async () => { const o = {}, bd = () => log.filter(x => /^boardData/.test(x)).length, wait = ms => new Promise(r => setTimeout(r, ms)), tick = () => __min.forEach(f => f());
    let n = bd(); tick(); await wait(900); o.quiet = bd() - n;
    LV.readAt = Date.now() - 200000; n = bd(); tick(); await wait(1200); o.net = bd() - n;
    n = bd(); loading = true; LV.readAt = 0; tick(); o.queued = loadAgain; loading = false;
    const marks = LV.marks; LV.off = true; LV.readAt = Date.now(); n = bd(); tick(); await wait(1200); o.off = bd() - n; LV.off = false; LV.marks = marks; return o; });
  ok(m.quiet === 0 && m.net === 1, 'while the live refresh works the board is read again after 3 minutes, not after one');
  ok(m.queued === false, 'the minute that comes round during a slow reading does not ask for a second one');
  ok(m.off === 1, 'without the live refresh it is every minute, as before');

  console.log('— the problem log');
  const g = await p.evaluate(() => { PB.q = []; PB.last = {}; pbSlow('boardData', 25000, B.data); const a = PB.q[0]; pbSlow('getX', 26000); return { srv: B.data.srv, det: a && a.det, plain: PB.q[1] && PB.q[1].det }; });
  ok(g.srv && g.srv.ms >= 0 && /^server \d+\.\d s · open \d/.test(g.det) && / · chat \d/.test(g.det) && g.plain === '', 'a slow refresh is written down with the seconds of the server: ' + g.det);

  console.log('— one request asks Google less');
  const c = await p.evaluate(() => { const P = __Sheet.prototype, S = Object.getPrototypeOf(db_()), o = {}, old = {}; let n = 0; const names = ['getLastRow', 'getMaxColumns'];
    names.forEach(k => { old[k] = P[k]; P[k] = function() { n++; return old[k].apply(this, arguments); }; }); const g = S.getSheetByName; S.getSheetByName = function() { n++; return g.apply(this, arguments); };
    const strip = v => { v = JSON.parse(JSON.stringify(v)); delete v.srv; delete v.nowMs; delete v.nonce; return JSON.stringify(v); };
    boardData(B.token); const mc = window.__memoCheck; window.__memoCheck = undefined; n = 0; const a = boardData(B.token); o.now = n; READ_ONCE = false; n = 0; const z = boardData(B.token); o.before = n; READ_ONCE = true; window.__memoCheck = mc;
    o.same = strip(a) === strip(z); names.forEach(k => { P[k] = old[k]; }); S.getSheetByName = g; return o; });
  ok(c.now < c.before && c.same, 'the same answer with ' + c.now + ' questions about tabs instead of ' + c.before);
  ok(!errs.length, 'no script error ' + errs.join(' | '));
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
