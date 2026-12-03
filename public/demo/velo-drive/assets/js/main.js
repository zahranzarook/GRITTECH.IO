/* ==========================================================================
   VELO DRIVE - core (loaded on every page after GSAP, ScrollTrigger, Lenis,
   icons.js and fleet-data.js)
   ========================================================================== */
(function () {
  'use strict';
  var V = (window.Velo = {});
  var root = document.documentElement;

  /* ---------- Environment ---------- */
  V.rtl = root.dir === 'rtl' || getComputedStyle(root).direction === 'rtl';
  V.dir = V.rtl ? -1 : 1;
  V.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  V.fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  V.hasGsap = !!window.gsap;
  if (!V.hasGsap) root.classList.add('no-js');
  if (V.reduce) root.classList.add('reduce');
  if (V.hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  /* ---------- Utilities ---------- */
  V.$ = function (s, c) { return (c || document).querySelector(s); };
  V.$$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  V.qs = new URLSearchParams(location.search);
  V.clamp = function (n, a, b) { return Math.min(b, Math.max(a, n)); };
  V.money = function (n) { return '$' + Math.round(n).toLocaleString('en-US'); };
  V.icon = function (name, cls) {
    return '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (window.VELO_ICONS[name] || '') + '</svg>';
  };
  V.fleet = window.VELO_FLEET || [];
  V.byId = function (id) { return V.fleet.find(function (c) { return c.id === id; }); };
  V.catLabel = function (id) { var c = window.VELO_CATEGORIES.find(function (x) { return x.id === id; }); return c ? c.label : id; };
  V.locName = function (id) { var l = window.VELO_LOCATIONS.find(function (x) { return x.id === id; }); return l ? l.name : id; };
  V.ANGLES = ['side', '34', 'front', 'rear'];
  V.ANGLE_LABEL = { side: 'Side', '34': '3/4', front: 'Front', rear: 'Rear' };
  V.angles = function (car, ci) {
    var im = car.colours[ci || 0].images;
    return V.ANGLES.filter(function (a) { return im[a]; });
  };
  V.src = function (car, ci, angle) {
    var im = car.colours[ci || 0].images;
    var f = im[angle] || im['34'] || im.side;
    return 'assets/img/cars/' + f + '.webp';
  };
  V.preload = function (car) {
    car.colours.forEach(function (c) { Object.keys(c.images).forEach(function (a) { var i = new Image(); i.src = 'assets/img/cars/' + c.images[a] + '.webp'; }); });
  };

  /* Dates and pricing */
  V.iso = function (d) { var m = d.getMonth() + 1, day = d.getDate(); return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day; };
  V.parse = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  V.addDays = function (d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; };
  V.fmtDate = function (s) {
    if (!s) return '';
    return new Intl.DateTimeFormat(root.lang || 'en', { weekday: 'short', day: 'numeric', month: 'short' }).format(V.parse(s));
  };
  V.days = function (pd, pt, rd, rt) {
    if (!pd || !rd) return 1;
    var a = V.parse(pd), b = V.parse(rd);
    var ph = (pt || '10:00').split(':'), rh = (rt || '10:00').split(':');
    a.setHours(+ph[0], +ph[1]); b.setHours(+rh[0], +rh[1]);
    return Math.max(1, Math.ceil((b - a) / 864e5 - 0.0001));
  };
  V.discount = function (days) { return days >= 28 ? 0.18 : days >= 7 ? 0.08 : 0; };
  V.rate = function (car, days) { return car.price * (1 - V.discount(days)); };
  V.times = function () {
    var out = [];
    for (var h = 0; h < 24; h++) for (var m = 0; m < 60; m += 30) out.push((h < 10 ? '0' : '') + h + ':' + (m ? m : '00'));
    return out;
  };
  V.timeOptions = function (sel) { return V.times().map(function (t) { return '<option' + (t === sel ? ' selected' : '') + '>' + t + '</option>'; }).join(''); };
  V.locOptions = function (sel) { return window.VELO_LOCATIONS.map(function (l) { return '<option value="' + l.id + '"' + (l.id === sel ? ' selected' : '') + '>' + l.name + '</option>'; }).join(''); };

  /* Trip state (kept for the session so the widget, car page and booking agree) */
  V.trip = {
    get: function () {
      var d = V.addDays(new Date(), 1);
      var def = { pickup: 'airport', dropoff: 'airport', pDate: V.iso(d), pTime: '10:00', rDate: V.iso(V.addDays(d, 3)), rTime: '10:00', car: '', extras: [] };
      try { return Object.assign(def, JSON.parse(sessionStorage.getItem('velo.trip') || '{}')); } catch (e) { return def; }
    },
    set: function (patch) {
      var t = Object.assign(V.trip.get(), patch);
      try { sessionStorage.setItem('velo.trip', JSON.stringify(t)); } catch (e) { /* storage blocked */ }
      return t;
    }
  };

  /* Animated number */
  V.count = function (el, to, o) {
    o = o || {};
    var fmt = o.fmt || function (n) { return Math.round(n); };
    var from = parseFloat(el.dataset.v || '0') || 0;
    el.dataset.v = to;
    if (!V.hasGsap || V.reduce) { el.textContent = fmt(to); return; }
    var obj = { n: from };
    gsap.to(obj, { n: to, duration: o.dur || 0.9, ease: 'power3.out', overwrite: false, onUpdate: function () { el.textContent = fmt(obj.n); }, onComplete: function () { el.textContent = fmt(to); } });
  };

  /* ---------- Chrome (header, mobile menu, footer) ---------- */
  function chrome() {
    var page = document.body.dataset.page || '';
    var links = [
      ['Fleet', 'fleet.html', 'fleet'],
      ['Chauffeur', 'index.html#chauffeur', ''],
      ['Long-term', 'index.html#plans', ''],
      ['Locations', 'index.html#locations', ''],
      ['Contact', 'contact.html', 'contact']
    ];
    var nav = links.map(function (l) { return '<a href="' + l[1] + '"' + (l[2] && l[2] === page ? ' aria-current="page"' : '') + '>' + l[0] + '</a>'; }).join('');
    var mob = links.concat([['Book now', 'booking.html', 'booking']]).slice(0, 5).map(function (l, i) { return '<a href="' + l[1] + '" style="--i:' + i + '">' + l[0] + '</a>'; }).join('');
    var logo = '<a class="logo" href="index.html" aria-label="Velo Drive, home"><svg viewBox="0 0 40 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 4l11 17L24 4"/><path d="M20 21l5-8M27 13h11"/></svg><b>Velo<i>Drive</i></b></a>';
    var h = '<a class="skip" href="#main">Skip to content</a>' +
      '<header class="site-header" id="header"><div class="container header-in">' + logo +
      '<nav class="nav" aria-label="Primary">' + nav + '<a class="btn btn--sm" href="booking.html" data-magnetic>Book now</a></nav>' +
      '<button class="burger" id="burger" aria-expanded="false" aria-controls="mmenu" aria-label="Open menu">' + V.icon('menu') + '</button></div></header>' +
      '<div class="mobile-menu" id="mmenu" role="dialog" aria-modal="true" aria-label="Menu">' + mob + '<a class="btn" href="booking.html" style="--i:5">Book now' + V.icon('arrow-right', 'i-flip') + '</a></div>';
    document.body.insertAdjacentHTML('afterbegin', h);

    var f = document.getElementById('site-footer');
    if (f) {
      f.outerHTML = '<footer class="footer"><div class="container">' +
        '<div class="footer-top"><div class="news"><h3>Good cars, rarely in your inbox.</h3>' +
        '<form id="news-form" novalidate><label class="sr" for="news-email">Email address</label><input id="news-email" type="email" placeholder="Your email" autocomplete="email" required><button class="btn btn--sm" type="submit">Subscribe</button></form><small id="news-msg" role="status"></small></div>' +
        '<div class="fcols"><div><h4>Rent</h4><a href="fleet.html">Fleet</a><a href="index.html#chauffeur">Chauffeur</a><a href="index.html#plans">Long-term</a><a href="booking.html">Book now</a></div>' +
        '<div><h4>Company</h4><a href="index.html#why">Why Velo Drive</a><a href="index.html#locations">Locations</a><a href="contact.html">Careers</a><a href="contact.html">Press</a></div>' +
        '<div><h4>Support</h4><a href="contact.html">Contact</a><a href="contact.html#faq">FAQ</a><a href="tel:+10000000000">+1 (000) 000-0000</a><a href="mailto:hello@velodrive.example">hello@velodrive.example</a></div></div></div>' +
        '<div class="footer-bot"><div class="socials">' +
        '<a href="contact.html" aria-label="Instagram">' + V.icon('instagram') + '</a><a href="contact.html" aria-label="X">' + V.icon('x') + '</a><a href="contact.html" aria-label="LinkedIn">' + V.icon('linkedin') + '</a><a href="contact.html" aria-label="YouTube">' + V.icon('youtube') + '</a></div>' +
        '<span>&copy; <span id="yr"></span> Velo Drive. All rights reserved.</span>' +
        '<div class="legal"><a href="contact.html">Terms</a><a href="contact.html">Privacy</a><a href="contact.html">Cookies</a></div></div></div></footer>';
      document.getElementById('yr').textContent = new Date().getFullYear();
      var nf = document.getElementById('news-form');
      nf.addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = document.getElementById('news-email'), msg = document.getElementById('news-msg');
        if (!/^\S+@\S+\.\S+$/.test(inp.value)) { msg.textContent = 'Please enter a valid email address.'; inp.focus(); return; }
        msg.textContent = 'Thanks, you are on the list.'; inp.value = '';
      });
    }

    /* Header behaviour: hide on scroll down, show on scroll up */
    var header = document.getElementById('header'), last = 0, ticking = false;
    function onScroll() {
      var y = window.scrollY || 0;
      header.classList.toggle('is-solid', y > 40);
      if (y > 220 && y > last + 4) header.classList.add('is-hidden');
      else if (y < last - 4 || y < 220) header.classList.remove('is-hidden');
      last = y; ticking = false;
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();

    /* Mobile menu */
    var burger = document.getElementById('burger'), menu = document.getElementById('mmenu');
    function toggleMenu(open) {
      menu.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      burger.innerHTML = V.icon(open ? 'close' : 'menu');
      if (V.lenis) open ? V.lenis.stop() : V.lenis.start();
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) header.classList.remove('is-hidden');
    }
    burger.addEventListener('click', function () { toggleMenu(!menu.classList.contains('is-open')); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) toggleMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('is-open')) { toggleMenu(false); burger.focus(); } });
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (m) { if (m.matches) toggleMenu(false); });
  }

  /* ---------- Smooth scroll (Lenis) ---------- */
  function smooth() {
    if (!window.Lenis || !V.hasGsap || V.reduce) return;
    V.lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 1 });
    if (window.ScrollTrigger) V.lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (t) { V.lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    /* anchor links */
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href*="#"]');
      if (!a) return;
      var u = new URL(a.href, location.href);
      if (u.pathname !== location.pathname || !u.hash || u.hash === '#') return;
      var t = document.querySelector(u.hash);
      if (!t) return;
      e.preventDefault();
      V.lenis.scrollTo(t, { offset: -40, duration: 1.4 });
      history.replaceState(null, '', u.hash);
    });
  }
  V.scrollToHash = function () {
    if (location.hash && V.lenis) { var t = document.querySelector(location.hash); if (t) setTimeout(function () { V.lenis.scrollTo(t, { offset: -40, immediate: true }); }, 60); }
  };

  /* ---------- Magnetic buttons, reveal, accordion ---------- */
  V.magnetic = function (scope) {
    if (!V.hasGsap || V.reduce || !V.fine) return;
    V.$$('.btn, [data-magnetic]', scope).forEach(function (el) {
      if (el._mag) return; el._mag = true;
      var xt = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
      var yt = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        xt((e.clientX - (r.left + r.width / 2)) * 0.28);
        yt((e.clientY - (r.top + r.height / 2)) * 0.34);
      });
      el.addEventListener('pointerleave', function () { xt(0); yt(0); });
    });
  };

  V.reveal = function (scope) {
    if (!V.hasGsap || V.reduce || !window.ScrollTrigger) return;
    var els = V.$$('[data-reveal]', scope).filter(function (e) { return !e._rv; });
    els.forEach(function (e) { e._rv = 1; });
    ScrollTrigger.batch(els, {
      start: 'top 92%', once: true,
      onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', stagger: 0.09, overwrite: true }); }
    });
  };

  V.accordion = function (rootEl) {
    var items = V.$$('.faq-item', rootEl);
    items.forEach(function (it, i) {
      var q = V.$('.faq-q', it), a = V.$('.faq-a', it);
      q.id = q.id || 'faq-q-' + i; a.id = a.id || 'faq-a-' + i;
      q.setAttribute('aria-controls', a.id); a.setAttribute('role', 'region'); a.setAttribute('aria-labelledby', q.id);
      q.setAttribute('aria-expanded', 'false');
      q.addEventListener('click', function () {
        var open = q.getAttribute('aria-expanded') === 'true';
        items.forEach(function (o) { V.$('.faq-q', o).setAttribute('aria-expanded', 'false'); });
        q.setAttribute('aria-expanded', String(!open));
        if (V.lenis) setTimeout(function () { if (window.ScrollTrigger) ScrollTrigger.refresh(); }, 650);
      });
    });
  };
  V.faqHTML = function (list) {
    return list.map(function (f) {
      return '<div class="faq-item"><button class="faq-q" type="button"><span>' + f[0] + '</span>' + V.icon('plus') + '</button><div class="faq-a"><div><p>' + f[1] + '</p></div></div></div>';
    }).join('');
  };

  /* ---------- Date picker (sliding months) ---------- */
  var pickerEl = null, activeInput = null;
  function closePicker(focus) {
    if (!pickerEl) return;
    pickerEl.classList.remove('is-open');
    if (focus && activeInput) activeInput.focus();
    activeInput = null;
  }
  document.addEventListener('pointerdown', function (e) {
    if (pickerEl && pickerEl.classList.contains('is-open') && !pickerEl.contains(e.target) && !e.target.closest('[data-picker]')) closePicker();
  });
  window.addEventListener('resize', function () { closePicker(); });

  V.picker = function (input, opts) {
    opts = opts || {};
    input.setAttribute('readonly', ''); input.setAttribute('aria-haspopup', 'dialog');
    var view, selected, focusDay, wk = opts.weekStart == null ? 1 : opts.weekStart;
    var loc = root.lang || 'en';
    var monthFmt = new Intl.DateTimeFormat(loc, { month: 'long', year: 'numeric' });
    var dowFmt = new Intl.DateTimeFormat(loc, { weekday: 'narrow' });

    function minDate() { return opts.min ? opts.min() : V.iso(new Date()); }
    function api() { return { set: set, get: function () { return input.dataset.iso || ''; } }; }
    function set(iso, silent) {
      input.dataset.iso = iso; input.value = V.fmtDate(iso);
      if (!silent && opts.onChange) opts.onChange(iso);
    }
    function ensure() {
      if (pickerEl) return;
      pickerEl = document.createElement('div'); pickerEl.className = 'picker'; pickerEl.setAttribute('role', 'dialog'); pickerEl.setAttribute('aria-label', 'Choose a date');
      pickerEl.innerHTML = '<div class="picker-head"><button type="button" data-p="-1" aria-label="Previous month">' + V.icon('arrow-left', 'i-flip') + '</button><strong aria-live="polite"></strong><button type="button" data-p="1" aria-label="Next month">' + V.icon('arrow-right', 'i-flip') + '</button></div><div class="picker-view"></div>';
      document.body.appendChild(pickerEl);
    }
    function grid(first) {
      var g = document.createElement('div'); g.className = 'picker-grid'; g.setAttribute('role', 'grid');
      var base = new Date(2023, 0, 1 + wk); // a Sunday + wk
      for (var i = 0; i < 7; i++) { var s = document.createElement('span'); s.className = 'picker-dow'; s.textContent = dowFmt.format(V.addDays(base, i)); g.appendChild(s); }
      var lead = (first.getDay() - wk + 7) % 7;
      for (var p = 0; p < lead; p++) g.appendChild(document.createElement('span'));
      var n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), min = minDate(), today = V.iso(new Date());
      var rangeFrom = opts.range ? opts.range() : null;
      for (var d = 1; d <= n; d++) {
        var dt = new Date(first.getFullYear(), first.getMonth(), d), iso = V.iso(dt);
        var b = document.createElement('button'); b.type = 'button'; b.className = 'picker-day'; b.textContent = d; b.dataset.iso = iso; b.tabIndex = -1;
        b.setAttribute('aria-label', new Intl.DateTimeFormat(loc, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(dt));
        if (iso < min) b.disabled = true;
        if (iso === today) b.classList.add('is-today');
        if (iso === selected) { b.classList.add('is-sel'); b.setAttribute('aria-pressed', 'true'); }
        else if (rangeFrom && iso > rangeFrom[0] && iso < rangeFrom[1]) b.classList.add('is-range');
        if (iso === focusDay) b.tabIndex = 0;
        g.appendChild(b);
      }
      return g;
    }
    function render(dirn) {
      var vw = V.$('.picker-view', pickerEl), old = V.$('.picker-grid', vw), g = grid(view);
      V.$('strong', pickerEl).textContent = monthFmt.format(view);
      if (!g.querySelector('[tabindex="0"]')) { var f = g.querySelector('.picker-day:not([disabled])'); if (f) f.tabIndex = 0; }
      if (old && dirn && !V.reduce) {
        var h = old.offsetHeight; vw.style.height = h + 'px';
        old.classList.add('is-out'); vw.appendChild(g);
        var sx = 36 * dirn * V.dir;
        old.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateX(' + (-sx) + 'px)', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).onfinish = function () { old.remove(); };
        g.animate([{ transform: 'translateX(' + sx + 'px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 440, easing: 'cubic-bezier(.22,1,.36,1)' });
        vw.animate([{ height: h + 'px' }, { height: g.offsetHeight + 'px' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = function () { vw.style.height = ''; };
      } else { if (old) old.remove(); vw.appendChild(g); }
    }
    function position() {
      var r = input.closest('.field, .fld, .dt-pair') ? input.closest('.field, .fld, .dt-pair').getBoundingClientRect() : input.getBoundingClientRect();
      var w = pickerEl.offsetWidth || 328, left = V.rtl ? r.right - w : r.left;
      left = V.clamp(left, 8, window.innerWidth - w - 8);
      var top = r.bottom + 10, h = pickerEl.offsetHeight || 340;
      if (top + h > window.innerHeight && r.top > h + 20) top = r.top - h - 10;
      pickerEl.style.insetInlineStart = 'auto'; pickerEl.style.left = (left + window.scrollX) + 'px'; pickerEl.style.top = (top + window.scrollY) + 'px';
    }
    function open() {
      ensure();
      if (activeInput === input && pickerEl.classList.contains('is-open')) return;
      activeInput = input;
      selected = input.dataset.iso || '';
      var base = selected ? V.parse(selected) : V.parse(minDate());
      view = new Date(base.getFullYear(), base.getMonth(), 1);
      focusDay = selected && selected >= minDate() ? selected : minDate();
      V.$('.picker-view', pickerEl).innerHTML = '';
      render(0); position();
      pickerEl.classList.add('is-open');
      bindPicker();
    }
    function focusIso(iso) {
      var d = V.parse(iso), min = V.parse(minDate());
      if (d < min) d = min;
      focusDay = V.iso(d);
      var mv = d.getFullYear() * 12 + d.getMonth() - (view.getFullYear() * 12 + view.getMonth());
      if (mv) { view = new Date(d.getFullYear(), d.getMonth(), 1); render(mv > 0 ? 1 : -1); }
      var b = pickerEl.querySelector('.picker-day[data-iso="' + focusDay + '"]');
      V.$$('.picker-day', pickerEl).forEach(function (x) { x.tabIndex = -1; });
      if (b) { b.tabIndex = 0; b.focus(); }
    }
    function bindPicker() {
      pickerEl.onclick = function (e) {
        var nav = e.target.closest('[data-p]'), day = e.target.closest('.picker-day');
        if (nav) { view = new Date(view.getFullYear(), view.getMonth() + (+nav.dataset.p), 1); render(+nav.dataset.p); }
        if (day && !day.disabled) { set(day.dataset.iso); closePicker(true); }
      };
      pickerEl.onkeydown = function (e) {
        var cur = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.iso : null;
        if (e.key === 'Escape') { e.preventDefault(); closePicker(true); return; }
        if (!cur) return;
        var step = { ArrowLeft: -1 * V.dir, ArrowRight: 1 * V.dir, ArrowUp: -7, ArrowDown: 7, PageUp: -30, PageDown: 30 }[e.key];
        if (step) { e.preventDefault(); focusIso(V.iso(V.addDays(V.parse(cur), step))); }
        if (e.key === 'Home') { e.preventDefault(); focusIso(V.iso(new Date(V.parse(cur).getFullYear(), V.parse(cur).getMonth(), 1))); }
        if (e.key === 'End') { e.preventDefault(); focusIso(V.iso(new Date(V.parse(cur).getFullYear(), V.parse(cur).getMonth() + 1, 0))); }
        if (e.key === 'Tab') closePicker();
      };
    }
    input.setAttribute('data-picker', '');
    input.addEventListener('click', open);
    input.addEventListener('keydown', function (e) {
      if (['Enter', ' ', 'ArrowDown'].indexOf(e.key) > -1) { e.preventDefault(); open(); setTimeout(function () { var b = pickerEl.querySelector('.picker-day[tabindex="0"]'); if (b) b.focus(); }, 30); }
    });
    return api();
  };

  /* ---------- Car rig: layered car with spinning wheels ---------- */
  V.buildRig = function (car, o) {
    o = o || {};
    var el = document.createElement('div'); el.className = 'rig';
    el.style.setProperty('--ratio', car.ratio);
    if (o.width) el.style.setProperty('--rig-w', o.width);
    var geo = car.wheels.geo, w = '';
    geo.forEach(function (g, i) {
      var r = g[2];
      w += '<div class="rig-wheel" data-w="' + i + '" style="left:' + ((g[0] - r) * 100).toFixed(3) + '%;top:' + ((g[1] - r * car.ratio) * 100).toFixed(3) + '%;width:' + (r * 200).toFixed(3) + '%;height:' + (r * 200 * car.ratio).toFixed(3) + '%"><img src="' + car.wheels.src + '-w' + i + '.webp" alt="" draggable="false"></div>';
    });
    var im = car.colours[0].images;
    var main = o.eager ? ' fetchpriority="high"' : '';
    el.innerHTML = '<div class="rig-shadow"></div><div class="rig-body"><div class="rig-flip"><img class="rig-img" src="assets/img/cars/' + im.side + '.webp" alt="' + (o.alt == null ? car.name : o.alt) + '" draggable="false"' + main + '>' + w + '</div></div>';
    var rig = {
      el: el, car: car, body: V.$('.rig-body', el), shadow: V.$('.rig-shadow', el), wheels: V.$$('.rig-wheel', el),
      odo: 0, lx: 0, speed: 0,
      spin: function (px) {
        rig.odo += px;
        var r = (el.offsetWidth * geo[0][2]) || 40;
        var deg = (rig.odo / r) * 57.2958;
        for (var i = 0; i < rig.wheels.length; i++) rig.wheels[i].style.transform = 'rotate(' + deg.toFixed(2) + 'deg)';
      }
    };
    return rig;
  };

  /* Drive a rig from fromX to toX (px). Wheels spin by real distance, shadow reacts to speed. */
  V.drive = function (rig, fromX, toX, o) {
    o = o || {};
    if (!V.hasGsap || V.reduce) { gsap && gsap.set(rig.el, { x: toX }); if (o.onDone) o.onDone(); return null; }
    rig.lx = fromX; rig.speed = 0;
    var w = rig.el.offsetWidth || 800;
    gsap.set(rig.el, { x: fromX });
    return gsap.to(rig.el, {
      x: toX, duration: o.duration || 2.6, ease: o.ease || 'power3.out', delay: o.delay || 0,
      onUpdate: function () {
        var x = gsap.getProperty(rig.el, 'x'), dx = Math.abs(x - rig.lx);
        rig.lx = x; rig.spin(dx);
        rig.speed += (Math.min(1, dx / (w * 0.035)) - rig.speed) * 0.2;
        gsap.set(rig.shadow, { scaleX: 1 + rig.speed * 0.1, opacity: 1 - rig.speed * 0.18 });
      },
      onComplete: function () {
        gsap.set(rig.shadow, { scaleX: 1, opacity: 1 });
        if (o.settle) V.settle(rig);
        if (o.onDone) o.onDone();
      }
    });
  };
  /* Nose dip and rebound when the car stops */
  V.settle = function (rig) {
    if (!V.hasGsap || V.reduce) return;
    gsap.timeline()
      .to(rig.body, { rotation: 0.9 * V.dir, y: 2, duration: 0.2, ease: 'power2.out' })
      .to(rig.body, { rotation: 0, y: 0, duration: 1.4, ease: 'elastic.out(1, 0.32)' });
  };

  /* ---------- Shared card markup ---------- */
  V.carCard = function (car) {
    return '<article class="ccard" data-id="' + car.id + '"><div class="ccard-img"><span class="label tagc">' + V.catLabel(car.category) + '</span><img src="' + V.src(car, 0, '34') + '" alt="' + car.name + '" width="640" height="' + Math.round(640 / car.ratio) + '" loading="lazy" draggable="false"></div>' +
      '<div class="ccard-body"><div><h3><a class="stretch" href="car.html?id=' + car.id + '">' + car.name + '</a></h3><p class="muted" style="font-size:.88rem;margin-top:.25rem">' + car.tagline + '</p></div>' +
      '<div class="ccard-specs"><span>' + V.icon('users') + car.seats + '</span><span>' + V.icon('gear') + car.transmission + '</span><span>' + V.icon('fuel') + car.fuel + '</span><span>' + V.icon('bag') + car.bags + '</span></div>' +
      '<div class="ccard-foot"><div class="price">' + V.money(car.price) + '<small>/ day</small></div><span class="link" aria-hidden="true">Details ' + V.icon('arrow-right', 'i-flip') + '</span></div></div></article>';
  };

  /* ---------- Booking widget (home hero) ---------- */
  V.widget = function (rootEl, opts) {
    opts = opts || {};
    var t = V.trip.get();
    var pd = V.$('[name=pDate]', rootEl), rd = V.$('[name=rDate]', rootEl);
    V.$('[name=pickup]', rootEl).innerHTML = V.locOptions(t.pickup);
    V.$('[name=dropoff]', rootEl).innerHTML = V.locOptions(t.dropoff);
    V.$('[name=pTime]', rootEl).innerHTML = V.timeOptions(t.pTime);
    V.$('[name=rTime]', rootEl).innerHTML = V.timeOptions(t.rTime);
    var pp, rp;
    pp = V.picker(pd, { onChange: function (iso) { if (!rd.dataset.iso || rd.dataset.iso <= iso) rp.set(V.iso(V.addDays(V.parse(iso), 3)), true); }, range: function () { return [pd.dataset.iso, rd.dataset.iso]; } });
    rp = V.picker(rd, { min: function () { return V.iso(V.addDays(V.parse(pd.dataset.iso || V.iso(new Date())), 1)); }, range: function () { return [pd.dataset.iso, rd.dataset.iso]; } });
    pp.set(t.pDate, true); rp.set(t.rDate, true);
    V.$('form', rootEl).addEventListener('submit', function (e) {
      e.preventDefault();
      var f = function (n) { return V.$('[name=' + n + ']', rootEl).value; };
      V.trip.set({ pickup: f('pickup'), dropoff: f('dropoff'), pDate: pd.dataset.iso, rDate: rd.dataset.iso, pTime: f('pTime'), rTime: f('rTime') });
      location.href = opts.target || 'booking.html?step=2';
    });
  };

  /* ---------- Boot ---------- */
  chrome();
  smooth();
  document.addEventListener('DOMContentLoaded', function () { V.magnetic(); });
  if (document.readyState !== 'loading') V.magnetic();
  window.addEventListener('load', function () { V.reveal(); V.scrollToHash(); if (window.ScrollTrigger) ScrollTrigger.refresh(); });
})();
