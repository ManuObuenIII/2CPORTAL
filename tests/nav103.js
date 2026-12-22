// Update 103 (December 22): the driver's navigation follows the trailer route the 2C Truck Rate Calculator saved with the client's proposal.
// The map library is a stand-in that records what is drawn (no tiles are needed); the car router is answered by the test.
// Run: python3 build.py && node nav103.js   (pictures shots/d170 to d173)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const STEPS = ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','95','96','102','103'];
const fakeLeaflet = () => {
  const made = { lines: [] };
  const layer = (kind, pts, o) => { const l = { kind, pts, o, addTo(m) { m._layers.push(l); l.on = true; return l; }, setLatLngs(p) { l.pts = p; return l; }, setLatLng(p) { l.pts = p; return l; }, setIcon() { return l; } };
    if (kind === 'line') made.lines.push(l); return l; };
  window.L = { _made: made,
    map() { const m = { _layers: [], _z: 15, setView(c, z) { if (z) m._z = z; return m; }, fitBounds() { return m; }, getZoom() { return m._z; }, on() { return m; }, invalidateSize() {},
      removeLayer(l) { m._layers = m._layers.filter(x => x !== l); l.on = false; }, remove() {} }; return m; },
    tileLayer() { return layer('tile'); }, marker(p, o) { return layer('marker', p, o); }, divIcon(o) { return o; }, polyline(p, o) { return layer('line', p, o); }, latLngBounds(p) { return p; } };
};
// Server side, inside the test page: a client of the calculator with a saved route (north from the port, then a right turn east), its pin, and a place that is no client
const seed = () => {
  const enc = pts => { let o = '', pl = 0, pg = 0; const one = v => { v = v < 0 ? ~(v << 1) : (v << 1); let t = ''; while (v >= 0x20) { t += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; } return t + String.fromCharCode(v + 63); };
    pts.forEach(p => { const la = Math.round(p[0] * 1e5), lo = Math.round(p[1] * 1e5); o += one(la - pl) + one(lo - pg); pl = la; pg = lo; }); return o; };
  const line = []; for (let i = 0; i <= 20; i++) line.push([14.60 + i * 0.0005, 120.97]); for (let i = 1; i <= 20; i++) line.push([14.61, 120.97 + i * 0.0005]);
  const r = new Array(53).fill(''); r[35] = '2C-NAV1'; r[40] = 'Route Client Alpha'; r[42] = 'CL-NAV'; r[43] = 'AD-NAV'; r[48] = 'Sent';
  r[36] = JSON.stringify({ proposalId: '2C-NAV1', proposalDate: '2026-12-22', destination: 'Warehouse, Tondo', routeVia: 'Manila near the port: Delpan Bridge (L01-MANILA-PORT)', distance: 2.3,
    routeMap: { polyline: enc(line), start: { lat: 14.6, lng: 120.97 }, end: { lat: 14.61, lng: 120.98 } } });
  __BOOKS['CALCNAV'] = new __SS([new __Sheet('Brokers', [['Broker ID', 'Brokerage'], ['BRK-N', 'Nav Broker']]),
    new __Sheet('Clients', [['Client ID', 'Broker ID', 'Client', 'Contact Number', 'Type', 'Condition', 'Movement', 'Route', 'Client Code'], ['CL-NAV', 'BRK-N', 'Route Client Alpha', '', '', '', '', '', 'RCA']]),
    new __Sheet('Client Addresses', [['Address ID', 'Client ID', 'Province', 'City/Municipality', 'Barangay', 'Lot # / Street / Landmark', 'Full Address', 'City PSGC Code']])]);
  __BOOKS['PROPNAV'] = new __SS([new __Sheet('Rate', [r])]);
  CALC_ON = true; __props.CALC_SHEET_ID = 'CALCNAV'; __props.PROPOSALS_SHEET_ID = 'PROPNAV'; propsStale_(); calcMemo_ = null;
  const D = ownSheet_(DEST_SHEET, DEST_HEADERS);
  D.appendRow(['ROUTE CLIENT ALPHA', 'https://www.google.com/maps/place/Alpha/@14.6101,120.9802,17z/data=!3d14.6101!4d120.9802', 'Gate 2']);
  D.appendRow(['MARS TRADING', 'https://www.google.com/maps/place/Mars/@14.62,120.99,17z/data=!3d14.62!4d120.99', '']);
  Object.keys(__cache).forEach(k => { if (/^2c_dmap_|places|^2c_calc|^2c_troute_/.test(k)) delete __cache[k]; });
  refreshMasterData();
};
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const c = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, timezoneId: 'Asia/Manila',
    geolocation: { latitude: 14.6, longitude: 120.97 }, permissions: ['geolocation'] });
  await c.addInitScript((l) => { window.__queue = true; l.forEach(n => { window['__step' + n] = true; }); }, STEPS);
  await c.addInitScript(fakeLeaflet);
  let osrm = 0, osrmEdsa = true;
  await c.route(/router\.project-osrm\.org/, r => { osrm++; r.fulfill({ contentType: 'application/json', body: JSON.stringify({ code: 'Ok', routes: [{ distance: 3000, duration: 400,
    geometry: { coordinates: [[120.97, 14.6], [121.0, 14.6], [120.99, 14.62]] },
    legs: [{ steps: [{ maneuver: { type: 'depart', location: [120.97, 14.6] }, name: 'Bonifacio Drive' }, { maneuver: { type: 'turn', modifier: 'left', location: [121.0, 14.6] }, name: osrmEdsa ? 'Epifanio de los Santos Avenue' : 'C-3 Road', ref: osrmEdsa ? 'EDSA' : '' },
      { maneuver: { type: 'arrive', location: [120.99, 14.62] }, name: '' }] }] }] }) }); });
  await c.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort());
  const d = await c.newPage();
  d.on('pageerror', x => errs.push('PAGEERR ' + x.message)); d.on('console', x => { if (/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await d.goto('file://' + path.resolve('test.html')); await d.waitForSelector('#loginView:not([hidden])');
  await d.evaluate(() => { setupPortal(); }); await d.evaluate(seed);
  await d.fill('#liId', '2c-0001'); await d.fill('#liPw', '000000'); await d.click('#liBtn'); await d.waitForSelector('#pwNew'); await d.fill('#pwNew', 'secret1'); await d.fill('#pwNew2', 'secret1'); await d.click('#pwGo');
  await d.waitForFunction(() => app.init && app.st && !document.querySelector('#sheetRoot .sheet')); await d.waitForTimeout(400);
  ok(await d.evaluate(() => app.init.truckRoute === true), 'the app is told the navigation follows the truck route');

  console.log('— a client of the calculator: the saved truck route');
  await d.evaluate(() => placeMapGet('ROUTE CLIENT ALPHA').then(m => navOpen(m)));
  await d.waitForFunction(() => NAV && NAV.fixed, null, { timeout: 8000 });
  await d.evaluate(() => navFix(NAV, { lat: 14.6005, lon: 120.97003, acc: 5, spd: 8, hd: 0, at: Date.now() }));
  let st = await d.evaluate(() => ({ kind: $('navKind').textContent, kcls: $('navKind').className, warn: $('navWarn').hidden ? '' : $('navWarn').textContent, road: $('ntRoad').textContent, ic: $('ntIc').textContent,
    dist: $('ntDist').textContent, steps: NAV.route.steps.map(s => s.maneuver.type + ':' + (s.maneuver.modifier || '') + '@' + Math.round(s.at)), green: L._made.lines.filter(l => l.on && l.o.color === '#22c55e').length,
    pts: NAV.route.pts.length, len: Math.round(NAV.route.len), eta: $('navEta').textContent }));
  ok(/Truck route ng 2C/.test(st.kind) && /L01-MANILA-PORT/.test(st.kind) && st.kcls === 'nav-kind', 'the map says it follows the 2C truck route, and which: ' + st.kind);
  ok(st.green === 1 && st.pts === 3 && st.len > 2100 && st.len < 2400, 'the saved line is drawn in green as it is (' + st.pts + ' points, ' + st.len + ' m)');
  ok(st.steps.join() === 'turn:right@1112,arrive:@' + st.len, 'the turn is worked out from the shape of the route (north, then east = right): ' + st.steps.join());
  ok(/Kumanan/.test(st.road) && st.ic === '➡' && /1\.1 km|1\.0 km|1 km/.test(st.dist), 'the turn box: "Kumanan" in about a kilometre: ' + st.ic + ' ' + st.dist + ' ' + st.road);
  ok(/berdeng linya/.test(st.warn) && /walang EDSA/.test(st.warn), 'and says to follow the green line, no EDSA: ' + st.warn);
  ok(osrm === 0, 'the car router is never asked');
  await d.screenshot({ path: 'shots/d170-nav-truck-route.png' });

  await d.evaluate(() => navFix(NAV, { lat: 14.6101, lon: 120.9750, acc: 5, spd: 8, hd: 90, at: Date.now() }));
  st = await d.evaluate(() => ({ road: $('ntRoad').textContent, left: $('navEta').textContent }));
  ok(/Nandiyan na/.test(st.road), 'after the turn, the next is the place itself: ' + st.road + ' · ' + st.left);

  console.log('— off the truck route');
  await d.evaluate(() => { navFix(NAV, { lat: 14.6135, lon: 120.9760, acc: 5, spd: 8, hd: 0, at: Date.now() }); navFix(NAV, { lat: 14.6140, lon: 120.9760, acc: 5, spd: 8, hd: 0, at: Date.now() }); });
  st = await d.evaluate(() => ({ warn: $('navWarn').hidden ? '' : $('navWarn').textContent, bad: $('navWarn').classList.contains('bad'), back: !!(NAV.backLine && NAV.backLine.on) }));
  ok(/Wala kayo sa truck route/.test(st.warn) && st.bad && st.back, 'more than 150 m off: a red "go back to the green line" and a dashed line back: ' + st.warn);
  ok(osrm === 0, 'still no car route: the truck route is not planned again');
  await d.screenshot({ path: 'shots/d171-nav-off-route.png' });
  await d.evaluate(() => navFix(NAV, { lat: 14.6100, lon: 120.9770, acc: 5, spd: 8, hd: 90, at: Date.now() }));
  st = await d.evaluate(() => ({ hidden: $('navWarn').hidden, back: !!(NAV.backLine && NAV.backLine.on) }));
  ok(st.hidden && !st.back, 'back on it: the warning and the dashed line go away');
  await d.evaluate(() => navClose());

  console.log('— a place with no saved route: the car route, marked');
  await d.evaluate(() => placeMapGet('MARS TRADING').then(m => navOpen(m)));
  await d.waitForFunction(() => NAV && NAV.car, null, { timeout: 8000 });
  await d.evaluate(() => navFix(NAV, { lat: 14.6005, lon: 120.97003, acc: 5, spd: 8, hd: 0, at: Date.now() }));
  await d.waitForFunction(() => NAV && NAV.route && !NAV.route.truck, null, { timeout: 8000 });
  st = await d.evaluate(() => ({ kind: $('navKind').textContent, kcls: $('navKind').className, warn: $('navWarn').hidden ? '' : $('navWarn').textContent, bad: $('navWarn').classList.contains('bad') }));
  ok(/Car route lang/.test(st.kind) && /car/.test(st.kcls) && osrm === 1, 'the car router is asked, and the map says it is a car route: ' + st.kind);
  ok(/EDSA/.test(st.warn) && /bawal sa trailer/.test(st.warn) && st.bad, 'a car route over EDSA is said in red: ' + st.warn);
  await d.screenshot({ path: 'shots/d172-nav-car-route-edsa.png' });
  await d.evaluate(() => navClose());

  console.log('— a truck far from the saved route (from Tala): the car route');
  osrmEdsa = false;      // a car route over truck roads: the reason the map gave stays on the bar
  await c.setGeolocation({ latitude: 14.75, longitude: 121.00 });
  await d.evaluate(() => { app.pos = { lat: 14.75, lon: 121.00, acc: 5, at: Date.now() }; delete TRL[placeKey('ROUTE CLIENT ALPHA')]; return placeMapGet('ROUTE CLIENT ALPHA').then(m => navOpen(m)); });
  await d.waitForFunction(() => NAV && NAV.car && TRL[placeKey('ROUTE CLIENT ALPHA')], null, { timeout: 8000 });      // the line came, and the truck is far from it
  st = await d.evaluate(() => ({ fixed: NAV.fixed, kind: $('navKind').textContent, warn: $('navWarn').hidden ? '' : $('navWarn').textContent }));
  ok(!st.fixed && /Car route lang/.test(st.kind) && /Manila Port/.test(st.warn), 'the truck route starts at Manila Port: far from it, the car route, and the map says why: ' + st.warn);
  await d.screenshot({ path: 'shots/d173-nav-far-from-route.png' });
  await d.evaluate(() => navClose());

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails ? '\nNAV 103: ' + fails + ' FAILED' : '\nNAV 103: ALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('  FAIL: ' + e.message); process.exit(1); });
