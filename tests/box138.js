// Update 138 (December 29): after unloading at a warehouse the driver app asks for the photos of every empty container, before the empty return.
// Run: python3 build.py && node box138.js   (pictures shots/d170 to d172, shots/b440 and b441)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const throwsIn = (p, fn, a) => p.evaluate(([f, x]) => { try { (0, eval)('(' + f + ')')(x); return ''; } catch (e) { return e.message; } }, [fn.toString(), a]);
const NO = 'MSKU1234565', SPOTS = ['FLOOR', 'CSC', 'DOOR', 'LEFT', 'RIGHT', 'FRONT'];
// a trip of Juan: unloading at the warehouse. o: two (2x20), drop2/dropNo, status
const seedTrip = o => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); const n = 'JUAN DELA CRUZ', plate = window.PL = plateFor_(n, master_());
  const row = (st, min) => { const r = STATUS_HEADERS.map(() => ''), v = { 'TIMESTAMP': new Date(Date.now() - min * 60000), 'PLATE': plate, 'DRIVER': n, 'STATUS': st, 'TRIP ID': 'T-138', 'TRIP TYPE': 'PORT_WH', 'PICKUP': 'MICT', 'DROP / CONSIGNEE': 'SAMPLE WAREHOUSE',
    'CONTAINER NO.': 'MSKU1234565', 'SIZE': o.two ? '20' : '40', 'SHIPPING LINE': o.line || 'SITC', 'EMPTY RETURN TO': 'SAMPLE CY', 'CONTAINER NO. 2': o.two || '', 'DROP 2': o.drop2 || '', 'DROP NO.': o.dropNo || '' };
    for (const k in v) r[SC[k]] = v[k]; ownSheet_(STATUS_SHEET, STATUS_HEADERS).appendRow(r); };
  row(S.CONTAINER_OUT, 200); row(S.AT_DROP, 90); row(S.UNLOAD_START, 60); if (o.end) row(S.UNLOAD_END, 5); };
