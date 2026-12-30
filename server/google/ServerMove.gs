/**
 * 2C SERVER MOVE. One file, added as the LAST file of each of the five Apps Script projects before the move.
 * It does nothing until closeOld() is run. Run these from the editor:
 *   exportSettings()  writes the Script Properties to a private file in your Drive; the server reads it once and deletes it
 *   closeOld()        the old links say "moving", the old pages and timers stop writing
 *   openNew()         the old links send people to the new address (set SERVER_ADDRESS first)
 *   reopenOld()       takes it all back: the old app works again at once, no new deployment
 * After adding it: Deploy → Manage deployments → Edit → New version, once, on each link.
 */
var SERVER_ADDRESS = '';      // like https://portal.example.com, the new address of THIS app

function exportSettings() {
  moveOwner_();
  var name = DriveApp.getFileById(ScriptApp.getScriptId()).getName(), p = PropertiesService.getScriptProperties().getProperties();
  var t = ScriptApp.getProjectTriggers().map(function (x) { return x.getHandlerFunction(); });
  var f = DriveApp.createFile('2C SERVER SETTINGS ' + name + '.json', JSON.stringify({ project: name, props: p, triggers: t }), 'application/json');
  console.log(Object.keys(p).length + ' settings and ' + t.length + ' timers written to the private file "' + f.getName() + '".');
}
function closeOld() { moveOwner_(); PropertiesService.getScriptProperties().setProperty('MOVED_TO', 'closed'); console.log('The old app is closed.'); }
function openNew() {
  moveOwner_(); if (!/^https:\/\/[a-z0-9.-]+$/.test(SERVER_ADDRESS)) throw new Error('Set SERVER_ADDRESS at the top of this file first, without a / at the end.');
  PropertiesService.getScriptProperties().setProperty('MOVED_TO', SERVER_ADDRESS); console.log('The old links now lead to ' + SERVER_ADDRESS);
}
function reopenOld() { moveOwner_(); PropertiesService.getScriptProperties().deleteProperty('MOVED_TO'); console.log('The old app is open again.'); }

// A web page may call any function of a project by its name. In the editor the person who runs it is the owner; from the web page nobody is.
function moveOwner_() {
  var a = '', o = ''; try { a = Session.getActiveUser().getEmail(); o = Session.getEffectiveUser().getEmail(); } catch (e) {}
  if (!a || a !== o) throw new Error('Run this from the Apps Script editor, signed in as the owner of the project.');
}

// Runs at the start of every call. Once MOVED_TO is set, every function of the project gives way to these.
(function (g) {
  var to = ''; try { to = PropertiesService.getScriptProperties().getProperty('MOVED_TO') || ''; } catch (e) {}
  if (!to) return;
  var mine = { exportSettings: 1, closeOld: 1, openNew: 1, reopenOld: 1, moveOwner_: 1 }, open = to !== 'closed', esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var timers = {}; ['portalTick', 'weeklySummaryJob', 'backupJob', 'sheetChanged', 'runNightlyBackup', 'runHourlyChecks', 'runMorningSummary', 'syncExternal', 'dailyAlerts', 'erpSyncTimer'].forEach(function (n) { timers[n] = 1; });
  Object.keys(g).forEach(function (n) {
    if (mine[n] || typeof g[n] !== 'function' || /^[A-Z]/.test(n)) return;
    g[n] = timers[n] ? function () { return ''; } : function () { throw new Error('2C has moved to a new server. Close this page and open 2C again.'); };
  });
  g.doGet = function (e) {
    var q = e && e.queryString ? '?' + e.queryString : '';
    return HtmlService.createHtmlOutput('<!DOCTYPE html><html><body style="font:18px/1.5 system-ui,sans-serif;text-align:center;padding:60px 20px">' + (open
      ? '<h2>2C has a new address</h2><p><a target="_top" href="' + esc(to + '/' + q) + '" style="display:inline-block;padding:14px 28px;background:#b3202a;color:#fff;border-radius:10px;text-decoration:none">Open 2C</a></p>'
      : '<h2>2C is moving to its new server</h2><p>Please try again in a little while.</p>') + '</body></html>').setTitle('2C').addMetaTag('viewport', 'width=device-width, initial-scale=1').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  };
  if (typeof g.doPost === 'function') g.doPost = function (e) {
    var text = JSON.stringify({ ok: false, error: '2C is moving to its new server. Please try again in a little while.' });
    if (open) text = UrlFetchApp.fetch(to + '/exec' + (e && e.queryString ? '?' + e.queryString : ''), { method: 'post', contentType: (e.postData && e.postData.type) || 'application/json', payload: (e.postData && e.postData.contents) || '', muteHttpExceptions: true }).getContentText();
    return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
  };
})(this);
