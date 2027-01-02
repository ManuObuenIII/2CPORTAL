// Update 169 (January 2): the Yard portal and the 2C Calculator inside the board: the pass that signs the person in there. Node only, made-up log-ins.
// The two apps are stand-ins here: each asks the portal whose pass it got, as the real ones do.
const fs = require('fs'), vm = require('vm');
global.window = global; global.require = require;
['mock.js', 'seed.js', '../app/Code.gs'].forEach(f => vm.runInThisContext(fs.readFileSync(f, 'utf8')));
global.__ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) global.__bad = (global.__bad || 0) + 1; };
vm.runInThisContext(`(function(){
  Utilities.getUuid = function() { return require('crypto').randomUUID(); };
  var ok = __ok, err = function(f) { try { f(); return ''; } catch (e) { return e.message; } };
  var ask = function(pass, app, what) { return JSON.parse(doPost({ postData: { contents: JSON.stringify({ fn: 'boardAppPass', args: [pass, app, what] }) } }).getContent()).v.user; };
  var may = { yardapp: ['dispatch', 'planner1'], calcapp: ['dispatch'] }, down = false;
  UrlFetchApp = { fetch: function(u) { if (down) throw new Error('no answer'); var k = /yard/.test(u) ? 'yardapp' : 'calcapp', who = ask(u.split('boardask=')[1], k, 'ask'); return { getContentText: function() { return JSON.stringify({ ok: may[k].indexOf(who) > -1 }); } }; } };
  var a = officeLogin('dispatch', 'test-pass-1').token, b = officeLogin('planner1', 'test-pass-2').token, pass = function(k) { return boardAppOpen(a, k).url.split('boardgo=')[1]; };
  ok(boardApps(a).join() === 'yardapp,calcapp' && boardApps(b).join() === 'yardapp', 'the menu follows what each app answers');
  ok(/cannot open/.test(err(function() { boardAppOpen(b, 'calcapp'); })) && /cannot open/.test(err(function() { boardAppOpen(a, 'other'); })) && /cannot open/.test(err(function() { boardAppOpen(a, 'toString'); })), 'no pass for an app that refuses, nor for an unknown one');
  ok(/expired/i.test(err(function() { boardApps('x'); })) && /expired/i.test(err(function() { boardAppOpen('x', 'yardapp'); })), 'nobody without a log-in');
  var p = pass('yardapp'); ok(/^[a-f0-9]{64}$/.test(p) && ask(p, 'yardapp', 'go') === 'dispatch' && ask(p, 'yardapp', 'go') === '', 'a pass gives the username once');
  p = pass('yardapp'); ok(ask(p, 'calcapp', 'go') === '' && ask(p, 'yardapp', 'go') === '', 'the wrong app gets nothing, and the pass is gone');
  p = pass('yardapp'); ok(ask(p, 'yardapp', 'ask') === '', 'a pass to open is not a pass to ask');
  ok(ask('', 'yardapp', 'go') === '' && ask(a, 'yardapp', 'go') === '' && ask(null, 'yardapp', 'go') === '', 'anything else gets nothing');
  __props.BOARD_PASSWORD = 'shared-9'; if (typeof propsStale_ === 'function') propsStale_(); ok(boardApps(officeLogin('somebody', 'shared-9').token).length === 0, 'the shared password opens neither');
  down = true; ok(boardApps(a).length === 0, 'an app that does not answer is not in the menu'); down = false;
  BOARD_APPS_ON = false; ok(boardApps(a).length === 0 && /cannot open/.test(err(function() { boardAppOpen(a, 'yardapp'); })), 'BOARD_APPS_ON = false: the board as before');
})()`);
{ const m = {}; let g = ''; require('fs').readFileSync(__dirname + '/../app/Board.html', 'utf8').split('\n').forEach(l => { const s = /class="dr-sec" data-sec="(\w+)"/.exec(l), b = /<button data-go="(\w+)"/.exec(l); if (s) g = s[1]; if (b) m[b[1]] = g; });
  const x = m.yardapp === 'ops' && m.calcapp === 'fin' && m.yard === 'yard' && m.tala === 'yard'; console.log((x ? '  ok: ' : '  FAIL: ') + 'menu: the Yard portal under Operation, the calculator under Finance (update 172)'); if (!x) global.__bad = (global.__bad || 0) + 1; }
console.log(global.__bad ? global.__bad + ' FAILED' : 'ALL PASSED');
process.exit(global.__bad ? 1 : 0);
