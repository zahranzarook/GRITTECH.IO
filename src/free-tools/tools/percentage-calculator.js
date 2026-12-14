// Percentage Calculator: four everyday sums, each with its working. Updates as you type.
import { mount, $, $$ } from '../ui.js';

// "1,250.50", "1.250,50", "12,5" and "15%" all read as numbers. Anything else is NaN.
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
const fmt = (n, max = 4) => (Number.isFinite(n)
  ? (Math.abs(n) < 0.5 * 10 ** -max ? 0 : n).toLocaleString(undefined, { maximumFractionDigits: max }).replace(/^-/, '−')
  : '—');
// Show a negative operand in brackets inside a formula: 100 − (−80).
const op = n => (n < 0 ? `(${fmt(n, 6)})` : fmt(n, 6));

const field = (key, label, value) =>
  `<label class="ft-field"><span>${label}</span><input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="${value}" data-${key} /></label>`;

const card = (id, title, fields) => `
  <section class="mt-well p-4 sm:p-5" data-row="${id}" aria-labelledby="ft-pc-${id}">
    <h2 class="font-display font-bold text-softWhite text-base sm:text-lg mb-3" id="ft-pc-${id}">${title}</h2>
    <div class="grid gap-4 sm:grid-cols-[1fr_1fr_minmax(0,1.3fr)] items-end">
      ${fields}
      <div class="min-w-0" aria-live="polite">
        <p class="mt-label">Answer</p>
        <p class="ft-out text-2xl text-industrialLime mt-1 break-words" data-ans>—</p>
      </div>
    </div>
    <p class="ft-out font-mono text-xs sm:text-[13px] text-softWhite/70 mt-3" data-work>—</p>
  </section>`;

const root = mount(`
  <div class="space-y-4">
    ${card('of', 'What is X% of Y?', field('a', 'Percentage, X (%)', '15') + field('b', 'Of the number, Y', '200'))}
    ${card('is', 'X is what percent of Y?', field('a', 'The part, X', '30') + field('b', 'The whole, Y', '200'))}
    ${card('chg', 'Percentage change from X to Y', field('a', 'From (old value), X', '80') + field('b', 'To (new value), Y', '100'))}
    <section class="mt-well p-4 sm:p-5" data-row="add" aria-labelledby="ft-pc-add">
      <h2 class="font-display font-bold text-softWhite text-base sm:text-lg mb-3" id="ft-pc-add">Y plus or minus X%</h2>
      <div class="grid gap-4 sm:grid-cols-[1fr_auto_1fr_minmax(0,1.3fr)] items-end">
        ${field('b', 'The number, Y', '200')}
        <div class="ft-field">
          <span id="ft-pc-dir">Add or take off</span>
          <div class="mt-seg self-start" role="tablist" aria-labelledby="ft-pc-dir" data-dir>
            <button type="button" role="tab" data-v="1" aria-selected="true">Plus</button>
            <button type="button" role="tab" data-v="-1" aria-selected="false">Minus</button>
          </div>
        </div>
        ${field('a', 'Percentage, X (%)', '15')}
        <div class="min-w-0" aria-live="polite">
          <p class="mt-label">Answer</p>
          <p class="ft-out text-2xl text-industrialLime mt-1 break-words" data-ans>—</p>
        </div>
      </div>
      <p class="ft-out font-mono text-xs sm:text-[13px] text-softWhite/70 mt-3" data-work>—</p>
    </section>
  </div>`);

let dir = 1;

// Each row: (x, y) → [answer, working]. A missing input or a division by zero gives an em dash.
const ROWS = {
  of: (x, y) => {
    const r = y * x / 100;
    return [fmt(r), `${op(y)} × ${op(x)} ÷ 100 = ${fmt(r)}`];
  },
  is: (x, y) => {
    if (y === 0) return ['—', 'Y is 0, and nothing can be divided by 0.'];
    const r = x / y * 100;
    return [`${fmt(r)}%`, `${op(x)} ÷ ${op(y)} × 100 = ${fmt(r)}%`];
  },
  chg: (x, y) => {
    if (x === 0) return ['—', 'The old value is 0, so a percentage change cannot be worked out.'];
    const r = (y - x) / Math.abs(x) * 100;
    const word = Math.abs(r) < 0.00005 ? 'no change' : r > 0 ? 'increase' : 'decrease';
    const shown = word === 'no change' ? '0%' : `${fmt(Math.abs(r))}%`;
    return [`${shown} ${word === 'no change' ? '' : word}`.trim(), `(${op(y)} − ${op(x)}) ÷ ${fmt(Math.abs(x), 6)} × 100 = ${fmt(r)}% ${word === 'no change' ? '(no change)' : `(${word})`}`];
  },
  add: (x, y) => {
    const f = 1 + dir * x / 100, r = y * f;
    return [fmt(r), `${op(y)} × (1 ${dir > 0 ? '+' : '−'} ${op(x)} ÷ 100) = ${op(y)} × ${fmt(f, 6)} = ${fmt(r)}`];
  },
};

function calc() {
  for (const sec of $$('[data-row]', root)) {
    const x = num($('[data-a]', sec).value), y = num($('[data-b]', sec).value);
    let ans = '—', work = 'Type both numbers to see the answer.';
    if (Number.isFinite(x) && Number.isFinite(y)) {
      [ans, work] = ROWS[sec.dataset.row](x, y);
      if (/= —/.test(work)) { ans = '—'; work = 'The numbers are too large to work out.'; }
    }
    $('[data-ans]', sec).textContent = ans;
    $('[data-work]', sec).textContent = work;
  }
}

$('[data-dir]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  dir = +b.dataset.v;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  calc();
});
root.addEventListener('input', calc);

calc();
