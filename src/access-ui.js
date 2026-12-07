// Signed-in members see their own prices and status on Market and pricing pages:
// "Owned", "Included" with an active Founder's Pass, active monthly access, Noob to Nerd unlocks, and plan status. Prices shown here are only
// a preview; the payments server works out the real price again at checkout.
import { PRODUCTS, PLANS } from './data.js';
import { payApi } from './pay.js';

const money = n => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
const MEMBER = 'grit-member';
const signedIn = () => { try { return localStorage.getItem(MEMBER) === '1'; } catch { return false; } };
const allowanceOf = cat => (cat === 'themes' ? 'themes' : cat === 'ui' || cat === 'assets' ? 'ui' : '');

export async function applyAccess({ toast, rerender, cart }) {
  if (!signedIn()) return null;
  let a;
  try { a = await payApi('/me/access'); } catch { return null; }
  window.gritAccess = a;
  const unlocked = new Set(a.unlocked || []);
  const noob = a.plans?.['noob-to-nerd'];
  const subs = new Set(a.subs || []);
  const until = id => { const d = a.plans?.[id]?.paidUntil; return d ? new Date(d).toDateString() : ''; };

  for (const p of PRODUCTS) {
    const pr = a.prices?.[p.id];
    const isUnlocked = unlocked.has(p.id);
    const included = pr === 'included', active = !!p.monthly && subs.has(p.id);
    p.owned = pr === 'owned'; p.unlocked = isUnlocked; p.included = included || active;
    p.customerPrice = typeof pr === 'number' ? pr : undefined;
    const priceEls = document.querySelectorAll(`[data-price-of="${p.id}"]`);
    const buys = document.querySelectorAll(`[data-buy="${p.id}"],[data-add="${p.id}"]`);
    const note = document.querySelector(`[data-price-note="${p.id}"]`);
    if (p.owned || isUnlocked || p.included) {
      priceEls.forEach(el => { el.textContent = p.owned ? 'Owned' : included ? 'Included' : active ? 'Active' : 'Unlocked'; el.classList.add('text-industrialLime'); });
      if (note) note.textContent = p.owned ? 'in your account' : included ? `with your Founder's Pass · until ${until('founders-pass')}` : active ? `your access runs until ${until(p.id)}` : 'with Noob to Nerd';
      buys.forEach((b, i) => {
        if (i === 0) b.outerHTML = `<a href="/account/?tab=purchases" class="mt-btn mt-btn--primary">Download in your account →</a>`;
        else b.remove();
      });
    } else if (p.customerPrice != null) {
      priceEls.forEach(el => { el.innerHTML = `${money(p.customerPrice)} <s class="text-industrialSage text-[0.55em] font-mono">${money(p.price)}</s>`; });
      document.querySelectorAll(`[data-buy="${p.id}"]`).forEach(b => { b.textContent = b.textContent.replace(/\$[\d.]+/, money(p.customerPrice)); });
    }
    // Noob to Nerd: unlock with this cycle's allowance.
    const slot = document.querySelector(`[data-access-slot="${p.id}"]`);
    const bucket = allowanceOf(p.cat);
    if (slot && a.allowance && bucket && !p.owned && !isUnlocked && p.price > 0) {
      const left = a.allowance[bucket].limit - a.allowance[bucket].used;
      slot.innerHTML = left > 0
        ? `<button type="button" class="mt-btn w-full sm:w-auto" data-unlock="${p.id}">Unlock with Noob to Nerd · ${left} of ${a.allowance[bucket].limit} left</button>`
        : `<p class="text-sm text-industrialSage">You've used this cycle's ${bucket === 'themes' ? 'theme' : 'UI kit'} unlocks. More on ${new Date(a.allowance.resetsAt).toDateString()}.</p>`;
    }
  }

  if (a.pass) document.querySelectorAll('[data-pass-offer]').forEach(el => { el.remove(); });

  // Pricing page plan buttons: an active plan becomes "Renew".
  for (const pl of PLANS.filter(x => x.kind === 'monthly')) {
    const m = a.plans?.[pl.id];
    const btn = document.querySelector(`[data-plan-card="${pl.id}"] [data-buy]`);
    if (m?.paid && btn) btn.textContent = `Renew · adds 30 days (paid until ${new Date(m.paidUntil).toDateString()})`;
  }
  if (noob?.paid) document.querySelectorAll('[data-noob-status]').forEach(el => { el.textContent = `Noob to Nerd paid until ${new Date(noob.paidUntil).toDateString()}`; });

  // Cart: drop things they own, show their prices.
  if (cart) {
    const items = cart.read();
    const fresh = items.filter(c => a.prices?.[c.id] !== 'owned' && a.prices?.[c.id] !== 'included').map(c => (typeof a.prices?.[c.id] === 'number' ? { ...c, price: a.prices[c.id] } : c));
    if (JSON.stringify(fresh) !== JSON.stringify(items)) { cart.write(fresh); cart.update(); }
  }
  rerender?.();

  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-unlock]');
    if (!b) return;
    b.disabled = true; const label = b.textContent; b.textContent = 'Unlocking…';
    try {
      const r = await payApi('/unlock', { method: 'POST', body: { productId: b.dataset.unlock } });
      toast(r.owned ? 'You already own this.' : 'Unlocked. Download it from your account.');
      b.outerHTML = `<a href="/account/?tab=purchases" class="mt-btn mt-btn--primary">Download in your account →</a>`;
    } catch (err) { toast(err.message); b.disabled = false; b.textContent = label; }
  });
  return a;
}
