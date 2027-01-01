// The way through the game, the same for every match: home, then the ground, then the match (everything you can choose, in one place), then play.
// A ground needs its own page load, so what comes next is written into the name of the window and read again after the load.
import { FORMATS } from './rulebook.js';
const $ = (i) => document.getElementById(i), some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`, esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const PLACES = [['village', 'Village'], ['city', 'City car park'], ['flats', 'The flats'], ['school', 'School ground'], ['street', 'Main road']];
const STADIUMS = [['london', 'London'], ['melbourne', 'Melbourne'], ['capetown', 'Cape Town'], ['dharamshala', 'Dharamshala']];
export const LANKA = [['galle', 'Galle'], ['khettarama', 'Khettarama'], ['pallekele', 'Pallekele'], ['dambulla', 'Dambulla']];      // only in Village Life
const OWN = Object.entries(FORMATS).map(([k, f]) => [k, f.name]), NAME = Object.fromEntries([...PLACES, ...STADIUMS, ...LANKA, ...OWN, ['moon', 'The moon']]);
const kindOf = (g) => FORMATS[g] ? g : g === 'moon' || PLACES.some((p) => p[0] === g) ? 'village' : 'stadium';

// ---------- what comes after a page load. g: the ground, s: match, friends, resume or home, n: a line for the home screen
export const STEP = (() => {
  const was = window.name, old = /^ground:(\w+)$/.exec(was); if (!/^(cricket|ground):/.test(was)) return {}; window.name = '';
  try { const q = old ? { g: old[1], s: 'match' } : JSON.parse(was.slice(8)); return Object.hasOwn(NAME, q.g) && !(window.WORLD && LANKA.some((l) => l[0] === q.g)) ? q : {}; } catch { return {}; }
})();
export function go(g, s, n = '') {
  window.name = 'cricket:' + JSON.stringify({ g, s, n }); if (/[?&](room|duo)\b/.test(location.search)) history.replaceState(null, '', location.pathname + (window.WORLD ? '?world' : ''));
  $('load').classList.remove('gone'); setTimeout(() => location.reload(), 120);
}
// every choice for a match. Home always starts from the beginning; what belongs to the player (name, runs, shirts, sounds) stays
export const forget = (store) => { for (const k of ['own', 'rules', 'povers', 'crew', 'ground', 'ownwind', 'field', 'field11', 'field-test', 'field-indoor']) store.set(k, null); };

const pic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#1b1a2b" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const EAR = pic('<path d="M4 9v6h4l5 4V5L8 9z" fill="#ffc61e"/><path d="M16.500 8.500a5 5 0 010 7M19 6a8.500 8.500 0 010 12"/>'), BIRD = pic('<path d="M3 14q5 1 7-4 2-5 7-4l4-1-2 4q0 8-8 9H7z" fill="#5fe0cf"/><path d="M16 9h.1M10 18v3M13 18v3"/>'), WIND = pic('<path d="M3 9h11a3 3 0 10-3-3M3 13h15a3 3 0 11-3 3M3 17h7a2.500 2.500 0 11-2.500 2.500"/>'), BUZZ = pic('<rect x="8" y="4" width="8" height="16" rx="2" fill="#ffa8d8"/><path d="M4.500 8.500v7M1.500 10.500v3M19.500 8.500v7M22.500 10.500v3"/>'), LOCK = pic('<rect x="5" y="11" width="14" height="9" rx="2.500" fill="#1b1a2b"/><path d="M8 11V8a4 4 0 018 0v3"/>'), BACK = '<path d="M14.500 5l-7 7 7 7" stroke-width="3.200"/>';
// how many overs can be chosen, and how many runs an over can give at most
const LONG = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50], KIND = { village: { overs: LONG, o: 2, most: 36 }, stadium: { overs: LONG, o: 5, most: 36 }, indoor: { overs: [4, 8, 12, 16], o: 16, most: 24 }, test: {} }, MOST = 1000;

// sound: { on, flip() }. shake: the vibration, { can, on, flip() }. quiet(on): silences the birds, the traffic and the crowd. goal(bowl): the target of the level. start(bowl, own): play.
// resume(): go on with the saved match of this page. leave(): the way home from another ground
export function journey({ store, ground, tap, sound, shake, quiet, goal, rules, start, resume, leave, showRules, friends }) {
  const kind = kindOf(ground), K = KIND[kind], up = { o: K.o, set: false, t: 0 }; let mode = 'solo';
  document.head.insertAdjacentHTML('beforeend', `<style>
