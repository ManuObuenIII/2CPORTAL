// Update 103 (December 22): the automatic emails of the Pre-adviser screen (Off, Test, On, To check), the photos of an empty, and the list Websites that
// Cowork works. Gmail is the stand-in of mock.js.
// Run: python3 build.py && node auto103.js   (pictures shots/b260 to b266)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const run = async (size, phone) => {
    const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:size, timezoneId:'Asia/Manila', isMobile:!!phone, hasTouch:!!phone, acceptDownloads:true });
    await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','103'].forEach(n=>{ window['__step'+n]=true; }); });
    const s = await c.newPage(), errs=[], shot = n => phone ? s.screenshot({ path:'shots/'+n+'-phone.png' }) : s.screenshot({ path:'shots/'+n+'.png' });
    s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
    await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
    await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
    await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false; PREADV_MAIL_HOUR=0;
      const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), ago=h=>new Date(Date.now()-h*3600000);
      const add=(no,line,h)=>{ const r=SHIP_HEADERS.map(()=> ''), set=(k,v)=>{ r[SHC[k]]=v; }; set('ADDED AT',ago(h+20)); set('SHIPMENT ID','PS-'+no); set('KIND','LOADED'); set('CONTAINER NO.',no); set('SIZE','40'); set('SHIPPING LINE',line); set('CLIENT','SAMPLE CLIENT');
        set('CONSIGNEE','SAMPLE CONSIGNEE'); set('STATUS','GONE'); set('PORT','MICT'); set('SOURCE','INCOMING'); set('BL NO.','BL-'+no.slice(-4)); set('OUT AT',ago(h)); sh.appendRow(r); };
      add('PWDU1000001','CMA',60); add('PWDU1000002','SITC',50); add('PWDU1000003','RCL',40); add('PWDU1000004','COSCO',30); });
    await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(()=>B.data && !$('navPreadv').hidden);
    await s.evaluate(()=>go('preadv')); await s.waitForSelector('#pvMailCard:not([hidden])');
    const item = no => '#pvList .pv-item[data-no="'+no+'"]', seg = f => s.click('#pvSeg button[data-f="'+f+'"]'), wide = () => s.evaluate(()=>document.documentElement.scrollWidth - window.innerWidth), card = () => s.textContent('#pvMailCard');
    ok(/OFF/.test(await card()) && /nothing is sent/.test(await card()) && /Address missing/.test(await card()) && await s.isHidden('#pvMailRun'), 'as delivered the card says Off, and which addresses are missing');
    // the address of the line, then the test
    await s.evaluate(async()=>{ await call('boardPreadvLine',B.token,{ was:'CMA', line:'CMA', other:'CMA CGM', gate:true, photo:true, how:'EMAIL', to:'empty@cma.example', on:true }); await loadPreadv(true); });
    await s.click('#pvMailSet'); await s.selectOption('#pmMode','TEST'); await s.fill('#pmTest','tester@example.com'); await shot('b260-mail-settings'); await s.click('#pvSave'); await s.waitForFunction(()=>/TEST/.test($('pvMailPill').textContent) && !$('modalRoot').textContent);
    ok(/every email goes to tester@example.com/.test(await card()), 'Test: the card says where the emails go');
    await seg('PHOTOS'); await s.click(item('PWDU1000001')+' [data-pv="photo"]'); await s.waitForSelector('#pvPhIn');
    const png = await s.evaluate(()=>{ const c=document.createElement('canvas'); c.width=80; c.height=60; const x=c.getContext('2d'); x.fillStyle='#7c2d12'; x.fillRect(0,0,80,60); return c.toDataURL('image/png').split(',')[1]; });
    await s.setInputFiles('#pvPhIn', [1,2].map(i=>({ name:'door'+i+'.png', mimeType:'image/png', buffer:Buffer.from(png,'base64') })));
    await s.waitForFunction(()=>document.querySelectorAll('#pvPhList a').length===2 && /Saved/.test($('pvMsg').textContent)); await shot('b261-photos');
    const dl=[]; s.on('download', x=>dl.push(x.suggestedFilename())); await s.click('#pvPhDown'); await s.waitForFunction(()=>/Downloaded\./.test($('pvMsg').textContent)); await s.waitForTimeout(300); ok(dl.join()==='PWDU1000001_1.jpg,PWDU1000001_2.jpg', 'the photos are downloaded with the container number as name: '+dl.join());
    await s.click('#pvSave'); await s.waitForFunction(()=>!$('modalRoot').textContent); await seg('ALL');
    await s.waitForFunction(()=>/next check/.test(document.querySelector('.pv-item[data-no="PWDU1000001"]').textContent));
    ok(/tester@example.com \(test\)/.test(await s.textContent(item('PWDU1000001'))), 'Photos complete: the request goes to the test address at the next check');
    await s.click('#pvMailRun'); await s.waitForFunction(()=>/TEST EMAIL/.test(document.querySelector('.pv-item[data-no="PWDU1000001"]').textContent));
    ok(await s.evaluate(()=>__gm.sent.length===1 && __gm.sent[0].opt.attachments.length===2), 'Check now sends it with the two photos');
    // an answer that is not clear
    await s.evaluate(async()=>{ __gm.reply(__gm.sent[0].thread,'tester@example.com','Good day. LCT is '+fmt_(new Date(Date.now()+3*86400000),'MMM d')); await call('boardPreadvMail',B.token,{do:'run'}); await loadPreadv(true); });
    await seg('TODO'); await s.waitForSelector(item('PWDU1000001')+' .pv-check'); await s.locator(item('PWDU1000001')).scrollIntoViewIfNeeded(); await shot('b262-to-check');
    ok(/it has no time/.test(await s.textContent(item('PWDU1000001')+' .pv-check')) && /Good day\. LCT is/.test(await s.textContent(item('PWDU1000001')+' blockquote')), 'an answer with no time: To check, with the words of the email');
    await s.evaluate(async()=>{ __gm.reply(__gm.sent[0].thread,'tester@example.com','LCT: '+fmt_(new Date(Date.now()+3*86400000),'MMMM d, yyyy')+' 5:00 PM\nReturn to: SAMPLE CY'); await call('boardPreadvMail',B.token,{do:'run'}); await loadPreadv(true); });
    await seg('LCT'); await s.waitForSelector(item('PWDU1000001')); ok(/5:00 PM/.test(await s.textContent(item('PWDU1000001'))) && /SAMPLE CY/.test(await s.textContent(item('PWDU1000001'))) && !(await s.$(item('PWDU1000001')+' .pv-check')), 'a clear answer: the LCT and the return place are there');
    // the list of Cowork
    await seg('WEB'); const web = await s.$$eval('#pvList .pv-item', xs=>xs.map(x=>x.getAttribute('data-no'))); ok(web.join()==='PWDU1000002' && /Cowork/.test(await s.textContent('#pvLead')), 'Websites: only what is to request on the website of its line: '+web.join()); await shot('b263-websites');
    await s.click(item('PWDU1000002')+' [data-pv="check"]'); await s.fill('#pvNote','The website asks for a log-in'); await s.click('#pvSave'); await s.waitForFunction(()=>!$('modalRoot').textContent && !document.querySelector('#pvList .pv-item[data-no="PWDU1000002"]'));
    await seg('TODO'); ok(/The website asks for a log-in/.test(await s.textContent(item('PWDU1000002')+' .pv-check')), 'To check: it leaves the list of Cowork and waits for a person');
    await s.click(item('PWDU1000002')+' [data-pv="checked"]'); await s.waitForFunction(()=>!document.querySelector('.pv-item[data-no="PWDU1000002"] .pv-check')); await seg('WEB'); await s.click(item('PWDU1000002')+' [data-pv="request"]'); await s.fill('#pvRef','WEB-1'); await s.click('#pvSave'); await s.waitForFunction(()=>!$('modalRoot').textContent && !document.querySelector('#pvList .pv-item[data-no="PWDU1000002"]'));
    ok(await s.evaluate(()=>PV.data.items.find(x=>x.containerNo==='PWDU1000002').state==='REQUESTED'), 'Requested on the website: off the list until tomorrow');
    // On
    await s.click('#pvMailSet'); await s.selectOption('#pmMode','ON'); await s.click('#pvSave'); ok(/Press again/.test(await s.textContent('#pvSave')), 'On asks once more'); await s.click('#pvSave'); await s.waitForFunction(()=>/ON/.test($('pvMailPill').textContent) && !$('modalRoot').textContent);
    ok(/1 request goes out at the next check/.test(await card()), 'the card says what goes out at the next check'); await s.locator('#pvMailCard').scrollIntoViewIfNeeded(); await shot('b264-mail-on');
    ok(await wide()<=0, 'nothing runs past the screen'); ok(!errs.length, 'no errors on the page: '+errs.join(' | ').slice(0,400)); await c.close();
  };
  await run({ width:1366, height:900 }); await run({ width:390, height:844 }, true);
  console.log(fails ? fails+' FAILED' : 'AUTOMATIC PRE-ADVICE: ALL PASSED'); await b.close(); process.exit(fails?1:0);
})().catch(e=>{ console.log('CRASH', e.message.slice(0,900)); process.exit(1); });
