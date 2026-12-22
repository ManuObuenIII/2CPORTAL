// Browser test of the driver app (Index.html) against the simulated sheet
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'] }); /* WRAP-HOOK */ const WRAPFOUND = {}, WRAPSEEN = { n:0 }; { const wrapCheck = require('./wrapcheck.js'), IGN = '.leaflet-container, .toast, .gc-fab, .thumb';     const hook = pg => { const shot = pg.screenshot.bind(pg); pg.screenshot = async o => { if (!process.env.NOWRAP) { try { const list = await pg.evaluate(wrapCheck, { ignore:IGN }); WRAPSEEN.n++;         list.forEach(f => { const k = f.kind + ' | ' + f.el + ' | in ' + f.box; (WRAPFOUND[k] = WRAPFOUND[k] || { text:f.text, px:f.px, at:[] }).at.push(path.basename((o && o.path) || '?').replace(/\.png$/, '')); }); } catch (e) {} } return shot(o); }; return pg; };     const nc = b.newContext.bind(b), np0 = b.newPage.bind(b); b.newPage = async (...a) => hook(await np0(...a));     b.newContext = async (...a) => { const c = await nc(...a), np = c.newPage.bind(c); c.newPage = async (...x) => hook(await np(...x)); return c; };     const log0 = console.log; let told = false;     console.log = (...a) => { if (!told && typeof a[0] === 'string' && /ALL PASSED|\d+ FAILED/.test(a[0])) { told = true; const keys = Object.keys(WRAPFOUND).sort();         keys.forEach(k => { const f = WRAPFOUND[k]; log0('  ' + k + '\n      "' + f.text + '" · ' + f.px + ' px · ' + (f.at.length > 6 ? f.at.slice(0, 6).join(' ') + ' … (' + f.at.length + ')' : f.at.join(' '))); });         if (!process.env.NOWRAP) ok(keys.length === 0, 'in none of the ' + WRAPSEEN.n + ' pictures is a text, a pill or a button cut off or past the edge of its box' + (keys.length ? ': ' + keys.length + ' places, listed above' : ''));         return log0(fails ? ('\n' + fails + ' FAILED') : a[0]); } return log0(...a); }; }
  /* UPD74-HOOK: update 74 opens a pop-up with each new trip (its OK is pressed whenever it stands in the way) and shows each photo before it is used (PPU presses Gamitin) */ { const nc2 = b.newContext.bind(b); b.newContext = async (...a) => { const c = await nc2(...a), np = c.newPage.bind(c); c.newPage = async (...x) => { const pg = await np(...x); await pg.addLocatorHandler(pg.locator('#tpBg'), async () => { await pg.click('#tpOk'); }, { noWaitAfter:true }); return pg; }; return c; }; } const PPU = async pg => { await pg.click('#ppUse', { timeout:8000 }); };
  const ctx = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation','microphone'] });
  await ctx.addInitScript(()=>{ window.__driverStarts = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });      // these checks have the driver start the trips
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push('PAGEERR '+e.message)); p.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource|SERVER ERR recordStatus Kunan o i-upload muna ang litrato ng container/.test(m.text())) errs.push(m.text()); });      // the refusal of a Container Out with no photo is one of the checks
  p.on('dialog', d=>{ console.log('DIALOG', d.message()); d.accept(); });
  const LF = path.resolve('leaflet');
  await p.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
  await p.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
  // PDF.js (only used for a PDF the portal did not make) comes from the copy in pdfjs/; Google Drive's preview page is a stand-in
  const PJ = path.resolve('pdfjs');
  await p.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/pdf\.js\/3\.11\.174\//, r => r.fulfill({ path: path.join(PJ, r.request().url().split('/').pop().split('?')[0]), contentType:'text/javascript', headers:{ 'access-control-allow-origin':'*' } }));
  await p.route(/drive\.google\.com\/file\/d\/[^\/]+\/preview/, r => r.fulfill({ contentType:'text/html', body:'<html><body style="font:16px sans-serif;padding:24px">Google Drive preview (stand-in for the test)</body></html>' }));
  await p.goto('file://' + path.resolve('test.html'));
  await p.waitForSelector('#loginView:not([hidden])');
  await p.fill('#liId','2c-0001'); await p.fill('#liPw','000000'); await p.click('#liBtn');
  await p.waitForSelector('#appView:not([hidden])');
  await p.waitForSelector('#pwNew'); await p.fill('#pwNew','secret1'); await p.fill('#pwNew2','secret1'); await p.click('#pwGo');
  await p.waitForTimeout(400);
  console.log('header:', await p.textContent('#hName'), '|', await p.textContent('#hPlate'));
  const pwCell = await p.evaluate(()=>{ const s=__DB.getSheetByName('MANPOWER'); const h=s.rows[0]; const i=h.findIndex(x=>/PORTAL PASSWORD/i.test(x)); return String(s.rows[1][i]); });
  ok(/^sha256\$/.test(pwCell) && !/secret1/.test(pwCell), 'password stored scrambled: ' + pwCell.slice(0,18) + '…');
  const tap = async (txt) => { await p.click(`#nextBtns button:has-text("${txt}")`); };
  const btns = async () => p.$$eval('#nextBtns button', bs=>bs.map(b=>b.textContent.trim()));
  const status = async()=> (await p.textContent('#curStatus')).trim()+' / '+(await p.textContent('#curCargo')).trim();
  const cf = async () => { await p.click('#cfGo'); await p.waitForTimeout(350); };

  // ---- Office dispatches a two-drop trip
  const tok = await p.evaluate(()=>officeLogin('dispatch','test-pass-1').token);
  const dp = await p.evaluate((t)=>boardCreateDispatch(t,{driver:'JUAN DELA CRUZ',tripType:'PORT_WH',pickup:'MICT',drop:'IAN TAN WAREHOUSE',drop2:'ABC FOODS VALENZUELA',containerNo:'MSKU1234565',size:'40',shippingLine:'MAERSK',emptyReturnTo:'TALA CONTAINER YARD',notes:'Gate 3, hanapin si Rod'}), tok);
  ok(dp.ok && !dp.warning, 'office created dispatch ' + dp.id);
  await p.evaluate(()=>loadInbox()); await p.waitForTimeout(300);
  ok(await p.isVisible('#dispatchCard'), 'dispatch card shows on Status tab');
  console.log('   card:', (await p.textContent('#dispatchCard')).replace(/\s+/g,' ').slice(0,220));
  await p.screenshot({path:'shots/d1-dispatch-card.png'});
  // Fake a weekday 6:30 AM so the truck-ban note shows
  await p.evaluate(()=>{ window.__realNow=Date.now; const t=new Date('2026-11-25T06:30:00+08:00').getTime(); Date.now=()=>t; });
  await p.evaluate(()=>loadBans()); await p.waitForTimeout(200);
  const note = await p.$eval('#dispatchCard', e=>e.textContent.replace(/\s+/g,' '));
  ok(/Truck ban ngayon/.test(note) && /EDSA/.test(note) && /Byahe mo mula sa dispatcher/.test(note) && !/Tanggapin/.test(note) && (await p.textContent('#adGo')).trim()==='🚛 Simulan ang byahe' && !(await p.$('#sheetRoot .sheet')),
     'the card of the trip carries the truck ban note and the button "Simulan ang byahe": there is nothing to accept, and no sheet opens');
  await p.screenshot({path:'shots/d2-accept.png'});
  await p.evaluate(()=>{ Date.now=window.__realNow; });
  await p.click('#adGo'); await p.waitForTimeout(500);
  console.log('   after the start:', await status());
  ok(!(await p.isVisible('#dispatchCard')), 'the card is gone once the trip is started');
  let d = await p.evaluate((id)=>dispatchById_(id), dp.id);
  ok(d.status==='ACCEPTED' && d.tripId, 'one press started the trip: the DISPATCH row is marked (ACCEPTED in the sheet) with trip id ' + d.tripId);
  await tap('Nasa pickup'); await cf();
  await tap('Gate out');
  await p.waitForSelector('#coNo');
  ok(await p.inputValue('#coNo')==='MSKU1234565' && await p.inputValue('#coLine')==='MAERSK', 'container sheet prefilled from dispatch');
  ok(await p.$eval('#coSize button.on', e=>e.getAttribute('data-v')).catch(()=>null)==='40', 'size prefilled 40');
  // ---- Photo of the container: the app reads the container number from it
  const cpng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGN49uwOSYhhVMOohuGrAQCKD6gfFixt8QAAAABJRU5ErkJggg==','base64');
  const shoot = async () => { const [f] = await Promise.all([p.waitForEvent('filechooser'), p.click('#coCAdd')]); await f.setFiles({ name:'container.png', mimeType:'image/png', buffer: cpng }); await PPU(p); };
  const shootIn = async (pg) => { const [f] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('#coCAdd')]); await f.setFiles({ name:'container.png', mimeType:'image/png', buffer: cpng }); await PPU(pg);
    await pg.waitForFunction(()=>{ const t=document.getElementById('coRead').textContent; return !!document.querySelector('#coCPh .thumb') && !!t && !/Binabasa/.test(t); }); };
  const toastSays = (pg, re) => pg.evaluate((src)=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>new RegExp(src).test(t.textContent)), re.source);
  const readSays = async (re) => p.waitForFunction((src)=>new RegExp(src).test(document.getElementById('coRead').textContent), re.source, {timeout:5000});
  ok(await p.isVisible('#coCAdd'), 'the gate-out sheet asks for a photo of the container');
  // ---- no Container Out without the photo of the container
  await p.click('#coGo'); await p.waitForTimeout(250);
  ok(await p.isVisible('#coGo') && await toastSays(p, /Kunan muna ang litrato ng container/) && await p.$eval('#coCAdd', e=>e.classList.contains('need')) && /Litrato ng container \(kailangan\)/.test(await p.textContent('.sheet')),
     'the gate out is not saved without the photo of the container, though the number and the size are filled in; the sheet says the photo is needed');
  await p.screenshot({path:'shots/d33-container-photo-needed.png'});
  const forgedCO = await p.evaluate(async()=>{ try { await call('recordStatus', {token:app.token, plate:app.plate, status:'Container Out', containerNo:'MSKU1234565', size:'40', qid:'forgedCO'}); return 'saved'; } catch(e) { return e.message; } });
  ok(/litrato ng container/.test(forgedCO) && await p.evaluate(()=>__DB.getSheetByName('DRIVER STATUS').rows.slice(-1)[0][3])==='At Pickup', 'the server refuses a Container Out that comes without the photo: ' + forgedCO);
  await p.fill('#coNo','');
  await p.evaluate(()=>{ window.__ocrText='MAERSK\nMSKU 123456 5\n45G1\nMAX GROSS 32,500 KG'; });
  await shoot(); await readSays(/Nabasa/);
  ok(await p.inputValue('#coNo')==='MSKU1234565', 'the container no. is filled from the photo: ' + await p.inputValue('#coNo'));
  ok(/tama ang check digit/.test(await p.textContent('#coRead')), 'the app says the number passed the check digit');
  await p.screenshot({path:'shots/d3a-container-photo.png'});
  await p.fill('#coNo','TSLU1234560'); await p.click('#coCDel'); await shoot(); await p.waitForSelector('#coUse');
  ok(await p.inputValue('#coNo')==='TSLU1234560', 'a number the driver typed is not overwritten by the photo');
  await p.click('#coUse');
  ok(await p.inputValue('#coNo')==='MSKU1234565', 'one tap takes the number read from the photo');
  await p.click('#coCDel'); await p.evaluate(()=>{ window.__ocrText='HAPAG LLOYD\nTARE 3,800 KG'; }); await shoot(); await readSays(/Hindi mabasa/);
  ok(await p.inputValue('#coNo')==='MSKU1234565', 'an unreadable photo changes nothing and the driver can type');
  await p.click('#coCDel'); await p.evaluate(()=>{ window.__driveApiOff=true; }); await shoot(); await readSays(/Na-save ang litrato/);
  ok(true, 'when the reader is not set up the photo is still saved and the driver types the number');
  await p.evaluate(()=>{ window.__driveApiOff=false; window.__ocrText='MSKU 123456 5'; });
  await p.click('#coCDel'); await p.click('#coGo'); await p.waitForTimeout(250);
  ok(await p.isVisible('#coGo') && await p.evaluate(()=>app.st.status)==='At Pickup', 'with the photo taken off again, it is not saved');
  await shoot(); await readSays(/Nabasa/);
  await p.fill('#coSeal','SL99881');
  await p.screenshot({path:'shots/d3-container.png'});
  await p.click('#coGo'); await p.waitForTimeout(500); console.log('   ', await status());
  const cph = await p.evaluate(()=>{ const s=__DB.getSheetByName('DRIVER STATUS'), i=s.rows[0].indexOf('CONTAINER PHOTO'), r=s.rows.filter(x=>x[3]==='Container Out').pop();
    const l=__DB.getSheetByName('DRIVER LIVE').rows.find(x=>x[0]==='NAA 1234'); return [r&&r[i], l&&l[11], __files.filter(n=>/container/.test(n)).length, __ocrDeleted.length, __ocrCalls.length]; });
  ok(/^https:\/\/drive\.google\.com\//.test(cph[0]) && cph[0]===cph[1], 'the container photo is saved with the status and on DRIVER LIVE: ' + cph[0]);
  ok(cph[3]===cph[4] && cph[4]>=4, 'every temporary reader file was deleted again (' + cph[3] + ' of ' + cph[4] + ')');
  console.log('   buttons:', await btns());
  for (const t of ['Papunta sa','Nasa','Simula ng unloading']) { await tap(t); await cf(); console.log('   ', t,'→', await status()); }
  // ---- Proof of delivery at the 1st drop: receiver name + photo of the signed DR
  await tap('Tapos ang unloading'); await p.waitForSelector('#pdBy');
  await p.click('#pdGo'); await p.waitForTimeout(200);
  ok(await p.isVisible('#pdBy'), 'proof of delivery needs the receiver name');
  await p.fill('#pdBy','Rod Santos');
  await p.click('#pdGo'); await p.waitForTimeout(200);
  ok(await p.isVisible('#pdBy'), 'proof of delivery needs a photo or a reason');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGN49uwOSYhhVMOohuGrAQCKD6gfFixt8QAAAABJRU5ErkJggg==','base64');
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#pdAdd')]);
  await fc.setFiles({ name:'dr.png', mimeType:'image/png', buffer: png }); await PPU(p);
  await p.waitForSelector('#pdPh .thumb');
  await p.fill('#pdNote','Kulang ng 2 karton');
  await p.screenshot({path:'shots/d3b-proof.png'});
  await p.click('#pdGo'); await p.waitForTimeout(600); console.log('   ', 'Tapos ang unloading →', await status());
  let pods = await p.evaluate(()=>{ const s=__DB.getSheetByName('DELIVERY PROOF'); return s.rows.slice(1).map(r=>r.map(v=>v instanceof Date?v.toISOString():String(v))); });
  ok(pods.length===1 && pods[0][8]==='ROD SANTOS' && /^https?:/.test(pods[0][9]) && pods[0][7]==='1', 'DELIVERY PROOF row saved with receiver and photo link (drop 1): ' + JSON.stringify(pods[0]).slice(0,300));
  const b2 = await btns(); console.log('   after drop 1 buttons:', b2);
  ok(b2.length===1 && /2/.test(b2[0]), 'after 1st unloading the only next step is the 2nd drop');
  await p.screenshot({path:'shots/d4-after-drop1.png'});
  await tap(b2[0]); await cf(); console.log('   ', await status());
  const kv = await p.$eval('#statusCard, .card', e=>e.textContent.replace(/\s+/g,' ')).catch(()=> '');
  for (const t of ['Nasa','Simula ng unloading']) { await tap(t); await cf(); console.log('   ', t,'→', await status()); }
  // ---- 2nd drop: no photo allowed inside, so the driver gives a reason
  await tap('Tapos ang unloading'); await p.waitForSelector('#pdBy');
  await p.fill('#pdBy','Liza Cruz'); await p.check('#pdNone');
  ok(await p.isVisible('#pdWhy'), 'ticking "Walang litrato" asks for the reason');
  await p.click('#pdGo'); await p.waitForTimeout(200);
  ok(await p.isVisible('#pdBy'), 'a reason is needed when there is no photo');
  await p.fill('#pdWhy','Bawal mag-picture sa loob');
  await p.screenshot({path:'shots/d4b-proof-nophoto.png'});
  await p.click('#pdGo'); await p.waitForTimeout(600); console.log('   ', 'Tapos ang unloading (2) →', await status());
  pods = await p.evaluate(()=>{ const s=__DB.getSheetByName('DELIVERY PROOF'); return s.rows.slice(1).map(r=>r.map(v=>v instanceof Date?v.toISOString():String(v))); });
  ok(pods.length===2 && pods[1][8]==='LIZA CRUZ' && !pods[1][9] && /Bawal/.test(pods[1][10]) && pods[1][7]==='2', 'DELIVERY PROOF row for drop 2 has the no-photo reason');
  const b3 = await btns(); console.log('   after drop 2 buttons:', b3);
  ok(b3.some(x=>/empty/i.test(x)) && !b3.some(x=>/2nd|drop 2/i.test(x)), 'after 2nd unloading it moves on to empty return');
  await tap('empty return'); await p.waitForSelector('#erTo');
  ok(await p.inputValue('#erTo')==='TALA CONTAINER YARD', 'empty return prefilled from dispatch');
  await p.click('#erGo'); await p.waitForTimeout(400);
  await tap('Nasa empty return'); await cf();
  await tap('Naibaba'); await p.click('#drGo'); await p.waitForTimeout(600); console.log('   ', await status());
  d = await p.evaluate((id)=>dispatchById_(id), dp.id);
  ok(d.status==='DONE', 'DISPATCH row DONE at the end');
  const tala = await p.evaluate(()=>__DB.getSheetByName('TALA 2C MOVEMENTS').rows.slice(1).map(r=>r.map(v=>v instanceof Date?v.toISOString():v).join(' | ')));
  console.log('   TALA rows:'); tala.forEach(r=>console.log('     '+r));
  ok(tala.some(r=>/MSKU1234565\|IN/.test(r) && /DRIVER PORTAL/.test(r) && /EMPTY/.test(r)), 'Tala IN row written for the empty return');

  // ---- Manual new trip with 2nd drop field + ban note
  await p.evaluate(()=>{ const t=new Date('2026-11-25T16:20:00+08:00').getTime(); Date.now=()=>t; });
  await tap('Papunta sa pickup');
  await p.click('#ntTypes button[data-t="PORT_TALA"]');
  ok(!(await p.isVisible('#ntDrop2')), '2nd drop hidden for Port to Tala');
  const inList = await p.$$eval('#dlPickup option', os=>os.map(o=>o.value).join(' | '));
  await p.click('#ntTypes button[data-t="PORT_WH"]'); const whList = await p.$$eval('#dlPickup option', os=>os.map(o=>o.value).join(' | ')); await p.click('#ntTypes button[data-t="PORT_TALA"]');
  ok(inList==='MICT (Manila International Container Terminal) | ATI South Harbor' && whList.split(' | ').length===4 && /North Harbor/.test(whList), 'a trip to the Tala yard (Incoming) offers MICT and ATI as the pickup; a delivery from a port still lists every port: ' + inList);
  await p.click('#ntTypes button[data-t="PORT_WH"]');
  ok(await p.isVisible('#ntDrop2'), '2nd drop shown for Port to Warehouse');
  const nt = await p.$eval('.sheet', e=>e.textContent.replace(/\s+/g,' '));
  ok(/Magsisimula sa loob ng 1 oras/.test(nt), 'new-trip sheet warns of a ban starting within the hour');
  await p.fill('#ntPickup','ATI SOUTH HARBOR'); await p.fill('#ntDrop','XYZ TRADING'); await p.fill('#ntDrop2','QRS DEPOT MEYCAUAYAN');
  await p.screenshot({path:'shots/d5-newtrip.png'});
  await p.evaluate(()=>{ Date.now=window.__realNow; });
  await p.click('#ntGo'); await p.waitForTimeout(500);
  const cardTxt = await p.$eval('#view-status', e=>e.textContent.replace(/\s+/g,' ')).catch(async()=> (await p.textContent('body')).replace(/\s+/g,' '));
  ok(/1st drop/.test(cardTxt) && /2nd drop/.test(cardTxt), 'status card lists 1st drop and 2nd drop');
  await p.screenshot({path:'shots/d6-status-2drop.png'});

  // ---- Cash advance
  await p.click('.tabs button[data-go="pay"]'); await p.waitForTimeout(700);
  await p.click('#caBtn'); await p.fill('#caAmt','1500'); await p.fill('#caWhy','Pambayad sa tuition'); await p.fill('#caGc','0917 555 0101'); await p.click('#caGo'); await p.waitForTimeout(500);
  ok(/NAGHIHINTAY/.test(await p.textContent('#caList')), 'cash advance request shows as waiting');
  await p.screenshot({path:'shots/d7-pay-ca.png', fullPage:true});
  const caId = await p.evaluate((t)=>boardData(t).ca[0].id, tok);
  await p.evaluate(([t,id])=>boardDecideCA(t,id,true,1000,'Kunin sa cashier bukas'), [tok,caId]);
  await p.click('.tabs button[data-go="status"]'); await p.click('.tabs button[data-go="pay"]'); await p.waitForTimeout(800);
  const caTxt = (await p.textContent('#caList')).replace(/\s+/g,' ');
  ok(/APRUBADO/.test(caTxt) && /1,000/.test(caTxt) && /hiniling/.test(caTxt), 'approved amount and note show: ' + caTxt.slice(0,120));
  const payTxt = (await p.textContent('#payBody')).replace(/\s+/g,' ');
  console.log('   pay:', payTxt.slice(0,420));
  ok(/2 drops/.test(payTxt), 'pay lists the two-drop move');
  ok(/Natanggap na budget ?₱[\d,]+\.\d\d/.test(payTxt) && /Bawas: sobrang budget ?[−-]?₱[\d,]+\.\d\d/.test(payTxt) && /Dagdag: abono ?₱[\d,]+\.\d\d/.test(payTxt) && !/Abono \/ sobra/.test(payTxt),
     'Sahod shows the received budget, the excess budget that is taken off and the abono that is added');
  await p.screenshot({path:'shots/d8-pay-approved.png', fullPage:true});

  // ---- Profile: tap the name
  ok(!(await p.$('.tabs button[data-go="chat"]')) && await p.isVisible('#chatFab'), 'chat is a floating button, not a tab');
  await p.click('.tabs button[data-go="status"]');
  await p.click('#hName'); await p.waitForSelector('#profRows');
  await p.waitForFunction(()=>/byahe ngayong linggo/.test(document.querySelector('.sheet').textContent), null, {timeout:5000});
  const prof = (await p.textContent('.sheet')).replace(/\s+/g,' ');
  ok(/JUAN DELA CRUZ/.test(prof) && /TRAILER DRIVER/.test(prof) && /2C-0001/.test(prof) && /ACTIVE/.test(prof), 'profile shows the name, position, ID number and status');
  ok(/MARIA DELA CRUZ/.test(prof) && /0917 000 0099/.test(prof) && /BRGY\. TALA/.test(prof) && /Mar 15, 2023/.test(prof) && /taon/.test(prof), 'profile shows emergency contact, address, hiring date and years with 2C');
  ok(/NAA 1234/.test(prof) && /FOTON/.test(prof), 'profile shows the tractor');
  ok(!/sha256|secret1|hr1|PASSWORD/.test(prof), 'profile never shows the password or who added the driver');
  const pstats = await p.$$eval('.prof-stats b', bs=>bs.map(b=>b.textContent).join(','));
  ok(pstats==='1,1,1', 'profile counts the finished move this week, this month and in all: ' + pstats);
  await p.screenshot({path:'shots/d14-profile.png'});
  // everything DATABASE 2C holds about the driver
  await p.waitForSelector('.sheet .prof-sec[data-sec="docs"]', {timeout:5000});
  const more = await p.$$eval('.sheet .prof-sec[data-sec]', xs=>xs.map(x=>x.getAttribute('data-sec')));
  const all = (await p.textContent('.sheet')).replace(/\s+/g,' ');
  ok(more.join()==='manpower,docs,assign,gate,inout' && /YEAR MODEL/.test(all) && /Naka-assign mula/.test(all) && /PORTAL LAST LOGIN/.test(all), 'the profile lists everything DATABASE 2C holds about the driver: ' + more.join(', '));
  ok((await p.$$eval('.sheet .prof-sec[data-sec="docs"] + .prof-items .pi', xs=>xs.map(x=>x.className.replace('pi ','')).join()))==='bad,warn,ok' && /EXPIRED na, 3 araw na/.test(all) && /MD-2026-118/.test(all) && !/renew before/.test(all),
     'documents of the driver and the tractor, with the expired one marked');
  ok((await p.$eval('.sheet .prof-sec[data-sec="manpower"] + .prof-rows a', a=>a.href)).indexOf('https://drive.google.com/file/d/1QrCode')===0 && /IN · GATE 1/.test(all) && /OUT · TALA GARAGE/.test(all) && !/guard1|half day|hr1/.test(all),
     'files open as links; the gate log and the in / out record show without office names or remarks');
  await p.$eval('.sheet #profTruck', e=>e.scrollIntoView({block:'start'})); await p.waitForTimeout(150);
  await p.screenshot({path:'shots/d14e-profile-all.png'});
  await p.$eval('.sheet .prof-sec[data-sec="assign"]', e=>e.scrollIntoView({block:'start'})); await p.waitForTimeout(150);
  await p.screenshot({path:'shots/d14f-profile-all-2.png'});
  await p.$eval('.sheet', e=>{ e.scrollTop = 0; });
  // files open in a pop-up inside the app, never in a Google Drive tab
  await p.evaluate(()=>{
    // pictures drawn here, so that they look like the documents they stand for
    const mkPhoto=(w,h,lines,sign)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d');
      g.fillStyle='#fbfaf4'; g.fillRect(0,0,w,h); g.strokeStyle='#9ca3af'; g.lineWidth=2; g.strokeRect(14,14,w-28,h-28);
      g.fillStyle='#111827'; lines.forEach((t,i)=>{ g.font=(i?'20px':'bold 30px')+' sans-serif'; g.fillText(t,36,i?80+i*38:64); });
      if(sign){ g.strokeStyle='#1d4ed8'; g.lineWidth=3; g.beginPath(); g.moveTo(60,h-130); g.bezierCurveTo(130,h-210,160,h-70,240,h-140); g.bezierCurveTo(280,h-180,310,h-100,380,h-135); g.stroke(); g.font='18px sans-serif'; g.fillText(sign,60,h-90); }
      return c.toDataURL('image/jpeg',0.72); };
    const scanOf=(pics)=>{ const pages=pics.map(u=>{ const jb=Utilities.base64Decode(u.split(',')[1]), i=jpegInfo_(jb); return {jpeg:jb,w:i.w,h:i.h,comps:i.comps}; });
      const scan=jpegPdfBytes_(pages).map(x=>(x+256)%256), mark='2C Driver Portal photo', other='Office scanner 2000 XL', at=String.fromCharCode.apply(null,scan.slice(0,400)).indexOf(mark);
      for(let i=0;i<mark.length;i++) scan[at+i]=other.charCodeAt(i);
      return scan; };
    // the Digital ID: a picture in the admin site's folder. A document: a two-page PDF made by a scanner
    __outside('1AbCdEfGhIjKlMnOpQrStUvWxYz012345', Utilities.newBlob(Utilities.base64Decode(mkPhoto(640,400,['2C CRYSTAL TRUCKING','JUAN DELA CRUZ','TRAILER DRIVER','ID no. 2C-0001'],'').split(',')[1]),'image/jpeg','digital-id.jpg'));
    __outside('1DocMedicalAbCdEfGhIjKlMnOpQrStUv', Utilities.newBlob(scanOf([mkPhoto(600,800,['MEDICAL CERTIFICATE','JUAN DELA CRUZ','MD-2026-118','Fit to work'],'Dr. A. Reyes'),
      mkPhoto(600,800,['DRUG TEST RESULT','JUAN DELA CRUZ','Negative'],'')]),'application/pdf','medical-2026.pdf')); });
  const fvState = ()=>p.evaluate(()=>({ title:document.getElementById('fvTitle').textContent, sub:document.getElementById('fvSub').textContent, save:!document.getElementById('fvSave').hidden,
    imgs:[...document.querySelectorAll('#fvBody img')].map(i=>i.naturalWidth+'x'+i.naturalHeight), canvases:[...document.querySelectorAll('#fvBody canvas')].map(c=>c.width>0&&c.height>0),
    frames:[...document.querySelectorAll('#fvBody iframe')].map(f=>f.src), note:(document.querySelector('#fvBody .fv-note')||{}).textContent||'' }));
  const fvImg = ()=>p.waitForFunction(()=>{ const i=document.querySelector('#fvBody img.fv-img'); return i && i.complete && i.naturalWidth>0; });
  const tabs0 = ctx.pages().length, url0 = p.url();
  await p.click('.sheet .prof-sec[data-sec="docs"] + .prof-items a'); await p.waitForFunction(()=>document.querySelectorAll('#fvBody canvas').length===2, null, {timeout:20000});
  { const v = await fvState();
    ok(ctx.pages().length===tabs0 && p.url()===url0 && /^MEDICAL \/ DRUG TEST/.test(v.title) && v.canvases.length===2 && v.canvases.every(Boolean) && v.save && !v.frames.length,
       'a document of the profile opens in a pop-up inside the app, page by page, with no Google Drive tab: ' + v.title);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#fvSave')]);
    ok(dl.suggestedFilename()==='medical-2026.pdf' && require('fs').readFileSync(await dl.path()).slice(0,5).toString()==='%PDF-', 'I-download saves the file: ' + dl.suggestedFilename());
    await p.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{});
    await p.screenshot({path:'shots/d31-pdf-popup.png'});
    await p.click('#fvClose'); ok(!(await p.$('.fv')) && await p.isVisible('#profRows'), 'Isara closes the pop-up and the profile is still open'); }
  await p.click('.sheet .prof-sec[data-sec="manpower"] + .prof-rows a'); await p.waitForSelector('#fvBody iframe');
  { const v = await fvState();
    ok(ctx.pages().length===tabs0 && v.frames.join()==='https://drive.google.com/file/d/1QrCodeAbCdEfGhIjKlMnOpQrStUvWx/preview' && /Ipinapakita ng Google Drive/.test(v.sub) && !v.save,
       'a file the portal cannot read itself is shown by Google Drive\'s preview, still inside the pop-up');
    await p.keyboard.press('Escape'); ok(!(await p.$('.fv')) && await p.isVisible('#profRows'), 'Esc closes it'); }
  // The test browser's pretend location stops answering once a frame from another site was shown (a quirk of the test browser, not of the app): set it again
  await ctx.setGeolocation({latitude:14.59,longitude:120.97});
  await p.$eval('.sheet', e=>{ e.scrollTop = 0; });
  await p.click('#profIdBtn'); await p.waitForSelector('.id-wrap');
  ok(/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/.test(await p.$eval('.sheet a.btn', a=>a.href)), 'Digital ID opens from the profile');
  await p.click('.sheet a.btn'); await fvImg();
  { const v = await fvState();
    ok(ctx.pages().length===tabs0 && p.url()===url0 && v.title==='Aking Digital ID' && v.imgs.join()==='640x400' && v.save && !v.frames.length, '"Buksan nang buo" shows the Digital ID in the pop-up, not in Google Drive');
    await p.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{});
    await p.screenshot({path:'shots/d30-file-popup.png'});
    await p.click('.fv-bg', {position:{x:5,y:5}}); ok(!(await p.$('.fv')) && await p.isVisible('.id-wrap'), 'a tap outside closes it and the ID is still there'); }
  await p.evaluate(()=>{ window.__offline=true; }); await ctx.setOffline(true);
  await p.click('.sheet a.btn'); await p.waitForSelector('.toast.bad');
  ok(/Walang signal/.test(await p.textContent('.toast.bad')) && !(await p.$('.fv')), 'with no signal the app says a file needs internet');
  await p.evaluate(()=>{ window.__offline=false; }); await ctx.setOffline(false); await p.evaluate(()=>window.dispatchEvent(new Event('online')));
  await p.click('#idClose');
  await p.click('#userIdBtn'); await p.waitForSelector('.id-wrap'); ok(true, 'the ID button in the header opens the Digital ID'); await p.click('#idClose');

  // ---- Profile update (DSBER "Kumpletuhin ang Profile")
  await p.evaluate(()=>profileAsk(true)); await p.waitForSelector('#peTitle');
  ok(/Kumpletuhin ang inyong Profile/.test(await p.textContent('#peTitle')) && (await p.textContent('#pePct')).trim()==='43%' && /3 sa 7/.test(await p.textContent('#peCount')),
     'an incomplete profile asks to be completed after log-in: ' + (await p.textContent('#pePct')).trim());
  await p.screenshot({path:'shots/d14b-profile-ask.png'});
  await p.evaluate(()=>localStorage.removeItem('2c_prof_snooze'));
  await p.click('#peX');
  ok(Number(await p.evaluate(()=>localStorage.getItem('2c_prof_snooze')))>Date.now()-5000 && !(await p.$('#peTitle')), '"Mamaya na" closes it and keeps it quiet for a while');
  await p.click('#hName'); await p.waitForSelector('#profEditBtn');
  ok(/Kumpletuhin ang Profile \(43%\)/.test(await p.textContent('#profEditBtn')), 'the profile shows how complete it is');
  await p.click('#profEditBtn'); await p.waitForSelector('#peSave');
  ok(await p.inputValue('#peContact')==='0917 000 0001' && await p.inputValue('#peEmName')==='MARIA DELA CRUZ' && await p.inputValue('#peAddress')==='BRGY. TALA, CALOOCAN CITY', 'the form starts with what MANPOWER already has');
  await p.fill('#peBirthday','1988-05-14'); await p.fill('#peLicNo','N01-23-456789');
  await p.fill('#peLicExp', new Date(Date.now()+30*86400000).toISOString().slice(0,10));
  ok(await p.isVisible('#peLicWarn') && /Mag-e-expire/.test(await p.textContent('#peLicWarn')), 'a license that expires soon gets a warning');
  await p.fill('#peLicExp','2028-05-14');
  await p.fill('#peMotto','Ingat sa daan, uuwi para sa pamilya.');
  ok((await p.textContent('#pePct')).trim()==='86%' && !(await p.isVisible('#peLicWarn')), 'the bar moves while typing: ' + (await p.textContent('#pePct')).trim());
  { const [lf] = await Promise.all([p.waitForEvent('filechooser'), p.click('#peLicBtn')]); await lf.setFiles({ name:'license.png', mimeType:'image/png', buffer: png }); await PPU(p); }
  await p.waitForSelector('#peLicImg:not([hidden])');
  ok((await p.textContent('#pePct')).trim()==='100%', 'with the license photo the profile is complete');
  await p.screenshot({path:'shots/d14c-profile-edit.png', fullPage:false});
  await p.click('#peSave'); await p.waitForSelector('#profProgress', {timeout:8000});
  const prof2 = (await p.textContent('.sheet')).replace(/\s+/g,' ');
  ok(/Kumpleto ang profile/.test(prof2) && /100%/.test(prof2) && /Ingat sa daan/.test(prof2) && /N01-23-456789 · exp 2028-05-14/.test(prof2) && /May 14, 1988 \(38 taon\)/.test(prof2), 'after saving, the profile shows the birthday, license and motto');
  const mpSaved = await p.evaluate(()=>{ const t=__DB.getSheetByName("MANPOWER"), h=t.rows[0], r=t.rows.find(x=>x[0]==='JUAN DELA CRUZ'); return ['LICENSE NO.','MOTTO IN LIFE','PROFILE UPDATED'].map(n=>h.indexOf(n)>-1&&!!r[h.indexOf(n)]).join(); });
  ok(mpSaved==="true,true,true", 'it is saved in the driver\'s own row of MANPOWER');
  // the photo of the license is kept as a PDF and opens from the profile
  ok(await p.evaluate(()=>{ const f=__files.filter(n=>/^LICENSE_JUAN_DELA_CRUZ_/.test(n)); return f.length===1 && /\.pdf$/.test(f[0]); }), 'the photo of the license is kept as a PDF in the Drive folder');
  await p.click('#profRows a:has-text("Buksan")'); await fvImg();
  { const v = await fvState();
    ok(ctx.pages().length===tabs0 && v.title==='Litrato ng license' && v.imgs.length===1 && !/^0x/.test(v.imgs[0]) && v.save && !v.canvases.length, 'the driver opens the own license photo in the pop-up: ' + v.imgs[0]);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#fvSave')]);
    ok(/^LICENSE_JUAN_DELA_CRUZ_.*\.pdf$/.test(dl.suggestedFilename()) && require('fs').readFileSync(await dl.path()).includes('/Producer (2C Driver Portal photo)'), 'and can download it as a PDF: ' + dl.suggestedFilename());
    await p.click('#fvClose'); }
  await p.screenshot({path:'shots/d14d-profile-complete.png'});
  await p.click('#profClose');
  await p.evaluate(()=>profileAsk(true)); await p.waitForTimeout(600);
  ok(!(await p.$('#peTitle')), 'a complete profile is not asked again');

  // ---- Request repair on the main screen → a job order in MyMekaniko
  await p.evaluate(()=>{ __props.MYMEKANIKO_KEY=__mmKey; __mmUnits.push({UNIT_ID:'U1',PLATE_NO:'NAA-1234',STATUS:'AVAILABLE',AVAILABLE:true,IN_SERVICE:true,MAINT_NOTE:'OK',JO_NO:'',JO_TYPE:'',JO_STATUS:'',OPEN_JOS:0,NEXT_PMS:'Change oil: DUE SOON · 800 km',PMS_OVERDUE:0,DOC_ALERT:''}); });
  ok(await p.isVisible('#repairBtn'), 'Request repair is on the main screen');
  await p.click('#repairBtn'); await p.waitForSelector('#mtDesc');
  await p.click('#mtCat button[data-v="tires"]'); await p.click('#mtUrg button[data-v="soon"]');
  await p.fill('#mtDesc','May tama ang gulong sa kanan, likod'); await p.fill('#mtOdo','123456');
  await p.screenshot({path:'shots/d15-repair-form.png'});
  await p.click('#mtGo'); await p.waitForTimeout(800);
  const mm = await p.evaluate(()=>__mmCalls.filter(c=>c.action!=='status').pop());
  ok(mm && mm.action==='problem' && mm.type==='TIRE SERVICE' && mm.priority==='HIGH' && mm.grounded===false && mm.plate==='NAA 1234' && /^MR-/.test(mm.ref) && mm.reportedBy==='JUAN DELA CRUZ' && mm.source==='2C DRIVER PORTAL',
    'MyMekaniko got it as a TIRE SERVICE job order, priority HIGH, unit stays in service');
  const rl = (await p.textContent('#repairLast')).replace(/\s+/g,' ');
  ok(/Job order 2C-JO-2612-0001/.test(rl) && /NAIPADALA/.test(rl), 'the card shows the job order number: ' + rl);
  const mrow = await p.evaluate(()=>__DB.getSheetByName('MAINTENANCE REQUESTS').rows.slice(-1)[0].slice(17));
  ok(mrow[0]==='2C-JO-2612-0001' && /^SENT /.test(mrow[1]), 'the job order is saved in MAINTENANCE REQUESTS: ' + mrow.join(' | '));
  await p.evaluate(()=>{ __mmUnits[0].JO_STATUS='IN PROGRESS'; __mmUnits[0].JO_MECHANICS='Mang Bert'; mekanikoSync_(true); });
  await p.evaluate(()=>loadRepairs()); await p.waitForTimeout(400);
  ok(/GINAGAWA NA/.test(await p.textContent('#repairLast')) && /Mang Bert/.test(await p.textContent('#repairLast')), 'progress in MyMekaniko shows on the driver card');
  await p.screenshot({path:'shots/d16-repair-card.png'});
  await p.click('#hName'); await p.waitForFunction(()=>/Motorpool/.test(document.querySelector('.sheet').textContent), null, {timeout:5000});
  ok(/Change oil/.test(await p.textContent('.sheet')), 'the profile shows the tractor\'s next PMS from MyMekaniko');
  await p.click('#profClose');

  // ---- Chat (floating button, bottom right)
  const fab = await p.$eval('#chatFab', e=>{ const r=e.getBoundingClientRect(), b=document.getElementById('bellBtn').getBoundingClientRect(); return { fb:document.body.classList.contains('fb'), inTop:!!e.closest('.top .brand'), toBell:Math.round(b.left-r.right), right:Math.round(innerWidth-r.right), bottom:Math.round(innerHeight-r.bottom) }; });
  ok(fab.fb ? (fab.inTop && fab.toBell>=0 && fab.toBell<=12) : (fab.right<=20 && fab.bottom>=70 && fab.bottom<=110), fab.fb ? 'the chat button sits in the top bar, beside the bell (the new look): ' + JSON.stringify(fab) : 'the chat button sits at the bottom right, above the tabs: ' + JSON.stringify(fab));
  await p.click('#chatFab'); await p.waitForFunction(()=>document.querySelectorAll('#gcConvs .gc-conv').length>=7, null, {timeout:5000});
  const convs = await p.$$eval('#gcConvs .gc-conv .gc-conv-t', els=>els.map(e=>e.textContent.trim()));
  ok(convs.length===7 && /Dispatch/.test(convs[0]) && /HR/.test(convs[1]) && /Motorpool/.test(convs[2]) && /Admin/.test(convs[3]) && /Lahat ng driver/.test(convs[4]) && /MARIO REYES/.test(convs[5]) && /PEDRO SANTOS/.test(convs[6]),
     'chat opens on the list of conversations: ' + convs.join(' | '));
  ok(!/0917|example\.com/.test(await p.textContent('#gcConvs')), 'the list shows no phone numbers or emails');
  const room = (k)=>'.gc-conv[data-room="'+k+'"]';
  await p.click(room('DEPT:DISPATCH')); await p.waitForTimeout(400);
  ok(/Dispatch/.test(await p.textContent('#gcTitle')) && !(await p.isVisible('#gcConvs')), 'tapping a department opens that conversation');
  await p.fill('#chatIn','Boss, mahaba ang pila sa MICT gate 3'); await p.click('#chatSend'); await p.waitForTimeout(500);
  ok(/mahaba ang pila/.test(await p.textContent('#chatBox')), 'driver message shows');
  await p.click('#chatClose2');
  await p.evaluate((t)=>boardSendChat(t,'JUAN DELA CRUZ','Copy. Sabihan mo ako pag naka-gate in ka na.'), tok);
  await p.evaluate(()=>loadInbox()); await p.waitForTimeout(300);
  ok(await p.isVisible('#chatBadge') && (await p.textContent('#chatBadge')).trim()==='1', 'chat badge shows 1 unread');
  await p.screenshot({path:'shots/d9-badge.png'});
  await p.click('#chatFab'); await p.waitForSelector(room('DEPT:DISPATCH')+'.unread');
  ok((await p.textContent(room('DEPT:DISPATCH')+' .gc-dot')).trim()==='1' && /Copy\. Sabihan/.test(await p.textContent(room('DEPT:DISPATCH'))), 'the list shows which conversation has the new message, with a preview');
  await p.click(room('DEPT:DISPATCH')); await p.waitForTimeout(500);
  ok(/Dispatcher Ana/.test(await p.textContent('#chatBox')), 'office reply shows with sender name');
  ok(!(await p.isVisible('#chatBadge')), 'badge cleared after opening the conversation');
  // offline chat
  await p.evaluate(()=>{ window.__offline=true; }); await ctx.setOffline(true);
  await p.fill('#chatIn','Naka gate in na po'); await p.click('#chatSend'); await p.waitForTimeout(400);
  ok(/naka-pila/.test(await p.textContent('#chatBox')), 'offline message queued');
  await p.screenshot({path:'shots/d10-chat-offline.png'});
  await p.evaluate(()=>{ window.__offline=false; }); await ctx.setOffline(false); await p.evaluate(()=>window.dispatchEvent(new Event('online')));
  await p.waitForTimeout(1800);
  const chatRows = await p.evaluate(()=>__DB.getSheetByName('DRIVER CHAT').rows.slice(1).map(r=>r[2]+': '+r[4]));
  console.log('   CHAT tab:', chatRows);
  ok(chatRows.filter(r=>/Naka gate in/.test(r)).length===1, 'queued message sent once after signal returns');
  await p.click('#chatClose2'); await p.click('#chatFab'); await p.waitForSelector(room('DEPT:DISPATCH')); await p.click(room('DEPT:DISPATCH')); await p.waitForTimeout(500);
  ok(!/naka-pila/.test(await p.textContent('#chatBox')), 'queue is empty in the chat view');
  await p.screenshot({path:'shots/d11-chat.png'});
  // another department
  await p.click('#gcBack'); await p.waitForSelector(room('DEPT:HR'));
  await p.click(room('DEPT:HR')); await p.waitForTimeout(300);
  ok(/Wala pang mensahe/.test(await p.textContent('#chatBox')) && /HR/.test(await p.textContent('#gcTitle')), 'each department has its own conversation');
  await p.fill('#chatIn','Tanong po tungkol sa payslip ko'); await p.click('#chatSend'); await p.waitForTimeout(500);
  const lastRow = ()=>p.evaluate(()=>{ const r=__DB.getSheetByName('DRIVER CHAT').rows.slice(-1)[0]; return r[1]+' | '+r[2]+' | '+r[4]+' | '+r[9]; });
  ok(/JUAN DELA CRUZ \| DRIVER \| Tanong po tungkol sa payslip ko \| DEPT:HR/.test(await lastRow()), 'the message to HR is saved for HR: ' + await lastRow());
  // another driver: find with the search box
  await p.click('#gcBack'); await p.waitForSelector('#gcSearch');
  await p.fill('#gcSearch','nbb 56'); await p.waitForTimeout(200);
  const found = await p.$$eval('#gcConvs .gc-conv .gc-conv-t', els=>els.map(e=>e.textContent.trim()));
  ok(found.length===1 && /PEDRO SANTOS/.test(found[0]), 'search finds a driver by plate: ' + found.join(' | '));
  await p.click('#gcConvs .gc-conv'); await p.waitForTimeout(300);
  ok(/PEDRO SANTOS/.test(await p.textContent('#gcTitle')) && /NBB 5678/.test(await p.textContent('#gcSub')), 'opens the conversation with that driver');
  await p.fill('#chatIn','Pre, saan ka na?'); await p.click('#chatSend'); await p.waitForTimeout(500);
  ok(/JUAN DELA CRUZ \| DRIVER \| Pre, saan ka na\? \| DM:2C0001\|2C0002/.test(await lastRow()), 'the message goes to that driver only: ' + await lastRow());
  await p.click('#chatClose2');
  // Pedro answers and writes in the group
  await p.evaluate(()=>{ const s=loginUser('2C-0002','000000'); sendChat({token:s.token,qid:'pd1',text:'Nasa NLEX na, 20 minuto pa',plate:'NBB 5678',room:'DM:2C0001|2C0002'});
    sendChat({token:s.token,qid:'pd2',text:'Sarado ang gate 3 ng MICT, sa gate 5 kayo',plate:'NBB 5678',room:'GROUP:DRIVERS'}); });
  await p.evaluate(()=>loadInbox()); await p.waitForTimeout(300);
  ok((await p.textContent('#chatBadge')).trim()==='2', 'the badge counts the other driver\'s answer and the group message');
  await p.click('#chatFab'); await p.waitForSelector(room('GROUP:DRIVERS')+'.unread');
  ok(/Sarado ang gate 3/.test(await p.textContent(room('GROUP:DRIVERS'))) && /Nasa NLEX na/.test(await p.textContent(room('DM:2C0001|2C0002'))), 'both show in the list with a preview');
  await p.screenshot({path:'shots/d11a-chat-list.png'});
  await p.click(room('GROUP:DRIVERS')); await p.waitForTimeout(400);
  ok(/PEDRO SANTOS/.test(await p.textContent('#chatBox .msg-who')), 'in the group each message shows who wrote it');
  await p.fill('#chatIn','Salamat pre'); await p.click('#chatSend'); await p.waitForTimeout(500);
  await p.screenshot({path:'shots/d11b-chat-group.png'});
  await p.click('#gcBack'); await p.waitForSelector(room('DM:2C0001|2C0002'));
  await p.click(room('DM:2C0001|2C0002')); await p.waitForTimeout(400);
  ok(/Nasa NLEX na/.test(await p.textContent('#chatBox')) && !(await p.isVisible('#chatBadge')), 'reading both clears the badge');
  await p.screenshot({path:'shots/d11c-chat-driver.png'});
  await p.click('#chatClose2');

  // ---- Photos and voice messages in chat
  await p.click('#chatFab'); await p.waitForSelector(room('DEPT:DISPATCH')); await p.click(room('DEPT:DISPATCH')); await p.waitForTimeout(400);
  ok(await p.isVisible('#chatPhotoBtn') && await p.isVisible('#chatMicBtn'), 'a conversation has a photo button and a microphone button');
  const lastMsg = ()=>p.$$eval('#chatBox .msg', xs=>xs[xs.length-1].textContent);
  const chatRow = ()=>p.evaluate(()=>{ const t=__DB.getSheetByName('DRIVER CHAT'), r=t.rows[t.getLastRow()-1]; return { n:t.getLastRow(), text:r[4], photo:String(r[10]||''), voice:String(r[11]||''), secs:r[12] }; });
  await p.fill('#chatIn','Ito po ang seal ng container');
  { const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#chatPhotoBtn')]); await fc.setFiles({ name:'seal.png', mimeType:'image/png', buffer: png }); await PPU(p); }
  await p.waitForSelector('#chatBox .msg.me img.msg-img', {timeout:8000});
  let cr = await chatRow();
  ok(/Ito po ang seal/.test(await lastMsg()) && cr.text==='Ito po ang seal ng container' && /^https:\/\/drive/.test(cr.photo) && (await p.inputValue('#chatIn'))==='', 'a photo is sent, with the words typed as its caption');
  ok((await p.$eval('#chatBox .msg.me img.msg-img', i=>i.src)).indexOf('blob:')===0, 'the photo shows in the conversation, fetched through the portal');
  await p.click('#chatBox .msg.me img.msg-img'); await p.waitForSelector('#chatViewer img'); await p.click('#chatViewer');
  ok(!(await p.$('#chatViewer')), 'tapping the photo opens it large, and a tap closes it');
  // voice: record, cancel, record again and send
  await p.click('#chatMicBtn'); await p.waitForSelector('#chatRec:not([hidden])');
  await p.waitForFunction(()=>/Nagre-record… 0:0[1-9]/.test(document.querySelector('#chatRecMsg').textContent), null, {timeout:8000});
  ok(!(await p.isVisible('#chatBar')), 'while recording, the bar shows the time: ' + await p.textContent('#chatRecMsg'));
  await p.screenshot({path:'shots/d11e-chat-recording.png'});
  await p.click('#chatRecX'); await p.waitForTimeout(500);
  ok((await chatRow()).n===cr.n && await p.isVisible('#chatBar'), 'cancelling a recording sends nothing');
  await p.click('#chatMicBtn'); await p.waitForSelector('#chatRec:not([hidden])');
  await p.waitForFunction(()=>/Nagre-record… 0:0[1-9]/.test(document.querySelector('#chatRecMsg').textContent), null, {timeout:8000});
  await p.click('#chatRecSend');
  await p.waitForSelector('#chatBox .msg.me .msg-voice', {timeout:8000});
  cr = await chatRow();
  ok(/^🎤 Voice message \(0:0\d\)$/.test(cr.text) && /^https:\/\/drive/.test(cr.voice) && cr.secs>=1 && cr.photo==='', 'a voice message is recorded and sent: ' + cr.text);
  ok(!/Voice message/.test(await lastMsg()) && /^0:0\d$/.test((await p.textContent('#chatBox .msg.me .msg-voice .mv-t')).trim()), 'it shows as a player with its length');
  await p.click('#chatBox .msg.me .msg-voice');
  ok(await p.waitForSelector('#chatBox .msg-voice.playing', {timeout:6000}).then(()=>true, ()=>false), 'tapping it plays the voice message');
  await p.evaluate(()=>chatStopMedia());
  // a photo from the office
  await p.evaluate(([t,b64])=>boardSendChat(t,'JUAN DELA CRUZ','Ito ang gate pass mo','DEPT:DISPATCH',{photo:{data:'data:image/png;base64,'+b64}}), [tok, png.toString('base64')]);
  await p.evaluate(()=>loadChat());
  await p.waitForSelector('#chatBox .msg.them img.msg-img', {timeout:8000});
  ok(/Ito ang gate pass mo/.test(await lastMsg()), 'a photo from the office shows in the conversation');
  await p.waitForTimeout(300); await p.screenshot({path:'shots/d11d-chat-photo-voice.png'});
  // no signal: a photo waits in the phone, a voice message is not started
  await p.evaluate(()=>{ window.__offline=true; }); await ctx.setOffline(true);
  { const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#chatPhotoBtn')]); await fc.setFiles({ name:'pila.png', mimeType:'image/png', buffer: png }); await PPU(p); }
  await p.waitForFunction(()=>/naka-pila/.test(document.querySelector('#chatBox').textContent), null, {timeout:5000});
  ok((await p.$$eval('#chatBox .msg.me img.msg-img', xs=>xs[xs.length-1].src)).indexOf('data:image/jpeg')===0, 'with no signal a photo waits in the phone and already shows');
  const nBefore = (await chatRow()).n;
  await p.click('#chatMicBtn'); await p.waitForTimeout(300);
  ok(!(await p.isVisible('#chatRec')), 'with no signal a voice message is not started');
  await p.evaluate(()=>{ window.__offline=false; }); await ctx.setOffline(false); await p.evaluate(()=>window.dispatchEvent(new Event('online')));
  await p.waitForFunction((n)=>__DB.getSheetByName('DRIVER CHAT').getLastRow()===n+1, nBefore, {timeout:8000});
  cr = await chatRow();
  ok(cr.text==='📷 Litrato' && /^https:\/\/drive/.test(cr.photo), 'the waiting photo is sent once the signal is back');
  await p.click('#chatClose2');

  // ---- A new dispatch arrives while the app is open: beep, buzz and a toast
  await p.click('.tabs button[data-go="status"]');
  await p.evaluate(()=>{ window.__buzz=0; navigator.vibrate=function(){ window.__buzz++; return true; }; });
  await p.evaluate(()=>loadInbox()); await p.waitForTimeout(300);
  const dp2 = await p.evaluate((t)=>boardCreateDispatch(t,{driver:'JUAN DELA CRUZ',tripType:'PORT_TALA',pickup:'MICT',drop:'TALA CONTAINER YARD',notes:'Pagkatapos ng byahe mo ngayon'}), tok);
  ok(dp2.ok && /email sent/.test(dp2.alert||''), 'office dispatch says the driver alert was emailed: ' + dp2.alert);
  await p.evaluate(()=>loadInbox()); await p.waitForTimeout(300);
  const tp = (await p.textContent('#tpBg').catch(()=>'')).replace(/\s+/g,' ');
  ok(/Bagong byahe mula sa dispatcher/.test(tp) && /Pickup ?MICT/.test(tp) && /Pagkatapos ng byahe mo ngayon/.test(tp) && /Tingnan ang byahe/.test(tp), 'update 74: a new dispatch opens a pop-up with its details (no toast): ' + tp.slice(0,200));
  ok(await p.evaluate(()=>window.__buzz)>=1, 'new dispatch makes the phone buzz');
  await p.screenshot({path:'shots/d12-new-dispatch-toast.png'});
  await p.evaluate(()=>document.getElementById('tpOk').click()); ok(!(await p.$('#tpBg')), 'OK closes it');
  await p.evaluate(([t,id])=>boardCancelDispatch(t,id), [tok, dp2.id]);

  // ---- Payroll: the office adds an adjustment and marks the week paid; the driver sees it in Sahod
  await p.evaluate((t)=>{ boardPayrollMark(t,0,'JUAN DELA CRUZ','ADJUST',250,'Bonus sa 2 drops'); boardPayrollMark(t,0,'JUAN DELA CRUZ','PAID'); }, tok);
  await p.click('.tabs button[data-go="pay"]'); await p.waitForTimeout(800);
  const paidTxt = (await p.textContent('#payBody')).replace(/\s+/g,' ');
  ok(/BAYAD NA/.test(paidTxt) && /Binayaran: ₱1,150\.00/.test(paidTxt), 'Sahod shows the week as paid with the amount');
  ok(/Adjustment \(Bonus sa 2 drops\)/.test(paidTxt) && /₱250\.00/.test(paidTxt), 'Sahod shows the adjustment and its note');
  await p.screenshot({path:'shots/d13-pay-paid.png', fullPage:true});

  // ---- Payslip: the week as a page in a pop-up, and as a PDF
  const fsx = require('fs'), payTab = async()=>{ await p.click('.tabs button[data-go="status"]'); await p.click('.tabs button[data-go="pay"]'); await p.waitForSelector('#walletCard'); await p.waitForTimeout(300); };
  await p.click('#payBody [data-slip]'); await p.waitForSelector('#slipBox .pslip');
  const slipTxt = (await p.textContent('#slipBox .pslip')).replace(/\s+/g,' ');
  ok(/PAYSLIP/.test(slipTxt) && /EMPLOYEE: JUAN DELA CRUZ · 2C-0001/.test(slipTxt) && /PAID ·/.test(slipTxt) && /ADJUSTMENT: BONUS SA 2 DROPS/.test(slipTxt) && /NET PAY ?₱1,150\.00/.test(slipTxt), 'the payslip opens in the app with the same numbers as Sahod');
  ok(/DATE ?CONTAINER ?SIZE ?PICK-UP ?DROP-OFF ?RATE ?RECEIVED BUDGET ?FIXED EXPENSES ?LIQUIDATED EXPENSES ?EXCESS BUDGET ?ABONO/.test(slipTxt) && /LESS: EXCESS BUDGET/.test(slipTxt) && /ADD: ABONO/.test(slipTxt) && !/SOBRA/.test(slipTxt), 'the payslip has the columns Pick-up and Drop-off, Received budget, the two kinds of expenses, Excess budget and Abono');
  ok(await p.$eval('#slipBox .ps-logo', e=>/^url\("?data:image/.test(getComputedStyle(e).backgroundImage)) && await p.$eval('#slipBox .ps-data', e=>e.scrollWidth>=500), 'it carries the 2C logo and the table can be swiped sideways');
  await p.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{}); await p.screenshot({path:'shots/d13b-payslip.png'});
  const [pdl] = await Promise.all([p.waitForEvent('download'), p.click('#slipPdf')]);
  const pdfBody = fsx.readFileSync(await pdl.path(),'utf8');
  ok(/^2C_Payslip_JUAN_DELA_CRUZ_\d{4}-\d\d-\d\d\.pdf$/.test(pdl.suggestedFilename()) && /^%PDF/.test(pdfBody) && /<img class="ps-logo" src="data:image\/jpeg;base64,/.test(pdfBody) && /JUAN DELA CRUZ/.test(pdfBody), 'the PDF downloads: ' + pdl.suggestedFilename());
  await p.waitForTimeout(300); await p.click('#slipNo');
  ok(/Wala pang puwedeng i-withdraw/.test(await p.textContent('#walletCard')) && !(await p.$('#wdBtn')), 'the wallet is empty until the office releases a payslip');

  // ---- The office releases last week's payslip: the wallet opens, the driver asks for part of it
  await p.evaluate((t)=>{
    const add=(cont,type,size,weeks)=>{ const v=STATUS_HEADERS.map(()=>''); v[0]=new Date(payPeriod_(new Date(Date.now()-weeks*7*86400000)).from.getTime()+5*86400000+10*3600000);
      v[SC['PLATE']]='NAA 1234'; v[SC['DRIVER']]='JUAN DELA CRUZ'; v[SC['STATUS']]=S.DROPPED; v[SC['TRIP ID']]='T-OLD-'+cont; v[SC['TRIP TYPE']]=type; v[SC['PICKUP']]='MICT'; v[SC['DROP / CONSIGNEE']]='ABC WAREHOUSE';
      v[SC['CONTAINER NO.']]=cont; v[SC['SIZE']]=size; __DB.getSheetByName('DRIVER STATUS').rows.splice(1,0,v); };
    add('TEMU1111110','PORT_WH','40',1); add('TEMU2222220','TALA_WH','20',1); add('TEMU4444440','EMPTY_RETURN','40',3);
    boardPayrollMark(t,1,'JUAN DELA CRUZ','RELEASE');
  }, tok);
  await payTab();
  let wal = (await p.textContent('#walletCard')).replace(/\s+/g,' ');
  ok(/₱2,400\.00/.test(await p.textContent('#wlAmt')) && /inilabas na ng opisina/.test(wal) && /INILABAS NA/.test(await p.textContent('#payBody')), 'after the release the wallet shows ₱2,400.00 and the week says INILABAS NA');
  ok((await p.$$('#slipList .item')).length===1 && /tantiya pa lang/.test(await p.textContent('#slipList')), 'an older week is listed under Mga payslip');
  await p.click('#wdBtn'); await p.click('#wdAll');
  ok(await p.inputValue('#wdAmt')==='2400', '"Lahat" fills in the whole wallet');
  await p.fill('#wdAmt','1000'); await p.fill('#wdName','Juan D.'); await p.fill('#wdNum','0917 555 0001'); await p.fill('#wdNum2','09175550002'); await p.click('#wdGo'); await p.waitForTimeout(200);
  ok((await p.$$eval('.toast', ts=>ts.map(t=>t.textContent))).some(t=>/Hindi magkapareho/.test(t)) && await p.isHidden('#wdSure'), 'two different GCash numbers are caught');
  await p.fill('#wdNum2','09175550001'); await p.click('#wdGo'); await p.waitForTimeout(150);
  ok(await p.isVisible('#wdSure') && /₱1,000\.00/.test(await p.textContent('#wdSure')) && /JUAN D\. · 09175550001/.test(await p.textContent('#wdSure')) && /Oo, ipadala/.test(await p.textContent('#wdGo')), 'the first tap shows what will be sent');
  await p.waitForTimeout(2600); await p.screenshot({path:'shots/d13d-withdraw-form.png'});
  await p.click('#wdGo'); await p.waitForSelector('#wdCancel'); await p.waitForTimeout(300);
  wal = (await p.textContent('#walletCard')).replace(/\s+/g,' ');
  const wrow = await p.evaluate(()=>{ const r=__DB.getSheetByName('WITHDRAWALS').rows; return r[r.length-1]; });
  ok(/Naghihintay: ₱1,000\.00/.test(wal) && /₱1,400\.00/.test(await p.textContent('#wlAmt')) && wrow[2]==='JUAN DELA CRUZ' && wrow[4]===1000 && wrow[6]==='09175550001' && wrow[7]==='PENDING', 'the request is saved and taken off the wallet: ' + wrow[8]);
  await p.click('#wdCancel'); await p.waitForTimeout(150);
  ok(/Pindutin ulit/.test(await p.textContent('#wdCancel')), 'cancelling asks for a second tap');
  await p.click('#wdCancel'); await p.waitForSelector('#wdBtn'); await p.waitForTimeout(300);
  ok(/₱2,400\.00/.test(await p.textContent('#wlAmt')) && /Na-cancel/.test(await p.textContent('#walletCard')), 'the cancelled request goes back into the wallet');
  await p.click('#wdBtn');
  ok(await p.inputValue('#wdName')==='JUAN D.' && await p.inputValue('#wdNum')==='09175550001', 'the GCash details from last time are filled in');
  await p.fill('#wdAmt','1000'); await p.fill('#wdNum2','09175550001'); await p.click('#wdGo'); await p.click('#wdGo'); await p.waitForSelector('#wdCancel');
  await p.evaluate((t)=>{ const r=__DB.getSheetByName('WITHDRAWALS').rows; boardDecideWithdrawal(t, r[r.length-1][1], true, '7001234567890', ''); }, tok);
  await payTab();
  wal = (await p.textContent('#walletCard')).replace(/\s+/g,' ');
  ok(/₱1,400\.00/.test(await p.textContent('#wlAmt')) && /✓ Naipadala/.test(wal) && /Ref 7001234567890/.test(wal) && /Naipadala na sa GCash ?₱1,000\.00/.test((await p.textContent('#payBody')).replace(/\s+/g,' ')), 'after the office sends it: ₱1,400.00 left, with the reference number');
  await p.waitForTimeout(2600); await p.locator('#walletCard').scrollIntoViewIfNeeded(); await p.screenshot({path:'shots/d13c-wallet.png', fullPage:true});
  await p.click('#payBody [data-slip="'+(await p.evaluate(()=>fmt_(payPeriod_(new Date(Date.now()-7*86400000)).from,'yyyy-MM-dd')))+'"]'); await p.waitForSelector('#slipBox .pslip');
  const relTxt = (await p.textContent('#slipBox .pslip')).replace(/\s+/g,' ');
  ok(/RELEASED BY PAYROLL/.test(relTxt) && /SENT BY GCASH \(WITHDRAWALS\) ?₱1,000\.00/.test(relTxt) && /STILL TO RECEIVE ?₱1,400\.00/.test(relTxt), 'the released payslip shows what was sent and what is still to receive');
  await p.click('#slipNo');

  // ---- Proof of Return: the papers of finished trips are handed back, the receiver signs on the phone, the phone makes one PDF
  await p.evaluate(()=>{ POR_START = fmt_(new Date(Date.now()+86400000),'yyyy-MM-dd'); });      // a start day that has not come yet
  await p.click('.tabs button[data-go="trips"]'); await p.waitForSelector('#porCard:not([hidden])'); await p.waitForTimeout(500);
  ok(await p.isHidden('#porBtn') && /Naibalik na ang dokumento ng lahat/.test(await p.textContent('#porHint')), 'trips finished before POR_START are not asked for');
  await p.evaluate(()=>{ POR_START=''; POR_RECEIVER_LIST=false; }); await p.evaluate(()=>loadReturns()); await p.waitForSelector('#porBtn:not([hidden])');      // (the receiver typed, as before update 74)
  const nPor = await p.evaluate(()=>POR.data.pending.length);
  ok(nPor>=4 && new RegExp('^'+nPor+' byahe ang hindi pa naibabalik').test(await p.textContent('#porHint')), 'Aking Byahe says ' + nPor + ' trips still have their papers out');
  await p.locator('#porCard').scrollIntoViewIfNeeded(); await p.screenshot({path:'shots/d21-return-card.png'});
  await p.click('#porBtn'); await p.waitForSelector('#porGo');
  const porToasts = async()=> (await p.$$eval('.toast', ts=>ts.map(t=>t.textContent))).join(' | ');
  await p.click('#porGo'); await p.waitForTimeout(150);
  ok(/Piliin ang byahe/.test(await porToasts()), 'the form asks which trip');
  await p.click('#porTrips button:has-text("TEMU1111110")'); await p.click('#porTrips button:has-text("TEMU2222220")');
  await p.click('#porDocs button >> nth=0'); await p.click('#porDocs button >> nth=1');
  await p.fill('#porNos','DR 5521 / EIR 88012');
  await p.click('#porGo'); await p.waitForTimeout(150);
  ok(/Kunan ng litrato/.test(await porToasts()), 'and for a photo of the papers');
  const drPng = Buffer.from((await p.evaluate(()=>{ const c=document.createElement('canvas'); c.width=900; c.height=1200; const g=c.getContext('2d');
    g.fillStyle='#8a8f98'; g.fillRect(0,0,900,1200); g.save(); g.translate(450,600); g.rotate(-0.035); g.fillStyle='#fbfaf5'; g.fillRect(-380,-530,760,1060);
    g.fillStyle='#111'; g.font='bold 44px Arial'; g.fillText('DELIVERY RECEIPT',-330,-440); g.font='24px Arial'; g.fillText('No. 5521',180,-440);
    g.fillText('Delivered to: ABC WAREHOUSE',-330,-370); g.fillText('Container: TEMU1111110 · 40\'',-330,-325); g.fillText('Seal intact · 1 x 40 HC',-330,-280);
    g.strokeStyle='#999'; for(let i=0;i<9;i++){ g.beginPath(); g.moveTo(-330,-200+i*60); g.lineTo(330,-200+i*60); g.stroke(); }
    g.fillText('Received in good order by:',-330,400); g.strokeStyle='#1e3a8a'; g.lineWidth=4; g.beginPath(); g.moveTo(-40,430); g.bezierCurveTo(20,340,60,480,120,400); g.bezierCurveTo(160,350,200,470,280,390); g.stroke();
    g.restore(); return c.toDataURL('image/png'); })).split(',')[1], 'base64');
  { const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#porPh .addphoto')]); await fc.setFiles({ name:'dr-signed.png', mimeType:'image/png', buffer: drPng }); await PPU(p); }
  await p.waitForSelector('#porPh .thumb');
  await p.fill('#porRecv','Liza Ramos'); await p.fill('#porPos','Admin staff');
  await p.locator('#porTrips').scrollIntoViewIfNeeded(); await p.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{});
  await p.screenshot({path:'shots/d21b-return-form.png'});
  await p.click('#porGo'); await p.waitForTimeout(150);
  ok(/Kailangan ng pirma/.test(await porToasts()), 'and for the signature of the one who received them');
  await p.locator('#porSig').scrollIntoViewIfNeeded(); await p.waitForTimeout(200);
  const sign = async () => { const r = await p.locator('#porSig').boundingBox(); const x0=r.x+40, y0=r.y+r.height*0.62;
    await p.mouse.move(x0,y0); await p.mouse.down();
    for(let i=1;i<=60;i++) await p.mouse.move(x0+i*4.2, y0-Math.sin(i/4.5)*(34-i*0.3)-i*0.25, {steps:2});
    await p.mouse.up(); await p.mouse.move(x0+70,y0+30); await p.mouse.down(); await p.mouse.move(x0+250,y0+22,{steps:8}); await p.mouse.up(); };
  await sign();
  ok(await p.isHidden('#porSigHint') && await p.$eval('#porSig', c=>{ const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for(let i=0;i<d.length;i+=4) if(d[i]<120) n++; return n; })>400, 'the receiver signs with a finger on the pad');
  await p.click('#porSigClear');
  ok(await p.isVisible('#porSigHint') && await p.$eval('#porSig', c=>{ const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data; for(let i=0;i<d.length;i+=4) if(d[i]<250) return false; return true; }), '"Burahin ang pirma" clears it');
  await sign();
  await p.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{});
  await p.screenshot({path:'shots/d21c-return-signature.png'});
  await p.click('#porGo'); await p.waitForSelector('#porList .item', {timeout:15000}); await p.waitForTimeout(300);
  const prow = await p.evaluate(()=>{ const r=__DB.getSheetByName('PROOF OF RETURN').rows; return r[r.length-1].map(x=>x instanceof Date?'DATE':x); });
  ok(prow[3]==='JUAN DELA CRUZ' && prow[5]==='NAA 1234' && prow[6].split(', ').sort().join()==='T-OLD-TEMU1111110,T-OLD-TEMU2222220' && prow[7].split(', ').sort().join()==='TEMU1111110,TEMU2222220' && prow[8]==='Pirmadong DR / delivery receipt, EIR' && prow[9]==='DR 5521 / EIR 88012' &&
     prow[10]==='LIZA RAMOS' && prow[11]==='Admin staff' && prow[14]===1 && prow[15]===14.59 && /^https:\/\/drive\.google\.com/.test(prow[13]), 'saved in the PROOF OF RETURN tab: ' + prow[1] + ' · ' + prow[7]);
  await p.evaluate(()=>{ POR_RECEIVER_LIST=true; });
  const up = await p.evaluate(()=>{ const k=Object.keys(__blobs).filter(k=>/^RETURN_/.test(__blobs[k].name)).pop(), b=__blobs[k]; return { name:b.name, b64: Utilities.base64Encode(b.data) }; });
  fsx.mkdirSync('out', {recursive:true}); fsx.writeFileSync('out/proof-of-return.pdf', Buffer.from(up.b64,'base64'));
  const pdfBytes = fsx.readFileSync('out/proof-of-return.pdf'), pdfHead = pdfBytes.slice(0,8).toString('latin1'), pdfAll = pdfBytes.toString('latin1');
  ok(/^RETURN_\d{4}-\d\d-\d\d_NAA_1234_POR-.*\.pdf$/.test(up.name) && /^%PDF-1\.4/.test(pdfHead) && /\/Count 2 /.test(pdfAll) && (pdfAll.match(/\/Filter \/DCTDecode/g)||[]).length===2 && /%%EOF\s*$/.test(pdfAll) && pdfBytes.length>40000 && pdfBytes.length<3000000,
     'the phone made a 2-page PDF (details with the signature, then the photo) and uploaded it: ' + up.name + ', ' + Math.round(pdfBytes.length/1024) + ' KB');
  { let info=''; try { info = require('child_process').execFileSync('pdfinfo', ['out/proof-of-return.pdf'], {encoding:'utf8'}); } catch(e) { info = e.code==='ENOENT' ? 'SKIP' : 'BAD ' + String(e.stderr||e.message); }
    if (info==='SKIP') console.log('  (pdfinfo is not installed here: the PDF was not opened by a PDF reader)');
    else ok(/Pages:\s+2/.test(info) && /Page size:\s+595\.28 x 841\.89 pts \(A4\)/.test(info) && !/BAD/.test(info), 'a PDF reader opens it: 2 pages, A4'); }
  const porTxt = (await p.textContent('#porList')).replace(/\s+/g,' ');
  ok(/NAIBALIK/.test(porTxt) && /2 byahe/.test(porTxt) && /TEMU1111110/.test(porTxt) && /TEMU2222220/.test(porTxt) && /Tinanggap ni LIZA RAMOS \(Admin staff\)/.test(porTxt) && new RegExp('^'+(nPor-2)+' byahe').test(await p.textContent('#porHint')),
     'the hand-over is listed and ' + (nPor-2) + ' trips are still waiting');
  { const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#porList [data-por]')]);
    ok(/^Proof_of_Return_NAA_1234_POR-.*\.pdf$/.test(dl.suggestedFilename()) && fsx.readFileSync(await dl.path()).equals(pdfBytes), 'the driver can download the same PDF again: ' + dl.suggestedFilename()); }
  await p.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{});
  await p.locator('#porCard').scrollIntoViewIfNeeded(); await p.screenshot({path:'shots/d21d-return-done.png'});
  // pay on hold until the papers are back (POR_PAY_HOLD, off as delivered)
  await p.evaluate(()=>{ POR_PAY_HOLD=true; }); await payTab();
  const holdTxt = (await p.textContent('#payBody')).replace(/\s+/g,' ');
  ok(/⏸ \d+ move ang on hold \(₱[\d,.]+\) dahil wala pang Proof of Return/.test(holdTxt), 'with POR_PAY_HOLD on, Sahod says which moves wait for their papers');
  await p.click('.tabs button[data-go="trips"]'); await p.waitForTimeout(500);
  ok(/Naka-hold ang sahod ng mga ito/.test(await p.textContent('#porHint')), 'and Aking Byahe says the pay is on hold');
  await p.evaluate(()=>{ POR_PAY_HOLD=false; });

  // ---- No guide inside the app; a Gabay link shows only when the office sets GUIDE_URL
  await p.click('.tabs button[data-go="status"]');
  ok(!(await p.isVisible('#guideBtn')) && !(await p.$('.guide details')), 'there is no Gabay button in the app when no guide link is set');
  ok(!(await p.$('#installBanner .ib')) && !(await p.$('#iabBanner .ib')), 'on a computer browser there is no install or Chrome banner');

  // ---- Map link beside the pickup and the drop
  await p.evaluate(()=>refreshStatus()); await p.waitForFunction(()=>document.querySelectorAll('#curTrip .maplink').length>=2, null, {timeout:5000});
  const pickup = await p.evaluate(()=>app.st.pickup);
  const maps1 = await p.$$eval('#curTrip .maplink', xs=>xs.map(x=>x.href));
  ok(maps1.length>=2 && maps1[0]==='https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(pickup + ', Philippines'), 'each place on the status card has a map link: ' + maps1[0].slice(0,90));
  await p.evaluate((n)=>{ setupPortal(); __DB.getSheetByName('DESTINATIONS').rows.push([n.toLowerCase(),'https://maps.app.goo.gl/abc123','']); refreshMasterData(); }, pickup);
  await p.evaluate(async ()=>{ app.init = await call('getInitialAppData', app.token); renderStatus(); });
  ok((await p.$eval('#curTrip .maplink', x=>x.href))==='https://maps.app.goo.gl/abc123', 'a place listed in the DESTINATIONS tab opens the office\'s own map link');
  await p.screenshot({path:'shots/d18-map-link.png'});

  // ---- Update 98: the map of a place inside the app, as in DSBER (Google embed, live navigation, Google Maps directions)
  { let embedAsked='', routeAsked='';
    await p.route(/maps\.google\.com\/maps\?/, r => { embedAsked=r.request().url(); return r.fulfill({ contentType:'text/html', body:'<html><body style="margin:0;font:15px sans-serif;background:#e8f0e3;display:grid;place-items:center;height:100vh">Google map (stand-in for the embed)</body></html>' }); });
    await p.route(/router\.project-osrm\.org/, r => { routeAsked=r.request().url(); return r.fulfill({ contentType:'application/json', body: JSON.stringify({ code:'Ok', routes:[{ distance:2600, duration:420,
      geometry:{ type:'LineString', coordinates:[[120.97,14.59],[120.968,14.595],[120.963,14.598],[120.96,14.604],[120.958,14.6085]] },
      legs:[{ steps:[ { name:'Recto Avenue', maneuver:{ type:'depart', location:[120.97,14.59] } }, { name:'Mel Lopez Boulevard', maneuver:{ type:'turn', modifier:'left', location:[120.968,14.595] } },
                      { name:'Road 10', maneuver:{ type:'turn', modifier:'right', location:[120.96,14.604] } }, { name:'', maneuver:{ type:'arrive', location:[120.958,14.6085] } } ] }] }] }) }); });
    await p.evaluate((n)=>{ const D=__DB.getSheetByName('DESTINATIONS'); D.rows=D.rows.filter(r=>r[0]!==n.toLowerCase()); D.rows.push([n,'https://www.google.com/maps/place/MICT/@14.6085,120.958,16z','Gate 1']); refreshMasterData(); CacheService.getScriptCache().remove(driverMapKey_(n)); DMAP={}; }, pickup);      // as clearDriverMapCache does
    await p.evaluate(async ()=>{ app.init = await call('getInitialAppData', app.token); app.init.autoArrive.on=false; app.init.autoNav.on=false; renderStatus(); });      // the arrival by itself is checked in its own page at the end
    ok(await p.evaluate(()=>app.init.driverMap===true), 'update 98: the app is told the map is on');
    await p.click('#curTrip .maplink');
    await p.waitForSelector('#dmFrame iframe', { timeout:5000 }); await p.waitForTimeout(500);
    ok(/maps\.google\.com\/maps\?q=14\.6085%2C120\.958&z=16&hl=fil&output=embed/.test(embedAsked), 'a tap on "🗺 Mapa" opens the place on Google\'s map inside the app (the free embed, no key): ' + embedAsked.slice(0,80));
    ok((await p.textContent('.dmap-dest b'))===pickup && (await p.textContent('#dmNote'))==='Gate 1' && !(await p.$('#dmGo')) && !(await p.isDisabled('#dmNav')),
       'the sheet names the place with the office note, there is no Google Maps button, and "Simulan ang navigation" can be pressed');
    await p.screenshot({path:'shots/d153-place-map.png'});
    await p.click('#dmNav');
    await p.waitForSelector('#navRoot'); await p.waitForFunction(()=>NAV && NAV.route && /min/.test(document.getElementById('navLeft').textContent), null, { timeout:8000 });
    await p.waitForTimeout(600);
    const hud = await p.evaluate(()=>({ left: $('navLeft').textContent, eta: $('navEta').textContent, turn: $('ntRoad').textContent, dist: $('ntDist').textContent, spd: $('navSpd').textContent, lines: document.querySelectorAll('#navMap path.leaflet-interactive').length, truck: !!document.querySelector('#navMap .nav-truck'), gm: !!document.getElementById('navGm') }));
    ok(/^120\.97,14\.59;120\.958,14\.6085\?overview=full&geometries=geojson&steps=true$/.test(routeAsked.split('/driving/')[1] || ''), 'the road comes from the free OSRM router, from the truck\'s GPS to the place');
    ok(/min$/.test(hud.left) && /km · darating mga /.test(hud.eta) && hud.turn==='Kumaliwa sa Mel Lopez Boulevard' && /m$/.test(hud.dist) && hud.spd==='0' && hud.lines>=2 && hud.truck && !hud.gm,
       'full-screen navigation: time left, distance and arrival time, the next turn in Tagalog, the speed, the road and the truck on the map: ' + [hud.left, hud.eta, hud.dist + ' ' + hud.turn].join(' | '));
    await p.screenshot({path:'shots/d154-navigation.png'});
    await p.evaluate(()=>{ document.body.classList.add('nav-night'); }); await p.waitForTimeout(200);
    await p.screenshot({path:'shots/d155-navigation-night.png'});
    await p.evaluate(()=>{ document.body.classList.toggle('nav-night', navNight()); });
    // the truck moves close to the place: the arrival card
    await p.context().setGeolocation({ latitude:14.6080, longitude:120.9582 }); await p.waitForTimeout(300);
    await p.evaluate(()=>navFix(NAV, { lat:14.6080, lon:120.9582, acc:8, spd:4, hd:300, at:Date.now() }));
    ok(await p.isVisible('#navArrive') && (await p.textContent('#navSpd'))==='14', 'near the place the card "Nakarating na kayo!" shows (and the speed reads 14 km/h)');
    await p.screenshot({path:'shots/d156-navigation-arrived.png'});
    await p.click('#navArriveOk'); await p.waitForTimeout(300);
    ok(!(await p.$('#navRoot')) && await p.evaluate(()=>!NAV && !document.body.classList.contains('nav-on')), 'closing it brings the app back');
    await p.context().setGeolocation({ latitude:14.59, longitude:120.97 });
    // the Mapa tab lists the places of the trip
    await p.click('.tabs button[data-go="map"]'); await p.waitForTimeout(600);
    ok(await p.isVisible('#dmapTripCard') && (await p.$$('#dmapTrip button')).length>=2, 'the Mapa tab lists the places of the trip under "Pupuntahan"');
    await p.screenshot({path:'shots/d157-map-tab-places.png'});
    await p.click('.tabs button[data-go="status"]');
    // switched off: the link opens the Google Maps search as before
    await p.evaluate(()=>{ app.init.driverMap=false; renderStatus(); });
    const popup = p.context().waitForEvent('page', { timeout:3000 }).catch(()=>null);
    await p.click('#curTrip .maplink');
    const pg = await popup; ok(!!pg && !(await p.$('#dmFrame')), 'DRIVER_MAP = false: the link opens the map link in a new tab, no sheet'); if (pg) await pg.close();
    await p.evaluate(()=>{ app.init.driverMap=true; });
    await p.unroute(/maps\.google\.com\/maps\?/); await p.unroute(/router\.project-osrm\.org/);
  }

  // ---- Log out, log in with the new password; old one refused
  console.log('ERRORS', errs);
  ok(!errs.length, 'no page errors');
  // ---- Opened inside Viber on an Android phone: the log-in page says to open it in Chrome
  const phone = async (ua) => {
    const c2 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', userAgent: ua });
    const q = await c2.newPage();
    await q.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await q.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await q.goto('file://' + path.resolve('test.html')); await q.waitForSelector('#loginView:not([hidden])');
    return [c2, q];
  };
  {
    const [c2, q] = await phone('Mozilla/5.0 (Linux; Android 13; SM-A135F Build/TP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 Viber/21.5.0.3');
    await q.waitForSelector('#iabLogin .ib', {timeout:5000});
    const href = await q.$eval('#iabLogin a.btn', a=>a.getAttribute('href'));
    ok(/Viber/.test(await q.textContent('#iabLogin')) && /^intent:\/\/script\.google\.com\/macros\/s\/TEST\/exec#Intent;scheme=https;S\.browser_fallback_url=https%3A%2F%2Fscript\.google\.com/.test(href) && (await q.$eval('#iabLogin a.btn', a=>a.target))==='_top',
       'inside Viber the log-in page offers "Buksan sa Chrome": ' + href.slice(0,60));
    await q.screenshot({path:'shots/d19-open-in-chrome.png'});
    await q.click('#iabLogin [data-ib="how"]'); await q.waitForSelector('#insClose');
    ok(/Open in Chrome/.test(await q.textContent('.sheet')), '"Paano?" explains the steps');
    await q.click('#insClose');
    await q.click('#iabLogin [data-ib="later"]');
    ok(!(await q.$('#iabLogin .ib')), 'the banner can be put away');
    await c2.close();
  }
  {
    const [c2, q] = await phone('Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36');
    await q.evaluate(()=>localStorage.setItem('2c_prof_snooze', String(Date.now())));
    // a new browser context starts from a fresh test database, so this is a first log-in with the starting password
    await q.fill('#liId','2c-0001'); await q.fill('#liPw','000000'); await q.click('#liBtn'); await q.waitForSelector('#appView:not([hidden])');
    await q.waitForSelector('#pwNew'); await q.fill('#pwNew','secret1'); await q.fill('#pwNew2','secret1'); await q.click('#pwGo'); await q.waitForTimeout(400);
    await q.waitForSelector('#installBanner .ib', {timeout:5000});
    ok(!(await q.$('#iabBanner .ib')) && /I-install ang 2C Driver Portal/.test(await q.textContent('#installBanner')), 'in Chrome on a phone the Status page offers to install the app');
    await q.screenshot({path:'shots/d20-install-banner.png'});
    await q.click('#installGo'); await q.waitForSelector('#insDone');
    ok(/Add to Home screen/.test(await q.textContent('.sheet')), 'with the steps for Chrome');
    await q.click('#insDone'); await q.waitForTimeout(300);
    ok(!(await q.$('#installBanner .ib')) && (await q.evaluate(()=>localStorage.getItem('2c_install')))==='done', '"Na-install ko na" removes the banner for good');
    await c2.close();
  }
  // ---- Truck assignment: a Hustling tractor is offered its three movements, and the return depot is a dropdown
  { const c3 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c3.addInitScript(()=>{ window.__driverStarts = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });
    const h = await c3.newPage(), herrs=[];
    h.on('pageerror', e=>herrs.push('PAGEERR '+e.message)); h.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource/.test(m.text())) herrs.push(m.text()); });
    await h.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await h.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await h.goto('file://' + path.resolve('test.html'));
    await h.waitForSelector('#loginView:not([hidden])');
    await h.fill('#liId','2c-0002'); await h.fill('#liPw','000000'); await h.click('#liBtn');
    await h.waitForSelector('#appView:not([hidden])');
    await h.waitForSelector('#pwNew'); await h.fill('#pwNew','secret2'); await h.fill('#pwNew2','secret2'); await h.click('#pwGo');
    await h.waitForFunction(()=>app.st && app.st.work==='BYAHERO');
    const hPlate = async()=> (await h.textContent('#hPlate')).trim();
    const hb = async()=> h.$$eval('#nextBtns button', bs=>bs.map(x=>x.textContent.trim()));
    const hs = async()=> (await h.textContent('#curStatus')).trim()+' / '+(await h.textContent('#curCargo')).trim();
    const types = async()=> (await h.$$eval('#ntTypes button', bs=>bs.map(x=>x.textContent.trim()))).join(' | ');
    const server = (steps)=> h.evaluate(async (list)=>{ for (const [s,x] of list) await call('recordStatus', Object.assign({token:app.token,plate:app.plate,status:s,qid:'h'+Math.random()},s==='Container Out'?{containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{},x)); await refreshStatus(); }, steps);
    ok(/NBB 5678/.test(await hPlate()) && /Byahero/.test(await hPlate()) && /Papunta sa pickup \(bagong byahe\)/.test((await hb())[0]), 'a tractor nobody has marked is Byahero: ' + await hPlate());
    // the office marks the tractor Hustling and lists two depots while the app is open
    await h.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token; boardTruckWorkSet(t,'NBB 5678','HUSTLING'); boardDepotSave(t,{name:'PRLI Manila Depot'}); boardDepotSave(t,{name:'Golden Depot Valenzuela'}); app.initAt=Date.now()-11*60000; });
    await h.evaluate(()=>refreshStatus());
    await h.waitForFunction(()=>app.st && app.st.work==='HUSTLING' && app.init.returnDepots && app.init.returnDepots.length===2, null, {timeout:5000});
    ok(/Hustling/.test(await hPlate()) && (await hb())[0]==='🚛 Bagong byahe (Hustling)', 'when the office sets it to Hustling the open app follows: ' + await hPlate() + ' · ' + (await hb())[0]);
    await h.click('#nextBtns button:has-text("Bagong byahe")');
    ok((await types())==='Tala → Port (Empty) | Port → Tala (Loaded) | Tala → Designated Return Depot' && (await h.textContent('#ntWork'))==='Hustling', 'the new trip sheet offers the three Hustling movements: ' + await types());
    // movement 1: Tala → Port (Empty): an empty container goes from the Tala yard back to the port
    await h.click('#ntTypes button[data-t="TALA_PORT"]');
    ok(await h.$eval('#ntPickup', e=>e.readOnly && /TALA/.test(e.value)) && (await h.textContent('#ntDropLbl'))==='Saang port ibabalik ang empty' && await h.isVisible('#ntHint') && /Empty container ang dala mula sa Tala/.test(await h.textContent('#ntHint')) && !(await h.isVisible('#ntDrop2')) && !(await h.isVisible('#ntDepot')),
       'Tala → Port (Empty): the pickup is the Tala yard, it asks for the port the empty goes back to, and says the container number is typed at the yard out');
    await h.click('#ntGo'); await h.waitForTimeout(250);
    ok(await h.isVisible('#ntGo'), 'it does not start without the port');
    await h.fill('#ntDrop','MICT');
    await h.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{}); await h.screenshot({path:'shots/d21-hustling-newtrip.png'});
    await h.click('#ntGo'); await h.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && app.st.tripType==='TALA_PORT' && !app.st.queued);
    ok((await hs())==='On The Way Pickup / BARE' && /Nasa pickup na \(TALA/.test((await hb())[0]) && (await h.$$eval('#curSteps i', xs=>xs.length))===6 && /Tala → Port \(Empty\)/.test(await h.textContent('#curTrip')),
       'it starts like any trip, on the way to the pickup at the Tala yard, with its six steps: ' + await hs());
    const tapH = async (label)=>{ await h.click('#nextBtns button:has-text("'+label+'")'); await h.waitForSelector('#cfGo'); await h.click('#cfGo'); };
    await tapH('Nasa pickup na'); await h.waitForFunction(()=>app.st.status==='At Pickup' && !app.st.queued);
    ok(/Yard out sa Tala/.test((await hb())[0]), 'at the Tala yard the next tap is the yard out: ' + (await hb())[0]);
    await h.click('#nextBtns button:has-text("Yard out sa Tala")'); await h.waitForSelector('#coGo');
    ok(/Seal no\. \(wala kung empty\)/.test(await h.textContent('.sheet')) && (await h.inputValue('#coNo'))==='', 'the yard out asks for the number of the empty container, and says no seal is needed');
    await h.click('#coGo'); await h.waitForTimeout(250);
    ok(await h.isVisible('#coGo') && await toastSays(h, /Kunan muna ang litrato ng container/), 'the yard out of an empty is not saved without the photo of the container either');
    await h.evaluate(()=>{ window.__ocrText='TARE 2,200 KG'; });      // on this phone the reader finds no number in the photo: the driver types it
    await shootIn(h);
    await h.click('#coGo'); await h.waitForTimeout(250);
    ok(await h.isVisible('#coGo') && await toastSays(h, /Ilagay ang container no/), 'it is not saved without the container number');
    await h.fill('#coNo','EMCU5002106'); await h.click('#coSize button[data-v="40"]'); await h.click('#coGo');
    await h.waitForFunction(()=>app.st.status==='Container Out' && !app.st.queued);
    ok((await hs())==='Container Out / EMPTY' && (await hb())[0]==='🚛 Papunta sa Port (dala ang empty)', 'gated out of Tala, the tractor carries an empty: ' + await hs() + ' · ' + (await hb())[0]);
    await tapH('Papunta sa Port'); await h.waitForFunction(()=>app.st.status==='On The Way Drop' && !app.st.queued);
    ok((await hs())==='On The Way Drop / EMPTY' && (await hb())[0]==='📍 Nasa Port na', 'on the way to the port the next tap is the arrival: ' + (await hb())[0]);
    await h.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{}); await h.screenshot({path:'shots/d22-hustling-empty-run.png'});
    await tapH('Nasa Port na'); await h.waitForFunction(()=>app.st.status==='At Drop' && !app.st.queued);
    ok((await hb())[0]==='🏁 Naibalik ang empty sa Port', 'at the port the last tap returns the empty: ' + (await hb())[0]);
    await h.click('#nextBtns button:has-text("Naibalik ang empty sa Port")'); await h.waitForSelector('#drGo');
    ok(!!(await h.$('#drAdd')) && /EMCU5002106 · MICT/.test(await h.textContent('.sheet')), 'returning it asks for the photo of the EIR, like any container');
    await h.click('#drGo'); await h.waitForFunction(()=>app.st.status==='Container Dropped' && !app.st.queued);
    const run1 = await h.evaluate(()=>app.st.tripId);
    ok((await h.evaluate(async()=> (await call('getMyPendingReports', app.token)).map(t=>t.containerNo).join()))==='EMCU5002106' && (await h.evaluate(()=>__DB.getSheetByName('DRIVER STATUS').rows.slice(-6).map(r=>r[3]).join(' > ')))==='On The Way Pickup > At Pickup > Container Out > On The Way Drop > At Drop > Container Dropped',
       'six taps end it, and a trip report is asked for');
    // movement 2: Port → Tala (Loaded), from the port the tractor is at
    await h.click('#nextBtns button:has-text("Bagong byahe")');
    await h.click('#ntTypes button[data-t="PORT_TALA"]');
    ok((await h.inputValue('#ntPickup'))==='MICT' && !(await h.isVisible('#ntDrop')), 'Port → Tala (Loaded) offers the port the empty was returned to as the pickup');
    await h.click('#ntGo'); await h.waitForFunction(()=>app.st.status==='At Pickup');
    ok((await hs())==='At Pickup / BARE' && /Port → Tala \(Loaded\)/.test(await h.textContent('#curTrip')) && /Gate out/.test((await hb())[0]), 'it starts at the pickup, ready for gate out: ' + (await hb())[0]);
    ok((await h.evaluate(()=>{ const r=__DB.getSheetByName('DRIVER STATUS').rows, i=r[0].indexOf('SAME TRIP AS'); return r[0][i]+' = '+r[r.length-1][i]; }))==='SAME TRIP AS = '+run1, 'and it is saved as the second leg of the same trip as the return');
    await server([['Container Out',{containerNo:'HUSU7601123',size:'40',shippingLine:'MAERSK'}],['On The Way Drop',{}],['At Drop',{}],['Container Dropped',{}]]);
    await h.waitForFunction(()=>app.st.status==='Container Dropped' && app.st.tripType==='PORT_TALA');
    // Sahod: with the movements of the Hustling Program on the Rates screen, the return pays 1,000 and the pickup right after it 500
    await h.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token; boardHustlingMovesAdd(t); });
    await h.click('.tabs button[data-go="pay"]'); await h.waitForFunction(()=>/same trip as the return/.test(document.getElementById('payBody').textContent), null, {timeout:6000});
    const hPay = (await h.textContent('#payBody')).replace(/\s+/g,' ');
    ok(/Sahod sa moves ?₱1,500\.00/.test(hPay) && /EMCU5002106 · 40' ?₱1,000\.00/.test(hPay) && /HUSU7601123 · 40' ?₱500\.00/.test(hPay) && /Port → Tala \(Loaded\) · same trip as the return/.test(hPay),
       'Sahod shows the return at ₱1,000 and the pickup right after it at ₱500: ₱1,500 for the trip');
    await h.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{}); await h.screenshot({path:'shots/d26-hustling-pay.png'});
    await h.click('.tabs button[data-go="status"]'); await h.waitForSelector('#nextBtns button:has-text("Bagong byahe")');
    // movement 3: Tala → Designated Return Depot
    await h.click('#nextBtns button:has-text("Bagong byahe")');
    await h.click('#ntTypes button[data-t="EMPTY_RETURN"]');
    const opts = (await h.$$eval('#ntDepot option', os=>os.map(o=>o.textContent))).join(' | ');
    ok(await h.isVisible('#ntDepot') && !(await h.isVisible('#ntDrop')) && opts==='Pumili ng depot… | PRLI MANILA DEPOT | GOLDEN DEPOT VALENZUELA' && (await h.textContent('#ntDropLbl'))==='Designated return depot' && await h.$eval('#ntPickup', e=>e.readOnly && /TALA/.test(e.value)),
       'Tala → Designated Return Depot: the depot is a dropdown of the office\'s list: ' + opts);
    await h.click('#ntGo'); await h.waitForTimeout(250);
    ok(await h.isVisible('#ntGo'), 'it does not start until a depot is chosen');
    await h.selectOption('#ntDepot','GOLDEN DEPOT VALENZUELA');
    await h.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{}); await h.screenshot({path:'shots/d23-hustling-return-depot.png'});
    await h.click('#ntGo'); await h.waitForFunction(()=>app.st.status==='On The Way Pickup' && app.st.tripType==='EMPTY_RETURN');
    ok(/Tala → Designated Return Depot/.test(await h.textContent('#curTrip')) && /GOLDEN DEPOT VALENZUELA/.test(await h.textContent('#curTrip')), 'the status card names the movement and the depot');
    // 2×20: at the yard out the driver says two 20-footers go in this trip, and types both numbers
    await server([['At Pickup',{}]]);
    await h.waitForFunction(()=>app.st.status==='At Pickup' && !app.st.queued);
    await h.click('#nextBtns button:has-text("Yard out sa Tala")'); await h.waitForSelector('#coGo');
    await shootIn(h);
    const sizes = (await h.$$eval('#coSize button', bs=>bs.map(x=>x.textContent.trim()))).join(' | ');
    ok(sizes==="20' | 40' | 45' | 2×20" && await h.isHidden('#coTwo'), 'on a Hustling return from Tala the yard out offers 2×20 as a size: ' + sizes);
    await h.fill('#coNo','TGHU3004500'); await h.click('#coSize button[data-v="2x20"]');
    ok(await h.isVisible('#coNo2') && /Pangalawang container no\. \(2×20\)/.test(await h.textContent('#coTwo')), 'choosing 2×20 asks for the second container number');
    await h.click('#coGo'); await h.waitForFunction(()=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>/Ilagay ang pangalawang container no/.test(t.textContent)));
    await h.fill('#coNo2','TGHU3004500'); await h.click('#coGo');
    await h.waitForFunction(()=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>/magkaiba dapat ang dalawang container number/.test(t.textContent)));
    ok(await h.isVisible('#coGo'), 'it is not saved without the second number, or with the same number twice');
    await h.fill('#coNo2','tghu 300451-6'); await h.locator('#coNo2').blur();
    ok(/Tama ang format/.test(await h.textContent('#coWarn2')), 'the second number is checked like the first');
    await h.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{}); await h.locator('#coNo2').scrollIntoViewIfNeeded({timeout:3000}).catch(()=>{}); await h.screenshot({path:'shots/d27-two20-yard-out.png'});
    await h.click('#coSize button[data-v="40"]');
    ok(await h.isHidden('#coTwo'), 'another size hides the second number again');
    await h.click('#coSize button[data-v="2x20"]'); await h.click('#coGo');
    await h.waitForFunction(()=>app.st.status==='Container Out' && !app.st.queued);
    const two = await h.evaluate(()=>{ const r=__DB.getSheetByName('DRIVER STATUS').rows, c=n=>r[0].indexOf(n), last=r[r.length-1], t=__DB.getSheetByName('TALA 2C MOVEMENTS').rows.filter(x=>x[1]==='OUT').slice(-2);
      return [last[c('CONTAINER NO.')], last[c('CONTAINER NO. 2')], last[c('SIZE')], t.map(x=>x[3]).join('+')].join(' | '); });
    ok(two==='TGHU3004500 | TGHU3004516 | 20 | TGHU3004500+TGHU3004516' && /TGHU3004500 \+ TGHU3004516 · 2×20/.test(await h.textContent('#curTrip')),
       'saved, the trip carries both numbers (the second in CONTAINER NO. 2), each a 20, and each container has its OUT row at the Tala yard: ' + two);
    await server([['On The Way Drop',{}],['At Drop',{}]]);
    await h.waitForFunction(()=>app.st.status==='At Drop' && !app.st.queued);
    await h.click('#nextBtns button:has-text("naibalik ang container")'); await h.waitForSelector('#drGo');
    ok(/TGHU3004500 \+ TGHU3004516 · GOLDEN DEPOT VALENZUELA/.test(await h.textContent('.sheet')), 'the last tap names both containers');
    await h.click('#drGo');
    await h.waitForFunction(()=>app.st.status==='Container Dropped' && app.st.tripType==='EMPTY_RETURN');
    await h.click('.tabs button[data-go="pay"]'); await h.waitForFunction(()=>/2×20/.test(document.getElementById('payBody').textContent), null, {timeout:6000});
    const pay20 = (await h.textContent('#payBody')).replace(/\s+/g,' ');
    ok(/TGHU3004500 \+ TGHU3004516 · 20' ?₱1,300\.00/.test(pay20) && /Tala → Designated Return Depot · 2×20/.test(pay20) && /Sahod sa moves ?₱2,800\.00/.test(pay20),
       'Sahod pays the 2×20 return the ₱1,300 of its 2 × 20ft movement: ₱2,800 with the trip before');
    await h.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{}); await h.locator('#payBody .item:has-text("2×20")').first().scrollIntoViewIfNeeded({timeout:3000}).catch(()=>{}); await h.screenshot({path:'shots/d28-two20-pay.png'});
    await h.click('.tabs button[data-go="status"]'); await h.waitForSelector('#nextBtns button:has-text("Bagong byahe")');
    // with no signal a return starts like any trip
    await h.evaluate(()=>{ window.__offline=true; }); await c3.setOffline(true);
    await h.click('#nextBtns button:has-text("Bagong byahe")');
    await h.click('#ntTypes button[data-t="TALA_PORT"]'); await h.fill('#ntDrop','ATI South Harbor'); await h.click('#ntGo');
    await h.waitForFunction(()=>app.st && app.st.queued && app.st.status==='On The Way Pickup' && app.st.tripType==='TALA_PORT');
    ok((await hs())==='On The Way Pickup / BARE' && /Nasa pickup na \(TALA/.test((await hb())[0]) && /naka-pila/.test(await h.textContent('#curTime')), 'started with no signal, the return is queued and shows On The Way Pickup');
    await h.evaluate(()=>{ window.__offline=false; }); await c3.setOffline(false); await h.evaluate(()=>window.dispatchEvent(new Event('online')));
    await h.waitForFunction(()=>app.st && !app.st.queued && app.st.status==='On The Way Pickup' && app.st.tripId!=='pending', null, {timeout:8000});
    ok((await h.evaluate(()=>__DB.getSheetByName('DRIVER STATUS').rows.slice(-1)[0].slice(3,8).join(' | ')))==='On The Way Pickup | '+(await h.evaluate(()=>app.st.tripId))+' | TALA_PORT | '+(await h.evaluate(()=>app.init.tala))+' | ATI SOUTH HARBOR',
       'and is saved the same way once the signal is back');
    // the office puts the tractor back to Byahero: the running trip ends as it began, the next one is a Byahero trip
    await h.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token; boardTruckWorkSet(t,'NBB 5678','BYAHERO'); });
    await server([['At Pickup',{}]]);
    await h.waitForFunction(()=>app.st.status==='At Pickup' && !app.st.queued);
    // with no signal the yard out needs the photo too: it waits on the phone with the status and is sent when the signal is back
    await h.evaluate(()=>{ window.__offline=true; }); await c3.setOffline(true);
    await h.click('#nextBtns button:has-text("Yard out sa Tala")'); await h.waitForSelector('#coGo');
    await h.fill('#coNo','EMCU5002111'); await h.click('#coSize button[data-v="20"]'); await h.fill('#coLine','EVERGREEN');
    await h.click('#coGo'); await h.waitForTimeout(250);
    ok(await h.isVisible('#coGo') && await h.evaluate(()=>outbox().length)===0 && await h.evaluate(()=>app.st.status)==='At Pickup', 'with no signal too, the yard out is not saved without the photo of the container');
    await shootIn(h);
    ok(/Walang signal/.test(await h.textContent('#coRead')), 'the photo is taken with no signal: the app says it is sent along when the signal is back');
    await h.click('#coGo'); await h.waitForFunction(()=>app.st && app.st.queued && app.st.status==='Container Out');
    ok(await h.evaluate(()=>{ const q=outbox(); return q.length===1 && q[0].payload.status==='Container Out' && /^data:image\//.test((q[0].payload.containerPhoto||{}).data||''); }), 'the photo waits on the phone with the yard out');
    await h.evaluate(()=>{ window.__offline=false; }); await c3.setOffline(false); await h.evaluate(()=>window.dispatchEvent(new Event('online')));
    await h.waitForFunction(()=>app.st && !app.st.queued && app.st.status==='Container Out', null, {timeout:8000});
    ok(/^https:\/\/drive\.google\.com\//.test(await h.evaluate(()=>{ const s=__DB.getSheetByName('DRIVER STATUS'), i=s.rows[0].indexOf('CONTAINER PHOTO'), r=s.rows[s.rows.length-1]; return r[3]==='Container Out' ? r[i] : ''; })),
       'and both are saved once the signal is back: the row of the Container Out has the link of the photo');
    await server([['On The Way Drop',{}],['At Drop',{}]]);
    await h.waitForFunction(()=>app.st.status==='At Drop' && !app.st.queued);
    await h.click('#nextBtns button:has-text("Naibalik ang empty sa Port")'); await h.waitForSelector('#drGo'); await h.click('#drGo');
    await h.waitForFunction(()=>app.st.status==='Container Dropped' && app.st.work==='BYAHERO');
    await h.evaluate(()=>refreshStatus()); await h.waitForFunction(()=>/Byahero/.test(document.getElementById('hPlate').textContent));
    await h.click('#nextBtns button:has-text("Papunta sa pickup")');
    ok((await types())==='Port → Tala (storage) | Port → Warehouse (delivery) | Tala → Warehouse (delivery) | Empty return → storage / depot', 'back on Byahero the sheet offers the usual four trip types: ' + await types());
    await h.click('#ntNo');
    console.log('ERRORS (hustling)', herrs);
    ok(!herrs.length, 'no page errors in the Hustling run');
    await c3.close();
  }
  // ---- Trips are assigned by the office: as delivered the driver cannot start one, and accepts the trip the office sent
  { const c4 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c4.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });      // no __driverStarts here: the setting as delivered
    const o = await c4.newPage(), oerrs=[];
    o.on('pageerror', e=>oerrs.push('PAGEERR '+e.message)); o.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource|SERVER ERR recordStatus Ang opisina/.test(m.text())) oerrs.push(m.text()); });
    await o.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await o.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await o.goto('file://' + path.resolve('test.html'));
    await o.waitForSelector('#loginView:not([hidden])');
    await o.fill('#liId','2c-0001'); await o.fill('#liPw','000000'); await o.click('#liBtn');
    await o.waitForSelector('#appView:not([hidden])');
    await o.waitForSelector('#pwNew'); await o.fill('#pwNew','secret1'); await o.fill('#pwNew2','secret1'); await o.click('#pwGo');
    await o.waitForFunction(()=>app.st && app.st.driverStarts===false && app.init && app.init.driverStarts===false);
    const ob = async()=> o.$$eval('#nextBtns button', bs=>bs.map(x=>x.textContent.trim()));
    const quietO = ()=> o.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{});
    const starts = x=>/Papunta sa pickup|Bagong byahe/.test(x);
    ok(await o.evaluate(()=>DRIVER_STARTS_TRIPS===false) && (await ob()).length>0 && !(await ob()).some(starts) && await o.isVisible('#assignWait') && /Wala pang byahe mula sa opisina/.test(await o.textContent('#assignWait')) && await o.isHidden('#dispatchCard'),
       'as delivered the driver has no button to start a trip, and the app says none is assigned yet. Buttons: ' + (await ob()).join(' | '));
    await o.waitForTimeout(700); await quietO(); await o.screenshot({path:'shots/d24-no-trip-assigned.png'});
    await o.click('#assignCheck'); await o.waitForFunction(()=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>/Wala pang bagong byahe/.test(t.textContent)));
    ok(await o.isVisible('#assignCheck') && await o.isEnabled('#assignCheck'), '"Tingnan ulit" asks the office again and says there is still none');
    // a start that does not come from the office is refused by the server too
    const forged = await o.evaluate(async()=>{ try { await call('recordStatus', {token:app.token, plate:app.plate, status:'On The Way Pickup', tripType:'PORT_TALA', pickup:'MICT', qid:'forged1'}); return 'saved'; } catch(e) { return e.message; } });
    ok(/Ang opisina ang nag-a-assign ng byahe/.test(forged), 'the server refuses a trip the office did not assign: ' + forged);
    // the office assigns a Hustling trip to this tractor, which is assigned for Byahero
    await o.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token;
      boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'TALA_PORT', pickup:getInitialAppData().tala, drop:'MICT', containerNo:'TCLU9004113', size:'40', notes:'Ibalik ang empty sa MICT'}); });
    await o.evaluate(()=>loadInbox());
    await o.waitForSelector('#dispatchCard:not([hidden])');
    const dc = (await o.textContent('#dispatchCard')).replace(/\s+/g,' ');
    ok(/Tala → Port \(Empty\)/.test(dc) && (await o.textContent('#dispatchCard .wk-tag.HUSTLING'))==='Hustling' && /TALA CONTAINER YARD → MICT/.test(dc) && /Container: TCLU9004113 · 40'/.test(dc) && /May byahe para sa iyo/.test(await o.textContent('#assignWait')) && !(await o.$('#assignCheck')),
       'the trip the office assigned shows on the Status page, marked Hustling, with the empty container the office assigned');
    await quietO(); await o.screenshot({path:'shots/d25-trip-from-office.png'});
    ok((await o.textContent('#adEmpty'))==='Empty container (TCLU9004113) ang dala mula sa Tala. Ibabalik ito sa port.' && (await o.textContent('#adGo')).trim()==='🚛 Simulan ang byahe' && /Hindi na kailangang tanggapin/.test(await o.textContent('#assignWait')) && !(await o.$('#sheetRoot .sheet')),
       'the card of a return says which empty container goes from Tala back to the port; the driver starts it there, with nothing to accept');
    await o.click('#adGo'); await o.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && app.st.tripType==='TALA_PORT' && !app.st.queued);
    ok((await o.textContent('#curTrip')).includes('Tala → Port (Empty) · Hustling') && /Byahero/.test(await o.textContent('#hPlate')) && /Nasa pickup na \(TALA/.test((await ob())[0]) && await o.isHidden('#assignWait') && await o.isHidden('#dispatchCard'),
       'started, the status card says it is a Hustling trip (the tractor itself stays Byahero), and the next tap is the arrival at the Tala yard');
    const tapO = async (label)=>{ await o.click('#nextBtns button:has-text("'+label+'")'); await o.waitForSelector('#cfGo'); await o.click('#cfGo'); };
    await tapO('Nasa pickup na'); await o.waitForFunction(()=>app.st.status==='At Pickup' && !app.st.queued);
    await o.click('#nextBtns button:has-text("Yard out sa Tala")'); await o.waitForSelector('#coGo');
    ok((await o.inputValue('#coNo'))==='TCLU9004113' && await o.$eval('#coSize button[data-v="40"]', e=>e.classList.contains('on')) && /Galing sa dispatcher ang nakalagay/.test(await o.textContent('.sheet')), 'the yard out comes filled with the container and the size the office assigned');
    await o.click('#coGo'); await o.waitForTimeout(250);
    ok(await o.isVisible('#coGo') && await toastSays(o, /Kunan muna ang litrato ng container/), 'a container the office assigned still needs its photo at the yard out');
    await o.evaluate(()=>{ window.__ocrText='TCLU 900411 3\n45G1'; });      // update 74: the photo shows the assigned container (another number blocks the save)
    await shootIn(o);
    await o.click('#coGo'); await o.waitForFunction(()=>app.st.status==='Container Out' && !app.st.queued);
    await tapO('Papunta sa Port'); await o.waitForFunction(()=>app.st.status==='On The Way Drop' && !app.st.queued);
    await tapO('Nasa Port na'); await o.waitForFunction(()=>app.st.status==='At Drop' && !app.st.queued);
    await o.click('#nextBtns button:has-text("Naibalik ang empty sa Port")'); await o.waitForSelector('#drGo'); await o.click('#drGo'); await o.waitForFunction(()=>app.st.status==='Container Dropped' && !app.st.queued);
    ok(!(await ob()).some(starts) && (await ob()).some(x=>/Pauwi sa garahe/.test(x)) && await o.isVisible('#assignWait'), 'after the trip the driver waits for the next one from the office, and can still tap the way home: ' + (await ob()).join(' | '));
    // 2×20: the office assigns two 20-footers for one return
    await o.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token;
      boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'TALA_PORT', pickup:getInitialAppData().tala, drop:'MICT', containerNo:'EMCU5002106', containerNo2:'EMCU5002111', size:'2x20'}); });      // MICT: the delivery below then starts on the way to another port
    await o.evaluate(()=>loadInbox()); await o.waitForSelector('#dispatchCard:not([hidden])');
    ok(/Container: EMCU5002106 \+ EMCU5002111 · 2×20/.test((await o.textContent('#dispatchCard')).replace(/\s+/g,' ')), 'a 2×20 trip from the office shows both containers on the card');
    await quietO(); await o.screenshot({path:'shots/d29-two20-from-office.png'});
    ok((await o.textContent('#adEmpty'))==='2×20: dalawang empty na 20-footer (EMCU5002106 + EMCU5002111) ang dala mula sa Tala sa isang byahe.', 'the card says two 20-footers go in one trip');
    await o.click('#adGo'); await o.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && app.st.containerNo2==='EMCU5002111' && !app.st.queued);
    ok(/EMCU5002106 \+ EMCU5002111 · 2×20/.test(await o.textContent('#curTrip')), 'the status card shows both containers');
    await tapO('Nasa pickup na'); await o.waitForFunction(()=>app.st.status==='At Pickup' && !app.st.queued);
    await o.click('#nextBtns button:has-text("Yard out sa Tala")'); await o.waitForSelector('#coGo');
    ok((await o.inputValue('#coNo'))==='EMCU5002106' && (await o.inputValue('#coNo2'))==='EMCU5002111' && await o.$eval('#coSize button[data-v="2x20"]', e=>e.classList.contains('on')) && await o.isVisible('#coTwo'),
       'the yard out comes filled with both numbers and 2×20 chosen');
    await o.evaluate(()=>{ window.__ocrText='EMCU 500210 6\n22G1'; });      // update 74: the photo shows one of the two assigned containers
    await shootIn(o);
    await o.click('#coGo'); await o.waitForFunction(()=>app.st.status==='Container Out' && app.st.containerNo2==='EMCU5002111' && !app.st.queued);
    await tapO('Papunta sa Port'); await o.waitForFunction(()=>app.st.status==='On The Way Drop' && !app.st.queued);
    await tapO('Nasa Port na'); await o.waitForFunction(()=>app.st.status==='At Drop' && !app.st.queued);
    await o.click('#nextBtns button:has-text("Naibalik ang empty sa Port")'); await o.waitForSelector('#drGo'); await o.click('#drGo'); await o.waitForFunction(()=>app.st.status==='Container Dropped' && !app.st.queued);
    const rep20 = await o.evaluate(async()=> (await call('getMyPendingReports', app.token)).filter(t=>t.containerNo2).map(t=>t.containerNo+'+'+t.containerNo2).join());
    ok(rep20==='EMCU5002106+EMCU5002111' && (await o.evaluate(async()=>{ const p=await call('getMyPay', app.token); return p.thisWeek.moves.filter(m=>m.two20).map(m=>m.rate).join(); }))==='1300',
       'it ends as one trip with one trip report, and pays ₱1,300');
    // a delivery from the office with nothing chosen, started with no signal
    await o.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token; boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', tripType:'PORT_WH', pickup:'ATI South Harbor', drop:'ABC Warehouse', containerNo:'MSKU1234565', size:'40'}); });
    await o.evaluate(()=>loadInbox()); await o.waitForSelector('#dispatchCard:not([hidden])');
    ok((await o.textContent('#dispatchCard .wk-tag'))==='Byahero' && /Port → Warehouse \(delivery\)/.test(await o.textContent('#dispatchCard')), 'a dispatch with nothing chosen is a Byahero trip for this tractor');
    await o.evaluate(()=>{ window.__offline=true; }); await c4.setOffline(true);
    await o.click('#adGo');
    await o.waitForFunction(()=>app.st && app.st.queued && app.st.status==='On The Way Pickup');
    ok(/Port → Warehouse \(delivery\) · Byahero/.test(await o.textContent('#curTrip')) && /naka-pila/.test(await o.textContent('#curTime')) && !(await ob()).some(starts), 'accepted with no signal, it is queued and already shown as a Byahero trip');
    await o.evaluate(()=>{ window.__offline=false; }); await c4.setOffline(false); await o.evaluate(()=>window.dispatchEvent(new Event('online')));
    await o.waitForFunction(()=>app.st && !app.st.queued && app.st.status==='On The Way Pickup' && app.st.tripWork==='BYAHERO', null, {timeout:8000});
    ok((await o.evaluate(()=>{ const r=__DB.getSheetByName('DRIVER STATUS').rows, i=r[0].indexOf('ASSIGNMENT'); return r[0][i]+' = '+r[r.length-1][i]; }))==='ASSIGNMENT = BYAHERO', 'and it is saved with ASSIGNMENT = BYAHERO once the signal is back');
    console.log('ERRORS (office assigns)', oerrs);
    ok(!oerrs.length, 'no page errors when the office assigns the trips');
    await c4.close();
  }
  // ---- A driver who may start a trip (DRIVER_STARTS_TRIPS = true) is not offered the two deliveries nor, since December 10, Port → Tala: only the office starts those
  { const c5 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c5.addInitScript(()=>{ window.__driverStarts = 'two'; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });      // the driver starts trips, the list of office-only trip types is as delivered
    const w = await c5.newPage(), werrs=[];
    w.on('pageerror', e=>werrs.push('PAGEERR '+e.message)); w.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource|SERVER ERR recordStatus Ang opisina/.test(m.text())) werrs.push(m.text()); });
    await w.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await w.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await w.goto('file://' + path.resolve('test.html'));
    await w.waitForSelector('#loginView:not([hidden])');
    await w.fill('#liId','2c-0001'); await w.fill('#liPw','000000'); await w.click('#liBtn');
    await w.waitForSelector('#appView:not([hidden])');
    await w.waitForSelector('#pwNew'); await w.fill('#pwNew','secret1'); await w.fill('#pwNew2','secret1'); await w.click('#pwGo');
    await w.waitForFunction(()=>app.st && app.st.driverStarts===true && app.init && app.init.work);
    const wb = async()=> w.$$eval('#nextBtns button', bs=>bs.map(x=>x.textContent.trim()));
    const wTypes = async()=> (await w.$$eval('#ntTypes button', bs=>bs.map(x=>x.textContent.trim()))).join(' | ');
    ok(await w.evaluate(()=>DRIVER_STARTS_TRIPS===true && OFFICE_ONLY_TRIP_TYPES.join()==='PORT_WH,TALA_WH,PORT_TALA') && /Papunta sa pickup \(bagong byahe\)/.test((await wb())[0]), 'with the driver starting trips, the start button is there: ' + (await wb())[0]);
    await w.click('#nextBtns button:has-text("bagong byahe")'); await w.waitForSelector('#ntTypes');
    ok((await wTypes())==='Empty return → storage / depot' && (await w.textContent('#ntWork'))==='Byahero',
       '"Bagong byahe" offers the empty return only: no delivery, and no Port → Tala since December 10: ' + await wTypes());
    await w.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{});
    await w.screenshot({path:'shots/d32-new-trip-two-types.png'});
    const refused = await w.evaluate(async()=>{ const out=[]; for (const x of [{tripType:'PORT_WH',pickup:'MICT',drop:'ABC WAREHOUSE'},{tripType:'TALA_WH',pickup:getInitialAppData().tala,drop:'ABC WAREHOUSE'},{tripType:'PORT_TALA',pickup:'MICT'}]) {
      try { await call('recordStatus', Object.assign({token:app.token, plate:app.plate, status:'On The Way Pickup', qid:'forged'+x.tripType}, x)); out.push('saved'); } catch(e) { out.push(e.message); } } return out; });
    ok(/byaheng ito \(Port → Warehouse \(delivery\)\)/.test(refused[0]) && /byaheng ito \(Tala → Warehouse \(delivery\)\)/.test(refused[1]) && /byaheng ito \(Port → Tala \(storage\)\)/.test(refused[2]),
       'the server refuses a delivery, and a Port → Tala, that does not come from the office: ' + refused[0] + ' / ' + refused[2]);
    await w.click('#ntTypes button[data-t="EMPTY_RETURN"]');
    ok((await w.textContent('#ntDropLbl'))==='Saan ibabalik ang empty (storage / depot)' && !(await w.isVisible('#ntDrop2')), 'the empty return asks where the empty goes, as before');
    ok(!(await w.$('#ntTypes button[data-t="PORT_TALA"]')) && await w.evaluate(()=>app.init.tripTypes.some(t=>t.id==='PORT_TALA' && t.officeOnly===true)), 'Port → Tala (storage) is not on the list: the office assigns it');
    await w.click('#ntNo');
    // a delivery from the office still reaches the driver: the app names it on the card
    await w.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token;
      boardCreateDispatch(t,{driver:'PEDRO SANTOS', tripType:'PORT_WH', pickup:'MICT', drop:'ABC WAREHOUSE', containerNo:'MSKU1234565', size:'40'}); });
    ok(await w.evaluate(()=>{ const d=__DB.getSheetByName('DISPATCH').rows, h=d[0], r=d[d.length-1]; return r[h.indexOf('TRIP TYPE')]==='PORT_WH' && r[h.indexOf('STATUS')]==='ASSIGNED'; }), 'and the office still dispatches a delivery to a driver');
    console.log('ERRORS (two trip types)', werrs);
    ok(!werrs.length, 'no page errors with the two trip types');
    await c5.close();
  }
  // ---- The bell: one list of everything that waits for the driver, and of what the office answered
  { const c6 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c6.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });
    const n = await c6.newPage(), nerrs=[];
    n.on('pageerror', e=>nerrs.push('PAGEERR '+e.message)); n.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource/.test(m.text())) nerrs.push(m.text()); });
    await n.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await n.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await n.goto('file://' + path.resolve('test.html'));
    await n.waitForSelector('#loginView:not([hidden])');
    await n.fill('#liId','2c-0001'); await n.fill('#liPw','000000'); await n.click('#liBtn');
    await n.waitForSelector('#appView:not([hidden])');
    await n.waitForSelector('#pwNew'); await n.fill('#pwNew','secret1'); await n.fill('#pwNew2','secret1'); await n.click('#pwGo');
    await n.waitForFunction(()=>app.notifs && app.inboxSeen && app.pendingAt && !document.querySelector('#sheetRoot .sheet'));
    const items = ()=>n.evaluate(()=>ntItems().map(x=>({kind:x.kind,todo:x.todo,title:x.title,text:x.text,at:x.at,go:x.go})));
    const badge = async()=> (await n.isHidden('#bellBadge')) ? '' : (await n.textContent('#bellBadge'));
    const rowsOf = ()=>n.$$eval('#ntList .nt', bs=>bs.map(x=>x.getAttribute('data-kind')+(x.classList.contains('new')?'*':'')+': '+x.querySelector('.tt').textContent+' | '+x.querySelector('.tx').textContent));
    let it = await items();
    ok(await n.isVisible('#bellBtn') && it.length===1 && it[0].kind==='PROFILE' && it[0].todo && (await badge())==='1', 'the bell is in the header of the app; a new driver has one thing to do, the profile: ' + JSON.stringify(it.map(x=>x.title+' · '+x.text)));
    const hdr = await n.evaluate(()=>{ const r=id=>document.getElementById(id).getBoundingClientRect(); const a=r('bellBtn'), s=r('sosBtn'), t=document.querySelector('.top .brand').getBoundingClientRect(); return { bellRight:a.right, sosLeft:s.left, sosRight:s.right, w:innerWidth, sameLine:Math.abs((a.top+a.bottom)/2-(s.top+s.bottom)/2)<4, h:t.height }; });
    ok(hdr.bellRight<=hdr.sosLeft && hdr.sosRight<=hdr.w && hdr.sameLine, 'it sits beside the SOS button and both fit the width of a phone');
    // the office sends a trip, the driver finishes it without a trip report, then the office sends another one, a chat message and an answer to a cash advance
    await n.evaluate(async()=>{ const t=officeLogin('dispatch','test-pass-1').token, tok=app.token, P=app.plate;
      const d=boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'PORT_TALA', pickup:'MICT', containerNo:'MSKU1234565', size:'40', doubleWith:'NO'});
      let q=0; const go=(status,extra)=>recordStatus(Object.assign({token:tok,plate:P,status:status,qid:'nt'+(++q),lat:14.6,lon:120.97},extra||{}));
      go('On The Way Pickup',{dispatchId:d.id});
      for(let i=0;i<12;i++){ const a=getLatestStatus(tok,P).allowed; if(a.indexOf('On The Way Pickup')>-1||!a.length) break;
        go(a[0], a[0]==='Container Out'?{containerNo:'MSKU1234565',size:'40',containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{}); }
      boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'PORT_TALA', pickup:'ATI South Harbor', containerNo:'TCLU7654321', size:'20', doubleWith:'NO'});
      boardSendChat(t,'JUAN DELA CRUZ','Pakidala ang EIR mamaya.');
      const ca=requestCashAdvance({token:tok, amount:1500, reason:'Pamasahe at pagkain', qid:'ntca'});
      const id=__DB.getSheetByName('CA REQUESTS').rows.slice(-1)[0][1];
      boardDecideCA(t, id, true, 1000, 'Kunin sa cashier');
      await refreshStatus(); await loadPending(); await loadInbox(); await loadNotifs(true); });
    await n.waitForFunction(()=>ntItems().length>=5);
    it = await items();
    console.log(it.map(x=>'   '+x.kind+(x.todo?' [todo] ':' [news] ')+x.title+' | '+x.text+' | '+x.at).join('\n'));
    const kinds = it.map(x=>x.kind+(x.todo?'!':'')).join(' ');
    ok(kinds==='TRIP! REPORT! RETURN! CHAT! PROFILE! CASH' && (await badge())==='6', 'after a day of work the bell counts 6: a trip from the dispatcher, a trip report that is missing, the papers to hand in, an unread chat message, the profile, and the answer to the cash advance (' + kinds + ')');
    await n.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:9000}).catch(()=>{});
    await n.screenshot({path:'shots/d34-bell.png'});
    await n.click('#bellBtn'); await n.waitForSelector('#ntList .nt');
    await n.waitForFunction(()=>document.querySelectorAll('#ntList .nt').length===6);
    let rws = await rowsOf(), heads = await n.$$eval('#ntList .nt-h', hs=>hs.map(x=>x.textContent));
    ok(heads.join(' | ')==='Kailangan mong gawin (5) | Balita mula sa opisina' && /^TRIP: May byahe mula sa dispatcher \| Port → Tala \(Loaded\) · ATI SOUTH HARBOR → .*TCLU7654321/.test(rws[0]) && /^REPORT: Kulang na trip report \| MSKU1234565 · Port → Tala \(Loaded\) · MICT → .* · natapos /.test(rws[1]) &&
       /^RETURN: Proof of Return \| 1 byahe/.test(rws[2]) && /^CHAT: Chat \| 1 bagong mensahe\./.test(rws[3]) && /^PROFILE: Kumpletuhin ang profile/.test(rws[4]) && /^CASH\*: Naaprubahan ang cash advance \| ₱1,000 · Kunin sa cashier/.test(rws[5]),
       'the list opens with what the driver has to do first, then the news from the office; the new answer has a dot: ' + rws[5]);
    await n.screenshot({path:'shots/d35-notifications.png'});
    // a line opens the screen where it is done
    await n.click('#ntList .nt[data-kind="REPORT"]');
    await n.waitForFunction(()=>/Trip report/.test((document.querySelector('#sheetRoot .sheet h2')||{}).textContent||''));
    ok(/trip report/i.test(await n.textContent('#sheetRoot .sheet')) && /MSKU1234565/.test(await n.textContent('#sheetRoot .sheet')) && await n.evaluate(()=>app.tab==='trips'), 'pressing the missing trip report opens Aking Byahe and the report of that trip');
    await n.evaluate(()=>closeSheet());
    ok((await badge())==='5', 'once the list was opened the news no longer counts: the badge shows the 5 things to do');
    await n.click('#bellBtn'); await n.waitForSelector('#ntList .nt');
    ok(!(await rowsOf()).some(x=>/\*/.test(x)), 'and the dot is gone when the list is opened again');
    await n.click('#ntList .nt[data-kind="TRIP"]');
    await n.waitForFunction(()=>app.tab==='status' && !document.querySelector('#sheetRoot .sheet'));
    ok(/TCLU7654321/.test(await n.textContent('[data-tab="status"]')), 'pressing the trip opens Status, where the trip from the dispatcher waits');
    await n.click('#bellBtn'); await n.waitForSelector('#ntList .nt'); await n.click('#ntList .nt[data-kind="CASH"]');
    await n.waitForFunction(()=>app.tab==='pay');
    ok(await n.isVisible('[data-tab="pay"]'), 'pressing the cash advance opens Sahod');
    await n.click('#bellBtn'); await n.waitForSelector('#ntList .nt'); await n.click('#ntList .nt[data-kind="CHAT"]');
    await n.waitForFunction(()=>app.chatOpen || !!document.querySelector('#sheetRoot .sheet'));
    ok(await n.evaluate(()=>!document.getElementById('ntList')), 'pressing Chat opens the chat');
    await n.evaluate(()=>closeSheet());
    // what is done leaves the list without waiting for the server; what waits in the phone is on it
    await n.evaluate(async()=>{ const d=app.dispatch[0]; await call('recordStatus',{token:app.token,plate:app.plate,status:'On The Way Pickup',dispatchId:d.id,qid:'ntacc'}); await refreshStatus(); await loadInbox(); });
    it = await items();
    ok(!it.some(x=>x.kind==='TRIP') , 'a trip that was started leaves the list at once');
    await n.evaluate(()=>{ window.__keep=outbox(); saveOutbox([{kind:'status',payload:{},qid:'held'}]); });
    it = await items();
    ok(it[0].kind==='OUTBOX' && it[0].todo && /1 update ang naghihintay ng signal/.test(it[0].text), 'an update that waits in the phone for a signal is on the list too: ' + it[0].title);
    await n.evaluate(()=>saveOutbox(window.__keep||[]));
    await c6.setOffline(true);
    await n.click('#bellBtn'); await n.waitForSelector('#ntList .nt');
    ok(/Walang signal\. Ito ang huling nakuhang listahan\./.test(await n.textContent('#ntNote')) && (await rowsOf()).length>=3, 'without a signal the bell shows the list it had');
    await n.evaluate(()=>closeSheet()); await c6.setOffline(false);
    // switched off in Code.gs
    ok(await n.evaluate(()=>{ NOTIF_ON=false; const r=getMyNotifications(app.token,app.plate), i=getInitialAppData(); NOTIF_ON=true; return r.on===false && r.items.length===0 && i.notifications===false; }), 'NOTIF_ON = false switches the bell off');
    console.log('ERRORS (bell)', nerrs);
    ok(!nerrs.length, 'no page errors with the bell');
    await c6.close();
  }
  // ================= speed: one request at the start, the saved screen at once, the map files when the map is opened =================
  { const c7 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c7.addInitScript(()=>{
      // The test browser at times loses what a page saved last when the page is loaded again (all of it when the browser has just started).
      // A phone does not: what the page had saved is carried over in window.name and put back as it was.
      try{ const o=JSON.parse(window.name||'null'); window.name=''; if(o){ localStorage.clear(); Object.keys(o).forEach(k=>localStorage.setItem(k,o[k])); } }catch(e){}
      try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){}
      // every request of the page is written down; "getStart" can be made slow, to look at the screen while it is under way
      window.__calls=[]; let g;
      const wrap=r=>new Proxy(r,{ get(t,k){ const f=t[k];
        if(k==='withSuccessHandler'||k==='withFailureHandler') return h=>wrap(f(h));
        return function(){ const a=arguments, slow=k==='getStart'&&Number(localStorage.getItem('__slow')||0); window.__calls.push(String(k));
          if(slow) setTimeout(()=>f.apply(t,a),slow); else f.apply(t,a); }; } });
      Object.defineProperty(window,'google',{ configurable:true, get(){ return g; }, set(v){
        // the "server" of a test page is new on every load: give it back its key and the driver's own password, so that a saved log-in is still good
        try{ const k=JSON.parse(localStorage.getItem('__keep')||'null');
          if(k){ __props.SESSION_SECRET=k.secret; const s=loginUser('2c-0001','000000'); changePassword(s.token,'','secret1'); } }catch(e){ console.log('KEEP ERR',e.message); }
        v.script.run=wrap(v.script.run); g=v; } });
    });
    const z = await c7.newPage(), zerrs=[]; let mapOff=false, leafletAsked=0;
    z.on('pageerror', e=>zerrs.push('PAGEERR '+e.message)); z.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource/.test(m.text())) zerrs.push(m.text()); });
    await z.route(/unpkg\.com\/leaflet/, r => { leafletAsked++; if(mapOff) return r.abort(); const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await z.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    const calls = ()=>z.evaluate(()=>window.__calls.slice()), ready = ()=>z.waitForFunction(()=>app.notifs && app.inboxSeen && app.pendingAt);
    const again = async()=>{ await z.evaluate(()=>{ window.name=JSON.stringify(localStorage); }); await z.reload().catch(()=>{}); };      // the app is opened again
    const PARTS = ['getSession','getLatestStatus','getMyPendingReports','getInbox','getTruckBans','getMyMaintenance','getMyNotifications'];
    await z.goto('file://' + path.resolve('test.html'));
    await z.waitForSelector('#loginView:not([hidden])');
    ok(await z.evaluate(()=>!window.L && !document.querySelector('script[src*="leaflet"],link[href*="leaflet"]')) && leafletAsked===0, 'the page starts without the map files: nothing is asked of unpkg.com');
    ok(await z.evaluate(()=>{ const l=document.querySelector('link[href*="fonts.googleapis.com/css2"]'); return !!l && l.getAttribute('media')==='print' && /this\.media='all'/.test(l.getAttribute('onload')||''); }), 'the font no longer holds the page back: it is switched in when it has come');
    await z.fill('#liId','2c-0001'); await z.fill('#liPw','000000'); await z.click('#liBtn');
    await z.waitForSelector('#pwNew'); await ready();
    let cl = await calls();
    ok(cl.join()==='getAppLink,portalSignIn,getStart', 'before the log-in the page asks only for its own link, and after it the app sends ONE request for everything it shows: ' + cl.join(', '));
    await z.fill('#pwNew','secret1'); await z.fill('#pwNew2','secret1'); await z.click('#pwGo');
    await z.waitForFunction(()=>!document.querySelector('#sheetRoot .sheet'));
    ok(await z.evaluate(()=>!!app.init && Array.isArray(app.pending) && !!app.bans && Array.isArray(app.repairs) && app.notifs.on===true && !!app.st), 'and has the lists, the status, the trips without report, the inbox, the truck bans, the repairs and the bell from it');
    // a trip under way, so that the phone has a screen to keep
    await z.evaluate(async()=>{ const t=officeLogin('dispatch','test-pass-1').token;
      const d=boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'PORT_TALA', pickup:'MICT', containerNo:'MSKU1234565', size:'40', doubleWith:'NO'});
      await call('recordStatus',{token:app.token,plate:app.plate,status:'On The Way Pickup',dispatchId:d.id,qid:'sp1',lat:14.6,lon:120.97}); await refreshStatus(); });
    const shownBefore = (await z.textContent('#curStatus')).trim();
    ok(shownBefore.length>1 && shownBefore!=='…', 'the driver is on a trip: ' + shownBefore);
    // ---- the app is opened again with its saved log-in
    await z.evaluate(()=>{ localStorage.setItem('__keep', JSON.stringify({ secret: __props.SESSION_SECRET })); localStorage.setItem('__slow','1500'); });
    await again();
    await z.waitForSelector('#appView:not([hidden])');
    const early = await z.evaluate(()=>({ status: document.getElementById('curStatus').textContent.trim(), name: document.getElementById('hName').textContent.trim(), calls: window.__calls.slice(), fresh: !!app.pendingAt, login: !document.getElementById('loginView').hidden, bell: !document.getElementById('bellBtn').hidden && !document.getElementById('bellBadge').hidden ? document.getElementById('bellBadge').textContent : '' }));
    ok(early.status===shownBefore && /JUAN/.test(early.name) && !early.fresh && !early.login && early.calls.join()==='getStart', 'opened again, the app shows the screen it had saved at once, while its one request is still under way: ' + early.status + ' · ' + early.name);
    ok(early.bell==='1', 'with its bell and the number the phone kept: ' + early.bell);
    await z.screenshot({path:'shots/d36-saved-screen-at-once.png'});
    await ready();
    cl = await calls();
    ok(cl.join()==='getStart' && !cl.some(x=>PARTS.indexOf(x)>-1), 'the whole start is one request where it was eight: ' + cl.join(', '));
    const after = (await z.textContent('#curStatus')).trim();
    ok(after!==shownBefore && await z.evaluate(()=>!!app.st && !app.st.tripId && app.user && app.token===localStorage.getItem('2c_token')), 'then the screen is brought up to date with what the office has now (the test server is new, so: no trip): ' + after);
    // ---- the driver does something while the request is under way: what the request brought is then asked afresh
    await again();
    await z.waitForSelector('#appView:not([hidden])');
    await z.evaluate(()=>call('getTruckBans'));
    await ready(); await z.waitForTimeout(300);
    cl = await calls();
    ok(cl[0]==='getStart' && ['getLatestStatus','getMyPendingReports','getInbox','getMyMaintenance','getMyNotifications'].every(x=>cl.indexOf(x)>0), 'a request the driver sends meanwhile wins: the status and the lists are then asked afresh, as before (' + cl.length + ' requests)');
    // ---- the map files come when the map is opened
    ok(await z.evaluate(()=>!window.L) && leafletAsked===0, 'still no map files');
    mapOff = true;
    await z.click('.tabs button[data-go="map"]');
    await z.waitForFunction(()=>/Hindi ma-load ang mapa/.test(document.getElementById('mapMsg').textContent), null, {timeout:15000});
    ok(leafletAsked>=1 && await z.evaluate(()=>!window.L && !document.querySelector('#map.leaflet-container')), 'without a signal for the map files the screen says so, and the app goes on: ' + (await z.textContent('#mapMsg')));
    mapOff = false;
    await z.click('.tabs button[data-go="status"]'); await z.click('.tabs button[data-go="map"]');
    await z.waitForSelector('#map.leaflet-container'); await z.waitForSelector('#map .leaflet-marker-icon', {timeout:15000});
    ok(await z.evaluate(()=>!!window.L && !!map && /Huling GPS/.test(document.getElementById('mapMsg').textContent)), 'opened again with a signal, the map loads and shows the tractor: ' + (await z.textContent('#mapMsg')));
    ok(await z.evaluate(()=>{ const l=[].slice.call(document.querySelectorAll('link[href*="leaflet.css"]')).pop(), st=document.head.querySelector('style'); return !!l && !!(l.compareDocumentPosition(st) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'its style sheet is put before the styles of the app, where it stood');
    await z.screenshot({path:'shots/d37-map-on-demand.png'});
    // ---- a saved log-in that is no longer good
    await z.evaluate(()=>{ localStorage.removeItem('__keep'); localStorage.setItem('__slow','0'); });
    await again();
    await z.waitForSelector('#loginView:not([hidden])');
    ok(await z.isHidden('#appView') && await z.evaluate(()=>!localStorage.getItem('2c_token') && !app.token && !document.querySelector('#sheetRoot .sheet')) && (await calls()).join()==='getStart', 'a saved log-in that is no longer good ends at the log-in screen');
    // ---- no signal when the app is opened: the saved screen, as before
    await z.fill('#liId','2c-0001'); await z.fill('#liPw','000000'); await z.click('#liBtn');
    await z.waitForSelector('#pwNew'); await ready();
    await z.fill('#pwNew','secret1'); await z.fill('#pwNew2','secret1'); await z.click('#pwGo');
    await z.waitForFunction(()=>!document.querySelector('#sheetRoot .sheet'));
    await z.evaluate(()=>{ localStorage.setItem('__keep', JSON.stringify({ secret: __props.SESSION_SECRET })); });
    await c7.setOffline(true);
    await again();
    await z.waitForSelector('#appView:not([hidden])');
    ok((await calls()).length===0 && /JUAN/.test(await z.textContent('#hName')), 'opened without a signal the app shows what it saved and asks nothing');
    await c7.setOffline(false);
    console.log('ERRORS (speed)', zerrs);
    ok(!zerrs.length, 'no page errors with the faster start');
    await c7.close();
  }
  // ================= problem log: what goes wrong on the phone is sent to the office =================
  { const c8 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c8.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });
    const q = await c8.newPage(), qerrs=[];
    q.on('pageerror', e=>qerrs.push('PAGEERR '+e.message)); q.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource|SERVER ERR (getMyPay|getTruckBans|changePassword)/.test(m.text())) qerrs.push(m.text()); });
    await q.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await q.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await q.goto('file://' + path.resolve('test.html'));
    await q.waitForSelector('#loginView:not([hidden])');
    await q.fill('#liId','2c-0001'); await q.fill('#liPw','000000'); await q.click('#liBtn');
    await q.waitForSelector('#appView:not([hidden])');
    await q.waitForSelector('#pwNew'); await q.fill('#pwNew','secret1'); await q.fill('#pwNew2','secret1'); await q.click('#pwGo');
    await q.waitForFunction(()=>app.notifs && !document.querySelector('#sheetRoot .sheet'));
    const log = ()=>q.evaluate(()=>{ const t=__DB.getSheetByName('PROBLEM LOG'); return t?t.rows.slice(1).map(r=>({where:r[1],who:r[2],plate:r[3],kind:r[4],doing:r[5],msg:r[6],det:r[7],device:r[8],took:r[9],at:r[10] instanceof Date?r[10].getTime():0,got:r[0].getTime()})):[]; });
    const queued = ()=>q.evaluate(()=>PB.q.map(x=>x.kind+':'+x.fn));
    const sent = async()=>{ await q.evaluate(()=>pbSend()); await q.waitForFunction(()=>PB.q.length===0 && !PB.busy); };
    const ask = (fn,...a)=>q.evaluate(([fn,a])=>call.apply(null,[fn,app.token].concat(a)).then(()=>'', e=>e.message), [fn,a]);
    ok((await queued()).length===0 && (await log()).length===0, 'a start without trouble writes nothing into the problem log');
    // an error of the server that is not a message to the driver
    await q.evaluate(()=>{ window.__pay=getMyPay; window.__bans=getTruckBans; getMyPay=function(){ throw new TypeError("Cannot read properties of undefined (reading 'moves')"); }; });
    const m1 = await ask('getMyPay',0);
    ok(/Cannot read properties/.test(m1) && (await queued()).join()==='ERROR:getMyPay' && await q.evaluate(()=>/getMyPay/.test(localStorage.getItem('2c_problems')||'')), 'an error of the server that is not a message to the driver is kept on the phone, and the driver still gets the error as before');
    await sent();
    let L = await log();
    ok(L.length===1 && L[0].where==='DRIVER APP' && L[0].who==='JUAN DELA CRUZ' && L[0].plate==='NAA 1234' && L[0].kind==='ERROR' && L[0].doing==='getMyPay' && /Cannot read properties/.test(L[0].msg) && /390x844$/.test(L[0].device) && L[0].at>0 && L[0].at<=L[0].got,
       'it reaches the PROBLEM LOG tab with the driver, the tractor, what was asked, the phone and the time it happened: ' + JSON.stringify([L[0].where,L[0].who,L[0].plate,L[0].doing]));
    await ask('getMyPay',0);
    ok((await queued()).length===0, 'the same error again within ten minutes is not sent a second time');
    // an ordinary message to the driver is not a problem
    const m2 = await ask('changePassword','not-my-password','abcdef1');
    ok(m2.length>0 && !/Cannot read/.test(m2) && (await queued()).length===0, 'a message to the driver (a wrong password: "' + m2.slice(0,40) + '") is not a problem');
    // no signal is not a problem either
    await q.evaluate(()=>{ getTruckBans=function(){ throw new TypeError("x is not a function"); }; });
    await c8.setOffline(true);
    await ask('getTruckBans');
    ok((await queued()).length===0, 'whatever fails while there is no signal is not written down');
    // an error of the page itself, while there is no signal: kept and sent when the signal is back
    await q.evaluate(()=>window.dispatchEvent(new ErrorEvent('error',{ message:'Uncaught ReferenceError: drawThing is not defined', filename:'https://n-abc-script.googleusercontent.com/userCodeAppPanel', lineno:412, colno:9 })));
    ok((await queued()).join()==='PAGE:' && (await log()).length===1, 'an error of the page itself is kept on the phone while there is no signal');
    await c8.setOffline(false);
    await q.waitForFunction(()=>PB.q.length===0 && !PB.busy, null, {timeout:15000});
    L = await log();
    ok(L.length===2 && L[1].kind==='PAGE' && /drawThing is not defined/.test(L[1].msg) && /^userCodeAppPanel:412:9/.test(L[1].det) && L[1].who==='JUAN DELA CRUZ', 'and is sent by itself when the signal is back: ' + L[1].det);
    await ask('getTruckBans'); await sent();
    L = await log();
    ok(L.length===3 && L[2].doing==='getTruckBans' && /is not a function/.test(L[2].msg), 'with a signal the same failure is written down');
    // a request that takes very long
    await q.evaluate(()=>{ getMyPay=window.__pay; getTruckBans=window.__bans; PB.slow=1; });
    await ask('getTruckBans'); await q.evaluate(()=>{ PB.slow=20000; });
    ok((await queued()).join()==='SLOW:getTruckBans', 'a request that takes as long as the limit is kept as slow'); await sent();
    L = await log(); const tok8 = await q.evaluate(()=>app.token);
    ok(L.length===4 && L[3].kind==='SLOW' && /^took \d+ s$/.test(L[3].msg) && L[3].took>0, 'the slow request is in the tab with the time it took');
    ok(tok8.length>20 && L.every(x=>JSON.stringify(x).indexOf(tok8)<0), 'no line holds the session of the driver');
    console.log('ERRORS (problem log)', qerrs);
    ok(!qerrs.length, 'no page errors with the problem log');
    await c8.close();
  }
  // ================= pre-trip check: before the first trip of the day the tractor and the trailer are ticked =================
  { const open9 = async (flags, id, pw) => {
      const c = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
      await c.addInitScript((f)=>{ window.__pretrip = true; if (f) window.__driverStarts = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} }, flags);
      const g = await c.newPage(); g.errs = [];
      g.on('pageerror', e=>g.errs.push('PAGEERR '+e.message)); g.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource/.test(m.text())) g.errs.push(m.text()); });
      await g.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
      await g.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
      await g.goto('file://' + path.resolve('test.html'));
      await g.waitForSelector('#loginView:not([hidden])');
      await g.fill('#liId',id); await g.fill('#liPw','000000'); await g.click('#liBtn');
      await g.waitForSelector('#appView:not([hidden])');
      await g.waitForSelector('#pwNew'); await g.fill('#pwNew',pw); await g.fill('#pwNew2',pw); await g.click('#pwGo');
      await g.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
      return [c, g];
    };
    const PT = g=>g.evaluate(()=>{ const t=__DB.getSheetByName('PRETRIP CHECKS'); return t?t.rows.slice(1).map(r=>({driver:r[1],plate:r[2],trailer:r[3],result:r[4],faults:r[5],n:r[6],repair:r[7]})):[]; });
    const MR = g=>g.evaluate(()=>{ const t=__DB.getSheetByName('MAINTENANCE REQUESTS'); return t?t.rows.slice(1).map(r=>({id:r[1],plate:r[2],by:r[4],cat:r[5],urg:r[6],desc:r[7]})):[]; });
    const quiet = g=>g.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{});
    const row = (g,id)=>'.pt-row[data-id="'+id+'"]';
    // ---- a trip the driver starts (where the office lets drivers start trips)
    const [c9, g] = await open9(true, '2c-0001', 'secret1');
    ok(await g.evaluate(()=>PRETRIP_ON===true && app.init.pretrip.on===true && app.init.pretrip.items.length===5 && app.pretrip && app.pretrip.done===false && ptDue()===true), 'the app knows from its first request that today\'s check of this tractor is still to do');
    await g.click('#nextBtns button:has-text("Papunta sa pickup")'); await g.waitForSelector('#ntTypes button[data-t="PORT_TALA"]');
    await g.click('#ntTypes button[data-t="PORT_TALA"]'); await g.waitForSelector('#ntGo'); await g.fill('#ntPickup','MICT'); await g.fill('#ntTrailer','trl-7');
    await g.click('#ntGo'); await g.waitForSelector('#ptGo');
    const head = (await g.textContent('#sheetRoot .sheet')).replace(/\s+/g,' ');
    ok(/Pre-trip check/.test(head) && /Bago ang unang byahe ngayong araw/.test(head) && /NAA 1234/.test(head) && (await g.$$eval('.pt-row .pt-l', xs=>xs.map(x=>x.textContent.split(':')[0]).join('|')))==='Gulong|Ilaw|Preno|Twist lock, trailer at 5th wheel|Langis at tubig' &&
       await g.isDisabled('#ptGo') && await g.isHidden('#ptUnsafeRow') && await g.evaluate(()=>!app.st || app.st.status!=='On The Way Pickup'),
       'starting the first trip of the day opens the pre-trip check first: five lines, and the trip has not started yet');
    await g.click(row(g,'tires')+' .seg button[data-v="1"]');
    ok(await g.isDisabled('#ptGo') && await g.$eval(row(g,'tires')+' .seg button[data-v="1"]', e=>e.classList.contains('on')), 'it cannot be saved until every line is answered');
    await g.click('#ptAll');
    ok(await g.isEnabled('#ptGo') && (await g.$$eval('.pt-row .seg button.on', xs=>xs.length))===5 && (await g.textContent('#ptGo'))==='I-save at simulan ang byahe', '"Lahat OK" answers every line with one tap');
    await g.click(row(g,'tires')+' .seg button[data-v="0"]');
    ok(await g.isVisible(row(g,'tires')+' .pt-n') && await g.isVisible('#ptUnsafeRow') && await g.isHidden(row(g,'lights')+' .pt-n') && await g.$eval(row(g,'tires'), e=>e.classList.contains('bad')), 'a line marked "May sira" asks what is wrong, and offers "Hindi ligtas ibiyahe"');
    await g.click('#ptGo'); await g.waitForFunction(()=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>/Isulat kung ano ang sira: Gulong/.test(t.textContent)));
    ok(await g.isVisible('#ptGo') && (await PT(g)).length===0, 'without a few words on the fault it is not saved');
    await g.fill(row(g,'tires')+' .pt-n','May tama ang gulong sa kanan');
    await quiet(g); await g.screenshot({path:'shots/d38-pretrip-check.png'});
    await g.click('#ptGo');
    await g.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && !app.st.queued);
    let P = await PT(g), M = await MR(g);
    ok(P.length===1 && P[0].driver==='JUAN DELA CRUZ' && P[0].plate==='NAA 1234' && P[0].trailer==='TRL-7' && P[0].result==='FAULT' && P[0].faults==='Gulong: May tama ang gulong sa kanan' && P[0].n===5 && /^MR-/.test(P[0].repair) &&
       M.length===1 && M[0].id===P[0].repair && /Gulong/.test(M[0].cat) && /KAILANGAN AGAD/.test(M[0].urg) && M[0].desc==='Pre-trip check: Gulong: May tama ang gulong sa kanan' && M[0].plate==='NAA 1234',
       'saved with one fault: the check is in the tab PRETRIP CHECKS, the motorpool gets one repair request, and the trip starts: ' + JSON.stringify([P[0].result, M[0].desc]));
    ok(await g.evaluate(()=>ptDue()===false && app.pretrip.done===true && JSON.parse(localStorage.getItem('2c_pretrip')).plate==='NAA1234' && app.st.trailer==='TRL-7' && (app.repairs||[]).length===1), 'the check is done for today on this tractor, and the repair request is on the driver\'s list of repairs');
    console.log('ERRORS (pre-trip, driver starts)', g.errs); ok(!g.errs.length, 'no page errors with the pre-trip check');
    await c9.close();
    // ---- as delivered: a trip from the office; "not safe to drive"; no signal
    const [c10, o] = await open9(false, '2c-0003', 'secret3');
    await o.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token; boardCreateDispatch(t,{driver:'MARIO REYES', tripType:'PORT_TALA', pickup:'MICT', drop:getInitialAppData().tala, containerNo:'MSKU1234565', size:'40'}); });
    await o.evaluate(()=>loadInbox()); await o.waitForSelector('#dispatchCard:not([hidden])');
    await o.click('#adGo'); await o.waitForSelector('#ptGo');
    await o.click('#ptNo');
    ok(await o.isHidden('#sheetRoot .sheet').catch(()=>true) && await o.isVisible('#dispatchCard') && (await PT(o)).length===0 && await o.evaluate(()=>!app.st || app.st.status!=='On The Way Pickup'), '"Kanselahin" on the check leaves the trip from the office where it was, not started');
    await o.click('#adGo'); await o.waitForSelector('#ptGo');
    await o.click('#ptAll'); await o.click(row(o,'brakes')+' .seg button[data-v="0"]'); await o.fill(row(o,'brakes')+' .pt-n','Walang hangin ang preno');
    await o.check('#ptUnsafe');
    ok((await o.textContent('#ptGo'))==='I-save at ipaalam sa opisina', 'ticking "Hindi ligtas ibiyahe" changes the button: the trip will not start');
    await quiet(o); await o.screenshot({path:'shots/d39-pretrip-not-safe.png'});
    await o.click('#ptGo');
    await o.waitForFunction(()=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>/Huwag munang bumiyahe/.test(t.textContent)));
    P = await PT(o); M = await MR(o);
    ok(P.length===1 && P[0].result==='NOT SAFE' && P[0].driver==='MARIO REYES' && P[0].plate==='NCC 9012' && M.length===1 && /DOWN/.test(M[0].urg) && /Preno/.test(M[0].cat) && M[0].desc==='Pre-trip check (HINDI LIGTAS IBIYAHE): Preno: Walang hangin ang preno' &&
       await o.evaluate(()=>(!app.st || app.st.status!=='On The Way Pickup') && ptDue()===true && app.dispatch.length===1) && await o.isVisible('#dispatchCard'),
       'a tractor marked not safe does not start the trip: the office and the motorpool get a repair request marked DOWN, and the trip stays with the driver: ' + M[0].desc);
    // without signal the check and the start of the trip wait on the phone, in that order
    await quiet(o); await c10.setOffline(true);
    await o.click('#adGo'); await o.waitForSelector('#ptGo');
    ok(true, 'after "not safe" the check is asked again before the tractor goes out');
    await o.click('#ptAll'); await o.click('#ptGo');
    await o.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && app.st.queued);
    ok((await o.evaluate(()=>outbox().map(x=>x.kind).join()))==='pretrip,status' && (await PT(o)).length===1 && await o.evaluate(()=>ptDue()===false), 'without signal the check and the start of the trip are kept on the phone, the check first');
    await c10.setOffline(false);
    await o.waitForFunction(()=>outbox().length===0 && app.st && app.st.status==='On The Way Pickup' && !app.st.queued, null, {timeout:15000});
    P = await PT(o);
    ok(P.length===2 && P[1].result==='OK' && P[1].faults==='' && P[1].repair==='' && (await MR(o)).length===1 && await o.evaluate(()=>app.pretrip && app.pretrip.done===true && __DB.getSheetByName('DRIVER STATUS').rows.slice(-1)[0].join('|').indexOf('On The Way Pickup')>=0),
       'with the signal back both are sent: the second check is OK and the trip is started');
    console.log('ERRORS (pre-trip, as delivered)', o.errs); ok(!o.errs.length, 'no page errors with the pre-trip check on a trip from the office');
    await c10.close();
  }
  // ================= trailer / chassis no.: the field suggests the office's list =================
  { const c11 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c11.addInitScript(()=>{ window.__driverStarts = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });
    const g = await c11.newPage(), gerrs=[];
    g.on('pageerror', e=>gerrs.push('PAGEERR '+e.message)); g.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource/.test(m.text())) gerrs.push(m.text()); });
    await g.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await g.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await g.goto('file://' + path.resolve('test.html'));
    await g.waitForSelector('#loginView:not([hidden])');
    // before the office has a list the field is as it was
    await g.fill('#liId','2c-0001'); await g.fill('#liPw','000000'); await g.click('#liBtn');
    await g.waitForSelector('#appView:not([hidden])');
    await g.waitForSelector('#pwNew'); await g.fill('#pwNew','secret1'); await g.fill('#pwNew2','secret1'); await g.click('#pwGo');
    await g.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    await g.click('#nextBtns button:has-text("Papunta sa pickup")'); await g.waitForSelector('#ntTypes button[data-t="PORT_TALA"]'); await g.click('#ntTypes button[data-t="PORT_TALA"]'); await g.waitForSelector('#ntGo');
    ok(await g.$eval('#ntTrailer', e=>!e.getAttribute('list')) && !(await g.$('#ntTrailerHint')), 'while the office has no chassis list the field is a plain field, as before');
    await g.evaluate(()=>closeSheet());
    // the office adds its list; the app gets it with its lists
    await g.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token; boardChassisSave(t,{many:'TRL-7\nTRL-8\nCH-0010'}); app.initAt=Date.now()-11*60000; });
    await g.evaluate(()=>refreshStatus()); await g.waitForFunction(()=>app.init && app.init.chassis && app.init.chassis.length===3, null, {timeout:8000});
    await g.click('#nextBtns button:has-text("Papunta sa pickup")'); await g.waitForSelector('#ntTypes button[data-t="PORT_TALA"]'); await g.click('#ntTypes button[data-t="PORT_TALA"]'); await g.waitForSelector('#ntGo');
    ok((await g.getAttribute('#ntTrailer','list'))==='ntTrailerList' && (await g.$$eval('#ntTrailerList option', xs=>xs.map(x=>x.value).join()))==='TRL-7,TRL-8,CH-0010' && await g.isHidden('#ntTrailerHint'), 'with a list the field offers its numbers: TRL-7, TRL-8, CH-0010');
    await g.fill('#ntTrailer','xyz 99');
    ok(await g.isVisible('#ntTrailerHint') && /Wala sa listahan ng opisina/.test(await g.textContent('#ntTrailerHint')), 'a number that is not on the list gets a line that asks the driver to look again');
    await g.fill('#ntTrailer','trl 7');
    ok(await g.isHidden('#ntTrailerHint'), 'a number of the list typed in another way is accepted without the line');
    await g.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{}); await g.fill('#ntTrailer','xyz 99'); await g.screenshot({path:'shots/d40-chassis-field.png'}); await g.fill('#ntTrailer','trl 7');
    await g.fill('#ntPickup','MICT'); await g.click('#ntGo');
    await g.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && !app.st.queued);
    ok(await g.evaluate(()=>app.st.trailer==='TRL-7' && __DB.getSheetByName('DRIVER STATUS').rows.slice(-1)[0][SC['TRAILER / CHASSIS']]==='TRL-7'), 'the trip is saved with the number as the office spells it: TRL-7');
    // a number that is not on the list can still be used
    await g.evaluate(async()=>{ await call('recordStatus',{token:app.token,plate:app.plate,status:'At Pickup',qid:'c11a'}); await refreshStatus(); });
    await g.click('#nextBtns button'); await g.waitForSelector('#coTrailer');
    ok((await g.inputValue('#coTrailer'))==='TRL-7' && (await g.getAttribute('#coTrailer','list'))==='coTrailerList' && await g.isHidden('#coTrailerHint'), 'the gate out form has the same field, filled with the chassis of the trip');
    await g.evaluate(()=>closeSheet());
    const b2 = await g.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token, d=boardChassis(t); return d.list.filter(x=>x.no==='TRL-7').map(x=>[x.seen.plate,x.seen.onTrip,x.seen.place].join('|'))[0]; });
    ok(b2==='NAA 1234|true|MICT', 'and the Chassis screen of the board knows where TRL-7 is: ' + b2);
    console.log('ERRORS (chassis field)', gerrs); ok(!gerrs.length, 'no page errors with the chassis field');
    await c11.close();
  }
  // ================= the lists come after the log-in, and an SOS when the log-in ran out =================
  { const c12 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c12.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });
    const h = await c12.newPage(), herrs=[];
    h.on('pageerror', e=>herrs.push('PAGEERR '+e.message));
    await h.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await h.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await h.goto('file://' + path.resolve('test.html'));
    await h.waitForSelector('#loginView:not([hidden])'); await h.waitForTimeout(600);
    // the server starts its clock the first time anyone asks for the lists: at the log-in page nobody has
    ok(await h.evaluate(()=>PropertiesService.getScriptProperties().getProperty('LISTS_SINCE')===null && !app.init && appLink()==='https://script.google.com/macros/s/TEST/exec'), 'at the log-in page the app has asked the server for no list, only for the link of the portal');
    await h.evaluate(()=>{ LISTS_OPEN_DAYS=0;          // closed from the first minute: nothing without a log-in
      window.__asked=[]; const o=window.call; window.call=function(fn){ const a=arguments[1]; window.__asked.push(fn+(typeof a==='string'&&a.split('.').length===3?'+token':'')); return o.apply(this, arguments); }; });
    await h.fill('#liId','2c-0001'); await h.fill('#liPw','000000'); await h.click('#liBtn');
    await h.waitForSelector('#appView:not([hidden])');
    await h.waitForSelector('#pwNew'); await h.fill('#pwNew','secret1'); await h.fill('#pwNew2','secret1'); await h.click('#pwGo');
    await h.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const i1 = await h.evaluate(()=>({ plates:app.init.plates.length, cons:app.init.consignees.length, phone:typeof app.init.office.phone, asked:window.__asked.filter(x=>/getInitialAppData/.test(x)).join(), saved:!!JSON.parse(localStorage.getItem('2c_init')||'null') }));
    ok(i1.plates===3 && i1.cons>0 && i1.asked==='' && i1.saved, 'after the log-in the lists come with the one request of the start and are kept on the phone (' + i1.plates + ' plates), with the lists closed to everyone else');
    const noTok = await h.evaluate(()=>call('getInitialAppData').then(()=>'answered', e=>e.message));
    ok(/Nag-expire na ang session/.test(noTok), 'asked without a log-in, the server gives no list: ' + noTok);
    // ten minutes later the app asks for the lists again: with its log-in
    await h.evaluate(()=>{ window.__asked=[]; const t=officeLogin('dispatch','test-pass-1').token; boardChassisSave(t,{many:'TRL-7\nTRL-8'}); app.initAt=Date.now()-11*60000; });
    await h.evaluate(()=>refreshStatus()); await h.waitForFunction(()=>app.init && app.init.chassis && app.init.chassis.length===2, null, {timeout:8000});
    ok((await h.evaluate(()=>window.__asked.filter(x=>/getInitialAppData/.test(x)).join()))==='getInitialAppData+token', 'when the app refreshes its lists it sends its log-in, and gets what the office added meanwhile');
    // the log-in ran out on the phone (30 days), the driver taps SOS
    await h.evaluate(()=>{ app.token='gone.1.x'; });
    await h.click('#sosBtn'); await h.waitForSelector('#sosT button'); await h.click('#sosT button[data-v="breakdown"]'); await h.fill('#sosNote','Hindi umaandar ang makina'); await h.click('#sosGo');
    await h.waitForFunction(()=>{ const t=__DB.getSheetByName('SOS'); return t && t.rows.length>1; }, null, {timeout:15000});
    const srow = await h.evaluate(()=>{ const t=__DB.getSheetByName('SOS'), H=n=>t.rows[0].indexOf(n), r=t.rows[t.rows.length-1]; return { driver:r[H('DRIVER')], plate:r[H('PLATE')], note:r[H('NOTE')], type:r[H('TYPE')] }; });
    ok(srow.driver==='JUAN DELA CRUZ (not logged in)' && srow.plate==='NAA 1234' && srow.note==='Hindi umaandar ang makina', 'an SOS tapped after the log-in ran out still reaches the office, with the name of the driver and the mark: ' + srow.driver + ' · ' + srow.plate);
    console.log('ERRORS (lists, SOS)', herrs); ok(!herrs.length, 'no page errors on these screens');
    await c12.close();
  }

  // ================= live refresh: what the office sends shows within seconds, and only what changed is touched =================
  { const c13 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c13.addInitScript(()=>{ window.__live = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });      // the live refresh as delivered
    const h = await c13.newPage(), herrs=[];
    h.on('pageerror', e=>herrs.push('PAGEERR '+e.message));
    await h.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await h.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await h.goto('file://' + path.resolve('test.html'));
    await h.waitForSelector('#loginView:not([hidden])'); await h.waitForTimeout(400);
    await h.evaluate(()=>{ LIVE_DRIVER_SECONDS=2; LIVE_FRESH_GAP=500;      // the app asks every 2 seconds in this check (15 as delivered), so the check does not take minutes
      window.__asked=[]; const o=window.call; window.call=function(fn){ window.__asked.push(fn); return o.apply(this, arguments); };
      window.__pulses=0; const rp=pulse; pulse=function(){ __pulses++; return rp.apply(this,arguments); }; });
    await h.fill('#liId','2c-0001'); await h.fill('#liPw','000000'); await h.click('#liBtn');
    await h.waitForSelector('#appView:not([hidden])');
    await h.waitForSelector('#pwNew'); await h.fill('#pwNew','secret1'); await h.fill('#pwNew2','secret1'); await h.click('#pwGo');
    await h.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    ok(await h.evaluate(()=>!!LV.timer && LV.every===2000 && !!LV.marks && Object.keys(LV.marks).join()==='o,d,c,s,x' && SOFT_PAINT===true), 'the app gets the marks of the last change with the one request of its start, and asks for them every 2 seconds in this check');
    ok(await h.evaluate(()=>!document.getElementById('assignWait').hidden && /Wala pang byahe mula sa opisina/.test(document.getElementById('assignWait').textContent) && document.getElementById('dispatchCard').hidden), 'the tractor is free and no trip waits');

    // ---- nothing changes: only the marks are asked
    await h.waitForTimeout(2600);      // the marks of the new password are taken in
    await h.evaluate(()=>{ window.__asked=[]; window.__pulses=0; LV.hits=0; });
    await h.waitForFunction(()=>__pulses>=3, null, {timeout:15000});
    ok(await h.evaluate(()=>__asked.length===0 && LV.hits===0), 'while nothing changes the app only asks for the marks: three questions and no other request');
    // ---- what another driver sends changes nothing here
    await h.evaluate(()=>{ const s=loginUser('2c-0002','000000'); requestCashAdvance({ token:s.token, qid:'live-ca-1', amount:500, reason:'pang-kain sa byahe' }); window.__pulses=0; });
    await h.waitForFunction(()=>__pulses>=2, null, {timeout:15000});
    ok(await h.evaluate(()=>__asked.length===0 && LV.hits===0), 'a cash advance request of another driver makes this app read nothing again');

    // ---- the office sends a trip: it is on the screen within seconds, in one request, and the buttons that did not change stay in place
    await h.evaluate(()=>{ document.querySelectorAll('#nextBtns button').forEach(b=>{ b.__kept=true; }); window.__nb=document.querySelectorAll('#nextBtns button').length;
      window.__adm=officeLogin('dispatch','test-pass-1').token; window.__t0=Date.now(); window.__took=0;
      boardCreateDispatch(__adm,{ driver:'JUAN DELA CRUZ', tripType:'PORT_TALA', pickup:'MICT', drop:'TALA CONTAINER YARD', containerNo:'MSKU1234565', size:'40', notes:'Gate 3' }); });
    await h.waitForFunction(()=>{ if(!document.getElementById('dispatchCard').hidden && /MSKU1234565/.test(document.getElementById('dispatchCard').textContent)){ window.__took=window.__took||Date.now()-__t0; return true; } return false; }, null, {timeout:9000});
    await h.waitForTimeout(300);
    const tr = await h.evaluate(()=>({ took:__took, asked:__asked.join(), hits:LV.hits, wait:document.getElementById('assignWait').textContent, kept:[...document.querySelectorAll('#nextBtns button')].every(b=>b.__kept===true), nb:document.querySelectorAll('#nextBtns button').length===__nb && __nb>0,
      toast:[...document.querySelectorAll('.toast')].map(t=>t.textContent).join(' | ') + ' | ' + ((document.getElementById('tpBg')||{}).textContent||''), bell:(app.notifs.items||[]).filter(x=>x.kind==='TRIP'&&x.todo).length }));
    ok(tr.took<4500 && /May byahe para sa iyo/.test(tr.wait) && /Bagong byahe mula sa dispatcher/.test(tr.toast), 'a trip the office sends is on the screen ' + (tr.took/1000).toFixed(1) + ' seconds later, with the sound and the message "May bagong byahe" (it took up to a minute before)');
    ok(tr.asked==='getFresh' && tr.hits===1 && tr.bell===1, 'it came in ONE request (status, inbox and bell together), and the bell lists the trip');
    ok(tr.kept && tr.nb, 'only what changed was touched: the status buttons are the same elements as before');
    await h.screenshot({path:'shots/72-live-refresh-trip.png'});

    // ---- a chat message of the office: the badge within seconds
    await h.waitForTimeout(800);
    await h.evaluate(()=>{ window.__asked=[]; window.__t0=Date.now(); window.__took=0; boardSendChat(__adm,'JUAN DELA CRUZ','Pakibilisan po, may cut-off','DEPT:DISPATCH'); });
    await h.waitForFunction(()=>{ if((app.unread||0)>=1){ window.__took=window.__took||Date.now()-__t0; return true; } return false; }, null, {timeout:9000});
    await h.waitForTimeout(300);
    const cm = await h.evaluate(()=>({ took:__took, asked:__asked.join(), toast:[...document.querySelectorAll('.toast')].map(t=>t.textContent).join(' | ') }));
    ok(cm.took<4500 && cm.asked==='getFresh' && /May bagong mensahe sa chat/.test(cm.toast), 'a chat message of the office: the badge and "May bagong mensahe sa chat" ' + (cm.took/1000).toFixed(1) + ' seconds later, again in one request');
    // with the conversation open, the message itself appears
    await h.evaluate(()=>{ LIVE_FRESH_GAP=500; });
    await h.click('#chatFab'); await h.waitForSelector('.gc-conv[data-room="DEPT:DISPATCH"]'); await h.click('.gc-conv[data-room="DEPT:DISPATCH"]');
    await h.waitForFunction(()=>CHAT.room && /Pakibilisan po/.test(document.getElementById('chatBox').textContent), null, {timeout:9000});
    await h.waitForTimeout(2600);
    await h.evaluate(()=>{ window.__t0=Date.now(); window.__took=0; boardSendChat(__adm,'JUAN DELA CRUZ','Salamat, ingat','DEPT:DISPATCH'); });
    await h.waitForFunction(()=>{ if(/Salamat, ingat/.test(document.getElementById('chatBox').textContent)){ window.__took=window.__took||Date.now()-__t0; return true; } return false; }, null, {timeout:9000});
    ok(await h.evaluate(()=>__took)<4500, 'with the conversation open, the next message of the office appears in it within seconds (the chat asked every 20 seconds before)');

    // ---- many changes in a row: the app reads again at most once per LIVE_FRESH_GAP
    await h.evaluate(()=>{ LIVE_FRESH_GAP=20000; LV.freshAt=Date.now(); window.__asked=[]; boardSendChat(__adm,'JUAN DELA CRUZ','isa','DEPT:DISPATCH'); });
    await h.waitForFunction(()=>LV.want!=='', null, {timeout:9000}); await h.waitForTimeout(4500);
    ok(await h.evaluate(()=>__asked.filter(x=>x==='getFresh').length===0 && LV.want!==''), 'right after a reading the next one waits (20 seconds as delivered), however many changes there are: the phone is not kept busy');
    await h.evaluate(()=>{ LV.freshAt=Date.now()-21000; });
    await h.waitForFunction(()=>__asked.filter(x=>x==='getFresh').length===1 && LV.want==='', null, {timeout:9000});
    ok(true, 'and then it catches up with one request');

    // ---- switched off on the server: the app stops asking; the checks of every minute go on as before
    await h.evaluate(()=>{ LIVE_ON=false; window.__pulses=0; });
    await h.waitForFunction(()=>LV.off===true, null, {timeout:9000});
    await h.waitForTimeout(4500);
    ok(await h.evaluate(()=>__pulses)===1, 'LIVE_ON = false: the first answer says so and the app stops asking');
    console.log('ERRORS (live refresh)', herrs); ok(!herrs.length, 'no page errors with the live refresh');
    await c13.close();
  }
  // ================= the Dispatch flow: nothing to accept, a double transaction is one trip, the details are in the chat and the email =================
  { const c14 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c14.addInitScript(()=>{ window.__dispatchChat = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });      // the details of a trip go to the chat, as delivered
    const g = await c14.newPage(), gerrs=[];
    g.on('pageerror', e=>gerrs.push('PAGEERR '+e.message)); g.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); gerrs.push(m.text()); } });
    await g.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await g.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await g.goto('file://' + path.resolve('test.html'));
    await g.waitForSelector('#loginView:not([hidden])'); await g.waitForTimeout(400);
    await g.fill('#liId','2c-0001'); await g.fill('#liPw','000000'); await g.click('#liBtn');
    await g.waitForSelector('#appView:not([hidden])');
    await g.waitForSelector('#pwNew'); await g.fill('#pwNew','secret1'); await g.fill('#pwNew2','secret1'); await g.click('#pwGo');
    await g.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const gq = async()=>{ await g.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{}); };
    const gt = async(sel)=>(await g.textContent(sel)).replace(/\s+/g,' ').trim();
    const chatRows = ()=>g.evaluate(()=>__DB.getSheetByName('DRIVER CHAT').rows.slice(1).filter(r=>r[1]==='JUAN DELA CRUZ' && r[9]==='DEPT:DISPATCH').map(r=>r[2]+' | '+r[3]+' | '+r[4]));
    // the tractor is free again: the taps a phone would send until a new trip can start
    const finish = (cont)=>g.evaluate((cont)=>{ const s=loginUser('2c-0001','secret1'), P='NAA 1234';
      for(let i=0;i<14;i++){ const a=getLatestStatus(s.token,P).allowed; if(a.indexOf('On The Way Pickup')>-1) return true;
        recordStatus(Object.assign({token:s.token,plate:P,status:a[0],qid:'df'+i+'-'+Date.now()+Math.random(),lat:14.6,lon:120.97,at:new Date().toISOString()}, a[0]==='Container Out'?{containerNo:cont,size:'40',containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{})); }
      return false; }, cont);
    ok(await g.evaluate(()=>DISPATCH_CHAT===true && DRIVER_STARTS_TRIPS===false), 'as delivered: the office assigns the trips, and the details of a trip are also written in the chat');

    // ---- a single trip from the office: the card, the chat, the email, one press to start
    const r1 = await g.evaluate(()=>{ window.__adm=officeLogin('dispatch','test-pass-1').token;
      const r=boardCreateDispatch(__adm,{ driver:'JUAN DELA CRUZ', tripType:'PORT_TALA', pickup:'MICT', drop:getInitialAppData().tala, containerNo:'MSKU1234565', size:'40', shippingLine:'MAERSK', notes:'Gate 3, hanapin si Rod' });
      return { alert:r.alert, chat:r.chat, id:r.id, mail:__mail.filter(m=>/bagong byahe/.test(m.subj)).slice(-1)[0].body }; });
    ok(/email sent/.test(r1.alert) && r1.chat==='chat sent', 'the office is told that the details went to the driver by email and by chat: ' + r1.alert + ', ' + r1.chat);
    ok(/Port → Tala/.test(r1.mail) && /MICT → TALA CONTAINER YARD/.test(r1.mail) && /MSKU1234565 · 40'/.test(r1.mail) && /Gate 3, hanapin si Rod/.test(r1.mail) && /Hindi na kailangang tanggapin: pindutin ang "Simulan ang byahe" kapag paalis ka na\./.test(r1.mail) && !/Tanggapin at/.test(r1.mail),
       'the email carries the details of the trip and says that nothing is accepted: ' + r1.mail.replace(/\s+/g,' ').slice(0,200));
    const ch1 = await chatRows();
    ok(ch1.length===1 && /^OFFICE \| Dispatcher Ana \| 📋 Byahe mula sa dispatcher\nPort → Tala \(storage\) \(Byahero\)\nMICT → TALA CONTAINER YARD\nContainer: MSKU1234565 · 40'\nShipping line: MAERSK\nNote: Gate 3, hanapin si Rod$/.test(ch1[0]),
       'the same details are one message in the driver\'s conversation with Dispatch: ' + (ch1[0]||'').replace(/\n/g,' / '));
    await g.evaluate(()=>loadInbox()); await g.waitForSelector('#dispatchCard:not([hidden])');
    const card1 = await gt('#dispatchCard');
    ok(/^📋 Byahe mo mula sa dispatcher ?Port → Tala \(storage\)/.test(card1) && /MICT → TALA CONTAINER YARD/.test(card1) && /Container: MSKU1234565 · 40' · MAERSK/.test(card1) && /📝 Gate 3, hanapin si Rod/.test(card1) &&
       (await gt('#adGo'))==='🚛 Simulan ang byahe' && (await g.$$('#dispatchCard .item')).length===1 && !/Tanggapin/.test(await g.textContent('#appView')),
       'the trip is on the Status tab as the driver\'s trip, with the button "Simulan ang byahe"; the word "Tanggapin" is nowhere: ' + card1.slice(0,120));
    ok(/May byahe para sa iyo\. Nasa itaas ang detalye\. Hindi na kailangang tanggapin: pindutin ang Simulan ang byahe kapag paalis ka na\./.test(await gt('#assignWait')) && (await g.textContent('#chatBadge')).trim()==='1' && !(await g.evaluate(()=>document.getElementById('chatBadge').hidden)),
       'the note under the buttons says the same, and the chat button shows one unread message');
    await gq(); await g.screenshot({path:'shots/73-trip-card-start.png'});
    await g.click('#chatFab'); await g.waitForSelector('.gc-conv[data-room="DEPT:DISPATCH"].unread'); await g.click('.gc-conv[data-room="DEPT:DISPATCH"]'); await g.waitForFunction(()=>/Byahe mula sa dispatcher/.test(document.getElementById('chatBox').textContent));
    ok(/📋 Byahe mula sa dispatcher/.test(await g.textContent('#chatBox')) && /MSKU1234565/.test(await g.textContent('#chatBox')) && /Dispatcher Ana/.test(await g.textContent('#chatBox')), 'the driver reads the details of the trip in the chat with Dispatch');
    await gq(); await g.screenshot({path:'shots/74-trip-details-in-chat.png'});
    await g.click('#chatClose2'); await g.waitForFunction(()=>!document.querySelector('#sheetRoot .sheet'));
    await g.click('#adGo');
    await g.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && app.st.tripType==='PORT_TALA' && !app.st.queued);
    const d1 = await g.evaluate(id=>{ const d=dispatchById_(id); return d.status+'|'+(d.tripId?'trip':''); }, r1.id);
    ok(d1==='ACCEPTED|trip' && await g.isHidden('#dispatchCard') && !(await g.$('#sheetRoot .sheet')) && !/Double/.test(await g.textContent('#curTrip')), 'one press starts the trip: no sheet to accept it in, the first status is saved, and the trip is marked as started for the office');
    ok(await finish('MSKU1234565'), '(the trip is finished, the tractor is free again)');

    // ---- a double transaction: one card, one line on the bell, one message in the chat
    const r2 = await g.evaluate(()=>{ boardTruckWorkSet(__adm,'NAA 1234','HUSTLING'); const n=__mail.length;
      const r=boardCreateDispatch(__adm,{ driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'TALA_PORT', pickup:getInitialAppData().tala, drop:'MICT', containerNo:'EMCU5002106', size:'40', notes:'Unahin ito',
        double:{ port:'MICT', containerNo:'TCLU9004113', size:'40' } });
      const l=dispatchList_().slice(-2);
      return { chat:r.chat, alert:r.alert, pickId:r.pickId||'', rows:l.map(d=>d.tripType+'/'+d.status+'/'+d.work).join(' + '), paired:l[0].pair===l[1].id && l[1].pair===l[0].id, mails:__mail.length-n, mail:__mail.slice(-1)[0].body }; });
    ok(r2.rows==='TALA_PORT/ASSIGNED/HUSTLING + PORT_TALA/ASSIGNED/HUSTLING' && r2.paired && !!r2.pickId && r2.chat==='chat sent' && r2.mails===1,
       'the office sends a double transaction with one press: two rows in the DISPATCH tab, tied to each other, and ONE email and one chat message for the driver');
    ok(/DOUBLE TRANSACTION \(Hustling\): isang byahe, dalawang bahagi\./.test(r2.mail) && /1\) Ibalik ang empty: TALA CONTAINER YARD → MICT/.test(r2.mail) && /2\) Pick-up loaded: MICT → TALA CONTAINER YARD/.test(r2.mail) && /EMCU5002106/.test(r2.mail) && /TCLU9004113/.test(r2.mail),
       'the email tells it as one trip in two parts: ' + r2.mail.replace(/\s+/g,' ').slice(0,230));
    const ch2 = await chatRows();
    ok(ch2.length===2 && /📋 Byahe mula sa dispatcher\nDOUBLE TRANSACTION \(Hustling\): isang byahe, dalawang bahagi\.\n\n1\) Ibalik ang empty: TALA CONTAINER YARD → MICT\nContainer: EMCU5002106 · 40'\nNote: Unahin ito\n\n2\) Pick-up loaded: MICT → TALA CONTAINER YARD\nContainer: TCLU9004113 · 40'$/.test(ch2[1]),
       'and so does the one message in the chat: ' + (ch2[1]||'').replace(/\n+/g,' / ').slice(0,260));
    await g.evaluate(()=>refreshStatus()); await g.evaluate(()=>loadInbox()); await g.waitForSelector('#dispatchCard .item.dbl');
    const parts = await g.$$eval('#dispatchCard .dbl-part', ps=>ps.map(p=>p.textContent.replace(/\s+/g,' ').trim()));
    ok(await g.evaluate(()=>app.dispatch.length===2) && (await g.$$('#dispatchCard .item')).length===1 && (await g.$$('#dispatchCard button[data-i]')).length===1 && /^Double transaction ?Hustling$/.test(await gt('#dispatchCard .item .t')),
       'on the phone the two rows are ONE card "Double transaction", with one button');
    ok(parts.length===2 && /^1 ?Ibalik ang empty ?TALA CONTAINER YARD → MICT ?Container: EMCU5002106 · 40' ?📝 Unahin ito$/.test(parts[0]) && /^2 ?Pick-up loaded ?MICT → TALA CONTAINER YARD ?Container: TCLU9004113 · 40'$/.test(parts[1]) &&
       (await gt('#adEmpty'))==='Empty container (EMCU5002106) ang dala mula sa Tala. Ibabalik ito sa port.' && (await gt('#adGo'))==='🚛 Simulan ang byahe',
       'the card shows the two parts in their order: ' + parts.join(' ‖ '));
    await gq(); await g.screenshot({path:'shots/75-double-one-trip.png'});
    await g.click('#bellBtn'); await g.waitForSelector('#ntList .nt');
    const bell = await g.$$eval('#ntList .nt[data-kind="TRIP"]', bs=>bs.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
    ok(bell.length===1 && /Double transaction/.test(bell[0]) && /saka pick-up loaded sa MICT/.test(bell[0]), 'the bell lists the double transaction once, not as two trips: ' + bell.join(' ‖ '));
    await g.click('#ntClose'); await g.waitForFunction(()=>!document.querySelector('#sheetRoot .sheet'));
    // part 1: the return of the empty
    await g.click('#adGo');
    await g.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && app.st.tripType==='TALA_PORT' && !app.st.queued);
    await g.evaluate(()=>loadInbox()); await g.waitForFunction(()=>app.running && app.running.tripId!=='*');
    const cur1 = await gt('#curTrip');
    ok(/^Double ?Bahagi 1 ng 2 · kasunod: pick-up loaded sa MICT \(TCLU9004113\)/.test(cur1) && await g.isHidden('#dispatchCard') && await g.evaluate(()=>app.running.part===1 && app.running.tripId===app.st.tripId && app.dispatch.length===1),
       'started, the status card says "Bahagi 1 ng 2" and what comes next; the pick-up is not offered as another trip meanwhile: ' + cur1.slice(0,90));
    await gq(); await g.screenshot({path:'shots/76-double-part-one.png'});
    ok(await finish('EMCU5002106'), '(the empty is returned)');
    // part 2: the pick-up loaded goes on as the same trip
    await g.evaluate(()=>refreshStatus()); await g.evaluate(()=>loadInbox()); await g.waitForSelector('#dispatchCard .item.dbl');
    const parts2 = await g.$$eval('#dispatchCard .dbl-part', ps=>ps.map(p=>p.textContent.replace(/\s+/g,' ').trim())), head2 = await gt('#dispatchCard .item .t');
    ok(/^Double transaction ?Hustling ?· bahagi 2 ng 2$/.test(head2) && parts2.length===2 && /^✓ ?Naibalik na ang empty sa MICT$/.test(parts2[0]) && /^2 ?Pick-up loaded ?MICT → TALA CONTAINER YARD ?Container: TCLU9004113 · 40'$/.test(parts2[1]) &&
       (await gt('#adGo'))==='🚛 Ituloy: simulan ang pick-up loaded' && await g.evaluate(()=>app.running===null) && !/Bahagi/.test(await g.textContent('#curTrip')),
       'with the empty returned, the card goes on as part 2 of the same double transaction: ' + head2 + ' ‖ ' + parts2.join(' ‖ '));
    await gq(); await g.screenshot({path:'shots/77-double-part-two.png'});
    await g.click('#adGo');
    await g.waitForFunction(()=>app.st && /Pickup$/.test(app.st.status) && app.st.tripType==='PORT_TALA' && !app.st.queued);      // the empty went to MICT and the loaded one waits at MICT: the driver is at the pickup already
    await g.evaluate(()=>loadInbox()); await g.waitForFunction(()=>app.running && app.running.tripId!=='*');
    const cur2 = await gt('#curTrip');
    const leg = await g.evaluate(()=>{ const r=__DB.getSheetByName('DRIVER STATUS').rows, h=r[0], x=r[r.length-1]; return (x[h.indexOf('SAME TRIP AS')]?'second leg':'own trip')+'|'+getInbox(loginUser('2c-0001','secret1').token,'NAA 1234').running.part; });
    ok(/^Double ?Bahagi 2 ng 2 · naibalik na ang empty sa MICT/.test(cur2) && leg==='second leg|2' && await g.isHidden('#dispatchCard'),
       'started, the status card says "Bahagi 2 ng 2", and for the pay it is the second leg of the same trip: ' + cur2.slice(0,70));
    ok(await finish('TCLU9004113') && await g.evaluate(()=>{ refreshStatus(); return getInbox(loginUser('2c-0001','secret1').token,'NAA 1234').running===null && dispatchList_().slice(-2).every(d=>d.status==='DONE'); }),
       'with the loaded container at Tala the double transaction is done: both rows of the DISPATCH tab are DONE');
    // ---- a phone
    ok(await g.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1), 'the page does not scroll sideways');
    console.log('ERRORS (dispatch flow)', gerrs); ok(!gerrs.length, 'no page errors with the Dispatch flow');
    await c14.close();
  }
  // ================= one trip at a time: the driver sees the next trip only, and the one after it on the way to Tala =================
  { const c15 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c15.addInitScript(()=>{ window.__queue = true; window.__dispatchChat = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });      // one trip at a time and the chat message of a trip, as delivered
    const u = await c15.newPage(), uerrs=[];
    u.on('pageerror', e=>uerrs.push('PAGEERR '+e.message)); u.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); uerrs.push(m.text()); } });
    await u.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await u.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await u.goto('file://' + path.resolve('test.html'));
    await u.waitForSelector('#loginView:not([hidden])'); await u.waitForTimeout(400);
    await u.fill('#liId','2c-0001'); await u.fill('#liPw','000000'); await u.click('#liBtn');
    await u.waitForSelector('#appView:not([hidden])');
    await u.waitForSelector('#pwNew'); await u.fill('#pwNew','secret1'); await u.fill('#pwNew2','secret1'); await u.click('#pwGo');
    await u.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const uq = async()=>{ await u.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{}); };
    const ut = async(sel)=>(await u.textContent(sel)).replace(/\s+/g,' ').trim();
    const chatN = ()=>u.evaluate(()=>__DB.getSheetByName('DRIVER CHAT').rows.slice(1).filter(r=>r[1]==='JUAN DELA CRUZ' && r[9]==='DEPT:DISPATCH').length);
    const mailN = ()=>u.evaluate(()=>__mail.filter(m=>m.to==='juan@example.com' && /bagong byahe/.test(m.subj)).length);
    const inbox = ()=>u.evaluate(()=>getInbox(app.token, app.plate).dispatch.map(x=>x.id).join());
    // the taps a phone would send until the tractor says a status; then the app reads its status and its trips again
    const tapsTo = (upTo, cont)=>u.evaluate(async(a)=>{ const s=loginUser('2c-0001','secret1'), P='NAA 1234';
      for(let i=0;i<14 && getLatestStatus(s.token,P).status!==a[0];i++){ const n=getLatestStatus(s.token,P).allowed[0];
        recordStatus(Object.assign({token:s.token,plate:P,status:n,qid:'uq'+i+'-'+Date.now()+Math.random(),lat:14.6,lon:120.97,at:new Date().toISOString(),receivedBy:'Rod Santos',noPhotoReason:'Sira ang camera'}, n==='Container Out'?{containerNo:a[1],size:'40',containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{})); }
      await refreshStatus(); await loadInbox(); return getLatestStatus(s.token,P).status; }, [upTo, cont]);
    ok(await u.evaluate(()=>TRIP_QUEUE===true && NEXT_TRIP_SHOWS==='TALA' && DRIVER_STARTS_TRIPS===false && app.init.queue===true), 'as delivered: the office assigns the trips, and a driver sees one trip at a time');

    // ---- three trips planned by the office: the phone has the first one only
    const R = await u.evaluate(()=>{ window.__adm=officeLogin('dispatch','test-pass-1').token; const T=getInitialAppData().tala;
      const mk=(type,from,to,cont,notes)=>boardCreateDispatch(__adm,{ driver:'JUAN DELA CRUZ', tripType:type, pickup:from, drop:to, containerNo:cont, size:'40', notes:notes||'' });
      const a=mk('PORT_TALA','MICT',T,'MSKU1234565','Gate 3'), b=mk('TALA_PORT',T,'MICT','EMCU5002106'), c=mk('PORT_TALA','ATI SOUTH HARBOR',T,'TCLU9004113');
      return { a:a.id, b:b.id, c:c.id, plans:[a,b,c].map(x=>x.plan.pos+'/'+x.plan.of+'/'+x.plan.shown).join(' ') }; });
    await u.evaluate(()=>loadInbox()); await u.waitForSelector('#dispatchCard:not([hidden])');
    const card1 = await ut('#dispatchCard'), all1 = await u.textContent('#appView');
    ok(R.plans==='1/1/true 2/2/false 3/3/false' && (await u.$$('#dispatchCard .item')).length===1 && /^📋 Byahe mo mula sa dispatcher ?Port → Tala \(storage\)/.test(card1) && /MICT → TALA CONTAINER YARD/.test(card1) && /MSKU1234565/.test(card1) &&
       (await ut('#adGo'))==='🚛 Simulan ang byahe' && !/EMCU5002106|TCLU9004113/.test(all1) && !(await u.evaluate(()=>document.getElementById('dispatchCard').classList.contains('ahead'))),
       'three trips are planned for the driver: the Status tab shows the first one only, with "Simulan ang byahe", and nothing of the two that wait: ' + card1.slice(0,110));
    ok((await chatN())===1 && (await mailN())===1 && (await inbox())===R.a && (await u.evaluate(()=>getMyNotifications(app.token, app.plate).items.filter(x=>x.kind==='TRIP').length))===1,
       'one chat message and one email went out, and the bell has one trip');
    await uq(); await u.screenshot({path:'shots/78-one-trip-at-a-time.png'});

    // ---- the trip is under way to the port and at the port: no other trip shows
    await u.click('#adGo'); await u.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && !app.st.queued);
    let now = await tapsTo('Container Out','MSKU1234565');
    ok(now==='Container Out' && await u.isHidden('#dispatchCard') && (await inbox())==='' && (await chatN())===1, 'the driver started it: on the way to the port, at the port and with the container out, the phone shows no other trip');

    // ---- on the way to Tala: the next trip shows, to read, and is started after this one
    await u.click('#nextBtns button[data-s="On The Way Drop"]'); await u.waitForSelector('#cfGo'); await u.click('#cfGo');
    await u.waitForFunction(()=>app.st && app.st.status==='On The Way Drop' && !app.st.queued); await u.waitForSelector('#dispatchCard.ahead:not([hidden])');
    const card2 = await ut('#dispatchCard');
    ok(/^📋 Susunod mong byahe ?Tapusin muna ang byahe mo ngayon\. Pagkatapos nito, dito mo sisimulan ang susunod\. ?Tala → Port \(Empty\)/.test(card2) && /TALA CONTAINER YARD → MICT/.test(card2) && /EMCU5002106/.test(card2) &&
       (await u.$$('#dispatchCard .item')).length===1 && (await u.$$('#dispatchCard button')).length===0 && (await u.$('#adGo'))===null && !/TCLU9004113/.test(await u.textContent('#appView')),
       'the driver taps "on the way" to Tala: the app shows the next trip by itself, as "Susunod mong byahe", with no start button: ' + card2.slice(0,130));
    ok((await chatN())===2 && (await mailN())===2 && (await inbox())===R.b && await u.isHidden('#assignWait'), 'the details of that trip go out at that moment: the second chat message and the second email');
    await uq(); await u.evaluate(()=>document.getElementById('dispatchCard').scrollIntoView({ block:'center' })); await u.waitForTimeout(200); await u.screenshot({path:'shots/79-next-trip-on-the-way-to-tala.png'});

    // ---- the trip ends at Tala: the same card now has the start button
    now = await tapsTo('Container Dropped','MSKU1234565');
    const card3 = await ut('#dispatchCard');
    ok(now==='Container Dropped' && /^📋 Byahe mo mula sa dispatcher ?Tala → Port \(Empty\)/.test(card3) && (await ut('#adGo'))==='🚛 Simulan ang byahe' && (await u.$$('#dispatchCard .item')).length===1 &&
       !(await u.evaluate(()=>document.getElementById('dispatchCard').classList.contains('ahead'))) && (await chatN())===2 && (await mailN())===2,
       'the container is dropped at Tala: the next trip is the driver\'s trip now, with "Simulan ang byahe", and it is not sent a second time');

    // ---- a trip to a port: the one after it waits until the driver is free, unless the office shows it
    await u.click('#adGo'); await u.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && app.st.tripType==='TALA_PORT' && !app.st.queued);
    now = await tapsTo('On The Way Drop','EMCU5002106');
    ok(now==='On The Way Drop' && await u.isHidden('#dispatchCard') && (await inbox())==='' && (await chatN())===2, 'on the way to the port with the empty, the third trip still waits: the phone shows nothing new');
    const shown = await u.evaluate(async(id)=>{ const r=boardPlanShow(__adm,id); await loadInbox(); return r.message; }, R.c);
    await u.waitForSelector('#dispatchCard.ahead:not([hidden])');
    const card4 = await ut('#dispatchCard');
    ok(shown==='Shown to JUAN DELA CRUZ now. Details to the driver: email sent, chat sent.' && /^📋 Susunod mong byahe/.test(card4) && /ATI SOUTH HARBOR → TALA CONTAINER YARD/.test(card4) && /TCLU9004113/.test(card4) && (await u.$$('#dispatchCard button')).length===0 && (await chatN())===3,
       'the office presses "Show to driver now": the trip is on the phone at once, to read, while the trip to the port goes on');
    now = await tapsTo('Container Dropped','EMCU5002106');
    ok(now==='Container Dropped' && (await ut('#adGo'))==='🚛 Simulan ang byahe' && /^📋 Byahe mo mula sa dispatcher ?Port → Tala \(storage\)/.test(await ut('#dispatchCard')) && (await inbox())===R.c, 'the empty is returned at the port: the last trip can be started');
    await u.click('#adGo'); await u.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && !app.st.queued);
    now = await tapsTo('On The Way Drop','TCLU9004113');
    ok(now==='On The Way Drop' && await u.isHidden('#dispatchCard') && (await inbox())==='' && await u.evaluate(()=>dispatchList_().filter(d=>d.status==='ASSIGNED').length===0),
       'with no trip left in the line, the way to Tala shows nothing new');
    console.log('ERRORS (one trip at a time)', uerrs); ok(uerrs.length===0, 'no page error and no refused request with one trip at a time');
    await c15.close(); }

  // ================= EIR confirmation by dispatch: Sahod says a finished trip is on hold until dispatch confirms its EIR =================
  { const c16 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c16.addInitScript(()=>{ window.__eir = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });      // the confirmation by dispatch, as delivered
    const v = await c16.newPage(), verrs=[];
    v.on('pageerror', e=>verrs.push('PAGEERR '+e.message)); v.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); verrs.push(m.text()); } });
    await v.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await v.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await v.goto('file://' + path.resolve('test.html'));
    await v.waitForSelector('#loginView:not([hidden])'); await v.waitForTimeout(400);
    await v.fill('#liId','2c-0001'); await v.fill('#liPw','000000'); await v.click('#liBtn');
    await v.waitForSelector('#appView:not([hidden])');
    await v.waitForSelector('#pwNew'); await v.fill('#pwNew','secret1'); await v.fill('#pwNew2','secret1'); await v.click('#pwGo');
    await v.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const vq = async()=>{ await v.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{}); };
    const pay = async()=>{ await v.click('.tabs button[data-go="status"]'); await v.click('.tabs button[data-go="pay"]');
      await v.waitForFunction(()=>!document.querySelector('#payBody .spinner') && /Ngayong linggo/.test(document.getElementById('payBody').textContent), null, {timeout:8000});
      return (await v.textContent('#payBody .card')).replace(/\s+/g,' ').trim(); };
    ok(await v.evaluate(()=>EIR_CONFIRM_ON===true && EIR_PAY_HOLD===true), 'as delivered: dispatch confirms each finished trip, and its pay waits for that');

    // ---- the office sends an empty return (Hustling: 1,000), the phone sends its taps; the trip is finished, not confirmed yet
    // (the office board was opened with this version first: trips finished from then on wait for the confirmation)
    const R = await v.evaluate(()=>{ window.__adm=officeLogin('dispatch','test-pass-1').token; boardData(__adm); boardHustlingMovesAdd(__adm);
      const s=loginUser('2c-0001','secret1'), P='NAA 1234', T=TALA_YARD_NAME;
      const d=boardCreateDispatch(__adm,{ driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'TALA_PORT', pickup:T, drop:PORTS[0], containerNo:'EMCU5002106', size:'40' });
      const tap=(st,x)=>recordStatus(Object.assign({token:s.token,plate:P,status:st,qid:'vq'+st+Date.now()+Math.random(),lat:14.6,lon:120.97,at:new Date().toISOString()},x||{}));
      tap('On The Way Pickup',{dispatchId:d.id});
      for(let i=0;i<16;i++){ const n=getLatestStatus(s.token,P).allowed[0]; if(n==='Container Dropped') break;
        tap(n, n==='Container Out'?{containerNo:'EMCU5002106',size:'40',forceContainer:true,containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{}); }
      tap('Container Dropped',{receivedBy:'Rod Santos',noPhotoReason:'Sira ang camera'});
      const r=__DB.getSheetByName('DISPATCH').rows, h=r[0];
      return { trip: r.filter(y=>y[h.indexOf('DISPATCH ID')]===d.id)[0][h.indexOf('TRIP ID')], status: getLatestStatus(s.token,P).status, waiting: boardConfirmList(__adm).waitingCount }; });
    await v.evaluate(()=>refreshStatus());
    const p1 = await pay();
    ok(R.status==='Container Dropped' && R.waiting===1 && (await v.$$('#payBody p[data-hold="EIR"]')).length===1 &&
       /Sahod sa moves ?₱0\.00/.test(p1) && /⏸ 1 move ang on hold \(₱1,000\.00\) dahil hindi pa nako-confirm ng dispatch ang EIR\. Ibigay ang EIR sa dispatch para maisama ito sa sahod\./.test(p1) &&
       /EMCU5002106 · 40' ?⏸ ₱1,000\.00/.test(p1) && /hinihintay ang confirmation ng EIR/.test(p1),
       'the trip is finished and dispatch has not confirmed its EIR: Sahod counts ₱0.00, and says that 1 move (₱1,000.00) is on hold until dispatch confirms the EIR');
    await vq(); await v.screenshot({path:'shots/80-sahod-on-hold-eir.png'});
    // the payslip of the week says the same
    await v.click('#payBody [data-slip]'); await v.waitForSelector('#slipBox .pslip');
    const s1 = (await v.textContent('#slipBox')).replace(/\s+/g,' ');
    ok(/ON HOLD · EIR NOT YET CONFIRMED BY DISPATCH/.test(s1), 'the payslip of the week has the line "ON HOLD · EIR NOT YET CONFIRMED BY DISPATCH"');
    await v.evaluate(()=>closeSheet());

    // ---- dispatch confirms the EIR on the board: the pay counts
    const C2 = await v.evaluate(id=>{ const r=boardConfirmEir(__adm,[{ tripId:id, eirNo:'EIR-7001' }]); return r.confirmed+'/'+boardConfirmList(__adm).waitingCount; }, R.trip);
    const p2 = await pay();
    ok(C2==='1/0' && (await v.$$('#payBody [data-hold]')).length===0 && /Sahod sa moves ?₱1,000\.00/.test(p2) && /EMCU5002106 · 40' ?₱1,000\.00/.test(p2) && !/on hold|hinihintay ang confirmation/.test(p2),
       'once dispatch confirmed the EIR the move counts: Sahod says ₱1,000.00 and nothing is on hold');
    // ---- taken back by the office: on hold again
    await v.evaluate(id=>boardConfirmUndo(__adm, id), R.trip);
    const p3 = await pay();
    ok((await v.$$('#payBody p[data-hold="EIR"]')).length===1 && /Sahod sa moves ?₱0\.00/.test(p3), 'a confirmation taken back by the office puts the move on hold again');
    console.log('ERRORS (EIR hold)', JSON.stringify(verrs));
    ok(verrs.length===0, 'no page error, and no request was refused');
    await c16.close(); }

  // ================= Budget received: the driver confirms how much of a trip budget from Disbursements was received =================
  { const c17 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c17.addInitScript(()=>{ window.__budget = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });      // the confirmation of the budget, as delivered
    const g = await c17.newPage(), gerrs=[];
    g.on('pageerror', e=>gerrs.push('PAGEERR '+e.message)); g.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); gerrs.push(m.text()); } });
    await g.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await g.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await g.goto('file://' + path.resolve('test.html'));
    await g.waitForSelector('#loginView:not([hidden])'); await g.waitForTimeout(400);
    await g.fill('#liId','2c-0001'); await g.fill('#liPw','000000'); await g.click('#liBtn');
    await g.waitForSelector('#appView:not([hidden])');
    await g.waitForSelector('#pwNew'); await g.fill('#pwNew','secret1'); await g.fill('#pwNew2','secret1'); await g.click('#pwGo');
    await g.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const gq = async()=>{ await g.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{}); };
    const gt = async(sel)=>(await g.textContent(sel)).replace(/\s+/g,' ').trim();
    const said = re=>g.evaluate((src)=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>new RegExp(src).test(t.textContent)), re.source);
    const drow = id=>g.evaluate(id=>{ const t=__DB.getSheetByName('DISBURSEMENTS'), r=t.rows.find(r=>r[1]===id); return [r[19]===undefined?'':r[19], r[20] instanceof Date, r[21]===undefined?'':r[21]]; }, id);
    const badge = async()=>(await g.isHidden('#bellBadge')) ? '' : await gt('#bellBadge');
    ok(await g.evaluate(()=>BUDGET_CONFIRM_ON===true && BUDGET_CONFIRM_DAYS===14 && Number(__props.BUDGET_CONFIRM_START)>0) && await g.isHidden('#budgetCard'),
       'as delivered: a trip budget is confirmed by its driver; the moment was kept when the app opened, and with no budget the Status tab has no card');

    // ---- the office sends a trip, and Disbursements releases ₱2,000.00 in cash for it
    const badge0 = await badge();
    const R = await g.evaluate(()=>{ window.__adm=officeLogin('dispatch','test-pass-1').token; window.__hr=officeLogin('hr1','test-pass-3').token; boardData(__adm);
      const d=boardCreateDispatch(__adm,{ driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'TALA_PORT', pickup:TALA_YARD_NAME, drop:PORTS[0], containerNo:'EMCU5002106', size:'40' });
      return { disp:d.id }; });
    await g.evaluate(()=>loadInbox()); await g.waitForSelector('#dispatchCard:not([hidden])'); await gq();
    Object.assign(R, await g.evaluate(()=>{ const b1=boardDisbAdd(__hr,{ name:'JUAN DELA CRUZ', amount:2000, purpose:'TRIP BUDGET', method:'CASH' }); return { b1:b1.id, msg:b1.message }; }));
    await g.evaluate(()=>loadInbox()); await g.waitForSelector('#budgetCard:not([hidden])');
    const card = await gt('#budgetCard');
    ok(/Tied to the trip waiting for the driver/.test(R.msg) && /^💸 Budget mula sa opisina ?Kumpirmahin kung magkano ang natanggap mo\. ?₱2,000\.00 ?Cash/.test(card) && /para sa MICT/.test(card) && (await g.$$('#budgetCard .item')).length===1 &&
       (await gt('#budgetCard button[data-bg]'))==='✅ Kumpirmahin ang natanggap' && await said(/May budget mula sa opisina\. Kumpirmahin kung magkano ang natanggap mo/),
       'the office releases ₱2,000.00 in cash: the Status tab has the card "Budget mula sa opisina" with the amount, and a message says so: ' + card.slice(0,120));
    await g.evaluate(()=>loadNotifs(true)); await g.waitForFunction(()=>app.notifs && app.notifs.items.some(x=>x.kind==='BUDGET'));
    ok(Number(await badge())===Number(badge0||0)+3, 'the bell counts three more things to do: the trip, the budget to confirm, and the chat message of the office about the budget (' + (badge0||0) + ' → ' + await badge() + ')');
    await gq(); await g.screenshot({path:'shots/81-budget-to-confirm.png'});

    // ---- the sheet: the amount the office recorded is filled in; the driver received less
    await g.click('#budgetCard button[data-bg]'); await g.waitForSelector('#bgGo');
    const sh = await gt('#sheetRoot .sheet');
    ok(/^💸 Budget na natanggap ?Ipinadala ng opisina: ₱2,000\.00 · Cash/.test(sh) && /Para sa: MICT/.test(sh) && (await g.inputValue('#bgAmt'))==='2000' && /Ilagay ang 0 kung wala kang natanggap/.test(sh),
       'the button opens a sheet that says what the office sent, with the amount filled in');
    await g.fill('#bgAmt',''); await g.click('#bgGo'); await g.waitForTimeout(250);
    ok(await g.isVisible('#bgGo') && await said(/Ilagay kung magkano ang natanggap mo \(0 kung wala\)/) && (await drow(R.b1))[0]==='', 'an empty amount is not saved');
    await gq(); await g.fill('#bgAmt','1,500'); await g.fill('#bgNote','kulang ng 500');
    await g.screenshot({path:'shots/82-budget-received-sheet.png'});
    await g.click('#bgGo'); await g.waitForFunction(()=>!document.getElementById('bgGo'));
    await g.waitForFunction(()=>document.getElementById('budgetCard').hidden);
    const r1 = await drow(R.b1);
    ok(r1[0]===1500 && r1[1]===true && r1[2]==='kulang ng 500' && await said(/Na-confirm: ₱1,500\.00 ang natanggap mo\. Ipinaalam sa opisina na iba ito sa ₱2,000\.00\./),
       'the driver confirms ₱1,500.00 with a note: it is kept on the row of the disbursement, the card goes away, and the app says the office was told');
    ok(await g.evaluate(()=>{ const a=__DB.getSheetByName('DRIVER ACTIVITY').rows.slice(1).filter(r=>r[3]==='BUDGET'); return a.length===1 && /the office released ₱2,000\.00, ₱500\.00 less/.test(a[0][4]); }),
       'the bell of the office board gets a line: the driver received ₱500.00 less');

    // ---- a second budget, confirmed from the bell
    await gq();
    const b2 = await g.evaluate(()=>boardDisbAdd(__hr,{ name:'JUAN DELA CRUZ', amount:800, purpose:'TRIP BUDGET', method:'CASH' }).id);
    await g.evaluate(()=>loadInbox()); await g.waitForSelector('#budgetCard:not([hidden])'); await gq();
    await g.click('#bellBtn'); await g.waitForSelector('#ntList .nt[data-kind="BUDGET"]');
    const line = await gt('#ntList .nt[data-kind="BUDGET"]');
    ok(/^💸 ?Kumpirmahin ang natanggap na budget ?₱800\.00 · cash · para sa MICT/.test(line), 'the bell lists the budget under the things to do: ' + line.slice(0,90));
    await g.click('#ntList .nt[data-kind="BUDGET"]'); await g.waitForSelector('#bgGo');
    ok((await g.inputValue('#bgAmt'))==='800', 'a press on that line opens the sheet of that budget');
    await g.click('#bgGo'); await g.waitForFunction(()=>!document.getElementById('bgGo')); await g.waitForFunction(()=>document.getElementById('budgetCard').hidden);
    ok((await drow(b2))[0]===800 && await said(/Na-confirm: natanggap mo ang ₱800\.00\./) && await g.evaluate(async()=>{ await loadNotifs(true); return !app.notifs.items.some(x=>x.kind==='BUDGET'); }),
       'confirmed as released: ₱800.00, and the bell no longer asks');

    // ---- the trip report starts with what was confirmed
    await gq();
    const T = await g.evaluate(async(id)=>{ const s=loginUser('2c-0001','secret1'), P='NAA 1234';
      const tap=(st,x)=>recordStatus(Object.assign({token:s.token,plate:P,status:st,qid:'gq'+st+Date.now()+Math.random(),lat:14.6,lon:120.97,at:new Date().toISOString()},x||{}));
      tap('On The Way Pickup',{dispatchId:id});
      for(let i=0;i<16;i++){ const n=getLatestStatus(s.token,P).allowed[0]; if(n==='Container Dropped') break;
        tap(n, n==='Container Out'?{containerNo:'EMCU5002106',size:'40',forceContainer:true,containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{}); }
      tap('Container Dropped',{receivedBy:'Rod Santos',noPhotoReason:'Sira ang camera'});
      await refreshStatus(); const r=__DB.getSheetByName('DISPATCH').rows, h=r[0];
      return r.filter(y=>y[h.indexOf('DISPATCH ID')]===id)[0][h.indexOf('TRIP ID')]; }, R.disp);
    await g.click('.tabs button[data-go="trips"]'); await g.waitForSelector('#pendingList button[data-i]');
    await g.click('#pendingList button[data-i]'); await g.waitForSelector('#rpBudget');
    const hint = await gt('#rpBudgetSent');
    ok((await g.inputValue('#rpBudget'))==='2300' && hint==='Kinumpirma mong natanggap para sa byaheng ito: ₱2,300.00 (ipinadala ng opisina: ₱2,800.00).',
       'the trip report starts with the ₱2,300.00 the driver confirmed, and names the ₱2,800.00 the office sent');
    await g.locator('#rpBudgetSent').scrollIntoViewIfNeeded(); await g.screenshot({path:'shots/83-trip-report-confirmed-budget.png'});
    await g.evaluate(()=>closeSheet());
    // the report is sent (by the request the form makes), and the list of submitted trips names both amounts
    await g.evaluate(async(t)=>{ recordTripReport({ token:app.token, qid:'gqrep'+Date.now(), plate:'NAA 1234', tripId:t, tripType:'TALA_PORT', pickup:TALA_YARD_NAME, drop:PORTS[0], containerNo:'EMCU5002106', size:'40', budgetReceived:'2300', expenses:[] });
      await loadPending(); await loadTrips(); }, T);
    const sub = await gt('#tripList .item');
    ok(/Budget na natanggap ₱2,300\.00 \(ipinadala ng opisina: ₱2,800\.00\)/.test(sub) && (await g.$$('#tripList .bg-sent')).length===1, '"Mga na-submit na byahe" says the budget received and what the office sent: ' + sub.slice(-90));
    await g.locator('#tripList').scrollIntoViewIfNeeded(); await gq();
    console.log('ERRORS (budget received)', JSON.stringify(gerrs));
    ok(gerrs.length===0, 'no page error, and no request was refused');
    await c17.close(); }

  // ================= Fixed and liquidated expenses of a trip, the payslip with PICK-UP and DROP-OFF, cash advance with a GCash number and the photo of the transaction as proof =================
  { const c18 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c18.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });
    const d = await c18.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(400);
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const dq = async()=>{ await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{}); };
    const dt = async(sel)=>(await d.textContent(sel)).replace(/\s+/g,' ').trim();
    const said = re=>d.evaluate((src)=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>new RegExp(src).test(t.textContent)), re.source);
    ok(await d.evaluate(()=>FIXED_EXPENSES_ON===true && FIXED_EXPENSES_COUNT===true && CA_GCASH_REQUIRED===true && CA_GCASH_PHOTO===true && app.init.caGcash===true),
       'as delivered: a trip has fixed expenses that count as spent, and a cash advance request asks for a GCash number');

    // ---- a made-up rate matrix with an Expense for the trip; a Hustling return from Tala to MICT is finished
    const MID='TESTMOVEMENTFX000000000000018';
    const C = await d.evaluate(async(MID)=>{
      POR_PAY_HOLD=false;
      const TALA=TALA_YARD_NAME, MICT=PORTS[0], P1='NAA 1234';
      const head=[['','','','','','','','','','Outgoing','','','Outgoing','','','Incoming'],
        ['','','','','','','Hustling','','','Byahero \nSingle - MT ','','','Byahero \nEmpty - Double Transaction','','','Byahero \nSingle - LD'],
        ['Driver','Broker','Source','Destination','Container Size','Container \nCount','Salary','Expense','Trip \nBudget','Salary ','Expense','Trip \nBudget','Salary ','Expense','Trip \nBudget','Salary ','Expense','Trip \nBudget','','Trip Rate','Waiting hours additional rate']];
      const line=(src,dst,z,o)=>['Hustling','SAMPLE BROKER A',src,dst,z,'1.00','1,050.00',String(o.hE),String(o.hB),'710.00',String(o.mE),String(o.mB),'520.00',String(o.dE),String(o.dB),'1,050.00',String(o.lE),String(o.lB),'','5,100.00',''];
      const mv=new __Sheet('MOVEMENTS',head.concat([line('MICT','TALA','40FT',{hE:260,hB:900,mE:0,mB:900,dE:0,dB:900,lE:350,lB:900}), line('TALA','MICT','40FT',{hE:310,hB:800,mE:120,mB:600,dE:90,dB:500,lE:0,lB:800})])); mv.gid=0;
      const pl=new __Sheet('Ports & CY Expense Masterlist',[[],[],[],['Type','','City Loacation','Distance from MICT','Cash\nControl Fee','Expenses','Parking','Additional'],
        ['Port','MICT (Manila North Port - International)','Manila ','0','0','210','','410'], ['CY','Sample Depot One','Caloocan','7.90','1,810.00','510','','1,510']]); pl.gid=764;
      const book=new __SS([mv,pl,new __Sheet('HOW TO FILL IN',[['How to fill in the MOVEMENTS tab']])]); book.title='2C MOVEMENTS (fixed expenses, made-up)'; book.id=MID; __BOOKS[MID]=book;
      __props.MOVEMENT_SHEET_ID=MID; __props.INCOMING_SHEET_ID='OFF'; propsStale_(); moveSheetStale_(); refreshMasterData_();
      window.__adm=officeLogin('dispatch','test-pass-1').token; window.__hr=officeLogin('hr1','test-pass-3').token;
      const s=loginUser('2c-0001','secret1'), tok=s.token;
      boardTruckWorkSet(__adm,P1,'HUSTLING');
      const cno=(pre,n)=>{ const t=pre+String(n).padStart(6,'0'); let v=10, map={}; for(const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){ map[ch]=v; v++; if(v%11===0) v++; }
        let sum=0; for(let i=0;i<10;i++) sum+=(/\d/.test(t[i])?+t[i]:map[t[i]])*Math.pow(2,i); return t+(sum%11%10); };
      const E1=cno('FXDU',820001);
      let q=0; const tap=(st,x)=>recordStatus(Object.assign({token:tok,plate:P1,status:st,qid:'dfx'+(++q)+'-'+Date.now(),lat:14.6,lon:120.97,at:new Date().toISOString()},x||{}));
      const fields=(st)=>Object.assign({receivedBy:'Rod Santos',noPhotoReason:'Sira ang camera',emptyReturnTo:TALA}, st==='Container Out'?{containerNo:E1,size:'40',forceContainer:true,containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{});
      const now=()=>getLatestStatus(tok,P1).status;
      const dd=boardCreateDispatch(__adm,{driver:'JUAN DELA CRUZ',work:'HUSTLING',tripType:'TALA_PORT',pickup:TALA,drop:MICT,containerNo:E1,size:'40',client:'SAMPLE BROKER A'});
      tap('On The Way Pickup',{dispatchId:dd.id});
      const T1=dispatchList_().find(x=>x.id===dd.id).tripId;
      for(let i=0;i<16&&now()!=='Container Dropped';i++){ const a=getLatestStatus(tok,P1).allowed[0]; tap(a,fields(a)); }
      await refreshStatus();
      return { E1, T1, done: now(), TALA: TALA.toUpperCase(), MICT: MICT.toUpperCase(), today: fmt_(new Date(),'MMM d, yyyy') }; }, MID);
    await d.click('.tabs button[data-go="trips"]'); await d.waitForSelector('#pendingList button[data-i]');
    await d.click('#pendingList button[data-i]'); await d.waitForSelector('#rpBudget');

    // ---- the trip report: the fixed expenses of the trip are shown, the driver types only what is liquidated
    ok(C.done==='Container Dropped' && await d.isVisible('#rpFixed') && await dt('#rpFixedAmt')==='₱310.00' && /Fixed na gastos ng byaheng ito/.test(await dt('#rpFixed')) &&
       /Galing sa rate matrix ng opisina\. Hindi na kailangan ng resibo\. Kasama na ito sa bilang ng nagastos mo\./.test(await dt('#rpFixed')) &&
       /Ilagay dito ang mga gastos na may resibo\. Huwag nang isama ang fixed na gastos sa ibaba\./.test(await dt('#rpLiqHint')) && await dt('#rpAll')==='₱310.00' && await d.isHidden('#rpBal'),
       'the trip report shows "Fixed na gastos ng byaheng ito" ₱310.00 from the rate matrix, with no receipt asked, and asks only for the expenses to liquidate');
    ok(/Mga gastos na ili-liquidate \(toll, parking, lift on\/off, atbp\.\)/.test(await dt('#sheetRoot .sheet')) && /Gastos na ili-liquidate ?₱0\.00/.test(await dt('#sheetRoot .sheet')) && /Kabuuan \(fixed \+ ili-liquidate \+ diesel\)/.test(await dt('#sheetRoot .sheet')),
       'the two kinds have their own lines: "Gastos na ili-liquidate" and the total of fixed, liquidated and diesel');
    await d.fill('#rpBudget','800');
    const bal1 = await dt('#rpBal');
    await d.fill('#rpExp input[data-k="purpose"]','Toll (cash)'); await d.fill('#rpExp input[data-k="amount"]','150');
    const bal2 = await dt('#rpBal'), all2 = await dt('#rpAll'), tot2 = await dt('#rpTotal');
    await d.fill('#rpDiesel','400');
    const bal3 = await dt('#rpBal'), cls3 = await d.getAttribute('#rpBal','class');
    await d.fill('#rpDiesel','');
    ok(bal1==='Sobra sa budget (ibabalik): ₱490.00' && tot2==='₱150.00' && all2==='₱460.00' && bal2==='Sobra sa budget (ibabalik): ₱340.00' && bal3==='Abono mo (idadagdag sa sahod): ₱60.00' && /over/.test(cls3) && await dt('#rpBal')==='Sobra sa budget (ibabalik): ₱340.00',
       'with a budget of 800 the form counts as it is typed: 490 left with the fixed expenses alone, 340 after a toll of 150, and an abono of 60 when diesel of 400 is added (' + bal1 + ' / ' + bal2 + ' / ' + bal3 + ')');
    await d.locator('#rpBal').scrollIntoViewIfNeeded(); await dq(); await d.screenshot({path:'shots/84-trip-report-fixed-and-liquidated.png'});
    await d.click('#rpGo'); await d.waitForFunction(()=>!document.getElementById('rpGo')); await d.waitForSelector('#tripList .tr-fx');
    const sent = await dt('#tripList .item');
    const rowRep = await d.evaluate((t)=>{ const r=__DB.getSheetByName('TRIP REPORTS').rows, h=r[0], x=r.filter(y=>y[h.indexOf('TRIP ID')]===t)[0]; return { fixed:x[h.indexOf('FIXED EXPENSES')], total:x[h.indexOf('TOTAL EXPENSES')], last:h[h.length-1], col:h.indexOf('FIXED EXPENSES') }; }, C.T1);
    ok(/Fixed na gastos ₱310\.00 · na-liquidate ₱150\.00/.test(sent) && rowRep.fixed===310 && rowRep.col===28,
       'sent: "Mga na-submit na byahe" says fixed ₱310.00 and liquidated ₱150.00, and the report keeps the 310 in its own column FIXED EXPENSES (the 29th): ' + sent.slice(-80));

    // ---- Sahod and the payslip
    await dq(); await d.click('.tabs button[data-go="pay"]'); await d.waitForSelector('#payBody span[data-fx="fixed"]');
    const pay = await dt('#payBody .card');
    ok(await dt('#payBody span[data-fx="fixed"]')==='₱310.00' && await dt('#payBody span[data-fx="liq"]')==='₱150.00' && /Natanggap na budget ?₱800\.00/.test(pay) && /Fixed na gastos ?₱310\.00 ?Na-liquidate na gastos at diesel ?₱150\.00/.test(pay) && /Bawas: sobrang budget ?[−-]₱340\.00/.test(pay),
       'Sahod: the week says the budget received (800), the fixed expenses (310), what was liquidated (150), and 340 of excess budget to give back');
    await d.locator('#payBody span[data-fx="fixed"]').first().scrollIntoViewIfNeeded(); await d.screenshot({path:'shots/85-sahod-fixed-and-liquidated.png'});
    await d.click('#payBody button[data-slip]'); await d.waitForSelector('#slipBox table.ps-data');
    const ths = await d.$$eval('#slipBox table.ps-data th', a=>a.map(x=>x.textContent.trim()));
    const tds = await d.$$eval('#slipBox table.ps-data tr:nth-child(2) td', a=>a.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
    ok(ths.join('|')==='DATE|CONTAINER|SIZE|PICK-UP|DROP-OFF|RATE|RECEIVED BUDGET|FIXED EXPENSES|LIQUIDATED EXPENSES|EXCESS BUDGET|ABONO',
       'the payslip: the 4th column is PICK-UP and the 5th DROP-OFF, and the expenses stand in two columns beside the received budget: ' + ths.join(' | '));
    ok(tds[1]===C.E1 && tds[3]===C.TALA && tds[4].indexOf(C.MICT)===0 && /800\.00/.test(tds[6]) && /310\.00/.test(tds[7]) && /150\.00/.test(tds[8]) && /340\.00/.test(tds[9]),
       'the row of the trip says where the container was picked up (Tala) and dropped off (MICT), 800 received, 310 fixed, 150 liquidated, 340 excess: ' + tds.slice(3,10).join(' | '));
    await d.evaluate(()=>{ const sc=document.querySelector('#slipBox .ps-scroll'), th=sc.querySelectorAll('th')[3]; sc.scrollLeft=Math.max(0, th.offsetLeft-6); sc.scrollIntoView({block:'center'}); });
    await d.screenshot({path:'shots/86-payslip-pickup-dropoff.png'});
    await d.click('#slipNo'); await d.waitForFunction(()=>!document.getElementById('slipNo'));

    // ---- cash advance: the request asks for the GCash number
    await d.click('#caBtn'); await d.waitForSelector('#caAmt');
    const caSheet = await dt('#sheetRoot .sheet');
    ok(await d.isVisible('#caGc') && (await d.inputValue('#caGc'))==='' && /GCash number na padadalhan(?! \(optional\))/.test(caSheet) && /Dito ipapadala ng opisina ang cash advance\. Makikita mo sa chat ang resibo ng GCash kapag naipadala na\./.test(await dt('#caGcHint')),
       'the sheet "Humingi ng cash advance" has a field for the GCash number the money is sent to');
    await d.fill('#caAmt','1500'); await d.fill('#caWhy','Pambayad sa ospital'); await d.click('#caGo'); await d.waitForTimeout(250);
    ok(await d.isVisible('#caGo') && await said(/Ilagay ang GCash number na padadalhan\./), 'without the number the request is not sent');
    await dq(); await d.fill('#caGc','12345'); await d.click('#caGo'); await d.waitForTimeout(250);
    ok(await d.isVisible('#caGo') && await said(/Ang GCash number ay 11 digits at nagsisimula sa 09\./), 'a number that is not a mobile number is not taken');
    await dq(); await d.fill('#caGc','+63 917 555 0101'); await d.screenshot({path:'shots/87-cash-advance-gcash-number.png'});
    await d.click('#caGo'); await d.waitForFunction(()=>!document.getElementById('caGo')); await d.waitForSelector('#caList .ca-gc');
    const req = await dt('#caList .item');
    const S = await d.evaluate(()=>{ const c=boardData(__hr).ca.filter(x=>x.driver==='JUAN DELA CRUZ'&&x.status==='PENDING')[0];
      return { id:c.id, gcash:c.gcash, amount:c.amount, logged: __DB.getSheetByName('DRIVER ACTIVITY').rows.concat(__viber||[]).some(r=>/0917 ?555 ?0101/.test(JSON.stringify(r))) }; });
    ok(/₱1,500\.00 ?NAGHIHINTAY ?Pambayad sa ospital ?GCash: 09175550101/.test(req) && await said(/Naipadala ang request\. Hintayin ang sagot ng opisina\./) && S.gcash==='09175550101' && S.amount===1500 && S.logged===false,
       'typed as +63 917 555 0101 it is kept as 09175550101: the driver\'s list and the office\'s list say it; the activity log and Viber do not: ' + req.slice(0,90));

    // ---- the office sends it by GCash and adds the photo of the transaction
    await dq();
    const A = await d.evaluate((p)=>{ const cv=document.createElement('canvas'); cv.width=220; cv.height=320; const x=cv.getContext('2d'); x.fillStyle='#0b6bcb'; x.fillRect(0,0,220,320); x.fillStyle='#fff'; x.fillRect(20,30,180,12); x.fillRect(20,70,120,10); x.fillRect(20,110,150,10); x.fillRect(20,220,180,40);
      __ocrText='GCash\nSent via GCash\nJU**N D.\n+63 917 555 0101\nAmount 1,500.00\nTotal Amount Sent ₱1,500.00\nRef No. 9917 555 000111\n'+p.today+' 2:15 AM';
      const r=boardDecideCA(__hr,p.id,true,'1500','Ingat sa byahe',{method:'GCASH',gcash:'',ref:'',photo:{data:cv.toDataURL('image/jpeg',0.8),type:'image/jpeg'}});
      const other=loginUser('2c-0002','000000').token; let no=''; try{ getMyCaProof(other,p.id); }catch(e){ no=e.message; }
      return { ok:r.ok, check:r.check, proof:r.proof, chat:r.chat, ref:r.ref, no, week:getMyPay(app.token).thisWeek.cashAdvance }; }, { id:S.id, today:C.today });
    ok(A.ok===true && /^MATCHES \(amount, GCash number, date, reference no\.\)$/.test(A.check) && A.proof===true && A.chat===true && A.ref==='9917555000111' && A.week===1500 && /Hindi makita ang request/.test(A.no),
       'the office approves with the photo of the GCash transaction: read and found to match, kept as proof, counted as 1,500 of cash advance this week; another driver cannot open it (' + A.check + ')');
    await d.evaluate(()=>{ loadPay(); return loadCA(); }); await d.waitForSelector('#caList .ca-proof');
    const appr = await dt('#caList .item');
    ok(/₱1,500\.00 ?APRUBADO ?Pambayad sa ospital ?Ipinadala sa GCash 09175550101 · Ref\. no\. 9917555000111/.test(appr) && /Opisina: Ingat sa byahe/.test(appr) && /🧾 Tingnan ang resibo/.test(appr),
       'the driver\'s request says APRUBADO, the GCash number it was sent to, the reference no., and has the button "Tingnan ang resibo": ' + appr.slice(0,110));
    await d.locator('#caList .ca-proof').scrollIntoViewIfNeeded(); await d.screenshot({path:'shots/88-cash-advance-approved-resibo.png'});
    await d.click('#caList .ca-proof'); await d.waitForSelector('#fvBody img, #fvBody canvas, #fvBody .fv-note');
    await d.waitForFunction(()=>!!document.querySelector('#fvBody img') || !!document.querySelector('#fvBody canvas'), null, {timeout:8000}).catch(()=>{});
    ok(await dt('#fvTitle')==='Resibo ng cash advance · ₱1,500.00' && !!(await d.$('#fvBody img, #fvBody canvas')), 'the button opens the photo of the GCash transaction inside the app');
    await d.click('#fvClose');
    await d.waitForFunction(()=>/[−-]₱1,500\.00/.test(document.getElementById('payBody').textContent));
    ok(/Bawas: cash advance ?[−-]₱1,500\.00/.test(await dt('#payBody .card')), 'Sahod deducts the 1,500 as cash advance this week');

    // ---- the driver has it as a message of the office in the chat, with the photo
    await d.click('#chatFab'); await d.waitForSelector('.gc-conv[data-room="DEPT:HR"]');
    const unread = await d.waitForSelector('.gc-conv[data-room="DEPT:HR"].unread', {timeout:8000}).then(()=>true, ()=>false);
    await d.click('.gc-conv[data-room="DEPT:HR"]'); await d.waitForFunction(()=>/Aprubado at naipadala ang cash advance mo/.test(document.getElementById('chatBox').textContent));
    await d.waitForSelector('#chatBox .msg-img', {timeout:8000}).catch(async()=>{ const ph=await d.$('#chatBox .msg-photo'); if(ph){ await ph.click(); await d.waitForSelector('#chatBox .msg-img, #chatViewer img', {timeout:8000}).catch(()=>{}); } });
    const box = await dt('#chatBox');
    ok(unread && /Aprubado at naipadala ang cash advance mo: ₱1,500\.00 sa GCash 09175550101\./.test(box) && /Reference no\.: 9917555000111/.test(box) && /Ibabawas ito sa sahod ngayong linggo\./.test(box) && /Note ng opisina: Ingat sa byahe/.test(box) && !!(await d.$('#chatBox .msg-img, #chatViewer img')),
       'the chat with the office has the message: approved and sent, the amount, the GCash number, the reference no., with the photo of the transaction');
    if (await d.$('#chatViewer')) await d.click('#chatViewer');
    await d.waitForTimeout(300); await d.screenshot({path:'shots/89-cash-advance-proof-in-chat.png'});
    await d.click('#chatClose2'); await d.waitForFunction(()=>!document.getElementById('chatBox'));

    // ---- the next request starts with the same number
    await d.click('#caBtn'); await d.waitForSelector('#caAmt');
    ok((await d.inputValue('#caGc'))==='09175550101', 'the next request starts with the GCash number of the last one');
    await d.click('#caNo');
    console.log('ERRORS (expenses and cash advance)', JSON.stringify(derrs));
    ok(derrs.length===0, 'no page error, and no request was refused');
    await c18.close(); }

  // ================= December 10, second part: the budget question at the start of a trip, the planner's container details locked at Container Out, the seal no., EIR proofs of return, short names of places =================
  { const c19 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c19.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__eirProofs=true; window.__planLock=true; window.__budgetAsk=true; window.__short=true; });
    const d = await c19.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(400);
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const dq = async()=>{ await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{}); };
    const dt = async(sel)=>(await d.textContent(sel)).replace(/\s+/g,' ').trim();
    const said = re=>d.evaluate((src)=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>new RegExp(src).test(t.textContent)), re.source);
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGN49uwOSYhhVMOohuGrAQCKD6gfFixt8QAAAABJRU5ErkJggg==','base64');
    const pick = async(sel)=>{ const [f] = await Promise.all([d.waitForEvent('filechooser'), d.click(sel)]); await f.setFiles({ name:'photo.png', mimeType:'image/png', buffer: png }); await PPU(d); };
    ok(await d.evaluate(()=>POR_EIR_PROOFS===true && PLAN_DETAILS_LOCKED===true && SEAL_NO_REQUIRED===true && BUDGET_ASK_AT_START===true && BUDGET_LOCKED===true && PLACE_SHORT===true && app.init.planLocked===true && app.init.sealRule===true &&
        app.init.budgetAsk===true && app.init.budgetLocked===true && app.init.por.eir===true && app.init.short.yard==='TCSI' && app.init.stale===false && app.init.build===APP_BUILD),
       'as delivered: EIR proofs, the locked details of the planner, the seal no. rule, the budget question and the short names are on, and the app knows its version');

    // ---- the office sends a Hustling return of an empty from the yard to MICT, with its container, size and shipping line
    const C = await d.evaluate(async()=>{
      POR_PAY_HOLD=false; __props.INCOMING_SHEET_ID='OFF'; propsStale_();
      const br=__DB.getSheetByName('BILLING RATES'); if(br) br.rows.length=1;
      const TALA=TALA_YARD_NAME, MICT=PORTS[0], P1='NAA 1234';
      window.__adm=officeLogin('dispatch','test-pass-1').token; window.__hr=officeLogin('hr1','test-pass-3').token; window.__tok=loginUser('2c-0001','secret1').token;
      boardTruckWorkSet(__adm,P1,'HUSTLING');
      const add=boardHustlingMovesAdd(__hr);
      const cno=(pre,n)=>{ const t=pre+String(n).padStart(6,'0'); let v=10, map={}; for(const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){ map[ch]=v; v++; if(v%11===0) v++; }
        let sum=0; for(let i=0;i<10;i++) sum+=(/\d/.test(t[i])?+t[i]:map[t[i]])*Math.pow(2,i); return t+(sum%11%10); };
      let q=0; window.__tap=(st,x)=>recordStatus(Object.assign({token:__tok,plate:P1,status:st,qid:'d10b'+(++q)+'-'+Date.now(),lat:14.6,lon:120.97,at:new Date().toISOString()},x||{}));
      window.__now=()=>getLatestStatus(__tok,P1).status;
      window.__until=(st)=>{ for(let i=0;i<16&&__now()!==st;i++){ const a=getLatestStatus(__tok,P1).allowed[0]; __tap(a,{receivedBy:'Rod Santos',noPhotoReason:'Sira ang camera',emptyReturnTo:TALA}); } return __now()===st; };
      window.__srow=(h)=>{ const r=__DB.getSheetByName('DRIVER STATUS').rows; return r[r.length-1][r[0].indexOf(h)]; };
      const cA=cno('MSKU',910001), cB=cno('TGHU',910002), cC=cno('HLXU',910003);
      if(__now() && __now()!=='Standby' && !/Dropped|Garage/.test(__now())) __until('Container Dropped');
      const dA=boardCreateDispatch(__adm,{plate:P1,work:'HUSTLING',tripType:'TALA_PORT',pickup:TALA,drop:MICT,containerNo:cA,size:'40',shippingLine:'Sample Line'});
      await refreshStatus(); await loadInbox();
      return { cA, cB, cC, dA:dA.id, added:add.added, TALA:TALA.toUpperCase(), MICT:MICT.toUpperCase(), P1 }; });
    await d.waitForSelector('#dispatchCard:not([hidden]) #adGo');
    const card = await dt('#dispatchCard');
    ok(C.added>0 && /TCSI → MICT/.test(card) && /mula sa TCSI/.test(card) && !/TALA CONTAINER YARD|MANILA INTERNATIONAL|Tala/.test(card) && new RegExp('Container: '+C.cA+" · 40' · SAMPLE LINE").test(card),
       'the trip the office sent shows its places by their short names: "TCSI → MICT", and "mula sa TCSI": ' + card.slice(0,150));
    await d.screenshot({path:'shots/90-trip-card-short-names.png'});

    // ---- "Simulan ang byahe": the budget of the trip must be answered first
    await d.click('#adGo'); await d.waitForSelector('#lockBg #baYes');
    const ask = await dt('#lockBg');
    ok(await dt('#baAmt')==='₱200.00' && /Budget ng byaheng ito/.test(ask) && /Ayon sa rate matrix ng opisina/.test(ask) && /Natanggap mo ba ang budget na ito\?/.test(ask) && /Oo, natanggap ko/.test(ask) && /Hindi ko pa natatanggap/.test(ask),
       'at "Simulan ang byahe" a question covers the screen: the budget of the trip (₱200.00, from the rate matrix), yes or no');
    await d.mouse.click(6, 6); await d.mouse.click(380, 830); await d.keyboard.press('Escape');
    const stuck = await d.evaluate(async()=>{ openSheet('<p id="probe">another sheet</p>'); await new Promise(r=>setTimeout(r,60));
      const bg=document.getElementById('lockBg'), r=bg.querySelector('.lock-sheet').getBoundingClientRect(), top=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2);
      const out={ there:!!bg, onTop:!!top && bg.contains(top), started: dispatchList_().find(x=>x.status==='ASSIGNED')!==undefined, st: (app.st&&app.st.tripType)||'' }; closeSheet(); return out; });
    ok(stuck.there && stuck.onTop && stuck.started && stuck.st!=='TALA_PORT', 'a tap beside it, the Escape key or another sheet do not put it aside, and the trip has not started');
    await d.screenshot({path:'shots/91-budget-question-at-start.png'});
    await d.click('#baNo'); await d.waitForFunction(()=>!document.getElementById('lockBg') && app.st && app.st.tripType==='TALA_PORT');
    const N = await d.evaluate((id)=>{ const x=dispatchList_().find(q=>q.id===id); return { asked:x.budgetAsked, said:x.budgetSaid, act: __DB.getSheetByName('DRIVER ACTIVITY').rows.map(r=>r.join(' | ')).filter(t=>/Budget NOT received/.test(t)).length, st: __now() }; }, C.dA);
    ok(N.asked===200 && N.said==='NO' && N.act===1 && /Pickup/.test(N.st), '"Hindi" starts the trip too: the answer is kept with the trip (200, NO) and the office reads it in the activity of the driver');

    // ---- Container Out of an empty: the details of the planner are locked, no seal no., the photo confirms the container
    await d.evaluate(async()=>{ __until('At Pickup'); await refreshStatus(); });
    await dq(); await d.click('#nextBtns button'); await d.waitForSelector('#coGo');
    const L = await d.evaluate(()=>{ const g=id=>document.getElementById(id); return { ro:g('coNo').readOnly, val:g('coNo').value, lineRo:g('coLine').readOnly, line:g('coLine').value,
      sizes:Array.prototype.map.call(document.querySelectorAll('#coSize button'), b=>b.textContent+(b.disabled?' locked':'')+(b.classList.contains('on')?' on':'')).join(' | '),
      sealHidden:g('coSealBox').hidden, trailer:g('coTrailer').offsetParent!==null, note:g('coLockNote').textContent, sub:document.querySelector('#sheetRoot .sheet .sub').textContent }; });
    ok(L.ro===true && L.val===C.cA && L.lineRo===true && L.line==='SAMPLE LINE' && /40' locked on/.test(L.sizes) && /20' locked \|/.test(L.sizes) && L.sealHidden===true && L.trailer===true &&
       /🔒 Galing sa planner: container no\., size, shipping line\./.test(L.note) && /Iba ang container na ibinigay sa iyo\?/.test(L.note) && /hindi na ito tina-type\. Kunan ng litrato ang container para makumpirma na tama/.test(L.sub),
       'Container Out of an assigned trip: container no., size and shipping line are locked ("Galing sa planner"), an empty container has no seal no. field, the trailer / chassis no. stays (' + L.sizes + ')');
    await d.click('#coGo');
    ok(await d.isVisible('#coGo') && await said(/Kunan muna ang litrato ng container/), 'the photo of the container is still needed');
    await dq(); await d.evaluate((c)=>{ window.__ocrText='MAERSK\n'+c.slice(0,4)+' '+c.slice(4,10)+' '+c.slice(10)+'\n45G1'; }, C.cA);
    await pick('#coCAdd'); await d.waitForSelector('#coSame');
    ok(new RegExp('✓ Kumpirmado: tugma ang litrato sa container ng byahe \\('+C.cA+'\\)').test(await dt('#coRead')), 'the photo is read and confirms the container of the trip: ' + await dt('#coRead'));
    await d.screenshot({path:'shots/92-container-out-locked-photo-confirms.png'});
    await d.click('#coGo'); await d.waitForFunction(()=>!document.getElementById('coGo') && app.st && app.st.status==='Container Out');
    const R1 = await d.evaluate(()=>({ no:__srow('CONTAINER NO.'), size:String(__srow('SIZE')), line:__srow('SHIPPING LINE'), seal:__srow('SEAL NO.'), notes:__srow('NOTES'), photo:!!__srow('CONTAINER PHOTO'), ver:__srow('APP VERSION'), build:APP_BUILD }));
    ok(R1.no===C.cA && R1.size==='40' && R1.line==='SAMPLE LINE' && R1.seal==='' && R1.notes==='' && R1.photo && R1.ver===R1.build && R1.build>=55, 'saved as the planner gave it, with the photo and no seal no.; the status carries the version of the app (' + R1.ver + ')');

    // ---- the pick-up of a loaded container at MICT: the question is answered yes; the photo shows another container; a loaded container needs its seal no.
    const C2 = await d.evaluate(async(c)=>{ __until('Container Dropped');
      const dB=boardCreateDispatch(__adm,{plate:c.P1,work:'HUSTLING',tripType:'PORT_TALA',pickup:PORTS[0],containerNo:c.cB,size:'20',shippingLine:'Sample Line'});
      await refreshStatus(); await loadInbox(); return { dB:dB.id, t1:dispatchList_().find(x=>x.id===c.dA).tripId }; }, C);
    await d.waitForSelector('#dispatchCard:not([hidden]) #adGo');
    const card2 = await dt('#dispatchCard');
    await dq(); await d.click('#adGo'); await d.waitForSelector('#lockBg #baYes'); await d.click('#baYes');
    await d.waitForFunction(()=>!document.getElementById('lockBg') && app.st && app.st.tripType==='PORT_TALA');
    const Y = await d.evaluate((id)=>{ const x=dispatchList_().find(q=>q.id===id); return { asked:x.budgetAsked, said:x.budgetSaid, st:__now() }; }, C2.dB);
    const stCard = await dt('#statusCard');
    ok(/MICT → TCSI/.test(card2) && Y.asked===200 && Y.said==='YES' && Y.st==='At Pickup' && /MICT/.test(stCard) && /TCSI/.test(stCard) && !/TALA CONTAINER YARD|MANILA INTERNATIONAL/.test(stCard),
       'the pick-up at MICT shows as "MICT → TCSI"; "Oo" is kept with the trip (200, YES), and the status card names the places by their short names');
    await dq(); await d.click('#nextBtns button'); await d.waitForSelector('#coGo');
    ok(await d.isVisible('#coSeal') && /Seal no\. \(kailangan: loaded ang container\)/.test(await dt('#coSealBox')) && (await d.inputValue('#coNo'))===C.cB, 'Container Out of a loaded container has the seal no. field, marked as needed');
    await d.evaluate((c)=>{ window.__ocrText='HAPAG\n'+c.slice(0,4)+' '+c.slice(4,10)+' '+c.slice(10)+'\n22G1'; }, C.cC);
    await pick('#coCAdd'); await d.waitForSelector('#coWrong');
    const diff = await dt('#coRead');
    ok(new RegExp('Huwag ituloy\\. Nabasa sa litrato: '+C.cC+', iba sa naka-assign na '+C.cB).test(diff) && /Mali ang container na naipatong sa akin/.test(diff) && !(await d.$('#coUse')) && (await d.inputValue('#coNo'))===C.cB,
       'update 74: a photo that shows another container blocks the step, with "Mali ang container na naipatong sa akin": ' + diff.slice(0,150));
    await d.locator('#coWrong').scrollIntoViewIfNeeded({timeout:5000}).catch(()=>{}); await d.screenshot({path:'shots/d86-wrong-container.png'});
    await d.click('#coGo');
    ok(await d.isVisible('#coGo') && await said(/Hindi tugma ang container sa litrato/), 'Container Out is not saved while the photo shows another container');
    await d.click('#coWrongBtn'); await d.waitForSelector('#coWcWait');
    const W = await d.evaluate(()=>{ const r=__DB.getSheetByName('DRIVER FLAGS').rows; return { n:r.length-1, last:r[r.length-1] }; });
    ok(W.n>=1 && W.last[2]==='CONTAINER' && W.last[7]===C.cB && W.last[8]===C.cC && W.last[12]==='OPEN' && await said(/Naipaalam sa dispatch/), 'pressed: the board gets the report (DRIVER FLAGS: the assigned number and the one on the photo), and the driver waits for the answer');
    await d.locator('#coWrong').scrollIntoViewIfNeeded({timeout:5000}).catch(()=>{}); await d.screenshot({path:'shots/d87-wrong-container-sent.png'});
    await d.click('#coGo'); ok(await d.isVisible('#coGo'), 'still blocked while dispatch has not answered');
    await d.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token, f=boardData(t).flags.open.find(x=>x.kind==='CONTAINER'); boardContainerAnswer(t,f.id,'USE','gamitin na'); });
    await d.click('#coWcChk'); await d.waitForSelector('#coWcOk');
    const U = await d.evaluate(()=>({ ro:document.getElementById('coNo').readOnly, val:document.getElementById('coNo').value, note:document.getElementById('coLockNote').textContent, sizeOpen:!document.querySelector('#coSize button').disabled, lineRo:document.getElementById('coLine').readOnly, ok:document.getElementById('coWcOk').textContent }));
    ok(U.ro===false && U.val===C.cC && U.sizeOpen && U.lineRo===false && new RegExp('ituloy gamit ang '+C.cC).test(U.ok) && new RegExp('Iba ang container sa plano \\(naka-assign: '+C.cB+'\\)\\. Ipapaalam ito sa opisina\\.').test(U.note),
       'dispatch answers "use the container on the photo": its number is taken, size and shipping line open');
    await d.click('#coSize button[data-v="40"]'); await d.fill('#coLine','Other Line');
    await d.click('#coGo');
    ok(await d.isVisible('#coGo') && await said(/Ilagay ang seal no\. ng loaded na container\./), 'a loaded container is not saved without its seal no.');
    await dq(); await d.fill('#coSeal','SL-778899'); await d.locator('#coSeal').scrollIntoViewIfNeeded(); await d.screenshot({path:'shots/93-container-out-other-container-seal.png'});
    await d.click('#coGo'); await d.waitForFunction(()=>!document.getElementById('coGo') && app.st && app.st.status==='Container Out');
    const R2 = await d.evaluate(()=>({ no:__srow('CONTAINER NO.'), size:String(__srow('SIZE')), line:__srow('SHIPPING LINE'), seal:__srow('SEAL NO.'), notes:__srow('NOTES'),
      act:__DB.getSheetByName('DRIVER ACTIVITY').rows.map(r=>r.join(' | ')).filter(t=>/NOT the container of the plan/.test(t)).length }));
    ok(R2.no===C.cC && R2.size==='40' && R2.line==='OTHER LINE' && R2.seal==='SL-778899' && R2.notes==='Iba sa plano ang container: '+C.cB+' ang naka-assign' && R2.act===1,
       'saved with the container the driver was given, its seal no., and a note of the planned number; the office reads it in the activity of the driver');

    // ---- trip reports: the budget is not typed
    await d.evaluate(async()=>{ __until('Container Dropped'); await refreshStatus(); await loadPending(); });
    await d.click('.tabs button[data-go="trips"]'); await d.waitForSelector('#pendingList button[data-i]');
    const i1 = await d.evaluate((c)=>app.pending.findIndex(x=>x.containerNo===c), C.cA);
    await d.click('#pendingList button[data-i="'+i1+'"]'); await d.waitForSelector('#rpBudget');
    const B1 = await d.evaluate(()=>({ ro:document.getElementById('rpBudget').readOnly, val:document.getElementById('rpBudget').value, lock:document.getElementById('rpBudgetLock').textContent, ask:document.getElementById('rpBgAsk').textContent }));
    ok(B1.ro===true && B1.val==='0' && /Hindi na tina-type ang budget\. Sagutin sa ibaba kung natanggap mo ito\./.test(B1.lock) && /Natanggap mo ba ang budget na ₱200\.00 ng byaheng ito\?/.test(B1.ask),
       'the trip report of the return: "Budget na natanggap" is locked, and what was answered "no" at the start is asked once more');
    await d.locator('#rpGo').scrollIntoViewIfNeeded(); await d.click('#rpGo');
    ok(await d.isVisible('#rpGo') && await said(/Sagutin muna: natanggap mo ba ang budget na ₱200\.00 ng byaheng ito\?/), 'the report is not sent before that is answered');
    await dq(); await d.click('#rpBgAsk button[data-v="1"]');
    ok((await d.inputValue('#rpBudget'))==='200' && await d.$eval('#rpBgAsk button[data-v="1"]', e=>e.classList.contains('on')), '"Oo" puts the 200 in the locked field');
    await d.locator('#rpBudget').scrollIntoViewIfNeeded(); await d.screenshot({path:'shots/94-trip-report-budget-locked.png'});
    await d.click('#rpGo'); await d.waitForFunction(()=>!document.getElementById('rpGo'));
    const T1 = await d.evaluate((id)=>{ const r=__DB.getSheetByName('TRIP REPORTS').rows; return { budget:r[r.length-1][16], said:dispatchList_().find(q=>q.id===id).budgetSaid }; }, C.dA);
    await d.waitForSelector('#pendingList button[data-i]'); await dq();
    await d.click('#pendingList button[data-i]'); await d.waitForSelector('#rpBudget');
    const B2 = await d.evaluate(()=>({ ro:document.getElementById('rpBudget').readOnly, val:document.getElementById('rpBudget').value, lock:document.getElementById('rpBudgetLock').textContent, ask:!!document.getElementById('rpBgAsk') }));
    await d.click('#rpGo'); await d.waitForFunction(()=>!document.getElementById('rpGo'));
    const T2 = await d.evaluate(()=>{ const r=__DB.getSheetByName('TRIP REPORTS').rows; return r[r.length-1][16]; });
    ok(T1.budget===200 && T1.said==='YES' && B2.ro===true && B2.val==='200' && B2.ask===false && /Ito ang budget na kinumpirma mong natanggap para sa byaheng ito\. Hindi na ito tina-type\./.test(B2.lock) && T2===200,
       'the report of the return is saved with 200; the report of the pick-up shows the 200 confirmed at its start, locked, with nothing to answer, and is saved with 200');

    // ---- Aking Byahe: the EIR proofs of the two trips
    await d.evaluate(()=>loadReturns()); await d.waitForSelector('#porAsk .eir-item');
    const P = await d.evaluate(()=>{ const g=id=>document.getElementById(id), items=Array.prototype.map.call(document.querySelectorAll('#porAsk .eir-item'), e=>e.textContent.replace(/\s+/g,' ').trim());
      return { items, hint:g('porHint').textContent, afterPending: !!(g('pendingList').compareDocumentPosition(g('porCard')) & 4), beforeDone: !!(g('porCard').compareDocumentPosition(g('tripList')) & 4), n:items.length }; });
    const out = P.items.filter(t=>/Outgoing/.test(t))[0]||'', inc = P.items.filter(t=>/Incoming/.test(t))[0]||'';
    ok(P.n===2 && P.afterPending && P.beforeDone && /2 byahe ang wala pang EIR proof\./.test(P.hint) && new RegExp(C.cA).test(out) && /Proof of Destination: MT Return EIR ?Proof of TCSI: Outgoing EIR/.test(out) && /TCSI → MICT/.test(out) &&
       new RegExp(C.cC).test(inc) && /Proof of Loaded Pickup EIR ?Proof of TCSI: Incoming EIR/.test(inc) && /Ipasa ang EIR proof/.test(inc),
       'Aking Byahe has the Proof of Return card under "Kailangan ng trip report": the Outgoing trip asks for the MT Return EIR and the Outgoing EIR, the Incoming trip for the Loaded Pickup EIR and the Incoming EIR');
    await d.locator('#porCard').scrollIntoViewIfNeeded(); await dq(); await d.screenshot({path:'shots/95-aking-byahe-eir-proofs.png'});
    const oi = await d.evaluate(()=>Array.prototype.findIndex.call(document.querySelectorAll('#porAsk .eir-item'), e=>/Outgoing/.test(e.textContent)));
    await d.click('#porAsk .eir-item:nth-child('+(oi+1)+') button[data-eir]'); await d.waitForSelector('#eirGo');
    const sheet = await dt('#sheetRoot .sheet');
    ok(/EIR proof · Outgoing/.test(sheet) && /1\. Proof of Destination: MT Return EIR/.test(sheet) && /2\. Proof of TCSI: Outgoing EIR/.test(sheet) && /Walang pirma na kailangan/.test(sheet) && !(await d.$('#porSig')),
       'its sheet asks for one photo for each of the two proofs, and for no signature');
    await d.locator('#eirGo').scrollIntoViewIfNeeded(); await d.click('#eirGo');
    ok(await d.isVisible('#eirGo') && await said(/Kunan ng litrato ang Proof of Destination: MT Return EIR, o isulat kung bakit wala\./), 'a proof with no photo and no reason is asked for');
    await dq(); await d.fill('[data-why="0"]','Nawala ang papel'); await d.fill('[data-why="1"]','Walang ibinigay ang guard'); await d.click('#eirGo');
    ok(await d.isVisible('#eirGo') && await said(/Kailangan ng kahit isang litrato ng EIR\./), 'reasons alone are not enough: at least one photo');
    await dq(); await pick('[data-ph="0"] .addphoto'); await d.waitForSelector('[data-ph="0"] .thumb');
    await d.fill('[data-no="0"]','e-12345');
    ok(await d.isHidden('[data-why="0"]') && await d.isVisible('[data-why="1"]'), 'with its photo a proof no longer asks why');
    await d.locator('[data-ph="0"]').scrollIntoViewIfNeeded(); await d.screenshot({path:'shots/96-eir-proof-outgoing.png'});
    await d.click('#eirGo'); await d.waitForFunction(()=>!document.getElementById('eirGo'), null, {timeout:20000});
    await d.waitForFunction(()=>document.querySelectorAll('#porAsk .eir-item').length===1);
    const S1 = await d.evaluate(()=>{ const r=__DB.getSheetByName('PROOF OF RETURN').rows, h=r[0], l=r[r.length-1], c=k=>l[h.indexOf(k)];
      return { kind:c('KIND'), proofs:c('PROOFS'), docs:c('DOCUMENTS'), nos:c('DOC NUMBERS'), recv:c('RECEIVED BY'), photos:c('PHOTOS'), pdf:!!c('PDF'), done:document.querySelector('#porList .item').textContent.replace(/\s+/g,' ').trim() }; });
    ok(S1.kind==='OUTGOING' && S1.proofs==='Proof of Destination: MT Return EIR: photo, EIR no. E-12345 | Proof of TCSI: Outgoing EIR: no photo (Walang ibinigay ang guard)' && S1.docs==='MT Return EIR, Outgoing EIR' && S1.recv==='' && S1.photos===1 && S1.pdf &&
       /NAIBALIK/.test(S1.done) && /Outgoing · MT Return EIR, Outgoing EIR · MT Return EIR E-12345/.test(S1.done) && /PDF/.test(S1.done),
       'saved: kind OUTGOING, the photo with its EIR no., the reason of the proof without a photo, one PDF made on the phone, no receiver; the trip is listed as returned: ' + S1.done.slice(0,100));
    // a trip of another kind (a delivery) is still handed over with the signature, beside the trip that owes EIR proofs
    await d.evaluate(()=>{ const sh=__DB.getSheetByName('DRIVER STATUS'), h=sh.rows[0], row=sh.rows[sh.rows.length-1].slice(), c=k=>h.indexOf(k);
      row[0]=new Date(); row[c('STATUS')]='Container Dropped'; row[c('TRIP ID')]='2C-DELIVERY-TEST'; row[c('TRIP TYPE')]='PORT_WH'; row[c('PICKUP')]=PORTS[0]; row[c('DROP / CONSIGNEE')]='ABC WAREHOUSE'; row[c('CONTAINER NO.')]='TGHU9300003'; row[c('SAVED AT')]=new Date();
      sh.rows.push(row); window.__extra=sh.rows.length; return loadReturns(); });
    await d.waitForSelector('#porBtn:not([hidden])');
    const H = await dt('#porHint');
    await dq(); await d.click('#porBtn'); await d.waitForSelector('#porGo');
    const HT = await d.$$eval('#porTrips button', bs=>bs.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
    ok(/1 byahe ang wala pang EIR proof\. 1 byahe ang hindi pa naibabalik ang dokumento/.test(H) && HT.length===1 && /TGHU9300003/.test(HT[0]) && await d.isVisible('#porSig'),
       'a delivery is still handed over with the signature: "+ Ibalik ang dokumento" opens its sheet with that trip only, beside the trip that owes EIR proofs: ' + H);
    await d.click('#porNo');
    await d.evaluate(()=>{ __DB.getSheetByName('DRIVER STATUS').rows.splice(window.__extra-1,1); return loadReturns(); }); await d.waitForSelector('#porBtn', { state:'hidden' });
    await dq(); await d.click('#porAsk .eir-item button[data-eir]'); await d.waitForSelector('#eirGo');
    await pick('[data-ph="0"] .addphoto'); await d.waitForSelector('[data-ph="0"] .thumb'); await pick('[data-ph="1"] .addphoto'); await d.waitForSelector('[data-ph="1"] .thumb');
    await d.fill('[data-no="1"]','77001'); await d.click('#eirGo'); await d.waitForFunction(()=>!document.getElementById('eirGo'), null, {timeout:20000});
    await d.waitForFunction(()=>document.querySelectorAll('#porAsk .eir-item').length===0);
    const S2 = await d.evaluate(()=>{ const w=boardReturns(__adm), top=w.rows[0]; return { kind:top.kind, proofs:top.proofs, photos:top.photos, waits:w.waiting.filter(x=>x.driver==='JUAN DELA CRUZ'&&x.kind).length }; });
    ok(S2.kind==='INCOMING' && /^Proof of Loaded Pickup EIR: photo \| Proof of TCSI: Incoming EIR: photo, EIR no\. 77001$/.test(S2.proofs) && S2.photos===2 && S2.waits===0, 'the Incoming trip is saved with its two photos, and the office has both hand-overs: no EIR proof waits any more');

    // ---- short names: a chat message and what is kept stay as written; an older link says so
    const X = await d.evaluate(async()=>{ const m=document.createElement('div'); m.className='msg'; m.textContent='Si Tala ang kasama ko sa TALA CONTAINER YARD'; const n=document.createElement('div'); n.textContent='Papunta sa Tala Yard · TALA WAREHOUSE'; n.title='Port → Tala (storage)';
      document.body.appendChild(m); document.body.appendChild(n); await new Promise(r=>setTimeout(r,80));
      const out={ chat:m.textContent, text:n.textContent, title:n.title, long:placeLong('tcsi'), port:placeLong('MICT'), other:placeLong('ABC Warehouse'), kept:__srow('PICKUP')+' > '+__srow('DROP / CONSIGNEE') }; m.remove(); n.remove();
      __props.APP_BUILD_SEEN=(APP_BUILD+2)+'|'+Date.now(); propsStale_(); app.init=getInitialAppData(app.token); renderHeader(); out.stale=!document.getElementById('staleLine').hidden; out.line=document.getElementById('staleLine').textContent;
      delete __props.APP_BUILD_SEEN; propsStale_(); app.init=getInitialAppData(app.token); renderHeader(); out.fresh=document.getElementById('staleLine').hidden; return out; });
    ok(X.chat==='Si Tala ang kasama ko sa TALA CONTAINER YARD' && X.text==='Papunta sa TCSI Yard · TALA WAREHOUSE' && X.title==='Port → TCSI (storage)' && X.long===C.TALA && X.port.toUpperCase()===C.MICT && X.other==='ABC Warehouse' && X.kept===C.MICT+' > '+C.TALA,
       'only what is shown changes: a chat message keeps its words, a warehouse named TALA its name, TCSI typed in a field is the yard again, and the rows of the sheet keep the full names (' + X.kept + ')');
    ok(X.stale===true && /Luma ang version ng Driver Portal sa link na ito\. Sabihan ang dispatcher/.test(X.line) && X.fresh===true, 'when a newer version has run on another link, the app says its link is old');
    console.log('ERRORS (December 10, second part)', JSON.stringify(derrs));
    ok(derrs.length===0, 'no page error, and no request was refused');
    await c19.close(); }

  // ================= December 10, third part: a trip whose budget the encoder set on Shipments: the question at its start and the fixed expenses on its trip report say that the office set them =================
  { const c20 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c20.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__budgetAsk=true; window.__short=true; window.__budgetBlock=true; });
    const d = await c20.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(400);
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const dq = async()=>{ await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{}); };
    const dt = async(sel)=>(await d.textContent(sel)).replace(/\s+/g,' ').trim();
    // an empty of the yard report for MICT; the rate matrix has ₱200 for that return and no fixed expenses; the office sets ₱3,500 with ₱1,200 fixed expenses on Shipments and sends the trip
    const C = await d.evaluate(async()=>{
      POR_PAY_HOLD=false; __props.INCOMING_SHEET_ID='OFF'; propsStale_();
      const br=__DB.getSheetByName('BILLING RATES'); if(br) br.rows.length=1;
      const TALA=TALA_YARD_NAME, MICT=PORTS[0], P1='NAA 1234';
      window.__adm=officeLogin('dispatch','test-pass-1').token; window.__hr=officeLogin('hr1','test-pass-3').token; window.__tok=loginUser('2c-0001','secret1').token;
      boardTruckWorkSet(__adm,P1,'HUSTLING'); boardHustlingMovesAdd(__hr);
      const cno=(pre,n)=>{ const t=pre+String(n).padStart(6,'0'); let v=10, map={}; for(const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){ map[ch]=v; v++; if(v%11===0) v++; }
        let sum=0; for(let i=0;i<10;i++) sum+=(/\d/.test(t[i])?+t[i]:map[t[i]])*Math.pow(2,i); return t+(sum%11%10); };
      const cA=cno('BDEU',420001);
      let q=0; window.__tap=(st,x)=>recordStatus(Object.assign({token:__tok,plate:P1,status:st,qid:'d10c'+(++q)+'-'+Date.now(),lat:14.6,lon:120.97,at:new Date().toISOString()},x||{}));
      window.__now=()=>getLatestStatus(__tok,P1).status;
      window.__until=(st)=>{ for(let i=0;i<16&&__now()!==st;i++){ const a=getLatestStatus(__tok,P1).allowed[0];
        __tap(a,Object.assign({receivedBy:'Rod Santos',noPhotoReason:'Sira ang camera',emptyReturnTo:TALA}, a==='Container Out'?{containerNo:cA,size:'40',forceContainer:true,containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{})); } return __now()===st; };
      if(__now() && __now()!=='Standby' && !/Dropped|Garage/.test(__now())) __until('Container Dropped');
      boardShipmentsUpload(__adm,{ kinds:['EMPTY'], file:'made-up.xlsx', reportOf:'Made-up report', rows:[{kind:'EMPTY',containerNo:cA,size:'40',line:'SAMPLE LINE',dest:'MICT'}] });
      const x=boardShipments(__adm).available.find(v=>v.containerNo===cA), send=()=>boardCreateDispatch(__adm,{plate:P1,work:'HUSTLING',tripType:'TALA_PORT',pickup:TALA,drop:MICT,containerNo:cA,size:'40',shippingLine:'Sample Line',shipId:x.id});
      let refused=''; try { send(); } catch (e) { refused=e.message; }
      const set=boardShipBudget(__adm,{ids:[x.id],budget:3500,fixed:1200}), dA=send();
      await refreshStatus(); await loadInbox();
      return { cA, dA:dA.id, refused, set:set.message, required:SHIP_BUDGET_REQUIRED, ask:BUDGET_ASK_AT_START, P1 }; });
    await d.waitForSelector('#dispatchCard:not([hidden]) #adGo');
    ok(C.required===true && C.ask===true && new RegExp('^'+C.cA+' has no trip budget yet\\.').test(C.refused) && /tagged BUDGETED\.$/.test(C.set) && new RegExp('Container: '+C.cA).test(await dt('#dispatchCard')),
       'the office could not send the container before its budget was set on Shipments; once it is tagged BUDGETED the trip is on the phone');

    // ---- "Simulan ang byahe": the budget that is asked is the one set on Shipments
    await d.click('#adGo'); await d.waitForSelector('#lockBg #baYes');
    const ask = await dt('#lockBg');
    ok(await dt('#baAmt')==='₱3,500.00' && await dt('#baHow')==='Itinakda ng opisina para sa byaheng ito' && /Budget ng byaheng ito/.test(ask) && /Natanggap mo ba ang budget na ito\?/.test(ask) && !/rate matrix/.test(ask),
       'at "Simulan ang byahe" the question names the budget set on Shipments, ₱3,500.00, "Itinakda ng opisina para sa byaheng ito", not the ₱200 of the rate matrix');
    await d.screenshot({path:'shots/97-budget-question-set-by-office.png'});
    await d.click('#baYes'); await d.waitForFunction(()=>!document.getElementById('lockBg') && app.st && app.st.tripType==='TALA_PORT');
    const Y = await d.evaluate((id)=>{ const x=dispatchList_().find(q=>q.id===id); return { asked:x.budgetAsked, said:x.budgetSaid, act:__DB.getSheetByName('DRIVER ACTIVITY').rows.map(r=>r.join(' | ')).filter(t=>/the budget set on (Shipments|Booking)/.test(t)).length }; }, C.dA);
    ok(Y.asked===3500 && Y.said==='YES' && Y.act===1, 'the answer "yes" is kept on the trip with the ₱3,500 that were asked, and the activity of the driver says that it was the budget set on Shipments');

    // ---- the trip report: the budget is the confirmed one, and the fixed expenses are the ones the office set
    await d.evaluate(async()=>{ __until('Container Dropped'); await refreshStatus(); await loadPending(); });
    await d.click('.tabs button[data-go="trips"]'); await d.waitForSelector('#pendingList button[data-i]');
    await d.click('#pendingList button[data-i]'); await d.waitForSelector('#rpBudget');
    const fx = await dt('#rpFixed');
    ok(await d.evaluate(()=>__now())==='Container Dropped' && await dt('#rpFixedAmt')==='₱1,200.00' && /Fixed na gastos ng byaheng ito/.test(fx) && /Itinakda ng opisina para sa byaheng ito\. Hindi na kailangan ng resibo\. Kasama na ito sa bilang ng nagastos mo\./.test(fx) && !/rate matrix/.test(fx) &&
       (await d.inputValue('#rpBudget'))==='3500' && await d.$eval('#rpBudget', e=>e.readOnly) && await dt('#rpAll')==='₱1,200.00',
       'the trip report has the ₱3,500 confirmed at the start, locked, and "Fixed na gastos ng byaheng ito" ₱1,200.00 with "Itinakda ng opisina para sa byaheng ito": ' + fx);
    await d.locator('#rpFixed').scrollIntoViewIfNeeded(); await d.screenshot({path:'shots/98-trip-report-fixed-set-by-office.png'});
    await d.locator('#rpGo').scrollIntoViewIfNeeded(); await d.click('#rpGo'); await d.waitForFunction(()=>!document.getElementById('rpGo'));
    const T = await d.evaluate(()=>{ const r=__DB.getSheetByName('TRIP REPORTS').rows, h=r[0], v=r[r.length-1]; return { budget:v[16], fixed:v[h.indexOf('FIXED EXPENSES')] }; });
    ok(T.budget===3500 && T.fixed===1200, 'the report is saved with the budget ₱3,500 and the fixed expenses ₱1,200');
    console.log('ERRORS (budget set on Shipments, driver app)', derrs);
    ok(!derrs.length, 'no page errors in the driver app with a budget set on Shipments');
    await c20.close();
  }

  // ================= December 10, fifth part (step 56): Incoming / Outgoing as the name of a trip, NOT YET STARTED / PLANNED, two loaded 20-footers on an Incoming trip, the photo of the EIR at Container Dropped =================
  console.log('— December 10, fifth part (step 56): the trip card says Incoming or Outgoing and NOT YET STARTED or PLANNED; an Incoming trip with two loaded 20-footers; Container Dropped asks for the photo of the EIR; "Laging kunin ang EIR"');
  { const c21 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c21.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__eirProofs=true; window.__planLock=true; window.__short=true; window.__queue=true; window.__step56=true; });
    const d = await c21.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(400);
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const dq = async()=>{ await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{}); };
    const dt = async(sel)=>(await d.textContent(sel)).replace(/\s+/g,' ').trim();
    const said = re=>d.evaluate((src)=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>new RegExp(src).test(t.textContent)), re.source);
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGN49uwOSYhhVMOohuGrAQCKD6gfFixt8QAAAABJRU5ErkJggg==','base64');
    const pick = async(sel)=>{ const [f] = await Promise.all([d.waitForEvent('filechooser'), d.click(sel)]); await f.setFiles({ name:'photo.png', mimeType:'image/png', buffer: png }); await PPU(d); };
    const lastS = h=>d.evaluate(h=>{ const r=__DB.getSheetByName('DRIVER STATUS').rows; return String(r[r.length-1][r[0].indexOf(h)]); }, h);
    // two loaded 20-footers that wait at MICT go to the yard in one Incoming trip; behind it an Outgoing trip with an empty 20 for MICT
    const C = await d.evaluate(async()=>{
      POR_PAY_HOLD=false; __props.INCOMING_SHEET_ID='OFF'; propsStale_();
      const br=__DB.getSheetByName('BILLING RATES'); if(br) br.rows.length=1;
      const TALA=TALA_YARD_NAME, MICT=PORTS[0], P1='NAA 1234', JPG={data:'data:image/jpeg;base64,AAAA',type:'image/jpeg'};
      window.__adm=officeLogin('dispatch','test-pass-1').token; window.__tok=loginUser('2c-0001','secret1').token;
      boardTruckWorkSet(__adm,P1,'HUSTLING');
      const cno=(pre,n)=>{ const t=pre+String(n).padStart(6,'0'); let v=10, map={}; for(const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){ map[ch]=v; v++; if(v%11===0) v++; }
        let sum=0; for(let i=0;i<10;i++) sum+=(/\d/.test(t[i])?+t[i]:map[t[i]])*Math.pow(2,i); return t+(sum%11%10); };
      const L1=cno('BDLU',580001), L2=cno('BDLU',580002), E1=cno('BDEU',590001);
      let q=0, clock=Date.now()-40*60000; window.__tap=(st,x)=>recordStatus(Object.assign({token:__tok,plate:P1,status:st,qid:'d10e'+(++q)+'-'+Date.now(),lat:14.6,lon:120.97,at:new Date(clock+=70000).toISOString()},x||{}));
      window.__now=()=>getLatestStatus(__tok,P1).status; window.__next=()=>getLatestStatus(__tok,P1).allowed[0];
      window.__fields=(a,cont)=>Object.assign({receivedBy:'Rod Santos',noPhotoReason:'Sira ang camera',emptyReturnTo:TALA}, a==='Container Out'?{containerNo:cont,size:'20',sealNo:'',forceContainer:true,containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{}, a==='Container Dropped'?{photo:JPG}:{});
      window.__toDrop=(cont)=>{ for(let i=0;i<16&&__next()!=='Container Dropped';i++){ const a=__next(); __tap(a,__fields(a,cont)); } return __next()==='Container Dropped'; };
      if(__now() && __now()!=='Standby' && !/Dropped|Garage/.test(__now())) { __toDrop('MSKU1234565'); __tap('Container Dropped',{photo:JPG}); }
      ownSheet_(SHIP_SHEET, SHIP_HEADERS, '#0e7490'); const tabS=__DB.getSheetByName('SHIPMENTS');
      const sp=(id,kind,no,x)=>{ const v=new Array(SHIP_HEADERS.length).fill(''); v[SHC['ADDED AT']]=new Date(Date.now()-3600000); v[SHC['SHIPMENT ID']]=id; v[SHC['KIND']]=kind; v[SHC['CONTAINER NO.']]=no; v[SHC['SIZE']]='20'; v[SHC['STATUS']]='AVAILABLE';
        v[SHC['DESTINATION']]=x.dest||''; v[SHC['SOURCE']]=kind==='LOADED'?'INCOMING':''; v[SHC['PORT']]=x.port||''; v[SHC['CONSIGNEE']]=x.consignee||''; v[SHC['SHIPPING LINE']]='SAMPLE LINE'; tabS.rows.push(v); };
      sp('IN-L1','LOADED',L1,{port:'MICT',consignee:'SAMPLE FOODS'}); sp('IN-L2','LOADED',L2,{port:'MICT',consignee:'SAMPLE FOODS'}); sp('IN-E1','EMPTY',E1,{dest:'MICT'});
      const dA=boardCreateDispatch(__adm,{plate:P1,work:'HUSTLING',tripType:'PORT_TALA',pickup:MICT,containerNo:L1,containerNo2:L2,size:'2x20',shipId:'IN-L1',shipId2:'IN-L2'});
      const dB=boardCreateDispatch(__adm,{plate:P1,work:'HUSTLING',tripType:'TALA_PORT',pickup:TALA,drop:MICT,containerNo:E1,size:'20',shipId:'IN-E1'});
      await refreshStatus(); await loadInbox();
      return { L1, L2, E1, dA:dA.id, dB:dB.id, planB:dB.plan, on:[INCOMING_2X20,TRIP_NAME_FLOW,TRIP_STATE_WORDS,EIR_AT_DROP,TRIP_QUEUE,PLAN_DETAILS_LOCKED,SEAL_NO_REQUIRED,POR_EIR_PROOFS].join(), P1,
        names:[tname('Tala → Port (Empty) · 2×20'), tname('Port → Warehouse (delivery)','PORT_WH','MICT'), tname('Empty return → storage / depot','EMPTY_RETURN','TALA CONTAINER YARD'), tname('Port → Tala (Loaded)','PORT_TALA','MICT')].join(' | ') }; });
    await d.waitForSelector('#dispatchCard:not([hidden]) #adGo');

    // ---- the card of the trip: Incoming, NOT YET STARTED, the two containers, the EIR
    const card = await dt('#dispatchCard'), head = await dt('#dispatchCard .item .t'), state = await dt('#adState');
    ok(C.on==='true,true,true,true,true,true,true,true' && C.planB && C.planB.shown===false && C.planB.pos===2, '(step 56 as delivered, with one trip at a time: the second trip waits behind the first)');
    ok(/^Incoming/.test(head) && !/Port →|→ Tala|→ TCSI/.test(head) && (await d.$$('#dispatchCard .item')).length===1 && /📋 Byahe mo mula sa dispatcher/.test(card),
       'the trip is named by its flow: "' + head + '", not "Port → Tala (storage)"; the phone shows the first trip only');
    ok(state==='NOT YET STARTED' && await d.$eval('#adState', e=>e.classList.contains('warn')), 'its state is ' + state);
    ok(C.names==='Outgoing · 2×20 | Port → Warehouse (delivery) | Outgoing | Incoming', 'an empty from the yard is Outgoing (with what follows the name), a delivery keeps its name: ' + C.names);
    const cargo = await dt('#adEmpty'), remind = await dt('#dispatchCard .eir-remind');
    ok(cargo==='2×20: dalawang loaded na 20-footer ('+C.L1+' + '+C.L2+') ang kukunin sa port sa isang byahe.' && new RegExp('Container: '+C.L1+' \\+ '+C.L2+' · 2×20').test(card), 'the card names the two loaded 20-footers of the trip: ' + cargo);
    ok(remind==='📄 Laging kunin ang EIR ng byaheng ito, at kunan ito ng litrato.', 'and reminds the driver: ' + remind);
    await d.screenshot({path:'shots/99-trip-card-incoming-not-yet-started.png'});

    // ---- on the way: the status card
    await d.click('#adGo'); await d.waitForFunction(()=>app.st && app.st.tripType==='PORT_TALA' && app.st.status==='On The Way Pickup' && !app.st.queued);
    const cur = await dt('#curTrip');
    ok(/Byahe ?Incoming · Hustling/.test(cur) && /EIR ?Laging kunin ang EIR, at kunan ito ng litrato\./.test(cur) && new RegExp(C.L1+' \\+ '+C.L2+' · 2×20').test(cur), 'the status card says Incoming too, with both containers and the line "Laging kunin ang EIR": ' + cur.slice(0,160));

    // ---- Container Out: the two containers of the planner, a seal no. each
    await d.evaluate(async()=>{ __tap('At Pickup'); await refreshStatus(); });
    await dq(); await d.click('#nextBtns button'); await d.waitForSelector('#coGo');
    const K = await d.evaluate(()=>{ const g=id=>document.getElementById(id); return { no:g('coNo').value, ro:g('coNo').readOnly, two:!g('coTwo').hidden, no2:g('coNo2').value, ro2:g('coNo2').readOnly, words:g('coTwo').textContent,
      sizes:Array.prototype.map.call(document.querySelectorAll('#coSize button'), b=>b.textContent+(b.classList.contains('on')?' on':'')).join(' | '), seal:!g('coSealBox').hidden, seal2:!!g('coSeal2Box') && !g('coSeal2Box').hidden, lbl2:g('coSeal2Box')?g('coSeal2Box').querySelector('label').textContent:'' }; });
    ok(K.no===C.L1 && K.ro===true && K.two===true && K.no2===C.L2 && K.ro2===true && /2×20 on/.test(K.sizes) && /2×20: dalawang loaded na 20-footer sa isang byahe\./.test(K.words),
       'Container Out of the Incoming trip has both containers of the planner, locked, as 2×20 (' + K.sizes + ')');
    ok(K.seal===true && K.seal2===true && K.lbl2==='Seal no. ng pangalawang container (kailangan)', 'two loaded containers: a seal no. field for each');
    await d.evaluate((c)=>{ window.__ocrText='MAERSK\n'+c.slice(0,4)+' '+c.slice(4,10)+' '+c.slice(10)+'\n22G1'; }, C.L1);
    await pick('#coCAdd'); await d.waitForSelector('#coSame');
    await d.fill('#coSeal','SL200001'); await d.click('#coGo');
    ok(await d.isVisible('#coGo') && await said(/Ilagay ang seal no\. ng pangalawang container\./), 'the seal no. of the second container is asked for');
    await dq(); await d.fill('#coSeal2','SL200002');
    await d.locator('#coSeal2').scrollIntoViewIfNeeded(); await d.screenshot({path:'shots/100-container-out-two-loaded-20.png'});
    await d.click('#coGo'); await d.waitForFunction(()=>!document.getElementById('coGo') && app.st && app.st.status==='Container Out');
    ok((await lastS('CONTAINER NO.'))===C.L1 && (await lastS('CONTAINER NO. 2'))===C.L2 && (await lastS('SEAL NO.'))==='SL200001 / SL200002' && (await lastS('SIZE'))==='20', 'saved with both containers and both seal numbers: ' + await lastS('SEAL NO.'));

    // ---- on the way to the yard the next trip shows: Outgoing, PLANNED
    await d.evaluate(async()=>{ __toDrop(); await refreshStatus(); await loadInbox(); });
    await d.waitForSelector('#dispatchCard.ahead:not([hidden])');
    const ahead = await dt('#dispatchCard'), aHead = await dt('#dispatchCard .item .t'), aState = await dt('#adState');
    ok(/📋 Susunod mong byahe/.test(ahead) && aState==='PLANNED' && /^Outgoing/.test(aHead) && !/Tala →|TCSI →/.test(aHead) && await d.$('#adGo')===null,
       'while the trip to the yard is under way the next one shows as "' + aHead + '" with the state ' + aState + ', and cannot be started yet');
    await d.locator('#dispatchCard').scrollIntoViewIfNeeded(); await d.screenshot({path:'shots/101-next-trip-outgoing-planned.png'});

    // ---- Container Dropped at the yard: the photo of the Incoming EIR is a must
    await dq(); await d.evaluate(()=>window.scrollTo(0,0)); await d.click('#nextBtns button'); await d.waitForSelector('#drGo');
    const must = await dt('#drMust'), lblD = await d.$eval('#drPh', e=>e.previousElementSibling.textContent.replace(/\s+/g,' ').trim());
    ok(must==='📄 Laging kunin ang EIR. Kunan ng litrato ang Incoming EIR bago tapusin ang byahe (ang EIR ng dalawang container).' && lblD==='Litrato ng Incoming EIR (kailangan)' && await d.isHidden('#drWhyBox'),
       'Container Dropped at the yard says: ' + must);
    await d.click('#drGo');
    ok(await d.isVisible('#drGo') && await said(/Kunan muna ng litrato ang Incoming EIR\. Laging kunin ang EIR\./) && await d.evaluate(()=>__now()!=='Container Dropped'), 'without the photo the trip is not finished');
    await dq(); await d.click('#drNoEir'); await d.click('#drGo');
    ok(await d.isVisible('#drWhyBox') && await d.isVisible('#drGo') && await said(/Isulat kung bakit walang EIR\./) && (await dt('#drNoEir'))==='May EIR pala: kukunan ko ng litrato', '"Walang EIR na ibinigay?" asks why, and an empty reason is refused');
    await dq(); await d.screenshot({path:'shots/102-container-dropped-eir-photo-a-must.png'});
    await d.click('#drNoEir'); await pick('#drAdd'); await d.waitForSelector('#drPh .thumb');
    await d.click('#drGo'); await d.waitForFunction(()=>!document.getElementById('drGo') && app.st && app.st.status==='Container Dropped');
    const T1 = await lastS('TRIP ID');
    ok((await lastS('PHOTO')).length>5 && !/Walang litrato/.test(await lastS('NOTES')), 'with the photo of the EIR the trip is finished');

    // ---- the EIR proofs of that trip: the Incoming EIR is there already
    await dq(); await d.click('.tabs button[data-go="trips"]'); await d.waitForSelector('#porAsk .eir-item [data-eir]');
    const ask = await dt('#porAsk .eir-item');
    ok(/Incoming/.test(ask) && / · Incoming · MICT → TCSI/.test(ask) && !/Port → /.test(ask) && ask.indexOf(C.L1 + ' + ' + C.L2 + ' · 2×20')===0, 'Aking Byahe lists the trip for its EIR proofs, named Incoming, with both containers: ' + ask.slice(0,150));
    await d.click('#porAsk .eir-item [data-eir]'); await d.waitForSelector('#eirGo');
    ok((await dt('.sheet p.sub')).indexOf(C.L1 + ' + ' + C.L2 + ' · 2×20')===0, 'the EIR proof window names both containers of the trip');
    const got = await dt('.eir-proof[data-k="IN_EIR"] .eir-got');
    ok(got==='✓ Nakunan na ang litrato nito noong Container Dropped. Hindi na kailangang ulitin.' && await d.$('.eir-proof[data-k="LOADED_EIR"] .eir-got')===null && await d.$eval('.eir-proof[data-k="IN_EIR"] [data-why]', e=>e.hidden) && !(await d.$eval('.eir-proof[data-k="LOADED_EIR"] [data-why]', e=>e.hidden)),
       'the Incoming EIR is marked as photographed at Container Dropped: ' + got);
    await d.click('#eirGo');
    ok(await d.isVisible('#eirGo') && await said(/Kunan ng litrato ang Proof of Loaded Pickup EIR, o isulat kung bakit wala\./), 'the EIR of the pick-up is still asked for');
    await dq(); await pick('.eir-proof[data-k="LOADED_EIR"] .addphoto'); await d.waitForSelector('.eir-proof[data-k="LOADED_EIR"] .thumb');
    await d.locator('.eir-proof[data-k="IN_EIR"]').scrollIntoViewIfNeeded(); await d.screenshot({path:'shots/103-eir-proof-photo-from-the-drop.png'});
    await d.click('#eirGo'); await d.waitForFunction(()=>!document.getElementById('eirGo'), null, {timeout:20000});
    const PR = await d.evaluate((t)=>{ const r=__DB.getSheetByName('PROOF OF RETURN').rows, h=r[0], v=r[r.length-1]; return { trips:String(v[h.indexOf('TRIP IDS')]), kind:v[h.indexOf('KIND')], proofs:v[h.indexOf('PROOFS')], mine:String(v[h.indexOf('TRIP IDS')])===t }; }, T1);
    ok(PR.mine && PR.kind==='INCOMING' && /Proof of Loaded Pickup EIR: photo \| Proof of TCSI: Incoming EIR: photo taken at Container Dropped/.test(PR.proofs), 'saved with one new photo: ' + PR.proofs);

    // ---- the Outgoing trip: no EIR was given at the depot, the driver writes why
    await dq(); await d.click('.tabs button[data-go="status"]');
    await d.evaluate(async(c)=>{ await loadInbox(); __tap('On The Way Pickup',{dispatchId:c.id}); __toDrop(c.cont); await refreshStatus(); }, { id:C.dB, cont:C.E1 });
    await d.waitForFunction(()=>app.st && app.st.tripType==='TALA_PORT' && !app.st.queued);
    ok(/Byahe ?Outgoing · Hustling/.test(await dt('#curTrip')), 'the status card of the next trip says Outgoing');
    await d.evaluate(()=>window.scrollTo(0,0)); await d.click('#nextBtns button'); await d.waitForSelector('#drGo');
    ok(/Kunan ng litrato ang MT Return EIR bago tapusin ang byahe\.$/.test(await dt('#drMust')), 'the drop of an Outgoing trip asks for the MT Return EIR: ' + await dt('#drMust'));
    await d.click('#drNoEir'); await d.fill('#drWhy','Sarado ang opisina ng depot'); await d.click('#drGo');
    await d.waitForFunction(()=>!document.getElementById('drGo') && app.st && app.st.status==='Container Dropped');
    const act = await d.evaluate(()=>__DB.getSheetByName('DRIVER ACTIVITY').rows.map(r=>r.join(' | ')).filter(t=>/NO photo of the MT Return EIR at the drop: Sarado ang opisina ng depot/.test(t)).length);
    ok((await lastS('NOTES'))==='Walang litrato ng EIR: Sarado ang opisina ng depot' && (await lastS('PHOTO'))==='' && act===1, 'with no EIR the reason is kept with the status, and the office is told in the activity of the driver');
    console.log('ERRORS (step 56, driver app)', derrs);
    ok(!derrs.length, 'no page errors in the driver app with step 56');
    await c21.close();
  }

  // ================= December 11 (step 57): the budget sent before the trip goes with it, Budget and New budget released at the start and on the trip report, no diesel, Natanggap on the budget message in the chat =================
  console.log('— December 11 (step 57): a budget sent before the trip goes with it; the start and the trip report show Budget and New budget released one under the other; no diesel fields; the budget message in the chat has its own Natanggap button, and the Status card shows it received');
  { const c22 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c22.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__budgetAsk=true; window.__short=true; window.__budgetBlock=true; window.__budget=true; window.__step57=true; });
    const d = await c22.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(400);
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const dq = async()=>{ await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{}); };
    const dt = async(sel)=>(await d.textContent(sel)).replace(/\s+/g,' ').trim();
    const room = k=>'.gc-conv[data-room="'+k+'"]';
    const openHr = async()=>{ await d.click('#chatFab'); await d.waitForSelector(room('DEPT:HR')); await d.click(room('DEPT:HR')); await d.waitForFunction(()=>CHAT.room && CHAT.room.room==='DEPT:HR' && document.querySelectorAll('#chatBox .msg').length>0); await d.waitForTimeout(200); };
    // a loaded 40 at MICT, budgeted 900 on Shipments (the rate matrix gives fixed expenses 260); the office sends 5,555 in cash while the driver has no trip, then dispatches the container
    const C = await d.evaluate(async()=>{
      POR_PAY_HOLD=false; __props.INCOMING_SHEET_ID='OFF'; propsStale_();
      const br=__DB.getSheetByName('BILLING RATES'); if(br) br.rows.length=1;
      const TALA=TALA_YARD_NAME, MICT=PORTS[0], P1='NAA 1234', MID='TESTMOVEMENTSTEP57DRV000000057';
      const mv=new __Sheet('MOVEMENTS',[['Broker','Source','Destination','Container Size','Driver Salary','Company Expenses','Trip Budget Amount','Trip Rate','Waiting hours additional rate'],
        ['SAMPLE BROKER A','MICT','TALA','40FT',1000,260,900,9000,'']]); mv.gid=0;
      const book=new __SS([mv,new __Sheet('HOW TO FILL IN',[['How to fill in the MOVEMENTS tab']])]); book.title='2C MOVEMENTS (step 57, made-up)'; book.id=MID; __BOOKS[MID]=book;
      __props.MOVEMENT_SHEET_ID=MID; propsStale_(); moveSheetStale_();
      window.__adm=officeLogin('dispatch','test-pass-1').token; window.__hr=officeLogin('hr1','test-pass-3').token; window.__tok=loginUser('2c-0001','secret1').token;
      boardTruckWorkSet(__adm,P1,'HUSTLING');
      const cno=(pre,n)=>{ const t=pre+String(n).padStart(6,'0'); let v=10, map={}; for(const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){ map[ch]=v; v++; if(v%11===0) v++; }
        let sum=0; for(let i=0;i<10;i++) sum+=(/\d/.test(t[i])?+t[i]:map[t[i]])*Math.pow(2,i); return t+(sum%11%10); };
      const L1=cno('BDLU',574001);
      let q=0; window.__tap=(st,x)=>recordStatus(Object.assign({token:__tok,plate:P1,status:st,qid:'d11'+(++q)+'-'+Date.now(),lat:14.6,lon:120.97,at:new Date().toISOString()},x||{}));
      window.__now=()=>getLatestStatus(__tok,P1).status;
      window.__until=(st)=>{ for(let i=0;i<16&&__now()!==st;i++){ const a=getLatestStatus(__tok,P1).allowed[0];
        __tap(a,Object.assign({receivedBy:'Rod Santos',noPhotoReason:'Sira ang camera',emptyReturnTo:TALA}, a==='Container Out'?{containerNo:L1,size:'40',sealNo:'SL570001',forceContainer:true,containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{})); } return __now()===st; };
      if(__now() && __now()!=='Standby' && !/Dropped|Garage/.test(__now())) __until('Container Dropped');
      ownSheet_(SHIP_SHEET, SHIP_HEADERS, '#0e7490'); const tabS=__DB.getSheetByName('SHIPMENTS');
      const v=new Array(SHIP_HEADERS.length).fill(''); v[SHC['ADDED AT']]=new Date(Date.now()-3600000); v[SHC['SHIPMENT ID']]='S57-D1'; v[SHC['KIND']]='LOADED'; v[SHC['CONTAINER NO.']]=L1; v[SHC['SIZE']]='40'; v[SHC['STATUS']]='AVAILABLE';
      v[SHC['SOURCE']]='INCOMING'; v[SHC['PORT']]='MICT'; v[SHC['SHIPPING LINE']]='SAMPLE LINE'; v[SHC['CLIENT']]='SAMPLE BROKER A'; tabS.rows.push(v); workClear_();
      const set=boardShipBudget(__adm,{ids:['S57-D1'],budget:900});
      const g1=boardDisbAdd(__hr,{name:'JUAN DELA CRUZ',amount:5555,purpose:'TRIP BUDGET',method:'CASH'});
      const dA=boardCreateDispatch(__adm,{plate:P1,work:'HUSTLING',tripType:'PORT_TALA',pickup:MICT,containerNo:L1,size:'40',shipId:'S57-D1',client:'SAMPLE BROKER A'});
      await refreshStatus(); await loadInbox();
      return { L1, dA:dA.id, g1:g1.id, set:set.message, g1msg:g1.message, on:[NEW_BUDGET_ON_TOP,BUDGET_FOLLOWS_HOURS,TRIP_DIESEL,BUDGET_IN_CHAT,BUDGET_CONFIRM_ON].join(),
        init:[app.init.onTop,app.init.tripDiesel,app.init.budgetChat].join() }; });
    await d.waitForSelector('#dispatchCard:not([hidden]) #adGo');
    ok(C.on==='true,12,false,true,true' && C.init==='true,false,true' && /of which ₱260\.00 fixed expenses \(rate matrix\)/.test(C.set) && /goes with the next trip sent to this driver within 12 hours/.test(C.g1msg),
       '(step 57 as delivered; the office set 900 with the 260 of the rate matrix, and sent 5,555 in cash before the trip: ' + C.g1msg + ')');

    // ---- the budget message in the chat has its own Natanggap button
    ok(/₱5,555\.00/.test(await dt('#budgetCard')) && await d.isVisible('#budgetCard button[data-bg]'), 'the Status card asks the driver to confirm the 5,555');
    await openHr();
    const msg = await d.$$eval('#chatBox .msg.them', a=>{ const m=a.find(x=>/Naibigay nang cash ang budget ng byahe mo/.test(x.textContent)); return m?{ text:m.textContent.replace(/\s+/g,' '), btn:(m.querySelector('button.msg-bud')||{}).textContent||'', id:(m.querySelector('button.msg-bud')||{getAttribute:()=>''}).getAttribute('data-bud') }:null; });
    ok(msg && /Naibigay nang cash ang budget ng byahe mo: ₱5,555\.00\./.test(msg.text) && msg.btn==='✅ Natanggap' && msg.id===C.g1, 'the message "Naibigay nang cash ang budget ng byahe mo: ₱5,555.00." has its own button "✅ Natanggap"');
    await d.screenshot({path:'shots/104-chat-budget-natanggap-button.png'});
    await d.click('#chatClose2'); await dq();

    // ---- the start of the trip: the budget of the trip and the new budget released, one under the other
    await d.click('#adGo'); await d.waitForSelector('#lockBg #baYes');
    const lines = await d.$$eval('#baLines .row', a=>a.map(x=>x.textContent.replace(/\s+/g,' ').trim()).join(' / '));
    ok(await dt('#baAmt')==='₱6,455.00' && lines==='Budget ng byahe (itinakda ng opisina)₱900.00 / Bagong budget na inilabas · Cash₱5,555.00' && await d.isHidden('#baHow'),
       'at the start: ₱6,455.00, "Budget ng byahe (itinakda ng opisina) ₱900.00" and under it "Bagong budget na inilabas · Cash ₱5,555.00": ' + lines);
    await d.screenshot({path:'shots/105-start-budget-two-lines.png'});
    await d.click('#baYes'); await d.waitForFunction(()=>!document.getElementById('lockBg') && app.st && app.st.tripType==='PORT_TALA');
    const Y = await d.evaluate(([id,g])=>{ const x=dispatchList_().find(q=>q.id===id), r=__DB.getSheetByName('DISBURSEMENTS').rows.find(v=>v[1]===g); return { asked:x.budgetAsked, said:x.budgetSaid, got:r[19], note:r[21] }; }, [C.dA, C.g1]);
    ok(Y.asked===900 && Y.said==='YES' && Y.got===5555 && Y.note==='at the start of the trip', '"Oo": the trip says yes to its 900, and the 5,555 is confirmed on its own row');
    await d.evaluate(async()=>{ await loadInbox(); });
    const card = await dt('#budgetCard');
    ok(await d.isVisible('#budgetCard .bg-got') && /₱5,555\.00 ?✓ Natanggap/.test(card) && /Natanggap mo: ₱5,555\.00/.test(card) && !(await d.$('#budgetCard button[data-bg]')), 'the Status card now shows the 5,555 as received: ' + card);
    await openHr();
    const got = await d.$$eval('#chatBox .msg.them', a=>{ const m=a.find(x=>/Naibigay nang cash ang budget ng byahe mo: ₱5,555/.test(x.textContent)); return m?{ got:(m.querySelector('.msg-got')||{}).textContent||'', btn:!!m.querySelector('button.msg-bud') }:null; });
    ok(got && got.got==='✓ Natanggap: ₱5,555.00' && got.btn===false, 'and the message in the chat says "✓ Natanggap: ₱5,555.00" in place of the button');
    await d.click('#chatClose2'); await dq();

    // ---- the trip report: the two lines, no diesel
    await d.evaluate(async()=>{ __until('Container Dropped'); await refreshStatus(); await loadPending(); });
    await d.click('.tabs button[data-go="trips"]'); await d.waitForSelector('#pendingList button[data-i]');
    await d.click('#pendingList button[data-i]'); await d.waitForSelector('#rpBudget');
    const rl = await d.$$eval('#rpBudLines .row', a=>a.map(x=>x.textContent.replace(/\s+/g,' ').trim()).join(' / ')), sheet = await dt('.sheet');
    ok(rl==='Budget ng byahe (itinakda ng opisina)₱900.00 / Bagong budget na inilabas₱5,555.00' && (await d.inputValue('#rpBudget'))==='6455' && await d.$eval('#rpBudget', e=>e.readOnly),
       'the trip report: received ₱6,455 (locked), with "Budget ng byahe ₱900.00" and "Bagong budget na inilabas ₱5,555.00" under it: ' + rl);
    ok(!(await d.$('#rpLiters')) && !(await d.$('#rpDiesel')) && !/Diesel/.test(sheet) && /Kabuuan \(fixed \+ ili-liquidate\)/.test(sheet) && await dt('#rpAll')==='₱260.00', 'no diesel fields: diesel bought on the road is an expense item; the total is fixed + liquidated');
    await d.screenshot({path:'shots/106-trip-report-budget-lines-no-diesel.png'});
    await d.locator('#rpGo').scrollIntoViewIfNeeded(); await d.click('#rpGo'); await d.waitForFunction(()=>!document.getElementById('rpGo'));
    const T = await d.evaluate(()=>{ const r=__DB.getSheetByName('TRIP REPORTS').rows, v=r[r.length-1]; return [v[14],v[15],v[16],v[29],v[30]].join(); });
    ok(T===',,6455,900,5555', 'the report is saved with 6,455 received, the Budget 900 and the New budget released 5,555, and no diesel: ' + T);
    await d.evaluate(()=>loadTrips()); await d.waitForSelector('#tripList .tr-bl');
    ok(/Budget ₱900\.00 · Bagong budget na inilabas ₱5,555\.00/.test(await dt('#tripList .tr-bl')) && /Budget na natanggap ₱6,455\.00/.test(await dt('#tripList')), 'Aking Byahe shows the trip with the two lines');

    // ---- a budget confirmed from its message in the chat
    const g2 = await d.evaluate(async()=>{ const g=boardDisbAdd(__hr,{name:'JUAN DELA CRUZ',amount:300,purpose:'TRIP BUDGET',method:'CASH'}); await loadInbox(); return g.id; });
    await openHr(); await d.click('#chatBox button.msg-bud[data-bud="'+g2+'"]'); await d.waitForSelector('#bgGo');
    ok((await d.inputValue('#bgAmt'))==='300', 'the Natanggap button opens the same confirmation as the Status card, with the 300');
    await d.click('#bgGo'); await d.waitForFunction(()=>!document.getElementById('bgGo') && CHAT.room && CHAT.room.room==='DEPT:HR' && [...document.querySelectorAll('#chatBox .msg-got')].some(x=>/₱300\.00/.test(x.textContent)), null, {timeout:8000}).catch(()=>{});
    const G2 = await d.evaluate(g=>{ const r=__DB.getSheetByName('DISBURSEMENTS').rows.find(v=>v[1]===g); const m=[...document.querySelectorAll('#chatBox .msg.them')].filter(x=>/₱300\.00/.test(x.textContent)).pop(); return { got:r[19], chat:m?(m.querySelector('.msg-got')||{}).textContent:'' }; }, g2);
    ok(G2.got===300 && G2.chat==='✓ Natanggap: ₱300.00', 'confirmed from the chat: the row has 300, the same conversation comes back, and the message says "✓ Natanggap: ₱300.00"');
    await d.screenshot({path:'shots/107-chat-budget-received.png'});
    await d.click('#chatClose2'); await dq();
    ok(/₱300\.00 ?✓ Natanggap/.test(await dt('#budgetCard')), 'the Status card shows it received too');
    console.log('ERRORS (step 57, driver app)', derrs);
    ok(!derrs.length, 'no page errors in the driver app with step 57');
    await c22.close();
  }

  // ================= December 11 (step 59): the new look (SOCIAL), "make the feel of the user interface like facebook" =================
  console.log('— December 11 (step 59): the new look of the driver app: white top bar with round buttons, icon tabs that stay at the top, the driver on a white row, a Menu tab; UI_LOOK = "CLASSIC" puts back the old look');
  { const c23 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c23.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__step57=true; });
    const d = await c23.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(400);
    ok(await d.evaluate(()=>document.body.classList.contains('fb') && getComputedStyle(document.querySelector('.login.card')).borderTopLeftRadius==='8px'), 'a phone that never opened the app shows the log-in page in the new look');
    await d.screenshot({path:'shots/108-login-new-look.png'});
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    // the office sends a trip and a chat message, so the screens have something on them
    await d.evaluate(async()=>{ const t=officeLogin('dispatch','test-pass-1').token;
      boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', work:'BYAHERO', tripType:'PORT_TALA', pickup:'MICT', containerNo:'MSKU1234565', size:'40', doubleWith:'NO'});
      boardSendChat(t,'JUAN DELA CRUZ','Magandang hapon. Pumunta ka sa MICT, gate 3.','DEPT:DISPATCH');
      await loadInbox(); await refreshStatus(); });
    await d.waitForTimeout(500);
    const lay = await d.evaluate(()=>{ const top=document.querySelector('#appView .top'), tabs=document.querySelector('#appView .tabs'), me=document.getElementById('fbMe');
      return { fb:document.body.classList.contains('fb'), tabsAfterTop: top.nextElementSibling===tabs, meAfterTabs: tabs.nextElementSibling===me, sticky:getComputedStyle(tabs).position,
        chatInTop: document.getElementById('chatFab').parentNode===top.querySelector('.brand'), chipInMe: !!me && me.contains(document.getElementById('userChip')) && me.contains(document.getElementById('netLine')),
        tabs: [...tabs.querySelectorAll('button')].filter(x=>x.offsetParent).map(x=>[...x.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()), icons: [...tabs.querySelectorAll('button')].filter(x=>x.offsetParent).every(x=>x.querySelector('.fbi').getBoundingClientRect().width>20 && !x.querySelector('.ico').offsetParent),
        topBg:getComputedStyle(top).backgroundColor, page:getComputedStyle(document.body).backgroundColor, card:getComputedStyle(document.getElementById('statusCard')).borderTopLeftRadius,
        bellIcon: !!document.querySelector('#bellBtn .fbi').getBoundingClientRect().width && !document.querySelector('#bellBtn .emo').offsetParent, sos:document.getElementById('sosBtn').textContent }; });
    ok(lay.fb && lay.tabsAfterTop && lay.meAfterTabs && lay.sticky==='sticky' && lay.chatInTop && lay.chipInMe, 'as delivered the app opens in the new look: the tabs right under the white top bar, the driver on a white row under them, the chat button in the top bar: ' + JSON.stringify(lay));
    ok(lay.tabs.join('|')==='Status|Aking Byahe|Sahod|Mapa|Menu' && lay.icons && lay.bellIcon, 'five tabs with icons of their own (Status, Aking Byahe, Sahod, Mapa and the new Menu); the bell is an icon too: ' + lay.tabs.join('|'));
    ok(lay.topBg==='rgb(255, 255, 255)' && lay.page==='rgb(240, 242, 245)' && lay.card==='0px' && /SOS/.test(lay.sos), 'a white top bar on a light gray page, white cards edge to edge on a phone, the SOS button still says SOS: ' + [lay.topBg, lay.page, lay.card].join(' · '));
    await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{});
    await d.screenshot({path:'shots/109-status-new-look.png'});
    // the tabs stay at the top while the page scrolls
    await d.evaluate(()=>window.scrollTo(0, 500)); await d.waitForTimeout(150);
    const stuck = await d.evaluate(()=>({ tabs:Math.round(document.querySelector('#appView .tabs').getBoundingClientRect().top), top:Math.round(document.querySelector('#appView .top').getBoundingClientRect().bottom), y:Math.round(scrollY) }));
    ok(stuck.y>100 && stuck.tabs===0 && stuck.top<=0, 'scrolling down, the top bar goes and the tabs stay at the top of the screen: ' + JSON.stringify(stuck));
    await d.evaluate(()=>window.scrollTo(0, 0));
    // the Menu tab
    await d.click('.tabs button[data-go="menu"]'); await d.waitForSelector('#fbMenu .fb-tile');
    const menu = await d.evaluate(()=>({ name:document.querySelector('#fbProf b').textContent, tiles:[...document.querySelectorAll('#fbMenu .fb-tile b')].map(x=>x.textContent), rows:[...document.querySelectorAll('#fbMenu .fb-row .grow')].map(x=>x.textContent), tab:app.tab, row:!!document.getElementById('fbMe').offsetParent }));
    ok(menu.tab==='menu' && !menu.row && menu.name==='JUAN DELA CRUZ' && ['Aking Byahe','Sahod','Cash advance','Chat','Mga abiso','Request repair','Mapa'].every(t=>menu.tiles.indexOf(t)>-1) && menu.rows.join('|')==='Palitan ang password|Mag-log out',
       'Menu: the driver (opens the profile; the row under the tabs is not shown twice), shortcuts to every screen, then the password and Log out: ' + menu.tiles.join(', '));
    await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{});
    await d.screenshot({path:'shots/110-menu-tab.png'});
    await d.click('#fbMenu .fb-tile[data-fb="pay"]'); await d.waitForFunction(()=>app.tab==='pay');
    ok(await d.isVisible('[data-tab="pay"]') && await d.isHidden('[data-tab="menu"]') && await d.evaluate(()=>document.querySelector('.tabs button.on').getAttribute('data-go'))==='pay', 'a shortcut opens its screen (Sahod) and marks its tab');
    await d.click('.tabs button[data-go="menu"]'); await d.click('#fbProf'); await d.waitForSelector('#profRows');
    ok(true, 'the driver at the top of the Menu opens the profile'); await d.click('#profClose'); await d.waitForTimeout(250);
    await d.click('#fbMenu .fb-tile[data-fb="ca"]'); await d.waitForFunction(()=>app.tab==='pay' && !!document.querySelector('#sheetRoot .sheet'));
    ok(true, 'Cash advance in the Menu opens Sahod and the request form'); await d.evaluate(()=>closeSheet()); await d.waitForTimeout(250);
    // chat from the top bar: bubbles
    await d.click('.tabs button[data-go="status"]');
    await d.click('#chatFab'); await d.waitForSelector('.gc-conv[data-room="DEPT:DISPATCH"]'); await d.click('.gc-conv[data-room="DEPT:DISPATCH"]');
    await d.waitForFunction(()=>CHAT.room && CHAT.room.room==='DEPT:DISPATCH' && document.querySelectorAll('#chatBox .msg').length>0);
    await d.fill('#chatIn','Opo, papunta na po ako.'); await d.click('#chatSend'); await d.waitForFunction(()=>document.querySelectorAll('#chatBox .msg.me').length>0); await d.waitForTimeout(300);
    const bub = await d.evaluate(()=>{ const me=getComputedStyle(document.querySelector('#chatBox .msg.me')), th=getComputedStyle(document.querySelector('#chatBox .msg.them')); return [me.borderTopLeftRadius, me.backgroundColor, th.backgroundColor, th.color]; });
    ok(bub[0]==='18px' && bub[1]==='rgb(215, 25, 32)' && bub[2]==='rgb(228, 230, 235)', 'chat shows round bubbles: the driver\'s in 2C red, the office\'s in light gray: ' + bub.join(' · '));
    await d.screenshot({path:'shots/111-chat-bubbles-new-look.png'});
    await d.evaluate(()=>closeSheet()); await d.waitForTimeout(250);
    // a narrow phone: the top bar keeps its buttons on one line, inside the screen
    await d.setViewportSize({width:340, height:720}); await d.waitForTimeout(200);
    const nar = await d.evaluate(()=>{ const r=id=>document.getElementById(id).getBoundingClientRect(); const c=r('chatFab'), bl=r('bellBtn'), s=r('sosBtn'); return { line:Math.abs(c.top-bl.top)<3 && Math.abs((bl.top+bl.bottom)/2-(s.top+s.bottom)/2)<3, inside:s.right<=innerWidth, over:document.documentElement.scrollWidth<=innerWidth }; });
    ok(nar.line && nar.inside && nar.over, 'on a narrow phone (340 px) chat, bell and SOS stay on one line inside the screen, and the page does not run sideways: ' + JSON.stringify(nar));
    await d.setViewportSize({width:390, height:844});
    // the office's switch: UI_LOOK = "CLASSIC" puts everything back where it was, "SOCIAL" brings the new look again
    await d.evaluate(()=>{ UI_LOOK='CLASSIC'; boot(); }); await d.waitForFunction(()=>!document.body.classList.contains('fb'), null, {timeout:8000}); await d.waitForTimeout(300);
    const cl = await d.evaluate(()=>({ tabs:getComputedStyle(document.querySelector('#appView .tabs')).position, fab:getComputedStyle(document.getElementById('chatFab')).position, chipInTop:!!document.querySelector('.top #userChip'),
      me:!!document.getElementById('fbMe'), menu:!!document.querySelector('.tabs button[data-go="menu"]').offsetParent, top:getComputedStyle(document.querySelector('#appView .top')).backgroundImage.slice(0,15) }));
    ok(cl.tabs==='fixed' && cl.fab==='fixed' && cl.chipInTop && !cl.me && !cl.menu && /gradient/.test(cl.top), 'UI_LOOK = "CLASSIC": the red header, the tabs at the bottom, the chat button at the bottom right, no Menu tab: ' + JSON.stringify(cl));
    const cls = await d.evaluate(()=>{ const top=document.querySelector('#appView .top'), tabs=document.querySelector('#appView .tabs'); return { kids:[...top.children].map(e=>e.id||e.className.split(' ')[0]).join(','), before:tabs.previousElementSibling && tabs.previousElementSibling.getAttribute('data-tab'), after:tabs.nextElementSibling && tabs.nextElementSibling.id }; });
    ok(cls.kids==='row,userChip,netLine' && cls.before==='menu' && cls.after==='chatFab', '(each part is back in its old place: ' + JSON.stringify(cls) + ')');
    await d.screenshot({path:'shots/112-classic-look-switch.png'});
    await d.evaluate(()=>{ UI_LOOK='SOCIAL'; boot(); }); await d.waitForFunction(()=>document.body.classList.contains('fb') && !!document.getElementById('fbMe'), null, {timeout:8000}); await d.waitForTimeout(300);
    const back = await d.evaluate(()=>{ const top=document.querySelector('#appView .top'), tabs=document.querySelector('#appView .tabs'); return top.nextElementSibling===tabs && tabs.nextElementSibling.id==='fbMe' && document.getElementById('chatFab').parentNode===top.querySelector('.brand') && document.querySelectorAll('#fbMe').length===1; });
    ok(back, 'UI_LOOK = "SOCIAL" again: the new look comes back, each part once');
    console.log('ERRORS (step 59 in the driver app)', derrs);
    ok(!derrs.length, 'no page errors with the new look');
    await c23.close();
  }

  // ================= December 12 (step 60): where the budget of a trip goes, from the salary matrix =================
  console.log('— December 12 (step 60): "for the trip, show the details of where the budget received will be used, based on the movements sheet": the card of the trip to start and the Status card');
  { const c24 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c24.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__step57=true; });
    const d = await c24.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(300);
    // the salary matrix in its layout of December 12 (made-up amounts)
    await d.evaluate(()=>{ const MID='TESTMOVEMENTNEWLAYOUTDRIVER060';
      const head=[['','','','','','','','','','','','','','','','','','Outgoing','','','Outgoing','','','Incoming'],
        ['','','','','','','','','','Hustling','','','','','','','','Byahero \nSingle - MT ','','','Byahero \nEmpty - Double Transaction','','','Byahero \nSingle - LD'],
        ['Type','Broker','Source','CY Name','Address','Location','Distance from \nTCSI','Container Size','Container \nCount','Salary','Cost','Control Fee\nCASH','Control Fee \nONLINE','Booking Fee \nONLINE','MISC','Total \nCASH','Trip Budget\nCASH','Salary ','Expense','Trip \nBudget','Salary ','Expense','Trip \nBudget','Salary ','Expense','Trip \nBudget','','Trip Rate','Waiting hours additional rate','CY Fixed Expenses']];
      const L=(t,src,dst,z,cost,cc,co,bo,misc,tot,bud)=>[t,'',src,dst,'12 Sample Road, Caloocan','Caloocan','7.90',z,'1.00','1,000.00',cost,cc,co,bo,misc,tot,bud,'500','0','500','500','0','1,000','500','0','500','','5,000','',''];
      const mv=new __Sheet('MOVEMENTS',head.concat([L('Outgoing','TCSI','Sample CY Fifty','20FT','500.00','850.00','300.00','200.00','50.00','','1,600.00')])); mv.gid=0;
      const pl=new __Sheet('Ports & CY Expense Masterlist',[[],[],[],['Type','','City Loacation','Distance from MICT','Cash\nControl Fee','Expenses','Parking','Additional'], ['CY','Sample CY Fifty','Caloocan','7.90','1,810.00','510','10','1,510']]); pl.gid=764;
      const book=new __SS([mv,pl]); book.title='2C MOVEMENTS (step 60, made-up)'; book.id=MID; __BOOKS[MID]=book;
      __props.MOVEMENT_SHEET_ID=MID; propsStale_(); moveSheetStale_(); });
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    ok(await d.evaluate(()=>app.init.budgetUse===true), 'the app is told to show where a budget goes (BUDGET_USE_SHOWN)');
    await d.evaluate(async()=>{ const t=officeLogin('dispatch','test-pass-1').token;
      window.__dd=boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'EMPTY_RETURN', pickup:TALA_YARD_NAME, drop:'SAMPLE CY FIFTY', containerNo:'MSKU1234565', size:'20'});
      await loadInbox(); await refreshStatus(); });
    await d.waitForSelector('#dispatchCard:not([hidden]) #useNext');
    const nx = await d.evaluate(()=>{ const u=document.getElementById('useNext'); return { h:u.querySelector('.use-h').textContent, bud:u.querySelector('.use-bud').textContent.replace(/\s+/g,' ').trim(),
      items:[...u.querySelectorAll('.use-it')].map(x=>x.textContent.replace(/\s+/g,' ').trim()), sub:[...u.querySelectorAll('.use-sub')].map(x=>x.textContent.replace(/\s+/g,' ').trim()), onl:[...u.querySelectorAll('.use-on')].map(x=>x.textContent.replace(/\s+/g,' ').trim()), gh:[...u.querySelectorAll('.use-gh')].map(x=>x.textContent).join(' | '), grand:(u.querySelector('.use-grand')||{}).textContent,
      inCard:document.getElementById('dispatchCard').contains(u), beforeGo: !!(u.compareDocumentPosition(document.getElementById('adGo')) & Node.DOCUMENT_POSITION_FOLLOWING) }; });
    ok(nx.h==='💡 Saan gagamitin ang budget' && nx.bud==='Budget ng byahe (rate matrix)₱1,600.00' && nx.items.join(' | ')==='Cost₱500.00 | Control fee₱850.00 | Misc₱50.00' && nx.sub[0]==='Subtotal cash₱1,400.00' && nx.inCard && nx.beforeGo,
       'the card of the trip to start shows where its budget goes, from its row of the salary matrix: under CASH, Cost, Control fee and Misc with the subtotal ₱1,400.00, the budget ₱1,600.00: ' + JSON.stringify(nx));
    ok(nx.onl.join(' | ')==='Control fee₱300.00 | Booking fee₱200.00' && nx.sub[1]==='Subtotal online₱500.00' && /^💵 CASH · galing sa budget mo \| 🌐 ONLINE · binabayaran ng opisina, hindi galing sa budget mo$/.test(nx.gh) && /Grand total \(cash \+ online\)\s*₱1,900\.00/.test(nx.grand || ''),
       'the fees the office pays online are a group of their own with their subtotal ₱500.00, then the grand total ₱1,900.00: ' + JSON.stringify({ onl:nx.onl, sub:nx.sub, gh:nx.gh, grand:nx.grand }));
    await d.evaluate(()=>document.getElementById('useNext').scrollIntoView({block:'center'})); await d.waitForTimeout(150);
    await d.screenshot({path:'shots/113-trip-card-budget-use.png'});
    // the trip starts: the Status card keeps the box while the trip is under way
    await d.evaluate(async()=>{ recordStatus({token:app.token, plate:'NAA 1234', status:'On The Way Pickup', qid:'use60', lat:14.6, lon:120.97, dispatchId:window.__dd.id}); await loadInbox(); await refreshStatus(); });
    await d.waitForSelector('#curUse #useNow');
    const nw = await d.evaluate(()=>({ items:[...document.querySelectorAll('#useNow .use-it')].map(x=>x.getAttribute('data-k')).join(), card:document.getElementById('statusCard').contains(document.getElementById('useNow')), next:!!document.getElementById('useNext') }));
    ok(nw.items==='cost,ctrlCash,misc' && nw.card && !nw.next, 'once the trip is under way the Status card shows the same box under the trip: ' + JSON.stringify(nw));
    await d.evaluate(()=>document.getElementById('useNow').scrollIntoView({block:'center'})); await d.waitForTimeout(150);
    await d.screenshot({path:'shots/114-status-budget-use.png'});
    // a status saved on the phone without signal has no box from the server: the trip keeps the one it had
    await d.evaluate(()=>{ app.st=Object.assign({}, app.st, { use: undefined, status:'At Pickup' }); renderStatus(); });
    ok(await d.evaluate(()=>!!document.querySelector('#curUse #useNow')), 'a status saved on the phone (no signal yet) keeps the box of its trip');
    await d.evaluate(async()=>{ BUDGET_USE_SHOWN=false; await refreshStatus(); });
    ok(await d.evaluate(()=>!document.querySelector('#curUse #useNow') || !app.st.use), 'BUDGET_USE_SHOWN = false: the server gives none');
    console.log('ERRORS (step 60, driver app)', derrs);
    ok(!derrs.length, 'no page errors with the box of the budget');
    await c24.close();
  }

  // ================= December 12 (step 61): fewer EIR photos, the Proof of Return with the receiver's name and signature, Condition =================
  console.log('— December 12 (step 61): "Condition: Loaded / Empty", Container Out from the yard without the EIR / gate pass photo, the trip report without it, the Proof of Return with the receiver\'s name and signature');
  { const c25 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c25.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__step57=true; window.__step61=true; });
    const d = await c25.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(300);
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    ok(await d.evaluate(()=>app.init.coEirPhoto==='PORT' && app.init.reportEirPhoto===false && app.init.conditionLine===true && app.init.por.eir===false),
       'the app is told: no EIR / gate pass photo at Container Out from the yard, none on the trip report, the Condition line, no EIR proofs');
    const kvOf = ()=>d.evaluate(()=>{ const o={}; document.querySelectorAll('#curTrip b').forEach(x=>{ o[x.textContent]=(x.nextElementSibling||{}).textContent||''; }); return o; });
    // ---- an Outgoing trip: an empty from the yard to MICT
    await d.evaluate(async()=>{ const t=officeLogin('dispatch','test-pass-1').token;
      window.__d61=boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'TALA_PORT', pickup:TALA_YARD_NAME, drop:PORTS[0], containerNo:'MSKU1234565', size:'40'});
      recordStatus({token:app.token, plate:'NAA 1234', status:'On The Way Pickup', qid:'c61a', lat:14.6, lon:120.97, dispatchId:window.__d61.id});
      recordStatus({token:app.token, plate:'NAA 1234', status:'At Pickup', qid:'c61b', lat:14.6, lon:120.97});
      await loadInbox(); await refreshStatus(); });
    await d.waitForFunction(()=>app.st && app.st.status==='At Pickup' && /Condition/.test(document.getElementById('curTrip').textContent));
    let kv = await kvOf();
    ok(kv.Condition==='Empty' && /MSKU1234565/.test(kv.Container||''), 'the Status card says the condition of the container of the trip: an Outgoing trip carries an Empty: ' + JSON.stringify(kv));
    await d.evaluate(()=>document.getElementById('statusCard').scrollIntoView({block:'start'})); await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{}); await d.waitForTimeout(150);
    await d.screenshot({path:'shots/115-status-condition.png'});
    await d.evaluate(()=>{ app.st=Object.assign({}, app.st, { tripType:'PORT_TALA' }); renderStatus(); });
    kv = await kvOf();
    ok(kv.Condition==='Loaded', 'an Incoming trip (a port to the yard) carries a Loaded container: ' + kv.Condition);
    await d.evaluate(()=>{ app.init.conditionLine=false; renderStatus(); });
    ok(!('Condition' in (await kvOf())), 'with TRIP_CONDITION_LINE = false the line is not shown');
    await d.evaluate(async()=>{ app.init.conditionLine=true; await refreshStatus(); });
    // ---- Container Out from the yard: no photo of the EIR / gate pass
    await d.click('#nextBtns button:has-text("Yard out sa Tala")'); await d.waitForSelector('#coGo');
    const coTxt = await d.textContent('.sheet');
    ok(!(await d.$('#coPh')) && !/Litrato ng EIR \/ gate pass/.test(coTxt) && !!(await d.$("#coCPh")) && /Chassis plate no\./.test(coTxt),
       'Container Out when the container leaves the yard (TCSI) asks for no photo of the EIR / gate pass; the photo of the container stays');
    await d.evaluate(()=>{ const s=document.querySelector('#sheetRoot .sheet'); s.scrollTop=s.scrollHeight; }); await d.waitForTimeout(200);
    await d.screenshot({path:'shots/116-container-out-yard-no-eir.png'});
    await d.click('#coNoBtn'); await d.waitForFunction(()=>!document.querySelector('#sheetRoot .sheet'));
    await d.evaluate(()=>{ app.st=Object.assign({}, app.st, { pickup:'MICT', tripType:'PORT_TALA' }); containerSheet(); });
    ok(!!(await d.$('#coPh')), 'a pickup at the port keeps the photo of the EIR / gate pass');
    await d.evaluate(()=>{ app.init.coEirPhoto='NONE'; closeSheet(); containerSheet(); });
    ok(!(await d.$('#coPh')), 'CO_EIR_PHOTO = "NONE": never');
    await d.evaluate(()=>{ app.init.coEirPhoto='ALL'; closeSheet(); app.st=Object.assign({}, app.st, { pickup:'TALA CONTAINER YARD', tripType:'TALA_PORT' }); containerSheet(); });
    ok(!!(await d.$('#coPh')), 'CO_EIR_PHOTO = "ALL": every trip, as before');
    await d.evaluate(async()=>{ app.init.coEirPhoto='PORT'; closeSheet(); await refreshStatus(); });
    // ---- the trip ends: its trip report has no photo of the EIR / gate pass / DR
    await d.evaluate(async()=>{ const P={token:app.token, plate:'NAA 1234', lat:14.6, lon:120.97};
      const go=(st,x)=>recordStatus(Object.assign({}, P, {status:st, qid:'c61'+st.replace(/\W/g,'')}, x||{}));
      go('Container Out',{containerNo:'MSKU1234565',size:'40',forceContainer:true,containerPhotoUrl:'https://drive.google.com/file/d/TESTPHOTO61D/view'});
      go('On The Way Drop'); go('At Drop'); go('Container Dropped',{noPhotoReason:'Sira ang camera',receivedBy:'Rod Santos'});
      await refreshStatus(); await loadPending(); });
    await d.waitForFunction(()=>(app.pending||[]).some(t=>t.containerNo==='MSKU1234565'));
    await d.evaluate(()=>reportSheet(app.pending.find(t=>t.containerNo==='MSKU1234565'))); await d.waitForSelector('#rpBudget');
    const rpTxt = await d.textContent('.sheet');
    ok(!(await d.$('#rpEir')) && !/Litrato ng EIR \/ gate pass \/ DR/.test(rpTxt) && /Mga gastos/.test(rpTxt), 'the trip report asks for no photo of the EIR / gate pass / DR');
    await d.evaluate(()=>{ const s=document.querySelector('#sheetRoot .sheet'); s.scrollTop=s.scrollHeight; }); await d.waitForTimeout(200);
    await d.screenshot({path:'shots/117-trip-report-no-eir.png'});
    await d.evaluate(()=>closeSheet());
    // ---- the Proof of Return: the receiver's name and signature, no photo
    await d.evaluate(async()=>{ POR_RECEIVER_LIST=false; await loadReturns(); });      // (the receiver typed, as before update 74)
    await d.waitForFunction(()=>POR.data && (POR.data.pending||[]).some(t=>t.containerNo==='MSKU1234565'));
    await d.evaluate(()=>openReturn()); await d.waitForSelector('#porGo');
    const porTxt = await d.textContent('.sheet');
    ok(!(await d.$('#porPh')) && !/Litrato ng mga dokumento/.test(porTxt) && !!(await d.$('#porRecv')) && !!(await d.$('#porSig')),
       'the Proof of Return has no photo field: the papers, the name of the receiver and the signature');
    await d.click('#porTrips button:has-text("MSKU1234565")').catch(()=>{});
    if (!(await d.$eval('#porTrips button:has-text("MSKU1234565")', b=>b.classList.contains('on')))) await d.click('#porTrips button:has-text("MSKU1234565")');
    await d.click('#porDocs button >> nth=1');
    await d.fill('#porRecv','Liza Ramos');
    await d.locator('#porSig').scrollIntoViewIfNeeded(); await d.waitForTimeout(200);
    { const r = await d.locator('#porSig').boundingBox(); const x0=r.x+40, y0=r.y+r.height*0.62;
      await d.mouse.move(x0,y0); await d.mouse.down();
      for(let i=1;i<=60;i++) await d.mouse.move(x0+i*4.2, y0-Math.sin(i/4.5)*(34-i*0.3)-i*0.25, {steps:2});
      await d.mouse.up(); }
    await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:7000}).catch(()=>{});
    await d.screenshot({path:'shots/118-proof-of-return-signature.png'});
    const nPor0 = await d.evaluate(()=>{ const t=__DB.getSheetByName('PROOF OF RETURN'); return t ? t.rows.length : 0; });
    await d.click('#porGo'); await d.waitForFunction(n=>{ const t=__DB.getSheetByName('PROOF OF RETURN'); return t && t.rows.length>n && !document.querySelector('#sheetRoot .sheet'); }, nPor0, {timeout:20000}); await d.waitForTimeout(300);
    const prow = await d.evaluate(()=>{ const r=__DB.getSheetByName('PROOF OF RETURN').rows; return r[r.length-1].map(x=>x instanceof Date?'DATE':x); });
    ok(prow[7]==='MSKU1234565' && prow[10]==='LIZA RAMOS' && prow[14]===0 && /^https:\/\/drive\.google\.com/.test(prow[13]),
       'saved with no photo: the container, the receiver and the PDF with the signature: ' + prow[1] + ' · ' + prow[10] + ' · photos ' + prow[14]);
    await d.evaluate(()=>{ POR_RECEIVER_LIST=true; });
    console.log('ERRORS (step 61, driver app)', derrs);
    ok(!derrs.length, 'no page errors with the Condition line, Container Out, the trip report and the Proof of Return');
    await c25.close();
  }

  // ================= December 12 (step 62): the container of a budget, Aking Sahod as the payslip =================
  console.log('— December 12 (step 62): the budget from the office names its container; Aking Sahod shows this week and last week as the payslip');
  { const c26 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c26.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__step57=true; window.__step61=true; window.__step62=true; window.__budget=true; window.__budgetBlock=true; });
    const d = await c26.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(300);
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    // a made-up container waits on Shipments; the office sends a budget of 500 for it before it is dispatched
    const C = await d.evaluate(async()=>{ const no='MSKU6230011', sh=ownSheet_(SHIP_SHEET, SHIP_HEADERS, '#0e7490'), v=new Array(SHIP_HEADERS.length).fill('');
      v[SHC['ADDED AT']]=new Date(Date.now()-3600000); v[SHC['SHIPMENT ID']]='S62-D1'; v[SHC['KIND']]='LOADED'; v[SHC['CONTAINER NO.']]=no; v[SHC['SIZE']]='40'; v[SHC['STATUS']]='AVAILABLE';
      v[SHC['SOURCE']]='INCOMING'; v[SHC['PORT']]='MICT'; v[SHC['CLIENT']]='SAMPLE BROKER A'; v[SHC['SHIPPING LINE']]='SAMPLE LINE'; sh.appendRow(v);
      const hr=officeLogin('hr1','test-pass-3').token; window.__b62=boardDisbAdd(hr,{name:'JUAN DELA CRUZ', purpose:'TRIP BUDGET', trip:'CONT:'+no, amount:'500', method:'CASH'});
      await loadInbox(); return no; });
    await d.waitForSelector('#budgetCard:not([hidden]) [data-bg]');
    const card = (await d.textContent('#budgetCard')).replace(/\s+/g,' ');
    ok(await d.evaluate(()=>window.__b62.ok) && new RegExp('para sa '+C+' · (TCSI|TALA)').test(card), 'the Status tab: the budget from the office says which container it is for: ' + card.slice(0,160));
    await d.evaluate(()=>document.getElementById('budgetCard').scrollIntoView({ block:'center' })); await d.waitForTimeout(200);
    await d.screenshot({path:'shots/119-budget-card-container.png'});
    await d.click('#budgetCard [data-bg="0"]'); await d.waitForSelector('#bgAmt');
    const sh = (await d.textContent('#sheetRoot .sheet')).replace(/\s+/g,' ');
    ok(new RegExp('Para sa: '+C+' · (TCSI|TALA)').test(sh), 'the confirm sheet says it too: ' + sh.slice(0,140));
    await d.click('#bgNo'); await d.waitForFunction(()=>!document.querySelector('#sheetRoot .sheet'));

    // ---- the container is dispatched to the driver and the trip runs to its end
    await d.evaluate(async(no)=>{ const t=officeLogin('dispatch','test-pass-1').token, tok=app.token, P='NAA 1234'; let q=0;
      boardShipBudget(t,{ids:['S62-D1'],budget:700});
      const dd=boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'PORT_TALA', pickup:PORTS[0], containerNo:no, size:'40', shipId:'S62-D1', client:'SAMPLE BROKER A'});
      const f=st=>Object.assign({receivedBy:'Rod Santos',noPhotoReason:'Sira ang camera',emptyReturnTo:TALA_YARD_NAME}, st==='Container Out'?{containerNo:no,size:'40',sealNo:'SL778899',forceContainer:true,containerPhotoUrl:'https://drive.google.com/file/d/TESTPHOTO62/view'}:{});
      recordStatus({token:tok, plate:P, status:'On The Way Pickup', qid:'c62s0', lat:14.6, lon:120.97, dispatchId:dd.id});
      for (let i=0;i<16;i++) { const L=getLatestStatus(tok,P); if (L.status==='Container Dropped') break; const a=L.allowed[0]; recordStatus(Object.assign({token:tok,plate:P,status:a,qid:'c62s'+(++q),lat:14.6,lon:120.97},f(a))); }
      window.__d62=dd; await loadInbox(); await refreshStatus(); }, C);
    ok(await d.evaluate(()=>getLatestStatus(app.token,'NAA 1234').status==='Container Dropped' && disbRows_().find(x=>x.id===window.__b62.id).trip==='DISPATCH:'+window.__d62.id),
       '(the trip of that container ran to its end, and the budget went with it)');

    // ---- Aking Sahod as the payslip
    await d.click('.tabs button[data-go="pay"]');
    await d.waitForSelector('#payBody .sahod-slip .slip-wrap table');
    const pay = await d.evaluate(()=>({ n:document.querySelectorAll('#payBody .sahod-slip').length, pdf:document.querySelectorAll('#payBody .sahod-slip [data-pdf]').length,
      head:[...document.querySelectorAll('#payBody .sahod-slip .muted')].map(x=>x.textContent.trim()).slice(0,2), t:document.querySelector('#payBody .sahod-slip').textContent.replace(/\s+/g,' ') }));
    ok(pay.n===2 && pay.pdf===2 && new RegExp(C).test(pay.t) && /JUAN DELA CRUZ/.test(pay.t), 'Aking Sahod shows this week and last week as the payslip, each with a download button: ' + JSON.stringify({ n:pay.n, pdf:pay.pdf, head:pay.head }));
    await d.evaluate(()=>document.querySelector('#payBody .sahod-slip').scrollIntoView({ block:'start' })); await d.waitForTimeout(200);
    await d.screenshot({path:'shots/120-aking-sahod-payslip.png'});
    ok(derrs.length===0, 'no page error: ' + derrs.join(' | '));
    await c26.close(); }

  // ================= December 12 (step 63): separate chat rooms =================
  console.log('— December 12 (step 63): the chat has the rooms Dispatch, HR, Disbursement, Payroll and Security; a budget from the office comes in Disbursement');
  { const c27 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c27.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__step57=true; window.__step61=true; window.__step62=true; window.__step63=true; });
    const d = await c27.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(300);
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    // the office (an HR account) sends a made-up cash advance; it is told to the driver in the Disbursement room
    const sent = await d.evaluate(()=>{ const hr=officeLogin('hr1','test-pass-3').token; return boardDisbAdd(hr,{name:'JUAN DELA CRUZ', purpose:'CASH ADVANCE', amount:'300', method:'CASH'}); });
    ok(sent && sent.ok, '(a made-up cash advance from the office)');
    await d.click('#chatFab'); await d.waitForFunction(()=>document.querySelectorAll('#gcConvs .gc-conv[data-room^="DEPT:"]').length>=7, null, {timeout:8000});
    const rooms = await d.$$eval('#gcConvs .gc-conv[data-room^="DEPT:"]', bs=>bs.map(x=>x.getAttribute('data-room')+'='+x.querySelector('.gc-conv-t').textContent.trim()));
    ok(rooms.slice(0,5).join()==='DEPT:DISPATCH=Dispatch,DEPT:HR=HR,DEPT:DISBURSEMENT=Disbursement,DEPT:PAYROLL=Payroll,DEPT:SECURITY=Security' && rooms.length===7,
       'the departments: Dispatch, HR, Disbursement, Payroll, Security (then Motorpool and Admin): ' + rooms.join(' / '));
    await d.waitForSelector('.gc-conv[data-room="DEPT:DISBURSEMENT"].unread', {timeout:8000}).catch(()=>{});
    const disb = (await d.textContent('.gc-conv[data-room="DEPT:DISBURSEMENT"]')).replace(/\s+/g,' ');
    ok(/300/.test(disb) && await d.$('.gc-conv[data-room="DEPT:DISBURSEMENT"].unread') && !(await d.$('.gc-conv[data-room="DEPT:HR"].unread')), 'the cash advance comes in Disbursement, not in HR: ' + disb.slice(0,120));
    await d.screenshot({path:'shots/121-chat-rooms.png'});
    await d.click('.gc-conv[data-room="DEPT:PAYROLL"]'); await d.waitForTimeout(400);
    ok(/Payroll/.test(await d.textContent('#gcTitle')), 'Payroll opens its own conversation');
    await d.fill('#chatIn','Tanong po tungkol sa payslip ko'); await d.click('#chatSend'); await d.waitForTimeout(500);
    ok(await d.evaluate(()=>chatRead_().vals.some(v=>v[9]==='DEPT:PAYROLL' && /payslip ko/.test(v[4]))), 'the message is kept in the Payroll room');
    ok(derrs.length===0, 'no page error: ' + derrs.join(' | '));
    await c27.close(); }

  // ================= December 12 (step 64): the version at the top of the driver app =================
  console.log('— December 12 (step 64): the version at the top of the driver app; a tap shows what each version added');
  { const c28 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:360,height:780}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c28.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__step57=true; window.__step61=true; window.__step62=true; window.__step63=true; window.__step64=true; });
    const d = await c28.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(300);
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const V = n => Math.floor(n/100)+"."+Math.floor(n/10)%10+"."+n%10, BN = await d.evaluate(()=>APP_BUILD);      // 64, or the newer version these files are
    ok(await d.isVisible('#verBtn') && (await d.textContent('#verBtn')).trim()==='v'+V(BN), 'the top of the app shows the version: ' + (await d.textContent('#verBtn')).trim());
    // on a small phone (360 px) the number fits beside "Driver Portal" and covers no button of the top bar
    const lay = await d.evaluate(()=>{ const v=document.getElementById('verBtn').getBoundingClientRect(), row=document.getElementById('verBtn').closest('.brand');
      const others=[...row.querySelectorAll('button, a')].filter(x=>x.id!=='verBtn' && x.offsetParent).map(x=>x.getBoundingClientRect());
      return { hit: others.some(r=>!(r.right<=v.left || r.left>=v.right || r.bottom<=v.top || r.top>=v.bottom)), inside: v.right<=innerWidth && v.left>=0, wide: document.documentElement.scrollWidth<=innerWidth }; });
    ok(!lay.hit && lay.inside && lay.wide, 'on a 360 px phone the number covers no button and the page does not get wider: ' + JSON.stringify(lay));
    await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000});
    await d.screenshot({path:'shots/122-version-top.png', clip:{x:0,y:0,width:360,height:120}});
    await d.click('#verBtn'); await d.waitForSelector('#vnList .vn-ver');
    const vh = await d.$$eval('#vnList .vn-ver .vn-h', xs=>xs.map(x=>x.textContent.replace(/\s+/g,' ').trim()));
    const all = (await d.textContent('#vnList')).replace(/\s+/g,' ');
    ok(new RegExp('^What changed · Version '+V(BN)).test((await d.textContent('#sheetRoot h2')).trim()) && new RegExp('^Version '+V(BN)+' ?ito ang version mo · ').test(vh[0]) && vh.indexOf('Version 0.6.3 · Dec 12, 2026')>0,
       'a tap opens what each version added, the newest first and marked: ' + vh.slice(0,3).join(' / '));
    ok(/Hiwalay na ang chat/.test(all) && /Mukha nang payslip ang Aking Sahod/.test(all) && !vh.some(x=>/^Version 0\.5\.8\b/.test(x)) && !/2C calculator/.test(all),
       'only what a driver sees, in Tagalog: a version with nothing for the driver (58) is not listed (' + vh.length + ' versions)');
    await d.screenshot({path:'shots/123-version-notes.png'});
    await d.click('#vnClose'); await d.waitForTimeout(200);
    ok(!(await d.$('#sheetRoot .sheet')), 'Isara closes it');
    await d.evaluate(()=>{ window.__c2=[]; const oc=call; call=function(fn){ window.__c2.push(fn); return oc.apply(this, arguments); }; });
    await d.click('#verBtn'); await d.waitForSelector('#vnList .vn-ver');
    ok(await d.evaluate(()=>window.__c2.indexOf('getAppChanges')<0), 'opened again: the list is not asked again');
    await d.click('#vnClose');
    ok(derrs.length===0, 'no page error: ' + derrs.join(' | '));
    await c28.close(); }

  // ================= December 13 (step 69): the budget of each container of a double transaction beside it =================
  console.log('— December 13 (step 69): on a Double transaction card each container shows its own budget to the right of its trip details; the total is at the bottom');
  { const c29 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c29.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} window.__step57=true; window.__step61=true; window.__step62=true; window.__step63=true; window.__step64=true; });
    const d = await c29.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message)); d.on('console', m=>{ if(/SERVER ERR/.test(m.text())) { console.log('   '+m.text()); derrs.push(m.text()); } });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(300);
    // made-up salary matrix: the return of an empty to a CY, and the pick-up of a loaded container at MICT, each with its own budget lines
    await d.evaluate(()=>{ const MID='TESTMOVEMENTDOUBLEPERCONT0069';
      const head=[['','','','','','','','','','','','','','','','','','Outgoing','','','Outgoing','','','Incoming'],
        ['','','','','','','','','','Hustling','','','','','','','','Byahero \nSingle - MT ','','','Byahero \nEmpty - Double Transaction','','','Byahero \nSingle - LD'],
        ['Type','Broker','Source','CY Name','Address','Location','Distance from \nTCSI','Container Size','Container \nCount','Salary','Cost','Control Fee\nCASH','Control Fee \nONLINE','Booking Fee \nONLINE','MISC','Total \nCASH','Trip Budget\nCASH','Salary ','Expense','Trip \nBudget','Salary ','Expense','Trip \nBudget','Salary ','Expense','Trip \nBudget','','Trip Rate','Waiting hours additional rate','CY Fixed Expenses']];
      const L=(t,src,dst,z,cost,cc,co,bo,misc,tot,bud)=>[t,'',src,dst,'12 Sample Road, Caloocan','Caloocan','7.90',z,'1.00','1,000.00',cost,cc,co,bo,misc,tot,bud,'500','0','500','500','0','1,000','500','0','500','','5,000','',''];
      const mv=new __Sheet('MOVEMENTS',head.concat([L('Outgoing','TCSI','Sample CY Fifty','20FT','500.00','850.00','300.00','200.00','50.00','','1,600.00'), L('Incoming','MICT','TCSI','20FT','300.00','','','','100.00','','900.00')])); mv.gid=0;
      const pl=new __Sheet('Ports & CY Expense Masterlist',[[],[],[],['Type','','City Loacation','Distance from MICT','Cash\nControl Fee','Expenses','Parking','Additional'], ['CY','Sample CY Fifty','Caloocan','7.90','1,810.00','510','10','1,510']]); pl.gid=764;
      const book=new __SS([mv,pl]); book.title='2C MOVEMENTS (step 69, made-up)'; book.id=MID; __BOOKS[MID]=book;
      __props.MOVEMENT_SHEET_ID=MID; propsStale_(); moveSheetStale_(); });
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn');
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    ok(await d.evaluate(()=>app.init.budgetUse===true && app.init.usePerCont===true), 'the app is told to show the budget of each container (BUDGET_USE_PER_CONTAINER)');
    const cno=(pre,n)=>{ const t=pre+String(n).padStart(6,'0'); let v=10, map={}; for(const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){ map[ch]=v; v++; if(v%11===0) v++; }
      let sum=0; for(let i=0;i<10;i++) sum+=(/\d/.test(t[i])?+t[i]:map[t[i]])*Math.pow(2,i); return t+(sum%11%10); };
    const RET=cno('MSKU',690001), LD=cno('TCLU',690002);
    await d.evaluate(async(a)=>{ const t=officeLogin('dispatch','test-pass-1').token; boardTruckWorkSet(t,'NAA 1234','HUSTLING');
      window.__dd=boardCreateDispatch(t,{driver:'JUAN DELA CRUZ', work:'HUSTLING', tripType:'EMPTY_RETURN', pickup:TALA_YARD_NAME, drop:'SAMPLE CY FIFTY', containerNo:a.RET, size:'20', double:{ port:'MICT', containerNo:a.LD, size:'20' } });
      await loadInbox(); await refreshStatus(); }, { RET:RET, LD:LD });
    await d.waitForSelector('#dispatchCard:not([hidden]) .item.dbl #useTotal');
    const card = await d.evaluate(()=>{ const T=s=>s.textContent.replace(/\s+/g,' ').trim(), parts=[...document.querySelectorAll('#dispatchCard .dbl-part')];
      const box=u=>u?{ h:T(u.querySelector('.use-h')), bud:u.querySelector('.use-bud')?T(u.querySelector('.use-bud')):'', items:[...u.querySelectorAll('.use-it')].map(T), onl:[...u.querySelectorAll('.use-on')].map(T), sub:[...u.querySelectorAll('.use-sub')].map(T), grand:!!u.querySelector('.use-grand') }:null;
      const tot=document.getElementById('useTotal');
      return { n:parts.length, in1:parts[0].contains(document.getElementById('useNext')), in2:parts[1].contains(document.getElementById('useNext2')), u1:box(document.getElementById('useNext')), u2:box(document.getElementById('useNext2')),
        tot:[...tot.querySelectorAll('.row')].map(T), totH:T(tot.querySelector('.use-h')), after:!!(parts[1].compareDocumentPosition(tot) & Node.DOCUMENT_POSITION_FOLLOWING), main1:T(parts[0].querySelector('.dbl-main')) }; });
    ok(card.n===2 && card.in1 && card.u1.h==='💡 Budget ng container na ito' && card.u1.bud==='Budget ng byahe (rate matrix)₱1,600.00' && card.u1.items.join(' | ')==='Cost₱500.00 | Control fee₱850.00 | Misc₱50.00' &&
       card.u1.onl.join(' | ')==='Control fee₱300.00 | Booking fee₱200.00' && card.u1.sub.join(' | ')==='Subtotal cash₱1,400.00 | Subtotal online₱500.00' && !card.u1.grand && new RegExp('^Ibalik ang empty ?TALA CONTAINER YARD → SAMPLE CY FIFTY ?Container: '+RET).test(card.main1),
       'the return of the empty carries its own budget, inside its part of the card, without a grand total of its own: ' + JSON.stringify(card.u1));
    ok(card.in2 && card.u2.h==='💡 Budget ng container na ito' && card.u2.bud==='Budget ng byahe (rate matrix)₱900.00' && card.u2.items.join(' | ')==='Cost₱300.00 | Misc₱100.00' && card.u2.onl.length===0 && card.u2.sub.join(' | ')==='Subtotal cash₱400.00',
       'the pick-up loaded carries its own budget from its own row of the salary matrix: ' + JSON.stringify(card.u2));
    ok(card.after && card.totH==='🧾 Kabuuan ng budget (2 container)' && card.tot.join(' | ')==='Budget ng byahe (rate matrix)₱2,500.00 | Kabuuang cash₱1,800.00 | Kabuuang online₱500.00 | Grand total (cash + online)₱2,300.00',
       'the total of the two containers is at the bottom: ' + card.tot.join(' | '));
    // on a phone the budget goes under the trip details of its container; on a wide screen it is to their right
    const pos = async()=>d.evaluate(()=>{ const p=document.querySelector('#dispatchCard .dbl-part'), m=p.querySelector('.dbl-main').getBoundingClientRect(), u=p.querySelector('.dbl-use').getBoundingClientRect();
      return { right: u.left >= m.right - 1 && Math.abs(u.top - m.top) < 4, below: u.top >= m.bottom - 1, wide: document.documentElement.scrollWidth <= innerWidth }; });
    const ph = await pos();
    ok(ph.below && ph.wide, 'on a 390 px phone each budget is under the details of its container, and nothing sticks out: ' + JSON.stringify(ph));
    await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{});
    await d.evaluate(()=>{ document.querySelector('.tabs').style.visibility='hidden'; });      // the bar of tabs stays on the screen: kept out of the picture of the card
    await d.locator('#dispatchCard .item.dbl').screenshot({path:'shots/124-double-budget-per-container-phone.png'});
    await d.setViewportSize({width:900,height:900}); await d.waitForTimeout(250);
    const wd = await pos();
    ok(wd.right && wd.wide, 'on a wide screen each budget is to the right of the trip details of its container: ' + JSON.stringify(wd));
    await d.locator('#dispatchCard .item.dbl').screenshot({path:'shots/125-double-budget-per-container-wide.png'});
    await d.evaluate(()=>{ document.querySelector('.tabs').style.visibility=''; });
    // the switch off: one box for the trip, as before
    await d.evaluate(async()=>{ BUDGET_USE_PER_CONTAINER=false; app.init=getInitialAppData(); await loadInbox(); renderDispatch(); });
    await d.waitForFunction(()=>!document.getElementById('useTotal') && !!document.getElementById('useNext'));
    ok(await d.evaluate(()=>!document.querySelector('#dispatchCard .dbl-part .use-box') && document.getElementById('useNext').querySelector('.use-h').textContent==='💡 Saan gagamitin ang budget' && !!document.getElementById('useNext').querySelector('.use-grand')),
       'BUDGET_USE_PER_CONTAINER = false: one box under the card, as before');
    await d.evaluate(()=>{ BUDGET_USE_PER_CONTAINER=true; });
    ok(derrs.length===0, 'no page error: ' + derrs.join(' | '));
    await c29.close(); }

  // ================= December 13 (step 71): inside the installed 2C Driver app (…/exec?pwa=1) =================
  console.log('— December 13 (step 71): the driver app opened inside the installed 2C Driver app shows no install banner and no open-in-Chrome banner');
  for (const [label, ua] of [['Chrome on a phone', 'Mozilla/5.0 (Linux; Android 13; SM-A135F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'],
                             ['inside Viber', 'Mozilla/5.0 (Linux; Android 13; SM-A135F; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 Viber/22.1.0.3']]) {
    const c30 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, userAgent:ua, isMobile:true, hasTouch:true, timezoneId:'Asia/Manila' });
    await c30.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });
    const d = await c30.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message));
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html') + '?pwa=1');
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(400);
    const onLogin = !(await d.$('#iabLogin .ib'));
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn'); await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo'); await d.waitForTimeout(600);
    ok(onLogin && !(await d.$('#installBanner .ib')) && !(await d.$('#iabBanner .ib')) && await d.evaluate(()=>IN_PWA===true && localStorage.getItem('2c_install')==='done'),
       label + ', inside the installed app: no "I-install" banner and no "Buksan sa Chrome" banner, on the log-in page or after it');
    ok(derrs.length===0, 'no page error: ' + derrs.join(' | '));
    await c30.close();
  }

  // ================= December 14 (step 73): the GPS of the driver app, and the warehouse of a delivery =================
  console.log('— December 14 (step 73): the GPS keeps running and says why it fails (📍 Walang GPS · Ayusin); a delivery shows the warehouse the client chose (📍 Ihatid sa)');
  { const c31 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila' });      // no permission for the location
    await c31.addInitScript(()=>{      // a phone that refuses the location (Chromium without the permission only waits); window.__geo = 'ok' allows it
      window.__geo=1; const fix=()=>({ coords:{ latitude:14.6, longitude:120.98, accuracy:12 }, timestamp:Date.now() }), no=()=>({ code:window.__geo, message:['','User denied Geolocation','Position unavailable','Timeout expired'][window.__geo] });
      const geo={ getCurrentPosition(ok,bad){ setTimeout(()=>window.__geo==='ok'?ok(fix()):bad&&bad(no()), 30); }, watchPosition(ok,bad){ setTimeout(()=>window.__geo==='ok'?ok(fix()):bad&&bad(no()), 30); return 7; }, clearWatch(){} };
      Object.defineProperty(navigator, 'geolocation', { configurable:true, get:()=>geo }); });
    await c31.addInitScript(()=>{ window.__step73=true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); localStorage.setItem('2c_install','done'); }catch(e){} });
    const d = await c31.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message));
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])'); await d.waitForTimeout(300);
    ok(!/GPS/.test(await d.textContent('#netLine')), 'before the log-in the line says nothing about the GPS');
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn'); await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo'); await d.waitForTimeout(600);
    await d.waitForSelector('#gpsFix', { timeout: 8000 });
    const nl = (await d.textContent('#netLine')).replace(/\s+/g,' ').trim();
    ok(/Online/.test(nl) && /📍 Walang GPS · Ayusin/.test(nl) && await d.evaluate(()=>GPS.err && GPS.err.code===1 && GPS.watch===null), 'the location is not allowed: the top line says 📍 Walang GPS · Ayusin (and the GPS stops asking): ' + nl);
    await d.click('#gpsFix'); await d.waitForSelector('.gps-help');
    const help = (await d.textContent('.gps-help')).replace(/\s+/g,' ');
    ok(/Hindi makuha ang GPS/.test(help) && /Hindi pinapayagan ang location para sa 2C Driver/.test(help) && /Permissions → Location → Allow/.test(help) && /Site settings → Location/.test(help) && await d.isVisible('#gpsAgain'),
       'Ayusin tells why (the location is not allowed) and the steps on the phone and in Chrome');
    await d.screenshot({ path:'shots/84-gps-not-allowed-steps.png' });
    // the driver allows it and presses Subukan ulit
    await d.evaluate(()=>{ window.__geo='ok'; });
    await d.click('#gpsAgain'); await d.waitForFunction(()=>!document.querySelector('.gps-help'), null, { timeout: 20000 });
    await d.waitForTimeout(300);
    const nl2 = (await d.textContent('#netLine')).replace(/\s+/g,' ').trim();
    ok(/📍 GPS OK/.test(nl2) && !(await d.$('#gpsFix')) && await d.evaluate(()=>!!app.pos && Math.abs(app.pos.lat-14.6)<0.001), 'Subukan ulit after allowing it: 📍 GPS OK: ' + nl2);
    ok(await d.evaluate(()=>GPS.watch!==null), 'and the GPS keeps running while the app is open');
    const fast = await d.evaluate(async()=>{ const t=Date.now(); const p=await getPos(8000); return { ms: Date.now()-t, ok: !!p }; });
    ok(fast.ok && fast.ms < 300, 'a button that needs the location gets the running fix at once (' + fast.ms + ' ms), no waiting');
    await d.evaluate(()=>{ Object.defineProperty(document, 'hidden', { configurable:true, get:()=>true }); document.dispatchEvent(new Event('visibilitychange')); });
    ok(await d.evaluate(()=>GPS.watch===null), 'the app in the background: the GPS stops (the battery)');
    await d.evaluate(()=>{ Object.defineProperty(document, 'hidden', { configurable:true, get:()=>false }); document.dispatchEvent(new Event('visibilitychange')); });
    ok(await d.evaluate(()=>GPS.watch!==null), 'back in front: it runs again');
    // the location is off on the phone (code 2) and slow (code 3): their own steps
    await d.waitForTimeout(200); await d.evaluate(()=>{ window.__geo=2; gpsStop(); app.pos=null; GPS.err=null; renderNet(); }); await d.waitForSelector('#gpsFix');
    await d.click('#gpsFix'); await d.waitForSelector('.gps-help');
    ok(/Naka-off ang Location ng phone/.test(await d.textContent('.gps-help')) && /i-on ang Location/.test(await d.textContent('.gps-help')), 'the location of the phone is off: turn it on (quick settings)');
    await d.click('#gpsClose');
    await d.evaluate(()=>{ window.__geo=3; gpsStop(); GPS.err=null; renderNet(); }); await d.waitForFunction(()=>GPS.err && GPS.err.code===3); await d.waitForSelector('#gpsFix');
    await d.click('#gpsFix'); await d.waitForSelector('.gps-help');
    ok(/Matagal makuha ang GPS/.test(await d.textContent('.gps-help')), 'too slow: go out from under the roof');
    await d.click('#gpsClose');
    // a delivery to a client's warehouse: the address the client chose
    const did = await d.evaluate(()=>{ const tok=officeLogin('dispatch','test-pass-1').token;
      tripDto_ = function(x) { return x && x.containerNo==='WHDU7300015' ? 'MAIN WAREHOUSE · 12 Sample St., Valenzuela · 0917 000 0000' : ''; };      // the warehouse the client chose (the server test covers how it is found)
      const r = boardCreateDispatch(tok,{driver:'JUAN DELA CRUZ',tripType:'TALA_WH',pickup:getInitialAppData().tala,drop:'SAMPLE CLIENT WAREHOUSE',containerNo:'WHDU7300015',size:'40',shippingLine:'SAMPLE LINE'});
      return r.ok ? r.id : r.message; });
    await d.evaluate(()=>{ window.__geo='ok'; gpsStop(); GPS.err=null; renderNet(); loadInbox(); }); await d.waitForSelector('#adDto', { timeout: 8000 });
    const dto = (await d.textContent('#adDto')).replace(/\s+/g,' ').trim();
    ok(/^📍 Ihatid sa: MAIN WAREHOUSE · 12 Sample St\., Valenzuela · 0917 000 0000$/.test(dto), 'the trip card says where to deliver: ' + dto + ' (' + did + ')');
    await d.screenshot({ path:'shots/85-delivery-to-client-warehouse.png' });
    ok(derrs.length===0, 'no page error: ' + derrs.join(' | '));
    await c31.close(); }

  // ================= update 74: new trip pop-up, "Wala akong natatanggap na budget", the camera first =================
  { const c32 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c32.addInitScript(()=>{ window.__budget=true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); localStorage.setItem('2c_install','done'); }catch(e){} });
    const d = await c32.newPage(), derrs=[];
    await d.removeLocatorHandler(d.locator('#tpBg'));      // this test looks at the pop-up itself
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message));
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])');
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn'); await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo'); await d.waitForTimeout(600);
    const dt = async(sel)=>(await d.textContent(sel)).replace(/\s+/g,' ').trim();
    const said = re=>d.evaluate((src)=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>new RegExp(src).test(t.textContent)), re.source);
    const X = await d.evaluate(()=>{ const adm=officeLogin('dispatch','test-pass-1').token, hr=officeLogin('hr1','test-pass-3').token; boardData(hr);
      const x=boardCreateDispatch(adm,{driver:'JUAN DELA CRUZ',work:'HUSTLING',tripType:'TALA_PORT',pickup:getInitialAppData().tala,drop:'MICT',containerNo:'MSKU1234565',size:'40',shippingLine:'MAERSK',notes:'Gate 3, dalhin ang EIR'});
      const g=boardDisbAdd(hr,{name:'JUAN DELA CRUZ',amount:1500,purpose:'TRIP BUDGET',method:'CASH'}); return { x:x.id, g:g.id, ok:x.ok&&g.ok, hr:hr, adm:adm }; });
    ok(X.ok, '(the office sends JUAN a trip and a trip budget of ₱1,500)');
    await d.evaluate(()=>loadInbox()); await d.waitForSelector('#tpBg');
    const tp = await dt('#tpBg');
    ok(/Bagong byahe mula sa dispatcher/.test(tp) && /MSKU1234565 · 40' · MAERSK/.test(tp) && /Pickup/.test(tp) && /MICT/.test(tp) && /Gate 3, dalhin ang EIR/.test(tp) && /Dispatcher Ana/.test(tp) && /Tingnan ang byahe/.test(tp),
       'a new trip opens a pop-up with its details (route, container, note, who sent it): ' + tp.slice(0,160));
    await d.screenshot({ path:'shots/126-new-trip-popup.png' });
    await d.click('#tpGo'); ok(!(await d.$('#tpBg')) && await d.isVisible('#dispatchCard'), '"Tingnan ang byahe" closes it and shows the trip card');
    await d.evaluate(()=>loadInbox()); await d.waitForTimeout(200);
    ok(!(await d.$('#tpBg')), 'the pop-up comes once for a trip');
    // ---- "Wala akong natatanggap na budget" from the budget card
    await d.waitForSelector('#budgetCard [data-bnr-disb]');
    ok(/Wala akong natatanggap/.test(await dt('#budgetCard')), 'the budget card has "Wala akong natatanggap" beside Kumpirmahin');
    await d.click('#budgetCard [data-bnr-disb]'); await d.waitForSelector('#bnGo');
    ok(/Naka-hold ang byahe/.test(await dt('.sheet')), 'the sheet says the trip is on hold until the budget is sent and confirmed');
    await d.fill('#bnNote','wala pa sa akin'); await d.click('#bnGo');
    await d.waitForSelector('#dispatchCard #bnrLock');
    const lk = await dt('#dispatchCard');
    ok(!(await d.$('#adGo')) && /Naka-hold ang byahe/.test(lk) && /₱1,500\.00/.test(lk) && await said(/Naipaalam sa opisina/), 'sent: the trip card has no Simulan ang byahe, only the hold: ' + lk.slice(-150));
    await d.locator('#dispatchCard').scrollIntoViewIfNeeded(); await d.screenshot({ path:'shots/127-trip-on-hold-budget.png' });
    const F = await d.evaluate(()=>{ const r=__DB.getSheetByName('DRIVER FLAGS').rows; return r[r.length-1]; });
    ok(F[2]==='BUDGET' && F[12]==='OPEN' && F[11]==='wala pa sa akin', 'the board gets it (DRIVER FLAGS, open)');
    // the office sends it again: the driver is asked at once
    await d.evaluate((x)=>{ const f=boardData(x.hr).flags.open[0]; boardBudgetSent(x.hr,f.id,{amount:1500,method:'GCASH',ref:'7019998887776',record:true,reverse:true}); }, X);
    await d.evaluate(()=>loadInbox()); await d.waitForSelector('#lockBg #bnrAsk');
    const ask = await dt('#lockBg');
    ok(/Naipadala na ulit ng opisina ang budget/.test(ask) && /₱1,500\.00/.test(ask) && /GCash · Ref 7019998887776/.test(ask) && /Natanggap mo na ba\?/.test(ask), 'the budget sent again pops up at once: ' + ask.slice(0,170));
    await d.screenshot({ path:'shots/128-budget-sent-again.png' });
    await d.click('#lockBg [data-bnr="yes"]'); await d.waitForSelector('#adGo');
    ok(!(await d.$('#lockBg')) && !(await d.$('#bnrLock')) && await said(/Na-confirm ang budget/) && await d.evaluate(()=>__DB.getSheetByName('DRIVER FLAGS').rows.slice(-1)[0][12])==='CONFIRMED', '"Oo, natanggap ko": the hold is gone and Simulan ang byahe is back');
    // ---- the chassis plate no. and the camera first
    ok(/Chassis plate no\./.test(await dt('#dispatchCard')) && (await d.getAttribute('#adTrailer','placeholder'))==='hal. ABC 1234', 'the trip card asks for the chassis plate no.');
    await d.click('#adGo'); await d.waitForTimeout(300);
    if (await d.$('#baYes')) await d.click('#baYes');
    await d.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && !app.st.queued);
    await d.click('#nextBtns button:has-text("Nasa pickup na")'); await d.waitForSelector('#cfGo'); await d.click('#cfGo'); await d.waitForFunction(()=>app.st.status==='At Pickup' && !app.st.queued);
    await d.click('#nextBtns button:has-text("Yard out")'); await d.waitForSelector('#coGo');
    ok(/Chassis plate no\./.test(await dt('.sheet')), 'Container Out asks for the chassis plate no.');
    let [fc] = await Promise.all([d.waitForEvent('filechooser'), d.click('#coCAdd')]);
    ok(await fc.element().evaluate(e=>e.id==='fileIn' && e.getAttribute('capture')==='environment'), 'the photo button opens the camera at once');
    await d.evaluate(()=>document.getElementById('fileIn').dispatchEvent(new Event('cancel'))); await d.waitForSelector('#ppBg');
    ok(/Walang nakuhang litrato/.test(await dt('#ppBg')) && await d.isVisible('#ppGal') && !(await d.$('#ppUse')), 'the camera closed without a photo: open it again, or Pumili sa gallery');
    const cpng = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGN49uwOSYhhVMOohuGrAQCKD6gfFixt8QAAAABJRU5ErkJggg==','base64');
    await d.evaluate(()=>{ window.__ocrText='MAERSK\nMSKU 123456 5\n45G1'; });
    [fc] = await Promise.all([d.waitForEvent('filechooser'), d.click('#ppGal')]);
    ok(await fc.element().evaluate(e=>e.id==='fileAny'), '"Pumili sa gallery" opens the gallery');
    await fc.setFiles({ name:'container.png', mimeType:'image/png', buffer: cpng }); await d.waitForSelector('#ppImg');
    ok(/Ito ba ang litrato\?/.test(await dt('#ppBg')) && await d.isVisible('#ppUse') && /Kunan ulit/.test(await dt('#ppAgain')), 'the photo shows first: Gamitin, Kunan ulit, Pumili sa gallery');
    await d.screenshot({ path:'shots/129-photo-preview.png' });
    await d.click('#ppUse'); await d.waitForFunction(()=>{ const t=document.getElementById('coRead').textContent; return !!document.querySelector('#coCPh .thumb') && !!t && !/Binabasa/.test(t); });
    const rd = await dt('#coRead');
    ok(!(await d.$('#ppBg')) && /MSKU1234565/.test(rd) && !(await d.$('#coWrong')), '"Gamitin" puts it on the form, and it is read (the assigned container): ' + rd);
    // ---- Proof of Return (Empty) / Proof of Pick-up (Loaded): the receiver is picked from the office staff, the position comes from the system
    await d.evaluate(()=>closeSheet());
    await d.evaluate(()=>{ const sh=__DB.getSheetByName('DRIVER STATUS'), add=(cont,type,mins)=>{ const v=STATUS_HEADERS.map(()=>''); v[0]=new Date(Date.now()-mins*60000); v[SC['PLATE']]='NAA 1234'; v[SC['DRIVER']]='JUAN DELA CRUZ';
      v[SC['STATUS']]=S.DROPPED; v[SC['TRIP ID']]='T74-'+cont; v[SC['TRIP TYPE']]=type; v[SC['PICKUP']]='MICT'; v[SC['DROP / CONSIGNEE']]='ABC WAREHOUSE'; v[SC['CONTAINER NO.']]=cont; v[SC['SIZE']]='40'; sh.rows.splice(1,0,v); };
      add('TGHU7400011','PORT_WH',90); add('TGHU7400022','EMPTY_RETURN',60); });
    await d.click('.tabs button[data-go="trips"]'); await d.evaluate(()=>{ POR_PHOTO_REQUIRED=false; POR_PHOTO_FIELD=false; return loadReturns(); }); await d.waitForSelector('#porBtn:not([hidden])');      // (as delivered since update 61: no photo field)
    ok(/Proof of Return \/ Pick-up/.test(await dt('#porH3')), 'the card is called Proof of Return / Pick-up');
    await d.click('#porBtn'); await d.waitForSelector('#porGo');
    await d.click('#porTrips button:has-text("TGHU7400011")');
    ok(/Proof of Pick-up/.test(await dt('#porTitle')) && /I-save ang Proof of Pick-up/.test(await dt('#porGo')) && /Loaded · Pick-up/.test(await dt('#porTrips button:has-text("TGHU7400011")')), 'a loaded trip: the form is the Proof of Pick-up');
    await d.click('#porTrips button:has-text("TGHU7400022")');
    ok((await dt('#porTitle'))==='📄 Proof of Return' && !(await d.$eval('#porTrips button:has-text("TGHU7400011")', b=>b.classList.contains('on'))) && await said(/Hiwalay ang Proof of Return/),
       'an empty return picked after it: the Proof of Return, and the loaded trip is unticked (one kind per hand-over)');
    const opts = await d.$$eval('#porRecv option', os=>os.map(o=>o.textContent));
    ok(await d.evaluate(()=>document.getElementById('porRecv').tagName)==='SELECT' && opts.join('|')==='— Piliin ang office staff —|DISPATCHER ANA|GUARD DAN|HR CARLA|PLANNER BEN', 'the receiver is a list of the office staff: ' + opts.slice(1).join(', '));
    await d.click('#porDocs button >> nth=0');
    await d.click('#porGo'); await d.waitForTimeout(150);
    ok(await said(/Piliin ang tumanggap sa listahan ng office staff/), 'a receiver must be picked: ' + (await d.$$eval('.toast', ts=>ts.map(t=>t.textContent))).join(' | '));
    await d.selectOption('#porRecv','hr1');
    ok((await d.inputValue('#porPos'))==='HR' && (await d.getAttribute('#porPos','readonly'))!==null, 'the position fills itself from the system and cannot be typed over: HR');
    await d.locator('#porSig').scrollIntoViewIfNeeded(); await d.waitForTimeout(200);
    { const r = await d.locator('#porSig').boundingBox(); const x0=r.x+40, y0=r.y+r.height*0.62;
      await d.mouse.move(x0,y0); await d.mouse.down(); for(let i=1;i<=60;i++) await d.mouse.move(x0+i*4.2, y0-Math.sin(i/4.5)*(34-i*0.3)-i*0.25, {steps:2}); await d.mouse.up(); }
    await d.waitForFunction(()=>!document.querySelector('.toast'), null, {timeout:8000}).catch(()=>{});
    await d.evaluate(()=>document.getElementById('porTitle').scrollIntoView({block:'start'})); await d.screenshot({ path:'shots/130-proof-of-return-staff.png' });
    await d.evaluate(()=>document.getElementById('porRecv').previousElementSibling.scrollIntoView({block:'start'})); await d.screenshot({ path:'shots/130b-proof-of-return-receiver.png' });
    const nP = await d.evaluate(()=>{ const t=__DB.getSheetByName('PROOF OF RETURN'); return t ? t.rows.length : 0; });
    await d.click('#porGo'); await d.waitForFunction(n=>{ const t=__DB.getSheetByName('PROOF OF RETURN'); return t && t.rows.length>n && !document.querySelector('#sheetRoot .sheet'); }, nP, {timeout:20000})
      .catch(async e=>{ throw new Error('not saved: ' + (await d.$$eval('.toast', ts=>ts.map(t=>t.textContent))).join(' | ')); });
    const PR = await d.evaluate(()=>{ const r=__DB.getSheetByName('PROOF OF RETURN').rows, h=r[0], l=r[r.length-1]; return { by:l[h.indexOf('RECEIVED BY')], pos:l[h.indexOf('RECEIVER POSITION')], user:l[h.indexOf('RECEIVER USER')], title:l[h.indexOf('TITLE')], cont:l[h.indexOf('CONTAINERS')] }; });
    ok(PR.by==='HR CARLA' && PR.pos==='HR' && PR.user==='hr1' && PR.title==='Proof of Return' && PR.cont==='TGHU7400022' && await said(/Na-save ang Proof of Return/), 'saved: the receiver, the position and the account from the system, called Proof of Return: ' + JSON.stringify(PR));
    await d.waitForSelector('#porList .item'); ok(/Proof of Return · /.test(await dt('#porList .item')), 'the hand-over is listed with its name');
    // ---- a new version on the server while the app is open: "Ina-update ang system…", then "Updated na ang system"
    await d.click('.tabs button[data-go="status"]'); await d.waitForTimeout(200);
    const V = n => Math.floor(n/100)+"."+Math.floor(n/10)%10+"."+n%10, PB = await d.evaluate(()=>PAGE_BUILD), PN = PB + 1;      // update 75: relative to the version of these files
    await d.evaluate((n)=>{ APP_BUILD=n; return loadInbox(); }, PN); await d.waitForSelector('#updBg');
    ok(/Ina-update ang system/.test(await dt('#updBg')) && (await dt('#updBg')).includes('Version '+V(PB)+' → '+V(PN)) && (await d.$$('#updSteps li')).length===5, 'the server answers with version '+V(PN)+': the app says it is updating, with its five steps');
    await d.waitForSelector('#updSteps li[data-s="2"].run, #updSteps li[data-s="2"].ok'); await d.screenshot({ path:'shots/131-updating-the-system.png' });
    await d.waitForSelector('#updGo', {timeout:15000});
    const US = await d.$$eval('#updSteps li', ls=>ls.map(l=>l.className+': '+l.textContent.replace(/\s+/g,' ').trim()));
    ok(US[0]==='ok: Hinahanap ang pinakabagong version · version '+V(PN) && /^ok: Itinatabi ang mga hindi pa naipapadala/.test(US[1]) && /^ok: Binubura ang lumang kopya/.test(US[2]) && /^ok: Dina-download/.test(US[3]) && /^run: Ini-restart ang app/.test(US[4]) &&
       (await d.getAttribute('#updGo','href'))==='https://script.google.com/macros/s/TEST/exec' && (await d.getAttribute('#updGo','target'))==='_top', 'each step is ticked; the last one needs a tap: "I-restart ang app" opens the link of the app: ' + US.join(' | '));
    ok(await d.evaluate((n)=>JSON.parse(localStorage.getItem('2c_upd')).to===n && !localStorage.getItem('2c_init'), PN), 'the phone remembers what it updates to; the old copy of the lists is gone');
    await d.screenshot({ path:'shots/132-update-restart.png' });
    await d.evaluate((pb)=>{ APP_BUILD=pb; VERSION_NOTES=true; document.getElementById('updBg').remove(); UPD.busy=false; localStorage.setItem('2c_upd', JSON.stringify({ from:pb-1, to:pb, at:Date.now() })); updDone(); }, PB);
    await d.waitForFunction(()=>{ const l=document.querySelector('#updNew li'); return l && !/Kinukuha/.test(l.textContent); }).catch(async e=>{ throw new Error('no list: ' + (await d.evaluate(()=>{ const b=document.getElementById('updBg'); return b ? b.textContent : 'NO updBg; 2c_upd=' + localStorage.getItem('2c_upd') + ' token=' + !!app.token; }))); });
    const CV = await d.evaluate((pb)=>{ const c = APP_CHANGES.find(x=>x.v===pb) || {}; return { date:c.date||'', n:(c.d||[]).length, first:((c.d||[])[0]||'').slice(0,30) }; }, PB);
    const UD = await dt('#updBg'), nNew = (await d.$$('#updNew li:not(.muted)')).length;
    ok(/Updated na ang system/.test(UD) && UD.includes('Version '+V(PB)+' ka na ngayon ('+CV.date+')') && UD.includes('Bago sa version '+V(PB)) && /Gamitin ang system/.test(UD) &&
       (CV.n ? nNew===CV.n && UD.includes(CV.first) : nNew===1 && /Walang bago sa app ng driver sa version na ito/.test(UD)),
       'the new version opens with "Updated na ang system", the version and its date, and what is new (' + nNew + ' lines)');
    await d.screenshot({ path:'shots/133-system-updated.png' });
    await d.click('#updUse'); ok(!(await d.$('#updBg')) && await d.evaluate(()=>!localStorage.getItem('2c_upd')), '"Gamitin ang system" closes it; it is shown once');
    await d.evaluate(()=>openVersionNotes()); await d.waitForSelector('#vnList .vn-ver');      // (what the version at the top opens)
    ok((await dt('#vnState')).includes('Up to date: version '+V(PB)+' ang page at ang server') && /ito ang version mo/.test(await dt('#vnList .vn-ver')), 'the version at the top: page and server are both '+V(PB));
    await d.evaluate((n)=>{ closeSheet(); app.init.build=n; openVersionNotes(); }, PN); await d.waitForSelector('#vnUpd');
    ok((await dt('#vnState')).includes('May bagong version: '+V(PN)), 'when the server is newer it says so, with "I-update ngayon"');
    await d.evaluate((pb)=>{ app.init.build=pb; closeSheet(); }, PB);
    ok(derrs.length===0, 'no page error: ' + derrs.join(' | '));
    await c32.close(); }

  // ================= update 77: the quick speed wins: a save shows at once, Aking Byahe and Sahod kept in the app's memory, the lists only when they changed =================
  { const c33 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c33.addInitScript(()=>{
      // what the page saved is carried over a reload in window.name, with the server's key and the driver's password (as in the speed check above)
      try{ const o=JSON.parse(window.name||'null'); window.name=''; if(o){ localStorage.clear(); Object.keys(o).forEach(k=>localStorage.setItem(k,o[k])); } }catch(e){}
      try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); localStorage.setItem('2c_install','done'); }catch(e){}
      window.__step57=true; window.__step61=true; window.__step62=true; window.__step63=true; window.__step64=true; window.__step73=true; window.__step77=true; window.__budget=true;
      let g; Object.defineProperty(window,'google',{ configurable:true, get(){ return g; }, set(v){
        try{ const k=JSON.parse(localStorage.getItem('__keep')||'null'); if(k){ __props.SESSION_SECRET=k.secret; const s=loginUser('2c-0001','000000'); changePassword(s.token,'','secret1'); } }catch(e){ console.log('KEEP ERR',e.message); }
        // the answers of the start: did the lists come with it?
        const o=window.getStart; window.getStart=function(){ const r=o.apply(this,arguments); window.__starts=(window.__starts||[]).concat([{ init:!!(r&&r.init), same:!!(r&&r.initSame), have:String(arguments[2]||'') }]); return r; };
        g=v; } });
    });
    const d = await c33.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message));
    d.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource|SERVER ERR/.test(m.text())) derrs.push(m.text()); });
    await d.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])');
    await d.fill('#liId','2c-0001'); await d.fill('#liPw','000000'); await d.click('#liBtn'); await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew'); await d.fill('#pwNew','secret1'); await d.fill('#pwNew2','secret1'); await d.click('#pwGo');
    await d.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    const dt = async(sel)=>(await d.textContent(sel)).replace(/\s+/g,' ').trim();
    const said = re=>d.evaluate((src)=>Array.prototype.some.call(document.querySelectorAll('.toast'), t=>new RegExp(src).test(t.textContent)), re.source);
    const slow = (fn, ms)=>d.evaluate(([f,m])=>{ window.__slowFns=Object.assign(window.__slowFns||{}, { [f]:m }); }, [fn, ms]);
    const noToast = ()=>d.evaluate(()=>{ const t=document.getElementById('toasts'); if (t) t.innerHTML=''; Array.prototype.forEach.call(document.querySelectorAll('.toast'), x=>x.remove()); });
    const statusRows = (st)=>d.evaluate((s)=>{ const t=__DB.getSheetByName('DRIVER STATUS'); return t ? t.rows.filter(r=>r[1]==='NAA 1234' && r[3]===s).map(r=>r[0] instanceof Date ? r[0].toISOString() : String(r[0])) : []; }, st);
    ok(await d.evaluate(()=>FAST_SAVE===true && KEEP_SECS===60 && INIT_SAME===true && app.init.fastSave===true && app.init.keepSecs===60 && /^[A-Za-z0-9]{16}$/.test(app.init.v)),
       'as delivered: the app is told that its saves show at once and that its lists are kept 60 seconds; its lists carry their mark');

    // ---- a status tap shows at once; the portal answers later (a slow signal)
    await slow('recordStatus', 6000);
    await d.click('#nextBtns button:has-text("Undermaintenance")'); await d.waitForSelector('#cfGo');
    let t0 = Date.now(); await d.click('#cfGo');
    await d.waitForFunction(()=>document.getElementById('curStatus').textContent==='Undermaintenance', null, {timeout:2000});
    const F1 = { ms:Date.now()-t0, time:await dt('#curTime'), dis:await d.$$eval('#nextBtns button', bs=>bs.length>0 && bs.every(x=>x.disabled)), rows:(await statusRows('Undermaintenance')).length,
      tap:await d.evaluate(()=>JSON.parse(localStorage.getItem('2c_live_tap')||'null')), mark:await d.evaluate(()=>app.init.v) };
    ok(F1.ms < 2000 && /ipinapadala…/.test(F1.time) && F1.dis && F1.rows===0 && F1.tap && F1.tap.status==='Undermaintenance',
       'the tap shows on the card at once (' + F1.ms + ' ms), marked "ipinapadala…", before the portal has it; the next buttons wait for the answer, and the tap is kept on the phone: ' + F1.time);
    await noToast(); await d.screenshot({ path:'shots/134-status-shows-at-once.png' });
    // ---- the app is closed before the portal answered: at the next opening the tap goes in the line of the phone and is sent
    await d.evaluate(()=>{ localStorage.setItem('__keep', JSON.stringify({ secret: __props.SESSION_SECRET })); window.name=JSON.stringify(localStorage); });
    await d.reload().catch(()=>{});
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForFunction(()=>app.st && app.st.status==='Undermaintenance' && !app.st.queued && !app.saving && outbox().length===0 && !!__DB.getSheetByName('DRIVER STATUS') && __DB.getSheetByName('DRIVER STATUS').rows.some(r=>r[3]==='Undermaintenance'), null, {timeout:15000})
      .catch(async e=>{ throw new Error('not sent after the reopening: ' + JSON.stringify(await d.evaluate(()=>({ st:app.st&&app.st.status, q:outbox().length, live:localStorage.getItem('2c_live_tap'), saving:app.saving })))); });
    const B1 = await d.evaluate(()=>({ time:document.getElementById('curTime').textContent, live:localStorage.getItem('2c_live_tap'), starts:window.__starts||[] }));
    const R1 = await statusRows('Undermaintenance');
    ok(R1.length===1 && R1[0]===F1.tap.at && !/ipinapadala|naka-pila/.test(B1.time) && !B1.live,
       'the app was closed before the answer: at the next opening the tap is sent from the line of the phone; the portal has it once, with the time of the tap, and the card is as the portal says');
    ok(B1.starts.length===1 && B1.starts[0].same && !B1.starts[0].init && B1.starts[0].have===F1.mark,
       'opened again, the lists the phone kept are not downloaded again: the portal answers that they are the same (mark ' + F1.mark + ')');

    // ---- a trip from the office: "Simulan ang byahe" shows the trip started at once
    await d.click('#nextBtns button:has-text("Standby")'); await d.click('#cfGo');
    await d.waitForFunction(()=>app.st && app.st.status==='Standby' && !app.saving, null, {timeout:6000});
    const X = await d.evaluate(()=>{ const adm=officeLogin('dispatch','test-pass-1').token;
      const x=boardCreateDispatch(adm,{driver:'JUAN DELA CRUZ',work:'HUSTLING',tripType:'TALA_PORT',pickup:getInitialAppData().tala,drop:'MICT',containerNo:'MSKU1234565',size:'40',shippingLine:'MAERSK'}); return { ok:x.ok, id:x.id }; });
    ok(X.ok, '(the office sends JUAN a trip)');
    await d.evaluate(()=>loadInbox()); await d.waitForSelector('#adGo');
    await slow('recordStatus', 2500);
    t0 = Date.now(); await d.click('#adGo');
    await d.waitForFunction(()=>document.getElementById('curStatus').textContent==='On The Way Pickup', null, {timeout:2000});
    const F2 = { ms:Date.now()-t0, time:await dt('#curTime'), started:(await statusRows('On The Way Pickup')).length };
    ok(F2.ms < 2000 && /ipinapadala…/.test(F2.time) && F2.started===0, 'Simulan ang byahe: the trip shows as started at once (' + F2.ms + ' ms), "ipinapadala…"');
    await d.waitForFunction(()=>!app.saving && app.st && app.st.tripId && app.st.tripId!=='pending', null, {timeout:8000});
    const A2 = await d.evaluate(()=>({ trip:app.st.tripId, time:document.getElementById('curTime').textContent, dis:Array.prototype.some.call(document.querySelectorAll('#nextBtns button'), x=>x.disabled) }));
    ok(!/ipinapadala/.test(A2.time) && !A2.dis && (await statusRows('On The Way Pickup')).length===1, 'when the portal answers, its answer takes the place of what the phone showed: trip ' + A2.trip + ', and the next buttons are free again');

    // ---- the portal refuses a tap: the card goes back and says why
    await d.evaluate(()=>{ window.__realRecord=window.recordStatus; window.recordStatus=function(){ throw new Error('Hindi puwede: sarado pa ang gate (test)'); }; });
    await slow('recordStatus', 1500); await noToast();
    await d.click('#nextBtns button:has-text("Nasa pickup na")'); await d.click('#cfGo');
    await d.waitForFunction(()=>document.getElementById('curStatus').textContent==='At Pickup', null, {timeout:2000});
    ok(/ipinapadala…/.test(await dt('#curTime')), '(the next tap, At Pickup, shows at once too)');
    await d.waitForFunction(()=>!app.saving, null, {timeout:6000});
    ok((await dt('#curStatus'))==='On The Way Pickup' && await said(/sarado pa ang gate/) && await d.evaluate(()=>!localStorage.getItem('2c_live_tap') && outbox().length===0 && !app.st.saving),
       'the portal refuses it: the card goes back to On The Way Pickup and the reason is shown; nothing waits on the phone');
    await d.screenshot({ path:'shots/135-refused-goes-back.png' });
    await d.evaluate(()=>{ window.recordStatus=window.__realRecord; });
    // ---- the signal is lost on the way: the tap waits in the line of the phone, as one made without signal
    await slow('recordStatus', 1500); await noToast();
    await d.click('#nextBtns button:has-text("Nasa pickup na")'); await d.click('#cfGo');
    await d.waitForFunction(()=>document.getElementById('curStatus').textContent==='At Pickup', null, {timeout:2000});
    await d.evaluate(()=>{ window.__offline=true; });
    await d.waitForFunction(()=>!app.saving, null, {timeout:6000});
    const Q1 = await d.evaluate(()=>({ q:outbox().length, st:app.st.status, queued:!!app.st.queued, time:document.getElementById('curTime').textContent }));
    ok(Q1.q===1 && Q1.st==='At Pickup' && Q1.queued && /naka-pila pa/.test(Q1.time) && await said(/Walang signal\. Naka-pila/), 'the signal is lost before the answer: the tap waits in the line of the phone ("naka-pila pa"), as before');
    await d.evaluate(()=>{ window.__offline=false; window.__slowFns={}; return flush(); });
    await d.waitForFunction(()=>outbox().length===0 && app.st && app.st.status==='At Pickup' && !app.st.queued, null, {timeout:8000});
    ok((await statusRows('At Pickup')).length===1, 'with signal again it is sent once: the portal has At Pickup');

    // ---- a chat message shows at once
    await slow('sendChat', 2000);
    await d.click('#chatFab'); await d.waitForSelector('.gc-conv[data-room="DEPT:DISPATCH"]'); await d.click('.gc-conv[data-room="DEPT:DISPATCH"]'); await d.waitForSelector('#chatIn');
    const chatRows = ()=>d.evaluate(()=>((__DB.getSheetByName('DRIVER CHAT')||{rows:[]}).rows).map(r=>r.find(c=>/^(Nasa gate na po ako|Mahaba ang pila|Hindi ito maipapadala)$/.test(String(c)))).filter(Boolean));
    await d.fill('#chatIn','Nasa gate na po ako'); t0 = Date.now(); await d.click('#chatSend');
    await d.waitForFunction(()=>/Nasa gate na po ako/.test(document.getElementById('chatBox').textContent), null, {timeout:1500});
    const C1 = { ms:Date.now()-t0, box:await dt('#chatBox'), inp:await d.inputValue('#chatIn'), rows:(await chatRows()).length };
    ok(C1.ms < 1500 && /Nasa gate na po ako\s*ipinapadala…/.test(C1.box) && C1.inp==='' && C1.rows===0,
       'a chat message shows in the conversation at once (' + C1.ms + ' ms, "ipinapadala…") and the box is free for the next one, before the portal has it');
    await d.fill('#chatIn','Mahaba ang pila'); await d.click('#chatSend');      // a second one while the first is on its way
    await d.waitForFunction(()=>/Mahaba ang pila/.test(document.getElementById('chatBox').textContent), null, {timeout:1500});
    await noToast(); await d.screenshot({ path:'shots/136-chat-shows-at-once.png' });
    await d.waitForFunction(()=>!(CHAT.pend||[]).length && !/ipinapadala/.test(document.getElementById('chatBox').textContent), null, {timeout:12000});
    const C2 = await chatRows();
    ok(C2.join(' | ')==='Nasa gate na po ako | Mahaba ang pila' && /Nasa gate na po ako/.test(await dt('#chatBox')) && /Mahaba ang pila/.test(await dt('#chatBox')),
       'both are sent one after the other, in the order typed, and the conversation then shows them as the portal has them: ' + C2.join(' | '));
    await d.evaluate(()=>{ window.__realChat=window.sendChat; window.sendChat=function(){ throw new Error('Hindi naipadala: sarado ang chat (test)'); }; window.__slowFns={}; });
    await d.fill('#chatIn','Hindi ito maipapadala'); await d.click('#chatSend');
    await d.waitForFunction(()=>document.getElementById('chatIn').value==='Hindi ito maipapadala', null, {timeout:5000});
    ok(!/Hindi ito maipapadala/.test(await dt('#chatBox')) && await said(/sarado ang chat/) && (await chatRows()).length===2,
       'a message the portal refuses leaves the conversation, its words go back in the box, and the reason is shown');
    await d.evaluate(()=>{ window.sendChat=window.__realChat; closeSheet(); });

    // ---- a budget the driver confirms shows as received at once
    const G = await d.evaluate(()=>{ const hr=officeLogin('hr1','test-pass-3').token; boardData(hr); const g=boardDisbAdd(hr,{name:'JUAN DELA CRUZ',amount:1500,purpose:'TRIP BUDGET',method:'CASH'}); return { ok:g.ok, hr }; });
    ok(G.ok, '(HR releases a trip budget of ₱1,500 to JUAN)');
    await d.evaluate(()=>loadInbox()); await d.waitForSelector('#budgetCard button[data-bg]');
    await slow('confirmBudget', 2500); await noToast();
    await d.click('#budgetCard button[data-bg]'); await d.waitForSelector('#bgGo'); t0 = Date.now(); await d.click('#bgGo');
    await d.waitForFunction(()=>!document.querySelector('#sheetRoot .sheet') && !document.querySelector('#budgetCard button[data-bg]'), null, {timeout:2000});
    const waitingOnServer = ()=>d.evaluate(()=>getInbox(app.token, app.plate).budgets.waiting.filter(x=>Number(x.amount)===1500).length);
    const G1 = { ms:Date.now()-t0, card:await d.isVisible('#budgetCard') ? await dt('#budgetCard') : '', server:await waitingOnServer() };
    ok(G1.ms < 2000 && G1.server===1 && (!G1.card || /Natanggap/.test(G1.card) && /ipinapadala…/.test(G1.card)),
       'Kumpirmahin: the budget shows as received at once (' + G1.ms + ' ms) while the portal does not have it yet: ' + (G1.card || '(card closed)').slice(0,120));
    if (G1.card) await d.screenshot({ path:'shots/138-budget-received-at-once.png' });
    await d.evaluate(()=>loadInbox()); await d.waitForTimeout(300);
    ok(!(await d.$('#budgetCard button[data-bg]')), 'an inbox read while the confirmation is on its way does not put the budget back');
    await d.waitForFunction(()=>!Object.keys(BG_SAVING).length, null, {timeout:8000});
    ok((await waitingOnServer())===0 && !(await d.$('#budgetCard button[data-bg]')), 'then the portal has it: the budget is received');
    // a confirmation the portal refuses puts the budget back on the card
    await d.evaluate((hr)=>boardDisbAdd(hr,{name:'JUAN DELA CRUZ',amount:800,purpose:'TRIP BUDGET',method:'CASH'}), G.hr);
    await d.evaluate(()=>loadInbox()); await d.waitForSelector('#budgetCard button[data-bg]');
    await d.evaluate(()=>{ window.__realConfirm=window.confirmBudget; window.confirmBudget=function(){ throw new Error('Hindi pa puwede: test'); }; window.__slowFns={ confirmBudget:1200 }; });
    await noToast(); await d.click('#budgetCard button[data-bg]'); await d.waitForSelector('#bgGo'); await d.click('#bgGo');
    await d.waitForFunction(()=>!document.querySelector('#budgetCard button[data-bg]'), null, {timeout:2000});
    await d.waitForFunction(()=>!!document.querySelector('#budgetCard button[data-bg]'), null, {timeout:6000});
    ok(await said(/Hindi pa puwede/) && /₱800/.test(await dt('#budgetCard')), 'a confirmation the portal refuses puts the budget back on the card, with the reason');
    await d.evaluate(()=>{ window.confirmBudget=window.__realConfirm; window.__slowFns={}; });

    // ---- Aking Byahe and Sahod: what was kept shows at once; the portal is asked again only after a minute
    await d.evaluate(()=>{ window.__n={}; ['getMyTrips','getMyReturns','getMyPendingReports','getMyPay','getMyCashAdvances'].forEach(f=>{ const o=window[f]; window[f]=function(){ window.__n[f]=(window.__n[f]||0)+1; return o.apply(this,arguments); }; }); });
    const tabTo = t=>d.click('.tabs button[data-go="'+t+'"]'), N = ()=>d.evaluate(()=>Object.assign({ getMyTrips:0, getMyReturns:0, getMyPendingReports:0, getMyPay:0, getMyCashAdvances:0 }, window.__n));
    await tabTo('trips'); await d.waitForFunction(()=>window.__n.getMyTrips===1 && !document.querySelector('#tripList .spinner'), null, {timeout:6000});
    await tabTo('status'); let n0 = await N(); await tabTo('trips');
    let K1 = await d.evaluate(()=>!!document.querySelector('#tripList .spinner')), n1 = await N(); await d.waitForTimeout(400); n1 = await N();
    ok(!K1 && n1.getMyTrips===n0.getMyTrips && n1.getMyReturns===n0.getMyReturns && n1.getMyPendingReports===n0.getMyPendingReports,
       'Aking Byahe opened again within a minute shows its lists at once (no spinner) and asks the portal nothing');
    await tabTo('pay'); await d.waitForFunction(()=>window.__n.getMyPay===1 && !document.querySelector('#payBody .spinner'), null, {timeout:6000});
    await tabTo('status'); n0 = await N(); await tabTo('pay');
    K1 = await d.evaluate(()=>!!document.querySelector('#payBody .spinner')); await d.waitForTimeout(400); n1 = await N();
    ok(!K1 && n1.getMyPay===n0.getMyPay && n1.getMyCashAdvances===n0.getMyCashAdvances, 'Sahod too: shown at once from the app\'s memory, nothing asked of the portal');
    await noToast(); await d.screenshot({ path:'shots/137-sahod-shown-at-once.png' });
    // kept for more than a minute: shown at once, and asked again in the background; a change then shows
    await d.evaluate(()=>{ Object.keys(KEEP).forEach(k=>{ KEEP[k].at-=61000; });
      const o=window.getMyTrips; window.getMyTrips=function(){ return [{ containerNo:'TEST7700001', size:'40', total:999, tripLabel:'Test', tripType:'PORT_TALA', pickup:'MICT', drop:'TCSI', tripDate:'Dec 15', plate:'NAA 1234', budget:0 }].concat(o.apply(this,arguments)); }; });
    await tabTo('status'); n0 = await N(); await tabTo('trips');
    K1 = await d.evaluate(()=>!!document.querySelector('#tripList .spinner'));
    await d.waitForFunction(()=>/TEST7700001/.test(document.getElementById('tripList').textContent), null, {timeout:6000});
    n1 = await N();
    ok(!K1 && n1.getMyTrips===n0.getMyTrips+1, 'kept for more than a minute: the list shows at once, the portal is asked again in the background, and what changed then shows');
    // what the driver saves asks afresh
    n0 = await N(); await d.evaluate(()=>loadCA()); await d.waitForFunction((n)=>window.__n.getMyCashAdvances===n+1, n0.getMyCashAdvances, {timeout:4000}).catch(()=>{});
    ok((await N()).getMyCashAdvances===n0.getMyCashAdvances+1, 'after a save (a cash advance asked, a report sent) the list is asked afresh, even when the kept one is new');
    await d.evaluate(()=>{ KEEP_SECS=0; app.init=getInitialAppData(app.token); });
    await tabTo('status'); n0 = await N(); await tabTo('pay');
    await d.waitForFunction((n)=>window.__n.getMyPay===n+1, n0.getMyPay, {timeout:4000}).catch(()=>{});
    ok((await N()).getMyPay===n0.getMyPay+1, 'KEEP_SECS = 0: each opening of a tab asks the portal, as before');
    await d.evaluate(()=>{ KEEP_SECS=60; app.init=getInitialAppData(app.token); });

    // ---- ten minutes later the app asks for its lists with their mark: nothing changed, so only "same" comes back
    await tabTo('status');
    await d.evaluate(()=>{ window.__ia=[]; const o=window.getInitialAppData; window.getInitialAppData=function(){ const r=o.apply(this,arguments); window.__ia.push({ have:String(arguments[1]||''), same:!!(r&&r.same) }); return r; }; app.initAt=Date.now()-11*60000; });
    const v0 = await d.evaluate(()=>app.init.v);
    await d.evaluate(()=>refreshStatus()); await d.waitForFunction(()=>window.__ia.length===1, null, {timeout:5000});
    const IA = await d.evaluate(()=>({ a:window.__ia[0], v:app.init.v, plates:(app.init.plates||[]).length, saved:JSON.parse(localStorage.getItem('2c_init')||'{}').v }));
    ok(IA.a.have===v0 && IA.a.same && IA.v===v0 && IA.plates>0 && IA.saved===v0, 'ten minutes later the app asks for its lists with their mark; nothing changed, so only "same" comes back and the lists stay as they are');
    ok(derrs.length===0, 'no page error: ' + derrs.join(' | '));
    await c33.close(); }

  // ================= update 78: one log-in for every app =================
  console.log('— update 78: one log-in for every app (the log-in of the driver app takes any 2C account)');
  { const c78 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, timezoneId:'Asia/Manila' });
    await c78.addInitScript(()=>{ try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); localStorage.setItem('2c_install','done'); }catch(e){}
      window.__winOpen=[]; window.open=function(u,t){ window.__winOpen.push([String(u),String(t)]); return null; }; });
    const d = await c78.newPage(), derrs=[];
    d.on('pageerror', e=>derrs.push('PAGEERR '+e.message));
    await d.route(/googleapis|gstatic|openstreetmap|drive\.google\.com|unpkg/, r=>r.abort());
    await d.goto('file://' + path.resolve('test.html'));
    await d.waitForSelector('#loginView:not([hidden])');
    ok(/Isang log-in para sa lahat/.test(await d.textContent('#liAll')) && await d.isHidden('#liOpen'), 'the log-in says it is one log-in for all (office: username, broker and shipper: email)');
    // an office account typed in the driver app
    await d.fill('#liId','dispatch'); await d.fill('#liPw','test-pass-1'); await d.click('#liBtn');
    await d.waitForSelector('#liOpen:not([hidden])');
    const O = await d.evaluate(()=>({ msg:document.getElementById('liMsg').textContent, href:document.getElementById('liOpen').getAttribute('href'), txt:document.getElementById('liOpen').textContent,
      opened:window.__winOpen.slice(), pw:document.getElementById('liPw').value, token:localStorage.getItem('2c_token'), view:!document.getElementById('loginView').hidden }));
    ok(/^Account ito ng 2C Board\. Binubuksan ang 2C Board…$/.test(O.msg) && /\?page=board&go=[A-Za-z0-9]{40}$/.test(O.href) && O.txt==='Buksan ang 2C Board' && O.view && !O.token && O.pw==='',
       'an office username in 2C Driver: "Account ito ng 2C Board", a button to open it, no driver session, the password cleared');
    ok(O.opened.length===1 && O.opened[0][0]===O.href && O.opened[0][1]==='_top', 'and 2C Board is opened at once in the same window (the button stays for a browser that refuses)');
    await d.screenshot({ path:'shots/d139-one-login-office-in-driver-app.png' });
    // inside the installed app: the GitHub page of 2C Board, asked of the page around the app
    await d.evaluate(()=>{ IN_PWA=true; window.__posted=[]; window.top.postMessage=function(m){ window.__posted.push(m); }; window.__winOpen=[]; });
    await d.fill('#liId','dispatch'); await d.fill('#liPw','test-pass-1'); await d.click('#liBtn');
    await d.waitForFunction(()=>window.__posted.length===1);
    const P = await d.evaluate(()=>({ p:window.__posted[0], href:document.getElementById('liOpen').getAttribute('href'), opened:window.__winOpen.length }));
    ok(P.p.type==='2c-go' && /^https:\/\/(manuobueniii\.github\.io\/2CPORTAL|app\.2ctechsystems\.com)\/board\/\?go=[A-Za-z0-9]{40}$/.test(P.p.url) && P.href===P.p.url && P.opened===0, 'inside the installed app: the page of the installed 2C Board on GitHub, asked of the page around the app');
    await d.evaluate(()=>{ IN_PWA=false; });
    // a driver who logged in on another app arrives with the one-time code
    const code = await d.evaluate(()=>portalSignIn('2c-0001','000000','board').go);
    await d.evaluate((c)=>goIn(c), code);
    await d.waitForSelector('#appView:not([hidden])');
    await d.waitForSelector('#pwNew');
    ok(await d.evaluate(()=>app.user && app.user.idNo==='2C-0001' && localStorage.getItem('2c_token')===app.token), 'a driver with the code of another app: logged in here, and asked to choose a password as at a first log-in');
    await d.fill('#pwNew','secret78'); await d.fill('#pwNew2','secret78'); await d.click('#pwGo');
    await d.waitForFunction(()=>!document.querySelector('#sheetRoot .sheet'));
    // the code works once
    await d.evaluate(()=>{ localStorage.removeItem('2c_token'); app.token=''; show('loginView'); document.getElementById('liMsg').textContent=''; });
    await d.evaluate((c)=>goIn(c), code);
    await d.waitForFunction(()=>/Nag-expire na ang pag-log in/.test(document.getElementById('liMsg').textContent));
    ok(await d.isVisible('#loginView'), 'the same code a second time: "Nag-expire na ang pag-log in", and the log-in screen');
    // a driver in the driver app: as before
    await d.fill('#liId','2C-0001'); await d.fill('#liPw','secret78'); await d.click('#liBtn'); await d.waitForSelector('#appView:not([hidden])');
    ok(await d.evaluate(()=>app.user.idNo==='2C-0001'), 'a driver logs in as before');
    ok(derrs.length===0, 'no page error: ' + derrs.join(' | '));
    await c78.close(); }
  // ================= update 79: the chassis comes from the tractor; the driver does not type it =================
  console.log('— update 79: the chassis plate no. is the chassis the office assigned to the tractor (no typing)');
  { const c79 = await b.newContext({ reducedMotion:'reduce', deviceScaleFactor:2, viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation'] });
    await c79.addInitScript(()=>{ window.__driverStarts = true; window.__chassisLock = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); localStorage.setItem('2c_install','done'); }catch(e){} });
    const g = await c79.newPage(), gerrs=[];
    g.on('pageerror', e=>gerrs.push('PAGEERR '+e.message));
    await g.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await g.route(/googleapis|gstatic|openstreetmap|drive\.google\.com/, r=>r.abort());
    await g.goto('file://' + path.resolve('test.html'));
    await g.waitForSelector('#loginView:not([hidden])');
    await g.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token; boardChassisSave(t,{no:'CV-201',tractor:'NAA 1234',addOnly:true}); boardChassisSave(t,{no:'CV-202',addOnly:true}); });
    await g.fill('#liId','2c-0001'); await g.fill('#liPw','000000'); await g.click('#liBtn');
    await g.waitForSelector('#appView:not([hidden])');
    await g.waitForSelector('#pwNew'); await g.fill('#pwNew','secret79'); await g.fill('#pwNew2','secret79'); await g.click('#pwGo');
    await g.waitForFunction(()=>app.notifs && app.st && !document.querySelector('#sheetRoot .sheet'));
    await g.click('#nextBtns button:has-text("Papunta sa pickup")'); await g.waitForSelector('#ntTypes button[data-t="PORT_TALA"]'); await g.click('#ntTypes button[data-t="PORT_TALA"]'); await g.waitForSelector('#ntGo');
    const F = await g.evaluate(()=>({ type:document.getElementById('ntTrailer').type, val:document.getElementById('ntTrailer').value, box:document.getElementById('ntTrailerBox').textContent, typing:document.querySelectorAll('#sheetRoot input[list="ntTrailerList"]').length }));
    ok(F.type==='hidden' && F.val==='CV-201' && /CV-201/.test(F.box) && /Naka-assign ng opisina sa tractor NAA 1234/.test(F.box) && F.typing===0, 'the new trip form shows CV-201, assigned by the office to NAA 1234, with nothing to type: '+F.box);
    await g.screenshot({ path:'shots/d140-chassis-from-tractor.png' });
    await g.fill('#ntPickup','MICT'); await g.click('#ntGo');
    await g.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && !app.st.queued);
    ok(await g.evaluate(()=>__DB.getSheetByName('DRIVER STATUS').rows.slice(-1)[0][SC['TRAILER / CHASSIS']]==='CV-201'), 'the trip is saved with CV-201');
    // the office takes the chassis off the tractor: the app asks the driver to tell dispatch
    await g.evaluate(async()=>{ const t=officeLogin('dispatch','test-pass-1').token; boardChassisSave(t,{no:'CV-201',tractor:'',tractorOnly:true}); app.initAt=Date.now()-11*60000; await refreshStatus(); });
    await g.waitForFunction(()=>app.init && app.init.chassisOf && !app.init.chassisOf.NAA1234, null, {timeout:8000});
    await g.evaluate(()=>{ const d=document.createElement('div'); d.id='t79'; d.innerHTML=chassisField('zzTrailer','Chassis plate no. (optional)',''); document.body.appendChild(d); });
    ok(/Wala pang chassis na naka-assign sa tractor NAA 1234\. Sabihan ang dispatch\./.test(await g.textContent('#zzTrailerBox')) && (await g.inputValue('#zzTrailer'))==='', 'no chassis on the tractor: "Wala pang chassis na naka-assign… Sabihan ang dispatch", nothing to type');
    // the repair form: a tick for the chassis instead of a field
    await g.evaluate(()=>{ const t=officeLogin('dispatch','test-pass-1').token; boardChassisSave(t,{no:'CV-202',tractor:'NAA 1234',tractorOnly:true}); });
    await g.evaluate(async()=>{ app.initAt=Date.now()-11*60000; await refreshStatus(); });
    await g.waitForFunction(()=>app.init.chassisOf.NAA1234==='CV-202', null, {timeout:8000});
    await g.evaluate(()=>{ document.getElementById('t79').innerHTML=chassisField('mtTrailer','Chassis plate no. (kung trailer ang may sira)',''); });
    ok((await g.inputValue('#mtTrailer'))==='' && /Ang chassis \(CV-202\) ang may sira/.test(await g.textContent('#t79')), 'the repair form: "Ang chassis (CV-202) ang may sira", unticked');
    await g.check('#mtTrailerOn');
    ok((await g.inputValue('#mtTrailer'))==='CV-202', 'ticked, the request names CV-202');
    ok(gerrs.length===0, 'no page error: ' + gerrs.join(' | '));
    await c79.close(); }
  // ---- Update 98: the arrival is saved by itself when the GPS is within the radius of the place's exact pin
  { const c98 = await b.newContext({ reducedMotion:'reduce', viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97, accuracy:20}, permissions:['geolocation'] });
    await c98.addInitScript(()=>{ window.__driverStarts = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); localStorage.setItem('2c_install','done'); }catch(e){} });
    const g = await c98.newPage(), gerrs=[];
    g.on('pageerror', e=>gerrs.push('PAGEERR '+e.message));
    await g.route(/unpkg\.com\/leaflet/, r => { const f = r.request().url().split('/dist/')[1].split('?')[0]; return r.fulfill({ path: path.join(LF, f) }); });
    await g.route(/googleapis|gstatic|openstreetmap|drive\.google\.com|maps\.google\.com|project-osrm/, r=>r.abort());
    await g.goto('file://' + path.resolve('test.html'));
    await g.waitForSelector('#loginView:not([hidden])');
    await g.evaluate(()=>{ setupPortal(); const D=__DB.getSheetByName('DESTINATIONS'); D.rows.push(['MICT','https://www.google.com/maps/place/MICT/@14.6127,120.9478,16z','']); D.rows.push(['IAN TAN WAREHOUSE','https://www.google.com/maps/search/?api=1&query=Ian+Tan+Warehouse','']); refreshMasterData(); });
    await g.fill('#liId','2c-0001'); await g.fill('#liPw','000000'); await g.click('#liBtn');
    await g.waitForSelector('#appView:not([hidden])');
    await g.waitForSelector('#pwNew'); await g.fill('#pwNew','secret98'); await g.fill('#pwNew2','secret98'); await g.click('#pwGo');
    await g.waitForFunction(()=>app.st && !document.querySelector('#sheetRoot .sheet'));
    ok(await g.evaluate(()=>app.init.autoArrive && app.init.autoArrive.on===true && app.init.autoArrive.meters===200), 'the app is told to save the arrival by itself within 200 m (AUTO_ARRIVE, AUTO_ARRIVE_METERS)');
    ok(await g.evaluate(()=>!ARR.asked && Date.now()-ARR.boot<20000), 'in the first 20 seconds the pin is not asked (the start of the app stays one request)');
    await g.evaluate(()=>{ ARR.boot=0; app.init.autoNav.on=false; });      // as if the app was open a while; the navigation by itself is checked below
    await g.click('#nextBtns button:has-text("Papunta sa pickup")'); await g.waitForSelector('#ntTypes button[data-t="PORT_TALA"]'); await g.click('#ntTypes button[data-t="PORT_TALA"]'); await g.waitForSelector('#ntGo');
    await g.fill('#ntPickup','MICT'); await g.click('#ntGo');
    await g.waitForFunction(()=>app.st && app.st.status==='On The Way Pickup' && !app.st.queued && !app.saving);
    await c98.setGeolocation({ latitude:14.6200, longitude:120.9600, accuracy:20 }); await g.waitForTimeout(1200);
    ok(await g.evaluate(()=>app.st.status==='On The Way Pickup' && ARR.ll && ARR.ll[0]===14.6127), 'about 1.5 km away: nothing is saved (the pin of MICT is known)');
    await c98.setGeolocation({ latitude:14.6136, longitude:120.9485, accuracy:400 }); await g.waitForTimeout(1200);
    ok(await g.evaluate(()=>app.st.status==='On The Way Pickup'), 'near, but a rough fix (400 m) does not count');
    await c98.setGeolocation({ latitude:14.6136, longitude:120.9485, accuracy:15 });
    await g.waitForFunction(()=>app.st && app.st.status==='At Pickup' && !app.st.queued && !app.saving, null, { timeout:8000 });
    const last = await g.evaluate(()=>{ const r=__DB.getSheetByName('DRIVER STATUS').rows.slice(-1)[0]; return { s:r[SC['STATUS']], n:r[SC['NOTES']], lat:r[SC['LATITUDE']] }; });
    ok(last.s==='At Pickup' && /^Auto: nakarating \(GPS, \d+ m mula sa pin ng MICT\)$/.test(last.n) && Math.abs(Number(last.lat)-14.6136)<0.001, 'within 200 m of the pin, At Pickup is saved by itself, with the place and the note "Auto": ' + last.n);
    ok(await g.waitForFunction(()=>/awtomatikong na-update ang status sa At Pickup/.test([...document.querySelectorAll('.toast')].map(t=>t.textContent).join(' ')), null, { timeout:6000 }).then(()=>true, ()=>false), 'the driver is told on the screen');
    await g.screenshot({ path:'shots/d158-auto-arrive.png' });
    await g.waitForTimeout(1500);
    ok(await g.evaluate(()=>__DB.getSheetByName('DRIVER STATUS').rows.filter(r=>r[SC['STATUS']]==='At Pickup').length===1), 'once: more fixes at the place save nothing more');
    // a place found only by its name (no exact pin) never saves by itself
    await g.evaluate(()=>{ const d=app.st; app.st=Object.assign({}, d, { status:'On The Way Drop', drop:'IAN TAN WAREHOUSE', tripType:'PORT_WH' }); DMAP={}; ARR.key=''; renderStatus(); DMAP[placeKey('IAN TAN WAREHOUSE')]={ name:'IAN TAN WAREHOUSE', lat:14.6136, lon:120.9485, exact:false, found:true, _at:Date.now() }; app.saving=''; });
    await c98.setGeolocation({ latitude:14.6137, longitude:120.9486, accuracy:15 }); await g.waitForTimeout(1200);
    ok(await g.evaluate(()=>app.st.status==='On The Way Drop' && !ARR.ll), 'a place without an exact pin (found by its name) is never saved by itself');
    // the navigation opens by itself once the truck has left (300 m from where the step began)
    await g.evaluate(()=>{ app.init.autoNav.on=true; DMAP[placeKey('IAN TAN WAREHOUSE')]={ name:'IAN TAN WAREHOUSE', lat:14.7000, lon:120.9830, exact:true, found:true, _at:Date.now(), navUrl:'https://www.google.com/maps/dir/?api=1&destination=14.7,120.983' }; ARR.key=''; });
    ok(await g.evaluate(()=>app.init.autoNav.meters===300), 'the app is told to open the navigation 300 m after leaving (AUTO_NAV, AUTO_NAV_METERS)');
    await c98.setGeolocation({ latitude:14.6140, longitude:120.9490, accuracy:15 }); await g.waitForTimeout(900);
    await c98.setGeolocation({ latitude:14.6150, longitude:120.9500, accuracy:15 }); await g.waitForTimeout(900);
    ok(!(await g.$('#navRoot')), 'still near where the step began (about 160 m): no navigation yet');
    await g.evaluate(()=>{ openSheet('<h2>Form</h2><input id="zzForm">'); });
    await c98.setGeolocation({ latitude:14.6180, longitude:120.9520, accuracy:15 }); await g.waitForTimeout(900);
    ok(!(await g.$('#navRoot')), 'past 300 m while a form is open: the form is not covered');
    await g.evaluate(()=>closeSheet());
    await c98.setGeolocation({ latitude:14.6190, longitude:120.9525, accuracy:15 });
    await g.waitForSelector('#navRoot', { timeout:6000 }).catch(()=>null);
    ok(!!(await g.$('#navRoot')) && await g.evaluate(()=>NAV && NAV.m.name==='IAN TAN WAREHOUSE'), 'the form closed, the next fix opens the navigation to the drop by itself');
    ok(await g.waitForFunction(()=>/Umalis na ang truck: binuksan ang navigation papunta sa IAN TAN WAREHOUSE/.test([...document.querySelectorAll('.toast')].map(t=>t.textContent).join(' ')), null, { timeout:3000 }).then(()=>true, ()=>false), 'and says so');
    await g.screenshot({ path:'shots/d159-auto-navigation.png' });
    await g.click('#navX'); await g.waitForTimeout(300);
    await c98.setGeolocation({ latitude:14.6250, longitude:120.9560, accuracy:15 }); await g.waitForTimeout(1200);
    ok(!(await g.$('#navRoot')), 'closed with ✕, it stays closed for this step');
    // leaving a place: "Saan kayo papunta?" (the port after Container Out, the warehouse after Unloading End)
    await g.evaluate(()=>{ app.init.autoNav.on=false; app.init.autoArrive.on=false; window.__sent=[]; window.sendStatus=function(s,e){ __sent.push([s,e]); return Promise.resolve(); };
      app.st=Object.assign({}, app.st, { status:'Container Out', pickup:'MICT', drop:'IAN TAN WAREHOUSE', drop2:'', dropNo:1, tripType:'PORT_WH', emptyReturnTo:'TALA CONTAINER YARD', queued:false, saving:false }); app.saving=''; renderStatus(); });
    ok(await g.evaluate(()=>app.init.askLeave && app.init.askLeave.on===true && app.init.askLeave.meters===300), 'the app is told to ask where the truck goes 300 m after it leaves (LEAVE_ASK)');
    await c98.setGeolocation({ latitude:14.6300, longitude:120.9600, accuracy:15 }); await g.waitForTimeout(800);
    await c98.setGeolocation({ latitude:14.6310, longitude:120.9610, accuracy:15 }); await g.waitForTimeout(800);
    ok(!(await g.$('#lvOther')), 'still near where the container came out: no question');
    await c98.setGeolocation({ latitude:14.6340, longitude:120.9640, accuracy:15 });
    await g.waitForSelector('#lvOther', { timeout:6000 }).catch(()=>null);
    const lq = await g.evaluate(()=>({ h:(document.querySelector('#sheetRoot h2')||{}).textContent, b:[...document.querySelectorAll('#sheetRoot [data-lv]')].map(x=>x.textContent) }));
    ok(lq.h==='🚛 Umalis na kayo sa MICT' && lq.b.join()==='📍 IAN TAN WAREHOUSE', 'past 300 m the app asks "Saan kayo papunta?", with the drop of the trip first: ' + lq.h + ' / ' + lq.b.join());
    await g.screenshot({ path:'shots/d160-leave-question.png' });
    await g.click('#sheetRoot [data-lv="0"]'); await g.waitForTimeout(800);
    const lv1 = await g.evaluate(()=>({ sent:__sent.slice(-1)[0], act:__DB.getSheetByName('DRIVER ACTIVITY').rows.slice(-1)[0], nav: !!NAV && NAV.m.name }));
    ok(lv1.sent[0]==='On The Way Drop' && /^Papunta sa: IAN TAN WAREHOUSE \(sagot sa tanong pag-alis sa MICT\)$/.test(lv1.sent[1].notes) && lv1.act[3]==='LEAVE' && lv1.act[4]==='Left MICT: going to IAN TAN WAREHOUSE' && lv1.nav==='IAN TAN WAREHOUSE',
       'the drop: On The Way Drop is saved, dispatch is told (bell line LEAVE: ' + lv1.act[4] + '), and the navigation opens to it');
    await g.evaluate(()=>navClose());
    // the warehouse after Unloading End: the empty return of the trip, or another place
    await g.evaluate(()=>{ app.st=Object.assign({}, app.st, { status:'Unloading End' }); renderStatus(); });
    await c98.setGeolocation({ latitude:14.6400, longitude:120.9700, accuracy:15 }); await g.waitForTimeout(800);
    await c98.setGeolocation({ latitude:14.6440, longitude:120.9730, accuracy:15 });
    await g.waitForSelector('#lvOther', { timeout:6000 }).catch(()=>null);
    ok(/Umalis na kayo sa IAN TAN WAREHOUSE/.test(await g.textContent('#sheetRoot h2')) && /TALA CONTAINER YARD/.test(await g.textContent('#sheetRoot [data-lv="0"]')), 'leaving the warehouse after Unloading End: the empty return of the trip is offered');
    const n0 = await g.evaluate(()=>__sent.length);
    await g.fill('#lvOther','ABC DEPOT'); await g.click('#lvOtherGo'); await g.waitForTimeout(800);
    const lv2 = await g.evaluate(()=>__DB.getSheetByName('DRIVER ACTIVITY').rows.slice(-1)[0][4]);
    ok(await g.evaluate(n=>__sent.length===n, n0) && /^Left IAN TAN WAREHOUSE: going to ABC DEPOT · NOT the next place of the trip \(TALA CONTAINER YARD\)$/.test(lv2), 'another place: dispatch is told it is not the place of the trip, and no status is saved: ' + lv2);
    await g.evaluate(()=>{ if (NAV) navClose(); });
    ok(gerrs.length===0, 'no page error: ' + gerrs.join(' | '));
    await c98.close(); }
  console.log(fails ? ('\n'+fails+' FAILED') : '\nDRIVER APP: ALL PASSED');
  await b.close();
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,6).join('\n')); process.exit(1); });
