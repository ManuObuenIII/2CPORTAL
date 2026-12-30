// Update 143 (December 30): texts to the drivers, the card on Check, and a trip sent from the board. Made-up numbers and a stand-in of the texting service.
// Run: python3 build.py && node sms143.js   (pictures shots/b470 to b472)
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
    await s.evaluate(() => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); SHIP_BUDGET_ON = false; });
    const logIn = async (u, p) => { await s.fill('#liUser', u); await s.fill('#liPw', p); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.evaluate(() => go('check')); };
    const msg = async re => { try { await s.waitForFunction(r => new RegExp(r).test(document.getElementById('smMsg').textContent), re.source, { timeout: 5000 }); } catch (e) {} const t = await s.innerText('#smMsg'); ok(re.test(t), t); };
    await logIn('dispatch', 'test-pass-1'); await s.waitForSelector('#smCard:not([hidden])');
    ok(/^Off/.test(await s.innerText('#smLead')) && await s.isDisabled('#smTry') && await s.isDisabled('#smLook'), 'off, and nothing to test before the log-in of the app is saved');
    await s.fill('#smUser', 'GW1234'); await s.fill('#smPass', 'nope'); await s.fill('#smTest', '0917 000 0009'); await s.selectOption('#smMode', 'TEST'); await s.click('#smSave'); await msg(/refused the username or password/);
    ok(/\(answer 401: Unauthorized\)/.test(await s.textContent('#smMsg')), 'update 145: the card shows the exact answer: ' + await s.textContent('#smMsg'));
    await s.click('#smShow'); ok(await s.getAttribute('#smPass', 'type') === 'text' && await s.textContent('#smShow') === 'Hide', 'Show makes the typed password readable'); await s.screenshot({ path: 'shots/b145-texts-show.png' });
    await s.click('#smShow'); ok(await s.getAttribute('#smPass', 'type') === 'password', 'Hide covers it again');
    ok(await s.evaluate(() => { const r = t => ({ getContentText: () => t }), m = { user: 'GW1234', pass: 'pw-made-up' }; return smsSaid_(403, r('<html><style>x{}</style><h1>Blocked</h1></html>'), null, m) === ' (answer 403: Blocked)' && !/GW1234|pw-made-up/.test(smsSaid_(401, r(''), { message: 'bad GW1234:pw-made-up' }, m)); }), 'a page as the answer is shown as plain words, and the log-in never is');
    ok(await s.inputValue('#smUser') === 'GW1234', 'what was typed stays after a refusal'); await s.fill('#smPass', 'pw-made-up'); await s.click('#smSave'); await msg(/^Test: every trip text/);
    ok(await s.inputValue('#smPass') === '' && !(await s.innerHTML('#smCard')).includes('pw-made-up') && await s.inputValue('#smTest') === '09170000009', 'the password is not on the page any more');
    await s.click('#smTry'); await msg(/handed to the phone/); await s.click('#smLook'); await msg(/last online .* The last test was delivered/);
    await s.locator('#smCard').scrollIntoViewIfNeeded(); await s.locator('#smCard').screenshot({ path: 'shots/b470-texts-' + name + '.png' });
    ok(await s.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scroll');
    await s.selectOption('#smMode', 'ON'); await s.click('#smSave'); ok(await s.evaluate(() => smsCfg_().mode) === 'TEST', 'On asks for a second press'); await s.click('#smSave'); await msg(/^On: a driver gets a text/);
    // a trip given to a driver through the real path of the board
    const r = await s.evaluate(async () => { const n = __sms.length, a = await call('boardCreateDispatch', B.token, { driver: 'JUAN DELA CRUZ', plate: plateFor_('JUAN DELA CRUZ', master_()), work: 'BYAHERO', tripType: 'PORT_TALA', pickup: PORTS[0], drop: TALA_YARD_NAME, containerNo: 'TCLU1234567', size: '40' });
      return { alert: a.alert, sent: __sms.slice(n).map(x => [x.phoneNumbers.join(), x.textMessage.text]), cell: dispatchList_().filter(x => x.id === a.id)[0].alert }; });
    ok(/text queued/.test(r.alert) && /text queued/.test(r.cell) && r.sent.length === 1 && r.sent[0][0] === '+639170000001', 'a new trip texts its driver once: ' + JSON.stringify(r));
    const r2 = await s.evaluate(async () => { const n = __sms.length; await call('boardCreateDispatch', B.token, { driver: 'JUAN DELA CRUZ', plate: plateFor_('JUAN DELA CRUZ', master_()), work: 'BYAHERO', tripType: 'PORT_TALA', pickup: PORTS[0], drop: TALA_YARD_NAME, containerNo: 'MSKU1234565', size: '40' }); return __sms.length - n; });
    ok(r2 === 0, 'the trip after it waits in line: no text before it is the next one');
    await s.evaluate(() => { SMS.data = null; $("smCard").hidden = true; B.data.perms = B.data.perms.filter(x => x !== 'users'); return loadSms(); }); ok(!(await s.isVisible('#smCard')), 'an account that is not an Admin does not see the card');
    await c.close();
  }
  ok(errs.length === 0, 'no page error: ' + errs.join(' | '));
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 8).join('\n')); process.exit(1); });
