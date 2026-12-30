'use strict';
// Apps Script services for the Code.gs of the five systems running in Node. Only what they use is here; unknown chainable
// formatting calls (setFontWeight, setBackground…) are accepted and ignored.
const crypto = require('crypto');
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { entered: enteredManila } = require('./values');
const F = require('./formula');

const TZ = 'Asia/Manila';

// A date typed as text is a wall-clock time in the time zone of its spreadsheet
function wallTo(d, tz) {   // the moment when a clock in tz shows what Manila's clock shows at d
  if (!tz || tz === TZ) return d;
  const ms = d.getTime(), wall = ms + 8 * 3600000; let t = wall - zoned(new Date(ms), tz).off * 60000;
  t = wall - zoned(new Date(t), tz).off * 60000; return new Date(t);
}
function entered(v, fmt, tz) {
  if (typeof v === 'string' && F.ok(v) && fmt !== '@') return v;
  const x = enteredManila(v, fmt);
  return x instanceof Date && !(v instanceof Date) ? wallTo(x, tz) : x;
}

// ---------- A1 notation ----------
function colNum(s) { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n; }
function colName(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
function parseA1(a1, sheet) {
  a1 = String(a1).replace(/\$/g, '');
  const bang = a1.lastIndexOf('!');
  if (bang >= 0) a1 = a1.slice(bang + 1);
  const parts = a1.split(':');
  const one = p => { const m = /^([A-Za-z]*)(\d*)$/.exec(p); if (!m) throw new Error('Range not found'); return { c: m[1] ? colNum(m[1]) : null, r: m[2] ? +m[2] : null }; };
  const a = one(parts[0]), b = parts[1] !== undefined ? one(parts[1]) : a;
  const r1 = a.r || 1, c1 = a.c || 1;
  const r2 = b.r || (a.r && parts[1] === undefined ? a.r : sheet.maxRows), c2 = b.c || (a.c && parts[1] === undefined ? a.c : sheet.maxCols);
  return [r1, c1, r2 - r1 + 1, c2 - c1 + 1];
}

// ---------- signed byte arrays (Apps Script byte[]) ----------
const toSigned = buf => Array.from(buf, b => (b > 127 ? b - 256 : b));
const toBuf = data => {
  if (Buffer.isBuffer(data)) return data;
  if (typeof data === 'string') return Buffer.from(data, 'utf8');
  if (Array.isArray(data) || ArrayBuffer.isView(data)) return Buffer.from(Array.from(data, b => b & 255));
  if (data && data.__blob) return data.__buf;
  return Buffer.from(String(data == null ? '' : data), 'utf8');
};

// ---------- Blob ----------
class Blob {
  constructor(buf, type, name) { this.__blob = true; this.__buf = buf || Buffer.alloc(0); this.__type = type || null; this.__name = name || null; }
  getBytes() { return toSigned(this.__buf); }
  getDataAsString(cs) { return this.__buf.toString(cs && /latin|iso-8859/i.test(cs) ? 'latin1' : 'utf8'); }
  getContentType() { return this.__type; }
  setContentType(t) { this.__type = t; return this; }
  getName() { return this.__name; }
  setName(n) { this.__name = n; return this; }
  setDataFromString(s) { this.__buf = Buffer.from(String(s), 'utf8'); return this; }
  setBytes(b) { this.__buf = toBuf(b); return this; }
  copyBlob() { return new Blob(Buffer.from(this.__buf), this.__type, this.__name); }
  getBlob() { return this; }
  getAs(t) { const n = this.__name; return new Blob(Blob.convert ? Blob.convert(this, t) : this.__buf, t, n && t === 'application/pdf' ? n.replace(/\.[^.\/]+$/, '') + '.pdf' : n); }
  isBlob() { return true; }
  getAllBlobs() { return [this]; }
  isGoogleType() { return false; }
}

// ---------- Utilities.formatDate (Java SimpleDateFormat) ----------
const DFMT = {};
function zoned(date, tz) {
  tz = tz || TZ;
  let f = DFMT[tz];
  if (!f) {
    let zone = tz;
    const m = /^(?:GMT|UTC)([+-])(\d{1,2})(?::?(\d{2}))?$/.exec(tz);
    if (m) zone = 'Etc/GMT' + (m[1] === '+' ? '-' : '+') + (+m[2]);   // Etc/GMT sign is reversed
    if (tz === 'GMT' || tz === 'UTC') zone = 'UTC';
    f = DFMT[tz] = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', weekday: 'short' });
  }
  const p = {}; for (const x of f.formatToParts(date)) p[x.type] = x.value;
  const y = +p.year, mo = +p.month, d = +p.day, h = +p.hour % 24, mi = +p.minute, s = +p.second;
  const off = Math.round((Date.UTC(y, mo - 1, d, h, mi, s) - Math.floor(date.getTime() / 1000) * 1000) / 60000);
  return { y, mo, d, h, mi, s, ms: date.getTime() % 1000 < 0 ? 1000 + date.getTime() % 1000 : date.getTime() % 1000, wd: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), off };
}
const MON_L = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_L = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function formatDate(date, tz, fmt) {
  if (!(date instanceof Date)) { if (date && typeof date.getTime === 'function') date = new Date(date.getTime()); else throw new Error('Cannot call Utilities.formatDate with a non-date'); }
  if (isNaN(date.getTime())) throw new Error('Invalid argument: date');
  const z = zoned(date, tz);
  const pad = (n, w) => String(n).padStart(w, '0');
  let out = '', i = 0;
  while (i < fmt.length) {
    const ch = fmt[i];
    if (ch === "'") {
      let j = i + 1, lit = '';
      if (fmt[j] === "'") { out += "'"; i += 2; continue; }
      while (j < fmt.length) { if (fmt[j] === "'") { if (fmt[j + 1] === "'") { lit += "'"; j += 2; continue; } break; } lit += fmt[j++]; }
      out += lit; i = j + 1; continue;
    }
    if (!/[A-Za-z]/.test(ch)) { out += ch; i++; continue; }
    let n = 1; while (fmt[i + n] === ch) n++;
    i += n;
    switch (ch) {
      case 'y': case 'Y': case 'u': out += n === 2 ? pad(z.y % 100, 2) : pad(z.y, n); break;
      case 'M': case 'L': out += n >= 4 ? MON_L[z.mo - 1] : n === 3 ? MON_L[z.mo - 1].slice(0, 3) : pad(z.mo, n); break;
      case 'd': out += pad(z.d, n); break;
      case 'D': { const doy = Math.round((Date.UTC(z.y, z.mo - 1, z.d) - Date.UTC(z.y, 0, 1)) / 864e5) + 1; out += pad(doy, n); break; }
      case 'E': out += n >= 4 ? DAY_L[z.wd] : DAY_L[z.wd].slice(0, 3); break;
      case 'F': out += pad(Math.ceil(z.d / 7), n); break;
      case 'H': out += pad(z.h, n); break;
      case 'k': out += pad(z.h === 0 ? 24 : z.h, n); break;
      case 'K': out += pad(z.h % 12, n); break;
      case 'h': out += pad(z.h % 12 === 0 ? 12 : z.h % 12, n); break;
      case 'm': out += pad(z.mi, n); break;
      case 's': out += pad(z.s, n); break;
      case 'S': out += pad(z.ms, 3).slice(0, Math.max(n, 3)).padEnd(n, '0'); break;
      case 'a': out += z.h < 12 ? 'AM' : 'PM'; break;
      case 'Z': { const o = z.off, sg = o < 0 ? '-' : '+', a = Math.abs(o); out += sg + pad(Math.floor(a / 60), 2) + pad(a % 60, 2); break; }
      case 'X': case 'x': { const o = z.off, sg = o < 0 ? '-' : '+', a = Math.abs(o); out += (o === 0 && ch === 'X') ? 'Z' : sg + pad(Math.floor(a / 60), 2) + (n >= 2 ? (n === 3 ? ':' : '') + pad(a % 60, 2) : ''); break; }
      case 'z': out += n >= 4 ? (tz || TZ) : (z.off === 480 ? 'PHT' : 'GMT' + (z.off >= 0 ? '+' : '-') + pad(Math.floor(Math.abs(z.off) / 60), 2) + ':' + pad(Math.abs(z.off) % 60, 2)); break;
      case 'w': { const t = new Date(Date.UTC(z.y, z.mo - 1, z.d)); const dn = (t.getUTCDay() + 6) % 7; t.setUTCDate(t.getUTCDate() - dn + 3); const fy = new Date(Date.UTC(t.getUTCFullYear(), 0, 4)); out += pad(1 + Math.round(((t - fy) / 864e5 - 3 + ((fy.getUTCDay() + 6) % 7)) / 7), n); break; }
      default: throw new Error('Illegal pattern character \'' + ch + '\'');
    }
  }
  return out;
}

