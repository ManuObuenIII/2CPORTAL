// Update 107 (December 23): the radio on a laptop. Google gives a page of Apps Script no microphone, so the page around it (board/index.html, made by
// docs/make_pages.py) records. Here that page is served at localhost, with stand-ins for the two frames of Apps Script inside it that refuse the microphone,
// as in Chrome. The microphone is Chromium's fake one. Run: python3 build.py && node radio107.js   (pictures shots/b260 to b262)
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
// After the switch the pages open the new server, where the app is not inside Google's frames. This test is about those frames, so it asks for the old app.
const OLD = /^USE_NEW = True/m.test(fs.readFileSync('../docs/make_pages.py', 'utf8')) ? '?server=old' : '';
const ROOT = path.resolve('..'), API = (fs.readFileSync('../docs/make_pages.py', 'utf8').match(/APP_URL = '([^']+)'/) || [])[1], INNER = 'https://n-2ctest-0lu-script.googleusercontent.com/userCodeAppPanel';
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
(async () => {
  await new Promise(res => srv.listen(0, res));
  const BASE = 'http://localhost:' + srv.address().port + '/';
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const open = async (url, o) => {
    o = o || {};
    const c = await b.newContext({ viewport: { width: 1366, height: 860 }, reducedMotion: 'reduce', deviceScaleFactor: 2, timezoneId: 'Asia/Manila', serviceWorkers: 'block' });
    await c.addInitScript(o => { window.__queue = true; ['57','61','62','63','64','65','66','67','70','72','73','74','75','76','78','79','81','82','87','89','90','92','95','96','102'].forEach(n => { window['__step' + n] = true; });
      const gum = navigator.mediaDevices && navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      if (o.gum && gum && window.top === window) navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('x', o.gum));
      // Chrome on Windows says that it records AAC, then stops with an error when the bit rate does not suit it
      if (o.aac && window.MediaRecorder) { const R = window.MediaRecorder; window.__made = [];
        const F = function (s, op) { window.__made.push((op || {}).mimeType || ''); if (!/mp4/.test((op || {}).mimeType || '')) return new R(s, op);
          const me = { state: 'inactive', mimeType: op.mimeType, start() { me.state = 'recording'; setTimeout(() => { me.state = 'inactive'; me.onerror && me.onerror({}); me.onstop && me.onstop({}); }, 30); }, stop() { me.state = 'inactive'; me.onstop && me.onstop({}); } }; return me; };
        F.isTypeSupported = t => /mp4/.test(t) || R.isTypeSupported(t); window.MediaRecorder = F; }
    }, o);
    await c.route(/googleapis|gstatic|openstreetmap|unpkg|googleusercontent\.com/, r => r.abort()); await c.route(/favicon/, r => r.abort());
    // the page of Apps Script: a frame without the microphone, as Google makes it
    await c.route(u => String(u).indexOf(API) === 0, r => r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><body style="margin:0"><iframe id="sandboxFrame" allow="autoplay *; clipboard-write *; geolocation *; fullscreen *" style="border:0;width:100vw;height:100vh" src="' + INNER + new URL(r.request().url()).search + '"></iframe></body>' }));
    await c.route(u => String(u).indexOf(INNER) === 0, r => r.fulfill({ contentType: 'text/html', body: fs.readFileSync('boardtest.html', 'utf8') }));
    await c.route(u => /googleusercontent\.com\/(?!userCode)/.test(String(u)), r => { const f = path.join(__dirname, new URL(r.request().url()).pathname); return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ path: f }) : r.abort(); });
    const p = await c.newPage(), errs = []; p.on('pageerror', x => errs.push(x.message)); await p.goto(url);
    let f; for (let i = 0; i < 100 && !f; i++) { f = p.frames().find(x => x.url().indexOf(INNER) === 0); await p.waitForTimeout(100); }
    await f.waitForSelector('#loginView:not([hidden])'); await f.evaluate(() => { EDITOR_ONLY = false; setupPortal(); EDITOR_ONLY = true; __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); });
    await f.fill('#liUser', 'dispatch'); await f.fill('#liPw', 'test-pass-1'); await f.click('#liBtn'); await f.waitForSelector('#appView:not([hidden])'); await p.waitForTimeout(600);
    await f.click('#radBtn'); await f.click('#radOn'); await f.waitForFunction(() => RAD.state().cursor > 0);
    return { c, p, f, errs, sent: () => f.evaluate(() => JSON.parse(__cache['2c_radio_ix'] || '[]')), say: () => f.textContent('#radSay') };
  };

  let s = await open(BASE + 'board/' + OLD);
  ok(await s.f.evaluate(() => !micAllowed()), 'inside the Apps Script frame the microphone is refused, as on the live board');
  await s.p.waitForTimeout(500); ok(!/does not work|blocks/.test(await s.say()), 'the radio is turned on without a complaint: ' + await s.say());
  await s.f.click('#radTalk'); await s.f.waitForFunction(() => RAD.state().talk === 'rec', null, { timeout: 5000 }); await s.p.waitForTimeout(1200);
  await s.p.screenshot({ path: 'shots/b260-radio-click-to-send.png' });
  ok(/CLICK TO SEND/.test(await s.f.textContent('#radTalk')), 'one click: it is recording, and the button says how to send');
  await s.f.click('#radTalk'); await s.f.waitForFunction(() => !RAD.state().talk); let l = await s.sent();
  ok(l.length === 1 && l[0].secs >= 1 && /^audio\//.test(l[0].type) && /Sent/.test(await s.say()), 'the second click: recorded by the page around the board and sent (' + (l[0] || {}).type + ', ' + (l[0] || {}).secs + ' s)');
  const heard = await s.f.evaluate(async () => { const l = JSON.parse(__cache['2c_radio_ix']), x = l[l.length - 1]; let d = ''; for (let i = 0; i < x.n; i++) d += __cache['2c_radio_' + x.id + '_' + i];
    const u = Uint8Array.from(atob(d), c => c.charCodeAt(0)); try { const a = await new AudioContext().decodeAudioData(u.buffer); const ch = a.getChannelData(0); let m = 0; for (const v of ch) m = Math.max(m, Math.abs(v)); return [a.duration, m]; } catch (e) { return [0, 0, e.message]; } });
  ok(heard[0] > 0.8 && heard[1] > 0.01, 'what was sent is a real sound: ' + heard);
  const box = await (await s.f.$('#radTalk')).boundingBox(); await s.p.mouse.move(box.x + 90, box.y + 90); await s.p.mouse.down(); await s.f.waitForFunction(() => RAD.state().talk === 'rec'); await s.p.waitForTimeout(1000); await s.p.mouse.up(); await s.f.waitForFunction(() => !RAD.state().talk);
  ok((await s.sent()).length === 2, 'holding the button works too');
  await s.f.click('#radTalk'); await s.f.waitForFunction(() => RAD.state().talk === 'rec'); await s.p.waitForTimeout(700); await s.f.click('#radX'); await s.p.waitForTimeout(900);
  ok(await s.f.evaluate(() => !RAD.state().talk) && (await s.sent()).length === 3, 'closing the window ends the recording and sends it: the microphone is not left open');
  const other = await s.p.evaluate(() => new Promise(res => { let got = 0; const h = e => { if (e.data && e.data.type === '2c-mic') got++; }; const w = document.createElement('iframe'); w.srcdoc = '<script>onmessage=e=>parent.postMessage({got:e.data&&e.data.type},"*");parent.postMessage({type:"2c-mic",what:"start",id:"evil",max:9000},"*")<\/script>'; const h2 = e => { if (e.data && e.data.got) got++; }; addEventListener('message', h2); document.body.appendChild(w); setTimeout(() => res(got), 900); }));
  ok(other === 0, 'a frame that is not the app gets no recording');
  ok(!s.errs.length, 'no page error: ' + s.errs.join(' | ')); await s.c.close();

  s = await open(BASE + 'board/' + OLD, { aac: true });
  await s.f.click('#radTalk'); await s.f.waitForFunction(() => RAD.state().talk === 'rec'); await s.p.waitForTimeout(1300); await s.f.click('#radTalk'); await s.f.waitForFunction(() => !RAD.state().talk); l = await s.sent();
  ok(l.length === 1 && /webm|ogg/.test(l[0].type) && (await s.p.evaluate(() => window.__made)).some(x => /mp4/.test(x)), 'a computer whose AAC recorder fails: the next kind of sound is taken in the same recording (' + (l[0] || {}).type + ')'); await s.c.close();

  s = await open(BASE + 'board/' + OLD, { gum: 'NotAllowedError' });
  await s.f.waitForFunction(() => /browser blocks the microphone/.test(document.getElementById('radSay').textContent)); await s.p.screenshot({ path: 'shots/b261-radio-microphone-blocked.png' });
  ok(await s.f.evaluate(() => document.getElementById('radSay').className.indexOf('bad') > -1 && PB.q.some(x => /radio: microphone/.test(x.fn) && /NotAllowedError/.test(x.msg))), 'the browser refuses: it says so in red and in the problem log'); await s.c.close();
  s = await open(BASE + 'board/' + OLD, { gum: 'NotFoundError' });
  await s.f.click('#radTalk'); await s.f.waitForFunction(() => /No microphone was found/.test(document.getElementById('radSay').textContent)); ok(true, 'a computer without a microphone: it says so'); await s.c.close();

  s = await open(API + '?page=board');
  await s.f.click('#radTalk'); await s.f.waitForFunction(() => /does not work on this page/.test(document.getElementById('radSay').textContent)); await s.p.screenshot({ path: 'shots/b262-radio-other-link.png' });
  ok(await s.f.isVisible('#radApp') && await s.f.getAttribute('#radApp', 'href') === 'https://app.2ctechsystems.com/board/', 'the board opened by the Google link: it says so and gives the link of 2C Board'); await s.c.close();
  console.log(fails ? ('\n' + fails + ' FAILED') : '\nRADIO 107: ALL PASSED');
  await b.close(); srv.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.split('\n').slice(0, 8).join('\n')); process.exit(1); });
