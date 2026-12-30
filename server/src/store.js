'use strict';
// In-memory spreadsheets, saved to Postgres. Every sheet is kept whole in memory (the app's data is small:
// ~35k trip rows), so reads cost microseconds. Each changed row is written to Postgres before the request answers.
const { toJson, fromJson } = require('./values');
const F = require('./formula');
const G = require('./gas');

class Sheet {
  constructor(book, name, id, maxRows, maxCols, frozen, hidden, fmt) {
    this.book = book; this.name = name; this.id = id;
    this.rows = [];                    // rows[r-1] = array of values (Date / number / string / boolean / '')
    this.maxRows = maxRows || 1000; this.maxCols = maxCols || 26;
    this.frozen = frozen || 0; this.hidden = !!hidden;
    this.fmt = fmt || [];              // number format rules [r1, c1, r2|null, c2|null, pattern], later wins
    this.dirty = new Set(); this.full = false; this.metaDirty = false;
    this.forms = new Map(); this.stale = false;   // "r:c" -> formula text; its last value is in rows
    this.notes = new Map(); this.hiddenRows = null;
  }
  /** Works the formulas out again after a change. Two or three rounds are enough for the chains there are; ten is the limit. */
  calc() {
    if (!this.stale) return; this.stale = false;
    for (let n = 0; n < 10; n++) {
      let moved = false;
      for (const [k, f] of this.forms) {
        const [r, c] = k.split(':').map(Number), now = this.get(r, c), v = F.value(f, (a, b) => this.get(a, b));
        if (v !== now && !(v instanceof Date && now instanceof Date && v.getTime() === now.getTime())) { this.put(r, c, v); moved = true; }
      }
      if (!moved) break;
    }
  }
  /** What a script writes: a formula this server knows is kept as one, anything else is a value. */
  set(r, c, v) {
    const k = r + ':' + c;
    if (F.ok(v)) { this.forms.set(k, v); this.stale = true; this.dirty.add(r); this.book.store.touch(this); return; }
    if (this.forms.size) { this.forms.delete(k); this.stale = true; }
    this.put(r, c, v);
  }
  moveForms(moveRow, moveCol) {
    if (!this.forms.size) return;
    const out = new Map();
    for (const [k, f] of this.forms) { const [r, c] = k.split(':').map(Number), nr = moveRow ? moveRow(r) : r, nc = moveCol ? moveCol(c) : c; if (nr && nc) out.set(nr + ':' + nc, F.shift(f, moveRow, moveCol)); }
    this.forms = out; this.stale = true;
  }
  lastRow() {
    for (let i = this.rows.length - 1; i >= 0; i--) { const r = this.rows[i]; if (r && r.some(v => v !== '' && v !== null && v !== undefined)) return i + 1; }
    return 0;
  }
  lastCol() {
    let m = 0;
    for (const r of this.rows) if (r) for (let j = r.length - 1; j >= m; j--) if (r[j] !== '' && r[j] !== null && r[j] !== undefined) { m = j + 1; break; }
    return m;
  }
  get(r, c) { const row = this.rows[r - 1]; if (!row) return ''; const v = row[c - 1]; return v === undefined || v === null ? '' : v; }
  put(r, c, v) {
    let row = this.rows[r - 1];
    if (!row) { if (v === '') return; row = this.rows[r - 1] = []; }
    while (row.length < c - 1) row.push('');
    row[c - 1] = v;
    if (r > this.maxRows) { this.maxRows = r; this.metaDirty = true; }
    if (c > this.maxCols) { this.maxCols = c; this.metaDirty = true; }
    this.dirty.add(r); this.book.store.touch(this);
  }
  format(r, c) {
    if (this.fxOf !== this.fmt || this.fxLen !== this.fmt.length) {      // the rules by column, newest first
      this.fxOf = this.fmt; this.fxLen = this.fmt.length; this.fx = []; this.fxWide = [];
      for (let i = this.fmt.length - 1; i >= 0; i--) { const f = this.fmt[i]; if (f[3] === null || f[3] - f[1] > 60) this.fxWide.push([i, f]); else for (let k = f[1]; k <= f[3]; k++) (this.fx[k] = this.fx[k] || []).push([i, f]); }
    }
    let best = -1, out = '';
    for (const [i, f] of this.fx[c] || []) if (r >= f[0] && (f[2] === null || r <= f[2])) { best = i; out = f[4]; break; }
    for (const [i, f] of this.fxWide) if (i > best && r >= f[0] && c >= f[1] && (f[2] === null || r <= f[2]) && (f[3] === null || c <= f[3])) { out = f[4]; break; }
    return out;
  }
  text(r, c, v) { return G.display(v, this.format(r, c), this.book.tz); }
  freeze(n) { this.frozen = n; this.metaDirty = true; this.book.store.touch(this); }
  hide(b) { this.hidden = b; this.metaDirty = true; this.book.store.touch(this); }
  addFormat(r1, c1, r2, c2, f) {
    // drop rules fully covered by the new one, so the list stays short
    this.fmt = this.fmt.filter(([a, b, cc, dd]) => !(a >= r1 && b >= c1 && (r2 === null || (cc !== null && cc <= r2)) && (c2 === null || (dd !== null && dd <= c2))));
    this.fmt.push([r1, c1, r2, c2, f]);
    if (this.fmt.length > 3000) this.fmt = this.fmt.slice(-3000);
    this.metaDirty = true; this.book.store.touch(this);
  }
  insertRows(after, n) {   // rows after `after` move down by n
    const add = new Array(n).fill(undefined);
    if (this.rows.length > after) this.rows.splice(after, 0, ...add);
    this.moveForms(x => x > after ? x + n : x); this.fmt = moveFmt(this.fmt, x => x > after ? x + n : x, null);
    this.maxRows += n; this.full = true; this.metaDirty = true; this.book.store.touch(this);
  }
  deleteRows(r, n) {
    this.rows.splice(r - 1, n);
    this.moveForms(x => x < r ? x : x >= r + n ? x - n : 0);
    this.fmt = this.fmt.map(f => { const a = f[0] < r ? f[0] : Math.max(r, f[0] - n), b = f[2] === null ? null : f[2] < r ? f[2] : f[2] >= r + n ? f[2] - n : r - 1; return [a, f[1], b, f[3], f[4]]; }).filter(f => f[2] === null || f[2] >= f[0]);
    this.maxRows = Math.max(1, this.maxRows - n); this.full = true; this.metaDirty = true; this.book.store.touch(this);
  }
  insertCols(after, n) {
    for (const row of this.rows) if (row && row.length > after) row.splice(after, 0, ...new Array(n).fill(''));
    this.moveForms(null, x => x > after ? x + n : x); this.fmt = moveFmt(this.fmt, null, x => x > after ? x + n : x);
    this.maxCols += n; this.full = true; this.metaDirty = true; this.book.store.touch(this);
  }
  deleteCols(c, n) {
    for (const row of this.rows) if (row) row.splice(c - 1, n);
    this.moveForms(null, x => x < c ? x : x >= c + n ? x - n : 0);
    this.fmt = this.fmt.map(f => { const a = f[1] < c ? f[1] : Math.max(c, f[1] - n), b = f[3] === null ? null : f[3] < c ? f[3] : f[3] >= c + n ? f[3] - n : c - 1; return [f[0], a, f[2], b, f[4]]; }).filter(f => f[3] === null || f[3] >= f[1]);
    this.maxCols = Math.max(1, this.maxCols - n); this.full = true; this.metaDirty = true; this.book.store.touch(this);
  }
  clearAll(formats) { this.rows = []; this.forms.clear(); if (formats) { this.fmt = []; this.metaDirty = true; } this.full = true; this.book.store.touch(this); }
}

