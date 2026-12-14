// /free-tools/ directory: instant search and category filter. Every tool is already a real link in the HTML
// (for Google); this only hides the cards that don't match.
const search = document.getElementById('ft-search');
const filters = [...document.querySelectorAll('[data-ft-filter]')];
const cards = [...document.querySelectorAll('[data-ft-card]')];
const sections = [...document.querySelectorAll('[data-ft-section]')];
const empty = document.getElementById('ft-empty');
let cat = '';

function apply() {
  const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let shown = 0;
  for (const c of cards) {
    const hit = (!cat || c.dataset.cat === cat) && words.every(w => c.dataset.q.includes(w));
    c.hidden = !hit;
    if (hit) shown++;
  }
  for (const s of sections) s.hidden = !s.querySelector('[data-ft-card]:not([hidden])');
  empty.classList.toggle('hidden', shown > 0);
}

filters.forEach(b => b.addEventListener('click', () => {
  cat = b.dataset.ftFilter;
  filters.forEach(x => x.setAttribute('aria-selected', String(x === b)));
  apply();
}));
search.addEventListener('input', apply);

// ?q= and ?cat= in the URL pre-fill the search (handy for links and site search).
const params = new URLSearchParams(location.search);
if (params.get('q')) search.value = params.get('q');
if (params.get('cat')) filters.find(b => b.dataset.ftFilter === params.get('cat'))?.click();
apply();
