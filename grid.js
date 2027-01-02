// Docs Page Grid: shows Google Docs pages side by side. Runs only on docs.google.com/document, sends nothing anywhere.
(() => {
  if (window.__docsGrid) return;
  const KEY = 'docsGridOn', GAP = 12;
  const $ = s => document.querySelector(s);
  const desc = k => Object.getOwnPropertyDescriptor(Element.prototype, k);
  const D = {st: desc('scrollTop'), ch: desc('clientHeight')};
  const G = {on: false, cols: 2};
  let T = [], rows = [], order = [], scanning = false, scanT = 0, scans = {full: 0, n: 0};
  const scanned = new Map();
  let ed, tm, clip, css, mo, ro, telling = 0, tries = 0, off = 0, mixed = 0, told = null, settle = 0, rep = 0, edge = 0, edgeT = 0, last = null, press = null, strikes = 0, m = null, drag = false, movedAt = 0, lastCur = '', act = 0;
  const typed = new WeakSet();
  const V = () => D.st.get.call(ed), setV = v => D.st.set.call(ed, v), H = () => D.ch.get.call(ed);
  // other people's cursors carry a name label; yours does not
  const cursor = () => [...clip.querySelectorAll('.kix-cursor')].find(c => !c.querySelector('.kix-cursor-name')?.textContent) || null;
  const pages = () => [...tm.querySelectorAll('.kix-page-paginated')];
  const top = p => parseFloat(p.style.top) || 0;
  const tr = e => (e.__gv || '0px 0px').split(' ').map(parseFloat);

  const measure = () => {
    const ps = pages();
    if (!ps.length) {
      // another document tab was opened: start at its top, or Docs would draw nothing
      const full = parseFloat(tm.style.height) || 0;
      if (m && full && Math.abs(full - m.full) > 1) {
        m.full = full; scanned.clear(); order = []; told = null; rep = 0; setV(0); setTimeout(() => ed.dispatchEvent(new Event('scroll')), 0);
      }
      return false;
    }
    const er = ed.getBoundingClientRect(), full = parseFloat(tm.style.height) || 0;
    const live = ps.map(p => ({p, top: top(p), w: p.offsetWidth, h: p.offsetHeight})).sort((a, b) => a.top - b.top);
    if (!full || live.some(q => !q.w || !q.h)) return false;
    const like = (a, b) => Math.abs(a.w - b.w) < 3 && Math.abs(a.h - b.h) < 3, a = live[0];
    if (live.some(q => !like(q, a) && Math.abs(q.w / q.h - a.w / a.h) < 0.01)) {
      // zooming redraws pages one at a time, so allow a moment before giving up
      mixed ||= performance.now(); setTimeout(layout, 300);
      if (performance.now() - mixed > 3000) throw new Error('page sizes the grid cannot follow');
      return false;
    }
    mixed = 0;
    let gap = a.w > a.h ? a.h * 0.01225 : a.w * 0.01225;
    for (let i = 1; i < live.length; i++) { const d = live[i].top - live[i - 1].top - live[i - 1].h; if (d > 0 && d < a.h * 0.05) gap = d; }
    const t0 = gap / 2, k = full / (a.h + gap);
    if (!m || Math.abs(m.full - full) > 2) scanned.clear();
    for (const q of live) scanned.set(Math.round(q.top), q.w > q.h);
    const even = live.every(q => like(q, a)) && [...scanned.values()].every(f => f === (a.w > a.h)) && Math.abs(k - Math.round(k)) * (a.h + gap) < 3;
    // portrait size of the document's paper; a sideways page is the same sheet turned
    const w = even ? a.w : Math.min(a.w, a.h), h = even ? a.h : Math.max(a.w, a.h);
    const r0 = a.p.getBoundingClientRect(), t = tr(a.p);
    const mid = r0.left - t[0] - er.left + a.w / 2, base = r0.top - t[1] - er.top + V() - a.top + t0;
    const nav = $('.navigation-widget')?.getBoundingClientRect(), left = nav && nav.right > er.left + 40 ? nav.right - er.left + 4 : 0;
    const room = ed.clientWidth - left, cols = Math.max(1, Math.floor((room - 8 + GAP) / (w + GAP)));
    const x0 = left + Math.max(4, (room - cols * w - (cols - 1) * GAP) / 2);

    // which way round each page is, from the top of the document down
    if (!even && m && order.length && Math.abs(m.w - w) < 2) {
      // pages added or removed while typing: shift the ones after the cursor along
      const k = Math.round((full - m.full) / (h + gap)), c = cursor(), y = c && pos(c);
      if (k && y != null && T.length && Math.abs(full - m.full - k * (h + gap)) < 3) {
        const i = at(y);
        if (k > 0) order.splice(i, 0, ...new Array(k).fill(false));
        else for (let q = k; q < 0; q++) { const z = order.indexOf(false, i); if (z >= 0) order.splice(z, 1); }
      }
    }
    let turned = [], fits = true;
    if (even) turned = new Array(Math.max(1, Math.round(k))).fill(false);
    else {
      const find = y => { for (const d of [0, -1, 1, -2, 2]) if (scanned.has(Math.round(y) + d)) return scanned.get(Math.round(y) + d); };
      let y = t0, tops = [];
      while (y < full + t0 - gap - 5 && turned.length < 5000) {
        const f = find(y) ?? order[turned.length] ?? false; tops.push(y); turned.push(f); y += (f ? w : h) + gap;
      }
      fits = Math.abs(y - t0 - full) < 4 && live.every(q => tops.some(z => Math.abs(z - q.top) < 4));
      order = turned;
    }
    const sig = [w, h, gap, cols, x0, mid, turned.length, even ? '' : turned.map(Number).join('')].map(v => typeof v === 'number' ? v.toFixed(1) : v).join('|');
    if (sig !== G.sig) {
      G.sig = sig; T = []; rows = [];
      let y = t0, gy = t0, c = 0, tall = 0;
      const next = () => { rows[rows.length - 1].h = tall; gy += tall + gap; c = 0; tall = 0; };
      for (const f of turned) {
        const pw = f ? h : w, ph = f ? w : h, span = Math.min(cols, Math.ceil((pw + GAP) / (w + GAP)));
        if (c && c + span > cols) next();
        if (!c) rows.push({gy, top: y, h: 0});
        const cell = span * w + (span - 1) * GAP;
        T.push({top: y, w: pw, h: ph, nl: mid - pw / 2, gx: cols === 1 ? mid - pw / 2 : Math.max(4, x0 + c * (w + GAP) + (cell - pw) / 2), gy, row: rows.length - 1});
        tall = Math.max(tall, ph); c += span; y += ph + gap;
      }
      next();
    }
    m = {w, h, gap, t0, full, base, even, n: T.length, low: Math.min(...rows.map(q => q.h)) + gap, high: Math.max(...T.map(q => q.h)) + gap};
    G.cols = cols; G.m = m; G.T = T; G.rows = rows;
    const last = rows[rows.length - 1], tallAll = last.gy - t0 + last.h + gap;
    const key = cols + ':' + w + ':' + m.low;
    if (key !== G.key) { G.key = key; onScroll(); setTimeout(() => ed.dispatchEvent(new Event('scroll')), 0); }
    if (fits) scans.n = 0; else if (!scanning && G.on) { clearTimeout(scanT); scanT = setTimeout(scan, 350); }
    const text = `.kix-rotatingtilemanager,.kix-scrollareadocumentplugin{height:${tallAll}px!important}
      .kix-rotatingtilemanager{overflow:visible!important}.kix-appview-editor{overflow-x:hidden!important;${off ? `height:calc(100vh - ${off}px)!important` : ''}}
      [data-press] :is(.docos-anchoreddocoview,${FLOAT}),[data-press] :is(.docos-anchoreddocoview,${FLOAT}) *{pointer-events:none!important}
      .docos-anchoreddocoview:not(.docos-docoview-active){visibility:hidden!important}.docs-vertical-ruler{opacity:0!important;pointer-events:none!important}
      ${off ? `.left-sidebar-container,.left-sidebar-container-content,.navigation-widget{max-height:calc(100vh - ${off}px)!important}.navigation-widget-content{max-height:calc(100vh - ${off + 56}px)!important}` : ''}`;
    if (css.textContent !== text) css.textContent = text;
    return true;
  };
  // Pages only exist near the visible area, so a document with sideways pages is walked through once to learn their order
  const scan = async () => {
    if (scanning || !G.on || !m) return;
    if (scans.full !== m.full) scans = {full: m.full, n: 0};
    if (++scans.n > 3) { disable(); say('Page grid is off: this document has page sizes the grid cannot follow'); return; }
    scanning = true;
    for (let y = 0; G.on && m && y < m.full; y += need() * 0.6) {
      told = y; ed.dispatchEvent(new Event('scroll'));
      // wait only until Docs has drawn the pages around here
      for (let k = 0; k < 8; k++) {
        await new Promise(f => { const t = setTimeout(f, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(f, 0); }); });
        if (!G.on || pages().some(p => top(p) <= y + 10 && top(p) + p.offsetHeight + 20 >= y)) break;
      }
      layout();
    }
    scanning = false; told = null; if (!G.on || !m) return;
    onScroll(); ed.dispatchEvent(new Event('scroll')); layout();
  };
  const seekIn = (list, f) => { let a = 0, b = list.length - 1; while (a < b) { const c = (a + b + 1) >> 1; if (f(list[c])) a = c; else b = c - 1; } return a; };
  // Move pages by whole screen pixels only, or Chrome blurs the text
  const snap = v => Math.round(v * devicePixelRatio) / devicePixelRatio;
  const shift = i => { const g = T[i]; return [snap(g.gx - g.nl), snap(g.gy - g.top)]; };
  const idx = p => { const y = top(p); return seekIn(T, g => g.top <= y + 4); };
  const at = y => seekIn(T, g => m.base + g.top - m.t0 <= y);
  const row0 = () => seekIn(rows, q => m.base + q.gy - m.t0 <= V());
  const rowTop = () => rows[row0()].top - m.t0;
  // gap between the real scroll position and the one reported to Docs
  // Docs only learns of a scroll from the scroll event, so report the old position until then
  const reported = () => told ?? rep;
  const onScroll = () => { if (G.on && m) rep = rowTop(); };
  const lag = () => V() - reported();
  const place = (e, i, dx = 0) => {
    const [x0, y] = shift(i), x = snap(x0 + dx), v = `${x.toFixed(4)}px ${y.toFixed(4)}px`;
    if (e.__gv !== v || !e.style.translate) { e.__gv = v; e.style.translate = v; }
  };
  const pos = e => {
    const t = /translate\([-\d.]+px,\s*([-\d.]+)px\)/.exec(e.style.transform);
    return t ? +t[1] : e.style.top.endsWith('px') ? parseFloat(e.style.top) : null;
  };
  // Docs draws image handles, toolbars, link previews and so on above the pages, so move each with its page
  const FLOAT = '.docs-bubble,.appsElementsPositionedSurfaceContainer', SKIP = '.gr_no_print,.kix-scrollareadocumentplugin,.kix-discussion-plugin,.kix-scrollbararea';
  const moved = new Set(), rulers = new Set();
  let seen = new Set();
  const reset = e => { e.style.translate = ''; delete e.__gv; };
  const put = (e, y, dx) => { moved.add(e); seen.add(e); place(e, at(y), dx); };
  const fit = (e, left, i) => {
    const over = left + shift(i)[0] + e.offsetWidth - (ed.clientWidth - 8);
    return over > 0 ? -over : 0;
  };
  // Comments go beside the page they belong to, over a neighbour if need be, but not over the text itself
  const beside = (e, left, i) => {
    if (G.cols === 1) return fit(e, left, i);
    const g = T[i], w = e.offsetWidth, end = ed.clientWidth - 8, slack = g.w * 0.11;
    const right = Math.min(g.gx + g.w + 4, end - w), before = Math.max(4, g.gx - w - 4);
    const over = [g.gx + g.w - right, before + w - g.gx];
    return (over[0] <= slack || over[0] <= over[1] ? right : before) - left - shift(i)[0];
  };
  const overlays = () => {
    seen = new Set();
    const walk = (e, y0, box) => {
      if (e === tm || e.matches(SKIP)) return;
      if (e.matches('.docos-emoji-picker-plugin')) { for (const c of e.children) walk(c, pos(e) || 0, box); return; }
      const y = pos(e);
      if (y !== null) {
        const yy = box ?? y + y0;
        put(e, yy, e.matches(FLOAT) ? fit(e, parseFloat(e.style.left) || 0, at(yy)) : 0); return;
      }
      // an image's handles must stay together even when some fall outside the page
      const b = [...e.children].find(c => c.matches('.docs-squarehandleselectionbox-border'));
      const mid = b ? parseFloat(b.style.top) + (parseFloat(b.style.height) || 0) / 2 : box;
      for (const c of e.children) walk(c, y0, mid);
    };
    for (const c of ed.children) walk(c, 0);
    const d = ed.querySelector('.kix-discussion-plugin');
    if (d) for (const c of d.querySelectorAll('.docos-anchoreddocoview')) {
      const y = pos(c); if (y === null) continue;
      const i = at(y + (parseFloat(d.style.top) || 0)), left = (parseFloat(d.style.left) || 0) + (parseFloat(c.style.left) || 0);
      put(c, y + (parseFloat(d.style.top) || 0), beside(c, left, i));
    }
    for (const e of moved) if (!seen.has(e)) { reset(e); moved.delete(e); }
  };
  const layout = () => {
    if (!G.on) return;
    if (!tm.isConnected || !ed.isConnected || !clip.isConnected) { rebuilt(); return; }
    try { if (!measure()) return; } catch (e) { disable(); say('Page grid is off: this document has ' + e.message); return; }
    pages().forEach(p => place(p, idx(p)));
    overlays();
    if (Math.abs(parseFloat(ed.style.height) - need()) < 3) tries = 0;
    else if (!telling && tries < 6) { tries++; telling = setTimeout(tell, 250); }
    const c = cursor();
    const ruler = $('.docs-horizontal-ruler');
    if (ruler && c && pos(c) !== null) { const x = shift(at(pos(c)))[0].toFixed(1) + 'px'; for (const k of ruler.children) if (k.style.translate !== x) { k.style.translate = x; rulers.add(k); } }
    chase();
    const at0 = c && /translate\(([-\d.]+)px,\s*([-\d.]+)px/.exec(c.style.transform);
    if (at0) {
      // sideways shifts of the whole page (opening a panel) are not the cursor moving
      const now = m.w + ':' + Math.round(at0[1] - T[at(+at0[2])].nl) + ':' + Math.round(at0[2]);
      if (now !== lastCur) {
        const zoomed = lastCur && lastCur.split(':')[0] !== String(m.w); lastCur = now; movedAt = performance.now();
        if (!drag && !zoomed && movedAt - Math.max(act, seek) < 1500) reveal(c);
      }
    }
    const f = $('.docs-texteventtarget-iframe');
    try {
      const d = f?.contentDocument;
      if (d && !typed.has(d)) { typed.add(d); for (const k of ['keydown', 'input', 'paste']) d.addEventListener(k, () => { act = performance.now(); }, true); }
    } catch {}
  };
  const rebuilt = () => { disable(); let k = 0; const t = setInterval(() => { if (G.on || ++k > 20) clearInterval(t); else if ($('.kix-rotatingtilemanager .kix-page-paginated')) { clearInterval(t); enable(); paint(); } }, 300); };
  const need = () => (Math.ceil(H() / m.low) + 1) * G.cols * m.high;
  // Docs draws only the pages it thinks fit its window, so report a window tall enough for every visible row
  const tell = () => {
    telling = 0; if (!G.on || !m) return;
    const de = document.documentElement, fake = innerHeight + need() - H();
    Object.defineProperty(de, 'clientHeight', {configurable: true, get: () => fake});
    window.dispatchEvent(new Event('resize'));
    setTimeout(() => {
      delete de.clientHeight; if (!G.on) return;
      off = fake - parseFloat(ed.style.height); layout(); ed.dispatchEvent(new Event('scroll'));
    }, 200);
  };
  const reveal = c => {
    const y = pos(c); if (y === null) return;
    const g = y + shift(at(y))[1], v = V(), h = H();
    if (g < v - h || g > v + 2 * h) setV(Math.max(0, g - 110));
    else if (g < v + 10) setV(Math.max(0, g - 60)); else if (g > v + h - 40) setV(g - h + 90);
  };

  // Docs scrolls just far enough to show something (a search hit, say), so work out what it wants seen
  const follow = (v, from) => {
    if (v < 2) { setV(0); return; }
    // a whole number of rows means Docs is putting the old position back, as after version history
    const back = rows.find(q => Math.abs(q.top - m.t0 - v) < 2);
    if (back) { setV(back.gy - m.t0); return; }
    if (Math.abs(v - from) < 2) return;
    const y = v >= from ? v + need() - 70 : v + 70, g = y + shift(at(y))[1];
    if (g > V() + 60 && g < V() + H() - 60) return;
    setV(Math.max(0, g - H() / 2));
  };
  // It scrolls in small steps, so play along until it stops and only then move the page
  const steer = v => {
    if (scanning) return;
    if (told === null) { from = reported(); hit = null; }
    told = Math.max(0, Math.min(v, m.full)); clearTimeout(settle);
    requestAnimationFrame(() => ed.dispatchEvent(new Event('scroll')));
    settle = setTimeout(() => {
      const t = told; told = null; if (!G.on || !m) return;
      if (hit && performance.now() - seek < 4000) goHit(); else follow(t, from);
      ed.dispatchEvent(new Event('scroll'));
    }, 180);
  };
  let from = 0;
  // Bring one spot (page i, y pixels down it) into view, unless it is comfortably there already
  const show = (i, y) => {
    const g = m.base + T[i].gy - m.t0 + y, v = V(), h = H();
    if (g < v + 90 || g > v + h - 70) setV(Math.max(0, g - h / 3));
  };
  // A comment box takes focus before it has been moved to its page, and Chrome would scroll to the old spot
  const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (o) { return focus.call(this, G.on && ed?.contains(this) ? {...o, preventScroll: true} : o); };
  // Search: Docs paints the current match in this green, which gives its exact position
  const GREEN = '#6dd58c', CP = CanvasRenderingContext2D.prototype, fill = CP.fill, PP = Path2D.prototype;
  let seek = 0, hit = null, hitT = 0, sel = '', card = null;
  for (const k of ['moveTo', 'rect']) {
    const f = PP[k];
    PP[k] = function (x, y) { if (this.__y === undefined) this.__y = y; return f.apply(this, arguments); };
  }
  const goHit = () => { clearTimeout(hitT); hitT = setTimeout(() => { if (G.on && m && hit) show(hit.page, hit.y); }, 60); };
  CP.fill = function (a) {
    if (G.on && m && a instanceof Path2D && a.__y !== undefined && this.fillStyle === GREEN) {
      const pg = this.canvas.closest?.('.kix-page-paginated');
      if (pg) {
        const t = this.getTransform(), y = (t.d * a.__y + t.f) * pg.offsetHeight / this.canvas.height;
        hit = {page: idx(pg), y}; if (performance.now() - seek < 4000) goHit();
      }
    }
    return fill.apply(this, arguments);
  };
  const outside = e => { if (G.on && e.target instanceof Element && !ed.contains(e.target) && e.target !== btn) return true; };
  window.addEventListener('input', e => { if (outside(e)) { hit = null; seek = performance.now(); } }, true);
  for (const k of ['keydown', 'click']) window.addEventListener(k, e => {
    if (!outside(e)) return;
    seek = performance.now(); if (hit && e.target.closest('.docs-findinput-container,.docs-findandreplacedialog,[role=dialog],[class*=find]')) setTimeout(goHit, 250);
  }, true);
  // Spell check, comment lists and the like select text or open a comment: follow those too
  const chase = () => {
    const c = ed.querySelector('.docos-anchoreddocoview.docos-docoview-active');
    if (c !== card) { card = c; if (c && !drag) { const y = pos(c); if (y !== null) { const yy = y + (parseFloat(ed.querySelector('.kix-discussion-plugin').style.top) || 0), i = at(yy); show(i, yy - m.base - T[i].top + m.t0); } } }
    const on = pages().map(p => [p, p.querySelector('.kix-canvas-tile-selection svg > *')]).filter(a => a[1]);
    if (on.length !== 1) { sel = ''; return; }
    const [p, q] = on[0], b = q.getBoundingClientRect(), a = p.getBoundingClientRect(), k = idx(p) + ':' + Math.round(b.top - a.top) + ':' + Math.round(b.left - a.left);
    if (k !== sel && b.height && performance.now() - seek < 1500) {
      const r = ed.getBoundingClientRect();
      if (b.top < r.top || b.top > r.top + H() - 20) show(idx(p), b.top - a.top);
    }
    sel = k;
  };
  // Safety net: if the cursor lands on a different page from the click, stop
  const check = p => {
    const c = clip && cursor(), y = c && pos(c);
    if (!G.on || !m || !p || y == null || c.style.transform === p.was) return;
    if (at(y) === p.page) strikes = 0; else if (++strikes > 2) { strikes = 0; disable(); try { localStorage.removeItem(KEY); } catch {} say('Page grid turned off: clicks are landing on the wrong page'); }
  };
  const native = (x, y) => {
    let best, bd = 1e9;
    for (const p of pages()) {
      const r = p.getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      if (d < bd) { bd = d; best = p; }
    }
    const [dx, dy] = tr(best); return [x - dx, y - dy, idx(best)];
  };
  // Holding a drag at the top or bottom edge keeps scrolling and extends the selection
  const creep = () => {
    if (!drag || !edge || !G.on) { clearInterval(edgeT); edgeT = 0; return; }
    const v = V(); setV(v + edge * 24); if (V() === v) return;
    setTimeout(() => {
      if (!drag || !last) return;
      const r = ed.getBoundingClientRect(), x = last.clientX, y = Math.min(r.top + H() - 3, Math.max(r.top + 3, last.clientY));
      (document.elementFromPoint(x, y) || ed).dispatchEvent(new MouseEvent('mousemove', {bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, buttons: 1}));
    }, 30);
  };
  // Docs opens its right-click menu where it thinks the pointer is, so bring it back to the real place
  const menuTo = (x, y) => {
    const shown = () => [...document.querySelectorAll('body > .goog-menu')].filter(q => q.offsetWidth && q.style.visibility !== 'hidden');
    const before = new Set(shown()), t0 = performance.now(); let q = null;
    const step = () => {
      q ||= shown().find(a => !before.has(a));
      if (q && q.offsetWidth) {
        const w = q.offsetWidth, h = q.offsetHeight;
        q.style.left = Math.max(4, Math.min(x, innerWidth - w - 4)) + 'px';
        q.style.top = (y + h < innerHeight - 4 ? y : Math.max(4, y - h > 4 ? y - h : innerHeight - h - 4)) + 'px';
      }
      if (performance.now() - t0 < 700) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const letGo = () => { drag = false; edge = 0; ed?.removeAttribute('data-press'); };
  const release = (x, y) => tm.dispatchEvent(new MouseEvent('mouseup', {bubbles: true, cancelable: true, view: window, clientX: x, clientY: y}));
  let heard = false; document.addEventListener('mouseup', () => { heard = true; });
  const onMouse = e => {
    if (e.type === 'mousedown' || e.type === 'click') act = performance.now();
    if (!G.on || !m || !(e.target instanceof Element)) return;
    if (drag && e.type === 'mousemove' && !e.buttons && e.isTrusted) {
      // the button was let go outside the window
      release(e.clientX, e.clientY); letGo();
    }
    const t = e.target, r0 = ed.getBoundingClientRect();
    const onPage = t === ed ? e.clientX < r0.left + ed.clientWidth : ed.contains(t) && !t.closest(FLOAT + ',.gr_no_print,.kix-discussion-plugin,.docos-emoji-picker-plugin,.kix-scrollbararea,.docs-border-selection-button-normal');
    if (!onPage && !drag) return;
    if (e.type === 'mousedown') { drag = true; ed.setAttribute('data-press', ''); }
    if (e.type === 'mouseup') {
      letGo();
      // something else on the page may swallow this, which would leave Docs selecting text
      if (e.isTrusted) { heard = false; const {clientX, clientY} = e; setTimeout(() => { if (!heard && G.on) release(clientX, clientY); }, 0); }
    }
    if (e.type === 'mousemove' && drag) {
      last = {clientX: e.clientX, clientY: e.clientY};
      edge = e.clientY > r0.top + H() - 15 ? 1 : e.clientY < r0.top + 15 ? -1 : 0;
      if (edge && !edgeT) edgeT = setInterval(creep, 60);
    }
    if (e.type === 'contextmenu') menuTo(e.clientX, e.clientY);
    let [x, y, page] = native(e.clientX, e.clientY); y += lag();
    if (e.type === 'mousedown') press = e.button === 0 && !e.shiftKey ? {page, x: e.clientX, y: e.clientY, was: cursor()?.style.transform} : null;
    if (e.type === 'mouseup' && press && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 4) { const p = press; setTimeout(() => check(p), 60); }
    // Change what Docs reads from the event; other extensions still see the real position
    const X = {clientX: x, x, pageX: x + scrollX, clientY: y, y, pageY: y + scrollY};
    for (const k in X) Object.defineProperty(e, k, {configurable: true, get: () => X[k]});
  };
  ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'click', 'dblclick', 'contextmenu', 'dragstart', 'dragenter', 'dragover', 'drop', 'dragend']
    .forEach(t => window.addEventListener(t, onMouse, true));

  const onTransition = e => { if (e.target instanceof Element && e.target.closest('.left-sidebar-container')) layout(); };
  const enable = () => {
    ed = $('.kix-appview-editor'); tm = ed?.querySelector('.kix-rotatingtilemanager'); clip = ed?.querySelector('.kix-appview-clipped-ui-elements-container');
    if (!ed || !tm || !clip || !tm.querySelector('.kix-page-paginated')) { say('Page grid needs a normal document in Pages view'); return false; }
    css = document.createElement('style'); document.head.append(css);
    const was = V();
    G.on = true; layout();
    if (G.on && !m) disable();
    if (!G.on) { say('Page grid could not start: try again in a moment'); return false; }
    Object.defineProperties(ed, {
      scrollTop: {configurable: true, get: reported,
        set: v => { layout(); if (m && performance.now() - movedAt > 600) steer(v); }},
      clientHeight: {configurable: true, get: need},
      scrollHeight: {configurable: true, get: () => m.full + m.base + 100}
    });
    tm.getBoundingClientRect = () => {
      const r = Element.prototype.getBoundingClientRect.call(tm);
      // Grammarly asks too, and needs the true position
      const other = (new Error().stack || '').split('\n')[2]?.includes('chrome-extension://');
      return new DOMRect(r.x, r.y + (m && !other ? lag() : 0), r.width, r.height);
    };
    ed.addEventListener('scroll', onScroll, true); onScroll();
    mo = new MutationObserver(layout);
    mo.observe(ed, {subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class']});
    ro = new ResizeObserver(layout); ro.observe(ed);
    document.addEventListener('transitionend', onTransition, true);
    window.dispatchEvent(new Event('resize')); ed.dispatchEvent(new Event('scroll'));
    setV(rows[T[at(was + m.base)].row].gy - m.t0);
    return true;
  };
  const disable = () => {
    const keep = m ? rowTop() : V();
    G.on = false; mo?.disconnect(); ro?.disconnect(); css?.remove(); letGo(); lastCur = '';
    if (ed) ['scrollTop', 'clientHeight', 'scrollHeight'].forEach(k => delete ed[k]);
    ed.removeEventListener('scroll', onScroll, true); G.key = ''; delete tm.getBoundingClientRect; document.removeEventListener('transitionend', onTransition, true);
    [...pages(), ...moved, ...rulers].forEach(reset); moved.clear();
    clearTimeout(settle); told = null; clearTimeout(scanT); scanning = false; G.sig = ''; clearTimeout(telling); telling = tries = off = mixed = 0; m = null;
    const de = document.documentElement, h = innerHeight - 1;
    Object.defineProperty(de, 'clientHeight', {configurable: true, get: () => h});
    window.dispatchEvent(new Event('resize'));
    setTimeout(() => { delete de.clientHeight; window.dispatchEvent(new Event('resize')); setV(keep); ed.dispatchEvent(new Event('scroll')); }, 200);
    paint();
  };
  const btn = document.createElement('button');
  btn.style.cssText = 'position:fixed;left:24px;bottom:20px;z-index:900;padding:7px 12px;border-radius:16px;border:1px solid #c7c7c7;background:#fff;color:#333;font:13px Arial;cursor:pointer';
  const paint = () => { btn.textContent = G.on ? 'Single page' : 'Page grid'; };
  const say = t => { btn.textContent = t; setTimeout(paint, 5000); };
  G.toggle = () => { let ok = false; if (G.on) disable(); else ok = enable(); if (G.on || !ok) try { localStorage.setItem(KEY, G.on ? '1' : ''); } catch {} if (G.on) paint(); };
  btn.addEventListener('mousedown', e => e.preventDefault());
  btn.addEventListener('click', G.toggle);
  document.body.append(btn); paint();
  window.__docsGrid = G;
  let want = ''; try { want = localStorage.getItem(KEY); } catch {}
  if (want) { let k = 0; const t = setInterval(() => { if ($('.kix-page-paginated') || ++k > 40) { clearInterval(t); if (!G.on && k <= 40) G.toggle(); } }, 500); }
})();
