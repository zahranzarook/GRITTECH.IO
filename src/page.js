// Shared behaviour for the service, market and tool pages: nav, cart, product grid and details.
import './stale-reload.js';
import { PRODUCTS, STORE, PLANS, buildForMeUrl } from './data.js';
import { applyAccess } from './access-ui.js';
import './slides.js';
import { startCheckout, PAY_API } from './pay.js';
import { trackEvent } from './track.js';
import { openEnquiry } from './enquiry-flow.js';

const $ = id => document.getElementById(id);
const icon = (id, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;
const catOf = key => STORE.find(c => c.cat === key);

// ---- Nav -----------------------------------------------------------------
window.toggleMobileMenu = () => $('mobile-menu').classList.toggle('hidden');
window.openProjectModal = (key = '') => openEnquiry(key ? { start: key } : {});  // guided enquiry flow, right here

// ---- Toast ---------------------------------------------------------------
let toastTimer;
function toast(msg) {
  $('toast-message').textContent = msg;
  $('toast-box').classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast-box').classList.add('hidden'), 4200);
}

// ---- Cart (shared with the homepage via localStorage; checkout runs in src/pay.js) ----
const CART_KEY = 'grit-cart';
const readCart = () => { try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch { return []; } };
const PASS_ID = 'founders-pass';
// Paid Market products the Founder's Pass includes.
const inPass = id => { const x = PRODUCTS.find(q => q.id === id); return !!x && x.price > 0 && x.pass !== false && !x.passOff; };
const writeCart = items => { try { localStorage.setItem(CART_KEY, JSON.stringify(items)); } catch { /* storage unavailable */ } };

function updateCartUI() {
  const cart = readCart();
  const count = $('cart-count');
  count.textContent = cart.length;
  count.classList.toggle('hidden', cart.length === 0);
  $('cart-items-list').innerHTML = cart.length === 0
    ? `<p class="font-mono text-xs text-industrialSage py-8 text-center">Your cart is empty.</p>`
    : cart.map(p => `
      <div class="mt-well p-3.5 flex items-center justify-between gap-3">
        <div>
          <span class="font-mono text-[10px] text-industrialLime block">${p.categoryLabel}</span>
          <span class="font-display font-semibold text-sm text-softWhite">${p.title}</span>
        </div>
        <div class="flex items-center gap-3">
          <span class="font-mono text-sm text-softWhite font-bold">$${p.price}</span>
          <button type="button" data-remove="${p.id}" class="text-industrialSage hover:text-softWhite" aria-label="Remove ${p.title}">${icon('i-close', 'ico')}</button>
        </div>
      </div>`).join('');
  // One-time products and no pass yet: a quiet pointer to the Founder's Pass.
  const pass = PLANS.find(x => x.id === PASS_ID);
  if (pass && !cart.some(x => x.id === PASS_ID) && cart.some(x => inPass(x.id))) $('cart-items-list').insertAdjacentHTML('beforeend', `
      <div class="mt-well p-3.5 space-y-2 border border-industrialLime/30">
        <p class="text-xs text-softWhite/75">Need more than one? The Founder's Pass includes ${cart.filter(x => inPass(x.id)).length > 1 ? 'all of these' : 'this'}, plus every theme, UI element, icon pack, AI skill and workflow in GRIT Market.</p>
        <button type="button" data-buy-pass class="mt-btn mt-btn--sm"><s class="text-industrialSage">$${pass.worth}</s>&nbsp;$${pass.price} per 30 days · switch to the pass</button>
      </div>`);
  const total = cart.reduce((s, p) => s + p.price, 0);
  $('cart-total').textContent = `$${Number.isInteger(total) ? total : total.toFixed(2)}`;
}

window.toggleCartDrawer = () => $('cart-drawer').classList.toggle('hidden');
window.removeFromCart = id => { writeCart(readCart().filter(p => p.id !== id)); updateCartUI(); };
window.checkoutCart = btn => startCheckout(toast, btn);

function addToCart(id, quiet = false) {
  const p = PRODUCTS.find(x => x.id === id) || PLANS.find(x => x.id === id);
  if (!p) return;
  if (p.hidden || p.soon) { toast(`${p.title} is not available right now.`); return; }
  if (p.comingSoon) { toast(`${p.title} is coming soon. Tap Notify me and we'll email you the day it's ready.`); return; }
  let cart = readCart();
  if (cart.some(x => x.id === id)) { if (!quiet) toast(`${p.title} is already in your cart.`); return; }
  // The Founder's Pass covers every paid Market product: it replaces them in the cart, and they aren't added next to it.
  if (inPass(id) && cart.some(x => x.id === PASS_ID)) { if (!quiet) toast(`${p.title} is already included in your Founder's Pass.`); return; }
  if (id === PASS_ID) {
    const covered = cart.filter(x => inPass(x.id));
    if (covered.length) {
      cart = cart.filter(x => !inPass(x.id));
      if (!quiet) { quiet = true; toast(`Founder's Pass added. It includes ${covered.length > 1 ? `the ${covered.length} products` : covered[0].title} you had in your cart, so we took ${covered.length > 1 ? 'them' : 'it'} out.`); }
    }
  }
  const label = p.kind === 'monthly' || p.monthly ? `${p.id === 'founders-pass' ? 'Founder\'s Pass' : p.monthly ? 'Monthly access' : 'Plan'} · 30 days` : catOf(p.cat)?.name || (p.cat === 'studio' ? 'Grit Studio' : '');
  cart.push({ id: p.id, title: p.title, price: p.customerPrice ?? p.price, categoryLabel: label });
  writeCart(cart);
  updateCartUI();
  trackEvent('funnel', 'add_to_cart'); trackEvent('carts', p.id);
  if (!quiet) toast(`Added ${p.title} to your cart.`);
}
window.addToCart = addToCart;
document.addEventListener('click', e => { if (e.target.closest('[data-buy-pass]')) addToCart(PASS_ID); });

// Early-access forms on the GRIT Tools pages: saved to the email list and emailed to hello@grittech.io (src/track.js).
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-waitlist]');
  if (!f) return;
  e.preventDefault();
  const way = f.querySelector('[data-way-pick][aria-selected="true"]')?.dataset.wayPick;
  const email = f.querySelector('input[type=email]')?.value;
  const btn = f.querySelector('[type=submit]'); if (btn) btn.disabled = true;
  (window.saveLead ? window.saveLead({ kind: 'waitlist', email, topic: f.dataset.waitlist + (way ? ` (${way})` : '') }) : Promise.reject())
    .then(() => { f.reset(); toast(`You're on the ${f.dataset.waitlist} list${way ? ` (${way.toLowerCase()})` : ''}. We'll email you first.`); })
    .catch(() => toast('Could not sign you up. Please try again.'))
    .finally(() => { if (btn) btn.disabled = false; });
});

