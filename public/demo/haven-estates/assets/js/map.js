/* Haven Estates: stylised SVG area map (no Google Maps, no API keys).
   <div data-map="areas"></div>      neighbourhoods with hover tooltip (average price, listings)
   <div data-map="listings"></div>   one pin per listing (used by the listings map toggle) */
(function () {
  var H = window.Haven, NS = 'http://www.w3.org/2000/svg', W = 900, HT = 560;

  function node(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }

  H.renderMap = function (root, opts) {
    opts = opts || {};
    var mode = root.dataset.map || 'areas', areas = H.data.areas, self = {}, pinEls = {}, hoodEls = {};
    root.classList.add('map');
    root.innerHTML = '';
    var svg = node('svg', { viewBox: '0 0 ' + W + ' ' + HT, role: 'group', 'aria-label': mode === 'areas' ? 'Map of neighbourhoods' : 'Map of listings' }, root);
    var tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'presentation'); root.appendChild(tip);

    node('rect', { class: 'water', width: W, height: HT }, svg);
    node('path', { class: 'land', d: 'M50 60 L300 35 L560 30 L840 55 L870 190 L860 370 L820 500 L540 505 L290 500 L120 515 L45 420 Z' }, svg);
    node('ellipse', { class: 'park', cx: 610, cy: 300, rx: 70, ry: 34 }, svg);
    node('ellipse', { class: 'park', cx: 215, cy: 190, rx: 46, ry: 28 }, svg);
    node('ellipse', { class: 'park', cx: 420, cy: 430, rx: 52, ry: 24 }, svg);
    ['M45 250 C250 235 420 262 868 246', 'M300 38 C285 200 330 360 285 500', 'M560 32 C580 180 560 340 538 505', 'M50 400 C300 380 520 420 820 380'].forEach(function (d, i) {
      node('path', { class: 'road' + (i < 2 ? ' road-main' : ''), d: d }, svg);
    });
    ['M120 330 L290 310', 'M600 120 L840 140', 'M330 160 L540 150', 'M600 420 L800 440'].forEach(function (d) { node('path', { class: 'road', d: d }, svg); });

    function showTip(html, x, y) {
      tip.innerHTML = html;
      tip.style.left = (x / W * 100) + '%'; tip.style.top = (y / HT * 100) + '%';
      tip.style.transform = 'translate(-50%, calc(-100% - 18px))';
      tip.classList.add('is-on');
    }
    function hideTip() { tip.classList.remove('is-on'); }

    areas.forEach(function (a) {
      var count = mode === 'areas' ? a.count : H.data.listings.filter(function (l) { return l.area === a.id; }).length;
      var poly = node('polygon', { class: 'hood', points: a.pts, 'data-area': a.id, tabindex: mode === 'areas' ? 0 : -1, role: mode === 'areas' ? 'link' : 'presentation',
        'aria-label': a.name + ', average price ' + a.avg + ', ' + a.count + ' listings' }, svg);
      var label = node('text', { class: 'hood-name', x: a.cx, y: a.cy + 34 }, svg); label.textContent = a.name;
      hoodEls[a.id] = poly;
      if (mode !== 'areas') return;
      poly.addEventListener('pointerenter', function () { self.highlight(a.id); });
      poly.addEventListener('focus', function () { self.highlight(a.id); });
      poly.addEventListener('pointerleave', function () { self.clear(); });
      poly.addEventListener('blur', function () { self.clear(); });
      poly.addEventListener('click', function () { window.location.href = 'listings.html?area=' + a.id; });
      poly.addEventListener('keydown', function (e) { if (e.key === 'Enter') window.location.href = 'listings.html?area=' + a.id; });
    });

    if (mode === 'areas') {
      areas.forEach(function (a) {
        var g = node('g', { class: 'pin', 'pointer-events': 'none' }, svg);
        node('circle', { class: 'halo', cx: a.cx, cy: a.cy, r: 9 }, g);
        node('circle', { class: 'dot', cx: a.cx, cy: a.cy, r: 4.5 }, g);
        pinEls[a.id] = g;
      });
    } else {
      (opts.listings || H.data.listings).forEach(function (l) {
        var g = node('a', { class: 'pin', href: 'property.html?id=' + l.id, 'data-id': l.id, 'aria-label': l.title + ', ' + H.money(l.price) }, svg);
        node('circle', { class: 'halo', cx: l.x, cy: l.y, r: 10 }, g);
        node('circle', { class: 'dot', cx: l.x, cy: l.y, r: 6 }, g);
        g.addEventListener('pointerenter', function () { self.pin(l.id); });
        g.addEventListener('focus', function () { self.pin(l.id); });
        g.addEventListener('pointerleave', function () { self.clear(); });
        g.addEventListener('blur', function () { self.clear(); });
        pinEls[l.id] = g;
      });
    }

    self.highlight = function (id) {
      var a = H.area(id); if (!a) return;
      Object.keys(hoodEls).forEach(function (k) { hoodEls[k].classList.toggle('is-active', k === id); });
      Object.keys(pinEls).forEach(function (k) { pinEls[k].classList.toggle('is-active', k === id); });
      showTip('<strong>' + a.name + '</strong><span>Average price ' + a.avg + '</span><span>' + a.count + ' listings</span>', a.cx, a.cy);
      if (opts.onChange) opts.onChange(id);
    };
    self.pin = function (id) {
      var l = H.listing(id); if (!l) return;
      Object.keys(pinEls).forEach(function (k) { pinEls[k].classList.toggle('is-active', +k === +id); });
      showTip('<strong>' + H.esc(l.title) + '</strong><span>' + H.money(l.price) + (l.mode === 'rent' ? ' / month' : '') + '</span><span>' + l.beds + ' bed, ' + l.baths + ' bath</span>', l.x, l.y);
    };
    self.clear = function () {
      hideTip();
      Object.keys(hoodEls).forEach(function (k) { hoodEls[k].classList.remove('is-active'); });
      Object.keys(pinEls).forEach(function (k) { pinEls[k].classList.remove('is-active'); });
      if (opts.onChange) opts.onChange(null);
    };
    return self;
  };

  /* Index page: the map plus its linked list of areas */
  H.initMaps = function () {
    H.$$('[data-map="areas"]').forEach(function (root) {
      var list = H.$('[data-area-list]'), links = {};
      var m = H.renderMap(root, { onChange: function (id) { Object.keys(links).forEach(function (k) { links[k].classList.toggle('is-active', k === id); }); } });
      if (list) {
        list.innerHTML = H.data.areas.map(function (a) {
          return '<a href="listings.html?area=' + a.id + '" data-area="' + a.id + '">' + a.name + '<small>' + a.count + ' listings</small></a>';
        }).join('');
        H.$$('a', list).forEach(function (a) {
          links[a.dataset.area] = a;
          a.addEventListener('pointerenter', function () { m.highlight(a.dataset.area); });
          a.addEventListener('focus', function () { m.highlight(a.dataset.area); });
          a.addEventListener('pointerleave', function () { m.clear(); });
          a.addEventListener('blur', function () { m.clear(); });
        });
      }
      root._map = m;
    });
  };
})();
