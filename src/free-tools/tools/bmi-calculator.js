// BMI Calculator: body mass index from weight and height (metric or imperial), the WHO adult category and the healthy
// weight range for that height. Updates as you type.
import { mount, store, $, $$ } from '../ui.js';

// "1,250.50", "1.250,50" and "12,5" all read as numbers. Anything else is NaN.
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
const fmt = (n, max = 1, min = 0) => (Number.isFinite(n)
  ? (Math.abs(n) < 0.5 * 10 ** -max ? 0 : n).toLocaleString(undefined, { minimumFractionDigits: min, maximumFractionDigits: max }).replace(/^-/, '−')
  : '—');

const LB = 0.45359237, IN = 2.54;
// WHO adult BMI bands: [upper limit (exclusive), name, colour class]
const BANDS = [
  [18.5, 'Underweight', 'bg-sky-400'], [25, 'Healthy weight', 'bg-industrialLime'], [30, 'Overweight', 'bg-amber-400'],
  [35, 'Obesity class I', 'bg-orange-500'], [40, 'Obesity class II', 'bg-red-400'], [Infinity, 'Obesity class III', 'bg-red-600'],
];
const SCALE = [15, 45]; // the band bar runs from BMI 15 to 45
const at = v => Math.min(100, Math.max(0, (v - SCALE[0]) / (SCALE[1] - SCALE[0]) * 100));

const saved = store.get('calc-bmi', {});
let unit = saved.unit === 'imperial' ? 'imperial' : 'metric';

const inp = (key, value) => `<input class="mt-input" type="text" inputmode="decimal" autocomplete="off" value="${value}" data-${key} />`;
const tile = (key, label) => `
  <div class="mt-well p-4 min-w-0">
    <p class="mt-label">${label}</p>
    <p class="ft-out mt-1 text-xl sm:text-2xl text-softWhite break-words" data-o="${key}">—</p>
  </div>`;

let lo = SCALE[0];
const bar = BANDS.map(([hi, name, c]) => {
  const w = at(Math.min(hi, SCALE[1])) - at(lo); lo = hi;
  return `<span class="h-full ${c} opacity-80" style="width:${w}%" title="${name}"></span>`;
}).join('');

const root = mount(`
  <div class="space-y-5">
    <div class="mt-seg" role="tablist" aria-label="Units" data-unit>
      <button type="button" role="tab" data-v="metric" aria-selected="${unit === 'metric'}">Metric: kg, cm</button>
      <button type="button" role="tab" data-v="imperial" aria-selected="${unit === 'imperial'}">Imperial: lb, ft</button>
    </div>
    <div class="grid gap-4 sm:grid-cols-2" data-only="metric">
      <label class="ft-field"><span>Weight (kg)</span>${inp('kg', '70')}</label>
      <label class="ft-field"><span>Height (cm)</span>${inp('cm', '175')}</label>
    </div>
    <div class="grid gap-4 grid-cols-3" data-only="imperial">
      <label class="ft-field"><span>Weight (lb)</span>${inp('lb', '154')}</label>
      <label class="ft-field"><span>Height (ft)</span>${inp('ft', '5')}</label>
      <label class="ft-field"><span>+ inches</span>${inp('in', '9')}</label>
    </div>
    <p class="text-sm text-industrialLime" data-msg aria-live="polite"></p>
    <div class="mt-well p-4 sm:p-5 space-y-4 min-w-0" aria-live="polite">
      <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div><p class="mt-label">Your BMI</p><p class="ft-out mt-1 text-3xl sm:text-4xl text-industrialLime" data-o="bmi">—</p></div>
        <p class="font-display font-bold text-softWhite text-lg sm:text-xl" data-o="cat">—</p>
      </div>
      <div class="relative pt-3">
        <div class="flex h-3.5 rounded-full overflow-hidden bg-softWhite/10" role="img" data-bar aria-label="">${bar}</div>
        <span class="absolute top-0 -ml-[7px] w-0 h-0 border-x-[7px] border-x-transparent border-t-[10px] border-t-softWhite transition-[left] duration-300" data-mark style="left:0%" hidden></span>
        <div class="relative h-4 mt-1 font-mono text-[10.5px] text-softWhite/60" aria-hidden="true">
          ${[18.5, 25, 30, 35, 40].map(v => `<span class="absolute -translate-x-1/2" style="left:${at(v)}%">${v}</span>`).join('')}
        </div>
      </div>
    </div>
    <div class="grid gap-3 sm:grid-cols-2">
      ${tile('range', 'Healthy weight for your height')}${tile('to', 'To reach the healthy range')}
    </div>
    <div class="mt-well p-4">
      <p class="mt-label mb-2">WHO categories for adults</p>
      <ul class="grid gap-1 sm:grid-cols-2 text-sm text-softWhite/80">
        <li><span class="inline-block w-2.5 h-2.5 rounded-sm bg-sky-400 mr-2" aria-hidden="true"></span>Below 18.5: underweight</li>
        <li><span class="inline-block w-2.5 h-2.5 rounded-sm bg-industrialLime mr-2" aria-hidden="true"></span>18.5 to 24.9: healthy weight</li>
        <li><span class="inline-block w-2.5 h-2.5 rounded-sm bg-amber-400 mr-2" aria-hidden="true"></span>25 to 29.9: overweight</li>
        <li><span class="inline-block w-2.5 h-2.5 rounded-sm bg-red-400 mr-2" aria-hidden="true"></span>30 and above: obesity</li>
      </ul>
      <p class="text-xs text-softWhite/60 mt-3">For adults aged 20 and over. BMI does not tell muscle from fat and is not a diagnosis. This is not medical advice: talk to a doctor about your health.</p>
    </div>
  </div>`);

