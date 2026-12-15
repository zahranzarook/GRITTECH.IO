// Tip & Bill Split Calculator: tip, total and each person's share, with optional rounding up. Updates as you type.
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

let cur = String(store.get('currency', '') || '').slice(0, 5);
const money = n => {
  if (!Number.isFinite(n)) return '—';
  const sym = cur.trim(), gap = sym && /\p{L}$/u.test(sym) ? ' ' : '';
  return `${n < 0 && Math.abs(n) >= 0.005 ? '−' : ''}${sym}${gap}${fmt(Math.abs(n), 2, 2)}`;
};

const PRESETS = [0, 10, 12, 15, 18, 20, 25];
const saved = store.get('calc-tip', {});
let round = ['none', 'person', 'total'].includes(saved.round) ? saved.round : 'none';

const tile = (key, label, accent = false) => `
  <div class="mt-well p-4 min-w-0">
    <p class="mt-label">${label}</p>
    <p class="ft-out mt-1 ${accent ? 'text-2xl sm:text-3xl text-industrialLime' : 'text-xl sm:text-2xl text-softWhite'} break-words" data-o="${key}">—</p>
  </div>`;

const root = mount(`
  <div class="space-y-5">
    <div class="grid gap-4 sm:grid-cols-[1.2fr_1fr_0.8fr_0.8fr] items-end">
      <label class="ft-field"><span>Bill amount</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="100" data-bill /></label>
      <label class="ft-field"><span>Tip (%)</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="${Number.isFinite(saved.tip) ? saved.tip : 15}" data-tip /></label>
      <label class="ft-field"><span>People</span><input class="mt-input" type="text" inputmode="numeric" autocomplete="off" value="4" data-people /></label>
      <label class="ft-field"><span>Currency symbol</span><input class="mt-input" type="text" maxlength="5" autocomplete="off" placeholder="Optional" data-cur /></label>
    </div>
    <div class="flex flex-wrap items-end gap-4">
      <div class="ft-field">
        <span id="ft-tip-p">Quick tip</span>
        <div class="mt-seg" role="tablist" aria-labelledby="ft-tip-p" data-presets>
          ${PRESETS.map(p => `<button type="button" role="tab" data-v="${p}" aria-selected="false">${p}%</button>`).join('')}
        </div>
      </div>
      <div class="ft-field">
        <span id="ft-tip-r">Round up</span>
        <div class="mt-seg" role="tablist" aria-labelledby="ft-tip-r" data-round>
          <button type="button" role="tab" data-v="none" aria-selected="${round === 'none'}">No</button>
          <button type="button" role="tab" data-v="person" aria-selected="${round === 'person'}">Each share</button>
          <button type="button" role="tab" data-v="total" aria-selected="${round === 'total'}">Total</button>
        </div>
      </div>
    </div>
    <p class="text-sm text-industrialLime" data-msg aria-live="polite"></p>
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-live="polite">
      ${tile('each', 'Each person pays', true)}${tile('tipEach', 'Tip per person')}${tile('tip', 'Tip')}${tile('total', 'Total with tip')}
    </div>
    <p class="ft-out font-mono text-xs sm:text-[13px] text-softWhite/70" data-work>—</p>
  </div>`);

const curIn = $('[data-cur]', root), tipIn = $('[data-tip]', root);
curIn.value = cur;

function calc() {
  const bill = num($('[data-bill]', root).value), pct = num(tipIn.value), ppl = num($('[data-people]', root).value);
  $$('[data-presets] button', root).forEach(b => b.setAttribute('aria-selected', String(+b.dataset.v === pct)));
  let msg = '';
  if (!Number.isFinite(bill)) msg = 'Type the bill amount.';
  else if (bill < 0) msg = 'The bill cannot be negative.';
  else if (!Number.isFinite(pct)) msg = 'Type the tip percentage, or pick one.';
  else if (pct < 0) msg = 'The tip cannot be negative.';
  else if (!Number.isFinite(ppl) || ppl < 1 || !Number.isInteger(ppl)) msg = 'Type how many people are paying: a whole number, 1 or more.';
  else if (ppl > 1000) msg = 'That is a lot of people. Type 1,000 or fewer.';

  let tip = NaN, total = NaN, each = NaN, work = '—';
  if (!msg) {
    tip = bill * pct / 100;
    total = bill + tip;
    each = total / ppl;
    work = `Tip = ${fmt(bill)} × ${fmt(pct, 4)}% = ${fmt(tip)} · Total = ${fmt(bill)} + ${fmt(tip)} = ${fmt(total)} · Each = ${fmt(total)} ÷ ${fmt(ppl)} = ${fmt(each)}`;
    // Round up to the next whole amount; the extra goes on the tip.
    if (round === 'person' && Math.abs(each - Math.round(each)) > 1e-9) {
      each = Math.ceil(each); total = each * ppl; tip = total - bill;
      work += ` → rounded up to ${fmt(each)} each`;
    } else if (round === 'total' && Math.abs(total - Math.round(total)) > 1e-9) {
      total = Math.ceil(total); tip = total - bill; each = total / ppl;
      work += ` → total rounded up to ${fmt(total)}`;
    }
    if (round !== 'none' && bill > 0) work += ` (tip is now ${fmt(tip / bill * 100)}%)`;
  }
  $('[data-msg]', root).textContent = msg;
  $('[data-o="each"]', root).textContent = money(each);
  $('[data-o="tipEach"]', root).textContent = money(tip / ppl);
  $('[data-o="tip"]', root).textContent = money(tip);
  $('[data-o="total"]', root).textContent = money(total);
  $('[data-work]', root).textContent = work;
  store.set('calc-tip', { round, tip: Number.isFinite(pct) ? pct : 15 });
}

$('[data-presets]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  tipIn.value = b.dataset.v;
  calc();
});
$('[data-round]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  round = b.dataset.v;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  calc();
});
curIn.addEventListener('input', () => { cur = curIn.value.slice(0, 5); store.set('currency', cur.trim()); calc(); });
root.addEventListener('input', e => { if (e.target !== curIn) calc(); });

calc();
