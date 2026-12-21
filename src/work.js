// Case study filters ("Built at GRIT" on the homepage and /work/): the buttons in [data-work-filters]
// show only the cards whose data-type matches (cards are built by scripts/case-studies.mjs).
for (const bar of document.querySelectorAll('[data-work-filters]')) {
  const grid = bar.closest('section').querySelector('[data-work-grid]') || document.querySelector('[data-work-grid]');
  bar.addEventListener('click', e => {
    const b = e.target.closest('[data-work]');
    if (!b || !grid) return;
    bar.querySelectorAll('[data-work]').forEach(x => x.setAttribute('aria-selected', String(x === b)));
    grid.querySelectorAll('[data-type]').forEach(card => { card.hidden = b.dataset.work !== 'all' && card.dataset.type !== b.dataset.work; });
  });
}
