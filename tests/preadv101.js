// Update 101 (December 22): the Pre-adviser screen (what waits per shipping line, requests, follow-ups, LCT, the settings of the lines), and a Booker's
// board locked until an empty container with an LCT has its return booking.
// Run: python3 build.py && node preadv101.js   (pictures shots/b250 to b256)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const run = async (size, phone) => {
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:size, timezoneId:'Asia/Manila', isMobile:!!phone, hasTouch:!!phone });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs=[], shot = n => s.screenshot({ path:'shots/'+n+'.png' });
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text()) && !/Type the time of the LCT too|must be before the LCT/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
    tab_('USERNAME').appendRow(['booker1','test-pass-9','BOOKER','','owner@example.com','Booker Eva','','']); tab_('USERNAME').appendRow(['pre1','test-pass-11','PRE-ADVISER','','owner@example.com','Pre Lia','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
    const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), ds=ownSheet_(STATUS_SHEET, STATUS_HEADERS), ago=h=>new Date(Date.now()-h*3600000);
    const add=(no,line,h,o)=>{ const r=SHIP_HEADERS.map(()=> ''), set=(k,v)=>{ r[SHC[k]]=v; }; set('ADDED AT',ago(h+20)); set('SHIPMENT ID','PS-'+no); set('KIND','LOADED'); set('CONTAINER NO.',no); set('SIZE','40'); set('SHIPPING LINE',line); set('CLIENT','SAMPLE CLIENT');
      set('CONSIGNEE','SAMPLE CONSIGNEE'); set('STATUS','GONE'); set('PORT','MICT'); set('SOURCE','INCOMING'); set('BL NO.','BL-'+no.slice(-4)); set('OUT AT',ago(h)); Object.keys(o||{}).forEach(k=>set(k,o[k])); sh.appendRow(r); };
    add('PVDU1000001','SITC',90); add('PVDU1000002','CMA',80); add('PVDU1000003','RCL',70); add('PVDU1000004','MSC',60); add('PVDU1000005','OOCL',50);
    const v=STATUS_HEADERS.map(()=> ''), st=(k,x)=>{ v[SC[k]]=x; }; st('TIMESTAMP',ago(30)); st('PLATE','PDV 1'); st('DRIVER','JUAN TEST'); st('STATUS',S.UNLOAD_END); st('TRIP ID','T-PV2'); st('TRIP TYPE','PORT_WH'); st('PICKUP','MICT'); st('DROP / CONSIGNEE','SAMPLE WAREHOUSE');
    st('CONTAINER NO.','PVDU1000002'); st('SIZE','40'); st('SHIPPING LINE','CMA'); st('EMPTY RETURN TO','SAMPLE DEPOT'); ds.appendRow(v); });
  const login = async (u,p) => { await s.fill('#liUser',u); await s.fill('#liPw',p); await s.click('#liBtn'); };
  const item = no => '#pvList .pv-item[data-no="'+no+'"]', day = n => s.evaluate(n=>fmt_(new Date(Date.now()+n*86400000),'yyyy-MM-dd'), n);
  const seg = async f => { await s.click('#pvSeg button[data-f="'+f+'"]'); };
  const wide = () => s.evaluate(()=>document.documentElement.scrollWidth - window.innerWidth);
  // the pre-adviser
  await login('pre1','test-pass-11'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(()=>B.data && !$('navPreadv').hidden);
  await s.evaluate(()=>go('preadv')); await s.waitForSelector('#pvList .pv-item');
  const todo = await s.$$eval('#pvList .pv-item', l=>l.map(x=>x.getAttribute('data-no').slice(-1)+':'+x.querySelector('.pill').textContent));
  ok(todo.join()==='2:WAITING FOR PHOTOS,1:REQUEST NOW,4:NO SETTINGS FOR ITS LINE,5:FOLLOW THE CRO', 'To do: '+todo.join(' | '));
  ok((await s.$$('#pvLines tr')).length===21 && /ADDRESS MISSING/.test(await s.textContent('#pvLines')), 'the 20 shipping lines under it; an email line without its address says so');
  ok(await wide()<=1, 'no sideways scroll'); await shot(phone?'b255-preadviser-phone':'b250-preadviser-todo');
  ok(await s.$eval(item('PVDU1000001')+' a', a=>a.href.indexOf('https://ebusiness.sitcline.com')===0 && a.rel==='noopener'), 'SITC: the button opens the website of the line');
  // photos, request, follow-up, LCT of the CMA container
  await seg('PHOTOS'); await s.click(item('PVDU1000002')+' [data-pv="photos"]'); await s.waitForFunction(()=>!document.querySelector('#pvList .pv-item[data-no="PVDU1000002"]'));
  await seg('TODO'); ok(/Request by email/.test(await s.textContent(item('PVDU1000002'))), 'Photos complete: it moves to To do, to be requested by email');
  ok(await s.evaluate(()=>{ const t=pvText(PV.data.items.find(x=>x.containerNo==='PVDU1000002')); return /request the pre-advice/.test(t) && /PVDU1000002/.test(t) && /LCT \(date and time\)/.test(t); }), 'Copy request gives the text to send');
  await s.click(item('PVDU1000002')+' [data-pv="request"]'); await s.fill('#pvRef','RQ-77'); await s.click('#pvSave'); await s.waitForFunction(()=>!document.querySelector('#modalRoot .modal'));
  await s.evaluate(()=>{ const t=tab_('PRE-ADVICE'); t.getRange(t.getLastRow(), PAC['REQUESTED AT']+1).setValue(new Date(Date.now()-80*3600000)); return loadPreadv(true); });
  await seg('ASKED'); const red = await s.textContent(item('PVDU1000002')); ok(/3\+ DAYS/.test(red) && /No answer for/.test(red) && /RQ-77/.test(red), 'no answer after 3 days: in red');
  if (!phone) await shot('b251-preadviser-late');
  await s.click(item('PVDU1000002')+' [data-pv="follow"]'); await s.waitForFunction(()=>/1 follow-up/.test(document.querySelector('#pvList').textContent)); ok(true, 'Followed up is counted');
  await s.click(item('PVDU1000002')+' [data-pv="lct"]'); await s.fill('#pvDay', await day(3)); await s.click('#pvSave'); await s.waitForFunction(()=>/time of the LCT/.test($('pvMsg').textContent)); ok(true, 'an LCT without its time is refused in the window');
  ok((await s.$$eval('#pvTime option', l=>l.length+' '+l[6].textContent+' '+l[18].textContent))==='25 5 AM 5 PM' && await s.evaluate(()=>/selected>2:55 PM</.test(pvHours('14:55'))), 'the time is chosen by the hour; one kept with minutes stays'); await s.selectOption('#pvTime','17:00'); await s.click('#pvSave'); await s.waitForFunction(()=>/Choose the return place/.test($('pvMsg').textContent)); ok((await s.$$('#pvTo option')).length>5 && /MICT/.test(await s.textContent('#pvTo optgroup[label="Ports"]')), 'the return place is a list, and it is needed');
  await s.selectOption('#pvTo','+'); await s.fill('#pvToNew','SAMPLE NEW CY'); await s.selectOption('#pvTo',await s.evaluate(()=>PV.data.returns.ports[0])); ok(await s.isHidden('#pvToNew'), 'Other place opens a field to type it, a choice closes it'); if (!phone) await shot('b252-preadviser-lct'); await s.click('#pvSave'); await s.waitForFunction(()=>!document.querySelector('#modalRoot .modal'));
  await seg('LCT'); ok(/Return before/.test(await s.textContent(item('PVDU1000002'))) && /NOT BOOKED|not booked/i.test(await s.textContent('#pvTiles')), 'with its LCT');
  // the settings of a line
  await seg('TODO'); await s.click(item('PVDU1000004')+' [data-pv="rule"]'); ok(await s.inputValue('#plName')==='MSC', 'Set this line: the window has its name');
  await s.selectOption('#plPhoto',''); await s.selectOption('#plHow','EMAIL'); await s.fill('#plTo','line@example.com'); if (!phone) await shot('b253-line-settings'); await s.click('#pvSave'); await s.waitForFunction(()=>!document.querySelector('#modalRoot .modal'));
  await s.waitForFunction(()=>/line@example.com/.test($('pvList').textContent)); ok((await s.$$('#pvLines tr')).length===22, 'the new line is saved and its container can be requested');
  await s.click('#pvAdd'); await s.fill('#pvNo','PVDU1000009'); await s.selectOption('#pvSize','20'); await s.selectOption('#pvLn','SITC'); await s.click('#pvSave'); await s.waitForSelector(item('PVDU1000009')); ok(true, 'a container typed by hand is on the list');
  await s.click(item('PVDU1000009')+' [data-pv="off"]'); ok(!!(await s.$(item('PVDU1000009'))), 'Take off asks for a second press'); await s.click(item('PVDU1000009')+' [data-pv="off"]'); await s.waitForFunction(n=>!document.querySelector(n), item('PVDU1000009'));
  ok(await wide()<=1, 'still no sideways scroll');
  await s.evaluate(()=>$('logoutBtn').onclick()); await s.waitForSelector('#loginView:not([hidden])');
  // the booker: locked by the LCT
  await login('booker1','test-pass-9'); await s.waitForSelector('#bkLock .bl-item'); const box='#bkLock .bl-item[data-id="PA-PVDU1000002"]', txt=await s.textContent('#bkLock');
  ok((await s.textContent('#blN'))==='1' && /has an LCT/.test(txt) && /RETURN TO MICT/.test(txt) && /REF\. /.test(txt) && await s.evaluate(()=>$('appView').inert), 'the booker\'s board is locked by the container with an LCT');
  ok(await wide()<=1, 'the window fits'); await shot(phone?'b256-booker-lct-phone':'b254-booker-lct-lock');
  await s.fill(box+' .bl-day', await day(5)); await s.selectOption(box+' .bl-time','10:00'); await s.click(box+' .bl-save'); await s.waitForFunction(()=>/before the LCT/.test(document.querySelector('#bkLock .bl-msg').textContent)); ok(true, 'a booking after the LCT is refused, the board stays locked');
  await s.fill(box+' .bl-day', await day(2)); await s.click(box+' .bl-save'); await s.waitForFunction(()=>!document.getElementById('bkLock')); ok(await s.evaluate(()=>!$('appView').inert), 'booked before the LCT: the board opens');
  await s.evaluate(()=>go('preadv')); await s.waitForSelector(item('PVDU1000002')); ok(/RETURN BOOKED/.test(await s.textContent(item('PVDU1000002'))) && !(await s.$('#pvList [data-pv="request"], #pvLines [data-pvl]')), 'the booker sees it booked, and has no other buttons there');
  await s.evaluate(()=>$('logoutBtn').onclick()); await s.waitForSelector('#loginView:not([hidden])'); await login('hr1','test-pass-3'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(()=>B.data && B.data.account==='HR');
  ok(await s.evaluate(()=>$('navPreadv').hidden && !$('pvList').textContent), 'HR has no Pre-adviser in the menu, and nothing of the last log-in is left');
  ok(errs.length===0, 'no page error: ' + errs.join(' | '));
  await c.close();
  };
  console.log('— a computer'); await run({width:1366,height:860}, false);
  console.log('— a phone'); await run({width:390,height:844}, true);
  console.log(fails ? ('\n'+fails+' FAILED') : '\nPRE-ADVISER: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
