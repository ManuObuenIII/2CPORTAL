// Update 105 (MANU: "masterlists respond so long"): the sub tabs of the Masterlist open at the first tap from the kept copies, a save shows at once and
// is sent behind it (in a line), a refused save gives back what was typed; on the server each tab is read once and kept ready until it changes.
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ reducedMotion:'reduce', viewport:{width:1280,height:800}, timezoneId:'Asia/Manila' });
  await ctx.addInitScript(() => { ['__step57','__step61','__step62','__step63','__step64','__step65','__step66','__step67','__step70','__step73','__step75','__step76','__step84','__step95','__step20dec','__step105'].forEach(k => window[k] = true); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/unpkg\.com|googleapis|gstatic|openstreetmap|cdnjs/, r => r.abort());
  await p.goto('file://' + path.resolve('boardtest.html')); await p.waitForSelector('#loginView:not([hidden])');
  await p.addScriptTag({ path: path.resolve('mlsample.js') });
  await p.evaluate(() => { setupPortal(); __props.INCOMING_SHEET_ID='OFF'; mlSample(); __props.MLIST_SHEET_ID='MLTEST'; __props.PROPOSALS_SHEET_ID='OFF'; propsStale_();
    window.fresh = () => { dbMemo_ = null; mlGridMemo_ = {}; mlLoginMemo_ = null; mlReadMemo_ = {}; propsMemo_ = null; };      // each request of Apps Script starts with an empty memory
    window.calls = []; ['boardMasterlist','boardMasterlistSave','boardMasterlistRows','boardMlAddrSave','boardMlAddrRemove'].forEach(f => { const o = window[f]; window[f] = function() { fresh(); calls.push(f + ':' + JSON.stringify([].slice.call(arguments, 1))); if (window.__refuse) { const m = window.__refuse; window.__refuse = ''; throw new Error(m); } return o.apply(null, arguments); }; }); });
  const login = async () => { await p.fill('#liUser','dispatch'); await p.fill('#liPw','test-pass-1'); await p.click('#liBtn'); await p.waitForSelector('#appView:not([hidden])'); await p.waitForFunction(() => !!B.data); };
  await login();

  console.log('— the server: what one question costs');
  const sv = await p.evaluate(() => {
    const o = {}, tok = B.token; LIVE_ON = true; const S = Object.getPrototypeOf(db_().getSheetByName('MANPOWER').getRange(1, 1)); let n = 0; const g = S.getDisplayValues; S.getDisplayValues = function() { n++; return g.apply(this, arguments); };
    const ask = (k, x) => { fresh(); n = 0; __opened.length = 0; const r = boardMasterlist(tok, k, x); return { r, n, open: __opened.length }; };
    ask(''); ask('client'); const secs = MLIST_READY_SECS;
    MLIST_READY_SECS = 0; const old = ask('client'); MLIST_READY_SECS = secs;
    ask('client', { fresh: true }); const kept = ask('client'); o.old = [old.open, old.n]; o.kept = [kept.open, kept.n]; o.same = JSON.stringify(old.r) === JSON.stringify(kept.r);
    const rest = ask('client', { rest: true }); o.rest = Object.keys(rest.r.rest).join(); o.restSame = Object.keys(rest.r.rest).every(k => JSON.stringify(rest.r.rest[k].tab.rows) === JSON.stringify(ask(k).r.tab.rows));
    liveBump_('d'); o.tap = ask('client').open;
    const sh = db_().getSheetByName('ML - Client'); const cc = kept.r.cv.cols.name; const was = sh.getRange(3, cc).getValue();
    sh.getRange(3, cc).setValue('Typed In The Sheet'); o.stale = ask('client').r.tab.rows[2][cc - 1] === was; liveBump_('s'); o.hand = ask('client').r.tab.rows[2][cc - 1];
    sh.getRange(3, cc).setValue(was); o.fresh = ask('client', { fresh: true }).r.tab.rows[2][cc - 1] === was;
    ask('penalty'); boardMasterlistSave(tok, { k: 'penalty', edits: [{ r: 3, c: 4, v: 'New words', old: ask('penalty').r.tab.rows[2][3] }] }); o.after = ask('penalty').r.tab.rows[2][3]; const cl = ask('client'); o.others = cl.open;
    try { fresh(); boardMasterlist(tok.slice(0, -3) + 'xyz', 'client'); } catch (e) { o.bad = e.message; }
    S.getDisplayValues = g; LIVE_ON = false; return o; });
  console.log('    Client sub tab: before ' + sv.old[1] + ' readings of cells and ' + sv.old[0] + ' spreadsheet opened; kept ready ' + sv.kept[1] + ' and ' + sv.kept[0]);
  ok(sv.old[1] > 3 && sv.kept[1] === 0 && sv.kept[0] === 0 && sv.same, 'a kept Client tab is answered without opening the spreadsheet, and it is the same answer');
  ok(sv.rest === 'penalty,tabs-reimbursable,tala-to-empty-return,port-return,client-addresses' && sv.restSame, 'the other sub tabs come in one answer: ' + sv.rest);
  ok(sv.tap === 0, "a driver's tap does not make the Masterlist read the sheet again");
  ok(sv.stale && sv.hand === 'Typed In The Sheet' && sv.fresh, 'an edit typed in DATABASE 2C (mark s) and Refresh read the sheet again');
  ok(sv.after === 'New words' && sv.others === 0, 'after a save the saved tab is read again, the other tabs stay ready');
  ok(/expired/i.test(sv.bad || ''), 'a wrong log-in is refused also when the answer is kept');
  const race = await p.evaluate(() => { const tok = B.token; fresh(); mlDrop_(); fresh(); const S = Object.getPrototypeOf(db_().getSheetByName('MANPOWER').getRange(1, 1)), g = S.getDisplayValues; let done = false;
    S.getDisplayValues = function() { const r = g.apply(this, arguments); if (!done && this.sh.name === 'ML - Penalty') { done = true; const m = mlGridMemo_; this.sh.getRange(3, 4).setValue('Saved meanwhile'); mlDrop_('ML - Penalty'); mlGridMemo_ = m; } return r; };
    boardMasterlist(tok, 'penalty'); S.getDisplayValues = g; fresh(); return boardMasterlist(tok, 'penalty').tab.rows[2][3]; });
  ok(race === 'Saved meanwhile', 'a reading that began before a save is not kept as the newest');

  console.log('— the page');
  await p.evaluate(() => { calls.length = 0; window.__slowFns = { boardMasterlist: 700 }; go('mlist'); });
  await p.waitForFunction(() => ML.data && ML.data.tab); await p.waitForFunction(() => Object.keys(ML.store).length === 6);
  ok(await p.evaluate(() => calls.filter(c => /^boardMasterlist:/.test(c)).length === 2), 'the first opening: one reading, and one for all the other sub tabs');
  await p.evaluate(() => { window.__slowFns = { boardMasterlist: 2500 }; ML.at = {}; });
  let t = Date.now(); await p.click('#mlTabs [data-mlk="client"]'); await p.waitForSelector('tr[data-mlb="TBR1"]', { timeout: 1500 }); await p.click('#mlTabs [data-mlk="port-return"]');
  ok(await p.evaluate(() => ML.k === 'port-return' && !!document.querySelector('#mlGrid') && ML.busy) && Date.now() - t < 1500, 'two sub tabs open at the first tap (' + (Date.now() - t) + ' ms) while the server takes 2.5 s');
  await p.waitForFunction(() => !ML.busy); ok(await p.evaluate(() => ML.k === 'port-return'), 'late answers of other sub tabs do not take the screen');
  await p.evaluate(() => { ML.store = {}; ML.at = {}; KEEP.mem = {}; Object.keys(localStorage).filter(k => /boardMasterlist/.test(k)).forEach(k => localStorage.removeItem(k)); });
  await p.click('#mlTabs [data-mlk="penalty"]');
  ok(await p.evaluate(() => /Loading/.test(document.getElementById('mlWrap').textContent) && document.querySelector('#mlTabs .on').textContent === 'Penalty'), 'with nothing kept, the tap marks the sub tab at once and says Loading');
  await p.waitForFunction(() => !ML.busy && !!ML.data.tab);

  // typing while a background reading is under way
  await p.evaluate(() => { window.__slowFns = { boardMasterlist: 600 }; }); await p.click('#mlTabs [data-mlk="client"]'); await p.waitForFunction(() => ML.data.tab && !ML.busy);
  await p.click('tr[data-mlb="TBR1"]'); await p.click('tr[data-mlcr]'); const nm = '#mlcCF [data-c="' + await p.evaluate(() => ML.data.cv.cols.name) + '"]', r0 = await p.evaluate(() => ML.cv.r);
  await p.evaluate(() => { mlDrop_(); db_().getSheetByName('ML - Client').getRange(4, 2).setValue('Changed By Another'); loadMlist(ML.k, true); });
  await p.fill(nm, 'Alpha Renamed'); await p.waitForFunction(() => !ML.busy);
  ok(await p.inputValue(nm) === 'Alpha Renamed', 'a background reading does not wipe what is being typed');

  // a save shows at once
  await p.evaluate(() => { window.__slowFns = { boardMasterlistSave: 1500, boardMlAddrSave: 1500, boardMlAddrRemove: 800 }; });
  t = Date.now(); await p.click('[data-mlgo="saveclient"]'); await p.waitForSelector('.mlc-crumb b:has-text("Alpha Renamed")', { timeout: 1000 });
  ok(await p.evaluate(() => ML.q === 1 && !document.querySelector('#mlcCF .chg')) && Date.now() - t < 1000, 'Save client: the new name shows at once, the save is still under way');
  await p.fill(nm, 'Alpha Twice'); await p.click('[data-mlgo="saveclient"]'); await p.waitForFunction(() => ML.q === 2);
  await p.click('.mlc-crumb [data-mlgo="broker"]'); ok(await p.isVisible('tr[data-mlcr]:has-text("Alpha Twice")'), 'the board can be used meanwhile');
  await p.waitForFunction(() => ML.q === 0);
  ok(await p.evaluate(r => mlGrid_('ML - Client').v[r - 1][ML.data.cv.cols.name - 1] === 'Alpha Twice' && !document.querySelector('.toast.bad, .toast.err'), r0), 'two saves of one field in a row are both kept, in order');

  // refused
  await p.click('tr[data-mlcr]:has-text("Alpha Twice")'); await p.fill(nm, 'Will Fail'); await p.evaluate(() => { window.__refuse = 'Abala ang server'; });
  await p.click('[data-mlgo="saveclient"]'); await p.waitForFunction(() => ML.q === 0);
  await p.waitForFunction(() => /Not saved: Client Will Fail/.test(document.getElementById('toasts').textContent));
  ok(await p.inputValue(nm) === 'Will Fail' && await p.evaluate(() => mlCvDirty()) && /Alpha Twice/.test(await p.textContent('.mlc-crumb')), 'a refused save says so, puts the old name back and gives the typed one back to the field');
  await p.click('[data-mlgo="saveclient"]'); await p.waitForFunction(() => ML.q === 0);
  ok(await p.evaluate(r => mlGrid_('ML - Client').v[r - 1][ML.data.cv.cols.name - 1] === 'Will Fail', r0), 'Save again keeps it');

  // addresses
  await p.click('[data-mladdr=""]'); await p.fill('.mlc-addr [data-ak="address"]', '12 Fast St'); await p.click('[data-mladdrsave]');
  ok(await p.evaluate(() => ML.q === 1 && /12 Fast St/.test(document.querySelector('.mlc').textContent) && /SAVING/.test(document.querySelector('.mlc').textContent)), 'a new address shows at once, marked SAVING…');
  await p.waitForFunction(() => ML.q === 0 && !/SAVING/.test(document.querySelector('.mlc').textContent));
  const aid = await p.evaluate(() => (mlAddrRows_().filter(a => a.address === '12 Fast St')[0] || {}).id);
  ok(/^WH/.test(aid || '') && await p.evaluate(i => !!document.querySelector('.mlc-card[data-aid="' + i + '"] [data-mladdr]'), aid), 'and gets its number and its buttons when it is saved');
  await p.click('[data-mladdrdel="' + aid + '"]'); await p.click('#mlYes'); await p.waitForFunction(i => !document.querySelector('.mlc-card[data-aid="' + i + '"]'), aid, { timeout: 500 });
  await p.waitForFunction(() => ML.q === 0); ok(await p.evaluate(i => mlAddrRows_().filter(a => a.id === i)[0].status === 'REMOVED', aid), 'Remove: gone at once, and in the sheet');
  await p.click('[data-mladdr=""]'); await p.fill('.mlc-addr [data-ak="address"]', '99 Lost Road'); await p.evaluate(() => { window.__refuse = 'no signal'; }); await p.click('[data-mladdrsave]'); await p.waitForFunction(() => ML.q === 0 && !!document.querySelector('.mlc-addr[data-open]'));
  ok(await p.inputValue('.mlc-addr [data-ak="address"]') === '99 Lost Road', 'a refused address opens its form again with what was typed'); await p.click('[data-mladdrx]');

  // a new broker and its client, one after the other without waiting
  await p.click('.mlc-crumb [data-mlgo="top"]'); await p.click('[data-mlgo="newbroker"]');
  const bc = await p.evaluate(() => ML.data.cv.broker.cols); await p.fill('#mlcBF [data-c="' + bc.code + '"]', 'TBR9'); await p.fill('#mlcBF [data-c="' + bc.name + '"]', 'Nine Brokers'); await p.click('[data-mlgo="savebroker"]');
  await p.click('[data-mlgo="newclient"]', { timeout: 500 }); await p.fill(nm, 'Nine Client'); await p.click('[data-mlgo="saveclient"]');
  ok(await p.evaluate(() => ML.q === 2 && /Nine Brokers/.test(document.querySelector('.mlc-crumb').textContent) && /Nine Client/.test(document.querySelector('.mlc-crumb').textContent)), 'a new broker and its first client are added without waiting');
  await p.waitForFunction(() => ML.q === 0 && !ML.busy); await p.waitForTimeout(100);
  ok(await p.evaluate(() => mlGrid_('ML - Broker').v.some(r => r.indexOf('TBR9') > -1 && r.indexOf('Nine Brokers') > -1) && mlClientRows_().some(c => c.name === 'Nine Client' && c.broker === 'TBR9')), 'both are in the sheet');
  await p.click('[data-mlgo="delclient"]'); await p.click('#mlYes'); await p.waitForFunction(() => !ML.busy && ML.cv.r === 0);
  ok(await p.evaluate(() => !mlClientRows_().some(c => c.name === 'Nine Client')), 'Delete client waits for the sheet and takes the right row');

  // the table: a clash, and a refused save
  await p.click('#mlTabs [data-mlk="penalty"]'); await p.waitForFunction(() => ML.data.tab && !ML.busy);
  await p.evaluate(() => { db_().getSheetByName('ML - Penalty').getRange(3, 4).setValue('By another'); mlSet(3, 4, 'Mine'); mlSet(4, 4, 'Also mine'); mlRender(); }); await p.click('#mlSave');
  ok(await p.evaluate(() => mlPendN() === 0 && ML.q === 1), 'Save on the table: the yellow marks go at once'); await p.waitForFunction(() => ML.q === 0);
  ok(await p.evaluate(() => { const v = db_().getSheetByName('ML - Penalty').rows; return v[2][3] === 'By another' && v[3][3] === 'Also mine' && mlVal(3, 4) === 'By another' && ML.clash['3:4'] === 'By another' && /somebody changed D3 first/.test(document.getElementById('toasts').textContent); }), 'a cell somebody changed first is not overwritten; their value shows and the board says it');
  await p.evaluate(() => { mlSet(4, 4, 'Again'); mlRender(); window.__refuse = 'Abala'; }); await p.click('#mlSave'); await p.waitForFunction(() => ML.q === 0 && mlPendN() === 1);
  ok(await p.evaluate(() => ML.pend['4:4'].v === 'Again' && ML.pend['4:4'].old === 'Also mine'), 'a refused save on the table gives the cells back as not saved');
  await p.evaluate(() => { ML.pend = {}; mlRender(); });

  // the next opening of the board, and Log out
  await p.evaluate(() => { ML.data = null; ML.store = {}; ML.at = {}; KEEP.mem = {}; ML.k = ''; window.__slowFns = { boardMasterlist: 2000 }; keepStale(); go('live'); go('mlist'); });
  ok(await p.evaluate(() => !!ML.data && !!ML.data.tab && ML.k === 'penalty'), 'the next opening shows the last sub tab at once from this computer');
  await p.waitForFunction(() => !ML.busy);
  await p.evaluate(() => { $('logoutBtn').onclick(); }); await p.waitForTimeout(100);
  ok(await p.evaluate(() => !Object.keys(localStorage).some(k => /boardMasterlist/.test(k)) && !Object.keys(ML.store).length), 'Log out wipes the kept Masterlist');
  await p.evaluate(() => { KEEP_SCREENS = false; FAST_FORMS = false; window.__slowFns = {}; }); await login(); await p.evaluate(() => go('mlist')); await p.waitForFunction(() => ML.data && ML.data.tab && !ML.busy);
  ok(await p.evaluate(() => !Object.keys(ML.store).length && !mlFast()), 'KEEP_SCREENS and FAST_FORMS off: nothing kept, a save waits, as before');
  ok(errs.length === 0, 'no page error' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); console.log(fails ? '\n' + fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH ' + e.stack); process.exit(1); });
