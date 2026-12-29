// Update 126 (December 29): 2C Rider, the list Inside the port (MANU: "a view of the trucks inside the port. So they can assist").
// Run: python3 build.py && node inside126.js   (pictures shots/b370, b371)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, isMobile:true, hasTouch:true, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs=[];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html') + '?page=rider'); await s.waitForSelector('#loginView:not([hidden])');
  const srv = await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_();
    const U=SpreadsheetApp.openById(DB_ID).getSheetByName('USERNAME');
    U.appendRow(['rider1','test-pass-7','Rider','','owner@example.com','Rider Rico','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
    const now=Date.now(), D=ownSheet_(DISPATCH_SHEET, DISPATCH_HEADERS), T=ownSheet_(STATUS_SHEET, STATUS_HEADERS), L=ownSheet_(LIVE_SHEET, LIVE_HEADERS), R=ownSheet_(RIDER_SHEET, RIDER_HEADERS);
    const put=(sh,H,M,o)=>{ const r=H.map(()=> ''); for (const k in o) r[M[k]]=o[k]; sh.appendRow(r); };
    const ago=m=>new Date(now-m*60000);
    const dp=(id,plate,drv,pick,type,no,st,trip,more)=>put(D,DISPATCH_HEADERS,DC,Object.assign({'CREATED AT':ago(600),'DISPATCH ID':id,'PLATE':plate,'DRIVER':drv,'TRIP TYPE':type,'PICKUP':pick,'DROP / CONSIGNEE':type==='TALA_PORT'?'MICT':'TALA','CONTAINER NO.':no,'SIZE':'40','SHIPPING LINE':'SAMPLE LINE','STATUS':st,'TRIP ID':trip||'','CLIENT':'SAMPLE CLIENT'},more||{}));
    const st=(m,plate,drv,status,trip,type,pick,drop,no)=>put(T,STATUS_HEADERS,SC,{'TIMESTAMP':ago(m),'PLATE':plate,'DRIVER':drv,'STATUS':status,'TRIP ID':trip,'TRIP TYPE':type,'PICKUP':pick,'DROP / CONSIGNEE':drop,'CONTAINER NO.':no,'SIZE':'40'});
    const gate=(id,m)=>put(R,RIDER_HEADERS,RDC,{'DISPATCH ID':id,'GATE PASS AT':ago(m+5),'BUDGET AT':ago(m+4),'BUDGET':1000,'GATE IN AT':ago(m),'GATE IN BY':'Rider Rico'});
    const J='JUAN DELA CRUZ';
    dp('A1','INA 1','DRIVER ONE','MICT','PORT_TALA','AAAU1','ACCEPTED','T1');  st(230,'INA 1','DRIVER ONE',S.OTW_PICKUP,'T1','PORT_TALA','MICT','TALA','');  gate('A1',200); st(190,'INA 1','DRIVER ONE',S.AT_PICKUP,'T1','PORT_TALA','MICT','TALA','');      // at the pick-up, gate in marked before
    dp('A2','INA 2',J,'ATI','PORT_TALA','AAAU2','ACCEPTED','T2');  st(20,'INA 2',J,S.AT_PICKUP,'T2','PORT_TALA','ATI','TALA','');                                  // at the pick-up, no gate in
    dp('A3','INA 3','DRIVER THREE','MICT','PORT_TALA','AAAU3','ASSIGNED','');  gate('A3',10);                                                                       // gate in, the driver tapped nothing
    dp('A4','INA 4','DRIVER FOUR','TALA','TALA_PORT','AAAU4','ACCEPTED','T4');  st(40,'INA 4','DRIVER FOUR',S.AT_DROP,'T4','TALA_PORT','TALA','MICT','AAAU4');         // returning
    dp('A5','INA 5','DRIVER FIVE','TALA','TALA_PORT','AAAU5','DONE','T5');  st(50,'INA 5','DRIVER FIVE',S.AT_DROP,'T5','TALA_PORT','TALA','MICT','AAAU5'); st(15,'INA 5','DRIVER FIVE',S.DROPPED,'T5','TALA_PORT','TALA','MICT','AAAU5');
    dp('A6','INA 5','DRIVER FIVE','MICT','PORT_TALA','AAAU6','ASSIGNED','');                                                                                         // dropped, next one from the same port
    dp('B1','OUT 1','DRIVER SIX','MICT','PORT_TALA','BBBU1','ACCEPTED','U1');  st(90,'OUT 1','DRIVER SIX',S.AT_PICKUP,'U1','PORT_TALA','MICT','TALA',''); gate('B1',80); st(30,'OUT 1','DRIVER SIX',S.CONTAINER_OUT,'U1','PORT_TALA','MICT','TALA','BBBU1');      // left
    dp('B2','OUT 2','DRIVER SEVEN','TALA','TALA_PORT','BBBU2','DONE','U2');  st(30,'OUT 2','DRIVER SEVEN',S.DROPPED,'U2','TALA_PORT','TALA','MICT','BBBU2');            // dropped, nothing next
    dp('B3','OUT 3','DRIVER EIGHT','TALA','TALA_PORT','BBBU3','ACCEPTED','U3');  st(30,'OUT 3','DRIVER EIGHT',S.AT_PICKUP,'U3','TALA_PORT','TALA','MICT','');           // at the Tala yard
    dp('B4','OUT 4','DRIVER NINE','MICT','PORT_TALA','BBBU4','ACCEPTED','U4');  st(5*1440,'OUT 4','DRIVER NINE',S.AT_PICKUP,'U4','PORT_TALA','MICT','TALA','');         // five days ago
    dp('B5','OUT 5','DRIVER TEN','MICT','PORT_TALA','BBBU5','CANCELLED','U5');  st(30,'OUT 5','DRIVER TEN',S.AT_PICKUP,'U5','PORT_TALA','MICT','TALA','');              // cancelled
    dp('B6','OUT 6','DRIVER TWELVE','MICT','PORT_TALA','BBBU6','ACCEPTED','U6');  st(10,'OUT 6','DRIVER TWELVE',S.OTW_PICKUP,'U6','PORT_TALA','MICT','TALA','');        // still on the road
    dp('A7','INA 7','DRIVER ELEVEN','MICT','PORT_TALA','AAAU7','ACCEPTED','T7');  st(60,'INA 7','DRIVER ELEVEN',S.AT_DROP,'T7B','TALA_PORT','TALA','MICT','AAAU8'); st(25,'INA 7','DRIVER ELEVEN',S.DROPPED,'T7B','TALA_PORT','TALA','MICT','AAAU8'); st(24,'INA 7','DRIVER ELEVEN',S.OTW_PICKUP,'T7','PORT_TALA','MICT','TALA','');
    put(L,LIVE_HEADERS,{'PLATE':0,'LATITUDE':6,'LONGITUDE':7,'LOCATION AT':8},{'PLATE':'INA 2','LATITUDE':14.59,'LONGITUDE':120.96,'LOCATION AT':ago(3)});
    try { SpreadsheetApp.flush(); } catch(e) {}
    const v=boardRider(officeLogin('rider1','test-pass-7').token), pick=p=>v.inside.find(x=>x.plate===p);
    RIDER_INSIDE=false; const off=boardRider(officeLogin('rider1','test-pass-7').token).inside; RIDER_INSIDE=true;
    return { v:v.inside, a:pick('INA 1'), two:pick('INA 2'), three:pick('INA 3'), four:pick('INA 4'), five:pick('INA 5'), seven:pick('INA 7'), n:v.counts.inside, off, build:APP_BUILD, ch:(APP_CHANGES.find(c=>c.v===126)||{}).v }; });
  const plates = srv.v.map(x=>x.plate);
  ok(srv.build>=126 && srv.ch===126, 'version 126 with its lines in What is new');
  ok(plates.filter(p=>/^INA|^OUT/.test(p)).slice().sort().join()==='INA 1,INA 2,INA 3,INA 4,INA 5,INA 7', 'inside: picking up, gated in, returning, dropped with the next one from the same port; not the ones that left, are cancelled, on the road, at TCSI or five days old: '+plates.join());
  ok(srv.a && srv.a.min===200 && srv.a.long && /Rider Rico/.test(srv.a.gateBy) && srv.a.what==='PICKUP', 'the time counts from the gate in when that was first: '+(srv.a&&srv.a.min)+' min, red');
  ok(srv.two && srv.two.port==='ATI South Harbor' && !srv.two.gateIn && srv.two.lat===14.59 && srv.two.phone, 'the port, no gate in marked, the last location and the phone number of the driver: '+JSON.stringify(srv.two));
  ok(srv.three && srv.three.min===10 && srv.three.said==='' && srv.three.containers.join()==='AAAU3', 'gated in, no tap of the driver yet');
  ok(srv.four && srv.four.what==='RETURN' && srv.four.min===40, 'returning a container');
  ok(srv.five && srv.five.what==='NEXT' && srv.five.containers.join()==='AAAU6' && srv.five.min===50, 'dropped at the port, the next container from the same port: the time counts from its arrival');
  ok(srv.seven && srv.seven.what==='NEXT' && srv.seven.min===60, 'the same after the driver tapped On The Way Pickup');
  ok(srv.off===null, 'RIDER_INSIDE = false: no list');
  await s.fill('#liUser','rider1'); await s.fill('#liPw','test-pass-7'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForSelector('#rdTin:not([hidden])');
  await s.click('#rdTin'); await s.waitForSelector('.rd-port');
  const look = await s.evaluate(()=>({ n:document.querySelectorAll('#rdList .rd-card').length, count:$('rdNin').textContent, ports:[...document.querySelectorAll('.rd-port')].map(x=>x.textContent), first:document.querySelector('#rdList .rd-card').textContent,
    tel:[...document.querySelectorAll('#rdList a[href^="tel:"]')].length, map:[...document.querySelectorAll('#rdList a[href*="maps"]')].map(a=>a.href+' '+a.textContent).join(), long:document.querySelectorAll('#rdList .rd-card.long').length, wide:document.documentElement.scrollWidth, txt:$('rdList').textContent }));
  ok(look.n===srv.n && look.count===String(srv.n) && look.ports.length===new Set(srv.v.map(x=>x.port)).size, 'one card per truck, under its port: '+look.ports.join(' | '));
  ok(look.tel>=1 && /14\.59,120\.96/.test(look.map) && /3m ago/.test(look.map) && look.long>=1 && /3 h 20 min/.test(look.txt), 'Call driver, Location with its age, the long wait in red');
  ok(look.wide<=390 && !/undefined|NaN|null/.test(look.txt), 'fits the phone, no empty words');
  await s.screenshot({path:'shots/b370-rider-inside-port.png'});
  await s.locator('#rdList').screenshot({path:'shots/b371-rider-inside-list.png'});
  await s.fill('#rdFind','AAAU4'); ok(await s.locator('#rdList .rd-card').count()===1, 'search by container');
  await s.fill('#rdFind',''); await s.click('#rdTiles .tile:nth-child(1)'); await s.waitForTimeout(100);
  ok(await s.evaluate(()=>RD.view==='todo' && !document.querySelector('.rd-port')), 'the first counter goes back to To hand over');
  await s.click('#rdTiles .tile:nth-child(4)'); ok(await s.evaluate(()=>RD.view==='inside'), 'the counter Inside the port now opens the list');
  ok(errs.length===0, 'no page error: ' + errs.join(' | '));
  console.log(fails ? ('\n'+fails+' FAILED') : '\nINSIDE THE PORT: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
