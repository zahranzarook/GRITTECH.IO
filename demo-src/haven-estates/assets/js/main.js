/* Haven Estates: site-wide behaviour (navigation, smooth scroll, motion, forms, accordions). */
(function () {
  var H = window.Haven, $ = H.$, $$ = H.$$;
  var root = document.documentElement;

  /* ---------- Smooth scroll (Lenis) ---------- */
  function initLenis() {
    if (!window.Lenis || H.reduced) return;
    H.lenis = new Lenis({ lerp: .09, smoothWheel: true });
    if (window.gsap && window.ScrollTrigger) {
      H.lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { H.lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function raf(t) { H.lenis.raf(t); requestAnimationFrame(raf); })(0);
    }
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute('href') === '#') return;
      var t = $(a.getAttribute('href')); if (!t) return;
      e.preventDefault(); H.lenis.scrollTo(t, { offset: -70, duration: 1.6 }); history.pushState(null, '', a.getAttribute('href'));
    });
  }

  /* ---------- Navigation ---------- */
  function initNav() {
    var nav = $('.nav'), toggle = $('.nav__toggle'), menu = $('.menu'), last = 0;
    if (!nav) return;
    function onScroll() {
      var y = window.scrollY, dy = y - last;
      nav.classList.toggle('is-scrolled', y > 40);
      if (!menu || !menu.classList.contains('is-open')) {
        if (y > 240 && dy > 6) nav.classList.add('is-hidden');
        else if (dy < -6 || y < 120) nav.classList.remove('is-hidden');
      }
      last = y;
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    nav.addEventListener('focusin', function () { nav.classList.remove('is-hidden'); });
    if (!toggle || !menu) return;
    menu.inert = true;
    function setMenu(open) {
      menu.classList.toggle('is-open', open); menu.inert = !open;
      toggle.setAttribute('aria-expanded', open);
      toggle.innerHTML = H.icon(open ? 'close' : 'menu') + '<span class="sr-only">' + (open ? 'Close menu' : 'Open menu') + '</span>';
      H.lock(open); nav.classList.remove('is-hidden');
      if (open) setTimeout(function () { var a = $('a', menu); a && a.focus({ preventScroll: true }); }, 400);
    }
    toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('is-open')); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); } });
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (m) { if (m.matches && menu.classList.contains('is-open')) setMenu(false); });
  }

  /* ---------- Forms (front-end only: validation + success state) ---------- */
  function initForms() {
    $$('form[data-validate]').forEach(function (form) {
      var fields = $$('input, select, textarea', form).filter(function (i) { return i.required || i.type === 'email' || i.type === 'tel'; });
      function holder(i) { return i.closest('.field') || i.closest('.check') || i.parentNode; }
      function msgEl(i) {
        var h = holder(i), m = $('.field-error', h);
        if (!m) { m = document.createElement('p'); m.className = 'field-error'; m.id = (i.id || i.name || 'f') + '-err'; h.appendChild(m); }
        return m;
      }
      function check(i) {
        var v = (i.value || '').trim(), msg = '';
        if (i.type === 'checkbox') { if (i.required && !i.checked) msg = 'Please tick this box to continue.'; }
        else if (i.required && !v) msg = i.dataset.msg || 'This field is required.';
        else if (v && i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = 'Enter a valid email address, like name@example.com.';
        else if (v && i.type === 'tel' && !/^\+?[0-9\s().-]{7,18}$/.test(v)) msg = 'Enter a valid phone number.';
        var h = holder(i), m = msgEl(i);
        h.classList.toggle('has-error', !!msg); m.textContent = msg;
        i.setAttribute('aria-invalid', !!msg); if (msg) i.setAttribute('aria-describedby', m.id); else i.removeAttribute('aria-describedby');
        return !msg;
      }
      fields.forEach(function (i) { i.addEventListener('blur', function () { if (i.value || holder(i).classList.contains('has-error')) check(i); }); i.addEventListener('input', function () { if (holder(i).classList.contains('has-error')) check(i); }); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var bad = fields.filter(function (i) { return !check(i); });
        if (bad.length) { bad[0].focus(); return; }
        var btn = $('[type="submit"]', form), label = btn && btn.textContent;
        if (btn) { btn.disabled = true; btn.textContent = 'Sending\u2026'; }
        setTimeout(function () {
          form.classList.add('is-done'); if (btn) { btn.disabled = false; btn.textContent = label; }
          var ok = $('.form-success', form); if (ok) ok.focus();
        }, H.reduced ? 0 : 800);
      });
    });
  }

  /* ---------- FAQ accordion ---------- */
  function initFaq() {
    var qs = $$('.faq-q');
    qs.forEach(function (q) {
      q.addEventListener('click', function () {
        var open = q.getAttribute('aria-expanded') === 'true';
        qs.forEach(function (o) { o.setAttribute('aria-expanded', 'false'); });
        q.setAttribute('aria-expanded', !open);
      });
    });
  }

  /* ---------- Testimonials marquee ---------- */
  function initMarquee() {
    $$('[data-marquee]').forEach(function (track) {
      track.innerHTML = H.data.reviews.map(function (r) {
        return '<figure class="quote"><blockquote><p>\u201C' + H.esc(r.q) + '\u201D</p></blockquote><footer><img src="' + H.img(r.img) + '" alt="" width="400" height="400" loading="lazy"><div>' + H.esc(r.n) + '<span>' + H.esc(r.r) + '</span></div></footer></figure>';
      }).join('');
      if (!H.reduced) {
        $$('figure', track).slice().forEach(function (f) { var c = f.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
      }
    });
  }

  /* ---------- Agents (tap to reveal on touch) ---------- */
  function initAgents() {
    var g = $('[data-agents]');
    if (g) g.innerHTML = H.data.agents.map(function (a, i) {
      return '<article class="agent"><div class="agent__photo"><img src="' + H.img(a.img) + '" alt="' + H.esc(a.name) + ', ' + H.esc(a.role) + '" width="896" height="1120" loading="lazy">' +
        '<div class="agent__contact" id="ag' + i + '"><a href="tel:' + a.phone.replace(/\s/g, '') + '">' + H.icon('phone') + a.phone + '</a><a href="mailto:' + a.email + '">' + H.icon('mail') + a.email + '</a></div></div>' +
        '<div class="agent__info"><div><h3>' + H.esc(a.name) + '</h3><p>' + H.esc(a.role) + '</p></div><button class="agent__toggle" type="button" aria-expanded="false" aria-controls="ag' + i + '" aria-label="Contact ' + H.esc(a.name) + '">' + H.icon('plus') + '</button></div></article>';
    }).join('');
    $$('.agent__toggle').forEach(function (b) {
      b.addEventListener('click', function () { var a = b.closest('.agent'), on = a.classList.toggle('is-open'); b.setAttribute('aria-expanded', on); });
    });
  }

  /* ---------- Motion (GSAP + ScrollTrigger) ---------- */
  function splitLines(el) {
    var text = el._text || (el._text = el.textContent.trim().replace(/\s+/g, ' '));
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(' ').map(function (w) { return '<span style="display:inline-block">' + H.esc(w) + '</span>'; }).join(' ');
    var lines = [], cur = [], top = null;
    $$('span', el).forEach(function (w) {
      if (top === null || Math.abs(w.offsetTop - top) > 4) { if (cur.length) lines.push(cur); cur = []; top = w.offsetTop; }
      cur.push(w.textContent);
    });
    if (cur.length) lines.push(cur);
    el.innerHTML = lines.map(function (l) { return '<span class="line-mask" aria-hidden="true"><span>' + l.join(' ') + '</span></span>'; }).join('');
    el.classList.add('is-split');
  }

  function showCounters() { $$('[data-count]').forEach(function (el) { el.textContent = H.num(+el.dataset.count) + (el.dataset.suffix || ''); }); }

  function initMotion() {
    if (H.reduced || !window.gsap || !window.ScrollTrigger) { root.classList.remove('has-motion'); showCounters(); return; }
    gsap.registerPlugin(ScrollTrigger);
    var ST = ScrollTrigger;

    var heads = $$('.reveal-lines');
    heads.forEach(function (el) {
      splitLines(el);
      var inner = function () { return $$('.line-mask > span', el); };
      gsap.set(inner(), { yPercent: 115 });
      ST.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () {
        el._done = true;
        gsap.to(inner(), { yPercent: 0, duration: 1.3, ease: 'power4.out', stagger: .09, delay: +el.dataset.delay || 0 });
      } });
    });
    var rt, w0 = window.innerWidth;
    window.addEventListener('resize', function () {
      clearTimeout(rt); rt = setTimeout(function () {
        if (window.innerWidth === w0) return; w0 = window.innerWidth;
        heads.forEach(function (el) { splitLines(el); gsap.set($$('.line-mask > span', el), { yPercent: el._done ? 0 : 115 }); });
        ST.refresh();
      }, 250);
    });

    $$('.unmask-img').forEach(function (w) {
      var img = $('img', w); gsap.set(w, { clipPath: 'inset(0 0 100% 0)' });
      ST.create({ trigger: w, start: 'top 90%', once: true, onEnter: function () {
        gsap.to(w, { clipPath: 'inset(0 0 0% 0)', duration: 1.5, ease: 'power4.inOut', clearProps: 'clipPath' });
        if (img) gsap.fromTo(img, { scale: 1.25 }, { scale: 1, duration: 2.1, ease: 'power3.out', clearProps: 'transform' });
      } });
    });

    $$('[data-stagger]').forEach(function (c) {
      ST.create({ trigger: c, start: 'top 86%', once: true, onEnter: function () {
        gsap.to(c.children, { opacity: 1, y: 0, duration: 1.2, ease: 'power3.out', stagger: .12, onComplete: function () { c.classList.add('is-in'); gsap.set(c.children, { clearProps: 'transform,opacity' }); } });
      } });
    });
    $$('[data-fade]').forEach(function (el) {
      ST.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () { gsap.to(el, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', delay: +el.dataset.delay || 0, onComplete: function () { el.classList.add('is-in'); gsap.set(el, { clearProps: 'transform,opacity' }); } }); } });
    });

    $$('[data-count]').forEach(function (el) {
      var end = +el.dataset.count, suffix = el.dataset.suffix || '', o = { v: 0 };
      el.textContent = '0' + suffix;
      ST.create({ trigger: el, start: 'top 92%', once: true, onEnter: function () {
        gsap.to(o, { v: end, duration: 2.4, ease: 'power3.out', onUpdate: function () { el.textContent = H.num(Math.round(o.v)) + suffix; } });
      } });
    });

    var hero = $('.hero__media');
    if (hero) {
      gsap.fromTo($('img', hero), { scale: 1.14 }, { scale: 1, duration: 2.6, ease: 'power3.out' });
      gsap.to(hero, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
    $$('.hero .search-panel, .hero__sub, .hero__cta').forEach(function (el, i) { gsap.from(el, { y: 30, opacity: 0, duration: 1.2, ease: 'power3.out', delay: .7 + i * .12 }); });
    window.addEventListener('load', function () { ST.refresh(); });
    if (window.ResizeObserver) new ResizeObserver(function () { ST.refresh(); }).observe(document.body);
  }

  /* ---------- Boot ---------- */
  function boot() {
    var y = $('[data-year]'); if (y) y.textContent = new Date().getFullYear();
    initNav(); initForms(); initFaq(); initMarquee(); initAgents();
    if ($('[data-property]')) H.initProperty();
    else { H.renderFeatured(); H.initFloorPickers(); H.initMaps(); H.initCompare(); H.initMortgage(); if (H.initListings) H.initListings(); }
    initLenis();
    var run = function () { initMotion(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(run); else run();
    setTimeout(function () { if (!root.classList.contains('motion-ready') && root.classList.contains('has-motion') && !window.gsap) root.classList.remove('has-motion'); }, 3500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
