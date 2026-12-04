// Autoplay for UI Library previews: a ghost cursor that demonstrates each element on its own —
// moves, hovers, presses, drags sliders, types into fields and scrolls scroll-driven pieces.
// Injected only into the preview frames (never into the downloaded code).
// The parent page sends 'gx:play' / 'gx:pause' (only cards on screen play). The demo stops the moment
// a visitor moves their own pointer, touches or scrolls inside the frame, and resumes after they leave.
export const AUTOPLAY = String.raw`(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var want = false, run = 0, idleT = 0, lastUser = 0;
  var wait = function (ms, id) { return new Promise(function (ok, no) { setTimeout(function () { id === run ? ok() : no('stop'); }, ms); }); };
  var captured = false, P = Element.prototype, sc0 = P.setPointerCapture, rc0 = P.releasePointerCapture;
  P.setPointerCapture = function (id) { if (id === 7) { captured = true; return; } return sc0.apply(this, arguments); };
  P.releasePointerCapture = function (id) { if (id === 7) return; return rc0.apply(this, arguments); };
  P.hasPointerCapture = (function (h) { return function (id) { return id === 7 ? captured : h.apply(this, arguments); }; })(P.hasPointerCapture);
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  // ---- make CSS :hover / :active / :focus-visible reachable from script
  function mirror(rules) {
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (r.cssRules && !r.selectorText) { mirror(r.cssRules); continue; }
      if (!r.selectorText || !/:(hover|active|focus-visible|focus)/.test(r.selectorText)) continue;
      try {
        r.selectorText = r.selectorText.split(',').map(function (s) {
          return s.replace(/:hover/g, ':is(:hover,.gx-h)').replace(/:active/g, ':is(:active,.gx-a)').replace(/:focus-visible/g, ':is(:focus-visible,.gx-f)');
        }).join(',');
      } catch (e) { /* keep original */ }
    }
  }
  function prep() { for (var i = 0; i < document.styleSheets.length; i++) { try { mirror(document.styleSheets[i].cssRules); } catch (e) {} } }

  // ---- the cursor
  var cur = document.createElement('div');
  cur.setAttribute('aria-hidden', 'true');
  cur.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:22px;height:22px;opacity:0;transition:opacity .35s;will-change:transform;filter:drop-shadow(0 3px 6px rgba(0,0,0,.35))';
  cur.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 2.5 19.5 12l-6.6 1.7L9.6 20z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg><i style="position:absolute;left:-9px;top:-9px;width:22px;height:22px;border-radius:50%;border:2px solid rgba(255,255,255,.85);opacity:0;transform:scale(.4)"></i>';
  var ring = cur.querySelector('i');
  var x = innerWidth * .82, y = innerHeight * .86, over = null;
  function place() { cur.style.transform = 'translate(' + (x - 4) + 'px,' + (y - 3) + 'px)'; }

  function fire(el, type, extra) {
    if (!el) return;
    var o = Object.assign({ bubbles: !/enter|leave/.test(type), cancelable: true, clientX: x, clientY: y, view: window, pointerId: 7, pointerType: 'mouse', isPrimary: true, button: 0, buttons: /down|move/.test(type) && pressing ? 1 : 0 }, extra || {});
    var E = /^pointer/.test(type) && window.PointerEvent ? PointerEvent : MouseEvent;
    el.dispatchEvent(new E(type, o));
  }
  var pressing = false;
  function hoverAt() {
    var el = document.elementFromPoint(x, y);
    if (el === cur || (el && cur.contains(el))) el = null;
    if (el !== over) {
      if (over) { fire(over, 'pointerout'); fire(over, 'mouseout'); fire(over, 'pointerleave'); fire(over, 'mouseleave'); }
      document.querySelectorAll('.gx-h').forEach(function (n) { if (!el || !n.contains(el)) n.classList.remove('gx-h'); });
      for (var n = el; n && n.nodeType === 1; n = n.parentElement) n.classList.add('gx-h');
      if (el) { fire(el, 'pointerover'); fire(el, 'mouseover'); fire(el, 'pointerenter'); fire(el, 'mouseenter'); }
      over = el;
    }
    if (el) { fire(el, 'pointermove'); fire(el, 'mousemove'); }
  }
  function glide(tx, ty, ms, id) {
    var sx = x, sy = y, t0 = performance.now();
    return new Promise(function (ok, no) {
      (function step(now) {
        if (id !== run) return no('stop');
        var p = Math.min(1, (now - t0) / ms), k = ease(p);
        x = sx + (tx - sx) * k; y = sy + (ty - sy) * k + Math.sin(p * Math.PI) * -18;
        place(); hoverAt();
        p < 1 ? requestAnimationFrame(step) : ok();
      })(t0);
    });
  }
  function center(el) { var r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
  function visible(el) { var r = el.getBoundingClientRect(), s = getComputedStyle(el); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && s.visibility !== 'hidden' && s.pointerEvents !== 'none' && +s.opacity > .05; }

  async function press(el, id) {
    pressing = true; captured = false; el.classList.add('gx-a');
    ring.animate([{ opacity: .9, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(1.6)' }], { duration: 520, easing: 'ease-out' });
    fire(el, 'pointerdown'); fire(el, 'mousedown');
    var hold = /hold|press and/i.test(el.textContent + ' ' + (el.getAttribute('aria-label') || '')) || el.hasAttribute('data-demo-hold');
    if (hold) await wait(2200, id);
    else if (captured) {                       // the element wants a drag (tear, swipe, slide-to-confirm…)
      var r = el.getBoundingClientRect(), wide = r.width >= r.height, sx = x, sy = y;
      for (var i = 1; i <= 26; i++) { var k = ease(i / 26); x = sx + (wide ? Math.min(220, r.width * .9) * k : 0); y = sy + (wide ? 0 : Math.min(160, r.height * .9) * k); place(); fire(el, 'pointermove'); fire(el, 'mousemove'); await wait(22, id); }
    } else await wait(120, id);
    pressing = false; el.classList.remove('gx-a');
    fire(el, 'pointerup'); fire(el, 'mouseup');
    if (captured || hold) return;
    if (el.matches('input[type=checkbox],input[type=radio]') || !el.closest('label')) el.click(); else el.closest('label').click();
  }
  async function drag(r, id) {
    var b = r.getBoundingClientRect(), min = +r.min || 0, max = +r.max || 100, step = +r.step || 1, v0 = +r.value;
    var at = function (v) { return b.left + 8 + (b.width - 16) * (v - min) / (max - min); };
    var path = [max, min + (max - min) * .25, v0];
    await glide(at(v0), b.top + b.height / 2, 600, id);
    pressing = true; fire(r, 'pointerdown');
    for (var k = 0; k < path.length; k++) {
      var from = +r.value, to = path[k], n = 18;
      for (var i = 1; i <= n; i++) {
        var v = Math.round((from + (to - from) * ease(i / n)) / step) * step;
        x = at(from + (to - from) * ease(i / n)); place();
        if (+r.value !== v) { r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }
        await wait(28, id);
      }
      r.dispatchEvent(new Event('change', { bubbles: true }));
      await wait(380, id);
    }
    pressing = false; fire(r, 'pointerup');
  }
  async function type(inp, id) {
    var s = inp.type === 'email' ? 'hello@grittech.io' : inp.type === 'number' || inp.type === 'tel' ? '0501234567' : inp.type === 'search' ? 'Dubai Marina' : (inp.placeholder && inp.placeholder.length < 26 ? inp.placeholder.replace(/^e\.?g\.?\s*/i, '') : 'Hello GRIT');
    inp.classList.add('gx-f'); inp.dispatchEvent(new FocusEvent('focus')); inp.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    var old = inp.value; inp.value = '';
    for (var i = 0; i < s.length; i++) { inp.value += s[i]; inp.dispatchEvent(new Event('input', { bubbles: true })); await wait(45 + Math.random() * 40, id); }
    await wait(900, id);
    inp.value = old; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.classList.remove('gx-f'); inp.dispatchEvent(new FocusEvent('blur')); inp.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  }
  // scroll-driven pieces: drive their Lenis instance (or the scroll box) down and back up
  function scroller() {
    if (window.lenis && window.lenis.scrollTo) return { lenis: window.lenis, el: window.lenis.options && window.lenis.options.wrapper };
    var all = [document.scrollingElement].concat([].slice.call(document.querySelectorAll('body *')));
    for (var i = 0; i < all.length; i++) { var e = all[i]; if (!e) continue; var s = e === document.scrollingElement ? null : getComputedStyle(e);
      if (e.scrollHeight - e.clientHeight > 40 && (!s || /auto|scroll/.test(s.overflowY))) return { el: e }; }
    return null;
  }
  async function scrollDemo(sc, id) {
    var el = sc.el && sc.el.nodeType === 1 ? sc.el : document.scrollingElement;
    var c = el === document.scrollingElement ? [innerWidth / 2, innerHeight * .6] : center(el);
    await glide(c[0], c[1], 700, id);
    var max = el.scrollHeight - el.clientHeight;
    if (sc.lenis) { sc.lenis.scrollTo(max, { duration: 6.5, easing: function (t) { return t; } }); await wait(7600, id); sc.lenis.scrollTo(0, { duration: 1.6 }); await wait(2200, id); }
    else { var t0 = performance.now(); while (performance.now() - t0 < 6500) { el.scrollTop = max * (performance.now() - t0) / 6500; await wait(16, id); } await wait(900, id); el.scrollTo({ top: 0, behavior: 'smooth' }); await wait(1500, id); }
  }
  function targets() {
    var sel = 'button,[role=button],[role=switch],[role=tab],[role=radio],[role=checkbox],[role=option],input,select,textarea,label,summary,a[href^="#"],[tabindex]:not([tabindex="-1"]),[data-demo]';
    var list = [].slice.call(document.querySelectorAll(sel)).filter(function (el) { return !cur.contains(el) && visible(el) && !el.disabled; });
    return list.filter(function (el) { return !list.some(function (o) { return o !== el && o.contains(el) && o.tagName === 'LABEL'; }); }); // label wins over its own input
  }
  async function sweep(id) {
    var main = document.querySelector('#fit > *') || document.body.firstElementChild || document.body, r = main.getBoundingClientRect();
    var pts = [[.2, .3], [.8, .25], [.7, .75], [.25, .7], [.5, .45]];
    for (var i = 0; i < pts.length; i++) await glide(r.left + r.width * pts[i][0], r.top + r.height * pts[i][1], 750, id);
  }
  var turn = 0;
  async function once(id) {
    var sc = scroller();
    if (sc) await scrollDemo(sc, id);
    var t = targets();
    if (!t.length) {
      if (sc) return;
      var self = document.getAnimations && document.getAnimations().some(function (a) { return a.playState === 'running' && a.effect && a.effect.getTiming().iterations === Infinity; });
      if (self) { cur.style.opacity = '0'; await wait(4000, id); return; }
      cur.style.opacity = '1'; await sweep(id); return;
    }
    cur.style.opacity = '1';
    var picks = [], n = Math.min(t.length, 3);
    for (var i = 0; i < n; i++) picks.push(t[(turn + i) % t.length]);
    turn += n;
    for (var j = 0; j < picks.length; j++) {
      var el = picks[j]; if (!visible(el)) continue;
      if (el.matches('input[type=range]')) { await drag(el, id); continue; }
      var c = center(el);
      await glide(c[0] + (Math.random() - .5) * 6, c[1] + (Math.random() - .5) * 4, 650 + Math.random() * 250, id);
      await wait(260, id);
      if (el.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]),textarea')) await type(el, id);
      else await press(el, id);
      await wait(1100 + Math.random() * 500, id);
    }
  }
  async function loop(id) {
    try {
      cur.style.opacity = '1';
      while (id === run) { await once(id); await wait(1200, id); }
    } catch (e) { /* stopped */ }
  }
  function start(delay) {
    if (want && run && cur.style.opacity === '1') return;
    want = true; var id = ++run;
    setTimeout(function () { if (id === run && want && Date.now() - lastUser > 3000) loop(id); }, delay || 0);
  }
  function stop() {
    run++; cur.style.opacity = '0'; pressing = false;
    if (over) { fire(over, 'pointerleave'); fire(over, 'mouseleave'); over = null; }
    document.querySelectorAll('.gx-h,.gx-a,.gx-f').forEach(function (n) { n.classList.remove('gx-h', 'gx-a', 'gx-f'); });
  }
  // a real visitor takes over; resume a few seconds after they stop
  ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(function (t) {
    addEventListener(t, function (e) {
      if (!e.isTrusted) return;
      lastUser = Date.now();
      if (run && cur.style.opacity === '1') { var w = want; stop(); want = w; }
      clearTimeout(idleT);
      idleT = setTimeout(function () { if (want) start(0); }, 4000);
    }, { capture: true, passive: true });
  });
  // never let the demo navigate the frame away
  addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (!e.isTrusted && a && !/^#/.test(a.getAttribute('href'))) e.preventDefault(); }, true);
  addEventListener('message', function (e) {
    if (e.data && e.data.gx === 'play') start(e.data.delay); else if (e.data && e.data.gx === 'pause') { want = false; stop(); }
  });
  addEventListener('load', function () { prep(); document.body.appendChild(cur); place(); });
})();`;
