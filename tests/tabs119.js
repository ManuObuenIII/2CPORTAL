// Update 119 (December 28): the booking read from a TABS screenshot, PDF or email text and kept as a PDF; the Client column of Planner; the shipping lines
// with their count on Pre-adviser.
// Run: python3 build.py && node tabs119.js   (pictures shots/b310 to b313)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{ width:1280, height:800 }, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','112','113'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs = [];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');

  // the reader, on its own: "now" is Monday, December 28, 2026, 5 PM
  const read = (t, no) => s.evaluate(([t, no]) => tabsFromText_(t, no || 'TBSU1190011', new Date(2026, 11, 28, 17, 0).getTime()), [t, no]), is = (r, d, t, u) => r.found && r.day === d && r.time === t && r.until === (u || '');
  let r = await read('TABS\nAppointment Confirmed\nContainer: TBSU1190011\nAppointment Date: 29/12/2026\nTime Zone: 14:00 - 15:00\nPrinted: 28/12/2026 09:11');
  ok(is(r,'2026-12-29','14:00','15:00') && !r.check, 'a TABS screen, day first, a range of time: '+JSON.stringify(r));
  r = await read('Your booking is confirmed\nno-reply@tabs.example\nMon, Dec 28, 2026 at 4:58 PM\nto me\nTBSU 119001 1 booked for Dec 30, 2026 8:00 AM to 10:00 AM');
  ok(is(r,'2026-12-30','08:00','10:00') && !r.check, 'an email: the day it was sent is not the booking: '+JSON.stringify(r));
  r = await read('Container | Slot\nTBSU1190022 | 2026-12-29 08:00\nTBSU1190011 | 2026-12-31 13:00');
  ok(is(r,'2026-12-31','13:00') && !r.check, 'a list of containers: the line of this one: '+JSON.stringify(r));
  r = await read('Booking\nTBSU1190099\nDec 30, 2026 1:00 PM'); ok(!r.found && r.other==='TBSU1190099' && /not TBSU1190011/.test(r.check), 'a file of another container fills nothing in: '+r.check);
  r = await read('Booking TBSU1190011\n05/01/2027 9:30'); ok(is(r,'2027-01-05','09:30') && /AM or PM/.test(r.check), 'a time with no AM or PM is said: '+JSON.stringify(r));
  r = await read('Booking TBSU1190011\n01/02/2027 10:00 AM'); ok(r.found && /can also be read as/.test(r.check), 'a day with two readings is said: '+JSON.stringify(r));
  r = await read('Slot Dec 30, 2026'); ok(is(r,'2026-12-30','') && /No time/.test(r.check) && /not seen/.test(r.check), 'no time, no container number: both are said: '+r.check);
  r = await read('hello world'); ok(!r.found && /No booking date/.test(r.check), 'nothing to find: '+r.check);

  await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
    const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), at=n=>{ const d=new Date(Date.now()+n*86400000); d.setHours(6,0,0,0); return d; };
    const add=(id,no,client,n,item)=>{ const r=SHIP_HEADERS.map(()=>''), set=(k,v)=>{ r[SHC[k]]=v; };
      set('ADDED AT',new Date()); set('SHIPMENT ID',id); set('KIND','LOADED'); set('CONTAINER NO.',no); set('SIZE','40'); set('SHIPPING LINE','SAMPLE LINE'); set('CLIENT',client); set('ITEM',item); set('STATUS','AVAILABLE'); set('SOURCE','INCOMING'); set('PORT','ATI South Harbor');
      if (n) set('BOOKING AT',at(n)); sh.appendRow(r); };
    add('S1','TBSU1190011','SAMPLE CLIENT',0,'Ceramic tiles'); add('S2','TBSU1190022','SAMPLE CLIENT',1,'Ceramic tiles'); add('S3','TBSU1190033','OTHER CLIENT',2,'Plywood');
    const w=ownSheet_(WH_SHEET, WH_HEADERS);
    w.appendRow(['W1','SAMPLE CLIENT','MAIN WAREHOUSE','1 Sample St, Karuhatan, Valenzuela City, Metro Manila','Valenzuela City','','','','ACTIVE',new Date(),'x',new Date(),"'137504",'Karuhatan','1 Sample St']);
    w.appendRow(['W2','SAMPLE CLIENT','SECOND WAREHOUSE','2 Sample St','Caloocan','','','','ACTIVE',new Date(),'x',new Date(),'','','']); });
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])');
  await s.evaluate(()=>go('ship')); await s.waitForSelector('#spList [data-book="S1"]');
  const open = async id => { await s.click('#spList [data-book="'+id+'"]'); await s.waitForSelector('#bkTabs'); }, said = () => s.innerText('#bkTabsMsg'), done = () => s.waitForFunction(()=>!$('bkTabsMsg').hidden && !/^Reading/.test($('bkTabsMsg').textContent));
  const kept = id => s.evaluate(i=>{ const x=shipRows_().find(q=>q.id===i); return { at:x.bookingAt instanceof Date ? fmt_(x.bookingAt,'yyyy-MM-dd HH:mm') : '', file:x.bookingFile }; }, id);
  const day = n => s.evaluate(n=>fmt_(new Date(Date.now()+n*86400000),'yyyy-MM-dd'), n), d2 = await day(2), d3 = await day(3);
  const png = Buffer.from(await s.evaluate(()=>{ const c=document.createElement('canvas'); c.width=900; c.height=500; const g=c.getContext('2d'); g.fillStyle='#fff'; g.fillRect(0,0,900,500); g.fillStyle='#000'; g.font='30px sans-serif'; g.fillText('TABS booking',40,80); return c.toDataURL('image/png').split(',')[1]; }),'base64');
  await s.evaluate(d=>{ __ocrText='TABS\nBooking confirmed\nTBSU1190011\nDate: '+d+' 14:00 - 15:00'; }, d2);
  await open('S1'); await s.screenshot({ path:'shots/b310-tabs-window.png' });
  await s.setInputFiles('#bkTabsIn', { name:'tabs.png', mimeType:'image/png', buffer:png }); await done();
  ok(await s.inputValue('#bkDay')===d2 && await s.inputValue('#bkTime')==='14:00' && /Read from TABS: .*2:00 PM to 3:00 PM/.test(await said()) && (await kept('S1')).at==='', 'a screenshot fills the date and the time in; nothing is saved yet: '+await said());
  await s.screenshot({ path:'shots/b311-tabs-read.png' });
  await s.click('#bkSave'); await s.waitForSelector('#spList a[data-file]'); let k = await kept('S1');
  ok(k.at===d2+' 14:00' && /drive\.google/.test(k.file), 'Save: the booking and its file: '+JSON.stringify(k));
  const f = await s.evaluate(u=>{ const b=DriveApp.getFileById(fileId_(u)); return b.getName()+' '+b.getMimeType(); }, k.file); ok(/^TABS_TBSU1190011_\d+_\d+\.pdf application\/pdf$/.test(f), 'the screenshot is kept as a PDF: '+f);
  await s.click('#spList a[data-file]'); await s.waitForFunction(()=>fileOpen()); await s.waitForTimeout(300); ok(!/could not|not a file/i.test(await s.evaluate(()=>document.body.innerText)), 'and opens on the board'); await s.keyboard.press('Escape');

  await s.evaluate(()=>{ __ocrText='Booking TBSU1190099\nDec 30, 2026 1:00 PM'; }); await open('S2'); const was = await s.inputValue('#bkDay');
  await s.setInputFiles('#bkTabsIn', { name:'other.png', mimeType:'image/png', buffer:png }); await done(); ok(/about TBSU1190099, not TBSU1190022/.test(await said()) && await s.inputValue('#bkDay')===was, 'a screenshot of another container: '+await said());
  await s.evaluate(t=>{ const d=new DataTransfer(); d.setData('text/plain',t); document.dispatchEvent(new ClipboardEvent('paste',{ clipboardData:d, bubbles:true, cancelable:true })); }, 'Your TABS booking is confirmed. Container TBSU1190022 Slot '+d3+' 9:00 AM');
  await s.waitForFunction(()=>/Read from TABS/.test($('bkTabsMsg').textContent)); ok(await s.inputValue('#bkDay')===d3 && await s.inputValue('#bkTime')==='09:00', 'the text of an email, pasted: '+await said());
  await s.click('#bkSave'); await s.waitForFunction(()=>document.querySelectorAll('#spList a[data-file]').length===2); k = await kept('S2');
  ok(/\.pdf$/.test(await s.evaluate(u=>DriveApp.getFileById(fileId_(u)).getName(), k.file)), 'the text is kept as a PDF too');
  await s.evaluate(()=>{ window.__driveApiOff=true; }); await open('S3'); await s.setInputFiles('#bkTabsIn', { name:'mail.pdf', mimeType:'application/pdf', buffer:Buffer.from('%PDF-1.4 sample') }); await done();
  ok(/could not be read just now/.test(await said()) && !(await s.isDisabled('#bkSave')), 'the reader is down: it says so and the booking can be typed: '+await said()); await s.click('#bkClose'); await s.evaluate(()=>{ window.__driveApiOff=false; });
  await open('S1'); await s.click('#bkOff'); await s.click('#bkOff'); await s.waitForFunction(()=>document.querySelectorAll('#spList a[data-file]').length===1); k = await kept('S1'); ok(!k.at && !k.file, 'taking the booking off takes the link off');
  ok(await s.evaluate(()=>{ const n=DriveApp.getFilesByName ? 1 : 1; let e=''; try { boardShipBooking(B.token,{ id:'NOPE', no:'X', day:fmt_(new Date(Date.now()+86400000),'yyyy-MM-dd'), file:{ text:'some text' } }); } catch (x) { e=x.message; } return /no longer on the list/.test(e); }), 'a container that is gone: refused, its file is not left');

  // Planner: client, item, barangay, municipality, province
  await s.evaluate(async()=>{ boardShipBooking(B.token,{ id:'S1', day:fmt_(new Date(Date.now()+86400000),'yyyy-MM-dd'), time:'10:00' }); boardShipDest(B.token,{ id:'S1', v:'W1' }); boardShipDest(B.token,{ id:'S2', v:'W2' }); boardShipDest(B.token,{ id:'S3', v:'ELSE', to:'9 Typed Road, Pasig' }); go('plan'); });
  await s.waitForFunction(()=>!loading); await s.evaluate(()=>load(false)); await s.waitForFunction(()=>dpShipList().some(x=>x.tripTo));
  await s.waitForSelector('#planList tr[data-ship="S1"]'); const cl = id => s.innerText('#planList tr[data-ship="'+id+'"] .pa-cl').then(t=>t.split('\n').join(' / '));
  ok(await cl('S1')==='SAMPLE CLIENT / Ceramic tiles / Karuhatan, Valenzuela City, Metro Manila', 'Planner: '+await cl('S1'));
  ok(await cl('S2')==='SAMPLE CLIENT / Ceramic tiles / Caloocan' && await cl('S3')==='OTHER CLIENT / Plywood / 9 Typed Road, Pasig' && !/SAMPLE LINE/.test(await s.innerText('#planList')), 'an older address has what is known, no shipping line: '+await cl('S2')+' | '+await cl('S3'));
  await s.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); await s.screenshot({ path:'shots/b312-planner-client.png' });

  // Pre-adviser: the shipping lines with their count
  await s.evaluate(()=>{ go('preadv'); }); await s.waitForFunction(()=>PV.data);
  await s.evaluate(()=>{ const T=['SITC','SITC','WANHAI','COSCO','SITC']; PV.data.items=T.map((l,i)=>({ containerNo:'PVDU119000'+i, line:l, rule:l, state:i===3?'PHOTOS':'READY', size:'40', client:'SAMPLE CLIENT' })); PV.filter='TODO'; renderPreadv(); });
  const sl = () => s.$$eval('#pvLineSeg button', l=>l.map(x=>x.innerText.replace(/\s+/g,' ')).join('|')), items = () => s.$$eval('#pvList .pv-item', l=>l.length);
  ok(await sl()==='SITC 3|WANHAI 1' && await items()===4, 'the lines of the chosen list with their count: '+await sl());
  await s.click('#pvLineSeg [data-sl="SITC"]'); ok(await items()===3 && await s.innerText('#pvCount')==='· 3', 'pressing one shows only that line'); await s.screenshot({ path:'shots/b313-preadviser-lines.png' });
  await s.click('#pvLineSeg [data-sl="SITC"]'); ok(await items()===4, 'pressing it again shows all');
  await s.click('#pvSeg [data-f="PHOTOS"]'); ok(await sl()==='COSCO 1', 'the counts follow the list: '+await sl());
  await s.setViewportSize({ width:390, height:844 }); await s.waitForTimeout(200); ok(await s.evaluate(()=>document.documentElement.scrollWidth<=391), 'a phone: no sideways scroll');
  await s.evaluate(()=>go('ship')); await s.waitForSelector('#spList [data-book="S3"]'); await open('S3'); ok(await s.evaluate(()=>document.documentElement.scrollWidth<=391), 'the booking window fits a phone');
  ok(errs.length===0, 'no page error: '+errs.join(' | '));
  await b.close(); console.log(fails ? fails+' FAILED' : 'ALL PASSED'); process.exit(fails?1:0);
})();