// ---------- display value (for getDisplayValues) ----------
// The spreadsheets are en_GB: a date a script wrote shows as 29/12/2026 15:19:27 (checked on DATABASE 2C)
const DEFAULT_DATE = 'dd/mm/yyyy hh:mm:ss';
const PATTERNS = {};
function datePattern(pat) {       // Google Sheets pattern → SimpleDateFormat. m is minutes next to h or s, months otherwise
  if (PATTERNS[pat]) return PATTERNS[pat];
  const parts = pat.split(';')[0].replace(/\[\$[^\]]*\]/g, '').match(/"[^"]*"|\\.|AM\/PM|am\/pm|A\/P|a\/p|\[?[hH]+\]?|[mM]+|[sS]+|[dD]+|[yY]+|0+|./g) || [];
  const ap = parts.some(p => /^a/i.test(p) && p.length > 1), kind = p => p === undefined ? '' : /^\[?h/i.test(p) ? 'h' : /^s/i.test(p) ? 's' : /^m/i.test(p) ? 'm' : /^[dy]/i.test(p) ? 'd' : '';
  const near = (i, step) => { for (let j = i + step; j >= 0 && j < parts.length; j += step) { const k = kind(parts[j]); if (k) return k; } return ''; };
  const lit = t => "'" + t.replace(/'/g, "''") + "'";
  return PATTERNS[pat] = parts.map((p, i) => {
    if (p[0] === '"') return p.length > 2 ? lit(p.slice(1, -1)) : ''; if (p[0] === '\\') return lit(p.slice(1));
    const k = kind(p), n = p.replace(/[\[\]]/g, '').length;
    if (/^a/i.test(p) && p.length > 1) return 'a';
    if (k === 'h') return (ap ? 'h' : 'H').repeat(n); if (k === 's') return 's'.repeat(n);
    if (k === 'm') return n < 3 && (near(i, -1) === 'h' || near(i, 1) === 's') ? 'm'.repeat(n) : 'M'.repeat(Math.min(n, 4));
    if (/^d/i.test(p)) return n >= 4 ? 'EEEE' : n === 3 ? 'EEE' : 'd'.repeat(n); if (/^y/i.test(p)) return n > 2 ? 'yyyy' : 'yy';
    return /[A-Za-z]/.test(p) ? lit(p) : p;
  }).join('');
}
const isDatePat = pat => /[dmyhs]/i.test(pat.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '')) && !/[#]/.test(pat);
function numberText(v, pat) {
  let sec = pat.split(';'), p = sec[0], neg = v < 0;
  if (neg && sec[1]) { p = sec[1]; v = -v; neg = false; } else if (v === 0 && sec[2] !== undefined) p = sec[2];
  p = p.replace(/\[\$([^\]-]*)[^\]]*\]/g, '"$1"').replace(/\[[^\]]*\]/g, '').replace(/_./g, ' ').replace(/\*./g, '');
  const m = /[#0?][#0?,]*(?:\.[#0?]*)?/.exec(p.replace(/"[^"]*"|\\./g, x => '\u0001'.repeat(x.length)));
  const plain = t => t.replace(/"([^"]*)"|\\(.)/g, (a, x, y) => x !== undefined ? x : y);
  if (!m) return plain(p);
  const sci = /^([^E]*?)([#0?]+(?:\.[#0?]*)?)E([+-])(0+)(.*)$/.exec(p.replace(/"[^"]*"|\\./g, x => '\u0001'.repeat(x.length)));
  if (sci && v !== 0 && isFinite(v)) {          // 0.00E+00: 805920 shows as 8.06E+05
    const dec = (sci[2].split('.')[1] || '').length; let [mant, ex] = Math.abs(v).toExponential(dec).split('e'); ex = Number(ex);
    return (neg ? '-' : '') + plain(p.slice(0, sci[1].length)) + mant + 'E' + (ex < 0 ? '-' : sci[3] === '+' ? '+' : '') + String(Math.abs(ex)).padStart(sci[4].length, '0') + plain(p.slice(p.length - sci[5].length));
  }
  const core = m[0], dot = core.indexOf('.'), dec = dot < 0 ? '' : core.slice(dot + 1), ints = dot < 0 ? core : core.slice(0, dot);
  if (/%/.test(p)) v *= 100;
  let t = Math.abs(v); t = Number(Math.round(Number(t + 'e' + dec.length)) + 'e-' + dec.length); if (isNaN(t)) t = Math.abs(v);
  let [i, d] = t.toFixed(dec.length).split('.');
  i = i.padStart((ints.match(/0/g) || []).length, '0'); if (i === '0' && !/0/.test(ints)) i = '';
  if (/,/.test(ints)) i = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  if (d !== undefined) { const keep = (dec.match(/0/g) || []).length; while (d.length > keep && d.endsWith('0')) d = d.slice(0, -1); }
  return (neg && t !== 0 ? '-' : '') + plain(p.slice(0, m.index)) + i + (d ? '.' + d : dot >= 0 && d === '' && !dec ? '.' : '') + plain(p.slice(m.index + core.length));
}
// Automatic format of Google Sheets: at most 10 significant digits (28599.8133333 shows as 28599.81333), a whole number in full
const general = v => { if (Math.abs(v) >= 1e15 || (v !== 0 && Math.abs(v) < 1e-5)) return v.toExponential().replace('e', 'E').replace(/E([+-])(\d)$/, 'E$10$2'); if (Number.isInteger(v)) return String(v); const ints = Math.floor(Math.log10(Math.abs(v))) + 1; return String(Number(v.toPrecision(Math.min(15, Math.max(10, ints))))); };
function display(v, pat, tz) {
  if (v instanceof Date) {          // Google shows a time rounded to the nearest second (10:56:38.7 shows as 10:56:39), unless the format shows parts of a second
    const p = pat && pat !== '@' && isDatePat(pat) ? pat : DEFAULT_DATE, whole = new Date(Math.round(v.getTime() / 1000) * 1000);
    try { const sp = datePattern(p); return formatDate(/s\.0/i.test(p) ? v : whole, tz || TZ, sp); } catch (e) { return formatDate(whole, tz || TZ, 'dd/MM/yyyy HH:mm:ss'); }
  }
  if (v === true) return 'TRUE'; if (v === false) return 'FALSE';
  if (typeof v === 'number') return pat && pat !== '@' && !/^general$/i.test(pat) && /[#0?]/.test(pat) ? numberText(v, pat) : general(v);
  return String(v === null || v === undefined ? '' : v);
}

// ---------- looks and layout: accepted and ignored ----------
// Fonts, colours, borders and widths have no place in Postgres. A call for one of them gives the same object back; any other unknown
// method is an error, as in Apps Script, so nothing goes missing quietly.
const LOOKS = /^(set(Font|Background|Border|Horizontal|Vertical|Wrap|Text|Column|Row|DataValidation|Tab|RichText|Warning|Description|Hidden|ConditionalFormat|Active|Unprotected|Range|DomainEdit|Spreadsheet(Locale|Theme)|Recalculation)|auto(Resize|Fill)|merge|break|protect|activate|insertCheckboxes|removeCheckboxes|clear(Format|DataValidations|Note|ConditionalFormat)|applyRowBanding|trimWhitespace|addDeveloperMetadata|removeEditor|removeEditors|addEditors|addViewer|create(Filter)|showRows|hideRows|showColumns|hideColumns|unhide)/;
const BASE = new Proxy({}, { get(t, k) { return typeof k === 'string' && LOOKS.test(k) ? function () { return this; } : Object.prototype[k]; }, has: () => false });
function chain(target) { return Object.setPrototypeOf(target, BASE); }

// ---------- Range / Sheet / Spreadsheet ----------
function makeRange(sh, r, c, nr, nc) {
  if (!(r >= 1 && c >= 1 && nr >= 1 && nc >= 1)) {
    if (nr === 0 || nc === 0) throw new Error('The number of rows in the range must be at least 1.');
    throw new Error('The coordinates of the range are outside the dimensions of the sheet.');
  }
  const S = sh.__s;
  const R = {
    __range: true,
    getRow: () => r, getColumn: () => c, getNumRows: () => nr, getNumColumns: () => nc,
    getLastRow: () => r + nr - 1, getLastColumn: () => c + nc - 1, getRowIndex: () => r,
    getSheet: () => sh, getA1Notation: () => (nr === 1 && nc === 1) ? colName(c) + r : colName(c) + r + ':' + colName(c + nc - 1) + (r + nr - 1),
    getValues() {
      S.calc();
      const out = new Array(nr);
      for (let i = 0; i < nr; i++) {
        const row = S.rows[r + i - 1], o = new Array(nc);
        for (let j = 0; j < nc; j++) { const v = row ? row[c + j - 1] : undefined; o[j] = v === undefined || v === null ? '' : (v instanceof Date ? new Date(v.getTime()) : v); }
        out[i] = o;
      }
      return out;
    },
    getValue() { S.calc(); const v = S.get(r, c); return v instanceof Date ? new Date(v.getTime()) : v; },
    getDisplayValues() { return R.getValues().map((row, i) => row.map((v, j) => S.text(r + i, c + j, v))); },
    getDisplayValue() { S.calc(); return S.text(r, c, S.get(r, c)); },
    getFormulas() { return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => S.forms.get((r + i) + ':' + (c + j)) || '')); },
    getFormula() { return S.forms.get(r + ':' + c) || ''; },
    getFormulasR1C1() { return R.getFormulas(); },
    setValues(vals) {
      if (!Array.isArray(vals)) throw new Error('The parameters (String) don\'t match the method signature for SpreadsheetApp.Range.setValues.');
      if (vals.length !== nr) throw new Error(`The number of rows in the data does not match the number of rows in the range. The data has ${vals.length} but the range has ${nr}.`);
      for (let i = 0; i < nr; i++) {
        const row = vals[i];
        if (!Array.isArray(row) || row.length !== nc) throw new Error(`The number of columns in the data does not match the number of columns in the range. The data has ${row ? row.length : 0} but the range has ${nc}.`);
        for (let j = 0; j < nc; j++) S.set(r + i, c + j, entered(row[j], S.format(r + i, c + j), S.book.tz));
      }
      return R;
    },
    setValue(v) { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) S.set(r + i, c + j, entered(v, S.format(r + i, c + j), S.book.tz)); return R; },
    setFormula(f) { return R.setValue(String(f)); },
    setFormulas(fs2) { return R.setValues(fs2); },
    clearContent() { for (let i = 0; i < nr; i++) { const row = S.rows[r + i - 1]; if (!row) continue; for (let j = 0; j < nc; j++) if (row[c + j - 1] !== undefined && row[c + j - 1] !== '') S.set(r + i, c + j, ''); } return R; },
    clear() { R.clearContent(); return R; },
    copyTo(dst) { const v = R.getValues(), f = R.getFormulas(); makeRange(dst.getSheet(), dst.getRow(), dst.getColumn(), nr, nc).setValues(v.map((row, i) => row.map((x, j) => f[i][j] || (typeof x === 'string' ? "'" + x : x)))); return undefined; },
    clearFormat() { return R; },
    setNumberFormat(f) { S.addFormat(r, c, r + nr - 1 >= S.maxRows && nr > 900 ? null : r + nr - 1, c + nc - 1, String(f)); return R; },
    setNumberFormats(fs2) { fs2.forEach((row, i) => row.forEach((f, j) => S.addFormat(r + i, c + j, r + i, c + j, String(f)))); return R; },
    getNumberFormat() { return S.format(r, c) || 'General'; },
    getNumberFormats() { return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => S.format(r + i, c + j) || 'General')); },
    offset(dr, dc, nr2, nc2) { return makeRange(sh, r + dr, c + dc, nr2 || nr, nc2 || nc); },
    getCell(i, j) { return makeRange(sh, r + i - 1, c + j - 1, 1, 1); },
    getDataRegion() { return R; },
    isBlank() { return R.getValues().every(row => row.every(v => v === '')); },
    createTextFinder(text) {
      let whole = false, mcase = false;
      const tf = {
        matchEntireCell(b) { whole = !!b; return tf; }, matchCase(b) { mcase = !!b; return tf; }, useRegularExpression() { return tf; }, ignoreDiacritics() { return tf; }, matchFormulaText() { return tf; },
        findAll() {
          const out = [], q = mcase ? String(text) : String(text).toLowerCase();
          for (let i = 0; i < nr; i++) { const row = S.rows[r + i - 1]; if (!row) continue;
            for (let j = 0; j < nc; j++) { const v = row[c + j - 1]; if (v === undefined || v === '') continue; let s = S.text(r + i, c + j, v); if (!mcase) s = s.toLowerCase();
              if (whole ? s === q : s.indexOf(q) >= 0) out.push(makeRange(sh, r + i, c + j, 1, 1)); } }
          return out;
        },
        findNext() { const a = tf.findAll(); return a[0] || null; }
      };
      return tf;
    },
    sort(spec) {
      const specs = (Array.isArray(spec) ? spec : [spec]).map(x => typeof x === 'number' ? { column: x, ascending: true } : x);
      const vals = R.getValues();
      vals.sort((a, b) => {
        for (const s of specs) { const k = s.column - c, x = a[k], y = b[k]; const asc = s.ascending !== false;
          if (x === y) continue; if (x === '') return 1; if (y === '') return -1;
          const cmp = (x instanceof Date ? x.getTime() : x) < (y instanceof Date ? y.getTime() : y) ? -1 : 1; return asc ? cmp : -cmp; }
        return 0;
      });
      for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) S.set(r + i, c + j, vals[i][j]);
      return R;
    },
    getMergedRanges() { return []; },
    getBackgrounds() { return Array.from({ length: nr }, () => new Array(nc).fill('#ffffff')); },
    getNotes() { return Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => S.notes.get((r + i) + ':' + (c + j)) || '')); },
    getNote() { return S.notes.get(r + ':' + c) || ''; },
    setNote(t) { if (t) S.notes.set(r + ':' + c, String(t)); else S.notes.delete(r + ':' + c); return R; },
  };
  return chain(R);
}

