/* Desk scene controller: fit-to-width, pointer parallax, lamp switch, scroll-linked laptop lid + hologram, digital brain. */
(function () {
  'use strict';
  var art = document.querySelector('.tools-art'), desk = document.getElementById('desk');
  if (!art || !desk || !desk.querySelector('.dk')) return;
  var dk = desk.querySelector('.dk');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* scale the 480 x 680 design to the column */
  function fit() { var w = art.clientWidth || 480; art.style.setProperty('--k', Math.min(1, w / (window.innerWidth < 700 ? 520 : 480)).toFixed(4)); }
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(art); else window.addEventListener('resize', fit);
  fit();

  /* lamp switch */
  var lb = desk.querySelector('.lamp-btn');
  if (lb) lb.addEventListener('click', function () {
    var off = desk.classList.toggle('off'); lb.setAttribute('aria-pressed', off ? 'false' : 'true');
  });

  /* pointer parallax (mouse and pen; touch keeps scrolling) */
  var px = 0, py = 0, tpx = 0, tpy = 0, raf = 0;
  function apply() {
    px += (tpx - px) * 0.18; py += (tpy - py) * 0.18;
    dk.style.setProperty('--px', px.toFixed(3)); dk.style.setProperty('--py', py.toFixed(3));
    if (Math.abs(tpx - px) > 0.002 || Math.abs(tpy - py) > 0.002) raf = requestAnimationFrame(apply); else raf = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(apply); }
  desk.addEventListener('pointermove', function (e) {
    if (reduce || e.pointerType === 'touch') return;
    var r = desk.getBoundingClientRect();
    tpx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1, 1); tpy = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1, 1); kick();
  }, { passive: true });
  desk.addEventListener('pointerleave', function () { tpx = tpy = 0; kick(); });

  /* digital brain */
  var cv = desk.querySelector('.brain-cv'), brain = null;
  if (cv && window.DigitalBrain) {
    brain = new window.DigitalBrain(cv, { reduce: reduce, speed: 0.3 });
    window.__brain = brain;
    if (reduce) brain.still();
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { if (en[0].isIntersecting) brain.start(); else brain.stop(); }, { rootMargin: '120px' }).observe(cv);
    } else brain.start();
    if ('ResizeObserver' in window) new ResizeObserver(function () { brain.resize(); }).observe(cv);
  }

  /* scroll-linked: lid opens and the hologram rises as the scene comes into view; scroll direction spins the brain */
  var lastY = window.pageYOffset, ticking = false, openV = reduce ? 1 : 0, targetOpen = openV;
  function ease(t) { return t * t * (3 - 2 * t); }
  function onScroll() {
    var y = window.pageYOffset, dy = y - lastY; lastY = y;
    if (brain && !reduce) brain.nudge(clamp(dy * 0.008, -0.9, 0.9));
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var r = art.getBoundingClientRect(), vh = window.innerHeight || 800;
      var p = clamp((vh - r.top) / (vh * 0.55 + r.height * 0.25), 0, 1);
      targetOpen = reduce ? 1 : ease(p);
      stepOpen();
    });
  }
  function stepOpen() {
    openV += (targetOpen - openV) * 0.22;
    if (Math.abs(targetOpen - openV) < 0.003) openV = targetOpen;
    dk.style.setProperty('--open', openV.toFixed(3)); dk.style.setProperty('--holo', (0.15 + 0.85 * openV).toFixed(3));
    if (openV !== targetOpen) requestAnimationFrame(stepOpen);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();