const moveFmt = (list, mr, mc) => list.map(f => [mr ? mr(f[0]) : f[0], mc ? mc(f[1]) : f[1], mr && f[2] !== null ? mr(f[2]) : f[2], mc && f[3] !== null ? mc(f[3]) : f[3], f[4]]);

class Book {
  constructor(store, id, name, tz) { this.store = store; this.id = id; this.name = name; this.sheets = []; this.tz = tz || 'Asia/Manila'; this.changed = 0; }
  sheet(name) { return this.sheets.find(s => s.name === name) || null; }
  addSheet(name, index) {
    if (this.sheet(name)) throw new Error('A sheet with the name "' + name + '" already exists. Please enter another name.');
    const id = Math.floor(Math.random() * 2e9);
    const sh = new Sheet(this, name, id, 1000, 26, 0, false, []);
    sh.full = true; sh.metaDirty = true;
    if (index === undefined || index === null || index > this.sheets.length) this.sheets.push(sh); else this.sheets.splice(index, 0, sh);
    this.store.touch(sh);
    return sh;
  }
  setTz(z) { this.tz = z; this.sheets.forEach(s => { s.metaDirty = true; this.store.touch(s); }); }
  /** A copy of a tab of any spreadsheet of this server (sheet.copyTo). */
  copyIn(S, name) {
    S.calc(); const sh = this.addSheet(name);
    sh.rows = S.rows.map(r => r && r.slice()); sh.fmt = S.fmt.map(f => f.slice()); sh.forms = new Map(S.forms); sh.maxRows = S.maxRows; sh.maxCols = S.maxCols; sh.frozen = S.frozen;
    sh.full = true; return sh;
  }
  /** A new name for a tab. The rows are written again under it. */
  rename(sh, name) {
    if (name === sh.name) return;
    if (this.sheet(name)) throw new Error('A sheet with the name "' + name + '" already exists. Please enter another name.');
    this.store.removed.push([this.id, sh.name]); sh.name = name; sh.full = true; sh.metaDirty = true; this.store.touch(sh);
  }
  removeSheet(sh) { if (this.sheets.length === 1) throw new Error("You can't remove all the sheets in a document."); this.sheets = this.sheets.filter(s => s !== sh); this.store.removed.push([this.id, sh.name]); this.store.touch(sh); }
}