function makeSheet(ssObj, S) {
  const sh = {
    __s: S,
    getName: () => S.name, getSheetName: () => S.name, getSheetId: () => S.id, getIndex: () => S.book.sheets.indexOf(S) + 1,
    getParent: () => ssObj,
    getLastRow: () => S.lastRow(), getLastColumn: () => S.lastCol(),
    getMaxRows: () => S.maxRows, getMaxColumns: () => S.maxCols,
    getFrozenRows: () => S.frozen, setFrozenRows(n) { if (S.frozen !== n) S.freeze(n); return sh; },
    getFrozenColumns: () => 0,
    getRange(a, b, cc, d) {
      if (typeof a === 'string' && b === undefined) { const [r, c, nr, nc] = parseA1(a, S); return makeRange(sh, r, c, nr, nc); }
      return makeRange(sh, Number(a), Number(b), cc === undefined ? 1 : Number(cc), d === undefined ? 1 : Number(d));
    },
    getDataRange() { const lr = Math.max(1, S.lastRow()), lc = Math.max(1, S.lastCol()); return makeRange(sh, 1, 1, lr, lc); },
    appendRow(arr) {
      const r = S.lastRow() + 1;
      arr.forEach((v, j) => S.set(r, j + 1, entered(v, S.format(r, j + 1), S.book.tz)));
      if (!arr.length) S.dirty.add(r);
      return sh;
    },
    insertRowsAfter(after, n) { S.insertRows(after, n || 1); return sh; },
    insertRowAfter(after) { S.insertRows(after, 1); return sh; },
    insertRowBefore(before) { S.insertRows(before - 1, 1); return sh; },
    insertRowsBefore(before, n) { S.insertRows(before - 1, n || 1); return sh; },
    insertRows(before, n) { S.insertRows(before - 1, n || 1); return sh; },
    deleteRow(r) { S.deleteRows(r, 1); return sh; },
    deleteRows(r, n) { S.deleteRows(r, n); return sh; },
    insertColumnsAfter(after, n) { S.insertCols(after, n || 1); return sh; },
    insertColumnAfter(after) { S.insertCols(after, 1); return sh; },
    insertColumnsBefore(before, n) { S.insertCols(before - 1, n || 1); return sh; },
    deleteColumn(c) { S.deleteCols(c, 1); return sh; }, deleteColumns(c, n) { S.deleteCols(c, n || 1); return sh; },
    clear() { S.clearAll(true); return sh; }, clearContents() { S.clearAll(); return sh; }, clearFormats() { return sh; },
    hideSheet() { S.hide(true); return sh; },
    showSheet() { S.hide(false); return sh; },
    isSheetHidden: () => S.hidden,
    setName(n) { S.book.rename(S, String(n)); return sh; },
    isRowHiddenByUser: r => !!(S.hiddenRows && S.hiddenRows.has(r)), isRowHiddenByFilter: () => false,
    copyTo(dst) { return dst.__copyIn(S); },
    getDataRegion() { return sh.getDataRange(); },
    createTextFinder(t) { return sh.getDataRange().createTextFinder(t); },
    getCharts: () => [], getProtections: () => [], getNamedRanges: () => [],
    activate() { return sh; },
  };
  return chain(sh);
}

