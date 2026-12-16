// /about/ founder section: the "From noob to nerd" steps (scripts/founder-section.mjs). Without this script every
// step's text shows; with it, one step at a time, chosen by tap, arrow keys, or a slow walk-through on first view.
const box = document.querySelector('[data-fd-path]');
if (box) {
  const steps = [...box.querySelectorAll('[data-fd-step]')];
  const panels = [...box.querySelectorAll('[data-fd-panel]')];
  const show = i => {
    steps.forEach((s, j) => { s.setAttribute('aria-selected', String(j === i)); s.tabIndex = j === i ? 0 : -1; s.classList.toggle('is-done', j < i); });
    panels.forEach((p, j) => { p.hidden = j !== i; });
  };
  box.classList.add('is-live');
  show(0);
  let touched = false;
  steps.forEach((s, i) => {
    s.addEventListener('click', () => { touched = true; show(i); });
    s.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); touched = true;
      const n = (i + d + steps.length) % steps.length; show(n); steps[n].focus();
    });
  });
  // Walk through the steps once when the path is first seen, unless the visitor prefers less motion.
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      let i = 0;
      const t = setInterval(() => { if (touched || ++i >= steps.length) { clearInterval(t); if (!touched) show(0); return; } show(i); }, 1400);
    }, { threshold: 0.6 });
    io.observe(box);
  }
}
