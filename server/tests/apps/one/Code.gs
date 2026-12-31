var BOOK_ID = 'BOOKONE00000000000000000000001';
var seen = 0;
function doGet(e) { return HtmlService.createTemplateFromFile('Index').evaluate().setTitle('One ' + (e.parameter.page || '')); }
function doPost(e) { return ContentService.createTextOutput(JSON.stringify({ got: JSON.parse(e.postData.contents).x })).setMimeType(ContentService.MimeType.JSON); }
function count() { return ++seen; }
function secret_() { return 'no'; }
function add(name, amount) {
  var sh = SpreadsheetApp.openById(BOOK_ID).getSheetByName('Trips');
  sh.appendRow([name, amount, new Date(2026, 11, 30, 9, 5, 1), "'0917"]); return sh.getLastRow();
}
function read() { var sh = SpreadsheetApp.openById(BOOK_ID).getSheetByName('Trips'); return { v: sh.getDataRange().getValues().map(function (r) { return r.map(function (x) { return x instanceof Date ? 'D' + x.getTime() : x; }); }), d: sh.getDataRange().getDisplayValues(), f: sh.getRange('E2').getFormula() }; }
function other() { return SpreadsheetApp.openById('REMOTE000000000000000000000001').getSheetByName('Rates').getRange('A1:B3').getValues(); }
function otherSet(v) { SpreadsheetApp.openById('REMOTE000000000000000000000001').getSheetByName('Rates').getRange('B2').setValue(v); return true; }
function mail() { MailApp.sendEmail({ to: 'client@example.com', subject: 'Trip', body: 'Hello', attachments: [Utilities.newBlob('a,b', 'text/csv', 'x.csv')] }); return MailApp.getRemainingDailyQuota(); }
function sister() { return UrlFetchApp.fetch('https://script.google.com/macros/s/OLDTWO/exec', { method: 'post', contentType: 'application/json', payload: '{"x":5}' }).getContentText(); }
function post(url, payload, type) { var o = { method: 'post', headers: { 'X-Test': '1' } }; if (payload !== null) o.payload = payload; if (type) o.contentType = type; return UrlFetchApp.fetch(url, o).getContentText(); }
function put(url) { return UrlFetchApp.fetch(url, { method: 'put', payload: 'p', contentType: 'text/plain' }).getContentText(); }
function backup() { var b = SpreadsheetApp.create('Backup of one'), first = b.getSheets()[0], sh = SpreadsheetApp.openById(BOOK_ID).getSheetByName('Trips'); sh.copyTo(b).setName(sh.getName()); b.deleteSheet(first); return b.getId(); }
function outside() { return UrlFetchApp.fetch('https://example.com/').getResponseCode(); }
function tick() { var p = PropertiesService.getScriptProperties(); p.setProperty('TICKS', String(Number(p.getProperty('TICKS') || 0) + 1)); }
function ticks() { return PropertiesService.getScriptProperties().getProperty('TICKS'); }
function setup() { ScriptApp.newTrigger('changed').forSpreadsheet(BOOK_ID).onChange().create(); return 'ok'; }
function changed() {}
function fail() { SpreadsheetApp.openById(BOOK_ID).getSheetByName('Trips').getRange('A2').setValue('half'); throw new Error('stop'); }
function pdf() { return Utilities.newBlob('<h1>Hi</h1>', 'text/html', 'a.html').getAs('application/pdf').getBytes().slice(0, 4); }
function preadvice_() { return GmailApp.createDraft('line@example.com', 'Pre-advice', 'Hi').send().getThread().getId(); }
function ask() { return preadvice_(); }
function thread() { var m = GmailApp.getThreadById('t1').getMessages(); return m.map(function (x) { return x.getFrom(); }); }
function again() { GmailApp.getThreadById('t1').getMessages()[0].replyAll('Any news?'); return true; }
function preadviceAgain_() { return again(); }
function askAgain() { return preadviceAgain_(); }
