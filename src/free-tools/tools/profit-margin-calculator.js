// Profit Margin Calculator: profit, margin, markup and price from cost + price, or cost + target margin. Updates as you type.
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

const saved = store.get('calc-profit', {});
let mode = saved.mode === 'margin' ? 'margin' : 'price';

const tile = (key, label, accent = false) => `
  <div class="mt-well p-4 min-w-0">
    <p class="mt-label">${label}</p>
    <p class="ft-out mt-1 text-xl sm:text-2xl ${accent ? 'text-industrialLime' : 'text-softWhite'} break-words" data-o="${key}">—</p>
  </div>`;

const root = mount(`
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div class="mt-seg" role="tablist" aria-label="What do you know?" data-mode>
        <button type="button" role="tab" data-v="price" aria-selected="${mode === 'price'}">Cost and price</button>
        <button type="button" role="tab" data-v="margin" aria-selected="${mode === 'margin'}">Cost and target margin</button>
      </div>
      <label class="ft-field w-40"><span>Currency symbol</span><input class="mt-input" type="text" maxlength="5" autocomplete="off" placeholder="Optional, e.g. AED" value="" data-cur /></label>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <label class="ft-field"><span>Cost</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="60" data-cost /></label>
      <div data-only="price"><label class="ft-field"><span>Selling price</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="100" data-price /></label></div>
      <div data-only="margin"><label class="ft-field"><span>Target margin (%)</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="40" data-margin /></label></div>
    </div>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-live="polite">
      ${tile('profit', 'Profit')}${tile('margin', 'Margin', true)}${tile('markup', 'Markup')}${tile('price', 'Selling price')}
    </div>
    <div class="mt-well p-4">
      <p class="mt-label mb-2">Working</p>
      <ul class="space-y-1 font-mono text-xs sm:text-[13px] text-softWhite/70 ft-out" data-work></ul>
      <p class="text-sm text-industrialLime mt-2" data-msg></p>
    </div>
  </div>`);

const curIn = $('[data-cur]', root);
curIn.value = cur;

function calc() {
  $$('[data-only]', root).forEach(el => { el.hidden = el.dataset.only !== mode; });
  const c = num($('[data-cost]', root).value);
  let p = NaN, m = NaN, msg = '';
  const lines = [];
  if (!Number.isFinite(c)) msg = 'Type the cost.';
  else if (c < 0) msg = 'The cost cannot be negative.';

  if (mode === 'price') {
    p = num($('[data-price]', root).value);
    if (!msg && !Number.isFinite(p)) msg = 'Type the selling price.';
    else if (!msg && p < 0) { msg = 'The price cannot be negative.'; p = NaN; }
  } else {
    m = num($('[data-margin]', root).value);
    if (!msg && !Number.isFinite(m)) msg = 'Type the margin you want, in percent.';
    else if (!msg && m >= 100) msg = 'A margin must be below 100%. At 100% the price would have no limit.';
    else if (!msg) {
      p = c / (1 - m / 100);
      lines.push(`Price = ${fmt(c)} ÷ (1 − ${fmt(m / 100, 4)}) = ${fmt(p)}`);
    }
  }
  const ok = !msg && Number.isFinite(c) && Number.isFinite(p);
  const profit = ok ? p - c : NaN;
  const margin = ok && p !== 0 ? profit / p * 100 : NaN;
  const markup = ok && c !== 0 ? profit / c * 100 : NaN;
  if (ok) {
    lines.push(`Profit = ${fmt(p)} − ${fmt(c)} = ${fmt(profit)}`);
    lines.push(p !== 0 ? `Margin = ${fmt(profit)} ÷ ${fmt(p)} × 100 = ${pct(margin)}` : 'Margin: no answer, the price is 0.');
    lines.push(c !== 0 ? `Markup = ${fmt(profit)} ÷ ${fmt(c)} × 100 = ${pct(markup)}` : 'Markup: no answer, the cost is 0.');
    if (profit < 0) msg = 'The price is below the cost, so this sale makes a loss.';
  }

  const out = { profit: money(profit), margin: pct(margin), markup: pct(markup), price: money(ok ? p : NaN) };
  for (const [k, v] of Object.entries(out)) $(`[data-o="${k}"]`, root).textContent = v;
  $('[data-o="profit"]', root).classList.toggle('text-red-300', ok && profit < 0);
  $('[data-o="profit"]', root).classList.toggle('text-softWhite', !(ok && profit < 0));
  $('[data-work]', root).innerHTML = lines.length ? lines.map(l => `<li>${l}</li>`).join('') : '<li>—</li>';
  $('[data-msg]', root).textContent = msg;
}

$('[data-mode]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  mode = b.dataset.v;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  store.set('calc-profit', { mode });
  calc();
});
curIn.addEventListener('input', () => { cur = curIn.value.slice(0, 5); store.set('currency', cur.trim()); calc(); });
root.addEventListener('input', e => { if (e.target !== curIn) calc(); });

calc();
