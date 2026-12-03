/* Haven Estates: 3D property card (tilt, sheen, image parallax, save heart). */
(function () {
  var H = window.Haven, KEY = 'haven-saved';

  function saved() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function store(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }

  H.cardHTML = function (l) {
    var price = H.money(l.price) + (l.mode === 'rent' ? ' <small>/ month</small>' : '');
    if (l.from) price = '<small>From</small> ' + price;
    return '<article class="pcard" data-id="' + l.id + '"><div class="pcard__tilt">' +
      '<div class="pcard__media"><img src="' + H.img(l.img) + '" alt="' + H.esc(l.alt) + '" width="1200" height="800" loading="lazy" decoding="async">' +
      '<span class="pcard__sheen"></span><span class="pcard__badge">' + H.modeLabel[l.mode] + '</span></div>' +
      '<button class="pcard__save" type="button" aria-pressed="false" aria-label="Save ' + H.esc(l.title) + '">' + H.icon('heart') + '</button>' +
      '<div class="pcard__body"><p class="pcard__price">' + price + '</p>' +
      '<h3 class="pcard__title"><a href="property.html?id=' + l.id + '">' + H.esc(l.title) + '</a></h3>' +
      '<p class="pcard__loc">' + H.esc(l.address) + ', ' + H.area(l.area).name + '</p>' +
      '<ul class="chips" aria-label="Key facts">' +
      '<li class="chip">' + H.icon('bed') + l.beds + ' <span class="sr-only">bedrooms</span></li>' +
      '<li class="chip">' + H.icon('bath') + l.baths + ' <span class="sr-only">bathrooms</span></li>' +
      '<li class="chip">' + H.icon('area') + H.num(l.sqft) + ' sqft</li></ul></div></div></article>';
  };

  function burst(btn) {
    var ring = document.createElement('span'); ring.className = 'ring'; btn.appendChild(ring);
    for (var i = 0; i < 7; i++) {
      var s = document.createElement('i'); s.className = 'spark'; s.style.setProperty('--a', (i * 360 / 7) + 'deg'); btn.appendChild(s);
    }
    setTimeout(function () { H.$$('.ring,.spark', btn).forEach(function (n) { n.remove(); }); }, 800);
  }

  function bindSave(card) {
    var btn = H.$('.pcard__save', card), id = card.dataset.id;
    if (saved().indexOf(id) > -1) btn.setAttribute('aria-pressed', 'true');
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var on = btn.getAttribute('aria-pressed') !== 'true', list = saved().filter(function (x) { return x !== id; });
      btn.setAttribute('aria-pressed', on);
      if (on) { list.push(id); if (!H.reduced) burst(btn); }
      store(list);
    });
  }

  function bindTilt(card) {
    var tilt = H.$('.pcard__tilt', card), raf = null, MAX = 9;
    function move(e) {
      var r = tilt.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        card.style.setProperty('--ry', ((x - .5) * MAX * 2) + 'deg');
        card.style.setProperty('--rx', ((.5 - y) * MAX * 1.4) + 'deg');
        card.style.setProperty('--px', ((.5 - x) * 22) + 'px');
        card.style.setProperty('--py', ((.5 - y) * 16) + 'px');
        card.style.setProperty('--mx', (x * 100) + '%');
        card.style.setProperty('--my', (y * 100) + '%');
      });
    }
    function reset() {
      if (raf) cancelAnimationFrame(raf);
      card.classList.remove('is-tilting');
      ['--rx', '--ry', '--px', '--py'].forEach(function (p) { card.style.removeProperty(p); });
    }
    card.addEventListener('pointerenter', function (e) { card.classList.add('is-tilting'); move(e); });
    card.addEventListener('pointermove', move);
    card.addEventListener('pointerleave', reset);
    card.addEventListener('pointerdown', function (e) { if (e.pointerType === 'touch') { card.classList.add('is-tilting'); move(e); } });
    ['pointerup', 'pointercancel'].forEach(function (t) {
      card.addEventListener(t, function (e) { if (e.pointerType === 'touch') setTimeout(reset, 500); });
    });
  }

  /* On touch screens the card leans gently as it travels through the viewport */
  var touchCards = [], ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var vh = window.innerHeight;
      touchCards.forEach(function (c) {
        if (!c.isConnected) return;
        var r = c.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = Math.max(-1, Math.min(1, ((r.top + r.height / 2) - vh / 2) / (vh / 2)));
        if (!c.classList.contains('is-tilting')) {
          c.style.setProperty('--rx', (p * -5) + 'deg');
          c.style.setProperty('--py', (p * -12) + 'px');
        }
      });
      ticking = false;
    });
  }

  H.initCards = function (root) {
    H.$$('.pcard:not([data-ready])', root || document).forEach(function (card) {
      card.setAttribute('data-ready', '');
      bindSave(card);
      if (H.reduced) return;
      bindTilt(card);
      if (H.touch) { touchCards.push(card); }
    });
    if (H.touch && !H.reduced) { onScroll(); }
  };
  if (!H.reduced) window.addEventListener('scroll', function () { if (H.touch) onScroll(); }, { passive: true });

  /* Static grids: <div class="card-grid" data-featured="3"></div> renders the featured listings */
  H.renderFeatured = function () {
    H.$$('[data-featured]').forEach(function (el) {
      var n = +el.dataset.featured || 3, ids = (el.dataset.ids || '').split(',').filter(Boolean).map(Number), list;
      list = ids.length ? ids.map(H.listing) : H.data.listings.filter(function (l) { return l.featured; });
      el.innerHTML = list.slice(0, n).map(H.cardHTML).join('');
      H.initCards(el);
    });
  };
})();
