// Pictures of the driver app with the movement on, for a look at each screen after a change of the style. They go to out/look/. LOOK_DSF=2 gives sharper pictures.
const { chromium } = require('playwright');
const path = require('path');
require('fs').mkdirSync('out/look', { recursive:true });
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
  const S = async(name, o)=>{ await p.waitForTimeout(650); await p.screenshot(Object.assign({path:'out/look/'+name+'.png'}, o||{})); console.log('shot', name); };
  const closeSheets = ()=>p.evaluate(()=>{ document.querySelectorAll('.sheet-bg').forEach(e=>e.remove()); });
  await p.waitForSelector('#loginView:not([hidden])'); await S('d-login');
  await p.fill('#liId','2c-0001'); await p.fill('#liPw','000000'); await p.click('#liBtn');
  await p.waitForSelector('#appView:not([hidden])'); await p.waitForSelector('#pwNew'); await S('d-sheet-password');
  await p.fill('#pwNew','secret1'); await p.fill('#pwNew2','secret1'); await p.click('#pwGo'); await p.waitForTimeout(500);
  console.log('FIXED inside a page:', JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('[data-tab] *')].filter(e=>getComputedStyle(e).position==='fixed').map(e=>e.id||e.className).slice(0,12))));
  const tok = await p.evaluate(()=>officeLogin('dispatch','test-pass-1').token);
  await p.evaluate((t)=>boardCreateDispatch(t,{driver:'JUAN DELA CRUZ',tripType:'PORT_WH',pickup:'MICT',drop:'IAN TAN WAREHOUSE',drop2:'ABC FOODS VALENZUELA',containerNo:'MSKU1234565',size:'40',shippingLine:'MAERSK',emptyReturnTo:'TALA CONTAINER YARD',notes:'Gate 3, hanapin si Rod'}), tok);
  await p.evaluate(()=>loadInbox()); await p.waitForTimeout(300); await S('d-status-dispatch');
  await p.screenshot({path:'out/look/d-status-full.png', fullPage:true});
  await p.click('#dispatchCard button'); await S('d-sheet-accept');
  await closeSheets();
  for (const t of ['trips','pay','map','status']) { await p.click('.tabs button[data-go="'+t+'"]'); await S('d-tab-'+t); }
  await p.click('#userChip'); await S('d-profile'); await closeSheets();
  await p.click('.gc-fab'); await S('d-chat'); await closeSheets();
  await p.evaluate(()=>toast('Naipadala na ang status.')); await p.waitForTimeout(450); await p.screenshot({path:'out/look/d-toast.png', clip:{x:0,y:0,width:390,height:160}});
  console.log('ERRORS', JSON.stringify(errs));
  await b.close();
})().catch(e=>{ console.log('CRASH', e.message.split('\n').slice(0,8).join('\n')); process.exit(1); });
