// UI Library gallery: live previews in sandboxed frames, industry filters, search, and a detail view per element.
import { ELEMENTS as B1 } from './elements/batch1.js';
import { ELEMENTS2 } from './elements/batch2.js';
import { ELEMENTS3 } from './elements/batch3.js';
import { ELEMENTS4 } from './elements/batch4.js';
import { PRODUCTS } from './data.js';
import { AUTOPLAY } from './ui-autoplay.js';
const BUNDLE = PRODUCTS.find(p => p.id === 'grit-ui-bundle');

// Newest batch first so fresh elements lead the library.
const ELEMENTS = [...ELEMENTS4, ...ELEMENTS3, ...B1, ...ELEMENTS2];

const $ = id => document.getElementById(id);
const grid = $('ui-grid');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const libTags = e => (e.libs || []).map(u => `<script src="${u}"><\/script>`).join('\n');
const snippet = e => `<!-- ${e.name} · GRIT UI Library · grittech.io -->${e.libs ? '\n<!-- Uses GSAP + ScrollTrigger and Lenis (free, loaded from jsDelivr) -->' : ''}
<style>
${e.css}
</style>

${e.html}
${e.libs ? '\n' + libTags(e) + '\n' : ''}${e.js ? `\n<script>\n${e.js}\n</script>\n` : ''}`;
// Preview: images load from this site (so previews work on preview links too).
const local = str => str.replaceAll('https://grittech.io/', location.origin + '/');
const FIT = `<script>(function(){var f=document.getElementById('fit');function k(){var w=f.offsetWidth,h=f.offsetHeight,s=Math.min(1,(innerHeight-24)/h,(innerWidth-24)/w);f.style.transform='translate(-50%,-50%) scale('+s+')';}addEventListener('resize',k);k();setTimeout(k,60);setTimeout(k,400);})();<\/script>`;
const doc = e => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{height:100%;margin:0}body{${e.full ? '' : 'display:grid;place-items:center;'}background:${e.stage};overflow:hidden;-webkit-font-smoothing:antialiased}#fit{position:absolute;left:50%;top:50%;width:max-content;transform:translate(-50%,-50%);transform-origin:center}${e.css}</style>${libTags(e)}</head><body>${e.full ? local(e.html) : `<div id="fit">${local(e.html)}</div>`}<script>${e.js}<\/script>${e.full ? '' : FIT}<script>${AUTOPLAY}<\/script></body></html>`;

const industries = [...new Set(ELEMENTS.map(e => e.industry))];
let industry = new URLSearchParams(location.search).get('industry') || 'All', q = '';
const FREE = 'Free to copy';

$('ui-count').textContent = `${ELEMENTS.length} elements`;
$('ui-filters').innerHTML = ['All', FREE, ...industries].map(i => {
  const n = i === 'All' ? ELEMENTS.length : i === FREE ? ELEMENTS.filter(e => e.free).length : ELEMENTS.filter(e => e.industry === i).length;
  return `<button type="button" class="mt-pill ui-chip" data-ind="${i}" aria-pressed="${i === industry}">${i} <em>${n}</em></button>`;
}).join('');

const io = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  const f = en.target; io.unobserve(f);
  f.addEventListener('load', () => onScreen.observe(f), { once: true });
  f.srcdoc = doc(ELEMENTS.find(e => e.id === f.dataset.el));
}), { rootMargin: '300px' });
// Autoplay demos: only cards that are mostly on screen play; the detail view pauses the grid.
let order = 0;
const post = (f, m) => f.contentWindow?.postMessage(m, '*');
const onScreen = new IntersectionObserver(entries => entries.forEach(en => {
  if (en.isIntersecting && !(modal && !modal.classList.contains('hidden'))) post(en.target, { gx: 'play', delay: (order++ % 4) * 700 + Math.random() * 400 });
  else post(en.target, { gx: 'pause' });
}), { threshold: 0.6 });
const gridFrames = state => grid.querySelectorAll('iframe').forEach(f => post(f, state === 'pause' ? { gx: 'pause' } : { gx: 'play', delay: Math.random() * 1200 }));

// Thin card: live preview (playable) + name + one button. Clicking the card or the button opens the detail.
function render() {
  const list = ELEMENTS.filter(e => (industry === 'All' || (industry === FREE ? e.free : e.industry === industry)) && [e.name, e.desc, e.industry, ...e.tags].join(' ').toLowerCase().includes(q));
  grid.innerHTML = list.length ? list.map(e => `
    <article class="mt-plate mt-lift p-1.5 flex flex-col gap-2 ui-card" id="${e.id}">
      <div class="ui-stage" style="background:${e.stage}">
        <iframe data-el="${e.id}" title="${e.name} live preview" sandbox="allow-scripts" loading="lazy"></iframe>
        <span class="mt-badge ${e.free ? '' : 'mt-badge--lock'}">${e.free ? 'Free' : '◆ In UI Bundle'}</span>
      </div>
      <div class="px-1.5 pb-1 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <h3 class="font-display font-bold text-[14px] leading-snug text-softWhite"><button type="button" class="mt-tile__link" data-open="${e.id}">${e.name}</button></h3>
          <span class="font-mono text-[10px] uppercase tracking-wider text-industrialSage">${e.industry}</span>
        </div>
        <button type="button" class="mt-btn mt-btn--primary mt-btn--sm shrink-0" data-open="${e.id}">${e.free ? 'Download' : 'UI Bundle · $' + BUNDLE.price}</button>
      </div>
    </article>`).join('')
    : `<div class="col-span-full mt-well p-10 text-center font-mono text-sm text-industrialSage">Nothing matches that yet.</div>`;
  grid.querySelectorAll('iframe').forEach(f => io.observe(f));
}

