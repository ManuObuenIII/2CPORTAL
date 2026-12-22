// Update 108: the tabs of a screen read in one go (the Google Sheets API) give the same answers as reading them one by one, with a few questions to Google
// instead of dozens; without the service, or when Google refuses, everything works as before. The lists of master_ kept in pieces and read behind the screen.
const fs = require('fs'), vm = require('vm');
process.env.PERF_TRACE = '1'; process.env.TZ = 'Asia/Manila';
process.argv = [process.argv[0], __filename, '1'];
global.require = require; global.__filename = __filename;
let src = fs.readFileSync('perf.js', 'utf8'); src = src.slice(0, src.indexOf('// ---- measure'));      // the same month of made-up rows as the speed check
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const body = `
(function(){
  __DB.id = DB_ID; __memoCheck = undefined;
  { const t = tab('TALA 2C MOVEMENTS'); if (t) t.maxCols = 30; }
  const api = __sheetsApi(), kill = k => { delete v0[k]; };
  let v0;
  const plain = (fn, r) => { const v = JSON.parse(JSON.stringify(r === undefined ? null : r)); if (v && typeof v === 'object') { ['srv', 'nowMs', 'at', 'ready', 'marks', 'pulse', 'incomingDue'].forEach(k => delete v[k]); if (v.session) delete v.session.token; if (v.notifs) delete v.notifs.nowMs; } return v; };
  const diff = (a, b, p) => { if (JSON.stringify(a) === JSON.stringify(b)) return ''; if (a && b && typeof a === 'object' && typeof b === 'object') { for (const k of new Set(Object.keys(a).concat(Object.keys(b)))) { const d = diff(a[k], b[k], p + '.' + k); if (d) return d; } } return p + ': ' + JSON.stringify(a) + ' / ' + JSON.stringify(b); };
  const newReq = () => { dbMemo_ = null; propsMemo_ = null; workMemo_ = null; depotMemo_ = null; moveMemo_ = null; tabMemo_ = null; confirmMemo_ = null; mlReadMemo_ = {}; mlGridMemo_ = {}; readMemo_ = {}; };
  BOARD_READY_SECS = 0; INCOMING_BACKGROUND = true; __props.INCOMING_SHEET_ID = 'OFF'; propsStale_();
  const asks = { board: () => boardData(off.token), Booking: () => boardShipments(off.token), 'the start of the driver app': () => getStart(d3.token, d3.plate), 'the driver app after a change': () => getFresh(d1.token, d1.plate), 'the bell of the driver': () => getMyNotifications(d2.token, d2.plate) };
  const T = {}; ['getLastRow','getLastColumn','getMaxColumns','getMaxRows'].forEach(n => { const o = SP[n]; SP[n] = function() { if (!quiet) { const k = n + ' ' + this.name + ' ' + who(); T[k] = (T[k]||0)+1; } return o.apply(this, arguments); }; }); { const o = BP.getSheetByName; BP.getSheetByName = function(n) { const k = 'tab ' + n + ' ' + who(); T[k] = (T[k]||0)+1; return o.apply(this, arguments); }; }
  const count = fn => { newReq(); reset(); Object.keys(T).forEach(k => delete T[k]); api.asked = 0; const r = fn(); return { r, n: C.open + C.tab + C.size + C.reads, api: api.asked, who: process.env.SHOW ? JSON.stringify(T) + JSON.stringify(C.who) : '', C: Object.assign({}, C) }; };
  for (const lists of [false, true]) for (const k of Object.keys(asks)) {
    delete globalThis.Sheets; count(asks[k]); if (lists) delete __cache[MASTER_CACHE_KEY]; const a = count(asks[k]);
    globalThis.Sheets = api; count(asks[k]); if (lists) delete __cache[MASTER_CACHE_KEY]; const b = count(asks[k]);
    const d = diff(plain(k, a.r), plain(k, b.r), k);
    ok(!d, k + (lists ? ', with the lists due' : '') + ': the same answer in one go' + (d ? ' NOT: ' + d.slice(0, 300) : ''));
    ok(b.api > 0 && b.api <= 3 && b.n <= 6 && !__cache[ONE_GO_OFF], '   ' + (b.n + b.api) + ' questions to Google instead of ' + a.n + (b.n ? ' (left: ' + b.C.open + ' opened, ' + b.C.tab + ' tabs, ' + b.C.size + ' sizes, ' + b.C.reads + ' readings ' + b.who + ')' : ''));
  }
  // chat only
  { const x = count(() => boardChats(off.token)), full = boardData(off.token), d = diff(plain('', x.r.chats), plain('', full.chats), 'chats') || diff(plain('', x.r.bell), plain('', full.bell), 'bell'); ok(!d && x.api <= 3 && x.n <= 2, 'the conversations and the bell alone, as in the whole board, with ' + (x.n + x.api) + ' questions ' + d.slice(0, 200)); }
  // dates
  ok([new Date(2026, 11, 22, 23, 15, 7), new Date(2026, 0, 1), new Date(2025, 5, 30, 12, 0, 0, 123), new Date(1999, 1, 2, 3, 4, 5)].every(x => serialDate_((x.getTime() + 8 * 3600000) / 86400000 + 25569, 'Asia/Manila').getTime() === x.getTime()), 'a date comes back to the millisecond');
  ok(batchDates_([[45000, 45000, 'x', true, null]], [['15/03/2023', 45000, 'x', true]], 'Asia/Manila')[0].map(v => v instanceof Date ? 'D' : v).join() === 'D,45000,x,true,', 'a number stays a number, a date becomes a date');
  // a new row is seen at once, rows taken off too
  { count(asks.board); const t = tab('SOS'), n = t.rows.length; t.rows.push(t.rows[n - 1].slice()); t.rows[n][8] = 'NEW NOTE 108'; const r = count(asks.board).r; ok(r.sos[0].note === 'NEW NOTE 108', 'a row added a moment ago is there'); t.rows.length = n;
    const ds = tab('DRIVER STATUS'), keep = ds.rows; ds.rows = keep.slice(0, 1).concat(keep.slice(-40)); const a1 = count(asks.board); delete globalThis.Sheets; const a2 = count(asks.board); globalThis.Sheets = api; const d = diff(plain('', a1.r), plain('', a2.r), 'board'); ok(!d, 'after the archive took most rows off, the answer is still right ' + d.slice(0, 200)); ds.rows = keep; count(asks.board); delete __cache[ONE_GO_OFF]; }
  // refused by Google
  { const good = plain('', count(asks.board).r); api.fails = "Quota exceeded for quota metric 'Read requests'"; const x = count(asks.board); ok(!diff(plain('', x.r), good, 'b') && __cache[ONE_GO_OFF] === '1' && x.n > 30, 'Google refuses: the board is read tab by tab, as before'); const y = count(asks.board); ok(y.api === 0, 'and Google is left alone for a minute'); api.fails = ''; delete __cache[ONE_GO_OFF]; }
  // a script error with the stand-in: once more with the real sheets; an answer of the portal is passed on
  { let n = 0; count(() => oneGo_('board', () => { n++; if (batch_) null.x; return 7; })); ok(n === 2 && !batch_ && __cache[ONE_GO_OFF] === '1', 'an error of the one-go reading is tried again without it'); delete __cache[ONE_GO_OFF]; n = 0; let e1 = ''; try { oneGo_('board', () => { n++; throw new Error('Session expired. Log in again.'); }); } catch (e) { e1 = e.message; } ok(n === 1 && /expired/.test(e1) && !batch_, 'an answer such as "Session expired" is not'); }
  // a save inside ends it
  { const seen = count(() => oneGo_('board', () => { const s = tab_(SOS_SHEET), had = !!batch_; withLock_(() => { tab(SOS_SHEET).rows.push(tab(SOS_SHEET).rows[1].slice()); }, true); const l = tab_(SOS_SHEET).getLastRow(); return [had, !!batch_, l === tab(SOS_SHEET).getLastRow(), s.getLastRow() === l]; })).r; ok(seen.join() === 'true,false,true,true', 'a save ends the one-go reading: what follows reads the real sheet'); tab(SOS_SHEET).rows.pop(); }
  // the lists
  { const m0 = master_(); ok(JSON.stringify(master_()) === JSON.stringify(masterRead_()), 'the kept lists are the lists'); const big = JSON.parse(JSON.stringify(m0)); big.suggest.consignees = Array.from({ length: 6000 }, (_, i) => 'A LONG NAME OF A CONSIGNEE ' + i); masterPut_(big); ok(master_().suggest.consignees.length === 6000 && Object.keys(__cache).filter(k => k.indexOf(MASTER_CACHE_KEY + '_') === 0).every(k => __cache[k].length <= 30000), 'long lists are kept in pieces'); refreshMasterData_();
    count(asks.board); const age = s => { const h = JSON.parse(__cache[MASTER_CACHE_KEY]), t = masterText_(h); masterPut_(JSON.parse(t)); const h2 = JSON.parse(__cache[MASTER_CACHE_KEY]); for (let i = 0; i < h2.n; i++) __cache[MASTER_CACHE_KEY + '_' + (h2.at - s * 1000) + '_' + i] = __cache[MASTER_CACHE_KEY + '_' + h2.at + '_' + i]; h2.at -= s * 1000; __cache[MASTER_CACHE_KEY] = JSON.stringify(h2); };
    age(400); let reads = 0; const mr = masterRead_; masterRead_ = function() { reads++; return mr(); }; const r = count(asks.board).r; ok(reads === 0 && r.incomingDue === true, 'lists of 7 minutes ago: the board shows them and says that they are due'); newReq(); master_(); ok(reads === 1, 'a save reads them fresh');
    age(400); const bump = JSON.stringify(liveMarks_()), t1 = boardIncomingTick(off.token); ok(t1.changed === false && JSON.stringify(liveMarks_()) === bump, 'the background reading of the same lists changes nothing'); age(400); tab('PLATE').rows.push(['ZZZ 1080']); const t2 = boardIncomingTick(off.token); ok(t2.changed === true && JSON.stringify(liveMarks_()) !== bump && !masterDue_(), 'a new tractor in PLATE: every open board is told'); tab('PLATE').rows.pop();
    age(1000); reads = 0; count(asks.board); ok(reads === 1, 'after 15 minutes they are read before the board answers'); masterRead_ = mr; }
  // looking for a tab that is not there
  { delete globalThis.Sheets; Object.keys(__cache).filter(k => k.indexOf('2c_find_') === 0).forEach(k => delete __cache[k]); let names = 0; const gn = __Sheet.prototype.getName; __Sheet.prototype.getName = function() { names++; return gn.call(this); }; newReq(); findSheet_(db_(), ['DEPOTS', 'DEPOT', 'EMPTY DEPOTS']); const n1 = names; names = 0; findSheet_(db_(), ['DEPOTS', 'DEPOT', 'EMPTY DEPOTS']); __Sheet.prototype.getName = gn; ok(n1 >= __DB.tabs.length && names === 0, 'a tab that does not exist: ' + n1 + ' names asked once, then none for ten minutes'); }
  console.log(__fails() ? __fails() + ' FAILED' : 'ALL PASSED'); process.exit(__fails() ? 1 : 0);
})();`;
global.ok = ok; global.__fails = () => fails;
new Function('require', '__filename', src + body)(require, __filename);
