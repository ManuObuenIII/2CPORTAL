// Update 134 (December 29): on Pre-adviser, where each container is: on a trailer, or grounded at Tala.
// Run: python3 build.py && node place134.js   (pictures shots/b430 to b432)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  for (const phone of [false, true]) {
    const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport: phone ? { width:390, height:844 } : { width:1366, height:900 }, timezoneId:'Asia/Manila', isMobile:phone, hasTouch:phone });
    await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101'].forEach(n=>{ window['__step'+n]=true; }); });
    const s = await c.newPage(), errs = [];
    s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
    await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
    await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
    await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
      tab_('USERNAME').appendRow(['pre1','test-pass-11','PRE-ADVISER','','owner@example.com','Pre Lia','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
      const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), ago=h=>new Date(Date.now()-h*3600000), N=window.N=i=>'PVDU13400'+('0'+i).slice(-2);
      for (let i=1;i<=11;i++) { const r=SHIP_HEADERS.map(()=> ''), set=(k,v)=>{ r[SHC[k]]=v; }; set('ADDED AT',ago(140)); set('SHIPMENT ID','PS-'+i); set('KIND','LOADED'); set('CONTAINER NO.',N(i)); set('SIZE','40'); set('SHIPPING LINE','SITC'); set('CLIENT','SAMPLE CLIENT'); set('STATUS','GONE'); set('PORT','MICT'); set('SOURCE','INCOMING'); set('OUT AT',ago(120)); sh.appendRow(r); }
      const T=ownSheet_(STATUS_SHEET, STATUS_HEADERS), st=(h,plate,status,i,type,drop,back,ch)=>{ const v=STATUS_HEADERS.map(()=> ''), o={'TIMESTAMP':ago(h),'PLATE':plate,'DRIVER':'JUAN TEST','STATUS':status,'TRIP ID':'T-'+i,'TRIP TYPE':type,'PICKUP':'MICT','DROP / CONSIGNEE':drop,'CONTAINER NO.':N(i),'SIZE':'40','EMPTY RETURN TO':back||'','TRAILER / CHASSIS':ch||''}; for (const k in o) v[SC[k]]=o[k]; return v; };
      const rows=[st(119,'PDV 1',S.CONTAINER_OUT,1,'PORT_WH','SAMPLE WAREHOUSE','SAMPLE CY','CH-77'), st(100,'PDV 1',S.UNLOAD_END,1,'PORT_WH','SAMPLE WAREHOUSE','SAMPLE CY','CH-77'),      // 1: empty, still on the trailer
        st(110,'PDV 2',S.CONTAINER_OUT,2,'PORT_TALA',TALA_YARD_NAME), st(108,'PDV 2',S.DROPPED,2,'PORT_TALA',TALA_YARD_NAME),      // 2: dropped at Tala, on the map
        st(106,'PDV 2',S.CONTAINER_OUT,3,'PORT_TALA',TALA_YARD_NAME), st(105,'PDV 2',S.DROPPED,3,'PORT_TALA',TALA_YARD_NAME),      // 3: dropped at Tala days ago, not on the map
        st(3,'PDV 3',S.CONTAINER_OUT,4,'PORT_TALA',TALA_YARD_NAME), st(2,'PDV 3',S.DROPPED,4,'PORT_TALA',TALA_YARD_NAME),      // 4: dropped at Tala just now
        st(90,'PDV 4',S.CONTAINER_OUT,5,'PORT_WH','SAMPLE WAREHOUSE','SAMPLE CY'), st(20,'PDV 4',S.CONTAINER_OUT,6,'PORT_TALA',TALA_YARD_NAME), st(19,'PDV 4',S.AT_DROP,6,'PORT_TALA',TALA_YARD_NAME)];      // 5: its tractor went on with 6; 6: at Tala, on the trailer
      rows.sort((a,b)=>a[0]-b[0]).forEach(v=>T.appendRow(v));
      const Y=ownSheet_(CY_SHEET, CY_HEADERS), cy=(i,o)=>{ const v=CY_HEADERS.map(()=> ''), d=Object.assign({'CY ID':'CY'+i,'CONTAINER NO.':N(i),'SIZE':'40','STATUS':'IN','IN AT':ago(60)},o); for (const k in d) v[CYC[k]]=d[k]; Y.appendRow(v); };
      cy(7,{}); cy(8,{ 'STATUS':'OUT','OUT AT':ago(1),'OUT PLATE':'PDV 8','OUT DRIVER':'PEDRO TEST' }); cy(9,{ 'STATUS':'CANCELLED' });      // 7: grounded, 8: loaded on a truck, 9: taken back; 10: nothing; 11: on the map only
      ymWrite_([{ b:1,l:2,t:1,no:N(2),mark:'',at:ago(5),by:'Emil' },{ b:3,l:4,t:1,no:N(11),mark:'',at:ago(5),by:'Emil' },{ b:3,l:4,t:2,no:N(8),mark:'',at:ago(50),by:'Emil' }]); });
    await s.fill('#liUser','pre1'); await s.fill('#liPw','test-pass-11'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(()=>B.data && !$('navPreadv').hidden);
    await s.evaluate(()=>go('preadv')); await s.waitForSelector('#pvList .pv-item');
    await s.click('#pvSeg button[data-f="ALL"]');
    const item = i => '#pvList .pv-item[data-no="PVDU13400'+('0'+i).slice(-2)+'"]', pill = async i => (await s.textContent(item(i)+' .pv-place')), where = async i => { const e = await s.$(item(i)+' .pv-where'); return e ? e.textContent() : ''; };
    const got = (i, p) => s.waitForFunction(([q,p])=>{ const e=document.querySelector(q+' .pv-place'); return e && e.textContent===p; }, [item(i),p], { timeout:8000 }).catch(()=>{});
    const is = async (i, p, re, m) => { const a = await pill(i), w = await where(i); ok(a===p && re.test(w), m+' → '+a+' | '+w); };
    await is(1,'ON A TRAILER',/PDV 1 · chassis CH-77 · JUAN TEST · .*the driver\)/,'empty at the warehouse, not dropped yet');
    await is(2,'GROUNDED AT TALA',/BAY 1 L2 T1 .*the yard map/,'dropped at Tala and on the yard map');
    await is(3,'CHECK THE PLACE',/dropped it at Tala .* not on the yard map/,'dropped at Tala days ago, not on the map');
    await is(4,'GROUNDED AT TALA',/the driver\)/,'dropped at Tala two hours ago, not placed on the map yet');
    await is(5,'CHECK THE PLACE',/tractor carried PVDU1340006 after that/,'its tractor went on with another container');
    await is(6,'ON A TRAILER',/PDV 4 .*at Tala/,'at Tala, not grounded yet');
    await is(7,'GROUNDED AT TALA',/the CY checker/,'Date in of the checker');
    await is(8,'ON A TRAILER',/PDV 8 · PEDRO TEST · out of Tala .*the CY checker/,'Date out of the checker, whatever the old spot says');
    await is(9,'PLACE NOT RECORDED',/^$/,'a Date in that was taken back does not count');
    await is(10,'PLACE NOT RECORDED',/^$/,'nothing known');
    await is(11,'GROUNDED AT TALA',/BAY 3 L4 T1/,'only on the yard map');
    ok((await s.$$eval('#pvPlaceSeg button', l=>l.map(x=>x.textContent).join('|')))==='On a trailer 3|Grounded at Tala 4|Check the place 2|Place not recorded 2', 'the counts: '+await s.textContent('#pvPlaceSeg'));
    ok((await s.evaluate(()=>document.documentElement.scrollWidth - window.innerWidth))<=1, 'no sideways scroll'); await s.evaluate(()=>$('pvCard').scrollIntoView()); await s.screenshot({ path:'shots/'+(phone?'b431-places-phone':'b430-places')+'.png' });
    await s.click('#pvPlaceSeg button[data-pl="TRAILER"]'); ok((await s.$$('#pvList .pv-item')).length===3, 'only those on a trailer'); await s.click('#pvPlaceSeg button[data-pl="TRAILER"]'); ok((await s.$$('#pvList .pv-item')).length===11, 'pressed again: all');
    // typed by the office
    await s.click(item(10)+' [data-pv="place"]'); await s.click('#pvSave'); ok(/Choose where/.test(await s.textContent('#pvMsg')), 'a place has to be chosen');
    ok(!(await s.isVisible('#pvPlate')), 'the plate is asked only for a trailer'); await s.selectOption('#pvWhere','TRAILER'); await s.fill('#pvPlate','pdv 9'); if (!phone) await s.screenshot({ path:'shots/b432-set-the-place.png' });
    await s.click('#pvSave'); await s.waitForFunction(()=>!document.querySelector('#modalRoot .modal')); await got(10,'ON A TRAILER'); await is(10,'ON A TRAILER',/PDV 9 .*Pre Lia/,'typed by the office');
    await s.click(item(10)+' [data-pv="place"]'); await s.selectOption('#pvWhere','OFF'); await s.click('#pvSave'); await s.waitForFunction(()=>!document.querySelector('#modalRoot .modal')); await got(10,'PLACE NOT RECORDED'); ok(await pill(10)==='PLACE NOT RECORDED', 'and taken off');
    await s.click(item(3)+' [data-pv="place"]'); await s.selectOption('#pvWhere','TALA'); await s.click('#pvSave'); await s.waitForFunction(()=>!document.querySelector('#modalRoot .modal')); await got(3,'GROUNDED AT TALA'); ok(await pill(3)==='GROUNDED AT TALA', 'the office settles one to check');
    // a later lift replaces it; the switch
    await s.evaluate(async()=>{ const v=CY_HEADERS.map(()=> ''), o={'CY ID':'CYX','CONTAINER NO.':N(3),'SIZE':'40','STATUS':'OUT','IN AT':new Date(Date.now()-3600000),'OUT AT':new Date(Date.now()+1000),'OUT PLATE':'PDV 5'}; for (const k in o) v[CYC[k]]=o[k]; ownSheet_(CY_SHEET, CY_HEADERS).appendRow(v); await loadPreadv(true); });
    await s.waitForFunction(q=>/ON A TRAILER/.test(document.querySelector(q).textContent), item(3)); ok(true, 'a later Date out replaces what was typed');
    await s.evaluate(async()=>{ PREADV_PLACE=false; await loadPreadv(true); }); await s.waitForFunction(()=>!document.querySelector('.pv-place')); ok(!(await s.$('[data-pv="place"]')) && !(await s.$('#pvPlaceSeg button')), 'PREADV_PLACE = false: as before');
    ok(!errs.length, 'no errors '+errs.join(' | '));
    await c.close();
  }
  await b.close(); console.log(fails ? fails+' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
