// Finds text, pills and buttons that are cut off or run past the box they belong to ("fix all wrap text", December 10).
// The function runs inside the page: page.evaluate(require('./wrapcheck.js'), { ignore:'…css selector…' }).
// It answers a list of { kind, text, el, box, px }:
//   cut      the text or control is cut by a box that hides what does not fit (overflow hidden)
//   spill    it runs past the edge of a box that has a background, a border or a shadow (a card, a pill, a cell, a window)
//   window   it runs past the edge of the window where nothing lets the reader scroll to it
//   page     the whole page is wider than the window
//   dots     cut on purpose with "…" at the end (only listed with { dots:true })
// Used by wrap_brd.js and wrap_drv.js, and by the pictures of brd.js and drv.js (WRAP=1).
module.exports = function wrapCheck(opts) {
  opts = opts || {};
  var out = [], seen = {}, vw = document.documentElement.clientWidth, TOL = 1.5, styles = new Map();
  var css = function(e) { var s = styles.get(e); if (!s) { s = getComputedStyle(e); styles.set(e, s); } return s; };
  var nm = function(e) {
    if (!e || e === document.body) return 'body';
    var s = e.tagName.toLowerCase(); if (e.id) s += '#' + e.id;
    var c = (e.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.'); if (c) s += '.' + c; return s;
  };
  var pathOf = function(e) { var p = []; for (var x = e, i = 0; x && x !== document.body && i < 4; x = x.parentElement, i++) p.unshift(nm(x)); return p.join(' > '); };
  var boxy = function(s) {
    return (s.backgroundColor !== 'rgba(0, 0, 0, 0)' && s.backgroundColor !== 'transparent') || s.backgroundImage !== 'none' ||
      parseFloat(s.borderRightWidth) > 0 || parseFloat(s.borderLeftWidth) > 0 || s.boxShadow !== 'none';
  };
  var ignored = function(e) { return !!opts.ignore && !!e.closest(opts.ignore); };
  function add(kind, text, el, box, px) {
    var key = kind + '|' + pathOf(el) + '|' + nm(box);
    if (seen[key]) return; seen[key] = 1;
    out.push({ kind: kind, text: String(text).replace(/\s+/g, ' ').trim().slice(0, 48), el: pathOf(el), box: nm(box), px: Math.round(px) });
  }
  // rect: where the text or control is drawn; el: the element it sits in; text: what to call it
  function check(rect, el, text) {
    if (rect.width < 1 || rect.height < 1 || ignored(el)) return;
    var x, s, fixed = false, moved = false;
    for (x = el; x && x !== document.documentElement; x = x.parentElement) {
      s = css(x); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return;
    }
    var L = rect.left, R = rect.right, T = rect.top, Bt = rect.bottom;
    for (x = el; x && x !== document.documentElement; x = x.parentElement) {
      s = css(x);
      var r = x.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;                 // a panel that is closed
      if (s.position === 'fixed') fixed = true;
      if (s.transform !== 'none') moved = true;
      if (x !== document.body) {
        var inL = r.left + parseFloat(s.borderLeftWidth), inR = r.right - parseFloat(s.borderRightWidth), inB = r.bottom - parseFloat(s.borderBottomWidth), inT = r.top + parseFloat(s.borderTopWidth);
        var ox = s.overflowX, oy = s.overflowY, over = Math.max(R - inR, inL - L);
        if (ox === 'auto' || ox === 'scroll') { L = Math.max(L, inL); R = Math.min(R, inR); if (R - L < 1) return; }      // the reader can scroll to it; from here on the scroller stands for it
        else if (ox === 'hidden' || ox === 'clip') {
          if (over > TOL) {
            if (R <= inL + TOL || L >= inR - TOL) { if (!opts.hidden) return; }             // wholly out of sight: a panel that slides, a closed part
            var dots = s.textOverflow === 'ellipsis' && x === el;
            if (dots) { if (opts.dots) add('dots', text, el, x, over); return; }
            return add('cut', text, el, x, over);
          }
        } else if (boxy(s) && over > TOL && s.display !== 'inline') return add('spill', text, el, x, over);
        if (oy === 'auto' || oy === 'scroll') { T = Math.max(T, inT); Bt = Math.min(Bt, inB); if (Bt - T < 1) return; }
        else if ((oy === 'hidden' || oy === 'clip') && Bt - inB > 2 && T < inB - 2) {
          if (s.webkitLineClamp && s.webkitLineClamp !== 'none') { if (opts.dots) add('dots', text, el, x, Bt - inB); return; }
          return add('cut', text + ' (below)', el, x, Bt - inB);
        }
        else if ((oy === 'hidden' || oy === 'clip') && (T >= inB - 2 || Bt <= inT + 2)) { if (!opts.hidden) return; }
      }
      if (s.position === 'fixed') break;
    }
    if ((R - vw > TOL || L < -TOL) && !(R <= 0 || L >= vw) ) add('window', text, el, document.body, Math.max(R - vw, -L));
    else if ((R <= 0 || L >= vw) && !fixed && !moved && opts.hidden) add('window', text, el, document.body, Math.max(R - vw, -L));
  }
  var root = opts.root ? document.querySelector(opts.root) : document.body; if (!root) return out;
  var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, range = document.createRange();
  while ((n = tw.nextNode())) {
    if (!/\S/.test(n.nodeValue)) continue;
    var p = n.parentElement; if (!p || /^(SCRIPT|STYLE|OPTION|TITLE|NOSCRIPT|TEMPLATE)$/.test(p.tagName)) continue;
    range.selectNodeContents(n);
    var rs = range.getClientRects();
    for (var i = 0; i < rs.length; i++) check(rs[i], p, n.nodeValue);
  }
  var ctl = root.querySelectorAll('button, input, select, textarea, img, canvas, .pill, a.btn');
  for (var j = 0; j < ctl.length; j++) { var e = ctl[j]; if (e.type === 'hidden' || e.type === 'file') continue; check(e.getBoundingClientRect(), e.parentElement || e, '[' + nm(e) + '] ' + (e.textContent || e.value || e.alt || '')); }
  var sw = document.documentElement.scrollWidth;
  if (sw > vw + TOL) {
    // what makes it wider: the deepest things that pass the window and sit in nothing that scrolls sideways
    var wide = [], all = document.body.querySelectorAll('*');
    for (var k = 0; k < all.length && wide.length < 4; k++) {
      var w = all[k], wr = w.getBoundingClientRect(); if (wr.width < 1 || wr.height < 1 || wr.right <= vw + TOL || wr.left >= vw) continue;
      var inScroll = false, fx = false; for (var a = w.parentElement; a && a !== document.body; a = a.parentElement) { var as = css(a); if (as.overflowX === 'auto' || as.overflowX === 'scroll' || as.overflowX === 'hidden' || as.overflowX === 'clip') { inScroll = true; break; } }
      if (inScroll) continue;
      var deeper = false; for (var c = 0; c < w.children.length; c++) { var cr = w.children[c].getBoundingClientRect(); if (cr.width >= 1 && cr.right > vw + TOL && cr.left < vw) { deeper = true; break; } }
      if (!deeper) wide.push(pathOf(w) + ' (' + Math.round(wr.right - vw) + ' px)');
    }
    out.push({ kind: 'page', text: 'the page is ' + sw + ' px wide in a window of ' + vw, el: wide.join(' ; ') || 'html', box: 'html', px: sw - vw });
  }
  return out;
};
