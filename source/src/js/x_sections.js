/* v8 sections: word-fill statement, services directory, approach climb (route over the WebGL terrain), work stack + canvas illustrations, drag scroller, research reveal, separators */
(function () {
  'use strict';
  var D = document, H = D.documentElement, W = window, PB = W.PB = W.PB || {};
  var $ = function (id) { return D.getElementById(id); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t * t * (3 - 2 * t); }
  var NOANIM = H.classList.contains('no-anim') || !!PB.reduce;
  var hasIO = 'IntersectionObserver' in W;
  function mq(q) { return W.matchMedia(q); }
  function onMq(m, fn) { if (m.addEventListener) m.addEventListener('change', fn); else if (m.addListener) m.addListener(fn); }

  /* ---------- 1. statement: words light up as you scroll ---------- */
  function stateFill() {
    var el = $('fill'), sc = $('state'); if (!el || !sc) return;
    
    var words = [];
    (function walk(n) {
      Array.prototype.slice.call(n.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = D.createDocumentFragment();
          c.nodeValue.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) frag.appendChild(D.createTextNode(' '));
            else { var s = D.createElement('span'); s.className = 'w'; s.textContent = t; frag.appendChild(s); words.push(s); }
          });
          n.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(el);
    if (NOANIM) { words.forEach(function (w) { w.classList.add('on'); }); return; }
    var lit = -1;
    PB.scene(sc, { pin: true, fn: function (p) {
      var k = Math.floor(clamp(p / 0.66, 0, 1) * words.length + 0.0001);
      if (k === lit) return; lit = k;
      for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < k);
    } });
  }

  /* ---------- 2. services directory ---------- */
  function services() {
    var list = $('svc-list'); if (!list) return;
    var rows = $$('.x-row', list), tabs = $$('.x-tab'), prev = $('svc-prev');
    var pArt = $('prev-art'), pN = $('prev-n'), pT = $('prev-t'), pP = $('prev-p'), pC = $('prev-cta');
    var desk = mq('(min-width: 980px)'), cur = 0, openI = -1, hoverT = 0;
    function vis() { return rows.filter(function (r) { return !r.hidden; }); }
    function fill(i) {
      var r = rows[i], b = r.querySelector('.x-row-b'), svg = b.querySelector('svg'), btn = b.querySelector('[data-service]');
      pArt.innerHTML = svg.innerHTML; pN.textContent = ('0' + (i + 1)).slice(-2);
      pT.textContent = r.querySelector('.x-t').textContent; pP.innerHTML = b.querySelector('p').innerHTML;
      pC.setAttribute('data-service', btn.getAttribute('data-service'));
      prev.classList.remove('sw'); void prev.offsetWidth; prev.classList.add('sw');
    }
    function sync() {
      var d = desk.matches;
      rows.forEach(function (r, i) {
        var h = r.querySelector('.x-row-h'), on = d ? i === cur : i === openI;
        r.classList.toggle('on', on); r.classList.toggle('open', !d && on);
        if (d) { h.removeAttribute('aria-expanded'); h.removeAttribute('aria-controls'); if (on) h.setAttribute('aria-current', 'true'); else h.removeAttribute('aria-current'); }
        else { h.removeAttribute('aria-current'); h.setAttribute('aria-controls', 'sv' + i); h.setAttribute('aria-expanded', on ? 'true' : 'false'); }
      });
    }
    function select(i, user) {
      if (i < 0 || !rows[i] || rows[i].hidden) return;
      cur = i;
      if (desk.matches) fill(i); else openI = (openI === i && user) ? -1 : i;
      sync();
      if (!desk.matches) setTimeout(function () { if (PB.measure) PB.measure(); }, 80);
    }
    rows.forEach(function (r, i) {
      var h = r.querySelector('.x-row-h');
      h.addEventListener('click', function () { select(i, true); });
      h.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse' || !desk.matches) return;
        clearTimeout(hoverT); hoverT = setTimeout(function () { select(i); }, 70);
      });
      h.addEventListener('pointerleave', function () { clearTimeout(hoverT); });
      h.addEventListener('keydown', function (e) {
        var v = vis(), k = v.indexOf(r), n = null;
        if (e.key === 'ArrowDown') n = v[Math.min(k + 1, v.length - 1)];
        else if (e.key === 'ArrowUp') n = v[Math.max(k - 1, 0)];
        else if (e.key === 'Home') n = v[0];
        else if (e.key === 'End') n = v[v.length - 1];
        if (n) { e.preventDefault(); n.querySelector('.x-row-h').focus(); if (desk.matches) select(parseInt(n.getAttribute('data-i'), 10)); }
      });
    });
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        var f = t.getAttribute('data-f');
        tabs.forEach(function (x) { x.setAttribute('aria-pressed', x === t ? 'true' : 'false'); });
        rows.forEach(function (r) { r.hidden = !(f === 'all' || r.getAttribute('data-g') === f); });
        var v = vis();
        if (!rows[cur] || rows[cur].hidden) { cur = parseInt(v[0].getAttribute('data-i'), 10); if (desk.matches) fill(cur); }
        if (rows[openI] && rows[openI].hidden) openI = -1;
        sync(); if (PB.measure) PB.measure();
      });
    });
    onMq(desk, function () { if (desk.matches) fill(cur); sync(); if (PB.measure) PB.measure(); });
    fill(0); sync();
  }

  /* ---------- 3. approach: climb the terrain ---------- */
  function climb() {
    var sec = $('approach'), svg = $('route'); if (!sec || !svg) return;
    var camps = $$('.x-camp', sec), ts = camps.map(function (c) { return parseFloat(c.getAttribute('data-t')) || 0; });
    var altEl = $('clm-alt'), nameEl = $('clm-name'), names = ['Base camp', 'Camp two', 'Camp three', 'Summit'];
    var NS = 'http://www.w3.org/2000/svg', pts = [], built = false, meG = null, flags = [], act = -1, lastP = 0, pinned = false;
    function el(n, a, p) { var e = D.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
    function place(p) {
      if (!built) return;
      var f = clamp(p, 0, 1) * (pts.length - 1), i = Math.min(Math.floor(f), pts.length - 2), t = f - i, a = pts[i], b = pts[i + 1];
      meG.setAttribute('transform', 'translate(' + lerp(a.x, b.x, t).toFixed(1) + ' ' + lerp(a.y, b.y, t).toFixed(1) + ')');
    }
    function build() {
      if (!PB.world || !PB.world.route) return;
      var w = W.innerWidth, h = W.innerHeight; svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var N = 120, i; pts = []; for (i = 0; i <= N; i++) pts.push(PB.world.route(i / N));
      var d = 'M' + pts.map(function (p) { return p.x.toFixed(1) + ' ' + p.y.toFixed(1); }).join('L');
      if (H.classList.contains('no-gl') && PB.world.contours) { var g = el('g', {}, svg); PB.world.contours().forEach(function (pl) { el('path', { 'class': 'tl', d: pl }, g); }); }
      el('path', { 'class': 'rb', d: d }, svg);
      el('path', { 'class': 'rf', d: d, pathLength: '1' }, svg);
      /* camp labels: pick a spot (side + height) that clears every marker and every label already placed, so nothing collides on narrow screens */
      var qs = ts.map(function (t) { return PB.world.route(t); });
      var busy = qs.map(function (q) { return [q.x - 10, q.y - 10, q.x + 10, q.y + 10]; });
      var lbl = [], hd = $$('.x-climb-head', sec)[0];
      if (hd) { var sr = svg.getBoundingClientRect(), hr = hd.getBoundingClientRect(); busy.push([hr.left - sr.left - 6, hr.top - sr.top - 4, hr.right - sr.left + 6, hr.bottom - sr.top + 8]); }
      flags = ts.map(function (t, k) {
        var q = qs[k], g2 = el('g', { 'class': 'cm', transform: 'translate(' + q.x.toFixed(1) + ' ' + q.y.toFixed(1) + ')' }, svg);
        el('circle', { r: 6 }, g2);
        var label = names[k] || '', tw = label.length * 8.8 + 4, right = q.x > w * 0.6, ys = [4, -16, 24, -34, 44], best = null, s, o;
        for (s = 0; s < 2 && !best; s++) for (o = 0; o < ys.length && !best; o++) {
          var rt = s === 0 ? right : !right, x0 = q.x + (rt ? -14 - tw : 14), x1 = x0 + tw, y0 = q.y + ys[o] - 11, y1 = q.y + ys[o] + 4;
          if (x0 < 6 || x1 > w - 6) continue;
          var clash = function (r) { return !(x1 < r[0] - 4 || x0 > r[2] + 4 || y1 < r[1] - 3 || y0 > r[3] + 3); };
          var hit = busy.some(function (r, j) { return j !== k && clash(r); }) || lbl.some(clash);
          if (!hit) best = { rt: rt, y: ys[o], r: [x0, y0, x1, y1] };
        }
        if (!best) best = { rt: right, y: 4, r: [q.x - 14 - tw, q.y - 7, q.x - 14, q.y + 4] };
        lbl.push(best.r);
        var tx = el('text', { x: best.rt ? -14 : 14, y: best.y, 'text-anchor': best.rt ? 'end' : 'start' }, g2); tx.textContent = label;
        return g2;
      });
      meG = el('g', { 'class': 'me' }, svg); el('circle', { 'class': 'o', r: 10 }, meG); el('circle', { 'class': 'i', r: 5 }, meG);
      built = true; act = -1; setP(lastP);
    }
    function setP(p) {
      lastP = p; place(p);
      var a = 0, k; for (k = 0; k < ts.length; k++) if (p >= ts[k] - 0.1) a = k;
      if (a !== act) {
        act = a;
        camps.forEach(function (c, j) { c.classList.toggle('on', j === a); });
        flags.forEach(function (f, j) { f.classList.toggle('on', j <= a); });
        if (nameEl) nameEl.textContent = names[a] || '';
      }
      if (altEl) altEl.textContent = Math.round(p * 8848).toLocaleString('en-US');
    }
    var sc = PB.scene(sec, { pin: true, fn: setP });
    PB.hooks.push({
      measure: build,
      tick: function () {
        var on = PB.sy > sc.top - 8 && PB.sy < sc.top + sc.h - PB.vh + 8;
        if (on !== pinned) { pinned = on; sec.classList.toggle('pinned', on); }
      }
    });
    if (NOANIM) { camps.forEach(function (c) { c.classList.add('on'); }); }
  }

  /* ---------- 4. work: stacking panels, canvas illustrations, drag scroller ---------- */
  function rngf(s) { return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var HOT = '#FF3B5C', BLUSH = '#F7C9C0', CREAM = '#FFE9DC', LIVE = '#3DDC97', LINE = '#5A2733';
  var MONO = '500 10px "JetBrains Mono",ui-monospace,monospace';
  function glow(c, col, b) { c.shadowColor = col; c.shadowBlur = b; }
  function noGlow(c) { c.shadowBlur = 0; }

  function vGraph(c, w, h, t, st) {
    if (!st.n) {
      var R = rngf(11), L = [1, 6, 9, 8], n = [], e = [], i, li;
      L.forEach(function (cnt, l) { for (i = 0; i < cnt; i++) n.push({ l: l, x: w * (0.1 + l * 0.27) + (R() - 0.5) * w * 0.04, y: h * (0.16 + (i + 0.5) / cnt * 0.62) + (R() - 0.5) * h * 0.03, r: l ? 3 + R() * 2 : 7 }); });
      var idx = function (l) { var o = []; n.forEach(function (q, k) { if (q.l === l) o.push(k); }); return o; };
      for (li = 1; li < 4; li++) idx(li).forEach(function (k) { var P = idx(li - 1), a = P[(R() * P.length) | 0]; e.push([a, k]); if (R() < 0.45) { var b = P[(R() * P.length) | 0]; if (b !== a) e.push([b, k]); } });
      var adj = {}; e.forEach(function (q) { (adj[q[0]] = adj[q[0]] || []).push(q[1]); });
      var path = null;
      (function dfs(k, acc) { if (path) return; if (n[k].l === 3) { path = acc; return; } (adj[k] || []).forEach(function (m) { dfs(m, acc.concat([m])); }); })(0, [0]);
      st.n = n; st.e = e; st.path = path || [0];
    }
    var n = st.n, e = st.e, path = st.path, T = 8, ph = (t % T), hop = 0, prog = 0, i;
    if (ph < 1) { hop = 0; prog = 0; } else if (ph < 5.2) { var q = (ph - 1) / 1.4; hop = Math.min(3, Math.floor(q) + 1); prog = Math.min(1, q - Math.floor(q)); if (q >= 3) { hop = 3; prog = 1; } } else { hop = 3; prog = 1; }
    c.lineWidth = 1; c.strokeStyle = 'rgba(247,201,192,.14)';
    e.forEach(function (q) { c.beginPath(); c.moveTo(n[q[0]].x, n[q[0]].y); c.lineTo(n[q[1]].x, n[q[1]].y); c.stroke(); });
    n.forEach(function (q) { c.fillStyle = 'rgba(247,201,192,.32)'; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 6.2832); c.fill(); });
    var fade = ph > 7 ? 1 - (ph - 7) : 1, lit = [];
    c.save(); c.globalAlpha = fade; glow(c, HOT, 12); c.strokeStyle = HOT; c.lineWidth = 2.4; c.lineCap = 'round';
    for (i = 1; i < path.length; i++) {
      if (i > hop) break;
      var a = n[path[i - 1]], b = n[path[i]], f = (i === hop) ? prog : 1;
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(lerp(a.x, b.x, f), lerp(a.y, b.y, f)); c.stroke();
    }
    noGlow(c);
    for (i = 0; i < path.length; i++) {
      var on = i === 0 || i < hop || (i === hop && prog > 0.98);
      if (!on) continue; var q2 = n[path[i]]; lit.push(q2);
      glow(c, HOT, 16); c.fillStyle = i === 0 ? CREAM : HOT; c.beginPath(); c.arc(q2.x, q2.y, q2.r + 2, 0, 6.2832); c.fill(); noGlow(c);
      c.fillStyle = CREAM; c.font = MONO; c.textAlign = 'center'; c.fillText(i === 0 ? 'QUESTION' : 'HOP ' + i, q2.x, q2.y - q2.r - 9);
    }
    if (hop >= 3 && prog > 0.98) { c.fillStyle = LIVE; c.textAlign = 'left'; c.font = MONO; c.fillText('GROUNDED ANSWER', Math.min(n[path[3]].x - 40, w - 130), h - 34); }
    c.restore();
    c.font = MONO; c.textAlign = 'left'; c.fillStyle = 'rgba(194,173,179,.85)'; c.fillText('KEYWORD SEARCH STOPS AFTER HOP 1', 14, 20);
  }

  function vVoice(c, w, h, t) {
    var langs = ['Hindi', 'Odia', 'Hinglish', 'Bengali', 'English'], slot = 3.2, k = Math.floor(t / slot) % 5, ph = (t % slot) / slot, i;
    c.font = MONO; c.textBaseline = 'middle';
    var cw = (w - 28) / 5;
    langs.forEach(function (l, j) {
      var x = 14 + j * cw, on = j === k;
      c.fillStyle = on ? 'rgba(255,59,92,.28)' : 'rgba(255,255,255,.04)'; c.strokeStyle = on ? HOT : LINE; c.lineWidth = 1;
      c.beginPath(); c.roundRect ? c.roundRect(x + 2, 14, cw - 4, 26, 13) : c.rect(x + 2, 14, cw - 4, 26); c.fill(); c.stroke();
      c.fillStyle = on ? '#fff' : BLUSH; c.textAlign = 'center'; c.fillText(l.toUpperCase(), x + cw / 2, 27);
    });
    var lanes = [{ y: h * 0.40, lab: 'CALLER', a: ph < 0.5 ? Math.sin(ph / 0.5 * Math.PI) : 0, col: BLUSH }, { y: h * 0.72, lab: 'AGENT', a: ph >= 0.5 ? Math.sin((ph - 0.5) / 0.5 * Math.PI) : 0, col: HOT }];
    var N = Math.max(24, Math.floor((w - 100) / 7));
    lanes.forEach(function (L) {
      c.fillStyle = 'rgba(194,173,179,.8)'; c.textAlign = 'left'; c.fillText(L.lab, 14, L.y - 26);
      for (i = 0; i < N; i++) {
        var x = 14 + i * ((w - 28) / N), env = Math.sin(i / N * Math.PI), wob = 0.5 + 0.5 * Math.sin(t * 9 + i * 0.9) * Math.cos(t * 5.3 + i * 0.37), a = 2 + (h * 0.14) * env * wob * L.a;
        c.fillStyle = L.col; c.globalAlpha = 0.35 + 0.65 * L.a; glow(c, L.col, L.a > 0.2 ? 8 : 0);
        c.fillRect(x, L.y - a, Math.max(2, (w - 28) / N - 3), a * 2);
      }
      c.globalAlpha = 1; noGlow(c);
    });
  }

  function vVision(c, w, h, t, st) {
    if (!st.p) {
      var R = rngf(23), p = [], cen = [[.24, .36], [.62, .3], [.78, .66], [.34, .72], [.5, .52]], i, j;
      for (j = 0; j < cen.length; j++) for (i = 0; i < 14; i++) p.push({ c: j, x: cen[j][0] + (R() - 0.5) * 0.2, y: cen[j][1] + (R() - 0.5) * 0.2, ph: R() * 6.28 });
      st.p = p;
    }
    var P = st.p, T = 6, cyc = Math.floor(t / T), ph = (t % T) / T, qc = (cyc * 2 + 1) % 5, q = { x: 0, y: 0 }, i, qi = -1;
    var cnt = 0; for (i = 0; i < P.length; i++) if (P[i].c === qc) { if (cnt === 3) { qi = i; break; } cnt++; }
    function pos(o) { return { x: (o.x + Math.sin(t * 0.6 + o.ph) * 0.008) * w, y: (o.y + Math.cos(t * 0.5 + o.ph) * 0.008) * h }; }
    var Q = pos(P[qi]), d = P.map(function (o, k) { var a = pos(o); return { k: k, d: Math.hypot(a.x - Q.x, a.y - Q.y) }; }).sort(function (a, b) { return a.d - b.d; }).slice(1, 6);
    P.forEach(function (o, k) { var a = pos(o); c.fillStyle = 'rgba(247,201,192,' + (0.28 + (o.c === qc ? 0.12 : 0)) + ')'; c.beginPath(); c.arc(a.x, a.y, 3, 0, 6.2832); c.fill(); });
    var f = clamp((ph - 0.15) / 0.5, 0, 1), fade = ph > 0.9 ? 1 - (ph - 0.9) * 10 : 1;
    c.save(); c.globalAlpha = fade; glow(c, HOT, 10);
    d.forEach(function (n2, j) { var o = pos(P[n2.k]), ff = clamp(f * 5 - j, 0, 1); c.strokeStyle = HOT; c.lineWidth = 1.6; c.beginPath(); c.moveTo(Q.x, Q.y); c.lineTo(lerp(Q.x, o.x, ff), lerp(Q.y, o.y, ff)); c.stroke(); if (ff > 0.98) { c.fillStyle = HOT; c.beginPath(); c.arc(o.x, o.y, 4.5, 0, 6.2832); c.fill(); } });
    noGlow(c); c.strokeStyle = CREAM; c.lineWidth = 1.6; c.beginPath(); c.arc(Q.x, Q.y, 8 + Math.sin(t * 5) * 1.5, 0, 6.2832); c.stroke();
    c.fillStyle = CREAM; c.beginPath(); c.arc(Q.x, Q.y, 3.5, 0, 6.2832); c.fill();
    c.font = MONO; c.textAlign = 'left'; c.fillText('QUERY', Q.x + 14, Q.y - 10);
    c.restore();
    c.font = MONO; c.textAlign = 'left'; c.fillStyle = 'rgba(194,173,179,.85)'; c.fillText('256-D EMBEDDINGS, NEAREST 5 BY COSINE', 14, 20);
  }

  function vVideo(c, w, h, t, st) {
    if (!st.e) { var R = rngf(31), e = [], i; for (i = 0; i < 120; i++) e.push(0.12 + R() * 0.1 + (i > 70 && i < 84 ? Math.sin((i - 70) / 14 * Math.PI) * 0.62 : 0)); st.e = e; }
    var e = st.e, N = e.length, T = 9, ph = (t % T) / T, play = Math.floor(clamp(ph / 0.86, 0, 1) * (N - 1)), i;
    var fw = (w - 28) / 12, fy = 38, fh = Math.min(h * 0.3, 66);
    for (i = 0; i < 12; i++) {
      var fi = Math.floor(play / (N / 12)) - 11 + i, k = clamp(play - (11 - i) * 5, 0, N - 1), bad = e[Math.round(k)] > 0.5, x = 14 + i * fw;
      c.fillStyle = bad ? 'rgba(255,59,92,.28)' : 'rgba(255,255,255,.05)'; c.strokeStyle = bad ? HOT : LINE; c.lineWidth = bad ? 1.6 : 1;
      c.beginPath(); c.rect(x + 2, fy, fw - 4, fh); c.fill(); c.stroke();
      var px = x + 2 + ((fw - 4) * (0.5 + 0.38 * Math.sin(k * 0.22))), py = fy + fh * (bad ? 0.22 : 0.62 + 0.14 * Math.sin(k * 0.13));
      c.fillStyle = bad ? HOT : BLUSH; c.beginPath(); c.arc(px, py, 3.5, 0, 6.2832); c.fill();
    }
    var gx = 14, gy = fy + fh + 30, gw = w - 28, gh = h - gy - 34;
    c.strokeStyle = 'rgba(247,201,192,.5)'; c.setLineDash([4, 5]); c.lineWidth = 1; var ty = gy + gh * (1 - 0.5 / 0.85); c.beginPath(); c.moveTo(gx, ty); c.lineTo(gx + gw, ty); c.stroke(); c.setLineDash([]);
    c.font = MONO; c.textAlign = 'left'; c.fillStyle = 'rgba(194,173,179,.85)'; c.fillText('RECONSTRUCTION ERROR', gx, gy - 8); c.textAlign = 'right'; c.fillText('THRESHOLD', gx + gw, ty - 6);
    c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath();
    for (i = 0; i <= play; i++) { var xx = gx + i / (N - 1) * gw, yy = gy + gh * (1 - e[i] / 0.85); if (i) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
    glow(c, HOT, 8); c.strokeStyle = e[play] > 0.5 ? HOT : BLUSH; c.stroke(); noGlow(c);
    if (e[play] > 0.5) { c.fillStyle = HOT; c.textAlign = 'center'; c.fillText('FLAGGED', clamp(gx + play / (N - 1) * gw, 50, w - 50), gy + 8); }
  }

  function initViz(cv, fn) {
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var w = 0, h = 0, vis = false, raf = 0, t0 = 0, st = {}, STATIC_T = { graph: 6.2, voice: 1.2, vision: 4.2, video: 6.2 }[cv.getAttribute('data-viz')] || 4;
    function size() {
      var r = cv.getBoundingClientRect(), dpr = Math.min(W.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height));
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); st = {};
    }
    function draw(t) { ctx.clearRect(0, 0, w, h); ctx.textBaseline = 'alphabetic'; fn(ctx, w, h, Math.max(0, t), st); }
    function loop(now) { if (!vis) { raf = 0; return; } draw((now - t0) / 1000); raf = W.requestAnimationFrame(loop); }
    function go() { if (NOANIM) { draw(STATIC_T); return; } if (!raf) { t0 = performance.now(); raf = W.requestAnimationFrame(loop); } }
    size();
    if (hasIO) new IntersectionObserver(function (en) { vis = en[0].isIntersecting; if (vis) go(); }, { threshold: 0.05 }).observe(cv); else { vis = true; go(); }
    if ('ResizeObserver' in W) new ResizeObserver(function () { size(); if (!raf) draw(STATIC_T); }).observe(cv);
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { if (!raf) draw(STATIC_T); });
  }

  function work() {
    var cases = $$('.x-case'), stack = $('stack');
    if (cases.length && stack) {
      var tops = [], hs = [], lastK = [], stick = mq('(min-width: 980px) and (min-height: 780px)');
      var meas = function () { cases.forEach(function (c, i) { tops[i] = parseFloat(getComputedStyle(c).top) || 0; hs[i] = c.offsetHeight; }); };
      PB.hooks.push({
        measure: meas,
        tick: function () {
          if (!stick.matches || NOANIM) return;
          var sr = stack.getBoundingClientRect(); if (sr.bottom < -60 || sr.top > PB.vh + 60) return;
          for (var i = 0; i < cases.length - 1; i++) {
            var r = cases[i + 1].getBoundingClientRect(), k = clamp(1 - (r.top - tops[i + 1]) / Math.max(hs[i] * 0.85, 1), 0, 1);
            if (Math.abs(k - (lastK[i] || 0)) > 0.004) { lastK[i] = k; cases[i].style.setProperty('--k', k.toFixed(3)); }
          }
        }
      });
      meas();
    }
    var fns = { graph: vGraph, voice: vVoice, vision: vVision, video: vVideo };
    $$('canvas[data-viz]').forEach(function (cv) { var f = fns[cv.getAttribute('data-viz')]; if (f) initViz(cv, f); });

    var more = $('more'); if (!more) return;
    var drag = null, sup = false, raf = 0;
    function stopInertia() { if (raf) { W.cancelAnimationFrame(raf); raf = 0; more.classList.remove('drag'); } }
    more.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      stopInertia(); drag = { x: e.clientX, s: more.scrollLeft, moved: false, id: e.pointerId, v: 0, lx: e.clientX, lt: performance.now() };
    });
    W.addEventListener('pointermove', function (e) {
      if (!drag) return; var dx = e.clientX - drag.x;
      if (!drag.moved && Math.abs(dx) > 5) { drag.moved = true; more.classList.add('drag'); try { more.setPointerCapture(drag.id); } catch (_) {} }
      if (drag.moved) {
        more.scrollLeft = drag.s - dx; var now = performance.now();
        drag.v = (drag.lx - e.clientX) / Math.max(now - drag.lt, 1); drag.lx = e.clientX; drag.lt = now;
      }
    });
    function end() {
      if (!drag) return; var d = drag; drag = null;
      if (!d.moved) return;
      sup = true; setTimeout(function () { sup = false; }, 80);
      var v = clamp(d.v * 16, -60, 60);
      (function step() { if (Math.abs(v) < 0.4) { raf = 0; more.classList.remove('drag'); return; } more.scrollLeft += v; v *= 0.94; raf = W.requestAnimationFrame(step); })();
    }
    W.addEventListener('pointerup', end); W.addEventListener('pointercancel', end);
    more.addEventListener('click', function (e) { if (sup) { e.preventDefault(); e.stopPropagation(); } }, true);
    more.addEventListener('dragstart', function (e) { e.preventDefault(); });
    function by(dir) { var c = more.querySelector('.card'), s = (c ? c.getBoundingClientRect().width : 280) + 16; more.scrollBy({ left: dir * s, behavior: NOANIM ? 'auto' : 'smooth' }); }
    var pv = $('more-prev'), nx = $('more-next');
    if (pv) pv.addEventListener('click', function () { by(-1); });
    if (nx) nx.addEventListener('click', function () { by(1); });
    more.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); by(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); by(-1); } });
  }

  /* ---------- 5. research: the reported number collapses to the baseline ---------- */
  function research() {
    var pin = $('resp'), meter = $('meter'); if (!pin || !meter) return;
    var val = $('bar-val'), lbl = $('bar-lbl'), dots = $('dots'), dl = $('dots-l'), ds = [], i, shown = { a: null, n: -1 };
    for (i = 0; i < 29; i++) { var d = D.createElement('i'); dots.appendChild(d); ds.push(d); }
    var pinMode = mq('(min-width: 980px) and (min-height: 700px)'), playing = false, played = false;
    function render(q) {
      var c = ease(clamp((q - 0.2) / 0.38, 0, 1)), w = lerp(99, 60.89, c);
      meter.style.setProperty('--w', w.toFixed(2)); meter.style.setProperty('--lk', '60.89'); meter.style.setProperty('--lo', (1 - clamp((q - 0.5) / 0.1, 0, 1)).toFixed(2));
      var after = q >= 0.58;
      if (after !== shown.a) { shown.a = after; val.textContent = after ? '60.89%' : '~99%'; lbl.textContent = after ? 'After removing the leak' : 'Reported accuracy'; }
      var n = Math.round(clamp((q - 0.62) / 0.3, 0, 1) * 29);
      if (n !== shown.n) { shown.n = n; ds.forEach(function (x, j) { x.classList.toggle('on', j < n); }); dl.textContent = n >= 29 ? '29 models re-tested: none above the baseline' : '29 models re-tested'; }
    }
    render(NOANIM ? 1 : 0);
    if (NOANIM) return;
    PB.scene(pin, { pin: true, fn: function (p) { if (pinMode.matches) render(clamp(p / 0.82, 0, 1)); } });
    function play() {
      if (playing || played || pinMode.matches) return; playing = true;
      var t0 = performance.now(), dur = 3800;
      (function step(now) { var q = clamp((now - t0) / dur, 0, 1); render(q); if (q < 1) W.requestAnimationFrame(step); else { playing = false; played = true; } })(t0);
    }
    if (hasIO) new IntersectionObserver(function (en) { if (en[0].isIntersecting) play(); }, { threshold: 0.6 }).observe(meter);
    onMq(pinMode, function () { if (!pinMode.matches) render(played ? 1 : 0); });
  }

  /* ---------- 6. separators carry the altitude of their position ---------- */
  function separators() {
    var seps = $$('.x-sep[data-sep]'); if (!seps.length) return;
    function lab() {
      var max = Math.max(PB.docH - PB.vh, 1);
      seps.forEach(function (s) {
        var sp = s.querySelector('span'); if (!sp) return;
        var top = s.getBoundingClientRect().top + W.pageYOffset, alt = Math.round(clamp((top - PB.vh * 0.5) / max, 0, 1) * 884.8) * 10;
        sp.textContent = s.getAttribute('data-sep') + ' · ' + alt.toLocaleString('en-US') + ' m';
      });
    }
    PB.hooks.push({ measure: lab });
  }

  /* ---------- FAQ accordion ---------- */
  function faq() {
    var list = D.querySelector('.x-qa-list'); if (!list) return;
    var items = $$('.x-qa', list);
    function set(it, open) {
      it.classList.toggle('open', open);
      var b = it.querySelector('.x-qa-q button'); if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    var btns = items.map(function (it) { return it.querySelector('.x-qa-q button'); });
    items.forEach(function (it, i) {
      var b = btns[i]; if (!b) return;
      b.addEventListener('click', function () { set(it, !it.classList.contains('open')); });
      b.addEventListener('keydown', function (e) {
        var k = e.key, j = -1;
        if (k === 'ArrowDown') j = (i + 1) % btns.length;
        else if (k === 'ArrowUp') j = (i - 1 + btns.length) % btns.length;
        else if (k === 'Home') j = 0;
        else if (k === 'End') j = btns.length - 1;
        if (j > -1) { e.preventDefault(); btns[j].focus(); }
      });
    });
  }

  function toTop() {
    $$('[data-top]').forEach(function (b) { b.addEventListener('click', function () { W.scrollTo({ top: 0, behavior: NOANIM ? 'auto' : 'smooth' }); }); });
  }

  PB.initSections = function () {
    var steps = [stateFill, services, climb, work, research, faq, separators, toTop];
    steps.forEach(function (fn) { try { fn(); } catch (e) { if (W.console) console.error('[sections]', fn.name, e); } });
  };
})();
