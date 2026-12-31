'use strict';
// Spreadsheets that stay in Google Sheets (OCL's dispatch sheet, the Masterlists, Incoming, 2C MOVEMENTS, the DSBER sheets).
// A tab is read when a script first asks for it and kept in memory. Between requests the server asks Google whether the
// spreadsheet changed and reads the used tabs again, so a script hardly ever waits. What a script writes is noted cell by cell and
// sent to Google before the request answers; no other cell is touched, so the formulas there stay.
// Rows that a formula brings in from another spreadsheet (IMPORTRANGE: OCL's dispatch sheet) do not change the file's time in Drive.
// So asking Google "did it change" is not enough: after a set time (a minute for a spreadsheet with such a formula in a used tab) the
// plain values of the used tabs are asked for, one light request a tab, and when they differ from the last time the tabs are read
// again. As in Apps Script, rows that come in this way do not fire an "On change" trigger.
const crypto = require('crypto');
const G = require('./gas');
const { Sheet, Book } = require('./store');
const grid = require('./grid');
const IMPORTS = /\b(IMPORTRANGE|IMPORTDATA|IMPORTXML|IMPORTHTML|IMPORTFEED|GOOGLEFINANCE)\s*\(/i;      // what they show changes without anyone editing the file

class RemoteSheet extends Sheet {
  need() { if (!this.loaded) this.book.loadSync(this); this.usedAt = Date.now(); return this; }
  lastRow() { this.need(); return super.lastRow(); }
  lastCol() { this.need(); return super.lastCol(); }
  get(r, c) { this.need(); return super.get(r, c); }
  calc() { this.need(); }                       // Google works its formulas out, not this server
  text(r, c, v) { const s = this.shown && this.shown[r - 1]; return s && s[c - 1] !== undefined ? s[c - 1] : super.text(r, c, v); }
  set(r, c, v) {
    this.need(); this.forms.delete(r + ':' + c); if (this.shown && this.shown[r - 1]) this.shown[r - 1][c - 1] = undefined;
    const grew = r > this.maxRows || c > this.maxCols;
    if (grew) this.book.op({ kind: 'grow', sh: this, rows: Math.max(r, this.maxRows), cols: Math.max(c, this.maxCols) });
    super.put(r, c, v); this.book.cell(this, r, c, v);
  }
  addFormat(r1, c1, r2, c2, f) { this.need(); super.addFormat(r1, c1, r2, c2, f); this.book.op({ kind: 'format', sh: this, at: [r1, c1, r2, c2], f }); }
  insertRows(after, n) { this.need(); this.shown = null; super.insertRows(after, n); this.book.op({ kind: 'insert', sh: this, dim: 'ROWS', after, n, end: after >= this.maxRows - n }); }
  insertCols(after, n) { this.need(); this.shown = null; super.insertCols(after, n); this.book.op({ kind: 'insert', sh: this, dim: 'COLUMNS', after, n, end: after >= this.maxCols - n }); }
  deleteRows(r, n) { this.need(); this.shown = null; super.deleteRows(r, n); this.book.op({ kind: 'delete', sh: this, dim: 'ROWS', at: r, n }); }
  deleteCols(c, n) { this.need(); this.shown = null; super.deleteCols(c, n); this.book.op({ kind: 'delete', sh: this, dim: 'COLUMNS', at: c, n }); }
  clearAll(formats) { this.need(); this.shown = null; super.clearAll(formats); this.book.op({ kind: 'clear', sh: this }); }
  freeze(n) { this.frozen = n; this.book.op({ kind: 'props', sh: this, props: { gridProperties: { frozenRowCount: n } }, fields: 'gridProperties.frozenRowCount' }); }
  hide(b) { this.hidden = b; this.book.op({ kind: 'props', sh: this, props: { hidden: b }, fields: 'hidden' }); }
}

class RemoteBook extends Book {
  constructor(remotes, id) { super({ touch() { }, removed: [] }, id, id); this.R = remotes; this.remote = true; this.log = []; this.ver = 0; this.writes = 0; }
  // ---- reading
  takeMeta(j) {
    this.name = (j.properties || {}).title || this.id; this.tz = (j.properties || {}).timeZone || 'Asia/Manila';
    const old = new Map(this.sheets.map(s => [s.id, s]));
    this.sheets = (j.sheets || []).map(x => {
      const p = x.properties, g = p.gridProperties || {}; let s = old.get(p.sheetId);
      if (!s) { s = new RemoteSheet(this, p.title, p.sheetId, g.rowCount, g.columnCount, g.frozenRowCount || 0, !!p.hidden, []); s.loaded = false; }
      s.name = p.title; s.hidden = !!p.hidden; s.meta = p; s.frozen = g.frozenRowCount || 0; if (!s.loaded) { s.maxRows = g.rowCount || 1000; s.maxCols = g.columnCount || 26; }
      return s;
    });
  }
  take(s, o) { s.rows = o.rows; s.fmt = o.fmt; s.forms = o.forms; s.notes = o.notes; s.hiddenRows = o.hiddenRows; s.shown = o.shown; s.maxRows = o.maxRows; s.maxCols = o.maxCols; s.frozen = o.frozen; s.loaded = true; s.seen = undefined; s.imports = false; for (const f of o.forms.values()) if (IMPORTS.test(f)) { s.imports = true; break; } }
  openSync() { this.takeMeta(this.R.google.sync('get', grid.metaUrl(this.R.api.sheets, this.id))); this.checked = Date.now(); this.modified = ''; return this; }
  loadSync(s) {
    if (s.isNew) { s.loaded = true; return; }
    const t0 = Date.now(), rd = grid.reader(s.meta, this.tz, this.R.api.sheets, this.id); let u; while ((u = rd.next())) rd.add(this.R.google.sync('get', u));
    this.take(s, rd.done());
    if (Date.now() - t0 > 1000) console.log(new Date().toISOString(), 'sheet', this.name, 'tab', s.name, 'was read inside a request:', Date.now() - t0, 'ms');
  }
  // ---- writing
  op(o) { this.log.push(o); this.writes++; this.changed = Date.now(); this.R.dirty.add(this); }
  cell(sh, r, c, v) {
    let last = this.log[this.log.length - 1];
    if (!last || last.kind !== 'cells' || last.sh !== sh || last.name !== sh.name) { last = { kind: 'cells', sh, m: new Map(), name: sh.name }; this.log.push(last); }      // name: what the tab is called in Google when these cells are sent
    last.m.set(r + ':' + c, v); this.writes++; this.changed = Date.now(); this.R.dirty.add(this);
  }
  addSheet(name, index) {
    if (this.sheet(name)) throw new Error('A sheet with the name "' + name + '" already exists. Please enter another name.');
    const s = new RemoteSheet(this, name, Math.floor(Math.random() * 2e9), 1000, 26, 0, false, []); s.loaded = true; s.isNew = true; s.meta = { title: name, sheetId: s.id };
    if (index === undefined || index === null || index > this.sheets.length) this.sheets.push(s); else this.sheets.splice(index, 0, s);
    this.op({ kind: 'add', sh: s, name, index }); return s;
  }
  copyIn(S, name) {
    S.calc(); const s = this.addSheet(name); s.maxRows = Math.max(1, S.maxRows); s.maxCols = Math.max(1, S.maxCols);
    this.op({ kind: 'grow', sh: s, rows: s.maxRows, cols: s.maxCols, exact: true });
    for (const f of S.fmt) { s.fmt.push(f.slice()); this.op({ kind: 'format', sh: s, at: f.slice(0, 4), f: f[4] }); }
    s.frozen = Math.min(S.frozen, s.maxRows - 1); if (s.frozen) s.freeze(s.frozen);
    const m = new Map(); this.op({ kind: 'cells', sh: s, m, raw: true, name: s.name });      // the script may name the copy right after: its cells go to the name it has until then
    S.rows.forEach((row, i) => { if (!row) return; s.rows[i] = row.slice(); row.forEach((v, j) => { if (v !== '' && v !== undefined && v !== null) m.set((i + 1) + ':' + (j + 1), S.remote ? v : S.forms.get((i + 1) + ':' + (j + 1)) || v); }); });
    return s;
  }
  rename(sh, name) { if (this.sheet(name) && this.sheet(name) !== sh) throw new Error('A sheet with the name "' + name + '" already exists. Please enter another name.'); sh.need(); sh.name = name; this.op({ kind: 'props', sh, props: { title: name }, fields: 'title' }); }
  removeSheet(sh) { if (this.sheets.length === 1) throw new Error("You can't remove all the sheets in a document."); this.sheets = this.sheets.filter(s => s !== sh); this.op({ kind: 'drop', sh }); }
  setTz(z) { this.tz = z; this.op({ kind: 'tz', z }); }

  /** Sends what the scripts wrote, in the order they wrote it. Cells of a tab go as the text a person would type, so Google reads dates the same way. */
  async send() {
    const base = `${this.R.api.sheets}/v4/spreadsheets/${this.id}`, call = (u, b) => this.R.google.call('post', u, b);
    while (this.log.length) {
      const o = this.log[0], id = o.sh && o.sh.id;
      if (o.kind === 'cells') {
        const rows = new Map(); for (const [k, v] of o.m) { const [r, c] = k.split(':').map(Number); if (!rows.has(r)) rows.set(r, []); rows.get(r).push([c, v]); }
        let data = [], n = 0; const name = grid.q(o.name || o.sh.name);
        const flush = async () => { if (data.length) await call(base + '/values:batchUpdate', { valueInputOption: 'USER_ENTERED', data }); data = []; n = 0; };
        for (const r of [...rows.keys()].sort((a, b) => a - b)) {
          const list = rows.get(r).sort((a, b) => a[0] - b[0]); let i = 0;
          while (i < list.length) { let j = i; while (j + 1 < list.length && list[j + 1][0] === list[j][0] + 1) j++; data.push({ range: `${name}!${G.colName(list[i][0])}${r}:${G.colName(list[j][0])}${r}`, values: [list.slice(i, j + 1).map(x => this.cellOut(x[1], o.raw))] }); n += j - i + 1; i = j + 1; }
          if (n > 20000 || data.length > 2000) await flush();
        }
        await flush();
      } else {
        const g = o.at && o.kind === 'format' ? { sheetId: id, startRowIndex: o.at[0] - 1, startColumnIndex: o.at[1] - 1, ...(o.at[2] ? { endRowIndex: o.at[2] } : {}), ...(o.at[3] ? { endColumnIndex: o.at[3] } : {}) } : null;
        const type = o.f === '@' ? 'TEXT' : o.f && G.isDatePat(o.f) ? 'DATE_TIME' : 'NUMBER';
        const rq = o.kind === 'grow' ? { updateSheetProperties: { properties: { sheetId: id, gridProperties: { rowCount: o.rows, columnCount: o.cols } }, fields: 'gridProperties(rowCount,columnCount)' } }
          : o.kind === 'insert' ? o.end ? { appendDimension: { sheetId: id, dimension: o.dim, length: o.n } } : { insertDimension: { range: { sheetId: id, dimension: o.dim, startIndex: o.after, endIndex: o.after + o.n }, inheritFromBefore: o.after > 0 } }
          : o.kind === 'delete' ? { deleteDimension: { range: { sheetId: id, dimension: o.dim, startIndex: o.at - 1, endIndex: o.at - 1 + o.n } } }
          : o.kind === 'clear' ? { updateCells: { range: { sheetId: id }, fields: 'userEnteredValue' } }
          : o.kind === 'props' ? { updateSheetProperties: { properties: Object.assign({ sheetId: id }, o.props), fields: o.fields } }
          : o.kind === 'add' ? { addSheet: { properties: Object.assign({ sheetId: id, title: o.name }, o.index === undefined || o.index === null ? {} : { index: o.index }) } }
          : o.kind === 'drop' ? { deleteSheet: { sheetId: id } }
          : o.kind === 'tz' ? { updateSpreadsheetProperties: { properties: { timeZone: o.z }, fields: 'timeZone' } }
          : { repeatCell: { range: g, cell: { userEnteredFormat: { numberFormat: /^general$/i.test(o.f) ? { type: 'NUMBER', pattern: '' } : { type, pattern: o.f } } }, fields: 'userEnteredFormat.numberFormat' } };
        await call(base + ':batchUpdate', { requests: [rq] });
        if (o.kind === 'add') o.sh.isNew = false;
      }
      this.log.shift();
    }
  }
  cellOut(v, raw) {
    if (v === null || v === undefined) return '';
    if (v instanceof Date) return G.formatDate(v, this.tz, 'yyyy-MM-dd HH:mm:ss');
    if (typeof v === 'string' && v && (raw ? !grid.F.ok(v) : /^[+@-]/.test(v) && isNaN(Number(v)))) return "'" + v;      // stays text
    if (typeof v === 'string' && !raw && v[0] === '=' && !grid.F.ok(v)) return "'" + v;
    return v;
  }
}

class Remotes {
  constructor(google, cfg) { this.google = google; this.api = cfg.api; this.live = cfg.live; this.books = new Map(); this.dirty = new Set(); this.onChange = () => { }; this.keepMs = (Number(cfg.remoteKeepHours) || 26) * 3600000; const sec = (v, d) => (v === undefined || v === null || isNaN(Number(v)) ? d : Math.max(0, Number(v))) * 1000; this.rereadMs = sec(cfg.sheetsRereadSeconds, 600); this.importMs = sec(cfg.sheetsImportSeconds, 60); this.warmed = false; this.usedSaved = ''; this.lost = {}; this.lostWrites = []; }
  open(id) {
    let b = this.books.get(id); if (b) { b.usedAt = Date.now(); return b; }
    if (!this.google.connected) throw new Error('The spreadsheet ' + id + ' is not on this server and Google is not connected.');
    b = new RemoteBook(this, id); b.openSync(); b.usedAt = Date.now(); this.books.set(id, b); return b;
  }
  create(name) {
    if (!this.live) {      // rehearsal: it exists in memory only
      const b = new RemoteBook(this, 'rehearsal-' + require('crypto').randomUUID()); b.name = name; b.local = true; b.checked = Infinity; this.books.set(b.id, b); b.addSheet('Sheet1'); return b;
    }
    const j = this.google.sync('post', this.api.sheets + '/v4/spreadsheets', { properties: { title: name, timeZone: 'Asia/Manila', locale: 'en_GB' } });
    const b = new RemoteBook(this, j.spreadsheetId); b.takeMeta(j); b.usedAt = Date.now(); this.books.set(b.id, b); return b;
  }
  /** The tabs in use, for the next start: { book: { at, tabs: { sheetId: at } } }. Times go by the hour, so that this changes seldom. */
  used() {
    const hour = t => Math.floor((t || 0) / 3600000) * 3600000, out = {};
    for (const b of this.books.values()) {
      if (b.local) continue;
      const tabs = {}; for (const s of b.sheets) if (s.loaded && !s.isNew) tabs[s.id] = hour(s.usedAt || b.usedAt);
      if (Object.keys(tabs).length) out[b.id] = { at: hour(b.usedAt), tabs };
    }
    for (const id in this.lost) if (!out[id] && Date.now() - (this.lost[id].at || 0) <= this.keepMs) out[id] = this.lost[id];      // Google did not answer at the start: tried again at the next one
    return out;
  }
  async remember(pool) {
    if (!this.warmed) return;                   // not before the start has read the list of the last run
    const v = JSON.stringify(this.used()); if (v === this.usedSaved) return;
    await pool.query("insert into server_state (k, v) values ('remote_used', $1) on conflict (k) do update set v = excluded.v", [v]); this.usedSaved = v;
  }
  /** At the start, in the background: the tabs that were in use before the stop are read again, so that the first request that needs
   *  one does not wait for Google (a script waits with the whole server behind it). `inLine(fn)` runs fn when no script is running. */
  async warm(pool, inLine) {
    const t0 = Date.now(), near = at => Date.now() - (at || 0) <= this.keepMs + 3600000; let saved = {}, books = 0, tabs = 0;
    try { const r = await pool.query("select v from server_state where k = 'remote_used'"); if (r.rows[0]) { this.usedSaved = r.rows[0].v; saved = JSON.parse(r.rows[0].v) || {}; } } catch (e) { saved = {}; }
    if (this.google.connected) await Promise.all(Object.keys(saved).map(async id => {
      const want = saved[id] || {}; if (!near(want.at) || this.books.has(id)) return;
      try {
        const t1 = Date.now(), m = (await this.google.call('get', `${this.api.drive}/drive/v3/files/${id}?supportsAllDrives=true&fields=modifiedTime`)).modifiedTime;
        const meta = await this.google.call('get', grid.metaUrl(this.api.sheets, id)), got = [];
        for (const x of meta.sheets || []) {
          const at = (want.tabs || {})[x.properties.sheetId]; if (!near(at)) continue;
          const rd = grid.reader(x.properties, (meta.properties || {}).timeZone || 'Asia/Manila', this.api.sheets, id); let u; while ((u = rd.next())) rd.add(await this.google.call('get', u));
          got.push([x.properties.sheetId, rd.done(), at]);
        }
        await inLine(() => {
          let b = this.books.get(id);
          if (b) { if (b.writes || b.log.length) return; }      // a request opened it meanwhile and wrote in it: left as it is
          else { b = new RemoteBook(this, id); b.takeMeta(meta); b.checked = Date.now(); b.modified = m; b.readAt = t1; b.usedAt = Math.min(Date.now(), (want.at || 0) + 3600000); this.books.set(id, b); }
          for (const [sid, o, at] of got) { const s = b.sheets.find(y => y.id === sid); if (s && !s.loaded) { b.take(s, o); s.usedAt = Math.min(Date.now(), at + 3600000); tabs++; } }
          books++;
        });
      } catch (e) { this.lost[id] = want; console.error(new Date().toISOString(), 'sheet', id, 'was not read at the start:', String(e.message || e)); }
    }));
    this.warmed = true;
    return { books, tabs, ms: Date.now() - t0 };
  }
  /** After each request. In a rehearsal the writes stay in this server's memory and are forgotten at the next reading. */
  async flush() {
    for (const b of [...this.dirty]) {
      if (!this.live) { b.log = []; this.dirty.delete(b); continue; }
      if (b.again > Date.now()) continue;
      try { await b.send(); this.dirty.delete(b); b.modified = ''; b.again = 0; if (b.unsent) { b.unsent = false; b.error = ''; } }
      catch (e) { this.unsent(b, e); }
    }
  }
  /** Google did not take what the scripts wrote in one spreadsheet. That never fails the request (its own data is saved by then) and never
   *  holds up the other spreadsheets. A fault of Google or the network is tried again from a minute later. A refusal (a wrong request, a tab
   *  or a spreadsheet that is gone, no right to edit) would be refused for ever: those changes are given up, and the spreadsheet is read
   *  from Google again at its next use, so the scripts see what is really there. Both are said in the log, in `2c status` and to the owner. */
  unsent(b, e) {
    const code = Number(e && e.code) || 0, final = code >= 400 && code < 500 && ![401, 408, 429].includes(code), why = String((e && e.message) || e).slice(0, 200);
    if (!final) { b.again = Date.now() + 60000; b.unsent = true; b.error = 'not written yet: ' + why; console.error(new Date().toISOString(), 'sheet', b.name, 'could not be written, tried again in a minute:', why); return; }
    const n = b.log.reduce((k, o) => k + (o.kind === 'cells' ? o.m.size : 1), 0);
    console.error(new Date().toISOString(), 'sheet', b.name, 'REFUSED what was written:', why, '-', n, 'changes given up, it is read again at its next use');
    this.lostWrites.push({ at: Date.now(), name: b.name, id: b.id, changes: n, why }); if (this.lostWrites.length > 20) this.lostWrites.shift();
    b.log = []; this.dirty.delete(b); this.books.delete(b.id);
  }
  /** After how long the cells of a spreadsheet are asked for again although Google says that nobody changed it; 0 = never. */
  rereadAfter(b) { return b.sheets.some(s => s.loaded && s.imports) && this.importMs ? this.importMs : this.rereadMs; }
  /** Between requests: which spreadsheets changed, and their used tabs again. `inLine(fn)` runs fn when no script is running. */
  async poll(inLine) {
    if (!this.google.connected) return;
    for (const b of [...this.books.values()]) {
      if (b.local) continue;
      if (Date.now() - b.usedAt > this.keepMs) { if (!b.log.length) this.books.delete(b.id); continue; }
      try {
        const w = b.writes, t0 = Date.now(), m = (await this.google.call('get', `${this.api.drive}/drive/v3/files/${b.id}?supportsAllDrives=true&fields=modifiedTime`)).modifiedTime;
        const same = m === b.modified, every = this.rereadAfter(b), seen = new Map();
        if (same) {      // nobody edited it, yet a formula may have brought in new rows: the plain values of each used tab tell
          if (!every || t0 - (b.readAt || 0) < every) continue;
          let differs = false;
          for (const s of b.sheets) {
            if (!s.loaded || s.isNew || Date.now() - (s.usedAt || 0) > this.keepMs) continue;
            const j = await this.google.call('get', grid.valuesUrl(this.api.sheets, b.id, s.name)), h = crypto.createHash('sha1').update(JSON.stringify(j.values || [])).digest('base64');
            seen.set(s, h); if (h !== s.seen) differs = true;
          }
          if (!differs) { b.readAt = t0; if (!b.unsent) b.error = ''; continue; }
        }
        const first = !b.modified, meta = await this.google.call('get', grid.metaUrl(this.api.sheets, b.id)), got = [];
        for (const x of meta.sheets || []) {
          const s = b.sheets.find(y => y.id === x.properties.sheetId); if (!s || !s.loaded || Date.now() - (s.usedAt || 0) > this.keepMs) { if (s) got.push([s, null]); continue; }
          const rd = grid.reader(x.properties, meta.properties.timeZone, this.api.sheets, b.id); let u; while ((u = rd.next())) rd.add(await this.google.call('get', u));
          got.push([s, rd.done()]);
        }
        await inLine(() => { if (b.writes !== w || b.log.length) return; b.takeMeta(meta); got.forEach(([s, o]) => { if (o) { b.take(s, o); s.seen = seen.get(s); } else s.loaded = false; }); b.modified = m; b.readAt = t0; if (!first && !same) this.onChange(b.id); });
        if (!b.unsent) b.error = '';
      } catch (e) { b.error = String(e.message || e); console.error(new Date().toISOString(), 'sheet', b.name, 'could not be read again:', b.error); }
    }
  }
}
module.exports = { Remotes };
