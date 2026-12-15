// Unit Converter: length, weight, temperature, area, volume, speed, data size and time. Type in either box and the
// other one follows. Every unit is stored as a factor to one base unit per kind; temperature has its own formulas.
import { mount, store, esc, $, $$ } from '../ui.js';

// [id, label, factor to the base unit]
const KINDS = {
  length: { name: 'Length', def: ['km', 'mi'], units: [
    ['mm', 'Millimetres (mm)', 0.001], ['cm', 'Centimetres (cm)', 0.01], ['m', 'Metres (m)', 1], ['km', 'Kilometres (km)', 1000],
    ['in', 'Inches (in)', 0.0254], ['ft', 'Feet (ft)', 0.3048], ['yd', 'Yards (yd)', 0.9144], ['mi', 'Miles (mi)', 1609.344],
    ['nmi', 'Nautical miles (nmi)', 1852]] },
  weight: { name: 'Weight', def: ['kg', 'lb'], units: [
    ['mg', 'Milligrams (mg)', 1e-6], ['g', 'Grams (g)', 0.001], ['kg', 'Kilograms (kg)', 1], ['t', 'Tonnes (t)', 1000],
    ['oz', 'Ounces (oz)', 0.028349523125], ['lb', 'Pounds (lb)', 0.45359237], ['st', 'Stone (st)', 6.35029318],
    ['ton', 'US tons (short)', 907.18474]] },
  temp: { name: 'Temperature', def: ['c', 'f'], units: [['c', 'Celsius (°C)'], ['f', 'Fahrenheit (°F)'], ['k', 'Kelvin (K)']] },
  area: { name: 'Area', def: ['m2', 'ft2'], units: [
    ['mm2', 'Square millimetres (mm²)', 1e-6], ['cm2', 'Square centimetres (cm²)', 1e-4], ['m2', 'Square metres (m²)', 1],
    ['ha', 'Hectares (ha)', 1e4], ['km2', 'Square kilometres (km²)', 1e6], ['in2', 'Square inches (in²)', 0.00064516],
    ['ft2', 'Square feet (ft²)', 0.09290304], ['yd2', 'Square yards (yd²)', 0.83612736], ['ac', 'Acres (ac)', 4046.8564224],
    ['mi2', 'Square miles (mi²)', 2589988.110336]] },
  volume: { name: 'Volume', def: ['l', 'galus'], units: [
    ['ml', 'Millilitres (mL)', 0.001], ['l', 'Litres (L)', 1], ['m3', 'Cubic metres (m³)', 1000],
    ['tsp', 'Teaspoons (US)', 0.00492892159375], ['tbsp', 'Tablespoons (US)', 0.01478676478125],
    ['floz', 'Fluid ounces (US)', 0.0295735295625], ['cup', 'Cups (US)', 0.2365882365], ['pt', 'Pints (US)', 0.473176473],
    ['qt', 'Quarts (US)', 0.946352946], ['galus', 'Gallons (US)', 3.785411784], ['galuk', 'Gallons (UK)', 4.54609],
    ['in3', 'Cubic inches (in³)', 0.016387064], ['ft3', 'Cubic feet (ft³)', 28.316846592]] },
  speed: { name: 'Speed', def: ['kmh', 'mph'], units: [
    ['ms', 'Metres per second (m/s)', 1], ['kmh', 'Kilometres per hour (km/h)', 1 / 3.6], ['mph', 'Miles per hour (mph)', 0.44704],
    ['kn', 'Knots (kn)', 1852 / 3600], ['fts', 'Feet per second (ft/s)', 0.3048]] },
  data: { name: 'Data size', def: ['gb', 'mb'], units: [
    ['bit', 'Bits (bit)', 0.125], ['b', 'Bytes (B)', 1], ['kb', 'Kilobytes (KB)', 1e3], ['mb', 'Megabytes (MB)', 1e6],
    ['gb', 'Gigabytes (GB)', 1e9], ['tb', 'Terabytes (TB)', 1e12], ['kib', 'Kibibytes (KiB)', 1024], ['mib', 'Mebibytes (MiB)', 1024 ** 2],
    ['gib', 'Gibibytes (GiB)', 1024 ** 3], ['tib', 'Tebibytes (TiB)', 1024 ** 4]] },
  time: { name: 'Time', def: ['h', 'min'], units: [
    ['ms', 'Milliseconds (ms)', 0.001], ['s', 'Seconds (s)', 1], ['min', 'Minutes (min)', 60], ['h', 'Hours (h)', 3600],
    ['d', 'Days', 86400], ['wk', 'Weeks', 604800], ['mo', 'Months (average)', 2629746], ['yr', 'Years (average)', 31556952]] },
};
const TEMP = {
  c: { to: v => v, from: v => v },
  f: { to: v => (v - 32) * 5 / 9, from: v => v * 9 / 5 + 32 },
  k: { to: v => v - 273.15, from: v => v + 273.15 },
};

