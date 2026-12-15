// Compound Interest Calculator: final balance, deposits and interest for a starting amount plus monthly deposits,
// with a year-by-year table and chart. Updates as you type.
import { mount, store, esc, $, $$ } from '../ui.js';

const MAX_YEARS = 100;
const FREQ = { 1: 'Yearly', 4: 'Quarterly', 12: 'Monthly', 365: 'Daily' };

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
const short = n => (Number.isFinite(n) ? n.toLocaleString(undefined, { notation: 'compact', maximumFractionDigits: 1 }) : '—');

let cur = String(store.get('currency', '') || '').slice(0, 5);
const money = n => {
  if (!Number.isFinite(n)) return '—';
  const sym = cur.trim(), gap = sym && /\p{L}$/u.test(sym) ? ' ' : '';
  return `${n < 0 && Math.abs(n) >= 0.005 ? '−' : ''}${sym}${gap}${fmt(Math.abs(n), 2, 2)}`;
};

const saved = store.get('calc-compound', {});
let freq = FREQ[saved.freq] ? +saved.freq : 12;

const input = (key, value) => `<input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="${value}" data-${key} />`;
const tile = (key, label, big = false) => `
  <div class="mt-well p-4 min-w-0">
    <p class="mt-label">${label}</p>
    <p class="ft-out mt-1 ${big ? 'text-2xl sm:text-3xl text-industrialLime' : 'text-xl sm:text-2xl text-softWhite'} break-words" data-o="${key}">—</p>
  </div>`;

const root = mount(`
  <div class="space-y-5">
    <div class="grid gap-4 grid-cols-2 lg:grid-cols-5 items-end">
      <label class="ft-field col-span-2 lg:col-span-1"><span>Starting amount</span>${input('p', '10,000')}</label>
      <label class="ft-field"><span>Monthly deposit</span>${input('pmt', '200')}</label>
      <label class="ft-field"><span>Interest rate (% a year)</span>${input('rate', '5')}</label>
      <label class="ft-field"><span>Years</span>${input('years', '10')}</label>
      <label class="ft-field"><span>Currency symbol</span><input class="mt-input" type="text" maxlength="5" autocomplete="off" placeholder="Optional" data-cur /></label>
    </div>
    <div class="ft-field">
      <span id="ft-ci-f">Interest is compounded</span>
      <div class="mt-seg self-start" role="tablist" aria-labelledby="ft-ci-f" data-freq>
        ${Object.entries(FREQ).map(([k, v]) => `<button type="button" role="tab" data-v="${k}" aria-selected="${+k === freq}">${v}</button>`).join('')}
      </div>
    </div>
    <p class="text-sm text-industrialLime" data-msg aria-live="polite"></p>
    <div class="grid gap-3 sm:grid-cols-3" aria-live="polite">
      ${tile('final', 'Final balance', true)}${tile('dep', 'Total deposits')}${tile('int', 'Interest earned')}
    </div>
    <div class="mt-well p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <p class="mt-label">Growth by year</p>
        <div class="flex flex-wrap gap-x-5 gap-y-1 text-sm text-softWhite/70">
          <span class="inline-flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm bg-industrialSage" aria-hidden="true"></span>Deposits</span>
          <span class="inline-flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-sm bg-industrialLime" aria-hidden="true"></span>Interest</span>
        </div>
      </div>
      <div data-chart></div>
    </div>
    <details class="mt-well p-4" data-sched>
      <summary class="cursor-pointer font-display font-bold text-softWhite">Year-by-year table</summary>
      <div class="overflow-auto max-h-[520px] mt-4" tabindex="0" aria-label="Year-by-year table" data-table></div>
    </details>
  </div>`);

const curIn = $('[data-cur]', root), details = $('[data-sched]', root);
curIn.value = cur;
let years = [];

// Deposits go in at the end of each month. The yearly rate is turned into the monthly rate that gives the same growth
// as the chosen compounding: (1 + r/n)^(n/12) − 1.
function grow(P, pmt, rate, yrs) {
  const rm = (1 + rate / 100 / freq) ** (freq / 12) - 1;
  const out = [];
  let bal = P, dep = P;
  for (let y = 1; y <= yrs; y++) {
    const start = bal;
    for (let m = 0; m < 12; m++) { bal = bal * (1 + rm) + pmt; dep += pmt; }
    out.push({ y, dep, int: bal - dep, bal, yInt: bal - start - pmt * 12 });
  }
  return out;
}

