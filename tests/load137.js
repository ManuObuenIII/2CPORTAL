// Update 137 (December 29): a delivered container comes into the yard as EMPTY, and the checker may change Empty or Loaded.
// Run: python3 build.py && node load137.js   (pictures shots/b420 to b422)
const { chromium } = require('playwright');
const path = require('path');
const { FLAGS } = require('./yardmap128.js');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{ width:390, height:844 }, timezoneId:'Asia/Manila' });
  await c.addInitScript(f => { window.__queue = true; f.forEach(n => { window['__step' + n] = true; }); }, FLAGS);
  const s = await c.newPage(), errs = []; s.setDefaultTimeout(8000); s.on('pageerror', x => errs.push(x.message));
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort());
  await s.goto('file://' + path.resolve('boardtest.html') + '?page=checker'); await s.waitForSelector('#loginView:not([hidden])');
  const N = { del:'ASGU1370011', dep:'ASGU1370027', port:'ASGU1370032', ret:'ASGU1370048', road:'ASGU1370053' };
  const r = await s.evaluate(N => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); OUT_NEEDS_WALLET = false; EIR_AT_DROP = false;
    tab_('USERNAME').appendRow(['chk137','test-pass-7','Checker','','owner@example.com','Carla Checker','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
    const T = ownSheet_(STATUS_SHEET, STATUS_HEADERS), m = master_(), P = plateFor_('JUAN DELA CRUZ', m), W = 'SAMPLE WAREHOUSE', Y = TALA_YARD_NAME;
    // Booking still says LOADED for every one of them
    const H = ownSheet_(SHIP_SHEET, SHIP_HEADERS); Object.values(N).forEach((no, i) => { const v = SHIP_HEADERS.map(() => ''), o = { 'ADDED AT':new Date(Date.now()-864e5), 'SHIPMENT ID':'SH-137-'+i, 'KIND':'LOADED', 'CONTAINER NO.':no, 'SIZE':'40' }; SHIP_HEADERS.forEach((h, k) => { if (o[h]) v[k] = o[h]; }); H.appendRow(v); });
    const st = (min, status, trip, type, pick, drop, no, back) => { const v = STATUS_HEADERS.map(() => ''), o = { 'TIMESTAMP':new Date(Date.now()-min*60000), 'PLATE':P, 'DRIVER':'JUAN DELA CRUZ', 'STATUS':status, 'TRIP ID':trip, 'TRIP TYPE':type, 'PICKUP':pick, 'DROP / CONSIGNEE':drop, 'CONTAINER NO.':no, 'SIZE':'40', 'SEAL NO.':'SEAL', 'EMPTY RETURN TO':back||'', 'CARGO':cargoFor_(status, { tripType:type }) }; for (const k in o) v[SC[k]] = o[k]; T.appendRow(v); return o.CARGO; };
    const id = n => '2C-' + fmt_(new Date(Date.now()-300*60000), 'yyMMdd-HHmm') + '-' + n, out = { cargo:[] };
    // the trip of the report: unloaded, back to TCSI, Container Dropped, and only then Date in
    [[60,S.CONTAINER_OUT],[50,S.OTW_DROP],[45,S.AT_DROP],[40,S.UNLOAD_START],[35,S.UNLOAD_END],[30,S.OTW_EMPTY],[25,S.AT_EMPTY],[20,S.DROPPED]].forEach(x => out.cargo.push(st(x[0], x[1], id(1), 'PORT_WH', 'MICT', W, N.del, x[0] <= 30 ? Y : '')));
    st(50, S.CONTAINER_OUT, id(2), 'TALA_WH', Y, W, N.dep, ''); st(22, S.DROPPED, id(2), 'TALA_WH', Y, W, N.dep, Y);
    st(50, S.CONTAINER_OUT, id(3), 'PORT_TALA', 'MICT', Y, N.port); st(21, S.DROPPED, id(3), 'PORT_TALA', 'MICT', Y, N.port);
    st(50, S.CONTAINER_OUT, id(4), 'EMPTY_RETURN', W, Y, N.ret); st(20, S.DROPPED, id(4), 'EMPTY_RETURN', W, Y, N.ret);
    st(10, S.AT_EMPTY, id(5), 'PORT_WH', 'MICT', W, N.road, Y);
    const ck = officeLogin('chk137','test-pass-7').token, y = boardYard(ck); out.load = {}; y.arriving.forEach(a => { out.load[a.containerNo] = a.load; }); out.pick = y.loadPick; return out; }, N);
  console.log(JSON.stringify(r));
  ok(r.cargo.at(-1) === 'BARE' && r.load[N.del] === 'EMPTY', 'port to warehouse, dropped at TCSI (tractor BARE, Booking LOADED): EMPTY');
  ok(r.load[N.dep] === 'EMPTY' && r.load[N.ret] === 'EMPTY' && r.load[N.road] === 'EMPTY', 'TCSI to warehouse and back, an empty return, a delivery not dropped yet: EMPTY');
  ok(r.load[N.port] === 'LOADED', 'from the port for storage: LOADED');
  await s.fill('#liUser', 'chk137'); await s.fill('#liPw', 'test-pass-7'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(() => YD.data && !YD.busy);
  const form = (k, no) => s.evaluate(([k, no]) => ydPick(k, k === 'IN' ? YD.data.arriving.find(a => a.containerNo === no) : YD.data.inYard.find(a => a.containerNo === no)) && 0, [k, no]);
  const see = () => s.evaluate(() => { const v = q => { const e = document.querySelector(q); return !!e && !!e.offsetParent; }; return { sel: document.getElementById('ydLoadSel').value, cell: document.querySelector('.cy-static .cy-ld').textContent, cam: v('#ydSealCam'), yn: v('[data-yn=YES]'), na: [...document.querySelectorAll('[data-ld="0"]')].some(e => e.offsetParent), wide: document.documentElement.scrollWidth - innerWidth }; });
  const row = no => s.evaluate(no => { const x = ydRows_().filter(r => r.containerNo === no).pop(); return { st:x.status, load:x.load, seal:x.seal, out:x.sealOut, ok:x.sealIntact }; }, no);
  const save = async () => { if (!(await s.inputValue('#ydPlateSel'))) await s.selectOption('#ydPlateSel', { index:1 }); const g = await s.evaluate(() => YD.got); await s.click('#ydGo'); await s.waitForFunction(g => !document.getElementById('ydGo') && YD.got > g && !YD.busy, g); };
  const log = () => s.evaluate(() => { const t = tab_('BOARD LOG'), v = t.getRange(t.getLastRow(), 1, 1, t.getLastColumn()).getValues()[0]; return v.join(' | '); });

  await form('IN', N.del); let a = await see(); ok(a.sel === 'EMPTY' && a.cell === 'EMPTY' && a.na && !a.cam && a.wide <= 0, 'Date in: EMPTY filled in, no seal asked ' + JSON.stringify(a)); await s.screenshot({ path:'shots/b420-date-in-empty.png' });
  await save(); let w = await row(N.del); ok(w.st === 'IN' && w.load === 'EMPTY' && !w.seal, 'saved as EMPTY without a seal ' + JSON.stringify(w)); ok(!/changed/.test(await log()), 'nothing about a change in the log');
  await form('OUT', N.del); a = await see(); ok(a.sel === 'EMPTY' && !a.yn, 'Date out: EMPTY, the seal is not asked'); await save(); w = await row(N.del); ok(w.st === 'OUT' && w.load === 'EMPTY', 'out as EMPTY');

  await form('IN', N.port); a = await see(); ok(a.sel === 'LOADED' && a.cam && !a.na, 'from the port: LOADED with its seal'); await s.selectOption('#ydLoadSel', 'EMPTY'); a = await see(); ok(a.cell === 'EMPTY' && !a.cam && a.na, 'the checker picks EMPTY: the seal goes'); await s.selectOption('#ydLoadSel', 'LOADED'); a = await see(); ok(a.cam && a.cell === 'LOADED', 'and back'); await save(); w = await row(N.port); ok(w.load === 'LOADED' && w.seal === 'SEAL', 'saved as LOADED with its seal');
  // like UETU5536847: saved as LOADED, but it is empty: put right at Date out
  await form('OUT', N.port); a = await see(); ok(a.sel === 'LOADED' && a.yn, 'Date out of a loaded one asks for the seal'); await s.selectOption('#ydPlateSel', { index:1 }); await s.click('#ydGo'); ok(/seal intact/i.test(await s.textContent('#ydMsg')), 'not saved without the answer');
  await s.selectOption('#ydLoadSel', 'EMPTY'); await s.screenshot({ path:'shots/b421-date-out-changed.png' }); await save(); w = await row(N.port); ok(w.st === 'OUT' && w.load === 'EMPTY' && !w.out && !w.ok, 'changed to EMPTY at Date out, no seal asked ' + JSON.stringify(w)); const l = await log(); ok(/LOADED changed to EMPTY by the checker/.test(l) && /Carla/.test(l), 'the board log keeps who changed it');

  await form('IN', N.ret); await s.selectOption('#ydLoadSel', 'LOADED'); await save(); w = await row(N.ret); ok(w.load === 'LOADED', 'an empty return that came loaded: the checker says so'); ok(/EMPTY changed to LOADED by the checker/.test(await log()), 'in the log too');
  const off = await s.evaluate(no => { CY_LOAD_PICK = false; const ck = officeLogin('chk137','test-pass-7').token, y = boardYard(ck); boardYardLift(ck, { kind:'IN', dash:true, containerNo:no, plate:normPlate_(plateFor_('JUAN DELA CRUZ', master_())), load:'LOADED' }); return { pick:y.loadPick, load:ydRows_().filter(r => r.containerNo === no).pop().load }; }, N.road);
  ok(!off.pick && off.load === 'EMPTY', 'CY_LOAD_PICK = false: only what the trip says');
  ok(errs.length === 0, 'no page error ' + errs.join(' | '));
  console.log(fails ? '\n' + fails + ' FAILED' : '\nEMPTY OR LOADED: ALL PASSED'); await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.split('\n').slice(0, 8).join('\n')); process.exit(1); });