// "1,250.50", "1.250,50", "12,5" and "2.5e6" all read as numbers. Anything else is NaN.
function num(s) {
  const raw = String(s ?? '').trim().replace(/−/g, '-');
  if (/^-?(\d+\.?\d*|\.\d+)e[+-]?\d+$/i.test(raw)) return Number(raw);
  let t = raw.replace(/[^\d.,-]/g, '');
  if (!/\d/.test(t)) return NaN;
  const lc = t.lastIndexOf(','), ld = t.lastIndexOf('.');
  if (lc > -1 && ld > -1) t = lc > ld ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (lc > -1) t = /^-?\d{1,3}(,\d{3})+$/.test(t) ? t.replace(/,/g, '') : t.replace(',', '.');
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
}
const huge = n => n !== 0 && (Math.abs(n) >= 1e15 || Math.abs(n) < 1e-7);
// Never shows NaN, Infinity or "-0". Ten significant figures hides floating-point noise like 0.30000000000000004.
const fmt = n => {
  if (!Number.isFinite(n)) return '—';
  if (Math.abs(n) < 1e-12) return '0';
  if (huge(n)) return n.toExponential(6).replace(/\.?0+e/, 'e').replace(/^-/, '−');
  return n.toLocaleString(undefined, { maximumSignificantDigits: 10 }).replace(/^-/, '−');
};
// The value written back into the other box: plain digits, no grouping, so it can be edited.
const plain = n => (!Number.isFinite(n) ? '' : Math.abs(n) < 1e-12 ? '0' : huge(n) ? n.toExponential(9).replace(/\.?0+e/, 'e') : String(+n.toPrecision(10)));

const saved = store.get('unit-convert', {});
let kind = KINDS[saved.kind] ? saved.kind : 'length';

const root = mount(`
  <div class="space-y-5">
    <div class="mt-seg" role="tablist" aria-label="What to convert" data-kind>
      ${Object.entries(KINDS).map(([k, v]) => `<button type="button" role="tab" data-v="${k}" aria-selected="${k === kind}">${v.name}</button>`).join('')}
    </div>
    <div class="grid gap-4 sm:grid-cols-[1fr_auto_1fr] items-end">
      <div class="mt-well p-4 space-y-3 min-w-0">
        <label class="ft-field"><span>From</span><select class="mt-input" data-u="a"></select></label>
        <label class="ft-field"><span class="sr-only">Value</span><input class="mt-input ft-out !text-lg" type="text" inputmode="decimal" autocomplete="off" value="10" data-v="a" aria-label="Value to convert" /></label>
      </div>
      <button type="button" class="mt-btn mt-btn--sm self-center justify-self-center" data-swap aria-label="Swap units">⇄</button>
      <div class="mt-well p-4 space-y-3 min-w-0">
        <label class="ft-field"><span>To</span><select class="mt-input" data-u="b"></select></label>
        <label class="ft-field"><span class="sr-only">Value</span><input class="mt-input ft-out !text-lg text-industrialLime" type="text" inputmode="decimal" autocomplete="off" data-v="b" aria-label="Converted value" /></label>
      </div>
    </div>
    <p class="ft-out text-sm sm:text-base text-softWhite/80 break-words" data-line aria-live="polite">—</p>
    <div class="mt-well p-4">
      <p class="mt-label mb-2">In every unit</p>
      <div class="overflow-auto" data-all></div>
    </div>
  </div>`);

