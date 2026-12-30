'use strict';
// The few formulas DATABASE 2C holds (the Masterlist copies: =S5, =H5-I5, =SUM(F5-J5), =sum(H5+L5+M5+K5)) are worked out here.
// Numbers, + - * / ( ), cells and ranges of the same tab, SUM. Anything else is not a formula for this server and is kept as text.
const colNum = s => { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n; };
const colName = n => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const TOK = /\s*(?:(\$?[A-Za-z]{1,3}\$?\d+)(?::(\$?[A-Za-z]{1,3}\$?\d+))?|(\d+\.?\d*|\.\d+)|(SUM)\s*(?=\()|([-+*\/(),]))/iy;
function tokens(f) {
  const s = f.slice(1), out = []; let i = 0;
  while (i < s.length) {
    if (!s.slice(i).trim()) break;
    TOK.lastIndex = i; const m = TOK.exec(s); if (!m) return null; i = TOK.lastIndex;
    if (m[1]) out.push({ t: 'ref', a: m[1].replace(/\$/g, ''), b: m[2] && m[2].replace(/\$/g, '') });
    else if (m[3]) out.push({ t: 'n', v: Number(m[3]) }); else if (m[4]) out.push({ t: 'sum' }); else out.push({ t: m[5] });
  }
  return out;
}
const at = a => { const m = /^([A-Za-z]+)(\d+)$/.exec(a); return [+m[2], colNum(m[1])]; };
class Bad extends Error { }
function run(toks, get) {
  let i = 0; const peek = () => toks[i] && toks[i].t, eat = t => { if (peek() !== t) throw new SyntaxError('formula'); i++; };
  const num = v => { if (v === '' || v === undefined) return 0; if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; if (v instanceof Date) return v.getTime() / 864e5 + 25569 + 1 / 3; if (/^#/.test(v)) throw new Bad(v); const n = Number(String(v).replace(/,/g, '')); if (String(v).trim() && isFinite(n)) return n; throw new Bad('#VALUE!'); };
  const expr = () => { let v = term(); while (peek() === '+' || peek() === '-') { const o = toks[i++].t, r = num(term()); v = o === '+' ? num(v) + r : num(v) - r; } return v; };
  const term = () => { let v = unary(); while (peek() === '*' || peek() === '/') { const o = toks[i++].t, r = num(unary()); if (o === '/' && r === 0) throw new Bad('#DIV/0!'); v = o === '*' ? num(v) * r : num(v) / r; } return v; };
  const unary = () => { if (peek() === '-') { i++; return -num(unary()); } if (peek() === '+') { i++; return unary(); } return atom(); };
  const atom = () => {
    const k = toks[i++]; if (!k) throw new SyntaxError('formula');
    if (k.t === 'n') return k.v;
    if (k.t === '(') { const v = expr(); eat(')'); return v; }
    if (k.t === 'ref' && !k.b) return get(...at(k.a));
    if (k.t === 'sum') {
      eat('('); let sum = 0;
      for (;;) {
        const r = toks[i];
        if (r && r.t === 'ref' && (toks[i + 1] || {}).t !== '+' && !'-*/'.includes((toks[i + 1] || { t: 'x' }).t)) {     // a cell or range by itself: text in it counts as nothing
          i++; const [r1, c1] = at(r.a), [r2, c2] = r.b ? at(r.b) : [r1, c1];
          for (let a = Math.min(r1, r2); a <= Math.max(r1, r2); a++) for (let b = Math.min(c1, c2); b <= Math.max(c1, c2); b++) { const v = get(a, b); if (typeof v === 'number') sum += v; else if (typeof v === 'string' && /^#[A-Z]/.test(v)) throw new Bad(v); }
        } else sum += num(expr());
        if (peek() === ',') { i++; continue; } eat(')'); return sum;
      }
    }
    throw new SyntaxError('formula');
  };
  const v = expr(); if (i < toks.length) throw new SyntaxError('formula');
  return v;
}
/** True when this server can work the text out as a formula. */
function ok(f) { if (typeof f !== 'string' || f[0] !== '=' || f.length < 2) return false; const t = tokens(f); if (!t || !t.length) return false; try { run(t, () => 1); return true; } catch (e) { return e instanceof Bad; } }
function value(f, get) { try { const v = run(tokens(f), get); return typeof v === 'number' ? Math.round(v * 1e10) / 1e10 : v === undefined ? '' : v; } catch (e) { if (e instanceof Bad) return e.message; if (e instanceof RangeError || e instanceof SyntaxError) return '#REF!'; throw e; } }
/** The formula after rows or columns moved. move(n) = the new number, or 0 when it is gone. */
function shift(f, moveRow, moveCol) {
  return f.replace(/(\$?)([A-Za-z]{1,3})(\$?)(\d+)\b/g, (all, d1, c, d2, r) => { const nr = moveRow ? moveRow(+r) : +r, nc = moveCol ? moveCol(colNum(c)) : colNum(c); return nr && nc ? d1 + colName(nc) + d2 + nr : '#REF!'; });
}
module.exports = { ok, value, shift };
