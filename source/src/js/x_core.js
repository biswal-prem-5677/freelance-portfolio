/* v8 core: scroll engine (lerped progress, velocity, scenes), reveals, text split, parallax, magnetic, cursor, nav, menu, rail, palette, preloader */
(function () {
  'use strict';
  var D = document, H = D.documentElement, W = window;
  var reduce = W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = W.matchMedia && W.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasIO = 'IntersectionObserver' in W;
  var PB = W.PB = W.PB || {};
  PB.reduce = reduce; PB.fine = fine; PB.sy = W.pageYOffset; PB.ty = PB.sy; PB.v = 0; PB.vh = W.innerHeight; PB.vw = W.innerWidth; PB.docH = 1; PB.sp = 0; PB.hooks = []; PB.scenes = [];
  var $ = function (id) { return D.getElementById(id); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  PB.clamp = clamp; PB.$ = $; PB.$$ = $$;
  var NOANIM = H.classList.contains('no-anim') || reduce;

  /* ---------- measuring ---------- */
  var scenes = PB.scenes;
  function measureScene(s) { var r = s.el.getBoundingClientRect(); s.top = r.top + W.pageYOffset; s.h = r.height; }
  function measure() {
    PB.vh = W.innerHeight; PB.vw = W.innerWidth; PB.docH = Math.max(D.documentElement.scrollHeight, 1);
    scenes.forEach(measureScene); secs.forEach(function (o) { o.top = o.el.getBoundingClientRect().top + W.pageYOffset; }); PB.hooks.forEach(function (h) { if (h.measure) h.measure(); });
    layoutRail();
  }
  PB.measure = measure;
  PB.scene = function (el, opt) { var s = { el: el, pin: !!(opt && opt.pin), p: -1, top: 0, h: 0, fn: opt && opt.fn }; scenes.push(s); measureScene(s); return s; };

  /* ---------- frame loop ---------- */
  var last = 0, lastP = {}, velShown = 0, spShown = -1;
  function frame() {
    var ty = W.pageYOffset; PB.ty = ty;
    var d = ty - PB.sy; PB.sy += NOANIM ? d : d * 0.16; if (Math.abs(PB.ty - PB.sy) < 0.1) PB.sy = PB.ty;
    var raw = ty - last; last = ty; PB.v += (clamp(raw, -90, 90) - PB.v) * 0.18; if (Math.abs(PB.v) < 0.02) PB.v = 0;
    var vs = clamp(PB.v / 60, -1, 1); if (Math.abs(vs - velShown) > 0.004) { velShown = vs; H.style.setProperty('--vel', vs.toFixed(3)); }
    var max = Math.max(PB.docH - PB.vh, 1); PB.sp = clamp(PB.sy / max, 0, 1);
    if (Math.abs(PB.sp - spShown) > 0.0004) { spShown = PB.sp; H.style.setProperty('--sp', PB.sp.toFixed(4)); }
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i], p = s.pin ? clamp((PB.sy - s.top) / Math.max(s.h - PB.vh, 1), 0, 1) : clamp((PB.sy + PB.vh - s.top) / (s.h + PB.vh), 0, 1);
      if (Math.abs(p - s.p) > 0.0005 || (p !== s.p && (p === 0 || p === 1))) { s.p = p; s.el.style.setProperty('--p', p.toFixed(4)); if (s.fn) s.fn(p, s); }
    }
    for (var j = 0; j < PB.hooks.length; j++) if (PB.hooks[j].tick) PB.hooks[j].tick(PB.sy, PB.v);
    updateParallax(); updateNav(); updateRail();
    W.requestAnimationFrame(frame);
  }

  /* ---------- reveals + split text ---------- */
  function splitNode(el, counter) {
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        var parts = n.nodeValue.split(/(\s+)/), frag = D.createDocumentFragment();
        parts.forEach(function (w, pi) {
          if (!w) return;
          if (pi === 0 && n.previousSibling && /^[^\w\s]+$/.test(w)) { frag.appendChild(D.createTextNode(w)); return; }
          if (/^\s+$/.test(w)) { frag.appendChild(D.createTextNode(' ')); return; }
          var sp = D.createElement('span'); sp.className = 'sp'; sp.setAttribute('aria-hidden', 'true');
          var i = D.createElement('i'); i.style.setProperty('--i', counter.n++); i.textContent = w; sp.appendChild(i); frag.appendChild(sp);
        });
        el.replaceChild(frag, n);
      } else if (n.nodeType === 1 && !n.classList.contains('sp')) { splitNode(n, counter); }
    });
  }
  PB.split = function (el) {
    if (el.getAttribute('data-sp')) return; el.setAttribute('data-sp', '1');
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    splitNode(el, { n: 0 });
  };
  var io = hasIO ? new IntersectionObserver(function (en) {
    en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : null;
  function initReveals() {
    $$('[data-split]').forEach(function (el) { PB.split(el); });
    $$('[data-r],[data-split]:not([data-split=hero]),.x-sep,.x-in').forEach(function (el) { if (io && !NOANIM) io.observe(el); else el.classList.add('in'); });
  }
  PB.reveal = function (el) { if (io && !NOANIM) io.observe(el); else el.classList.add('in'); };

  /* ---------- parallax (individual translate property) ---------- */
  var par = [];
  function initParallax() {
    if (NOANIM) return;
    $$('[data-par]').forEach(function (el) { par.push({ el: el, k: parseFloat(el.getAttribute('data-par')) || 0.1, vis: true, top: 0, h: 0 }); });
    if (hasIO) { var pio = new IntersectionObserver(function (en) { en.forEach(function (x) { for (var i = 0; i < par.length; i++) if (par[i].el === x.target) par[i].vis = x.isIntersecting; }); }, { rootMargin: '120px' }); par.forEach(function (p) { pio.observe(p.el); }); }
  }
  function updateParallax() {
    for (var i = 0; i < par.length; i++) {
      var p = par[i]; if (!p.vis) continue;
      var r = p.el.parentElement.getBoundingClientRect(), c = r.top + r.height / 2 - PB.vh / 2;
      p.el.style.translate = '0 ' + (-c * p.k).toFixed(1) + 'px';
    }
  }

  /* ---------- magnetic buttons + cursor ---------- */
  var mags = [];
  function initMagnetic() {
    if (!fine || NOANIM) return;
    mags = $$('.mag');
    W.addEventListener('pointermove', function (e) {
      for (var i = 0; i < mags.length; i++) {
        var el = mags[i], r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy), R = Math.max(r.width, r.height) * 0.9 + 40;
        if (d < R) { el.style.translate = (dx * 0.22).toFixed(1) + 'px ' + (dy * 0.3).toFixed(1) + 'px'; el.classList.add('mg'); }
        else if (el.classList.contains('mg')) { el.style.translate = ''; el.classList.remove('mg'); }
      }
    }, { passive: true });
  }
  function initCursor() {
    var cur = $('cur'); if (!cur || !fine) return;
    var d = cur.querySelector('.x-cur-d'), r = cur.querySelector('.x-cur-r'), lab = cur.querySelector('.x-cur-r span');
    var x = -100, y = -100, rx = -100, ry = -100, shown = false;
    W.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      x = e.clientX; y = e.clientY;
      if (!shown) { shown = true; rx = x; ry = y; H.classList.add('has-cur'); }
      var t = e.target && e.target.closest ? e.target : null, hot = t && t.closest('a,button,[role=button],label,select,summary,[data-cursor],.frame,.marquee,.x-row,.x-tab'), tx = t && t.closest('input,textarea');
      var txt = hot && hot.getAttribute && hot.getAttribute('data-cursor');
      H.classList.toggle('cur-h', !!hot && !txt); H.classList.toggle('cur-l', !!txt); H.classList.toggle('cur-t', !!tx);
      if (lab) lab.textContent = txt || '';
    }, { passive: true });
    D.addEventListener('pointerleave', function () { H.classList.remove('has-cur'); shown = false; });
    W.addEventListener('pointerdown', function () { H.classList.add('cur-p'); }); W.addEventListener('pointerup', function () { H.classList.remove('cur-p'); });
    (function loop() {
      rx += (x - rx) * 0.2; ry += (y - ry) * 0.2;
      d.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; r.style.transform = 'translate3d(' + rx.toFixed(1) + 'px,' + ry.toFixed(1) + 'px,0)' + (H.classList.contains('cur-p') ? ' scale(.8)' : '');
      W.requestAnimationFrame(loop);
    })();
  }

  /* ---------- nav, menu, active section ---------- */
  var nv = $('nv'), links = [], pill = null, secs = [], hideY = 0;
  function initNav() {
    if (!nv) return;
    var wrap = nv.querySelector('.x-links'); pill = wrap && wrap.querySelector('.x-pill'); links = wrap ? $$('a', wrap) : [];
    links.forEach(function (a) {
      a.addEventListener('mouseenter', function () { movePill(a); });
      a.addEventListener('focus', function () { movePill(a); });
    });
    if (wrap) wrap.addEventListener('mouseleave', function () { movePill($$('a.on', wrap)[0]); });
    var mb = $('menu-btn'), menu = $('menu');
    function setMenu(open) { menu.classList.toggle('open', open); mb.setAttribute('aria-expanded', open); mb.querySelector('b').textContent = open ? 'Close' : 'Menu'; H.style.overflow = open ? 'hidden' : ''; if (open) nv.classList.remove('hide'); }
    if (mb && menu) {
      mb.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
      $$('a,button', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
      D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); mb.focus(); } });
      W.addEventListener('resize', function () { if (W.innerWidth >= 900 && menu.classList.contains('open')) setMenu(false); });
    }
    var ids = ['hero', 'proof', 'services', 'why', 'approach', 'work', 'research', 'about', 'speed', 'tools', 'faq', 'book', 'connect'];
    secs = ids.map(function (id) { var el = $(id); return el ? { id: id, el: el, top: 0 } : null; }).filter(Boolean);
  }
  function movePill(a) {
    if (!pill) return; if (!a) { pill.style.opacity = 0; return; }
    pill.style.opacity = 1; pill.style.width = a.offsetWidth + 'px'; pill.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }
  var curSec = '', navHidden = false, navSolid = false;
  function updateNav() {
    if (!nv) return;
    var y = PB.ty, menuOpen = $('menu') && $('menu').classList.contains('open');
    if (y < 700 || menuOpen) navHidden = false; else if (PB.v > 2.2) navHidden = true; else if (PB.v < -2.2) navHidden = false;
    var solid = y > 30;
    if (solid !== navSolid) { navSolid = solid; nv.classList.toggle('solid', solid); H.classList.toggle('scrolled', y > 60); }
    if (nv.classList.contains('hide') !== navHidden) nv.classList.toggle('hide', navHidden);
    var yc = PB.ty + PB.vh * 0.4, cur = secs[0] ? secs[0].id : '';
    for (var i = 0; i < secs.length; i++) if (secs[i].top <= yc) cur = secs[i].id;
    if (cur !== curSec) {
      curSec = cur; var any = null;
      /* `on` must be a real boolean: classList.toggle(name, undefined) flips the class instead of setting it (the Process link has no data-g group). */
      links.forEach(function (a) { var on = a.getAttribute('href') === '#' + cur || !!(a.dataset.g && a.dataset.g.split(',').indexOf(cur) > -1); a.classList.toggle('on', on); if (on) any = a; });
      movePill(any); H.setAttribute('data-sec', cur);
    }
  }

  /* ---------- route rail (wayfinding + altitude) ---------- */
  var rail = $('rail'), railA = [], altEl = $('alt'), altShown = -1;
  function layoutRail() {
    if (!rail) return; var max = Math.max(PB.docH - PB.vh, 1);
    railA.forEach(function (o) { var t = clamp(o.el.getBoundingClientRect().top + W.pageYOffset - 10, 0, max) / max; o.a.style.setProperty('--t', t.toFixed(4)); o.t = t; });
  }
  function initRail() {
    if (!rail) return;
    $$('a', rail).forEach(function (a) { var el = $(a.getAttribute('href').slice(1)); if (el) railA.push({ a: a, el: el, t: 0 }); });
  }
  function updateRail() {
    if (!rail) return;
    var alt = Math.round(PB.sp * 8848); if (alt !== altShown && altEl) { altShown = alt; altEl.textContent = alt.toLocaleString('en-US'); }
    var rc = curSec === 'why' ? 'services' : curSec; /* "Why me" has no dot of its own, so it keeps the Services dot lit */
    for (var i = 0; i < railA.length; i++) railA[i].a.classList.toggle('on', railA[i].el.id === rc);
  }

  /* ---------- clock ---------- */
  function initClock() {
    var c = $('clock-t'); if (!c) return;
    function t() { try { c.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' }); } catch (e) { c.textContent = '--:--'; } }
    t(); setInterval(t, 20000);
  }

  /* ---------- dialog awareness (custom cursor must hide behind top-layer dialogs) ---------- */
  (function () {
    if (!W.HTMLDialogElement) return;
    var sm = HTMLDialogElement.prototype.showModal;
    HTMLDialogElement.prototype.showModal = function () { H.classList.add('dlg-open'); return sm.apply(this, arguments); };
    D.addEventListener('close', function () { setTimeout(function () { if (!D.querySelector('dialog[open]')) H.classList.remove('dlg-open'); }, 0); }, true);
    D.addEventListener('cancel', function () { setTimeout(function () { if (!D.querySelector('dialog[open]')) H.classList.remove('dlg-open'); }, 0); }, true);
  })();

  /* ---------- command palette ---------- */
  function initPalette() {
    var dlg = $('pal'); if (!dlg || !dlg.showModal) return;
    var inp = $('pal-q'), list = $('pal-list'), items = [], act = 0;
    function go(id) { var el = $(id); if (el) el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }); }
    function openForm(svc) { var b = D.createElement('button'); b.setAttribute('data-open-form', ''); if (svc) b.setAttribute('data-service', svc); b.style.display = 'none'; D.body.appendChild(b); b.click(); b.remove(); }
    function ext(u) { W.open(u, '_blank', 'noopener'); }
    var cmds = [
      ['Start a project', 'Open the enquiry form', '+', function () { openForm(); }, 'action'],
      ['Email me', 'Opens your mail app', '@', function () { var b = D.querySelector('[data-mail]'); if (b) b.click(); }, 'action'],
      ['Book a call', 'Pick a day and time', '◷', function () { go('book'); }, 'action'],
      ['Go to Proof', 'Measured results', '01', function () { go('proof'); }, 'jump'],
      ['Go to Services', '22 ways I can help', '02', function () { go('services'); }, 'jump'],
      ['Go to Process', 'The climb: scope to handover', '03', function () { go('approach'); }, 'jump'],
      ['Go to Work', 'Selected projects', '04', function () { go('work'); }, 'jump'],
      ['Go to Research', 'The 99% that was not real', '05', function () { go('research'); }, 'jump'],
      ['Go to About', 'Who is behind the work', '06', function () { go('about'); }, 'jump'],
      ['Go to Depth & speed', 'Proficiency and turnaround', '07', function () { go('speed'); }, 'jump'],
      ['Go to Tools', 'The stack on my desk', '08', function () { go('tools'); }, 'jump'],
      ['Go to FAQ', 'Questions before you hire me', '09', function () { go('faq'); }, 'jump'],
      ['Go to Connect', 'Socials and contact', '10', function () { go('connect'); }, 'jump'],
      ['Back to top', 'Return to base camp', '↑', function () { W.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }, 'jump'],
      ['GitHub', 'biswal-prem-5677', 'GH', function () { ext('https://github.com/biswal-prem-5677'); }, 'link'],
      ['LinkedIn', 'priyabrata-biswal', 'in', function () { ext('https://www.linkedin.com/in/priyabrata-biswal-a58998341'); }, 'link'],
      ['Instagram', '@biswal_prem_5677', 'IG', function () { ext('https://www.instagram.com/biswal_prem_5677'); }, 'link'],
      ['X (Twitter)', '@PRIYABRATA29016', 'X', function () { ext('https://x.com/PRIYABRATA29016'); }, 'link'],
      ['Calm mode', 'Pause particles, leaves and effects', '◐', function () { var on = H.classList.toggle('calm'); if (PB.world) PB.world.calm(on); }, 'setting']
    ];
    function render(q) {
      q = (q || '').toLowerCase().trim(); items = cmds.filter(function (c) { return !q || (c[0] + ' ' + c[1] + ' ' + c[4]).toLowerCase().indexOf(q) > -1; }); act = 0;
      list.innerHTML = ''; if (!items.length) { list.innerHTML = '<li class="x-pal-empty" style="cursor:default;display:block">Nothing matches. Try &ldquo;services&rdquo; or &ldquo;email&rdquo;.</li>'; return; }
      items.forEach(function (c, i) {
        var li = D.createElement('li'); li.setAttribute('role', 'option'); li.innerHTML = '<b></b><span></span><small></small>';
        li.firstChild.textContent = c[2]; li.children[1].textContent = c[0] + ' · ' + c[1]; li.children[2].textContent = c[4];
        li.addEventListener('click', function () { run(i); }); li.addEventListener('mousemove', function () { setAct(i); }); list.appendChild(li);
      }); setAct(0);
    }
    function setAct(i) { act = i; $$('li', list).forEach(function (li, k) { li.classList.toggle('on', k === i); if (k === i && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' }); }); }
    function run(i) { var c = items[i]; if (!c) return; dlg.close(); setTimeout(c[3], 60); }
    PB.palette = function () { render(''); inp.value = ''; if (!dlg.open) dlg.showModal(); setTimeout(function () { inp.focus(); }, 10); };
    inp.addEventListener('input', function () { render(inp.value); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setAct((act + 1) % Math.max(items.length, 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setAct((act - 1 + items.length) % Math.max(items.length, 1)); }
      else if (e.key === 'Enter') { e.preventDefault(); run(act); }
    });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    $$('[data-palette]').forEach(function (b) { b.addEventListener('click', PB.palette); });
    D.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName) || '';
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (dlg.open) dlg.close(); else PB.palette(); }
      else if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(tag) && !D.querySelector('dialog[open]')) { e.preventDefault(); PB.palette(); }
    });
    var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
    $$('.x-kbd b').forEach(function (b) { b.textContent = isMac ? '⌘K' : 'Ctrl K'; });
  }

  /* ---------- preloader ---------- */
  var readyDone = false;
  function ready() {
    if (readyDone) return; readyDone = true;
    H.classList.add('ready'); H.classList.remove('pre-on');
    $$('[data-split=hero]').forEach(function (el) { el.classList.add('in'); });
    $$('[data-hero-in]').forEach(function (el) { el.classList.add('in'); });
    if (PB.world && PB.world.start) PB.world.start();
    setTimeout(measure, 60); setTimeout(measure, 900);
  }
  function initPre() {
    var el = $('pre'), n = $('pre-n');
    if (!el || !H.classList.contains('pre-on')) { ready(); return; }
    var seen = false; try { seen = !!sessionStorage.getItem('pb8'); sessionStorage.setItem('pb8', '1'); } catch (e) {}
    var t0 = performance.now(), dur = seen ? 500 : 1300, loaded = D.readyState === 'complete', fin = false, shown = 0;
    W.addEventListener('load', function () { loaded = true; });
    function finish() {
      if (fin) return; fin = true; el.classList.add('go'); H.classList.remove('pre-on'); H.classList.add('ready-soon');
      setTimeout(ready, 380); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1500);
    }
    var sk = $('pre-skip'); if (sk) sk.addEventListener('click', finish);
    D.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !fin) finish(); });
    (function tick(t) {
      if (fin) return; var k = clamp((t - t0) / dur, 0, 1), target = loaded ? k : Math.min(k, 0.9);
      shown += (target - shown) * 0.2; if (loaded && k >= 1) shown = 1;
      var v = Math.round(shown * 100); if (n) n.textContent = v; el.style.setProperty('--pp', shown.toFixed(3));
      if (shown >= 0.999 || t - t0 > 4600) { finish(); return; }
      W.requestAnimationFrame(tick);
    })(performance.now());
  }

  /* ---------- boot ---------- */
  function boot() {
    initReveals(); initParallax(); initMagnetic(); initCursor(); initNav(); initRail(); initClock(); initPalette();
    if (PB.initSections) PB.initSections();
    measure(); W.requestAnimationFrame(frame); initPre();
    W.addEventListener('resize', function () { clearTimeout(boot.t); boot.t = setTimeout(measure, 120); });
    if ('ResizeObserver' in W) new ResizeObserver(function () { clearTimeout(boot.t2); boot.t2 = setTimeout(measure, 150); }).observe(D.body);
    W.addEventListener('load', function () { measure(); setTimeout(measure, 500); });
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { measure(); });
    W.addEventListener('pageshow', function (e) { if (e.persisted) measure(); });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();
