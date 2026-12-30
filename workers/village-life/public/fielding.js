// The bowling side's field: a bowler and four fielders. Places are in metres on a ground of 26 metres; x + is the off side,
// z 0 is the batter's stumps and z -17 the bowler's. The famous grounds have a
// full team: a keeper and nine fielders. The sheet shows the ground from above, and every fielder can be dragged.
const $ = (i) => document.getElementById(i), R = 26, CZ = -8; let CREW = 4;

export const NAMES = [['Keeper', 0, 8], ['First slip', 3, 7], ['Second slip', 5, 6], ['Gully', 7.5, 3], ['Leg slip', -3.5, 6.5], ['Short leg', -3.2, -2.5], ['Silly point', 3.2, -2.5], ['Silly mid off', 3.5, -7], ['Silly mid on', -3.5, -7],
  ['Point', 13, -1], ['Cover', 12, -9], ['Extra cover', 11, -15], ['Mid off', 6, -20], ['Mid on', -6, -20], ['Mid wicket', -12, -10], ['Square leg', -13, -1],
  ['Third man', 11, 11], ['Fine leg', -11, 11], ['Deep point', 23.5, -2], ['Deep cover', 22, -16], ['Long off', 9, -30], ['Long on', -9, -30], ['Cow corner', -17, -25], ['Deep mid wicket', -22, -15], ['Deep square leg', -23.5, -2], ['Straight hit', 0, -31], ['Long stop', 0, 15]];
export const nameOf = ([x, z]) => NAMES.reduce((a, n) => { const d = Math.hypot(n[1] - x, n[2] - z); return d < a[0] ? [d, n[0]] : a; }, [1e9, ''])[1];
const at = (...names) => names.map((n) => { const q = NAMES.find((k) => k[0] === n); return [q[1], q[2]]; });

export const FIELDS = [
  { id: 'even', name: 'Balanced', p: at('Cover', 'Mid wicket', 'Long off', 'Long on'), say: 'Two in close, two back. Good for any ball.' },
  { id: 'attack', name: 'Attack', p: at('First slip', 'Gully', 'Cover', 'Mid wicket'), say: 'Waits for the edge. Bowl fast.' },
  { id: 'spin', name: 'Spin', p: at('First slip', 'Short leg', 'Mid wicket', 'Long on'), say: 'Catchers by the bat. Bowl spin.' },
  { id: 'deep', name: 'Stop fours', p: at('Deep cover', 'Deep mid wicket', 'Long off', 'Long on'), say: 'Everyone back. Gives singles, saves fours.' },
  { id: 'off', name: 'Off side', p: at('Third man', 'Point', 'Cover', 'Mid off'), say: 'Bowl it wide of the off stump.' },
  { id: 'leg', name: 'Leg side', p: at('Fine leg', 'Square leg', 'Mid wicket', 'Long on'), say: 'Bowl it at the legs.' },
];

// the same six fields for a keeper and nine fielders
const FULL = {
  even: at('Keeper', 'First slip', 'Third man', 'Point', 'Cover', 'Mid off', 'Mid on', 'Mid wicket', 'Deep square leg', 'Long on'),
  attack: at('Keeper', 'First slip', 'Second slip', 'Gully', 'Point', 'Cover', 'Mid off', 'Mid on', 'Mid wicket', 'Fine leg'),
  spin: at('Keeper', 'First slip', 'Short leg', 'Silly point', 'Cover', 'Mid off', 'Mid on', 'Mid wicket', 'Deep square leg', 'Long on'),
  deep: at('Keeper', 'Third man', 'Deep point', 'Deep cover', 'Long off', 'Long on', 'Deep mid wicket', 'Deep square leg', 'Fine leg', 'Cover'),
  off: at('Keeper', 'First slip', 'Gully', 'Third man', 'Point', 'Cover', 'Extra cover', 'Mid off', 'Deep cover', 'Mid on'),
  leg: at('Keeper', 'Leg slip', 'Fine leg', 'Square leg', 'Mid wicket', 'Mid on', 'Mid off', 'Deep square leg', 'Deep mid wicket', 'Long on'),
};
// men: the places of a game with its own rules. all: there is no other field
export function fullTeam(men, all) { CREW = 10; for (const f of FIELDS) f.p = men && (all || f.id === 'even') ? men : FULL[f.id]; FIELDS[0].say = 'Someone everywhere. Good for any ball.'; }