(async () => {
  const b = await chromium.launch();
  const jpg = async (pg, text, col) => Buffer.from((await pg.evaluate(([t, c]) => { const q = document.createElement('canvas'); q.width = 1600; q.height = 1200; const x = q.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 1600, 1200); x.fillStyle = '#fff'; x.font = 'bold 150px sans-serif'; x.fillText(t, 120, 640); return q.toDataURL('image/jpeg', .8); }, [text, col])).split(',')[1], 'base64');
  const open = async (o, sw) => {
    const c = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Manila', isMobile: true, hasTouch: true });
    await c.addInitScript(() => { window.__step77 = window.__step84 = window.__step101 = window.__step138 = true; try { localStorage.setItem('2c_prof_snooze', String(Date.now())); } catch (e) {} });
    const p = await c.newPage(); p.setDefaultTimeout(8000); p.errs = []; p.on('pageerror', x => p.errs.push('PAGEERR ' + x.message)); p.on('dialog', d => d.accept());
    await p.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort());
    await p.goto('file://' + path.resolve('test.html')); await p.waitForSelector('#loginView:not([hidden])');
    await p.evaluate(seedTrip, o); if (sw) await p.evaluate(sw);
    await p.fill('#liId', '2c-0001'); await p.fill('#liPw', '000000'); await p.click('#liBtn'); await p.waitForSelector('#pwNew'); await p.fill('#pwNew', 'secret1'); await p.fill('#pwNew2', 'secret1'); await p.click('#pwGo');
    await p.waitForFunction(() => app.st && app.st.tripId === 'T-138' && !document.querySelector('#pwNew')); return p;
  };
  const shoot = async (p, key, buf) => { const [f] = await Promise.all([p.waitForEvent('filechooser'), p.click('.bx-t[data-k="' + key + '"]')]); await f.setFiles({ name: 'x.jpg', mimeType: 'image/jpeg', buffer: buf }); await p.click('#ppUse'); };
  const nTiles = p => p.$$eval('.bx-t.on', l => l.length), btn = p => p.textContent('#bxOpen'), settle = p => p.waitForFunction(() => !BOX.n && !outbox().length && !app.saving);
  const tap = (p, re) => p.click('#nextBtns button:has-text("' + re + '")');

  console.log('— the driver: photos after Unloading End');
  let p = await open({});
  ok(await p.evaluate(() => APP_BUILD >= 138 && PAGE_BUILD === APP_BUILD && APP_CHANGES.some(x => x.v === 138) && EMPTY_PHOTOS_REQUIRED && EMPTY_PHOTOS.length === 6), 'delivered: on, needed, six photos');
  ok(!(await p.$('#bxOpen')), 'while unloading, nothing is asked');
  await tap(p, 'Tapos ang unloading'); await p.fill('#pdBy', 'Rod Santos'); await p.check('#pdNone'); await p.fill('#pdWhy', 'sample test'); await p.click('#pdGo');
  await p.waitForSelector('.bx-t'); ok((await p.$$('.bx-t')).length === 6 && await nTiles(p) === 0, 'the form opens by itself after Unloading End, six photos');
  await p.screenshot({ path: 'shots/d170-empty-photos.png' });
  await settle(p);
  const im = await jpg(p, 'SAMPLE 1', '#1d4ed8');
  await shoot(p, NO + '|FLOOR', im); await shoot(p, NO + '|CSC', im); await settle(p);
  ok(await nTiles(p) === 2 && /2 sa 6/.test(await btn(p)), 'two taken and sent: ' + await btn(p));
  await p.click('#bxOk'); ok(await p.$$eval('.bx-t.need', l => l.length) === 4 && await p.isVisible('#bxBody'), 'Tapos na with four missing: they are marked, the form stays');
  await p.click('#bxNo'); await tap(p, 'Papunta sa empty return'); await p.waitForSelector('.bx-t'); ok(!(await p.$('#erTo')), 'the empty return opens the photos instead');
  ok(/Kunan muna ng litrato.*kulang ng 4/.test(await throwsIn(p, () => recordStatus({ token: app.token, plate: PL, status: S.OTW_EMPTY, emptyReturnTo: 'SAMPLE CY', qid: 'srv1' }))), 'the server refuses it too');
  await p.click('#bxNo'); await p.evaluate(() => sendStatus(S.OTW_EMPTY, { emptyReturnTo: 'SAMPLE CY' })); await p.waitForSelector('.bx-t'); ok(await p.evaluate(() => app.st.status === S.UNLOAD_END), 'also when it comes from the question on leaving');

  console.log('— no signal, a slow portal');
  await p.evaluate(() => { Object.defineProperty(navigator, 'onLine', { get: () => !window.__offline, configurable: true }); window.__offline = true; });
  await shoot(p, NO + '|DOOR', im); await shoot(p, NO + '|LEFT', im);
  ok(await nTiles(p) === 4 && await p.evaluate(() => outbox().filter(i => i.kind === 'box').length === 2), 'no signal: two wait in the line and count as taken');
  await p.evaluate(() => { window.__slowFns = { saveEmptyPhoto: 900 }; window.__offline = false; flush(); });
  await shoot(p, NO + '|RIGHT', im); await settle(p);      // taken while the line is being sent
  ok(await p.evaluate(() => boxRead_(boxRow_(latestOf_(PL)).cell)['MSKU1234565|RIGHT']), 'one taken while the line was being sent is not lost');
  await p.screenshot({ path: 'shots/d171-empty-photos-some.png' });
  await shoot(p, NO + '|FRONT', im); await p.click('#bxOk'); await p.waitForFunction(() => !document.querySelector('#bxBody'));
  await tap(p, 'Papunta sa empty return'); await p.waitForSelector('#erGo'); await p.click('#erGo');      // the last photo is still on its way
  await p.waitForFunction(() => app.st.status === S.OTW_EMPTY && !app.saving && !app.st.queued); ok(await p.evaluate(() => latestOf_(PL).status === S.OTW_EMPTY), 'all six: the empty return waits for the last photo, then goes');
  ok(!(await p.$('#bxOpen')), 'and the button is gone');

  console.log('— what is kept');
  const kept = await p.evaluate(() => { const v = tab_(POD_SHEET).rows.filter(r => r[1] === 'T-138'), h = tab_(POD_SHEET).rows[0]; const m = boxRead_(v[0][19]); return { rows: v.length, head: h[19], keys: Object.keys(m), jpg: Object.values(m).every(u => /^https:/.test(u)), pa: padvRecs_().filter(r => r.containerNo === 'MSKU1234565').map(r => ({ n: r.photos.length, at: !!r.photosAt })), same: JSON.stringify(padvRecs_()[0] && padvRecs_()[0].photos.slice().sort()) === JSON.stringify(Object.values(m).sort()), act: tab_(ACT_SHEET).rows.filter(r => /Photos of the empty/.test(r[4])).length }; });
  ok(kept.rows === 1 && kept.head === 'CONTAINER PHOTOS' && kept.keys.length === 6 && kept.jpg, 'one row on DELIVERY PROOF, six links: ' + kept.keys.join(' '));
  ok(kept.pa.length === 1 && kept.pa[0].n === 6 && !kept.pa[0].at && kept.same, 'the same six on Pre-adviser, Photos complete left to the pre-adviser');
  ok(kept.act === 1, 'one line in the bell');
  const again = await p.evaluate(() => { const ph = { data: 'data:image/jpeg;base64,/9j/4AAQ' }, was = boxPhotos_(latestOf_(PL))['MSKU1234565|DOOR'], q = { token: app.token, plate: PL, tripId: 'T-138', containerNo: 'MSKU1234565', spot: 'DOOR', photo: ph, qid: 'again1' }; saveEmptyPhoto(q); saveEmptyPhoto(q); const now = boxPhotos_(latestOf_(PL)), r = padvRecs_()[0].photos; return { n: Object.keys(now).length, diff: now['MSKU1234565|DOOR'] !== was, pa: r.length, gone: r.indexOf(was) < 0, act: tab_(ACT_SHEET).rows.filter(x => /Photos of the empty/.test(x[4])).length }; });
  ok(again.n === 6 && again.diff && again.pa === 6 && again.gone && again.act === 1, 'a photo taken again replaces the one before, on both, and is told once');
  const bad = x => throwsIn(p, y => saveEmptyPhoto(Object.assign({ token: app.token, plate: PL, tripId: 'T-138', containerNo: 'MSKU1234565', spot: 'DOOR', photo: { data: 'data:image/jpeg;base64,/9j/4AAQ' } }, y)), x);
  ok(/wala na sa byaheng/.test(await bad({ containerNo: 'TGHU0000001' })) && /wala na sa byaheng/.test(await bad({ tripId: 'T-OTHER' })) && /Walang litrato/.test(await bad({ photo: { data: 'data:text/html;base64,AAAA' } })) && /hinihingi/.test(await bad({ spot: 'X' })) && /log|Session|session/i.test(await bad({ token: 'bogus' })), 'refused: another container, another trip, not a picture, an unknown photo, no log-in');
  ok(!p.errs.length, 'no errors ' + p.errs.join(' | ')); await p.context().close();

  console.log('— 2x20, two drops, the switches');
  p = await open({ end: true, two: 'TGHU7654321' }); await p.waitForSelector('#bxOpen'); await p.click('#bxOpen');
  ok((await p.$$('.bx-t')).length === 12 && /0 sa 12/.test(await btn(p)), 'two containers: twelve photos, six each'); await p.screenshot({ path: 'shots/d172-empty-photos-2x20.png' });
  const p2 = await jpg(p, 'SAMPLE 2', '#15803d'); await shoot(p, 'TGHU7654321|FLOOR', p2); await settle(p);
  ok(await p.evaluate(() => { const r = tab_(POD_SHEET).rows.filter(x => x[1] === 'T-138'); return r.length === 1 && /TGHU7654321 FLOOR/.test(r[0][19]); }), 'no row of the delivery yet: one is made'); await p.context().close();
  p = await open({ end: true, drop2: 'SECOND WAREHOUSE', dropNo: 1 }); ok(!(await p.$('#bxOpen')) && await p.evaluate(() => boxAll(app.st).length === 0), 'after the first of two drops it still carries cargo: not asked'); await p.context().close();
  p = await open({ end: true, drop2: 'SECOND WAREHOUSE', dropNo: 2 }); ok(/0 sa 6/.test(await btn(p)), 'after the second drop: asked'); await p.context().close();
  p = await open({ end: true }, () => { EMPTY_PHOTOS_REQUIRED = false; }); ok(!!(await p.$('#bxOpen')), 'EMPTY_PHOTOS_REQUIRED = false: still asked'); await tap(p, 'Papunta sa empty return'); await p.click('#erGo'); await p.waitForFunction(() => app.st.status === S.OTW_EMPTY && !app.saving); ok(true, 'and the trip can go on'); await p.context().close();
  p = await open({ end: true }, () => { EMPTY_PHOTOS_ON = false; }); ok(!(await p.$('#bxOpen')), 'EMPTY_PHOTOS_ON = false: as before'); await p.context().close();

  console.log('— the board');
  const c = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: { width: 1366, height: 900 }, timezoneId: 'Asia/Manila' });
  await c.addInitScript(() => { ['101', '138', '75'].forEach(n => { window['__step' + n] = true; }); });
  const s = await c.newPage(); s.setDefaultTimeout(10000); const errs = []; s.on('pageerror', x => errs.push('PAGEERR ' + x.message)); await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])'); await s.evaluate(seedTrip, { end: true, line: 'CMA' });
  await s.evaluate(sp => { const t = loginUser('2C-0001', '000000').token; sp.forEach((x, i) => saveEmptyPhoto({ token: t, plate: PL, tripId: 'T-138', containerNo: 'MSKU1234565', spot: x, photo: { data: 'data:image/jpeg;base64,/9j/4AAQ' }, qid: 'bd' + i })); }, SPOTS);
  await s.evaluate(() => tab_('USERNAME').appendRow(['adm138', 'test-pass-138', 'Admin', '', 'owner@example.com', 'Ada Admin', '', ''])); await s.evaluate(() => CacheService.getScriptCache().remove(OFFICE_ROLES_KEY));
  await s.fill('#liUser', 'adm138'); await s.fill('#liPw', 'test-pass-138'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(() => B.data);
  await s.evaluate(() => go('pod')); await s.waitForSelector('#podList .pod-box'); ok((await s.$$('#podList .pod-box a')).length === 6, 'Deliveries shows the six photos'); await s.screenshot({ path: 'shots/b440-deliveries-photos.png' });
  await s.evaluate(() => go('preadv')); await s.waitForFunction(() => PV.data); await s.evaluate(() => { const x = document.querySelector('#pvSeg button[data-f="ALL"]'); if (x) x.click(); });
  await s.waitForSelector('#pvList .pv-item');
  const card = await s.textContent('#pvList .pv-item[data-no="' + NO + '"]'); ok(/are in \(6\)\. Check them, then press Photos complete/.test(card) && /Photos \(6\)/.test(card), 'Pre-adviser: the photos are in, to check'); await s.screenshot({ path: 'shots/b441-preadviser-photos.png' });
  ok(!errs.length, 'no errors ' + errs.join(' | '));
  await b.close(); console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
