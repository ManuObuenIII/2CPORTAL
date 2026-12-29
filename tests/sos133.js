// Update 133 (December 29): an SOS opens a job order in MyMekaniko, next to the repair requests.
// Run: python3 build.py && node sos133.js   (pictures shots/b420, b421)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', viewport:{ width:1440, height:900 }, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs = [];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  const r = await s.evaluate(()=>{
    const out=[], t=(c,m)=>out.push([!!c,m]);
    setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_();
    // the SOS tab as it is live today: 15 columns
    { const o=tab_('SOS'); if (o) __DB.tabs.splice(__DB.tabs.indexOf(o),1); }
    __DB.tabs.push(new __Sheet('SOS',[SOS_HEADERS.slice(0,15)])); if (typeof tabMap_==='function') tabMap_().SOS='SOS';
    const H=n=>SOS_HEADERS.indexOf(n), rows=()=>tab_('SOS').getDataRange().getValues(), last=()=>rows().pop();
    const key=v=>{ if (v) __props.MYMEKANIKO_KEY=v; else delete __props.MYMEKANIKO_KEY; propsStale_(); };
    const d=loginUser('2C-0001','000000').token; let q=0; const sos=x=>sendSos(Object.assign({token:d,qid:'s130-'+(++q),plate:'NAA 1234',type:'breakdown',at:new Date().toISOString(),lat:14.61,lon:120.98},x));
    __mmUnits.length=0; ['NAA-1234','NBB 5678','NCC 9012'].forEach((p,i)=>__mmUnits.push({UNIT_ID:'U'+i,PLATE_NO:p,STATUS:'AVAILABLE',IN_SERVICE:true,JO_NO:'',JO_TYPE:'',JO_STATUS:'',OPEN_JOS:0}));
    const calls=()=>__mmCalls.filter(x=>x.action!=='status');
    key(''); __mmCalls.length=0; let a=sos({note:'walang susi'});
    t(a.ok&&!a.jo&&!__mmCalls.length&&last()[H('MYMEKANIKO')]===''&&rows()[0][16]==='MYMEKANIKO','without the key: saved as before, nothing sent; the two columns were added to a tab of 15 columns');
    key(__mmKey); a=sos({note:'Ayaw umandar',containerNo:'MSKU1234565'}); let k=calls().pop();
    t(/^2C-JO/.test(a.jo)&&last()[H('JOB ORDER')]===a.jo&&/^SENT/.test(last()[H('MYMEKANIKO')]),'the driver and the sheet get the job order '+a.jo);
    t(k.action==='breakdown'&&/SOS/.test(k.complaint)&&/Ayaw umandar/.test(k.complaint)&&/MSKU1234565/.test(k.complaint)&&/maps\.google/.test(k.location)&&/^SOS-\d{12}-1234$/.test(k.ref)&&!('token' in k),'SIRA ANG TRUCK → breakdown, with message, container and map');
    let n=calls().length, jo=a.jo; a=sos({qid:'s130-'+q}); t(calls().length===n,'the same SOS sent twice by the phone opens one job order');
    a=sos({note:'pa rin'}); t(a.jo===jo&&/added to the open/.test(last()[H('MYMEKANIKO')]),'a second breakdown joins the open job order');
    a=sos({plate:'NBB 5678',type:'accident'}); k=calls().pop(); t(k.action==='problem'&&k.type==='ACCIDENT REPAIR'&&k.grounded===true&&k.priority==='CRITICAL','AKSIDENTE → ACCIDENT REPAIR, out of service');
    ['holdup','medical','container','other'].forEach(y=>{ sos({plate:'NCC 9012',type:y}); k=calls().pop(); t(k.action==='problem'&&k.type==='OTHERS'&&k.grounded===false&&k.priority==='CRITICAL',y+' → OTHERS, the tractor stays in service'); });
    ['breakdown','accident'].forEach(y=>{ a=sendSos({name:'MARIO',qid:'open-'+y,type:y,plate:'NCC 9012'}); k=calls().pop(); t(a.jo&&k.action==='problem'&&k.grounded===false&&/not logged in/.test(k.reportedBy),'no log-in, '+y+': shown there, never takes the tractor out of service'); });
    const keep=SOS_OPEN_PER_HOUR; SOS_OPEN_PER_HOUR=2; n=calls().length; a=sendSos({name:'X',qid:'open-9',type:'other',plate:'NCC 9012'}); SOS_OPEN_PER_HOUR=keep;
    t(a.ok&&calls().length===n&&/^HELD/.test(last()[H('MYMEKANIKO')]),'more without a log-in than the limit: held for the office');
    mekanikoSync_(true); t(/^HELD/.test(last()[H('MYMEKANIKO')]),'the timer does not send a held one');
    __mmDown=true; a=sos({type:'other',note:'offline test'}); __mmDown=false; const R=tab_('SOS').getLastRow();
    t(a.ok&&/^NOT SENT/.test(last()[H('MYMEKANIKO')]),'MyMekaniko down: the SOS is saved'); let y=mekanikoSync_(true); t(/SOS: 1 sent/.test(y)&&/^2C-JO/.test(last()[H('JOB ORDER')]),'the next check sends it: '+y);
    const u=__mmUnits[0]; u.JO_STATUS='IN PROGRESS'; u.JO_MECHANICS='Mang Bert'; y=mekanikoSync_(true); t(last()[H('MYMEKANIKO')]==='IN PROGRESS · Mang Bert','progress: '+last()[H('MYMEKANIKO')]);
    y=mekanikoSync_(true); t(!/SOS/.test(y),'nothing new: nothing written');
    Object.assign(u,{JO_NO:'',JO_TYPE:'',JO_STATUS:'',OPEN_JOS:0}); mekanikoSync_(true); t(last()[H('MYMEKANIKO')]==='DONE','closed in MyMekaniko → DONE');
    MEKANIKO_SOS_ON=false; n=calls().length; sos({type:'other'}); t(calls().length===n,'switch off: only repair requests'); MEKANIKO_SOS_ON=true;
    sos({plate:'ZZZ 0000',type:'other',note:'plate na wala'}); t(/^NOT SENT: Unit not found/.test(last()[H('MYMEKANIKO')]),'a plate MyMekaniko does not have: '+last()[H('MYMEKANIKO')]);
    let e1=''; try { boardResendSos(d,2,1); } catch(e){ e1=e.message; } t(e1&&!/not found|changed/.test(e1),'a driver cannot use the board button: '+e1);
    return out; });
  r.forEach(x=>ok(x[0],x[1]));
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])');
  await s.evaluate(()=>go('sos')); await s.waitForSelector('#sosList .item'); await s.waitForTimeout(500);
  let x=await s.textContent('#sosList'); ok(/Job order 2C-JO/.test(x)&&/NOT IN MYMEKANIKO Unit not found/.test(x)&&/sent without a log-in/.test(x)&&/DONE/.test(x),'the board shows job orders, progress and what did not go through');
  await s.screenshot({path:'shots/b420-sos-mymekaniko.png',fullPage:true});
  await s.evaluate(()=>{ __mmUnits.push({UNIT_ID:'U9',PLATE_NO:'ZZZ0000',STATUS:'AVAILABLE',IN_SERVICE:true,JO_NO:'',OPEN_JOS:0}); });
  const n=await s.locator('#sosList [data-mms]').count(); await s.locator('#sosList .item',{hasText:'ZZZ 0000'}).locator('[data-mms]').click();
  await s.waitForFunction(v=>document.querySelectorAll('#sosList [data-mms]').length===v-1,n); ok(true,'Send to MyMekaniko opens the job order');
  const w=await s.locator('#sosList [data-row]').count(); await s.locator('#sosList [data-row]').first().click(); await s.waitForFunction(v=>document.querySelectorAll('#sosList [data-row]').length===v-1,w); ok(true,'Mark as seen still works');
  await s.setViewportSize({width:390,height:844}); await s.waitForTimeout(400); ok(await s.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'phone width: nothing past the edge'); await s.screenshot({path:'shots/b421-sos-phone.png'});
  ok(errs.filter(q=>!/log in|expired/i.test(q)).length===0,'no page error: '+errs.join(' | '));
  console.log(fails ? '\n'+fails+' FAILED' : '\nSOS TO MYMEKANIKO: ALL PASSED'); await b.close(); process.exit(fails?1:0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