class Store {
  constructor(pool) { this.pool = pool; this.books = new Map(); this.touched = new Set(); this.removed = []; }
  touch(sh) { this.touched.add(sh); sh.book.changed = Date.now(); }
  book(id) { return this.books.get(id) || null; }

  async init() {
    await this.pool.query(`
      create table if not exists ss_sheets (ss text not null, name text not null, idx int not null default 0, sheet_id bigint,
        max_rows int, max_cols int, frozen int default 0, hidden boolean default false, fmt jsonb default '[]', book_name text, tz text,
        primary key (ss, name));
      create table if not exists ss_rows (ss text not null, name text not null, r int not null, v jsonb not null,
        primary key (ss, name, r));
      create table if not exists app_props (app text not null, k text not null, v text not null, primary key (app, k));
      create table if not exists app_triggers (id text primary key, app text not null, fn text not null, spec jsonb not null, last_run timestamptz);
      create table if not exists outbox (id bigserial primary key, app text, made timestamptz default now(), sent timestamptz, tries int default 0,
        state text not null default 'wait', to_line text, subject text, error text, raw bytea, thread text);
      create table if not exists server_state (k text primary key, v text not null);
      create table if not exists drive_files (id text primary key, name text, mime text, folder text, bytes bytea, size int,
        created timestamptz default now(), updated timestamptz default now(), trashed boolean default false, description text, sharing text);
      create table if not exists drive_folders (id text primary key, name text, parent text, created timestamptz default now());
    `);
  }

  async load() {
    const t0 = Date.now();
    const sh = await this.pool.query('select * from ss_sheets order by ss, idx');
    for (const s of sh.rows) {
      let b = this.books.get(s.ss);
      if (!b) { b = new Book(this, s.ss, s.book_name || s.ss, s.tz); this.books.set(s.ss, b); }
      b.sheets.push(new Sheet(b, s.name, Number(s.sheet_id), s.max_rows, s.max_cols, s.frozen, s.hidden, s.fmt || []));
    }
    let n = 0;
    // stream the rows sheet by sheet (keeps memory flat)
    for (const b of this.books.values()) for (const s of b.sheets) {
      const res = await this.pool.query('select r, v from ss_rows where ss = $1 and name = $2', [b.id, s.name]);
      for (const row of res.rows) { s.rows[row.r - 1] = row.v.map((v, i) => { if (v && typeof v === 'object' && v.f) { s.forms.set(row.r + ':' + (i + 1), v.f); return fromJson(v.v); } return fromJson(v); }); n++; }
    }
    this.touched.clear();
    return { books: this.books.size, rows: n, ms: Date.now() - t0 };
  }

