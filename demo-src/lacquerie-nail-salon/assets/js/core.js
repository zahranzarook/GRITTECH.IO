/* Lacquerie: shared state. The chosen polish colour lives here; every module subscribes to it. */
(function () {
  var L = window.Lacq = window.Lacq || {};
  L.$ = function (s, r) { return (r || document).querySelector(s); };
  L.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  L.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  L.touch = window.matchMedia('(hover: none)').matches;
  L.lenis = null;
  L.icon = function (n, c) { return '<svg class="icon ' + (c || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; };
  L.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  L.money = function (n) { return '$' + new Intl.NumberFormat(document.documentElement.lang || 'en').format(Math.round(n)); };
  L.img = function (n) { return 'assets/img/' + n + '.webp'; };
  L.rng = function (seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  /* Edit the shades here. 'hex' is the polish; names appear in the dock and booking ticket. */
  L.shades = [
    { id: 'cashmere', name: 'Nude Cashmere', hex: '#D9A99B' }, { id: 'rosette', name: 'Rosette', hex: '#C65B72' },
    { id: 'cola', name: 'Cherry Cola', hex: '#8E1F32' }, { id: 'peach', name: 'Peach Fizz', hex: '#F09A7A' },
    { id: 'butter', name: 'Butter', hex: '#F1D27A' }, { id: 'sage', name: 'Sage Milk', hex: '#9DB59A' },
    { id: 'lilac', name: 'Lilac Haze', hex: '#A99BD4' }, { id: 'cocoa', name: 'Cocoa', hex: '#5A3A2E' },
    { id: 'midnight', name: 'Midnight', hex: '#26304F' }, { id: 'pearl', name: 'Pearl', hex: '#EFE9E1' }
  ];
  L.state = { shade: L.shades[1], finish: 'gloss' };
  var subs = [];
  L.on = function (fn) { subs.push(fn); };
  L.rgb = function (hex) { var h = hex.replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; };
  L.hex = function (c) { return '#' + c.map(function (v) { return ('0' + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join(''); };
  L.lum = function (hex) { var c = L.rgb(hex); return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255; };
  L.mix = function (a, b, t) { return a.map(function (v, i) { return v + (b[i] - v) * t; }); };
  L.lighten = function (hex, t) { return L.hex(L.mix(L.rgb(hex), [255, 255, 255], t)); };
  L.darken = function (hex, t) { return L.hex(L.mix(L.rgb(hex), [20, 12, 10], t)); };

  L.set = function (patch) {
    var prev = L.state, next = {};
    for (var k in prev) next[k] = prev[k];
    for (k in patch) next[k] = patch[k];
    L.state = next;
    var root = document.documentElement, hex = next.shade.hex;
    root.style.setProperty('--polish', hex);
    root.style.setProperty('--on-polish', L.lum(hex) > .58 ? '#2B211C' : '#FFFFFF');
    var meta = L.$('meta[name="theme-color"]'); if (meta) meta.content = L.hex(L.mix(L.rgb('#F6EEDC'), L.rgb(hex), .13));
    subs.forEach(function (fn) { fn(next, prev); });
  };

  /* Eased colour tween used by the hand and the bottle */
  L.tweenColor = function (from, to, ms, fn) {
    if (L.reduced) { fn(to); return { cancel: function () {} }; }
    var t0 = performance.now(), raf, dead = false;
    (function step(now) {
      if (dead) return; var t = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - t, 3);
      fn(L.mix(from, to, e)); if (t < 1) raf = requestAnimationFrame(step);
    })(t0);
    return { cancel: function () { dead = true; cancelAnimationFrame(raf); } };
  };
})();
