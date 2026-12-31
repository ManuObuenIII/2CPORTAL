'use strict';
// A stand-in for Google (sign-in, Sheets, Drive, Gmail) that keeps cells the way the Sheets API shows them. Only for the tests.
const http = require('http');
const G = require('../src/gas'), grid = require('../src/grid');
const TZ = 'Asia/Manila', num = s => G.colNum(s);
function start(port) {
  const w = { books: {}, files: {}, sent: [], n: 0, writes: 0, refuse: 0, reads: 0 };
  // a cell: { v: value, f: formula, nf: {type, pattern}, note }
  w.book = (id, title, tabs, owner) => { w.books[id] = { title, tz: TZ, mod: ++w.n, tabs: tabs.map((t, i) => Object.assign({ id: i + 1, rows: 20, cols: 8, frozen: 1, cells: {} }, t)) }; return w.books[id]; };
  w.cell = (id, tab, a) => { const t = w.books[id].tabs.find(x => x.title === tab), m = /^([A-Z]+)(\d+)$/.exec(a); return t.cells[m[2] + ':' + num(m[1])] || {}; };
  const shown = c => { const v = c.v; if (v === undefined || v === '') return undefined; if (typeof v === 'number') { const p = c.nf && (c.nf.pattern || { DATE: 'dd/mm/yyyy', DATE_TIME: 'dd/mm/yyyy hh:mm:ss' }[c.nf.type]); return p && G.isDatePat(p) ? G.display(grid.serialDate(v, TZ), p, TZ) : G.display(v, p || '', TZ); } return v === true ? 'TRUE' : v === false ? 'FALSE' : String(v); };
  const out = c => { const o = {}; if (c.v !== undefined && c.v !== '') { o.effectiveValue = typeof c.v === 'number' ? { numberValue: c.v } : typeof c.v === 'boolean' ? { boolValue: c.v } : { stringValue: c.v }; o.formattedValue = shown(c); } if (c.f) o.userEnteredValue = { formulaValue: c.f }; if (c.note) o.note = c.note; if (c.nf) o.userEnteredFormat = o.effectiveFormat = { numberFormat: c.nf }; return o; };
  const range = (b, a) => { const m = /^'((?:[^']|'')*)'(?:!([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?)?$/.exec(a), t = m && b.tabs.find(x => x.title === m[1].replace(/''/g, "'")); if (!t) throw Object.assign(new Error('Unable to parse range: ' + a), { code: 400 }); return m[2] ? { t, r0: +m[3], c0: num(m[2]), r1: +(m[5] || m[3]), c1: num(m[4] || m[2]) } : { t, r0: 1, c0: 1, r1: t.rows, c1: t.cols }; };      // a tab's name alone: the whole tab
  const at = (t, r, c) => { if (r > t.rows || c > t.cols) throw Object.assign(new Error('Range exceeds grid limits'), { code: 400 }); return t.cells[r + ':' + c] = t.cells[r + ':' + c] || {}; };
  const typed = (c, v) => {      // USER_ENTERED
    delete c.f; if (typeof v !== 'string') { c.v = v; return; } if (v[0] === "'") { c.v = v.slice(1); return; } if (v[0] === '=') { c.f = v; c.v = 0; return; }
    const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)$/.exec(v); if (m) { c.v = Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5], m[6]) / 864e5 + 25569; c.nf = c.nf || { type: 'DATE_TIME' }; return; } c.v = v !== '' && !isNaN(Number(v)) ? Number(v) : v;
  };
  const server = http.createServer((req, res) => {
    const list = []; req.on('data', c => list.push(c)); req.on('end', () => {
      const buf = Buffer.concat(list), u = new URL(req.url, 'http://x'), P = u.pathname, say = (code, j) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(typeof j === 'string' ? j : JSON.stringify(j)); };
      try {
        if (P === '/token') { const f = new URLSearchParams(buf.toString()); return say(200, { access_token: f.get('refresh_token'), expires_in: 3600 }); }
        if (P === '/hop') { res.writeHead(302, { Location: '/landed' }); return res.end(); }      // a Google web app answers a POST with a 302, and gives its answer only to a GET there
        if (P === '/landed') { if (req.method === 'GET') return say(200, { ok: true, v: 'pong' }); res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end('<!DOCTYPE html><html>Page not found</html>'); }
        if (P === '/echo') return say(200, { method: req.method, body: buf.toString(), type: req.headers['content-type'] || '' });
        if (!/^Bearer (owner|mail)$/.test(req.headers.authorization || '')) return say(401, { error: { message: 'no sign-in' } });
        if (w.refuse > 0) { w.refuse--; return say(429, { error: { message: 'Quota exceeded' } }); }
        const who = req.headers.authorization.slice(7), J = () => JSON.parse(buf.toString() || '{}'); let m;
        if (P === '/v4/spreadsheets' && req.method === 'POST') {      // a new spreadsheet, as Google makes it: one tab, Sheet1
          const id = 'MADE' + String(++w.n).padStart(26, '0'), b = w.book(id, (J().properties || {}).title || 'Untitled spreadsheet', [{ title: 'Sheet1', rows: 1000, cols: 26, frozen: 0 }]); b.tabs[0].id = 0;
          return say(200, { spreadsheetId: id, properties: { title: b.title, timeZone: b.tz, locale: 'en_GB' }, sheets: b.tabs.map(t => ({ properties: { sheetId: t.id, title: t.title, sheetType: 'GRID', gridProperties: { rowCount: t.rows, columnCount: t.cols } } })) });
        }
        if ((m = /^\/gmail\/v1\/users\/me\/messages\/send$/.exec(P))) { if (who !== 'mail') return say(403, { error: { message: 'wrong mailbox' } }); w.sent.push(Buffer.from(J().raw, 'base64url').toString()); return say(200, { id: 'm' + w.sent.length, threadId: 't' }); }
        if (P.endsWith('/settings/sendAs')) return say(200, { sendAs: [{ sendAsEmail: 'mail@example.com', isPrimary: true }, ...(w.sendAs || []).map(a => ({ sendAsEmail: a, verificationStatus: 'accepted' }))] });
        if (P.endsWith('/threads/t1')) return say(200, { id: 't1', messages: [['pre@example.com', 'line@example.com, pre@example.com', ['SENT']], ['line@example.com', 'pre@example.com', ['INBOX']]].map(([f, t, l], i) => ({ id: 'g' + i, threadId: 't1', labelIds: l, internalDate: '1', payload: { mimeType: 'text/plain', headers: [{ name: 'From', value: f }, { name: 'To', value: t }, { name: 'Subject', value: 'Pre-advice' }, { name: 'Message-ID', value: '<1@x>' }], body: { data: 'SGk' } } })) });
        if (/^\/gmail\//.test(P)) return say(200, { sendAs: [], threads: [], labels: [] });
        if ((m = /^\/v4\/spreadsheets\/([^/:]+)(.*)$/.exec(P))) {
          const b = w.books[m[1]]; if (!b) return say(404, { error: { message: 'Requested entity was not found.' } });
          if (req.method === 'GET' && /^\/values\//.test(m[2])) {      // the values of a range: the empty rows at the end are left out
            w.asks = (w.asks || 0) + 1; const { t, r0, r1 } = range(b, decodeURIComponent(m[2].slice(8))), rows = []; let last = 0; for (const k in t.cells) { const c = t.cells[k]; if ((c.v !== undefined && c.v !== '') || c.f) last = Math.max(last, +k.split(':')[0]); }
            for (let r = r0; r <= Math.min(r1, last); r++) { const row = []; for (const k in t.cells) { const [rr, cc] = k.split(':').map(Number), c = t.cells[k]; if (rr === r && ((c.v !== undefined && c.v !== '') || c.f)) row[cc - 1] = c.f || c.v; } rows.push(Array.from(row, x => x === undefined ? '' : x)); }
            return say(200, rows.length ? { values: rows } : {});
          }
          if (req.method === 'GET' && !u.searchParams.get('includeGridData')) return say(200, { properties: { title: b.title, timeZone: b.tz, locale: 'en_GB' }, sheets: b.tabs.map(t => ({ properties: { sheetId: t.id, title: t.title, hidden: t.hidden, sheetType: 'GRID', gridProperties: { rowCount: t.rows, columnCount: t.cols, frozenRowCount: t.frozen } } })) });
          if (req.method === 'GET') {
            w.reads++;
            const { t, r0, r1, c1 } = range(b, u.searchParams.get('ranges')), rows = []; let last = 0; for (const k in t.cells) last = Math.max(last, +k.split(':')[0]);
            for (let r = r0; r <= Math.min(r1, last); r++) { const vals = []; for (let c = 1; c <= c1; c++) vals.push(out(t.cells[r + ':' + c] || {})); while (vals.length && !Object.keys(vals[vals.length - 1]).length) vals.pop(); rows.push(vals.length ? { values: vals } : {}); }
            return say(200, { sheets: [{ data: [{ startRow: r0 - 1 || undefined, rowData: rows, rowMetadata: rows.map((_, i) => (t.hiddenRows || []).includes(r0 + i) ? { hiddenByUser: true } : {}) }] }] });
          }
          w.writes++; b.mod = ++w.n; const j = J(); setImmediate(() => b.tabs.forEach(t => { for (const k in t.cells) if (t.cells[k].f && grid.F.ok(t.cells[k].f)) t.cells[k].v = grid.F.value(t.cells[k].f, (r, c) => { const x = t.cells[r + ':' + c]; return x && x.v !== undefined ? x.v : ''; }); }));
          if (m[2] === '/values:batchUpdate') { for (const d of j.data) { const { t, r0, c0 } = range(b, d.range); d.values.forEach((row, i) => row.forEach((v, k) => { const c = at(t, r0 + i, c0 + k); if (j.valueInputOption === 'RAW') { delete c.f; c.v = v; } else typed(c, v); })); } return say(200, {}); }
          if (m[2] === '/values:batchClear') { for (const a of j.ranges) { const { t, r0, c0, r1, c1 } = range(b, a); for (const k in t.cells) { const [r, c] = k.split(':').map(Number); if (r >= r0 && r <= r1 && c >= c0 && c <= c1) { delete t.cells[k].v; delete t.cells[k].f; } } } return say(200, {}); }
          for (const q of j.requests) {
            const [k] = Object.keys(q), x = q[k], tab = id => { const t = b.tabs.find(y => y.id === id); if (!t) throw Object.assign(new Error('No sheet with id: ' + id), { code: 400 }); return t; };
            if (k === 'addSheet') b.tabs.push({ id: x.properties.sheetId, title: x.properties.title, rows: (x.properties.gridProperties || {}).rowCount || 1000, cols: (x.properties.gridProperties || {}).columnCount || 26, frozen: 0, cells: {} });
            else if (k === 'appendDimension') tab(x.sheetId)[x.dimension === 'ROWS' ? 'rows' : 'cols'] += x.length;
            else if (k === 'repeatCell') { const g = x.range, t = tab(g.sheetId); for (let r = g.startRowIndex; r < g.endRowIndex; r++) for (let c = g.startColumnIndex; c < g.endColumnIndex; c++) at(t, r + 1, c + 1).nf = x.cell.userEnteredFormat.numberFormat; }
            else if (k === 'updateSheetProperties') { const t = tab(x.properties.sheetId), g = x.properties.gridProperties || {}; if (g.rowCount) t.rows = g.rowCount; if (g.columnCount) t.cols = g.columnCount; if (x.properties.title) t.title = x.properties.title; }
            else if (k === 'deleteDimension') { const g = x.range, t = tab(g.sheetId), n = g.endIndex - g.startIndex, c2 = {}; for (const k2 in t.cells) { const [r, c] = k2.split(':').map(Number); if (r <= g.startIndex) c2[k2] = t.cells[k2]; else if (r > g.endIndex) c2[(r - n) + ':' + c] = t.cells[k2]; } t.cells = c2; t.rows -= n; }
            else if (k === 'deleteSheet') { tab(x.sheetId); if (b.tabs.length === 1) return say(400, { error: { message: "You can't remove all the sheets in a document." } }); b.tabs = b.tabs.filter(y => y.id !== x.sheetId); }
            else return say(400, { error: { message: 'unknown request ' + k } });
          }
          return say(200, { replies: [] });
        }
        if ((m = /^\/drive\/v3\/files\/([^/]+)\/export$/.exec(P))) return say(200, w.files[m[1]].body);
        if ((m = /^\/drive\/v3\/files\/([^/]+)$/.exec(P))) {
          if (w.books[m[1]]) return say(200, { modifiedTime: 'v' + w.books[m[1]].mod }); const f = w.files[m[1]]; if (!f) return say(404, { error: { message: 'File not found' } });
          if (req.method === 'DELETE') { delete w.files[m[1]]; res.writeHead(204); return res.end(); }
          if (req.method === 'PATCH') { w.writes++; return say(200, f); } return u.searchParams.get('alt') === 'media' ? say(200, f.body) : say(200, f);
        }
        if (P === '/drive/v3/files' && req.method === 'GET') { const q = u.searchParams.get('q') || '', nm = /name (=|contains) '((?:[^'\\]|\\.)*)'/.exec(q), mt = /mimeType = '([^']*)'/.exec(q), name = nm && nm[2].replace(/\\(.)/g, '$1'); return say(200, { files: Object.values(w.files).filter(f => (!nm || (nm[1] === '=' ? f.name === name : f.name.includes(name))) && (!mt || f.mimeType === mt[1])).reverse() }); }
        if (/^\/(upload\/)?drive\/v3\/files$/.test(P)) { w.writes++; const id = 'new' + ++w.n; w.files[id] = { id, name: id, mimeType: 'x', body: buf.toString() }; return say(200, w.files[id]); }
        return say(404, { error: { message: 'not in the stand-in: ' + req.method + ' ' + P } });
      } catch (e) { say(e.code || 500, { error: { message: String(e.message) } }); }
    });
  });
  return new Promise(ok => server.listen(port, '127.0.0.1', () => ok(Object.assign(w, { port: server.address().port, close: () => server.close() }))));
}
module.exports = { start };
