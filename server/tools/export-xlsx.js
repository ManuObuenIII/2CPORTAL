'use strict';
// node tools/export-xlsx.js <spreadsheet id> <out.xlsx>   One spreadsheet of the server, all tabs, as an Excel file
const ExcelJS = require('exceljs');
const { pool, run } = require('./lib');
const { Store } = require('../src/store');
const G = require('../src/gas');
run('The Excel file', async () => {
  const [id, out] = process.argv.slice(2), st = new Store(pool); await st.load(); const b = st.book(id); if (!b) throw new Error('not on this server: ' + id);
  const wb = new ExcelJS.stream.xlsx.WorkbookWriter({ filename: out, useStyles: true }), used = new Set();
  for (const s of b.sheets) {
    s.calc(); let n = s.name.replace(/[*?:\\/[\]]/g, ' ').slice(0, 31), i = 2; while (used.has(n.toLowerCase())) n = s.name.slice(0, 28) + ' ' + i++; used.add(n.toLowerCase());
    const ws = wb.addWorksheet(n);
    for (let r = 1; r <= s.lastRow(); r++) {
      const row = ws.getRow(r);
      (s.rows[r - 1] || []).forEach((v, c) => {
        if (v === '' || v === null || v === undefined) return; const cell = row.getCell(c + 1), f = s.forms.get(r + ':' + (c + 1)), pat = s.format(r, c + 1);
        if (v instanceof Date) { cell.value = new Date(v.getTime() + G.zoned(v, b.tz).off * 60000); cell.numFmt = pat && G.isDatePat(pat) ? pat : G.DEFAULT_DATE; return; }   // Excel knows no time zone
        cell.value = f ? { formula: f.slice(1), result: v } : v; if (pat && pat !== '@' && typeof v === 'number') cell.numFmt = pat;
      });
      row.commit();
    }
    ws.commit();
  }
  await wb.commit();
});
