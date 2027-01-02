'use strict';
// The radio of the portal, live: whoever holds the button is heard at once by the others, as in a call. The sound goes through here from one
// phone to the others and is kept nowhere. It runs in a thread of its own (startRadio), because a request of the apps that takes a second would
// otherwise stop every voice for that second. Who somebody is, is asked from the portal itself (radioLive_ in Code.gs) at the start and again
// every RECHECK_MS, so an account that was closed or changed does not stay on.
//
// to = ALL · OFFICE (Dispatch) · C:<channel> · D:<driver> or O:<office account>
// Phone → server   {k:"hi",token} · {k:"tune",ch} the channel that is chosen, heard too for as long as it is ("" = none) · {k:"talk",to} · sound · {k:"over"} · {k:"ping"}
// Server → phone   {k:"in",id,people,channels,ch} · {k:"on",ids,ch} who has the radio on, and how many in each channel · {k:"go",heard} · {k:"no",why} · {k:"talk",n,name,office,tag,all,ch} · sound · {k:"over",n} · {k:"out",why} · {k:"pong"}
// Sound: 40 ms at 16,000 a second in 324 bytes (IMA ADPCM; the page makes and reads it, see RAD in Index.html). To the phones with the number n of the talk (2 bytes) before it.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const FRAME = 324, MAX_CLIENTS = 500, MAX_TALKERS = 4, MAX_TALKS = 12, KEEP_TUNE_MS = 30 * 60000, LATE = 40000, RECHECK_MS = 15 * 60000, PING_MS = 25000, HELLO_MS = 15000;

/** verify(token) → { id: "D:…" | "O:…", name, office, drivers (may talk to one driver), people, max (seconds), ch (the channels always heard),
    channels (those there are: [{id,label}]), tag }, or an error that says why not */