const uA = $('[data-u="a"]', root), uB = $('[data-u="b"]', root), vA = $('[data-v="a"]', root), vB = $('[data-v="b"]', root);
const unitOf = id => KINDS[kind].units.find(u => u[0] === id);
const short = u => (u[1].match(/\(([^)]+)\)$/)?.[1] ?? u[1].toLowerCase());

// value in unit `f` → value in unit `t`
function convert(v, f, t) {
  if (kind === 'temp') return TEMP[t].from(TEMP[f].to(v));
  return v * unitOf(f)[2] / unitOf(t)[2];
}

function fill() {
  const opts = KINDS[kind].units.map(([id, l]) => `<option value="${id}">${esc(l)}</option>`).join('');
  uA.innerHTML = opts; uB.innerHTML = opts;
  const s = (saved.units || {})[kind] || KINDS[kind].def;
  uA.value = unitOf(s[0]) ? s[0] : KINDS[kind].def[0];
  uB.value = unitOf(s[1]) ? s[1] : KINDS[kind].def[1];
}

// `src` is the box the person typed in; the other box follows it.
function calc(src = 'a') {
  const [inV, outV, inU, outU] = src === 'a' ? [vA, vB, uA, uB] : [vB, vA, uB, uA];
  const v = num(inV.value);
  let r = Number.isFinite(v) ? convert(v, inU.value, outU.value) : NaN;
  let note = '';
  if (kind === 'temp' && Number.isFinite(v) && TEMP[inU.value].to(v) < -273.15 - 1e-9) note = ' (below absolute zero, which is not physically possible)';
  if (!Number.isFinite(r)) r = NaN;
  outV.value = plain(r);
  const a = num(vA.value), b = num(vB.value);
  $('[data-line]', root).textContent = Number.isFinite(a) && Number.isFinite(b)
    ? `${fmt(a)} ${short(unitOf(uA.value))} = ${fmt(b)} ${short(unitOf(uB.value))}${note}`
    : 'Type a number to convert.';
  $('[data-all]', root).innerHTML = Number.isFinite(a) ? `
    <table class="ft-table">
      <caption class="sr-only">${esc(fmt(a))} ${esc(short(unitOf(uA.value)))} in every ${esc(KINDS[kind].name.toLowerCase())} unit</caption>
      <tbody class="ft-out">${KINDS[kind].units.map(u => `<tr><td>${esc(u[1])}</td><td>${fmt(convert(a, uA.value, u[0]))}</td></tr>`).join('')}</tbody>
    </table>` : '<p class="text-sm text-softWhite/70">—</p>';
}

const remember = () => { saved.kind = kind; saved.units = { ...(saved.units || {}), [kind]: [uA.value, uB.value] }; store.set('unit-convert', saved); };

$('[data-kind]', root).addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b || b.dataset.v === kind) return;
  kind = b.dataset.v;
  $$('button', b.parentElement).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  fill();
  if (!Number.isFinite(num(vA.value))) vA.value = '1';
  remember(); calc('a');
});
$('[data-swap]', root).addEventListener('click', () => {
  [uA.value, uB.value] = [uB.value, uA.value];
  vA.value = vB.value || vA.value;
  remember(); calc('a');
});
uA.addEventListener('change', () => { remember(); calc('a'); });
uB.addEventListener('change', () => { remember(); calc('a'); });
vA.addEventListener('input', () => calc('a'));
vB.addEventListener('input', () => calc('b'));

fill();
calc('a');