function makeSpreadsheet(book) {
  const cache = new Map();
  const wrap = S => { if (!S) return null; let w = cache.get(S); if (!w) { w = makeSheet(ss, S); cache.set(S, w); } return w; };
  const ss = {
    getId: () => book.id, getName: () => book.name, getUrl: () => 'https://docs.google.com/spreadsheets/d/' + book.id + '/edit',
    getSheetByName: n => wrap(book.sheet(String(n))),
    getSheets: () => book.sheets.map(wrap),
    getSheetById: id => wrap(book.sheets.find(s => s.id === Number(id))),
    insertSheet(name, idx) { if (typeof name !== 'string') { idx = name; name = 'Sheet' + (book.sheets.length + 1); } return wrap(book.addSheet(name, idx)); },
    deleteSheet(sh) { book.removeSheet(sh.__s); cache.delete(sh.__s); },
    getSpreadsheetTimeZone: () => book.tz, setSpreadsheetTimeZone(z) { book.setTz(String(z)); return ss; },
    __copyIn(S) { let n = 'Copy of ' + S.name; for (let i = 2; book.sheet(n); i++) n = 'Copy of ' + S.name + ' ' + i; return wrap(book.copyIn(S, n)); }, getSpreadsheetLocale: () => 'en_GB',
    getRange(a1) { const m = /^'?(.+?)'?!(.+)$/.exec(a1); if (!m) throw new Error('Range not found'); return wrap(book.sheet(m[1])).getRange(m[2]); },
    getActiveSheet: () => wrap(book.sheets[0]), getFirstSheet: () => wrap(book.sheets[0]),
    toast() {}, flush() {}, addEditor() { return ss; }, getEditors: () => [], getOwner: () => null,
    addDeveloperMetadata() { return ss; },
  };
  return chain(ss);
}

