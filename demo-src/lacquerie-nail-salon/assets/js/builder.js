/* Lacquerie: "Build your set". Shape, length, finish + the live polish colour, drawn as SVG nails. */
(function () {
  var L = window.Lacq, $ = L.$, $$ = L.$$;
  /* Nail outlines, 60 x 120 box, free edge at the top, cuticle curve at the bottom */
  var SHAPES = {
    almond:   { name: 'Almond',   d: 'M10 54 Q14 20 30 2 Q46 20 50 54 V98 Q50 116 30 116 Q10 116 10 98Z', add: 0 },
    oval:     { name: 'Oval',     d: 'M8 44 Q8 8 30 8 Q52 8 52 44 V98 Q52 116 30 116 Q8 116 8 98Z', add: 0 },
    square:   { name: 'Square',   d: 'M8 12 H52 V98 Q52 116 30 116 Q8 116 8 98Z', add: 0 },
    coffin:   { name: 'Coffin',   d: 'M15 8 H45 L52 54 V98 Q52 116 30 116 Q8 116 8 98 V54Z', add: 5 },
    stiletto: { name: 'Stiletto', d: 'M10 60 Q20 26 30 -8 Q40 26 50 60 V98 Q50 116 30 116 Q10 116 10 98Z', add: 8 }
  };
  var LENGTHS = { short: { name: 'Short', k: .8, add: 0, min: 60 }, medium: { name: 'Medium', k: 1, add: 10, min: 75 }, long: { name: 'Long', k: 1.22, add: 22, min: 100 } };
  var FINISH = { gloss: { name: 'Gloss', add: 0 }, matte: { name: 'Matte', add: 0 }, chrome: { name: 'Chrome', add: 15 }, cateye: { name: 'Cat-eye', add: 12 } };
  var FINGERS = [{ x: 70, s: .86, y: 70 }, { x: 170, s: 1, y: 22 }, { x: 270, s: 1.05, y: 4 }, { x: 370, s: 1, y: 22 }, { x: 466, s: .82, y: 66 }];
  var sel = { shape: 'almond', length: 'medium' };

  L.build = function () { var f = L.state.finish; return { shape: SHAPES[sel.shape].name, length: LENGTHS[sel.length].name, finish: FINISH[f] ? FINISH[f].name : 'Gloss', shade: L.state.shade.name, price: price(), minutes: LENGTHS[sel.length].min + 30 }; };
  function price() { return 55 + LENGTHS[sel.length].add + SHAPES[sel.shape].add + (FINISH[L.state.finish] || FINISH.gloss).add; }

  function nails() {
    var hex = L.state.shade.hex, f = L.state.finish, sh = SHAPES[sel.shape], len = LENGTHS[sel.length], out = '', defs = '';
    defs += '<linearGradient id="chromeG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + L.lighten(hex, .75) + '"/><stop offset=".28" stop-color="' + L.darken(hex, .45) + '"/><stop offset=".5" stop-color="' + L.lighten(hex, .55) + '"/><stop offset=".78" stop-color="' + L.darken(hex, .55) + '"/><stop offset="1" stop-color="' + L.lighten(hex, .6) + '"/></linearGradient>';
    defs += '<linearGradient id="eyeG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
    defs += '<linearGradient id="depthG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient>';
    FINGERS.forEach(function (fg, i) {
      var h = 122 * len.k, tr = 'translate(' + fg.x + ' ' + (fg.y + 150 - 116 * fg.s * len.k + 0) + ') scale(' + fg.s + ' ' + (fg.s * len.k) + ')';
      var fill = f === 'chrome' ? 'url(#chromeG)' : hex;
      out += '<g class="nail" transform="' + tr + '"><clipPath id="nc' + i + '"><path d="' + sh.d + '"/></clipPath>' +
        '<path d="' + sh.d + '" fill="' + fill + '"/>' +
        '<g clip-path="url(#nc' + i + ')"><rect x="0" y="-20" width="60" height="150" fill="url(#depthG)"/>';
      if (f === 'gloss' || f === 'cateye' || f === 'chrome') out += '<ellipse cx="21" cy="46" rx="5.5" ry="22" fill="#fff" opacity="' + (f === 'chrome' ? '.35' : '.5') + '" transform="rotate(8 21 46)"/><ellipse cx="42" cy="86" rx="2.5" ry="9" fill="#fff" opacity=".3"/>';
      if (f === 'cateye') out += '<rect x="-20" y="30" width="100" height="14" fill="url(#eyeG)" transform="rotate(-24 30 60)" opacity=".85"/>';
      if (f === 'matte') out += '<rect x="0" y="-20" width="60" height="150" fill="#fff" opacity=".05"/>';
      out += '</g><path d="M6 100 Q30 125 54 100" fill="none" stroke="#000" stroke-opacity=".08"/></g>';
    });
    return '<svg viewBox="24 -14 492 250" role="img" aria-label="Preview of your nail set: ' + SHAPES[sel.shape].name + ', ' + LENGTHS[sel.length].name + ', ' + (FINISH[L.state.finish] || FINISH.gloss).name + ' in ' + L.state.shade.name + '"><defs>' + defs + '</defs>' + out + '</svg>';
  }

  function render() {
    $('[data-set-preview]').innerHTML = nails();
    var b = L.build();
    $('[data-set-price]').textContent = L.money(b.price);
    $('[data-set-time]').textContent = 'About ' + b.minutes + ' minutes';
    $('[data-set-shade]').textContent = b.shade;
    $$('[data-shape]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.shape === sel.shape); });
    $$('[data-length]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.length === sel.length); });
    $$('[data-bfinish]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.bfinish === L.state.finish); });
    $$('.mini-sw .sw').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.id === L.state.shade.id); });
  }

  L.initBuilder = function () {
    var root = $('[data-builder]'); if (!root) return;
    $('[data-shapes]').innerHTML = Object.keys(SHAPES).map(function (k) {
      return '<button class="shape-btn" type="button" data-shape="' + k + '" aria-pressed="false"><svg viewBox="0 -10 60 130" aria-hidden="true"><path d="' + SHAPES[k].d + '"/></svg>' + SHAPES[k].name + '</button>';
    }).join('');
    $('[data-lengths]').innerHTML = Object.keys(LENGTHS).map(function (k) { return '<button type="button" data-length="' + k + '" aria-pressed="false">' + LENGTHS[k].name + '</button>'; }).join('');
    $('[data-bfinishes]').innerHTML = Object.keys(FINISH).map(function (k) { return '<button type="button" data-bfinish="' + k + '" aria-pressed="false">' + FINISH[k].name + '</button>'; }).join('');
    $('[data-mini]').innerHTML = L.shades.map(function (s) { return '<button class="sw" type="button" style="--c:' + s.hex + '" data-id="' + s.id + '" aria-pressed="false" aria-label="' + s.name + '"></button>'; }).join('');
    root.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.shape) sel.shape = b.dataset.shape;
      else if (b.dataset.length) sel.length = b.dataset.length;
      else if (b.dataset.bfinish) { L.set({ finish: b.dataset.bfinish }); return; }
      else if (b.classList.contains('sw')) { L.set({ shade: L.shades.filter(function (s) { return s.id === b.dataset.id; })[0] }); return; }
      else return;
      render();
    });
    $('[data-add-set]').addEventListener('click', function () {
      L.booking = L.build(); document.dispatchEvent(new CustomEvent('lacq:set'));
      var t = $('#book'); if (L.lenis) L.lenis.scrollTo(t, { offset: -70, duration: 1.5 }); else t.scrollIntoView({ behavior: 'smooth' });
    });
    L.on(render); render();
  };
})();
