// Update 99 (December 21): 2C Rider. The rider meets the tractor before the port and hands the driver the gate pass and the trip budget,
// then marks the gate-in (MANU's whiteboard box RIDER PORTAL: Assigned trips · Gate pass handover · Budget handover · Gate-in trigger).
// Run: python3 build.py && node rider99.js   (pictures shots/b241 to b244)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const PAGE = 'file://' + path.resolve('boardtest.html');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, isMobile:true, hasTouch:true, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs=[];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto(PAGE + '?page=rider'); await s.waitForSelector('#loginView:not([hidden])');
  // made-up trips: two to the port (one double), one from the Tala yard, one cancelled; the gate pass of one container is in SHIPMENTS
  const srv = await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); SHIP_BUDGET_ON=true;
    const U=SpreadsheetApp.openById(DB_ID).getSheetByName('USERNAME');
    U.appendRow(['rider1','test-pass-7','Rider','','owner@example.com','Rider Rico','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
    const D=ownSheet_(DISPATCH_SHEET, DISPATCH_HEADERS), now=Date.now();
    const add=(id,pick,type,no,no2,st,budget,mins)=>{ const r=DISPATCH_HEADERS.map(()=> ''); const set=(k,v)=>{ r[DC[k]]=v; };
      set('CREATED AT',new Date(now-mins*60000)); set('DISPATCH ID',id); set('PLATE','NAA 1234'); set('DRIVER','JUAN DELA CRUZ'); set('TRIP TYPE',type); set('PICKUP',pick);
      set('DROP / CONSIGNEE','TALA'); set('CONTAINER NO.',no); set('CONTAINER NO. 2',no2); set('SIZE',no2?'20':'40'); set('SHIPPING LINE','SAMPLE LINE'); set('STATUS',st); set('CLIENT','SAMPLE CLIENT');
      set('TRIP BUDGET',budget); D.appendRow(r); };
    add('DP-98-1','MICT','PORT_TALA','RDRU9800011','', 'ASSIGNED',2500,90);
    add('DP-98-2','ATI','PORT_TALA','RDRU9800022','RDRU9800033','ASSIGNED',3200,60);
    add('DP-98-3','TALA','TALA_PORT','RDRU9800044','', 'ASSIGNED',800,50);
    add('DP-98-4','MICT','PORT_TALA','RDRU9800055','', 'CANCELLED',2500,40);
    const S2=ownSheet_(SHIP_SHEET, SHIP_HEADERS), r=SHIP_HEADERS.map(()=> ''), set=(k,v)=>{ r[SHC[k]]=v; };
    set('ADDED AT',new Date(now-86400000)); set('SHIPMENT ID','SH-98-1'); set('KIND','LOADED'); set('CONTAINER NO.','RDRU9800011'); set('SIZE','40'); set('STATUS','ASSIGNED'); set('GATE PASS',new Date(now-3600000)); S2.appendRow(r);
    const pg=doGet({parameter:{page:'rider'}}), li=portalSignIn('rider1','test-pass-7','login'), rl=officeLogin('rider1','test-pass-7'), hr=officeLogin('hr1','test-pass-3');
    const v=boardRider(rl.token), adm=officeLogin('dispatch','test-pass-1'), us=boardUsers(adm.token);
    let refused=''; try { boardRider(officeLogin('guard1','test-pass-4').token); } catch(e) { refused=e.message; }
    let hrMark=''; try { boardRiderMark(hr.token,{id:'DP-98-1',what:'gatepass'}); } catch(e) { hrMark=e.message; }
    return { build:APP_BUILD, ch:(APP_CHANGES.find(c=>c.v===99)||{}).v, title:pg.title, fav:pg.favicon, file:pg.file, li:{here:li.here, app:li.app, name:li.name, pages:li.pages}, perms:rl.perms,
      ids:v.todo.map(x=>x.id), first:v.todo[0], canMark:v.canMark, hrSees:boardRider(hr.token).canMark, refused, hrMark,
      users:{ link:us.links.rider, app:(us.office.find(x=>x.user==='rider1')||{}).app } };
  });
  ok(srv.build>=99 && srv.ch===99, 'version 99, with its lines in What is new');
  ok(srv.file==='Board' && srv.title==='2C Rider' && /2c-rider-192\.png$/.test(srv.fav), '…/exec?page=rider: the board page named 2C Rider, with its own icon');
  ok(srv.li.here===false && srv.li.app==='rider' && srv.li.name==='2C Rider' && /\/rider\/\?go=/.test(srv.li.pages), 'a Rider account on 2C Portal is sent to 2C Rider: ' + srv.li.pages);
  ok(srv.perms.join()==='rider', 'an account type Rider has the rider right only: ' + srv.perms.join());
  ok(srv.ids.join()==='DP-98-1,DP-98-2', 'listed: the two trips that pick up at a port; not the trip from the Tala yard, not the cancelled one: ' + srv.ids.join());
  ok(srv.first.gatepass && /^Released /.test(srv.first.gatepass) && srv.first.budget.expect===2500 && srv.first.port==='MICT', 'the trip shows its gate pass (from SHIPMENTS) and its budget of ₱2,500: ' + srv.first.gatepass);
  ok(srv.canMark===true && srv.hrSees===false && /cannot do this/.test(srv.refused) && /cannot do this/.test(srv.hrMark), 'the rider marks; HR (money) only looks and cannot mark; a guard cannot open it');
  ok(/\/rider\/$|page=rider$/.test(srv.users.link) && srv.users.app==='rider', 'Users: the 2C Rider link, and the rider account is marked for 2C Rider: ' + srv.users.link);
  // the rider logs in on 2C Rider
  await s.fill('#liUser','rider1'); await s.fill('#liPw','test-pass-7'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])');
  await s.waitForSelector('#rdList .rd-card');
  const look = await s.evaluate(()=>({ title:document.title, app:$('appTitle').textContent, nav:[...document.querySelectorAll('#nav button[data-go]')].filter(b=>!b.hidden).map(b=>b.getAttribute('data-go')),
    cards:document.querySelectorAll('#rdList .rd-card').length, inDis:document.querySelector('#rdList .rd-card button[data-rd="gatein"]').disabled }));
  ok(look.title==='2C Rider' && look.app==='2C Rider' && look.nav.join()==='rider' && look.cards===2 && look.inDis, '2C Rider opens on the Rider screen alone, two trucks to meet, Gate in waits: ' + JSON.stringify(look));
  await s.screenshot({path:'shots/b241-rider-list.png'});
  const card = '#rdList .rd-card:first-child';
  await s.click(card + ' button[data-rd="gatepass"]'); await s.waitForSelector('#rdGo');
  await s.fill('#rdNote','original copy given'); await s.click('#rdGo');
  await s.waitForFunction(()=>document.querySelector('#rdList .rd-card:first-child button[data-rd="gatepass"].done'), null, {timeout:10000});
  await s.click(card + ' button[data-rd="budget"]'); await s.waitForSelector('#rdAmt');
  ok((await s.inputValue('#rdAmt'))==='2500', 'Budget opens with the amount of the trip (₱2,500)');
  await s.screenshot({path:'shots/b242-rider-budget.png'});
  await s.fill('#rdAmt','2,000'); await s.click('#rdGo');
  await s.waitForFunction(()=>document.querySelector('#rdList .rd-card.ready'), null, {timeout:10000});
  const ready = await s.evaluate(()=>{ const c=document.querySelector('#rdList .rd-card.ready'); return { pill:c.querySelector('.pill').textContent, inOk:!c.querySelector('button[data-rd="gatein"]').disabled, budget:c.querySelector('button[data-rd="budget"] small').textContent }; });
  ok(ready.pill==='READY FOR GATE IN' && ready.inOk && /₱2,000\.00/.test(ready.budget), 'after the two handovers: READY FOR GATE IN, Gate in can be pressed, ₱2,000 given: ' + JSON.stringify(ready));
  await s.screenshot({path:'shots/b243-rider-ready.png'});
  await s.click('#rdList .rd-card.ready button[data-rd="gatein"]'); await s.waitForSelector('#rdGo'); await s.click('#rdGo');
  await s.waitForFunction(()=>$('rdNdone').textContent==='1', null, {timeout:10000});
  await s.click('#rdTabs [data-rdt="done"]'); await s.waitForTimeout(100);
  const done = await s.evaluate(()=>({ n:document.querySelectorAll('#rdList .rd-card').length, txt:$('rdList').textContent }));
  ok(done.n===1 && /GATED IN/.test(done.txt) && /RDRU9800011/.test(done.txt) && /Take back the gate-in/.test(done.txt), 'Gated in: the trip with the three steps done, and Take back');
  await s.screenshot({path:'shots/b244-rider-gated-in.png'});
  const tab = await s.evaluate(()=>{ const sh=tab_(RIDER_SHEET), v=sh.getDataRange().getValues(); return { head:v[0].join('|'), rows:v.length-1, row:v[1] && { id:v[1][RDC['DISPATCH ID']], b:v[1][RDC['BUDGET']], gp:!!v[1][RDC['GATE PASS AT']], gin:!!v[1][RDC['GATE IN AT']], by:v[1][RDC['GATE IN BY']], note:v[1][RDC['NOTE']], port:v[1][RDC['PORT']] } }; });
  ok(tab.rows===1 && tab.row.id==='DP-98-1' && tab.row.b===2000 && tab.row.gp && tab.row.gin && tab.row.by==='Rider Rico' && tab.row.note==='original copy given' && tab.row.port==='MICT', 'RIDER HANDOVERS: one row for the trip with the three steps, the rider and the note: ' + JSON.stringify(tab.row));
  // server rules
  const rules = await s.evaluate(()=>{ const t=officeLogin('rider1','test-pass-7').token, e=f=>{ try { f(); return ''; } catch(x) { return x.message; } };
    return { early:e(()=>boardRiderMark(t,{id:'DP-98-2',what:'gatein'})), twice:e(()=>boardRiderMark(t,{id:'DP-98-1',what:'gatepass'})), bad:e(()=>boardRiderMark(t,{id:'DP-98-2',what:'budget',amount:'abc'})),
      tala:e(()=>boardRiderMark(t,{id:'DP-98-3',what:'gatepass'})), undo:boardRiderMark(t,{id:'DP-98-1',what:'undo'}).message, back:boardRider(t).todo.find(x=>x.id==='DP-98-1').step }; });
  ok(/gate pass and the budget first/.test(rules.early) && /already marked/.test(rules.twice) && /Type the amount/.test(rules.bad) && /does not start at a port/.test(rules.tala),
     'refused: gate in before the handovers, a step twice, a budget that is no amount, a trip not from a port');
  ok(rules.undo==='Gate-in taken back.' && rules.back===2, 'the rider takes back the gate-in: the trip is back on To hand over, ready for gate in');
  // dispatch on 2C Board sees the Rider screen in the menu; RIDER_APP = false: none of it
  const board = await s.evaluate(()=>{ const a=officeLogin('dispatch','test-pass-1'); const d=boardData(a.token); const r=boardRider(a.token);
    RIDER_APP=false; const off={ title:doGet({parameter:{page:'rider'}}).title, app:portalSignIn('rider1','test-pass-7','login').app }; RIDER_APP=true; return { rider:d.rider, mark:r.canMark, off }; });
  ok(board.rider && board.rider.on && board.rider.mark && !board.rider.only && board.mark, 'on 2C Board an Admin/dispatch account has the Rider screen and can mark');
  ok(board.off.title!=='2C Rider' && board.off.app==='board', 'RIDER_APP = false: no 2C Rider page, a rider account opens the board as before');
  // the Users screen of 2C Board: the 2C Rider link and the RIDER APP mark
  { const u = await b.newContext({ viewport:{width:1366,height:860} }), q = await u.newPage();
    await q.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort()); await q.goto(PAGE); await q.waitForSelector('#loginView:not([hidden])');
    await q.evaluate(()=>{ setupPortal(); APP_LINKS_GITHUB=true; APP_PAGES_BASE='https://app.2ctechsystems.com/'; SpreadsheetApp.openById(DB_ID).getSheetByName('USERNAME').appendRow(['rider1','test-pass-7','Rider','','','Rider Rico','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY); });
    await q.fill('#liUser','dispatch'); await q.fill('#liPw','test-pass-1'); await q.click('#liBtn'); await q.waitForSelector('#appView:not([hidden])');
    await q.evaluate(()=>go('users')); await q.waitForSelector('#usList table');
    const us = await q.evaluate(()=>({ row:[...document.querySelectorAll('#usList tr')].filter(r=>/Rider Rico/.test(r.textContent)).map(r=>r.textContent).join(''), links:$('usLinks').textContent }));
    ok(/RIDER APP/.test(us.row) && /2C Rider, for the rider/.test(us.links) && /app\.2ctechsystems\.com\/rider\//.test(us.links), 'Users: the rider is marked RIDER APP, and the card of the links has 2C Rider');
    await u.close(); }
  ok(errs.length===0, 'no page error: ' + errs.join(' | '));
  console.log(fails ? ('\n'+fails+' FAILED') : '\n2C RIDER: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
