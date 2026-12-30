'use strict';
// Cell values the way Google Sheets keeps them.
// - JSON form for Postgres: Date -> {"d": epoch ms}; everything else as is.
// - "User entered" parsing: when Apps Script writes a string, Sheets turns text that looks like a number, boolean,
//   date or time into that type (spreadsheet locale en_GB: 5/10/2026 = 5 Oct 2026), unless the cell is formatted
//   as plain text (@) or the string starts with an apostrophe.

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
  january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };

function toJson(v) {
  if (v instanceof Date) return { d: v.getTime() };
  if (typeof v === 'string') return v.replace(/\u0000/g, '').toWellFormed();   // Postgres refuses these two
  if (typeof v === 'number' && !isFinite(v)) return '#NUM!';
  return v === undefined || v === null ? '' : v;
}
function fromJson(v) {
  if (v && typeof v === 'object' && typeof v.d === 'number') return new Date(v.d);
  return v === undefined || v === null ? '' : v;
}

function validYMD(y, m, d) {
  if (m < 1 || m > 12 || d < 1) return false;
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d <= dim;
}
function year2(y) { y = +y; return y < 100 ? (y < 30 ? 2000 + y : 1900 + y) : y; }

// time part: "10:09", "10:09:30", "10:09 AM", "10:09am", "10 AM"
const TIME_RE = /^(\d{1,2})(?::(\d{2}))?(?::(\d{2})(?:\.\d+)?)?\s*([AaPp][Mm])?$/;
function parseTime(s) {
  const m = TIME_RE.exec(s.trim());
  if (!m) return null;
  if (m[2] === undefined && !m[4]) return null;   // a bare number is not a time
  let h = +m[1]; const mi = m[2] ? +m[2] : 0, se = m[3] ? +m[3] : 0;
  if (m[4]) { if (h < 1 || h > 12) return null; const pm = /p/i.test(m[4]); h = h % 12 + (pm ? 12 : 0); }
  if (h > 23 || mi > 59 || se > 59) return null;
  return [h, mi, se];
}

function mk(y, mo, d, t) {
  if (!validYMD(y, mo, d)) return null;
  t = t || [0, 0, 0];
  return new Date(y, mo - 1, d, t[0], t[1], t[2]);
}

function splitDateTime(s) {
  // "2026-12-26 08:10" / "26/12/2026 8:10 PM" / "2026-12-26T08:10:00"
  const m = /^(\S+?)(?:[ T]+(\d{1,2}(?::\d{2}){0,2}(?:\.\d+)?\s*(?:[AaPp][Mm])?))?$/.exec(s);
  if (!m) return null;
  return [m[1], m[2]];
}

function parseDate(s) {
  const now = new Date();
  let m;
  const dt = splitDateTime(s);
  if (dt) {
    const [dp, tp] = dt;
    const t = tp ? parseTime(tp) : [0, 0, 0];
    if (tp && !t) return null;
    if ((m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(dp))) return mk(+m[1], +m[2], +m[3], t);
    if ((m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(dp))) return mk(year2(m[3]), +m[2], +m[1], t);   // en_GB d/m/y
    if (!tp && (m = /^(\d{1,2})\/(\d{1,2})$/.exec(dp))) return mk(now.getFullYear(), +m[2], +m[1], t);           // d/m -> this year
  }
  // "26 Dec 2026", "26-Dec-2026", "Dec 26, 2026", "December 26 2026", "26 Dec", "Dec 26" (+ optional time)
  const re1 = /^(\d{1,2})[\s\-]+([A-Za-z]{3,9})\.?(?:[\s\-,]+(\d{2}|\d{4}))?(?:\s+(.+))?$/;
  const re2 = /^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?(?:,?\s+(.+))?$/;
  if ((m = re1.exec(s)) && MONTHS[m[2].toLowerCase()]) {
    const t = m[4] ? parseTime(m[4]) : null; if (m[4] && !t) return null;
    return mk(m[3] ? year2(m[3]) : now.getFullYear(), MONTHS[m[2].toLowerCase()], +m[1], t);
  }
  if ((m = re2.exec(s)) && MONTHS[m[1].toLowerCase()]) {
    const t = m[4] ? parseTime(m[4]) : null; if (m[4] && !t) return null;
    return mk(m[3] ? +m[3] : now.getFullYear(), MONTHS[m[1].toLowerCase()], +m[2], t);
  }
  return null;
}

const NUM_RE = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;
const NUM_COMMA_RE = /^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/;
const PCT_RE = /^[+-]?(\d+\.?\d*|\.\d+)%$/;

/** What Sheets stores when a script writes value v into a cell with number format fmt. */
function entered(v, fmt) {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') {
    if (typeof v === 'number' && !isFinite(v)) return '#NUM!';
    if (v instanceof Date) return isNaN(v.getTime()) ? '' : new Date(v.getTime());
    if (typeof v === 'object') return String(v);
    return v;
  }
  if (v === '') return '';
  if (v[0] === "'") return v.slice(1);
  if (fmt === '@') return v;
  const t = v.trim();
  if (!t) return v;
  if (NUM_RE.test(t)) { const n = Number(t); if (isFinite(n)) return n; }
  if (NUM_COMMA_RE.test(t)) return Number(t.replace(/,/g, ''));
  if (PCT_RE.test(t)) return Number(t.slice(0, -1)) / 100;
  if (/^(true|false)$/i.test(t)) return t.toLowerCase() === 'true';
  if (/^\d|^[A-Za-z]{3}/.test(t) && t.length <= 40) {
    const d = parseDate(t);
    if (d) return d;
    const tm = parseTime(t);
    if (tm) return new Date(1899, 11, 30, tm[0], tm[1], tm[2]);
  }
  return v;
}

module.exports = { toJson, fromJson, entered, parseDate, parseTime };
