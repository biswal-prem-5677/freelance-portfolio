/* Digital brain: a rotating, glowing point-cloud brain with firing pulses.
   Drag to spin, tap to fire, scroll direction nudges the rotation. Canvas 2D, additive glow. */
(function (global) {
  'use strict';
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, sqrt = Math.sqrt;
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  function buildBrain() {
    var R = rng(7), P = [];
    function lobe(cx, cy, cz, ax, ay, az, n, fold, flatBottom) {
      var golden = PI * (3 - sqrt(5));
      for (var i = 0; i < n; i++) {
        var y = 1 - (i / (n - 1)) * 2, r = sqrt(1 - y * y), th = golden * i;
        var x = cos(th) * r, z = sin(th) * r;
        var u = Math.atan2(z, x), v = Math.acos(y);
        // gyri: layered folds so the surface reads as a wrinkled cortex
        var m = 1 + fold * (0.55 * sin(7 * u + 2.2 * sin(4 * v)) + 0.35 * sin(11 * v + 3 * u) + 0.25 * sin(17 * u - 5 * v));
        var px = x * ax * m, py = y * ay * m, pz = z * az * m;
        if (flatBottom && py > 0) py *= 0.66;
        P.push([cx + px + (R() - .5) * .02, cy + py + (R() - .5) * .02, cz + pz + (R() - .5) * .02]);
      }
    }
    // two hemispheres (x = left/right, y = up/down, z = front/back)
    lobe(-0.43, -0.05, 0.0, 0.50, 0.62, 0.92, 250, 0.075, true);
    lobe(0.43, -0.05, 0.0, 0.50, 0.62, 0.92, 250, 0.075, true);
    // cerebellum and stem
    lobe(0.0, 0.40, -0.55, 0.42, 0.20, 0.30, 70, 0.05, false);
    for (var k = 0; k < 22; k++) { var t = k / 21; P.push([(R() - .5) * 0.07, 0.30 + t * 0.52, -0.22 - t * 0.10 + (R() - .5) * 0.04]); }
    // edges: nearest neighbours
    var E = [], n = P.length, seen = {};
    for (var i = 0; i < n; i++) {
      var d = [];
      for (var j = 0; j < n; j++) if (i !== j) { var dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], dz = P[i][2] - P[j][2]; d.push([dx * dx + dy * dy + dz * dz, j]); }
      d.sort(function (a, b) { return a[0] - b[0]; });
      for (var q = 0; q < 3; q++) {
        if (d[q][0] > 0.075) continue;
        var a = Math.min(i, d[q][1]), b = Math.max(i, d[q][1]), key = a * 4096 + b;
        if (!seen[key]) { seen[key] = 1; E.push([a, b]); }
      }
    }
    var adj = []; for (i = 0; i < n; i++) adj.push([]);
    E.forEach(function (e, idx) { adj[e[0]].push(idx); adj[e[1]].push(idx); });
    return { P: P, E: E, adj: adj };
  }

  function glowSprite(rgb, size) {
    var c = document.createElement('canvas'); c.width = c.height = size; var g = c.getContext('2d');
    var gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(0.22, 'rgba(' + rgb + ',.55)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, size, size); return c;
  }

  function Brain(canvas, opt) {
    opt = opt || {};
    var self = this, B = buildBrain(), P = B.P, E = B.E, adj = B.adj, n = P.length;
    var ctx = canvas.getContext('2d'), W = 0, H = 0, dpr = 1;
    var sprPink = glowSprite('255,90,120', 64), sprCream = glowSprite('255,236,214', 64);
    var centre = opt.centre == null ? 1.45 : opt.centre, amp = opt.amp == null ? 0.6 : opt.amp, phase = 0, off = 0, ang = centre;
    var vel = 0.0, base = opt.speed || 0.3, pitch = -0.28, tilt = 0, dragging = false, lastX = 0, fixedAng = opt.fixed;
    var energy = new Float32Array(n), pulses = [], running = false, last = 0, reduce = !!opt.reduce;
    var pointer = { x: -1, y: -1, in: false }, scrollNudge = 0;
    var proj = new Float32Array(n * 4); // x, y, depth(0..1), scale
    var reachCache = null;

    function resize() {
      var r = canvas.getBoundingClientRect(); dpr = Math.min(2, global.devicePixelRatio || 1);
      W = Math.max(40, r.width); H = Math.max(40, r.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    }
    function fire(i, strength) {
      energy[i] = Math.max(energy[i], strength || 1);
      var a = adj[i];
      for (var k = 0; k < a.length && pulses.length < 90; k++) pulses.push({ e: a[k], from: i, t: 0, sp: 0.9 + Math.random() * 0.9 });
    }
    this.burst = function (n0) { for (var i = 0; i < (n0 || 10); i++) fire((Math.random() * n) | 0, 1); };
    this.nudge = function (v) { if (running) scrollNudge = Math.max(-1.2, Math.min(1.2, scrollNudge + v)); };
    this.getAngle = function () { return ang; };

    function step(dt) {
      // rotation: base speed + inertia (drag / scroll flick) that relaxes back
      // the brain sweeps gently left and right around its side profile (so it always reads as a brain);
      // dragging or scrolling spins it further, and it then eases back to the sweep
      if (!dragging) { vel += (0 - vel) * (1 - Math.exp(-dt / 0.9)); off += (vel + scrollNudge) * dt; off *= Math.exp(-dt / 2.6); }
      else off += scrollNudge * dt;
      scrollNudge *= Math.exp(-dt / 0.5); phase += base * dt;
      ang = fixedAng != null ? fixedAng : centre + amp * Math.sin(phase) + off;
      // random firing keeps it alive
      if (Math.random() < dt * 5.5) fire((Math.random() * n) | 0, 0.9);
      for (var i = 0; i < n; i++) if (energy[i] > 0) energy[i] = Math.max(0, energy[i] - dt * 1.5);
      for (var p = pulses.length - 1; p >= 0; p--) {
        var pu = pulses[p]; pu.t += dt * pu.sp * 1.6;
        if (pu.t >= 1) {
          var ed = E[pu.e], to = ed[0] === pu.from ? ed[1] : ed[0];
          energy[to] = Math.max(energy[to], 0.8);
          if (Math.random() < 0.55) { var a = adj[to], k = a[(Math.random() * a.length) | 0]; if (k !== undefined && pulses.length < 90) pulses.push({ e: k, from: to, t: 0, sp: pu.sp }); }
          pulses.splice(p, 1);
        }
      }
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
      var cx = W / 2, cy = H / 2 + H * 0.02, S = Math.min(W / 2.25, H / 1.95), f = 3.1;
      var ca = cos(ang), sa = sin(ang), cp = cos(pitch + tilt), sp = sin(pitch + tilt);
      var i, p, x, y, z, x1, z1, y2, z2, k;
      for (i = 0; i < n; i++) {
        p = P[i]; x = p[0]; y = p[1]; z = p[2];
        x1 = x * ca + z * sa; z1 = -x * sa + z * ca;          // yaw
        y2 = y * cp - z1 * sp; z2 = y * sp + z1 * cp;          // pitch
        k = f / (f + z2 + 0.6);
        proj[i * 4] = cx + x1 * S * k; proj[i * 4 + 1] = cy + y2 * S * k; proj[i * 4 + 2] = (z2 + 1.1) / 2.2; proj[i * 4 + 3] = k;
      }
      // pointer excitation
      if (pointer.in) {
        for (i = 0; i < n; i += 1) {
          var dx = proj[i * 4] - pointer.x, dy = proj[i * 4 + 1] - pointer.y;
          if (dx * dx + dy * dy < 900 && energy[i] < 0.5 && Math.random() < 0.08) fire(i, 1);
        }
      }
      ctx.globalCompositeOperation = 'lighter';
      // edges
      ctx.lineCap = 'round';
      for (var e = 0; e < E.length; e++) {
        var a = E[e][0], b = E[e][1];
        var d = (proj[a * 4 + 2] + proj[b * 4 + 2]) * 0.5; // 0 = far, 1 = near
        var en = Math.max(energy[a], energy[b]);
        var al = 0.05 + d * 0.16 + en * 0.28;
        ctx.strokeStyle = 'rgba(255,' + (88 + (en * 110) | 0) + ',' + (120 + (en * 70) | 0) + ',' + al.toFixed(3) + ')';
        ctx.lineWidth = 0.5 + d * 0.45 + en * 0.4;
        ctx.beginPath(); ctx.moveTo(proj[a * 4], proj[a * 4 + 1]); ctx.lineTo(proj[b * 4], proj[b * 4 + 1]); ctx.stroke();
      }
      // nodes
      for (i = 0; i < n; i++) {
        var dd = proj[i * 4 + 2], en2 = energy[i], r = (2.2 + dd * 3.2) + en2 * 7;
        ctx.globalAlpha = Math.min(1, 0.22 + dd * 0.5 + en2 * 0.6);
        ctx.drawImage(en2 > 0.35 ? sprCream : sprPink, proj[i * 4] - r, proj[i * 4 + 1] - r, r * 2, r * 2);
      }
      // pulses travelling along edges
      ctx.globalAlpha = 1;
      for (var q = 0; q < pulses.length; q++) {
        var pu = pulses[q], ed = E[pu.e], s = ed[0] === pu.from ? ed[0] : ed[1], t = ed[0] === pu.from ? ed[1] : ed[0];
        var px = proj[s * 4] + (proj[t * 4] - proj[s * 4]) * pu.t, py = proj[s * 4 + 1] + (proj[t * 4 + 1] - proj[s * 4 + 1]) * pu.t;
        var rr = 5 + proj[s * 4 + 2] * 5;
        ctx.drawImage(sprCream, px - rr, py - rr, rr * 2, rr * 2);
      }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }

    function frame(ts) {
      if (!running) return;
      var dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
      step(dt); draw(); requestAnimationFrame(frame);
    }
    this.start = function () { if (running || reduce) return; running = true; last = performance.now(); requestAnimationFrame(frame); };
    this.stop = function () { running = false; };
    this.still = function () { resize(); ang = fixedAng != null ? fixedAng : centre; for (var i = 0; i < 18; i++) fire((Math.random() * n) | 0, 1); draw(); };
    this.resize = resize;

    // pointer: hover excites, drag spins, tap fires
    var tapX = 0, tapY = 0, moved = 0;
    canvas.addEventListener('pointerenter', function () { pointer.in = true; });
    canvas.addEventListener('pointerleave', function () { pointer.in = false; dragging = false; });
    canvas.addEventListener('pointerdown', function (e) { dragging = true; lastX = e.clientX; tapX = e.clientX; tapY = e.clientY; moved = 0; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
    canvas.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.in = true;
      if (dragging) { var dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); off += dx * 0.012; vel = dx * 0.9; }
    });
    function up() { if (dragging && moved < 6) self.burst(14); dragging = false; }
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', function () { dragging = false; });
    this.canvas = canvas; resize();
  }
  global.DigitalBrain = Brain;
})(window);