// ---- Detail: big live preview, description, and the way to get it ----
const modal = $('ui-modal');
function openDetail(id) {
  const e = ELEMENTS.find(x => x.id === id);
  if (!e || !modal) return;
  $('ui-d-stage').style.background = e.stage;
  $('ui-d-stage').innerHTML = `<iframe title="${e.name} live preview" sandbox="allow-scripts"></iframe><span class="mt-badge ${e.free ? '' : 'mt-badge--lock'}">${e.free ? 'Free' : '◆ In the UI Bundle'}</span>`;
  const big = $('ui-d-stage').querySelector('iframe');
  big.addEventListener('load', () => post(big, { gx: 'play', delay: 600 }), { once: true });
  big.srcdoc = doc(e);
  gridFrames('pause');
  $('ui-d-meta').innerHTML = `<span class="mt-tag">${e.industry}</span><span class="ui-kind">${e.libs ? 'GSAP + Lenis' : e.js ? 'Interactive' : 'CSS only'}</span>`;
  $('ui-d-name').textContent = e.name;
  $('ui-d-desc').textContent = e.desc;
  $('ui-d-tags').innerHTML = e.tags.map(t => `<span class="font-mono text-[10px] uppercase tracking-wider text-industrialSage">#${t.replace(/\s+/g, '')}</span>`).join(' ');
  $('ui-d-buy').innerHTML = e.free ? `
    <div class="flex items-baseline justify-between"><span class="font-display font-bold text-2xl text-industrialLime">Free</span><span class="mt-label">HTML · CSS · JS</span></div>
    <div class="flex flex-col sm:flex-row gap-2">
      <button type="button" class="mt-btn mt-btn--primary flex-1" data-download="${e.id}">Download .html</button>
      <button type="button" class="mt-btn flex-1" data-copy="${e.id}">Copy code</button>
    </div>
    <details class="mt-faq"><summary class="mt-label">View the code</summary><pre class="ui-code !mx-0 mt-3"><code>${esc(snippet(e))}</code></pre></details>` : `
    <div class="space-y-1">
      <span class="mt-label block">Part of the GRIT UI Bundle</span>
      <p class="font-display font-bold text-xl text-softWhite">All ${ELEMENTS.length} elements for $${BUNDLE.price} per 30 days</p>
      <p class="text-xs text-softWhite/65">This element comes with the UI Bundle: every element on this page, every new one we add while your access is active, every platform and a commercial licence. Renew every 30 days to keep getting new additions.</p>
    </div>
    <div class="flex flex-col sm:flex-row gap-2">
      <button type="button" class="mt-btn mt-btn--primary flex-1" data-buy="grit-ui-bundle">Unlock the UI Bundle · $${BUNDLE.price}</button>
      <a href="/market/ui-elements/grit-ui-bundle/" class="mt-btn flex-1">What's in the UI Bundle</a>
    </div>`;
  modal.classList.remove('hidden');
  history.replaceState(null, '', `#${e.id}`);
}
function closeDetail() { $('ui-d-stage').innerHTML = ''; grid.querySelectorAll('iframe').forEach(f => { if (f.srcdoc) { onScreen.unobserve(f); onScreen.observe(f); } }); if (location.hash) history.replaceState(null, '', location.pathname + location.search); }
// page.js hides the modal (backdrop, close button, Escape); clear the preview whenever that happens.
if (modal) new MutationObserver(() => { if (modal.classList.contains('hidden')) closeDetail(); }).observe(modal, { attributes: true, attributeFilter: ['class'] });

function toast(msg) {
  const box = $('toast-box'); if (!box) return;
  $('toast-message').textContent = msg; box.classList.remove('hidden');
  clearTimeout(toast.t); toast.t = setTimeout(() => box.classList.add('hidden'), 2400);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select();
    const ok = document.execCommand('copy'); t.remove(); return ok;
  }
}

document.addEventListener('click', async e => {
  const chip = e.target.closest('[data-ind]');
  if (chip) {
    industry = chip.dataset.ind;
    document.querySelectorAll('[data-ind]').forEach(c => c.setAttribute('aria-pressed', c === chip));
    history.replaceState(null, '', industry === 'All' ? location.pathname : `?industry=${encodeURIComponent(industry)}`);
    render(); return;
  }
  const o = e.target.closest('[data-open]');
  if (o) { openDetail(o.dataset.open); return; }
  const d = e.target.closest('[data-download]');
  if (d) {
    const el = ELEMENTS.find(x => x.id === d.dataset.download);
    const url = URL.createObjectURL(new Blob([`<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${el.name}</title></head>\n<body>\n${snippet(el)}\n</body>\n</html>\n`], { type: 'text/html' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `${el.id}.html` });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`${el.name} downloaded.`); return;
  }
  const c = e.target.closest('[data-copy]');
  if (c) {
    const el = ELEMENTS.find(x => x.id === c.dataset.copy);
    if (await copy(snippet(el))) { c.textContent = 'Copied ✓'; toast(`${el.name} copied. Paste it into any HTML page.`); setTimeout(() => (c.textContent = 'Copy code'), 1800); }
  }
});
$('ui-search').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); render(); });
render();
// Deep link: /market/ui-elements/#element-id opens that element.
if (location.hash && ELEMENTS.some(x => x.id === location.hash.slice(1))) openDetail(location.hash.slice(1));
