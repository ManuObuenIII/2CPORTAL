// Update 127 (December 29): LOADED / EMPTY / BARE of a tractor from the lifts of the CY checker, also in the gate log the yard portal shows.
// Run: python3 build.py && node yard127.js   (picture shots/b380)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{ width:1440, height:900 }, timezoneId:'Asia/Manila' });
  await c.addInitScript(()=>{ window.__queue=true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','96','100','101','109','110','111','112','113','120','121','122'].forEach(n=>{ window['__step'+n]=true; }); });
  const s = await c.newPage(), errs = [];
  s.on('pageerror', x=>errs.push('PAGEERR '+x.message)); s.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); });
  await s.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort());
  await s.goto('file://' + path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  const r = await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); OUT_NEEDS_WALLET=false; EIR_AT_DROP=false;
    const U=tab_('USERNAME'); U.appendRow(['chk127','test-pass-7','Checker','','owner@example.com','Carla Checker','','']); CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
    const ck=officeLogin('chk127','test-pass-7').token, disp=officeLogin('dispatch','test-pass-1').token;
    const m=master_(), J='JUAN DELA CRUZ', P=plateFor_(J,m), P2=plateFor_('PEDRO SANTOS',m), G=tab_('STATUS'), H=G.getRange(1,1,1,G.getLastColumn()).getValues()[0], hc=n=>H.indexOf(n);
    G.getRange(2,1,1,1); ownSheet_('CONDITION LOG',['TIMESTAMP','PLATE','CONDITION BEFORE','CONDITION AFTER','STATUS ROW','BY']);
    const gate=(plate,act,cargo,min)=>{ const v=H.map(()=>''); v[0]=new Date(Date.now()-min*60000); v[hc('PLATE')]=plate; v[hc('GATE STATUS')]=act; v[hc('CARGO STATUS')]=cargo; G.appendRow(v); return G.getLastRow(); };
    const cell=(row,n)=>G.getRange(row,hc(n)+1).getValue();
    const T=ownSheet_(STATUS_SHEET, STATUS_HEADERS), L=ownSheet_(LIVE_SHEET, LIVE_HEADERS);
    const st=(min,plate,drv,status,trip,type,pick,drop,no,back,no2)=>{ const at=new Date(Date.now()-min*60000), v=STATUS_HEADERS.map(()=>''), t={tripId:trip,tripType:type,containerNo:no,drop:drop}; const o={'TIMESTAMP':at,'PLATE':plate,'DRIVER':drv,'STATUS':status,'TRIP ID':trip,'TRIP TYPE':type,'PICKUP':pick,'DROP / CONSIGNEE':drop,'CONTAINER NO.':no,'CONTAINER NO. 2':no2||'','SIZE':no2?'20':'40','EMPTY RETURN TO':back||'','CARGO':cargoFor_(status,{tripType:type})}; for(const k in o) v[SC[k]]=o[k]; T.appendRow(v); updateLive_(plate,drv,status,o.CARGO,t,'','',at,'',false); };
    const out={};
    const board=p=>{ const d=boardDataRo_(disp), x=d.live.find(y=>y.plate===p); return { cargo:x.cargo, yard:x.yard&&(x.yard.k+' '+x.yard.no), mount:(d.drivers.find(y=>y.plate===p)||{}).mount||null }; };
    const app=p=>yardCargoOne_(latestOf_(p),p);
    // an empty of a delivery comes back to TCSI
    const E1='ASGU1270014', TR='2C-'+fmt_(new Date(Date.now()-300*60000),'yyMMdd-HHmm')+'-0001';
    st(300,P,J,S.OTW_PICKUP,TR,'PORT_WH','MICT','SAMPLE WAREHOUSE',''); st(240,P,J,S.CONTAINER_OUT,TR,'PORT_WH','MICT','SAMPLE WAREHOUSE',E1); out.loaded=board(P).cargo;
    st(60,P,J,S.OTW_EMPTY,TR,'PORT_WH','MICT','SAMPLE WAREHOUSE',E1,TALA_YARD_NAME); st(30,P,J,S.AT_EMPTY,TR,'PORT_WH','MICT','SAMPLE WAREHOUSE',E1,TALA_YARD_NAME);
    gate(P,'EXIT','LOADED',400); const g1=gate(P,'ENTRY','EMPTY',35), g0=g1-1;
    out.before=board(P);
    const y=boardYard(ck); out.inc=y.arriving.map(x=>x.containerNo+':'+x.load);
    const a=boardYardLift(ck,{kind:'IN',dash:true,containerNo:E1,plate:normPlate_(P)});
    out.in={ msg:a.message, gate:cell(g1,'CARGO STATUS'), tala:cell(g1,'TALA'), old:cell(g0,'CARGO STATUS'), b:board(P), app:app(P), log:tab_('CONDITION LOG').getRange(tab_('CONDITION LOG').getLastRow(),1,1,6).getValues()[0].slice(1) };
    out.wait=cyWaits_(master_(),dispatchList_(300)).filter(x=>x.plate===P).map(x=>x.where+x.ok)[0];
    // taken back, then again
    boardYardUndo(ck,a.id); out.undo={ gate:cell(g1,'CARGO STATUS'), tala:cell(g1,'TALA'), b:board(P).cargo };
    boardYardLift(ck,{kind:'IN',dash:true,containerNo:E1,plate:normPlate_(P)});
    // a new empty on it
    const E2='ASGU1270020'; const i2=boardYardLift(ck,{kind:'IN',containerNo:E2,size:'40',force:true}), z=boardYardLift(ck,{kind:'OUT',dash:true,id:i2.id,plate:normPlate_(P)});
    out.out={ msg:z.message, gate:cell(g1,'CARGO STATUS'), tala:cell(g1,'TALA'), b:board(P) };
    boardYardUndo(ck,i2.id); out.undo2={ gate:cell(g1,'CARGO STATUS'), b:board(P).cargo };
    boardYardLift(ck,{kind:'OUT',dash:true,id:i2.id,plate:normPlate_(P)});
    // the driver taps the end of the old trip later: still EMPTY; then runs the outgoing trip and drops it at the port: BARE
    st(0,P,J,S.DROPPED,TR,'PORT_WH','MICT','SAMPLE WAREHOUSE',E1,TALA_YARD_NAME); out.late=board(P).cargo;
    const T2='2C-'+fmt_(new Date(Date.now()+60000),'yyMMdd-HHmm')+'-0002'; const q=(s2,no)=>st(-1,P,J,s2,T2,'TALA_PORT',TALA_YARD_NAME,'MICT',no);
    q(S.OTW_PICKUP,E2); out.pick=board(P).cargo; q(S.CONTAINER_OUT,E2); out.co=board(P).cargo; q(S.DROPPED,E2); out.port=board(P).cargo;
    // from the port, loaded: in as LOADED, BARE once grounded
    const D='PEDRO SANTOS', C1='ASGU1270035', T3='2C-'+fmt_(new Date(Date.now()-200*60000),'yyMMdd-HHmm')+'-0003', g2=gate(P2,'ENTRY','EMPTY',20);
    st(200,P2,D,S.OTW_PICKUP,T3,'PORT_TALA','MICT',TALA_YARD_NAME,''); st(150,P2,D,S.CONTAINER_OUT,T3,'PORT_TALA','MICT',TALA_YARD_NAME,C1); st(140,P2,D,S.OTW_DROP,T3,'PORT_TALA','MICT',TALA_YARD_NAME,C1);
    gateLoaded_(latestOf_(P2),P2,'PEDRO'); out.port2={ b:board(P2).cargo, gate:cell(g2,'CARGO STATUS') };
    boardYardLift(ck,{kind:'IN',dash:true,containerNo:C1,plate:normPlate_(P2)}); out.port3={ b:board(P2).cargo, gate:cell(g2,'CARGO STATUS') };
    gateLoaded_(latestOf_(P2),P2,'PEDRO'); out.noBack=cell(g2,'CARGO STATUS');
    // left the yard: its row is not touched
    G.getRange(g2,hc('GATE STATUS')+1).setValue('EXIT'); const i3=boardYardLift(ck,{kind:'IN',containerNo:'ASGU1270041',size:'40',force:true}); const z3=boardYardLift(ck,{kind:'OUT',dash:true,id:i3.id,plate:normPlate_(P2)}); out.left={ gate:cell(g2,'CARGO STATUS'), msg:z3.message };
    // 2 x 20
    const li=(s2,n1,n2,ms)=>({status:s2,containerNo:n1,containerNo2:n2,tripId:'X',tripType:'PORT_TALA',pickup:'MICT',startMs:1000,ms:ms}), now=Date.now(), ev=(k,no,ms,load)=>({k,no,ms,load});
    out.two=[ yardCargo_(li(S.AT_DROP,'A','B',5000),'Z',{last:{A:ev('IN','A',6000)},outs:{}}), (yardCargo_(li(S.AT_DROP,'A','B',5000),'Z',{last:{A:ev('IN','A',6000),B:ev('IN','B',7000)},outs:{}})||{}).cargo, yardCargo_(li(S.AT_DROP,'A','',5000),'Z',{last:{A:ev('IN','A',500)},outs:{}}) ];
    const oe=ev('OUT','Q',now-9e6,'EMPTY'); out.stale=yardCargo_({status:S.DROPPED,containerNo:'R',tripId:'X',tripType:'PORT_TALA',pickup:'MICT',startMs:now-6e6,ms:now},'Z',{last:{Q:oe},outs:{Z:[oe]}});
    const ol=ev('OUT','Q',now,'LOADED'); out.outLoaded=yardCargo_(null,'Z',{last:{Q:ol},outs:{Z:[ol]}}).cargo;
    YARD_SETS_CARGO=false; out.off=board(P2).cargo; YARD_SETS_CARGO=true;
    // what the picture shows: a second truck that carries an empty again
    return out; });
  console.log(JSON.stringify(r,null,1));
  ok(r.loaded==='LOADED','from the port: LOADED'); ok(r.before.cargo==='EMPTY' && r.before.mount,'back at TCSI with the empty: EMPTY');
  ok(r.in.b.cargo==='BARE' && r.in.gate==='BARE' && r.in.tala==='UNLOADED' && r.in.old==='LOADED' && /is now BARE/.test(r.in.msg) && r.in.app.cargo==='BARE','grounded by the checker: BARE on Fleet, in the driver app and in the gate log, only on the row of this visit');
  ok(!r.in.b.mount && r.wait==='GROUNDEDtrue','the planner no longer sees the empty on the trailer, the checker can give the next one');
  ok(r.in.log[1]==='EMPTY' && r.in.log[2]==='BARE' && /Carla Checker/.test(r.in.log[4]),'CONDITION LOG has who changed it');
  ok(r.undo.gate==='EMPTY' && r.undo.tala==='' && r.undo.b==='EMPTY','taken back: EMPTY again');
  ok(r.out.b.cargo==='EMPTY' && r.out.gate==='EMPTY' && r.out.tala==='EMPTY CV' && r.out.b.yard==='OUT ASGU1270020','a new empty loaded: EMPTY');
  ok(r.undo2.gate==='BARE' && r.undo2.b==='BARE','that lift taken back: BARE');
  ok(r.late==='EMPTY' && r.pick==='EMPTY' && r.co==='EMPTY' && r.port==='BARE','a late Container Dropped keeps EMPTY; BARE once it is dropped at the port: '+[r.late,r.pick,r.co,r.port]);
  ok(r.port2.b==='LOADED' && r.port2.gate==='LOADED','from the port to TCSI: in as LOADED'); ok(r.port3.b==='BARE' && r.port3.gate==='BARE' && r.noBack==='BARE','grounded: BARE, and a late At Drop does not undo it');
  ok(r.left.gate==='BARE' && !/is now/.test(r.left.msg),'a truck that has left: its gate row is not touched');
  ok(r.two[0]===null && r.two[1]==='BARE' && r.two[2]===null,'2x20: BARE only when both are grounded; a lift from before the trip does not count');
  ok(r.stale===null && r.outLoaded==='LOADED','an older outgoing empty does not come back; a loaded container loaded by the checker: LOADED'); ok(r.off==='LOADED','YARD_SETS_CARGO = false: only the taps of the driver');
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForSelector('#liveTable .fl-cargo');
  const txt=await s.$$eval('#liveTable tr.click', l=>l.map(x=>x.children[2].innerText.replace(/\s+/g,' '))); console.log(txt); ok(txt.some(t=>/BARE|EMPTY|LOADED/.test(t) && /at TCSI/.test(t)),'Fleet, Status: the word and the lift');
  await s.screenshot({ path:'shots/b380-fleet-bare.png' });
  ok(errs.length===0, 'no page error: '+errs.join(' | '));
  console.log(fails ? '\n'+fails+' FAILED' : '\nYARD STATUS: ALL PASSED'); await b.close(); process.exit(fails?1:0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
