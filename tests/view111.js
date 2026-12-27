// Update 111 (December 27): No, View or Edit per screen on Users: the choice, what a view-only account sees on every screen, and what the server refuses.
// Run: python3 build.py && node view111.js   (pictures shots/b275 to b280)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{ width:1440, height:900 }, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','99','100','101','102','109','110'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs = [];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.addScriptTag({ path:'mlsample.js' });
  await s.evaluate(()=>{ setupPortal(); mlSample(); __props.MLIST_SHEET_ID='MLTEST'; __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
    ownSheet_(CA_REQ_SHEET, CA_REQ_HEADERS).appendRow(CA_REQ_HEADERS.map((h,i)=>i===0?new Date():/STATUS/.test(h)?'PENDING':/^DRIVER/.test(h)?'SAMPLE DRIVER':/^AMOUNT|REQUESTED AMOUNT/.test(h)?500:/REASON/.test(h)?'Sample reason':/ID$/.test(h)&&!/NUMBER/.test(h)?'CA-111-1':''));
    const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), r=SHIP_HEADERS.map(()=>''), set=(k,v)=>{ r[SHC[k]]=v; };
    set('ADDED AT',new Date()); set('SHIPMENT ID','SH-111-1'); set('KIND','LOADED'); set('CONTAINER NO.','VEWU1110001'); set('SIZE','40'); set('SHIPPING LINE','SAMPLE LINE'); set('CLIENT','SAMPLE CLIENT'); set('STATUS','AVAILABLE'); set('PORT','MICT'); set('SOURCE','YARD REPORT'); sh.appendRow(r); });
  const logIn = async (u, p) => { await s.fill('#liUser',u); await s.fill('#liPw',p); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForTimeout(400); };
  const logOut = async () => { await s.evaluate(()=>$('logoutBtn').onclick()); await s.waitForSelector('#loginView:not([hidden])'); };
  const users = async () => { await s.evaluate(()=>go('users')); await s.waitForFunction(()=>US.data && !US.busy); };
  const open = async u => { await s.click('#usList tr[data-k="office|'+u+'"] .us-scr-btn'); await s.waitForSelector('#usList tr.us-scr-row'); };
  const lv = (k, v) => s.click('#usList [data-lk="'+k+'"] button[data-lv="'+v+'"]');
  const save = async () => { await s.click('#usList .us-scr-save'); await s.waitForFunction(()=>!document.querySelector('#usList tr.us-scr-row')); await s.waitForTimeout(150); };
  const noToast = () => s.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove()));
  const seen = sel => s.$$eval(sel, l=>l.filter(x=>x.offsetParent).length);
  const bar = () => s.isVisible('#viewBar');

  console.log('— the Admin chooses');
  await logIn('dispatch','test-pass-1'); await users();
  ok(!(await bar()), 'an account whose screens were not chosen sees no "View only" line');
  await open('dispatch');
  ok(await s.$eval('#usList [data-lk="users"]', x=>[...x.querySelectorAll('button')].every(y=>y.disabled) && x.querySelector('.on').textContent==='Edit'), 'an Admin account keeps Edit on Users'); await s.click('#usList .us-scr-x');
  await open('planner1');
  const on = k => s.$eval('#usList [data-lk="'+k+'"] button.on', x=>x.textContent);
  ok(await on('plan')==='Edit' && await on('mlist')==='View' && await on('payroll')==='No' && await on('fuel')==='View', 'a dispatcher starts from its account type: Planner Edit, Masterlist View, Payroll No');
  ok((await s.$$('#usList [data-lk="fuel"] button[data-lv]')).length===2, 'a report has only No and View');
  await lv('plan','v'); await lv('dispatch','v'); await lv('ship','v'); await lv('chassis','v'); await lv('live','v'); await lv('mlist','e');
  await s.locator('#usList tr.us-scr-row').scrollIntoViewIfNeeded(); await noToast();
  await s.screenshot({ path:'shots/b275-users-view-or-edit.png' });
  await save();
  ok(/screens chosen, \d+ view only/.test(await s.innerText('#usList tr[data-k="office|planner1"]')), 'the row says how many are view only');
  await open('planner1'); ok(await on('plan')==='View' && await on('mlist')==='Edit' && await on('confirm').catch(()=>'-')!=='No', 'opened again: the choice is kept'); await s.click('#usList .us-scr-x');
  // HR: every screen, View
  await open('hr1');
  for (const k of await s.$$eval('#usList [data-lk]', l=>l.map(x=>x.getAttribute('data-lk')))) await lv(k,'v');
  await s.click('#usList .us-scr-all[data-all="e"]'); ok(await on('payroll')==='Edit' && await on('fuel')==='View', 'Set all chosen to Edit');
  await s.click('#usList .us-scr-all[data-all="v"]'); ok(await on('payroll')==='View', 'Set all chosen to View');
  await save(); await logOut();

  console.log('— a dispatcher with View on Planner, Dispatch, Booking, Truck assignment and Fleet, and Edit on Masterlist');
  await logIn('planner1','test-pass-2');
  for (const k of ['live','plan','dispatch','ship','chassis']) { await s.evaluate(k=>go(k),k); await s.waitForTimeout(300); ok(await bar(), k+': "View only" is on top'); }
  await s.evaluate(()=>go('plan')); await s.waitForTimeout(200); ok(!(await s.isVisible('#dpFormCard')), 'Planner: the form Plan a trip is gone');
  await s.evaluate(()=>go('ship')); await s.waitForSelector('#spList tr[data-id="SH-111-1"]'); await noToast();
  ok(await s.isVisible('#spList tr[data-id="SH-111-1"]') && await seen('#spList button[data-rm], #spList button[data-book], #spUpCard')===0, 'Booking: the containers are listed, without the buttons');
  await s.screenshot({ path:'shots/b276-booking-view-only.png' });
  await s.evaluate(()=>go('chassis')); await s.waitForTimeout(400); ok(await seen('#csFormCard, #csList [data-ed], #tdSave')===0, 'Truck assignment: no form and no Change');
  const no = await s.evaluate(()=>call('boardCreateDispatch',B.token,{}).then(()=>'saved',e=>e.message)); ok(/^View only/.test(no), 'a change is refused: '+no);
  const srv = await s.evaluate(()=>{ try { boardCreateDispatch(B.token,{}); return 'saved'; } catch(e) { return e.message; } }); ok(/^View only/.test(srv), 'and by the server too');
  await s.evaluate(()=>go('mlist')); await s.waitForFunction(()=>ML.data && ML.data.tab); await s.waitForTimeout(400); await noToast();
  ok(!(await bar()) && await s.evaluate(()=>mlCan()), 'Masterlist with Edit: a dispatcher can change it');
  await s.screenshot({ path:'shots/b277-masterlist-edit.png' });
  await logOut();

  console.log('— every screen with View');
  await logIn('hr1','test-pass-3');
  const all = await s.$$eval('#nav button[data-go]', l=>l.filter(x=>!x.hidden).map(x=>x.getAttribute('data-go'))), left = [];
  for (const k of all) { await s.evaluate(k=>go(k),k); await s.waitForTimeout(300);
    (await s.$$eval('[data-tab="'+k+'"] button', l=>l.filter(x=>x.offsetParent && !x.disabled).map(x=>x.innerText.trim()))).forEach(t=>{ if (!/· \d+$/.test(t) && /\b(save|add|approve|deny|send|remove|delete|cancel|assign|release|pay|paid|void|undo|start|end duty|give|turn|record|upload|make|new|edit|change|read again)\b/i.test(t)) left.push(k+': '+t); }); }
  ok(all.length>30 && left.length===0, all.length+' screens opened, no button that changes something is left'+(left.length?': '+left.join(' | '):''));
  await s.evaluate(()=>go('ca')); await s.waitForTimeout(300); await noToast();
  ok(/SAMPLE DRIVER/.test(await s.innerText('#caList')) && await seen('#caList [data-ok], #caList [data-no], #caList input')===0 && await bar(), 'Cash advance: the request can be read, not approved');
  await s.screenshot({ path:'shots/b278-cash-advance-view-only.png' });
  await s.evaluate(()=>go('rates')); await s.waitForTimeout(400); await s.screenshot({ path:'shots/b279-rates-view-only.png' });
  await s.evaluate(()=>go('duty')); await s.waitForTimeout(400); await s.screenshot({ path:'shots/x-duty.png' });
  await logOut();

  console.log('— a phone');
  await s.setViewportSize({ width:390, height:844 }); await logIn('dispatch','test-pass-1'); await users(); await open('hr1'); await noToast();
  await s.evaluate(()=>document.querySelector('#usList .us-scr').scrollIntoView({block:'start'})); await s.evaluate(()=>scrollBy(0,-150));
  ok(await s.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0, 'the page is not wider than the screen');
  ok(await s.$$eval('#usList .us-lv', l=>l.every(x=>{ const r=x.getBoundingClientRect(); return r.left>=0 && r.right<=innerWidth; })), 'every screen and its three choices fit on the phone');
  await s.screenshot({ path:'shots/b280-users-view-or-edit-phone.png' });
  // As the account type: everything back
  await s.click('#usList .us-scr-def'); await s.waitForFunction(()=>!document.querySelector('#usList tr.us-scr-row')); await logOut(); await s.setViewportSize({ width:1440, height:900 });
  await logIn('hr1','test-pass-3'); await s.evaluate(()=>go('ca')); await s.waitForTimeout(300);
  ok(await seen('#caList [data-ok]')===1 && !(await bar()), '"As the account type": HR approves cash advances again');
  ok(errs.length===0, 'no page error: '+errs.join(' | '));
  console.log(fails ? ('\n'+fails+' FAILED') : '\nVIEW OR EDIT: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
