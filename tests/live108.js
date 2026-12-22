// Update 108: on an open board a chat message reads the conversations and the bell only; any other change reads the whole board.
const { chromium } = require('playwright');
const path = require('path');
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1280, height: 800 }, timezoneId: 'Asia/Manila' });
  await ctx.addInitScript(() => { ['__step57','__step61','__step62','__step63','__step64','__step65','__step66','__step67','__step70','__step73','__step75','__step76','__step84','__step95','__step105','__step106'].forEach(k => window[k] = true); });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.route(/unpkg\.com|googleapis|gstatic|openstreetmap|cdnjs/, r => r.abort());
  await p.goto('file://' + path.resolve('boardtest.html')); await p.waitForSelector('#loginView:not([hidden])');
  await p.evaluate(() => { setupPortal(); { const s = loginUser('2c-0001', '000000'); changePassword(s.token, '', 'secret1'); window.__drv = loginUser('2c-0001', 'secret1').token; } LIVE_ON = true; LIVE_BOARD_SECONDS = 2; BOARD_READY_SECS = 0; __props.OCL_SHEET_ID = 'OFF'; __props.INCOMING_SHEET_ID = 'OFF'; propsStale_();
    window.log = []; ['boardData', 'boardChats'].forEach(f => { const o = window[f]; window[f] = function() { log.push(f); if (window.failChats && f === 'boardChats') throw new Error('Service error'); return o.apply(this, arguments); }; }); });
  await p.fill('#liUser', 'dispatch'); await p.fill('#liPw', 'test-pass-1'); await p.click('#liBtn'); await p.waitForSelector('#appView:not([hidden])'); await p.waitForFunction(() => !!B.data);
  await p.waitForTimeout(3500);
  const say = async text => { await p.evaluate(t => { log.length = 0; sendChat({ token: window.__drv, qid: 'q' + Date.now(), text: t, plate: 'NAA 1234' }); }, text); await p.waitForTimeout(4500); return p.evaluate(t => ({ log: log.join(), seen: JSON.stringify(B.data.chats).indexOf(t) > -1, same: JSON.stringify(B.data.chats) === JSON.stringify(boardData(B.token).chats) }), text); };
  let r; try { r = await say('HELLO ONE 108'); } catch (e) { console.log(e.message); process.exit(1); }
  ok(r.log === 'boardChats' && r.seen && r.same, 'a message of a driver: the conversations only, and they are the same as in the whole board (' + r.log + ')');
  await p.evaluate(() => { window.failChats = true; }); r = await say('HELLO TWO 108');
  ok(/^boardChats,boardData/.test(r.log) && r.seen, 'if that fails, the whole board is read (' + r.log + ')');
  await p.evaluate(() => { window.failChats = false; log.length = 0; liveBump_('o'); }); await p.waitForTimeout(3500);
  ok(await p.evaluate(() => log.join() === 'boardData'), 'another change: the whole board, once');
  ok(!errs.length, 'no script errors ' + errs.join(' | '));
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); await b.close(); process.exit(fails ? 1 : 0);
})();
