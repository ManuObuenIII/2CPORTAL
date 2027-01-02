// Update 100 (December 21): pre-advise on Booking, and a Booker's board locked under "Booking needed" until every waiting container with a
// gate pass and a pre-advise has its booking date and time.
// Run: python3 build.py && node book100.js   (pictures shots/b245 to b249)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const run = async (size, phone) => {
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:size, timezoneId:'Asia/Manila', isMobile:!!phone, hasTouch:!!phone });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs=[];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false; PREADVISE_BUTTON=true;      // update 118: off as delivered
   
    tab_('USERNAME').appendRow(['booker1','test-pass-9','BOOKER','','owner@example.com','Booker Eva','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
    const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), gp=new Date(Date.now()-2*86400000);
    const add=(id,no,gate,line,client)=>{ const r=SHIP_HEADERS.map(()=> ''); const set=(k,v)=>{ r[SHC[k]]=v; };
      set('ADDED AT',new Date()); set('SHIPMENT ID',id); set('KIND','LOADED'); set('CONTAINER NO.',no); set('SIZE','40'); set('SHIPPING LINE',line); set('CLIENT',client);
      set('STATUS','AVAILABLE'); set('PORT','MICT'); set('SOURCE','BROKER'); set('BROKER','SAMPLE BROKER'); set('BL NO.','BL-'+no.slice(-4)); set('GATE PASS',gate); sh.appendRow(r); };
    add('SH-100-1','BKLU1000001',gp,'SAMPLE LINE','SAMPLE CLIENT'); add('SH-100-2','BKLU1000002',new Date(Date.now()-86400000),'OTHER LINE','SAMPLE CLIENT'); add('SH-100-3','BKLU1000003','','SAMPLE LINE','SAMPLE CLIENT'); });
  // the dispatcher marks the pre-advise on Booking
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForTimeout(300);
  await s.evaluate(()=>go('ship')); await s.waitForSelector('#spList [data-pa="SH-100-1"]');
  ok(await s.$$eval('#spList [data-pa]', bs=>bs.length)>=3, 'Booking: each waiting loaded container has a Pre-advised button');
  for (const id of ['SH-100-1','SH-100-2','SH-100-3']) { await s.click('#spList button[data-pa="'+id+'"]'); await s.waitForFunction(i=>!!document.querySelector('#spList tr[data-id="'+i+'"] .sp-pad'), id, {timeout:10000}); }
  const pills = await s.$$eval('#spList tr[data-id^="SH-100"]', rs=>rs.map(r=>r.getAttribute('data-id')+':'+[...r.querySelectorAll('.sp-pa .pill')].map(p=>p.textContent).join('+')));
  ok(pills.length===3 && pills.every(p=>/PRE-ADVISED/.test(p)) && pills.filter(p=>/BOOKING NEEDED/.test(p)).length===2, 'the pill PRE-ADVISED with the day; BOOKING NEEDED where the gate pass is released: '+pills.join(' | '));
  await s.locator('#spList tr[data-id="SH-100-1"]').scrollIntoViewIfNeeded();
  if (!phone) await s.screenshot({path:'shots/b245-booking-preadvised.png'});
  await s.evaluate(()=>$('logoutBtn').onclick()); await s.waitForSelector('#loginView:not([hidden])');
  // the booker: locked
  await s.fill('#liUser','booker1'); await s.fill('#liPw','test-pass-9'); await s.click('#liBtn');
  await s.waitForSelector('#bkLock .bl-item', {timeout:15000});
  const lk = await s.evaluate(()=>({ n:$('blN').textContent, items:[...document.querySelectorAll('#bkLock .bl-no')].map(x=>x.textContent), inert:$('appView').inert, close:!!document.querySelector('#bkLock [aria-label="Close"], #bkLock .bl-close') }));
  ok(lk.n==='2' && lk.items.join()==='BKLU1000001,BKLU1000002' && lk.inert && !lk.close, 'the booker\'s board opens under "Booking needed": the two with a gate pass and a pre-advise, the oldest gate pass first, no Close, the board behind cannot be used: '+JSON.stringify(lk));
  await s.screenshot({path: phone ? 'shots/b248-booker-lock-phone.png' : 'shots/b246-booker-lock.png'});
  // the menu behind cannot be pressed
  const behind = await s.evaluate(()=>{ const r=$('bkLock').getBoundingClientRect(); const e=document.elementFromPoint(r.width-5, r.height-5); return !!e && $('bkLock').contains(e); });
  ok(behind, 'the window covers the whole board');
  const it1 = '#bkLock .bl-item[data-id="SH-100-1"]';
  await s.fill(it1+' .bl-day', await s.evaluate(()=>{ const d=new Date(Date.now()+86400000); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }));
  await s.click(it1+' .bl-save'); await s.waitForTimeout(150);
  ok(/Choose the booking time/.test(await s.textContent(it1+' .bl-msg')), 'a date with no time: the window asks for the time');
  await s.selectOption(it1+' .bl-time','09:00'); await s.click(it1+' .bl-save');
  await s.waitForFunction(()=>document.querySelectorAll('#bkLock .bl-item').length===1, null, {timeout:10000});
  ok((await s.textContent('#blN'))==='1', 'booked, it leaves the window: one is left');
  // what is typed stays when the board refreshes
  const it2 = '#bkLock .bl-item[data-id="SH-100-2"]';
  await s.selectOption(it2+' .bl-time','14:00');
  await s.evaluate(()=>load(false, true)); await s.waitForTimeout(400);
  ok((await s.inputValue(it2+' .bl-time'))==='14:00', 'what is typed stays when the board refreshes');
  await s.fill(it2+' .bl-day', await s.evaluate(()=>{ const d=new Date(Date.now()+2*86400000); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }));
  await s.click(it2+' .bl-save');
  await s.waitForFunction(()=>!document.getElementById('bkLock'), null, {timeout:10000}); await s.waitForTimeout(300);
  const open = await s.evaluate(()=>({ inert:$('appView').inert, toast:[...document.querySelectorAll('.toast')].map(x=>x.textContent).join(' '), ship:!$('navShip').hidden }));
  ok(!open.inert && /The board is open/.test(open.toast) && open.ship, 'all booked: the board opens, says so, and the booker has Booking in the menu: '+JSON.stringify(open));
  if (!phone) await s.screenshot({path:'shots/b247-booker-open.png'});
  // a new container with both: locked again at the next refresh
  await s.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token; const r=tab_(SHIP_SHEET).getDataRange().getValues().findIndex(v=>v[SHC['SHIPMENT ID']]==='SH-100-3');
    tab_(SHIP_SHEET).getRange(r+1, SHC['GATE PASS']+1).setValue(new Date()); liveBump_('o'); return load(false, true); });
  await s.waitForSelector('#bkLock .bl-item[data-id="SH-100-3"]', {timeout:10000});
  ok(true, 'a container that gets its gate pass later locks the board again at the next refresh');
  if (!phone) await s.screenshot({path:'shots/b249-booker-locked-again.png'});
  // Log out works from the window
  await s.click('#blOut'); await s.waitForSelector('#loginView:not([hidden])');
  ok(!(await s.$('#bkLock')), 'Log out from the window: the window goes with the log-in');
  ok(errs.length===0, 'no page error: ' + errs.join(' | '));
  await c.close();
  };
  console.log('— a computer'); await run({width:1366,height:860}, false);
  console.log('— a phone'); await run({width:390,height:844}, true);
  console.log(fails ? ('\n'+fails+' FAILED') : '\nBOOKER LOCK: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
