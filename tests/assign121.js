// Update 121 (December 28): Step 1 of Planner, Assign driver: the empty on the trailer of the driver below the planned import. Available (pre-advised): back to
// a port or a CY; No Preadvise: to TCSI, with an outgoing empty of TCSI; the drivers filtered by it; the place on the driver's phone.
// Run: python3 build.py && node assign121.js   (pictures shots/b330 to b332)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{ width:1440, height:900 }, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','112','113','120','121'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs = [];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  console.log(await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false; DISPATCH_CHAT=true;
    const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), at=n=>{ const d=new Date(Date.now()+n*86400000); d.setHours(6,0,0,0); return d; };
    const add=(id,no,kind,n,dest)=>{ const r=SHIP_HEADERS.map(()=>''), set=(k,v)=>{ r[SHC[k]]=v; };
      set('ADDED AT',new Date()); set('SHIPMENT ID',id); set('KIND',kind); set('CONTAINER NO.',no); set('SIZE','40'); set('SHIPPING LINE','SAMPLE LINE'); set('CLIENT','SAMPLE CLIENT'); set('STATUS','AVAILABLE');
      if (kind==='LOADED') { set('SOURCE','INCOMING'); set('PORT','ATI South Harbor'); set('TRIP TO','TCSI'); } else { set('DESTINATION',dest); set('LCT',at(5)); }
      if (n) set('BOOKING AT',at(n)); sh.appendRow(r); };
    add('S1','ASGU1210011','LOADED',1); add('S2','ASGU1210022','LOADED',2); add('S3','ASGU1210033','LOADED',3); add('E1','ASGU1210044','EMPTY',2,'MICT'); add('E2','ASGU1210055','EMPTY',0,'MICT');
    const m=master_(), names=['JUAN DELA CRUZ','PEDRO SANTOS'], st=ownSheet_(STATUS_SHEET, STATUS_HEADERS), pa=ownSheet_(PADV_SHEET, PADV_HEADERS), out=[];
    names.forEach((n,i)=>{ const plate=plateFor_(n,m), no='ASGU121009'+i, d=dispatchCreate_('x',{ driver:n, plate, work:'BYAHERO', tripType:'PORT_WH', pickup:PORTS[0], drop:'SAMPLE WAREHOUSE', containerNo:no, size:'40', shippingLine:'SAMPLE LINE' },null);
      dispatchMark_(d.row,{ 'STATUS':'ACCEPTED', 'TRIP ID':'T-121-'+i });
      const r=STATUS_HEADERS.map(()=>''), set=(k,v)=>{ if (SC[k]===undefined) throw new Error('no column '+k); r[SC[k]]=v; }; set('TIMESTAMP',new Date(Date.now()-600000)); set('PLATE',plate); set('DRIVER',n); set('STATUS',S.UNLOAD_END); set('TRIP ID','T-121-'+i); set('TRIP TYPE','PORT_WH'); set('PICKUP',PORTS[0]); set('DROP / CONSIGNEE','SAMPLE WAREHOUSE'); set('CONTAINER NO.',no); set('SIZE','40'); set('SHIPPING LINE','SAMPLE LINE'); set('CARGO','EMPTY'); st.appendRow(r); out.push(n+' '+plate); });
    const r=PADV_HEADERS.map(()=>''); r[PAC['PA ID']]='PA-1'; r[PAC['ADDED AT']]=new Date(); r[PAC['CONTAINER NO.']]='ASGU1210090'; r[PAC['LCT']]=at(4); r[PAC['LCT SAVED AT']]=new Date(); r[PAC['RETURN TO']]='SAMPLE CY'; pa.appendRow(r);
    return out.join(', ')+' | '+PORTS.join(', ')+' | '+(m.returnDepots||[]).join(', '); }));
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])');
  await s.evaluate(()=>go('plan')); await s.waitForSelector('#planList tr[data-ship="S1"]');
  const row = id => '#planList tr[data-ship="'+id+'"] ', txt = q => s.innerText(q).then(t=>t.replace(/\s+/g,' ').trim()), pick = (id,k,v) => s.selectOption(row(id)+'[data-pa='+k+']', v);
  const gone = id => s.waitForFunction(i=>!document.querySelector('#planList tr[data-ship="'+i+'"]') && !loading, id, { timeout:10000 }), disp = no => s.evaluate(n=>dispatchList_().filter(x=>x.containerNo===n&&x.status!=='CANCELLED').map(d=>({ type:d.tripType, driver:d.driver, drop:d.drop, back:d.emptyReturnTo }))[0]||null, no);
  const phone = i => s.evaluate(i=>statusOut_(latestOf_(plateFor_(i ? 'PEDRO SANTOS' : 'JUAN DELA CRUZ', master_()))).emptyReturnTo, i);
  ok(/All drivers Available 1 · Port 0 · CY 1 No Preadvise 1/.test(await txt('.pa-seg')), 'the drivers by the empty on their trailer: '+await txt('.pa-seg'));
  const opts = () => s.$$eval(row('S1')+'[data-pa=driver] option', l=>l.map(o=>o.value).filter(Boolean).join());
  await s.click('.pa-seg [data-mf="NO"]'); ok(await opts()==='PEDRO SANTOS', 'No Preadvise: '+await opts()); await s.click('.pa-seg [data-mf="CY"]'); ok(await opts()==='JUAN DELA CRUZ', 'Available, CY: '+await opts()); await s.click('.pa-seg [data-mf="ALL"]');
  // Available
  await pick('S1','driver','JUAN DELA CRUZ'); let t = await txt(row('S1')+'.pa-mt'); const cy = await s.inputValue(row('S1')+'[data-pa=ret]');
  ok(/ASGU1210090/.test(t) && /AVAILABLE/.test(t) && cy && await s.$$eval(row('S1')+'[data-pa=ret] optgroup', l=>l.map(x=>x.label).join())==='Port,CY' && !(await s.$(row('S1')+'[data-pa=out]')), 'Available: port or CY, set to the pre-adviser\'s place '+cy+': '+t);
  // No Preadvise
  await pick('S2','driver','PEDRO SANTOS'); t = await txt(row('S2')+'.pa-mt'); ok(/ASGU1210091/.test(t) && /NO PREADVISE/.test(t) && !(await s.$(row('S2')+'[data-pa=ret] optgroup')) && await s.$$eval(row('S2')+'[data-pa=out] option', l=>l.length)===3, 'No Preadvise: to TCSI, with the outgoing empties: '+t);
  await pick('S2','out','E1'); ok(/DOUBLE TRANSACTION after the return of ASGU1210044/.test(await txt(row('S2')+'.pa-hint')), 'with an outgoing empty it is a double transaction'); await s.screenshot({ path:'shots/b330-planner-assign-driver.png' });
  await s.click(row('S1')+'[data-pa=go]'); await gone('S1'); let d = await disp('ASGU1210090'); ok(d.back.toUpperCase()===cy.toUpperCase() && (await disp('ASGU1210011')).driver==='JUAN DELA CRUZ' && (await phone(0)).toUpperCase()===cy.toUpperCase(), 'saved: the import, the return place, also on the phone: '+JSON.stringify(d)+' '+await phone(0));
  await s.click(row('S2')+'[data-pa=go]'); await gone('S2'); d = await disp('ASGU1210044'); const said = await s.evaluate(()=>[...document.querySelectorAll('.toast')].map(x=>x.textContent).join(' '));
  ok(d && d.type==='TALA_PORT' && d.driver==='PEDRO SANTOS' && /TALA/.test((await disp('ASGU1210091')).back), 'TCSI, then the outgoing empty, then the import: '+said);
  ok(await s.evaluate(()=>{ const l=dispatchList_(), i=l.findIndex(x=>x.containerNo==='ASGU1210044'), j=l.findIndex(x=>x.containerNo==='ASGU1210022'); return i<j && l[i].pair===l[j].id && l[j].pair===l[i].id; }), 'the outgoing comes first, and the two are one double transaction');
  ok(true===await s.evaluate(()=>{ const x=JSON.stringify(tab_(CHAT_SHEET).getDataRange().getValues()); return /Ibalik ang empty na ASGU1210091/.test(x) || x.slice(-600); }), 'the driver is told in the chat');
  // refusals and undo
  const err = p => s.evaluate(p=>{ try { boardPlanAssign(B.token,p); return ''; } catch (e) { return e.message; } }, p), imp = { driver:'PEDRO SANTOS', work:'HUSTLING', tripType:'PORT_TALA', pickup:'ATI South Harbor', drop:'', containerNo:'ASGU1210033', shipId:'S3' };
  ok(/no longer available/.test(await err({ trip:imp, empty:{ no:'ASGU1210091', to:'TCSI' }, outId:'E1' })), 'an outgoing empty that was given already is refused');
  ok(/has changed/.test(await err({ trip:imp, empty:{ no:'ASGU1210099', to:'TCSI' } })) && /from the list/.test(await err({ trip:imp, empty:{ no:'ASGU1210091', to:'SOMEWHERE ELSE' } })), 'another container, or a place that is not on the lists: refused');
  const e3 = await err({ trip:Object.assign({}, imp, { tripType:'PORT_TALA', pickup:'' }), empty:{ no:'ASGU1210091', to:'TCSI' }, outId:'E2' }); ok(/pickup/.test(e3) && !(await disp('ASGU1210055')) && await s.evaluate(()=>shipState_(shipRows_().find(x=>x.id==='E2'), shipDispatches_()))==='AVAILABLE', 'an import that is refused leaves nothing behind: '+e3);
  await s.evaluate(()=>{ const st=tab_(STATUS_SHEET), v=st.getDataRange().getValues(), r=v[v.length-1].slice(); r[SC['TIMESTAMP']]=new Date(); r[SC['STATUS']]=S.OTW_EMPTY; r[SC['EMPTY RETURN TO']]=TALA_YARD_NAME; st.appendRow(r); return load(false); });
  await pick('S3','driver','PEDRO SANTOS'); t = await txt(row('S3')+'.pa-mt'); ok(/ON THE WAY/.test(t) && !(await s.$(row('S3')+'[data-pa=ret]')), 'on the way already: only said: '+t);
  await s.setViewportSize({ width:390, height:844 }); await s.waitForTimeout(300); ok(await s.evaluate(()=>document.documentElement.scrollWidth<=391), 'a phone: no sideways scroll'); await s.screenshot({ path:'shots/b331-planner-phone.png' });
  ok(errs.length===0, 'no page error: '+errs.join(' | '));
  await b.close(); console.log(fails ? fails+' FAILED' : 'ALL PASSED'); process.exit(fails?1:0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,6).join('\n')); process.exit(1); });
