// Loan & EMI Calculator: monthly payment, total interest, total payable and a repayment schedule. Updates as you type.
import { mount, store, esc, $, $$ } from '../ui.js';

const MAX_MONTHS = 1200; // 100 years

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

const saved = store.get('calc-loan', {});
let unit = saved.unit === 'months' ? 'months' : 'years';
let view = saved.view === 'monthly' ? 'monthly' : 'yearly';

const input = (key, value, extra = '', cls = '') => `<input class="mt-input ${cls}" type="text" inputmode="decimal" autocomplete="off" value="${value}" data-${key} ${extra} />`;
const tile = (key, label, big = false) => `
  <div class="mt-well p-4 min-w-0">
    <p class="mt-label">${label}</p>
    <p class="ft-out mt-1 ${big ? 'text-2xl sm:text-3xl text-industrialLime' : 'text-xl sm:text-2xl text-softWhite'} break-words" data-o="${key}">—</p>
  </div>`;

const root = mount(`
  <div class="space-y-5">
    <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1.4fr_0.8fr] items-end">
      <label class="ft-field"><span>Loan amount</span>${input('amount', '100,000')}</label>
      <label class="ft-field"><span>Interest rate (% a year)</span>${input('rate', '8')}</label>
      <div class="ft-field">
        <span id="ft-term-label">Loan term</span>
        <div class="flex items-center gap-2">
          ${input('term', '5', 'aria-labelledby="ft-term-label"', 'min-w-0 flex-1')}
          <div class="mt-seg shrink-0" role="tablist" aria-label="Term unit" data-unit>
            <button type="button" role="tab" data-v="years" aria-selected="${unit === 'years'}">Years</button>
            <button type="button" role="tab" data-v="months" aria-selected="${unit === 'months'}">Months</button>
          </div>
        </div>
      </div>
      <label class="ft-field"><span>Currency symbol</span><input class="mt-input" type="text" maxlength="5" autocomplete="off" placeholder="Optional" data-cur /></label>
    </div>
    <p class="text-sm text-industrialLime" data-msg aria-live="polite"></p>
    <div class="grid gap-3 sm:grid-cols-3" aria-live="polite">
      ${tile('emi', 'Monthly payment (EMI)', true)}${tile('interest', 'Total interest')}${tile('total', 'Total payable')}
    </div>
    <div class="mt-well p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="mt-label">Where your money goes</p>
        <p class="ft-out text-xs text-softWhite/70" data-o="payments"></p>
      </div>
      <div class="flex h-3.5 rounded-full overflow-hidden bg-softWhite/10" role="img" data-bar aria-label="">
        <span class="h-full bg-industrialSage transition-[width] duration-300" data-bar-p style="width:0%"></span>
        <span class="h-full bg-industrialLime transition-[width] duration-300" data-bar-i style="width:0%"></span>
      </div>
      <div class="flex flex-wrap gap-x-6 gap-y-1 text-sm text-softWhite/70">
        <span class="inline-flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm bg-industrialSage" aria-hidden="true"></span>Loan amount <b class="ft-out font-normal text-softWhite" data-o="share-p">—</b></span>
        <span class="inline-flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm bg-industrialLime" aria-hidden="true"></span>Interest <b class="ft-out font-normal text-softWhite" data-o="share-i">—</b></span>
      </div>
    </div>
    <details class="mt-well p-4" data-sched>
      <summary class="cursor-pointer font-display font-bold text-softWhite">Repayment schedule</summary>
      <div class="mt-4 space-y-3">
        <div class="mt-seg" role="tablist" aria-label="Schedule view" data-view>
          <button type="button" role="tab" data-v="yearly" aria-selected="${view === 'yearly'}">By year</button>
          <button type="button" role="tab" data-v="monthly" aria-selected="${view === 'monthly'}">By month</button>
        </div>
        <div class="overflow-auto max-h-[520px]" tabindex="0" aria-label="Repayment schedule table" data-table></div>
      </div>
    </details>
  </div>`);

const curIn = $('[data-cur]', root), termIn = $('[data-term]', root), details = $('[data-sched]', root);
curIn.value = cur;
let last = null; // { P, r, n, emi } of the latest valid calculation, for the schedule

function months() {
  const t = num(termIn.value);
  return unit === 'years' ? Math.round(t * 12) : Math.round(t);
}

