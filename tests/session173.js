// Update 173 (MANU, January 3: "never log-out the portal unless it is manually signed out"). Node only, made-up log-ins: a log-in does not end by time,
// Sign out and a removed account end it. The other four systems were tried with it on the 2C server program (not in this repository).
const fs = require('fs'), vm = require('vm');
global.window = global; global.require = require;
['mock.js', 'seed.js', '../app/Code.gs'].forEach(f => vm.runInThisContext(fs.readFileSync(f, 'utf8')));
global.__ok = (c, m) => { console.log((c ? '  ok: ' : '  FAIL: ') + m); if (!c) global.__bad = (global.__bad || 0) + 1; };
vm.runInThisContext(`(function(){
  Utilities.getUuid = function() { return require('crypto').randomUUID(); };
  var ok = __ok, err = function(f) { try { f(); return ''; } catch (e) { return e.message; } }, real = Date.now;
  var later = function(days) { Date.now = function() { return real() + days * 86400000; }; };
  var o = officeLogin('dispatch', 'test-pass-1').token, d = makeToken_(loadManpower_(db_()).people.filter(function(p) { return /driver/i.test(p.position) && /^active$/i.test(p.status || 'active'); })[0].name);
  var sh = ownSheet_(CLIENT_USER_SHEET, CLIENT_USER_HEADERS); sh.appendRow(['c173@example.com', 'KILO HARDWARE', calcHash_('client-pw', 's'), 's', '', '', '', '', 'ACTIVE', 'BOTH']);
  var c = brokerSignIn('c173@example.com', 'client-pw', 'SHIPPER').token;
  later(400);
  ok(officeCtx_(o).user === 'dispatch', 'office: 400 days later still logged in'); ok(!!getSession(d), 'driver: still logged in');
  ok(brokerSession_(c).name === 'KILO HARDWARE', 'shipper: still signed in, not kept in the cache');
  ok(!Object.keys(__props).some(function(k) { return k.indexOf(c) > -1; }), 'the token itself is not in the Script Properties');
  ok(/expired/i.test(err(function() { officeCtx_(o.slice(0, -2) + 'xx'); })), 'a token that was tampered with is refused');
  var keep = officeUsers_; officeUsers_ = function() { return []; }; CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
  ok(/could not be read/.test(err(function() { officeCtx_(o); })), 'accounts that cannot be read: no "session expired"');
  officeUsers_ = function() { return keep().filter(function(x) { return x.user !== 'dispatch'; }); }; ok(/Session expired/.test(err(function() { officeCtx_(o); })), 'office: a removed account is out'); officeUsers_ = keep; CacheService.getScriptCache().remove(OFFICE_ROLES_KEY);
  brokerSignOut(c); ok(/Session expired/.test(err(function() { brokerSession_(c); })), 'shipper: Sign out ends it');
  c = 'b' + Array(51).join('x'); CacheService.getScriptCache().put('2c_bses_' + c, JSON.stringify({ kind: 'CLIENT', name: 'KILO HARDWARE', email: 'c173@example.com' }), 21600);
  brokerSession_(c); CacheService.getScriptCache().remove('2c_bses_' + c); ok(!err(function() { brokerSession_(c); }), 'a sign-in of before this update is kept from now on');
  clientUserRows_().filter(function(x) { return x.email === 'c173@example.com'; }).forEach(function(x) { sh.getRange(x.row, 9).setValue('REMOVED'); }); if (typeof tabMemo_ !== 'undefined') tabMemo_ = null;
  ok(/Session expired/.test(err(function() { brokerSession_(c); })), 'shipper: a removed log-in is out');
  SESSION_NEVER_ENDS = false; ok(/expired/i.test(err(function() { officeCtx_(o); })) && !getSession(d), 'SESSION_NEVER_ENDS = false: the time limits as before');
  Date.now = real;
})()`);
console.log(global.__bad ? global.__bad + ' FAILED' : 'ALL PASSED');
process.exit(global.__bad ? 1 : 0);
