// Update 171 (January 3): the driver learns the destination only when the container is on the truck (Container Out),
// and confirms the budget of an import only after the rider has marked it as given. Made-up data.
// Run: python3 build.py && node dest171.js   (pictures shots/d520 to d527)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const J = 'JUAN DELA CRUZ', PLACE = 'ZAMORA BODEGA', NO = 'MSKU1234565';
const STEPS = ['56', '57', '61', '62', '63', '64', '65', '66', '67', '70', '72', '73', '74', '75', '76', '77', '78', '79', '81', '82', '84', '87', '89', '90', '92', '96', '100', '101', '109', '110', '111', '112', '113', '120', '121', '122', '123', '138', '140', '141', '171'];
const setup = () => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false; PRETRIP_REQUIRED = false;
  SpreadsheetApp.openById(DB_ID).getSheetByName('USERNAME').appendRow(['rider1', 'test-pass-7', 'Rider', '', 'owner@example.com', 'Rider Rico', '', '']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
  const J = window.J = 'JUAN DELA CRUZ'; window.PL = plateFor_(J, master_()); window.PW = '000000'; window.LOOK = 'ZAMORA|LIHIM';
  window.tok = () => loginUser('2C-0001', window.PW).token;
  window.adm = () => officeLogin('dispatch', 'test-pass-1').token;
  window.tTrip = o => { const r = dispatchCreate_('Dina', Object.assign({ driver: J, plate: PL, work: 'BYAHERO', size: '40', shippingLine: 'SAMPLE LINE' }, o), null); if (o.budget) { SHIP_BUDGET_ON = true; dispatchMark_(dispatchList_().filter(x => x.id === r.id)[0].row, { 'TRIP BUDGET': o.budget }); } return Object.assign(r, { d: dispatchList_().filter(x => x.id === r.id)[0] }); };
window.addr = no => ownSheet_(DLV_SHEET, DLV_HEADERS).appendRow([new Date(), no, 'SAMPLE CLIENT', 'W-1', 'ZAMORA BODEGA', '77 LIHIM ST', '', '', 'Dina', '']);
  // everything the portal gives to the phone of the driver, or sends to the driver: which of them has one of the words
  window.leaks = words => { const t = tok(), re = new RegExp(words || LOOK, 'i'), out = [], P = PL, strip = x => { const o = JSON.parse(JSON.stringify(x === undefined ? null : x)); return o; };
    const A = { start: () => { const s = strip(getStart(t, P)); delete s.init; return s; }, inbox: () => getInbox(t, P), fresh: () => getFresh(t, P), status: () => getLatestStatus(t, P), bell: () => getMyNotifications(t, P), rooms: () => getChatRooms(t), chat: () => getChat(t, 'DISPATCH'),
      dept: () => getChat(t, 'DEPT:DISPATCH'), budgets: () => getMyBudgets(t), trips: () => getMyTrips(t),
      chatTab: () => { const c = tab_('DRIVER CHAT'); return c ? c.rows.slice(1).filter(r => r[1] === J) : []; }, mail: () => __mail.filter(m => m.to === 'juan@example.com'), sms: () => window.__sms || [], push: () => window.__push || [] };
    for (const k in A) { let s; try { s = JSON.stringify(A[k]()); } catch (e) { if (!/Chat|room|usapan/i.test(e.message)) out.push(k + ' ERR ' + e.message); continue; } const m = re.exec(s); if (m) out.push(k + ': ' + s.slice(Math.max(0, m.index - 60), m.index + 40)); } return out; };
  // the taps of the phone until a status
  window.taps = (upTo, cont) => { const t = tok(); let last = null; for (let i = 0; i < 14 && latestOf_(PL).status !== upTo; i++) { const n = getLatestStatus(t, PL).allowed[0];
    last = recordStatus(Object.assign({ token: t, plate: PL, status: n, qid: 'q' + i + Math.random(), receivedBy: 'Rod Santos', noPhotoReason: 'Sira ang camera' }, n === S.CONTAINER_OUT ? { containerNo: cont, size: '40', containerPhotoUrl: 'https://drive.google.com/file/d/TEST/view' } : {})); } return last; };
  window.tStart = id => recordStatus({ token: tok(), plate: PL, status: S.OTW_PICKUP, dispatchId: id, qid: 's' + Math.random() });
  window.tRider = (id, amount, what) => boardRiderMark(officeLogin('rider1', 'test-pass-7').token, { id, what: what || 'budget', amount });
  window.disb = () => disbRows_().filter(x => !x.voided && x.purpose === 'TRIP BUDGET').map(x => x.amount + '/' + x.got).join(' ');
  window.early = (id, amt) => disbAdd_({ name: J, amount: amt, purpose: 'TRIP BUDGET', plate: PL, trip: 'DISPATCH:' + id, dest: 'ZAMORA BODEGA', remarks: 'early', by: 'Ana' });
  window.tRow = id => dispatchList_().filter(x => x.id === id)[0]; };
