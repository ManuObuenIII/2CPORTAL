// Update 122 (December 28): Planner and Dispatch are tabs of Fleet, not screens of the menu.
// Run: python3 build.py && node fleet122.js   (pictures shots/b340, b341)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{ width:1440, height:900 }, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs = [];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false; const m=master_(), n='JUAN DELA CRUZ';
    dispatchCreate_('x',{ driver:n, plate:plateFor_(n,m), work:'BYAHERO', tripType:'PORT_WH', pickup:PORTS[0], drop:'SAMPLE WAREHOUSE', containerNo:'ASGU1220011', size:'40' },null);
    dispatchCreate_('x',{ driver:n, plate:plateFor_(n,m), work:'BYAHERO', tripType:'PORT_WH', pickup:PORTS[0], drop:'SAMPLE WAREHOUSE', containerNo:'ASGU1220022', size:'40' },null);
    tab_('USERNAME').appendRow(['disp2','test-pass-7','Dispatcher','','owner@example.com','Dina Dispatch','','']); CacheService.getScriptCache().remove('2c_office_roles_v1'); });
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(()=>!!B.data);
  const tabs = () => s.$$eval('#flTabs button', l=>l.map(x=>x.innerText.replace(/\s+/g,' ').trim()+(x.classList.contains('on')?'*':'')).join(' | ')), shown = k => s.$eval('[data-tab="'+k+'"]', x=>!x.hidden);
  const vis = q => s.$eval(q, x=>getComputedStyle(x).display!=='none' && !x.hidden);
  ok(!(await vis('#navPlan')) && !(await vis('#nav [data-go=dispatch]')) && await vis('#nav [data-go=live]'), 'the menu has Fleet, no Planner and no Dispatch');
  ok(/^Fleet.*\*? \| Planner 1 \| Dispatch 1$/.test(await tabs()), 'the tabs on Fleet: '+await tabs()); await s.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); await s.screenshot({ path:'shots/b340-fleet-tabs.png' });
  await s.click('[data-flt=plan]'); ok(await shown('plan') && !(await shown('live')) && /Planner 1\*/.test(await tabs()) && await s.innerText('#sbTitle').then(t=>/fleet/i.test(t)) && await s.$eval('#nav [data-go=live]', x=>x.classList.contains('on')), 'Planner opens inside Fleet: '+await tabs()); await s.screenshot({ path:'shots/b341-fleet-planner.png' });
  ok(await s.$eval('#sbCount', x=>x.hidden || x.textContent==='0'), 'the number at MENU does not count the open Fleet');
  await s.click('[data-flt=dispatch]'); ok(await shown('dispatch') && /ASGU1220011/.test(await s.innerText('[data-tab=dispatch]')), 'Dispatch opens inside Fleet');
  await s.evaluate(()=>load(false)); ok(await shown('dispatch') && !(await s.$eval('#flTabs', x=>x.hidden)), 'a refresh stays on the tab');
  await s.evaluate(()=>go('ship')); ok(await s.$eval('#flTabs', x=>x.hidden) && !(await s.$eval('#nav [data-go=live]', x=>x.classList.contains('on'))), 'another screen: no Fleet tabs'); ok(await s.$eval('#nLive', x=>Number(x.textContent)>=2), 'the menu number of Fleet has the trips too');
  await s.evaluate(()=>go('live')); await s.setViewportSize({ width:390, height:844 }); ok(await s.evaluate(()=>document.documentElement.scrollWidth<=391), 'a phone: no sideways scroll'); await s.screenshot({ path:'shots/b342-fleet-phone.png' }); await s.setViewportSize({ width:1440, height:900 });
  // the rights of Users
  const as = scr => s.evaluate(async scr=>{ const f=B.data.screens; B.data.screens=scr; B.tab='live'; applyPerms(); go('live'); const r={ tabs:[...document.querySelectorAll('#flTabs button')].map(x=>x.dataset.flt).join(), bar:!document.getElementById('flTabs').hidden, plan:!navPlan.hidden && !navPlan.classList.contains('in-fleet'), tab:B.tab }; B.data.screens=f; return r; }, scr);
  let r = await as(['live','dispatch']); ok(r.bar && r.tabs==='live,dispatch', 'no Planner ticked on Users: no Planner tab');
  r = await as(['live']); ok(!r.bar, 'Fleet only: no tabs'); r = await as(['plan','ship']); ok(!r.bar && r.plan && r.tab!=='live', 'Planner without Fleet: it stays in the menu');
  ok(errs.length===0, 'no page error: '+errs.join(' | '));
  await b.close(); console.log(fails ? fails+' FAILED' : 'ALL PASSED'); process.exit(fails?1:0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,6).join('\n')); process.exit(1); });
