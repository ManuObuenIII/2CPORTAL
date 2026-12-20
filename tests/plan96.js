// Update 96 (December 20): Planner opens on the tab Assign driver: the containers waiting with a booking date & time, earliest first, each with a driver
// to pick. Assigned, the trip is on the tab Driver assigned (the plan per driver). The menu says Booking (was Shipments) and Planner (was Planning).
// Run: python3 build.py && node plan96.js   (pictures shots/b236 to b238)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:1366,height:860}, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs=[];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
    const t=officeLogin('dispatch','test-pass-1').token, sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS);
    const add=(id,no,dest,size)=>{ const r=SHIP_HEADERS.map(()=> ''); const set=(k,v)=>{ r[SHC[k]]=v; };
      set('ADDED AT',new Date()); set('SHIPMENT ID',id); set('KIND','EMPTY'); set('CONTAINER NO.',no); set('SIZE',size); set('SHIPPING LINE','SAMPLE LINE'); set('CLIENT','SAMPLE CLIENT');
      set('STATUS','AVAILABLE'); set('DESTINATION',dest); sh.appendRow(r); };
    add('SH-96-1','ASGU9600011','MICT','40'); add('SH-96-2','ASGU9600022','ATI','20'); add('SH-96-3','ASGU9600033','MICT','40');
    const day=n=>{ const d=new Date(Date.now()+n*86400000); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); };
    boardShipBooking(t,{id:'SH-96-1',day:day(3),time:'09:00'}); boardShipBooking(t,{id:'SH-96-3',day:day(1),time:'16:15'}); });
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForTimeout(300);
  const menu = await s.evaluate(()=>({ ship:document.querySelector('#nav button[data-go="ship"] .tx b').textContent, plan:document.querySelector('#nav button[data-go="plan"] .tx b').textContent }));
  ok(menu.ship==='Booking' && menu.plan==='Planner', 'the menu says Booking and Planner: ' + JSON.stringify(menu));
  await s.evaluate(()=>go('plan')); await s.waitForSelector('#plTabs button[data-plt="assign"]');
  const tabs = await s.$$eval('#plTabs button', bs=>bs.map(x=>x.textContent+(x.classList.contains('on')?'*':'')));
  ok(tabs[0]==='Assign driver · 2*' && /^Driver assigned · \d+$/.test(tabs[1]) && /^Status/.test(tabs[2]) && (await s.textContent('#sbTitle'))==='Planner',
     'Planner opens on Assign driver (2 containers with a booking), then Driver assigned, Status, Done, Cancelled: ' + tabs.join(' | '));
  const rows = await s.$$eval('#planList tr[data-ship]', rs=>rs.map(r=>r.querySelector('td b').textContent === '' ? '' : r.children[1].querySelector('b').textContent));
  ok(rows.join()==='ASGU9600033,ASGU9600011', 'the earliest booking first; the container with no booking is not listed: ' + rows.join());
  ok(/1 more waiting container has no booking yet/.test(await s.textContent('#plRule')), 'the line above says one more container has no booking yet');
  await s.screenshot({path:'shots/b236-planner-assign-driver.png'});
  // Assign without a driver: asked for one
  await s.click('#planList tr[data-ship="SH-96-3"] button[data-pa="go"]'); await s.waitForTimeout(150);
  ok(/Choose the driver for ASGU9600033/.test(await s.evaluate(()=>[...document.querySelectorAll('.toast')].map(x=>x.textContent).join(' '))), 'Assign with no driver asks for the driver');
  // the picked driver stays when the board repaints
  await s.selectOption('#planList tr[data-ship="SH-96-3"] select[data-pa="driver"]', 'PEDRO SANTOS');
  await s.evaluate(()=>renderPlan());
  ok((await s.inputValue('#planList tr[data-ship="SH-96-3"] select[data-pa="driver"]'))==='PEDRO SANTOS', 'the picked driver stays when the screen repaints');
  await s.click('#planList tr[data-ship="SH-96-3"] button[data-pa="go"]');
  await s.waitForFunction(()=>!document.querySelector('#planList tr[data-ship="SH-96-3"]') && !loading, null, {timeout:10000});
  const after = await s.$$eval('#plTabs button', bs=>bs.map(x=>x.textContent));
  ok(after[0]==='Assign driver · 1' && /^Driver assigned · [1-9]/.test(after[1]), 'assigned, it leaves Assign driver and counts on Driver assigned: ' + after.join(' | '));
  await s.screenshot({path:'shots/b237-planner-assigned-toast.png'});
  await s.click('#plTabs button[data-plt="plan"]'); await s.waitForTimeout(150);
  const plan = await s.textContent('#planList');
  ok(/PEDRO SANTOS/.test(plan) && /ASGU9600033/.test(plan) && /Set the order/.test(await s.textContent('#plRule')), 'the tab Driver assigned shows the trip in the line of PEDRO SANTOS');
  await s.screenshot({path:'shots/b238-planner-driver-assigned.png'});
  const onShip = await s.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token; const v=boardShipments(t); return v.assigned.some(x=>x.containerNo==='ASGU9600033') && !v.available.some(x=>x.containerNo==='ASGU9600033'); });
  ok(onShip, 'on Booking the container is now with a tractor');
  // PLAN_ASSIGN_TAB = false: the tab is called Plan again and there is no Assign driver
  await s.evaluate(()=>{ PLAN_ASSIGN_TAB=false; PLT.tab=''; return load(false); }); await s.waitForTimeout(300);
  const off = await s.$$eval('#plTabs button', bs=>bs.map(x=>x.textContent));
  ok(!off.some(x=>/Assign driver/.test(x)) && /^Plan · /.test(off[0]), 'PLAN_ASSIGN_TAB = false: no Assign driver, the tab is Plan as before: ' + off.join(' | '));
  ok(errs.length===0, 'no page error: ' + errs.join(' | '));
  console.log(fails ? ('\n'+fails+' FAILED') : '\nPLANNER ASSIGN DRIVER: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
