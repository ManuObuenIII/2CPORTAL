// Update 134 (December 29): on Pre-adviser, where each container is: on a trailer, or grounded at Tala.
// Run: python3 build.py && node place134.js   (pictures shots/b430 to b432)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  for (const phone of [false, true]) {
    const c = await b.newContext({ reducedMotion:'reduce', viewport: phone ? { width:390, height:844 } : { width:1366, height:900 }, timezoneId:'Asia/Manila', isMobile:phone, hasTouch:phone });
    await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101'].forEach(n=>{ window['__step'+n]=true; }); });
    const s = await c.newPage(), errs = [];
    s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
    await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
    await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
    // 1: an old one to do (SITC needs no photos) · 2: MACROCEAN needs photos, on the road, still loaded · 3: the same, unloaded an hour ago with its photos in
    await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
      tab_('USERNAME').appendRow(['pre1','test-pass-11','PRE-ADVISER','','owner@example.com','Pre Lia','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
      const ago=h=>new Date(Date.now()-h*3600000), N=window.N=i=>'UNLU15400'+('0'+i).slice(-2), T=ownSheet_(STATUS_SHEET, STATUS_HEADERS);
      window.ST=(h,status,i,line)=>{ const v=STATUS_HEADERS.map(()=> ''), o={'TIMESTAMP':ago(h),'PLATE':'UNL '+i,'DRIVER':'JUAN TEST','STATUS':status,'TRIP ID':'U-'+i,'TRIP TYPE':'PORT_WH','PICKUP':'ATI SOUTH HARBOR','DROP / CONSIGNEE':'SAMPLE WAREHOUSE','CONTAINER NO.':N(i),'SIZE':'40','SHIPPING LINE':line}; for (const k in o) v[SC[k]]=o[k]; T.appendRow(v); };
      ST(90,S.CONTAINER_OUT,1,'SITC'); ST(5,S.CONTAINER_OUT,2,'MACROCEAN'); ST(4,S.CONTAINER_OUT,3,'MACROCEAN'); ST(1,S.UNLOAD_END,3,'MACROCEAN');
      padvDriverPhotos_(N(3), ['https://drive.google.com/file/d/one/view','https://drive.google.com/file/d/two/view'], ''); });
    await s.fill('#liUser','pre1'); await s.fill('#liPw','test-pass-11'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(()=>B.data && !$('navPreadv').hidden);
    await s.evaluate(()=>go('preadv')); await s.waitForSelector('#pvList .pv-item');
    const nos = () => s.$$eval('#pvList .pv-item', l=>l.map(x=>x.getAttribute('data-no').slice(-1)).join('')), text = i => s.textContent('#pvList .pv-item[data-no="UNLU154000'+i+'"]');
    ok((await s.$eval('#pvSeg .on', e=>e.textContent))==='To do 2' && (await nos())==='31', 'it opens on To do: the unloaded one on top, then the older one: '+await nos());
    ok(/UNLOADED/.test(await text(3)) && /photos of the empty container are in \(2\)/i.test(await text(3)), 'marked UNLOADED, its photos are in');
    ok(!/UNLOADED/.test(await text(1)), 'one that is not unloaded has no mark');
    await s.click('#pvSeg button[data-f="PHOTOS"]'); ok((await nos())==='23', 'Photos keeps both'); await s.click('#pvSeg button[data-f="TODO"]');
    await s.evaluate(async()=>{ ST(0,S.UNLOAD_END,2,'MACROCEAN'); await loadPreadv(true); }); await s.waitForFunction(()=>document.querySelectorAll('#pvList .pv-item').length===3);
    ok((await nos())==='231', 'unloaded just now, no photos yet: on top at once: '+await nos()); ok(/Wait for the photos/.test(await text(2)), 'and it says that the photos are awaited');
    ok((await s.textContent('#nPreadv')).trim()==='3', 'the number on the tab counts it');
    ok((await s.evaluate(()=>document.documentElement.scrollWidth - window.innerWidth))<=1, 'no sideways scroll'); await s.evaluate(()=>$('pvCard').scrollIntoView()); await s.screenshot({ path:'shots/'+(phone?'b521-unloaded-phone':'b520-unloaded')+'.png' });
    await s.click('#pvList .pv-item[data-no="UNLU154003"] [data-pv="photos"]'.replace('UNLU154003','UNLU1540003')); await s.waitForFunction(()=>/READY/i.test((PV.data.items.filter(x=>x.containerNo===N(3))[0]||{}).state)); ok((await nos())==='231', 'photos complete: still to do, to be requested');
    ok(!errs.length, 'no errors '+errs.join(' | '));
    await c.close();
  }
  await b.close(); console.log(fails ? fails+' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
})();
