// Update 113 (December 27): Planner without the form Plan a trip, the list "Booked reserved CVs without truck drivers", and the destination of a loaded
// container at a port picked in its row: a warehouse of its client, TCSI or another address.
// Run: python3 build.py && node plan113.js   (pictures shots/b290 to b293)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{ width:1440, height:860 }, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','109','110','113'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs = [];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
    const t=officeLogin('dispatch','test-pass-1').token, sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), at=n=>{ const d=new Date(Date.now()+n*86400000); d.setHours(6,0,0,0); return d; };
    const add=(id,no,kind,client,n,dest)=>{ const r=SHIP_HEADERS.map(()=>''), set=(k,v)=>{ r[SHC[k]]=v; };
      set('ADDED AT',new Date()); set('SHIPMENT ID',id); set('KIND',kind); set('CONTAINER NO.',no); set('SIZE','40'); set('SHIPPING LINE','SAMPLE LINE'); set('CLIENT',client); set('STATUS','AVAILABLE');
      if (kind==='LOADED') { set('SOURCE','INCOMING'); set('PORT','ATI South Harbor'); } else set('DESTINATION',dest);
      if (n) set('BOOKING AT',at(n)); sh.appendRow(r); };
    add('S1','PDSU1130011','LOADED','SAMPLE CLIENT',1); add('S2','PDSU1130022','LOADED','SAMPLE CLIENT',2); add('S3','PDSU1130033','LOADED','OTHER CLIENT',3);
    add('S4','PDSU1130044','EMPTY','SAMPLE CLIENT',4,'MICT'); add('S5','PDSU1130055','LOADED','SAMPLE CLIENT',0);
    const w=ownSheet_(WH_SHEET, WH_HEADERS), wh=(id,cl,n,a,ci)=>w.appendRow([id,cl,n,a,ci,'','','','ACTIVE',new Date(),'x',new Date(),'','','']);
    wh('W1','SAMPLE CLIENT','MAIN WAREHOUSE','1 Sample St','Valenzuela'); wh('W2','SAMPLE CLIENT','SECOND WAREHOUSE','2 Sample St','Caloocan');
    ownSheet_(DLV_SHEET, DLV_HEADERS).appendRow([new Date(),'PDSU1130011','SAMPLE CLIENT','W2','SECOND WAREHOUSE','2 Sample St, Caloocan','','','x','']); });
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForTimeout(400);
  await s.evaluate(()=>go('plan')); await s.waitForSelector('#planList tr[data-ship]');
  const row = id => '#planList tr[data-ship="'+id+'"] ', txt = q => s.innerText(q), toasts = () => s.evaluate(()=>{ const t=[...document.querySelectorAll('.toast')].map(x=>x.textContent).join(' '); document.querySelectorAll('.toast').forEach(x=>x.remove()); return t; });
  const gone = id => s.waitForFunction(i=>!document.querySelector('#planList tr[data-ship="'+i+'"]') && !loading, id, { timeout:10000 });
  const trip = no => s.evaluate(n=>{ const d=dispatchList_().filter(x=>x.containerNo===n&&x.status!=='CANCELLED').pop(); return d&&{ type:d.tripType, work:d.work, pickup:d.pickup, drop:d.drop, notes:d.notes, dto:tripDto_(d,{}) }; }, no);

  // update 115: the trip is picked on Booking, in the column Trip; Planner reads it
  const sd = (id,k) => k==='dest' ? '#spList tr[data-id="'+id+'"] [data-sd="dest"]' : '#spList tr[data-of="'+id+'"] [data-sd="'+k+'"]', idle = () => s.waitForFunction(()=>!Object.keys(PLQ).length);
  const book = async (id, ...picks) => { await s.evaluate(()=>go('ship')); await s.waitForSelector(sd(id,'dest')); for (const [k,v] of picks) { if (k==='destTx') { await s.fill(sd(id,k),v); await s.press(sd(id,k),'Tab'); } else await s.selectOption(sd(id,k),v); await idle(); }
    await s.evaluate(()=>go('plan')); await s.waitForSelector(row(id)); };
  const cell = id => txt(row(id)+'td:nth-child(2)').then(t=>t.replace(/\s+/g,' ').trim());

  ok(!(await s.isVisible('#dpFormCard')), 'the form Plan a trip is gone');
  ok(await txt('#plTitle')==='Booked reserved CVs without truck drivers', 'the list is called: '+await txt('#plTitle'));
  const g = await s.evaluate(()=>[$('plWrap').clientWidth, $('plCard').offsetWidth]); ok(g[1]>g[0]-4, 'the list takes the whole width');
  ok((await s.$$eval('#planList tr[data-ship]', l=>l.map(x=>x.getAttribute('data-ship')).join()))==='S1,S2,S3,S4', 'only the booked ones, the earliest first');
  ok((await s.$$eval('#planList th', l=>l.map(x=>x.textContent).join('|')))==='Booking date & time|Container|Line / client|Driver' && !(await s.$('#planList .pa-dest')), 'Planner has no column Trip');
  ok(/ATI South Harbor → SECOND WAREHOUSE, 2 Sample St, Caloocan/.test(await cell('S1')) && /byahero/i.test(await txt(row('S1')+'.kind')), 'the warehouse the client chose is the trip, a Byahero delivery: '+await cell('S1'));
  ok(!/→/.test(await cell('S2')) && /not picked yet/.test(await txt(row('S2')+'.pa-pick')) && !(await s.$(row('S2')+'[data-pa=driver]')), 'a trip not picked yet is asked for on Booking, before the driver');
  ok(/→ MICT/.test(await cell('S4')) && !!(await s.$(row('S4')+'[data-pa=driver]')), 'an empty keeps the destination of the yard report: '+await cell('S4'));
  await s.screenshot({ path:'shots/b290-planner-booked-cvs.png' });

  await s.click(row('S2')+'[data-pa=book]'); await s.waitForSelector(sd('S2','dest'));
  ok(await s.$$eval('#spList tr[data-id]', l=>l.map(x=>x.getAttribute('data-id')).join())==='S2', 'Pick it on Booking opens Booking at that container'); await s.fill('#spFind','');
  await book('S2',['dest','WH']); ok(/not picked yet/.test(await txt(row('S2')+'.pa-pick')), 'Port to warehouse without which one: Planner still waits');
  await book('S2',['dest','TALA']);
  await s.selectOption(row('S2')+'[data-pa=driver]','PEDRO SANTOS'); await s.evaluate(()=>load(false));
  ok(/hustling/i.test(await txt(row('S2')+'.kind')) && await s.inputValue(row('S2')+'[data-pa=driver]')==='PEDRO SANTOS', 'TCSI: a Hustling trip, and the picked driver stays: '+await cell('S2'));
  await s.click(row('S2')+'[data-pa=go]'); await gone('S2'); let t = await trip('PDSU1130022');
  ok(t && t.type==='PORT_TALA' && t.work==='HUSTLING', 'to TCSI: '+JSON.stringify(t));

  await s.selectOption(row('S1')+'[data-pa=driver]','PEDRO SANTOS'); await s.click(row('S1')+'[data-pa=go]'); await gone('S1'); t = await trip('PDSU1130011');
  ok(t && t.type==='PORT_WH' && t.work==='BYAHERO' && t.drop==='SECOND WAREHOUSE, 2 SAMPLE ST, CALOOCAN' && /SECOND WAREHOUSE/.test(t.dto), 'to the warehouse of the client: '+JSON.stringify(t));
  await s.evaluate(()=>{ const d=dispatchList_().filter(x=>x.containerNo==='PDSU1130011').pop(); boardCancelDispatch(B.token,d.id); return load(false); });
  await s.waitForSelector(row('S1')); await book('S1',['wh','W1']); await s.selectOption(row('S1')+'[data-pa=driver]','PEDRO SANTOS'); await s.click(row('S1')+'[data-pa=go]'); await gone('S1'); t = await trip('PDSU1130011');
  ok(t && /^MAIN WAREHOUSE/.test(t.drop) && t.dto==='' && /set by the office/.test(t.notes), 'another warehouse than the client chose: the driver is shown only that one');

  await toasts(); await book('S3',['dest','WH'],['destTx','9 Typed Road, Pasig']); await s.evaluate(()=>load(false));
  ok(/→ 9 Typed Road, Pasig/.test(await cell('S3')), 'a typed address is the trip: '+await cell('S3')); await s.selectOption(row('S3')+'[data-pa=driver]','PEDRO SANTOS');
  await s.screenshot({ path:'shots/b291-planner-another-address.png' });
  await s.click(row('S3')+'[data-pa=go]'); await gone('S3'); t = await trip('PDSU1130033');
  ok(t && t.type==='PORT_WH' && t.drop==='9 TYPED ROAD, PASIG', 'the typed address is the destination: '+JSON.stringify(t));
  // single or double: S4 is an empty to MICT, then a loaded one from a port
  await s.evaluate(()=>{ const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), base=sh.getDataRange().getValues().filter(r=>r[SHC['SHIPMENT ID']]==='S3')[0].slice(); base[SHC['SHIPMENT ID']]='S6'; base[SHC['CONTAINER NO.']]='PDSU1130066'; base[SHC['STATUS']]='AVAILABLE';
    ['PLATE','DRIVER','ASSIGNED AT','TRIP','DISPATCH ID'].forEach(k=>{ if(SHC[k]!==undefined) base[SHC[k]]=''; }); sh.appendRow(base); return load(false); });
  await s.waitForSelector(row('S6')); await s.selectOption(row('S4')+'[data-pa=driver]','JUAN DELA CRUZ');
  ok(/SINGLE TRANSACTION/.test(await txt(row('S4')+'.pa-hint')), 'an empty to the port alone: single transaction'); await s.click(row('S4')+'[data-pa=go]'); await gone('S4');
  await s.evaluate(()=>loadShip(true)); await book('S6',['dest','TALA']); await s.selectOption(row('S6')+'[data-pa=driver]','JUAN DELA CRUZ');
  ok(/DOUBLE TRANSACTION after the return of PDSU1130044/.test(await txt(row('S6')+'.pa-hint')), 'a port trip after it: '+await txt(row('S6')+'.pa-hint'));
  await s.screenshot({ path:'shots/b292-planner-double-detected.png' }); await toasts(); await s.click(row('S6')+'[data-pa=go]'); await gone('S6');
  ok(await s.evaluate(()=>{ const l=dispatchList_(), a=l.find(x=>x.containerNo==='PDSU1130044'), b=l.find(x=>x.containerNo==='PDSU1130066'); return a.pair===b.id&&b.pair===a.id; }), 'saved as one double transaction');
  ok(!(await s.isVisible('#plTabs')), 'Planner holds only the containers without a driver');
  await s.evaluate(()=>go('dispatch')); await s.waitForTimeout(300);
  const pills=async()=>(await txt('#dpPills')).replace(/\s+/g,' ').trim();
  ok(/^ALL 6 STARTED 0 NOT YET STARTED 5$/i.test(await pills()), 'Dispatch has ALL, Started, Not yet started: '+await pills());
  ok(/PDSU1130044/.test(await txt('#dqList')) && !!(await s.$('#dqList [data-pl]')), 'and the line of each driver');
  await s.screenshot({ path:'shots/b293-dispatch.png', fullPage:true });
  await s.evaluate(()=>{ const x=dispatchList_().find(x=>x.containerNo==='PDSU1130044'); dispatchMark_(x.row,{ 'STATUS':'ACCEPTED' }); return load(false); }); await s.waitForTimeout(300);
  ok(/STARTED 1 NOT YET STARTED 4$/i.test(await pills()), 'the driver starts: '+await pills());
  await s.click('#dpPills button:nth-child(2)'); await s.waitForTimeout(150); ok(/PDSU1130044/.test(await txt('#dispatchList')) && !/PDSU1130033/.test(await txt('#dispatchList')), 'Started shows only the started trip');
  await s.click('#dpPills button:nth-child(3)'); await s.waitForTimeout(150); ok(!/PDSU1130044/.test(await txt('#dispatchList').then(t=>t.replace(/after.*/gi,''))) && /PDSU1130033/.test(await txt('#dispatchList')), 'Not yet started shows the others');
  await s.setViewportSize({ width:390, height:844 }); await s.waitForTimeout(200); ok(await s.evaluate(()=>document.documentElement.scrollWidth<=391), 'Dispatch fits a phone'); await s.evaluate(()=>go('plan'));
  await s.setViewportSize({ width:390, height:844 }); await s.waitForTimeout(200);
  ok(await s.evaluate(()=>document.documentElement.scrollWidth<=391), 'on a phone the page does not run off the side'); await s.screenshot({ path:'shots/b295-planner-phone.png' });

  await s.evaluate(()=>{ PLAN_FORM=true; PLAN_PICK_DEST=false; return load(false); }); await s.waitForTimeout(200); await s.evaluate(()=>go('plan'));
  ok(await s.isVisible('#dpFormCard'), 'PLAN_FORM = true: the form is back');
  ok(errs.length===0, 'no page error: '+errs.join(' | '));
  console.log(fails ? ('\n'+fails+' FAILED') : '\nPLANNER 113: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
