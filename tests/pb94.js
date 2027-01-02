// Update 94: the problem log shows before the sheet check is done, is kept for the next opening, refreshes by itself, and falls back on an old server
const { chromium } = require('playwright'); const path = require('path');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const open = async (init) => {
    const c = await b.newContext({ reducedMotion:'reduce', viewport:{width:1366,height:860}, timezoneId:'Asia/Manila' }); if (init) await c.addInitScript(init);
    const w = await c.newPage(), errs = [];
    w.on('pageerror', e=>errs.push('PAGEERR '+e.message)); w.on('console', x=>{ if(/ERR/.test(x.text()) && !/Failed to load resource|SERVER ERR boardProblems/.test(x.text())) errs.push(x.text()); });
    await w.route(/unpkg|googleapis|gstatic|openstreetmap/, r=>r.abort());
    await w.goto('file://' + path.resolve('boardtest.html')); await w.waitForSelector('#loginView:not([hidden])');
    await w.evaluate(()=>{ setupPortal(); const s=loginUser('2c-0001','000000'); logProblem(s.token,[{kind:'SLOW',fn:'getStart',msg:'took 31 s',ms:31000,at:Date.now()-5000}],{ua:'TestPhone',screen:'412x915',plate:'NAA 1234'}); });
    await w.fill('#liUser','dispatch'); await w.fill('#liPw','test-pass-1'); await w.click('#liBtn'); await w.waitForSelector('#appView:not([hidden])'); await w.waitForFunction(()=>!!B.data);
    return { c, w, errs };
  };
  { const { c, w, errs } = await open(()=>{ window.__slowFns = { boardCheck: 4000 }; });
    const t0 = Date.now(); await w.evaluate(()=>go('check'));
    await w.waitForFunction(()=>document.querySelectorAll('#pbList tr').length===2);
    const t1 = Date.now() - t0, still = await w.evaluate(()=>!CK.data && /Checking/.test(document.getElementById('ckLabel').textContent));
    ok(still && t1 < 2500, 'the problem log shows in ' + t1 + ' ms while the sheet check (4 s here) is still running');
    ok(await w.evaluate(()=>{ const a=document.getElementById('pbCard'), b2=document.getElementById('ckList'); return !!(a.compareDocumentPosition(b2) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'the problem log card is above the sheet check');
    ok(await w.isHidden('#pbBody') && await w.getAttribute('#pbHead','aria-expanded')==='false' && /^1 in the last 7 days$/.test(await w.textContent('#pbSum')), 'update 163: the card is closed at first and shows the count');
    await w.click('#pbHead'); ok(await w.isVisible('#pbList table') && await w.getAttribute('#pbHead','aria-expanded')==='true', 'a tap on the title opens it');
    await w.click('#pbHead'); ok(await w.isHidden('#pbBody'), 'and another tap closes it'); await w.click('#pbHead');
    await w.screenshot({ path:'shots/b236-problem-log-first-v94.png' });
    await w.waitForFunction(()=>!!CK.data, null, { timeout: 15000 });
    ok(await w.evaluate(()=>document.querySelectorAll('#pbList tr').length===2), 'the list stays when the sheet check arrives');
    // leave, a new problem, come back: the kept list shows at once and the new line follows
    await w.evaluate(()=>{ go('live'); const s=loginUser('2c-0002','000000'); logProblem(s.token,[{kind:'ERROR',fn:'sendStatus',msg:'TypeError: x',at:Date.now()}],{ua:'TestPhone2',screen:'1x1',plate:'NAB 2'}); });
    const n0 = await w.evaluate(()=>{ go('check'); return document.querySelectorAll('#pbList tr').length; });
    ok(n0===2, 'opening Check again shows the kept list at once (' + (n0-1) + ' line)');
    await w.waitForFunction(()=>document.querySelectorAll('#pbList tr').length===3);
    ok(await w.evaluate(()=>/sendStatus/.test(document.querySelector('#pbList tr:nth-child(2)').textContent) && !document.getElementById('ckRun').disabled), 'and the new line comes in by itself, newest first, without running the sheet check again');
    // update 163: a long line is short until it is tapped, on a phone too, and stays open over a refresh
    await w.setViewportSize({width:402,height:874});
    await w.evaluate(()=>{ const s=loginUser('2c-0001','000000'); logProblem(s.token,[{kind:'ERROR',fn:'longOne',msg:'Error: '+'the server did not answer in time '.repeat(8),det:'at call (userCodeAppPanel:1234:56) '.repeat(16),at:Date.now()}],{ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',screen:'402x874',plate:''}); return loadProblems(true); });
    await w.waitForFunction(()=>/longOne/.test(document.querySelector('#pbList tr:nth-child(2)').textContent));
    const hh = ()=>w.evaluate(()=>Math.round(document.querySelector('#pbList tr:nth-child(2)').getBoundingClientRect().height));
    const h1 = await hh(); await w.screenshot({ path:'shots/b163-open-phone.png' });
    await w.click('#pbList tr:nth-child(2) td'); const h2 = await hh(); await w.evaluate(()=>{ const s=loginUser('2c-0002','000000'); logProblem(s.token,[{kind:'SLOW',fn:'z',msg:'took 22 s',at:Date.now()}],{ua:'T',screen:'1x1',plate:''}); return loadProblems(true); });
    await w.waitForFunction(()=>document.querySelectorAll('#pbList tr').length===5);
    const h3 = await w.evaluate(()=>{ const r=[...document.querySelectorAll('#pbList tr')].filter(x=>/longOne/.test(x.textContent))[0]; return [r.classList.contains('open'), document.querySelectorAll('#pbList tr.open').length, Math.round(r.getBoundingClientRect().height)]; });
    ok(h1<100 && h2>h1+60 && h3[0] && h3[1]===1 && Math.abs(h3[2]-h2)<3, 'a long line is '+h1+' px high on a phone, '+h2+' px after a tap, and stays open over a refresh');
    ok(await w.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), 'the page does not scroll sideways on a phone');
    await w.click('#pbHead'); await w.screenshot({ path:'shots/b163-closed-phone.png' }); await w.evaluate(()=>loadProblems(true)); ok(await w.isHidden('#pbBody'), 'a closed card stays closed over a refresh');
    await w.click('#pbHead'); await w.setViewportSize({width:1366,height:860}); await w.screenshot({ path:'shots/b163-open-desktop.png' });
    // refresh by itself while open
    await w.evaluate(()=>{ PB_EVERY = 300; loadProblems(true); const s=loginUser('2c-0003','000000'); logProblem(s.token,[{kind:'ERROR',fn:'later',msg:'TypeError: later',at:Date.now()}],{ua:'T3',screen:'1x1',plate:'NCC 3'}); });
    await w.waitForFunction(()=>document.querySelectorAll('#pbList tr').length===6, null, { timeout: 5000 });
    ok(true, 'while Check is open the list refreshes by itself');
    await w.evaluate(()=>{ window.__copied=''; Object.defineProperty(navigator,'clipboard',{ configurable:true, value:{ writeText:async t=>{ window.__copied=t; } } }); });
    await w.click('#pbCopy'); await w.waitForFunction(()=>!!window.__copied);
    const cp = await w.evaluate(()=>window.__copied);
    ok(/^2C PORTAL PROBLEM LOG · 5 latest/.test(cp) && !/JUAN|NAA ?1234|dispatch/i.test(cp), '"Copy the list" copies the newest list without names');
    ok(!errs.length, 'no page errors ' + errs.join(' | '));
    await c.close();
  }
  { // an Apps Script deployment older than 93 has no boardProblems: the sheet check brings the list, as before
    const { c, w, errs } = await open(()=>{ window.__noPB = true; });
    await w.evaluate(()=>{ window.boardProblems = undefined; go('check'); });
    await w.waitForFunction(()=>!!CK.data && document.querySelectorAll('#pbList tr').length===2);
    ok(await w.evaluate(()=>PBV.old === true && !document.getElementById('pbCard').hidden), 'with an older server the list comes with the sheet check');
    ok(!errs.length, 'no page errors with an older server ' + errs.join(' | '));
    await c.close();
  }
  await b.close(); console.log(fails ? '\n' + fails + ' FAILED' : '\nALL PASSED'); process.exit(fails ? 1 : 0);
})();
