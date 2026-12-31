'use strict';
// The live radio in its own thread (src/radio.js): who connects is asked from the main thread, and a main thread that is busy does not stop the voices.
const { startRadio } = require('../src/radio'), { WebSocket } = require('ws'), PORT = 40000 + process.pid % 20000;
let bad = 0; const ok = (x, what) => { if (!x) bad++; console.log((x ? '  ok: ' : '  FAIL: ') + what); }, wait = ms => new Promise(f => setTimeout(f, ms));
const { Worker } = require('worker_threads');
// two phones in another thread, so that they go on while this one is busy
const PHONES = `const {WebSocket}=require('ws'),{parentPort,workerData:P}=require('worker_threads');const F=Buffer.alloc(324);let last=0,most=0,n=0;
const a=new WebSocket('ws://127.0.0.1:'+P+'/radio'),b=new WebSocket('ws://127.0.0.1:'+P+'/radio');a.on('open',()=>a.send('{"k":"hi","token":"a"}'));b.on('open',()=>b.send('{"k":"hi","token":"b"}'));
b.on('message',(d,bin)=>{if(bin){const t=Date.now();if(last)most=Math.max(most,t-last);last=t;n++}});
setTimeout(()=>{a.send('{"k":"talk","to":"ALL"}');const t=setInterval(()=>a.send(F),40);parentPort.postMessage('talking');setTimeout(()=>{clearInterval(t);a.close();b.close();parentPort.postMessage({n,most});},2500)},600);`;
(async () => {
  let live = true; const asked = [];
  startRadio(PORT, async t => { asked.push(t); if (t === 'broken') throw new Error('database'); return JSON.stringify(t.length === 1 ? { id: 'D:' + t, name: t, office: false, drivers: true, people: [], max: 60 } : { no: 'refused' }); }, () => live); await wait(500);
  const code = t => new Promise(f => { const w = new WebSocket('ws://127.0.0.1:' + PORT + '/radio'); w.on('open', () => w.send(JSON.stringify({ k: 'hi', token: t }))); w.on('close', c => f(c)); });
  ok(await code('nobody') === 1008, 'refused by the portal: sent away for good'); ok(await code('broken') === 1013, 'the portal cannot answer now: the phone may try again');
  const p = new Worker(PHONES, { eval: true, workerData: PORT }); let end; const done = new Promise(f => { end = f; });
  p.on('message', m => { if (m === 'talking') setTimeout(() => { const t = Date.now(); while (Date.now() - t < 1500); }, 300); else end(m); });
  const r = await done; ok(r.n > 45 && r.most < 400, 'the main thread is busy for 1.5 seconds: the voice goes on (' + r.n + ' pieces, longest silence ' + r.most + ' ms)');
  live = false; console.log(bad ? bad + ' FAILED' : 'radio: all passed'); process.exit(bad ? 1 : 0);
})();
