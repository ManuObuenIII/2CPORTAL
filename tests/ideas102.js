// Update 102 (December 22): the driver app's Musika, Radyo, Mga review ko and Oras ng maneho; the board's radio, Driving hours and Fleet upkeep.
// The radio itself is live since update 151: radio151.js.
// Run: python3 build.py && node ideas102.js   (pictures shots/d160 to d165 and b250 to b254)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const STEPS = ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','95','96','102'];
const seed = () => { __step102data=true; const t=officeLogin('dispatch','test-pass-1').token, H=3600000, st=tab_(STATUS_SHEET)||ownSheet_(STATUS_SHEET,STATUS_HEADERS), now=new Date(), d0=dayStart_(fmt_(now,'yyyy-MM-dd')).getTime();
  const row=(ms,who,plate,s,id)=>{ const v=STATUS_HEADERS.map(()=> ''); v[0]=new Date(ms); v[SC['DRIVER']]=who; v[SC['PLATE']]=plate; v[SC['STATUS']]=s; v[SC['TRIP ID']]=id; st.appendRow(v); };
  const w=hoursWeek_(1).edges;      // last week, whatever day the test runs
  [[1,'JUAN DELA CRUZ','NAA 1234',5,2],[2,'JUAN DELA CRUZ','NAA 1234',7,1],[3,'PEDRO SANTOS','NBB 5678',4,3],[4,'JUAN DELA CRUZ','NAA 1234',3,2],[5,'MARIO REYES','NCC 9012',14,1]].forEach((x,i)=>{ const b=w[x[0]]+7*H, id='W'+i;
    row(b,x[1],x[2],S.OTW_PICKUP,id); row(b+x[3]*H,x[1],x[2],S.AT_DROP,id); row(b+(x[3]+x[4])*H,x[1],x[2],S.DROPPED,id); });
  const rv=ownSheet_(REVIEW_SHEET,REVIEW_HEADERS), a=(n,s,tx,days)=>rv.appendRow([ 'RV'+n, new Date(Date.now()-days*86400000), 'T'+n, 'MSKU1234565', 'SECRET CLIENT INC.', 'JUAN DELA CRUZ', 'NAA 1234', s, 2, tx, 'x', 'WEB' ]);
  a(1,5,'Mabait at mabilis. Salamat po!',9); a(2,4,'',5); a(3,5,'On time and careful with the cargo.',1);
  const D=__DB.getSheetByName('DOCUMENTS'), day=n=>{ const d=new Date(); d.setHours(0,0,0,0); d.setDate(d.getDate()+n); return d; };
  [['TRUCK','NAA 1234','INSURANCE','POL-5521',-3],['DRIVER','MARIO REYES',"DRIVER'S LICENSE",'N01-22-3333',21],['TRUCK','NCC 9012','LTFRB FRANCHISE','FR-9',160]].forEach(x=>D.appendRow(['X',x[0],x[1],x[2],x[3],day(x[4]),'',new Date(),'x','']));
  return t; };
