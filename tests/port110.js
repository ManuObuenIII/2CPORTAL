// Update 110 (December 23): the storage fee of the port on Booking, in the booker's window "Booking needed", and the Masterlist tab Port Storage.
// Run: python3 build.py && node port110.js   (pictures shots/b270 to b274)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const run = async (size, phone) => {
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:size, timezoneId:'Asia/Manila', isMobile:!!phone, hasTouch:!!phone });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','109','110'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs=[];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.addScriptTag({ path:'mlsample.js' });
  await s.evaluate(()=>{ setupPortal(); mlSample(); __props.MLIST_SHEET_ID='MLTEST'; __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
    tab_('USERNAME').appendRow(['booker1','test-pass-9','BOOKER','','owner@example.com','Booker Eva','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
    const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), day=n=>{ const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+n); return d; };
    const add=(id,no,size,at,val,due)=>{ const r=SHIP_HEADERS.map(()=> ''); const set=(k,v)=>{ r[SHC[k]]=v; };
      set('ADDED AT',new Date()); set('SHIPMENT ID',id); set('KIND','LOADED'); set('CONTAINER NO.',no); set('SIZE',size); set('SHIPPING LINE','SAMPLE LINE'); set('CLIENT','SAMPLE CLIENT');
      set('STATUS','AVAILABLE'); set('PORT','MICT'); set('SOURCE','INCOMING'); set('BROKER','SAMPLE BROKER'); set('BL NO.','BL-'+no.slice(-4)); set('PORT DATE',at===null?'':day(at)); set('STORAGE VALIDITY',val===null?'':day(val)); set('GATE PASS',day(-1)); if(due) set('PRE-ADVISE',day(-1)); sh.appendRow(r); };
    add('SH-110-1','PRTU1100001','40',-16,1,true); add('SH-110-2','PRTU1100002','20',-7,2,true); add('SH-110-3','PRTU1100003','40',-2,3,false); add('SH-110-4','PRTU1100004','40',null,-2,false); add('SH-110-5','PRTU1100005','20',null,null,false); });
  const read = sel => s.$$eval(sel, l=>l.map(x=>x.innerText.replace(/\s+/g,' ').trim()));
  // the booker: the window first
  await s.fill('#liUser','booker1'); await s.fill('#liPw','test-pass-9'); await s.click('#liBtn'); await s.waitForSelector('#bkLock .bl-item', {timeout:15000});
  const w = await read('#bkLock .sp-fee');
  ok(w.length===2 && /₱33,338\.15 Day 17 · ₱10,000\.00 a day/.test(w[0]) && /₱1,905\.96 Day 8 · ₱635\.32 a day ₱698\.85 a day from/.test(w[1]), 'the window Booking needed: the fee of each container: '+w.join(' | '));
  await s.screenshot({ path: phone ? 'shots/b273-port-fee-lock-phone.png' : 'shots/b270-port-fee-lock.png' });
  await s.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token, d=new Date(Date.now()+86400000), iso=fmt_(d,'yyyy-MM-dd'); ['SH-110-1','SH-110-2'].forEach(id=>boardShipBooking(t,{ id:id, day:iso, time:'09:00' })); return load(false,true); });
  await s.waitForFunction(()=>!document.getElementById('bkLock'), null, {timeout:10000});
  await s.evaluate(()=>go('ship')); await s.waitForSelector('#spList tr[data-id="SH-110-1"]');
  const cell = async n => (await read('#spList tr[data-id="SH-110-'+n+'"] '+(phone?'.sp-feeph':'td.sp-feec .sp-fee')))[0].replace('Port storage: ','').replace(/^Port storage: /,''), l = []; for (let i=1;i<6;i++) l.push(await cell(i));
  ok(/₱33,338\.15 Day 17/.test(l[0]) && /₱1,905\.96/.test(l[1]) && /^Free Day 3 ₱1,270\.63 a day from/.test(l[2]) && /^about ₱3,811\.89 Day 8 .*estimate: no YARD DATE/.test(l[3]) && /no YARD DATE/.test(l[4]), 'the booker\'s Booking screen, every container at the port: '+l.join(' | '));
  const tile = (await read('#spFeeTile'))[0];
  ok(/₱39,056\.00/.test(tile) && /3 of 4 at the port past the free days · 1 estimated/.test(tile), 'the total on top: '+tile);
  const over = await s.evaluate(()=>document.documentElement.scrollWidth-innerWidth); ok(over<=0, 'the page is not wider than the screen');
  await s.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); await s.locator('#spList').scrollIntoViewIfNeeded(); if (phone) await s.evaluate(()=>{ const f=document.querySelector('#spList .sp-feeph').closest('td'); $('spList').scrollLeft=f.offsetLeft-60; });
  await s.screenshot({ path: phone ? 'shots/b274-port-fee-phone.png' : 'shots/b271-port-fee-booking.png' });
  if (!phone) {
    await s.evaluate(()=>$('logoutBtn').onclick()); await s.waitForSelector('#loginView:not([hidden])');
    await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForTimeout(300);
    await s.evaluate(()=>go('mlist')); await s.waitForFunction(()=>/Port Storage/.test(document.body.innerText), null, {timeout:10000});
    await s.getByText('Port Storage', { exact:true }).first().click(); await s.waitForFunction(()=>/20 FT PER DAY/i.test(document.body.innerText), null, {timeout:10000}); await s.waitForTimeout(300);
    ok(await s.evaluate(()=>/1,?270\.63/.test(document.body.innerText)), 'the Masterlist tab Port Storage shows the rates');
    await s.screenshot({ path:'shots/b272-port-storage-masterlist.png' });
  }
  ok(errs.length===0, 'no page error: '+errs.join(' | '));
  await c.close();
  };
  console.log('— a computer'); await run({width:1440,height:900}, false);
  console.log('— a phone'); await run({width:390,height:844}, true);
  console.log(fails ? ('\n'+fails+' FAILED') : '\nPORT STORAGE FEE: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
