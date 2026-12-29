// Update 128 (December 29): the yard map. The CY checker drags containers between the stacks of the bay plan.
// Run: python3 build.py && node yardmap128.js   (pictures shots/b390 to b395)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const FLAGS = ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122'];
// A made-up number with a right check digit
const num = (own, n) => { const v = {}; let k = 10; for (let i = 0; i < 26; i++) { if (k % 11 === 0) k++; v[String.fromCharCode(65 + i)] = k++; } const s = own + String(n).padStart(6, '0'); let t = 0; for (let j = 0; j < 10; j++) t += (j < 4 ? v[s[j]] : +s[j]) * 2 ** j; return s + (t % 11) % 10; };
// The made-up bay plan, as the Google Sheet is copied: the names of the spots, and under each its container
function plan() {
  const own = ['SAMU','TESU','DEMU','ASGU','XMPU','TRYU'], at = {}, h = [[3,0,3,1,3,1,2],[3,2,0,3,1,3,2],[1,3,3,3,2,0,2],[2,3,2,3,0,3,1],[2,3,1,3,1,3,3],[1,0,2,2,1,1,0],[2,1,2,1,0,1,2]];
  let n = 128001, txt = ''; h.forEach((r, b) => { txt += '\tBAY ' + (b + 1) + '\nBAY ' + (b + 1) + '\t' + [7,6,5,4,3,2,1].map(l => 'LINE ' + l).join('\t') + '\n';
    [4,3,2,1].forEach(t => { const a = [], c = []; [7,6,5,4,3,2,1].forEach((l, i) => { a.push('BAY ' + (b + 1) + ' L' + l + ' T' + t); let v = ''; if (r[i] >= t) { v = num(own[(n * 7 + l) % 6], n); n += 37; at[(b + 1) + '-' + l + '-' + t] = v; } c.push(v); }); txt += '\t' + a.join('\t') + '\nTIER ' + t + '\t' + c.join('\t') + '\n'; }); txt += '\n'; });
  return { txt, at, n: Object.keys(at).length };
}
module.exports = { plan, num, FLAGS };
if (require.main === module) (async () => {
  const P = plan(), b = await chromium.launch();
  const open = async (o) => { const c = await b.newContext(Object.assign({ timezoneId:'Asia/Manila', deviceScaleFactor:2 }, o)); await c.addInitScript(f => { window.__queue = true; f.forEach(n => { window['__step' + n] = true; }); }, FLAGS);
    const s = await c.newPage(); s.setDefaultTimeout(8000); s.errs = []; s.on('pageerror', x => s.errs.push(x.message)); await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort()); await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
    s.inc = await s.evaluate(() => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); OUT_NEEDS_WALLET = false; const U = tab_('USERNAME'); U.appendRow(['chk128','test-pass-7','Checker','','owner@example.com','Carla Checker','','']); U.appendRow(['chk128b','test-pass-7','Checker','','owner@example.com','Ben Checker','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
      const m = master_(), T = ownSheet_(STATUS_SHEET, STATUS_HEADERS), nos = ['ASGU1270014','ASGU1270035']; ['JUAN DELA CRUZ','PEDRO SANTOS'].forEach((d, i) => { const id = '2C-' + fmt_(new Date(Date.now() - 200 * 60000), 'yyMMdd-HHmm') + '-000' + i; [S.OTW_PICKUP, S.CONTAINER_OUT, S.OTW_DROP].forEach((q, k) => { const v = STATUS_HEADERS.map(() => ''), o = { 'TIMESTAMP': new Date(Date.now() - (200 - k * 50) * 60000), 'PLATE': plateFor_(d, m), 'DRIVER': d, 'STATUS': q, 'TRIP ID': id, 'TRIP TYPE': 'PORT_TALA', 'PICKUP': 'MICT', 'DROP / CONSIGNEE': TALA_YARD_NAME, 'CONTAINER NO.': k ? nos[i] : '', 'SIZE': '40', 'CARGO': 'LOADED' }; for (const h in o) v[SC[h]] = o[h]; T.appendRow(v); }); }); return nos; });
    await s.fill('#liUser', 'chk128'); await s.fill('#liPw', 'test-pass-7'); await s.click('#liBtn'); await s.waitForSelector('#ymSeg:not([hidden])'); return s; };
  const pt = (s, bay, l, t) => s.evaluate(([bay, l, t]) => { const g = YMAP.geo, r = document.querySelector('#ymCv').getBoundingClientRect(), k = r.width / g.W; if (l === 0) return { x: r.left + (g.lx + g.lane / 2) * k, y: r.top + ymY(g, bay, 1) * k }; return { x: r.left + (ymX(g, l) + g.w / 2) * k, y: r.top + (ymY(g, bay, t) - g.h / 2) * k }; }, [bay, l, t]);
  const show = (s, bay) => s.evaluate(bay => { const r = document.querySelector('#ymCv').getBoundingClientRect(); window.scrollBy(0, r.top + ymY(YMAP.geo, bay, 1) - innerHeight / 2); }, bay);
  const drag = async (s, a, z) => { await show(s, Math.round((a[0] + z[0]) / 2)); const p = await pt(s, ...a), q = await pt(s, ...z); await s.mouse.move(p.x, p.y); await s.mouse.down(); await s.mouse.move(p.x + 9, p.y + 3); await s.mouse.move((p.x + q.x) / 2, (p.y + q.y) / 2, { steps: 5 }); await s.mouse.move(q.x, q.y, { steps: 5 }); };
  const settle = s => s.waitForFunction(() => !YMAP.busy && !YMAP.q.length && !YD.busy && !Object.keys(YMAP.anims).length);
  const where = (s, no) => s.evaluate(no => { const a = ymSpots_(ydRows_()).filter(x => x.no === no)[0], c = ymOf(no); return (a ? ymName_(a) : '-') + '|' + (c ? ymName(c) : '-'); }, no);
  const sheet = (s, n) => s.evaluate(n => { const t = tab_(n); return t ? t.getRange(1, 1, t.getLastRow(), 8).getValues().filter(v => v.join('')) : []; }, n);

  const s = await open({ viewport: { width: 1440, height: 1150 } });
  ok(await s.isHidden('#ymCard') && await s.isVisible('#cyDashCard'), 'the lists of Date in / Date out come first, as before');
  await s.click('[data-ymv=map]'); ok(await s.isVisible('#ymCv') && await s.isHidden('#cyDashCard') && await s.isHidden('#cyTiles'), 'Yard map shows the map alone');
  ok((await s.textContent('#ymTray')).includes(s.inc[0]), 'the incoming containers wait on the list');
  // the bay plan
  await s.click('#ymPlan'); await s.fill('#ymPT', 'hello'); await s.click('#ymPC'); await s.waitForSelector('#ymPR .bad-txt');
  const twice = P.txt.replace('BAY 7 L3 T4\t', 'BAY 7 L3 T4\t').split('\n'); const li = twice.findIndex(x => /BAY 7 L3 T1/.test(x)) + 1, cells = twice[li].split('\t'); cells[5] = P.at['1-7-1'] + ' - OWNED'; twice[li] = cells.join('\t');
  await s.fill('#ymPT', twice.join('\n')); await s.click('#ymPC'); await s.waitForSelector('#ymPR .ym-warn'); const note = await s.textContent('#ymPR');
  ok(note.includes(P.n + ' containers found on 196 spots') && /is written twice: BAY 1 L7 T1 and BAY 7 L3 T1/.test(note), 'the plan is read first: ' + note.slice(0, 60));
  ok((await sheet(s, 'YARD SPOTS')).length === 0, 'checking saves nothing'); await s.click('#ymPC'); await s.waitForFunction(n => YMAP.spots.length === n, P.n); await settle(s);
  ok((await sheet(s, 'YARD SPOTS')).length === P.n + 1 && await s.textContent('#ymN') === String(P.n), P.n + ' containers on the map and in YARD SPOTS');
  await s.waitForTimeout(300); await s.evaluate(() => scrollTo(0, 0)); await s.screenshot({ path: 'shots/b390-yard-map.png', fullPage: true });
  // a move: Bay 1 L7 T3 to Bay 1 L6 (empty)
  const A = P.at['1-7-3']; await drag(s, [1,7,3], [1,6,1]); await s.screenshot({ path: 'shots/b391-yard-map-drag.png' }); ok(await s.evaluate(() => !!document.querySelector('#ymGhost') && YMAP.hover.t === 1), 'the container hangs on the hook, the free spot is green'); await s.mouse.up(); await settle(s);
  ok(await where(s, A) === 'BAY 1 L6 T1|BAY 1 L6 T1', 'dropped on an empty line: tier 1'); let mv = (await sheet(s, 'YARD MOVES')).pop(); ok(mv[2] === A && mv[3] === 'BAY 1 L7 T3' && mv[4] === 'BAY 1 L6 T1' && mv[5] === 'MOVE' && mv[6] === 'Carla Checker', 'YARD MOVES has who, from and to');
  await drag(s, [1,7,2], [4,1,4]); await s.mouse.up(); await settle(s); ok(await where(s, P.at['1-7-2']) === 'BAY 4 L1 T2|BAY 4 L1 T2', 'dropped high above a stack of one: it lands on tier 2');
  // refused
  await drag(s, [2,7,1], [1,6,2]); ok(await s.evaluate(() => !document.querySelector('#ymGhost')), 'a container under others is not picked up'); await s.mouse.up(); ok(/on top/.test(await s.textContent('#toasts')) , 'and says what is on top');
  ok(await where(s, P.at['2-7-1']) === 'BAY 2 L7 T1|BAY 2 L7 T1', 'it stays');
  // undo
  await s.click('[data-ymu]'); await s.waitForFunction(() => /undone/.test(document.querySelector('#ymLog').textContent)); await settle(s); ok(await where(s, P.at['1-7-2']) === 'BAY 1 L7 T2|BAY 1 L7 T2', 'Undo puts it back');
  // an incoming container: Date in, then its spot
  await s.evaluate(() => scrollTo(0, 0)); const N = s.inc[0], card = await s.locator(`[data-ymc=${N}]`).boundingBox(), q = await pt(s, 1, 5, 4); await s.mouse.move(card.x + 40, card.y + 15); await s.mouse.down(); await s.mouse.move(card.x + 60, card.y + 40, { steps: 3 }); await s.mouse.move(q.x, q.y, { steps: 8 }); await s.mouse.up();
  await s.waitForSelector('#ydGo'); ok(/After SAVE, .* placed on BAY 1 L5 T4/.test(await s.textContent('.modal')), 'an incoming container opens Date in, with the spot it will get'); await s.screenshot({ path: 'shots/b392-yard-map-date-in.png' });
  await s.click('#ydGo'); await s.waitForFunction(no => !!ymOf(no), N); await settle(s); ok(await where(s, N) === 'BAY 1 L5 T4|BAY 1 L5 T4' && await s.evaluate(no => ydRows_().some(r => r.containerNo === no && r.status === 'IN'), N), 'after SAVE it is in the yard and on its spot');
  // full stack
  await drag(s, [1,1,2], [1,5,4]); await s.mouse.up(); ok(await where(s, P.at['1-1-2']) === 'BAY 1 L1 T2|BAY 1 L1 T2' && /is full/.test(await s.textContent('#toasts')), 'a stack of four takes no fifth');
  // the loading bay: Date out
  await drag(s, [1,5,4], [2,0,1]); ok(await s.evaluate(() => YMAP.hover === 'OUT'), 'the loading bay takes it'); await s.mouse.up(); await s.waitForSelector('#ydGo'); ok(/DATE OUT/.test(await s.textContent('.modal')), 'Date out opens');
  if (await s.locator('[data-yn=YES]').count()) await s.click('[data-yn=YES]'); if (!(await s.inputValue('#ydPlateSel'))) await s.selectOption('#ydPlateSel', { index: 1 }); await s.click('#ydGo'); await s.waitForFunction(no => !ymOf(no), N); await settle(s); ok(await where(s, N) === '-|-', 'after SAVE its spot is free');
  const un = await s.evaluate(no => { const r = ydRows_().filter(x => x.containerNo === no)[0]; boardYardUndo(B.token, r.id); const a = ymSpots_(ydRows_()).filter(x => x.no === no)[0]; return a ? ymName_(a) : ''; }, N); ok(un === 'BAY 1 L5 T4', 'Date out taken back: on its spot again');
  // a container without a Date in: off the map
  await drag(s, [2,1,2], [2,0,1]); await s.mouse.up(); await s.fill('#ymOutNote', 'NAA 1234'); await s.click('#ymOutGo'); await settle(s); mv = (await sheet(s, 'YARD MOVES')).pop(); ok(await where(s, P.at['2-1-2']) === '-|-' && mv[4] === 'OUT' && mv[7] === 'NAA 1234', 'one with no Date in goes off the map after a question');
  // somebody else moved it first
  const X = P.at['3-1-2']; const two = await s.evaluate(no => { const t = officeLogin('chk128b', 'test-pass-7').token; boardYardMove(t, { no, from: 'BAY 3 L1 T2', to: 'BAY 2 L1 T2' }); const e = []; const no2 = f => { try { f(); e.push('allowed'); } catch (x) { e.push(x.message); } };
    no2(() => boardYardMove(B.token, { no, from: 'BAY 3 L1 T2', to: 'BAY 6 L1 T1' })); no2(() => boardYardMove(B.token, { no, from: 'BAY 2 L1 T2', to: 'BAY 6 L1 T3' })); no2(() => boardYardMove(B.token, { no, from: 'BAY 2 L1 T2', to: 'BAY 9 L1 T1' })); no2(() => boardYardMove(B.token, { no: 'SAMU0000001', from: '', to: 'BAY 6 L1 T1' }));
    no2(() => boardYardMoveUndo(B.token, ymMoves_(1)[0].id)); no2(() => boardYardMove(officeLogin('planner1', 'test-pass-2').token, { no, from: 'BAY 2 L1 T2', to: 'BAY 6 L1 T1' })); return e; }, X);
  ok(/is on BAY 2 L1 T2 now \(Ben Checker/.test(two[0]) && /Nothing is under/.test(two[1]) && /no such spot/.test(two[2]) && /check digit/.test(two[3]) && /Only an Admin/.test(two[4]) && /cannot do this/.test(two[5]), 'the server refuses: ' + two.map(x => x.slice(0, 34)).join(' / '));
  await drag(s, [3,1,2], [6,1,1]); await s.mouse.up(); await s.waitForFunction(() => /is on BAY 2 L1 T2 now/.test((document.querySelector('#toasts') || {}).textContent)); await settle(s); ok(await where(s, X) === 'BAY 2 L1 T2|BAY 2 L1 T2', 'a move on an old picture is refused and the map is right again');
  // the other checker moves one while this board is open: the live refresh brings it
  await s.evaluate(no => { boardYardMove(officeLogin('chk128b', 'test-pass-7').token, { no, from: 'BAY 2 L1 T2', to: 'BAY 6 L1 T1' }); LV.screenAt = 0; liveScreen(); }, X); await s.waitForFunction(no => ymName(ymOf(no)) === 'BAY 6 L1 T1', X); await settle(s); ok(true, 'a move of another checker shows by itself');
  await s.evaluate(no => { boardYardMove(officeLogin('chk128b', 'test-pass-7').token, { no, from: 'BAY 6 L1 T1', to: 'BAY 2 L1 T2' }); LV.screenAt = 0; liveScreen(); }, X); await s.waitForFunction(no => ymName(ymOf(no)) === 'BAY 2 L1 T2', X); await settle(s);
  // search, card, fix
  await s.fill('#cyFind', X); ok((await s.textContent('#cyLabel')).includes('BAY 2 L1 T2'), 'the search says where it is'); await s.waitForTimeout(500); await s.evaluate(() => scrollTo(0, 0)); await s.screenshot({ path: 'shots/b393-yard-map-search.png' }); await s.fill('#cyFind', '');
  const c1 = await pt(s, 2, 7, 1); await s.mouse.click(c1.x, c1.y); ok(/2 containers are on top/.test(await s.textContent('#ymInfo')), 'a press shows the container and what is on top');
  await s.click('#ymFix'); await drag(s, [2,7,1], [6,1,2]); await s.mouse.up(); await settle(s); ok(await where(s, P.at['2-7-1']) === 'BAY 6 L1 T2|BAY 6 L1 T2' && (await sheet(s, 'YARD MOVES')).pop()[5] === 'FIX', 'Fix the map: any container to any free spot'); await s.click('#ymFix');
  ok(!s.errs.length, 'no error on the page ' + s.errs.join(' | '));

  // a phone
  const p = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }); await p.evaluate(t => boardYardPlan(B.token, { text: t, save: true }), P.txt); await p.click('[data-ymv=map]'); await p.click('#cyRefresh'); await p.waitForFunction(n => YMAP.spots.length === n, P.n); await settle(p); await p.waitForTimeout(3000);
  await p.screenshot({ path: 'shots/b394-yard-map-phone.png', fullPage: true });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll on a phone');
  const cd = await p.context().newCDPSession(p), touch = (type, x, y) => cd.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
  await show(p, 1); await p.waitForTimeout(100); let a = await pt(p, 1, 7, 3), y0 = await p.evaluate(() => scrollY); await touch('touchStart', a.x, a.y); for (let i = 1; i <= 8; i++) await touch('touchMove', a.x, a.y - i * 25); await touch('touchEnd'); await p.waitForTimeout(400); ok(await p.evaluate(() => scrollY) > y0 + 40 && await where(p, P.at['1-7-3']) === 'BAY 1 L7 T3|BAY 1 L7 T3', 'a swipe over containers scrolls the page');
  await show(p, 1); await p.waitForTimeout(100); a = await pt(p, 1, 7, 3); let z = await pt(p, 1, 6, 1); await touch('touchStart', a.x, a.y); await p.waitForTimeout(280); y0 = await p.evaluate(() => scrollY); for (let i = 1; i <= 8; i++) await touch('touchMove', a.x + (z.x - a.x) * i / 8, a.y + (z.y + 34 - a.y) * i / 8); await p.screenshot({ path: 'shots/b395-yard-map-phone-drag.png' }); ok(Math.abs(await p.evaluate(() => scrollY) - y0) < 3, 'the page stands still while a container is held'); await touch('touchEnd'); await settle(p); ok(await where(p, P.at['1-7-3']) === 'BAY 1 L6 T1|BAY 1 L6 T1', 'hold, then drag: moved');
  a = await pt(p, 1, 6, 1); await touch('touchStart', a.x, a.y); await touch('touchEnd'); await p.waitForSelector('#ymArm'); await p.tap('#ymArm'); await show(p, 3); await p.waitForTimeout(100); z = await pt(p, 3, 7, 2); await touch('touchStart', z.x, z.y); await touch('touchEnd'); await settle(p); ok(await where(p, P.at['1-7-3']) === 'BAY 3 L7 T2|BAY 3 L7 T2', 'or: tap it, Move, tap the new stack');
  ok(!p.errs.length, 'no error on the phone ' + p.errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