// ---- Market grid ----------------------------------------------------------
const grid = $('product-grid');
const priceLabel = p => (p.price === 0 ? 'Free' : `$${p.price}`);
const productUrl = p => (p.cat === 'studio' ? `/products/grit-studio/${p.id === 'grit-studio-complete' ? '' : p.id + '/'}` : `/market/${catOf(p.cat)?.slug}/${p.id}/`);
const badgeOf = p => p.badge || (p.price === 0 ? 'Free' : '');

// Filters live in the URL hash (#tag=WebGL&format=HTML&price=free) so tag links on product pages land pre-filtered.
// The hash, not ?query, keeps filtered views from being crawled as separate pages; old ?tag= links still work.
const params = new URLSearchParams(location.hash.slice(1) || location.search);
// A #tag= link to the page you are on changes only the hash: reload so the filter applies.
if (grid) addEventListener('hashchange', () => { if (location.hash.includes('=')) location.reload(); });
const picked = { tag: new Set(params.getAll('tag')), format: new Set(params.getAll('format')), price: new Set(params.getAll('price')) };
const inCat = () => PRODUCTS.filter(p => p.cat === grid.dataset.cat && !p.hidden);

function counts(list, key) {
  const m = new Map();
  list.forEach(p => (p[key] || []).forEach(v => m.set(v, (m.get(v) || 0) + 1)));
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
function checkbox(group, value, n) {
  return `<label class="mt-check"><input type="checkbox" data-filter="${group}" value="${value}" ${picked[group].has(value) ? 'checked' : ''} /><span>${value}</span><em>${n}</em></label>`;
}
function renderFilters() {
  const box = $('store-filters');
  if (!box) return;
  const list = inCat();
  const free = list.filter(p => p.price === 0).length;
  const group = (title, body) => body ? `<div class="space-y-1.5"><span class="mt-label block mb-2">${title}</span>${body}</div>` : '';
  box.innerHTML = [
    group('Tags', counts(list, 'tags').map(([v, n]) => checkbox('tag', v, n)).join('')),
    group('Formats', counts(list, 'formats').map(([v, n]) => checkbox('format', v, n)).join('')),
    group('Price', (free ? checkbox('price', 'Free', free) : '') + (list.length - free ? checkbox('price', 'Paid', list.length - free) : '')),
  ].join('');
}
function syncUrl() {
  const q = new URLSearchParams();
  for (const [k, set] of Object.entries(picked)) set.forEach(v => q.append(k, v));
  const s = $('store-search')?.value.trim();
  if (s) q.set('q', s);
  history.replaceState(null, '', location.pathname + (q.toString() ? '#' + q : ''));
}

// Thin, clickable tile: the whole card opens the product page (description, preview, pay button).
function card(p) {
  const cat = catOf(p.cat);
  const img = p.media?.[0];
  const badge = badgeOf(p);
  return `
    <article class="mt-tile mt-plate mt-lift p-1.5 flex flex-col gap-2.5">
      <div class="mt-media" ${img ? '' : 'data-media=""'}>
        ${p.video ? `<video data-live src="${p.video}" poster="${img}" muted loop playsinline preload="none" aria-label="${p.title} preview"></video>` : img ? `<img src="${img}" alt="${p.title} preview" loading="lazy" decoding="async" />` : `${icon(cat.icon, 'ico')}<span class="mt-media__label">Preview soon</span>`}
        ${badge ? `<span class="mt-badge">${badge}</span>` : ''}
      </div>
      <div class="px-2 space-y-1.5 flex-1">
        <div class="flex items-start justify-between gap-4">
          <h3 class="font-display font-bold text-base leading-snug text-softWhite"><a href="${productUrl(p)}" class="mt-tile__link">${p.title}</a></h3>
          <span class="mt-tile__price ${p.price === 0 || p.owned || p.unlocked ? '!text-industrialLime' : ''}">${p.owned ? 'Owned' : p.unlocked ? 'Unlocked' : p.customerPrice != null ? `$${p.customerPrice} <s class="text-industrialSage font-normal">$${p.price}</s>` : `${priceLabel(p)}${p.wasPrice ? ` <s class="text-industrialSage font-normal">$${p.wasPrice}</s>` : ''}`}</span>
        </div>
        <p class="text-[13px] text-softWhite/70">${p.summary}</p>
        <p class="font-mono text-[10px] uppercase tracking-wider text-industrialSage">${(p.formats || []).join(' · ')}</p>
      </div>
      <div class="px-2 pb-2 flex items-center justify-between gap-3">
        ${p.demo ? `<a href="${p.demo}" target="_blank" rel="noopener" class="relative z-[3] font-mono text-[10.5px] uppercase tracking-wider text-industrialSage hover:text-softWhite">Live demo ↗</a>` : '<span></span>'}
        <span class="flex flex-wrap items-center justify-end gap-2">
          ${buildForMeUrl(p) ? `<a href="${buildForMeUrl(p)}" class="relative z-[3] mt-btn mt-btn--sm">Build this for me</a>` : ''}
          <a href="${productUrl(p)}" class="mt-btn mt-btn--primary mt-btn--sm">${p.price === 0 ? `${icon('i-down', 'ico !w-3 !h-3')}Download` : 'Get this →'}</a>
        </span>
      </div>
    </article>`;
}

function renderProducts() {
  if (!grid) return;
  const q = ($('store-search')?.value || '').toLowerCase().trim();
  const sort = $('store-sort')?.value || 'featured';
  const has = (set, vals) => !set.size || [...set].some(v => vals.includes(v));
  let list = inCat().filter(p =>
    [p.title, p.summary, ...(p.tags || []), ...(p.formats || [])].join(' ').toLowerCase().includes(q)
    && has(picked.tag, p.tags || []) && has(picked.format, p.formats || [])
    && has(picked.price, [p.price === 0 ? 'Free' : 'Paid']));
  const by = {
    popular: (a, b) => (b.pop || 0) - (a.pop || 0),
    newest: (a, b) => (b.added || '').localeCompare(a.added || ''),
    az: (a, b) => a.title.localeCompare(b.title),
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
  }[sort];
  if (by) list = [...list].sort(by);
  const active = picked.tag.size + picked.format.size + picked.price.size;
  $('product-count').textContent = `${list.length} ${list.length === 1 ? 'product' : 'products'}${active ? ` · ${active} filter${active > 1 ? 's' : ''}` : ''}`;
  $('store-clear')?.classList.toggle('hidden', !active && !q);
  grid.innerHTML = list.length ? list.map(card).join('')
    : `<div class="col-span-full mt-well p-10 text-center font-mono text-sm text-industrialSage">Nothing matches those filters yet.</div>`;
}

// ---- Events --------------------------------------------------------------
document.addEventListener('click', e => {
  const n = e.target.closest('[data-notify]');
  if (n) {
    n.outerHTML = `<form data-waitlist="${n.dataset.notify}" class="flex gap-2"><label class="sr-only" for="nf-${n.dataset.notify.length}">Email</label><input id="nf-${n.dataset.notify.length}" type="email" required autocomplete="email" placeholder="you@email.com" class="mt-input flex-1 min-w-0" /><button type="submit" class="mt-btn mt-btn--primary shrink-0">Notify me</button></form>`;
    return;
  }
  const t = e.target.closest('[data-add],[data-buy],[data-remove],[data-close-modal],[data-way-pick],[data-way]');
  if (t?.dataset.add) addToCart(t.dataset.add);
  else if (t?.dataset.buy) { addToCart(t.dataset.buy, true); document.querySelectorAll('.mt-modal').forEach(m => m.classList.add('hidden')); $('cart-drawer').classList.remove('hidden'); }
  else if (t?.dataset.wayPick) t.parentElement.querySelectorAll('[data-way-pick]').forEach(b => b.setAttribute('aria-selected', b === t ? 'true' : 'false'));
  else if (t?.dataset.way) document.querySelector(`[data-way-pick="${t.dataset.way}"]`)?.click();
  else if (t?.dataset.remove) window.removeFromCart(t.dataset.remove);
  else if (t?.hasAttribute('data-close-modal')) t.closest('.mt-modal')?.classList.add('hidden');
  else if (e.target.classList?.contains('mt-modal')) e.target.classList.add('hidden');
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  document.querySelectorAll('.mt-modal').forEach(m => m.classList.add('hidden'));
  $('cart-drawer').classList.add('hidden');
});
document.addEventListener('change', e => {
  const f = e.target.dataset?.filter;
  if (!f) return;
  picked[f][e.target.checked ? 'add' : 'delete'](e.target.value);
  syncUrl(); renderProducts();
});
$('store-clear')?.addEventListener('click', e => {
  e.preventDefault();
  Object.values(picked).forEach(set => set.clear());
  if ($('store-search')) $('store-search').value = '';
  syncUrl(); renderFilters(); renderProducts();
});
if ($('store-search') && params.get('q')) $('store-search').value = params.get('q');
let searchTimer;
$('store-search')?.addEventListener('input', () => {
  syncUrl(); renderProducts();
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {               // popular searches in the admin (counted once the typing stops)
    const term = $('store-search').value.trim().toLowerCase();
    if (term.length >= 2) { trackEvent('searches', term); if (grid && !grid.querySelector('article')) trackEvent('nohits', term); }
  }, 1500);
});
$('store-sort')?.addEventListener('change', renderProducts);

