// Grit Studio sales page: filter the 45 app tiles by group and search them. Cart, prices and
// "coming soon" states are handled by src/page.js.
const grid = document.getElementById('gs-grid');
if (grid) {
  const tiles = [...grid.querySelectorAll('[data-gs-app]')];
  const search = document.getElementById('gs-search');
  const count = document.getElementById('gs-count');
  const empty = document.getElementById('gs-empty');
  const tabs = [...document.querySelectorAll('[data-gs-filter]')];
  let group = new URLSearchParams(location.search).get('group') || 'all';

  const render = () => {
    const q = (search?.value || '').toLowerCase().trim();
    let n = 0;
    for (const t of tiles) {
      const show = (group === 'all' || t.dataset.gsGroup === group) && (!q || t.dataset.gsText.includes(q));
      t.classList.toggle('is-hidden', !show);
      if (show) n++;
    }
    tabs.forEach(b => b.setAttribute('aria-selected', String(b.dataset.gsFilter === group)));
    if (count) count.textContent = `${n} ${n === 1 ? 'app' : 'apps'}${group !== 'all' || q ? ` of ${tiles.length}` : ''}`;
    empty?.classList.toggle('hidden', n > 0);
  };
  const pick = g => {
    group = g;
    const u = new URL(location.href);
    if (g === 'all') u.searchParams.delete('group'); else u.searchParams.set('group', g);
    history.replaceState(null, '', u.pathname + u.search + u.hash);
    render();
  };

  tabs.forEach(b => b.addEventListener('click', () => pick(b.dataset.gsFilter)));
  document.querySelectorAll('[data-gs-jump]').forEach(a => a.addEventListener('click', () => pick(a.dataset.gsJump)));
  search?.addEventListener('input', render);
  render();
}
