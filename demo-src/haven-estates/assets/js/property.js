/* Haven Estates: property page. Reads ?id= and fills the template from data.js. */
(function () {
  var H = window.Haven;

  var COPY = {
    Apartment: ['Wide windows, quiet corners and a plan that actually works. The living space opens to a terrace, the kitchen sits behind a stone island, and the bedrooms stay calm and private.', 'The building adds a lobby with a concierge, secure parking and a fitness studio on the same level as the pool. Everything you need is inside, and the street is a short walk away.', 'Oak floors, travertine surfaces and matte black fittings run through every room, so the finish feels considered rather than showy.'],
    Villa: ['A house built around its garden. Long, low volumes step down to the pool, and sliding glass walls let the living areas run straight outside.', 'Inside, raw concrete, oak and stone keep things warm and quiet. The kitchen, dining room and lounge share one open space, with a separate study for working from home.', 'The grounds are private and easy to look after, with room to park four cars and a guest suite over the garage.'],
    House: ['A well-proportioned family home on a calm street. Generous rooms, honest materials and good light from every side.', 'The ground floor is open and sociable, with a kitchen that faces the garden. Upstairs, the bedrooms are quiet and the main suite has its own dressing room.', 'Low-maintenance finishes, a utility room and a double garage make daily life easy.'],
    Townhouse: ['Four floors of well-planned space behind a dark brick facade. Tall windows bring daylight to every level.', 'The kitchen and dining room sit at the back, opening to a private courtyard. The top floor is a quiet main suite with a bathroom and a small roof terrace.', 'Shops, schools and transport are within a five-minute walk.']
  };

  function alternate(list) { /* keep the dark / light rhythm after hiding optional sections */
    var n = 0;
    list.forEach(function (s) { if (s.hidden) return; s.classList.toggle('theme-light', n % 2 === 0); n++; });
  }

  H.initProperty = function () {
    var page = H.$('[data-property]'); if (!page) return;
    var P = H.params(), l = H.listing(P.get('id') || 8) || H.listing(8), area = H.area(l.area), bind = {};
    H.$$('[data-p]', page).forEach(function (n) { bind[n.dataset.p] = n; });
    document.title = l.title + ' \u00B7 Haven Estates';
    var desc = H.$('meta[name="description"]'); if (desc) desc.content = l.title + ' in ' + area.name + '. ' + l.beds + ' bedrooms, ' + l.baths + ' bathrooms, ' + H.num(l.sqft) + ' sqft.';

    bind.title.textContent = l.title;
    bind.address.textContent = l.address + ', ' + area.name;
    bind.mode.textContent = H.modeLabel[l.mode];
    bind.crumb.textContent = l.title;
    bind.price.innerHTML = (l.from ? '<small>From</small> ' : '') + H.money(l.price) + (l.mode === 'rent' ? ' <small>/ month</small>' : '');

    /* Key facts */
    var year = l.mode === 'offplan' ? ['Handover', 'Next year'] : ['Built', String(2012 + l.id)];
    var facts = [['bed', 'Bedrooms', l.beds], ['bath', 'Bathrooms', l.baths], ['area', 'Area', H.num(l.sqft) + ' sqft'], ['home', 'Type', l.type], ['car', 'Parking', (l.id % 3) + 1], ['key', year[0], year[1]]];
    bind.facts.innerHTML = facts.map(function (f) { return '<div><dt>' + H.icon(f[0]) + f[1] + '</dt><dd>' + f[2] + '</dd></div>'; }).join('');

    /* Description + amenities */
    bind.desc.innerHTML = (COPY[l.type] || COPY.House).map(function (p) { return '<p>' + p + '</p>'; }).join('');
    bind.amenities.innerHTML = H.data.amenities.map(function (a) { return '<li class="amenity">' + H.icon(a[0]) + a[1] + '</li>'; }).join('');

    /* Gallery + lightbox */
    var g = l.gallery, shown = g.slice(0, 5);
    bind.gallery.innerHTML = shown.map(function (name, i) {
      return '<button type="button" data-i="' + i + '" aria-label="Open photo ' + (i + 1) + ' of ' + g.length + '"><img src="' + H.img(name) + '" alt="' + H.esc(l.title) + ', photo ' + (i + 1) + '" width="1200" height="800" ' + (i ? 'loading="lazy"' : 'fetchpriority="high"') + '>' +
        (i === shown.length - 1 && g.length > shown.length ? '<span class="more">' + H.icon('expand') + 'View all ' + g.length + ' photos</span>' : '') + '</button>';
    }).join('');
    var dlg = H.$('.lightbox'), lbImg = H.$('[data-lb-img]', dlg), lbCount = H.$('[data-lb-count]', dlg), cur = 0;
    function show(i) { cur = (i + g.length) % g.length; lbImg.src = H.img(g[cur]); lbImg.alt = l.title + ', photo ' + (cur + 1); lbCount.textContent = (cur + 1) + ' / ' + g.length; }
    function openLb(i) { show(i); dlg.showModal(); H.lock(true); }
    bind.gallery.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) openLb(+b.dataset.i); });
    H.$('[data-lb-close]', dlg).addEventListener('click', function () { dlg.close(); });
    H.$('[data-lb-prev]', dlg).addEventListener('click', function () { show(cur - 1); });
    H.$('[data-lb-next]', dlg).addEventListener('click', function () { show(cur + 1); });
    dlg.addEventListener('close', function () { H.lock(false); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.classList.contains('lightbox__stage')) dlg.close(); });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
    var sx = 0; lbImg.addEventListener('pointerdown', function (e) { sx = e.clientX; });
    lbImg.addEventListener('pointerup', function (e) { var d = e.clientX - sx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); });

    /* Agent card */
    var a = H.data.agents[l.id % H.data.agents.length];
    bind.agentImg.src = H.img(a.img); bind.agentImg.alt = a.name;
    bind.agentName.textContent = a.name; bind.agentRole.textContent = a.role;
    bind.agentPhone.href = 'tel:' + a.phone.replace(/\s/g, ''); bind.agentPhone.lastChild.nodeValue = ' ' + a.phone;
    H.$('[name="message"]', page).value = 'Hello ' + a.name.split(' ')[0] + ', I would like to arrange a viewing of ' + l.title + '.';

    /* Optional sections */
    var isApt = l.type === 'Apartment' || l.mode === 'offplan' && l.type === 'Apartment';
    var fp = H.$('[data-s="floors"]'), cmp = H.$('[data-s="compare"]'), mort = H.$('[data-s="mortgage"]'), plan = H.$('[data-s="plan"]');
    fp.hidden = !isApt; cmp.hidden = !l.compare; mort.hidden = l.mode === 'rent';
    if (isApt) { H.$('[data-floorpicker]', fp).dataset.base = l.price; H.$('[data-floorpicker]', fp).dataset.image = l.img; }
    if (l.compare) { /* day/night pair is stored in the page markup */ }
    alternate([H.$('[data-s="main"]'), fp, cmp, mort, H.$('[data-s="similar"]')]);

    /* Similar properties */
    var rest = H.data.listings.filter(function (x) { return x.id !== l.id; }).map(function (x) {
      return { l: x, s: (x.type === l.type ? 2 : 0) + (x.area === l.area ? 2 : 0) + (x.mode === l.mode ? 1 : 0) };
    }).sort(function (x, y) { return y.s - x.s || x.l.id - y.l.id; }).slice(0, 3).map(function (x) { return x.l; });
    bind.similar.innerHTML = rest.map(H.cardHTML).join(''); H.initCards(bind.similar);

    H.initFloorPickers(); H.initMortgage({ price: l.price }); H.initCompare();
  };
})();
