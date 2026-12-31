// The radio of the Android app (RadioLine, RadioSound) against the real relay of the server, on a computer: node radio.js <folder with the jars of okhttp, okio, kotlin-stdlib, json>
// The voice is a tone of 440 Hz, packed by the page's own code (RAD in app/Index.html). Needs java and (cd ../../server && npm ci).
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), { radioServer } = require('../../server/src/radio'), { WebSocket } = require('../../server/node_modules/ws');
const jars = path.resolve(process.argv[2]) + '/*', out = fs.mkdtempSync(path.join(os.tmpdir(), 'radio-')), src = path.join(__dirname, '../app/src/main/java/ph/twoc/shell');
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; }, w = ms => new Promise(f => setTimeout(f, ms));
const page = fs.readFileSync(path.join(__dirname, '../../app/Index.html'), 'utf8'), a = page.indexOf('var IX = [-1'), pack = new Function('N', 'FRAME', page.slice(a, page.indexOf('function unpack', a)) + 'return pack;')(640, 324);
cp.execFileSync('javac', ['-cp', jars, '-d', out, src + '/RadioLine.java', src + '/RadioSound.java', path.join(__dirname, 'radio/ph/twoc/shell/RadioTry.java')], { stdio: ['ignore', 'inherit', 'ignore'] });
(async () => {
  let me = { id: 'D:1', name: 'one', office: false, drivers: false, people: [], max: 60 };
  const verify = async t => { if (t === 'good' && me) return me; if (t === 'desk') return { id: 'O:x', name: 'desk', office: true, drivers: true, people: [{ id: 'D:1' }], max: 60 }; throw new Error('Nag-expire na'); };
  let rs = await radioServer({ port: 0, verify, recheckMs: 700 }); const url = 'ws://127.0.0.1:' + rs.port + '/radio', port = rs.port, pcm = path.join(out, 'pcm');
  const p = cp.spawn('java', ['-cp', jars + ':' + out, 'ph.twoc.shell.RadioTry', url, 'good', pcm], { stdio: ['pipe', 'pipe', 'ignore'] }); let said = ''; p.stdout.on('data', d => said += d); p.on('exit', () => { said += 'exit'; });
  const til = async (x, ms = 9000) => { for (const e = Date.now() + ms; Date.now() < e; await w(20)) if (said.includes(x)) return true; return false; };
  const desk = () => new Promise(r => { const s = new WebSocket(url); s.on('open', () => s.send('{"k":"hi","token":"desk"}')); s.on('message', d => { if (/"in"/.test(d)) r(s); }); s.on('error', () => { }); });
  const talk = async (s, secs) => { s.send('{"k":"talk","to":"D:1"}'); const c = { p: 0, i: 0 }; let n = 0; for (let k = 0, at = Date.now(); k < secs * 25; k++) { const f = new Float32Array(640); for (let i = 0; i < 640; i++, n++) f[i] = 0.4 * Math.sin(2 * Math.PI * 440 * n / 16000); s.send(Buffer.from(pack(c, f))); at += 40; await w(Math.max(0, at - Date.now())); } s.send('{"k":"over"}'); };
  ok(await til('linked true'), 'the app connects');
  let d = await desk(); await talk(d, 2); ok(await til('talk desk (Dispatch)') && await til('silent'), 'it hears dispatch, and is silent after');
  const b = fs.readFileSync(pcm), n = b.length / 2; let good = 0, all = 0; for (let k = 4000; k + 800 < 32000 && k + 800 < n; k += 800) { let x = 0, y = 0, e = 0; for (let i = 0; i < 800; i++) { const v = b.readInt16LE((k + i) * 2), t = 2 * Math.PI * 440 * i / 16000; x += v * Math.cos(t); y += v * Math.sin(t); e += v * v; } all++; if (2 * (x * x + y * y) / 800 / e > 0.98) good++; }
  ok(n >= 32000 && n < 32000 + 640 * 10 && good / all > 0.95, 'the sound is the tone, whole: ' + n / 16000 + ' s, ' + good + ' of ' + all + ' windows clean');
  said = ''; p.stdin.write('x'); ok(await til('linked true'), 'another network: it connects again at once');
  said = ''; d.terminate(); await rs.close(); ok(await til('linked false'), 'the server is gone'); rs = await radioServer({ port, verify, recheckMs: 700 }); ok(await til('linked true'), 'and back: it connects again by itself');
  said = ''; me = null; ok(await til('refused Nag-expire na') && await til('exit'), 'the log-in ran out: it stops');
  console.log(fails ? fails + ' FAILED' : 'RADIO OF THE ANDROID APP: ALL PASSED'); process.exit(fails ? 1 : 0);
})();