function radioServer(o) {
  const http = require('http'), { WebSocketServer, WebSocket } = require('ws');
  const all = new Set(), tunes = new Map(); let seq = 0, onT = 0;
  const server = http.createServer((q, r) => { r.writeHead(426, { 'Content-Type': 'text/plain' }); r.end('radio'); });
  const wss = new WebSocketServer({ server, path: '/radio', maxPayload: 4096, perMessageDeflate: false });
  const say = (c, m) => { if (c.ws.readyState === WebSocket.OPEN) c.ws.send(JSON.stringify(m)); };
  const ids = () => [...new Set([...all].filter(c => c.me).map(c => c.me.id))];
  const tellOn = () => { if (!onT) onT = setTimeout(() => { onT = 0; const l = ids(), ch = {}; for (const k of new Set([...all].flatMap(c => c.me && c.me.ch || []))) ch[k] = new Set([...all].filter(c => c.me && (c.me.ch || []).includes(k)).map(c => c.me.id)).size; for (const c of all) if (c.me) say(c, { k: 'on', ids: l, ch }); }, 300); };
  // The chosen channel. A line that chose none itself (the Android app while the phone is locked) has the last one of that person's page, for KEEP_TUNE_MS.
  const tuned = c => { if (c.tune !== undefined) return c.tune; const k = tunes.get(c.me.id); return k && k.till > Date.now() ? k.ch : ''; };
  const hears = (c, from, to) => c !== from && c.me && (to === 'ALL' || (to === 'OFFICE' ? !!c.me.office : to.startsWith('C:') ? (c.me.ch || []).includes(to.slice(2)) || tuned(c) === to.slice(2) : c.me.id === to));
  const may = (me, to) => to === 'ALL' || (to === 'OFFICE' ? !me.office : to.startsWith('C:') ? isCh(me, to.slice(2)) : /^[DO]:./.test(to) && to !== me.id && me.people.some(p => p.id === to));
  const isCh = (me, k) => (me.channels || []).some(x => x.id === k);
  function over(c) {
    const t = c.talk; if (!t) return; c.talk = null; clearTimeout(t.end);
    for (const x of t.told) say(x, { k: 'over', n: t.n });
  }
  // a talk reaches whoever has the radio on now, and whoever turns it on in the middle of it
  function tell(c, t, x) { t.told.add(x); say(x, { k: 'talk', n: t.n, name: c.me.name, office: !!c.me.office, tag: c.me.tag || '', all: t.to === 'ALL', ch: t.to.startsWith('C:') ? t.to.slice(2) : '' }); }
  function talk(c, to) {
    over(c); to = String(to || 'ALL').slice(0, 80);
    if (!may(c.me, to)) return say(c, { k: 'no', why: 'who' });
    const now = [...all].filter(x => x.talk); if (now.length >= MAX_TALKS || now.filter(x => x.talk.to === to).length >= MAX_TALKERS) return say(c, { k: 'no', why: 'busy' });
    const n = seq = seq % 65535 + 1, t = c.talk = { n, to, told: new Set(), left: Math.ceil(c.me.max * 25 * 1.2) };
    t.end = setTimeout(() => { say(c, { k: 'no', why: 'long' }); over(c); }, c.me.max * 1000 + 2000);
    for (const x of all) if (hears(x, c, to)) tell(c, t, x);
    say(c, { k: 'go', heard: new Set([...t.told].map(x => x.me.id)).size });
  }
  // another channel is chosen: what is said there now is heard from here on, and what was heard only because of the last one stops
  function tune(c, ch) {
    c.tune = isCh(c.me, String(ch)) ? String(ch) : ''; tunes.delete(c.me.id);
    for (const x of all) { const t = x.talk; if (!t) continue; const h = hears(c, x, t.to); if (h && !t.told.has(c)) tell(x, t, c); else if (!h && t.told.delete(c)) say(c, { k: 'over', n: t.n }); }
  }
  function sound(c, d) {
    const t = c.talk; if (!t || d.length !== FRAME || t.left-- <= 0) return;
    const b = Buffer.allocUnsafe(FRAME + 2); b.writeUInt16LE(t.n, 0); d.copy(b, 2);
    for (const x of all) if (t.told.has(x) && x.ws.readyState === WebSocket.OPEN && x.ws.bufferedAmount < LATE) x.ws.send(b);      // a phone with a weak signal misses a piece rather than falling behind for good
  }
  async function hello(c, token) {
    if (c.asked) return; c.asked = true; c.token = String(token || '').slice(0, 2000);
    if (!await check(c)) return;
    clearTimeout(c.late); say(c, { k: 'in', id: c.me.id, people: c.me.people, channels: c.me.channels || [], ch: c.me.ch || [] });
    for (const x of all) if (x.talk && hears(c, x, x.talk.to)) tell(x, x.talk, c);
    c.again = setInterval(() => check(c), o.recheckMs || RECHECK_MS); tellOn();
  }
  async function check(c) {
    let me; try { me = await o.verify(c.token); } catch (e) {
      if (e && e.later) { if (c.me) return true; c.ws.close(1013); return false; }      // the portal did not answer: not a no
      say(c, { k: 'out', why: String(e && e.message || e).slice(0, 300) }); c.ws.close(1008); return false;
    }
    if (!all.has(c)) return false;
    c.me = me; return true;
  }
  wss.on('connection', ws => {
    if (all.size >= MAX_CLIENTS) { ws.close(1013); return; }
    const c = { ws, me: null, talk: null, asked: false, alive: true }; all.add(c);
    c.late = setTimeout(() => ws.terminate(), HELLO_MS);
    ws.on('message', (d, bin) => {
      c.alive = true;
      if (bin) { if (c.me) sound(c, d); return; }
      let m; try { m = JSON.parse(d.toString()); } catch (e) { return; }
      if (!m) return;
      if (m.k === 'ping') say(c, { k: 'pong' }); else if (m.k === 'hi') hello(c, m.token);
      else if (!c.me) return; else if (m.k === 'tune') tune(c, m.ch); else if (m.k === 'talk') talk(c, m.to); else if (m.k === 'over') over(c);
    });
    ws.on('pong', () => { c.alive = true; }); ws.on('error', () => { });
    ws.on('close', () => { clearTimeout(c.late); clearInterval(c.again); over(c); all.delete(c); for (const x of all) if (x.talk) x.talk.told.delete(c); if (c.me && c.tune) { for (const [k, v] of tunes) if (v.till < Date.now()) tunes.delete(k); tunes.set(c.me.id, { ch: c.tune, till: Date.now() + KEEP_TUNE_MS }); } if (c.me) tellOn(); });
  });
  const beat = setInterval(() => { for (const c of all) { if (!c.alive) { c.ws.terminate(); continue; } c.alive = false; c.ws.ping(); } }, PING_MS);
  return new Promise((ok, no) => { server.once('error', no); server.listen(o.port, o.host || '127.0.0.1', () => ok({ port: server.address().port, count: () => all.size, close: () => { clearInterval(beat); for (const c of all) c.ws.terminate(); server.close(); } })); });
}

/** Starts the thread. ask(token) → a promise of the JSON of radioLive_ ({ no: why } = refused; an error = the portal could not answer now, the phone tries
    again). A thread that ends is started again. */
function startRadio(port, ask, live) {
  if (!live()) return;
  const w = new Worker(__filename, { workerData: { radio: port } });
  w.on('message', async m => {
    let a; try { a = { v: JSON.parse(await ask(m.token)) }; } catch (e) { a = { later: String(e && e.message || e) }; console.error('radio', a.later); }
    w.postMessage(Object.assign(a, { id: m.id }));
  });
  w.on('error', e => console.error('radio', e.message));
  w.on('exit', () => setTimeout(() => startRadio(port, ask, live), 3000));
}

if (!isMainThread && workerData && workerData.radio) {
  let n = 0; const wait = new Map();
  parentPort.on('message', a => { const p = wait.get(a.id); if (!p) return; wait.delete(a.id); clearTimeout(p.t); if (a.later) p.no(Object.assign(new Error(a.later), { later: true })); else if (!a.v || a.v.no) p.no(new Error(a.v && a.v.no || 'no')); else p.ok(a.v); });
  const verify = token => new Promise((ok, no) => {
    const id = ++n, t = setTimeout(() => { wait.delete(id); no(Object.assign(new Error('no answer'), { later: true })); }, 60000);
    wait.set(id, { ok, no, t }); parentPort.postMessage({ id, token });
  });
  radioServer({ port: workerData.radio, verify }).then(() => console.log('radio on', workerData.radio), e => { console.error('radio', e.message); process.exit(1); });
}
module.exports = { radioServer, startRadio };
