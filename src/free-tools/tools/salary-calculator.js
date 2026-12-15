// Salary to Hourly Calculator: one pay amount shown as hourly, daily, weekly, monthly and yearly pay, from the hours
// and days you work. Gross pay only: no tax. Updates as you type.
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

const PERIODS = [['hour', 'Hourly'], ['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly'], ['year', 'Yearly']];
const saved = store.get('calc-salary', {});
let per = PERIODS.some(p => p[0] === saved.per) ? saved.per : 'year';

const input = (key, value) => `<input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="${value}" data-${key} />`;

const root = mount(`
  <div class="space-y-5">
    <div class="grid gap-4 sm:grid-cols-[1.3fr_1fr] items-end">
      <label class="ft-field"><span>Pay amount</span>${input('amount', { hour: '25', day: '200', week: '1,000', month: '4,333.33', year: '52,000' }[per])}</label>
      <label class="ft-field"><span>Currency symbol</span><input class="mt-input" type="text" maxlength="5" autocomplete="off" placeholder="Optional" data-cur /></label>
    </div>
    <div class="ft-field">
      <span id="ft-sal-p">That amount is paid</span>
      <div class="mt-seg self-start" role="tablist" aria-labelledby="ft-sal-p" data-per>
        ${PERIODS.map(([k, l]) => `<button type="button" role="tab" data-v="${k}" aria-selected="${k === per}">${l}</button>`).join('')}
      </div>
    </div>
    <div class="grid gap-4 grid-cols-3">
      <label class="ft-field"><span>Hours a week</span>${input('hours', '40')}</label>
      <label class="ft-field"><span>Days a week</span>${input('days', '5')}</label>
      <label class="ft-field"><span>Weeks a year</span>${input('weeks', '52')}</label>
    </div>
    <p class="text-sm text-industrialLime" data-msg aria-live="polite"></p>
    <div class="grid grid-cols-2 lg:grid-cols-5 gap-3" aria-live="polite">
      ${PERIODS.map(([k, l]) => `
        <div class="mt-well p-4 min-w-0 ${k === 'year' ? 'col-span-2 lg:col-span-1' : ''}">
          <p class="mt-label">${l}</p>
          <p class="ft-out mt-1 text-xl sm:text-2xl text-softWhite break-words" data-o="${k}">—</p>
        </div>`).join('')}
    </div>
    <p class="ft-out font-mono text-xs sm:text-[13px] text-softWhite/70" data-work>—</p>
    <p class="text-xs text-softWhite/60">Gross pay before tax and other deductions.</p>
  </div>`);

const curIn = $('[data-cur]', root);
curIn.value = cur;

function calc() {
  const amt = num($('[data-amount]', root).value), hw = num($('[data-hours]', root).value);
  const dw = num($('[data-days]', root).value), wy = num($('[data-weeks]', root).value);
  let msg = '';
  if (!Number.isFinite(amt)) msg = 'Type the pay amount.';
  else if (amt < 0) msg = 'The pay cannot be negative.';
  else if (!Number.isFinite(hw) || hw <= 0 || hw > 168) msg = 'Type the hours you work a week: more than 0 and at most 168.';
  else if (!Number.isFinite(dw) || dw <= 0 || dw > 7) msg = 'Type the days you work a week: more than 0 and at most 7.';
  else if (!Number.isFinite(wy) || wy <= 0 || wy > 52.18) msg = 'Type the weeks you work a year: more than 0 and at most 52.';
  else if (hw / dw > 24) msg = 'That is more than 24 hours a day. Check the hours and days.';
  $('[data-msg]', root).textContent = msg;

  // Everything goes through a yearly figure.
  const perYear = { hour: hw * wy, day: dw * wy, week: wy, month: 12, year: 1 };
  const yearly = msg ? NaN : amt * perYear[per];
  for (const [k] of PERIODS) {
    const el = $(`[data-o="${k}"]`, root);
    el.textContent = money(yearly / perYear[k]);
    el.classList.toggle('text-industrialLime', k === per);
    el.classList.toggle('text-softWhite', k !== per);
  }
  $('[data-work]', root).textContent = msg ? '—'
    : `${fmt(hw / dw)} hours a day · ${fmt(hw * wy)} hours a year · yearly = ${fmt(amt)} × ${fmt(perYear[per])} = ${fmt(yearly)}`;
  store.set('calc-salary', { per });
}

$('[data-per]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b || b.dataset.v === per) return;
  // Keep the same pay when switching: 52,000 a year becomes 25 an hour, not 52,000 an hour.
  const shown = num($(`[data-o="${b.dataset.v}"]`, root).textContent.replace(/^\D+/, ''));
  if (Number.isFinite(shown)) $('[data-amount]', root).value = fmt(shown);
  per = b.dataset.v;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  calc();
});
curIn.addEventListener('input', () => { cur = curIn.value.slice(0, 5); store.set('currency', cur.trim()); calc(); });
root.addEventListener('input', e => { if (e.target !== curIn) calc(); });

calc();
