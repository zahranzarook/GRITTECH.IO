/* Haven Estates: listings page. Segmented mode, dual price slider, type chips, sort, grid/list/map,
   pagination, and a FLIP animation so cards glide to their new positions when filters change. */
(function () {
  var H = window.Haven;
  var PER_PAGE = 6;
  var MODES = {
    buy:     { max: 5000000, step: 50000 },
    rent:    { max: 20000,   step: 250 },
    offplan: { max: 3000000, step: 50000 }
  };
  var TYPES = ['House', 'Apartment', 'Villa', 'Townhouse'];

  H.initListings = function () {
    var root = H.$('[data-listings]'); if (!root) return;
    var grid = H.$('[data-grid]', root), layout = H.$('[data-layout]', root), pag = H.$('[data-pag]', root), countEl = H.$('[data-results]', root);
    var seg = H.$('[data-seg]', root), thumb = H.$('.segmented__thumb', seg), lo = H.$('[data-lo]', root), hi = H.$('[data-hi]', root), dual = H.$('.dual', root);
    var priceLabel = H.$('[data-price-label]', root), typesEl = H.$('[data-types]', root), sortEl = H.$('[data-sort]', root), mapRoot = H.$('[data-map="listings"]', root);
    var P = H.params(), mapObj = null, token = 0;

    var state = { mode: 'buy', lo: 0, hi: MODES.buy.max, types: [], sort: 'featured', view: 'grid', map: false, page: 1, area: P.get('area') || '', beds: +P.get('beds') || 0 };
    if (P.get('type') && TYPES.indexOf(P.get('type')) > -1) state.types = [P.get('type')];
    var modeParam = P.get('mode');
    if (state.area && !H.area(state.area)) state.area = '';

    function matches(l, s) {
      if (l.mode !== s.mode) return false;
      var cap = MODES[s.mode].max;
      if (l.price < s.lo || (s.hi < cap && l.price > s.hi)) return false;
      if (s.types.length && s.types.indexOf(l.type) < 0) return false;
      if (s.area && l.area !== s.area) return false;
      if (s.beds && l.beds < s.beds) return false;
      return true;
    }
    function filtered() {
      var list = H.data.listings.filter(function (l) { return matches(l, state); });
      if (state.sort === 'low') list.sort(function (a, b) { return a.price - b.price; });
      else if (state.sort === 'high') list.sort(function (a, b) { return b.price - a.price; });
      else if (state.sort === 'new') list.sort(function (a, b) { return b.id - a.id; });
      return list;
    }

    /* ---- Mode (segmented control) ---- */
    function placeThumb() {
      var btn = H.$('[aria-checked="true"]', seg); if (!btn) return;
      var rtl = document.documentElement.dir === 'rtl', start = rtl ? seg.offsetWidth - btn.offsetLeft - btn.offsetWidth : btn.offsetLeft;
      thumb.style.insetInlineStart = start + 'px'; thumb.style.inlineSize = btn.offsetWidth + 'px';
    }
    function setMode(mode, noRender) {
      state.mode = mode; var c = MODES[mode];
      H.$$('button', seg).forEach(function (b) { b.setAttribute('aria-checked', b.dataset.mode === mode); b.tabIndex = b.dataset.mode === mode ? 0 : -1; });
      lo.max = hi.max = c.max; lo.step = hi.step = c.step; lo.value = state.lo = 0; hi.value = state.hi = c.max;
      paintPrice(); placeThumb();
      if (!noRender) { state.page = 1; render(); }
    }
    H.$$('button', seg).forEach(function (b, i, all) {
      b.addEventListener('click', function () { setMode(b.dataset.mode); });
      b.addEventListener('keydown', function (e) {
        var d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
        if (!d) return; e.preventDefault(); var n = all[(i + d + all.length) % all.length]; n.focus(); setMode(n.dataset.mode);
      });
    });

    /* ---- Price range ---- */
    function paintPrice() {
      var c = MODES[state.mode], a = +lo.value / c.max * 100, b = +hi.value / c.max * 100;
      dual.style.setProperty('--lo', a + '%'); dual.style.setProperty('--hi', b + '%');
      var f = state.mode === 'rent' ? function (n) { return H.money(n); } : function (n) { return n === 0 ? '$0' : H.short(n); };
      priceLabel.textContent = f(+lo.value) + ' to ' + f(+hi.value) + (+hi.value === c.max ? '+' : '') + (state.mode === 'rent' ? ' / month' : '');
    }
    function onRange(e) {
      var c = MODES[state.mode];
      if (+lo.value > +hi.value - c.step) { if (e.target === lo) lo.value = +hi.value - c.step; else hi.value = +lo.value + c.step; }
      state.lo = +lo.value; state.hi = +hi.value; paintPrice();
    }
    lo.addEventListener('input', onRange); hi.addEventListener('input', onRange);
    lo.addEventListener('change', function () { state.page = 1; render(); }); hi.addEventListener('change', function () { state.page = 1; render(); });

    /* ---- Type chips + active filter chips ---- */
    function drawChips() {
      var h = TYPES.map(function (t) { return '<button class="chip" type="button" aria-pressed="' + (state.types.indexOf(t) > -1) + '" data-type="' + t + '">' + t + '</button>'; }).join('');
      if (state.area) h += '<button class="chip" type="button" aria-pressed="true" data-clear="area">' + H.area(state.area).name + H.icon('close') + '<span class="sr-only">Remove area filter</span></button>';
      if (state.beds) h += '<button class="chip" type="button" aria-pressed="true" data-clear="beds">' + state.beds + '+ bedrooms' + H.icon('close') + '<span class="sr-only">Remove bedroom filter</span></button>';
      typesEl.innerHTML = h;
    }
    typesEl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.clear) { state[b.dataset.clear] = b.dataset.clear === 'beds' ? 0 : ''; }
      else { var i = state.types.indexOf(b.dataset.type); if (i > -1) state.types.splice(i, 1); else state.types.push(b.dataset.type); }
      state.page = 1; drawChips(); render();
    });
    sortEl.addEventListener('change', function () { state.sort = sortEl.value; state.page = 1; render(); });

    /* ---- View toggles ---- */
    var viewBtns = H.$$('[data-view]', root);
    viewBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        var v = b.dataset.view;
        flip(function () {
          if (v === 'map') { state.map = !state.map; }
          else { state.view = v; }
          grid.classList.toggle('is-list', state.view === 'list');
          layout.classList.toggle('has-map', state.map);
          viewBtns.forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.view === 'map' ? state.map : x.dataset.view === state.view); });
          if (state.map) drawMap();
        });
      });
    });
    function drawMap() { mapObj = H.renderMap(mapRoot, { listings: filtered() }); }
    grid.addEventListener('pointerover', function (e) { var c = e.target.closest('.pcard'); if (c && state.map && mapObj) mapObj.pin(c.dataset.id); });
    grid.addEventListener('pointerleave', function () { if (mapObj) mapObj.clear(); });

    /* ---- FLIP ---- */
    function rects() { var r = {}; H.$$('.pcard', grid).forEach(function (c) { r[c.dataset.id] = c.getBoundingClientRect(); }); return r; }
    function play(first) {
      if (H.reduced) return;
      var i = 0;
      H.$$('.pcard', grid).forEach(function (c) {
        c.getAnimations().forEach(function (a) { a.cancel(); });
        var f = first[c.dataset.id], l = c.getBoundingClientRect();
        if (f) {
          var dx = f.left - l.left, dy = f.top - l.top, sx = f.width / l.width;
          if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || Math.abs(sx - 1) > .01) {
            c.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.22,1,.36,1)' });
          }
        } else {
          c.animate([{ opacity: 0, transform: 'translateY(28px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 800, easing: 'cubic-bezier(.22,1,.36,1)', delay: Math.min(i, 8) * 60, fill: 'backwards' });
          i++;
        }
      });
    }
    function flip(mutate) { var first = rects(); mutate(); play(first); }

    /* ---- Render ---- */
    function cardNode(l) {
      var t = document.createElement('div'); t.innerHTML = H.cardHTML(l); var n = t.firstChild; H.initCards(n.parentNode || t); return n;
    }
    function render() {
      var id = ++token, list = filtered(), pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
      if (state.page > pages) state.page = pages;
      var slice = list.slice((state.page - 1) * PER_PAGE, state.page * PER_PAGE), keep = {};
      slice.forEach(function (l) { keep[l.id] = true; });
      var leaving = H.$$('.pcard', grid).filter(function (c) { return !keep[c.dataset.id]; });

      function apply() {
        if (id !== token) return;
        flip(function () {
          var existing = {};
          H.$$('.pcard', grid).forEach(function (c) { existing[c.dataset.id] = c; });
          leaving.forEach(function (c) { c.remove(); });
          H.$$('.empty', grid).forEach(function (n) { n.remove(); });
          slice.forEach(function (l) {
            var n = existing[l.id];
            if (n) n.getAnimations().forEach(function (a) { a.cancel(); }); else n = cardNode(l);
            grid.appendChild(n);
          });
          if (!slice.length) grid.insertAdjacentHTML('beforeend', '<div class="empty"><p class="h3">No homes match these filters.</p><p style="margin-block:.6rem 1.4rem">Widen the price range or clear a filter.</p><button class="btn btn--solid btn--sm" type="button" data-reset>Reset filters</button></div>');
        });
        if (state.map) drawMap();
      }
      var area = state.area ? ' in ' + H.area(state.area).name : '';
      countEl.textContent = list.length ? list.length + (list.length === 1 ? ' home' : ' homes') + area : 'No homes' + area;
      drawPag(pages);
      if (leaving.length && !H.reduced) {
        leaving.forEach(function (c) { c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards', easing: 'ease-out' }); });
        setTimeout(apply, 230);
      } else apply();
    }

    function drawPag(pages) {
      if (pages <= 1) { pag.innerHTML = ''; return; }
      var h = '<button type="button" data-p="' + (state.page - 1) + '" aria-label="Previous page"' + (state.page === 1 ? ' disabled' : '') + '>' + H.icon('arrow-left', 'icon-flip') + '</button>';
      for (var i = 1; i <= pages; i++) h += '<button type="button" data-p="' + i + '"' + (i === state.page ? ' aria-current="page"' : '') + ' aria-label="Page ' + i + '">' + i + '</button>';
      h += '<button type="button" data-p="' + (state.page + 1) + '" aria-label="Next page"' + (state.page === pages ? ' disabled' : '') + '>' + H.icon('arrow-right', 'icon-flip') + '</button>';
      pag.innerHTML = h;
    }
    pag.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || b.disabled) return;
      state.page = +b.dataset.p; render(); H.scrollTo(root, -110);
    });
    grid.addEventListener('click', function (e) {
      if (!e.target.closest('[data-reset]')) return;
      state.types = []; state.area = ''; state.beds = 0; drawChips(); setMode(state.mode);
    });

    /* ---- Initial state from the URL (the home page search sends these) ---- */
    var startMode = MODES[modeParam] ? modeParam : null;
    if (!startMode) {
      startMode = ['buy', 'rent', 'offplan'].filter(function (m) { return H.data.listings.some(function (l) { return matches(l, { mode: m, lo: 0, hi: MODES[m].max, types: state.types, area: state.area, beds: state.beds }); }); })[0] || 'buy';
    }
    drawChips(); setMode(startMode, true);
    var maxp = +P.get('maxprice');
    if (maxp) { var c = MODES[state.mode]; hi.value = state.hi = Math.min(c.max, Math.max(c.step, maxp)); paintPrice(); }
    render();
    window.addEventListener('resize', placeThumb);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeThumb);
  };
})();
