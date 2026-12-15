// Password and passphrase generator. Every character and word is picked with crypto.getRandomValues using rejection
// sampling, so there is no modulo bias. Settings (not passwords) are remembered on this device; passwords are never
// stored or sent anywhere.
import { mount, store, copyText, flash, esc, $, $$ } from '../ui.js';

const SETS = {
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?/~',
};
const LOOKALIKE = /[Il1O0o|]/g;

// A list of short, common, easy-to-type English words for passphrases.
const WORDS = [...new Set(`able acid acorn actor adapt admit adult after again agent agree ahead alarm album alert alien alley allow
almond alone alpha amber amuse angle angry ankle apple april apron arena argue armor arrow art aside atlas atom attic audio
aunt autumn avoid awake award axis bacon badge bagel baker balance bamboo banana banjo barn basil basket batch beach bean
beard beast bench berry bike bingo birch bird biscuit blade blanket blend blink bloom board boat bonus book boost boots
bottle box brain brave bread breeze brick bride brief bright brook brush bubble bucket buddy budget bulb bunny burst butter
button cabin cable cactus camel camera camp candle candy canoe canvas cape carbon card cargo carpet carrot castle cattle cave
cedar cello chalk champ chapter charm cheese cherry chess chief chili chimney chip choir cider cinema circle citrus city clam
clay clever cliff climb clock cloud clover coach coast cobra cocoa coconut coffee coin comet comic copper coral corn cotton
couch cousin cover crab craft crane crayon cream creek crisp crown crystal cube cupcake curtain curve cycle daisy dance dawn
deer delta denim desert desk detail diary diesel dinner dish diver dock dolphin domain donkey door dragon drama dream drift
drum duck dune eagle earth easel echo eclipse elbow elder ember empire engine equal error escape essay ethic event exact
fabric falcon fancy farm feast feather fence ferry fiber field figure film finch fire flag flame flash fleet flock flower
flute focus foam forest fork fossil fox frame fresh frost fruit galaxy garden garlic gear gecko gentle giant ginger giraffe
glass globe glove goat gold golf goose grape grass gravel green grid guitar habit hammer harbor harvest hazel heart hedge
helmet hero hill hobby honey hope horizon horse hotel humble husky igloo index ink island ivory jacket jaguar jam jazz jelly
jewel jigsaw jockey judge juice jungle kayak kettle kite kitten koala ladder lake lamp lantern laptop laser lemon level lilac
lime linen lion lizard llama lobster locket lotus lucky lunar lunch magnet mango maple marble market meadow melon mentor
metal meteor mint mirror mobile model monkey moon moose motor mountain muffin museum music napkin nectar needle nest nickel
noble noodle north novel nutmeg oasis ocean olive omega onion opera orange orbit orchid otter oven owl oyster paddle palace
panda paper parade parrot pasta peach peanut pearl pebble pencil pepper piano picnic pilot pine pixel planet plaza plum
pocket poem polar pony popcorn potato prism pulse puppet puzzle quartz quest quiet quilt rabbit radar radio rain ranch raven
recipe reef relay ribbon ridge river robin robot rocket roof rose ruby saddle safari salad salmon sand saturn scarf school
scout season seed shadow shark shelf shell shield shore silk silver sketch skate sleeve slide smile snack snow socket sofa
solar sonic spark spice spider spoon spring square squid stamp star steam stone storm story stove studio sugar summit sunset
swan sweater table tango teapot tennis tent thunder ticket tiger timber toast token tomato topaz torch tower tractor trail
train tree trophy tulip tunnel turtle tuxedo umbrella unicorn urban valley vanilla velvet violin visor voice volcano wagon
walnut walrus wander water wave whale wheat whistle willow window winter wizard wolf wool yacht yellow yogurt zebra zero
zipper zone`.split(/\s+/).filter(Boolean))];

