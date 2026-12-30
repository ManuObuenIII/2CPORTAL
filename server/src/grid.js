'use strict';
// Reads tabs through the Google Sheets API into the shape the store keeps: values, formulas, number formats, notes, hidden rows.
const G = require('./gas');
const F = require('./formula');
const FIELDS = 'sheets.data(startRow,rowMetadata.hiddenByUser,rowData.values(effectiveValue,formattedValue,userEnteredValue.formulaValue,note,effectiveFormat.numberFormat,userEnteredFormat.numberFormat))';
const q = name => "'" + name.replace(/'/g, "''") + "'";
const NUMLIKE = /^[-+]?[\d,]*\.?\d*(E[-+]?\d+)?%?$/;
const DEF = { DATE: 'dd/mm/yyyy', DATE_TIME: 'dd/mm/yyyy hh:mm:ss', TIME: 'hh:mm:ss', TEXT: '@' };
/** A spreadsheet date number is a wall-clock time in the spreadsheet's own time zone. */
const serialDate = (n, tz) => G.wallTo(new Date(Math.round((n - 25569) * 86400000) - 8 * 3600000), tz);
const dateSerial = (d, tz) => (d.getTime() + G.zoned(d, tz).off * 60000) / 86400000 + 25569;

function value(c, tz) {
  const ev = c && c.effectiveValue; if (!ev) return '';
  if ('stringValue' in ev) return ev.stringValue;
  if ('boolValue' in ev) return ev.boolValue;
  if ('errorValue' in ev) return c.formattedValue || '#ERROR!';
  const n = ev.numberValue, f = String(c.formattedValue || '').trim(), nf = (c.effectiveFormat && c.effectiveFormat.numberFormat) || {}, t = nf.type || '';
  if (t === 'DATE' || t === 'DATE_TIME' || t === 'TIME' || (t === 'NUMBER' || !t ? f && !NUMLIKE.test(f.replace(/ /g, '')) && nf.pattern && G.isDatePat(nf.pattern) : false)) return serialDate(n, tz);
  return n;
}
const pattern = c => { const nf = (c && (c.userEnteredFormat || c.effectiveFormat) || {}).numberFormat; return nf ? nf.pattern || DEF[nf.type] || '' : ''; };

/** The requests for one tab; read them in order and hand each answer to add().
 *  A tab can have a grid far longer than what is filled (OCL's dispatch sheet: 101,004 rows, 26 columns, 44 requests and 47 seconds).
 *  So after the first block without anything filled, one light request asks where the filled rows below end, and the reading stops there. */
function reader(p, tz, api, ss) {
  const g = p.gridProperties || {}, cols = g.columnCount || 26, max = g.rowCount || 1000, step = Math.max(200, Math.floor(60000 / cols));
  const out = { title: p.title, id: p.sheetId, maxRows: max, maxCols: cols, frozen: g.frozenRowCount || 0, hidden: !!p.hidden, rows: [], forms: new Map(), notes: new Map(), hiddenRows: new Set(), shown: [] };
  const runs = [], open = [];   // number formats as column runs
  let r0 = 1, last = max, ends = 0;      // ends: 1 = the next request asks where the filled rows end, 2 = it was asked
  return {
    out, next() {
      if (r0 > last) return null;
      if (ends === 1) { this.asks = true; return `${api}/v4/spreadsheets/${ss}/values/${encodeURIComponent(`${q(p.title)}!A${r0}:${G.colName(cols)}${max}`)}?valueRenderOption=FORMULA&fields=values`; }
      this.asks = false; const r1 = Math.min(last, r0 + step - 1), u = `${api}/v4/spreadsheets/${ss}?includeGridData=true&ranges=${encodeURIComponent(`${q(p.title)}!A${r0}:${G.colName(cols)}${r1}`)}&fields=${encodeURIComponent(FIELDS)}`; this.from = r0; r0 = r1 + 1; return u;
    },
    add(j) {
      if (this.asks) { last = Math.min(max, r0 - 1 + (j.values || []).length); ends = 2; return; }      // Google leaves the empty rows at the end out of its answer
      let filled = 0;
      const blk = (((j.sheets || [])[0] || {}).data || [])[0] || {}, start = blk.startRow === undefined ? this.from - 1 : blk.startRow, rd = blk.rowData || [];
      (blk.rowMetadata || []).forEach((m, i) => { if (m.hiddenByUser) out.hiddenRows.add(start + i + 1); });
      rd.forEach((row, i) => {
        const r = start + i + 1, cells = row.values || [], vals = cells.map(c => value(c, tz));
        cells.forEach((c, k) => {
          const f = c.userEnteredValue && c.userEnteredValue.formulaValue; if (f) { out.forms.set(r + ':' + (k + 1), f); filled++; }
          if (c.note) { out.notes.set(r + ':' + (k + 1), c.note); filled++; }
          const pat = pattern(c), o = open[k];
          if (o && o[4] === pat && o[2] === r - 1) o[2] = r; else { open[k] = pat ? [r, k + 1, r, k + 1, pat] : null; if (pat) runs.push(open[k]); }
        });
        for (let k = cells.length; k < open.length; k++) open[k] = null;
        while (vals.length && vals[vals.length - 1] === '') vals.pop();
        if (vals.length) { filled++; out.rows[r - 1] = vals; out.shown[r - 1] = cells.map(c => c.formattedValue === undefined ? '' : c.formattedValue); }
      });
      if (!filled && !ends && r0 <= last) ends = 1;
    },
    done() {
      // a format that runs to the end of what is filled goes on below it, as on a tab whose whole column is formatted
      const last = runs.reduce((m, f) => Math.max(m, f[2]), 0);
      out.fmt = runs.map(f => f[2] === last && f[2] - f[0] >= 1 ? [f[0], f[1], null, f[3], f[4]] : f);
      return out;
    },
  };
}
const metaUrl = (api, ss) => `${api}/v4/spreadsheets/${ss}?fields=properties(title,timeZone,locale),sheets.properties`;
/** The plain values of a whole tab, in one light request: enough to tell whether anything in it changed. */
const valuesUrl = (api, ss, title) => `${api}/v4/spreadsheets/${ss}/values/${encodeURIComponent(q(title))}?valueRenderOption=UNFORMATTED_VALUE&fields=values`;
module.exports = { reader, metaUrl, valuesUrl, q, serialDate, dateSerial, F };
