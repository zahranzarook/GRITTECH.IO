// Serious cricket, only for the famous grounds: toss, pitch, wind, two full innings, a batter who settles, bowlers who get
// tired, a ball that ages, umpire reviews and a match summary. The rules and the sheets are here; cricket.js plays the balls.
import { sum, totals } from './scoresheet.js';
const $ = (i) => document.getElementById(i), rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, pickOne = (a) => a[Math.random() * a.length | 0];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), some = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

// ---------- the pitch and the weather. pace, spin, runs: the bars on the toss sheet. seam: how much a fast ball moves off the
// ground, turn: how much a spinner turns it, rest: how high it bounces, ease: how well it comes on to the bat
export const PITCH = {
  green: { name: 'Green pitch', pace: .86, spin: .28, runs: .45, seam: 1.5, turn: .72, rest: .025, ease: .97, col: '#7fa04a', dab: '#4f7f30', marks: 260 },
  dry: { name: 'Dry pitch', pace: .32, spin: .90, runs: .50, seam: .4, turn: 1.30, rest: -.03, ease: .97, col: '#c98f56', dab: '#7d5230', marks: 60 },
  flat: { name: 'Flat pitch', pace: .48, spin: .40, runs: .90, seam: .35, turn: .90, rest: 0, ease: 1.07, col: '#ecdcae', dab: '#cdb98a', marks: 30 },
  hard: { name: 'Hard pitch', pace: .80, spin: .35, runs: .66, seam: .8, turn: .85, rest: .045, ease: 1.01, col: '#dcc9a0', dab: '#a8946a', marks: 70 },
};
const USUAL = { london: ['green', 'green', 'flat', 'dry'], melbourne: ['hard', 'hard', 'flat', 'green'], capetown: ['green', 'hard', 'hard', 'dry'], dharamshala: ['green', 'hard', 'flat', 'dry'], galle: ['dry', 'dry', 'dry', 'flat'], khettarama: ['dry', 'dry', 'flat', 'flat'], pallekele: ['green', 'flat', 'hard', 'dry'], dambulla: ['dry', 'dry', 'hard', 'green'] };
const BREEZE = { capetown: [14, 32], london: [6, 22], melbourne: [8, 26], dharamshala: [5, 20], galle: [12, 28], khettarama: [8, 22], pallekele: [5, 18], dambulla: [10, 28] };
// luck: the same seed gives every phone of a team match the same day
// calm: the player switched the wind off
export function conditions(ground, luck = Math.random, live = null, calm = false) {
  const [a, b] = BREEZE[ground] || [5, 25], days = USUAL[ground] || Object.keys(PITCH); return { live: !calm && !!live, calm, pitch: days[luck() * days.length | 0], wind: calm ? { a: 0, k: 0 } : live || { a: lerp(-180, 180, luck()), k: lerp(a, b, luck()) }, cloud: luck() < (ground === 'london' ? .6 : .4) };
}
// the real wind at the real ground, this hour. FACES: where the batter looks, in degrees from north, as each ground is drawn here
const FACES = { london: 235, melbourne: 0, capetown: 280, dharamshala: 10, galle: 190, khettarama: 200, pallekele: 0, dambulla: 0 };
export const CITY = { london: 'London', melbourne: 'Melbourne', capetown: 'Cape Town', dharamshala: 'Dharamshala', galle: 'Galle', khettarama: 'Colombo', pallekele: 'Pallekele', dambulla: 'Dambulla' };
export function liveWind({ store, ground, site }) {
  let hours = null, asked = 0; const api = {
    get on() { return !store.get('ownwind', false); }, set on(v) { store.set('ownwind', !v); api.ask(); },
    async ask() {
      if (!(ground in FACES) || Date.now() - asked < 18e5) return; asked = Date.now();
      try { const r = await fetch(`${site}/wind?ground=${ground}`, { signal: AbortSignal.timeout(8000) }); if (r.ok) hours = (await r.json()).hours; else asked -= 15e5; } catch { asked -= 15e5; /* no net: the game's own wind */ }
    },
    // the hour we are in, or null when it is switched off or not known
    now(t = Date.now(), always) {
      const h = (always || api.on) && Array.isArray(hours) && hours.filter((q) => q[0] <= t && t - q[0] < 36e5).pop(); if (!h || !h.every(Number.isFinite)) return null;
      return { a: ((h[2] + 180 - FACES[ground]) % 360 + 540) % 360 - 180, k: clamp(h[1], 0, 60) };
    },
  }; api.ask(); return api;
}
// wind.a: where it blows to, seen by the batter. 0 is towards the bowler, 90 the off side. Gives metres a second
export const windVec = ({ a, k }) => { const r = a * Math.PI / 180, v = k / 3.6; return { x: Math.sin(r) * v, z: -Math.cos(r) * v }; };
export const windTo = ({ a }) => { const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180); return Math.abs(s) > .62 ? s > 0 ? 'to the off side' : 'to the leg side' : c > 0 ? 'to the bowler' : 'to the batter'; };

// ---------- the teams. The batters' names go with the look of the player: even places are men, odd ones women
const MEN = { me: ['Kavi', 'Arjun', 'Theo', 'Jonas', 'Noah', 'Sipho'], they: ['Ryan', 'Dev', 'Marco', 'Liam', 'Omari', 'Hugo'] }, WOMEN = { me: ['Maya', 'Elena', 'Priya', 'Amara', 'Lena', 'Ruth'], they: ['Sofia', 'Aisha', 'Grace', 'Mina', 'Clara', 'Tara'] };
// p: which player of the fielding side it is (their name in cricket.js)
const BOWLERS = [
  { p: 'Leo', they: 'Cole', type: 'fast', sp: 1.02, sure: 1 }, { p: 'Sam', they: 'Jack', type: 'fast', sp: .99, sure: .95 }, { p: 'Ravi', they: 'Imran', type: 'fast', sp: .95, sure: .85 },
  { p: 'Zara', they: 'Nadia', type: 'spin', sp: 1, sure: .95 }, { p: 'Tomo', they: 'Kenji', type: 'spin', sp: 1.03, sure: 1 },
];
export const WKTS = 10;
const other = (s) => s === 'me' ? 'they' : 'me', overs = (b) => `${b / 6 | 0}.${b % 6}`;

