// The two games with their own rules, on top of serious.js: a Test match of five days, and indoor cricket in the nets.
// Each function takes the serious match (api) and the things it is made of (T), and changes what is different. cricket.js plays the balls.
const $ = (i) => document.getElementById(i);
const bar = (e, l, r, w, col) => `<div><span>${l}</span><span>${r}</span></div><div class="bar"><i style="width:${Math.max(4, w * 100) | 0}%;background:${col}"></i></div>`;
const change = (api, more) => { Object.defineProperties(api, Object.getOwnPropertyDescriptors(more)); return api; };
const HOW = { BOWLED: 'bowled', CAUGHT: 'caught', LBW: 'leg before', 'RUN OUT': 'run out' };

function looks() {
  if ($('mk')) return; document.head.insertAdjacentHTML('beforeend', `<style>.lks{display:flex;justify-content:center;gap:4px;margin-top:8px}.lks .txt{padding:8px 14px!important;margin:0!important}#mk{display:none;justify-items:start;gap:7px;margin-top:9px}.ser #mk{display:grid}#mk span,#mk button{background:var(--cream);border:2.5px solid var(--ink);border-radius:99px;padding:1px 11px;font:800 14px/1.5 Baloo;color:var(--ink);width:max-content}#mk button{pointer-events:auto;background:var(--t);min-height:34px;padding:2px 14px 0}#mk .hot{background:var(--y)}#mk .now{background:var(--r);color:#fff}.film #mk{visibility:hidden}
#own3{background:#101b2ac9;justify-content:center;z-index:6}#own3 .sheet{max-height:100%;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:16px 14px 16px}#own3 .ft{position:sticky;bottom:-16px;z-index:2;background:var(--cream);padding-bottom:12px;margin-bottom:-12px;display:flex;flex-wrap:wrap;justify-content:center;gap:0 4px}#own3 .ft .g2{width:100%}.hall #age{display:none!important}#own3 p{margin:4px 4px 8px}#own3 .go{width:100%;font-size:27px;padding:11px 6px 7px;border-radius:17px;box-shadow:0 5px 0 var(--ink);margin-top:12px}#own3 .g2{margin-top:10px}#own3 .g2 .go{margin:0;font-size:22px}#own3 .txt{padding:8px 18px;margin-top:6px}
.sc{background:#fff;border:3px solid var(--ink);border-radius:14px;margin:9px 0;overflow:hidden;text-align:left}.sc summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;gap:8px;background:var(--t);font:400 21px/1 Bangers;padding:9px 12px 6px}.sc summary::-webkit-details-marker{display:none}.sc.they summary{background:#ffb3a2}.sc table{width:100%;border-collapse:collapse;font:600 14px/1.25 Baloo}.sc td{padding:4px 5px;border-top:1.5px solid #1b1a2b1c;text-align:right}.sc td:first-child{text-align:left;padding-left:12px}.sc td:last-child{padding-right:12px}.sc td b{font-weight:800}.sc small{display:block;font:600 12.5px/1.2 Baloo;opacity:.8}.sc .h td{font-weight:800;background:#f1ead9;border-top:2.5px solid var(--ink)}.sc .now td{background:#fff3c4}
@media(max-height:480px){#own3 .ft>.go:has(+.g2){flex:1;margin-top:8px;font-size:23px;padding:8px 6px 5px}#own3 .ft>.go+.g2{flex:1.5;width:auto;margin:8px 0 0 6px}#own3 .ft .g2{grid-template-columns:auto auto}#own3 .ft .g2 .go{white-space:nowrap;font-size:21px;padding:9px 4px 6px}#mk{display:none!important}.ser #mk:has(button){display:flex!important;gap:6px;margin-top:5px}#mk span{display:none}#mk .hot,#mk .now{display:block}#own3 .sheet{width:min(620px,96vw)}}</style>`);
  const top = document.querySelector('#top>div'); $('age').insertAdjacentHTML('beforebegin', '<div id="mk"></div>'); $('mk').addEventListener('pointerdown', (e) => e.stopPropagation()); if (!top) return;
  $('jr').insertAdjacentHTML('afterend', '<div id="own3" class="panel" role="dialog" aria-label="The match"><div class="sheet"></div></div>');
}
// a sheet over the picture. buttons: [text, answer, class]. ask(answer) is called once
function sheet(tap, html, buttons, ask) {
  const s = $('own3').firstChild; s.innerHTML = html + '<div class="ft">' + buttons.map((r) => Array.isArray(r[0]) ? `<div class="g2">${r.map(one).join('')}</div>` : one(r)).join('') + '</div>'; function one([t, v, c = 'go']) { return `<button class="${c}" value="${v}">${t}</button>`; }
  for (const b of s.querySelectorAll('button')) b.onclick = () => { tap(); $('own3').classList.remove('show'); ask(b.value); }; $('own3').classList.add('show'); s.scrollTop = 0;
}
const shut = () => $('own3')?.classList.remove('show');