// keeps a place inside the ropes, off the pitch and out of the way of the others
export function clean(p, others = []) {
  let [x, z] = p.map(Number);
  for (const o of others) { const d = Math.hypot(x - o[0], z - o[1]); if (d < 2.4) { const k = d > .01 ? 2.4 / d : 0; x = o[0] + (k ? (x - o[0]) * k : 2.4); z = o[1] + (z - o[1]) * k; } }
  if (Math.abs(x) < 2.6 && z < 5.5 && z > -29.5) { if (z > 3) z = 5.5; else x = x < 0 ? -2.6 : 2.6; }
  const r = Math.hypot(x, z - CZ), m = R - 1.2; if (r > m) { x *= m / r; z = CZ + (z - CZ) * m / r; }
  return [Math.round(x * 10) / 10, Math.round(z * 10) / 10];
}
// a field from the other phone or from the store: a good place for everyone, or nothing
export const fieldOf = (f) => Array.isArray(f) && f.length === CREW && f.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) ? f.map((p) => clean(p)) : null;
export const presetOf = (f) => FIELDS.find((k) => k.p.every((p, i) => Math.hypot(p[0] - f[i][0], p[1] - f[i][1]) < .2));

// get(): the field now. set(field): called with every change. Returns { open, close }; close() is true when the sheet was open
export function fielding(o) {
  const { get, tap, done, hard = false } = o, set = (f) => o.set(f);
  document.head.insertAdjacentHTML('beforeend', `<style>#fld{background:#101b2ac9;justify-content:center;z-index:5}#fld .sheet{padding:14px 12px 12px;max-height:100%;overflow-y:auto;overscroll-behavior:contain}#fld p{margin:3px 4px 7px;min-height:1.25em;font-weight:700}
#fMap{display:block;width:min(100%,calc(100vh - 330px - var(--sb)));min-width:232px;margin:0 auto;touch-action:none;user-select:none;-webkit-user-select:none}#fMap g{cursor:grab;outline:none}#fMap g:focus-visible .ring{stroke:var(--y);stroke-width:1.3}#fMap text{font:800 2.5px Baloo;text-anchor:middle;fill:#fff6e4;stroke:#1b1a2b;stroke-width:.8px;paint-order:stroke;stroke-linejoin:round;pointer-events:none}#fMap .on .ring{fill:#ffcf2e}#fMap.many g text{font-size:2px;stroke-width:.65px}#fMap.many .hide:not(.on):not(:focus) text{display:none}#fMap .soft{fill:#fff6e4;opacity:.8;font-size:2.2px}
.fl{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:9px 0}.fl button{height:44px;border:3px solid var(--ink);border-radius:13px;background:#fff;font:800 16px/1 Baloo;color:var(--ink);padding:2px 2px 0}.fl [aria-pressed=true]{background:var(--t)}#fld .go{font-size:26px;padding:8px 34px 5px}.fl button:focus-visible{outline:4px solid var(--y)}
#fldB{pointer-events:auto;display:none;align-items:center;gap:5px;height:46px;border:2.5px solid var(--ink);border-radius:13px;background:var(--y);font:800 17px/1 Baloo;color:var(--ink);padding:0 11px 0 8px}#fldB.on{display:flex}#map:has(+#fldB.on){pointer-events:auto;cursor:pointer}#fldB svg{width:24px;height:24px}
@media(max-height:480px){#fld .sheet{display:grid;grid-template-columns:auto 1fr;gap:0 14px;padding:8px 14px;align-items:center}#fMap{grid-row:1/5;width:calc(100vh - 62px);min-width:0}#fld p{margin:0;font-size:15px}.fl{grid-template-columns:1fr 1fr;margin:4px 0}.fl button{height:38px;font-size:15px}#fld .go{font-size:23px;padding:6px 20px 3px}#fldB{height:40px;margin:-48px 98px 0 0}}</style>`);
  const [g1, g2] = hard ? ['#a9a596', '#b7b3a3'] : ['#6fae4a', '#7dbb55'];
  $('own').insertAdjacentHTML('afterend', `<div id="fld" class="panel" role="dialog" aria-labelledby="fH"><div class="sheet"><svg id="fMap" viewBox="-28 -36 56 56" role="group" aria-label="The ground from above"><circle cx="0" cy="${CZ}" r="27.4" fill="#1b1a2b"/><circle cx="0" cy="${CZ}" r="26.6" fill="${g1}"/><circle cx="0" cy="${CZ}" r="17" fill="${g2}"/><circle cx="0" cy="${CZ}" r="25.4" fill="none" stroke="#fff6e4" stroke-width=".5" stroke-dasharray="1.6 1"/><rect x="-1.6" y="-18.400" width="3.200" height="19.800" rx=".5" fill="#e2b26e"/><path d="M-1.300 -1.200h2.600M-1.300 -16h2.600" stroke="#fff" stroke-width=".35"/><path d="M-.5 0h1M-.5 -17.200h1" stroke="#1b1a2b" stroke-width=".9"/><text class="soft" x="-20.500" y="6.500">Leg side</text><text class="soft" x="20.500" y="6.500">Off side</text><circle cx="-.7" cy="-1.300" r="1.250" fill="#35d6c9" stroke="#1b1a2b" stroke-width=".5"/><circle cx=".8" cy="-20.500" r="1.500" fill="#ff5a3c" stroke="#1b1a2b" stroke-width=".5"/><text x=".5" y="4.500">Batter</text><text x=".8" y="-23">Bowler</text></svg>
<div><h3 id="fH">Set your field</h3><p id="fSay" role="status"></p></div><div class="fl" role="group" aria-label="Ready fields">${FIELDS.map((f) => `<button value="${f.id}">${f.name}</button>`).join('')}</div><button id="fGo" class="go">Done</button></div></div>`);
  $('map').insertAdjacentHTML('afterend', '<button id="fldB"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500" fill="#fff6e4" stroke="#1b1a2b" stroke-width="2.400"/><path d="M12 8v8" stroke="#b5772c" stroke-width="3"/><circle cx="7" cy="10" r="1.900" fill="#ee4630"/><circle cx="17" cy="10" r="1.900" fill="#ee4630"/><circle cx="12" cy="4.500" r="1.900" fill="#ee4630"/></svg>Field</button>');
  if (CREW > 4) { $('fMap').classList.add('many'); const b = [...$('fMap').querySelectorAll('text')].find((t) => t.textContent === 'Batter'); b.setAttribute('x', -5.6); b.setAttribute('y', -.6); }
  const svg = $('fMap'), men = Array.from({ length: CREW }, (_, i) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.innerHTML = '<circle r="4" fill="transparent"/><circle class="ring" r="2" fill="#ff5a3c" stroke="#1b1a2b" stroke-width=".7"/><path d="M-1 .2a1 1 0 012 0z" fill="#fff6e4"/><text></text>'; svg.append(g);
    g.addEventListener('pointerdown', (e) => { e.preventDefault(); if (held) return; held = { i, id: e.pointerId }; svg.setPointerCapture(e.pointerId); g.classList.add('on'); g.focus({ preventScroll: true }); tap(); });
    g.addEventListener('keydown', (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); const f = get(), p = f[i]; let k = 1, q; do q = [p[0] + d[0] * k, p[1] + d[1] * k]; while (Math.abs(q[0]) < 2.6 && q[1] < 5.5 && q[1] > -29.5 && ++k < 9); move(i, q); } }); return g; });
  let held = null;
  const draw = () => { const f = get(), k = presetOf(f), up = [];
    f.forEach(([x, z], i) => { const n = nameOf([x, z]), w = n.length * (CREW > 4 ? .5 : .62), over = up.some((q) => Math.abs(q.x - x) < q.w + w && Math.abs(q.y - (z + 4.6)) < 2.5) || (Math.abs(x) < w + 3 && Math.abs(z + 4.6 - 3.9) < 2), y = over ? z - 2.8 : z + 4.6, busy = CREW > 4 && (up.some((q) => Math.abs(q.x - x) < q.w + w && Math.abs(q.y - y) < 2) || f.some((q, k) => k !== i && Math.abs(q[0] - x) < w + 1.4 && Math.abs(q[1] - (y - .7)) < 2.4)); men[i].classList.toggle('hide', busy); if (!busy) up.push({ x, y, w }); men[i].setAttribute('transform', `translate(${x} ${z})`); men[i].setAttribute('aria-label', `${n}. Arrow keys move this fielder.`); const t = men[i].lastChild; t.textContent = n; t.setAttribute('x', Math.max(-26.5 + w - x, Math.min(26.5 - w - x, 0))); t.setAttribute('y', y - z); });
    $('fSay').textContent = k ? k.say : 'Your own field.'; for (const b of $('fld').querySelectorAll('.fl button')) b.setAttribute('aria-pressed', b.value === k?.id); };
  const move = (i, p) => { const f = get().map((q) => [...q]); f[i] = clean(p, f.filter((_, k) => k !== i)); set(f); draw(); };
  svg.addEventListener('pointermove', (e) => { if (!held || e.pointerId !== held.id) return; const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); move(held.i, [q.x, q.y]); });
  for (const t of ['pointerup', 'pointercancel']) svg.addEventListener(t, (e) => { if (e.pointerId !== held?.id) return; men[held.i].classList.remove('on'); held = null; });
  for (const b of $('fld').querySelectorAll('.fl button')) b.onclick = () => { tap(); set(FIELDS.find((f) => f.id === b.value).p.map((q) => [...q])); draw(); };
  const close = () => { if (!$('fld').classList.contains('show')) return false; $('fld').classList.remove('show'); held = null; done(); return true; };
  $('fGo').onclick = () => { tap(); close(); }; $('fld').addEventListener('click', (e) => { if (e.target === $('fld')) close(); });
  $('fld').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  return { open() { draw(); $('fSay').textContent = 'Drag a player, or pick a ready field.'; $('fld').classList.add('show'); $('fGo').focus({ preventScroll: true }); }, close };
}
