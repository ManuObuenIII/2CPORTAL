// Update 102 (December 22): the driver app's Musika, Radyo, Mga review ko and Oras ng maneho; the board's radio, Driving hours and Fleet upkeep.
// The microphone is Chromium's fake one (a beep), so holding the button really records and sends a sound.
// Run: python3 build.py && node ideas102.js   (pictures shots/d160 to d165 and b250 to b254)
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
// one second of a soft tone, as a WAV: a sound every Chromium can play
const wav = (secs) => { const r=8000, n=r*secs, b=Buffer.alloc(44+n); b.write('RIFF',0); b.writeUInt32LE(36+n,4); b.write('WAVEfmt ',8); b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22); b.writeUInt32LE(r,24); b.writeUInt32LE(r,28);
  b.writeUInt16LE(1,32); b.writeUInt16LE(8,34); b.write('data',36); b.writeUInt32LE(n,40); for(let i=0;i<n;i++) b[44+i]=128+Math.round(30*Math.sin(i/r*2*Math.PI*440)); return b.toString('base64'); };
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
  const lastSent = p=>p.evaluate(()=>{ const l=JSON.parse(__cache['2c_radio_ix']||'[]'); return l[l.length-1]||null; });
  const hold = async(p, ms)=>{ const x=await p.locator('#radTalk').boundingBox(); await p.mouse.move(x.x+x.width/2, x.y+x.height/2); await p.mouse.down(); await p.waitForTimeout(ms); };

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
  await d.evaluate(()=>{ setupPortal(); }); await d.evaluate(seed);
  await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn'); await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
  await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet')); await d.waitForTimeout(400);
  ok(await d.evaluate(()=>!document.getElementById('radFab') && !RAD.state().on), 'the radio is off until the driver turns it on');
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
  // the radio
  await d.click('#fbMenu [data-fb="radio"]'); await d.waitForSelector('#radOn');
  ok(await d.isHidden('#radTalk') && await d.isHidden('#radOff'), 'the radio opens switched off');
  await d.click('#radOn'); await d.waitForFunction(()=>RAD.state().cursor>0); await d.waitForTimeout(300);
  const who = await d.$$eval('#radOne option', o=>o.map(x=>x.textContent));
  ok(await d.isVisible('#radTalk') && who.length>=3 && !who.some(x=>/JUAN/.test(x)), 'on: the big button, and the other drivers to choose from: '+who.join(' | '));
  await d.screenshot({path:'shots/d163-radio.png'});
  await hold(d, 1500); const st=await d.getAttribute('#radTalk','data-st'); await d.screenshot({path:'shots/d164-radio-talking.png'}); await d.mouse.up();
  await d.waitForFunction(()=>!RAD.state().talk && /"n":/.test(__cache['2c_radio_ix']||''));
  let m = await lastSent(d);
  ok(st==='rec' && m.to==='ALL' && m.secs>=1 && m.secs<=2 && /^audio\//.test(m.type) && /Naipadala/.test(await d.textContent('#radSay')), 'held for a second and a half: recorded and sent to everyone ('+m.type+', '+m.secs+' s)');
  await d.click('#radTo [data-to="OFFICE"]'); await hold(d, 900); await d.mouse.up(); await d.waitForFunction(()=>!RAD.state().talk); m=await lastSent(d);
  ok(m.to==='OFFICE', 'and to dispatch only');
  // update 107: a click starts it, the next click sends it
  const n0 = await d.evaluate(()=>JSON.parse(__cache['2c_radio_ix']).length); await hold(d, 80); await d.mouse.up(); await d.waitForFunction(()=>RAD.state().talk==='rec'); await d.waitForTimeout(900);
  ok(await d.evaluate(()=>RAD.state().latched) && /ULIT/.test(await d.textContent('#radTalk')), 'a click: it goes on recording and says to press again to send');
  await hold(d, 60); await d.mouse.up(); await d.waitForFunction(()=>!RAD.state().talk); ok(await d.evaluate(()=>JSON.parse(__cache['2c_radio_ix']).length)===n0+1, 'the second click sends it');
  await hold(d, 60); await d.mouse.up(); await d.waitForFunction(()=>RAD.state().talk==='rec'); await hold(d, 60); await d.mouse.up(); await d.waitForTimeout(500);
  ok(await d.evaluate(()=>JSON.parse(__cache['2c_radio_ix']).length)===n0+1 && await d.evaluate(()=>!RAD.state().talk) && /maikli/.test(await d.textContent('#radSay')), 'two clicks right after each other send nothing and it says why');
  await d.evaluate(x=>{ const t=officeLogin('dispatch','test-pass-1').token; radioSend(t,{to:'ALL',data:x,type:'audio/wav',secs:2,qid:'a'}); radioSend(t,{to:'ALL',data:x,type:'audio/wav',secs:2,qid:'b'}); }, wav(2));
  await d.waitForFunction(()=>RAD.state().playing, null, {timeout:9000}); const s1=await d.evaluate(()=>[RAD.state(), document.getElementById('radSay').textContent]);
  ok(!s1[0].waitTap && s1[0].queue===1 && /Nagsasalita: .*\(Dispatch\)/.test(s1[1]), 'dispatch speaks: it plays out loud by itself, the second message waits its turn: '+s1[1]);
  await d.screenshot({path:'shots/d165-radio-hearing.png'});
  await d.waitForFunction(()=>!RAD.state().playing && RAD.state().queue===0, null, {timeout:12000});
  ok(/Huling nagsalita/.test(await d.textContent('#radSay')), 'both were heard, and only the name of the last one stays');
  await d.click('#radX');
  ok(await d.isVisible('#radFab') && await d.isHidden('#radPanel').catch(()=>true), 'closed, the radio stays on as a small button');
  const lay = await d.evaluate(()=>{ const f=document.getElementById('radFab').getBoundingClientRect(); return { left:f.left, bottom:innerHeight-f.bottom, over:document.documentElement.scrollWidth<=innerWidth }; });
  ok(lay.left>=0 && lay.bottom>=0 && lay.over, 'the small button is inside the screen: '+JSON.stringify(lay));
  // the page is opened again with the radio on: the browser wants a tap before it makes sound
  await d.evaluate(()=>{ localStorage.setItem('__keep', JSON.stringify({ secret:__props.SESSION_SECRET })); window.name=JSON.stringify(localStorage); });
  await d.reload().catch(()=>{}); await d.waitForSelector('#appView:not([hidden])'); await d.waitForFunction(()=>RAD.state().on && RAD.state().cursor>0);
  await d.evaluate(x=>{ const t=officeLogin('dispatch','test-pass-1').token; radioSend(t,{to:'ALL',data:x,type:'audio/wav',secs:1,qid:'c'}); }, wav(1));
  await d.waitForFunction(()=>RAD.state().playing||RAD.state().last, null, {timeout:15000}); const s2=await d.evaluate(()=>RAD.state());
  ok(s2.on, 'opened again, the radio is still on'+(s2.waitTap?'; the message waits for a tap':''));
  { ok(s2.waitTap && /Pindutin para marinig/.test(await d.textContent('#radFab')), 'the small button says so'); await d.tap('#hName').catch(()=>d.mouse.click(200,300)); }
  await d.waitForFunction(()=>!RAD.state().playing && RAD.state().last, null, {timeout:9000}); ok(true, 'and it is heard');
  // chat has a way to the radio; off is off
  await d.evaluate(()=>openChat()); await d.click('#chatRadio'); await d.click('#radOff'); 
  ok(await d.evaluate(()=>!RAD.state().on && !localStorage.getItem('2c_radio')) && await d.isVisible('#radOn'), 'opened from the chat and turned off'); await d.click('#radX');
  ok(!(await d.$('#radFab')) && !(await d.$('#radPanel')), 'nothing of it is left on the screen');
  // a server without the new parts (switches off)
  await d.evaluate(()=>{ app.init.radio=null; app.init.musicUrl=''; app.init.reviews=false; app.init.hours=false; renderHeader(); document.querySelector('.tabs button[data-go="menu"]').click(); });
  const old = await d.$$eval('#fbMenu .fb-tile b', x=>x.map(y=>y.textContent)); ok(!old.some(x=>/Radyo|Musika|review|maneho/.test(x)) && old.length===tiles.length-4, 'with the switches off the Menu is as before');

  console.log('— office board');
  const bc = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:1366,height:860}, timezoneId:'Asia/Manila', permissions:['microphone'] });
  await bc.addInitScript(steps, STEPS);
  const s = await bc.newPage(); await watch(s);
  await s.goto('file://'+path.resolve('boardtest.html')); await s.waitForSelector('#loginView:not([hidden])');
  await s.evaluate(()=>{ setupPortal(); __props.INCOMING_SHEET_ID='OFF'; propsStale_(); }); await s.evaluate(seed);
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
  await s.waitForTimeout(300); await s.click('#radBtn'); await s.click('#radOn'); await s.waitForFunction(()=>RAD.state().cursor>0); await s.waitForTimeout(200);
  ok(!(await s.$('#radTo [data-to="OFFICE"]')) && (await s.$$('#radOne option')).length>=4, 'the board talks to everyone or to one driver');
  const jid = await s.$$eval('#radOne option', o=>o.filter(x=>/JUAN/.test(x.textContent))[0].value); await s.selectOption('#radOne', jid);
  await hold(s, 1200); await s.screenshot({path:'shots/b253-board-radio.png'}); await s.mouse.up(); await s.waitForFunction(()=>!RAD.state().talk); m=await lastSent(s);
  ok(m && m.to===jid && m.office===true, 'held with the mouse: sent to JUAN only');
  await s.focus('#radTalk'); await s.keyboard.down(' '); await s.waitForFunction(()=>RAD.state().talk==='rec'); await s.waitForTimeout(800); await s.keyboard.up(' '); await s.waitForFunction(()=>!RAD.state().talk);
  ok((await lastSent(s)).id!==m.id, 'the space bar works too');
  await s.click('#radX');
  await s.evaluate(x=>{ radioSend(makeToken_('PEDRO SANTOS'),{to:'OFFICE',data:x,type:'audio/wav',secs:2,qid:'z'}); }, wav(2));
  await s.waitForFunction(()=>RAD.state().playing, null, {timeout:9000}); ok(/PEDRO SANTOS/.test(await s.textContent('#radFab')), 'a driver speaks to dispatch: the small button shows who'); await s.screenshot({path:'shots/b254-board-radio-hearing.png'});
  ok(await s.evaluate(()=>!__DB.tabs.some(t=>/RADIO/i.test(t.name))), 'no sheet keeps any of it');
  await s.click('#menuBtn'); await s.click('#logoutBtn'); await s.waitForTimeout(300);
  ok(await s.evaluate(()=>!RAD.state().on && !RAD.state().playing && !document.getElementById('radFab') && $('hrList').innerHTML==='' && $('ukList').innerHTML===''), 'Log out: the radio is silent and the two screens are empty');
  await s.fill('#liUser','hr1'); await s.fill('#liPw','test-pass-3'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForTimeout(400);
  ok(await s.isHidden('#radBtn'), 'an account that does not answer Dispatch (HR) has no radio');
  ok(errs.length===0, 'no page error: ' + errs.join(' | '));
  console.log(fails ? ('\n'+fails+' FAILED') : '\nIDEAS 102: ALL PASSED');
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
