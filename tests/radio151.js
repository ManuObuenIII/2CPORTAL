// Update 151 (December 31): the live radio. The real relay of the 2C server (../server/src/radio.js) between the driver app and the board, two phones and a laptop
// in Chromium. The microphone is a tone of 440 Hz from a file. Run: (cd ../server && npm ci) && python3 build.py && node radio151.js   (pictures shots/d510 to d512, b510, b511)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), os = require('os');
const { radioServer } = require('../server/src/radio');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
const tone = path.join(os.tmpdir(), 'tone151.wav'); { const r = 48000, n = r * 4, b = Buffer.alloc(44 + n * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(r, 24); b.writeUInt32LE(r * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40); for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(12000 * Math.sin(i / r * 2 * Math.PI * 440)), 44 + i * 2); fs.writeFileSync(tone, b); }
(async () => {
  const pages = []; let asked = 0, refuse = false;
  const verify = async token => { asked++; let no = ''; if (refuse) throw new Error('Nag-expire na ang session. Mag-log in ulit.');
    for (const p of pages) { const r = await p.evaluate(t => radioLive_(t), token).catch(() => ({ no: 'closed' })); if (!r.no) return r; no = r.no; } throw new Error(no); };
  let rs = await radioServer({ port: 0, verify }); const port = rs.port;
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + tone] });
  const errs = [];
  const open = async (file, vp) => {
    const c = await b.newContext({ reducedMotion: 'reduce', deviceScaleFactor: 2, viewport: vp, timezoneId: 'Asia/Manila', geolocation: { latitude: 14.6, longitude: 120.97 }, permissions: ['geolocation', 'microphone'] });
    await c.addInitScript(() => { window.__queue = true; ['57', '61', '62', '63', '64', '65', '66', '67', '70', '72', '73', '74', '75', '76', '78', '79', '81', '82', '87', '89', '90', '92', '95', '96', '102'].forEach(n => { window['__step' + n] = true; });
      // the tone as it is, without the treatment for voices; and what is played, kept for the check
      const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__mics = 0; window.__deny = '';
      navigator.mediaDevices.getUserMedia = q => { if (window.__deny) return Promise.reject(new DOMException('x', window.__deny)); if (q.audio !== true) window.__mics++; return g({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); };
      window.__out = []; const S = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (at) { window.__out.push({ at, now: this.context.currentTime, d: Array.from(this.buffer.getChannelData(0)), r: this.buffer.sampleRate }); return S.apply(this, arguments); }; });
    const p = await c.newPage(); p.on('pageerror', x => errs.push(x.message)); await p.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort());
    await p.goto('file://' + path.resolve(file)); await p.waitForSelector('#loginView:not([hidden])'); await p.evaluate(u => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); __appUrl = u; }, 'http://127.0.0.1:' + port + '/exec'); pages.push(p); return p;
  };
  const driver = async id => { const p = await open('test.html', { width: 390, height: 844 }); await p.fill('#liId', id); await p.fill('#liPw', '000000'); await p.click('#liBtn'); await p.waitForSelector('#pwNew'); await p.fill('#pwNew', 'secret1'); await p.fill('#pwNew2', 'secret1'); await p.click('#pwGo');
    await p.waitForFunction(() => app.notifs && app.st && !document.querySelector('#sheetRoot .sheet')); await p.click('.tabs button[data-go="menu"]'); await p.click('#fbMenu [data-fb="radio"]'); return p; };
  const S2 = p => p.evaluate(() => { const r = i => document.getElementById(i).getBoundingClientRect(), a = r('radFab'), c = r('chatFab'); return { over: a.bottom <= c.top && c.top - a.bottom < 20 && Math.abs(a.left + a.width / 2 - c.left - c.width / 2) < 2, beside: a.right <= c.left && c.left - a.right < 14 && Math.abs(a.top - c.top) < 1, fits: document.documentElement.scrollWidth <= innerWidth, h: document.querySelector('.top .brand') ? document.querySelector('.top .brand').getBoundingClientRect().height : 0 }; });
  const st = p => p.evaluate(() => RAD.state()), til = (p, f, a) => p.waitForFunction(f, a, { timeout: 8000 }), txt = (p, s) => p.textContent(s);
  const press = async p => { const x = await p.locator('#radTalk').boundingBox(); await p.mouse.move(x.x + 98, x.y + 98); await p.mouse.down(); };
  const clear = p => p.evaluate(() => { __out = []; });

  const d = await driver('2c-0001'); await til(d, () => RAD.state().linked); ok(await d.isVisible('#radTalk') && await d.isHidden('#radOn') && await d.isHidden('#radOff'), 'a driver: the radio is on by itself, and there is no button to turn it off');
  await d.click('#radX'); await d.waitForTimeout(4000); const top = await S2(d); await d.setViewportSize({ width: 320, height: 640 }); await d.waitForTimeout(200); const slim = await S2(d); ok(top.beside && top.fits && top.h < 46 && slim.beside && slim.fits && slim.h < 60, 'driver app: the radio button is in the top bar beside the message button, also on a small phone ' + JSON.stringify([top, slim])); await d.screenshot({ path: 'shots/d513-radio-top-320.png' }); await d.setViewportSize({ width: 390, height: 844 }); await d.screenshot({ path: 'shots/d514-radio-top.png' }); await d.click('#radFab');
  const s = await open('boardtest.html', { width: 1366, height: 860 }); await s.fill('#liUser', 'dispatch'); await s.fill('#liPw', 'test-pass-1'); await s.click('#liBtn'); await s.waitForSelector('#appView:not([hidden])'); await s.waitForTimeout(500);
  await d.waitForTimeout(400); await press(d); await til(d, () => RAD.state().talk === 'rec'); ok(/Walang nakikinig/.test(await txt(d, '#radSay')), 'alone on the radio: it says that nobody hears it'); await d.mouse.up(); await til(d, () => !RAD.state().talk);
  await s.click('#radBtn'); ok(await s.isVisible('#radOn'), 'the board: still turned on and off by the office'); await s.click('#radOn'); await til(s, () => RAD.state().linked && RAD.state().online === 2); await s.click('#radX'); await s.waitForTimeout(300); ok((await S2(s)).over, 'the board: the radio button is just above the message button ' + JSON.stringify(await S2(s))); await s.screenshot({ path: 'shots/b512-radio-button.png' }); await s.click('#radFab');
  const me = await d.evaluate(() => app.driver || (app.init && app.init.driver) || ''), opts = await s.$$eval('#radOne option', o => o.map(x => x.textContent)); await d.waitForTimeout(300);
  ok(opts.some(x => /^🟢 JUAN/.test(x)) && opts.filter(x => /🟢/.test(x)).length === 1, 'the board sees who has the radio on: ' + opts.slice(1, 4).join(' | ')); await d.waitForTimeout(6000); await d.screenshot({ path: 'shots/d510-radio-on.png' });
  await d.waitForTimeout(100);

  // live: heard while the button is still held
  await clear(s); const t0 = Date.now(); await press(d); await til(s, () => __out.length > 0); const lag = Date.now() - t0;
  ok((await st(d)).talk === 'rec' && lag < 1500, 'the other side sounds ' + lag + ' ms after the button was pressed, while it is still held (the microphone opens in that time)');
  await d.waitForTimeout(1500); await d.screenshot({ path: 'shots/d511-radio-talking.png' }); const live = await st(s); await s.screenshot({ path: 'shots/b510-board-radio-hearing.png' });
  ok(live.playing && /JUAN/.test(await txt(s, '#radSay')) && /Nakakarinig: 1/.test(await txt(d, '#radSay')), 'the board shows who talks; the driver sees how many hear: ' + await txt(s, '#radSay') + ' / ' + await txt(d, '#radSay'));
  const near = await s.evaluate(() => { const l = __out.slice(-10); return Math.max(...l.map(x => x.at - x.now)); }); ok(near < 0.35, 'what is played is at most ' + Math.round(near * 1000) + ' ms behind what arrived');
  const g1 = (await st(s)).got; await d.mouse.up(); await til(d, () => !RAD.state().talk); await til(s, () => !RAD.state().playing); await s.waitForTimeout(300); const g2 = (await st(s)).got; await s.waitForTimeout(700);
  ok((await st(s)).got === g2 && g2 - g1 < 15 && /Last heard: JUAN/.test(await txt(s, '#radSay')), 'let go: silent at once (' + (g2 - g1) + ' last pieces), only the name stays');
  const q = await s.evaluate(() => { const l = __out, r = l[0].r; let gaps = 0; for (let i = 1; i < l.length; i++) if (Math.abs(l[i].at - (l[i - 1].at + l[i - 1].d.length / r)) > 1e-4) gaps++; const a = [].concat(...l.map(x => x.d)), W = Math.round(r / 20), w = [];
    for (let k = Math.round(r * 0.3); k + W < a.length; k += W) { let c = 0, z = 0, e = 0; for (let i = 0; i < W; i++) { const v = a[k + i], y = 2 * Math.PI * 440 * i / r; c += v * Math.cos(y); z += v * Math.sin(y); e += v * v; } w.push([2 * (c * c + z * z) / W / e, Math.sqrt(e / W)]); }
    return { gaps, all: w.map(x => +x[0].toFixed(3)), part: w.filter(x => x[0] > 0.98).length / w.length, loud: w[2][1] }; });
  if (process.env.SHOW) console.log(q.all.join(' ')); ok(q.part >= 0.85 && q.loud > 0.1 && q.gaps <= 1, 'the sound is the tone of the microphone in ' + Math.round(q.part * 100) + '% of its pieces, loudness ' + q.loud.toFixed(2) + ', ' + q.gaps + ' breaks');

  // a tap is not a talk
  await clear(s); await press(d); await d.waitForTimeout(60); await d.mouse.up(); await d.waitForTimeout(400); ok(!(await st(d)).talk && /matagal/.test(await txt(d, '#radSay')), 'a short tap: it does not stay open, and it says to hold');
  ok(await d.evaluate(() => RAD.state().mic), 'the microphone waits a few seconds for an answer'); 

  // to one driver, to dispatch, both ways, both at once
  const e = await driver('2c-0002'); await til(e, () => RAD.state().linked); await til(s, () => RAD.state().online === 3); await e.waitForTimeout(200);
  const jid = await s.$$eval('#radOne option', o => o.filter(x => /JUAN/.test(x.textContent))[0].value); await s.selectOption('#radOne', jid); await clear(d); await clear(e);
  await press(s); await til(d, () => __out.length > 5); await s.screenshot({ path: 'shots/b511-board-radio-talking.png' }); ok(/\(Dispatch\)/.test(await txt(d, '#radSay')) && await e.evaluate(() => __out.length === 0 && !RAD.state().playing), 'dispatch to one driver: only that driver hears it'); await d.screenshot({ path: 'shots/d512-radio-hearing.png' });
  await d.click('#radTo [data-to="OFFICE"]'); await clear(s); await press(d); await til(s, () => __out.length > 5); ok((await st(d)).playing && (await st(s)).playing && await e.evaluate(() => __out.length === 0), 'both hold at the same time: each hears the other, as in a call; the third hears nothing'); await s.mouse.up(); await d.mouse.up(); await til(d, () => !RAD.state().talk && !RAD.state().playing); await til(s, () => !RAD.state().talk && !RAD.state().playing);
  await s.click('#radTo [data-to="ALL"]'); await clear(d); await clear(e); await s.focus('#radTalk'); await s.keyboard.down(' '); await til(d, () => __out.length > 3); await til(e, () => __out.length > 3); await s.keyboard.up(' '); await til(s, () => !RAD.state().talk); ok(true, 'to everyone, with the space bar: both drivers hear it');
  await e.click('#radX'); ok(await e.isVisible('#radFab'), 'closed, the radio stays on as a small button'); await clear(e); await press(s); await til(e, () => __out.length > 2); ok(/\(Dispatch\)/.test(await txt(e, '#radFab')), 'and it plays by itself and shows who');
  // closing the window with the button held
  await s.evaluate(() => document.getElementById('radX').click()); await til(e, () => !RAD.state().playing); ok(await s.evaluate(() => !RAD.state().talk && !RAD.state().mic), 'the window is closed while the button is held: the talk ends and the microphone closes'); await s.mouse.up();

  // the line breaks and comes back
  await rs.close(); await til(d, () => !RAD.state().linked); rs = await radioServer({ port, verify }); await til(d, () => RAD.state().linked); await til(e, () => RAD.state().linked); await til(s, () => RAD.state().linked); ok(true, 'the server starts again: every radio connects again by itself');
  // off is off; a microphone that is refused; an account that was closed
  await e.reload(); await e.waitForFunction(() => window.RAD); ok(true, 'a driver opens the app again'); await s.evaluate(() => { RAD.open(); }); await s.click('#radOff'); ok(await s.evaluate(() => !RAD.state().on && !localStorage.getItem('2c_radio')), 'the board can turn it off'); await s.click('#radOn'); await til(s, () => RAD.state().linked);
  await d.evaluate(() => { __deny = 'NotAllowedError'; }); await d.waitForTimeout(100); await d.evaluate(() => { RAD.open(); document.getElementById('radX').click(); RAD.open(); }); await press(d); await til(d, () => /Nakaharang/.test(document.getElementById('radSay').textContent)); await d.mouse.up(); ok(!(await st(d)).talk, 'the microphone is blocked: it says so');
  refuse = true; await rs.close(); rs = await radioServer({ port, verify }); await til(d, () => !RAD.state().on); ok(true, 'a log-in that ran out: the radio stops'); refuse = false;
  ok(await s.evaluate(() => !__DB.tabs.some(t => /RADIO/i.test(t.name)) && !Object.keys(__cache).some(k => /radio/i.test(k))), 'nothing of it is kept: no sheet, no memory');
  await s.click('#radX'); await s.click('#menuBtn'); await s.click('#logoutBtn'); await s.waitForTimeout(300); ok(!(await st(s)).on && !(await s.$('#radFab')), 'Log out: the radio is off');

  // an iPhone: the microphone is refused while the page is set to "playback" (WebKit's own rule, MediaDevices.cpp), update 153
  const ip = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] }); await ip.addInitScript(() => { window.__step102 = true; let type = 'auto'; const as = {}; Object.defineProperty(as, 'type', { get: () => type, set: v => { type = v; } }); Object.defineProperty(navigator, 'audioSession', { value: as });
    const g = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices); window.__no = 0; navigator.mediaDevices.getUserMedia = q => { if (type !== 'auto' && type !== 'play-and-record') { __no++; return Promise.reject(new DOMException('AudioSession category is not compatible with audio capture.', 'InvalidStateError')); } return g(q); }; });
  for (const file of ['test.html', 'boardtest.html']) {
    const q = await ip.newPage(), what = file === 'test.html' ? 'driver app' : 'board'; q.on('pageerror', x => errs.push(x.message)); await q.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort()); await q.goto('file://' + path.resolve(file)); await q.waitForSelector('#loginView:not([hidden])'); await q.evaluate(u => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); __appUrl = u; }, 'http://127.0.0.1:' + port + '/exec'); pages.push(q);
    if (file === 'test.html') { await q.fill('#liId', '2c-0002'); await q.fill('#liPw', '000000'); await q.click('#liBtn'); await q.waitForSelector('#pwNew'); await q.fill('#pwNew', 'secret1'); await q.fill('#pwNew2', 'secret1'); await q.click('#pwGo'); await til(q, () => RAD.state().linked); await q.waitForTimeout(1500); await q.evaluate(() => { closeSheet(); document.getElementById('radFab').click(); }); }
    else { await q.fill('#liUser', 'dispatch'); await q.fill('#liPw', 'test-pass-1'); await q.click('#liBtn'); await q.waitForSelector('#appView:not([hidden])'); await q.waitForTimeout(500); await q.click('#radBtn'); await q.click('#radOn'); await til(q, () => RAD.state().linked); }
    await q.waitForTimeout(500); await press(q); await til(q, () => RAD.state().talk === 'rec').catch(() => { }); ok(await q.evaluate(() => __no === 0 && RAD.state().talk === 'rec' && navigator.audioSession.type === 'play-and-record'), 'iPhone, ' + what + ': the microphone opens while the button is held ' + await txt(q, '#radSay')); await q.mouse.up(); await til(q, () => !RAD.state().talk);
    await q.evaluate(() => document.getElementById('radX').click()); await q.waitForTimeout(300); ok(await q.evaluate(async () => { if (!window.micStream) return false; navigator.audioSession.type = 'playback'; const s = await micStream({ audio: true }); const t = navigator.audioSession.type; s.getTracks().forEach(x => x.stop()); micFree(); return !__no && t === 'play-and-record' && navigator.audioSession.type === 'auto' && MIC === 0; }), 'iPhone, ' + what + ': a voice message gets the microphone too, and it is free afterwards'); await q.evaluate(() => { RAD.logout(); });
  }

  // in the Android app: the app hears while the page is not on the screen
  const n = await b.newContext({ viewport: { width: 390, height: 844 }, permissions: ['microphone'] }); await n.addInitScript(() => { window.__step102 = true; window.__toApp = []; window.__shell2cRadio = 1; window.Shell2C = { postMessage: x => __toApp.push(JSON.parse(x)) }; let hid = false; Object.defineProperty(document, 'hidden', { get: () => hid }); window.__hide = v => { hid = v; document.dispatchEvent(new Event('visibilitychange')); }; });
  const np = await n.newPage(); np.on('pageerror', x => errs.push(x.message)); await np.route(/googleapis|gstatic|openstreetmap|unpkg/, r => r.abort()); await np.goto('file://' + path.resolve('test.html')); await np.waitForSelector('#loginView:not([hidden])'); await np.evaluate(u => { setupPortal(); __props.INCOMING_SHEET_ID = 'OFF'; propsStale_(); __appUrl = u; }, 'http://127.0.0.1:' + port + '/exec'); pages.push(np);
  await np.fill('#liId', '2c-0003'); await np.fill('#liPw', '000000'); await np.click('#liBtn'); await np.waitForSelector('#pwNew'); await np.fill('#pwNew', 'secret1'); await np.fill('#pwNew2', 'secret1'); await np.click('#pwGo'); await til(np, () => RAD.state().linked);
  const told = () => np.evaluate(() => __toApp.filter(m => m.k === 'radio')), a1 = await told(); ok(a1.length === 2 && a1[0].what === 'on' && /^ws:.*\/radio$/.test(a1[0].url) && a1[0].token === await np.evaluate(() => app.token) && a1[1].what === 'mine', 'Android app: it is told where the radio is, then that the page hears it');
  await np.evaluate(() => __hide(true)); await np.waitForTimeout(1500); ok(await np.evaluate(() => !RAD.state().linked && RAD.state().on) && (await told()).length === 2, 'the phone is locked: the page leaves the line to the app, and the radio stays on');
  await np.evaluate(() => __hide(false)); await til(np, () => RAD.state().linked); ok((await told()).pop().what === 'mine', 'unlocked: the page hears it again and says so');
  await np.evaluate(() => { RAD.logout(); }); ok((await told()).pop().what === 'off', 'Log out: the app stops too');

  // the relay itself: who it lets through
  const { WebSocket } = require('../server/node_modules/ws'), P = [{ id: 'D:1', name: 'one', plate: '' }, { id: 'D:2', name: 'two', plate: '' }], R = await radioServer({ port: 0, recheckMs: 400, verify: async t => { if (W[t]) return W[t]; throw new Error('no'); } }), W = { a: { id: 'D:1', name: 'one', office: false, drivers: false, people: [], max: 1 }, b: { id: 'D:2', name: 'two', office: false, drivers: true, people: P, max: 1 }, o: { id: 'O:x', name: 'desk', office: true, drivers: true, people: P, max: 1 } };
  const con = (t, silent) => new Promise(res => { const w = new WebSocket('ws://127.0.0.1:' + R.port + '/radio'), x = { w, m: [], n: 0, code: 0, say: m => w.send(m instanceof Buffer ? m : JSON.stringify(m)) }; w.on('open', () => { if (!silent) x.say({ k: 'hi', token: t }); setTimeout(() => res(x), 150); }); w.on('message', (y, bin) => { if (bin) x.n++; else x.m.push(JSON.parse(y)); }); w.on('close', c => { x.code = c; }); });
  const w = ms => new Promise(f => setTimeout(f, ms)), has = (x, k) => x.m.some(m => m.k === k), F = Buffer.alloc(324);
  const A = await con('a'), B = await con('b'), O = await con('o'), X = await con('zzz'), Y = await con('', true); Y.say({ k: 'talk', to: 'ALL' }); Y.say(F); await w(100);
  ok(X.code === 1008 && has(X, 'out') && !has(A, 'talk') && A.n === 0, 'a stranger is sent away, and somebody who did not say who it is reaches nobody');
  A.say({ k: 'talk', to: 'D:2' }); await w(50); ok(A.m.pop().why === 'who' && !has(B, 'talk'), 'a driver who may not talk to one driver cannot');
  B.say({ k: 'talk', to: 'D:1' }); B.say(F); B.say(Buffer.alloc(100)); B.say(Buffer.alloc(325)); await w(80); ok(A.n === 1 && O.n === 0, 'only whole pieces, only to the one it is for');
  for (let i = 0; i < 80; i++) B.say(F); await w(100); ok(A.n <= 31, 'no more sound than the time of a talk allows (' + A.n + ' pieces)');
  await w(3000); ok(has(A, 'over') && B.m.some(m => m.why === 'long'), 'a button that stays pressed is cut off'); O.say({ k: 'talk', to: 'ALL' }); await w(60); O.w.terminate(); await w(100); ok(A.m[A.m.length - 1].k !== 'talk' && A.m.filter(m => m.k === 'over').length === 2, 'somebody who drops out of the line is no longer talking');
  delete W.b; await w(600); ok(B.code === 1008, 'an account that was closed meanwhile is sent away'); await R.close();
  ok(!errs.length, 'no page error: ' + errs.join(' | ')); console.log(fails ? '\n' + fails + ' FAILED' : '\nRADIO 151: ALL PASSED'); await b.close(); rs.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log('CRASH', e.stack.split('\n').slice(0, 12).join('\n')); process.exit(1); });
