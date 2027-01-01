// Update 159 (January 1): texts to clients, brokers, riders, dispatchers, maintenance and security: the card on Check. Made-up numbers and a stand-in of the texting service.
// Run: python3 build.py && node grp159.js   (pictures shots/b159-*)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const STEPS = ['57', '61', '62', '63', '64', '65', '66', '67', '70', '72', '73', '74', '75', '76', '78', '79', '81', '82', '87', '89', '90', '92', '96', '100', '101', '109', '110', '111', '112', '113', '120', '121', '122', '123', '138', '140', '141'];
(async () => {
  const b = await chromium.launch(), errs = [];
  for (const [name, w, h] of [['laptop', 1366, 800], ['phone', 390, 844]]) {
    console.log('— ' + name);
    const c = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: { width: w, height: h }, timezoneId: 'Asia/Manila' });
    await c.addInitScript(l => { window.__queue = true; l.forEach(n => { window['__step' + n] = true; }); }, STEPS);
    const s = await c.newPage(); s.on('pageerror', x => errs.push(x.message)); await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort());
    await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
    await s.evaluate(() => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false;
      const mp = findSheet_(db_(), ['MANPOWER']), H = mp.getRange(1, 1, 1, mp.getLastColumn()).getDisplayValues()[0], add = (n, p, t) => { const r = H.map(() => ''); r[H.indexOf('NAME')] = n; r[H.findIndex(h => /^POSITION/i.test(h))] = p; r[H.findIndex(h => /CONTACT/i.test(h))] = t; mp.appendRow(r); }; add('RIDER, RICO A.', 'RIDER', '0917 000 0101');
      const old = mlRead_; mlRead_ = x => x === 'Client' ? Array.from({ length: 60 }, (_, i) => ({ 'CLIENT NAME': 'CLIENT ' + String(i + 1).padStart(2, '0'), INFO: i === 7 ? '0917 000 0301' : '', STATUS: 'Active' })) : x === 'Broker' ? [{ 'BROKER SL CODE': 'BKX', 'BROKER SL NAME': 'BROKER EXAMPLE', TELEPHONE: '', STATUS: 'Active' }] : old(x); });
    await s.fill('#liUser', 'dispatch'); await s.fill('#liPw', 'test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.evaluate(() => go('check'));
    const msg = async re => { try { await s.waitForFunction(r => new RegExp(r).test(document.getElementById('grMsg').textContent), re.source, { timeout: 5000 }); } catch (e) {} const t = await s.innerText('#grMsg'); ok(re.test(t), t); };
    await s.waitForSelector('#grCard:not([hidden])');
    ok(await s.locator('#grForm select[data-mode]').count() === 6 && await s.evaluate(() => Array.from(document.querySelectorAll('#grForm select')).every(x => x.value === 'OFF' && x.disabled)), 'six groups, all off, locked until the texting app is set');
    await s.evaluate(async () => { await call('boardSmsSet', B.token, { do: 'save', mode: 'TEST', user: 'GW1234', pass: 'pw-made-up', test: '09170000009' }); GR.data = null; await loadGrp(); });
    await s.locator('#grCard').screenshot({ path: 'shots/b159-groups-' + name + '.png' });
    await s.click('[data-o="CLIENTn"] summary'); ok(/^1 with a mobile number, 5\d+ without|^1 with a mobile number, 6\d without/.test(await s.innerText('[data-o="CLIENTn"] summary')), await s.innerText('[data-o="CLIENTn"] summary'));
    ok(/CLIENT 08/.test(await s.locator('[data-l="CLIENT"] .gr-p').first().innerText()) && /more\. Type a name/.test(await s.innerText('[data-l="CLIENT"]')), 'those with a number first, the rest by name');
    await s.fill('[data-f="CLIENT"]', 'client 55'); ok(await s.locator('[data-l="CLIENT"] .gr-p').count() === 1, 'found by name');
    await s.fill('[data-l="CLIENT"] input', '123'); await s.click('[data-l="CLIENT"] [data-do="number"]'); await msg(/not a mobile number/); ok(await s.inputValue('[data-l="CLIENT"] input') === '123', 'what was typed stays');
    await s.fill('[data-l="CLIENT"] input', '0917 000 0355'); await s.click('[data-l="CLIENT"] [data-do="number"]'); await msg(/^CLIENT 55: number saved/); ok(await s.locator('[data-o="CLIENTn"][open]').count() === 1 && /09170000355 · typed here/.test(await s.innerText('[data-l="CLIENT"]')), 'the list stays open and shows it');
    await s.click('[data-o="RIDERn"] summary'); await s.fill('[data-an="RIDER"]', 'Second Rider'); await s.fill('[data-am="RIDER"]', '0917 000 0102'); await s.click('[data-add="RIDER"]'); await msg(/^Second Rider: number saved/); ok(/^2 with/.test(await s.innerText('[data-o="RIDERn"] summary')), 'a person added');
    await s.click('[data-o="RIDERw"] summary'); await s.locator('.gr-g').nth(2).screenshot({ path: 'shots/b159-riders-' + name + '.png' });
    await s.click('#grSamples'); await msg(/^\d+ samples were handed/); ok(/goes to the test number 09170000009 only/.test(await s.innerText('#grForm')) && await s.evaluate(() => GRP_KEYS.every(g => grpMode_(g) === 'OFF')), 'the samples, with every group still off');
    await s.selectOption('[data-mode="RIDER"]', 'TEST'); await msg(/^Riders: test only/);
    await s.selectOption('[data-mode="CLIENT"]', 'ON'); ok(await s.evaluate(() => grpMode_('CLIENT')) === 'OFF' && /Yes, text clients from now on \(2 with a number\)/.test(await s.innerText('#grSure')), 'On asks once more, with how many people'); await s.click('#grSure'); await msg(/^Clients: on/);
    await s.fill('#grPin', 'somewhere'); await s.click('#grPinSave'); await msg(/No point was found/); await s.fill('#grPin', '14.75, 121.05'); await s.click('#grPinSave'); await msg(/within 5 km/);
    ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
    await s.evaluate(() => { GR.data = null; $('grCard').hidden = true; B.data.perms = B.data.perms.filter(x => x !== 'users'); return loadGrp(); }); ok(!(await s.isVisible('#grCard')), 'an account that is not an Admin does not see the card');
    await c.close();
  }
  ok(errs.length === 0, 'no page error: ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 8).join('\n')); process.exit(1); });