// Uniform random integer in [0, n) with no modulo bias (rejection sampling on 32-bit values).
function randInt(n) {
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % n;
  }
}
const pick = s => s[randInt(s.length)];

const defaults = { mode: 'password', length: 20, upper: true, lower: true, digits: true, symbols: true, noLook: false, count: 5,
  words: 5, sep: '-', caps: true, num: false };
let opt = { ...defaults, ...store.get('password-gen', {}) };

function pools() {
  return Object.keys(SETS).filter(k => opt[k]).map(k => (opt.noLook ? SETS[k].replace(LOOKALIKE, '') : SETS[k]));
}

// A password with at least one character from every chosen set. Rejecting and redrawing whole passwords (instead
// of forcing characters into place) keeps every valid password equally likely.
function makePassword() {
  const ps = pools();
  const all = ps.join('');
  if (!all) return '';
  const len = Math.max(opt.length, ps.length);
  for (let tries = 0; tries < 1000; tries++) {
    let s = '';
    for (let i = 0; i < len; i++) s += pick(all);
    if (ps.every(p => [...s].some(ch => p.includes(ch)))) return s;
  }
  return '';
}

function makePhrase() {
  const ws = [];
  for (let i = 0; i < opt.words; i++) {
    const w = pick(WORDS);
    ws.push(opt.caps ? w[0].toUpperCase() + w.slice(1) : w);
  }
  if (opt.num) { const i = randInt(ws.length); ws[i] += String(randInt(10)); }
  return ws.join(opt.sep);
}

function entropy() {
  if (opt.mode === 'phrase') return opt.words * Math.log2(WORDS.length) + (opt.num ? Math.log2(10) + Math.log2(opt.words) : 0);
  const n = pools().join('').length;
  return n ? Math.max(opt.length, pools().length) * Math.log2(n) : 0;
}

const STRENGTH = [[0, 'Very weak', 'rgb(248 113 113)'], [40, 'Weak', 'rgb(248 113 113)'], [60, 'Fair', 'rgb(251 191 36)'], [80, 'Strong', ''], [100, 'Very strong', '']];

const check = (k, label) => `<label class="mt-check"><input type="checkbox" data-k="${k}" /> ${label}</label>`;

const root = mount(`
  <div class="space-y-5">
    <div class="mt-seg" role="tablist" aria-label="Type">
      <button type="button" role="tab" data-mode="password">Password</button>
      <button type="button" role="tab" data-mode="phrase">Passphrase</button>
    </div>

    <div class="mt-well p-4 space-y-4" data-panel="password">
      <label class="ft-field"><span>Length: <b class="ft-out text-softWhite" data-len-out></b></span>
        <input class="ft-range" type="range" min="6" max="64" step="1" data-k="length" />
      </label>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-1">
        ${check('upper', 'Uppercase (A–Z)')}${check('lower', 'Lowercase (a–z)')}${check('digits', 'Numbers (0–9)')}${check('symbols', 'Symbols (!@#$…)')}
        ${check('noLook', 'Leave out look-alikes (I l 1 O 0 o)')}
      </div>
    </div>

    <div class="mt-well p-4 space-y-4" data-panel="phrase" hidden>
      <label class="ft-field"><span>Words: <b class="ft-out text-softWhite" data-words-out></b></span>
        <input class="ft-range" type="range" min="3" max="10" step="1" data-k="words" />
      </label>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
        <label class="ft-field"><span>Separator</span>
          <select class="mt-input" data-k="sep">
            <option value="-">Hyphen (-)</option><option value=" ">Space</option><option value=".">Dot (.)</option><option value="_">Underscore (_)</option><option value="">None</option>
          </select>
        </label>
        <div class="space-y-1">${check('caps', 'Capitalise each word')}${check('num', 'Add a number')}</div>
      </div>
      <p class="text-xs text-softWhite/60">Words are drawn at random from a built-in list of ${WORDS.length} common words.</p>
    </div>

    <div class="flex flex-wrap items-center gap-3">
      <label class="ft-field w-32"><span>How many</span>
        <select class="mt-input" data-k="count"><option value="1">1</option><option value="5">5</option><option value="10">10</option><option value="20">20</option></select>
      </label>
      <button type="button" class="mt-btn mt-btn--primary self-end" data-gen>Generate</button>
      <button type="button" class="mt-btn self-end" data-copy-all>Copy all</button>
    </div>

    <div class="space-y-2" aria-live="polite">
      <div class="flex items-baseline justify-between gap-3 text-sm">
        <span class="mt-label">Strength</span>
        <span class="ft-out text-softWhite/80" data-strength-text></span>
      </div>
      <div class="mt-meter" role="meter" aria-label="Password strength" aria-valuemin="0" aria-valuemax="128" data-meter><span style="--v:0%"></span></div>
    </div>

    <ul class="space-y-2" data-list></ul>
    <p class="text-xs text-softWhite/60">Made on your device with your browser's secure random generator. Passwords are not saved or sent anywhere.</p>
  </div>`);

