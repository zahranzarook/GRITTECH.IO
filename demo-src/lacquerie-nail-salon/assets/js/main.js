/* Lacquerie: site-wide behaviour (smooth scroll, nav, reveals, tilt cards, gallery, forms, cursor). */
(function () {
  var L = window.Lacq, $ = L.$, $$ = L.$$, root = document.documentElement;
  var REVIEWS = [
    ['The gel set lasted three full weeks and still looked glossy. I have stopped going anywhere else.', 'Hannah P.', 'Gel manicure'],
    ['Amara hand-painted tiny flowers on my nails for a wedding. Everyone asked who did them.', 'Dalia R.', 'Nail art set'],
    ['Calm, spotless and genuinely relaxing. The hand massage alone is worth the booking.', 'Priya N.', 'The full ritual'],
    ['I come in with a screenshot and leave with something better than the picture.', 'Sofia M.', 'Sculpted extensions'],
    ['Booking took thirty seconds and they were right on time. Rare and very welcome.', 'Jade O.', 'Classic manicure'],
    ['Lena talked me out of long coffin nails and into a short almond. She was right.', 'Mira K.', 'Custom set']
  ];
  var RIBBON = ['Gel', 'Hand-painted art', 'Sculpted extensions', 'Spa pedicures', 'Chrome', 'Cat-eye', 'French', 'Nail care rituals'];

  /* ---------- Smooth scroll ---------- */
  function initLenis() {
    if (!window.Lenis || L.reduced) return;
    L.lenis = new Lenis({ lerp: .09, smoothWheel: true });
    (function raf(t) { L.lenis.raf(t); requestAnimationFrame(raf); })(0);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute('href') === '#') return;
      var t = $(a.getAttribute('href')); if (!t) return;
      e.preventDefault(); L.lenis.scrollTo(t, { offset: -60, duration: 1.6 }); history.pushState(null, '', a.getAttribute('href'));
    });
  }
  L.lock = function (on) { if (L.lenis) { on ? L.lenis.stop() : L.lenis.start(); } root.style.overflow = on ? 'hidden' : ''; };

  /* ---------- Nav ---------- */
  function initNav() {
    var nav = $('.nav'), toggle = $('.nav__toggle'), menu = $('.menu'), last = 0; if (!nav) return;
    window.addEventListener('scroll', function () {
      var y = window.scrollY, dy = y - last; nav.classList.toggle('is-scrolled', y > 40);
      if (!menu || !menu.classList.contains('is-open')) { if (y > 300 && dy > 8) nav.classList.add('is-hidden'); else if (dy < -6 || y < 120) nav.classList.remove('is-hidden'); }
      last = y;
    }, { passive: true });
    nav.addEventListener('focusin', function () { nav.classList.remove('is-hidden'); });
    if (!toggle || !menu) return; menu.inert = true;
    function set(open) {
      menu.classList.toggle('is-open', open); menu.inert = !open; toggle.setAttribute('aria-expanded', open);
      toggle.innerHTML = L.icon(open ? 'close' : 'menu') + '<span class="sr-only">' + (open ? 'Close menu' : 'Open menu') + '</span>'; L.lock(open); nav.classList.remove('is-hidden');
    }
    toggle.addEventListener('click', function () { set(!menu.classList.contains('is-open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) { set(false); toggle.focus(); } });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    var els = $$('.rv, .rv-img'); if (!('IntersectionObserver' in window) || L.reduced) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- 3D tilt for service cards ---------- */
  function initTilt() {
    if (L.reduced) return;
    $$('.svc').forEach(function (card) {
      var t = $('.svc__tilt', card), raf;
      function move(e) {
        var r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          card.style.setProperty('--ry', ((x - .5) * 14) + 'deg'); card.style.setProperty('--rx', ((.5 - y) * 10) + 'deg');
          card.style.setProperty('--px', ((.5 - x) * 22) + 'px'); card.style.setProperty('--py', ((.5 - y) * 16) + 'px');
          card.style.setProperty('--mx', (x * 100) + '%'); card.style.setProperty('--my', (y * 100) + '%');
        });
      }
      function reset() { card.classList.remove('is-tilting'); ['--rx', '--ry', '--px', '--py'].forEach(function (p) { card.style.removeProperty(p); }); }
      card.addEventListener('pointerenter', function (e) { if (e.pointerType === 'touch') return; card.classList.add('is-tilting'); move(e); });
      card.addEventListener('pointermove', function (e) { if (e.pointerType !== 'touch') move(e); });
      card.addEventListener('pointerleave', reset);
    });
  }

  /* ---------- Gallery lightbox ---------- */
  function initGallery() {
    var dlg = $('.lightbox'), shots = $$('[data-shot]'); if (!dlg || !shots.length) return;
    var img = $('[data-lb-img]', dlg), cap = $('[data-lb-cap]', dlg), cur = 0;
    function show(i) { cur = (i + shots.length) % shots.length; var s = shots[cur]; img.src = s.dataset.full; img.alt = s.dataset.alt; cap.textContent = s.dataset.alt + '  (' + (cur + 1) + ' / ' + shots.length + ')'; }
    shots.forEach(function (s, i) { s.addEventListener('click', function () { show(i); dlg.showModal(); L.lock(true); }); });
    $('[data-lb-close]', dlg).addEventListener('click', function () { dlg.close(); });
    $('[data-lb-prev]', dlg).addEventListener('click', function () { show(cur - 1); });
    $('[data-lb-next]', dlg).addEventListener('click', function () { show(cur + 1); });
    dlg.addEventListener('close', function () { L.lock(false); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('lightbox__stage')) dlg.close(); });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
  }

  /* ---------- Marquees ---------- */
  function initMarquees() {
    var rb = $('[data-ribbon]'); if (rb) { var one = RIBBON.map(function (t) { return '<span>' + t + '</span>'; }).join(''); rb.innerHTML = one + one; }
    var q = $('[data-quotes]');
    if (q) {
      var html = REVIEWS.map(function (r) {
        return '<figure class="quote"><div class="stars" aria-label="5 out of 5">' + new Array(6).join(L.icon('sparkle')) + '</div><blockquote><p>\u201C' + L.esc(r[0]) + '\u201D</p></blockquote><footer><i aria-hidden="true">' + r[1].charAt(0) + '</i><div>' + L.esc(r[1]) + '<span>' + L.esc(r[2]) + '</span></div></footer></figure>';
      }).join('');
      q.innerHTML = html + (L.reduced ? '' : html.replace(/<figure/g, '<figure aria-hidden="true"'));
    }
  }

  /* ---------- Stylist "book with" ---------- */
  function initStylists() {
    $$('[data-stylist]').forEach(function (a) {
      a.addEventListener('click', function () { document.dispatchEvent(new CustomEvent('lacq:stylist', { detail: +a.dataset.stylist })); });
    });
  }

  /* ---------- Forms ---------- */
  function initForms() {
    $$('form[data-validate]').forEach(function (form) {
      var fields = $$('input, select, textarea', form).filter(function (i) { return i.required || i.type === 'email' || i.type === 'tel'; });
      function holder(i) { return i.closest('.field') || i.closest('.check') || i.parentNode; }
      function msgEl(i) { var h = holder(i), m = $('.field-error', h); if (!m) { m = document.createElement('p'); m.className = 'field-error'; m.id = (i.id || i.name) + '-err'; h.appendChild(m); } return m; }
      function check(i) {
        var v = (i.value || '').trim(), msg = '';
        if (i.type === 'checkbox') { if (i.required && !i.checked) msg = 'Please tick this box to continue.'; }
        else if (i.required && !v) msg = i.dataset.msg || 'This field is required.';
        else if (v && i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'Enter a valid email, like name@example.com.';
        else if (v && i.type === 'tel' && !/^\+?[0-9\s().-]{7,18}$/.test(v)) msg = 'Enter a valid phone number.';
        var h = holder(i), m = msgEl(i); h.classList.toggle('has-error', !!msg); m.textContent = msg; i.setAttribute('aria-invalid', !!msg);
        if (msg) i.setAttribute('aria-describedby', m.id); else i.removeAttribute('aria-describedby'); return !msg;
      }
      fields.forEach(function (i) { i.addEventListener('blur', function () { if (i.value) check(i); }); i.addEventListener('input', function () { if (holder(i).classList.contains('has-error')) check(i); }); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var bad = fields.filter(function (i) { return !check(i); }); if (bad.length) { bad[0].focus(); return; }
        if (form._extra && !form._extra()) return;
        var btn = $('[type="submit"]', form), label = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = 'Sending\u2026'; }
        setTimeout(function () {
          form.classList.add('is-done'); if (btn) { btn.disabled = false; btn.textContent = label; }
          form.dispatchEvent(new CustomEvent('lacq:done')); var ok = $('.form-success', form); if (ok) ok.focus();
        }, L.reduced ? 0 : 800);
      });
    });
  }

  /* ---------- Cursor drop ---------- */
  function initCursor() {
    if (L.touch || L.reduced) return;
    var d = document.createElement('div'); d.className = 'drop'; d.setAttribute('aria-hidden', 'true'); document.body.appendChild(d);
    var x = -100, y = -100, tx = -100, ty = -100;
    window.addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; d.classList.add('is-on'); });
    document.addEventListener('pointerleave', function () { d.classList.remove('is-on'); });
    document.addEventListener('pointerover', function (e) { d.classList.toggle('is-big', !!e.target.closest('a, button, .shot, .svc, input, select, textarea')); });
    (function loop() { x += (tx - x) * .22; y += (ty - y) * .22; d.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) rotate(-45deg)'; requestAnimationFrame(loop); })();
  }

  /* ---------- Boot ---------- */
  function boot() {
    var y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();
    L.set({}); /* paints the starting colour onto the page */
    initNav(); initForms(); initMarquees(); initStylists(); initGallery(); initTilt(); initReveal(); initCursor();
    if (L.initHand) L.initHand(); if (L.initBuilder) L.initBuilder(); if (L.initBooking) L.initBooking(); if (L.initBottle) L.initBottle();
    initLenis();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
