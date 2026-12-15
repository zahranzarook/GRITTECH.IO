// Tiny deterministic animation engine for the motion-graphics videos in tools/motion/.
// A video page builds its DOM once and registers scenes; window.__seek(t) draws the exact frame for time t (seconds),
// so render.mjs can step through frames and screenshot each one. Open a page with ?play to preview it live.
window.M = (() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const E = {
    out: k => 1 - Math.pow(1 - k, 3),
    out5: k => 1 - Math.pow(1 - k, 5),
    inOut: k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    in: k => k * k * k,
    back: k => { const c = 1.70158, d = c + 1; return 1 + d * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
    elastic: k => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - .75) * (2 * Math.PI) / 3) + 1),
  };
  // Progress of t through [a, b], eased.
  const p = (t, a, b, ease = E.out) => ease(clamp((t - a) / (b - a)));
  // In at a (taking d), out at z (taking d): 0 → 1 → 0.
  const io = (t, a, z, d = .5, ease = E.out) => Math.min(p(t, a, a + d, ease), 1 - p(t, z - d, z, E.in));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const set = (el, st) => { if (!el) return; for (const k in st) { if (k.startsWith('--')) el.style.setProperty(k, st[k]); else el.style[k] = st[k]; } };
  const scenes = [];
  const scene = (a, z, el, draw) => scenes.push({ a, z, el: typeof el === 'string' ? $(el) : el, draw });
  let duration = 60;
  const seek = t => {
    for (const s of scenes) {
      const on = t >= s.a - .001 && t < s.z;
      if (s.el) s.el.style.display = on ? 'block' : 'none';
      if (on) s.draw(t - s.a, t, s.z - s.a);
    }
    const g = document.querySelector('.glow');
    if (g) g.style.transform = `translate(${700 + Math.sin(t * .23) * 520}px, ${-300 + Math.cos(t * .17) * 260}px)`;
    if (window.onFrame) window.onFrame(t);
  };
  window.__seek = seek;
  window.__duration = () => duration;
  // Live preview: open the page with ?play (and &from=12 to start at 12 s).
  addEventListener('load', () => {
    const q = new URLSearchParams(location.search);
    if (!q.has('play')) { seek(+(q.get('t') || 0)); return; }
    const t0 = performance.now() - (+(q.get('from') || 0)) * 1000;
    const loop = () => { seek(((performance.now() - t0) / 1000) % duration); requestAnimationFrame(loop); };
    loop();
  });
  return { clamp, lerp, E, p, io, $, $$, set, scene, setDuration: d => { duration = d; } };
})();

// Typewriter helper: the first n characters of s, n growing with progress k.
window.typed = (s, k) => s.slice(0, Math.round(s.length * Math.max(0, Math.min(1, k))));