// ---- Live preview videos: play only while on screen (never with reduced motion) ----
const stillMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const liveIO = new IntersectionObserver(es => es.forEach(e => {
  const v = e.target;
  if (e.isIntersecting && !stillMotion) { if (v.preload === 'none') v.preload = 'auto'; v.play().catch(() => {}); } else v.pause();
}), { threshold: 0.25 });
const watchVideos = () => document.querySelectorAll('video[data-live]:not([data-watched])').forEach(v => { v.dataset.watched = '1'; liveIO.observe(v); });
new MutationObserver(watchVideos).observe(document.body, { childList: true, subtree: true });
watchVideos();

// ---- Prices, sales and hidden products set in the admin (Firestore catalog/{id}, public read) ----
const money = n => (n === 0 ? 'Free' : `$${n}`);
async function applyCatalog() {
  // The Admin overrides come from the payments server's cached copy (one Firestore read an hour, not one per visitor).
  let docs = [];
  try {
    const r = await fetch(`${PAY_API}/catalog`);
    docs = (await r.json()).map(({ id, ...f }) => ({ id, f }));
  } catch { return; }
  const num = v => typeof v === 'number' ? v : undefined;
  let changed = false;
  const files = new Set(), live = new Set();
  for (const d of docs) {
    const { id, f } = d;
    if (f.files?.length) files.add(id);
    if (f.live) live.add(id);
  }
  // Products not built yet (placeholder) can't be bought until their files are uploaded; Grit Studio's all-apps
  // bundle waits for every app (or is switched on in Admin). Same rule as the payments server.
  const studioApps = PRODUCTS.filter(x => x.cat === 'studio' && x.id !== 'grit-studio-complete');
  for (const p of PRODUCTS.filter(x => x.placeholder)) {
    p.comingSoon = p.id === 'grit-studio-complete' ? !live.has(p.id) && !studioApps.every(x => files.has(x.id)) : !files.has(p.id);
  }
  for (const d of docs) {
    const p = PRODUCTS.find(x => x.id === d.id); if (!p) continue;
    const { f } = d;
    const base = num(f.price) ?? p.price, sale = num(f.salePrice);
    const price = sale ?? base;
    if (price !== p.price || f.hidden) changed = true;
    Object.assign(p, { price, wasPrice: sale != null && sale < base ? base : undefined, hidden: !!f.hidden, passOff: f.pass === false });
    document.querySelectorAll(`[data-price-of="${p.id}"]`).forEach(el => {
      el.textContent = money(price);
      if (p.wasPrice) el.insertAdjacentHTML('beforeend', ` <s class="text-industrialSage text-[0.55em] font-mono">$${p.wasPrice}</s>`);
    });
    document.querySelectorAll(`[data-buy="${p.id}"]`).forEach(b => { b.textContent = b.textContent.replace(/\$[\d.]+/, money(price)); });
    if (p.hidden) document.querySelectorAll(`[data-buy="${p.id}"],[data-add="${p.id}"]`).forEach(b => { b.disabled = true; b.textContent = 'Not available right now'; });
  }
  const cart = readCart(), fresh = cart.filter(c => !PRODUCTS.find(x => x.id === c.id)?.hidden).map(c => ({ ...c, price: PRODUCTS.find(x => x.id === c.id)?.price ?? c.price }));
  if (JSON.stringify(fresh) !== JSON.stringify(cart)) { writeCart(fresh); updateCartUI(); }
  if (changed && grid) renderProducts();
  updatePassCount();
}
// Founder's Pass: how many products a pass bought now would include (same rule as the payments server:
// paid, not hidden in Admin, "Pass" ticked). Coming-soon products count too.
function updatePassCount() {
  const n = PRODUCTS.filter(p => p.price > 0 && !p.hidden && !p.passOff && p.pass !== false).length;
  document.querySelectorAll('[data-pass-count]').forEach(el => { el.textContent = n; });
}
// Grit Studio apps whose installers aren't uploaded yet: the buy buttons become "Notify me" (not for apps they already own).
function markComingSoon() {
  for (const p of PRODUCTS.filter(x => x.comingSoon && x.cat === 'studio' && !x.owned && !x.included)) {
    document.querySelectorAll(`[data-buy="${p.id}"],[data-add="${p.id}"]`).forEach(b => {
      // Next to its Buy button, Add to cart is not needed: one Notify me is enough.
      if (b.dataset.add && b.parentElement?.querySelector(`[data-buy="${p.id}"],[data-notify]`)) { b.remove(); return; }
      b.removeAttribute('data-buy'); b.removeAttribute('data-add');
      b.dataset.notify = `Grit Studio: ${p.title}`;
      b.textContent = b.classList.contains('mt-btn--sm') ? 'Notify me' : `${p.id === 'grit-studio-complete' ? 'Launching soon' : 'Coming soon'} · Notify me`;
    });
    document.querySelectorAll(`[data-soon-of="${p.id}"]`).forEach(el => el.classList.remove('hidden'));
  }
  const cart = readCart(), fresh = cart.filter(c => !PRODUCTS.find(x => x.id === c.id)?.comingSoon);
  if (fresh.length !== cart.length) { writeCart(fresh); updateCartUI(); }
  document.dispatchEvent(new CustomEvent('grit:catalog'));
}
applyCatalog()
  .then(() => applyAccess({ toast, rerender: () => grid && renderProducts(), cart: { read: readCart, write: writeCart, update: updateCartUI } }))
  .finally(markComingSoon);
// Renewal emails link to /pricing/?renew=<plan>: put the plan in the cart and open it.
const renew = new URLSearchParams(location.search).get('renew');
if (renew && [...PLANS, ...PRODUCTS.filter(x => x.monthly)].some(x => x.id === renew)) { addToCart(renew, true); $('cart-drawer')?.classList.remove('hidden'); }

updateCartUI();
if (grid) {
  renderFilters(); renderProducts();
  // Phones: start with the filter panel folded so products come first (open if a filter is already set).
  const panel = $('store-filters')?.closest('details');
  if (panel && matchMedia('(max-width: 1023px)').matches && !location.search) panel.open = false;
}
