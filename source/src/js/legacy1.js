
(function () {
  'use strict';
  var EMAIL = ['priyabratabiswal567', 'gmail.com'].join('@'); /* assembled at runtime, never printed on the page */
  var doc = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canHover = window.matchMedia && window.matchMedia('(hover: hover)').matches;
  var hasIO = 'IntersectionObserver' in window;
  if (reduce || !hasIO) doc.classList.add('no-anim');
  /* Cursor spotlight inside glowing boxes, plus a light 3D tilt */
  document.querySelectorAll('.gl').forEach(function (el) {
    var tilt = el.classList.contains('tilt');
    var max = el.classList.contains('portrait-tilt') ? 8 : 4;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      if (tilt && canHover && !reduce) {
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', (px * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-py * max * 2).toFixed(2) + 'deg');
      }
    });
    if (tilt) {
      el.addEventListener('pointerleave', function () {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    }
  });
  var pt = document.querySelector('.tiltwrap');
  if (pt && canHover && !reduce) {
    pt.addEventListener('pointermove', function (e) {
      var r = pt.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      pt.style.setProperty('--ry', (px * 14).toFixed(2) + 'deg');
      pt.style.setProperty('--rx', (-py * 14).toFixed(2) + 'deg');
    });
    pt.addEventListener('pointerleave', function () {
      pt.style.setProperty('--rx', '0deg');
      pt.style.setProperty('--ry', '0deg');
    });
  }

  /* Bars fill in over time as soon as their block appears, so they are complete well before the block reaches the top */
  var barBlocks = document.querySelectorAll('[data-bars]');
  if (hasIO && !reduce) {
    var barIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('on'); barIO.unobserve(en.target); }
      });
    }, { threshold: 0, rootMargin: '0px 0px 0px 0px' });
    barBlocks.forEach(function (b) {
      b.querySelectorAll('.fill, .pr-fill, .tl-bar').forEach(function (f, i) { f.style.setProperty('--i', i); });
      barIO.observe(b);
    });
  } else {
    barBlocks.forEach(function (b) { b.classList.add('on'); });
  }

  /* Count-up numbers */
  if (hasIO && !reduce) {
    var cIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; cIO.unobserve(el);
        var target = parseFloat(el.getAttribute('data-count'));
        var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
        var suffix = el.getAttribute('data-suffix') || '';
        var start = null, dur = 1200;
        function tick(ts) {
          if (start === null) start = ts;
          var p = Math.min((ts - start) / dur, 1), e = 1 - Math.pow(1 - p, 3);
          el.textContent = (target * e).toFixed(dec) + suffix;
          if (p < 1) requestAnimationFrame(tick); else el.textContent = target.toFixed(dec) + suffix;
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.5 });
    document.querySelectorAll('[data-count]').forEach(function (el) { cIO.observe(el); });
  }

  /* Portrait carousel */
  var slides = document.querySelectorAll('.slide');
  var dotBtns = document.querySelectorAll('.dots button');
  var cur = 0, timer = null;
  function show(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach(function (s, k) { s.classList.toggle('on', k === cur); });
    dotBtns.forEach(function (d, k) { d.setAttribute('aria-current', k === cur ? 'true' : 'false'); });
  }
  function play() { if (reduce || slides.length < 2) return; stop(); timer = setInterval(function () { show(cur + 1); }, 4800); }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }
  dotBtns.forEach(function (d, k) { d.addEventListener('click', function (e) { e.stopPropagation(); show(k); play(); }); });
  var frame = document.querySelector('.frame');
  if (frame) { frame.addEventListener('pointerenter', stop); frame.addEventListener('pointerleave', play); }
  show(0); play();

  /* Click the photo = next photo; double-click (or double-tap) = zoom in */
  var lb = document.getElementById('lightbox');
  var clickTimer = null;
  function zoomIn() {
    if (!lb || typeof lb.showModal !== 'function') return;
    var img = lb.querySelector('img'); var src = slides[cur];
    img.src = src.currentSrc || src.src; img.alt = src.alt;
    stop(); lb.showModal();
  }
  if (frame) {
    frame.addEventListener('click', function (e) {
      if (e.target.closest('.dots')) return;
      if (clickTimer) { clearTimeout(clickTimer); clickTimer = null; zoomIn(); return; }
      clickTimer = setTimeout(function () { clickTimer = null; show(cur + 1); play(); }, 270);
    });
    frame.setAttribute('tabindex', '0');
    frame.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { show(cur + 1); play(); } else if (e.key === 'ArrowLeft') { show(cur - 1); play(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zoomIn(); }
    });
  }
  if (lb) {
    lb.addEventListener('click', function () { lb.close(); });
    lb.addEventListener('close', function () { play(); });
  }

  /* Floating CTA hides wherever the page already offers its own call to action: booking, connect, summit and the footer */
  var fcta = document.getElementById('float-cta');
  var connect = document.getElementById('connect');
  if (fcta && hasIO) {
    var seen = {}, zones = ['book', 'connect', 'summit'].map(function (id) { return document.getElementById(id); });
    zones.push(document.querySelector('footer'));
    var zio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { seen[en.target.id || 'foot'] = en.isIntersecting; });
      var any = false, k; for (k in seen) if (seen[k]) any = true;
      fcta.classList.toggle('hide', any);
    }, { threshold: 0.2 });
    zones.forEach(function (z) { if (z) zio.observe(z); });
    var hc = document.querySelector('.x-cta');
    if (hc) new IntersectionObserver(function (en) {
      en.forEach(function (e) { seen.hero = e.isIntersecting; });
      var any = false, k; for (k in seen) if (seen[k]) any = true;
      fcta.classList.toggle('hide', any);
    }, { threshold: 0 }).observe(hc);
  }

  /* Fallen leaves land in a heap when the page foot comes into view */
  var pile = document.querySelector('.pile');
  if (pile) {
    if (hasIO) new IntersectionObserver(function (en, o) { if (en[0].isIntersecting) { pile.classList.add('in'); o.disconnect(); } }, { threshold: 0.05 }).observe(pile.parentElement);
    else pile.classList.add('in');
  }

  /* Email buttons open the mail app with my address already in "To". The address is never printed on the page. */
  document.querySelectorAll('[data-mail]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var svc = btn.getAttribute('data-service') || '';
      var body = 'Hi Priyabrata,\n\nWhat I need help with:\n\nBudget:\nTimeline / urgency:\nMy availability for a call:\n\nThanks,';
      var a = document.createElement('a');
      a.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Project enquiry' + (svc ? ': ' + svc : '')) + '&body=' + encodeURIComponent(body);
      a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove();
    });
  });

  /* Enquiry form */
  var dlg = document.getElementById('enquiry');
  if (!dlg) return;
  var form = dlg.querySelector('form');
  var state = dlg.querySelector('.form-state');
  var lastFocus = null;

  var FIELDS = [['name', 'Name'], ['email', 'Email'], ['phone', 'Phone / WhatsApp'], ['company', 'Company'], ['service', 'Service needed'],
    ['budget', 'Budget'], ['timeline', 'Timeline and urgency'], ['availability', 'Best time to talk'], ['contact', 'Preferred way to reply'], ['link', 'Reference link']];
  function mailtoFor(data) {
    var subject = 'Project enquiry: ' + data.service + ' (' + data.name + ')';
    var body = FIELDS.map(function (f) { return f[1] + ': ' + (data[f[0]] || '-'); }).join('\n') + '\n\nProject details:\n' + data.details;
    return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  var DRAFT = 'pb_enquiry_draft';
  function saveDraft(d) { try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch (e) {} }
  function clearDraft() { try { localStorage.removeItem(DRAFT); } catch (e) {} }
  function setState(kind, html) {
    state.hidden = false; state.className = 'form-state' + (kind === 'ok' ? ' ok' : '');
    state.innerHTML = html;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function openForm(service) {
    lastFocus = document.activeElement;
    state.hidden = true; state.innerHTML = '';
    form.classList.remove('sending');
    form.querySelectorAll('.field').forEach(function (f) { f.classList.remove('bad'); });
    if (service) form.elements.service.value = service;
    else {
      try { var d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); if (d) Object.keys(d).forEach(function (k) { if (form.elements[k] && !form.elements[k].value) form.elements[k].value = d[k]; }); } catch (e) {}
    }
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else window.location.href = 'mailto:' + EMAIL;
    setTimeout(function () { var f = form.elements[form.elements.name.value ? 'service' : 'name']; if (f && f.focus) f.focus(); }, 60);
  }
  document.querySelectorAll('[data-open-form]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); openForm(b.getAttribute('data-service')); });
  });
  dlg.querySelector('.x').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });

  function validate() {
    var ok = true;
    function mark(name, good) {
      var f = form.elements[name].closest('.field');
      f.classList.toggle('bad', !good); if (!good) ok = false;
    }
    mark('name', form.elements.name.value.trim().length >= 2);
    mark('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.elements.email.value.trim()));
    mark('service', form.elements.service.value.trim().length >= 2);
    mark('details', form.elements.details.value.trim().length >= 15);
    return ok;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (form.elements._honey.value) return;
    if (!validate()) { var bad = form.querySelector('.field.bad input, .field.bad select, .field.bad textarea'); if (bad) bad.focus(); return; }
    var data = {};
    FIELDS.forEach(function (f) { data[f[0]] = (form.elements[f[0]].value || '').trim(); });
    data.details = form.elements.details.value.trim();
    saveDraft(data);
    form.classList.add('sending');
    setState('', 'Sending your brief…');
    var fallback = function () {
      form.classList.remove('sending');
      setState('', 'I could not send this directly from here, so your answers are ready in an email instead. Press the button and your email app opens with everything filled in; just hit send.<br><div class="alt"><a class="btn primary" href="' + esc(mailtoFor(data)) + '">Open my email app</a></div><br><span class="fine">Your answers are saved on this device, so nothing is lost if you close this window.</span>');
    };
    var ctrl = window.AbortController ? new AbortController() : null;
    var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 12000);
    fetch('https://formsubmit.co/ajax/' + EMAIL, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      signal: ctrl ? ctrl.signal : undefined,
      body: JSON.stringify({
        Name: data.name, Email: data.email, 'Phone / WhatsApp': data.phone, Company: data.company, 'Service needed': data.service,
        Budget: data.budget, 'Timeline and urgency': data.timeline, 'Best time to talk': data.availability,
        'Preferred way to reply': data.contact, 'Reference link': data.link, 'Project details': data.details,
        _replyto: data.email, _subject: 'New project enquiry: ' + data.service + ' (' + data.name + ')', _template: 'table', _captcha: 'false'
      })
    }).then(function (r) { return r.json(); }).then(function (j) {
      clearTimeout(to); form.classList.remove('sending');
      if (j && (j.success === true || j.success === 'true')) {
        setState('ok', '<strong>Thank you, ' + esc(data.name) + '.</strong> Your brief is with me. I will reply to ' + esc(data.email) + ' personally.');
        form.reset(); clearDraft();
      } else { fallback(); }
    }).catch(function () { clearTimeout(to); fallback(); });
  });
})();

