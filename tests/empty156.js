// Update 156 (January 1, 2027): the Pre-adviser nominates, the CY confirms the slot, a pre-advise stops the drop, photos sent back, empty first,
// the colors by the return booking, MICT and ATI. Run: python3 build.py && node empty156.js   (pictures shots/b530 to b539). All names and numbers are made up.
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const STEPS = ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','77','78','79','81','82','84','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122','123','124','138','139','140','141','146','147','150','156'];
// Juan unloads MSKU1234565 of MACROCEAN (photos first), sent from the board. Empties at TCSI: E1 to E6
const seed = () => { setupPortal(); UPDATE_POPUP = false; __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false; DISPATCH_CHAT = true; OUT_NEEDS_WALLET = false; EMPTY_PHOTOS_ON = true;
  const n = 'JUAN DELA CRUZ', m = master_(), plate = window.PL = plateFor_(n, m), no = window.NO = 'MSKU1234565', H = 3600000, ago = h => new Date(Date.now() - h * H), at = h => new Date(Date.now() + h * H);
  const tid = window.TID = '2C-' + fmt_(ago(6), 'yyMMdd-HHmm') + '-156';
  const d = dispatchCreate_('x', { driver: n, plate, work: 'BYAHERO', tripType: 'PORT_WH', pickup: PORTS[0], drop: 'SAMPLE WAREHOUSE', containerNo: no, size: '40', shippingLine: 'MACROCEAN' }, null); dispatchMark_(d.row, { 'STATUS': 'ACCEPTED', 'TRIP ID': tid });
  const T = ownSheet_(STATUS_SHEET, STATUS_HEADERS);
  window.row = (st, h, x) => { const r = STATUS_HEADERS.map(() => ''), v = Object.assign({ 'TIMESTAMP': ago(h), 'PLATE': plate, 'DRIVER': n, 'STATUS': st, 'TRIP ID': tid, 'TRIP TYPE': 'PORT_WH', 'PICKUP': PORTS[0], 'DROP / CONSIGNEE': 'SAMPLE WAREHOUSE', 'CONTAINER NO.': no, 'SIZE': '40', 'SHIPPING LINE': 'MACROCEAN' }, x || {}); for (const k in v) r[SC[k]] = v[k]; T.appendRow(r); statusShare_ = null; };
  row(S.CONTAINER_OUT, 6); row(S.AT_DROP, 5); row(S.UNLOAD_START, 4.5); row(S.UNLOAD_END, 4);
  const L = ownSheet_(LIVE_SHEET, LIVE_HEADERS), l = LIVE_HEADERS.map(() => ''); l[0] = plate; l[1] = n; l[2] = S.UNLOAD_END; l[3] = 'EMPTY'; l[4] = no; l[5] = 'SAMPLE WAREHOUSE'; l[9] = new Date(); L.appendRow(l);
  const U = tab_('USERNAME'); [['pre156', 'PRE-ADVISER', 'Pre Lia'], ['chk156', 'Checker', 'Carla Checker']].forEach(u => U.appendRow([u[0], 'test-pass-7', u[1], '', 'owner@example.com', u[2], '', ''])); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
  window.padv = f => { const r = PADV_HEADERS.map(() => ''), v = Object.assign({ 'PA ID': 'PA-' + Math.random(), 'ADDED AT': new Date() }, f); for (const k in v) r[PAC[k]] = v[k]; ownSheet_(PADV_SHEET, PADV_HEADERS).appendRow(r); };
  const sh = ownSheet_(SHIP_SHEET, SHIP_HEADERS), cy = ownSheet_(CY_SHEET, CY_HEADERS);
  window.empty = (i, book, to, adv) => { const c = 'ASGU15600' + String(i).padStart(2, '0'), r = SHIP_HEADERS.map(() => ''), v = { 'ADDED AT': new Date(), 'SHIPMENT ID': 'E' + i, 'KIND': 'EMPTY', 'CONTAINER NO.': c, 'SIZE': '40', 'SHIPPING LINE': 'SAMPLE LINE', 'CLIENT': 'SAMPLE CLIENT', 'STATUS': 'AVAILABLE', 'DESTINATION': to, 'LCT': at(300) }; if (book) v['BOOKING AT'] = at(book); for (const k in v) r[SHC[k]] = v[k]; sh.appendRow(r);
    const q = CY_HEADERS.map(() => ''), w = { 'CY ID': 'CY' + i, 'CONTAINER NO.': c, 'SIZE': '40', 'STATUS': 'IN', 'IN AT': ago(72), 'IN BY': 'x', 'LOAD': 'EMPTY' }; for (const k in w) q[CYC[k]] = w[k]; cy.appendRow(q);
    if (adv) padv({ 'CONTAINER NO.': c, 'SIZE': '40', 'SHIPPING LINE': 'SAMPLE LINE', 'LCT': at(300), 'LCT SAVED AT': new Date(), 'RETURN TO': to }); };
  empty(1, 80, 'ATI'); empty(2, 10, 'MICT'); empty(3, 200, 'MICT'); empty(4, 30, 'ATI'); empty(5, 0, 'MICT', true); empty(6, -30, 'MICT'); empty(7, 0, 'MICT');
  window.tok = () => loginUser('2C-0001', '000000').token;
  window.shoot = ids => EMPTY_PHOTOS.filter(x => !ids || ids.indexOf(x.id) > -1).map((x, i) => saveEmptyPhoto({ token: tok(), plate: PL, tripId: TID, containerNo: NO, spot: x.id, photo: { data: 'data:image/jpeg;base64,/9j/4AAQ' }, qid: 'ph' + Math.random() })).pop();
  window.PR = officeLogin('pre156', 'test-pass-7').token; window.CK = officeLogin('chk156', 'test-pass-7').token;
  window.err = f => { try { const r = f(); return 'OK ' + (r && r.message || ''); } catch (e) { return e.message; } };
  window.chats = () => JSON.stringify(tab_(CHAT_SHEET).getDataRange().getValues()); window.bells = k => tab_(ACT_SHEET).rows.filter(r => r[3] === k).map(r => r[4]);
  window.pa = () => boardPreadvice(PR).items.filter(x => x.containerNo === NO)[0] || {}; window.pset = f => { const s = ownSheet_(PADV_SHEET, PADV_HEADERS), x = padvFind_(NO); padvSet_(s, x.rec.row, f); }; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (user, phone, clock) => {
    const c = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 950 }, timezoneId: 'Asia/Manila', isMobile: !!phone, hasTouch: !!phone });
    if (clock) await c.clock.install({ time: new Date(clock) });
    await c.addInitScript(l => { window.__queue = true; l.forEach(n => { window['__step' + n] = true; }); }, STEPS);
    const s = await c.newPage(); s.setDefaultTimeout(9000); s.on('pageerror', x => errs.push(user + ' PAGEERR ' + x.message)); s.on('console', x => { if (/SERVER ERR/.test(x.text()) && !/Type what is wrong/.test(x.text())) errs.push(user + ' ' + x.text()); });
    await s.route(/googleapis|gstatic|openstreetmap|unpkg|cdnjs/, r => r.abort()); await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])'); await s.evaluate(seed);
    return s; };
  const login = async (s, user) => { await s.fill('#liUser', user); await s.fill('#liPw', user === 'dispatch' ? 'test-pass-1' : 'test-pass-7'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(() => B.data); };
  const txt = (s, q) => s.innerText(q).then(t => t.replace(/\s+/g, ' ').trim()), shot = async (s, f, q) => { await s.evaluate(q => { document.querySelectorAll('.toast').forEach(x => x.remove()); if (q) document.querySelector(q).scrollIntoView(); else scrollTo(0, 0); }, q); await s.screenshot({ path: 'shots/' + f + '.png' }); };
  const side = s => s.evaluate(() => document.documentElement.scrollWidth - innerWidth);

  console.log('— Pre-adviser: photos sent back, the 2 hours, the nomination');
  let s = await open('pre'); await login(s, 'pre156');
  ok(await s.evaluate(() => APP_BUILD >= 156 && PAGE_BUILD === APP_BUILD && APP_CHANGES.some(x => x.v === 156) && groundOn_() && NOMINATE_WAIT_HOURS === 2 && AUTO_ARRIVE_METERS === 100), 'delivered: on, 2 hours, 100 meters');
  await s.evaluate(() => { backRun_(PL); shoot(); return loadPreadv(true).catch(() => 0); }); await s.evaluate(() => go('preadv')); const me = '#pvList .pv-item[data-no="MSKU1234565"]'; await s.click('#pvSeg button[data-f="ALL"]'); await s.waitForSelector(me + ' [data-pv="badphotos"]');
  await s.click(me + ' [data-pv="badphotos"]'); await s.click('#pvSave'); ok(/Type what is wrong/.test(await s.waitForFunction(() => { const t = document.querySelector('#pvMsg').textContent; return /Type/.test(t) && t; }).then(h => h.jsonValue())), 'the reason is needed');
  await s.check('.pv-spots input[value="DOOR"]'); await s.fill('#pvNote', 'The number cannot be read'); await shot(s, 'b530-photos-not-right'); await s.click('#pvSave'); await s.waitForFunction(() => !document.querySelector('#pvNote'));
  let v = await s.evaluate(() => { const st = statusOut_(latestOf_(PL)); return { box: st.box, x: pa(), chat: /Ulitin ang litrato ng empty na MSKU1234565: Pinto, kita ang numero\. Dahilan: The number cannot be read/.test(chats()) }; });
  ok(v.box.done.length === 5 && v.box.redo['MSKU1234565|DOOR'] === 'The number cannot be read' && v.x.state === 'PHOTOS' && v.chat, 'only that photo is asked again, with the reason: ' + JSON.stringify(v.box.redo));
  v = await s.evaluate(() => { const r = shoot(['DOOR']); return { r: r.redo, left: r.left, x: pa() }; }); ok(!Object.keys(v.r).length && v.left === 0 && v.x.photosIn && !v.x.photoNote && v.x.photos.length === 6, 'taken again: back with the Pre-adviser, six photos');
  await s.evaluate(() => loadPreadv(true)); await s.click(me + ' [data-pv="photos"]'); await s.waitForFunction(() => pa().state === 'READY');
  v = await s.evaluate(() => [err(() => boardPreadvAct(PR, { act: 'nominate', no: NO })), err(() => { boardPreadvAct(PR, { act: 'request', no: NO }); return boardPreadvAct(PR, { act: 'nominate', no: NO }); })]);
  ok(/can be nominated after the pre-advise is requested/.test(v[0]) && /can be nominated from .*, 2 hours after the request/.test(v[1]), 'not before the request, nor within 2 hours: ' + v[1]);
  await s.evaluate(() => { pset({ 'REQUESTED AT': new Date(Date.now() - 2.1 * 3600000) }); askReturn({ token: tok(), plate: PL, tripId: TID }); return loadPreadv(true); }); await s.waitForSelector(me + ' [data-pv="nominate"]'); ok(/JUAN DELA CRUZ/.test(await txt(s, me)) && await s.evaluate(() => pvTodo0(PV.data.items.filter(x => x.containerNo === NO)[0])), 'after 2 hours it is under To do, with the button'); await shot(s, 'b531-nominate', me);
  await s.click(me + ' [data-pv="nominate"]'); await s.waitForFunction(() => pa().ground && pa().ground.k === 'NOM'); await s.waitForSelector(me + ' [data-pv="unnominate"]'); ok(/NOMINATED FOR GROUNDING/.test(await txt(s, me)) && (await s.evaluate(() => bells('NOMINATE'))).length === 1, 'nominated: ' + (await s.evaluate(() => bells('NOMINATE')))[0]);
  await s.click('#pvKpiCard summary'); ok(/Request to nomination 2 h/.test(await txt(s, '#pvKpi')) && /Unloading to photos 4 h/.test(await txt(s, '#pvKpi')), 'the times of the steps: ' + (await txt(s, '#pvKpi')).slice(0, 120)); await shot(s, 'b532-kpi', '#pvKpiCard');
  await s.setViewportSize({ width: 390, height: 844 }); ok(await side(s) <= 1, 'phone: no sideways scroll'); await shot(s, 'b533-preadviser-phone', me); await s.context().close();

  console.log('— the rules of the return places');
  s = await open('rules'); await login(s, 'pre156');
  v = await s.evaluate(() => { const D = ms => fmt_(new Date(ms), 'yyyy-MM-dd'), day = 86400000, lct = Date.now() + 5 * day, o = {}; shoot(); boardPreadvAct(PR, { act: 'photos', no: NO }); boardPreadvAct(PR, { act: 'request', no: NO });
    o.noday = err(() => boardPreadvAct(PR, { act: 'lct', no: NO, day: '', time: '', returnTo: 'MICT' })); boardPreadvAct(PR, { act: 'lct', no: NO, day: D(lct), time: '12:00', returnTo: 'MICT' });
    o.m1 = err(() => boardPreadvBook(PR, { no: NO, day: D(lct), time: '10:00' })); o.m2 = err(() => boardPreadvBook(PR, { no: NO, day: D(lct), time: '09:00' })); o.past = err(() => boardPreadvBook(PR, { no: NO, day: D(Date.now() - day), time: '09:00' }));
    boardPreadvAct(PR, { act: 'lct', no: NO, day: D(Date.now() - 2 * day), time: '12:00', returnTo: 'ATI' }); o.ati = err(() => boardPreadvBook(PR, { no: NO, day: D(Date.now() + day), time: '09:00' })); o.atiState = pa().state;
    pset({ 'BOOKING AT': new Date(Date.now() - 2 * 3600000) }); const ogSh = shipRows_().filter(x => x.containerNo === NO)[0]; if (ogSh) shipSet_(tab_(SHIP_SHEET), ogSh.row, { 'BOOKING AT': new Date(Date.now() - 2 * 3600000) }); o.re = pa().state;
    const cyName = boardPreadvice(PR).places ? null : null; o.kind = ['MICT', 'ATI', 'NORTH HARBOR', 'SOME YARD'].map(returnKind_).join(); o.cy = err(() => boardPreadvAct(PR, { act: 'lct', no: NO, day: '', time: '', returnTo: 'SOME YARD' })); o.cyState = pa().state; return o; });
  ok(!/^OK/.test(v.noday), 'a port needs its LCT: ' + v.noday); ok(/MICT takes the return until 3 hours before the LCT: .* at the latest/.test(v.m1) && /^OK/.test(v.m2), 'MICT: 2 hours before is refused, 3 hours before is fine'); ok(!/^OK/.test(v.past), 'a time that passed: ' + v.past);
  ok(/^OK/.test(v.ati) && v.atiState === 'BOOKED', 'ATI after the LCT: booked'); ok(v.re === 'REBOOK', 'a booking that passed is back with the Pre-adviser: ' + v.re); ok(v.kind === 'MICT,ATI,PORT,CY' && /^OK.*No LCT/.test(v.cy) && v.cyState === 'LCT', 'a container yard needs no LCT: ' + v.cy);
  await s.context().close();

  console.log('— Fleet and Assign trips: the planner');
  s = await open('plan'); await s.evaluate(() => { backRun_(PL); shoot(); askReturn({ token: tok(), plate: PL, tripId: TID }); }); await login(s, 'dispatch'); await s.waitForSelector('#liveTable .fp');
  const stat = () => s.$eval('#liveTable .fp[data-drv="JUAN DELA CRUZ"]', x => x.closest('tr').innerText.replace(/\s+/g, ' ').trim());
  ok(/No pre-advise yet/i.test(await stat()) && !(await s.$('[data-ask="ok"]')) && !/Approve/.test(await txt(s, '#flAsk')), 'Fleet shows where it stands, no Approve button: ' + await txt(s, '#flAsk')); await shot(s, 'b534-fleet');
  ok(/planner no longer approves/.test(await s.evaluate(() => err(() => boardPlanGround(B.token, { approve: true, driver: 'JUAN DELA CRUZ', plate: PL, no: NO })))), 'the server refuses an approval of the planner');
  await s.evaluate(() => { boardPreadvAct(PR, { act: 'photos', no: NO }); boardPreadvAct(PR, { act: 'request', no: NO }); pset({ 'REQUESTED AT': new Date(Date.now() - 3 * 3600000) }); boardPreadvAct(PR, { act: 'nominate', no: NO }); return load(false); }); await s.waitForFunction(() => /NOMINATED FOR GROUNDING/i.test(document.querySelector('#liveTable').innerText)); ok(true, 'then: NOMINATED FOR GROUNDING');
  await s.evaluate(() => { boardCyPick(CK, { ground: true, driver: 'JUAN DELA CRUZ', no: NO }); return load(false); }); await s.waitForFunction(() => /Slot at TCSI confirmed/i.test(document.querySelector('#liveTable').innerText)); ok(true, 'and the slot confirmed');
  v = await s.evaluate(() => { const r = B.data.drivers || B.data.plan || {}, o = {}, M = 'MARIO REYES', outs = () => cyOuts_(master_(), dispatchList_(300)).list.length; o.ready = outs(); const p = plateFor_(M, master_()), f = () => emptyFirst_(M, p, latestOf_(p), dispatchList_(300), null, null, outs); o.first = f();
    o.srv = err(() => boardCreateDispatch(B.token, { from: 'assign', driver: M, plate: p, work: 'BYAHERO', tripType: 'PORT_TALA', pickup: 'MICT', drop: TALA_YARD_NAME, containerNo: 'MSKU1234570', size: '40' })); const sh = tab_(SHIP_SHEET); shipRows_().filter(x => /^E\d/.test(x.id)).forEach(x => shipSet_(sh, x.row, { 'STATUS': 'DONE' })); o.none = f(); return o; });
  ok(v.ready === 5 && /the empty goes first, and TCSI has one that can go out/.test(v.first) && /cannot get an import yet: the empty goes first/.test(v.srv), 'empty first: ' + v.srv); ok(v.none === '', 'TCSI has none that can go out: the import is allowed');
  ok(await s.evaluate(() => B.data.assignEmpties === false && B.data.assignDlvTime === false), 'the planner gets no list of empties, and a delivery date without a time is enough');
  await s.evaluate(() => go('assign')); await s.waitForTimeout(300); ok(!(await s.$('#asgMid [data-k=R]')), 'Assign trips: no Empty return'); await s.context().close();

  s = await open('assign', false, '2027-01-04T06:00:00+08:00');
  await s.evaluate(() => { const sh = tab_(SHIP_SHEET), T = h => new Date(2027, 0, 4, h); ['ASGU1410011', 'ASGU1410022'].forEach((no, i) => { const r = SHIP_HEADERS.map(() => ''), v = { 'ADDED AT': new Date(), 'SHIPMENT ID': 'I' + i, 'KIND': 'LOADED', 'CONTAINER NO.': no, 'SIZE': '40', 'SHIPPING LINE': 'SAMPLE LINE', 'CLIENT': 'SAMPLE CLIENT', 'STATUS': 'AVAILABLE', 'SOURCE': 'INCOMING', 'PORT': 'MICT', 'TRIP TO': 'TCSI', 'BOOKING AT': T(13) }; for (const k in v) r[SHC[k]] = v[k]; sh.appendRow(r); dlvAdd_([new Date(), no, 'SAMPLE CLIENT', 'WH-1', '', '', '', '', 'x'], T(0)); }); });
  await login(s, 'dispatch'); await s.waitForSelector('#liveTable .fp'); await s.evaluate(() => go('assign')); await s.click('#asgAp [data-p="1"]'); await s.click('#asgHrs [data-h="13"]');
  let mid = await txt(s, '#asgMid'); ok(/ASGU1410011/.test(mid) && /Preferred delivery: Jan 4/.test(mid) && !/Not yet/.test(mid) && /Set the time/.test(mid), 'a delivery date alone: it can be assigned, the time may still be set: ' + mid.slice(0, 200));
  await s.click('#asgMid .asg-row:not(.off)'); await s.click('#asgSide [data-late]').catch(() => 0); const sd = await txt(s, '#asgTrk'); ok(/Empty goes first/.test(sd) && !/Match:/.test(mid) && await s.$$eval('#asgTrk .asg-drv', l => l.every(x => x.scrollWidth <= x.clientWidth + 1 && x.offsetHeight < 110)) && await s.$$eval('#asgTrk .asg-drv', l => l.length > 0 && l.every(x => x.disabled)), 'the drivers without an empty cannot be picked, and it says why: ' + sd.slice(0, 160)); await shot(s, 'b535-assign');
  await s.evaluate(() => { const sh = tab_(SHIP_SHEET); shipRows_().filter(x => /^E\d/.test(x.id)).forEach(x => shipSet_(sh, x.row, { 'STATUS': 'DONE' })); return load(false); }); await s.click('#asgTrk .asg-drv:not([disabled])'); await s.waitForFunction(() => dispatchList_().some(d => /^ASGU14100/.test(d.containerNo) && d.status === 'ASSIGNED')); ok(true, 'no empty left at TCSI: the import is assigned'); await s.context().close();

  console.log('— Container yard: the slot, the empties by time left, the map');
  s = await open('yard'); await s.evaluate(() => { backRun_(PL); shoot(); boardPreadvAct(PR, { act: 'photos', no: NO }); boardPreadvAct(PR, { act: 'request', no: NO }); pset({ 'REQUESTED AT': new Date(Date.now() - 3 * 3600000) }); boardPreadvAct(PR, { act: 'nominate', no: NO }); [1, 2, 3, 4, 5, 6, 7].forEach((i, k) => boardYardMove(CK, { no: 'ASGU15600' + String(i).padStart(2, '0'), to: 'BAY ' + (1 + (k > 3 ? 1 : 0)) + ' L' + (1 + k % 4) + ' T1', force: true })); });
  await login(s, 'chk156'); await s.evaluate(() => go('cyard')).catch(() => 0); await s.waitForSelector('#ymSeg:not([hidden])'); await s.click('[data-ymv=lists]'); await s.waitForSelector('#cyAv .av');
  const av = await s.$$eval('#cyAv .av', l => l.map(x => x.className.replace('av ', '') + x.querySelector('.cy-no').textContent.slice(-1)).join());
  ok(av === 'r2,o4,y1,g3,n5', 'the nearest booking first, each with its color; the one that passed (6) and the one with no pre-advise (7) are not there: ' + av); ok(/MICT/.test(await txt(s, '#cyAv .av')) && /hours left/.test(await txt(s, '#cyAv .av')), 'with the destination and the time left: ' + await txt(s, '#cyAv .av'));
  await shot(s, 'b536-available'); await s.click('#cyAvSeg [data-av="n"]'); ok((await s.$$('#cyAv .av')).length === 1 && /No booking yet/.test(await txt(s, '#cyAv')), 'the filter: a pre-advise with no booking yet, in blue'); await s.click('#cyAvSeg [data-av=""]');
  ok(/1 to confirm/.test(await txt(s, '#cyPickN')) && /NOMINATED FOR GROUNDING/.test(await txt(s, '#cyPick')), 'the nominated empty waits for its slot'); await shot(s, 'b537-confirm-slot', '#cyPickCard');
  await s.click('#cyPick [data-cyp="ground"]'); await s.waitForFunction(() => { const x = statusOut_(latestOf_(PL)); return x.back.state === 'GO' && x.back.yard; }); ok(await s.evaluate(() => /MSKU1234565/.test(chats()) && bells('GROUND').length === 1), 'Confirm slot: the driver may go to TCSI and is told');
  await s.click('[data-ymv=map]'); await s.waitForFunction(() => YMAP.spots.length === 7); await s.waitForSelector('#ymAv:not([hidden])'); ok(/\(5\)/.test(await txt(s, '#ymAv')) && /Pre-advise, no booking yet/.test(await txt(s, '#ymKey')), 'the map has the button and the colors'); await s.click('#ymAv'); await s.waitForTimeout(300);
  ok(await s.evaluate(() => YMAP.av === true && document.querySelector('#ymAv').getAttribute('aria-pressed') === 'true'), 'pressed: the others are dimmed'); await shot(s, 'b538-map');

  console.log('— a pre-advise on the way to TCSI stops the drop');
  v = await s.evaluate(() => { const o = {}; o.go = recordStatus({ token: tok(), plate: PL, status: S.OTW_EMPTY, emptyReturnTo: 'TCSI', qid: 'g1' }).emptyReturnTo; const t = Date.now() + 5 * 86400000; o.msg = boardPreadvAct(PR, { act: 'lct', no: NO, day: fmt_(new Date(t), 'yyyy-MM-dd'), time: '12:00', returnTo: 'MICT' }).message; const x = latestOf_(PL); o.now = [x.status, x.emptyReturnTo].join('|'); o.chat = /HUWAG nang ibaba sa TCSI ang MSKU1234565/.test(chats()); o.bell = bells('GROUND').filter(q => /STOPPED/.test(q)); o.n = tab_(STATUS_SHEET).rows.length; backRun_(PL); o.once = tab_(STATUS_SHEET).rows.length === o.n; return o; });
  ok(/^On The Way Empty Return\|MICT/.test(v.now) && v.chat && v.bell.length === 1 && v.once, 'the driver goes on to MICT, and everybody hears it once: ' + v.bell[0]);
  await s.setViewportSize({ width: 390, height: 844 }); await s.click('[data-ymv=lists]'); await s.evaluate(() => loadCyard()); await s.waitForTimeout(400); { const w = await s.evaluate(() => [...document.querySelectorAll('#appView *')].filter(e => e.offsetParent && e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.scroll')).slice(0, 4).map(e => e.tagName + '#' + e.id + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right))); ok(await side(s) <= 1, 'phone: no sideways scroll ' + w.join(', ')); } await shot(s, 'b539-available-phone', '#cyAvCard'); await s.context().close();

  ok(!errs.length, 'no errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
