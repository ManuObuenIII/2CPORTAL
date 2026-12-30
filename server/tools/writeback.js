'use strict';
// node tools/writeback.js [--dry]   Copies the server's spreadsheets back into the Google Sheets they came from, so that the old apps
// can be turned on again with today's data. Every night once the server is live (2c-writeback timer, WRITEBACK=1), or by hand.
// Only tabs that changed since the last copy back are written. Text stays text, dates get a date format, formulas stay formulas.
const crypto = require('crypto');
const { cfg, pool, ask, state, need, run, sleep } = require('./lib');
const G = require('../src/gas'), grid = require('../src/grid');
const { Store } = require('../src/store');
const PACE = Number(process.env.PACE_MS || 1100);

run('The copy back to Google Sheets', async () => {
  need(); const dry = process.argv.includes('--dry'), t0 = Date.now(), st = new Store(pool);
  if (!(await state.get('LIVE_SINCE')) && !dry) throw new Error('This server is not live: the Google Sheets are still the real ones and are left alone.');
  await st.load(); let done = 0, same = 0;
  const post = async (u, b) => { if (dry) return {}; await sleep(PACE); return ask('post', u, b); };
  for (const b of st.books.values()) {
    const base = `${cfg.api.sheets}/v4/spreadsheets/${b.id}`, meta = await ask('get', grid.metaUrl(cfg.api.sheets, b.id)), there = new Map(meta.sheets.map(s => [s.properties.title, s.properties])), tz = meta.properties.timeZone || b.tz;
    for (const s of b.sheets) {
      s.calc(); const last = s.lastRow(), width = Math.max(1, s.lastCol(), ...[...s.forms.keys()].map(k => Number(k.split(':')[1])));
      const key = `WB_${b.id}_${s.id}`, hash = crypto.createHash('md5').update(JSON.stringify([s.name, s.rows, [...s.forms], s.fmt])).digest('hex');
      let p = there.get(s.name); if (p && (await state.get(key)) === hash) { same++; continue; }
      const setup = [];
      if (!p) { p = { sheetId: s.id, gridProperties: { rowCount: Math.max(last + 1, 2), columnCount: width } }; setup.push({ addSheet: { properties: { sheetId: s.id, title: s.name, gridProperties: p.gridProperties } } }); }
      const g = p.gridProperties, R = Math.max(g.rowCount, last + 1), C = Math.max(g.columnCount, width);
      if (R > g.rowCount) setup.push({ appendDimension: { sheetId: p.sheetId, dimension: 'ROWS', length: R - g.rowCount } });
      if (C > g.columnCount) setup.push({ appendDimension: { sheetId: p.sheetId, dimension: 'COLUMNS', length: C - g.columnCount } });
      if (setup.length) await post(base + ':batchUpdate', { requests: setup });
      const step = Math.max(100, Math.floor(100000 / width)), name = grid.q(s.name), looks = [];
      for (let r0 = 1; r0 <= last; r0 += step) {
        const values = [];
        for (let r = r0; r <= Math.min(last, r0 + step - 1); r++) values.push(Array.from({ length: width }, (_, c) => { const v = s.get(r, c + 1); return v instanceof Date ? grid.dateSerial(v, tz) : v; }));
        await post(base + '/values:batchUpdate', { valueInputOption: 'RAW', data: [{ range: `${name}!A${r0}:${G.colName(width)}${r0 + values.length - 1}`, values }] });
      }
      // a date is only a number to Google until its cell has a date format: runs of date cells get the one the server shows
      for (let c = 1; c <= width; c++) for (let r = 1, from = 0, pat = ''; r <= last + 1; r++) {
        const v = r <= last ? s.get(r, c) : '', f = v instanceof Date ? (G.isDatePat(s.format(r, c) || '') ? s.format(r, c) : G.DEFAULT_DATE) : typeof v === 'number' ? s.format(r, c) || 'General' : '';
        if (from && f !== pat) { looks.push([from, r - 1, c, pat]); from = 0; } if (!from && f) { from = r; pat = f; }
      }
      const rq = looks.filter(l => l[3] !== '@').map(([a, z, c, pat]) => ({ repeatCell: { range: { sheetId: p.sheetId, startRowIndex: a - 1, endRowIndex: z, startColumnIndex: c - 1, endColumnIndex: c }, cell: { userEnteredFormat: { numberFormat: pat === 'General' ? { type: 'NUMBER', pattern: '' } : { type: G.isDatePat(pat) ? 'DATE_TIME' : 'NUMBER', pattern: pat } } }, fields: 'userEnteredFormat.numberFormat' } }));
      for (let i = 0; i < rq.length; i += 2000) await post(base + ':batchUpdate', { requests: rq.slice(i, i + 2000) });
      if (s.forms.size) await post(base + '/values:batchUpdate', { valueInputOption: 'USER_ENTERED', data: [...s.forms].map(([k, f]) => { const [r, c] = k.split(':').map(Number), a = G.colName(c) + r; return { range: `${name}!${a}`, values: [[f]] }; }) });
      const wipe = []; if (R > last) wipe.push(`${name}!A${last + 1}:${G.colName(C)}${R}`); if (C > width && last) wipe.push(`${name}!${G.colName(width + 1)}1:${G.colName(C)}${last}`);
      if (wipe.length) await post(base + '/values:batchClear', { ranges: wipe });
      if (!dry) await state.set(key, hash); done++; console.log(b.name, '/', s.name, last, 'rows');
    }
  }
  if (!dry) await state.set('WRITEBACK_AT', new Date().toISOString());
  console.log(`COPY BACK DONE: ${done} tabs written, ${same} unchanged, ${Math.round((Date.now() - t0) / 1000)} s`);
});
