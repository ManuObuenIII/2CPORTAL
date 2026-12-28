// Update 122 (December 28): the planner works on Fleet: Return and Import under the container of each tractor.
// Run: python3 build.py && node fleet122.js   (pictures shots/b340 to b343)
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
  await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false; DISPATCH_CHAT=true;
    const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), at=n=>{ const d=new Date(Date.now()+n*86400000); d.setHours(6,0,0,0); return d; };
    const add=(id,no,kind,n,dest)=>{ const r=SHIP_HEADERS.map(()=>''), set=(k,v)=>{ r[SHC[k]]=v; };
      set('ADDED AT',new Date()); set('SHIPMENT ID',id); set('KIND',kind); set('CONTAINER NO.',no); set('SIZE','40'); set('SHIPPING LINE','SAMPLE LINE'); set('CLIENT','SAMPLE CLIENT'); set('STATUS','AVAILABLE');
      if (kind==='LOADED') { set('SOURCE','INCOMING'); set('PORT','ATI South Harbor'); if (dest) set('TRIP TO',dest); } else { set('DESTINATION',dest); set('LCT',at(5)); }
      if (n) set('BOOKING AT',at(n)); sh.appendRow(r); };
    add('S1','ASGU1220011','LOADED',1,'TCSI'); add('S2','ASGU1220022','LOADED',2,'TCSI'); add('S3','ASGU1220033','LOADED',3,''); add('E1','ASGU1220044','EMPTY',2,'MICT'); add('E2','ASGU1220055','EMPTY',2,'MICT');
    const m=master_(), pa=ownSheet_(PADV_SHEET, PADV_HEADERS), st=ownSheet_(STATUS_SHEET, STATUS_HEADERS);
    ['JUAN DELA CRUZ','PEDRO SANTOS'].forEach((n,i)=>{ const plate=plateFor_(n,m), no='ASGU122009'+i, d=dispatchCreate_('x',{ driver:n, plate, work:'BYAHERO', tripType:'PORT_WH', pickup:PORTS[0], drop:'SAMPLE WAREHOUSE', containerNo:no, size:'40', shippingLine:'SAMPLE LINE' },null);
      dispatchMark_(d.row,{ 'STATUS':'ACCEPTED', 'TRIP ID':'T-122-'+i });
      const r=STATUS_HEADERS.map(()=>''), set=(k,v)=>{ if (SC[k]===undefined) throw new Error('no column '+k); r[SC[k]]=v; }; set('TIMESTAMP',new Date(Date.now()-600000)); set('PLATE',plate); set('DRIVER',n); set('STATUS',S.UNLOAD_END); set('TRIP ID','T-122-'+i); set('TRIP TYPE','PORT_WH'); set('PICKUP',PORTS[0]); set('DROP / CONSIGNEE','SAMPLE WAREHOUSE'); set('CONTAINER NO.',no); set('SIZE','40'); st.appendRow(r);
      const L=ownSheet_(LIVE_SHEET, LIVE_HEADERS), l=LIVE_HEADERS.map(()=>''); l[0]=plate; l[1]=n; l[2]=S.UNLOAD_END; l[3]='EMPTY'; l[4]=no; l[5]='SAMPLE WAREHOUSE'; l[9]=new Date(Date.now()-600000); L.appendRow(l); });
    const r=PADV_HEADERS.map(()=>''); r[PAC['PA ID']]='PA-1'; r[PAC['ADDED AT']]=new Date(); r[PAC['CONTAINER NO.']]='ASGU1220090'; r[PAC['LCT']]=at(4); r[PAC['LCT SAVED AT']]=new Date(); r[PAC['RETURN TO']]='MICT'; pa.appendRow(r);
    const U=tab_('USERNAME'); U.appendRow(['disp2','test-pass-7','Dispatcher','','owner@example.com','Dina Dispatch','','']); U.appendRow(['plan2','test-pass-8','Operation','','owner@example.com','Rey Planner','','']); CacheService.getScriptCache().remove('2c_office_roles_v1'); });
  const T='test-pass-';
  await s.fill('#liUser','dispatch'); await s.fill('#liPw',T+'1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForSelector('#liveTable .fp');
  const vis = q => s.$eval(q, x=>getComputedStyle(x).display!=='none' && !x.hidden), cell = p => s.innerText('#liveTable .fp[data-drv="'+p+'"]').then(t=>t.replace(/\s+/g,' ').trim()), q = (p,k) => '#liveTable .fp[data-drv="'+p+'"] '+k;
  const shot = async f => { await s.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); await s.screenshot({ path:'shots/'+f+'.png' }); }, idle = () => s.waitForFunction(()=>!loading && !Object.keys(FLP).length, null, { timeout:15000 });
  const disp = no => s.evaluate(n=>dispatchList_().filter(x=>x.containerNo===n&&x.status!=='CANCELLED').map(d=>({ type:d.tripType, driver:d.driver, back:d.emptyReturnTo, status:d.status, pair:d.pair, id:d.id }))[0]||null, no);
  const J='JUAN DELA CRUZ', P='PEDRO SANTOS', M='MARIO REYES';
  ok(!(await vis('#navPlan')) && !(await vis('#nav [data-go=dispatch]')) && await vis('#nav [data-go=live]'), 'the menu has Fleet, no Planner and no Dispatch');
  const heads = await s.$$eval('#liveTable th', l=>l.map(x=>x.textContent).join('|')); ok(/Container\|Pick-up\|Drop-off/.test(heads) && !/Going to/.test(heads), 'columns: '+heads);
  ok(await s.$$eval('#liveTable tr.click', l=>l.length)===3 && await s.$$eval('#liveTable .fp select', l=>l.length)===6, 'one row per tractor, two lists in each');
  let t = await cell(J); ok(/ASGU1220090 AVAILABLE/.test(t), 'pre-advised empty: AVAILABLE'); t = await cell(P); ok(/ASGU1220091 NO PREADVISE/.test(t), 'the other: NO PREADVISE');
  ok(await s.$eval('#liveTable tr.click', x=>/Unloading End|UNLOADED|Unloaded/i.test(x.querySelector('.fl-cont').innerText)), 'the container it is on has the status of the driver');
  ok(await s.$$eval(q(P,'select[data-fps=ret] option'), l=>l.map(o=>o.textContent).join('|')).then(x=>/TCSI \(approve grounding\)/.test(x) && !/MICT/.test(x)), 'No Preadvise: only TCSI');
  ok(await s.$$eval(q(J,'select[data-fps=imp] option'), l=>l.some(o=>/ASGU1220033/.test(o.textContent) && o.disabled && /pick its trip on Booking/.test(o.textContent))), 'an import with no trip picked is greyed with the reason');
  await shot('b340-fleet-plan');
  // return and import together
  await s.selectOption(q(J,'select[data-fps=ret]'),{ label:'ASGU1220090 → MICT (pre-advised)' }); await s.selectOption(q(J,'select[data-fps=imp]'),'S1');
  ok(!(await disp('ASGU1220011')) && !(await s.$(q(P,'select[data-fps=imp] option[value=S1]'))), 'nothing is sent before Assign, and the other rows no longer offer it'); await s.evaluate(()=>renderLive()); ok(await s.inputValue(q(J,'select[data-fps=imp]'))==='S1', 'a repaint keeps the pick'); await shot('b341-fleet-picked');
  await s.click(q(J,'[data-fp=go]')); await idle(); let d = await disp('ASGU1220011'); ok(d && d.driver===J && /MICT/.test((await disp('ASGU1220090')).back), 'Assign: the return and the import'); t = await cell(J); ok(/ASGU1220011 ATI South Harbor → .* (PLANNED|NOT YET STARTED)/i.test(t) && /ASGU1220090 to MICT TO RETURN/.test(t), 'each container has its status: '+t.slice(0,300));
  // no preadvise → grounding; take back
  await s.selectOption(q(P,'select[data-fps=ret]'),{ index:1 }); await s.click(q(P,'[data-fp=go]')); await idle(); ok(/WAITS FOR CY CONTROLLER/.test(await cell(P)) && /TALA/.test((await disp('ASGU1220091')).back), 'grounding approved: WAITS FOR CY CONTROLLER');
  await s.selectOption(q(P,'select[data-fps=ret]'),''); await s.click(q(P,'[data-fp=go]')); await idle(); ok(!(await disp('ASGU1220091')).back && /NO PREADVISE/.test(await cell(P)), 'the return taken back');
  // no trip: an empty of TCSI with an import = double
  await s.selectOption(q(M,'select[data-fps=ret]'),'s:E1'); await s.selectOption(q(M,'select[data-fps=imp]'),'S2'); await s.click(q(M,'[data-fp=go]')); await idle(); d = await disp('ASGU1220044'); const e = await disp('ASGU1220022'); ok(d && e && d.driver===M && d.pair===e.id && e.pair===d.id, 'an empty of TCSI and an import: one double transaction: '+await cell(M)); await shot('b342-fleet-planned');
  await s.click(q(M,'.fp-r:nth-child(2) [data-fp=cancel]')); ok(!!(await disp('ASGU1220022')), 'cancel asks once'); await s.click(q(M,'.fp-r:nth-child(2) [data-fp=cancel]')); await s.waitForFunction(()=>!loading && !dispatchList_().some(x=>x.containerNo==='ASGU1220022'&&x.status!=='CANCELLED')); await s.waitForTimeout(300); ok(!(await disp('ASGU1220022')), 'cancelled, and free again: '+await s.$$eval(q(J,'select[data-fps=imp] option'), l=>l.some(o=>o.value==='S2')));
  // Trip list
  await s.click('#flTrips'); ok(await vis('#flTabs') && await s.$eval('[data-tab=dispatch]', x=>!x.hidden) && /ASGU1220044/.test(await s.innerText('[data-tab=dispatch]')), 'Trip list opens the lists of Dispatch'); await s.click('#flTabs button'); ok(await vis('#liveTable'), 'and back to Fleet');
  // a phone: cards with the same lists
  await s.evaluate(()=>{ B.fleet.set=false; }); await s.setViewportSize({ width:390, height:844 }); await s.evaluate(()=>renderLive()); ok(await s.$$eval('#flCards .fp', l=>l.length)===3 && await s.evaluate(()=>document.documentElement.scrollWidth<=391), 'a phone: the cards have the lists, no sideways scroll'); await shot('b343-fleet-phone'); await s.setViewportSize({ width:1440, height:900 });
  // only the planner
  const tryAs = (u,p) => s.evaluate(([u,p])=>{ const k=officeLogin(u,p).token, d=boardData(k), r={ planner:d.planner, err:'' }; try { boardCreateDispatch(k,{}); } catch (x) { r.err=x.message; } try { boardCancelDispatch(k,'DP-NONE'); } catch (x) { r.c=x.message; } return r; }, [u,p]);
  let a1 = await tryAs('disp2',T+'7'); ok(a1.planner===false && /Only the planner/.test(a1.err) && /Only the planner/.test(a1.c), 'a Dispatcher account cannot change the containers'); a1 = await tryAs('plan2',T+'8'); ok(a1.planner===false, 'Operation without Planner chosen: no');
  await s.evaluate(()=>{ const L='live, plan, dispatch, ship', put=(u,v)=>{ const r=USCR_HEADERS.map(()=>''); r[0]=u; r[1]=L; r[2]=new Date(); r[3]='x'; r[4]=v; ownSheet_(USCR_SHEET,USCR_HEADERS).appendRow(r); }; put('plan2','none'); put('disp2','plan'); try { CacheService.getScriptCache().remove(USCR_CACHE); } catch (e) {} uscrMemo_=null; });
  a1 = await tryAs('plan2',T+'8'); ok(a1.planner===true && !/Only the planner/.test(a1.err), 'Planner on Edit: yes ('+a1.err+')'); a1 = await tryAs('disp2',T+'7'); ok(a1.planner===false && /Only the planner/.test(a1.err), 'Planner on View: no');
  await s.evaluate(async p=>{ B.token=officeLogin('disp2',p).token; B.fleet.set=true; B.fleet.view='table'; await load(false); }, T+'7'); ok(await s.$$eval('#liveTable .fp select, #liveTable .fp button', l=>l.length)===0 && /ASGU1220011/.test(await s.innerText('#liveTable')), 'the others see the containers and their status, with nothing to change'); await shot('b344-fleet-view');
  ok(errs.length===0, 'no page error: '+errs.join(' | '));
  await b.close(); console.log(fails ? fails+' FAILED' : 'ALL PASSED'); process.exit(fails?1:0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,6).join('\n')); process.exit(1); });