// ---------- Test cricket: 5 days of 90 overs, two innings for each side, all ten wickets
const DAYS = 5, DAY = 540, NEW = 480, BREAKS = ['Lunch', 'Tea', 'Stumps'], PARTS = ['morning', 'after lunch', 'after tea'];
export function test(api, T) {
  looks(); const { other, overs, esc, some, clamp, lerp, rnd, WKTS, PITCH, tap, store } = T, sum = (s, but) => T.P.inn.reduce((n, q) => n + (q.side === s && q !== but ? q.runs : 0), 0), side = (s) => s === 'me' ? 'You' : 'They';
  const leftDay = () => Math.max(0, DAY - T.P.done), leftAll = () => Math.max(0, (DAYS - T.P.day) * DAY + leftDay()), fast = () => api.bowler().type === 'fast';
  const lead = (s = T.I.side) => sum(s) - sum(other(s));
  const base = { ball: api.ball };
  return change(api, {
    own: 'test', key: 'test', note: '5 days of 90 overs, two innings each. It is saved after every ball.',
    begin(n, first) { T.P = { v: 1, own: 'test', ground: T.ground, c: api.c, overs: 90, first, inn: [], over: false, day: 1, done: 0, ses: 0, s: { r: 0, w: 0, b: 0 }, extra: 0 }; api.next(); },
    next() {
      const P = T.P, n = P.inn.length, count = (s) => P.inn.filter((q) => q.side === s).length, side = n === 0 ? P.first : n === 1 ? other(P.first) : n === 2 ? P.follow ? other(P.first) : P.first : count('me') < 2 ? 'me' : 'they';
      const I = T.I = { side, runs: 0, wk: 0, balls: 0, overs: [0], men: [], at: [0, 1], on: 0, now: -1, last: -1, wheel: [], rev: { me: 3, they: 3 }, ball: 0, ex: 0, or: 0, rest: true, fow: [], warn: 0, bowl: T.bowlers.map((b) => ({ p: b.p, n: side === 'they' ? b.p : b.they, balls: 0, runs: 0, wk: 0, m: 0, e: 1 })) };
      if (P.follow && n === 2) I.bowl.forEach((b, i) => { b.e = clamp(P.inn[1].bowl[i].e + .15, 0, 1); });        // the same bowlers go on
      I.men.push(T.man(0), T.man(1)); P.inn.push(I); api.save();
    },
    get target() { const P = T.P; return P.inn.length === 4 ? sum(other(T.I.side)) - sum(T.I.side, T.I) + 1 : Infinity; },
    get total() { return T.I.balls + leftAll(); }, get age() { return clamp(T.I.ball / NEW, 0, 1); },
    left: () => 99, can: (i) => i !== T.I.last, rest: () => T.I.rest,
    done() { const I = T.I; return !!T.P.time || !!I.dec || I.wk >= WKTS || I.runs >= api.target; },
    // is the match decided when this innings is over?
    ended() { const P = T.P, n = P.inn.length; return !!P.time || n === 4 || n === 3 && lead(P.inn[2].side) < 0; },
    ball() { const b = base.ball(), I = T.I, f = api.age, day = T.P.day; b.turn *= (.86 + .11 * day) * (f > .3 ? 1.08 : .95); b.swing *= f < .12 ? 1.1 : f > .6 ? .85 : 1; b.miss = lerp(1, 1.5, 1 - api.bowler().e) / api.bowler().sure; if (day > 3) b.rest += rnd(-.02, .02) * (day - 3); return b; },
    ease: () => PITCH[T.P.c.pitch].ease * lerp(1.08, 1.42, api.striker.set) * (api.age < .1 ? .96 : 1),
    record(r, a) {
      const P = T.P, I = T.I, b = I.bowl[I.now], s = api.striker, bat = r.wide ? 0 : r.runs || 0, extra = r.wide || r.nb ? 1 : 0, all = bat + extra; I.rest = false;
      I.runs += all; I.ex += extra; I.overs[I.overs.length - 1] += all; b.runs += all; I.or += all; P.s.r += all; if (r.wide) { api.save(); return; }
      s.b++; s.r += bat; if (bat === 4) s.f = (s.f || 0) + 1; if (bat === 6) s.x = (s.x || 0) + 1; s.set = clamp(s.set + (r.hit ? .010 + .005 * Math.min(4, bat) : r.beaten ? -.010 : .007) + (r.care ? .008 : 0), 0, 1);
      if (bat && a !== undefined && !r.out) I.wheel.push([Math.round(a * 100) / 100, bat]);
      if (!r.nb) { I.balls++; b.balls++; I.ball++; P.done++; P.s.b++; b.e = clamp(b.e - (T.bowlers[I.now].type === 'fast' ? .0095 : .0042), .12, 1); }
      if (bat < 4 && bat & 1) I.on ^= 1;
      if (r.out) { s.out = r.out; s.by = r.out === 'RUN OUT' ? '' : b.n; I.wk++; P.s.w++; if (r.out !== 'RUN OUT') b.wk++; I.fow.push([I.runs, s.n, overs(I.balls)]); const w = I.men.indexOf(s), k = I.at.indexOf(w); if (I.wk < WKTS) { I.men.push(T.man(I.men.length, I.men[I.at[1 - k]].g)); I.at[k] = I.men.length - 1; } I.on = k; }
      if (!r.nb && I.balls % 6 === 0) {
        I.on ^= 1; if (!I.or) b.m++; I.or = 0; I.last = I.now; I.rest = true; I.overs.push(0); I.bowl.forEach((q, i) => { if (i !== I.now) q.e = clamp(q.e + .020, 0, 1); });
        if (!P.c.live && !P.c.calm) { P.c.wind.a += rnd(-8, 8); P.c.wind.k = clamp(P.c.wind.k + rnd(-2, 2), 4, 34); } if (I.balls % NEW === 0) I.warn = 0;
      }
      api.save();
    },
    over() {
      const I = T.I, k = I.bowl.map((_, i) => i).filter(api.can), f = api.age, worth = (i) => { const b = T.bowlers[i], q = PITCH[T.P.c.pitch]; return I.bowl[i].e * 1.5 + b.sure * .4 + (b.type === 'fast' ? q.pace * .5 + (f < .2 ? .6 : 0) : q.spin * .5 + (f > .25 ? .3 : -.5) + T.P.day * .06) + rnd(.22); };
      if (!api.bowling && I.ball >= NEW) api.newBall(); I.now = k.sort((a, b) => worth(b) - worth(a))[0] ?? 0; T.draw();
    },
    // the fielding captain may ask for a new ball after 80 overs
    get mayNew() { return T.I.ball >= NEW; }, newBall() { T.I.ball = 0; api.save(); T.draw(); },
    need() {
      const I = T.I, P = T.P, left = leftAll(); if (isFinite(api.target)) { const n = (api.target - I.runs) / Math.max(1, left); return n > 1.15 ? .25 : clamp(n, .45, 1.2); }
      return P.inn.length === 3 && lead() > 220 ? 1.1 : I.wk > 7 ? .8 : .5;
    },
    // ---------- lunch, tea and stumps. Only between two overs, and never in the middle of a last wicket stand: then up to eight overs later
    due() { const P = T.P, I = T.I, at = (P.ses + 1) * DAY / 3; return I.rest && P.done >= at + (P.ses < 2 && I.wk === 9 && P.done < at + 48 ? 48 : 0); },
    pause(now = false) {
      const P = T.P; if (!now && !api.due()) return null; const b = { name: BREAKS[P.ses], day: P.day, ...P.s }; P.s = { r: 0, w: 0, b: 0 };
      if (P.ses === 2) { P.day++; P.done = 0; P.ses = 0; if (P.day > DAYS) P.time = true; } else P.ses++;
      for (const q of T.I.bowl) q.e = P.ses ? clamp(q.e + .4, 0, 1) : 1; for (const i of T.I.at) if (T.I.men[i] && !T.I.men[i].out) T.I.men[i].set *= P.ses ? .85 : .7; api.save(); return b;
    },
    // an innings is over: near a break the break is taken at once, or else the change costs two overs of the day
    between() { const P = T.P, near = (P.ses + 1) * DAY / 3 - P.done; if (near <= [18, 48, 11][P.ses]) return api.pause(true); P.done += 12; api.save(); return null; },
    get mayFollow() { const P = T.P; return P.inn.length === 2 && P.inn[0].runs - P.inn[1].runs >= 200; },
    follow(yes) { T.P.follow = yes; }, theyEnforce: () => leftAll() < 2.2 * DAY || rnd() < .6,
    declare() { const I = T.I; I.dec = true; api.save(); },
    // would the computer's captain close the innings now?
    wise() {
      const P = T.P, I = T.I, n = P.inn.length, left = leftAll() / 6, up = lead('they'); if (I.side !== 'they' || !I.rest || n === 4 || I.wk > 8) return false;
      if (n === 1) return I.runs >= 520 || I.runs >= 430 && I.wk >= 7 && P.ses === 2; if (n === 2) return up >= 260;
      return up > 180 && left > 25 && up > left * 3.4 + 20 || up > 480;
    },
    // a handshake: the last hour of the last day, and nobody can win any more
    get mayShake() { const P = T.P; return P.day === DAYS && P.done >= 450; }, shake() { const I = T.I, need = api.target - I.runs, left = leftAll() / 6, no = isFinite(need) ? need > left * 5 && I.wk < 8 || need > left * 9 : true; if (no) { T.P.time = T.P.agreed = true; api.save(); } return no; },
    result() {
      const P = T.P, n = P.inn.length, I = P.inn[n - 1], w = (s, by) => ({ tie: false, draw: false, win: s === 'me', title: `${side(s)} won by ${by}` });
      if (n === 4 && I.runs >= api.target) return w(I.side, some(WKTS - I.wk, 'wicket')); const whole = I.wk >= WKTS || I.dec;
      if (n === 3 && whole && lead(I.side) < 0) return w(other(I.side), `an innings and ${some(-lead(I.side), 'run')}`);
      if (n === 4 && whole) { const d = -lead(I.side); return d === 0 ? { tie: true, draw: false, win: false, title: "It's a tie!" } : w(other(I.side), some(d, 'run')); }
      return { tie: false, draw: true, win: false, title: 'The match is drawn' };
    },
    // ---------- what is written on the screen and on the board
    get chips() {
      const P = T.P, I = T.I, n = P.inn.length, d = lead(), out = [[`Day ${P.day}, ${PARTS[P.ses]}`]]; if (n > 1 && n < 4) out.push([d > 0 ? `${api.bowling ? 'They lead' : 'Lead'} by ${d}` : d < 0 ? `${api.bowling ? 'They trail' : 'Trail'} by ${-d}` : 'Scores level']); else if (n === 4) out.push([`${some(Math.ceil(leftAll() / 6), 'over')} left`]);
      if (api.clock <= 15) out.push([`Bowl now: ${Math.ceil(api.clock)}`, 'now']); return out;
    }, clock: 99,
    get buttons() { return api.bowling && api.mode === 'bset' && api.mayNew ? [['Take new ball', 'ball', 'hot']] : []; },
    bowlLine() { const b = api.bowler(), e = b.e; return `${bar(0, `${esc(b.n)}, ${b.type}`, `${overs(b.balls)}-${b.m}-${b.runs}-${b.wk}`, e, e > .6 ? '#14978f' : e > .35 ? '#ffc61e' : '#ee4630')}<small>${api.see ? `Batter: ${esc(api.see)}` : e > .75 ? 'Fresh' : e > .45 ? 'Working hard' : e > .25 ? 'Getting tired' : 'Very tired: needs a rest'}</small>`; },
    why: (i) => i === T.I.last ? 'Bowled the last over' : T.I.bowl[i].e > .75 ? 'Fresh' : T.I.bowl[i].e > .4 ? 'Can bowl on' : 'Tired', figures: (b) => `${overs(b.balls)}-${b.m}-${b.runs}-${b.wk}`,
    board() { const P = T.P, I = T.I, a = I.men[I.at[0]], b = I.men[I.at[1]], f = I.fow.at(-1); return { day: `DAY ${P.day}, ${PARTS[P.ses].toUpperCase()}`, runs: I.runs, wk: I.wk, overs: I.balls / 6 | 0, a: [a.n.toUpperCase(), a.r], b: [b.n.toUpperCase(), b.r], last: f ? f[0] : 0, first: P.inn.length > 1 ? P.inn[0].runs : 0, ball: Math.max(0, Math.ceil((NEW - I.ball) / 6)), lead: P.inn.length > 1 ? Math.max(0, lead()) : 0 }; },
    get goOn() { const P = store.get('test', null), I = P.inn.at(-1); return `Continue: day ${P.day}, ${I.side === 'me' ? 'you' : 'they'} ${I.runs} for ${I.wk}`; },
    // the whole match, one block for each innings
    table(open = T.P.inn.length - 1) {
      return T.P.inn.map((q, n) => { const on = q === T.I && !api.done(); return `<details class="sc ${q.side}" ${n === open ? 'open' : ''}><summary><span>${side(q.side)}, ${n > 1 && T.P.inn.findIndex((k) => k.side === q.side) !== n ? '2nd' : '1st'} innings</span><span>${q.runs}${q.wk >= WKTS ? '' : `/${q.wk}`}${q.dec ? ' dec' : ''}</span></summary><table>${q.men.map((m, i) => `<tr class="${on && q.at.includes(i) && !m.out ? 'now' : ''}"><td>${esc(m.n)}<small>${m.out ? `${HOW[m.out] || 'out'}${m.by ? `, ${esc(m.by)}` : ''}` : 'not out'}</small></td><td><b>${m.r}</b></td><td>${some(m.b, 'ball')}</td></tr>`).join('')}<tr><td>Extras</td><td><b>${q.ex}</b></td><td>${overs(q.balls)} overs</td></tr>
<tr class="h"><td>Bowling</td><td>Wickets</td><td>Overs, runs</td></tr>${q.bowl.filter((b) => b.balls || b.runs).map((b) => `<tr><td>${esc(b.n)}<small>${some(b.m, 'maiden')}</small></td><td><b>${b.wk}</b></td><td>${overs(b.balls)}, ${b.runs}</td></tr>`).join('')}</table></details>`; }).reverse().join('');
    },
    state() { const P = T.P, I = T.I, d = lead(), n = P.inn.length; return n === 4 ? `${side(I.side)} need ${Math.max(0, api.target - I.runs)} more to win.` : n === 1 ? '' : d ? `${side(I.side)} ${d > 0 ? 'lead' : 'trail'} by ${Math.abs(d)}.` : 'The scores are level.'; },
    // what a captain can do from the score card
    get acts() { const b = []; if (T.I.side === 'me' && T.P.inn.length < 4) b.push(['Declare', 'declare']); if (api.mayShake) b.push(['Offer a draw', 'shake']); b.push(['Skip ahead', 'skip']); return b; },
    sure(act) { sheet(tap, `<h3>Declare at ${T.I.runs} for ${T.I.wk}?</h3><p>Your innings ends and they bat.</p>`, [[['Declare', 'yes'], ['Keep batting', '', 'go b']]], act); },
    skips(act) { sheet(tap, '<h3>Skip ahead</h3><p>The game plays these overs for you. Runs made here do not count for your all-time score.</p>', [['One over', 'over', 'go b'], ['Ten overs', 'ten', 'go b'], ['To the next wicket', 'wicket', 'go b'], [`To ${BREAKS[T.P.ses].toLowerCase()}`, 'break', 'go b'], ['Close', '', 'txt']], act); },
    followAsk(act) { const P = T.P; sheet(tap, `<h3>Make them follow on?</h3><p>You lead by ${P.inn[0].runs - P.inn[1].runs}. They can be asked to bat again now, or you bat a second time.</p>`, [[['Follow on', 'yes'], ['We bat', '', 'go b']]], act); },
    interval(b, act) { sheet(tap, `<h3>${b.name}, day ${b.day}</h3><p>${PARTS[Math.max(0, BREAKS.indexOf(b.name))].replace(/^./, (c) => c.toUpperCase())}: ${some(b.r, 'run')} and ${some(b.w, 'wicket')} in ${overs(b.b)} overs. ${api.state()}</p>${api.table()}`, [[b.name === 'Stumps' ? `Start day ${b.day + 1}` : 'Play on', 'on'], ['Save and leave', 'leave', 'txt']], act); },
    again(act) { sheet(tap, `<h3>You have a Test going</h3><p>${api.goOn.replace('Continue: ', '').replace(/^d/, 'D')}. Starting a new one deletes it.</p>`, [['Continue it', 'old'], ['Start a new Test', 'new', 'go b'], ['Close', '', 'txt']], act); },
    summary({ films, again, menu, share, card }) {
      const r = api.result(), men = T.P.inn.flatMap((q) => q.men.map((m) => ({ ...m, side: q.side }))).sort((a, b) => b.r - a.r)[0], b = Object.values(T.P.inn.flatMap((q) => q.bowl.map((k) => ({ ...k, side: other(q.side) }))).reduce((o, k) => { const w = o[k.n + k.side] ??= { n: k.n, side: k.side, wk: 0, runs: 0 }; w.wk += k.wk; w.runs += k.runs; return o; }, {})).sort((a, c) => c.wk - a.wk || a.runs - c.runs)[0];
      const act = { f: films, a: again, m: menu, s: share, c: card }, show = () => sheet(tap, `<h3>${r.title}</h3><p>${T.P.agreed ? 'Both captains shook hands. ' : ''}Best with the bat: ${esc(men.n)} (${side(men.side).toLowerCase()}), ${men.r}. Best with the ball: ${esc(b.n)} (${side(b.side).toLowerCase()}), ${some(b.wk, 'wicket')} for ${b.runs}.</p>${api.table()}`, [['Play again', 'a'], [['Share score', 's', 'go b'], ['Home', 'm', 'go hm']], ['Full score card', 'c', 'txt'], ...films ? [['Highlights', 'f', 'txt']] : []], (v) => { act[v](); if (v === 's' || v === 'c') show(); }); show();
    },
    line() { const r = api.result(), t = (s) => T.P.inn.filter((q) => q.side === s).map((q) => q.wk >= WKTS ? q.runs : `${q.runs}/${q.wk}`).join(' and '); return `${r.win ? r.title.replace('You', 'I') : r.draw ? 'I drew' : r.tie ? 'I tied' : 'I played'} a 5 day Test in Village Cricket: ${t('me')}. Can you?`.replace(/won by (.*?) a 5 day Test/, 'won a 5 day Test by $1'); },
    // ---------- balls nobody plays: a fair average of Test cricket
    sim(what) {
      const I = T.I, to = I.wk + 1, ses = T.P.ses, day = T.P.day, n0 = I.balls; let n = 0;
      while (n++ < 700 && !api.done()) {
        if (I.rest && api.due()) break; if (I.rest) { if (api.wise()) { api.declare(); break; } if (api.mayNew) api.newBall(); api.over(); }
        const s = api.striker, b = api.bowler(), q = PITCH[T.P.c.pitch], press = clamp(api.need() / .5, .7, 1.8), w = .0104 * (1.75 - s.set) * (1.12 - .2 * (q.runs - .5)) * (.8 + .3 * b.e) * (I.men.length > 8 ? 1.9 : 1) * (press > 1.2 ? 1.35 : 1), u = rnd(); let r;
        if (u < w) { const k = rnd(); r = { out: k < .58 ? 'CAUGHT' : k < .78 ? 'BOWLED' : k < .95 ? 'LBW' : 'RUN OUT', runs: 0, hit: true }; } else { const v = rnd() / press; r = { runs: v < .055 ? 4 : v < .062 ? 3 : v < .105 ? 2 : v < .275 ? 1 : 0, hit: true }; }
        api.record(r); if (what === 'wicket' && I.wk >= to) break; if (I.rest && (what === 'over' || what === 'ten' && I.balls - n0 >= 55)) break; if (T.P.ses !== ses || T.P.day !== day) break;
      }
      api.save();
    },
    // the clock between two overs: 60 seconds. Two warnings, and after that five runs for the batting side
    slow() { const I = T.I; I.warn++; if (I.warn > 2) { I.runs += 5; I.ex += 5; T.P.s.r += 5; } api.save(); return I.warn; },
    close() { if ($('own3').classList.contains('show')) return true; if (!$('chg').classList.contains('show')) return false; $('chg').classList.remove('show'); return true; }, shut,
  });
}

