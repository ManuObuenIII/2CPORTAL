// Update 140 (December 29): after the photos the driver asks dispatch where to bring the empty; back to TCSI needs an approval.
// Run: python3 build.py && node ask140.js   (pictures shots/d180 to d183, shots/b450 and b451)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const NO = 'MSKU1234565', J = 'JUAN DELA CRUZ';
// Juan's delivery, sent from the board, unloading. o: adv (pre-advised), none (no row on DISPATCH), end (unloaded, photos in), two drops: drop2, dropNo
const seed = o => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false; DISPATCH_CHAT = true;
  const n = 'JUAN DELA CRUZ', m = master_(), plate = window.PL = plateFor_(n, m), no = 'MSKU1234565';
  if (!o.none) { const d = dispatchCreate_('x', { driver: n, plate, work: 'BYAHERO', tripType: 'PORT_WH', pickup: PORTS[0], drop: 'SAMPLE WAREHOUSE', drop2: o.drop2 || '', containerNo: no, size: '40', shippingLine: 'SAMPLE LINE' }, null); dispatchMark_(d.row, { 'STATUS': 'ACCEPTED', 'TRIP ID': 'T-140' }); }
  const row = (st, min) => { const r = STATUS_HEADERS.map(() => ''), v = { 'TIMESTAMP': new Date(Date.now() - min * 60000), 'PLATE': plate, 'DRIVER': n, 'STATUS': st, 'TRIP ID': 'T-140', 'TRIP TYPE': 'PORT_WH', 'PICKUP': PORTS[0], 'DROP / CONSIGNEE': 'SAMPLE WAREHOUSE', 'CONTAINER NO.': no, 'SIZE': '40', 'SHIPPING LINE': 'SAMPLE LINE', 'DROP 2': o.drop2 || '', 'DROP NO.': o.dropNo || '' };
    for (const k in v) r[SC[k]] = v[k]; ownSheet_(STATUS_SHEET, STATUS_HEADERS).appendRow(r); };
  row(S.CONTAINER_OUT, 200); row(S.AT_DROP, 90); row(S.UNLOAD_START, 60); if (o.end) row(S.UNLOAD_END, 5);
  const L = ownSheet_(LIVE_SHEET, LIVE_HEADERS), l = LIVE_HEADERS.map(() => ''); l[0] = plate; l[1] = n; l[2] = o.end ? S.UNLOAD_END : S.UNLOAD_START; l[3] = 'EMPTY'; l[4] = no; l[5] = 'SAMPLE WAREHOUSE'; l[9] = new Date(); L.appendRow(l);
  window.advise = () => { const r = PADV_HEADERS.map(() => ''), at = new Date(Date.now() + 4 * 86400000); r[PAC['PA ID']] = 'PA-1'; r[PAC['ADDED AT']] = new Date(); r[PAC['CONTAINER NO.']] = no; r[PAC['LCT']] = at; r[PAC['LCT SAVED AT']] = new Date(); r[PAC['RETURN TO']] = 'MICT'; ownSheet_(PADV_SHEET, PADV_HEADERS).appendRow(r); };
  if (o.adv) advise(); if (o.end) backRun_(plate);
  window.photos = () => EMPTY_PHOTOS.forEach((x, i) => saveEmptyPhoto({ token: loginUser('2C-0001', window.PW || '000000').token, plate: PL, tripId: 'T-140', containerNo: no, spot: x.id, photo: { data: 'data:image/jpeg;base64,/9j/4AAQ' }, qid: 'ph' + i })); };
