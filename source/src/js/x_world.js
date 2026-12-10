/* v8 WORLD: one fixed raw-WebGL1 particle field that morphs between six shapes as you scroll.
   moon+ridge -> neural net -> data lattice -> contour mountain -> globe -> "PB" glyph. Cursor/touch repel, click = shockwave. */
(function () {
  'use strict';
  var D = document, H = D.documentElement, W = window, cv = D.getElementById('world');
  var PB = W.PB = W.PB || {};
  if (!cv) return;
  var mobile = W.matchMedia('(max-width:820px)').matches || W.matchMedia('(pointer:coarse)').matches;
  var MAXN = mobile ? 6500 : 15000, draw = MAXN, DPR = Math.min(W.devicePixelRatio || 1, mobile ? 1.5 : 1.75), dimK = 1;
  var gl = null, prog = null, loc = {}, bufs = [], sbuf = null, asp = 1, vw = 1, vh = 1, running = false, started = false, calm = false, lost = false, t0 = performance.now(), raf = 0;
  var anchors = [], mouse = { x: 0, y: 0, s: 0, tx: 0, ty: 0, last: 0 }, pulse = { x: 0, y: 0, t: -9 }, intro = 0, introT0 = 0;
  var ROT = [0, 1, 1, 0, 1, 0];
  var moonC = { x: 0.45, y: 0.22, r: 0.34 };

  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function vnoise(R, n) { var a = []; for (var i = 0; i <= n; i++) a.push(R()); return function (x) { x = ((x % n) + n) % n; var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return a[i] * (1 - f) + a[i + 1] * f; }; }

  /* ---------- shape generators: each returns Float32Array(3N) in "height units" (y in [-1,1], x in [-asp,asp]) ---------- */
  function shapeMoon(N) {
    var R = rng(11), out = new Float32Array(N * 3), n1 = vnoise(R, 64), n2 = vnoise(R, 64), k = 0;
    function put(x, y, z) { out[k++] = x; out[k++] = y; out[k++] = z; }
    var nMoon = Math.floor(N * 0.3), nRidge = Math.floor(N * 0.4), nStar = Math.floor(N * 0.14);
    function ridgeY(x) {
      var u = (x / asp + 1) * 0.5;
      var h = -0.58 + 0.2 * n1(u * 5.3) + 0.09 * n2(u * 13.1) + 0.03 * n1(u * 31 + 7);
      h += 0.44 * Math.exp(-Math.pow((u - 0.34) / 0.1, 2)) + 0.3 * Math.exp(-Math.pow((u - 0.74) / 0.13, 2)) + 0.18 * Math.exp(-Math.pow((u - 0.1) / 0.09, 2));
      return h;
    }
    var i, a, r;
    for (i = 0; i < nMoon; i++) { a = R() * 6.2832; r = R() < 0.4 ? moonC.r * (0.94 + 0.08 * R()) : moonC.r * Math.sqrt(R()); put(moonC.x * asp + Math.cos(a) * r * 1, moonC.y + Math.sin(a) * r, (R() - 0.5) * 0.1); }
    for (i = 0; i < nRidge; i++) { var x = (R() * 2 - 1) * asp * 1.04, yy = ridgeY(x), d = -Math.log(1 - R() * 0.96) * 0.16; put(x, yy - d, (R() - 0.5) * 0.6 - d * 0.3); }
    for (i = 0; i < nStar; i++) put((R() * 2 - 1) * asp * 1.05, -0.15 + R() * 1.15, -0.6 + R() * 0.2);
    while (k < N * 3) { var xx = (R() * 2 - 1) * asp, ya = ridgeY(xx); put(xx, ya + 0.02 + R() * 0.12, (R() - 0.5) * 0.4); }
    return out;
  }
  function shapeNet(N) {
    var R = rng(23), out = new Float32Array(N * 3), k = 0, L = [5, 8, 9, 8, 4], nodes = [], i, j, l;
    var span = Math.min(asp * 0.84, 1.55);
    for (l = 0; l < L.length; l++) { var col = []; for (i = 0; i < L[l]; i++) col.push([-span + (2 * span) * l / (L.length - 1), (i - (L[l] - 1) / 2) / Math.max(L[l] - 1, 1) * 1.15 + (R() - 0.5) * 0.06, (R() - 0.5) * 0.7]); nodes.push(col); }
    var edges = []; for (l = 0; l < L.length - 1; l++) for (i = 0; i < nodes[l].length; i++) for (j = 0; j < nodes[l + 1].length; j++) if (R() < 0.55) edges.push([nodes[l][i], nodes[l + 1][j]]);
    var flat = []; nodes.forEach(function (c) { c.forEach(function (n) { flat.push(n); }); });
    var nNode = Math.floor(N * 0.42);
    for (i = 0; i < nNode; i++) { var nd = flat[i % flat.length], a = R() * 6.2832, b = Math.acos(2 * R() - 1), rr = 0.035 * Math.cbrt(R()); out[k++] = nd[0] + rr * Math.sin(b) * Math.cos(a); out[k++] = nd[1] + rr * Math.sin(b) * Math.sin(a); out[k++] = nd[2] + rr * Math.cos(b); }
    while (k < N * 3) { var e = edges[(R() * edges.length) | 0], t = R(); out[k++] = e[0][0] + (e[1][0] - e[0][0]) * t + (R() - 0.5) * 0.006; out[k++] = e[0][1] + (e[1][1] - e[0][1]) * t + (R() - 0.5) * 0.006; out[k++] = e[0][2] + (e[1][2] - e[0][2]) * t; }
    return out;
  }
  function shapeLattice(N) {
    var R = rng(37), out = new Float32Array(N * 3), k = 0, gx = 11, gy = 7, gz = 7, span = Math.min(asp * 0.9, 1.7), sx = 2 * span / (gx - 1), sy = 1.3 / (gy - 1), sz = 1.1 / (gz - 1);
    function P(i, j, l) { return [-span + i * sx, -0.65 + j * sy, -0.55 + l * sz]; }
    var nNode = Math.floor(N * 0.34), i;
    for (i = 0; i < nNode; i++) { var p = P((R() * gx) | 0, (R() * gy) | 0, (R() * gz) | 0); out[k++] = p[0] + (R() - 0.5) * 0.012; out[k++] = p[1] + (R() - 0.5) * 0.012; out[k++] = p[2] + (R() - 0.5) * 0.012; }
    while (k < N * 3) {
      var ax = (R() * 3) | 0, ii = (R() * gx) | 0, jj = (R() * gy) | 0, ll = (R() * gz) | 0, t = R(), a = P(ii, jj, ll), b = P(ii + (ax === 0 ? 1 : 0), jj + (ax === 1 ? 1 : 0), ll + (ax === 2 ? 1 : 0));
      if (ii + (ax === 0) >= gx || jj + (ax === 1) >= gy || ll + (ax === 2) >= gz) continue;
      out[k++] = a[0] + (b[0] - a[0]) * t; out[k++] = a[1] + (b[1] - a[1]) * t; out[k++] = a[2] + (b[2] - a[2]) * t;
    }
    return out;
  }
  /* terrain height field shared by the particle shape and the approach route */
  var TN = (function () { var R = rng(53); return { n1: vnoise(R, 64), n2: vnoise(R, 64) }; })();
  function terrH(x, z, span) {
    var u = x / span;
    return 0.95 * Math.exp(-(Math.pow((u - 0.3) / 0.3, 2) + Math.pow((z + 0.05) / 0.5, 2))) + 0.55 * Math.exp(-(Math.pow((u + 0.45) / 0.34, 2) + Math.pow((z - 0.05) / 0.45, 2))) + 0.22 * Math.exp(-(Math.pow((u - 0.85) / 0.25, 2) + Math.pow(z / 0.6, 2))) + 0.12 * TN.n1(x * 3.1 + z * 2.3) + 0.05 * TN.n2(x * 9 + z * 7);
  }
  function shapeTerrain(N) {
    var R = rng(53), out = new Float32Array(N * 3), k = 0, n1 = vnoise(R, 64), n2 = vnoise(R, 64), span = Math.min(asp * 1.0, 1.8);
    function hgt(x, z) { return terrH(x, z, span); }
    var tries = 0;
    while (k < N * 3 && tries < N * 40) {
      tries++; var x = (R() * 2 - 1) * span * 1.05, z = (R() * 2 - 1) * 0.75, h = hgt(x, z), band = (h * 12) % 1;
      if (R() < 0.72 && Math.abs(band - 0.5) > 0.075) continue;
      out[k++] = x; out[k++] = -0.5 + h * 0.95 + z * 0.3; out[k++] = z * 0.6;
    }
    while (k < N * 3) { out[k++] = (R() * 2 - 1) * span; out[k++] = -0.5; out[k++] = (R() - 0.5) * 0.5; }
    return out;
  }
  function shapeGlobe(N) {
    var R = rng(71), out = new Float32Array(N * 3), k = 0, Rg = Math.min(0.66, asp * 0.62), cx = asp > 1.2 ? asp * 0.16 : 0, i;
    function ll(lat, lon, r) { lat *= Math.PI / 180; lon *= Math.PI / 180; return [r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat), r * Math.cos(lat) * Math.cos(lon)]; }
    var nS = Math.floor(N * 0.5); var ga = Math.PI * (3 - Math.sqrt(5));
    for (i = 0; i < nS; i++) { var y = 1 - (i / (nS - 1)) * 2, rr = Math.sqrt(1 - y * y), th = ga * i; out[k++] = cx + Math.cos(th) * rr * Rg; out[k++] = y * Rg; out[k++] = Math.sin(th) * rr * Rg; }
    var nR = Math.floor(N * 0.18);
    for (i = 0; i < nR; i++) { var ring = i % 3, a = R() * 6.2832, c = Math.cos(a) * Rg * 1.02, s = Math.sin(a) * Rg * 1.02; if (ring === 0) { out[k++] = cx + c; out[k++] = (R() - 0.5) * 0.004; out[k++] = s; } else if (ring === 1) { out[k++] = cx + c * 0.94; out[k++] = s * 0.5; out[k++] = s * 0.84; } else { out[k++] = cx + c * 0.4; out[k++] = s; out[k++] = c * 0.9 * 0.7; } }
    var home = [20.3, 85.8], far = [[40.7, -74], [51.5, -0.1], [25.2, 55.3], [1.35, 103.8], [-33.9, 151.2], [52.5, 13.4], [43.7, -79.4], [37.8, -122.4], [35.7, 139.7], [-23.5, -46.6]];
    while (k < N * 3) {
      var c2 = far[(R() * far.length) | 0], t = R(), a1 = ll(home[0], home[1], 1), b1 = ll(c2[0], c2[1], 1), dot = a1[0] * b1[0] + a1[1] * b1[1] + a1[2] * b1[2], om = Math.acos(Math.max(-1, Math.min(1, dot))), so = Math.sin(om) || 1;
      var w1 = Math.sin((1 - t) * om) / so, w2 = Math.sin(t * om) / so, px = a1[0] * w1 + b1[0] * w2, py = a1[1] * w1 + b1[1] * w2, pz = a1[2] * w1 + b1[2] * w2, lift = 1 + Math.sin(Math.PI * t) * 0.32;
      out[k++] = cx + px * lift * Rg; out[k++] = py * lift * Rg; out[k++] = pz * lift * Rg;
    }
    return out;
  }
  function shapeGlyph(N) {
    var out = new Float32Array(N * 3), R = rng(97), k = 0, i;
    var c = D.createElement('canvas'); c.width = 640; c.height = 320; var x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 640, 320); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 300px "Bricolage Grotesque", "Arial Black", Impact, sans-serif'; x.fillText('PB', 320, 168);
    var d = x.getImageData(0, 0, 640, 320).data, pts = [];
    for (var yy = 0; yy < 320; yy += 2) for (var xx = 0; xx < 640; xx += 2) if (d[(yy * 640 + xx) * 4] > 128) pts.push([xx, yy]);
    if (!pts.length) for (i = 0; i < 4000; i++) pts.push([R() * 640, R() * 320]);
    var gw = Math.min(asp * 0.92, 1.35), gh = gw / 2;
    for (i = 0; i < N; i++) { var p = pts[(R() * pts.length) | 0]; out[k++] = (p[0] - 320) / 320 * gw + (R() - 0.5) * 0.012; out[k++] = -(p[1] - 160) / 160 * gh + (R() - 0.5) * 0.012; out[k++] = (R() - 0.5) * 0.12; }
    return out;
  }
  var GENS = [shapeMoon, shapeNet, shapeLattice, shapeTerrain, shapeGlobe, shapeGlyph];

  /* ---------- GL setup ---------- */
  var VS = 'precision highp float;attribute vec4 aS;attribute vec3 p0;attribute vec3 p1;attribute vec3 p2;attribute vec3 p3;attribute vec3 p4;attribute vec3 p5;' +
    'uniform float uA,uB,uF,uT,uAsp,uDpr,uV,uRa,uRb,uI,uSc,uDim;uniform vec2 uM;uniform float uMS;uniform vec3 uP;varying float vA;varying vec3 vC;' +
    'vec3 pick(float i){return p0*(1.-step(.5,abs(i-0.)))+p1*(1.-step(.5,abs(i-1.)))+p2*(1.-step(.5,abs(i-2.)))+p3*(1.-step(.5,abs(i-3.)))+p4*(1.-step(.5,abs(i-4.)))+p5*(1.-step(.5,abs(i-5.)));}' +
    'void main(){' +
    'float f=smoothstep(0.,1.,clamp((uF-aS.x*.42)/.58,0.,1.));vec3 P=mix(pick(uA),pick(uB),f);' +
    'float rot=mix(uRa,uRb,f);float ang=(uT*.07+uSc*2.4)*rot;float c=cos(ang),s=sin(ang);P=vec3(P.x*c+P.z*s,P.y,-P.x*s+P.z*c);' +
    'vec3 sc=vec3(cos(aS.x*6.2831)*(1.2+aS.y*1.6)*uAsp,sin(aS.y*6.2831)*(1.2+aS.x*1.6),aS.x-.5);float ii=smoothstep(0.,1.,clamp(uI*1.6-aS.y*.6,0.,1.));P=mix(sc,P,ii);' +
    'P+=vec3(sin(uT*.5+aS.y*40.),cos(uT*.43+aS.x*37.),sin(uT*.37+aS.y*23.))*.006;' +
    'P.y+=sin(aS.x*30.+uT*1.3)*uV*.05;P.x+=cos(aS.y*30.+uT*1.1)*uV*.05;' +
    'float persp=1./(1.+P.z*.3);vec2 q=vec2(P.x/uAsp,P.y)*persp;' +
    'vec2 dd=vec2((q.x-uM.x)*uAsp,q.y-uM.y);float L=length(dd);float push=smoothstep(.36,0.,L)*uMS;q+=normalize(dd+1e-4)*push*.11*vec2(1./uAsp,1.);' +
    'vec2 d2=vec2((q.x-uP.x)*uAsp,q.y-uP.y);float L2=length(d2);float rr=uP.z*.85;float w=exp(-64.*(L2-rr)*(L2-rr))*clamp(1.-uP.z/1.5,0.,1.);q+=normalize(d2+1e-4)*w*.09*vec2(1./uAsp,1.);' +
    'gl_Position=vec4(q,0.,1.);gl_PointSize=max(1.,aS.z*(1.2+1.4*aS.y)*uDpr*persp*(1.+push*1.2));' +
    'float tw=.65+.35*sin(uT*1.6+aS.x*90.);vA=(.42+.4*aS.y)*tw*uDim*(.55+.45*ii)*(1.+push*.8+w*1.5);vC=mix(vec3(1.,.2,.33),vec3(1.,.84,.76),clamp(aS.w+push*.5+w,0.,1.));}';
  var FS = 'precision mediump float;varying float vA;varying vec3 vC;void main(){vec2 c=gl_PointCoord-.5;float d=dot(c,c);if(d>.25)discard;float a=smoothstep(.25,.0,d);gl_FragColor=vec4(vC*a*vA,a*vA);}';
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }

  function init() {
    try {
      gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' }) || cv.getContext('experimental-webgl');
      if (!gl) throw new Error('no webgl');
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      ['uA', 'uB', 'uF', 'uT', 'uAsp', 'uDpr', 'uV', 'uRa', 'uRb', 'uI', 'uSc', 'uDim', 'uM', 'uMS', 'uP'].forEach(function (n) { loc[n] = gl.getUniformLocation(prog, n); });
      var seeds = new Float32Array(MAXN * 4), R = rng(5);
      for (var i = 0; i < MAXN; i++) { seeds[i * 4] = R(); seeds[i * 4 + 1] = R(); seeds[i * 4 + 2] = 1.1 + R() * 2.2 + (R() < 0.03 ? 2.5 : 0); seeds[i * 4 + 3] = R() < 0.25 ? 0.6 + R() * 0.4 : R() * 0.25; }
      sbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sbuf); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
      var a = gl.getAttribLocation(prog, 'aS'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0);
      bufs = []; for (var s = 0; s < 6; s++) { var b = gl.createBuffer(); bufs.push(b); var al = gl.getAttribLocation(prog, 'p' + s); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 3, gl.FLOAT, false, 0, 0); }
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);
      lost = false; H.classList.remove('no-gl'); resize(true); return true;
    } catch (e) { H.classList.add('no-gl'); gl = null; if (W.console) console.warn('[world] disabled:', e && e.message); return false; }
  }
  function build() {
    if (!gl) return; var tmp = [];
    for (var s = 0; s < 6; s++) { try { tmp[s] = GENS[s](MAXN); } catch (e) { tmp[s] = new Float32Array(MAXN * 3); } gl.bindBuffer(gl.ARRAY_BUFFER, bufs[s]); gl.bufferData(gl.ARRAY_BUFFER, tmp[s], gl.STATIC_DRAW); }
  }
  function moonFromHero() {
    var el = D.getElementById('hero-portrait'), vhh = W.innerHeight, vww = W.innerWidth;
    if (el && el.offsetParent !== null && vww >= 900) { var r = el.getBoundingClientRect(); moonC.x = ((r.left + r.width / 2) / vww * 2 - 1); moonC.y = -((r.top + r.height * 0.44) / vhh * 2 - 1) + 0.0; moonC.r = Math.max(r.height * 0.62, r.width * 0.9) / (vhh / 2); }
    else { moonC.x = vww < 900 ? 0.55 : 0.5; moonC.y = vww < 900 ? 0.62 : 0.3; moonC.r = vww < 900 ? 0.26 : 0.34; }
  }
  function resize(force) {
    if (!gl) return; vw = W.innerWidth; vh = W.innerHeight; dimK = vw < 760 ? 0.8 : 1;
    var dpr = DPR, w = Math.round(vw * dpr), h = Math.round(vh * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); var na = vw / vh; var changed = Math.abs(na - asp) > 0.001 || force; asp = na;
    moonFromHero(); if (changed || force) build(); else { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[0]); gl.bufferData(gl.ARRAY_BUFFER, shapeMoon(MAXN), gl.STATIC_DRAW); }
    collect(); if (!running) render(performance.now());
  }
  function collect() {
    anchors = []; var sy = W.pageYOffset;
    Array.prototype.slice.call(D.querySelectorAll('[data-world]')).forEach(function (el) {
      anchors.push({ top: el.getBoundingClientRect().top + sy, shape: parseInt(el.getAttribute('data-world'), 10) || 0, dim: parseFloat(el.getAttribute('data-dim') || '1') });
    });
    anchors.sort(function (a, b) { return a.top - b.top; });
  }
  function state() {
    var sy = (PB.sy != null ? PB.sy : W.pageYOffset), yc = sy + vh * 0.5, i = 0;
    if (!anchors.length) return { a: 0, b: 0, f: 0, dim: 1 };
    for (var k = 0; k < anchors.length; k++) if (anchors[k].top <= yc + vh * 0.1) i = k;
    var A = anchors[i], B = anchors[i + 1];
    if (!B) return { a: A.shape, b: A.shape, f: 0, dim: A.dim };
    var wdt = vh * 0.5, f = Math.max(0, Math.min(1, (yc - (B.top - vh * 0.18 - wdt)) / (2 * wdt)));
    if (A.shape === B.shape) f = 0;
    return { a: A.shape, b: A.shape === B.shape ? A.shape : B.shape, f: f, dim: A.dim + (B.dim - A.dim) * f };
  }
  var frames = 0, ema = 16, lastT = 0, lastRenderSy = -1;
  function render(now) {
    if (!gl || lost) return;
    var t = (now - t0) / 1000, st = state(), sp = PB.sp || 0;
    var dt = now - lastT; lastT = now;
    if (running && dt > 0 && dt < 250) { ema += (dt - ema) * 0.06; frames++; if (frames > 120 && ema > 26) {
      if (draw > MAXN * 0.36) { draw = Math.floor(draw * 0.72); frames = 60; ema = 16; }
      else if (DPR > 1) { DPR = 1; frames = 60; ema = 16; setTimeout(function () { resize(true); }, 0); }
      else if (ema > 40 && !calm) { ema = 16; setTimeout(function () { H.classList.add('calm'); PB.world.calm(true); }, 0); }
    } }
    if (started) { intro = Math.min(1, (now - introT0) / 2600); }
    var m = mouse, idle = (now - m.last) > 1400; m.s += ((idle ? 0 : 1) - m.s) * 0.08; m.x += (m.tx - m.x) * 0.25; m.y += (m.ty - m.y) * 0.25;
    var pa = Math.max(0, (now - pulse.t) / 1000);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(loc.uA, st.a); gl.uniform1f(loc.uB, st.b); gl.uniform1f(loc.uF, st.f); gl.uniform1f(loc.uT, calm ? 0 : t); gl.uniform1f(loc.uAsp, asp); gl.uniform1f(loc.uDpr, DPR);
    gl.uniform1f(loc.uV, calm ? 0 : Math.min(1.4, Math.abs(PB.v || 0) / 40)); gl.uniform1f(loc.uRa, ROT[st.a]); gl.uniform1f(loc.uRb, ROT[st.b]);
    gl.uniform1f(loc.uI, started ? intro : (PB.reduce ? 1 : 0)); gl.uniform1f(loc.uSc, sp); gl.uniform1f(loc.uDim, st.dim * dimK);
    gl.uniform2f(loc.uM, m.x, m.y); gl.uniform1f(loc.uMS, calm ? 0 : m.s); gl.uniform3f(loc.uP, pulse.x, pulse.y, pa < 1.6 ? pa : 9);
    gl.drawArrays(gl.POINTS, 0, draw);
  }
  function loop(now) { if (!running) return; raf = W.requestAnimationFrame(loop); render(now); }
  function start() { if (!gl) return; if (!started) { started = true; introT0 = performance.now(); } H.classList.add('world-on'); if (!running && !calm && !PB.reduce) { running = true; raf = W.requestAnimationFrame(loop); } else render(performance.now()); }
  function stop() { running = false; if (raf) W.cancelAnimationFrame(raf); }
  PB.world = {
    start: start, stop: stop, resize: function () { resize(false); collect(); }, refresh: collect,
    calm: function (on) { calm = on; if (on) { stop(); render(performance.now()); } else if (started && !PB.reduce) { running = true; raf = W.requestAnimationFrame(loop); } }
  };
  /* screen position (CSS px) of a terrain point; u in [-1,1] across the span, z in [-.75,.75] front to back */
  function projU(u, z) {
    var vw_ = W.innerWidth, vh_ = W.innerHeight, a = vw_ / vh_, span = Math.min(a, 1.8), x = u * span, h = terrH(x, z, span), y = -0.5 + h * 0.95 + z * 0.3, pe = 1 / (1 + z * 0.6 * 0.3);
    return { x: ((x / a) * pe + 1) / 2 * vw_, y: (1 - y * pe) / 2 * vh_ };
  }
  PB.world.project = projU;
  PB.world.route = function (t) {
    var a = W.innerWidth / W.innerHeight, nar = a < 1, u0 = nar ? -0.5 : -0.4, amp = nar ? 0.4 : 0.14;
    return projU(u0 + (0.30 - u0) * t + amp * Math.sin(t * Math.PI * 4) * (1 - 0.5 * t), 0.66 - 0.71 * t);
  };
  PB.world.contours = function () {
    var out = [], z, u, s, q;
    for (z = -0.7; z <= 0.72; z += 0.07) { s = ''; for (u = -1.05; u <= 1.06; u += 0.035) { q = projU(u, z); s += (s ? 'L' : 'M') + q.x.toFixed(1) + ' ' + q.y.toFixed(1); } out.push(s); }
    return out;
  };
  PB.hooks = PB.hooks || [];
  PB.hooks.push({ measure: function () { if (gl) { collect(); if (!running) render(performance.now()); } }, tick: function () { if (gl && !running && started && PB.sy !== lastRenderSy) { lastRenderSy = PB.sy; render(performance.now()); } } });

  function ptr(e) { mouse.tx = e.clientX / W.innerWidth * 2 - 1; mouse.ty = -(e.clientY / W.innerHeight * 2 - 1); mouse.last = performance.now(); }
  W.addEventListener('pointermove', ptr, { passive: true });
  W.addEventListener('pointerdown', function (e) { ptr(e); pulse.x = mouse.tx; pulse.y = mouse.ty; pulse.t = performance.now(); }, { passive: true });
  W.addEventListener('touchstart', function (e) { var t = e.touches[0]; if (t) { ptr(t); pulse.x = mouse.tx; pulse.y = mouse.ty; pulse.t = performance.now(); } }, { passive: true });
  W.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (t) ptr(t); }, { passive: true });
  var rt = 0; W.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { resize(false); }, 140); });
  D.addEventListener('visibilitychange', function () { if (D.hidden) stop(); else if (started && !calm && !PB.reduce && gl) { running = true; raf = W.requestAnimationFrame(loop); } });
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; stop(); H.classList.add('no-gl'); });
  cv.addEventListener('webglcontextrestored', function () { if (init()) { collect(); if (started) { running = false; start(); } } });
  /* glyph shape needs the display font; rebuild once fonts are ready */
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { if (gl) { build(); render(performance.now()); } });
  if (init()) { collect(); render(performance.now()); }
})();