let list = [];

function syncForm() {
  $$('[data-k]', root).forEach(el => {
    const v = opt[el.dataset.k];
    if (el.type === 'checkbox') el.checked = !!v; else el.value = String(v);
  });
  $$('[data-mode]', root).forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === opt.mode)));
  $$('[data-panel]', root).forEach(p => { p.hidden = p.dataset.panel !== opt.mode; });
  $('[data-len-out]', root).textContent = `${opt.length} characters`;
  $('[data-words-out]', root).textContent = `${opt.words} words`;
}

function showStrength() {
  const bits = entropy();
  const [, label, color] = STRENGTH.filter(s => bits >= s[0]).pop();
  const meter = $('[data-meter]', root), bar = $('span', meter);
  bar.style.setProperty('--v', `${Math.min(100, (bits / 128) * 100)}%`);
  bar.style.background = color;
  meter.setAttribute('aria-valuenow', String(Math.round(bits)));
  meter.setAttribute('aria-valuetext', `${label}, about ${Math.round(bits)} bits`);
  $('[data-strength-text]', root).textContent = bits ? `${label} · about ${Math.round(bits)} bits` : 'Choose at least one character type';
}

function generate() {
  const n = +opt.count || 1;
  list = [];
  for (let i = 0; i < n; i++) { const s = opt.mode === 'phrase' ? makePhrase() : makePassword(); if (s) list.push(s); }
  $('[data-list]', root).innerHTML = list.map((p, i) => `
    <li class="mt-row !py-2.5 gap-3">
      <code class="ft-out text-sm sm:text-base text-softWhite break-all flex-1 min-w-0" data-pw>${esc(p)}</code>
      <button type="button" class="mt-btn mt-btn--sm shrink-0" data-copy="${i}">Copy</button>
    </li>`).join('');
  showStrength();
}

function save() { store.set('password-gen', opt); }

root.addEventListener('input', e => {
  const el = e.target.closest('[data-k]');
  if (!el) return;
  const k = el.dataset.k;
  opt[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' || k === 'count' ? +el.value : el.value;
  if (!pools().length && opt.mode === 'password') { el.checked = true; opt[k] = true; flash($('[data-panel="password"]', root), 'Keep at least one character type.'); }
  save(); syncForm(); generate();
});
$('[role="tablist"]', root).addEventListener('click', e => {
  const b = e.target.closest('[data-mode]'); if (!b) return;
  opt.mode = b.dataset.mode; save(); syncForm(); generate();
});
$('[data-gen]', root).addEventListener('click', generate);
$('[data-copy-all]', root).addEventListener('click', e => { if (list.length) copyText(list.join('\n'), e.currentTarget); });
$('[data-list]', root).addEventListener('click', e => {
  const b = e.target.closest('[data-copy]'); if (b) copyText(list[+b.dataset.copy], b);
});

syncForm();
generate();