  /** Writes every changed row to Postgres in one transaction. */
  async flush() {
    if (!this.touched.size && !this.removed.length) return 0;
    const list = [...this.touched]; this.touched.clear();
    const removed = this.removed; this.removed = [];
    const work = [];
    for (const s of list) {
      s.calc(); this.touched.delete(s);
      const meta = s.metaDirty || s.full;
      const full = s.full;
      const rows = full ? null : [...s.dirty].map(r => [r, s.rows[r - 1]]);
      const allRows = full ? s.rows.map((row, i) => [i + 1, row]).filter(x => (x[1] && x[1].length) || s.forms.size) : null;
      s.dirty.clear(); s.full = false; s.metaDirty = false;
      work.push({ s, meta, full, rows, allRows, idx: s.book.sheets.indexOf(s) });
    }
    const c = await this.pool.connect();
    let n = 0;
    try {
      await c.query('begin');
      for (const [ss, name] of removed) {
        await c.query('delete from ss_rows where ss=$1 and name=$2', [ss, name]);
        await c.query('delete from ss_sheets where ss=$1 and name=$2', [ss, name]);
      }
      for (const w of work) {
        const { s } = w;
        if (w.idx < 0) continue;   // removed
        if (w.meta) {
          await c.query(`insert into ss_sheets (ss, name, idx, sheet_id, max_rows, max_cols, frozen, hidden, fmt, book_name, tz)
            values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) on conflict (ss, name) do update set idx=excluded.idx, sheet_id=excluded.sheet_id,
            max_rows=excluded.max_rows, max_cols=excluded.max_cols, frozen=excluded.frozen, hidden=excluded.hidden, fmt=excluded.fmt`,
            [s.book.id, s.name, w.idx, s.id, s.maxRows, s.maxCols, s.frozen, s.hidden, JSON.stringify(s.fmt), s.book.name, s.book.tz]);
        }
        let list = w.rows;
        if (w.full) { await c.query('delete from ss_rows where ss=$1 and name=$2', [s.book.id, s.name]); list = w.allRows; }
        // batch upserts / deletes, 500 rows per statement
        const ups = [], dels = [];
        for (const [r, row] of list) {
          const cells = trim(row || []).map(toJson);
          if (s.forms.size) for (const [k, f] of s.forms) { const [fr, fc] = k.split(':').map(Number); if (fr === r) { while (cells.length < fc) cells.push(''); cells[fc - 1] = { f, v: cells[fc - 1] }; } }
          const empty = !cells.length;
          if (empty) { if (!w.full) dels.push(r); } else ups.push([r, JSON.stringify(cells)]);
        }
        for (let i = 0; i < dels.length; i += 1000)
          await c.query('delete from ss_rows where ss=$1 and name=$2 and r = any($3::int[])', [s.book.id, s.name, dels.slice(i, i + 1000)]);
        for (let i = 0; i < ups.length; i += 500) {
          const part = ups.slice(i, i + 500);
          await c.query(`insert into ss_rows (ss, name, r, v) select $1, $2, x.r, x.v from unnest($3::int[], $4::jsonb[]) as x(r, v)
            on conflict (ss, name, r) do update set v = excluded.v`, [s.book.id, s.name, part.map(p => p[0]), part.map(p => p[1])]);
        }
        n += ups.length + dels.length;
      }
      await c.query('commit');
    } catch (e) {
      await c.query('rollback').catch(() => {});
      // put the work back so the next flush retries it
      for (const w of work) { w.s.full = w.s.full || w.full; w.s.metaDirty = w.s.metaDirty || w.meta; if (w.rows) w.rows.forEach(([r]) => w.s.dirty.add(r)); this.touched.add(w.s); }
      this.removed.push(...removed);
      throw e;
    } finally { c.release(); }
    return n;
  }
}
function trim(row) { let n = row.length; while (n && (row[n - 1] === '' || row[n - 1] === null || row[n - 1] === undefined)) n--; return row.slice(0, n); }

module.exports = { Store, Book, Sheet };