export function serious({ store, tap, ground, live, own }) {
  let P = null, I = null, crew = BOWLERS;                        // the match, and the innings being played
  const api = {
    get on() { return !!P; }, get P() { return P; }, get I() { return I; }, get bowling() { return I?.side === 'they'; },
    own: '', key: 'pro', saved() { const s = store.get(api.key, null); return s?.v === 1 && s.ground === ground && Array.isArray(s.inn) && s.inn.length && !s.over ? s : null; },
    drop() { P = I = null; draw(); }, forget() { store.set(api.key, null); },
    save() { store.set(api.key, P); },
    level: () => clamp(store.get('plevel', 2) | 0, 1, 12),
    begin(overs, first) { P = { v: 1, ground, c: api.c, overs, first, inn: [], over: false }; api.next(); },
    // want: what the match screen asked for. o: overs, t: a score to chase (0: both teams bat), side: who chases it. That score stands as an innings nobody played (set)
    want: { o: 5, t: 0, side: 'me' }, open(overs, first, t) { if (!t) return api.begin(overs, first); api.begin(overs, other(first)); P.set = t; Object.assign(I, { set: true, runs: t - 1, balls: api.total, overs: [], men: [], bowl: [] }); api.next(); },
    resume(s) { P = s; I = P.inn[P.inn.length - 1]; },
    next() {
      const side = P.inn.length ? other(P.first) : P.first, bowl = BOWLERS.map((b) => ({ p: b.p, n: side === 'they' ? b.p : b.they, balls: 0, runs: 0, wk: 0, e: 1 }));
      I = { side, runs: 0, wk: 0, balls: 0, overs: [0], men: [], at: [0, 1], on: 0, bowl, now: -1, last: -1, wheel: [], rev: { me: P.overs >= 10 ? 2 : 1, they: P.overs >= 10 ? 2 : 1 } };
      I.men.push(man(0), man(1)); P.inn.push(I); api.save();
    },
    get target() { return P.inn.length > 1 ? P.inn[0].runs + 1 : Infinity; }, get total() { return P.overs * 6; },
    get striker() { return I.men[I.at[I.on]]; },
    // ---------- how the players and the ball are doing
    get age() { return clamp(I.balls / Math.max(30, api.total), 0, 1); },
    get quota() { return Math.ceil(P.overs / 5); },
    left: (i) => api.quota - Math.ceil(I.bowl[i].balls / 6),
    can: (i) => i !== I.last && api.left(i) > 0,
    bowler: () => ({ ...crew[I.now], ...I.bowl[I.now] }),
    // is this innings over, and is there no other one to play?
    done: () => I.wk >= WKTS || I.balls >= api.total || I.runs >= api.target, ended: () => P.inn.length > 1,
    // the ball in this bowler's hand: swing and turn as a share of a perfect day, pace, and how far it misses its spot
    ball() { const b = api.bowler(), q = PITCH[P.c.pitch], f = api.age, tired = 1 - b.e; return { type: b.type, sp: b.sp * lerp(1, .89, tired), swing: lerp(1, .22, clamp(f * 1.5, 0, 1)) * (P.c.cloud ? 1.35 : .85), turn: q.turn * lerp(.80, 1.25, f), seam: q.seam * lerp(1, .6, f), rest: q.rest, miss: lerp(1, 1.9, tired) / b.sure }; },
    ease: () => PITCH[P.c.pitch].ease * lerp(.80, 1.16, api.striker.set), power: () => lerp(.93, 1.03, api.striker.set),
    // a new over: another bowler. The last overs go to the best ones
    over() { const k = I.bowl.map((_, i) => i).filter(api.can); I.now = k.sort((a, b) => worth(b) - worth(a))[0] ?? 0; draw(); },
    choose(i) { if (!api.can(i)) return; I.now = i; draw(); },
    rest() { return I.balls % 6 === 0; },
    // r: runs, out, wide. a: the direction of the shot. The strike, the new batter and the end of an over are settled here
    record(r, a) {
      const b = I.bowl[I.now], s = api.striker, runs = r.wide ? 1 : r.runs || 0; I.runs += runs; I.overs[I.overs.length - 1] += runs; b.runs += runs;
      if (r.wide) { api.save(); return; }
      const quick = clamp(10 / P.overs, .8, 2.5); I.balls++; b.balls++; s.b++; s.r += runs; s.set = clamp(s.set + (r.hit ? .045 + .022 * Math.min(4, runs) : r.beaten ? -.05 : .02) * quick, 0, 1);
      b.e = clamp(b.e - (BOWLERS[I.now].type === 'fast' ? .045 : .022) * clamp(api.quota / 2, .7, 1.2), .08, 1);
      if (runs && a !== undefined && !r.out) I.wheel.push([Math.round(a * 100) / 100, runs]);
      if (r.out) { s.out = r.out; I.wk++; if (r.out !== 'RUN OUT') b.wk++; } if (runs < 4 && runs & 1) I.on ^= 1;
      if (r.out) { const w = I.men.indexOf(s), k = I.at.indexOf(w); if (I.wk < WKTS) { I.men.push(man(I.men.length, I.men[I.at[1 - k]].g)); I.at[k] = I.men.length - 1; } I.on = k; }
      if (I.balls % 6 === 0) { I.on ^= 1; I.last = I.now; I.bowl.forEach((q, i) => { if (i !== I.now) q.e = clamp(q.e + .10, 0, 1); }); if (I.balls < api.total) I.overs.push(0); if (!P.c.live && !P.c.calm) P.c.wind.a += rnd(-14, 14); if (!P.c.live && !P.c.calm) P.c.wind.k = clamp(P.c.wind.k + rnd(-3, 3), 4, 36); }
      api.save();
    },
    // what the runs still needed ask for, a ball. The side that bats first plays for a good score
    need() { return isFinite(api.target) ? (api.target - I.runs) / Math.max(1, api.total - I.balls) : (P.overs <= 2 ? 1.6 : P.overs <= 6 ? 1.4 : P.overs <= 12 ? 1.25 : P.overs <= 25 ? 1.15 : 1) + (I.balls > api.total * .8 ? .5 : 0); },
    draw, toss, summary, review, change, close() { if (!$('chg').classList.contains('show')) return false; $('chg').classList.remove('show'); return true; },
    result() {
      const [a, b] = P.inn, tie = a.runs === b.runs, won = !tie && (a.runs > b.runs ? a : b).side === 'me', by = b.runs > a.runs ? some(WKTS - b.wk, 'wicket') : some(a.runs - b.runs, 'run');
      return { tie, win: won, title: tie ? "It's a tie!" : `${won ? 'You' : 'They'} won by ${by}` };
    },
    mode: '', see: '',
  };
  const worth = (i) => { const b = crew[i], q = PITCH[P.c.pitch]; return I.bowl[i].e * .8 + b.sure * .4 + api.left(i) * .25 + (b.type === 'fast' ? q.pace * .4 + (api.age < .3 ? .5 : 0) : q.spin * .5 + (api.age > .3 ? .25 : -.2)); };
  // g: which of the four batters' bodies. Never the one who is still batting at the other end
  function man(i, busy) { let g = i % 4; if (g === busy) g = (g + 2) % 4; const L = (g & 1 ? WOMEN : MEN)[I.side], used = I.men.filter((q) => (q.g & 1) === (g & 1)).length; return { n: L[used % L.length], g, r: 0, b: 0, set: .15 }; }

  // ---------- looks
  document.head.insertAdjacentHTML('beforeend', `<style>
.ser .pill,.ser #stand.tell{display:none!important}.ser .card{width:80px}.card.long{font-size:26px;padding-top:11px}#pad .long b{font-size:17px}.ser .card.none{display:none}
.wind{width:88px;background:var(--cream);border:2.5px solid var(--ink);border-radius:14px;text-align:center;padding:4px 0 2px;font:800 13px/1.15 Baloo;display:none}.ser .wind{display:block}#fldB{order:2}.hall .wind,.wind.calm{display:none!important}.wind svg{display:block;width:44px;height:44px;margin:0 auto 1px}.wind b{font:400 19px/1 Bangers;display:block}
#age{display:none;align-items:center;gap:6px;background:var(--cream);border:2.5px solid var(--ink);border-radius:99px;padding:2px 11px 2px 4px;font:800 14px/1.45 Baloo;margin-top:9px;width:max-content}.ser.bowls #age{display:flex}#age svg{width:28px;height:28px}
.bar{height:12px;border:2px solid var(--ink);border-radius:9px;background:#d9ccb0;overflow:hidden}.bar i{display:block;height:100%}
#form{position:absolute;left:calc(12px + var(--sl));bottom:calc(clamp(98px,27vmin,122px) + 78px + var(--sb));width:176px;background:var(--cream);border:2.5px solid var(--ink);border-radius:13px;padding:4px 10px 8px;font:800 14px/1.35 Baloo;display:none}#form.on{display:block}#form div:first-child{display:flex;justify-content:space-between;gap:6px;white-space:nowrap}#form small{display:block;font:600 13px/1.2 Baloo;margin-top:5px}.bowls #form{bottom:calc(clamp(98px,27vmin,122px) + 26px + var(--sb))}#hint.show~#form,#hint.show~#chgB{display:none}
#chgB{position:absolute;left:calc(12px + var(--sl));bottom:calc(clamp(98px,27vmin,122px) + 118px + var(--sb));height:44px;padding:1px 15px 0;border:2.5px solid var(--ink);border-radius:99px;background:var(--t);font:800 16px/1 Baloo;pointer-events:auto;display:none}#chgB.on{display:block}
@media(orientation:portrait){.ser #toast{top:calc(35% + var(--st))}}
@media(max-height:480px){.wind{position:absolute;right:112px;top:0;width:84px}#form{bottom:calc(152px + var(--sb));padding:2px 9px 6px}.bowls #form{bottom:calc(102px + var(--sb))}#chgB{left:calc(200px + var(--sl));bottom:calc(106px + var(--sb))}}
#toss,#chg,#sum{background:#101b2ac9;justify-content:center;z-index:5}#toss .sheet,#chg .sheet,#sum .sheet{max-height:100%;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:16px 16px 18px}#toss .sheet p,#sum .sheet p{margin:4px 0 0}
.lab{display:block;text-align:left;font:800 16px/1.2 Baloo;margin:13px 0 6px}.g4{display:grid;gap:8px;grid-template-columns:repeat(4,1fr)}.g2{display:grid;gap:12px;grid-template-columns:1fr 1fr;margin-top:17px}.g4 button{height:46px;border:3px solid var(--ink);border-radius:13px;background:#fff;font:800 17px/1 Baloo}.g4 [aria-pressed=true]{background:var(--t)}.g2 .go,#toss .one,#sum .hi{font-size:29px;padding:12px 6px 8px;border-radius:18px;box-shadow:0 5px 0 var(--ink)}#toss .one,#sum .hi{width:100%;margin-top:17px}
.pit{display:grid;grid-template-columns:74px 1fr;gap:12px;background:#fff;border:3px solid var(--ink);border-radius:15px;padding:9px 12px 9px 9px;align-items:center;text-align:left}.pit svg,#sum .wh svg{width:100%;height:auto}.pit.w{grid-template-columns:52px 1fr;padding:6px 12px}.pit .r{display:grid;grid-template-columns:52px 1fr;gap:8px;align-items:center;font:800 14px/1.5 Baloo}.pit b{font:400 22px/1.1 Bangers;display:block}.pit span{font:600 15px/1.25 Baloo}
.met{display:block;text-align:left;font:600 13px/1.3 Baloo;margin:5px 2px 0}.met a{color:inherit}.wind em{display:block;width:max-content;margin:1px auto 0;padding:1px 8px 0;border-radius:9px;background:var(--t);font:800 12px/1.35 Baloo}
.men{display:grid;gap:8px;margin:12px 0}.men button{display:grid;grid-template-columns:1fr 84px;gap:2px 10px;align-items:center;text-align:left;background:#fff;border:3px solid var(--ink);border-radius:14px;padding:6px 12px 5px;font:800 17px/1.2 Baloo;min-height:52px}.men small{font:600 14px/1.2 Baloo}.men [aria-pressed=true]{background:var(--y)}.men button:disabled{opacity:.5;cursor:default}
#lbw{position:absolute;inset:0;display:none;z-index:4}#lbw.show{display:block}#lbw svg{position:absolute;inset:0;width:100%;height:100%}#lbw .top{position:absolute;left:0;right:0;top:calc(16px + var(--st));text-align:center}#lbw .top b{display:inline-block;background:var(--ink);color:var(--cream);font:400 32px/1 Bangers;padding:11px 24px 7px;border-radius:14px}
#lbw .tr,#ask{position:absolute;left:calc(12px + var(--sl));right:calc(12px + var(--sr));bottom:calc(14px + var(--sb));background:var(--cream);border:4px solid var(--ink);border-radius:22px;padding:12px 14px 14px;max-width:420px;margin:0 auto}.tr h3,#ask h3{margin:0 0 8px;font:400 30px/1 Bangers;text-align:center}.tr .l{display:grid;grid-template-columns:1fr auto;border-top:2px solid #1b1a2b22;padding:6px 4px 3px;font:800 17px/1.3 Baloo}.tr em{font-style:normal;color:#fff;background:#0d7168;border-radius:9px;padding:0 12px;visibility:hidden}.tr em.r{background:#c22a16}.tr em.y{background:var(--y);color:var(--ink)}.tr em.on{visibility:visible;animation:pop .25s}
.tr .say{border:4px solid var(--ink);border-radius:18px;font:400 32px/1 Bangers;text-align:center;padding:12px 4px 8px;margin-top:9px;background:#0d7168;color:#fff;visibility:hidden}.tr .say.out{background:var(--r)}.tr .say.on{visibility:visible;animation:pop .3s}
#ask{pointer-events:auto;display:none;z-index:4;text-align:center}#ask.show{display:block}#ask p{margin:0 0 2px;font-weight:800}#ask .g2{margin-top:10px}#ask .go{font-size:25px;padding:11px 4px 7px;border-radius:16px;box-shadow:0 4px 0 var(--ink)}#ask u{display:block;height:9px;border:2px solid var(--ink);border-radius:9px;background:#d9ccb0;overflow:hidden;margin-top:9px}#ask u i{display:block;height:100%;background:var(--r)}
.film #top,.film #form,.film #chgB,.film .wind,.film #zone,.film #pad,.film #stand{visibility:hidden!important;pointer-events:none!important}.film #pad *,.film #top *{pointer-events:none!important;visibility:hidden!important}
#tape{position:absolute;left:50%;bottom:calc(26px + var(--sb));transform:translateX(-50%);display:none;background:var(--cream);border:3px solid var(--ink);border-radius:14px;padding:5px 18px 2px;font:400 25px/1.2 Bangers;white-space:nowrap}#tape.show{display:block}#tape small{display:block;font:600 14px/1.2 Baloo;text-align:center}
@media(max-height:480px){#lbw .tr{left:auto;right:calc(12px + var(--sr));bottom:12px;width:300px;padding:8px 12px}#lbw .top{right:320px}#lbw .top b{font-size:25px;padding:7px 16px 4px}.tr h3{font-size:24px;margin-bottom:4px}.tr .say{font-size:25px;padding:8px 4px 5px;margin-top:5px}.tr .l{font-size:15px;padding:3px 4px 1px}#toss .sheet,#sum .sheet{width:min(560px,96vw)}#ask{padding:8px 12px}#ask .g2{margin-top:6px}.cols{display:grid;grid-template-columns:1fr 1fr;gap:0 16px;align-items:start}#toss .sheet,#sum .sheet{width:min(720px,96vw)!important;padding:9px 16px 10px}.cols .lab,#sum .cols .lab{margin:6px 0 3px}.cols .g4 button{height:38px}#toss .cols .g2,#toss .cols .one{margin-top:12px}#toss .cols .go{font-size:25px;padding:9px 6px 6px}#toss .txt{padding:6px}#sum .cols .wh{grid-template-columns:118px 1fr}#sum .cols .key{font-size:14px;line-height:1.7}#sum .box svg{max-height:88px}#sum .cols>div:last-child,#toss .cols>div:last-child{align-self:end}#sum .sheet{zoom:.86;max-height:113vh!important}#sum .box svg{max-height:80px}}
#sum .wh{display:grid;grid-template-columns:156px 1fr;gap:14px;align-items:center}#sum .key{font:800 16px/1.9 Baloo;text-align:left}#sum .key div{display:flex;gap:8px;align-items:center;white-space:nowrap}#sum .key i{width:18px;height:18px;border:2.5px solid var(--ink);border-radius:6px}#sum .ft{position:sticky;bottom:-18px;background:var(--cream);padding-bottom:1px}#sum .lab{margin:9px 0 4px}#sum .hi{margin-top:11px;font-size:26px;padding:10px 6px 6px}#sum .g2{grid-template-columns:1fr 1fr;gap:8px;margin-top:11px}#sum .g2 .go{font-size:21px;padding:10px 2px 6px;border-radius:15px;box-shadow:0 4px 0 var(--ink)}#sum .box{background:#fff;border:3px solid var(--ink);border-radius:15px;padding:6px 6px 2px}#sum .box svg{display:block;width:100%}#sum .best{display:grid;grid-template-columns:1fr 1fr;gap:8px;font:600 15px/1.25 Baloo;text-align:left}#sum .best div{background:#fff;border:3px solid var(--ink);border-radius:13px;padding:7px 10px}#sum .best small{font-size:13px}
</style>`);
  const arrow = (deg) => `<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#1f3f52" stroke="#1b1a2b" stroke-width="2.5"/><g transform="rotate(${deg.toFixed(0)} 24 24)"><path d="M24 7l9 13h-5.500v19h-7V20H15z" fill="#ffc61e" stroke="#1b1a2b" stroke-width="2" stroke-linejoin="round"/></g></svg>`;
  document.querySelector('.rt').insertAdjacentHTML('beforeend', '<div class="wind" id="wind" role="img"></div>');
  document.querySelector('#top>div').insertAdjacentHTML('beforeend', '<div id="age"><svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="12.500" fill="#c8372a" stroke="#1b1a2b" stroke-width="2.500"/><path d="M9 4.500q6 10 0 21M12.500 3.500q6 11 0 23" stroke="#f3dcc0" stroke-width="1.600" fill="none" stroke-dasharray="2.500 1.800"/><path class="worn" d="M19 9l3 2M20 18l3-1M18 22l2 1" stroke="#6d2417" stroke-width="1.800"/></svg><span></span></div>');
  $('hint').insertAdjacentHTML('afterend', '<div id="form" class="game"></div><button id="chgB" class="game">Change bowler</button><div id="ask" role="dialog" aria-label="Umpire decision"></div><div id="tape" role="status"></div>');
  $('jr').insertAdjacentHTML('afterend', '<div id="toss" class="panel" role="dialog" aria-label="The toss"><div class="sheet"></div></div><div id="chg" class="panel" role="dialog" aria-label="Choose a bowler"><div class="sheet"></div></div><div id="sum" class="panel" role="dialog" aria-label="After the match"><div class="sheet"></div></div><div id="lbw"></div>');
  // on a computer the batter's (or bowler's) bar stands under the score, so the bottom corner is only for the hands
  { const f = $('form'), at = f.previousElementSibling, wide = matchMedia('(min-width:900px) and (min-height:540px) and (min-aspect-ratio:1/1)'), place = () => wide.matches ? document.querySelector('#top>div').append(f) : at.after(f); place(); wide.addEventListener('change', place); }
  document.body.classList.add('pro'); const cards = document.querySelectorAll('.cards .card'), put = (e, h) => { if (e.was !== h) { e.was = h; e.innerHTML = h; } };

  // everything on the screen during a ball: called when something changes
  function draw() {
    const on = !!I, bowls = on && api.bowling, c = document.body.classList; c.toggle('ser', on); c.toggle('bowls', bowls); if (!on) { cards[0].lastChild.textContent = 'runs'; cards[1].classList.remove('none'); $('form').classList.remove('on'); $('chgB').classList.remove('on'); return; }
    if (api.chips) put($('mk'), api.chips.map(([t, c = '']) => `<span class="${c}">${t}</span>`).join('') + api.buttons.map(([t, a, c = '']) => `<button data-a="${a}" class="${c}">${t}</button>`).join(''));
    cards[0].lastChild.textContent = `${overs(I.balls)} ${I.balls === 6 ? 'over' : 'overs'}`; cards[1].classList.toggle('none', !isFinite(api.target));
    const w = P.c.wind, to = windTo(w); $('wind').classList.toggle('calm', !!P.c.calm); put($('wind'), `${arrow(w.a + (bowls ? 180 : 0))}<b>${Math.round(w.k)} km/h</b>${to.replace('to the', 'To')}${P.c.live ? '<em>Live</em>' : ''}`); $('wind').setAttribute('aria-label', `${P.c.live ? 'Live wind' : 'Wind'} ${Math.round(w.k)} km/h ${to}`);
    const f = api.age; $('age').lastChild.textContent = f < .22 ? 'New ball: more swing' : f < .5 ? 'Ball is getting old' : 'Old ball: more spin'; $('age').querySelector('circle').setAttribute('fill', f < .22 ? '#d63a2a' : f < .5 ? '#bb3c2c' : '#97402f'); $('age').querySelector('.worn').style.opacity = f < .22 ? 0 : f < .5 ? .5 : 1;
    const show = bowls ? ['bset', 'brun'].includes(api.mode) : ['ready', 'runup', 'bowl'].includes(api.mode); $('form').classList.toggle('on', show && I.now >= 0);
    if (bowls && I.now >= 0 && api.bowlLine) put($('form'), api.bowlLine()); else if (!bowls && api.batLine) put($('form'), api.batLine()); else if (bowls && I.now >= 0) { const b = api.bowler(), n = Math.max(0, Math.ceil(api.quota - b.balls / 6)), e = b.e; put($('form'), `<div><span>${esc(b.n)}, ${b.type}</span><span>${n > 1 ? `${n} overs left` : 'Last over'}</span></div><div class="bar"><i style="width:${e * 100 | 0}%;background:${e > .6 ? '#14978f' : e > .35 ? '#ffc61e' : '#ee4630'}"></i></div><small>${api.see ? `Batter: ${esc(api.see)}` : e > .75 ? 'Fresh' : e > .45 ? 'Working hard' : e > .25 ? 'Getting tired' : 'Very tired: slower, less accurate'}</small>`); }
    else if (!bowls) { const s = api.striker, k = s.set; put($('form'), `<div><span>${esc(s.n)} ${s.r} (${s.b})</span><span>${k < .35 ? 'New in' : k < .75 ? 'Settling in' : 'Set'}</span></div><div class="bar"><i style="width:${Math.max(4, k * 100) | 0}%;background:${k < .35 ? '#ee4630' : k < .75 ? '#ffc61e' : '#14978f'}"></i></div>`); }
    $('chgB').classList.toggle('on', bowls && api.mode === 'bset' && api.rest());
  }

  // ---------- before the match. done(overs, who bats first)
  function tossIn(done) {
    const W = api.want; if (W.t) return done(W.o, W.side, W.t); const won = rnd() < .5, they = rnd() < .5 ? 'they' : 'me', sheet = $('toss').firstChild; sheet.innerHTML = `<h3>${won ? 'You won the toss' : 'They won the toss'}</h3><p>${won ? 'Choose what you want to do first.' : they === 'they' ? 'They want to bat. You bowl first.' : 'They want to bowl. You bat first.'}</p><p style="margin-top:10px">${api.note}</p>${won ? '<div class="g2"><button class="go" value="me">Bat first</button><button class="go b" value="they">Bowl first</button></div>' : `<button class="go one" value="${they}">${they === 'they' ? 'Bowl' : 'Bat'}</button>`}<button class="txt" value="x">Back</button>`;
    for (const b of sheet.querySelectorAll('.go,.txt')) b.onclick = () => { tap(); $('toss').classList.remove('show'); done(W.o, b.value); }; $('toss').classList.add('show'); sheet.scrollTop = 0;
  }
  function toss(done) {
    if (api.own === 'indoor') return tossIn(done);
    const test = api.own === 'test', c = api.c = conditions(ground, Math.random, live?.now(Date.now(), test), !test && store.get('ownwind', false)), W = api.want, q = PITCH[c.pitch], won = W.t ? true : rnd() < .5, they = rnd() < ({ green: .3, dry: .8, flat: .6, hard: .5 }[c.pitch] - (c.cloud ? .15 : 0)) ? 'they' : 'me';
    const bar = (t, v, col) => `<div class="r">${t}<div class="bar"><i style="width:${v * 100}%;background:${col}"></i></div></div>`, sheet = $('toss').firstChild, dabs = Array.from({ length: c.pitch === 'green' ? 13 : c.pitch === 'dry' ? 9 : 4 }, () => { const y = rnd(14, 78), x = 37 + rnd(-1, 1) * (8 + y * .14); return `M${x.toFixed(1)} ${y.toFixed(1)}l${c.pitch === 'dry' ? `${rnd(-7, 7).toFixed(1)} ${rnd(2, 5).toFixed(1)}l${rnd(-4, 4).toFixed(1)} ${rnd(2, 4).toFixed(1)}` : '2.500 5'}`; }).join('');
    sheet.innerHTML = `<h3>${W.t ? 'The pitch today' : won ? 'You won the toss' : 'They won the toss'}</h3><p style="margin-bottom:-4px">${W.t ? `${W.side === 'me' ? 'You chase' : 'They chase'} ${W.t} in ${some(W.o, 'over')}.` : won ? 'Look at the pitch, then choose.' : they === 'they' ? 'They want to bat. You bowl first.' : 'They want to bowl. You bat first.'}</p>
<div class="cols"><div><span class="lab">Pitch today</span><div class="pit"><svg viewBox="0 0 74 92" aria-hidden="true"><rect x="2" y="2" width="70" height="88" rx="9" fill="#6fae4a" stroke="#1b1a2b" stroke-width="3"/><path d="M25 8h24l8 76H17z" fill="${c.pitch === 'green' ? '#b9bd6c' : q.col}" stroke="#1b1a2b" stroke-width="2"/><path d="${dabs}" fill="none" stroke="${q.dab}" stroke-width="${c.pitch === 'dry' ? 1.8 : 3}" stroke-linecap="round" stroke-linejoin="round"/></svg><div><b>${q.name}</b>${bar('Pace', q.pace, '#ee4630')}${bar('Spin', q.spin, '#14978f')}${bar('Runs', q.runs, '#ffc61e')}</div></div></div><div>
<span class="lab">${c.live ? `Live wind in ${CITY[ground]}` : 'Wind and sky'}</span><div class="pit w">${c.calm ? '<span></span>' : arrow(c.wind.a)}<div><b>${c.calm ? 'No wind' : `${Math.round(c.wind.k)} km/h ${windTo(c.wind)}`}</b><span>${c.cloud ? 'Cloudy: the new ball swings more.' : 'Clear sky: the ball swings less.'}</span></div></div>${c.live ? '<small class="met">This hour\'s forecast. Data from <a href="https://www.met.no/en" target="_blank" rel="noopener">MET Norway</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></small>' : ''}</div><div>
<p style="margin-top:12px">${api.note || (W.t ? '' : `${some(W.o, 'over')} for each side.`)}</p></div><div>
${W.t ? `<button class="go one" value="${W.side}">${W.side === 'me' ? 'Bat' : 'Bowl'}</button>` : won ? '<div class="g2"><button class="go" value="me">Bat first</button><button class="go b" value="they">Bowl first</button></div>' : `<button class="go one" value="${they}">${they === 'they' ? 'Bowl' : 'Bat'}</button>`}<button class="txt" value="x" style="margin-bottom:-14px">Back</button></div></div>`;
    for (const b of sheet.querySelectorAll('.go,.txt')) b.onclick = () => { tap(); $('toss').classList.remove('show'); done(test ? 90 : W.o, b.value, test ? 0 : W.t); };
    $('toss').classList.add('show'); sheet.scrollTop = 0;
  }

  // ---------- another bowler, only before the first ball of an over
  function change(done) {
    const sheet = $('chg').firstChild; sheet.innerHTML = `<h3>Who bowls this over?</h3><div class="men">${I.bowl.map((b, i) => { const n = api.left(i), why = api.why ? api.why(i) : i === I.last ? 'Bowled the last over' : n < 1 ? 'No overs left' : some(n, 'over') + ' left'; return `<button value="${i}" aria-pressed="${i === I.now}" ${api.can(i) ? '' : 'disabled'}><span>${esc(b.n)}, ${crew[i].type}</span><div class="bar"><i style="width:${b.e * 100 | 0}%;background:${b.e > .6 ? '#14978f' : b.e > .35 ? '#ffc61e' : '#ee4630'}"></i></div><small>${why}</small><small>${api.figures ? api.figures(b) : `${b.wk} for ${b.runs}`}</small></button>`; }).join('')}</div><button class="txt" style="padding:4px 20px">Close</button>`;
    for (const b of sheet.querySelectorAll('.men button')) b.onclick = () => { tap(); api.choose(+b.value); $('chg').classList.remove('show'); done(); }; sheet.querySelector('.txt').onclick = () => { tap(); api.close(); }; $('chg').classList.add('show');
  }

  // ---------- the review: rows for the sheet, shown one after the other by cricket.js
  function review(v, given) {
    const good = (t) => /^(In line|Hitting)$/.test(t) ? 'r' : /call/.test(t) ? 'y' : '', call = v.stumps === "Umpire's call", out = call && v.ok ? given : v.out, same = out === given;
    $('lbw').innerHTML = `<svg></svg><div class="top"><b>Leg before review</b></div><div class="tr"><h3>Umpire said ${given ? 'out' : 'not out'}</h3>${[['Where it pitched', v.pitched], ['Where it hit the pad', v.pad], ['The stumps', v.stumps]].map(([a, b]) => `<div class="l">${a}<em class="${good(b)}">${b}</em></div>`).join('')}<div class="say ${out ? 'out' : ''}">${out ? 'Out!' : 'Not out!'} ${same ? 'Decision stays' : 'Decision changed'}</div></div>`;
    return { out, same, call: call && v.ok };
  }

  // ---------- after the match
  function summary({ films, again, menu, share, card }) {
    const S = P.set, mine = S ? P.inn[1] : P.inn.find((q) => q.side === 'me'), his = S ? P.inn[0] : P.inn.find((q) => q.side === 'they'), they = S && mine.side === 'they', r = api.result(), COL = { 6: '#ee4630', 4: '#ffc61e', 2: '#5fe0cf', 1: '#fff' }, kind = (n) => n >= 6 ? 6 : n >= 4 ? 4 : n >= 2 ? 2 : 1, count = (k) => mine.wheel.filter((w) => kind(w[1]) === k).length;
    const wheel = [...mine.wheel].sort((a, b) => a[1] - b[1]).map(([a, n], i) => { const k = kind(n), R = k === 6 ? 91 : k === 4 ? 86 : k === 2 ? 60 : 38 + i * 7 % 16, x = Math.sin(a), y = -Math.cos(a), b = 8 * y, d = -b + Math.sqrt(b * b - 64 + R * R); return `<path d="M100 108L${(100 + x * d).toFixed(1)} ${(108 + y * d).toFixed(1)}" stroke="${COL[k]}" stroke-width="3" stroke-linecap="round"/>`; }).join('');
    const N = P.overs, top = Math.max(6, ...mine.overs, ...his.overs), W = 310 / N, bars = Array.from({ length: N }, (_, i) => { const x = 8 + i * W, w = Math.min(24, W * .40), bar = (v, k, c) => v ? `<rect x="${(x + W / 2 + (k - 1) * w).toFixed(1)}" y="${84 - v / top * 74}" width="${w.toFixed(1)}" height="${v / top * 74}" fill="${c}" stroke="#1b1a2b" stroke-width="1.500"/>` : ''; return bar(mine.overs[i], 0, '#14978f') + bar(his.overs[i], 1, '#ee4630') + (N < 20 || i % 2 === 0 ? `<text x="${x + W / 2}" y="98" text-anchor="middle" font-family="Baloo" font-weight="800" font-size="11">${i + 1}</text>` : ''); }).join('');
    const bat = P.inn.flatMap((q) => q.men.map((m) => ({ ...m, side: q.side }))).sort((a, b) => b.r - a.r || a.b - b.b)[0], bowl = P.inn.flatMap((q) => q.bowl.map((b) => ({ ...b, side: other(q.side) }))).filter((b) => b.balls).sort((a, b) => b.wk - a.wk || a.runs / a.balls - b.runs / b.balls)[0], who = (s) => `<small>${s === 'me' ? 'Your team' : 'Their team'}</small>`;
    const sheet = $('sum').firstChild; sheet.innerHTML = `<h3>${r.title}</h3><p>${they ? 'They' : 'You'} made ${mine.runs}/${mine.wk} in ${overs(mine.balls)} overs. ${S ? `The score to win was ${S}.` : `They made ${his.runs}/${his.wk}.`}</p><div class="cols"><div><span class="lab">Where ${they ? 'they' : 'you'} scored</span><div class="wh"><svg viewBox="0 0 200 200" role="img" aria-label="The ground from above with your scoring shots"><circle cx="100" cy="100" r="98" fill="#1b1a2b"/><circle cx="100" cy="100" r="94" fill="#5f9f3f"/><circle cx="100" cy="100" r="60" fill="#6fae4a"/><rect x="95" y="68" width="10" height="44" fill="#e2b26e"/>${wheel}<circle cx="100" cy="108" r="5" fill="#35d6c9" stroke="#1b1a2b" stroke-width="2"/></svg><div class="key">${[[6, 'six', 'sixes'], [4, 'four'], [2, 'two or three', 'twos and threes'], [1, 'single']].map(([k, a, b]) => `<div><i style="background:${COL[k]}"></i>${k === 2 && !mine.wheel.some((w) => w[1] === 3) ? some(count(2), 'two') : some(count(k), a, b)}</div>`).join('')}</div></div></div><div>
<span class="lab">Runs in each over</span><div class="box"><svg viewBox="0 0 326 102" role="img" aria-label="Runs in each over">${bars}</svg></div>${S ? '' : '<p style="font-size:14px"><b style="color:#0d7168">Green: you</b> &nbsp; <b style="color:#c22a16">Red: they</b></p>'}</div><div>
<span class="lab" style="margin-top:7px">Best of the match</span><div class="best"><div><b>${esc(bat.n)}</b><br>${bat.r} off ${some(bat.b, 'ball')}<br>${who(bat.side)}</div><div><b>${esc(bowl.n)}</b><br>${some(bowl.wk, 'wicket')} for ${bowl.runs}<br>${who(bowl.side)}</div></div></div><div>
<div class="ft"><button class="go hi" value="a">Play again</button><div class="g2"><button class="go b" value="s">Share score</button><button class="go hm" value="m">Home</button></div><div class="lks"><button class="txt" value="c">Full score card</button>${films ? '<button class="txt" value="f">Highlights</button>' : ''}</div></div></div></div>`;
    const act = { f: films, a: again, m: menu, s: share, c: card }; for (const b of sheet.querySelectorAll('button')) b.onclick = () => { tap(); if (b.value !== 's' && b.value !== 'c') $('sum').classList.remove('show'); act[b.value](); }; $('sum').classList.add('show'); sheet.scrollTop = 0;
  }
  if (own) own(api, { get P() { return P; }, set P(v) { P = v; }, get I() { return I; }, set I(v) { I = v; }, get bowlers() { return crew; }, set bowlers(v) { crew = v; }, store, tap, ground, man, draw, other, overs, esc, some, clamp, lerp, rnd, WKTS, PITCH });
  // every ball is written down for the score card (scoresheet.js), whatever the rules of the match are
  const record = api.record; api.record = (r, a) => {
    if (!I.log && !I.balls && !I.runs) I.log = []; const by = r.who?.name && (r.out === 'CAUGHT' || r.out === 'RUN OUT') ? I.bowl.find((b) => b.p === r.who.name)?.n ?? r.who.name : '';
    I.log?.push([I.at[I.on], I.now, r.wide ? 0 : r.runs || 0, r.wide ? 'w' : r.nb ? 'n' : r.bonus ? 'b' : '', ...(r.out ? by ? [r.out, by] : [r.out] : [])]); record(r, a);
  };
  api.full = () => {
    const end = api.done(), many = api.own === 'indoor', n = P.inn.length; return { note: P.set ? `${I.side === 'me' ? 'You' : 'They'} chase ${P.set} in ${some(P.overs, 'over')}.` : api.state?.() ?? `${P.inn[0].side === 'me' ? 'You' : 'They'} batted first.${n > 1 ? ` Target ${P.inn[0].runs + 1}.` : ''}`, teams: P.inn.filter((q) => !q.set).map((q, i) => {
      const at = q === I && !end && !P.over ? q.at : null, more = many ? 0 : WKTS + 1 - q.men.length, again = P.inn.findIndex((k) => k.side === q.side) !== P.inn.indexOf(q);
      return { name: `${q.side === 'me' ? 'You' : 'They'}${again ? ', 2nd' : ''}`, side: q.side === 'me' ? 0 : 1, I: Object.assign(q.log ? sum(q.log, { men: q.men.map((m, k) => ({ k, n: m.n })), name: (k) => q.bowl[k].n, at, more, runs: q.runs, wk: q.wk, many }) : totals(q, at, more), { dec: !!q.dec }) };
    }) };
  };
  return api;
}

