/* Haven Estates: shared helpers. Everything hangs off window.Haven. */
(function () {
  var H = window.Haven = window.Haven || {};
  H.data = window.HavenData;
  H.$ = function (s, r) { return (r || document).querySelector(s); };
  H.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  H.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  H.touch = window.matchMedia('(hover: none)').matches;
  H.lenis = null;
  H.lang = document.documentElement.lang || 'en';

  H.icon = function (name, cls) {
    return '<svg class="icon ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  };
  H.money = function (n) { return '$' + new Intl.NumberFormat(H.lang).format(Math.round(n)); };
  H.short = function (n) {
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (n >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + n;
  };
  H.num = function (n) { return new Intl.NumberFormat(H.lang).format(n); };
  H.modeLabel = { buy: 'For sale', rent: 'To rent', offplan: 'Off-plan' };
  H.area = function (id) { return H.data.areas.filter(function (a) { return a.id === id; })[0]; };
  H.listing = function (id) { return H.data.listings.filter(function (l) { return l.id === +id; })[0]; };
  H.img = function (name) { return 'assets/img/' + name + '.webp'; };
  H.params = function () { return new URLSearchParams(window.location.search); };
  H.rng = function (seed) { /* small deterministic PRNG so demo data stays stable */
    var a = seed >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  };
  H.lock = function (on) {
    if (H.lenis) { on ? H.lenis.stop() : H.lenis.start(); }
    document.documentElement.style.overflow = on ? 'hidden' : '';
  };
  H.scrollTo = function (el, offset) {
    if (H.lenis) H.lenis.scrollTo(el, { offset: offset || -90, duration: 1.4 });
    else el.scrollIntoView({ behavior: H.reduced ? 'auto' : 'smooth', block: 'start' });
  };
  H.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  H.setRange = function (input) { /* paints the filled part of a range track */
    var min = +input.min || 0, max = +input.max || 100;
    input.style.setProperty('--p', ((input.value - min) / (max - min) * 100) + '%');
  };
  H.tween = function (from, to, ms, fn) { /* eased number tween, no libraries needed */
    if (H.reduced) { fn(to); return { cancel: function () {} }; }
    var start = performance.now(), raf, dead = false;
    (function step(now) {
      if (dead) return;
      var t = Math.min(1, (now - start) / ms), e = 1 - Math.pow(1 - t, 4);
      fn(from + (to - from) * e);
      if (t < 1) raf = requestAnimationFrame(step);
    })(start);
    return { cancel: function () { dead = true; cancelAnimationFrame(raf); } };
  };
})();
