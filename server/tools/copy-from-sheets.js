'use strict';
// Copies the spreadsheets that will live on this server (DATABASE 2C, the MyMekaniko database, the calculator's two) from Google, and
// the settings of the five projects from the private files that exportSettings (google/ServerMove.gs) made. Google is only read.
//   node tools/copy-from-sheets.js            copy (run with the server stopped; each run replaces the copy on the server)
//   node tools/copy-from-sheets.js --check    change nothing; compare every cell as Google shows it with the server's own
const { cfg, pool, ask, state, need, run, hosted } = require('./lib');
const { Store, Sheet, Book } = require('../src/store');
const grid = require('../src/grid');
const SKIP = /^(MOVED_TO|MOVED_KEY)$/;

async function readBook(id) {
  const meta = await ask('get', grid.metaUrl(cfg.api.sheets, id)), tz = meta.properties.timeZone || 'Asia/Manila', tabs = [];
  for (const s of meta.sheets) {
    if (s.properties.sheetType && s.properties.sheetType !== 'GRID') { console.log('  left out (not a table):', s.properties.title); continue; }
    const rd = grid.reader(s.properties, tz, cfg.api.sheets, id); let u; while ((u = rd.next())) rd.add(await ask('get', u));
    tabs.push(rd.done());
  }
  return { id, name: meta.properties.title, tz, tabs };
}
function toStore(st, b) {
  const book = new Book(st, b.id, b.name, b.tz); st.books.set(b.id, book); const odd = [];
  for (const t of b.tabs) {
    const s = new Sheet(book, t.title, t.id, t.maxRows, t.maxCols, t.frozen, t.hidden, t.fmt); s.rows = t.rows; s.notes = t.notes; s.full = true; s.metaDirty = true;
    for (const [k, f] of t.forms) { if (grid.F.ok(f)) s.forms.set(k, f); else odd.push(t.title + '!' + k + ' ' + f.slice(0, 40)); }
    s.stale = true; book.sheets.push(s); st.touch(s);
  }
  return odd;
}
async function settings() {
  const q = `name contains '2C SERVER SETTINGS ' and mimeType = 'application/json' and trashed = false and 'me' in owners`, used = [];
  const files = (await ask('get', `${cfg.api.drive}/drive/v3/files?q=${encodeURIComponent(q)}&orderBy=${encodeURIComponent('createdTime desc')}&fields=files(id,name,createdTime)&pageSize=100`)).files || [], out = new Map();
  for (const f of files) {
    const j = await ask('get', `${cfg.api.drive}/drive/v3/files/${f.id}?alt=media`), a = Object.values(cfg.apps).find(x => x.project === j.project || x.key === j.app); if (!a) continue;
    used.push(f); if (!out.has(a.key)) out.set(a.key, { props: j.props || {}, triggers: j.triggers || [], made: f.createdTime });
  }
  return { out, used };
}

run(process.argv.includes('--check') ? 'The check' : 'The copy', async () => {
  need(); const check = process.argv.includes('--check'), st = new Store(pool); await st.init();
  const live = await state.get('LIVE_SINCE');
  if (live && !check) throw new Error(`This server went live on ${live}. A copy from Google would erase the work since then.`);
  if (!check) {
    const { out, used } = await settings();
    for (const [key, s] of out) {
      const c = await pool.connect();
      try {
        await c.query('begin'); await c.query('delete from app_props where app=$1', [key]);
        for (const [k, v] of Object.entries(s.props)) if (!SKIP.test(k)) await c.query('insert into app_props (app,k,v) values ($1,$2,$3)', [key, k, String(v)]);
        await c.query('delete from app_triggers where app=$1', [key]); await c.query("insert into server_state (k,v) values ($1,$2) on conflict (k) do update set v=excluded.v", ['TIMERS_' + key, JSON.stringify(s.triggers)]);
        await c.query('commit');
      } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); }
      console.log('settings of', cfg.apps[key].title + ':', Object.keys(s.props).length, '(exported', s.made + ')');
    }
    // these files hold keys: once they are in the database they go, for good
    for (const f of used) await ask('delete', `${cfg.api.drive}/drive/v3/files/${f.id}`);
    for (const a of Object.values(cfg.apps)) if (!(await pool.query('select 1 from app_props where app=$1 limit 1', [a.key])).rows.length) console.log('NOTE: no settings of', a.title, 'on the server yet');
  }
  let bad = 0; if (check) await st.load();
  for (const id of await hosted()) {
    const t0 = Date.now(), b = await readBook(id), rows = b.tabs.reduce((n, t) => n + t.rows.filter(Boolean).length, 0);
    if (!check) {
      const odd = toStore(st, b); await pool.query('delete from ss_rows where ss=$1', [id]); await pool.query('delete from ss_sheets where ss=$1', [id]); await st.flush();
      console.log(`${b.name}: ${b.tabs.length} tabs, ${rows} rows copied in ${Math.round((Date.now() - t0) / 1000)} s`); if (odd.length) console.log('  formulas kept as their last value only:', odd.join(' | ')); continue;
    }
    const here = st.book(id); if (!here) { console.log(b.name + ': NOT on this server'); bad++; continue; }
    let cells = 0; const diff = [];
    for (const t of b.tabs) {
      const s = here.sheet(t.title); if (!s) { diff.push(t.title + ': tab missing'); continue; }
      s.calc();
      for (let r = 1; r <= Math.max(t.rows.length, s.lastRow()); r++) {
        const g = t.shown[r - 1] || [], w = Math.max(g.length, (s.rows[r - 1] || []).length);
        for (let c = 1; c <= w; c++) { const x = String(g[c - 1] === undefined ? '' : g[c - 1]).trim(), y = String(s.text(r, c, s.get(r, c))).trim(); if (x || y) { cells++; if (x !== y) diff.push(`${t.title}!R${r}C${c}: Google "${x.slice(0, 40)}", server "${y.slice(0, 40)}"`); } }
      }
    }
    for (const s of here.sheets) if (!b.tabs.some(t => t.title === s.name)) diff.push(s.name + ': only on the server');
    bad += diff.length; console.log(`${b.name}: ${b.tabs.length} tabs, ${rows} rows, ${cells} cells compared, ${diff.length} different`); diff.slice(0, 25).forEach(d => console.log('  ' + d)); if (diff.length > 25) { const by = {}; for (const d of diff) { const k = d.split(/!R\d+C\d+: |: /)[0]; by[k] = (by[k] || 0) + 1; } console.log('  … by tab: ' + Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => k + ' ' + n).join(', ')); }
  }
  console.log(check ? (bad ? 'CHECK: ' + bad + ' differences (work done in the Sheets since the copy also shows here)' : 'CHECK: everything is the same') : 'COPY DONE');
  if (!check) await state.set('COPIED_AT', new Date().toISOString());
});
