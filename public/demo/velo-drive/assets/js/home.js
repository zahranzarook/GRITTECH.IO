/* VELO DRIVE - home page */
(function () {
  'use strict';
  var V = window.Velo, $ = V.$, $$ = V.$$, G = V.hasGsap;
  if (!V.fleet.length) return;

  function decoded(img) {
    return new Promise(function (res) {
      var t = setTimeout(res, 900);
      (img.decode ? img.decode() : Promise.resolve()).catch(function () {}).then(function () { clearTimeout(t); res(); });
    });
  }

  /* ---------------- Hero ---------------- */
  (function hero() {
    var stage = $('#heroStage'), exec = V.byId('executive');
    var rig = V.buildRig(exec, { eager: true, alt: 'Velo Executive, a graphite luxury sedan' });
    stage.appendChild(rig.el);
    V.widget($('#bw'));
    if (!G) return;
    var w = rig.el.offsetWidth, rc = rig.el.getBoundingClientRect(), start = V.rtl ? (window.innerWidth - rc.right + w + 60) : -(rc.left + w + 60);
    if (!V.reduce) {
      gsap.set(rig.el, { x: start });
      gsap.set(['.hero h1', '.hero-meta', '#bw'], { opacity: 0, y: 28 });
    }
    decoded($('.rig-img', rig.el)).then(function () {
      if (V.reduce) return;
      V.drive(rig, start, 0, { duration: 3.1, ease: 'power3.out', delay: 0.15, settle: true });
      gsap.to(['.hero h1', '.hero-meta', '#bw'], { opacity: 1, y: 0, duration: 1.3, ease: 'power3.out', stagger: 0.14, delay: 0.55 });
    });
    if (window.ScrollTrigger && !V.reduce) {
      var lastP = 0;
      gsap.to(stage, { x: V.dir * 140, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: 0.6,
        onUpdate: function (s) { rig.spin((s.progress - lastP) * 1400); lastP = s.progress; } } });
      gsap.to('.hero-copy', { y: -60, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
      gsap.to('.hero-ghost', { y: 90, ease: 'none', scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
  })();

  /* ---------------- Brands marquee ---------------- */
  (function () {
    var b = $('#brands'), html = b.innerHTML;
    b.insertAdjacentHTML('beforeend', html.replace(/<span>/g, '<span aria-hidden="true">'));
    b.firstElementChild.parentNode.setAttribute('role', 'list');
    $$('span', b).slice(0, 8).forEach(function (s) { s.setAttribute('role', 'listitem'); });
  })();

  /* ---------------- Category switch ---------------- */
  (function categories() {
    var tabs = $('#catTabs'), pill = $('.cat-pill', tabs), stage = $('#catStage');
    var cats = window.VELO_CATEGORIES, cur = { cat: 'economy', i: 0, rig: null }, busy = false, pending = null;
    cats.forEach(function (c, i) {
      var b = document.createElement('button');
      b.className = 'cat-tab'; b.type = 'button'; b.role = 'tab'; b.id = 'tab-' + c.id; b.textContent = c.label;
      b.setAttribute('aria-selected', i === 0); b.tabIndex = i === 0 ? 0 : -1; b.dataset.cat = c.id;
      tabs.appendChild(b);
    });
    var specDefs = [['users', 'Seats', 'seats', 1], ['bag', 'Bags', 'bags', 1], ['gear', 'Transmission', 'transmission'], ['fuel', 'Fuel', 'fuel'], ['bolt', 'Power', 'power'], ['clock', '0 to 100 km/h', 'acceleration']];
    $('#catSpecs').innerHTML = specDefs.map(function (s) { return '<div class="spec">' + V.icon(s[0]) + '<b data-k="' + s[2] + '"></b><small>' + s[1] + '</small></div>'; }).join('');
    function list(cat) { return V.fleet.filter(function (c) { return c.category === cat; }); }

    function movePill(animate) {
      var t = $('[aria-selected="true"]', tabs);
      var x = V.rtl ? -(tabs.clientWidth - (t.offsetLeft + t.offsetWidth)) : t.offsetLeft;
      if (G && animate && !V.reduce) gsap.to(pill, { x: x, width: t.offsetWidth, duration: 0.7, ease: 'power3.out' });
      else { pill.style.width = t.offsetWidth + 'px'; pill.style.transform = 'translateX(' + x + 'px)'; if (G) gsap.set(pill, { x: x, width: t.offsetWidth }); }
    }
    function info(car, instant) {
      $('#catTag').textContent = car.tagline;
      $('#catName').textContent = car.name;
      $('#catDesc').textContent = car.description;
      $('#catReserve').href = 'booking.html?car=' + car.id;
      V.count($('#catPrice'), car.price, { fmt: function (n) { return V.money(n); } });
      specDefs.forEach(function (s) {
        var el = $('[data-k="' + s[2] + '"]', $('#catSpecs'));
        if (s[3]) V.count(el, car[s[2]], { dur: 0.8 });
        else {
          el.textContent = car[s[2]];
          if (G && !V.reduce && !instant) gsap.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' });
        }
      });
      var l = list(car.category);
      $('#catCount').textContent = (cur.i + 1) + ' / ' + l.length;
      $('#catPrev').parentNode.style.display = l.length > 1 ? '' : 'none';
    }
    function show(car, first) {
      var rig = V.buildRig(car, { width: '' });
      stage.appendChild(rig.el);
      info(car, first);
      var W = stage.offsetWidth, old = cur.rig;
      cur.rig = rig;
      if (first || !G || V.reduce) { if (old) old.el.remove(); if (G) gsap.set(rig.el, { x: 0 }); return Promise.resolve(); }
      busy = true;
      return decoded($('.rig-img', rig.el)).then(function () {
        if (old) V.drive(old, 0, V.dir * W * 1.05, { duration: 1.15, ease: 'power2.in', onDone: function () { old.el.remove(); } });
        return new Promise(function (res) {
          V.drive(rig, -V.dir * W * 1.05, 0, { duration: 1.9, ease: 'power3.out', delay: old ? 0.5 : 0, settle: true, onDone: res });
        });
      }).then(function () { busy = false; if (pending) { var p = pending; pending = null; p(); } });
    }
    function selectCat(id, focus) {
      if (busy) { pending = function () { selectCat(id); }; return; }
      if (id === cur.cat) return;
      cur.cat = id; cur.i = 0;
      $$('.cat-tab', tabs).forEach(function (b) { var on = b.dataset.cat === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
      movePill(true);
      show(list(id)[0]);
    }
    function step(d) {
      var l = list(cur.cat); if (l.length < 2) return;
      if (busy) { pending = function () { step(d); }; return; }
      cur.i = (cur.i + d + l.length) % l.length;
      show(l[cur.i]);
    }
    tabs.addEventListener('click', function (e) { var b = e.target.closest('.cat-tab'); if (b) selectCat(b.dataset.cat); });
    tabs.addEventListener('keydown', function (e) {
      var ids = cats.map(function (c) { return c.id; }), i = ids.indexOf(cur.cat), d = { ArrowRight: V.dir, ArrowLeft: -V.dir, Home: -99, End: 99 }[e.key];
      if (d) { e.preventDefault(); selectCat(ids[V.clamp(i + (Math.abs(d) > 1 ? (d < 0 ? -i : ids.length) : d), 0, ids.length - 1)], true); }
    });
    $('#catPrev').addEventListener('click', function () { step(-1); });
    $('#catNext').addEventListener('click', function () { step(1); });
    show(list('economy')[0], true);
    movePill(false);
    window.addEventListener('resize', function () { movePill(false); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { movePill(false); });
  })();

  /* ---------------- Fleet carousel (drag + momentum) ---------------- */
  (function carousel() {
    var vp = $('#carousel'), track = $('#carTrack'), bar = $('#carBar');
    track.innerHTML = V.fleet.map(function (c) {
      return '<article class="slide"><div class="slide-bg" aria-hidden="true">' + c.name.replace('Velo ', '') + '</div>' +
        '<div class="slide-car"><img src="' + V.src(c, 0, '34') + '" alt="" width="640" height="' + Math.round(640 / c.ratio) + '" loading="lazy" draggable="false"></div>' +
        '<div class="slide-info"><div><h3><a class="stretch" href="car.html?id=' + c.id + '" draggable="false">' + c.name + '</a></h3><p>' + V.catLabel(c.category) + ' &middot; ' + c.seats + ' seats &middot; ' + c.transmission + '</p></div>' +
        '<div class="price">' + V.money(c.price) + '<small>/ day</small></div></div></article>';
    }).join('');
    var slides = $$('.slide', track), st = { pos: 0 }, max = 0, cache = [], dragging = false, moved = 0, tween = null;
    function measure() {
      max = Math.max(0, track.scrollWidth - vp.clientWidth);
      var cur = st.pos;
      track.style.transform = 'translate3d(0,0,0)';
      slides.forEach(function (s) { $('.slide-bg', s).style.transform = ''; $('.slide-car', s).style.transform = ''; });
      var vr = vp.getBoundingClientRect();
      cache = slides.map(function (s) { var r = s.getBoundingClientRect(); return { c0: r.left + r.width / 2 - vr.left, w: r.width, bg: $('.slide-bg', s), car: $('.slide-car', s) }; });
      st.pos = V.clamp(cur, 0, max); apply();
    }
    function apply(skipFx) {
      track.style.transform = 'translate3d(' + (-V.dir * st.pos) + 'px,0,0)';
      bar.style.transform = 'scaleX(' + (max ? 0.12 + 0.88 * V.clamp(st.pos / max, 0, 1) : 1) + ')';
      if (skipFx || V.reduce) return;
      var half = vp.clientWidth / 2;
      for (var i = 0; i < cache.length; i++) {
        var k = cache[i], centre = k.c0 - V.dir * st.pos, rel = (centre - half) / half; // -1..1 across the viewport
        if (rel < -1.6 || rel > 1.6) continue;
        k.bg.style.transform = 'translate3d(' + (-rel * k.w * 0.28).toFixed(1) + 'px,0,0)';
        k.car.style.transform = 'translate3d(' + (rel * k.w * 0.09).toFixed(1) + 'px,0,0)';
      }
    }
    function rubber(p) { return p < 0 ? p * 0.35 : p > max ? max + (p - max) * 0.35 : p; }
    function goTo(p, dur) {
      p = V.clamp(p, 0, max);
      if (tween) tween.kill();
      if (!G || V.reduce) { st.pos = p; apply(); return; }
      tween = gsap.to(st, { pos: p, duration: dur || 1.1, ease: 'power3.out', onUpdate: apply });
    }
    var sx = 0, spos = 0, samples = [];
    vp.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true; moved = 0; sx = e.clientX; spos = st.pos; samples = [{ t: performance.now(), x: e.clientX }];
      if (tween) tween.kill();
      vp.classList.add('is-drag'); vp.setPointerCapture(e.pointerId);
    });
    vp.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
      st.pos = rubber(spos - V.dir * dx); apply();
      var now = performance.now(); samples.push({ t: now, x: e.clientX });
      while (samples.length > 2 && now - samples[0].t > 90) samples.shift();
    });
    function release(e) {
      if (!dragging) return; dragging = false; vp.classList.remove('is-drag');
      var a = samples[0], b = samples[samples.length - 1], v = 0;
      if (b && a && b.t - a.t > 8) v = (b.x - a.x) / (b.t - a.t); // px per ms
      var target = st.pos - V.dir * v * 520; // momentum distance
      var inside = st.pos >= 0 && st.pos <= max;
      goTo(target, inside ? V.clamp(0.8 + Math.abs(v) * 0.9, 0.8, 2.2) : 0.9);
    }
    vp.addEventListener('pointerup', release); vp.addEventListener('pointercancel', release);
    vp.addEventListener('click', function (e) { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    vp.addEventListener('dragstart', function (e) { e.preventDefault(); });
    var slideW = function () { return (cache[0] ? cache[0].w : 400) + 24; };
    vp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(st.pos + V.dir * slideW()); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(st.pos - V.dir * slideW()); }
      if (e.key === 'Home') goTo(0); if (e.key === 'End') goTo(max);
    });
    $('#carPrev').addEventListener('click', function () { goTo(st.pos - slideW() * 1.5); });
    $('#carNext').addEventListener('click', function () { goTo(st.pos + slideW() * 1.5); });
    window.addEventListener('resize', measure);
    window.addEventListener('load', measure);
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  })();

  /* ---------------- How it works: car follows the scroll ---------------- */
  (function how() {
    var path = $('#roadPath'), done = $('#roadDone'), dots = $('#roadDots'), car = $('#roadCar'), steps = $$('#steps .step'), svg = $('.road-svg');
    var L = path.getTotalLength(), px = [0.125, 0.375, 0.625, 0.875].map(function (f) {
      var lo = 0, hi = L, X = f * 1000;
      for (var i = 0; i < 24; i++) { var m = (lo + hi) / 2; if (path.getPointAtLength(m).x < X) lo = m; else hi = m; }
      return lo;
    });
    px.forEach(function (l) {
      var p = path.getPointAtLength(l);
      dots.insertAdjacentHTML('beforeend', '<circle cx="' + p.x + '" cy="' + p.y + '" r="5" fill="var(--bg)" stroke="currentColor" stroke-width="1.5"/>');
    });
    done.style.strokeDasharray = L; done.style.strokeDashoffset = L;
    function place(p) {
      var len = p * L, pt = path.getPointAtLength(len), pt2 = path.getPointAtLength(Math.min(L, len + 3)), pt1 = path.getPointAtLength(Math.max(0, len - 3));
      var s = svg.getBoundingClientRect().width / 1000, cw = car.offsetWidth;
      var x = (V.rtl ? 1000 - pt.x : pt.x) * s, y = pt.y * s;
      var ang = Math.atan2(pt2.y - pt1.y, (pt2.x - pt1.x) * V.dir) * 57.2958 * 0.55;
      car.style.transform = 'translate3d(' + (x - cw / 2) + 'px,' + (y - car.offsetHeight + 4) + 'px,0) rotate(' + (V.rtl ? -ang : ang) + 'deg)';
      done.style.strokeDashoffset = L * (1 - p);
      steps.forEach(function (el, i) { el.classList.toggle('is-on', len >= px[i] - 6); });
    }
    place(0);
    window.addEventListener('resize', function () { place(cur); });
    var cur = 0;
    if (G && window.ScrollTrigger && !V.reduce) {
      ScrollTrigger.create({ trigger: '#road', start: 'top 75%', endTrigger: '#steps', end: 'bottom 60%', scrub: 0.8, onUpdate: function (s) { cur = s.progress; place(cur); } });
    } else { cur = 1; place(1); }
  })();

  /* ---------------- Plans ---------------- */
  (function plans() {
    var sw = $('#billing'), pre = false, ta = $('#tg-a'), tb = $('#tg-b');
    var daily = 49;
    function upd() {
      $$('#planGrid .plan').forEach(function (p) {
        var base = +p.dataset.base, val = pre ? Math.round(base * 0.88) : base;
        V.count($('[data-p]', p), val, { dur: 0.7, fmt: function (n) { return V.money(n); } });
        $('.save', p).textContent = pre ? 'You save ' + V.money(base - val) + ' per day' : (base < daily ? 'Cheaper than daily' : '');
      });
      ta.classList.toggle('on', !pre); tb.classList.toggle('on', pre);
    }
    $$('#planGrid [data-p]').forEach(function (el) { el.dataset.v = el.textContent.replace('$', ''); });
    sw.addEventListener('click', function () { pre = !pre; sw.setAttribute('aria-checked', pre); upd(); });
    upd();
  })();

  /* ---------------- Locations ---------------- */
  (function locations() {
    var locs = window.VELO_LOCATIONS, map = $('#map'), list = $('#locList'), card = $('#mapCard'), pins = [];
    locs.forEach(function (l) {
      var pin = document.createElement('button');
      pin.className = 'pin'; pin.style.setProperty('--x', l.x); pin.style.setProperty('--y', l.y); pin.setAttribute('aria-label', l.name); pin.setAttribute('aria-pressed', 'false'); pin.dataset.id = l.id;
      map.appendChild(pin); pins.push(pin);
      var it = document.createElement('button');
      it.className = 'loc-item'; it.dataset.id = l.id; it.setAttribute('aria-pressed', 'false'); it.setAttribute('role', 'listitem');
      it.innerHTML = '<b>' + l.name + '</b><span>' + l.address + '</span><em>' + l.hours + '</em>';
      list.appendChild(it);
    });
    function pick(id) {
      var l = locs.find(function (x) { return x.id === id; });
      $$('.pin, .loc-item').forEach(function (e) { e.setAttribute('aria-pressed', e.dataset.id === id); });
      card.innerHTML = '<b>' + l.name + '</b><span>' + l.address + '</span><span>' + l.hours + '</span><a href="booking.html" data-id="' + l.id + '">Pick up here</a>';
      if (G && !V.reduce) gsap.fromTo(card, { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' });
    }
    $('#mapCard').addEventListener('click', function (e) { var a = e.target.closest('a'); if (a) V.trip.set({ pickup: a.dataset.id, dropoff: a.dataset.id }); });
    [map, list].forEach(function (c) { c.addEventListener('click', function (e) { var t = e.target.closest('[data-id]'); if (t && !t.matches('a')) pick(t.dataset.id); }); });
    pick(locs[0].id);
  })();

  /* ---------------- Testimonials ---------------- */
  (function reviews() {
    var data = [
      ['Marcus T.', 'Frequent traveller', 5, 'Landed at midnight, the car was already waiting with the seat warmed. Handover took two minutes and there was no upsell.'],
      ['Leila H.', 'Wedding planner', 5, 'We booked the executive van for the whole bridal party. Spotless, on time and the driver was brilliant with the elderly guests.'],
      ['Daniel R.', 'Monthly subscriber', 5, 'I swapped from a hatchback to an SUV mid-month for a family trip. One message, done by the afternoon.'],
      ['Priya S.', 'Consultant', 4, 'Pricing matched the quote to the cent. I would have liked a larger boot on the sedan, but the service made up for it.'],
      ['Tomas K.', 'Weekend driver', 5, 'Took the GT out for a Sunday. Fuelled, polished and handed over like it was my own. Returning it was painless.']
    ];
    var box = $('#tests');
    box.innerHTML = data.map(function (d) {
      var s = ''; for (var i = 0; i < 5; i++) s += V.icon('star', i < d[2] ? '' : 'off');
      return '<figure class="test" style="margin:0"><div class="stars" role="img" aria-label="' + d[2] + ' out of 5 stars">' + s + '</div><blockquote>' + d[3] + '</blockquote><footer><span class="avatar" aria-hidden="true">' + d[0].split(' ').map(function (x) { return x[0]; }).join('') + '</span><div><b>' + d[0] + '</b><small>' + d[1] + '</small></div></footer></figure>';
    }).join('');
    function by(d) { var w = $('.test', box).offsetWidth + 20; box.scrollBy({ left: d * w * V.dir, behavior: V.reduce ? 'auto' : 'smooth' }); }
    $('#tPrev').addEventListener('click', function () { by(-1); });
    $('#tNext').addEventListener('click', function () { by(1); });
    box.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') by(V.dir > 0 ? 1 : -1); if (e.key === 'ArrowLeft') by(V.dir > 0 ? -1 : 1); });
  })();

  /* ---------------- FAQ ---------------- */
  (function () {
    var l = $('#faqList');
    l.innerHTML = V.faqHTML([
      ['What do I need to rent a car?', 'A valid driving licence held for at least one year, a payment card in the main driver\'s name and a form of photo ID. International visitors may also need an international driving permit.'],
      ['Is insurance really included?', 'Yes. Every rental includes comprehensive cover with a standard excess. You can reduce the excess to zero for a small daily fee when you book.'],
      ['Can I return the car somewhere else?', 'Yes. Drop-off at any of our branches is free within the city. Pick-up and drop-off in different cities is quoted at checkout.'],
      ['How does the deposit work?', 'We place a refundable hold on your card at pick-up. It is released within five working days of a clean return.'],
      ['Can I add a second driver?', 'Of course. Add an additional driver when you book or at the counter. They need to bring their own licence and ID.'],
      ['What if I need to cancel?', 'Cancel free of charge up to 24 hours before pick-up. After that, the first day is charged. Prepaid plans are fully refundable as credit.']
    ]);
    V.accordion(l);
  })();

  /* ---------------- Parallax on editorial images ---------------- */
  if (G && window.ScrollTrigger && !V.reduce) {
    $$('[data-parallax]').forEach(function (f) {
      gsap.fromTo($('img', f), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
    gsap.fromTo('.cta-bg img', { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top bottom', end: 'bottom top', scrub: true } });
  }
  V.reveal();
})();
