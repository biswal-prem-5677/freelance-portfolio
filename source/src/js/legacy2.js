/* Touch-reactive objects: leaf physics on canvas, inertial marquee, scene parallax, 3D desk, separators. */
(function () {
  'use strict';
  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  var abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  /* ---------- one pointer tracker for mouse, pen and touch ---------- */
  var ptr = { x: -9999, y: -9999, vx: 0, vy: 0, last: 0, active: false, poke: false };
  function setPtr(x, y, t) {
    var dt = Math.max(8, t - ptr.last);
    if (ptr.active) { ptr.vx = ptr.vx * 0.45 + ((x - ptr.x) / dt * 1000) * 0.55; ptr.vy = ptr.vy * 0.45 + ((y - ptr.y) / dt * 1000) * 0.55; }
    ptr.x = x; ptr.y = y; ptr.last = t; ptr.active = true;
  }
  function endPtr() { setTimeout(function () { ptr.active = false; ptr.x = ptr.y = -9999; ptr.vx = ptr.vy = 0; }, 90); }
  window.addEventListener('pointermove', function (e) { setPtr(e.clientX, e.clientY, e.timeStamp); }, { passive: true });
  window.addEventListener('pointerdown', function (e) { setPtr(e.clientX, e.clientY, e.timeStamp); ptr.poke = true; }, { passive: true });
  window.addEventListener('touchstart', function (e) { var t = e.touches[0]; if (t) { setPtr(t.clientX, t.clientY, e.timeStamp); ptr.poke = true; } }, { passive: true });
  window.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t) setPtr(t.clientX, t.clientY, e.timeStamp); }, { passive: true });
  window.addEventListener('touchend', endPtr, { passive: true });
  window.addEventListener('touchcancel', endPtr, { passive: true });
  document.addEventListener('mouseleave', endPtr);

  /* page scroll acts as a gust of wind and as a kick for the marquee */
  var gust = 0, lastY = window.pageYOffset, scrollKick = 0;
  window.addEventListener('scroll', function () {
    var y = window.pageYOffset, d = y - lastY; lastY = y;
    gust = Math.min(1.6, gust + abs(d) * 0.012);
  }, { passive: true });

  /* ---------- leaf sprites ---------- */
  function makeSprite(c0, c1, c2, edge) {
    var k = 4, cv = document.createElement('canvas'); cv.width = 40 * k; cv.height = 24 * k;
    var g = cv.getContext('2d'); g.scale(k, k);
    var grad = g.createRadialGradient(13, 9, 1, 15, 12, 28);
    grad.addColorStop(0, c0); grad.addColorStop(0.55, c1); grad.addColorStop(1, c2);
    g.beginPath();
    g.moveTo(2, 12); g.bezierCurveTo(2, 5, 10, 1.5, 20, 3.5); g.bezierCurveTo(27, 5, 31, 9.5, 39, 12);
    g.bezierCurveTo(31, 14.5, 27, 19, 20, 20.5); g.bezierCurveTo(10, 22.5, 2, 19, 2, 12); g.closePath();
    g.fillStyle = grad; g.fill();
    g.save(); g.clip();
    g.fillStyle = 'rgba(255,255,190,.24)'; g.beginPath(); g.moveTo(3, 11.4); g.bezierCurveTo(6, 5.5, 13, 3, 20, 3.8); g.bezierCurveTo(27, 5, 30, 9, 38, 11.6); g.closePath(); g.fill();
    g.fillStyle = 'rgba(30,70,0,.2)'; g.beginPath(); g.moveTo(3, 12.6); g.bezierCurveTo(6, 18.5, 13, 21.5, 20, 20.4); g.bezierCurveTo(27, 19, 30, 15, 38, 12.4); g.closePath(); g.fill();
    g.restore();
    g.strokeStyle = edge; g.lineWidth = 0.55; g.stroke();
    g.strokeStyle = 'rgba(40,78,4,.55)'; g.lineWidth = 0.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(1, 12); g.lineTo(37, 12);
    [[9, 6.2], [17, 7], [24.5, 9.3]].forEach(function (p) { g.moveTo(p[0], 12); g.lineTo(p[0] + 6, p[1]); g.moveTo(p[0], 12); g.lineTo(p[0] + 6, 24 - p[1]); });
    g.stroke();
    return cv;
  }
  var SPR = [
    makeSprite('#F3FA68', '#BDE02E', '#6FA01A', '#4C7A0A'),
    makeSprite('#C4E851', '#7DBE24', '#3F7A10', '#2F5E08'),
    makeSprite('#E2F25A', '#A8D22C', '#5E9414', '#46780A')
  ];

  function bez(p, t) {
    var u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return { x: a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], y: a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1] };
  }
  function bezTan(p, t) {
    var u = 1 - t;
    var x = 3 * u * u * (p[1][0] - p[0][0]) + 6 * u * t * (p[2][0] - p[1][0]) + 3 * t * t * (p[3][0] - p[2][0]);
    var y = 3 * u * u * (p[1][1] - p[0][1]) + 6 * u * t * (p[2][1] - p[1][1]) + 3 * t * t * (p[3][1] - p[2][1]);
    return Math.atan2(y, x);
  }
  function angLerp(a, b, t) { var d = ((b - a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; return a + d * t; }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ---------- leaves that fall when flicked or tapped ---------- */
  var fallers = 0;
  function spawnFall(x, y, ang, size) {
    if (reduce || fallers > 22) return;
    var el = document.createElement('div');
    el.className = 'tfall'; el.style.width = size + 'px'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<svg viewBox="0 0 40 24"><use href="#leaf"/></svg>';
    document.body.appendChild(el); fallers++;
    var H = window.innerHeight, endY = H - 26 - Math.random() * 18, dx = (Math.random() * 2 - 1) * 140 + 60;
    var dur = 4200 + Math.random() * 2600;
    function tf(px, py, r) { return 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) rotate(' + r.toFixed(2) + 'rad)'; }
    var spin = (Math.random() < 0.5 ? -1 : 1) * (2.4 + Math.random() * 2);
    var frames = [
      { transform: tf(x, y, ang), offset: 0 },
      { transform: tf(x + dx * 0.25 - 40, y + (endY - y) * 0.3, ang + spin * 0.3), offset: 0.3 },
      { transform: tf(x + dx * 0.55 + 36, y + (endY - y) * 0.62, ang + spin * 0.65), offset: 0.62 },
      { transform: tf(x + dx * 0.8 - 18, y + (endY - y) * 0.86, ang + spin * 0.9), offset: 0.86 },
      { transform: tf(x + dx, endY, ang + spin), offset: 1 }
    ];
    var anim = el.animate(frames, { duration: dur, easing: 'cubic-bezier(.35,.1,.55,1)', fill: 'forwards' });
    anim.onfinish = function () {
      setTimeout(function () { el.style.transition = 'opacity 1.2s'; el.style.opacity = '0'; setTimeout(function () { el.remove(); fallers--; }, 1300); }, 2600);
    };
  }

  /* ---------- branch with spring leaves ---------- */
  var branches = [];
  var windT = 0;
  function Branch(cv, cfg) {
    var self = this;
    this.cv = cv; this.ctx = cv.getContext('2d'); this.cfg = cfg; this.vis = true; this.dpr = 1; this.k = 1;
    this.stems = []; this.leaves = [];
    var R = rng(cfg.seed || 7);
    cfg.stems.forEach(function (sd, si) {
      var st = { p: sd.p, w0: sd.w0, w1: sd.w1, sa: 0, sv: 0, pts: [], kk: sd.k || 1 };
      for (var i = 0; i <= 26; i++) { var t = i / 26, q = bez(sd.p, t); st.pts.push({ x: q.x, y: q.y, t: t }); }
      self.stems.push(st);
      for (var k = 0; k < sd.leaves; k++) {
        var t2 = k === sd.leaves - 1 ? 1 : 0.1 + 0.86 * (k + R() * 0.6) / sd.leaves;
        var q2 = bez(sd.p, t2), ta = bezTan(sd.p, t2);
        var side = (k % 2 ? 1 : -1), base;
        if (t2 === 1) base = ta; else base = ta + side * (0.62 + R() * 0.55);
        base = angLerp(base, PI / 2 + (R() - 0.5) * 0.7, sd.g == null ? 0.4 : sd.g);
        var len = lerp(sd.s0, sd.s1, R()) * (1 - 0.22 * t2);
        self.leaves.push({ si: si, t: t2, px: q2.x, py: q2.y, base: base, len: len, v: Math.floor(R() * 3), back: R() < 0.34,
          a: 0, w: 0, ph: R() * 6.28, fr: 0.8 + R() * 0.7, gone: false, regrow: 0, g: 1, cx: 0, cy: 0, ang: 0 });
      }
    });
    this.leaves.sort(function (a, b) { return (b.back ? 1 : 0) - (a.back ? 1 : 0); });
    this.resize();
    if (hasIO) new IntersectionObserver(function (en) { self.vis = en[0].isIntersecting; if (self.vis) kick(); }, { rootMargin: '80px' }).observe(cv);
    if ('ResizeObserver' in window) new ResizeObserver(function () { self.resize(); }).observe(cv); else window.addEventListener('resize', function () { self.resize(); });
  }
  Branch.prototype.resize = function () {
    var w = this.cv.clientWidth || 300; this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.width = Math.round(w * this.dpr); this.cv.height = Math.round(w * this.cfg.h / this.cfg.w * this.dpr);
    this.k = w / this.cfg.w; this.draw();
  };
  Branch.prototype.pose = function (lf) {
    var st = this.stems[lf.si], a = st.sa * lf.t, p0 = st.p[0];
    var dx = lf.px - p0[0], dy = lf.py - p0[1], c = cos(a), s = sin(a);
    lf.cx = p0[0] + dx * c - dy * s; lf.cy = p0[1] + dx * s + dy * c; lf.ang = lf.base + a + lf.a;
  };
  Branch.prototype.step = function (dt, now) {
    var cfg = this.cfg, r = this.cv.getBoundingClientRect(), kx = this.cfg.w / (r.width || 1);
    var px = (ptr.x - r.left) * kx, py = (ptr.y - r.top) * kx, vx = ptr.vx * kx, vy = ptr.vy * kx;
    var near = ptr.active && px > -80 && px < cfg.w + 80 && py > -80 && py < cfg.h + 80;
    var wind = reduce ? 0 : (sin(windT * 0.9) * 0.5 + sin(windT * 0.37 + 1.3) * 0.35 + sin(windT * 2.3) * 0.15);
    var amp = 1 + gust * 1.6;
    var poke = ptr.poke && near;
    var i, st, lf;
    for (i = 0; i < this.stems.length; i++) {
      st = this.stems[i];
      var f = -14 * st.sa - 2.3 * st.sv + wind * 0.55 * amp * st.kk;
      if (near) {
        for (var j = 4; j < st.pts.length; j += 3) {
          var pt = st.pts[j], d = Math.hypot(px - pt.x, py - pt.y);
          if (d < 46) { var ff = 1 - d / 46; f += clamp(vy, -1800, 1800) * ff * 0.012 * (j / 26) * st.kk; }
        }
      }
      st.sv += f * dt; st.sa += st.sv * dt; st.sa = clamp(st.sa, -0.3, 0.3);
    }
    for (i = 0; i < this.leaves.length; i++) {
      lf = this.leaves[i];
      if (lf.gone) {
        if (now > lf.regrow) { lf.gone = false; lf.g = 0.001; lf.a = 0; lf.w = 0; }
        continue;
      }
      if (lf.g < 1) lf.g = Math.min(1, lf.g + dt / 1.5);
      this.pose(lf);
      var torque = -58 * lf.a - 3.1 * lf.w + (wind * 12 + sin(windT * 3.1 * lf.fr + lf.ph) * 4.2) * amp * (reduce ? 0 : 1);
      if (near) {
        var d2 = Math.hypot(px - (lf.cx + cos(lf.ang) * lf.len * 0.5), py - (lf.cy + sin(lf.ang) * lf.len * 0.5)), Rr = lf.len * 0.78 + 26;
        if (d2 < Rr) {
          var fo = 1 - d2 / Rr, perp = -sin(lf.ang) * vx + cos(lf.ang) * vy;
          lf.w += clamp(perp, -2600, 2600) * fo * fo * 0.0042 * (dt * 60);
          if (poke && d2 < lf.len * 0.7 && lf.g >= 1) {
            lf.w += (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 3);
            if (d2 < lf.len * 0.42) { this.release(lf, r); continue; }
          }
        }
      }
      if (abs(lf.w) > 11 && lf.g >= 1 && Math.random() < 0.05 && !reduce) { this.release(lf, r); continue; }
      lf.w = clamp(lf.w + torque * dt, -16, 16); lf.a = clamp(lf.a + lf.w * dt, -1.7, 1.7);
    }
  };
  Branch.prototype.release = function (lf, rect) {
    lf.gone = true; lf.regrow = performance.now() + 7000 + Math.random() * 7000;
    var kx = rect.width / this.cfg.w;
    spawnFall(rect.left + lf.cx * kx, rect.top + lf.cy * kx, lf.ang, lf.len * kx * 1.05);
  };
  Branch.prototype.draw = function () {
    var ctx = this.ctx, k = this.k * this.dpr, i, st, lf;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.lineCap = 'round';
    for (i = 0; i < this.stems.length; i++) {
      st = this.stems[i]; var p0 = st.p[0], prev = null;
      for (var j = 0; j < st.pts.length; j++) {
        var q = st.pts[j], a = st.sa * q.t, dx = q.x - p0[0], dy = q.y - p0[1], c = cos(a), s = sin(a);
        var x = p0[0] + dx * c - dy * s, y = p0[1] + dx * s + dy * c;
        if (prev) {
          ctx.strokeStyle = 'rgb(' + Math.round(lerp(88, 128, q.t)) + ',' + Math.round(lerp(62, 118, q.t)) + ',' + Math.round(lerp(30, 34, q.t)) + ')';
          ctx.lineWidth = lerp(st.w0, st.w1, q.t);
          ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(x, y); ctx.stroke();
        }
        prev = { x: x, y: y };
      }
    }
    for (i = 0; i < this.leaves.length; i++) {
      lf = this.leaves[i]; if (lf.gone) continue;
      this.pose(lf);
      var u = lf.len / 37 * (lf.g < 1 ? lf.g * lf.g * (3 - 2 * lf.g) : 1);
      ctx.save(); ctx.translate(lf.cx, lf.cy); ctx.rotate(lf.ang);
      ctx.globalAlpha = lf.back ? 0.78 : 1;
      ctx.drawImage(SPR[lf.back ? 1 : lf.v], 0, 0, 160, 96, -2 * u, -12 * u, 40 * u, 24 * u);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  var HERO = { w: 680, h: 400, seed: 11, stems: [
    { p: [[-30, 24], [150, -20], [370, 66], [640, 52]], w0: 8, w1: 3, leaves: 20, s0: 64, s1: 96, g: 0.5, k: 1 },
    { p: [[14, 8], [-10, 110], [48, 220], [60, 322]], w0: 5.5, w1: 2.2, leaves: 15, s0: 56, s1: 86, g: 0.85, k: 1.2 },
    { p: [[96, 10], [124, 66], [70, 104], [124, 160]], w0: 3.8, w1: 1.8, leaves: 8, s0: 50, s1: 70, g: 0.8, k: 1.3 },
    { p: [[210, 22], [182, 74], [236, 120], [222, 172]], w0: 3.4, w1: 1.8, leaves: 7, s0: 46, s1: 66, g: 0.85, k: 1.3 },
    { p: [[440, 38], [420, 90], [492, 118], [510, 176]], w0: 3.2, w1: 1.6, leaves: 7, s0: 46, s1: 64, g: 0.85, k: 1.3 },
    { p: [[330, 40], [350, 96], [312, 130], [338, 190]], w0: 3, w1: 1.6, leaves: 6, s0: 44, s1: 60, g: 0.85, k: 1.3 }
  ] };
  var VINE = { w: 250, h: 480, seed: 23, stems: [
    { p: [[16, 6], [74, 96], [38, 230], [106, 380]], w0: 5, w1: 2, leaves: 22, s0: 52, s1: 76, g: 0.8, k: 1.2 },
    { p: [[100, -6], [162, 64], [134, 150], [180, 258]], w0: 3.6, w1: 1.8, leaves: 15, s0: 46, s1: 62, g: 0.8, k: 1.3 }
  ] };
  document.querySelectorAll('canvas[data-branch]').forEach(function (cv) {
    var cfg = cv.getAttribute('data-branch') === 'vine' ? VINE : HERO;
    branches.push(new Branch(cv, cfg));
  });

  var running = false, lastT = 0;
  function loop(ts) {
    if (document.hidden) { running = false; return; }
    var dt = Math.min(0.033, (ts - lastT) / 1000 || 0.016); lastT = ts;
    windT += dt; gust *= Math.exp(-dt * 1.2);
    var decay = Math.exp(-dt * 7); if (ptr.active) { ptr.vx *= decay; ptr.vy *= decay; }
    var any = false;
    for (var i = 0; i < branches.length; i++) { var b = branches[i]; if (!b.vis) continue; any = true; b.step(dt, ts); b.draw(); }
    ptr.poke = false;
    if (any) requestAnimationFrame(loop); else running = false;
  }
  function kick() { if (!running && branches.length) { running = true; lastT = performance.now(); requestAnimationFrame(loop); } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  if (reduce) { branches.forEach(function (b) { b.draw(); }); /* static, but still touch-sensitive */ }
  kick();
  branches.forEach(function (b) { b.cv.addEventListener('pointerdown', function () {}); });

  /* ---------- marquees: two lanes running opposite ways; each drifts at its own pace, then follows touch or scroll like a spinner ---------- */
  (function () {
    var lanes = [];
    function lane(wrap, track, dir, base) {
      if (!wrap || !track) return;
      var L = { wrap: wrap, track: track, dir: dir, base: base, pos: 0, v: dir * base, half: 0, drag: false, lx: 0, lt: 0, dv: 0, vis: true };
      function measure() { L.half = track.scrollWidth / 2; }
      measure(); window.addEventListener('resize', measure);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
      wrap.style.touchAction = 'pan-y'; wrap.style.cursor = 'grab';
      wrap.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        L.drag = true; L.lx = e.clientX; L.lt = e.timeStamp; L.dv = 0; wrap.setPointerCapture(e.pointerId); wrap.style.cursor = 'grabbing';
      });
      wrap.addEventListener('pointermove', function (e) {
        if (!L.drag) return;
        var dx = e.clientX - L.lx, dt = Math.max(6, e.timeStamp - L.lt);
        L.pos += dx; L.dv = L.dv * 0.6 + (dx / dt * 1000) * 0.4; L.lx = e.clientX; L.lt = e.timeStamp;
      });
      function up() { if (!L.drag) return; L.drag = false; L.v = clamp(L.dv, -3400, 3400); wrap.style.cursor = 'grab'; }
      wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
      wrap.addEventListener('wheel', function (e) {
        var d = abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : 0;
        if (d) { L.v = clamp(L.v - d * 9, -3400, 3400); e.preventDefault(); }
      }, { passive: false });
      if (hasIO) new IntersectionObserver(function (en) { L.vis = en[0].isIntersecting; }).observe(wrap);
      lanes.push(L);
    }
    var t2 = document.getElementById('mtrack2'); if (t2) t2.innerHTML += t2.innerHTML;
    lane(document.querySelector('.marquee:not(.rev)'), document.getElementById('mtrack'), -1, 64);
    lane(document.querySelector('.marquee.rev'), t2, 1, 52);
    if (!lanes.length) return;
    var prev = 0;
    function tick(ts) {
      var dt = Math.min(0.05, (ts - prev) / 1000 || 0.016); prev = ts;
      var kick = scrollKick; scrollKick = 0;
      for (var i = 0; i < lanes.length; i++) {
        var L = lanes[i];
        if (L.vis && L.half) {
          if (!L.drag) {
            /* page scroll pushes the lanes in opposite directions */
            if (kick) L.v = clamp(L.v + L.dir * kick * 7, -3400, 3400);
            var target = reduce ? 0 : L.dir * L.base;
            L.v += (target - L.v) * (1 - Math.exp(-dt / 0.9));
            L.pos += L.v * dt;
          }
          while (L.pos <= -L.half) L.pos += L.half;
          while (L.pos > 0) L.pos -= L.half;
          L.track.style.transform = 'translate3d(' + L.pos.toFixed(1) + 'px,0,0)';
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  
})();
