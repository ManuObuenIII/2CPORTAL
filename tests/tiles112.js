// Update 112 (December 27): the counters on top of every screen are buttons that filter the list under them.
// Every counter of every screen is pressed: the rows shown must be what it counts, a second press shows everything again.
// Run: python3 build.py && node tiles112.js   (pictures shots/b284 to b287)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
// what the drivers did: the same made-up trips as brd.js
const src = fs.readFileSync('brd.js', 'utf8'), from = src.indexOf('const seed = await p.evaluate(()=>{') + 'const seed = await p.evaluate(()=>{'.length, SEED = src.slice(from, src.indexOf('\n  });', from));
(async () => {
  const b = await chromium.launch();
  const run = async (size, phone) => {
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:size, timezoneId:'Asia/Manila', isMobile:!!phone, hasTouch:!!phone });
  await c.addInitScript(()=>{ window.__driverStarts = true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','102','109','110','112'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs=[];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.evaluate('(()=>{' + SEED + '\n})()');
  await s.evaluate(()=>{ __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
    const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), day=n=>{ const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+n); return d; }, ago=h=>new Date(Date.now()-h*3600000);
    const add=o=>{ const r=SHIP_HEADERS.map(()=> ''); Object.keys(o).forEach(k=>{ r[SHC[k]]=o[k]; }); sh.appendRow(r); };
    [['1','LOADED',-16],['2','LOADED',-7],['3','LOADED',-2],['4','EMPTY',''],['5','EMPTY','']].forEach(x=>add({ 'ADDED AT':new Date(), 'SHIPMENT ID':'SH-T-'+x[0], KIND:x[1], 'CONTAINER NO.':'PRTU110000'+x[0], SIZE:'40', 'SHIPPING LINE':'SAMPLE LINE', CLIENT:'SAMPLE CLIENT', STATUS:'AVAILABLE', PORT:'MICT', SOURCE:'INCOMING', 'PORT DATE':x[2]===''?'':day(x[2]) }));
    [['SITC',90],['CMA',80],['RCL',70],['MSC',60],['OOCL',50]].forEach((x,i)=>add({ 'ADDED AT':ago(x[1]+20), 'SHIPMENT ID':'PS-'+i, KIND:'LOADED', 'CONTAINER NO.':'PVDU100000'+(i+1), SIZE:'40', 'SHIPPING LINE':x[0], CLIENT:'SAMPLE CLIENT', STATUS:'GONE', PORT:'MICT', SOURCE:'INCOMING', 'OUT AT':ago(x[1]) })); });
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForFunction(()=>B.data);
  // rows of a list: table rows without the heading, the total and the opened details
  const rows = sel => s.$$eval(sel, l=>l.filter(x=>x.offsetParent && !x.querySelector('th') && !x.matches('.total, .tt-steps')).length);
  const tile = (box, words) => s.evaluateHandle(([box, words])=>[...document.querySelectorAll('#'+box+' .tile')].find(t=>t.textContent.slice(t.querySelector('b').textContent.length).trim().indexOf(words)===0) || null, [box, words]);
  const num = h => h.evaluate(t=>parseFloat(t.querySelector('b').textContent.replace(/[₱,]/g,''))), on = async (box, words) => (await tile(box, words)).evaluate(t=>t.classList.contains('on') && t.getAttribute('aria-pressed')==='true');
  const show = async (scr, ready) => { await s.evaluate(k=>go(k), scr); await s.waitForFunction(ready); await s.waitForTimeout(150); };
  // press a counter: n = the rows it must leave (nothing = the number on the counter), then press it again: all rows are back
  const check = async (box, words, sel, n) => {
    const all = await rows(sel), t = await tile(box, words);
    if (!t.asElement()) return ok(false, box+' has no counter "'+words+'"');
    const want = n===undefined ? await num(t) : n;
    await t.asElement().click(); const got = await rows(sel), lit = await on(box, words);
    const note = await s.$$eval('.tf-note[data-for="'+box+'"]', l=>l.length), again = await tile(box, words);
    await again.asElement().click(); const back = await rows(sel), off = !(await on(box, words)) && !(await s.$('.tf-note[data-for="'+box+'"]'));
    ok(got===want && lit && note<=1 && back===all && off, words+': '+got+' of '+all+' rows'+(got===want ? '' : ', '+want+' expected')+(back===all ? '' : ', then '+back)+(lit ? '' : ', not lit')+(off ? '' : ', stays on'));
  };
  const plain = async (box, words, sel) => { const all = await rows(sel), t = await tile(box, words); if (!t.asElement()) return ok(false, box+' has no counter "'+words+'"'); await t.asElement().click(); ok(await rows(sel)===all && !(await on(box, words)), words+': shows the whole list, '+all); };

  console.log(' Pre-adviser');
  await show('preadv', ()=>PV.data && !PV.busy);
  await s.evaluate(()=>{ const l=PV.data.items, one=l[0]; l.forEach((x,i)=>{ x.state=['PHOTOS','REQUESTED','LCT','BOOKED','BOOKED','LCT','PHOTOS'][i]||x.state; x.noBook=i===5; x.done=''; }); PV.filter='ALL'; renderPreadv(); });
  for (const w of ['To do now','Waiting for photos','Waiting for the line','With an LCT, not booked','Return booked']) await check('pvTiles', w, '#pvList .pv-item');
  await (await tile('pvTiles','Return booked')).asElement().click(); ok(/Return booked 2\*/.test((await s.$$eval('#pvSeg button', l=>l.map(x=>x.textContent+(x.classList.contains('on')?'*':'')))).join()), 'the button Return booked stands in the row of filters while it is on');
  await s.evaluate(()=>scrollTo(0,0)); await s.screenshot({ path:'shots/'+(phone?'b286-counters-preadviser-phone':'b284-counters-preadviser')+'.png' });

  console.log(' Booking');
  await show('ship', ()=>SP.data && !SP.busy);
  await s.evaluate(()=>{ const d=SP.data, a=d.available[0]; d.assigned=[['ASSIGNED',0],['ASSIGNED',1],['RUNNING',2]].map((x,i)=>Object.assign({}, d.available[x[1]], { id:'AS-'+i, containerNo:'ASGU000000'+i, state:x[0], plate:'NAA 1234', driver:'JUAN DELA CRUZ' }));
    d.counts.ASSIGNED=2; d.counts.RUNNING=1; d.available[1].noRate=true; d.counts.NORATE=1; d.budget={ on:true, can:true, prefill:true, column:false }; renderShip(); });
  const AV='#spList tr[data-id]', AS='#spAssigned tr';
  await check('spTiles','Empty returns waiting',AV); await check('spTiles','Loaded waiting',AV); await check('spTiles','Sent, not started',AS); await check('spTiles','On the way',AS);
  await check('spTiles','Port storage so far',AV,2); await check('spTiles','Waiting, not in the rate matrix',AV);
  await s.click('#spSeg button:nth-child(2)'); await (await tile('spTiles','Port storage so far')).asElement().click(); ok(await rows(AV)===2, 'a counter sets the other filters of Booking back to all');
  ok(await rows(AS)===2, 'the storage filter works on With a tractor too: '+await rows(AS)); await s.evaluate(()=>scrollTo(0,0));
  await s.screenshot({ path:'shots/'+(phone?'b287-counters-booking-phone':'b285-counters-booking')+'.png' });
  await s.evaluate(()=>{ SP.fee='ALL'; TF.ship='NORATE'; SP.data.counts.NORATE=0; renderShip(); });
  ok(!!(await s.$('.tf-note[data-for="spTiles"]')), 'the way back stays when the counter fell to 0 and is gone'); await s.click('.tf-note[data-for="spTiles"]'); ok(await rows(AV)===5, '"✕ Only" shows everything again');

  console.log(' Truck assignment');
  await show('chassis', ()=>CS.data && !CS.busy);
  await s.evaluate(()=>{ const d=CS.data, m=(no,status,o)=>Object.assign({ row:+no, no:'CH-'+no, type:'40', notes:'', status, tractor:'', tractorDriver:'', work:'', seen:null, standing:false }, o||{}); d.list=[m(1,'ACTIVE',{ seen:{ onTrip:true, plate:'NAA 1234', driver:'X', place:'Y', days:0 } }),m(2,'ACTIVE',{ standing:true }),m(3,'ACTIVE'),m(4,'REPAIR'),m(5,'OUT')]; Object.assign(d.counts,{ inUse:3,onTrip:1,standing:1,repair:1 }); renderChassis(); });
  for (const w of ['In use','On a trip now','Standing','In repair']) await check('csTiles', w, '#csList tr');

  console.log(' 2C Rider');
  await show('rider', ()=>RD.data && !RD.busy);
  await s.evaluate(()=>{ const m=(id,step)=>({ id, plate:'P'+id, driver:'D', containers:['C'+id], size:'40', line:'', port:'MICT', drop:'', client:'', step, gpAt:step?'1':'', bAt:step>1?'1':'', inAt:step===3?'1':'', budget:{} }); RD.data.todo=[m('1',0),m('2',2),m('3',1)]; RD.data.done=[m('4',3)]; RD.data.counts={ todo:3, ready:1, done:1 }; renderRider(); });
  await plain('rdTiles','Trucks to meet','#rdList .rd-card'); await check('rdTiles','Gate pass and budget handed','#rdList .rd-card'); 
  await (await tile('rdTiles','Gated in')).asElement().click(); ok(await rows('#rdList .rd-card')===1 && await on('rdTiles','Gated in'), 'Gated in: opens its tab'); await (await tile('rdTiles','Gated in')).asElement().click(); ok(await rows('#rdList .rd-card')===3, 'pressed again: back to the trucks to meet');

  console.log(' Trips');
  await show('trips', ()=>TP.data && !TP.busy);
  await s.evaluate(()=>{ const l=TP.data.trips, a=l[0]; [{ budget:0,total:0,toll:0,diesel:0,diff:0 },{ budget:100,total:0,toll:0,diesel:0,diff:100 }].forEach((o,i)=>l.push(Object.assign({}, a, o, { id:'T'+i, tripId:'T'+i }))); renderTrips(); });
  const TR='#reportList tr'; ok(await rows(TR)>=3, 'three trips');
  { const base = await rows(TR)-3; await check('tpTiles','Budget received',TR,2+base); await check('tpTiles','Fixed expenses',TR,0+base); await check('tpTiles','Toll',TR,1+base); await check('tpTiles','Abono',TR,2+base); await check('tpTiles','Liquidated expenses',TR,1+base); }
  await (await tile('tpTiles','Toll')).asElement().click(); ok(/With toll/.test(await s.evaluate(()=>tripFilterText())), 'the PDF of Trips says what is shown'); await s.click('#tpClear'); ok(!(await s.$('.tf-note')), 'Clear takes the counter off too');

  console.log(' Confirm trips');
  await s.evaluate(()=>{ document.querySelectorAll('[data-tab]').forEach(t=>{ t.hidden=t.getAttribute('data-tab')!=='confirm'; }); CE.data={ on:true, waiting:[], done:[] }; const w={ photos:[], route:'', what:'GATED OUT', client:'' }, m=(i,days)=>Object.assign({ tripId:'W'+i, ms:1, date:'Dec 20', driver:'D'+i, plate:'P', tripLabel:'x', containerNo:'C'+i, size:'40', drop:'A', pickup:'B' }, w, { tripId:'W'+i, days }); CE.data.on=true; CE.data.waiting=[m(1,4),m(2,1),m(3,4)]; CE.data.waitingCount=3;
    CE.data.done=[['CONFIRMED',500],['CONFIRMED',''],['REFUSED','']].map((x,i)=>({ tripId:'X'+i, status:x[0], penalty:x[1], driver:'D', plate:'P', containerNo:'C', date:'Dec 1', at:'Dec 2', by:'A', what:'GATED OUT', tripLabel:'x', size:'40', drop:'A', pickup:'B', note:'', reason:'' })); renderConfirm(); });
  await check('ceTiles','Longest wait','#ceWait tr',2); await check('ceTiles','With a penalty','#ceDone tr'); await plain('ceTiles','Trips waiting','#ceWait tr');

  await s.fill('#ceFind','no such'); ok((await rows('#ceWait tr'))===0 && /No waiting trip matches the search/.test(await s.textContent('#ceWait')) && /No confirmation matches the search/.test(await s.textContent('#ceDone')), 'the search of Confirm trips says what it said before'); await s.fill('#ceFind','');

  console.log(' Proof of return');
  await show('por', ()=>PR.data && !PR.busy);
  await s.evaluate(()=>{ const w=PR.data.waiting[0]; PR.data.waiting.push(Object.assign({}, w, { tripId:'W2', days:5 })); PR.data.waitingCount=2; renderPor(); });
  await check('prTiles','Oldest trip','#prWait tr',1); await plain('prTiles','Trips waiting','#prWait tr');

  console.log(' Budget planning');
  await show('bplan', ()=>BP.data && !BP.busy);
  await s.evaluate(()=>{ const m=(id,req)=>({ id, containerNo:id, size:'40', line:'', client:'', route:'', trip:'', req, driver:'', fixed:1, budget:2, from:'', state:'' }), q=(id,status)=>({ id, status, total:5, budget:5, fixed:1, n:1, at:'Dec 1', by:'A', items:[], lines:[], containers:[] });
    BP.data.containers=[m('A',''),m('B','R1'),m('C','')]; BP.data.requests=[q('R1','REQUESTED'),q('R2','APPROVED'),q('R3','APPROVED'),q('R4','TRANSFERRED')]; renderBplan(); });
  await check('bpTiles','To request','#bpBody tr[data-bpid]');
  for (const [w, n] of [['Waiting for Finance',1],['Approved, to transfer',2]]) { await (await tile('bpTiles',w)).asElement().click(); const t = (await s.$$eval('#bpBody [data-bpa="pdf"]', l=>l.length)); ok(t===n && await on('bpTiles',w), w+': '+t+' requests'); await (await tile('bpTiles',w)).asElement().click(); ok(await s.$$eval('#bpBody [data-bpa="pdf"]', l=>l.length)===4, 'pressed again: all 4'); }

  console.log(' Payroll');
  await show('payroll', ()=>PY.data && !PY.busy);
  await s.evaluate(()=>{ const w=PY.data.weeks ? PY.data.weeks[PY.week] : PY.data, a=(w.rows||PY.data.rows)[0]; (w.rows||PY.data.rows).push(Object.assign({}, a, { driver:'PAID ONE', paid:{ at:'Dec 1', by:'A', amount:1 } }), Object.assign({}, a, { driver:'NO MOVE', count:0 })); renderPayroll(); });
  await check('pyTiles','Marked paid','#pyList table:first-of-type tr',1); await check('pyTiles','Still to pay','#pyList table:first-of-type tr',2); await check('pyTiles','Moves','#pyList table:first-of-type tr',2);

  console.log(' Billing');
  await show('billing', ()=>BL.data && !BL.busy);
  await s.evaluate(()=>{ const m=(no,paid,ago)=>({ no, client:'C', date:'Dec 1', period:'', count:1, total:5, due:'Dec 30', paid, paidOn:paid?'Dec 2, 2026':'', paidMs:paid?Date.now()-ago*86400000:0, overdue:false, payRef:'', paidBy:'', pdf:'' }); BL.data.statements=[m('S1',false),m('S2',true,3),m('S3',true,45),m('S4',false)]; renderBilling(); renderStatements(); });
  await check('blTiles','Billed, not yet paid','#blStList tr',2); await check('blTiles','Collected in the last 30 days','#blStList tr',1);

  console.log(' Portal accounts');
  await show('accts', ()=>PA.data && !PA.busy);
  await s.evaluate(()=>{ const m=(broker,stopped)=>({ broker, deposits:1, paid:1, balance:1, inYard:1, stopped, pending:0, booking:'' }); PA.data.wallets=[m('B1',1),m('B2',0)]; renderAccts(); });
  await check('paTiles','Containers that cannot leave','#paWal tr',1);

  console.log(' Fleet upkeep, driving hours, scorecard, fuel, waiting time, users');
  await show('upkeep', ()=>UPK.data && !UPK.busy); for (const w of ['Expired','To renew within','In order']) await check('ukTiles', w, '#ukList tr');
  await s.evaluate(()=>{ UPK.data.pms=[{ plate:'A',next:'',overdue:2,docAlert:'' },{ plate:'B',next:'x',overdue:0,docAlert:'' }]; UPK.data.counts.pms=1; renderUpkeep(); }); await check('ukTiles','Tractors with overdue PMS','#ukPms tr');
  await show('hours', ()=>HRS.data); await check('hrTiles','Drivers who drove','#hrList tr[data-h]'); await check('hrTiles','Longest day','#hrList tr[data-h]',1);
  await show('score', ()=>document.querySelector('#scTiles .tile')); await check('scTiles','Drivers with a move','#scList tr'); await check('scTiles','Repair requests','#scList tr'); ok(!(await (await tile('scTiles','Moves per driver')).evaluate(t=>t.classList.contains('tap'))), 'an average is no button');
  await show('fuel', ()=>FU.data && document.querySelector('#fuTiles .tile')); await check('fuTiles','Tractors to look at','#fuList table:first-of-type tr'); await check('fuTiles','Liters bought on the road','#fuList table:first-of-type tr',1);
  await show('wait', ()=>document.querySelector('#wtTiles .tile')); await check('wtTiles','Over','#wtList table:first-of-type tr'); await check('wtTiles','Hours past','#wtList table:first-of-type tr',1);
  await show('users', ()=>US.data && document.querySelector('#usTiles .tile')); for (const w of ['Office accounts','Drivers','Without an email']) await check('usTiles', w, '#usList > table > tbody > tr');

  console.log(' Track and trace, container yard');
  await show('track', ()=>TT.data && !TT.busy);
  await s.evaluate(()=>{ const m=(k,stage,done,link)=>({ key:k, containerNo:k, stage, done, clientLink:link, brokerLink:false, steps:[], words:'', at:'' }); TT.data.containers=true; TT.data.list=[m('A',0,false,true),m('B',2,false,false),m('C',5,true,true),m('D',3,false,true)]; TT.data.counts={ moving:2, scheduled:1, done:1, noLink:1 }; renderTrack(); });
  for (const w of ['Moving','Scheduled','Done','Not on any link']) await check('ttTiles', w, '#ttList tr');
  await show('yard', ()=>YD.data && !YD.busy); await (await tile('cyTiles','In the yard')).asElement().click(); ok(await s.evaluate(()=>YD.view)==='out' && await on('cyTiles','In the yard'), 'In the yard opens the outgoing side'); await (await tile('cyTiles','Arriving')).asElement().click(); ok(await s.evaluate(()=>YD.view)==='in', 'Arriving opens the incoming side');

  // the keyboard, the scroll, no sideways scroll, log-out
  await show('users', ()=>US.data); await s.evaluate(()=>scrollTo(0,0));
  await (await tile('usTiles','Drivers')).asElement().focus(); await s.keyboard.press('Enter'); ok(await on('usTiles','Drivers') && await s.evaluate(()=>document.activeElement.textContent.indexOf('Drivers')>-1), 'Enter presses a counter and the focus stays on it');
  await s.keyboard.press(' '); ok(!(await on('usTiles','Drivers')), 'the space bar presses it too');
  for (const k of ['preadv','ship','trips','users','bplan']) { await s.evaluate(k=>go(k), k); await s.waitForTimeout(150); const w = await s.evaluate(()=>document.documentElement.scrollWidth-innerWidth); if (w>1) ok(false, k+' scrolls sideways: '+w); }
  await s.evaluate(()=>{ TF.trips='toll'; billClear(); }); ok(await s.evaluate(()=>!Object.keys(TF).length), 'after a log-out no counter is on');
  ok(!errs.length, 'no errors '+errs.join(' | '));
  await c.close();
  };
  console.log('COMPUTER'); await run({ width:1280, height:900 }, false);
  console.log('PHONE'); await run({ width:390, height:844 }, true);
  await b.close(); console.log(fails ? fails+' FAILED' : 'ALL PASSED');
})();