#jr{background:#101b2ae0;justify-content:center;z-index:4;padding:calc(10px + var(--st)) 10px calc(10px + var(--sb))}body:has(#jr.show) #menu{visibility:hidden}
#jr .sheet{display:flex;flex-direction:column;width:min(430px,100%);max-height:100%;padding:0;overflow:hidden;text-align:left}
.jh{display:grid;grid-template-columns:44px 1fr 44px;align-items:center;padding:10px 12px 8px;border-bottom:3px solid var(--ink)}.jh h3{text-align:center;font-size:29px!important;padding-top:4px}.jh span{font:800 13px/1.1 Baloo;text-align:right;opacity:.75}
.bk{flex:none;width:44px;height:44px;padding:0;border:3px solid var(--ink);border-radius:13px;background:#fff;display:grid;place-items:center}.bk svg{width:24px;height:24px}
.jb{overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:10px 14px 12px;min-height:0}.jb h4{margin:12px 0 0;font:400 23px/1 Bangers;letter-spacing:.5px}.jb h4:first-child{margin-top:2px}.jf{padding:10px 14px 14px;border-top:3px solid var(--ink);display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:10px}.jf:empty,.jf [hidden]{display:none}
#jr .jf .go{margin:0;font-size:29px;padding:9px 6px 5px;border-radius:16px;box-shadow:0 4px 0 var(--ink)}.jf small{display:block;font:800 14.500px/1.2 Baloo;letter-spacing:0}
.gl{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin:9px 0 4px}.gl button{display:block;background:#fff;border:3.5px solid var(--ink);border-radius:15px;padding:0;overflow:hidden;font:800 16px/1 Baloo;color:var(--ink);touch-action:manipulation}.gl img{display:block;width:100%;height:auto;aspect-ratio:1.75;object-fit:cover;border-bottom:3px solid var(--ink)}.gl b{display:block;padding:8px 2px 5px}.gl .w2{grid-column:1/-1}.gl .w2 img{aspect-ratio:2.4;max-height:170px;object-position:50% 45%}
.jp{position:relative;border:3px solid var(--ink);border-radius:15px;overflow:hidden;height:92px}.jp img{width:100%;height:100%;object-fit:cover;display:block}.jp b{position:absolute;left:8px;bottom:7px;background:var(--ink);color:var(--y);font:400 23px/1 Bangers;border-radius:10px;padding:7px 11px 3px;letter-spacing:.4px}.jp i{position:absolute;right:8px;top:8px;font:800 13px/1 Baloo;background:var(--cream);border:2.5px solid var(--ink);border-radius:9px;padding:5px 8px 3px}
.rw{margin-top:10px}.rw>label{display:block;font:800 15.500px/1.2 Baloo;margin:0 2px 4px}.rw small{display:block;font:600 14px/1.25 Baloo;margin:5px 3px 0}.rw small.bad{color:#b3261e;font-weight:800}
.lk2{display:flex;align-items:center;gap:8px;height:42px;padding:2px 12px 0;border:3px solid #1b1a2b55;border-radius:13px;background:#e6dcc4;font:800 16px/1 Baloo}.lk2 svg{width:19px;height:19px;margin-top:-3px}
.sg2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.sg2 button{height:42px;border:3px solid var(--ink);border-radius:13px;background:#fff;font:800 16px/1 Baloo;padding:2px 4px 0;white-space:nowrap}.sg2 [aria-pressed=true]{background:var(--t)}
#jr .step{gap:8px;grid-template-columns:54px 1fr 54px}#jr .step button{height:42px;border-width:3px;border-radius:13px;font-size:26px}#jr .step span{text-align:center;font-size:25px}#jr .step input{width:100%;height:42px;border:3px solid var(--ink);border-radius:13px;background:#fff;color:var(--ink);text-align:center;font:400 26px/1 Bangers;letter-spacing:1px;user-select:text;-webkit-user-select:text;touch-action:manipulation}.sg2+.step{margin-top:8px}
.tgs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;pointer-events:auto}.tgs button{display:grid;justify-items:center;border:3px solid var(--ink);border-radius:14px;background:#d3cab7;padding:6px 2px 4px;font:800 14.500px/1.15 Baloo}.tgs svg{width:26px;height:26px}.tgs small{margin:0;font:800 13px/1.15 Baloo}.tgs [aria-checked=true]{background:var(--t)}.tgs button:disabled{opacity:.6;cursor:default}#paused .tgs{grid-template-columns:repeat(3,1fr);width:min(280px,80vw)}
.jb details{margin-top:12px;border:3px solid var(--ink);border-radius:14px;background:#fff;overflow:hidden}.jb summary{list-style:none;cursor:pointer;font:800 16px/1 Baloo;padding:12px 13px 9px;display:flex;justify-content:space-between}.jb summary::-webkit-details-marker{display:none}.jb summary::after{content:"+";font:800 24px/.7 Baloo}.jb details[open] summary::after{content:"\\2212"}
.jb ul{list-style:none;margin:0;padding:2px 12px 6px;font-size:15px;line-height:1.22}.jb li{display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:center;padding:6px 0;border-top:2px solid #1b1a2b1c}.jb li svg{width:34px;height:34px}.jb li b{display:block;font-weight:800}.jb ul.kc{background:#fff;border:3px solid var(--ink);border-radius:14px;margin-top:8px}.jb ul.kc li:first-child{border:0}.jb p{margin:6px 3px;line-height:1.3}.jb p.ky{font-size:14.500px;margin:8px 12px}@media(hover:none){.jb .ky{display:none}}
.cd{display:grid;grid-template-columns:1fr auto;gap:8px;background:#ffd3ea;border:3px solid var(--ink);border-radius:15px;padding:8px 10px 10px}.cd label{grid-column:1/-1;font:800 15px/1.1 Baloo}.cd input{min-width:0;height:42px;border:3px solid var(--ink);border-radius:13px;background:#fff;color:var(--ink);font:800 19px/1 Baloo;letter-spacing:3px;text-transform:uppercase;padding:0 12px;user-select:text;-webkit-user-select:text;touch-action:auto}.cd button{height:42px;border:3px solid var(--ink);border-radius:13px;background:var(--t);font:400 22px/1 Bangers;padding:3px 18px 0}
#jr button:focus-visible{outline:4px solid var(--r);outline-offset:-1px}
@media(max-height:480px){#jr{padding:6px}#jr .sheet{width:min(780px,100%)}.jh{padding:4px 10px}.jh .bk{height:36px}.jh h3{font-size:24px!important}.jb{padding:6px 12px 8px}.gl{grid-template-columns:repeat(5,1fr)}.gl .w2{grid-column:span 2}.gl .w2 img{aspect-ratio:1.75}.jp{height:52px}.jp b{bottom:6px;font-size:20px}.jp i{top:8px}.rw{margin-top:6px}.rw>label{margin-bottom:2px}.lk2,.sg2 button,#jr .step button,#jr .step input{height:36px}.tgs button{padding:3px 2px 2px}.tgs svg{width:22px;height:22px}#jr #paused .tgs{margin:0}.two2{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}.jf{padding:6px 12px 9px}#jr .jf .go{font-size:23px;padding:6px 6px 3px}.jf small{display:inline;margin-left:8px;font-size:14px}}
</style>`);
  const box = $('jr'), title = $('jT'), body = $('jB'), nr = $('jN'), wind = kind === 'stadium', luna = ground === 'moon';
  const set = (s) => { box.dataset.s = s; box.classList.add('show'); body.scrollTop = 0; $('jF').hidden = s !== 'match'; $('jF').style.display = s === 'match' ? '' : 'none'; };
  const shut = () => box.classList.remove('show'), svgBack = pic(BACK); $('jX').innerHTML = svgBack;

  // ---------- first the ground
  function grounds(m = mode) {
    mode = m; const tiles = (l) => `<div class="gl">${l.map(([k, n]) => `<button value="${k}"><img src="art/ground-${k}.webp" alt="" width="360" height="240"><b>${n}</b></button>`).join('')}</div>`, duo = m === 'friends';
    title.textContent = 'Choose your ground'; nr.textContent = '1 of 2'; set('ground'); const moon = '<h4>Out of this world</h4><div class="gl"><button value="moon" class="w2"><img src="art/ground-moon.webp" alt="" width="720" height="300"><b>The moon</b></button></div>';
    body.innerHTML = `${duo ? '<div class="cd"><label for="jC">Did a friend send you a code?</label><input id="jC" maxlength="7" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go"><button id="jJ">Join</button></div>' : `<h4>Small games</h4><div class="gl"><button value="throw" class="w2"><img src="art/ground-throw.webp" alt="" width="720" height="300"><b>Throw and catch</b></button></div>${moon}<h4>Indoor and Test</h4>${tiles(OWN)}`}<h4>Village grounds</h4>${tiles(PLACES)}<h4>International stadiums</h4>${tiles(window.WORLD ? STADIUMS : [...STADIUMS, ...LANKA])}`;
    for (const b of body.querySelectorAll('.gl button')) b.onclick = () => { tap(); if (b.value === ground) return next(); go(b.value, duo ? 'friends' : 'match'); };
    if (duo) { const join = () => { const c = $('jC').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) { $('jC').previousElementSibling.textContent = 'The code has 5 letters or numbers.'; return; } tap(); location.search = `?room=${c}${window.WORLD ? '&world' : ''}`; }; $('jJ').onclick = join; $('jC').onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') join(); }; }
  }
  function next() { if (mode === 'friends') { shut(); friends(kind === 'stadium'); } else match(); }

  // ---------- then the match: every choice in one place, in the same order for every ground
  const most = () => Math.min(MOST, K.most * up.o), normal = (bowl) => { if (up.o === 2) return goal(bowl); const r = Math.min(12, 12 * (5 / up.o) ** .27) * (rules() ? 1.15 : 1); return Math.max(1, Math.round(up.o * r / 5) * 5) + (bowl ? 1 : 0); };
  const runs = (bowl) => up.set ? up.t : normal(bowl);
  function match() {
    mode = 'solo'; title.textContent = 'Your match'; nr.textContent = '2 of 2'; set('match'); const F = FORMATS[ground], locked = (t) => `<div class="lk2">${LOCK}<span>${t}</span></div>`, two = (id, a, b, on) => `<div class="sg2" id="${id}"><button value="0" aria-pressed="${!on}">${a}</button><button value="1" aria-pressed="${on}">${b}</button></div>`;
    const TYPE = { village: 'Village ground', stadium: 'International stadium', indoor: 'Its own rules', test: 'Its own rules' }[kind], AT = luna ? 'One sixth of the gravity' : TYPE;
    body.innerHTML = `<div class="two2"><div><div class="jp"><img src="art/ground-${ground}.webp" alt=""><b>${NAME[ground]}</b><i>${AT}</i></div>
<div class="rw"><label>Rules</label>${luna ? locked('International') : kind === 'village' ? two('jR', 'Village', 'International', rules()) : locked({ stadium: 'International', indoor: 'International indoor cricket', test: 'Real Test match' }[kind])}</div>
<div class="rw"><label>Overs</label>${kind === 'test' ? locked('5 days, 90 overs a day') : `<div class="step"><button id="oLess" aria-label="Fewer overs">&minus;</button><span id="oN" role="status"></span><button id="oMore" aria-label="More overs">+</button></div>`}</div></div><div>
<div class="rw"><label>Score to win</label>${kind === 'test' ? locked('Two innings for each side') : `${two('jS', kind === 'village' ? 'Normal' : 'Both teams bat', 'Set my own', up.set)}<div class="step" id="jT2"><button id="tLess" aria-label="Lower score">&minus;</button><input id="oT" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" enterkeyhint="done" aria-label="Score to win"><button id="tMore" aria-label="Higher score">+</button></div><small id="oSay" role="status"></small>`}</div>
<div class="rw"><label>Settings</label><div class="tgs" id="jW"></div></div>
<details${F ? ' open' : ''}><summary>How the rules work</summary><ul id="jL"></ul><p class="ky">${$('keysT').textContent}</p></details></div></div>`;
    switches($('jW'), true); const act = (id, f) => { const b = $(id); if (b) b.onclick = (e) => { tap(); f(e.target.closest('button')); draw(); }; };
    act('jR', (b) => { if (b) store.set('rules', b.value === '1' ? 'international' : 'village'); showRules(); }); act('jS', (b) => { if (!b) return; const on = b.value === '1'; if (on && !up.set) up.t = kind === 'village' ? normal(false) : Math.round(up.o * ({ indoor: 7 }[kind] ?? (up.o > 15 ? 7 : 9)) / 5) * 5 || 5; up.set = on; });
    const L = K.overs, at = () => L.indexOf(up.o); act('oLess', () => { up.o = L[Math.max(0, at() - 1)]; }); act('oMore', () => { up.o = L[Math.min(L.length - 1, at() + 1)]; });
    const by = () => up.t >= 200 ? 10 : 5; act('tLess', () => { up.t = Math.max(1, Math.ceil(up.t / by()) * by() - by()); }); act('tMore', () => { up.t = Math.min(most(), Math.floor(up.t / by()) * by() + by()); });
    const T = $('oT'); if (T) { T.oninput = () => { const v = T.value.replace(/\D/g, '').slice(0, 4); if (v !== T.value) T.value = v; up.t = +v; draw(true); }; T.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') T.blur(); }; }
    draw();
  }
  function draw(typing) {
    const press = (id, on) => $(id)?.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', (b.value === '1') === on)); press('jR', rules()); press('jS', up.set);
    $('jL').innerHTML = FORMATS[ground] ? FORMATS[ground].rules.map(([i, a, b]) => `<li>${i}<span><b>${a}</b>${b}</span></li>`).join('') : list(rules()); let bad = false;
    if (kind !== 'test') {
      bad = up.set && (!up.t || up.t > most()); $('oN').textContent = some(up.o, 'over'); $('oLess').disabled = up.o === K.overs[0]; $('oMore').disabled = up.o === K.overs.at(-1); $('jT2').style.display = up.set ? '' : 'none'; if (!typing) $('oT').value = up.t || ''; $('tLess').disabled = up.t <= 1; $('tMore').disabled = up.t >= most();
      const per = (up.t / up.o).toFixed(1).replace('.0', ''), w = kind === 'village' ? `, ${clamp(up.o + 1, 3, 10)} wickets` : ''; $('oSay').classList.toggle('bad', bad);
      $('oSay').textContent = bad ? `Choose a score from 1 to ${most()}.` : up.set ? `${per} runs an over${w}.` : kind === 'village' ? up.o === 2 ? 'It goes up each time you win.' : `The usual score for ${some(up.o, 'over')}${w}.` : `First the toss, then ${some(up.o, 'over')} for each team.`;
    }
    const both = kind === 'village' || up.set, a = $('play'), b = $('playB'); b.hidden = !both; a.disabled = b.disabled = bad; a.firstChild.textContent = both ? 'Bat' : 'Start match';
    $('lvA').textContent = both ? `Chase ${runs(false)}` : 'The toss comes first'; $('lvB').textContent = `Defend ${runs(true) - 1}`;
  }
  const list = (intl) => [...$('ruleT').children].filter((l) => !l.classList.contains(intl ? 'v' : 'i')).map((l) => `<li>${l.innerHTML}</li>`).join('');
  for (const [id, bowl] of [['play', false], ['playB', true]]) $(id).onclick = () => {
    tap(); shut(); if (kind === 'village') { store.set('own', { on: up.set || up.o !== 2, t: runs(bowl), o: up.o }); start(bowl); } else start(bowl, { o: up.o, t: up.set ? up.t : 0, side: bowl ? 'they' : 'me' });
  };

  // ---------- the switches: on the match screen, and all but the wind also while the match waits
  const all = []; let off = store.get('quiet', false);
  function switches(at, more) {
    const T = [['Sound', EAR, () => sound.on, () => sound.flip()], ['Noise', BIRD, () => !off, () => { off = !off; store.set('quiet', off); quiet(off); }], ['Vibrate', BUZZ, () => shake.on, () => shake.flip(), !shake.can, shake.can ? '' : 'Not here']];
    if (more) T.push(['Wind', WIND, () => kind === 'test' || wind && !store.get('ownwind', false), () => store.set('ownwind', !store.get('ownwind', false)), !wind, { test: 'Always on', indoor: 'Indoors', village: luna ? 'No air' : 'Calm' }[kind]]);
    at.replaceChildren(...T.map(([n, i, on, flip, lock, say]) => { const b = document.createElement('button'), show = () => { b.setAttribute('aria-checked', on()); b.lastChild.textContent = say || (on() ? 'On' : 'Off'); }; b.setAttribute('role', 'switch'); b.innerHTML = `${i}<span>${n}</span><small></small>`; b.disabled = !!lock; b.onclick = () => { flip(); tap(); redraw(); }; show(); all.push(show); return b; }));
  }
  const redraw = () => all.forEach((f) => f());
  { const d = document.createElement('div'); d.className = 'tgs'; $('resume').after(d); switches(d); }

  // ---------- how to play
  function help() { title.textContent = 'How to play'; nr.textContent = ''; set('help'); body.innerHTML = `<h4>In a match</h4><ul class="kc">${['Push the stick to aim. Further is harder.', 'Tap a shot when the yellow ring closes.', 'After the hit, tap Run. Keep tapping to sprint.', 'The arrows move your batter to cover the wicket.'].map((t, i) => `<li><b style="font:400 26px/1 Bangers;text-align:center">${i + 1}</b><span>${t}</span></li>`).join('')}</ul><h4>Village rules</h4><ul class="kc">${list(false)}</ul><h4>International rules</h4><ul class="kc">${list(true)}</ul><p>Indoor cricket and the Test match have their own rules. You see them before you start.</p><p class="ky">${$('keysT').textContent}</p>`; }

  // ---------- home: matches that were not finished
  const SAVES = [['test', () => 'test'], ['pro', (s) => s.ground], ['indoor', () => 'indoor'], ['going', (s) => s.ground || 'village']];
  function saved() {
    return SAVES.flatMap(([k, g]) => { const s = store.get(k, null); if (!s) return []; const at = g(s); if (!Object.hasOwn(NAME, at)) return []; if (k === 'going') return s.own && s.balls < s.total && s.wk < s.wkts && s.runs < s.target ? [[at, `${s.runs} for ${s.wk}, ${s.total - s.balls} balls left`]] : []; const I = s.inn?.at?.(-1); return s.v === 1 && I && !s.over ? [[at, `${k === 'test' ? `Day ${s.day}, ` : ''}${I.side === 'me' ? 'you' : 'they'} ${I.runs} for ${I.wk}`]] : []; }).slice(0, 2);
  }
  function home() { shut(); mode = 'solo'; $('goOns').replaceChildren(...saved().map(([g, t]) => { const b = document.createElement('button'); b.className = 'tl on'; b.innerHTML = `${pic('<path d="M7 4l13 8-13 8z" fill="#fff"/>')}<span><b>Continue: ${NAME[g]}</b><small>${esc(t)}</small></span>`; b.onclick = () => { tap(); if (g === ground) resume(); else go(g, 'resume'); }; return b; })); }
  // one step back. True when there was one
  function back() {
    if (!box.classList.contains('show')) return false; const s = box.dataset.s; if (s === 'match') grounds('solo'); else if (ground !== 'village') leave(); else shut(); return true;
  }
  $('jX').onclick = () => { tap(); back(); }; box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') back(); });
  $('goPlay').onclick = () => { tap(); grounds('solo'); }; $('howGo').onclick = () => { tap(); help(); }; $('duoGo').onclick = () => { tap(); grounds('friends'); };
  // every sheet has its way back in the same corner
  for (const i of ['bX', 'kX', 'dX', 'cX', 'abX', 'socX']) { const b = $(i), s = b?.closest('.sheet,#abt'); if (!b) continue; b.className = 'bk'; b.setAttribute('aria-label', b.textContent || 'Back'); b.innerHTML = svgBack; s.prepend(b); }
  return { back, home, shut, grounds, match, redraw, get friends() { return mode === 'friends'; }, set friends(v) { mode = v ? 'friends' : 'solo'; }, begin() { const s = STEP.s; if (s === 'match') match(); else if (s === 'friends') { mode = 'friends'; next(); } else if (s === 'resume') resume(); } };
}