function calc() {
  const P = num($('[data-amount]', root).value), rate = num($('[data-rate]', root).value), n = months();
  let msg = '';
  if (!Number.isFinite(P)) msg = 'Type the loan amount.';
  else if (P <= 0) msg = 'The loan amount must be more than 0.';
  else if (!Number.isFinite(rate)) msg = 'Type the yearly interest rate. Use 0 for an interest-free loan.';
  else if (rate < 0) msg = 'The interest rate cannot be negative.';
  else if (!Number.isFinite(n) || n < 1) msg = 'Type the loan term: at least 1 month.';
  else if (n > MAX_MONTHS) msg = 'The longest term this calculator handles is 100 years.';

  let emi = NaN, total = NaN, interest = NaN, r = NaN;
  if (!msg) {
    r = rate / 12 / 100;
    // Same as P × r × (1 + r)^n ÷ ((1 + r)^n − 1), written so long terms do not overflow. At 0% it is simply P ÷ n.
    emi = r === 0 ? P / n : P * r / (1 - (1 + r) ** -n);
    total = emi * n;
    interest = total - P;
    if (![emi, total, interest].every(Number.isFinite)) { msg = 'These numbers are too large to work out.'; emi = total = interest = NaN; }
  }
  if (!msg && unit === 'years' && Math.abs(num(termIn.value) * 12 - n) > 1e-9) msg = `Rounded to ${n} monthly payments.`;
  $('[data-msg]', root).textContent = msg;

  $('[data-o="emi"]', root).textContent = money(emi);
  $('[data-o="interest"]', root).textContent = money(interest);
  $('[data-o="total"]', root).textContent = money(total);
  const ok = Number.isFinite(total) && total > 0;
  $('[data-o="payments"]', root).textContent = ok ? `${n.toLocaleString()} monthly payment${n === 1 ? '' : 's'}` : '';
  const shareI = ok ? interest / total * 100 : NaN, shareP = ok ? P / total * 100 : NaN;
  $('[data-bar-p]', root).style.width = ok ? `${shareP}%` : '0%';
  $('[data-bar-i]', root).style.width = ok ? `${shareI}%` : '0%';
  $('[data-o="share-p"]', root).textContent = ok ? `${fmt(shareP, 1)}%` : '—';
  $('[data-o="share-i"]', root).textContent = ok ? `${fmt(shareI, 1)}%` : '—';
  $('[data-bar]', root).setAttribute('aria-label', ok
    ? `Of the total payable, ${fmt(shareP, 1)}% repays the loan and ${fmt(shareI, 1)}% is interest.`
    : 'No result yet.');

  last = Number.isFinite(emi) ? { P, r, n, emi } : null;
  if (details.open) table();
}

// Month-by-month split of each payment into interest and principal.
function schedule({ P, r, n, emi }) {
  const rows = [];
  let bal = P;
  for (let m = 1; m <= n; m++) {
    const int = bal * r;
    let prin = emi - int;
    if (m === n) prin = bal; // the last payment clears what is left after rounding
    bal = Math.max(0, bal - prin);
    rows.push({ m, pay: prin + int, prin, int, bal: bal < 0.005 ? 0 : bal });
  }
  return rows;
}

function table() {
  const box = $('[data-table]', root);
  if (!last) { box.innerHTML = '<p class="text-sm text-softWhite/70 py-2">Type the loan details above to see the schedule.</p>'; return; }
  const plan = schedule(last);
  let head, rows;
  if (view === 'monthly') {
    head = ['Month', 'Payment', 'Principal', 'Interest', 'Balance'];
    rows = plan.map(x => [x.m, x.pay, x.prin, x.int, x.bal]);
  } else {
    head = ['Year', 'Paid', 'Principal', 'Interest', 'Balance'];
    rows = [];
    for (let i = 0; i < plan.length; i += 12) {
      const yr = plan.slice(i, i + 12);
      rows.push([i / 12 + 1, yr.reduce((s, x) => s + x.pay, 0), yr.reduce((s, x) => s + x.prin, 0), yr.reduce((s, x) => s + x.int, 0), yr[yr.length - 1].bal]);
    }
  }
  box.innerHTML = `
    <table class="ft-table">
      <caption class="sr-only">Repayment schedule ${view === 'monthly' ? 'by month' : 'by year'}${cur.trim() ? `, amounts in ${esc(cur.trim())}` : ''}</caption>
      <thead class="sticky top-0 bg-[var(--mt-bg-lo)]"><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
      <tbody class="ft-out">${rows.map(([k, ...v]) => `<tr><td>${k}</td>${v.map(x => `<td>${fmt(x, 2, 2)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>`;
}

$('[data-unit]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b || b.dataset.v === unit) return;
  // Keep the same length of loan when switching: 5 years ⇄ 60 months.
  const t = num(termIn.value);
  if (Number.isFinite(t)) termIn.value = String(+(b.dataset.v === 'months' ? t * 12 : t / 12).toFixed(2));
  unit = b.dataset.v;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  store.set('calc-loan', { unit, view });
  calc();
});
$('[data-view]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  view = b.dataset.v;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  store.set('calc-loan', { unit, view });
  table();
});
details.addEventListener('toggle', () => { if (details.open) table(); });
curIn.addEventListener('input', () => { cur = curIn.value.slice(0, 5); store.set('currency', cur.trim()); calc(); });
root.addEventListener('input', e => { if (e.target !== curIn) calc(); });

// A saved "months" unit starts from the same default loan length.
if (unit === 'months') termIn.value = '60';
calc();
