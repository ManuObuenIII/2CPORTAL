function doGet() { return HtmlService.createHtmlOutput('two'); }
function doPost(e) { return ContentService.createTextOutput('two got ' + JSON.parse(e.postData.contents).x); }
function same() { return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('DB')).getSheetByName('Trips').getLastRow(); }
