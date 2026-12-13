// Looks for text, pills and buttons that are cut off or run past their box, on the tabs and sheets of the driver app at four phone widths (wrapcheck.js).
const { chromium } = require('playwright');
const path = require('path');
require('fs').mkdirSync('out/look', { recursive:true });
const wrapCheck = require('./wrapcheck.js');
const LONGNAME = 'MAXIMILIANO ALEJANDRO DELOS SANTOS-VILLANUEVA JR.', LONGPLACE = 'NORTHSTAR CONSOLIDATED FOODS DISTRIBUTION CENTER WAREHOUSE 14, MEYCAUAYAN BULACAN';
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch({ args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'] });
  const ctx = await b.newContext({ deviceScaleFactor:+process.env.LOOK_DSF||1, viewport:{width:390,height:844}, timezoneId:'Asia/Manila', geolocation:{latitude:14.59,longitude:120.97}, permissions:['geolocation','microphone'] });
  await ctx.addInitScript(()=>{ window.__driverStarts = true; try{ localStorage.setItem('2c_prof_snooze', String(Date.now())); }catch(e){} });      // these checks have the driver start the trips
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push('PAGEERR '+e.message)); p.on('console', m=>{ if(/ERR/.test(m.text()) && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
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
  // LONGDRIVER=1: the driver has a very long name (the tractor is then not found by the name, so fewer screens have something to show)
  if (process.env.LONGDRIVER) await p.evaluate(L=>{ __DB.tabs.forEach(t=>t.rows.forEach(r=>r.forEach((v,k)=>{ if(v==='JUAN DELA CRUZ') r[k]=L; }))); refreshMasterData_(); }, LONGNAME);
  await p.fill('#liId','2c-0001'); await p.fill('#liPw','000000'); await p.click('#liBtn');
  await p.waitForSelector('#appView:not([hidden])'); await p.waitForSelector('#pwNew');
  const IGN = '.leaflet-container, .toast, .gc-fab, .thumb';
  const found = {}, note = (where, w, list)=>list.forEach(f=>{ const k=f.kind+' | '+f.el+' | in '+f.box; (found[k]=found[k]||{ text:f.text, px:f.px, at:[] }).at.push(where+'@'+w); });
  const WIDTHS = (process.env.WIDTHS||'320,360,390,430').split(',').map(Number);
  const settle = ()=>p.waitForTimeout(400), closeSheets = ()=>p.evaluate(()=>{ document.querySelectorAll('.sheet-bg').forEach(e=>e.remove()); });
  const look = async (where, w)=>{ await settle(); note(where, w, await p.evaluate(wrapCheck, { ignore:IGN, dots:!!process.env.DOTS })); if (process.env.SHOTS) await p.screenshot({ path:'out/look/wrapd-'+where+'-'+w+'.png' }); };
  await look('sheet-password', 390);
  await p.fill('#pwNew','secret1'); await p.fill('#pwNew2','secret1'); await p.click('#pwGo'); await p.waitForTimeout(500);
  const tok = await p.evaluate(()=>officeLogin('dispatch','test-pass-1').token);
  // a finished trip with its report waiting, a cash advance, a chat, and a trip to a place with a long name that waits
  await p.evaluate(([t, L, N])=>{ const s=loginUser('2c-0001','secret1').token; let q=0, a=Date.now()-30*3600000; const M=60000;
    const tap=(st,x)=>recordStatus(Object.assign({token:s,plate:'NAA 1234',status:st,qid:'w'+(++q),lat:14.6,lon:120.97,at:new Date(a+=20*M).toISOString()},st==='Container Out'?{containerPhotoUrl:'https://drive.google.com/file/d/TESTCONTAINERPHOTO/view'}:{},x||{}));
    tap('On The Way Pickup',{tripType:'PORT_WH',pickup:'MICT',drop:L,drop2:'ABC FOODS VALENZUELA'}); tap('At Pickup'); tap('Container Out',{containerNo:'MSKU1234565',size:'40',shippingLine:'EVERGREEN MARINE CORPORATION',sealNo:'ML1'});
    tap('On The Way Drop'); tap('At Drop'); tap('Unloading Start'); tap('Unloading End',{receivedBy:'Rod Santos',noPhotoReason:'Bawal mag-picture sa loob ng warehouse ng consignee'});
    tap('On The Way Drop'); tap('At Drop'); tap('Unloading Start'); tap('Unloading End',{receivedBy:'Liza Cruz',noPhotoReason:'Bawal'});
    tap('On The Way Empty Return',{emptyReturnTo:'TALA CONTAINER YARD'}); tap('At Empty Return'); tap('Container Dropped');
    requestCashAdvance({token:s,qid:'wca',amount:1500,reason:'Pambayad sa tuition ng anak at sa upa ng bahay ngayong buwan',plate:'NAA 1234'});
    sendChat({token:s,qid:'wch',text:'Boss, mahaba ang pila sa MICT gate 3 at sarado pa ang gate 5 hanggang mamayang hapon',plate:'NAA 1234'});
    boardSendChat(t, N, 'Sige, hintayin mo lang. Tatawagan ka ng dispatcher kapag may bagong utos. https://example.com/a-very-long-link-without-any-space-in-it/abcdefghijklmnopqrstuvwxyz0123456789');
    boardCreateDispatch(t,{driver:N,tripType:'PORT_WH',pickup:'MICT',drop:L,drop2:'ABC FOODS VALENZUELA',containerNo:'TGHU5550063',size:'40',shippingLine:'EVERGREEN MARINE CORPORATION',emptyReturnTo:'TALA CONTAINER YARD',notes:'Gate 3, hanapin si Rod. Tumawag muna bago pumasok sa compound ng consignee.'});
  }, [tok, LONGPLACE, process.env.LONGDRIVER ? LONGNAME : 'JUAN DELA CRUZ']);
  for (const w of WIDTHS) {
    await p.setViewportSize({ width:w, height:800 }); await closeSheets();
    await p.evaluate(()=>{ try { loadInbox(); } catch (e) {} }); await p.waitForTimeout(300);
    for (const t of ['status','trips','pay','map','status']) { await p.click('.tabs button[data-go="'+t+'"]'); await look('tab-'+t, w); }
    const open = async (name, fn)=>{ try { await fn(); await look('sheet-'+name, w); } catch (e) { console.log('   (no '+name+' at '+w+': '+e.message.split('\n')[0].slice(0,80)+')'); } await closeSheets(); await p.waitForTimeout(120); };
    await open('dispatch', ()=>p.click('#dispatchCard button', {timeout:1500}));
    await open('profile', ()=>p.click('#userChip', {timeout:1500}));
    await open('chat', ()=>p.click('.gc-fab', {timeout:1500}));
    await open('bell', ()=>p.click('#bellBtn', {timeout:1500}));
    await p.click('.tabs button[data-go="trips"]');
    await open('report', ()=>p.locator('#pendingList button, #tripsPending button, button[data-rep]').first().click({timeout:1500}));
    await p.click('.tabs button[data-go="pay"]');
    await open('cash-advance', ()=>p.locator('#caBtn, button[data-ca], #payCa button').first().click({timeout:1500}));
    await p.click('.tabs button[data-go="status"]');
    await open('repair', ()=>p.locator('#mntBtn, button[data-mnt], #repairBtn').first().click({timeout:1500}));
    await open('sos', ()=>p.locator('#sosBtn, .sos-btn').first().click({timeout:1500}));
  }
  const keys = Object.keys(found).sort();
  keys.forEach(k=>{ const f=found[k], at=f.at; console.log('  '+k+'\n      "'+f.text+'" · '+f.px+' px · '+(at.length>6 ? at.slice(0,6).join(' ')+' … ('+at.length+')' : at.join(' '))); });
  console.log(keys.length ? '\n'+keys.length+' PLACES where text is cut or runs past its box' : '\nNO TEXT CUT OR PAST ITS BOX in the driver app at '+WIDTHS.join(', ')+' px');
  console.log('ERRORS', JSON.stringify(errs.slice(0,6)));
  await b.close();
  process.exit(keys.length ? 1 : 0);
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
