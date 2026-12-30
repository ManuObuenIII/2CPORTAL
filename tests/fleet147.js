// Update 147 (December 31): Fleet: WAITING FOR INSTRUCTION after Container Dropped, and the town or city and province of each truck.
// Run: python3 build.py && node fleet147.js   (pictures shots/b490 to b492)
const { chromium, devices } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const STEPS = ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122','123','124','127','139','140','141','146','147'];
const seed = () => { setupPortal(); UPDATE_POPUP = false; __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false;
  const m = master_(), L = ownSheet_(LIVE_SHEET, LIVE_HEADERS), st = ownSheet_(STATUS_SHEET, STATUS_HEADERS), NOW = Date.now();
  // every driver ended a trip; MARIO's GPS is two hours old; PEDRO is at the port, on a trip
  [['JUAN DELA CRUZ', S.DROPPED, 14.7566, 121.0450, 5], ['MARIO REYES', S.DROPPED, 14.8527, 120.8160, 120], ['PEDRO SANTOS', S.AT_PICKUP, 14.5995, 120.9500, 1]].forEach(([n, s, la, lo, ago], i) => {
    const plate = plateFor_(n, m), l = LIVE_HEADERS.map(() => ''); l[0] = plate; l[1] = n; l[2] = s; l[3] = 'BARE'; l[4] = 'ASGU147001' + i; l[5] = 'MICT'; l[6] = la; l[7] = lo; l[8] = new Date(NOW - ago * 60000); l[9] = new Date(NOW - 600000); L.appendRow(l);
    const r = STATUS_HEADERS.map(() => ''), set = (k, v) => { r[SC[k]] = v; }; set('TIMESTAMP', new Date(NOW - 600000)); set('PLATE', plate); set('DRIVER', n); set('STATUS', s); set('TRIP ID', 'T-147-' + i); set('TRIP TYPE', 'EMPTY_RETURN'); set('PICKUP', 'TALA'); set('DROP / CONSIGNEE', 'MICT'); set('CONTAINER NO.', 'ASGU147001' + i); st.appendRow(r); });
  window.asked = []; window.refuse = false;
  const c = (n, t) => ({ long_name: n, types: [t, 'political'] });
  Maps.newGeocoder = () => { const g = { setRegion: () => g, setLanguage: () => g, reverseGeocode: (la, lo) => { asked.push([la, lo]); if (refuse) throw new Error('Service invoked too many times for one day: geocode.');
    return { status: 'OK', results: [{ address_components: [c('QXGV+2X', 'plus_code')] }, { address_components: la > 14.8 ? [c('Malolos', 'locality'), c('Bulacan', 'administrative_area_level_2'), c('Central Luzon', 'administrative_area_level_1')]
      : la > 14.7 ? [c('Caloocan', 'locality'), c('Northern Manila District', 'administrative_area_level_2'), c('Metro Manila', 'administrative_area_level_1')] : [c('Manila', 'locality'), c('Metro Manila', 'administrative_area_level_1')] }] }; } }; return g; }; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async opt => { const c = await b.newContext(Object.assign({ reducedMotion:'reduce', timezoneId:'Asia/Manila' }, opt));
    await c.addInitScript(S => { window.__queue = true; S.forEach(n => { window['__step' + n] = true; }); }, STEPS);
    const s = await c.newPage(); s.setDefaultTimeout(8000); s.on('pageerror', x => errs.push('PAGEERR ' + x.message)); s.on('console', x => { if (/SERVER ERR/.test(x.text())) errs.push(x.text()); });
    await s.route(/googleapis|gstatic|openstreetmap|unpkg|cdnjs/, r => r.abort()); await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])'); await s.evaluate(seed);
    await s.fill('#liUser', 'dispatch'); await s.fill('#liPw', 'test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(() => Object.keys(FPL.places).length === 3); return s; };
  let s = await open({ deviceScaleFactor:2, viewport:{ width:1540, height:900 } });
  const plate = n => s.evaluate(n => plateFor_(n, master_()), n), J = await plate('JUAN DELA CRUZ'), M = await plate('MARIO REYES'), P = await plate('PEDRO SANTOS');
  const row = p => s.innerText('#liveTable tr[data-p="' + p + '"]').then(t => t.replace(/\s+/g, ' ')), shot = f => s.screenshot({ path: 'shots/' + f + '.png' });
  let j = await row(J), m = await row(M), p = await row(P);
  ok(/Container Dropped (NO TRIP REPORT )?WAITING FOR INSTRUCTION/.test(j) && /WAITING FOR INSTRUCTION/.test(m), 'dropped, no next trip: waiting for instruction: ' + j); ok(!/WAITING FOR INSTRUCTION/.test(p), 'a truck on a trip does not: ' + p);
  ok(/Caloocan, Metro Manila/.test(j) && !/District|GPS/.test(j), 'Metro Manila in place of its district, no age for a fresh GPS'); ok(/Malolos, Bulacan GPS 2h 0m ago/.test(m), 'town and province, and the age of an old GPS: ' + m); ok(/Manila, Metro Manila/.test(p), 'Manila');
  await shot('b490-table'); ok(await s.evaluate(() => flPlace({ plate: 'X', lat: null }, 0).includes('No GPS')), 'a truck without GPS says so');
  ok(await s.evaluate(() => asked.length === 3 && ownSheet_(GP_SHEET, GP_HEADERS).getLastRow() === 4), 'one question for each square, kept in the tab');
  await s.evaluate(async () => { FPL.sig = ''; await flPlacesLoad(); }); ok(await s.evaluate(() => asked.length) === 3, 'asked again: nothing is asked of Google');
  await s.fill('#flSearch', 'waiting for instruction'); ok((await s.$$eval('#liveTable tr[data-p]', l => l.length)) === 2, 'search finds the two waiting'); await s.fill('#flSearch', 'bulacan'); ok((await s.$$eval('#liveTable tr[data-p]', l => l.length)) === 1, 'and a place'); await s.fill('#flSearch', '');
  // a next trip is given
  await s.evaluate(([n, p]) => { dispatchCreate_('x', { driver: n, plate: p, work: 'BYAHERO', tripType: 'PORT_WH', pickup: PORTS[0], drop: 'SAMPLE WAREHOUSE', containerNo: 'ASGU1470099', size: '40' }, null); }, ['JUAN DELA CRUZ', J]); await s.evaluate(() => load(false));
  j = await row(J); ok(!/WAITING FOR INSTRUCTION/.test(j) && /ASGU1470099/.test(j), 'given a next trip: no longer waiting: ' + j); ok(/WAITING FOR INSTRUCTION/.test(await row(M)), 'the other one still is');
  await s.click('#flView [data-v=cards]'); const cd = (await s.innerText('.fcard[data-p="' + M + '"]')).replace(/\s+/g, ' '); ok(/WAITING FOR INSTRUCTION/.test(cd) && /Malolos, Bulacan/.test(cd) && /Waiting for instruction/.test(cd), 'on the card: ' + cd); await shot('b491-cards');
  // Google refuses
  const rf = await s.evaluate(() => { refuse = true; const sh = tab_(LIVE_SHEET); sh.getRange(2, 7).setValue(15.5); const a = boardFleetPlaces(B.token), n = asked.length; boardFleetPlaces(B.token); return { n: Object.keys(a.places).length, more: a.more, again: asked.length - n }; });
  ok(rf.n === 2 && !rf.more && rf.again === 0, 'Google refuses: the known places stay, no new question for half an hour: ' + JSON.stringify(rf));
  ok(await s.evaluate(() => { try { boardFleetPlaces('no'); return false; } catch (e) { return /log in/i.test(e.message); } }), 'not without a log-in'); await s.context().close();
  s = await open(devices['iPhone 13']); ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'a phone: no sideways scroll'); await shot('b492-phone');
  ok(errs.length === 0, 'no page error: ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 12).join('\n')); process.exit(1); });
