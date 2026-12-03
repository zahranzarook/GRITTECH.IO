/* VELO DRIVE - car detail: colour + angle viewer, drag to rotate, price calculator */
(function () {
  'use strict';
  var V = window.Velo, $ = V.$, $$ = V.$$, G = V.hasGsap;
  var car = V.byId(V.qs.get('id')) || V.fleet[0];
  document.title = car.name + ' | Velo Drive';
  $('#crumb').textContent = car.name;
  $('#cTag').textContent = V.catLabel(car.category) + ' \u00b7 ' + car.tagline;
  $('#cName').textContent = car.name;
  $('#cDesc').textContent = car.description;
  var stars = ''; for (var i = 0; i < 5; i++) stars += V.icon('star', i < Math.round(car.rating) ? '' : 'off');
  $('#cRating').innerHTML = '<span class="stars" style="color:var(--c-accent)" role="img" aria-label="Rated ' + car.rating + ' out of 5">' + stars + '</span><span>' + car.rating.toFixed(1) + ' rating</span>';
  V.preload(car);

  /* ---- Viewer ---- */
  var stage = $('#stage'), st = { colour: 0, angle: 'side', layer: null }, busy = false;
  function layer(src) {
    var d = document.createElement('div'); d.className = 'layer';
    d.innerHTML = '<img src="' + src + '" alt="' + car.name + ', ' + car.colours[st.colour].name + ', ' + V.ANGLE_LABEL[st.angle] + ' view" draggable="false">';
    return d;
  }
  function swap(o) {
    o = o || {};
    var old = st.layer, nl = layer(V.src(car, st.colour, st.angle));
    stage.appendChild(nl); st.layer = nl;
    if (!G || V.reduce) { if (old) old.remove(); return; }
    gsap.fromTo(nl, { opacity: 0, x: (o.dx || 0), scale: o.scale || 1 }, { opacity: 1, x: 0, scale: 1, duration: o.dur || 0.8, ease: 'power3.out' });
    if (old) { gsap.to(old, { opacity: 0, x: -(o.dx || 0) * 0.6, duration: (o.dur || 0.8) * 0.8, ease: 'power2.out', onComplete: function () { old.remove(); } }); }
  }
  swap();

  var order = ['rear', 'side', '34', 'front'];
  function avail() { return order.filter(function (a) { return car.colours[st.colour].images[a]; }); }
  function buildAngles() {
    var box = $('#angles'); box.innerHTML = '';
    V.ANGLES.forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.a = a; b.textContent = V.ANGLE_LABEL[a];
      b.setAttribute('aria-pressed', a === st.angle); if (!car.colours[st.colour].images[a]) b.hidden = true;
      b.addEventListener('click', function () { setAngle(a); });
      box.appendChild(b);
    });
    box.style.display = avail().length > 1 ? '' : 'none';
    stage.querySelector('.stage-hint').style.display = avail().length > 1 ? '' : 'none';
  }
  function setAngle(a, fromDrag) {
    if (a === st.angle) return;
    var l = order, dx = (l.indexOf(a) > l.indexOf(st.angle) ? 1 : -1) * 60 * V.dir;
    st.angle = a;
    $$('#angles button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.a === a); });
    swap({ dx: dx, scale: 0.97, dur: 0.75 });
  }
  function setColour(i) {
    if (i === st.colour) return;
    st.colour = i;
    if (!car.colours[i].images[st.angle]) st.angle = car.colours[i].images['34'] ? '34' : 'side';
    $$('.swatch').forEach(function (b, k) { b.setAttribute('aria-pressed', k === i); });
    $('#swName').textContent = car.colours[i].name;
    buildAngles(); swap({ dur: 0.9 });
  }
  (function swatches() {
    var box = $('#swatches');
    if (car.colours.length < 2) { box.innerHTML = '<span class="name muted">' + car.colours[0].name + '</span>'; return; }
    box.innerHTML = car.colours.map(function (c, i) { return '<button type="button" class="swatch" style="--sw:' + c.hex + '" aria-pressed="' + (i === 0) + '" aria-label="' + c.name + '"></button>'; }).join('') + '<span class="name" id="swName">' + car.colours[0].name + '</span>';
    $$('.swatch', box).forEach(function (b, i) { b.addEventListener('click', function () { setColour(i); }); });
  })();
  buildAngles();

  /* Drag to rotate: every 90px steps to the next angle, the car follows the pointer in between */
  var drag = null;
  stage.addEventListener('pointerdown', function (e) {
    if (avail().length < 2 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { x: e.clientX, step: 0 }; stage.classList.add('is-drag'); stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x, steps = Math.trunc(dx / 90 * -V.dir * -1);
    if (G && st.layer) gsap.set(st.layer, { x: V.clamp(dx - drag.step * 90, -60, 60) * 0.35 });
    if (steps !== drag.step) {
      var l = avail(), i = l.indexOf(st.angle), n = V.clamp(i - (steps - drag.step) * V.dir * -1 * -1, 0, l.length - 1);
      drag.step = steps; if (l[n] !== st.angle) setAngle(l[n], true);
    }
  });
  function end() { if (!drag) return; drag = null; stage.classList.remove('is-drag'); if (G && st.layer) gsap.to(st.layer, { x: 0, duration: 0.8, ease: 'elastic.out(1,.5)' }); }
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  stage.addEventListener('keydown', function (e) {
    var l = avail(), i = l.indexOf(st.angle);
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var n = V.clamp(i + (e.key === 'ArrowRight' ? 1 : -1) * V.dir, 0, l.length - 1); setAngle(l[n]); }
  });

  /* ---- Specs and features ---- */
  var specs = [['users', 'Seats', car.seats, 1], ['bag', 'Bags', car.bags, 1], ['door', 'Doors', car.doors, 1], ['gear', 'Transmission', car.transmission], ['fuel', 'Fuel', car.fuel], ['bolt', 'Power', car.power], ['clock', '0 to 100', car.acceleration], ['gear', 'Top speed', car.topSpeed]];
  $('#cSpecs').innerHTML = specs.map(function (s, i) { return '<div class="spec">' + V.icon(s[0]) + '<b data-i="' + i + '">' + (s[3] ? 0 : s[2]) + '</b><small>' + s[1] + '</small></div>'; }).join('');
  specs.forEach(function (s, i) { if (s[3]) V.count($('[data-i="' + i + '"]'), s[2], { dur: 1.2 }); });
  $('#cFeat').innerHTML = car.features.map(function (f) { return '<li>' + V.icon('check') + f + '</li>'; }).join('');

  /* ---- Calculator ---- */
  var t = V.trip.get(), days = V.clamp(V.days(t.pDate, t.pTime, t.rDate, t.rTime), 1, 60), picked = {};
  (t.extras || []).forEach(function (id) { picked[id] = true; });
  $('#extras').innerHTML = window.VELO_EXTRAS.map(function (x) {
    return '<label class="check"><input type="checkbox" value="' + x.id + '"' + (picked[x.id] ? ' checked' : '') + '><span>' + x.name + '</span><em>' + V.money(x.price) + ' / day</em></label>';
  }).join('');
  function calc(first) {
    var rate = V.rate(car, days), rental = car.price * days, disc = rental - rate * days;
    var ex = window.VELO_EXTRAS.filter(function (x) { return picked[x.id]; }), extras = ex.reduce(function (a, x) { return a + x.price * days; }, 0);
    var total = rental - disc + extras, fmt = function (n) { return V.money(n); };
    $('#dOut').innerHTML = days + '<small>' + (days === 1 ? 'day' : 'days') + '</small>';
    V.count($('#pRate'), rate, { fmt: function (n) { return '$' + (Math.round(n * 100) / 100).toFixed(n % 1 ? 2 : 0).replace(/\.00$/, ''); }, dur: first ? 0.01 : 0.7 });
    var rows = '<div><span>' + V.money(car.price) + ' x ' + days + (days === 1 ? ' day' : ' days') + '</span><span>' + fmt(rental) + '</span></div>';
    if (disc > 0.5) rows += '<div class="disc"><span>' + Math.round(V.discount(days) * 100) + '% long-rental discount</span><span>-' + fmt(disc) + '</span></div>';
    if (extras) rows += '<div><span>Extras</span><span>' + fmt(extras) + '</span></div>';
    rows += '<div class="total"><span>Total</span><b id="tTotal" data-v="' + (t._last || 0) + '">' + fmt(t._last || 0) + '</b></div>';
    $('#totals').innerHTML = rows;
    var el = $('#tTotal'); el.dataset.v = calc.last || 0; V.count(el, total, { fmt: fmt, dur: first ? 0.01 : 0.8 }); calc.last = total;
    $('#mPrice').textContent = fmt(total);
    var q = new URLSearchParams({ car: car.id, days: days, extras: Object.keys(picked).filter(function (k) { return picked[k]; }).join(',') });
    $('#reserve').href = 'booking.html?' + q.toString();
  }
  $('#dMinus').addEventListener('click', function () { days = Math.max(1, days - 1); calc(); });
  $('#dPlus').addEventListener('click', function () { days = Math.min(60, days + 1); calc(); });
  $('#extras').addEventListener('change', function (e) { picked[e.target.value] = e.target.checked; calc(); });
  $('#reserve').addEventListener('click', function () {
    V.trip.set({ car: car.id, extras: Object.keys(picked).filter(function (k) { return picked[k]; }), rDate: V.iso(V.addDays(V.parse(V.trip.get().pDate), days)) });
  });
  calc(true);

  /* Mobile reserve bar */
  var mini = $('#mini'), panel = $('#panel');
  if (window.IntersectionObserver) new IntersectionObserver(function (en) { mini.classList.toggle('is-on', !en[0].isIntersecting); }, { rootMargin: '0px 0px -40px 0px' }).observe(panel);

  /* ---- Similar ---- */
  var sim = V.fleet.filter(function (c) { return c.id !== car.id && c.category === car.category; });
  V.fleet.forEach(function (c) { if (sim.length < 3 && c.id !== car.id && sim.indexOf(c) < 0) sim.push(c); });
  $('#similar').innerHTML = sim.slice(0, 3).map(V.carCard).join('');
  $$('#similar .ccard').forEach(function (c) { c.setAttribute('data-reveal', ''); });
  V.reveal();
})();