// ---------- http via curl (synchronous, like UrlFetchApp) ----------
function curl(url, opt) {
  opt = opt || {};
  const args = ['-sS', '-g', '-L', '--max-time', String(opt.timeout || 60), '-o', '-', '-w', '\n%{http_code}', '-D', '-'];
  const method = (opt.method || (opt.payload !== undefined ? 'post' : 'get')).toUpperCase();
  // A POST is not named with -X: curl would then POST again to the address a 302 sends it to, and a Google web app (the maps helper)
  // answers that with a page of HTML instead of its answer. Left to curl, it follows as Apps Script does: GET after 301, 302 and 303.
  if (method !== 'GET' && method !== 'POST') args.push('-X', method);
  const headers = Object.assign({}, opt.headers || {});
  let body = null; const tmps = [];
  if (opt.payload !== undefined && opt.payload !== null) {
    const p = opt.payload;
    if (p && p.__blob) { body = p.__buf; if (!opt.contentType && p.__type) headers['Content-Type'] = p.__type; }
    else if (typeof p === 'object' && !Buffer.isBuffer(p) && !Array.isArray(p)) {
      if (opt.contentType && /json/.test(opt.contentType)) body = Buffer.from(JSON.stringify(p));
      else {
        // form: blobs make it multipart
        const hasBlob = Object.values(p).some(v => v && v.__blob);
        if (hasBlob) { for (const [k, v] of Object.entries(p)) { if (v && v.__blob) { const tmp = path.join(require('os').tmpdir(), 'up-' + crypto.randomUUID()); fs.writeFileSync(tmp, v.__buf); tmps.push(tmp); args.push('-F', `${k}=@${tmp};type=${String(v.__type || 'application/octet-stream').replace(/[;\s]/g, '')};filename="${String(v.__name || 'file').replace(/["\\\r\n]/g, '_')}"`); } else args.push('--form-string', `${k}=${v}`); } }
        else { body = Buffer.from(new URLSearchParams(p).toString()); headers['Content-Type'] = headers['Content-Type'] || 'application/x-www-form-urlencoded'; }
      }
    } else body = toBuf(p);
  }
  if (opt.contentType) headers['Content-Type'] = opt.contentType;
  for (const [k, v] of Object.entries(headers)) args.push('-H', `${k}: ${String(v).replace(/[\r\n]/g, '')}`);
  if (method === 'POST' && body === null && !args.includes('-F') && !args.includes('--form-string')) { body = Buffer.alloc(0); if (!Object.keys(headers).some(k => /^content-type$/i.test(k))) args.push('-H', 'Content-Type:'); }   // a POST with nothing in it
  if (body !== null) args.push('--data-binary', '@-');
  if (opt.followRedirects === false) args.splice(args.indexOf('-L'), 1);
  if (!/^https?:\/\//i.test(url)) throw new Error('Invalid argument: ' + url.slice(0, 80));
  args.push('--proto', '=http,https', '--proto-redir', '=http,https', '--url', url);
  let raw;
  try { raw = execFileSync('curl', args, { input: body || undefined, maxBuffer: 200 * 1024 * 1024 }); }
  catch (e) { const msg = (e.stderr ? e.stderr.toString() : e.message).trim(); throw new Error('Address unavailable: ' + url.split('?')[0] + (msg ? ' (' + msg.slice(0, 200) + ')' : '')); }
  finally { tmps.forEach(f => { try { fs.unlinkSync(f); } catch (e) { } }); }
  // split headers (possibly several blocks after redirects) / body / code
  const tail = raw.lastIndexOf('\n');
  const code = parseInt(raw.slice(tail + 1).toString(), 10);
  let rest = raw.slice(0, tail);
  let hdrText = '';
  for (;;) {
    const idx = rest.indexOf('\r\n\r\n');
    if (idx < 0 || !/^HTTP\//.test(rest.slice(0, 8).toString())) break;
    hdrText = rest.slice(0, idx).toString(); rest = rest.slice(idx + 4);
    if (!/^HTTP\/\S+ (1\d\d|30[1278])/.test(hdrText) || opt.followRedirects === false) break;
  }
  const hdrs = {};
  hdrText.split('\r\n').slice(1).forEach(l => { const i = l.indexOf(':'); if (i > 0) hdrs[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
  const resp = {
    getResponseCode: () => code, getContentText: cs => rest.toString(cs && /latin/i.test(cs) ? 'latin1' : 'utf8'),
    getBlob: () => new Blob(rest, hdrs['Content-Type'] || hdrs['content-type'] || null, null), getAs() { return resp.getBlob(); },
    getHeaders: () => hdrs, getAllHeaders: () => hdrs, getContent: () => toSigned(rest),
  };
  if (code >= 400 && !opt.muteHttpExceptions) throw new Error('Request failed for ' + url.split('?')[0] + ' returned code ' + code + '. Truncated server response: ' + rest.toString().slice(0, 300));
  return resp;
}

/** Utilities.parseDate for the patterns the scripts use (yMdHhmsSa and quoted text), in a time zone. */
function parseDate(text, tz, fmt) {
  const f = { y: 1970, M: 1, d: 1, H: 0, m: 0, s: 0, S: 0 }; let pm = null, h12 = null, i = 0; text = String(text);
  const bad = () => { throw new Error('Unparseable date: "' + text + '"'); };
  for (const p of fmt.match(/'[^']*'|([A-Za-z])\1*|[^A-Za-z']+/g) || []) {
    if (p[0] === "'") { const l = p.slice(1, -1) || "'"; if (!text.startsWith(l, i)) bad(); i += l.length; continue; }
    const c = p[0]; if (!/[A-Za-z]/.test(c)) { if (!text.startsWith(p, i)) bad(); i += p.length; continue; }
    const rest = text.slice(i); let m;
    if (c === 'M' && p.length > 2) { m = /^[A-Za-z]+/.exec(rest); const k = m ? MON_L.findIndex(x => x.slice(0, 3).toLowerCase() === m[0].slice(0, 3).toLowerCase()) : -1; if (k < 0) bad(); f.M = k + 1; }
    else if (c === 'E') { m = /^[A-Za-z]+/.exec(rest); if (!m) bad(); }
    else if (c === 'a') { m = /^[AaPp][Mm]/.exec(rest); if (!m) bad(); pm = /p/i.test(m[0]); }
    else { m = (c === 'y' && p.length < 3 ? /^\d{2,4}/ : new RegExp('^\\d{1,' + Math.max(p.length, c === 'y' ? 4 : c === 'S' ? 3 : 2) + '}')).exec(rest); if (!m) bad(); const n = +m[0]; if (c === 'h' || c === 'K') h12 = n; else f[c === 'k' ? 'H' : c === 'u' ? 'y' : c] = c === 'y' && m[0].length <= 2 && p.length < 3 ? 2000 + n : n; }
    i += m[0].length;
  }
  if (h12 !== null) f.H = h12 % 12 + (pm ? 12 : 0);
  return wallTo(new Date(Date.UTC(f.y, f.M - 1, f.d, f.H, f.m, f.s, f.S) - 8 * 3600000), tz);
}
function parseCsv(s, d) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"' && cell === '') q = true; else if (c === d) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c; }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); } return rows;
}

module.exports = { parseDate, parseCsv, formatDate, Blob, toBuf, toSigned, makeSpreadsheet, curl, wallTo, zoned, entered, isDatePat, DEFAULT_DATE, colName, colNum, parseA1, display, TZ };
