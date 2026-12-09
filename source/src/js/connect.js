/* Connect scene: gentle pointer parallax (mouse and pen only; touch keeps scrolling). */
(function () {
  'use strict';
  var box = document.querySelector('.connect-box'), art = box && box.querySelector('.mug-art');
  if (!box || !art || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  var raf = 0, tx = 0, ty = 0, x = 0, y = 0;
  function step() {
    x += (tx - x) * 0.2; y += (ty - y) * 0.2;
    art.style.setProperty('--cx', x.toFixed(3)); art.style.setProperty('--cy', y.toFixed(3));
    raf = (Math.abs(tx - x) > 0.003 || Math.abs(ty - y) > 0.003) ? requestAnimationFrame(step) : 0;
  }
  box.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var r = box.getBoundingClientRect();
    tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
    ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
  box.addEventListener('pointerleave', function () { tx = ty = 0; if (!raf) raf = requestAnimationFrame(step); });
})();
