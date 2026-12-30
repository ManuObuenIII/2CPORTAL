'use strict';
// A web page or a picture as a PDF, printed by Chrome on this machine (Apps Script does it with blob.getAs("application/pdf")).
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const CSP = `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src 'none'; frame-src 'none'; object-src 'none'; connect-src 'none'">`;
function toPdf(chrome, html) {
  if (!chrome) throw new Error('Chrome is not installed on this server, so it cannot make a PDF.');
  // names typed by people are in these pages: nothing in them may run or open a file of this machine
  html = String(html).replace(/<(script|iframe|object|embed|frame|link|base)\b[\s\S]*?(<\/\1>|>)/gi, m => /^<link[^>]+https:/i.test(m) ? m : '').replace(/file:/gi, 'blocked:');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-'));
  try {
    fs.writeFileSync(path.join(dir, 'p.html'), CSP + html);
    execFileSync(chrome, ['--headless', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--no-pdf-header-footer', '--virtual-time-budget=8000', '--user-data-dir=' + path.join(dir, 'u'), '--print-to-pdf=' + path.join(dir, 'o.pdf'), 'file://' + path.join(dir, 'p.html')], { timeout: 60000, stdio: 'ignore' });
    return fs.readFileSync(path.join(dir, 'o.pdf'));
  } catch (e) { throw new Error('The PDF could not be made' + (e.code === 'ETIMEDOUT' ? ' in time' : '') + '.'); }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
function convert(chrome, blob, type) {
  const from = String(blob.__type || '').split(';')[0];
  if (type === from || !type) return blob.__buf;
  if (type !== 'application/pdf') return blob.__buf;
  if (/^image\//.test(from)) return toPdf(chrome, `<style>@page{margin:0}body{margin:0}img{max-width:100%;max-height:100vh;display:block;margin:auto}</style><img src="data:${from};base64,${blob.__buf.toString('base64')}">`);
  if (/^text\/plain/.test(from)) return toPdf(chrome, '<pre style="white-space:pre-wrap">' + blob.__buf.toString('utf8').replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</pre>');
  return toPdf(chrome, blob.__buf.toString('utf8'));
}
module.exports = { toPdf, convert };
