// Update 124 (December 28): travel and waiting times in the Masterlist, the ETA of each leg on Fleet, and the Import list that greys the containers
// booked before the truck can be at the port.
// Run: python3 build.py && node eta124.js   (pictures shots/b360 to b364)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const MIN = 60000, STEPS = ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122','123','124'];
// the time as the board writes it, worked out here on its own: Manila time, an estimate rounded to 5 minutes, the day when it is not today
const at = (ms, now, exact) => { const r = exact ? ms : Math.round(ms / 300000) * 300000, f = (o, t) => new Intl.DateTimeFormat('en-US', Object.assign({ timeZone:'Asia/Manila' }, o)).format(new Date(t));
  const day = t => f({ year:'numeric', month:'short', day:'numeric' }, t); return (day(r) === day(now) ? '' : f({ month:'short', day:'numeric' }, r) + ', ') + f({ hour:'numeric', minute:'2-digit', hour12:true }, r).replace(/\u202f/g, ' '); };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{ width:1440, height:900 }, timezoneId:'Asia/Manila' });
  await c.addInitScript(S => { window.__queue = true; S.forEach(n => { window['__step' + n] = true; }); window.__step20dec = true; window.__step84 = true; window.__step95 = true; window.__step105 = true; }, STEPS);
  const s = await c.newPage(), errs = [];
  s.on('pageerror', x => errs.push('PAGEERR ' + x.message)); s.on('console', x => { if (/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg|cdnjs/, r => r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.addScriptTag({ path: path.resolve('mlsample.js') });
  await s.evaluate(() => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; mlSample(); __props.MLIST_SHEET_ID = 'MLTEST'; __props.PROPOSALS_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false; DISPATCH_CHAT = true;
    const w = ownSheet_(WH_SHEET, WH_HEADERS), wh = (id, n, a, city) => w.appendRow([id, 'SAMPLE CLIENT', n, a, city, '', '', '', 'ACTIVE', new Date(), 'x', new Date(), '', '', '']);
    wh('WH-1', 'Address 1', '123 Mabini Street, Barangay 5, Calamba, Laguna', 'Calamba'); wh('WH-2', 'Address 2', '9 Rizal Avenue, Santa Rosa, Laguna', 'Santa Rosa');
    const WHTO = whTo_('Address 1', '123 Mabini Street, Barangay 5, Calamba, Laguna', 'Calamba'); window.WHTO = WHTO;
    const sh = ownSheet_(SHIP_SHEET, SHIP_HEADERS), NOW = Date.now(), day = n => { const d = new Date(NOW + n * 86400000); d.setHours(0, 0, 0, 0); return d; };
    const add = (id, no, kind, book, dest) => { const r = SHIP_HEADERS.map(() => ''), set = (k, v) => { r[SHC[k]] = v; };
      set('ADDED AT', new Date()); set('SHIPMENT ID', id); set('KIND', kind); set('CONTAINER NO.', no); set('SIZE', '40'); set('SHIPPING LINE', 'SAMPLE LINE'); set('CLIENT', 'SAMPLE CLIENT'); set('STATUS', 'AVAILABLE');
      if (kind === 'LOADED') { set('SOURCE', 'INCOMING'); set('PORT', 'ATI South Harbor'); set('TRIP TO', dest); if (dest === 'WH-1') set('DELIVER TO', WHTO); } else { set('DESTINATION', dest); const l = new Date(NOW + 5 * 86400000); set('LCT', l); }
      if (book) set('BOOKING AT', book); sh.appendRow(r); };
    // imports by the time of their booking: 2 hours ago, in 20, 45, 100 and 200 minutes, in 7 hours, yesterday (the day only), tomorrow (the day only)
    add('I1', 'ETAU1240011', 'LOADED', new Date(NOW - 120 * 60000), 'TCSI'); add('I2', 'ETAU1240022', 'LOADED', new Date(NOW + 20 * 60000), 'TCSI'); add('I3', 'ETAU1240033', 'LOADED', new Date(NOW + 45 * 60000), 'TCSI');
    add('I4', 'ETAU1240044', 'LOADED', new Date(NOW + 100 * 60000), 'WH-1'); add('I5', 'ETAU1240055', 'LOADED', new Date(NOW + 200 * 60000), 'TCSI'); add('I6', 'ETAU1240066', 'LOADED', new Date(NOW + 420 * 60000), 'TCSI');
    add('I7', 'ETAU1240077', 'LOADED', day(-1), 'TCSI'); add('I8', 'ETAU1240088', 'LOADED', day(1), 'TCSI'); add('E1', 'ETAU1240099', 'EMPTY', day(2), 'MICT');
    const m = master_(), pa = ownSheet_(PADV_SHEET, PADV_HEADERS), st = ownSheet_(STATUS_SHEET, STATUS_HEADERS), L = ownSheet_(LIVE_SHEET, LIVE_HEADERS);
    // JUAN: delivered at Address 1 (At Drop 70 minutes ago, Unloading End 10 minutes ago), the empty is pre-advised to MICT
    // PEDRO: on the way to Address 2 (Container Out 30 minutes ago), no pre-advise
    // MARIO: free. ANA or the fourth driver: on the way to a place the portal does not know
    const trip = (n, i, drop, steps) => { const plate = plateFor_(n, m), no = 'ETAU124009' + i, d = dispatchCreate_('x', { driver: n, plate, work: 'BYAHERO', tripType: 'PORT_WH', pickup: PORTS[0], drop: drop, containerNo: no, size: '40', shippingLine: 'SAMPLE LINE' }, null);
      dispatchMark_(d.row, { 'STATUS': 'ACCEPTED', 'TRIP ID': 'T-124-' + i });
      steps.forEach(([status, ago]) => { const r = STATUS_HEADERS.map(() => ''), set = (k, v) => { if (SC[k] === undefined) throw new Error('no column ' + k); r[SC[k]] = v; }; set('TIMESTAMP', new Date(NOW - ago * 60000)); set('PLATE', plate); set('DRIVER', n); set('STATUS', status);
        set('TRIP ID', 'T-124-' + i); set('TRIP TYPE', 'PORT_WH'); set('PICKUP', PORTS[0]); set('DROP / CONSIGNEE', drop); set('CONTAINER NO.', no); set('SIZE', '40'); set('SHIPPING LINE', 'SAMPLE LINE'); set('ASSIGNMENT', 'BYAHERO'); st.appendRow(r); });
      const last = steps[steps.length - 1], l = LIVE_HEADERS.map(() => ''); l[0] = plate; l[1] = n; l[2] = last[0]; l[3] = last[0] === S.UNLOAD_END ? 'EMPTY' : 'LOADED'; l[4] = no; l[5] = drop; l[9] = new Date(NOW - last[1] * 60000); L.appendRow(l); };
    trip('JUAN DELA CRUZ', 0, WHTO, [[S.OTW_PICKUP, 400], [S.AT_PICKUP, 330], [S.CONTAINER_OUT, 200], [S.OTW_DROP, 195], [S.AT_DROP, 70], [S.UNLOAD_START, 60], [S.UNLOAD_END, 10]]);
    trip('PEDRO SANTOS', 1, whTo_('Address 2', '9 Rizal Avenue, Santa Rosa, Laguna', 'Santa Rosa'), [[S.OTW_PICKUP, 300], [S.AT_PICKUP, 200], [S.CONTAINER_OUT, 30]]);
    const r = PADV_HEADERS.map(() => ''); r[PAC['PA ID']] = 'PA-1'; r[PAC['ADDED AT']] = new Date(); r[PAC['CONTAINER NO.']] = 'ETAU1240090'; r[PAC['LCT']] = new Date(NOW + 4 * 86400000); r[PAC['LCT SAVED AT']] = new Date(); r[PAC['RETURN TO']] = 'MICT'; pa.appendRow(r);
    backRun_();      // as the timer does: the empty of JUAN is pre-advised, so it goes straight to MICT
    window.NOW0 = NOW; });
  await s.fill('#liUser', 'dispatch'); await s.fill('#liPw', 'test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForSelector('#liveTable .fp');
  const J = 'JUAN DELA CRUZ', P = 'PEDRO SANTOS', M = 'MARIO REYES';
  const q = (p, k) => '#liveTable .fp[data-drv="' + p + '"] ' + k, cell = p => s.innerText('#liveTable .fp[data-drv="' + p + '"]').then(t => t.replace(/\s+/g, ' ').trim());
  const row = (p, k) => s.$eval(q(p, ''), (x, k) => x.closest('tr').querySelector(k).innerText.replace(/\s+/g, ' ').trim(), k), idle = () => s.waitForFunction(() => !loading && !Object.keys(FLP).length, null, { timeout: 15000 });
  const shot = async f => { await s.evaluate(() => document.querySelectorAll('.toast').forEach(x => x.remove())); await s.screenshot({ path: 'shots/' + f + '.png' }); };
  const now = () => s.evaluate(() => B.data.nowMs), steps = (p, st) => s.evaluate(([p, st]) => { const x = B.data.live.filter(v => v.driver === p)[0]; return x.steps.list.filter(q => q.s === st)[0].ms; }, [p, st]);
  const opts = p => s.$$eval(q(p, 'select[data-fps="imp"] option'), l => l.map(o => ({ v: o.value, t: o.textContent, off: o.disabled })));
  let n = await now();

  console.log('— the server: what the board gets');
  const tv = await s.evaluate(() => B.data.travel), WHTO = await s.evaluate(() => window.WHTO);
  ok(tv && tv.on && tv.off === 480 && tv.grace === 60 && tv.tcsi.k === 'T' && tv.at[WHTO.toUpperCase()].k === 'W' && tv.at[WHTO.toUpperCase()].p === 120 && tv.at['MICT (MANILA INTERNATIONAL CONTAINER TERMINAL)'].k === 'P',
     'the travel times of the places on Fleet come with the board: Manila time (480 minutes ahead), an hour of grace, 120 minutes from the port to an address that has no time yet');

  console.log('— Fleet: the ETA of each leg');
  const jArr = await steps(J, 'At Drop'), jTo = await row(J, '.fl-to'), jFrom = await row(J, '.fl-from');
  ok(new RegExp('Warehouse 1, Calamba Arrived ' + at(jArr, n, true).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(jTo), 'JUAN, delivered: the Drop-off says when the container arrived, the time of At Drop: ' + jTo);
  // the empty: leaves now (Unloading End is sent), 120 minutes to the port
  ok(new RegExp('ETAU1240090 empty MICT ETA ' + at(n + 120 * MIN, n)).test(jTo) && /Warehouse 1, Calamba/.test(jFrom), 'its empty goes straight to MICT (pre-advised): ETA 120 minutes from now, the travel time from the address to the port: ' + jTo);
  const pOut = await steps(P, 'Container Out'), pTo = await row(P, '.fl-to');
  ok(new RegExp('Warehouse 2, Santa Rosa ETA ' + at(pOut + 120 * MIN, n)).test(pTo) && !/late/.test(pTo), 'PEDRO, on the way since 30 minutes: ETA 120 minutes after Container Out: ' + pTo);
  ok(!/empty/.test(pTo), 'the return of his empty is not decided yet, so no leg is shown for it');
  await shot('b360-fleet-eta');

  console.log('— Fleet, Import: when the truck can be at the port');
  // MARIO is free: from TCSI, 90 minutes. An empty of TCSI waits for the CY checker, so the import list opens with "Import with no empty"
  ok(/After the CY checker gives the empty/.test(await cell(M)), 'MARIO has no container and an empty is ready at TCSI: the import waits for the CY checker, as before');
  await s.click(q(M, 'button[data-fp="skip"]'));
  let mc = await cell(M);
  ok(new RegExp('Can be at the port about ' + at(n + 90 * MIN, n) + ' from TCSI').test(mc), 'MARIO is free: can be at the port 90 minutes from now, from TCSI: ' + mc.slice(0, 140));
  let mo = await opts(M); const of = (l, no) => l.filter(o => new RegExp(no).test(o.t))[0];
  ok(of(mo, '0011').off && /booked before the truck can be there/.test(of(mo, '0011').t) && of(mo, '0022').off && !of(mo, '0033').off && !of(mo, '0044').off && !of(mo, '0066').off,
     'the imports booked 2 hours ago and in 20 minutes are greyed (the truck is there in 90, an hour of grace); the one booked in 45 minutes and the later ones can be picked');
  ok(of(mo, '0077').off && !of(mo, '0088').off, 'a booking of yesterday with no time is greyed, one of tomorrow is not');
  ok(mo.filter(o => o.v).map(o => o.off).join('').replace(/false/g, 'f').replace(/true/g, 't') === 'fffff' + 'ttt', 'the imports the truck can make come first, by their booking; the greyed ones are at the end');
  ok(/3 imports are booked before that and greyed\. Show all imports/.test(mc), 'the row says how many are greyed, with the link Show all imports: ' + mc.slice(-120));
  // JUAN: at the port when the empty arrives there, in 120 minutes
  let jc = await cell(J), jo = await opts(J);
  ok(new RegExp('Can be at the port about ' + at(n + 120 * MIN, n) + ' from MICT').test(jc), 'JUAN: at the port when his empty arrives at MICT, 120 minutes from now (the return is the port: no more travel time): ' + jc.slice(0, 200));
  ok(of(jo, '0011').off && of(jo, '0022').off && of(jo, '0033').off && !of(jo, '0044').off && !of(jo, '0055').off, 'for him the import booked in 45 minutes is greyed too (120 minutes away), the one in 100 minutes is in time');
  // PEDRO: no pre-advise, so the portal will send the empty to TCSI: 120 to the address + 120 waiting + 150 to TCSI + 60 at TCSI + 90 to the port
  await s.click(q(P, 'button[data-fp="skip"]'));
  const pc = await cell(P), pAt = pOut + (120 + 120 + 150 + 60 + 90) * MIN, po = await opts(P);
  ok(new RegExp('Can be at the port about ' + at(pAt, n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' from TCSI').test(pc), 'PEDRO has no pre-advise, so the empty goes to TCSI first: arrival, unloading, to TCSI, the stop there, then the port: ' + pc.slice(0, 220));
  ok(of(po, '0055').off && of(po, '0066').off && !of(po, '0088').off, 'and the imports booked before that are greyed for him (also the one booked in 7 hours), the one of tomorrow is not');
  await s.click(q(P, 'button[data-fp="clear"]'));
  await shot('b361-fleet-import');

  console.log('— Show all imports, and a return that is picked but not assigned yet');
  await s.click(q(M, 'button[data-fp="all"]')); mo = await opts(M); mc = await cell(M);
  ok(!of(mo, '0011').off && !of(mo, '0022').off && /booked before the truck can be there/.test(of(mo, '0011').t) && /3 imports are booked before that\. Grey them again/.test(mc), 'Show all imports: they can be picked again, still marked: ' + mc.slice(-100));
  await s.click(q(M, 'button[data-fp="intime"]')); mo = await opts(M); ok(of(mo, '0011').off, 'Grey them again: greyed as before');
  await s.click(q(M, 'button[data-fp="clear"]')); ok(await s.evaluate(() => !Object.keys(FLP).length), 'Clear: nothing is picked in the row any more');
  // JUAN: the planner picks TCSI for the empty: 150 to TCSI, 60 there, 90 to the port
  const tcsiOpt = await s.$$eval(q(J, 'select[data-fps="ret"] option'), l => (l.filter(o => /→ TCSI/.test(o.textContent))[0] || {}).value);
  await s.selectOption(q(J, 'select[data-fps="ret"]'), tcsiOpt); jc = await cell(J); jo = await opts(J);
  ok(new RegExp('Can be at the port about ' + at(n + 300 * MIN, n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' from TCSI').test(jc), 'JUAN, TCSI picked in the list Return (not assigned yet): the port 300 minutes from now, by way of TCSI: ' + jc.slice(0, 220));
  ok(of(jo, '0044').off && of(jo, '0055').off && !of(jo, '0066').off, 'and the imports are greyed by that time: the ones booked in 100 and 200 minutes are too early now');
  ok(/MICT ETA/.test(await row(J, '.fl-to')), 'the Drop-off still shows what is assigned (MICT)');
  await shot('b362-return-picked');
  await s.click(q(J, 'button[data-fp="clear"]')); jc = await cell(J);
  ok(new RegExp('Can be at the port about ' + at(n + 120 * MIN, n) + ' from MICT').test(jc), 'Clear: back to the port in 120 minutes');

  console.log('— an import and a return assigned: their legs and ETAs');
  // MARIO gets the empty ETAU1240099 to take from TCSI to MICT (as the CY checker gives it), then the planner adds the import I5 from ATI to TCSI
  await s.evaluate(() => { const m = master_(), n = 'MARIO REYES'; dispatchCreate_('x', { driver: n, plate: plateFor_(n, m), work: 'HUSTLING', tripType: 'TALA_PORT', pickup: TALA_YARD_NAME, drop: PORTS[0], containerNo: 'ETAU1240099', size: '40', shippingLine: 'SAMPLE LINE' }, null); liveBump_('o'); });
  await s.evaluate(() => load(false)); await idle(); n = await now();
  let mTo = await row(M, '.fl-to'), mFrom = await row(M, '.fl-from'); mc = await cell(M);
  ok(new RegExp('MICT ETA ' + at(n + 150 * MIN, n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(mTo) && /TCSI/.test(mFrom), 'the empty from TCSI to MICT: 60 minutes to load at TCSI, 90 on the road: ETA in 150 minutes: ' + mTo);
  ok(new RegExp('Can be at the port about ' + at(n + 150 * MIN, n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' from MICT').test(mc), 'and that is when he can be at the port: ' + mc.slice(0, 220));
  await s.selectOption(q(M, 'select[data-fps="imp"]'), 'I5'); await s.click(q(M, 'button[data-fp="go"]')); await idle(); n = await now();
  mTo = await row(M, '.fl-to'); mc = await cell(M);
  // the import: at MICT in 150, waiting there 180, ATI is another port: no travel time, its waiting 180, then 90 to TCSI
  ok(new RegExp('ETAU1240055 TCSI ETA ' + at(n + (150 + 180 + 180 + 90) * MIN, n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(mTo), 'then the import from ATI to TCSI: no travel time between the ports, the waiting of each, 90 minutes to TCSI: ' + mTo);
  ok(new RegExp('Can be at the port about ' + at(n + (150 + 180 + 180 + 90 + 60 + 90) * MIN, n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' from TCSI').test(mc), 'and for one more import: after the stop at TCSI, 90 minutes back to the port: ' + mc.slice(0, 260));
  await shot('b363-assigned');

  console.log('— late, and a place with no travel time');
  await s.evaluate(() => { const st = tab_(STATUS_SHEET), v = st.getDataRange().getValues(), L = tab_(LIVE_SHEET), lv = L.getDataRange().getValues();
    v.forEach((r, i) => { if (r[SC['TRIP ID']] === 'T-124-1' && r[SC['STATUS']] === S.CONTAINER_OUT) st.getRange(i + 1, SC['TIMESTAMP'] + 1).setValue(new Date(Date.now() - 200 * 60000)); });
    lv.forEach((r, i) => { if (r[1] === 'PEDRO SANTOS') L.getRange(i + 1, 10).setValue(new Date(Date.now() - 200 * 60000)); }); liveBump_('d'); });
  await s.evaluate(() => load(false)); await idle(); n = await now();
  const pOut2 = await steps(P, 'Container Out'), pTo2 = await row(P, '.fl-to');
  ok(new RegExp('ETA ' + at(pOut2 + 120 * MIN, n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' · late').test(pTo2) && await s.$eval(q(P, ''), x => !!x.closest('tr').querySelector('.fl-to .fl-eta.late')), 'Container Out 200 minutes ago and not arrived: the ETA has passed and says late: ' + pTo2);
  const pc2 = await cell(P);
  ok(new RegExp('Can be at the port about ' + at(n + (120 + 150 + 60 + 90) * MIN, n).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(pc2), 'what follows is counted from now, not from the time that passed: ' + pc2.slice(0, 200));
  await s.evaluate(() => { const st = tab_(STATUS_SHEET), v = st.getDataRange().getValues(), L = tab_(LIVE_SHEET), lv = L.getDataRange().getValues(), D = tab_(DISPATCH_SHEET), dv = D.getDataRange().getValues(), dc = dv[0].indexOf('DROP / CONSIGNEE');
    v.forEach((r, i) => { if (r[SC['TRIP ID']] === 'T-124-1') st.getRange(i + 1, SC['DROP / CONSIGNEE'] + 1).setValue('SOME OLD PLACE'); });
    lv.forEach((r, i) => { if (r[1] === 'PEDRO SANTOS') L.getRange(i + 1, 6).setValue('SOME OLD PLACE'); });
    dv.forEach((r, i) => { if (dc > -1 && /ADDRESS 2/i.test(String(r[dc]))) D.getRange(i + 1, dc + 1).setValue('SOME OLD PLACE'); }); liveBump_('d'); });
  await s.evaluate(() => load(false)); await idle();
  const pTo3 = await row(P, '.fl-to'), pc3 = await cell(P);
  ok(/SOME OLD PLACE No ETA: no travel time/.test(pTo3) && /When it can be at the port is not known: no travel time for SOME OLD PLACE\./.test(pc3) && (await opts(P)).every(o => !o.v || !/booked before/.test(o.t)), 'a place that is not an address of a client: no ETA, the port time is not known, and no import is greyed: ' + pTo3);
  await shot('b364-late-unknown');

  console.log('— phone: the ETAs on the card');
  await s.evaluate(() => { B.fleet.set = false; }); await s.setViewportSize({ width: 390, height: 844 }); await s.evaluate(() => renderLive()); await s.waitForSelector('#flCards .fcard');
  const card = await s.$eval('#flCards .fcard[data-p="' + await s.evaluate(() => plateFor_('JUAN DELA CRUZ', master_())) + '"]', x => x.innerText.replace(/\s+/g, ' '));
  ok(/ETAU1240090 empty to MICT ETA /.test(card) && /to Warehouse 1, Calamba Arrived /.test(card) && /Can be at the port about /.test(card), 'the card of a tractor lists each leg with its time, and the time at the port: ' + (card.match(/ETAU1240090 .{0,160}/) || [''])[0]);
  ok(await s.evaluate(() => document.documentElement.scrollWidth <= 391), 'no sideways scroll on the phone'); await shot('b367-phone');
  await s.evaluate(() => { B.fleet.set = false; }); await s.setViewportSize({ width: 1440, height: 900 }); await s.evaluate(() => renderLive());

  console.log('— Masterlist: the tab Travel Times and the three times of an address');
  await s.evaluate(() => go('mlist')); await s.waitForFunction(() => ML.data && ML.data.tab && !ML.busy);
  ok(await s.isVisible('#mlTabs [data-mlk="travel-times"]'), 'the Masterlist has the tab Travel Times');
  await s.click('#mlTabs [data-mlk="travel-times"]'); await s.waitForFunction(() => ML.data.tab && ML.data.tab.k === 'travel-times' && !ML.busy);
  let grid = await s.innerText('#mlWrap');
  ok(/TCSI TO PLACE MIN/i.test(grid) && /PLACE TO PORT MIN/i.test(grid) && /WAITING MIN/i.test(grid) && /TCSI/.test(grid) && /MICT/.test(grid) && /ATI South Harbor/.test(grid), 'it lists TCSI and the ports with their minutes');
  // the office adds a CY by hand (name, type, city, km); the timer fills its times: Google says 40 minutes from TCSI, 26 to the port
  const filled = await s.evaluate(() => { const sh = db_().getSheetByName('ML - Travel Times'); sh.appendRow(['SAMPLE DEPOT ONE', 'CY', 'Manila', '', '', '', 6.5, '']); sh.appendRow(['SAMPLE DEPOT TWO', 'CY', 'Valenzuela', '', '', '', 14, '']); mlistChanged_('ML - Travel Times');
    __mapsAsked.length = 0; __mapsMin = (o, d) => /^Tala, Caloocan/.test(o) ? (/DEPOT TWO/.test(d) ? 20 : /DEPOT/.test(d) ? 40 : 52) : /DEPOT TWO/.test(o) ? 44 : 26; const n = travelFill_(30); __mapsMin = 0;
    return { n, rows: sh.getDataRange().getValues().slice(1).map(r => r.slice(0, 7)), asked: __mapsAsked.length }; });
  const fr = name => filled.rows.filter(r => r[0] === name)[0];
  ok(fr('SAMPLE DEPOT ONE')[3] === 60 && fr('SAMPLE DEPOT ONE')[4] === 40 && fr('SAMPLE DEPOT ONE')[5] === 240 && fr('SAMPLE DEPOT TWO')[3] === 30 && fr('SAMPLE DEPOT TWO')[4] === 70 && fr('ATI South Harbor')[3] === 80 && fr('ATI South Harbor')[4] === 0,
     'a CY typed into the tab by hand is filled by the next run of the timer (TCSI to it, it to the port, waiting 240), and so are the ports: ' + JSON.stringify(fr('SAMPLE DEPOT ONE')));
  await s.click('#mlRefresh').catch(() => {}); await s.evaluate(() => loadMlist('travel-times', true)); await s.waitForFunction(() => ML.data.tab && ML.data.tab.k === 'travel-times' && !ML.busy && /SAMPLE DEPOT TWO/.test(document.getElementById('mlWrap').innerText));
  await shot('b365-travel-times');
  await s.click('#mlTabs [data-mlk="client"]'); await s.waitForFunction(() => ML.data.tab && ML.data.tab.k === 'client' && !ML.busy);
  await s.click('tr[data-mlb="TBR1"]'); await s.click('tr[data-mlcr]'); await s.click('[data-mladdr=""]');
  const labs = await s.$$eval('.mlc-addr label', l => l.map(x => x.textContent));
  ok(['Port to this address', 'Waiting time there', 'This address to TCSI'].every(t => labs.indexOf(t) > -1) && await s.isVisible('.mlc-addr input[data-ak="tPort"]'), 'the address form has the three times: ' + labs.slice(-3).join(' | '));
  await s.fill('.mlc-addr input[data-ak="address"]', '77 Sample Avenue, Pasig'); await s.fill('.mlc-addr input[data-ak="tPort"]', '95'); await s.fill('.mlc-addr input[data-ak="wait"]', '150'); await s.$eval('.mlc-addr', x => x.scrollIntoView({ block: 'center' })); await shot('b366-address-form');
  await s.fill('.mlc-addr input[data-ak="address"]', '77 Sample Avenue, Pasig'); await s.fill('.mlc-addr input[data-ak="tPort"]', 'soon'); await s.click('[data-mladdrsave]');
  ok(await s.evaluate(() => /Type the travel and waiting times in minutes/.test(document.getElementById('toasts').textContent)), 'a time that is not a number is refused on the page');
  await s.fill('.mlc-addr input[data-ak="tPort"]', '95'); await s.fill('.mlc-addr input[data-ak="wait"]', '150'); await s.click('[data-mladdrsave]'); await s.waitForFunction(() => !ML.q && !ML.busy);
  const saved = await s.evaluate(() => mlAddrRows_().filter(a => a.address === '77 Sample Avenue, Pasig').map(a => [a.tPort, a.wait, a.tTcsi])[0]);
  ok(saved && saved[0] === 95 && saved[1] === 150 && saved[2] === '', 'typed 95 and 150: saved in ML - Client Addresses, the third stays empty for the fill: ' + JSON.stringify(saved));
  const cardT = await s.innerText('.mlc-card:has-text("77 Sample Avenue")');
  ok(/Port to here 95 min · waiting 150 min/.test(cardT), 'the card of the address shows them: ' + (cardT.match(/Port to here.*/) || [''])[0]);
  await s.$eval('.mlc-card:has-text("77 Sample Avenue")', x => x.scrollIntoView({ block: 'center' })); await shot('b368-address-card');

  ok(!errs.length, 'no error on the page' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