(async () => {
  const b = await chromium.launch({ args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'] });
  const errs=[], watch=p=>{ p.on('pageerror', x=>errs.push('PAGEERR '+x.message)); p.on('console', x=>{ if(/SERVER ERR/.test(x.text())) errs.push(x.text()); }); return p.route(/googleapis|gstatic|openstreetmap|unpkg/, r=>r.abort()); };
  const steps = l=>{ window.__queue=true; l.forEach(n=>{ window['__step'+n]=true; }); };
  const quiet = p=>p.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:9000}).catch(()=>{});

  console.log('— driver app');
  const c = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, isMobile:true, hasTouch:true, timezoneId:'Asia/Manila', geolocation:{latitude:14.6,longitude:120.97}, permissions:['geolocation','microphone'] });
  await c.addInitScript(steps, STEPS);
  // the "server" of a test page is new on every load: what the phone kept is carried over, and the server gets its key and the driver's password back
  await c.addInitScript(()=>{ let g;
    try{ const o=JSON.parse(window.name||'null'); window.name=''; if(o){
      // the test browser lets a reloaded page make sound at once; a phone does not before the first tap
      const pl=HTMLMediaElement.prototype.play; let tapped=false; addEventListener('pointerdown',()=>{ tapped=true; },true);
      HTMLMediaElement.prototype.play=function(){ return tapped?pl.call(this):Promise.reject(new DOMException('no tap yet','NotAllowedError')); };
      localStorage.clear(); Object.keys(o).forEach(k=>localStorage.setItem(k,o[k])); } }catch(e){}
    Object.defineProperty(window,'google',{ configurable:true, get(){ return g; }, set(v){
      try{ const k=JSON.parse(localStorage.getItem('__keep')||'null'); if(k){ __props.SESSION_SECRET=k.secret; const s=loginUser('2c-0001','000000'); changePassword(s.token,'','secret1'); } }catch(e){ console.log('KEEP ERR',e.message); }
      g=v; } }); });
  const d = await c.newPage(); await watch(d);
  await d.goto('file://'+path.resolve('test.html')); await d.waitForSelector('#loginView:not([hidden])');
  await d.evaluate(()=>{ setupPortal(); __appUrl='https://portal.test.invalid/exec'; }); await d.evaluate(seed);
  await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn'); await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
  await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet')); await d.waitForTimeout(400);
  ok(await d.evaluate(()=>!!document.getElementById('radFab') && RAD.state().on), 'the radio of a driver is on by itself (update 151)');
  await d.click('.tabs button[data-go="menu"]'); await d.waitForSelector('#fbMenu .fb-tile');
  const tiles = await d.$$eval('#fbMenu .fb-tile b', x=>x.map(y=>y.textContent));
  ok(['Radyo','Musika','Mga review ko','Oras ng maneho'].every(x=>tiles.includes(x)), 'the Menu has the four new tiles: '+tiles.join(', '));
  const mus = await d.$eval('#fbMenu [data-fb="music"]', a=>[a.tagName,a.getAttribute('href'),a.target].join(' '));
  ok(mus==='A https://open.spotify.com/ _blank', 'Musika is a link to Spotify that leaves the portal open: '+mus);
  await quiet(d); await d.screenshot({path:'shots/d160-menu-new-tiles.png', fullPage:true});
  await d.click('#fbMenu [data-fb="reviews"]'); await d.waitForSelector('.rv-one');
  const rv = (await d.textContent('#sheetRoot .sheet')).replace(/\s+/g,' ');
  ok(/4\.7/.test(rv) && /3 review/.test(rv) && /Mabait at mabilis/.test(rv) && /Walang komento/.test(rv) && !/SECRET|MSKU/.test(rv), 'Mga review ko: the average, the comments, no client and no container');
  await d.screenshot({path:'shots/d161-my-reviews.png'}); await d.click('#askClose');
  await d.click('#fbMenu [data-fb="hours"]'); await d.waitForSelector('.hr-wk');
  const hr = await d.$$eval('.hr-wk', x=>x.map(y=>y.textContent.replace(/\s+/g,' ')));
  ok(hr.length===2 && /Ngayong linggo/.test(hr[0]) && /nakaraang linggo/.test(hr[1]) && /15h 00m/.test(hr[1]) && /yard: 5h 00m · 3 byahe/.test(hr[1]), 'Oras ng maneho: this week and last week with a total: '+hr[1].slice(0,60));
  await d.screenshot({path:'shots/d162-my-hours.png'}); await d.click('#askClose');
  // a server without the new parts (switches off)
  await d.evaluate(()=>{ app.init.radio=null; app.init.musicUrl=''; app.init.reviews=false; app.init.hours=false; renderHeader(); document.querySelector('.tabs button[data-go="menu"]').click(); });
  const old = await d.$$eval('#fbMenu .fb-tile b', x=>x.map(y=>y.textContent)); ok(!old.some(x=>/Radyo|Musika|review|maneho/.test(x)) && old.length===tiles.length-4, 'with the switches off the Menu is as before');

  console.log('— office board');
  const bc = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:1366,height:860}, timezoneId:'Asia/Manila', permissions:['microphone'] });
  await bc.addInitScript(steps, STEPS);
  const s = await bc.newPage(); await watch(s);
  await s.goto('file://'+path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.evaluate(()=>{ setupPortal(); __appUrl='https://portal.test.invalid/exec'; __props.INCOMING_SHEET_ID='OFF'; propsStale_(); }); await s.evaluate(seed);
  await s.evaluate(()=>{ UPKEEP_HOUR=0; checkUpkeep_(); });
  await s.fill('#liUser','dispatch'); await s.fill('#liPw','test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForTimeout(500);
  await s.evaluate(()=>go('hours')); await s.waitForSelector('#hrList table'); await s.selectOption('#hrWeek','1'); await s.waitForFunction(()=>HRS.data && HRS.data.n===1 && !HRS.busy);
  const jr = await s.$eval('#hrList tr[data-h="JUAN DELA CRUZ"]', r=>[...r.children].map(x=>x.textContent)), mr = await s.$eval('#hrList tr[data-h="MARIO REYES"]', r=>r.textContent);
  ok(jr[jr.length-3]==='15:00' && jr[jr.length-2]==='5:00' && jr[jr.length-1]==='3' && /8:00/.test(mr) && /1 forgotten/.test(mr) && (await s.textContent('#sbTitle'))==='Driving hours', 'Driving hours, last week: JUAN 15:00 driving and 5:00 at stops in 3 trips; a leg of 14 hours counts as 8 and is marked');
  await quiet(s); await s.screenshot({path:'shots/b250-driving-hours.png'});
  await s.fill('#hrFind','pedro'); ok((await s.$$('#hrList tr[data-h]')).length===1, 'the search finds a driver');
  const [dl] = await Promise.all([s.waitForEvent('download'), s.click('#hrCsv')]); ok(/^driving-hours-\d{4}-\d\d-\d\d\.csv$/.test(dl.suggestedFilename()), 'CSV: '+dl.suggestedFilename());
  await s.evaluate(()=>go('upkeep')); await s.waitForSelector('#ukList table');
  const uk = await s.$$eval('#ukList tr', r=>r.slice(1).map(x=>x.textContent)), ut=(await s.textContent('#ukTiles')).replace(/\s+/g,' ');
  ok(/NAA 1234INSURANCE.*expired 3 days ago/.test(uk[0]) && /12 days left/.test(uk[1]) && /MARIO REYES.*21 days left/.test(uk[2]) && /1Expired3To renew/.test(ut), 'Fleet upkeep: the expired paper first, then what runs out next: '+ut);
  await quiet(s); await s.screenshot({path:'shots/b251-fleet-upkeep.png'});
  await s.click('#ukKind [data-k="DRIVER"]'); ok((await s.$$eval('#ukList tr', r=>r.slice(1).map(x=>x.textContent))).every(x=>!/NAA 1234|NBB|2C CRYSTAL/.test(x)), 'only the drivers, when asked');
  await s.click('#bellBtn'); await s.waitForSelector('#bellList'); ok(/NAA 1234INSURANCE expired/.test(await s.textContent('#bellList')) && /Fleet upkeep/.test(await s.textContent('#bellChips')), 'the bell has the reminders'); await s.screenshot({path:'shots/b252-bell-upkeep.png'}); await s.click('#bellClose, .bell-bg').catch(()=>s.evaluate(()=>bellClose()));
  await s.click('#menuBtn'); await s.click('#logoutBtn'); await s.waitForTimeout(300);
  ok(await s.evaluate(()=>!RAD.state().on && !RAD.state().playing && !document.getElementById('radFab') && $('hrList').innerHTML==='' && $('ukList').innerHTML===''), 'Log out: the radio is silent and the two screens are empty');
  await s.fill('#liUser','hr1'); await s.fill('#liPw','test-pass-3'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForTimeout(400);
  ok(await s.isVisible('#radBtn') && await s.evaluate(()=>RAD.state().on), 'HR has the radio too since update 175'); await s.evaluate(()=>{ B.data.radio=null; radioSetup(); }); ok(await s.isHidden('#radBtn') && !(await s.evaluate(()=>RAD.state().on)), 'an account without the radio: no button');
  ok(errs.length===0, 'no page error: ' + errs.join(' | '));
  console.log(fails ? ('\n'+fails+' FAILED') : '\nIDEAS 102: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
