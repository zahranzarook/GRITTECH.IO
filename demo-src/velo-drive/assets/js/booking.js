/* VELO DRIVE - booking flow (front-end only) */
(function () {
  'use strict';
  var V = window.Velo, $ = V.$, $$ = V.$$, G = V.hasGsap;
  var form = $('#bform'), vp = $('#vp'), step = 1, t = V.trip.get();

  /* URL params from the car page / widget */
  var pc = V.qs.get('car'), pdays = +V.qs.get('days'), pex = V.qs.get('extras');
  if (pc && V.byId(pc)) t = V.trip.set({ car: pc });
  if (pdays > 0) t = V.trip.set({ rDate: V.iso(V.addDays(V.parse(t.pDate), pdays)) });
  if (pex !== null) t = V.trip.set({ extras: pex ? pex.split(',') : [] });

  /* Step 1 fields */
  $('[name=pickup]').innerHTML = V.locOptions(t.pickup); $('[name=dropoff]').innerHTML = V.locOptions(t.dropoff);
  $('[name=pTime]').innerHTML = V.timeOptions(t.pTime); $('[name=rTime]').innerHTML = V.timeOptions(t.rTime);
  var pd = $('#b-pdate'), rd = $('#b-rdate'), rp;
  var pp = V.picker(pd, { onChange: function (iso) { if (!rd.dataset.iso || rd.dataset.iso <= iso) rp.set(V.iso(V.addDays(V.parse(iso), 3)), true); sync(); }, range: function () { return [pd.dataset.iso, rd.dataset.iso]; } });
  rp = V.picker(rd, { min: function () { return V.iso(V.addDays(V.parse(pd.dataset.iso || V.iso(new Date())), 1)); }, onChange: sync, range: function () { return [pd.dataset.iso, rd.dataset.iso]; } });
  pp.set(t.pDate, true); rp.set(t.rDate, true);
  $$('select', $('[data-s="1"]')).forEach(function (s) { s.addEventListener('change', sync); });

  /* Step 2: cars */
  $('#carOpts').innerHTML = V.fleet.map(function (c) {
    return '<label class="opt"><input type="radio" name="car" value="' + c.id + '"' + (t.car === c.id ? ' checked' : '') + '><img src="' + V.src(c, 0, 'side') + '" alt="" width="200" height="' + Math.round(200 / c.ratio) + '" loading="lazy"><div><h3>' + c.name + '</h3><p>' + V.catLabel(c.category) + ' \u00b7 ' + c.seats + ' seats \u00b7 ' + c.transmission + ' \u00b7 ' + c.fuel + '</p></div><div class="price">' + V.money(c.price) + '<small>/ day</small></div><span class="tick">' + V.icon('check') + '</span></label>';
  }).join('');
  /* Step 3: extras */
  $('#exOpts').innerHTML = window.VELO_EXTRAS.map(function (x) {
    return '<label class="opt opt--extra"><input type="checkbox" name="extra" value="' + x.id + '"' + (t.extras.indexOf(x.id) > -1 ? ' checked' : '') + '><div><h3>' + x.name + '</h3></div><div class="price">' + V.money(x.price) + '<small>/ day</small></div><span class="tick">' + V.icon('check') + '</span></label>';
  }).join('');

  /* Summary */
  function data() {
    var car = V.byId(($('[name=car]:checked') || {}).value);
    var f = function (n) { return form.elements[n].value; };
    var days = V.days(pd.dataset.iso, f('pTime'), rd.dataset.iso, f('rTime'));
    var ex = $$('[name=extra]:checked').map(function (i) { return window.VELO_EXTRAS.find(function (x) { return x.id === i.value; }); });
    var rental = car ? car.price * days : 0, disc = car ? rental - V.rate(car, days) * days : 0, exTot = ex.reduce(function (a, x) { return a + x.price * days; }, 0);
    return { car: car, days: days, ex: ex, rental: rental, disc: disc, exTot: exTot, total: rental - disc + exTot, f: f };
  }
  var lastTotal = 0;
  function sync() {
    var d = data();
    V.trip.set({ pickup: d.f('pickup'), dropoff: d.f('dropoff'), pDate: pd.dataset.iso, rDate: rd.dataset.iso, pTime: d.f('pTime'), rTime: d.f('rTime'), car: d.car ? d.car.id : '', extras: d.ex.map(function (x) { return x.id; }) });
    $('#sumCar').innerHTML = d.car ? '<img src="' + V.src(d.car, 0, '34') + '" alt="' + d.car.name + '">' : '<span class="ph">Pick a car in step 2</span>';
    var r = '<div><dt>Pick-up</dt><dd>' + V.locName(d.f('pickup')) + '<br><span class="muted">' + V.fmtDate(pd.dataset.iso) + ', ' + d.f('pTime') + '</span></dd></div>' +
      '<div><dt>Return</dt><dd>' + V.locName(d.f('dropoff')) + '<br><span class="muted">' + V.fmtDate(rd.dataset.iso) + ', ' + d.f('rTime') + '</span></dd></div>' +
      '<div><dt>Duration</dt><dd>' + d.days + (d.days === 1 ? ' day' : ' days') + '</dd></div>';
    if (d.car) r += '<div><dt>' + d.car.name + '</dt><dd>' + V.money(d.rental) + '</dd></div>';
    if (d.disc > 0.5) r += '<div><dt>Long-rental discount</dt><dd style="color:#3e7a58">-' + V.money(d.disc) + '</dd></div>';
    if (d.exTot) r += '<div><dt>Extras (' + d.ex.length + ')</dt><dd>' + V.money(d.exTot) + '</dd></div>';
    $('#sumRows').innerHTML = r;
    var el = $('#sumTotal'); el.dataset.v = lastTotal; V.count(el, d.total, { fmt: V.money, dur: 0.7 }); lastTotal = d.total;
    return d;
  }
  form.addEventListener('change', sync);

  /* Validation */
  function fld(el) { return el.closest('.fld'); }
  function setErr(el, bad) { var f = fld(el); if (f) f.classList.toggle('has-error', bad); return !bad; }
  function validate(s) {
    var ok = true;
    if (s === 1) {
      ok = setErr(pd, !pd.dataset.iso) && ok;
      ok = setErr(rd, !rd.dataset.iso || rd.dataset.iso <= (pd.dataset.iso || '')) && ok;
    }
    if (s === 2) { var has = !!$('[name=car]:checked'); $('#e-car').style.display = has ? 'none' : 'block'; ok = has; }
    if (s === 4) {
      ['first', 'last', 'phone'].forEach(function (n) { var el = form.elements[n]; ok = setErr(el, el.value.trim().length < 2) && ok; });
      ok = setErr(form.elements.email, !/^\S+@\S+\.\S+$/.test(form.elements.email.value)) && ok;
      ok = setErr(form.elements.terms, !form.elements.terms.checked) && ok;
    }
    if (!ok) { var bad = $('.bstep.is-active .has-error .inp, .bstep.is-active .has-error input') || $('.bstep.is-active .inp'); if (bad && bad.focus) bad.focus(); }
    return ok;
  }

  /* Step transitions */
  function go(n, first) {
    var prev = step, dirn = n > prev ? 1 : -1;
    var cur = $('.bstep.is-active'), nxt = $('.bstep[data-s="' + n + '"]');
    step = n;
    $$('.pstep').forEach(function (b) {
      var s = +b.dataset.s; b.classList.toggle('is-active', s === n); b.classList.toggle('is-done', s < n);
      b.disabled = s > n; b.setAttribute('aria-current', s === n ? 'step' : 'false');
    });
    var pct = (n - 1) / 3;
    if (G && !V.reduce) gsap.to('#pBar', { scaleX: pct, duration: 0.9, ease: 'power3.inOut' }); else $('#pBar').style.transform = 'scaleX(' + pct + ')';
    $('#back').style.visibility = n === 1 ? 'hidden' : 'visible';
    $('#next').textContent = n === 4 ? 'Confirm booking' : 'Continue';
    if (first || !G || V.reduce || cur === nxt) { if (cur) cur.classList.remove('is-active'); nxt.classList.add('is-active'); return; }
    var h0 = vp.offsetHeight;
    gsap.to(cur, { x: -50 * dirn * V.dir, opacity: 0, duration: 0.35, ease: 'power2.in', onComplete: function () {
      cur.classList.remove('is-active'); gsap.set(cur, { clearProps: 'all' });
      nxt.classList.add('is-active'); var h1 = vp.offsetHeight;
      gsap.fromTo(nxt, { x: 60 * dirn * V.dir, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' });
      gsap.fromTo(vp, { height: h0 }, { height: h1, duration: 0.6, ease: 'power3.out', clearProps: 'height' });
      if (V.lenis) V.lenis.scrollTo('#bookSec', { offset: -20, duration: 1 }); else window.scrollTo({ top: $('#bookSec').offsetTop - 20, behavior: 'smooth' });
    } });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validate(step)) return;
    if (step < 4) { go(step + 1); return; }
    confirmBooking();
  });
  $('#back').addEventListener('click', function () { if (step > 1) go(step - 1); });
  $$('.pstep').forEach(function (b) { b.addEventListener('click', function () { var s = +b.dataset.s; if (s < step) go(s); }); });

  function confirmBooking() {
    var d = sync(), ref = 'VD-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    $('#cEmail').textContent = d.f('email'); $('#cRef').textContent = ref;
    $('#cRows').innerHTML = '<div><dt>Car</dt><dd>' + d.car.name + '</dd></div><div><dt>Pick-up</dt><dd>' + V.locName(d.f('pickup')) + ', ' + V.fmtDate(pd.dataset.iso) + ' ' + d.f('pTime') + '</dd></div><div><dt>Return</dt><dd>' + V.locName(d.f('dropoff')) + ', ' + V.fmtDate(rd.dataset.iso) + ' ' + d.f('rTime') + '</dd></div><div><dt>Total</dt><dd><b>' + V.money(d.total) + '</b></dd></div>';
    $('#flow').style.display = 'none';
    var c = $('#confirm'); c.classList.add('is-on'); c.focus({ preventScroll: true });
    window.scrollTo({ top: $('#bookSec').offsetTop - 40 });
    try { sessionStorage.removeItem('velo.trip'); } catch (er) { /* ignore */ }
    var road = $('#cRoad'), rig = V.buildRig(d.car, { alt: '' }); road.appendChild(rig.el);
    if (G && !V.reduce) {
      var path = $('#tickPath'), L = path.getTotalLength ? 40 : 40;
      path.style.strokeDasharray = L; path.style.strokeDashoffset = L;
      gsap.to(path, { strokeDashoffset: 0, duration: 0.9, delay: 0.2, ease: 'power2.out' });
      gsap.from('#confirm > *:not(.confirm-road)', { y: 24, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out' });
      var W = road.offsetWidth, rw = rig.el.offsetWidth;
      V.drive(rig, -V.dir * (W / 2 + rw), 0, { duration: 2.6, ease: 'power3.out', delay: 0.5, settle: true });
    }
  }

  var s0 = +V.qs.get('step') || 1;
  sync(); go(V.clamp(s0, 1, 4), true);
  V.reveal();
})();