(async () => {
  const b = await chromium.launch(), flat = s => s.replace(/\s+/g, ' ').trim();
  const open = async (sw) => {
    const c = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Manila', isMobile: true, hasTouch: true });
    await c.addInitScript(l => { window.__queue = window.__budget = window.__budgetAsk = window.__dispatchChat = true; l.forEach(n => { window['__step' + n] = true; }); try { localStorage.setItem('2c_prof_snooze', String(Date.now())); } catch (e) {} }, STEPS);
    const p = await c.newPage(); p.setDefaultTimeout(9000); p.errs = []; p.on('pageerror', x => p.errs.push(x.message)); p.on('dialog', d => d.accept());
    await p.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort());
    await p.goto('file://' + path.resolve('test.html')); await p.waitForSelector('#loginView:not([hidden])');
    await p.evaluate(setup); if (sw) await p.evaluate(sw); return p; };
  const login = async p => { await p.fill('#liId', '2c-0001'); await p.fill('#liPw', '000000'); await p.click('#liBtn'); await p.waitForSelector('#pwNew'); await p.fill('#pwNew', 'secret1'); await p.fill('#pwNew2', 'secret1'); await p.click('#pwGo').catch(async e => { await p.screenshot({ path: '/tmp/x.png' }); throw e; });
    await p.waitForFunction(() => app.st && app.notifs && !document.querySelector('#pwNew')); await p.evaluate(() => { window.PW = 'secret1'; }); };
  const re = p => p.evaluate(async () => { await refreshStatus(); await loadInbox(); });
  const shot = (p, f) => p.evaluate(() => document.querySelectorAll('.toast').forEach(x => x.remove())).then(() => p.screenshot({ path: 'shots/' + f + '.png' }));
  const pop = async (p, f) => { await p.waitForSelector('#tpOk'); if (f) await p.screenshot({ path: 'shots/' + f + '.png' }); await p.click('#tpOk'); };
  const none = async (p, when, w) => { const l = await p.evaluate(x => leaks(x), w); ok(!l.length, when + ': no answer of the portal names the destination ' + l.join(' ‖ ')); };
  const page = p => p.evaluate(() => document.body.innerText);

  console.log('— an import to a warehouse, on the phone');
  let p = await open(); await login(p); await p.evaluate(() => addr('MSKU1234565'));
  const a = await p.evaluate(() => { const r = tTrip({ tripType: 'PORT_WH', pickup: PORTS[0], drop: 'ZAMORA BODEGA', emptyReturnTo: 'SAMPLE CY', containerNo: 'MSKU1234565', budget: 2500, notes: 'Deliver to Zamora Bodega before 5 PM, gate 3' }); return { id: r.id, budget: r.d.budget }; });
  ok(await p.evaluate(() => APP_BUILD >= 171 && PAGE_BUILD === APP_BUILD && DEST_HIDDEN && RIDER_BUDGET_FIRST), 'delivered: on');
  const mail = await p.evaluate(() => (__mail.filter(m => m.to === 'juan@example.com').slice(-1)[0] || {}).body || ''); ok(/Pick-up loaded/.test(mail) && /gate 3/.test(mail), 'the email of the trip: ' + flat(mail).slice(0, 260));
  await none(p, 'assigned'); await re(p); await pop(p, 'd519-popup'); await p.waitForSelector('#adGo'); await none(p, 'assigned, logged in');
  let t = await page(p); ok(!/zamora|lihim/i.test(t) && /Destination: 🔒 Lalabas kapag naisakay na ang container/.test(t) && /MICT/.test(t) && t.includes(NO) && /gate 3/.test(t), 'the trip card: pick-up, container and note, no destination'); ok(!/Warehouse|Port →/.test(flat(await p.innerText('#dispatchCard'))), 'nor the kind of trip'); await shot(p, 'd520-assigned');
  ok(await p.isVisible('#adRider'), 'the card says the rider brings the budget'); ok(await p.evaluate(() => !Object.keys(localStorage).some(k => /zamora|lihim/i.test(localStorage[k]))), 'nor what the phone keeps');
  await p.click('#adGo'); await p.waitForFunction(() => app.st.status === S.OTW_PICKUP && !app.st.queued); ok(!(await p.$('#sheetRoot .sheet')), 'started: not asked about the budget'); await re(p); await none(p, 'on the way to the port');
  t = await page(p); ok(!/zamora|lihim/i.test(t) && /Ibibigay ng rider/.test(t), 'the status card: no destination, the budget comes from the rider'); await shot(p, 'd521-on-the-way');
  ok(!(await p.evaluate(() => getMyBudgets(tok()).waiting.length)), 'no budget to confirm yet');
  await p.evaluate(id => tRider(id, 2500), a.id); const m2 = await p.evaluate(() => __mail.slice(-1)[0]); ok(/Kumpirmahin ang budget/.test(m2.subj) && /2,500/.test(m2.body), 'the rider marks: the driver is told: ' + m2.subj);
  await re(p); await p.waitForSelector('#budgetCard:not([hidden])'); ok(/2,500.*Rider Rico/.test(flat(await p.innerText('#budgetCard'))), 'the budget card: ' + flat(await p.innerText('#budgetCard'))); await p.locator('#budgetCard').scrollIntoViewIfNeeded(); await shot(p, 'd522-confirm-budget');
  await none(p, 'budget waiting'); await p.click('#budgetCard button'); await p.waitForTimeout(300); if (await p.$('#sheetRoot .sheet')) { await shot(p, 'd523-budget-sheet'); await p.evaluate(() => { const x = [...document.querySelectorAll('#sheetRoot .sheet button')].filter(b => b.offsetParent && /Oo|Kumpirma|Natanggap|I-confirm/i.test(b.textContent) && !/Hindi|Wala/.test(b.textContent)); x[x.length - 1].click(); }); }
  await p.waitForFunction(i => tRow(i).budgetSaid === 'YES', a.id).catch(() => {}); const aft = await p.evaluate(i => ({ said: tRow(i).budgetSaid, got: disb(), rd: boardRider(officeLogin('rider1', 'test-pass-7').token).todo.filter(x => x.id === i)[0] }), a.id);
  ok(aft.said === 'YES' && aft.got === '2500/2500' && aft.rd && aft.rd.said.ok === true, 'confirmed: on the trip, in Disbursements once, and on the card of the rider: ' + JSON.stringify([aft.said, aft.got, aft.rd && aft.rd.said]));
  ok(await p.evaluate(i => { const v = boardRider(officeLogin('rider1', 'test-pass-7').token).todo.filter(x => x.id === i)[0]; return v.undo !== 'budget'; }, a.id), 'the rider cannot take the mark back any more');
  await p.evaluate(() => taps(S.AT_PICKUP)); await re(p); await none(p, 'at the port'); ok(!/zamora|lihim/i.test(await page(p)), 'at the port: not on the screen');
  const out = await p.evaluate(no => taps(S.CONTAINER_OUT, no), NO); ok(out.drop === PLACE && /77 LIHIM/.test(out.dto || '') && /Zamora Bodega before 5 PM/.test(out.officeNote || ''), 'Container Out answers with the place, the address and the whole note'); await re(p);
  t = await page(p); ok(/ZAMORA BODEGA/.test(t) && /77 LIHIM/.test(t) && !/🔒/.test(t), 'the destination shows'); await p.evaluate(() => scrollTo(0, 0)); await shot(p, 'd524-mounted');
  const ch = await p.evaluate(() => tab_('DRIVER CHAT').rows.slice(1).filter(r => r[1] === J).map(r => r.join(' ')).filter(x => /Destination ng/.test(x))); ok(ch.length === 1 && /ZAMORA BODEGA/.test(ch[0]) && /77 LIHIM/.test(ch[0]), 'and once in the chat with Dispatch');
  ok(await p.evaluate(() => { try { taps(S.UNLOAD_END); } catch (e) { console.log(e.message); } return latestOf_(PL).status === S.UNLOAD_END; }), 'the trip goes on to the end of the unloading'); ok(!p.errs.length, 'no page error ' + p.errs.join(' | ')); await p.context().close();

  console.log('— the other kinds of trips');
  for (const [name, o, w] of [['empty return', { tripType: 'TALA_PORT', drop: 'ATI SOUTH HARBOR', notes: 'Return to ATI gate 2' }, 'ATI SOUTH|\\bATI\\b'], ['yard to warehouse', { tripType: 'TALA_WH', drop: 'ZAMORA BODEGA', drop2: 'LIHIM ANNEX' }, ''], ['port to TCSI', { tripType: 'PORT_TALA', pickup: 'MICT' }, '→ *(TALA|TCSI)|Tala \\(storage\\)|PORT_TALA.{0,80}TALA CONTAINER']]) {
    p = await open(); const q = await p.evaluate(o => { const T = getInitialAppData().tala, r = tTrip(Object.assign({ pickup: T, containerNo: 'MSKU1234565' }, o.tripType === 'PORT_TALA' ? { drop: T } : {}, o)); return { id: r.id, drop: r.d.drop, drop2: r.d.drop2 }; }, o);
    await none(p, name + ', assigned', w); let s = await p.evaluate(id => { const r = tStart(id); return [r.drop, r.destHidden, r.tripLabel].join(); }, q.id); ok(/^🔒.*,true,Pick-up/.test(s), name + ' started: ' + s); await none(p, name + ', started', w);
    await p.evaluate(() => taps(S.AT_PICKUP)); await none(p, name + ', at the pick-up', w); const z = await p.evaluate(() => { const r = taps(S.CONTAINER_OUT, 'MSKU1234565'); return [r.drop, r.drop2, !!r.destHidden].join(); }); ok(z === [q.drop, q.drop2, false].join(), name + ', container on the truck: ' + z); await p.context().close(); }

  console.log('— the CY checker loads the empty');
  p = await open(); const ck = await p.evaluate(() => { const r = CY_HEADERS.map(() => ''), w = { 'CY ID': 'CYX1', 'CONTAINER NO.': 'ASGU1220044', 'SIZE': '40', 'STATUS': 'IN', 'IN AT': new Date(Date.now() - 86400000), 'LOAD': 'EMPTY' }; for (const k in w) r[CYC[k]] = w[k]; ownSheet_(CY_SHEET, CY_HEADERS).appendRow(r);
    tab_('USERNAME').appendRow(['chk171', 'test-pass-9', 'Checker', '', 'owner@example.com', 'Carla Checker', '', '']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
    tTrip({ work: 'HUSTLING', tripType: 'TALA_PORT', pickup: TALA_YARD_NAME, drop: 'MICT', containerNo: 'ASGU1220044' }); const o = { before: leaks('MICT') };
    boardYardLift(officeLogin('chk171', 'test-pass-9').token, { kind: 'OUT', dash: true, id: 'CYX1', plate: PL, load: 'EMPTY' }); const g = getLatestStatus(tok(), PL); o.after = [g.status, g.drop, !!g.destHidden].join(); return o; });
  ok(!ck.before.length && ck.after === 'Container Out,MICT,false', 'hidden before the lift on, shown after it: ' + JSON.stringify(ck)); await p.context().close();

  console.log('— a double transaction');
  p = await open(); await login(p); const db = await p.evaluate(() => { const r = boardCreateDispatch(adm(), { driver: J, plate: PL, work: 'HUSTLING', tripType: 'TALA_PORT', pickup: getInitialAppData().tala, drop: 'MICT', containerNo: 'MSKU1234565', size: '40', notes: 'MICT bago 3 PM', double: { port: 'MICT', containerNo: 'TCLU9004113', size: '40' } }); return { id: r.id, pick: r.pickId }; });
  await none(p, 'double, assigned', 'MICT'); await re(p); await pop(p); await p.waitForSelector('#dispatchCard .item.dbl'); t = flat(await p.innerText('#dispatchCard')); ok(!/MICT/.test(t) && /TCLU9004113/.test(t), 'the double card: ' + t); await shot(p, 'd525-double');
  await p.evaluate(id => tStart(id), db.id); await re(p); await none(p, 'double, started', 'MICT'); ok(!/MICT/.test(await page(p)), 'nor the screen'); await p.evaluate(() => taps(S.CONTAINER_OUT, 'MSKU1234565')); await re(p);
  t = flat(await p.innerText('#curTrip')); ok(/MICT/.test(t), 'the empty on the truck: ' + t); await p.evaluate(() => taps(S.DROPPED)); await re(p); await p.waitForSelector('#adGo'); t = flat(await p.innerText('#dispatchCard')); ok(/MICT/.test(t) && /🔒/.test(t), 'part 2: the port shows, its destination not yet: ' + t); ok(!p.errs.length, 'no page error ' + p.errs.join(' | ')); await p.context().close();

  console.log('— no signal at the gate');
  p = await open(); await login(p); await p.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => !window.__offline, configurable: true }); window.J2 = tTrip({ tripType: 'PORT_WH', pickup: 'MICT', drop: 'ZAMORA BODEGA', containerNo: 'MSKU1234565' }).id; }); await re(p); await pop(p); await p.evaluate(() => { tStart(J2); taps(S.AT_PICKUP); CONTAINER_PHOTO_REQUIRED = false; }); await re(p);
  await p.evaluate(() => { window.__offline = true; sendStatus(S.CONTAINER_OUT, { containerNo: 'MSKU1234565', size: '40' }); }); await p.waitForFunction(() => app.st.status === S.CONTAINER_OUT && outbox().length === 1); t = await page(p); ok(!/zamora/i.test(t) && /Lalabas kapag may signal na/.test(t), 'Container Out waits on the phone: the place comes with the signal'); await shot(p, 'd526-no-signal');
  await p.evaluate(() => { window.__offline = false; flush(); }); await p.waitForFunction(() => !outbox().length); await re(p); ok(/ZAMORA BODEGA/.test(await page(p)), 'with the signal: the destination shows'); await p.context().close();

  console.log('— budgets: what is held, and the answers');
  p = await open(); let r = await p.evaluate(() => { const o = {}, mk = no => tTrip({ tripType: 'PORT_WH', pickup: 'MICT', drop: 'ZAMORA BODEGA', containerNo: no, budget: 2500 }).id, t = tok(), w = () => { const g = getMyBudgets(t); return g.waiting.map(x => x.id + '=' + x.amount); };
    budgetStartMs_(); const id = mk('MSKU1234565'); const rid = early(id, 1000); o.held = w().length;
    try { confirmBudget(t, rid, 1000); o.early = 'SAVED'; } catch (e) { o.early = e.message; } try { confirmBudget(t, 'RIDER:' + id, 2500); o.noMark = 'SAVED'; } catch (e) { o.noMark = e.message; }
    tStart(id); o.wait = getInbox(t, PL).riderWait; o.trip = tRow(id).tripId; taps(S.AT_PICKUP); o.late = getInbox(t, PL).budgetNo; tRider(id, 2500); o.shown = w(); o.want = 'RIDER:' + id + '=2500';
    try { confirmBudget(t, 'RIDER:' + id, 2000); o.why = 'SAVED'; } catch (e) { o.why = e.message; } confirmBudget(t, 'RIDER:' + id, 2000, 'kulang ng 500'); o.said = tRow(id).budgetSaid; o.got = disb(); o.after = w().length; o.again = confirmBudget(t, 'RIDER:' + id, 2000).duplicate;
    o.bell = tab_(ACT_SHEET).rows.map(x => x[4]).filter(x => /from the rider/.test(x)).slice(-1)[0]; return o; });
  ok(r.held === 0 && !/SAVED/.test(r.early) && /rider/.test(r.noMark), 'a budget released for the import before the rider marks is held: ' + r.early + ' | ' + r.noMark); ok(r.wait.join() === r.trip && r.late.length === 1, 'the app knows that the rider brings it; at the port the driver can report that none came ' + JSON.stringify(r.late));
  ok(r.shown.join() === r.want, 'one line with the whole amount: ' + r.shown.join()); ok(r.said === 'YES' && r.got === '1000/1000 1500/1000' && r.after === 0 && r.again === true, 'less than marked: counted right and once: ' + r.got + ' (without a reason: ' + r.why + ')'); ok(/2,000.*2,500.*500\.00 less/.test(r.bell), 'the office reads: ' + r.bell); await p.context().close();
  p = await open(); r = await p.evaluate(() => { const o = {}, t = tok(), id = tTrip({ tripType: 'PORT_TALA', pickup: 'MICT', drop: getInitialAppData().tala, containerNo: 'MSKU1234565', budget: 2500 }).id; tStart(id); tRider(id, 2500); budgetNotReceived(t, { disbId: 'RIDER:' + id, plate: PL }); o.said = tRow(id).budgetSaid; o.left = (getMyBudgets(t).waiting || []).length; o.paid = disbRows_().length; o.flag = flagRows_().filter(f => f.kind === 'BUDGET').length; return o; });
  ok(r.said === 'NO' && !r.left && !r.paid && r.flag === 1, '"Wala akong natatanggap": marked, a flag for the office, no money counted ' + JSON.stringify(r)); await p.context().close();
  p = await open(); r = await p.evaluate(() => { const o = {}, t = tok(), id = tTrip({ tripType: 'TALA_WH', pickup: getInitialAppData().tala, drop: 'ZAMORA BODEGA', containerNo: 'MSKU1234565', budget: 900 }).id, x = getInbox(t, PL).dispatch[0]; return { ask: !!(x.budget && x.budget.amount > 0), rider: !!x.riderBudget }; }); ok(r.ask && !r.rider, 'a trip that is no import: asked at the start as before ' + JSON.stringify(r)); await p.context().close();

  console.log('— the switches off');
  p = await open(() => { DEST_HIDDEN = false; RIDER_BUDGET_FIRST = false; }); r = await p.evaluate(() => { const t = tok(); tTrip({ tripType: 'PORT_WH', pickup: 'MICT', drop: 'ZAMORA BODEGA', containerNo: 'MSKU1234565', budget: 2500 }); const x = getInbox(t, PL).dispatch[0]; return [x.drop, !!x.destHidden, x.budget && x.budget.amount, !!x.riderBudget].join(); }); ok(r === 'ZAMORA BODEGA,false,2500,false', 'as before: ' + r); await p.context().close();

  console.log('— the rider on the board page');
  const c = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Manila', isMobile: true, hasTouch: true }); await c.addInitScript(l => { window.__queue = window.__budget = window.__budgetAsk = true; l.forEach(n => { window['__step' + n] = true; }); }, STEPS);
  const s = await c.newPage(), errs = []; s.on('pageerror', x => errs.push(x.message)); await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort()); await s.goto('file://' + path.resolve('boardtest.html') + '?page=rider'); await s.waitForSelector('#loginView:not([hidden])'); await s.evaluate(setup);
  await s.evaluate(() => { const id = tTrip({ tripType: 'PORT_WH', pickup: 'MICT', drop: 'ZAMORA BODEGA', containerNo: 'MSKU1234565', budget: 2500 }).id; tStart(id); tRider(id, 2500); confirmBudget(tok(), 'RIDER:' + id, 2500); });
  await s.fill('#liUser', 'rider1'); await s.fill('#liPw', 'test-pass-7'); await s.click('#liBtn'); await s.waitForSelector('.rd-said', { timeout: 6000 }).catch(async () => { await s.screenshot({ path: '/tmp/x.png' }); console.log(JSON.stringify(errs)); }); ok(/The driver confirmed the budget/.test(await s.innerText('.rd-said')), 'the card of the rider: ' + await s.innerText('.rd-said')); await s.screenshot({ path: 'shots/d527-rider.png' }); ok(!errs.length, 'no page error ' + errs.join());
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 8).join('\n')); process.exit(1); });
