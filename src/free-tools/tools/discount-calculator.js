// Discount Calculator: sale price and savings from a price and % off (with an optional extra % off), or the original
// price from a sale price. Updates as you type.
import { mount, store, $, $$ } from '../ui.js';

// "1,250.50", "1.250,50", "12,5" and "$ 99" all read as numbers. Anything else is NaN.
function num(s) {
  let t = String(s ?? '').replace(/[^\d.,-]/g, '');
  if (!/\d/.test(t)) return NaN;
  const lc = t.lastIndexOf(','), ld = t.lastIndexOf('.');
  if (lc > -1 && ld > -1) t = lc > ld ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (lc > -1) t = /^-?\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}
// Never shows NaN, Infinity or "-0": an em dash stands in for "no answer".
const fmt = (n, max = 2, min = 0) => (Number.isFinite(n)
  ? (Math.abs(n) < 0.5 * 10 ** -max ? 0 : n).toLocaleString(undefined, { minimumFractionDigits: min, maximumFractionDigits: max }).replace(/^-/, '−')
  : '—');
const pct = n => (Number.isFinite(n) ? `${fmt(n)}%` : '—');

let cur = String(store.get('currency', '') || '').slice(0, 5);
const money = n => {
  if (!Number.isFinite(n)) return '—';
  const sym = cur.trim(), gap = sym && /\p{L}$/u.test(sym) ? ' ' : '';
  return `${n < 0 && Math.abs(n) >= 0.005 ? '−' : ''}${sym}${gap}${fmt(Math.abs(n), 2, 2)}`;
};

const saved = store.get('calc-discount', {});
let mode = saved.mode === 'original' ? 'original' : 'sale';

const tile = (key, label, accent = false) => `
  <div class="mt-well p-4 min-w-0">
    <p class="mt-label">${label}</p>
    <p class="ft-out mt-1 ${accent ? 'text-2xl sm:text-3xl text-industrialLime' : 'text-xl sm:text-2xl text-softWhite'} break-words" data-o="${key}">—</p>
  </div>`;

const root = mount(`
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="mt-seg" role="tablist" aria-label="What do you want to find?" data-mode>
        <button type="button" role="tab" data-v="sale" aria-selected="${mode === 'sale'}">Sale price</button>
        <button type="button" role="tab" data-v="original" aria-selected="${mode === 'original'}">Original price</button>
      </div>
      <label class="ft-field w-40"><span>Currency symbol</span><input class="mt-input" type="text" maxlength="5" autocomplete="off" placeholder="Optional" data-cur /></label>
    </div>
    <div class="grid gap-4 sm:grid-cols-3">
      <label class="ft-field"><span data-price-label>Original price</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="200" data-price /></label>
      <label class="ft-field"><span>Discount (% off)</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="20" data-off /></label>
      <label class="ft-field"><span>Extra % off (optional)</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" placeholder="e.g. 10" data-extra /></label>
    </div>
    <p class="text-sm text-industrialLime" data-msg aria-live="polite"></p>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-live="polite">
      ${tile('final', 'Sale price', true)}${tile('save', 'You save')}${tile('orig', 'Original price')}${tile('total', 'Total discount')}
    </div>
    <div class="mt-well p-4">
      <p class="mt-label mb-2">Working</p>
      <ul class="space-y-1 font-mono text-xs sm:text-[13px] text-softWhite/70 ft-out" data-work></ul>
    </div>
  </div>`);

const curIn = $('[data-cur]', root);
curIn.value = cur;

function calc() {
  $('[data-price-label]', root).textContent = mode === 'sale' ? 'Original price' : 'Sale price (what you paid)';
  const price = num($('[data-price]', root).value), a = num($('[data-off]', root).value);
  const extraRaw = $('[data-extra]', root).value.trim(), b = extraRaw ? num(extraRaw) : 0;
  let msg = '';
  if (!Number.isFinite(price)) msg = mode === 'sale' ? 'Type the original price.' : 'Type the sale price.';
  else if (price < 0) msg = 'The price cannot be negative.';
  else if (!Number.isFinite(a)) msg = 'Type the discount in percent.';
  else if (a < 0 || a > 100) msg = 'The discount must be between 0% and 100%.';
  else if (!Number.isFinite(b)) msg = 'Type the extra discount in percent, or leave it empty.';
  else if (b < 0 || b > 100) msg = 'The extra discount must be between 0% and 100%.';

  let orig = NaN, final = NaN;
  const lines = [];
  const keep = (1 - a / 100) * (1 - b / 100); // the share of the price you still pay
  if (!msg) {
    if (mode === 'sale') { orig = price; final = price * keep; }
    else if (keep === 0) msg = 'At 100% off the sale price is 0, so the original price cannot be worked out.';
    else { final = price; orig = price / keep; }
  }
  const ok = !msg;
  const save = ok ? orig - final : NaN, total = ok ? (1 - keep) * 100 : NaN;
  if (ok) {
    if (mode === 'sale') {
      const mid = orig * (1 - a / 100);
      lines.push(`After ${pct(a)} off: ${fmt(orig)} × (1 − ${fmt(a / 100, 4)}) = ${fmt(mid)}`);
      if (b) lines.push(`After extra ${pct(b)} off: ${fmt(mid)} × (1 − ${fmt(b / 100, 4)}) = ${fmt(final)}`);
    } else {
      lines.push(`Original = ${fmt(final)} ÷ ${b ? `((1 − ${fmt(a / 100, 4)}) × (1 − ${fmt(b / 100, 4)}))` : `(1 − ${fmt(a / 100, 4)})`} = ${fmt(orig)}`);
    }
    lines.push(`You save ${fmt(orig)} − ${fmt(final)} = ${fmt(save)}`);
    if (b) lines.push(`${pct(a)} then ${pct(b)} off is ${pct(total)} off in total, not ${pct(a + b)}.`);
  }
  $('[data-msg]', root).textContent = msg;
  const out = { final: money(ok ? final : NaN), save: money(save), orig: money(ok ? orig : NaN), total: pct(total) };
  for (const [k, v] of Object.entries(out)) $(`[data-o="${k}"]`, root).textContent = v;
  $('[data-work]', root).innerHTML = lines.length ? lines.map(l => `<li>${l}</li>`).join('') : '<li>—</li>';
}

$('[data-mode]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b || b.dataset.v === mode) return;
  mode = b.dataset.v;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  // Keep an example that makes sense: 200 at 20% off sells for 160.
  const pIn = $('[data-price]', root);
  if (pIn.value.trim() === (mode === 'original' ? '200' : '160')) pIn.value = mode === 'original' ? '160' : '200';
  store.set('calc-discount', { mode });
  calc();
});
curIn.addEventListener('input', () => { cur = curIn.value.slice(0, 5); store.set('currency', cur.trim()); calc(); });
root.addEventListener('input', e => { if (e.target !== curIn) calc(); });

calc();
