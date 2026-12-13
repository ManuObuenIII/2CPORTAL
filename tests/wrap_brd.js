// Looks for text, pills and buttons that are cut off or run past their box, on every screen of the office board and at four widths (wrapcheck.js).
const { chromium } = require('playwright');
const path = require('path');
require('fs').mkdirSync('out/look', { recursive:true });
const wrapCheck = require('./wrapcheck.js');
const LONGNAME = 'MAXIMILIANO ALEJANDRO DELOS SANTOS-VILLANUEVA JR.', LONGPLACE = 'NORTHSTAR CONSOLIDATED FOODS DISTRIBUTION CENTER WAREHOUSE 14, MEYCAUAYAN BULACAN';
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'] });
  const ctx = await b.newContext({ deviceScaleFactor:+process.env.LOOK_DSF||1, viewport:{width:1366,height:860}, timezoneId:'Asia/Manila', geolocation:{latitude:14.7561,longitude:121.0449}, permissions:['microphone','camera','geolocation'] });
  await ctx.addInitScript(()=>{ window.__driverStarts = true; });      // the seed below has the drivers start their own trips
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push('PAGEERR '+e.message)); p.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource|SERVER ERR officeLogin Wrong|SERVER ERR boardBillingReady Choose the client|SERVER ERR boardPayrollMark Say what|SERVER ERR boardDecideWithdrawal Say why|SERVER ERR boardResendRepair MyMekaniko: Unit not found|SERVER ERR boardDepotSave The Tala yard|SERVER ERR boardCreateDispatch A 2×20 return carries two containers|SERVER ERR boardRateSave 2 × 20ft is for empties returned from the Tala yard|SERVER ERR boardCreateDispatch Where is the pickup\?|SERVER ERR boardCreateDispatch \w+ is no longer on the list of available shipments/.test(m.text())) errs.push(m.text()); });
  p.on('dialog', d=>{ console.log('DIALOG', d.message()); d.accept(); });
  const online = process.env.MAP === '1';
  const LF = path.resolve('leaflet');
  await p.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
  await p.route(/googleapis|gstatic|openstreetmap/, r=>r.abort());
  // PDF.js (only used for a PDF the portal did not make) comes from the copy in pdfjs/; pdfjsOff = it cannot be reached
  const PJ = path.resolve('pdfjs'); let pdfjsOff = true;
  await p.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/3\.11\.174\//, r => pdfjsOff ? r.abort() :
    r.fulfill({ path: path.join(PJ, r.request().url().split('/').pop().split('?')[0]), contentType:'text/javascript', headers:{ 'access-control-allow-origin':'*' } }));
  await p.route(/drive\.google\.com\/file\/d\/[^\/]+\/preview/, r => r.fulfill({ contentType:'text/html', body:'<html><body style="font:16px sans-serif;padding:24px">Google Drive preview (stand-in for the test)</body></html>' }));
  await p.goto('file://' + path.resolve('boardtest.html'));
  await p.waitForSelector('#loginView:not([hidden])');
  await p.evaluate(L=>{ __DB.tabs.forEach(t=>t.rows.forEach(r=>r.forEach((v,k)=>{ if(v==='PEDRO SANTOS') r[k]=L; }))); }, LONGNAME);
  // ---- seed: what the drivers did (server calls, same as the phones would make)
  const seed = await p.evaluate(()=>{
    setupPortal();
    let q=0; const qid=()=>'s'+(++q);
    const tok=(id)=>{ const s=loginUser(id,'000000'); changePassword(s.token,'','secret1'); return s.token; };
    const t1=tok('2c-0001'), t2=tok('2c-0002'), t3=tok('2c-0003');
    const H=3600000, M=60000, now=Date.now();
    // photos as a phone sends them: real JPEGs, drawn here so that they look like the documents they stand for
    const mkPhoto=(w,h,lines,sign)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d');
      g.fillStyle='#fbfaf4'; g.fillRect(0,0,w,h); g.strokeStyle='#9ca3af'; g.lineWidth=2; g.strokeRect(14,14,w-28,h-28);
      g.fillStyle='#111827'; lines.forEach((t,i)=>{ g.font=(i?'20px':'bold 30px')+' sans-serif'; g.fillText(t,36,i?80+i*38:64); });
      if(sign){ g.strokeStyle='#1d4ed8'; g.lineWidth=3; g.beginPath(); g.moveTo(60,h-130); g.bezierCurveTo(130,h-210,160,h-70,240,h-140); g.bezierCurveTo(280,h-180,310,h-100,380,h-135); g.stroke(); g.font='18px sans-serif'; g.fillText(sign,60,h-90); }
      return c.toDataURL('image/jpeg',0.72); };
    const scanOf=(pics)=>{ const pages=pics.map(u=>{ const jb=Utilities.base64Decode(u.split(',')[1]), i=jpegInfo_(jb); return {jpeg:jb,w:i.w,h:i.h,comps:i.comps}; });
      const scan=jpegPdfBytes_(pages).map(x=>(x+256)%256), mark='2C Driver Portal photo', other='Office scanner 2000 XL', at=String.fromCharCode.apply(null,scan.slice(0,400)).indexOf(mark);
      for(let i=0;i<mark.length;i++) scan[at+i]=other.charCodeAt(i);
      return scan; };
    const DR=mkPhoto(600,800,['DELIVERY RECEIPT','Consignee: IAN TAN WAREHOUSE','Container: MSKU1234565 · 40ft','420 cartons','Received in good order by:'],'ROD SANTOS');
    const tap=(t,plate,status,at,extra,lat,lon)=>recordStatus(Object.assign({token:t,plate,status,qid:qid(),lat:lat||14.6,lon:lon||120.97,at:new Date(at).toISOString()},status==='Container Out'?{containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{},extra||{}));
    // Juan: finished a two-drop trip yesterday (report sent), now loaded and on the way to a consignee
    let a=now-26*H;
    tap(t1,'NAA 1234','On The Way Pickup',a,{tripType:'PORT_WH',pickup:'MICT',drop:'IAN TAN WAREHOUSE',drop2:'ABC FOODS VALENZUELA'});
    tap(t1,'NAA 1234','At Pickup',a+=40*M); tap(t1,'NAA 1234','Container Out',a+=70*M,{containerNo:'MSKU1234565',size:'40',shippingLine:'MAERSK',sealNo:'ML1'});
    tap(t1,'NAA 1234','On The Way Drop',a+=5*M); tap(t1,'NAA 1234','At Drop',a+=80*M); tap(t1,'NAA 1234','Unloading Start',a+=200*M); tap(t1,'NAA 1234','Unloading End',a+=70*M,{receivedBy:'Rod Santos',photo:{data:DR,type:'image/jpeg'},notes:'Kulang ng 2 karton'});
    tap(t1,'NAA 1234','On The Way Drop',a+=5*M); tap(t1,'NAA 1234','At Drop',a+=45*M); tap(t1,'NAA 1234','Unloading Start',a+=10*M); tap(t1,'NAA 1234','Unloading End',a+=40*M,{receivedBy:'Liza Cruz',noPhotoReason:'Bawal mag-picture sa loob'});
    tap(t1,'NAA 1234','On The Way Empty Return',a+=5*M,{emptyReturnTo:'TALA CONTAINER YARD'}); tap(t1,'NAA 1234','At Empty Return',a+=90*M); tap(t1,'NAA 1234','Container Dropped',a+=15*M);
    const pend=getMyPendingReports(t1)[0];
    recordTripReport({token:t1,qid:qid(),tripId:pend.tripId,plate:'NAA 1234',containerNo:'MSKU1234565',size:'40',tripType:'PORT_WH',pickup:'MICT',drop:'IAN TAN WAREHOUSE',drop2:'ABC FOODS VALENZUELA',budgetReceived:3000,dieselAmount:2400,dieselLiters:40,expenses:[{purpose:'Toll (RFID)',amount:350},{purpose:'Lift on / lift off',amount:400}],notes:'Mahaba ang pila sa MICT'});
    a=now-3*H;
    tap(t1,'NAA 1234','On The Way Pickup',a,{tripType:'TALA_WH',pickup:'TALA CONTAINER YARD',drop:'XYZ TRADING BULACAN'},14.757,121.043);
    tap(t1,'NAA 1234','At Pickup',a+=30*M,null,14.757,121.043); tap(t1,'NAA 1234','Container Out',a+=40*M,{containerNo:'CAAU6556742',size:'40',shippingLine:'MAERSK',sealNo:'X1',forceContainer:true},14.757,121.043);
    tap(t1,'NAA 1234','On The Way Drop',a+=5*M,null,14.78,121.00);
    // Pedro: at the port since 9 hours ago, no update → alert
    a=now-31*H;
    tap(t2,'NBB 5678','On The Way Pickup',a,{tripType:'PORT_TALA',pickup:'ATI SOUTH HARBOR'},14.585,120.968);
    tap(t2,'NBB 5678','At Pickup',a+=50*M,null,14.585,120.968);
    // Mario: SOS + repair request, and a dispatch waiting for him
    sendSos({token:t3,qid:qid(),type:'breakdown',plate:'NCC 9012',lat:14.657,lon:120.984,note:'Pumutok ang gulong sa NLEX Balintawak'});
    PHOTOS_AS_PDF=false;      // a photo from before this version: it stays a JPG
    submitMaintenanceRequest({token:t3,qid:qid(),plate:'NCC 9012',category:'tires',urgency:'down',description:'Pumutok ang kanang gulong sa likod, kailangan ng palit',photos:[{data:DR,type:'image/jpeg'}]});
    PHOTOS_AS_PDF=true;
    // Juan's Digital ID in MANPOWER is a two-page scan in another Drive folder, made by something else than the portal
    __outside('1AbCdEfGhIjKlMnOpQrStUvWxYz012345', Utilities.newBlob(scanOf([mkPhoto(640,400,['2C CRYSTAL TRUCKING','JUAN DELA CRUZ','TRAILER DRIVER','ID no. 2C-0001'],''),
      mkPhoto(640,400,['IN CASE OF EMERGENCY','MARIA DELA CRUZ','0917 000 0099'],'')]),'application/pdf','scan-of-id.pdf'));
    requestCashAdvance({token:t1,qid:qid(),amount:1500,reason:'Pambayad sa tuition',plate:'NAA 1234'});
    sendChat({token:t1,qid:qid(),text:'Boss, mahaba ang pila sa MICT gate 3',plate:'NAA 1234',at:new Date(now-20*M).toISOString()});
    sendChat({token:t2,qid:qid(),text:'Wala pa pong release ang container',plate:'NBB 5678',at:new Date(now-5*M).toISOString()});
    // one message to HR and one in the group of all drivers
    sendChat({token:t1,qid:qid(),text:'Tanong po tungkol sa payslip ko',plate:'NAA 1234',room:'DEPT:HR',at:new Date(now-12*M).toISOString()});
    sendChat({token:t3,qid:qid(),text:'Sarado ang gate 3 ng MICT, sa gate 5 kayo',plate:'NCC 9012',room:'GROUP:DRIVERS',at:new Date(now-8*M).toISOString()});
    // Gate fuel log, typed the way the real FUEL tab is: day first, as text, not in order, with a double entry and a bad odometer
    const fd=(ms)=>{ const x=new Date(ms+8*H), z=(n)=>String(n).padStart(2,'0'); return z(x.getUTCDate())+'/'+z(x.getUTCMonth()+1)+'/'+x.getUTCFullYear()+' '+z(x.getUTCHours())+':'+z(x.getUTCMinutes()); };
    const D=24*H, fuel=__DB.getSheetByName('FUEL').rows;
    [['NAA 1234',40,150,120000],['NAA 1234',20,160,120340],['NAA 1234',12,150,120650],['NAA 1234',4,155,120960],
     ['NBB 5678',38,150,88000],['NBB 5678',21,170,88300],['NBB 5678',21,170,88300],['NBB 5678',9,160,88590],
     ['NCC 9012',35,150,40000],['NCC 9012',18,180,40180],['NCC 9012',6,180,40360],
     ['NDD 3456',36,150,61000],['NDD 3456',15,150,61320],['NDD 3456',3,150,5],
     ['NEE 7890',30,140,72000],['NEE 7890',14,140,72290],['NEE 7890',2,150,72600],
     ['',1,0,''],['NFF 1111',1,'abc',100]].forEach((r,i)=>fuel.push([fd(now-r[1]*D+i*M), r[0], r[2], r[3], 'guard1']));
    return { idle: checkIdleTrips() };
  });
  console.log('   seeded. idle check:', JSON.stringify(seed.idle).slice(0,160));
  await p.fill('#liUser','dispatch'); await p.fill('#liPw','test-pass-1'); await p.click('#liBtn');
  await p.waitForSelector('#appView:not([hidden])'); await p.waitForFunction(()=>!!B.data);
  // more to show: Hustling tractors, a trip to a place with a long name, a yard report, a client, a cash advance
  await p.evaluate(L=>{ boardTruckWorkSet(B.token,'NCC 9012','HUSTLING'); boardTruckWorkSet(B.token,'NBB 5678','HUSTLING');
    try { boardCreateDispatch(B.token,{plate:'NCC 9012',tripType:'PORT_WH',pickup:'MICT',drop:L,containerNo:'TGHU5550063',size:'40',shippingLine:'EVERGREEN MARINE CORPORATION',client:L,notes:'Gate 3, hanapin si Rod. Tumawag muna bago pumasok sa compound.'}); } catch(e) { console.log('seed dispatch: '+e.message); }
    try { boardClientSave(B.token,{name:L,aka:'Northstar Meycauayan',address:'Km 18 MacArthur Highway, Barangay Saluysoy, Meycauayan City, Bulacan 3020',contact:'Ms. Maria Concepcion Villanueva-Santos, logistics'}); boardClientTrack(B.token,L,'make','BROKER'); boardClientTrack(B.token,L,'make','CLIENT'); } catch(e) { console.log('seed client: '+e.message); }
  }, LONGPLACE);
  await p.click('#refreshBtn'); await p.waitForTimeout(600);
  const SCREENS = await p.$$eval('#nav button[data-go]', bs=>bs.filter(b=>!b.hidden).map(b=>b.getAttribute('data-go')));
  const WIDTHS = (process.env.WIDTHS||'1366,1024,820,390').split(',').map(Number), ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const IGN = '.leaflet-container, #toastRoot, .toast, #nBell, .gc-fab';
  const found = {}, note = (where, w, list)=>list.forEach(f=>{ const k=f.kind+' | '+f.el+' | in '+f.box; (found[k]=found[k]||{ text:f.text, px:f.px, at:[] }).at.push(where+'@'+w); });
  const settle = ()=>p.waitForTimeout(450);
  for (const w of WIDTHS) {
    await p.setViewportSize({ width:w, height: w<500 ? 844 : 860 });
    for (const sc of SCREENS) { if (ONLY && ONLY.indexOf(sc)<0) continue;
      await p.evaluate(n=>go(n), sc); await settle();
      if (sc==='ship' && !(await p.evaluate(()=>window.__shipSeeded))) { await p.waitForFunction(()=>SP.data && !SP.busy);
        await p.setInputFiles('#spFile', path.resolve('sample/Tala_yard_report_SAMPLE.xlsx')); await p.waitForSelector('#spPrev:not([hidden])'); await p.click('#spAdd'); await p.waitForFunction(()=>SP.data && SP.data.available.length>0 && !SP.busy); await p.evaluate(()=>{ window.__shipSeeded=1; }); await settle(); }
      note(sc, w, await p.evaluate(wrapCheck, { ignore:IGN, dots:!!process.env.DOTS }));
      if (process.env.SHOTS) await p.screenshot({ path:'out/look/wrap-'+sc+'-'+w+'.png', fullPage:true });
    }
    // windows and panels
    const POP = [ ['live', '#flCards .fc-actions button[data-budget]', 'budget'], ['live', '#flCards .who-link', 'profile'], ['rates', '#rtClients button[data-ctrack]', 'tracking'], ['rates', '#rtClients button[data-cedit]', 'client'],
                  ['ca', '#caList button[data-ok], button[data-ok]', 'ca'], ['live', '#bellBtn', 'bell'], ['live', '#menuBtn', 'menu'], ['live', '.gc-fab, #chatFab', 'chat'], ['live', '#flView button[data-v="table"]', 'fleet-table'], ['live', 'button.st-time', 'time'], ['live', '#flView button[data-v="cards"]', 'fleet-cards'],
                  ['dispatch', '#dpCont', 'dispatch-containers'], ['users', '#usList button, #usDrivers button', 'user'], ['payroll', '#pyList tr[data-n], #pyList button', 'payroll-row'], ['trips', '#reportList tr[data-i], #reportList button', 'trip'] ];
    for (const [sc, sel, name] of POP) { if (ONLY && ONLY.indexOf(name)<0 && ONLY.indexOf(sc)<0) continue;
      await p.evaluate(n=>go(n), sc); await settle();
      const el = p.locator(sel).first(); if (!(await el.count()) || !(await el.isVisible())) { console.log('   (no '+name+' to open at '+w+')'); continue; }
      await el.click(); await settle();
      note('window:'+name, w, await p.evaluate(wrapCheck, { ignore:IGN, dots:!!process.env.DOTS }));
      if (process.env.SHOTS) await p.screenshot({ path:'out/look/wrap-win-'+name+'-'+w+'.png' });
      await p.keyboard.press('Escape'); await p.evaluate(()=>{ try { closeModal(); } catch(e) {} document.body.classList.remove('menu-open'); const bp=document.getElementById('bellPanel'); if (bp) bp.hidden=true; try { toggleChat(false); } catch(e) {} }); await p.waitForTimeout(150);
    }
  }
  const keys = Object.keys(found).sort();
  keys.forEach(k=>{ const f=found[k], at=f.at; console.log('  '+k+'\n      "'+f.text+'" · '+f.px+' px · '+(at.length>6 ? at.slice(0,6).join(' ')+' … ('+at.length+')' : at.join(' '))); });
  console.log(keys.length ? '\n'+keys.length+' PLACES where text is cut or runs past its box' : '\nNO TEXT CUT OR PAST ITS BOX on '+SCREENS.length+' screens at '+WIDTHS.join(', ')+' px');
  console.log('ERRORS', JSON.stringify(errs.slice(0,6)));
  await b.close();
  process.exit(keys.length ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
