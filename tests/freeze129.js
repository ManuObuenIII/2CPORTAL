// Update 129 (December 29): the counters of Container yard stay at the top while the lists scroll under them.
// Run: python3 build.py && node freeze129.js   (pictures shots/b400 to b403)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h, q, shot] of [['laptop',1440,730,'','b400-freeze-laptop'],['wide screen',1720,900,'','b401-freeze-wide'],['phone',390,844,'','b402-freeze-phone'],['2C Checker, phone',390,844,'?page=checker','b403-freeze-checker-phone'],['2C Checker, laptop',1536,730,'?page=checker','']]) {
    console.log('— ' + name);
    const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:w<500?2:1, viewport:{ width:w, height:h }, timezoneId:'Asia/Manila' });
    await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122'].forEach(n=>{ window['__step'+n]=true; }); });
    const s = await c.newPage(), errs = [];
    s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
    await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
    await s.goto('file://' + path.resolve('boardtest.html') + q); await s.waitForSelector('#loginView:not([hidden])');
    await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); OUT_NEEDS_WALLET=false;
      tab_('USERNAME').appendRow(['chk129','test-pass-7','Checker','','owner@example.com','Carla Checker','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
      const ck=officeLogin('chk129','test-pass-7').token;
      for (let i=0;i<24;i++) { const r=boardYardLift(ck,{kind:'IN',containerNo:'ASGU12'+(70014+i*7),size:'40',force:true}); if (i>17) boardYardLift(ck,{kind:'OUT',id:r.id,force:true}); } });
    await s.fill('#liUser', q?'chk129':'dispatch'); await s.fill('#liPw', q?'test-pass-7':'test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])');
    await s.evaluate(()=>go('yard')); if (q) await s.click('[data-ymv="lists"]'); await s.waitForSelector('#cyTiles .tile'); await s.waitForTimeout(600);
    const at = () => s.evaluate(()=>{ const t=document.getElementById('cyTiles').getBoundingClientRect(), bar=document.querySelector('#appView .top'), st=getComputedStyle(bar).position==='sticky';
      const tile=document.querySelector('#cyTiles .tile').getBoundingClientRect(), hit=document.elementFromPoint(tile.x+20,tile.y+tile.height/2);
      return { y:scrollY, top:Math.round(t.top), h:Math.round(t.height), want:st?Math.round(bar.getBoundingClientRect().bottom):0, front:!!(hit&&hit.closest('#cyTiles')), wide:document.documentElement.scrollWidth-innerWidth }; });
    const a = await at(); ok(a.top > a.want, 'not scrolled: the counters stand in their place '+JSON.stringify(a));
    for (const y of [500, 99999]) { await s.evaluate(v=>window.scrollTo(0,v), y); await s.waitForTimeout(250); const z = await at();
      ok(z.y > 200 && Math.abs(z.top-z.want) <= 1 && z.front && z.wide <= 0, 'scrolled '+z.y+' px: still there, in front of the lists '+JSON.stringify(z)); ok(z.h <= (w<500?125:100), 'height '+z.h);
      if (y===500 && shot) await s.screenshot({ path:'shots/'+shot+'.png' }); }
    // a press on a counter while scrolled to the end: its list starts right under the counters
    await s.click('#cyTiles .tile.tap:has-text("In the yard")'); await s.waitForTimeout(400);
    const p = await s.evaluate(()=>{ const c=[...document.querySelectorAll('#cyDashCard,#cyInCard')].filter(x=>x.offsetParent)[0].getBoundingClientRect(), t=document.getElementById('cyTiles').getBoundingClientRect(); return { card:Math.round(c.top), under:Math.round(t.bottom) }; });
    ok(p.card >= p.under && p.card < p.under+40, 'a press on In the yard: the list right under the counters '+JSON.stringify(p));
    ok(errs.length===0, 'no page error: '+errs.join(' | ')); await c.close();
  }
  console.log(fails ? '\n'+fails+' FAILED' : '\nCOUNTERS STAY: ALL PASSED'); await b.close(); process.exit(fails?1:0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
