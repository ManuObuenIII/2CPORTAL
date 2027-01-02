// Update 178: a client that is only on the Masterlist counts as a client of its brokerage in the 2C calculator (CALC_CLIENTS_ML).
// Run: python3 build.py && node doubles178.js
const { chromium } = require('playwright'), path = require('path');
let fails = 0; const ok = (c, m, x) => { console.log((c ? '  ok: ' : '  FAIL: ') + m + (c ? '' : ' ' + JSON.stringify(x))); if (!c) fails++; };
(async () => {
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(e.message));
  await p.route(/unpkg\.com|googleapis|gstatic|openstreetmap|cdnjs/, r => r.abort());
  await p.goto('file://' + path.resolve('boardtest.html')); await p.waitForSelector('#loginView:not([hidden])');
  await p.addScriptTag({ path: path.resolve('mlsample.js') });
  const r = await p.evaluate(() => {
    setupPortal(); mlSample();
    const S = __Sheet, bk = new __SS([
      new S('Brokers', [['Broker ID', 'Brokerage', 'Contact Person', 'Contact Number', 'Base Rate (PHP)', 'Position', 'Email'], ['BR-1', 'TEST BROKER ONE OPC', '', '', '', '', ''], ['BR-2', 'Somebody Else', '', '', '', '', '']]),
      new S('Clients', [['Client ID', 'Broker ID', 'Client', 'Contact Number', 'Type', 'Condition', 'Movement', 'Route', 'Client Code'], ['CL-1', 'BR-2', 'Test Client Alpha', '', '', '', '', '', 'TCA'], ['CL-9', 'BR-2', 'Only Calc', '', '', '', '', '', 'OC']]),
      new S('Client Addresses', [['Address ID', 'Client ID', 'Province', 'City/Municipality', 'Barangay', 'Lot # / Street / Landmark', 'Full Address', 'City PSGC Code']]),
      new S('Portal Users', [['Email', 'Broker ID', 'Password Hash', 'Salt', 'Must Change', 'Created', 'Last Sign-in', 'Added By']])]);
    __BOOKS['CALC178'] = bk; CALC_ON = true; Object.assign(__props, { INCOMING_SHEET_ID: 'OFF', MLIST_SHEET_ID: 'MLTEST', CALC_SHEET_ID: 'CALC178' }); propsStale_();
    boardMasterlist(officeTokenFor178(), '');
    const read = on => { CALC_CLIENTS_ML = on; calcMemo_ = null; CacheService.getScriptCache().remove('2c_calc_v1_CALC178'); return calcBook_().clients.map(c => c.name + '/' + c.id + '/' + c.brokerId).sort().join(); };
    function officeTokenFor178() { return officeLogin('dispatch', 'test-pass-1').token; }
    const on = read(true), one = calcClient_('Test Client Beta'), off = read(false); return { on, one, off, err: calcBook_().err || '' };
  }).catch(e => ({ err: e.message }));
  ok(r.on && r.on.toUpperCase() === 'ONLY CALC/CL-9/BR-2,TEST CLIENT ALPHA/CL-1/BR-2,TEST CLIENT BETA/ML-TCB/BR-1', 'the Masterlist-only client is added with its broker, the others stay as they are', r);
  ok(r.one && r.one.brokerId === 'BR-1', 'and is found by its name', r.one);
  ok(r.off && r.off.toUpperCase() === 'ONLY CALC/CL-9/BR-2,TEST CLIENT ALPHA/CL-1/BR-2', 'CALC_CLIENTS_ML = false: only the calculator\'s own', r.off);
  ok(!errs.length, 'no page error', errs);
  await b.close(); console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL', e.stack); process.exit(1); });
