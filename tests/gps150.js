// Update 150 (December 31): the ETA to the port starts at the last GPS of the truck, on Fleet and on Assign trips.
// Run: python3 build.py && node gps150.js   (pictures shots/b500 to b503). The clock stands at December 31, 2026, 9:00 AM in Manila.
const { chromium, devices } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const STEPS = ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122','123','124','127','139','140','141','146','147','150'];
// o: { JUAN: [status, minutes since the status, lat, lon, minutes since the GPS, trip type, pickup, drop] … }
const seed = o => { setupPortal(); UPDATE_POPUP = false; __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false;
  const m = master_(), L = ownSheet_(LIVE_SHEET, LIVE_HEADERS), st = ownSheet_(STATUS_SHEET, STATUS_HEADERS), NOW = Date.now();
  Object.keys(o).forEach((n, i) => { const [s, ago, la, lo, gps, type, pick, drop] = o[n], plate = plateFor_(n, m), at = new Date(NOW - ago * 60000), l = LIVE_HEADERS.map(() => '');
    l[0] = plate; l[1] = n; l[2] = s; l[3] = 'BARE'; l[4] = 'ASGU150001' + i; l[5] = drop; l[6] = la; l[7] = lo; l[8] = gps === '' ? '' : new Date(NOW - gps * 60000); l[9] = at; L.appendRow(l);
    const r = STATUS_HEADERS.map(() => ''), set = (k, v) => { r[SC[k]] = v; }; set('TIMESTAMP', at); set('PLATE', plate); set('DRIVER', n); set('STATUS', s); set('TRIP ID', 'T-150-' + i); set('TRIP TYPE', type); set('PICKUP', pick); set('DROP / CONSIGNEE', drop); set('CONTAINER NO.', 'ASGU150001' + i); st.appendRow(r); });
  const c = (n, t) => ({ long_name: n, types: [t, 'political'] }); window.routes = []; window.names = []; window.refuse = false;
  Maps.newGeocoder = () => { const g = { setRegion: () => g, setLanguage: () => g, reverseGeocode: (la, lo) => { names.push(1); return { status: 'OK', results: [{ address_components: la > 14.8 ? [c('Malolos', 'locality'), c('Bulacan', 'administrative_area_level_2')] : la > 14.7 ? [c('Caloocan', 'locality'), c('Metro Manila', 'administrative_area_level_1')] : [c('Manila', 'locality'), c('Metro Manila', 'administrative_area_level_1')] }] }; } }; return g; };
  const old = Maps.newDirectionFinder; Maps.newDirectionFinder = () => { let from = ''; const g = { setOrigin: x => { from = x; return g; }, setDestination: () => g, setRegion: () => g, setMode: () => g, getDirections: () => { if (refuse) throw new Error('Service invoked too many times for one day: route.'); routes.push(from);
    return { status: 'OK', routes: [{ legs: [{ duration: { value: (Number(from.split(',')[0]) > 14.8 ? 60 : 30) * 60 } }] }] }; } }; return g; }; };      // a car: Malolos 60 minutes, Caloocan 30 → a truck 90 and 45
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (o, opt) => { const c = await b.newContext(Object.assign({ reducedMotion:'reduce', timezoneId:'Asia/Manila' }, opt || { deviceScaleFactor:2, viewport:{ width:1540, height:900 } })); await c.clock.install({ time: new Date('2026-12-31T09:00:00+08:00') });
    await c.addInitScript(S => { window.__queue = true; S.forEach(n => { window['__step' + n] = true; }); }, STEPS);
    const s = await c.newPage(); s.setDefaultTimeout(8000); s.on('pageerror', x => errs.push('PAGEERR ' + x.message)); s.on('console', x => { if (/SERVER ERR/.test(x.text())) errs.push(x.text()); });
    await s.route(/googleapis|gstatic|openstreetmap|unpkg|cdnjs/, r => r.abort()); await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])'); await s.evaluate(seed, o);
    await s.fill('#liUser', 'dispatch'); await s.fill('#liPw', 'test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); return s; };
  const J = 'JUAN DELA CRUZ', M = 'MARIO REYES', P = 'PEDRO SANTOS', YARD = 'TALA CONTAINER YARD', MICT = 'MICT (Manila International Container Terminal)';
  const kit = s => ({ row: async n => (await s.innerText('#liveTable tr[data-p="' + await s.evaluate(n => plateFor_(n, master_()), n) + '"]')).replace(/\s+/g, ' '), known: async (r, g) => { for (let i = 0; i < 20; i++) { if (await s.evaluate(([r, g]) => Object.keys(FPL.port).length >= r && Object.keys(FPL.places).length >= g && !FPL.busy, [r, g])) return; await s.clock.runFor(1600); await s.waitForTimeout(30); } throw new Error('no answers ' + JSON.stringify(await s.evaluate(() => FPL))); } });

  console.log('— free trucks');
  let s = await open({ [J]: ['Container Dropped', 60, 14.7566, 121.0450, 5, 'EMPTY_RETURN', YARD, MICT], [M]: ['Container Dropped', 300, 14.8527, 120.8160, 180, 'EMPTY_RETURN', YARD, MICT], [P]: ['Container Dropped', 60, 14.6000, 120.9600, 2, 'EMPTY_RETURN', YARD, MICT] }), { row, known } = kit(s);
  await known(3, 3); let j = await row(J), m = await row(M), p = await row(P);
  ok(/Can be at the port about 9:45 AM from GPS, Caloocan, Metro Manila(?! \()/.test(j), 'Caloocan: 30 minutes by car, 45 for a truck, from now: ' + j);
  ok(/Can be at the port about 10:30 AM from GPS, Malolos, Bulacan \(3h 0m ago\)/.test(m), 'an old GPS says its age: ' + m); ok(/Can be at the port now from/.test(p), 'inside the port: now, and Google is not asked: ' + p);
  ok(await s.evaluate(() => routes.length === 2 && names.length === 3 && ownSheet_(GR_SHEET, GR_HEADERS).getLastRow() === 4), 'one question for each square, kept in the tab'); await s.screenshot({ path:'shots/b500-free.png' });
  await s.evaluate(async () => { FPL.sig = ''; await flPlacesLoad(); }); ok(await s.evaluate(() => routes.length + names.length) === 5, 'again: nothing is asked');
  const as = await s.evaluate(n => { const d = asgDrivers().find(d => d.name === n), at = d.cur && asgStep(d.cur, { a: PORTS[0], b: 'TALA CONTAINER YARD', I: true, timed: false, ms: 0 }).at; return { k: d.cur && d.cur.e.k, min: at == null ? null : (at - tvNow()) / 60000, why: d.why }; }, J); ok(as.k === 'G' && as.min === 45, 'Assign trips counts from the same GPS: ' + JSON.stringify(as));
  await s.evaluate(() => go('assign')); await s.evaluate(() => go('live')); await s.context().close();

  console.log('— trucks on the way');
  s = await open({ [J]: ['On The Way Pickup', 30, 14.7566, 121.0450, 10, 'PORT_TALA', MICT, YARD], [M]: ['On The Way Drop', 40, 14.8527, 120.8160, 10, 'EMPTY_RETURN', YARD, MICT], [P]: ['At Pickup', 20, 14.6000, 120.9600, 2, 'PORT_TALA', MICT, YARD] }); ({ row, known } = kit(s));
  await known(3, 3); j = await row(J); m = await row(M); p = await row(P);
  ok(/MICT ETA 9:35 AM from GPS, Caloocan/.test(j), 'to pick up at the port: 45 minutes from the GPS of 8:50 AM, under Pick-up: ' + j); ok(/MICT ETA 10:20 AM from GPS, Malolos/.test(m), 'an empty on the way to the port: 90 minutes from 8:50 AM: ' + m); ok(!/ETA [^E]*from GPS/.test(p), 'at the pick-up already: no ETA to the port: ' + p); await s.screenshot({ path:'shots/b501-on-the-way.png' }); await s.context().close();

  console.log('— no usable GPS');
  s = await open({ [J]: ['Container Dropped', 60, '', '', '', 'EMPTY_RETURN', YARD, MICT], [M]: ['Container Dropped', 30, 14.8527, 120.8160, 200, 'EMPTY_RETURN', YARD, YARD], [P]: ['Container Dropped', 60, 14.7566, 121.0450, 5, 'EMPTY_RETURN', YARD, YARD] }); ({ row, known } = kit(s)); await known(2, 2);
  j = await row(J); m = await row(M); ok(/Can be at the port now from MICT/.test(j), 'no GPS: where the last trip ended, as before: ' + j); ok(/Can be at the port about [\d:]+ [AP]M from TCSI/.test(m), 'a GPS from before the last status is not used: ' + m); ok(/from GPS, Caloocan/.test(await row(P)), 'the third has one');
  await s.context().close(); console.log('— older than 24 hours (update 152)');
  s = await open({ [J]: ['Container Dropped', 3000, 14.7566, 121.0450, 23 * 60, 'EMPTY_RETURN', YARD, YARD], [M]: ['Container Dropped', 3000, 14.8527, 120.8160, 25 * 60, 'EMPTY_RETURN', YARD, YARD], [P]: ['On The Way Pickup', 1800, 14.8527, 120.8160, 25 * 60, 'PORT_TALA', MICT, YARD] }); ({ row, known } = kit(s)); await known(1, 3); j = await row(J); m = await row(M); p = await row(P);
  ok(/about 9:45 AM from GPS, Caloocan, Metro Manila \(23h/.test(j), '23 hours old: used, with its age: ' + j); ok(/port about [\d:]+ [AP]M from TCSI/.test(m) && !/from GPS/.test(m) && /Malolos, Bulacan GPS/.test(m), '25 hours old: the Masterlist, the town stays under Location: ' + m); ok(!/from GPS/.test(p), 'also for a truck on the way: ' + p);
  ok(await s.evaluate(() => routes.length) === 1, 'Google is not asked for the way of the old ones');
  ok(await s.evaluate(() => { const x = B.data.live.find(x => x.driver === 'JUAN DELA CRUZ'), was = x.locMs, a = !!flGps(x); x.locMs = tvNow() - 25 * 3600000; const b = flGps(x); x.locMs = was; return a && b === null; }), 'on an open page a GPS that passes 24 hours stops counting'); await s.screenshot({ path:'shots/b503-older-than-24h.png' }); await s.context().close();
  s = await open({ [P]: ['Container Dropped', 60, 14.7566, 121.0450, 5, 'EMPTY_RETURN', YARD, YARD], [J]: ['Container Dropped', 60, 14.6000, 120.9600, 5, 'EMPTY_RETURN', YARD, YARD], [M]: ['Container Dropped', 60, 14.8527, 120.8160, 5, 'EMPTY_RETURN', YARD, YARD] }); await kit(s).known(3, 3);
  const r = await s.evaluate(() => { refuse = true; const sh = tab_(LIVE_SHEET); sh.getRange(2, 7).setValue(15.2); const a = boardFleetPlaces(B.token); return { n: Object.keys(a.port).length, more: a.more, log: readProblem() }; function readProblem() { return tab_(PROBLEM_SHEET).getLastRow() > 1; } }); ok(r.n === 2 && !r.more && r.log, 'Google refuses: what is known stays, and it is written in the problem log: ' + JSON.stringify(r)); await s.context().close();
  s = await open({ [J]: ['On The Way Pickup', 30, 14.7566, 121.0450, 10, 'PORT_TALA', MICT, YARD] }, devices['iPhone 13']); await kit(s).known(1, 1); const cd = (await s.innerText('.fcard')).replace(/\s+/g, ' '); ok(/at MICT ETA 9:35 AM from GPS/.test(cd), 'on the card of a phone: ' + cd); ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways scroll'); await s.screenshot({ path:'shots/b502-phone.png' });
  ok(errs.length === 0, 'no page error: ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 12).join('\n')); process.exit(1); });