// ---------- indoor cricket: 8 a side, 16 overs. Four pairs bat four overs each, everyone bowls two
const EIGHT = [['Leo', 'Cole', 'fast', 1.0, 1], ['Zara', 'Nadia', 'spin', 1, .95], ['Sam', 'Jack', 'fast', .97, .95], ['Tomo', 'Kenji', 'spin', 1.03, 1], ['Ravi', 'Imran', 'fast', .95, .9], ['Nina', 'Mina', 'spin', .98, .9], ['Lily', 'Clara', 'fast', .93, .9], ['Omar', 'Hugo', 'spin', 1, .85]].map(([p, they, type, sp, sure]) => ({ p, they, type, sp, sure }));
export function indoor(api, T) {
  looks(); T.bowlers = EIGHT; const { other, overs, esc, some, clamp, tap } = T, all = () => T.P.overs * 6, part = () => T.P.overs / 4 * 6, pairOf = (I = T.I) => Math.min(3, I.balls / part() | 0), side = (s) => s === 'me' ? 'You' : 'They', base = { ball: api.ball };
  const sign = (n) => n < 0 ? `\u2212${-n}` : String(n);
  return change(api, {
    own: 'indoor', key: 'indoor', get note() { const o = api.want.o; return `${o} overs each. Four pairs, and each pair bats ${some(o / 4, 'over')}.`; },
    begin(n, first) { T.P = { v: 1, own: 'indoor', ground: T.ground, c: { pitch: 'hard', wind: { a: 0, k: 0 }, cloud: false, live: false }, overs: n, first, inn: [], over: false }; api.next(); },
    next() {
      const P = T.P, side = P.inn.length ? other(P.first) : P.first, I = T.I = { side, runs: 0, wk: 0, balls: 0, overs: [0], men: [], at: [0, 1], on: 0, now: -1, last: -1, wheel: [], rev: { me: 0, they: 0 }, pairs: [0, 0, 0, 0], dots: 0, rest: true, bowl: EIGHT.map((b) => ({ p: b.p, n: side === 'they' ? b.p : b.they, balls: 0, runs: 0, wk: 0, e: 1 })) };
      for (let i = 0; i < 8; i++) I.men.push(T.man(i)); for (const m of I.men) m.set = .45; P.inn.push(I); api.save();
    },
    get target() { const P = T.P; return P.inn.length > 1 ? P.inn[0].runs + 1 : Infinity; }, get total() { return all(); }, get age() { return .3; }, get quota() { return Math.ceil(T.P.overs / 8); }, rest: () => T.I.rest,
    left: (i) => api.quota - Math.ceil(T.I.bowl[i].balls / 6),
    // two overs each and never two in a row: near the end not every order works out
    can(i) { if (i === T.I.last || api.left(i) < 1) return false; if (T.P.overs % 8) return true; const R = T.P.overs - 1 - (T.I.balls / 6 | 0), l = T.I.bowl.map((_, k) => api.left(k) - (k === i ? 1 : 0)); return l.every((n, k) => n <= (k === i ? Math.floor(R / 2) : Math.ceil(R / 2))); },
    over() { const I = T.I, k = I.bowl.map((_, i) => i).filter(api.can); I.now = k.sort((a, b) => api.left(b) - api.left(a) || a - b)[0] ?? 0; T.draw(); },
    done: () => T.I.balls >= all() || !!T.P.set && T.I.runs >= api.target, ended: () => T.P.inn.length > 1,
    ball() { const b = base.ball(); b.swing *= .55; return b; }, ease: () => 1.04, power: () => 1,
    // what the ball was worth in the nets. A bonus only counts with a run, an out costs five, and a third ball without a run is out
    settle(r) {
      if (r.wide) return r; const q = { ...r, ran: r.net === 4 ? 0 : r.runs || 0 }; if (r.out) { q.runs = -5; q.ran = 0; return q; } if (r.net && r.net < 4 && r.runs > 0) { q.bonus = r.net; q.runs = r.runs + r.net; }
      if (!q.runs && T.I.dots >= 2) { q.out = 'THREE DOT BALLS'; q.runs = -5; } return q;
    },
    record(r, a) {
      const I = T.I, p = pairOf(), b = I.bowl[I.now], s = api.striker, runs = r.wide ? 1 : r.runs || 0; I.rest = false; I.runs += runs; I.pairs[p] += runs; I.overs[I.overs.length - 1] += runs; b.runs += runs; if (r.wide) { I.dots = 0; api.save(); return; }
      I.balls++; b.balls++; s.b++; s.r += runs; I.dots = runs === 0 ? I.dots + 1 : 0; if (runs > 0 && a !== undefined) I.wheel.push([Math.round(a * 100) / 100, runs]); if (r.out) { I.wk++; s.outs = (s.outs || 0) + 1; if (r.out !== 'RUN OUT' && r.out !== 'THREE DOT BALLS') b.wk++; }
      if ((r.ran || 0) & 1) I.on ^= 1; if (I.balls % 6 === 0) { I.on ^= 1; I.last = I.now; I.rest = true; if (I.balls < all()) I.overs.push(0); if (I.balls % part() === 0 && I.balls < all()) { const k = pairOf(); I.at = [k * 2, k * 2 + 1]; I.on = 0; I.dots = 0; } } api.save();
    },
    need() { return T.I.dots === 2 ? 1.4 : isFinite(api.target) ? clamp((api.target - T.I.runs) / Math.max(1, all() - T.I.balls), .8, 2.2) : 1.2; },
    skins() { const [a, b] = T.P.inn, me = a.side === 'me' ? a : b, they = me === a ? b : a; return me.pairs.map((n, i) => [n, they.pairs[i]]); },
    result() {
      const [a, b] = T.P.inn, d = a.runs - b.runs; if (d) { const w = d > 0 ? a : b; return { tie: false, win: w.side === 'me', title: `${side(w.side)} won by ${some(Math.abs(d), 'run')}` }; }
      const k = T.P.set ? 0 : api.skins().reduce((n, [x, y]) => n + Math.sign(x - y), 0); return k ? { tie: false, win: k > 0, title: `Level! ${side(k > 0 ? 'me' : 'they')} won more pairs` } : { tie: true, win: false, title: "It's a tie!" };
    },
    get chips() { const I = T.I, w = [[`Pair ${pairOf() + 1} of 4: ${sign(I.pairs[pairOf()])}`]]; if (I.dots === 2) w.push([api.bowling ? 'One more dot is out!' : 'Two dots: run now!', 'hot']); return w; }, get buttons() { return []; }, clock: 99,
    batLine() { const s = api.striker, o = (T.I.balls % part()) / 6 | 0; return bar(0, `${esc(s.n)} ${sign(s.r)} (${s.b})`, `Over ${o + 1} of ${T.P.overs / 4}`, (T.I.balls % part()) / part(), '#ffc61e'); },
    bowlLine() { const b = api.bowler(), n = api.quota - (b.balls / 6 | 0); return `${bar(0, `${esc(b.n)}, ${b.type}`, n > 1 ? '2 overs' : 'Last over', n > 1 ? 1 : .5, '#14978f')}<small>${b.wk ? `${some(b.wk, 'out', 'out')} for ${sign(b.runs)}` : `${sign(b.runs)} runs so far`}</small>`; },
    board() { const I = T.I; return [sign(I.runs), String(pairOf() + 1), overs(I.balls)]; }, shown: sign,
    table() { const P = T.P, [a, b] = P.inn; if (P.set) return `<div class="sc"><table><tr class="h"><td>Pair</td><td>${side(b.side)}</td></tr>${b.pairs.map((n, i) => `<tr><td>${esc(b.men[i * 2].n)} and ${esc(b.men[i * 2 + 1].n)}</td><td><b>${sign(n)}</b></td></tr>`).join('')}<tr class="h"><td>All together. The score to win was ${P.set}</td><td>${sign(b.runs)}</td></tr><tr><td>Outs, five runs each</td><td>${b.wk}</td></tr></table></div>`; const me = a.side === 'me' ? a : b, they = me === a ? b : a, row = (q, i) => `${esc(q.men[i * 2].n)} and ${esc(q.men[i * 2 + 1].n)}`; return `<div class="sc"><table><tr class="h"><td>Pair</td><td>You</td><td>They</td></tr>${api.skins().map(([x, y], i) => `<tr><td>${row(me, i)}<small>against ${row(they, i)}</small></td><td><b>${sign(x)}${x > y ? ' \u2713' : ''}</b></td><td><b>${sign(y)}${y > x ? ' \u2713' : ''}</b></td></tr>`).join('')}<tr class="h"><td>All ${P.overs} overs</td><td>${sign(me.runs)}</td><td>${sign(they.runs)}</td></tr><tr><td>Outs, five runs each</td><td>${me.wk}</td><td>${they.wk}</td></tr></table></div>`; },
    summary({ films, again, menu, share, card }) {
      const r = api.result(), m = T.P.inn.flatMap((q) => q.men.map((k) => ({ ...k, side: q.side }))).sort((a, b) => b.r - a.r)[0], act = { f: films, a: again, m: menu, s: share, c: card };
      const show = () => sheet(tap, `<h3>${r.title}</h3><p>Best with the bat: ${esc(m.n)} (${side(m.side).toLowerCase()}), ${m.r} runs.</p>${api.table()}`, [['Play again', 'a'], [['Share score', 's', 'go b'], ['Home', 'm', 'go hm']], ['Full score card', 'c', 'txt'], ...films ? [['Highlights', 'f', 'txt']] : []], (v) => { act[v](); if (v === 's' || v === 'c') show(); }); show();
    },
    line() { const r = api.result(), q = T.P.inn.find((k) => k.side === 'me'); return r.win ? `I won at indoor cricket with ${q.runs} runs in Village Cricket. Can you?` : `I made ${q.runs} at indoor cricket in Village Cricket. Can you beat me?`; }, shut,
  });
}