function calc() {
  $$('[data-only]', root).forEach(el => { el.hidden = el.dataset.only !== unit; });
  let kg, m, msg = '';
  if (unit === 'metric') {
    kg = num($('[data-kg]', root).value); m = num($('[data-cm]', root).value) / 100;
  } else {
    const ft = num($('[data-ft]', root).value), inch = $('[data-in]', root).value.trim() ? num($('[data-in]', root).value) : 0;
    kg = num($('[data-lb]', root).value) * LB; m = (ft * 12 + inch) * IN / 100;
  }
  if (!Number.isFinite(kg) || kg <= 0) msg = 'Type your weight.';
  else if (!Number.isFinite(m) || m <= 0) msg = 'Type your height.';
  else if (m < 0.5 || m > 2.6) msg = 'Check the height: it should be between 50 and 260 cm (1 ft 8 in to 8 ft 6 in).';
  else if (kg < 10 || kg > 400) msg = 'Check the weight: it should be between 10 and 400 kg (22 to 880 lb).';
  $('[data-msg]', root).textContent = msg;

  const mark = $('[data-mark]', root), set = (k, v) => { $(`[data-o="${k}"]`, root).textContent = v; };
  if (msg) {
    ['bmi', 'cat', 'range', 'to'].forEach(k => set(k, '—'));
    mark.hidden = true; $('[data-bar]', root).setAttribute('aria-label', 'No result yet.');
    return;
  }
  const bmi = kg / (m * m), shown = Math.round(bmi * 10) / 10;
  const band = BANDS.find(b => shown < b[0]);
  set('bmi', fmt(shown, 1, 1));
  set('cat', band[1]);
  mark.hidden = false; mark.style.left = `${at(shown)}%`;
  $('[data-bar]', root).setAttribute('aria-label', `BMI ${fmt(shown, 1, 1)}: ${band[1]}.`);

  const lowKg = 18.5 * m * m, highKg = 24.9 * m * m;
  const w = x => (unit === 'metric' ? `${fmt(x, 1)} kg` : `${fmt(x / LB, 0)} lb`);
  set('range', `${w(lowKg)} – ${w(highKg)}`);
  set('to', shown < 18.5 ? `Gain ${w(lowKg - kg)}` : shown > 24.9 ? `Lose ${w(kg - highKg)}` : 'Already in range');
  store.set('calc-bmi', { unit });
}

$('[data-unit]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b || b.dataset.v === unit) return;
  unit = b.dataset.v;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  calc();
});
root.addEventListener('input', calc);
calc();