const STEPS = ['57', '61', '62', '63', '64', '65', '66', '67', '70', '72', '73', '74', '75', '76', '77', '78', '79', '81', '82', '84', '87', '89', '90', '92', '96', '100', '101', '109', '110', '111', '112', '113', '120', '121', '122', '123', '138', '140'];
(async () => {
  const b = await chromium.launch();
  const open = async (o, sw) => {
    const c = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Manila', isMobile: true, hasTouch: true });
    await c.addInitScript(l => { window.__queue = true; l.forEach(n => { window['__step' + n] = true; }); try { localStorage.setItem('2c_prof_snooze', String(Date.now())); } catch (e) {} }, STEPS);
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.errs = []; p.on('pageerror', x => p.errs.push('PAGEERR ' + x.message)); p.on('dialog', d => d.accept());
    await p.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort());
    await p.goto('file://' + path.resolve('test.html')); await p.waitForSelector('#loginView:not([hidden])');
    await p.evaluate(seed, o); if (sw) await p.evaluate(sw);
    await p.fill('#liId', '2c-0001'); await p.fill('#liPw', '000000'); await p.click('#liBtn'); await p.waitForSelector('#pwNew'); await p.fill('#pwNew', 'secret1'); await p.fill('#pwNew2', 'secret1'); await p.click('#pwGo');
    await p.waitForFunction(() => app.st && app.st.tripId === 'T-140' && !document.querySelector('#pwNew')); await p.evaluate(() => { window.PW = 'secret1'; }); return p;
  };
  const err = (p, x) => p.evaluate(y => { try { const r = recordStatus(Object.assign({ token: app.token, plate: PL, status: S.OTW_EMPTY }, y)); return 'SAVED ' + r.emptyReturnTo; } catch (e) { return e.message; } }, x);
  const box = p => p.textContent('#akBox').then(t => t.replace(/\s+/g, ' ')), re = p => p.evaluate(() => refreshStatus()), bell = p => p.evaluate(() => tab_(ACT_SHEET).rows.filter(r => r[3] === 'ASKBACK').map(r => r[4])), shot = (p, f) => p.evaluate(() => document.querySelectorAll('.toast').forEach(x => x.remove())).then(() => p.screenshot({ path: 'shots/' + f + '.png' }));
  const otw = p => p.$('#nextBtns button[data-s="On The Way Empty Return"]');

  console.log('— no pre-advise: approval to go back to TCSI');
  let p = await open({ end: true });
  ok(await p.evaluate(() => APP_BUILD >= 140 && PAGE_BUILD === APP_BUILD && APP_CHANGES.some(x => x.v === 140) && returnAskOn_()), 'delivered: on');
  ok(await p.$('#bxOpen') && await p.$('#akGo.ghost') && !(await otw(p)) && await p.evaluate(() => app.st.back.state === 'ASK' && !app.st.emptyReturnTo), 'after unloading: the photos first, then the question; no empty return, no place shown yet');
  await p.click('#akGo'); await p.waitForSelector('.bx-t'); ok(/Condition\s*Empty/.test(await p.innerText('#curTrip')), 'Condition says Empty once it is unloaded'); ok(true, 'the question before the photos opens the photos'); await p.click('#bxNo');
  ok(/litrato/.test(await p.evaluate(() => { try { askReturn({ token: app.token, plate: PL, tripId: 'T-140' }); return ''; } catch (e) { return e.message; } })), 'the server asks for the photos first too');
  await p.evaluate(() => photos()); await re(p); await p.waitForFunction(() => /6 sa 6/.test(document.querySelector('#bxOpen').textContent)); ok(!!(await p.$('#akGo:not(.ghost)')), 'photos in: the question is the next step');
  await p.click('#bxOpen'); await p.click('#bxOk'); await p.waitForSelector('#asGo'); await shot(p, 'd180-ask-dispatch'); await p.click('#asGo');
  await p.waitForFunction(() => app.st.back && app.st.back.state === 'ASKED' && !ASK.busy); ok(/Hinihintay ang sagot ng dispatch.*Huwag munang umalis/.test(await box(p)) && !(await otw(p)), 'asked: ' + await box(p)); await shot(p, 'd181-waiting');
  let l = await bell(p); ok(l.length === 1 && /MSKU1234565.*Asks for approval to go back to TCSI/.test(l[0]), 'one line for the board: ' + l[0]);
  await p.click('#akGo'); await p.waitForFunction(() => !ASK.busy); ok((await bell(p)).length === 1, 'asked again at once: not told twice');
  await p.evaluate(() => { const d = dispatchList_().filter(x => x.tripId === 'T-140')[0]; dispatchMark_(d.row, { 'RETURN ASKED AT': new Date(Date.now() - 25 * 60000) }); }); await p.click('#akGo'); await p.waitForFunction(() => !ASK.busy); l = await bell(p); ok(l.length === 2 && /Still waits.*waiting since/.test(l[1]) && await p.evaluate(() => Date.now() - dispatchList_().filter(x => x.tripId === 'T-140')[0].askedMs > 20 * 60000), 'after ten minutes it is told again, the first time stays: ' + l[1]);
  ok(/Hintayin muna ang sagot ng dispatch/.test(await err(p, { emptyReturnTo: 'TCSI', qid: 'e1' })), 'the server refuses to leave without the answer');
  await p.evaluate(() => sendStatus(S.OTW_EMPTY, { emptyReturnTo: 'TCSI' })); ok(await p.evaluate(() => app.st.status === S.UNLOAD_END && !outbox().length && leaveSpot(app.st).go.length === 0), 'nor from the question on leaving');
  await p.evaluate(() => { const d = dispatchList_().filter(x => x.tripId === 'T-140')[0]; dispatchMark_(d.row, { 'EMPTY DECISION': 'OK' }); }); await re(p); await p.waitForSelector('.ask-box.ok');
  ok(/Approved: bumalik sa TCSI/.test(await box(p)) && /Papunta na sa TCSI/.test(await (await otw(p)).textContent()), 'approved: ' + await box(p)); await shot(p, 'd182-approved');
  await (await otw(p)).click(); await p.click('#cfGo'); await p.waitForFunction(() => app.st.status === S.OTW_EMPTY && !app.saving); ok(await p.evaluate(() => isTala_(latestOf_(PL).emptyReturnTo)), 'on the way to TCSI'); ok(/wala ka nang pipindutin/.test(await p.textContent('#ynBox')) && !(await p.isVisible('#nextBtns button[data-s="At Empty Return"]')), 'on the way to TCSI: nothing to tap'); await shot(p, 'd184-to-tcsi');
  await p.click('.yn-more summary'); ok(await p.isVisible('#nextBtns button[data-s="At Empty Return"]'), 'the buttons are in a fold'); await p.evaluate(() => { const sh = tab_(STATUS_SHEET), v = sh.rows[sh.rows.length - 1].slice(); v[0] = new Date(); v[SC['STATUS']] = S.DROPPED; sh.appendRow(v); }); await re(p); await p.waitForFunction(() => app.st.status === S.DROPPED); ok(!(await p.$('#ynBox')) && /Tapos na ang byahe/.test(await p.evaluate(() => document.body.innerText)), 'completed by the checker: the driver is told, the card moves on'); ok(!p.errs.length, 'no errors ' + p.errs.join(' | ')); await p.context().close();

  console.log('— a pre-advise');
  p = await open({ end: true, adv: true }); await p.evaluate(() => photos()); await re(p); await p.waitForSelector('.ask-box.ok');
  ok(/May pre-advise.*MICT/.test(await box(p)) && !(await p.$('#akGo')) && !(await bell(p)).length, 'answered at once: ' + await box(p)); await shot(p, 'd183-preadvise');
  ok(/^SAVED .*MICT/.test(await err(p, { emptyReturnTo: 'SOMEWHERE ELSE', qid: 'e2' })), 'the place is the one of the answer, whatever the phone sends'); await p.context().close();
  p = await open({ end: true }); await p.evaluate(() => photos()); await re(p); await p.waitForSelector('#akGo:not(.ghost)'); await p.evaluate(() => advise()); await p.click('#akGo'); await p.waitForSelector('.ask-box.ok');
  ok(/MICT/.test(await box(p)) && !(await bell(p)).length, 'a pre-advise saved before the question: answered by the portal, nobody is asked'); await p.context().close();
  p = await open({ end: true }); await p.evaluate(() => photos()); await re(p); await p.waitForSelector('#akGo:not(.ghost)'); await p.click('#akGo'); await p.waitForFunction(() => app.st.back.state === 'ASKED'); await p.evaluate(() => { advise(); backRun_(); }); await re(p); await p.waitForSelector('.ask-box.ok'); ok(/MICT/.test(await box(p)), 'one saved while the driver waits: the same'); await p.context().close();

  console.log('— no signal, an old phone, other trips, the switch');
  p = await open({}); await p.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => !window.__offline, configurable: true }); window.__offline = true; EMPTY_PHOTOS_ON = false; app.init.emptyPhotos.on = false; });
  await p.click('#nextBtns button:has-text("Tapos ang unloading")'); await p.fill('#pdBy', 'Rod Santos'); await p.check('#pdNone'); await p.fill('#pdWhy', 'sample test'); await p.click('#pdGo'); await p.waitForSelector('#akGo'); ok(!(await otw(p)), 'no signal: the question also comes after a status that waits');
  await p.click('#akGo'); await p.waitForSelector('#akBox'); ok(/Walang signal/.test(await box(p)) && !(await p.$('#akGo')) && await p.evaluate(() => outbox().map(i => i.kind).join() === 'status,ask'), 'it waits on the phone behind the status');
  await p.evaluate(() => { window.__offline = false; flush(); }); await p.waitForFunction(() => !outbox().length && app.st.back && app.st.back.state === 'ASKED'); ok((await bell(p)).length === 1, 'and is sent with the signal'); ok(!p.errs.length, 'no errors ' + p.errs.join(' | ')); await p.context().close();
  p = await open({ end: true }); await p.evaluate(() => photos()); ok(/Naipadala na sa kanila ang tanong/.test(await err(p, { emptyReturnTo: 'SAMPLE CY', qid: 'e3' })) && (await bell(p)).length === 1, 'a phone with the page of before: leaving asks dispatch for it'); await p.context().close();
  p = await open({ end: true, none: true }); await p.evaluate(() => photos()); await re(p); await p.waitForSelector('#nextBtns button[data-s="On The Way Empty Return"]'); ok(!(await p.$('#akGo')) && await p.evaluate(() => app.st.back === null), 'a trip not sent from the board: as before'); await (await otw(p)).click(); ok(!!(await p.waitForSelector('#erTo')), 'the driver types the place'); await p.context().close();
  p = await open({ end: true, drop2: 'SECOND WAREHOUSE', dropNo: 1 }); ok(!(await p.$('#akGo')) && !!(await p.$('#nextBtns button[data-s="On The Way Drop"]')), 'after the first of two drops: not asked'); await p.context().close();
  p = await open({ end: true }, () => { RETURN_ASK_ON = false; }); ok(!(await p.$('#akGo')) && !!(await otw(p)) && await p.evaluate(() => isTala_(app.st.emptyReturnTo)), 'RETURN_ASK_ON = false: as before'); await p.context().close();

  console.log('— the board');
  const c = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: { width: 1440, height: 900 }, timezoneId: 'Asia/Manila' });
  await c.addInitScript(l => { window.__queue = true; l.forEach(n => { window['__step' + n] = true; }); }, STEPS);
  const s = await c.newPage(), errs = []; s.setDefaultTimeout(12000); s.on('pageerror', x => errs.push('PAGEERR ' + x.message)); await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])'); await s.evaluate(seed, { end: true });
  await s.evaluate(() => { tab_('USERNAME').appendRow(['disp2', 'test-pass-7', 'Dispatcher', '', 'owner@example.com', 'Dina Dispatch', '', '']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY); });
  await s.fill('#liUser', 'dispatch'); await s.fill('#liPw', 'test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForSelector('#liveTable .fp');
  const stat = () => s.$eval('#liveTable .fp[data-drv="' + J + '"]', x => x.closest('tr').children[2].innerText.replace(/\s+/g, ' ').trim());
  ok(await s.isHidden('#flAsk') && /going back to TCSI needs approval/.test(await stat()), 'before the question: ' + await stat());
  await s.evaluate(() => { photos(); askReturn({ token: loginUser('2C-0001', '000000').token, plate: PL, tripId: 'T-140' }); dispatchMark_(dispatchList_().filter(x => x.tripId === 'T-140')[0].row, { 'RETURN ASKED AT': new Date(Date.now() - 25 * 60000) }); return load(false); });
  await s.waitForSelector('#flAsk:not([hidden])'); const t = (await s.innerText('#flAsk')).replace(/\s+/g, ' ');
  ok(/1 driver is waiting for dispatch/.test(t) && /MSKU1234565/.test(t) && /waiting 25 min/.test(t) && /Driver asks to go back to TCSI Waiting since/.test(await stat()), 'the list on Fleet: ' + t); ok(!!(await s.$('#leavePops .leave-pop')), 'and a pop-up');
  await s.screenshot({ path: 'shots/b450-fleet-asks.png' });
  await s.setViewportSize({ width: 390, height: 844 }); ok(await s.evaluate(() => document.documentElement.scrollWidth <= 391), 'phone: no sideways scroll'); await s.setViewportSize({ width: 1440, height: 900 });
  const no2 = await s.evaluate(() => { const k = officeLogin('disp2', 'test-pass-7').token; try { boardPlanGround(k, { approve: true, driver: 'JUAN DELA CRUZ', plate: PL, no: 'MSKU1234565' }); return ''; } catch (e) { return e.message; } }); ok(/Only the planner/.test(no2), 'an account without Planner cannot approve: ' + no2);
  await s.click('#leavePops [data-lp="ok"]'); await s.click('#flAsk [data-ask="ok"]'); await s.waitForFunction(() => document.querySelector('#flAsk').hidden && !loading);
  ok(await s.evaluate(() => { const x = statusOut_(latestOf_(PL)); return x.back.state === 'GO' && x.back.yard && isTala_(x.emptyReturnTo); }) && /Drop at TCSI approved/.test(await stat()) && await s.evaluate(() => /Approved na: bumalik sa TCSI dala ang empty na MSKU1234565/.test(JSON.stringify(tab_(CHAT_SHEET).getDataRange().getValues()))), 'approved: the driver may go, and has a message; ' + await stat()); await s.screenshot({ path: 'shots/b451-fleet-approved.png' });
  // the planner takes it back
  ok(await s.evaluate(() => { boardPlanGround(B.token, { undo: true, driver: 'JUAN DELA CRUZ', plate: PL, no: 'MSKU1234565', to: '' }); const x = statusOut_(latestOf_(PL)); return x.back.state === 'ASKED' && !x.emptyReturnTo; }), 'taken back by the planner: the driver waits again'); await s.evaluate(() => load(false)); await s.waitForSelector('#flAsk:not([hidden])'); ok(/where to bring the empty/.test(await stat()), 'and is on the list again: ' + await stat());
  console.log('— at TCSI: the checker ends the trip');
  const y = await s.evaluate(async () => { const out = {}, tok = () => loginUser('2C-0001', '000000').token, id = '2C-' + fmt_(new Date(Date.now() - 300 * 60000), 'yyMMdd-HHmm') + '-140', sh = tab_(STATUS_SHEET);
    for (let i = 2; i <= sh.getLastRow(); i++) sh.getRange(i, SC['TRIP ID'] + 1).setValue(id); const d0 = dispatchList_().filter(x => x.tripId === 'T-140')[0]; dispatchMark_(d0.row, { 'TRIP ID': id, 'EMPTY DECISION': 'OK', 'EMPTY RETURN TO': TALA_YARD_NAME });
    tab_(POD_SHEET).getRange(2, 2).setValue(id);
    out.go = recordStatus({ token: tok(), plate: PL, status: S.OTW_EMPTY, emptyReturnTo: 'TCSI', qid: 'g1' }).status;
    tab_('USERNAME').appendRow(['chk140', 'test-pass-9', 'Checker', '', 'owner@example.com', 'Carla Checker', '', '']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY); const ck = officeLogin('chk140', 'test-pass-9').token;
    const lift = () => boardYardLift(ck, { kind: 'IN', dash: true, containerNo: 'MSKU1234565', plate: PL, load: 'EMPTY' }), last = () => { const t = latestOf_(PL); return [t.status, t.cargo, isTala_(t.emptyReturnTo)].join('|'); }, disp = () => dispatchList_().filter(x => x.tripId === id)[0].status, bells = () => tab_(ACT_SHEET).rows.filter(r => /CY checker/.test(r[4])).length;
    const r = lift(); out.msg = r.message; out.after = last(); out.disp = disp(); out.live = tab_(LIVE_SHEET).rows[1][2]; out.bell = bells(); out.chat = /Naibaba na ng CY checker sa TCSI ang empty na MSKU1234565/.test(JSON.stringify(tab_(CHAT_SHEET).rows));
    const n = sh.getLastRow(), late = recordStatus({ token: tok(), plate: PL, status: S.AT_EMPTY, qid: 'g2' }); out.late = late.message + '|' + (sh.getLastRow() === n);
    boardYardUndo(ck, r.id); out.undo = last(); out.undoDisp = disp(); out.again = lift().message; out.after2 = last();
    out.n = sh.rows.filter(v => v[SC['STATUS']] === S.DROPPED).length; return out; });
  ok(y.go === 'On The Way Empty Return' && /The trip of JUAN DELA CRUZ is completed/.test(y.msg) && y.after === 'Container Dropped|BARE|true' && y.disp === 'DONE' && y.live === 'Container Dropped', 'Date in of the empty: the trip is completed; ' + JSON.stringify(y));
  ok(y.bell >= 1 && y.chat, 'the bell and the driver are told'); ok(/Tapos na ang byahe.*\|true/.test(y.late), 'a tap of the driver that comes later is not an error and writes nothing');
  ok(y.undo === 'On The Way Empty Return|EMPTY|true' && y.undoDisp === 'ACCEPTED' && y.after2 === y.after && y.n === 1, 'the lift taken back: the trip runs again; and once more in: completed');
  ok(!errs.length, 'no errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
