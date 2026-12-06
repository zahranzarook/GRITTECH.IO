/* Lacquerie: the hand. Six photographed poses, recoloured live, driven by scroll.
   Each pose = base photo (nude nails) + a canvas overlay that paints the chosen polish
   using a shading map (see hand-data.js), so highlights and shadows stay real. */
(function () {
  var L = window.Lacq, $ = L.$, $$ = L.$$;
  var IDS = ['01', '02', '03', '04', '05', '06'], poses = {}, current = [198, 91, 114], tween = null, active = -1;

  function loadMap(id) {
    var d = window.LacqHands && window.LacqHands[id]; if (!d) return Promise.resolve(null);
    return new Promise(function (res) {
      var im = new Image();
      im.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = d.w; c.height = d.h;
          var x = c.getContext('2d'); x.drawImage(im, 0, 0);
          var px = x.getImageData(0, 0, d.w, d.h).data, idx = [];
          for (var i = 0; i < px.length; i += 4) if (px[i + 2] > 6) idx.push(i);
          res({ w: d.w, h: d.h, px: px, idx: Int32Array.from(idx) });
        } catch (e) { res(null); }
      };
      im.onerror = function () { res(null); };
      im.src = d.nail;
    });
  }

  function paint(p, rgb, finish) {
    if (!p.map) return;
    var m = p.map, out = p.out, px = m.px, idx = m.idx, t0 = rgb[0] / 255, t1 = rgb[1] / 255, t2 = rgb[2] / 255;
    for (var n = 0; n < idx.length; n++) {
      var i = idx[n], s = px[i] / 255, sp = px[i + 1] / 255, a = px[i + 2], r, g, b, sh = .3 + .7 * s;
      if (finish === 'matte') {
        var k = .12; sh = .38 + .62 * s;
        r = t0 * sh * (1 - sp * k) + sp * k; g = t1 * sh * (1 - sp * k) + sp * k; b = t2 * sh * (1 - sp * k) + sp * k;
      } else if (finish === 'chrome') {
        var v = Math.max(0, Math.min(1, (s - .32) * 2.4)), hi = .72;
        r = (t0 * .18) * (1 - v) + (t0 * (1 - hi) + hi) * v; g = (t1 * .18) * (1 - v) + (t1 * (1 - hi) + hi) * v; b = (t2 * .18) * (1 - v) + (t2 * (1 - hi) + hi) * v;
        r += sp * .5; g += sp * .5; b += sp * .5;
      } else {
        r = t0 * sh * (1 - sp) + sp * .93; g = t1 * sh * (1 - sp) + sp * .93; b = t2 * sh * (1 - sp) + sp * .93;
      }
      out.data[i] = r * 255; out.data[i + 1] = g * 255; out.data[i + 2] = b * 255; out.data[i + 3] = Math.min(255, a * 1.55);
    }
    p.ctx.putImageData(out, 0, 0);
  }
  function paintAll(rgb, finish) { IDS.forEach(function (id) { if (poses[id]) paint(poses[id], rgb, finish); }); }

  function setPose(i) {
    if (i === active) return; active = i;
    IDS.forEach(function (id, n) {
      var el = poses[id].el; el.classList.toggle('is-active', n === i); el.classList.toggle('is-past', n < i);
    });
    $$('.chap').forEach(function (c, n) { c.classList.toggle('is-active', n === i); c.setAttribute('aria-hidden', n !== i); });
    $$('.pager button').forEach(function (b, n) { b.setAttribute('aria-current', n === i); });
    var hint = $('.scroll-hint'); if (hint) hint.classList.toggle('is-gone', i > 0);
  }

  function buildDock() {
    var dock = $('[data-dock]'); if (!dock) return;
    var sw = $('.swatches', dock), nameEl = $('[data-shade-name]', dock);
    sw.innerHTML = L.shades.map(function (s) {
      return '<button class="sw" type="button" style="--c:' + s.hex + '" data-id="' + s.id + '" aria-pressed="' + (s.id === L.state.shade.id) + '" aria-label="' + s.name + '"></button>';
    }).join('');
    sw.addEventListener('click', function (e) {
      var b = e.target.closest('.sw'); if (!b) return;
      L.set({ shade: L.shades.filter(function (s) { return s.id === b.dataset.id; })[0] });
    });
    $$('[data-finish]', dock).forEach(function (b) { b.addEventListener('click', function () { L.set({ finish: b.dataset.finish }); }); });
    function sync() {
      $$('.sw', dock).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.id === L.state.shade.id); });
      $$('[data-finish]', dock).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.finish === L.state.finish); });
      nameEl.innerHTML = '<b>' + L.state.shade.name + '</b>' + L.state.finish.charAt(0).toUpperCase() + L.state.finish.slice(1) + ' finish';
    }
    L.on(sync); sync();
  }

  function initScroll() {
    var story = $('.story'); if (!story) return;
    var n = IDS.length, ticking = false;
    function update() {
      ticking = false;
      var r = story.getBoundingClientRect(), total = story.offsetHeight - window.innerHeight;
      var p = Math.max(0, Math.min(.9999, -r.top / total)); setPose(Math.floor(p * n));
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update); update();
    $$('.pager button').forEach(function (b, i) {
      b.addEventListener('click', function () {
        var top = story.getBoundingClientRect().top + window.scrollY, total = story.offsetHeight - window.innerHeight, y = top + (i + .5) / n * total;
        if (L.lenis) L.lenis.scrollTo(y, { duration: 1.6 }); else window.scrollTo({ top: y, behavior: L.reduced ? 'auto' : 'smooth' });
      });
    });
    /* Pointer parallax: the hand leans toward the cursor */
    var wrap = $('.hand-wrap'); if (!wrap || L.touch || L.reduced) return;
    var raf = null;
    window.addEventListener('pointermove', function (e) {
      if (raf) return; raf = requestAnimationFrame(function () {
        raf = null; var r = wrap.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        var x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth, y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        wrap.classList.add('is-moving'); wrap.style.setProperty('--ry', (x * 14) + 'deg'); wrap.style.setProperty('--rx', (-y * 10) + 'deg');
      });
    });
    window.addEventListener('pointerleave', function () { wrap.classList.remove('is-moving'); wrap.style.setProperty('--ry', '0deg'); wrap.style.setProperty('--rx', '0deg'); });
  }

  L.initHand = function () {
    var stage = $('[data-poses]'); if (!stage) return;
    IDS.forEach(function (id) {
      var el = document.createElement('div'); el.className = 'pose'; el.dataset.pose = id; el.setAttribute('aria-hidden', 'true');
      var img = new Image(); img.src = 'assets/img/hand-' + id + '.webp'; img.alt = ''; img.decoding = 'async';
      var cv = document.createElement('canvas'); var d = window.LacqHands && window.LacqHands[id]; if (d) { cv.width = d.w; cv.height = d.h; }
      el.appendChild(img); el.appendChild(cv); stage.appendChild(el);
      poses[id] = { el: el, canvas: cv, ctx: cv.getContext('2d'), out: d ? cv.getContext('2d').createImageData(d.w, d.h) : null, map: null };
    });
    initScroll(); buildDock(); setPose(0);
    Promise.all(IDS.map(function (id) { return loadMap(id).then(function (m) { poses[id].map = m; }); })).then(function () {
      current = L.rgb(L.state.shade.hex); paintAll(current, L.state.finish);
    });
    L.on(function (next, prev) {
      var to = L.rgb(next.shade.hex);
      if (tween) tween.cancel();
      tween = L.tweenColor(current, to, 700, function (c) { current = c; paintAll(c, next.finish); });
    });
  };
})();