// is it leg before? x, y: where the ball would have crossed the stumps. at: where it hit the pad. bx: where it pitched. shot: was a shot played
export function legBefore({ x, y, at, bx, full, shot, hall }) {
  const pitched = full ? 'Did not bounce' : bx < -.16 ? 'Outside leg' : bx > .16 ? 'Outside off' : 'In line', pad = Math.abs(at) < .17 ? 'In line' : at > 0 ? 'Outside off' : 'Outside leg', a = Math.abs(x);
  const stumps = y > .80 ? 'Going over' : a > .19 ? 'Missing' : a > .125 || y > .71 ? "Umpire's call" : 'Hitting', ok = !(hall && shot) && pitched !== 'Outside leg' && (pad === 'In line' || pad === 'Outside off' && !shot);
  return { pitched, pad, stumps, ok, out: ok && stumps === 'Hitting', close: ok ? stumps === "Umpire's call" || a > .08 : a < .3 && y < .95 };
}

// the look of today's pitch, painted over the usual one
export function paintPitch(THREE, S) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 768; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.02, 20.5), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(0, .012, -8.5); m.renderOrder = 1; S.add(m); m.visible = false;
  return (id) => { m.visible = !!id; if (!id) return; const q = PITCH[id]; x.clearRect(0, 0, 128, 768); x.globalAlpha = id === 'flat' ? .20 : id === 'hard' ? .14 : .34; x.fillStyle = q.col; x.fillRect(0, 0, 128, 768);
    x.strokeStyle = q.dab; x.lineCap = 'round'; for (let i = 0; i < q.marks; i++) { let a = rnd(4, 124), b = rnd(6, 762); x.globalAlpha = rnd(.12, .42); x.lineWidth = id === 'dry' ? rnd(.8, 1.6) : rnd(1, 2.6); x.beginPath(); x.moveTo(a, b); for (let k = 0; k < (id === 'dry' ? 5 : 1); k++) { a += rnd(-9, 9) * (id === 'dry' ? 1 : .3); b += id === 'dry' ? rnd(-12, 16) : rnd(4, 11); x.lineTo(a, b); } x.stroke(); }
    // soft edges, so it does not look like a carpet
    x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 128, 0); g.addColorStop(0, '#0000'); g.addColorStop(.07, '#000'); g.addColorStop(.93, '#000'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 128, 768); x.globalCompositeOperation = 'source-over'; t.needsUpdate = true; };
}
