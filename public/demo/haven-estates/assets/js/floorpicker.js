/* Haven Estates: Floor Picker. SVG tower elevation + side panel with a clickable unit plan.
   Markup: <div data-floorpicker data-floors="16" data-image="tower" data-base="695000"></div>
   Keyboard: Tab to a floor, Up/Down move between floors, Enter/Space opens it, Esc closes the panel. */
(function () {
  var H = window.Haven, NS = 'http://www.w3.org/2000/svg';
  var LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
  var BEDS = [3, 1, 2, 2, 1, 3];
  var SQFT = { 1: 640, 2: 980, 3: 1380 };

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  function FloorPicker(root) {
    this.root = root;
    this.floors = +root.dataset.floors || 16;
    this.base = +root.dataset.base || 695000;
    this.image = root.dataset.image || 'tower';
    this.current = null;
    this.data = this.build();
    this.render();
  }

  FloorPicker.prototype.build = function () {
    var out = {}, self = this;
    for (var f = 1; f <= this.floors; f++) {
      var rnd = H.rng(f * 97 + 13), soldOut = (f === 3 || f === 7), units = [];
      for (var u = 0; u < 6; u++) {
        var beds = BEDS[u], r = rnd(), upper = f / self.floors, status = 'available';
        if (soldOut || r < .3 - upper * .2) status = 'sold'; else if (r < .45) status = 'reserved';
        var sqft = SQFT[beds] + Math.round(f * 2.5 + rnd() * 20);
        var ppsf = 960 + f * 38;
        units.push({ id: f + LETTERS[u], letter: LETTERS[u], beds: beds, sqft: sqft, status: status, price: Math.round(sqft * ppsf / 5000) * 5000 });
      }
      var open = units.filter(function (x) { return x.status === 'available'; });
      out[f] = { n: f, units: units, available: open.length, from: open.length ? Math.min.apply(null, open.map(function (x) { return x.price; })) : null };
    }
    return out;
  };

  FloorPicker.prototype.render = function () {
    var self = this, root = this.root;
    root.classList.add('fp');
    root.innerHTML =
      '<div class="fp__stage"><svg class="fp__svg" viewBox="0 0 320 570" role="group" aria-label="Haven Tower elevation. Use arrow keys to move between floors."></svg><div class="tip" role="presentation"></div></div>' +
      '<div class="fp__panel" aria-live="polite">' +
      '<div class="fp__empty"><img src="' + H.img(this.image) + '" alt="" loading="lazy" width="896" height="1194"><div><h3>Select a floor</h3><p>Hover the tower to preview a level, then click to open its plan.</p></div></div>' +
      '<div class="fp__body" aria-hidden="true">' +
        '<div class="fp__top"><h3 data-f-title></h3><div class="fp__nav">' +
          '<button class="btn-round" type="button" data-f-up aria-label="Floor above">' + H.icon('arrow-up') + '</button>' +
          '<button class="btn-round" type="button" data-f-down aria-label="Floor below">' + H.icon('arrow-down') + '</button>' +
          '<button class="btn-round" type="button" data-f-close aria-label="Close floor plan">' + H.icon('close') + '</button></div></div>' +
        '<p class="fp__meta" data-f-meta></p>' +
        '<svg class="plan" viewBox="0 0 480 330" role="group" aria-label="Floor plan. Select a unit."></svg>' +
        '<div class="legend" aria-hidden="true"><span><i class="l-av"></i>Available</span><span><i class="l-re"></i>Reserved</span><span><i class="l-so"></i>Sold</span></div>' +
        '<div class="unit-card" data-unit-card></div>' +
      '</div></div>';

    this.svg = H.$('.fp__svg', root);
    this.tip = H.$('.tip', root);
    this.stage = H.$('.fp__stage', root);
    this.panel = H.$('.fp__panel', root);
    this.plan = H.$('.plan', root);
    this.drawTower();
    this.bindPanel();
    this.setUnit(null);
  };

  FloorPicker.prototype.drawTower = function () {
    var self = this, svg = this.svg, N = this.floors, FH = 30, TOP = 26;
    el('path', { d: 'M160 26V6', class: 'fp-ground', 'stroke-width': 1.2 }, svg);
    for (var f = N; f >= 1; f--) {
      var y = TOP + (N - f) * FH, narrow = f > N - 3, x = narrow ? 92 : 62, w = narrow ? 136 : 196;
      var g = el('g', { class: 'fp-floor' + (this.data[f].available ? '' : ' is-soldout'), 'data-floor': f, tabindex: 0, role: 'button',
        'aria-label': 'Floor ' + f + ', ' + (this.data[f].available ? this.data[f].available + ' units available, from ' + H.short(this.data[f].from) : 'sold out') }, svg);
      el('rect', { class: 'slab', x: x, y: y + 1, width: w, height: FH - 2, rx: 3 }, g);
      var cols = narrow ? 6 : 9, gap = (w - 16) / cols;
      for (var c = 0; c < cols; c++) el('rect', { class: 'win', x: x + 10 + c * gap, y: y + 10, width: Math.max(7, gap - 6), height: 10, rx: 1.5 }, g);
      var t = el('text', { class: 'num', x: x - 10, y: y + 20 }, g); t.textContent = f;
      g.addEventListener('pointerenter', function (e) { self.showTip(e, +this.dataset.floor); });
      g.addEventListener('pointermove', function (e) { self.moveTip(e); });
      g.addEventListener('pointerleave', function () { self.hideTip(); });
      g.addEventListener('focus', function () { self.showTip(null, +this.dataset.floor, this); });
      g.addEventListener('blur', function () { self.hideTip(); });
      g.addEventListener('click', function () { self.open(+this.dataset.floor); });
      g.addEventListener('keydown', function (e) { self.key(e, +this.dataset.floor); });
    }
    var by = TOP + N * FH;
    el('rect', { class: 'fp-base', x: 34, y: by, width: 252, height: 34, rx: 4 }, svg);
    el('rect', { class: 'win', x: 130, y: by + 8, width: 60, height: 26, rx: 2, fill: 'rgba(237,235,230,.14)' }, svg);
    el('path', { class: 'fp-ground', d: 'M10 ' + (by + 34) + 'H310', 'stroke-width': 1.2 }, svg);
  };

  FloorPicker.prototype.floorEl = function (n) { return H.$('.fp-floor[data-floor="' + n + '"]', this.svg); };

  FloorPicker.prototype.key = function (e, n) {
    var k = e.key, next = null;
    if (k === 'ArrowUp') next = Math.min(this.floors, n + 1);
    else if (k === 'ArrowDown') next = Math.max(1, n - 1);
    else if (k === 'Home') next = this.floors;
    else if (k === 'End') next = 1;
    else if (k === 'Enter' || k === ' ') { e.preventDefault(); this.open(n); return; }
    else if (k === 'Escape') { this.close(); return; }
    if (next !== null) { e.preventDefault(); this.floorEl(next).focus(); if (this.current) this.open(next, true); }
  };

  FloorPicker.prototype.showTip = function (e, n, node) {
    var d = this.data[n], t = this.tip;
    t.innerHTML = '<strong>Floor ' + n + '</strong><span>' + (d.available ? d.available + ' of 6 units available' : 'Sold out') + '</span><span>' + (d.from ? 'From ' + H.short(d.from) : 'No units available') + '</span>';
    t.classList.add('is-on');
    if (e) this.moveTip(e);
    else { var r = node.getBoundingClientRect(), s = this.stage.getBoundingClientRect(); this.placeTip(r.right - s.left + 12, r.top - s.top + r.height / 2); }
  };
  FloorPicker.prototype.moveTip = function (e) { var s = this.stage.getBoundingClientRect(); this.placeTip(e.clientX - s.left + 18, e.clientY - s.top); };
  FloorPicker.prototype.placeTip = function (x, y) {
    var t = this.tip, w = t.offsetWidth, h = t.offsetHeight, sw = this.stage.clientWidth;
    if (x + w > sw - 8) x = x - w - 36;
    t.style.left = Math.max(8, x) + 'px'; t.style.top = Math.max(8, y - h / 2) + 'px';
  };
  FloorPicker.prototype.hideTip = function () { this.tip.classList.remove('is-on'); };

  FloorPicker.prototype.bindPanel = function () {
    var self = this;
    H.$('[data-f-up]', this.root).addEventListener('click', function () { if (self.current < self.floors) self.open(self.current + 1, true); });
    H.$('[data-f-down]', this.root).addEventListener('click', function () { if (self.current > 1) self.open(self.current - 1, true); });
    H.$('[data-f-close]', this.root).addEventListener('click', function () { self.close(true); });
    this.panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') self.close(true);
      if (self.current && (e.key === 'PageUp')) { e.preventDefault(); H.$('[data-f-up]', self.root).click(); }
      if (self.current && (e.key === 'PageDown')) { e.preventDefault(); H.$('[data-f-down]', self.root).click(); }
    });
  };

  FloorPicker.prototype.open = function (n, keepFocus) {
    var d = this.data[n]; if (!d) return;
    var firstOpen = !this.current;
    this.current = n;
    H.$$('.fp-floor', this.svg).forEach(function (g) { g.classList.toggle('is-active', +g.dataset.floor === n); g.setAttribute('aria-pressed', +g.dataset.floor === n); });
    this.panel.classList.add('has-floor');
    H.$('.fp__body', this.root).setAttribute('aria-hidden', 'false');
    H.$('[data-f-title]', this.root).textContent = 'Floor ' + n;
    H.$('[data-f-meta]', this.root).innerHTML = '<span><b>' + d.available + '</b> of 6 available</span><span>' + (d.from ? 'From <b>' + H.money(d.from) + '</b>' : 'Sold out') + '</span><span>Floor to ceiling <b>3.1 m</b></span>';
    H.$('[data-f-up]', this.root).disabled = n >= this.floors;
    H.$('[data-f-down]', this.root).disabled = n <= 1;
    this.drawPlan(d);
    var first = d.units.filter(function (u) { return u.status === 'available'; })[0];
    this.setUnit(first || null, d);
    if (firstOpen && window.innerWidth < 900 && !keepFocus) H.scrollTo(this.panel, -80);
    if (!keepFocus && firstOpen) { var self = this; setTimeout(function () { H.$('[data-f-close]', self.root).focus({ preventScroll: true }); }, 450); }
  };

  FloorPicker.prototype.close = function (focusFloor) {
    var n = this.current; this.current = null;
    this.panel.classList.remove('has-floor');
    H.$('.fp__body', this.root).setAttribute('aria-hidden', 'true');
    H.$$('.fp-floor', this.svg).forEach(function (g) { g.classList.remove('is-active'); g.removeAttribute('aria-pressed'); });
    if (focusFloor && n) this.floorEl(n).focus({ preventScroll: true });
  };

  FloorPicker.prototype.drawPlan = function (d) {
    var self = this, p = this.plan;
    p.innerHTML = '<defs><pattern id="hatch-' + this.uid() + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="rgba(237,235,230,.04)"/><line x1="0" y1="0" x2="0" y2="6" stroke="rgba(237,235,230,.38)" stroke-width="2"/></pattern></defs>';
    var hid = 'hatch-' + this.uid();
    var rects = [[20, 20, 160, 105], [180, 20, 120, 105], [300, 20, 160, 105], [20, 205, 160, 105], [180, 205, 120, 105], [300, 205, 160, 105]];
    // balconies outside the façade
    rects.forEach(function (r, i) { var top = i < 3; el('rect', { class: 'room', x: r[0] + r[2] / 2 - 26, y: top ? 8 : 310, width: 52, height: 12, rx: 2 }, p); });
    // corridor + core
    el('rect', { class: 'room', x: 20, y: 125, width: 440, height: 80 }, p);
    el('rect', { class: 'core', x: 200, y: 135, width: 80, height: 60, rx: 4 }, p);
    var ct = el('text', { class: 'label label-sm', x: 240, y: 170 }, p); ct.textContent = 'Lift and stairs';
    d.units.forEach(function (u, i) {
      var r = rects[i], top = i < 3, g = el('g', {}, p);
      var shape = el('rect', { class: 'unit', x: r[0], y: r[1], width: r[2], height: r[3], tabindex: 0, role: 'button', 'data-unit': u.id, 'data-status': u.status,
        'aria-label': 'Unit ' + u.id + ', ' + u.beds + ' bedroom, ' + u.sqft + ' square feet, ' + u.status }, g);
      if (u.status === 'reserved') shape.style.fill = 'url(#' + hid + ')';
      // interior partitions: bedroom wall and a bathroom block
      el('path', { class: 'room', d: 'M' + (r[0] + r[2] * .58) + ' ' + (top ? r[1] : r[1] + r[3]) + 'V' + (top ? r[1] + r[3] * .62 : r[1] + r[3] * .38) + 'H' + (r[0] + r[2]), 'pointer-events': 'none' }, g);
      el('rect', { class: 'room', x: r[0] + 8, y: top ? r[1] + r[3] - 28 : r[1] + 8, width: 28, height: 20, rx: 2, 'pointer-events': 'none' }, g);
      var a = el('text', { class: 'label', x: r[0] + r[2] * .33, y: r[1] + r[3] / 2 + (top ? -2 : 4) }, g); a.textContent = u.id;
      var b = el('text', { class: 'label label-sm', x: r[0] + r[2] * .33, y: r[1] + r[3] / 2 + (top ? 12 : 18) }, g); b.textContent = u.beds + ' bed';
      shape.addEventListener('click', function () { self.setUnit(u, d); });
      shape.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); self.setUnit(u, d); } });
    });
  };
  FloorPicker.prototype.uid = function () { return this._uid || (this._uid = Math.random().toString(36).slice(2, 7)); };

  FloorPicker.prototype.setUnit = function (u, d) {
    var card = H.$('[data-unit-card]', this.root);
    H.$$('.unit', this.plan).forEach(function (n) { n.classList.toggle('is-selected', !!u && n.dataset.unit === u.id); });
    if (!u) { card.innerHTML = '<p class="is-empty">' + (d ? 'Every unit on this floor is taken. Try the floor above or below.' : 'Select a unit to see its size and price.') + '</p>'; return; }
    var label = { available: 'Available', reserved: 'Reserved', sold: 'Sold' }[u.status];
    card.innerHTML = '<div><small>Unit</small><b>' + u.id + '</b></div><div><small>Size</small><b>' + H.num(u.sqft) + ' sqft</b></div>' +
      '<div><small>Bedrooms</small><b>' + u.beds + '</b></div><div><small>Status</small><b>' + label + '</b></div>' +
      (u.status === 'available' ? '<a class="btn btn--primary btn--sm" href="contact.html?unit=' + u.id + '">Enquire from ' + H.short(u.price) + '</a>'
        : u.status === 'reserved' ? '<a class="btn btn--sm" href="contact.html?unit=' + u.id + '">Join waiting list</a>' : '<span class="btn btn--sm" aria-disabled="true" style="opacity:.4">Sold</span>');
  };

  H.initFloorPickers = function () { H.$$('[data-floorpicker]').forEach(function (r) { if (!r._fp) r._fp = new FloorPicker(r); }); };
})();
