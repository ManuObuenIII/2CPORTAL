// Update 120 (December 28): Booking without the empty returns; the column Remarks (For Extension, Extended, Rebooked, Update client), the hours left,
// 2nd and 3rd booking; the filters Expired and Within 24 hours; the request for a storage extension to the broker; Warehouse 1, town, province.
// Run: python3 build.py && node remarks120.js   (pictures shots/b320 to b324)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{ width:1440, height:900 }, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','112','113','120'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs = [];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
    const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), at=(n,h)=>{ const d=new Date(Date.now()+n*86400000); d.setHours(h||0,0,0,0); return d; };
    const add=(id,o)=>{ const r=SHIP_HEADERS.map(()=>''), v=Object.assign({ 'ADDED AT':new Date(), 'SHIPMENT ID':id, 'KIND':'LOADED', 'SIZE':'40', 'SHIPPING LINE':'SAMPLE LINE', 'STATUS':'AVAILABLE', 'SOURCE':'INCOMING', 'PORT':'ATI', 'BROKER':'SAMPLE BROKER', 'CLIENT':'SAMPLE CLIENT', 'GATE PASS':'12/14' }, o); Object.keys(v).forEach(k=>{ r[SHC[k]]=v[k]; }); sh.appendRow(r); };
    add('S1',{ 'CONTAINER NO.':'TBSU1200011','STORAGE VALIDITY':at(-12),'DEMURRAGE':at(-8),'BOOKING AT':at(3,17),'BOOKING BY':'x' });
    add('S2',{ 'CONTAINER NO.':'TBSU1200022','STORAGE VALIDITY':at(1),'DEMURRAGE':at(4) });
    add('S3',{ 'CONTAINER NO.':'TBSU1200033','STORAGE VALIDITY':at(9),'DEMURRAGE':at(11),'FIRST STORAGE':at(-6),'BOOKING AT':at(4,8),'BOOKING BY':'x','CLIENT':'OTHER CLIENT','BROKER':'SECOND BROKER' });
    add('S4',{ 'CONTAINER NO.':'TBSU1200044','STORAGE VALIDITY':at(-3) });
    add('E1',{ 'CONTAINER NO.':'TBSU1200055','KIND':'EMPTY','SOURCE':'','PORT':'','GATE PASS':'','CLIENT':'' });
    const d=at(1); sh.rows.find(r=>r[SHC['SHIPMENT ID']]==='S4')[SHC['REMARKS']]=(d.getMonth()+1)+'/'+d.getDate()+' UNLOAD';
    const w=ownSheet_(WH_SHEET, WH_HEADERS), wh=(id,cl,n,a,city,code)=>w.appendRow([id,cl,n,a,city,'','','','ACTIVE',new Date(),'x',new Date(),code||'','','']);
    wh('W1','SAMPLE CLIENT','Address 1','Prime Venture Cold Storage Inc., Pasong Intsik, Silang, Cavite','');
    wh('W2','SAMPLE CLIENT','Address 2','2 Sample St, Karuhatan, Valenzuela City, Metro Manila','Valenzuela City',"'137504");
    wh('W3','SAMPLE CLIENT','Cold room','Lot 5','Bocaue, Bulacan'); });
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])');
  await s.evaluate(()=>go('ship')); await s.waitForSelector('#spList [data-book="S1"]');
  const row = id => s.evaluate(i=>{ const r=document.querySelector('#spList [data-book="'+i+'"]').closest('tr'); return r.innerText.replace(/\s+/g,' '); }, id), nos = () => s.$$eval('#spList [data-book]', l=>l.map(x=>x.getAttribute('data-book')).sort().join());
  // B: the empties
  ok(await nos()==='S1,S2,S3,S4' && !(await s.isVisible('#spSeg')) && !/empty returns waiting/i.test(await s.innerText('#spTiles')) && !/TBSU1200055/.test(await s.innerText('#spList')), 'no empty return on Booking: '+await nos());
  ok(await s.evaluate(()=>B.data.ship.available)===4, 'the number on the menu counts the loaded ones only');
  // A: Remarks
  ok(/Remarks$/i.test((await s.innerText('#spList tr')).trim()), 'the last heading is Remarks');
  let t = await row('S1'); ok(/For Extension = 12 days 15 days up to the booking/.test(t) && !/Rebooked|Extended/.test(t) && /Time: \d+ hours/.test(t), 'storage expired 12 days ago, booked in 3 days: '+t);
  t = await row('S3'); ok(/Extended = 15 days/.test(t) && /Storage is valid/.test(t) && !/For Extension/.test(t), 'a gate pass with a later storage day: '+t);
  const day = n => s.evaluate(n=>fmt_(new Date(Date.now()+n*86400000),'yyyy-MM-dd'), n);
  const book = async (id, n, tm, words) => { await s.click('#spList [data-book="'+id+'"]'); await s.waitForSelector('#bkDay'); await s.fill('#bkDay', await day(n)); await s.selectOption('#bkTime', tm); await s.click('#bkSave'); await s.waitForFunction(([i,w])=>{ const q=document.querySelector('#spList [data-book="'+i+'"]'); return !document.querySelector('#bkDay') && q && q.closest('tr').innerText.includes(w); }, [id, words]); };
  await book('S1', 5, '08:00', '2nd booking'); t = await row('S1'); ok(/Rebooked 1st booking: .*5:00 PM/.test(t) && /Update client: delayed booking/.test(t), 'changed once: '+t);
  await book('S1', 4, '09:00', '3rd booking'); t = await row('S1'); ok(/1st booking: .*5:00 PM 2nd booking: .*8:00 AM/.test(t) && /Update client: advanced booking/.test(t), 'changed again: '+t);
  await book('S4', 3, '10:00', 'Update client'); t = await row('S4'); ok(/Update client: delayed booking/.test(t) && !/Rebooked/.test(t), 'a first booking after the day of the remark (UNLOAD): the client is told, no Rebooked: '+t);
  // addresses
  await s.evaluate(()=>{ const q=document.querySelector('#spList [data-book="S1"]').closest('tr').querySelector('[data-sd="dest"]'); q.value='WH'; q.dispatchEvent(new Event('change',{ bubbles:true })); });
  await s.waitForSelector('#spList [data-sd="wh"]'); await s.selectOption('#spList [data-sd="wh"]','W1'); await s.waitForFunction(()=>shipRows_().find(x=>x.id==='S1').tripTo==='W1');
  const wh = await s.$eval('#spList [data-sd="wh"]', q=>({ l:[...q.options].map(o=>o.text), v:q.options[q.selectedIndex].text, t:q.title }));
  ok(wh.v==='Warehouse 1, Silang, Cavite' && wh.l.includes('Warehouse 2, Valenzuela City, Metro Manila') && wh.l.some(x=>/^Warehouse 3, Bocaue, Bulacan$/.test(x)) && /Prime Venture/.test(wh.t), 'the addresses: '+JSON.stringify(wh));
  await s.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); const wd = await s.evaluate(()=>{ const q=$('spList'); q.scrollIntoView({ block:'end' }); window.scrollBy(0,-150); return q.scrollWidth-q.clientWidth; }); ok(wd<=1, 'the whole table fits a screen of 1440, Remarks too: '+wd); await s.screenshot({ path:'shots/b320-booking-remarks.png' });
  // D: filters and the request
  const seg = () => s.innerText('#spDueSeg').then(x=>x.replace(/\s+/g,' ')); ok(await seg()==='Any validity Expired 2 Within 24 hours 1', 'the filters: '+await seg());
  await s.click('#spDueSeg [data-d="GONE"]'); ok(await nos()==='S1,S4', 'Expired: '+await nos()); await s.click('#spDueSeg [data-d="SOON"]'); ok(await nos()==='S2', 'Within 24 hours: '+await nos());
  await s.click('#spDueSeg [data-d="ALL"]'); ok(/\(3\)/.test(await s.innerText('#spAsk')), await s.innerText('#spAsk'));
  await s.click('#spAsk'); await s.waitForSelector('#akList'); t = (await s.innerText('#akList')).replace(/\s+/g,' ');
  ok(/With booking · 2 .*TBSU1200011.*Without booking · 1 .*TBSU1200022/i.test(t) && !/TBSU1200033/.test(t), 'the window, in two parts: '+t);
  await s.waitForTimeout(400); await s.click('#akSend'); ok(/Type the email address/.test(await s.innerText('#akMsg')) && await s.evaluate(()=>__mail.length)===0, 'no address: nothing goes out');
  await s.fill('#akTo','broker@example.com'); await s.fill('#akWhy','Warehouse is full'); await s.fill('#akUntil', await day(6)); await s.screenshot({ path:'shots/b321-extension-window.png' });
  await s.click('#akSend'); await s.waitForFunction(()=>!document.querySelector('#akList')); const m = await s.evaluate(()=>__mail[0]); console.log(m.subj+'\n'+m.body);
  ok(await s.evaluate(()=>__mail.length)===1 && m.to==='broker@example.com' && /WITH BOOKING \(2\)[\s\S]*TBSU1200011[\s\S]*WITHOUT BOOKING \(1\)[\s\S]*TBSU1200022[\s\S]*Reason: Warehouse is full/.test(m.body), 'one email to the broker');
  await s.waitForFunction(()=>/asked /.test($('spList').innerText)); t = await row('S1'); ok(/asked/.test(t), 'Remarks says it was asked: '+t);
  await s.click('#spAsk'); await s.waitForFunction(()=>$('akTo') && $('akTo').value==='broker@example.com'); ok(await s.$$eval('[data-ak]:checked', l=>l.length)===0, 'the next time: the address is kept, those asked already are not ticked');
  await s.click('#akClose');
  ok(await s.evaluate(()=>{ let e=''; try { boardStorageAsk(B.token,{ broker:'SAMPLE BROKER', to:'not-an-email', ids:['S1'] }); } catch (x) { e=x.message; } return /not complete/.test(e); }) && await s.evaluate(()=>{ let e=''; try { boardStorageAsk(B.token,{ broker:'SECOND BROKER', to:'a@example.com', ids:['S1'] }); } catch (x) { e=x.message; } return /no longer wait/.test(e); }), 'refused: an address that is not one, and a container of another broker');
  await s.setViewportSize({ width:390, height:844 }); await s.waitForTimeout(300); ok(await s.evaluate(()=>document.documentElement.scrollWidth<=391), 'a phone: no sideways scroll'); await s.click('#spAsk'); await s.waitForSelector('#akList'); ok(await s.evaluate(()=>document.documentElement.scrollWidth<=391), 'the window fits a phone'); await s.screenshot({ path:'shots/b322-extension-phone.png' });
  ok(errs.length===0, 'no page error: '+errs.join(' | '));
  await b.close(); console.log(fails ? fails+' FAILED' : 'ALL PASSED'); process.exit(fails?1:0);
})();
