// Homepage before/after showcase (#services): drag the line to compare the phone photo with the AI shoot,
// and switch between products. Same look as the sliders on /services/ads-video/ (.ad-ba in main.css).
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const onceInView = (el, fn, threshold = 0.6) => {
  if (!el || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { threshold });
  io.observe(el);
};

// Sweep once from side to side, so the visitor sees the slider moves, then rest in the middle.
const sweep = (ba, range, set) => {
  if (calm || ba.dataset.touched) return;
  const t0 = performance.now();
  const step = t => {
    if (ba.dataset.touched) return;
    const k = Math.min(1, (t - t0) / 2200);
    const v = 50 + Math.sin(k * Math.PI * 2) * 30 * (1 - k * .3);
    set(v.toFixed(1)); range.value = Math.round(v);
    if (k < 1) requestAnimationFrame(step); else { set(50); range.value = 50; }
  };
  setTimeout(() => requestAnimationFrame(step), 400);
};

$$('[data-ba]').forEach(ba => {
  const range = ba.querySelector('[data-ba-range]');
  const set = v => ba.style.setProperty('--pos', v + '%');
  range.addEventListener('input', () => { set(range.value); ba.dataset.touched = '1'; });
  ba._sweep = () => sweep(ba, range, set);
  if (!ba.hidden) onceInView(ba, ba._sweep);
});

// Product buttons: show one slider at a time.
$$('[data-ba-tabs]').forEach(group => {
  const tabs = $$('[data-ba-tab]', group);
  tabs.forEach(tab => tab.addEventListener('click', () => {
    tabs.forEach(t => t.setAttribute('aria-pressed', String(t === tab)));
    $$('[data-ba-panel]').forEach(p => {
      const on = p.dataset.baPanel === tab.dataset.baTab;
      p.hidden = !on;
      if (on) p._sweep?.();
    });
  }));
});
