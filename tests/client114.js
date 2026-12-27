// Update 114 (December 27): the columns of the Available list on Booking as in MANU's mark-up: Client (code and name), the gate pass with the storage and
// demurrage days, the port and the gatepass remark under the port storage fee.
// Run: python3 build.py && node client114.js   (pictures shots/b300 and b301)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const run = async (size, phone) => {
    const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:size, timezoneId:'Asia/Manila', isMobile:!!phone, hasTouch:!!phone });
    await c.addInitScript(()=>{ window.__queue=true; window.__short=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','109','110','112'].forEach(n=>{ window['__step'+n]=true; }); });
    const s = await c.newPage(), errs=[];
    s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
    await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
    await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
    await s.addScriptTag({ path:'mlsample.js' });
    await s.evaluate(()=>{ setupPortal(); mlSample(); __props.MLIST_SHEET_ID='MLTEST'; __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=false;
      const kc=mlRead_; mlRead_=src=>/^client$/i.test(src)?[{ 'CLIENT NAME':'Sample Client One', 'CLIENT CODE':'SC1' }]:kc(src);
      const sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS), day=n=>{ const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+n); return d; };
      const add=o=>{ const r=SHIP_HEADERS.map(()=> ''); Object.keys(o).forEach(k=>{ r[SHC[k]]=o[k]; }); r[SHC['ADDED AT']]=new Date(); r[SHC['STATUS']]='AVAILABLE'; sh.appendRow(r); };
      const inc={ 'KIND':'LOADED', 'SOURCE':'INCOMING', 'BROKER':INCOMING_BROKER, 'SIZE':'40', 'SHIPPING LINE':'SAMPLE LINE', 'WEIGHT':'85500', 'ITEM':'Sample goods' };
      add(Object.assign({}, inc, { 'SHIPMENT ID':'SH-114-1', 'CONTAINER NO.':'PRTU1140001', 'PORT':'ATI', 'CLIENT':'SAMPLE CLIENT ONE', 'CLIENT CODE':'SC1', 'REMARKS':'DEA 12/16 UNLOAD', 'GATE PASS':day(-13), 'STORAGE VALIDITY':day(-11), 'DEMURRAGE':day(-7), 'PORT DATE':day(-20) }));
      add(Object.assign({}, inc, { 'SHIPMENT ID':'SH-114-2', 'CONTAINER NO.':'PRTU1140002', 'PORT':'MICT', 'CLIENT':'XYZ', 'CLIENT CODE':'XYZ', 'STORAGE VALIDITY':day(3), 'PORT DATE':day(-2) }));
      add({ 'SHIPMENT ID':'SH-114-3', 'KIND':'EMPTY', 'CONTAINER NO.':'PRTU1140003', 'SIZE':'20', 'SHIPPING LINE':'SAMPLE LINE', 'DESTINATION':'MICT', 'CLIENT':'OCL', 'LCT':day(2) }); });
    await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])');
    await s.evaluate(()=>go('ship')); await s.waitForSelector('#spList tr[data-id="SH-114-1"]');
    const head = await s.$$eval('#spList th', l=>l.map(x=>x.textContent).join('|'));
    ok(head==='|Client|Container|LCT / storage|Port storage fee|Booking date & time|' || head==='|Client|Container|LCT|Port storage fee|Booking date & time|', 'the headings: '+head);
    const cells = id => s.$$eval('#spList tr[data-id="'+id+'"] td', l=>l.map(x=>x.innerText.replace(/\s+/g,' ').trim()));
    const a = await cells('SH-114-1'), n = await cells('SH-114-2'), e = await cells('SH-114-3'), at = phone ? 2 : 4;
    ok(/^Client code: SC1 Client name: SAMPLE CLIENT ONE Broker: ONE CRYSTAL LOGISTICS OPC Sample goods · 85500 kg/.test(a[1]) && !/GATE|From|DEA/.test(a[1]), 'Client: the code, the name, the broker, the item, the weight: '+a[1]);
    ok(/^Gatepass: \w{3} \d+ Storage: \w{3} \d+ EXPIRED STORAGE Demurrage: \w{3} \d+ \(expired\)$/.test(a[3]), 'the gate pass stands above the storage and the demurrage: '+a[3]);
    ok(/₱[\d,.]+ Day 21 · ₱10,000\.00 a day From: ATI( South Harbor)? RED = DEA · 12\/16 UNLOAD$/.test(a[at]), 'the port and the remark stand under the fee: '+a[at]);
    ok(/^Client code: XYZ Client name: not in the Masterlist/.test(n[1]) && /^Storage: /.test(n[3]) && /From: MICT$/.test(n[at]), 'a code the Masterlist does not know, no gate pass yet: '+n[1]+' / '+n[3]);
    ok(!/Client/.test(e[1]) && /To: MICT$/.test(e[at]), 'an empty of the yard report: no client lines, the port it goes to: '+e[1]+' / '+e[at]);
    ok(/^PRTU1140001 Loaded · 40' SAMPLE LINE/.test(a[2]) && /^PRTU1140003 Empty · 20' SAMPLE LINE/.test(e[2]), 'update 115: the condition, the size and the shipping line stand under the container number: '+a[2]+' / '+e[2]);
    ok((await s.textContent('#spAsCard h3')).trim()==='With a driver' && /No shipment is with a driver right now/.test(await s.textContent('#spAssigned')), 'update 115: the second list is called With a driver');
    const said = await s.evaluate(()=>{ const t=[...document.querySelectorAll('body *')].filter(x=>!/^(SCRIPT|STYLE)$/.test(x.tagName)); return { old:t.filter(x=>[...x.childNodes].some(k=>k.nodeType===3&&/Incoming sheet/i.test(k.nodeValue))||/Incoming sheet/i.test(x.title||'')).length, tag:document.querySelector('#spList tr[data-id="SH-114-1"] td:last-child').textContent, card:document.querySelector('#spIncRead').closest('.row').textContent, kept:SP.data.available[0].source }; });
    ok(said.old===0 && /^Dispatching sheet/.test(said.tag) && /^Dispatching sheet/.test(said.card) && said.kept==='INCOMING', 'the board says Dispatching sheet, nowhere Incoming sheet: '+JSON.stringify(said));
    ok(/Dispatching sheet cannot/.test(await s.evaluate(async()=>{ toast('The Incoming sheet cannot be opened.', true); await new Promise(r=>setTimeout(r,50)); return document.querySelector('#toasts').textContent; })), 'a message of the server too');
    await s.fill('#spFind','sc1'); const f1 = await s.$$eval('#spList tr[data-id]', l=>l.length); await s.fill('#spFind','sample client one'); const f2 = await s.$$eval('#spList tr[data-id]', l=>l.length); await s.fill('#spFind','');
    ok(f1===1 && f2===1, 'the search finds a container by the client code and by the client name');
    ok(await s.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'the page does not scroll sideways');
    await s.evaluate(()=>document.querySelectorAll('.toast').forEach(x=>x.remove())); await s.locator('#spList').scrollIntoViewIfNeeded();
    if (phone) await s.evaluate(()=>{ $('spList').scrollLeft=document.querySelector('#spList td.sp-mv').offsetLeft-10; });
    await s.locator('#spList').screenshot({ path: phone ? 'shots/b301-booking-client-phone.png' : 'shots/b300-booking-client-column.png' });
    ok(errs.length===0, 'no page error: '+errs.join(' | '));
    await c.close();
  };
  console.log('— a computer'); await run({width:1440,height:900}, false);
  console.log('— a phone'); await run({width:390,height:844}, true);
  console.log(fails ? ('\n'+fails+' FAILED') : '\nBOOKING CLIENT COLUMN: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
