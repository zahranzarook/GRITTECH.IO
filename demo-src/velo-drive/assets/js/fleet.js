/* VELO DRIVE - fleet page: filters, sort, grid/list with FLIP re-ordering */
(function () {
  'use strict';
  var V = window.Velo, $ = V.$, $$ = V.$$, G = V.hasGsap;
  var grid = $('#cars'), state = { cat: [], trans: [], seats: [], fuel: [], max: 260, sort: 'rec', view: 'grid' };
  var cards = {};

  /* Build cards once, reuse DOM nodes so they can be animated between layouts */
  V.fleet.forEach(function (c, i) {
    var d = document.createElement('div'); d.innerHTML = V.carCard(c);
    var el = d.firstChild; el._car = c; el._i = i; cards[c.id] = el; grid.appendChild(el);
  });

  function uniq(fn) { var o = {}; V.fleet.forEach(function (c) { var k = fn(c); o[k] = (o[k] || 0) + 1; }); return o; }
  function group(el, key, entries, name, type) {
    el.innerHTML = entries.map(function (e, i) {
      return '<label class="check"><input type="' + (type || 'checkbox') + '" name="' + name + '" value="' + e[0] + '"><span>' + e[1] + '</span><em>' + e[2] + '</em></label>';
    }).join('');
    el.addEventListener('change', function () {
      state[key] = $$('input:checked', el).map(function (i) { return i.value; });
      update();
    });
  }
  var catCount = uniq(function (c) { return c.category; });
  group($('#fCat'), 'cat', window.VELO_CATEGORIES.map(function (c) { return [c.id, c.label, catCount[c.id] || 0]; }), 'cat');
  var tc = uniq(function (c) { return c.transmission; });
  group($('#fTrans'), 'trans', Object.keys(tc).map(function (k) { return [k, k, tc[k]]; }), 'trans');
  var sc = {}; V.fleet.forEach(function (c) { var k = c.seats >= 7 ? '7+' : c.seats >= 5 ? '5' : '2'; sc[k] = (sc[k] || 0) + 1; });
  group($('#fSeats'), 'seats', [['2', '2 seats', sc['2'] || 0], ['5', '5 seats', sc['5'] || 0], ['7+', '7 or more', sc['7+'] || 0]], 'seats');
  var fc = uniq(function (c) { return c.fuel; });
  group($('#fFuel'), 'fuel', Object.keys(fc).map(function (k) { return [k, k, fc[k]]; }), 'fuel');

  function seatKey(c) { return c.seats >= 7 ? '7+' : c.seats >= 5 ? '5' : '2'; }
  function match(c) {
    return (!state.cat.length || state.cat.indexOf(c.category) > -1) && (!state.trans.length || state.trans.indexOf(c.transmission) > -1) &&
      (!state.seats.length || state.seats.indexOf(seatKey(c)) > -1) && (!state.fuel.length || state.fuel.indexOf(c.fuel) > -1) && c.price <= state.max;
  }
  var sorters = { rec: function (a, b) { return a._i - b._i; }, pa: function (a, b) { return a._car.price - b._car.price; }, pd: function (a, b) { return b._car.price - a._car.price; }, rate: function (a, b) { return b._car.rating - a._car.rating; }, seats: function (a, b) { return b._car.seats - a._car.seats; } };

  /* FLIP: record positions, change DOM/layout, then animate from old to new */
  function flip(change) {
    var els = Object.keys(cards).map(function (k) { return cards[k]; });
    var first = new Map();
    els.forEach(function (el) { if (el.style.display !== 'none') first.set(el, el.getBoundingClientRect()); });
    change();
    if (!G || V.reduce) { els.forEach(function (el) { el.style.opacity = ''; }); return; }
    els.forEach(function (el) {
      gsap.killTweensOf(el);
      var visible = el.style.display !== 'none';
      if (!visible) return;
      var last = el.getBoundingClientRect(), f = first.get(el);
      if (!f) { gsap.fromTo(el, { opacity: 0, y: 24, scale: 0.96 }, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'power3.out', clearProps: 'transform,opacity' }); return; }
      var dx = f.left - last.left, dy = f.top - last.top, sx = f.width / last.width, sy = f.height / last.height;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
      gsap.fromTo(el, { x: dx, y: dy, opacity: 1 }, { x: 0, y: 0, duration: 0.85, ease: 'power3.inOut', clearProps: 'transform' });
    });
  }

  function update(skipAnim) {
    var visible = V.fleet.filter(match).map(function (c) { return cards[c.id]; }).sort(sorters[state.sort]);
    var n = visible.length;
    $('#count').textContent = n + (n === 1 ? ' car' : ' cars') + ' available';
    $('#empty').classList.toggle('is-on', n === 0);
    var all = Object.keys(cards).map(function (k) { return cards[k]; });
    var hiding = all.filter(function (el) { return visible.indexOf(el) < 0 && el.style.display !== 'none'; });
    var run = function () {
      hiding.forEach(function (el) { el.style.display = 'none'; });
      visible.forEach(function (el) { el.style.display = ''; grid.appendChild(el); });
      grid.classList.toggle('is-list', state.view === 'list');
    };
    if (skipAnim) { run(); return; }
    if (G && !V.reduce && hiding.length) {
      gsap.to(hiding, { opacity: 0, scale: 0.94, duration: 0.3, ease: 'power2.in', onComplete: function () { hiding.forEach(function (el) { gsap.set(el, { clearProps: 'all' }); }); flip(run); } });
    } else flip(run);
    history.replaceState(null, '', location.pathname + (state.cat.length === 1 ? '?cat=' + state.cat[0] : ''));
  }

  $('#sort').addEventListener('change', function (e) { state.sort = e.target.value; update(); });
  $('#fPrice').addEventListener('input', function (e) { state.max = +e.target.value; $('#fPriceVal').textContent = V.money(state.max); });
  $('#fPrice').addEventListener('change', function () { update(); });
  function setView(v) {
    state.view = v; $('#vGrid').setAttribute('aria-pressed', v === 'grid'); $('#vList').setAttribute('aria-pressed', v === 'list');
    flip(function () { grid.classList.toggle('is-list', v === 'list'); });
  }
  $('#vGrid').addEventListener('click', function () { setView('grid'); });
  $('#vList').addEventListener('click', function () { setView('list'); });
  function reset() {
    state = { cat: [], trans: [], seats: [], fuel: [], max: 260, sort: state.sort, view: state.view };
    $$('.filters input[type=checkbox]').forEach(function (i) { i.checked = false; });
    $('#fPrice').value = 260; $('#fPriceVal').textContent = '$260'; update();
  }
  $('#fReset').addEventListener('click', reset); $('#emptyReset').addEventListener('click', reset);

  /* Mobile drawer */
  var f = $('#filters'), open = $('#fOpen');
  open.addEventListener('click', function () { f.classList.add('is-open'); if (V.lenis) V.lenis.stop(); f.querySelector('input').focus(); });
  var close = document.createElement('button'); close.className = 'btn btn--sm'; close.type = 'button'; close.textContent = 'Show results';
  close.style.cssText = 'display:none'; f.appendChild(close);
  if (window.matchMedia('(max-width:900px)').matches) close.style.display = '';
  close.addEventListener('click', function () { f.classList.remove('is-open'); if (V.lenis) V.lenis.start(); open.focus(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && f.classList.contains('is-open')) close.click(); });

  var pre = V.qs.get('cat');
  if (pre) { var cb = $('#fCat input[value="' + pre + '"]'); if (cb) { cb.checked = true; state.cat = [pre]; } }
  update(true);
})();