function calc() {
  const P = num($('[data-p]', root).value), rawPmt = $('[data-pmt]', root).value.trim(), pmt = rawPmt ? num(rawPmt) : 0;
  const rate = num($('[data-rate]', root).value), yrs = num($('[data-years]', root).value);
  let msg = '';
  if (!Number.isFinite(P)) msg = 'Type the starting amount. Use 0 if you start from nothing.';
  else if (P < 0) msg = 'The starting amount cannot be negative.';
  else if (!Number.isFinite(pmt) || pmt < 0) msg = 'Type the monthly deposit, 0 or more, or leave it empty.';
  else if (!Number.isFinite(rate)) msg = 'Type the yearly interest rate.';
  else if (rate < 0) msg = 'The interest rate cannot be negative.';
  else if (rate > 1000) msg = 'Type a rate of 1,000% or less.';
  else if (!Number.isFinite(yrs) || yrs < 1 || !Number.isInteger(yrs)) msg = 'Type the number of years: a whole number, 1 or more.';
  else if (yrs > MAX_YEARS) msg = `The longest period this calculator handles is ${MAX_YEARS} years.`;
  else if (P === 0 && pmt === 0) msg = 'Type a starting amount or a monthly deposit.';

  years = msg ? [] : grow(P, pmt, rate, yrs);
  const last = years[years.length - 1];
  if (last && !Number.isFinite(last.bal)) { msg = 'These numbers are too large to work out.'; years = []; }
  $('[data-msg]', root).textContent = msg;
  const end = years[years.length - 1];
  $('[data-o="final"]', root).textContent = money(end ? end.bal : NaN);
  $('[data-o="dep"]', root).textContent = money(end ? end.dep : NaN);
  $('[data-o="int"]', root).textContent = money(end ? end.int : NaN);
  chart();
  if (details.open) table();
  store.set('calc-compound', { freq });
}

// Stacked bars: deposits (sage) under interest (lime), one per year.
function chart() {
  const box = $('[data-chart]', root);
  if (!years.length) { box.innerHTML = '<p class="text-sm text-softWhite/70 py-2">Type the numbers above to see the chart.</p>'; return; }
  // Drawn at the box's own width, so the labels stay readable on a phone.
  const W = Math.max(300, Math.min(900, Math.round(box.clientWidth) || 640)), H = W < 500 ? 200 : 240, L = 52, B = 22, T = 8;
  const max = Math.max(...years.map(y => y.bal)) || 1;
  const n = years.length, slot = (W - L) / n, bw = Math.max(1.5, slot * 0.7);
  const ys = v => T + (H - T - B) * (1 - v / max);
  const ticks = [0, 0.5, 1].map(f => max * f);
  const every = Math.ceil(n / Math.floor((W - L) / 34));
  const bars = years.map((y, i) => {
    const x = L + i * slot + (slot - bw) / 2, dep = Math.min(y.dep, y.bal);
    return `<g><title>Year ${y.y}: balance ${esc(money(y.bal))}, deposits ${esc(money(y.dep))}, interest ${esc(money(y.int))}</title>
      <rect x="${x}" y="${ys(dep)}" width="${bw}" height="${ys(0) - ys(dep)}" class="fill-industrialSage" />
      <rect x="${x}" y="${ys(y.bal)}" width="${bw}" height="${Math.max(0, ys(dep) - ys(y.bal))}" class="fill-industrialLime" /></g>`;
  }).join('');
  // Label the first and last year and every few years between, skipping one that would crowd the last label.
  const labels = years.map((y, i) => (i === 0 || i === n - 1 || (y.y % every === 0 && n - y.y >= every / 2 && y.y > every / 2))
    ?`<text x="${L + i * slot + slot / 2}" y="${H - 6}" text-anchor="middle">${y.y}</text>` : '').join('');
  box.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}" class="w-full h-auto font-mono text-[11px] fill-softWhite/60" role="img" aria-label="Balance grows from ${esc(money(years[0].bal))} after year 1 to ${esc(money(years[n - 1].bal))} after year ${n}.">
      ${ticks.map(v => `<line x1="${L}" x2="${W}" y1="${ys(v)}" y2="${ys(v)}" class="stroke-softWhite/10" /><text x="${L - 6}" y="${ys(v) + 4}" text-anchor="end">${esc(short(v))}</text>`).join('')}
      ${bars}
      ${labels}
    </svg>
    <p class="text-xs text-softWhite/60 mt-1">Years along the bottom. Hover or tap a bar for its numbers, or open the table below.</p>`;
}

function table() {
  const box = $('[data-table]', root);
  if (!years.length) { box.innerHTML = '<p class="text-sm text-softWhite/70 py-2">Type the numbers above to see the table.</p>'; return; }
  box.innerHTML = `
    <table class="ft-table">
      <caption class="sr-only">Balance by year${cur.trim() ? `, amounts in ${esc(cur.trim())}` : ''}</caption>
      <thead class="sticky top-0 bg-[var(--mt-bg-lo)]"><tr>${['Year', 'Interest that year', 'Total deposits', 'Total interest', 'Balance'].map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
      <tbody class="ft-out">${years.map(y => `<tr><td>${y.y}</td>${[y.yInt, y.dep, y.int, y.bal].map(x => `<td>${fmt(x, 2, 2)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>`;
}

$('[data-freq]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  freq = +b.dataset.v;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  calc();
});
let resizeT;
window.addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(chart, 150); });
details.addEventListener('toggle', () => { if (details.open) table(); });
curIn.addEventListener('input', () => { cur = curIn.value.slice(0, 5); store.set('currency', cur.trim()); calc(); });
root.addEventListener('input', e => { if (e.target !== curIn) calc(); });

calc();
