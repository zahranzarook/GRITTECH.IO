// The full score card of a match, like on a real scoreboard: every innings, every batter, every bowler and every ball they bowled.
// It opens with a tap on the score and closes with a tap; the match screen itself stays as it is.
const $ = (i) => document.getElementById(i), esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), overs = (b) => b % 6 ? `${b / 6 | 0}.${b % 6}` : `${b / 6}`, sign = (n) => n < 0 ? `\u2212${-n}` : n;
const HOW = { BOWLED: (o) => `b ${o}`, LBW: (o) => `lbw b ${o}`, CAUGHT: (o, by) => by === o ? `c & b ${o}` : by ? `c ${by} b ${o}` : `caught, b ${o}`, 'RUN OUT': (o, by) => `run out${by ? ` (${by})` : ''}`, 'ONE BOUNCE, ONE HAND': (o) => `one bounce catch, b ${o}`, 'OVER THE FENCE': (o) => `over the fence, b ${o}`, 'THREE DOT BALLS': () => 'three dot balls' };
const OWN_FAULT = ['RUN OUT', 'THREE DOT BALLS'];      // not the bowler's wicket

// log: the balls of an innings in order, each [batter, bowler, runs off the bat, 'w' wide or 'n' no ball or 'b' with a bonus, how out, who helped].
// men: the batters in order, { k, n }: k is what the log calls them. name: the bowler's name for what the log calls them. at: who is batting now
export function sum(log, { men, name, at = null, more = 0, runs, wk, many }) {
  men = men.map(({ k, n }) => ({ k, n, r: 0, b: 0, f: 0, s: 0, how: '', outs: 0 })); const bowl = [], fall = [], I = { runs: 0, wk: 0, balls: 0, men, bowl, fall, at, more }; let last = null, fresh = true, clean = 0, bat = 0;
  for (const [a, b, n, x, out, by] of log) {
    const m = men.find((q) => q.k === a), who = name(b); let o = bowl.find((q) => q.k === b); if (!o) bowl.push(o = { k: b, n: who, b: 0, r: 0, w: 0, m: 0, overs: [] }); if (fresh || last !== o) { o.overs.push([]); fresh = false; clean = 0; } last = o;
    const off = x === 'w' ? 0 : n, all = off + (x === 'w' || x === 'n' ? 1 : 0); I.runs += all; bat += off; o.r += all; clean += Math.abs(all); o.overs.at(-1).push(x === 'w' ? ['wd', 'wd'] : out ? ['W', 'w'] : x === 'n' ? [n ? `nb${n}` : 'nb', 'n'] : [n, x === 'b' ? '' : n === 4 ? 'f' : n === 6 ? 's' : n ? '' : 'z']); if (x === 'w') continue;
    if (x !== 'n') { I.balls++; o.b++; } if (m) { m.b++; m.r += off; if (off === 4 && x !== 'b') m.f++; if (off === 6) m.s++; }
    if (out) { I.wk++; if (!OWN_FAULT.includes(out)) o.w++; if (m) { m.outs++; m.how = (HOW[out] ?? (() => out.toLowerCase()))(who, by); } fall.push(`${sign(I.runs)}/${I.wk} ${m?.n ?? ''} (${overs(I.balls)})`); }
    if (x !== 'n' && I.balls % 6 === 0) { fresh = true; if (!clean) o.m++; }
  }
  if (runs !== undefined) I.runs = runs; if (wk !== undefined) I.wk = wk; I.extras = I.runs - bat; I.many = many; return I;
}
// a match that was saved before the balls were written down: the totals are known, the single balls are not
export const totals = (I, at, more) => ({ runs: I.runs, wk: I.wk, balls: I.balls, at, more, fall: [], old: true, extras: I.runs - I.men.reduce((n, m) => n + m.r, 0), men: I.men.map((m, k) => ({ k, n: m.n, r: m.r, b: m.b, f: '-', s: '-', how: m.out ? m.out.toLowerCase() : '', outs: m.out ? 1 : m.outs || 0 })), bowl: I.bowl.filter((b) => b.balls || b.runs).map((b) => ({ n: b.n, b: b.balls, r: b.runs, w: b.wk, m: b.m ?? '-', overs: [] })) });

const SHOWN = 6;                       // so many overs of a bowler are shown at first: a Test bowler has many more
export function innings(I, all) {
  const seen = (m) => m.b || m.how || I.at?.includes(m.k), yet = I.men.filter((m) => !seen(m)).map((m) => m.n); if (I.more > 0) yet.push(`${I.more} ${yet.length ? 'more' : I.more === 1 ? 'player' : 'players'}`);
  const bat = I.men.filter(seen).map((m) => { const on = I.at?.includes(m.k); return `<tr class="${on ? 'on' : ''}"><td><b>${esc(m.n)}${on ? ' <em>batting</em>' : ''}</b><small>${m.outs > 1 ? `out ${m.outs} times` : m.how ? esc(m.how) : 'not out'}</small></td><td class="k">${sign(m.r)}</td><td>${m.b}</td><td>${m.f}</td><td>${m.s}</td><td>${m.b ? sign(Math.round(m.r / m.b * 100)) : '-'}</td></tr>`; }).join('');
  const bowl = I.bowl.map((o) => { const cut = all ? 0 : Math.max(0, o.overs.length - SHOWN); return `<tbody><tr><td><b>${esc(o.n)}</b></td><td>${overs(o.b)}</td><td>${o.m}</td><td>${sign(o.r)}</td><td class="k">${o.w}</td><td>${o.b ? sign((o.r / o.b * 6).toFixed(1)) : '-'}</td></tr>${o.overs.length ? `<tr class="bb"><td colspan="6"><div>${o.overs.slice(cut).map((v) => `<span>${v.map(([t, c]) => `<i class="${c}">${t}</i>`).join('')}</span>`).join('')}</div></td></tr>` : ''}</tbody>`; }).join('');
  return `<div class="half"><table class="ba"><thead><tr><th>Batting</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead><tbody>${bat}${yet.length ? `<tr class="yet"><td colspan="6"><small>${I.at ? 'Still to bat' : 'Did not bat'}</small>${esc(yet.join(', '))}</td></tr>` : ''}</tbody></table><div class="tot"><span>Extras <b>${I.extras}</b></span><span>${overs(I.balls)} ${I.balls === 6 ? 'over' : 'overs'}</span><b class="k">${score(I)}</b></div>${I.fall.length && !I.many ? `<p class="fow"><b>Fall of wickets</b> ${esc(I.fall.join(', '))}</p>` : ''}</div>
<div class="half">${bowl ? `<table class="bo"><thead><tr><th>Bowling</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th></tr></thead>${bowl}</table>` : ''}${I.old ? '<p class="fow">This match began before the game wrote down every ball, so single balls are not shown.</p>' : ''}${!all && I.bowl.some((o) => o.overs.length > SHOWN) ? `<button class="more">Show every over</button><p class="fow">The last ${SHOWN} overs of each bowler are shown.</p>` : ''}</div>`;
}
const score = (I) => `${sign(I.runs)}/${I.wk}${I.dec ? ' dec' : ''}`;

// a team match, as the room tells it (src/team.js). names: both teams
export function teamSheet(T, names) {
  const who = (p) => T.who.find((w) => w.p === p)?.name ?? T.cast?.[p] ?? 'A player', now = T.inn.length - 1;
  return { note: `${names[T.inn[0].side]} batted first.${T.inn.length > 1 ? ` Target ${T.inn[0].runs + 1}.` : ''}`, teams: T.inn.map((I, i) => {
    const log = I.log ?? [], men = T.who.filter((w) => w.side === I.side).map((w) => ({ k: w.p, n: w.name })); for (const [a] of log) if (!men.some((m) => m.k === a)) men.push({ k: a, n: who(a) });
    return { name: names[I.side], side: I.side, I: sum(log, { men, name: who, at: i === now && T.phase === 'play' ? [T.bat] : null, runs: I.runs, wk: I.wk }) };
  }) };
}

let box = null, get = null, open = 0, all = false, opt = {};
function draw() {
  const q = get?.(); if (!q) return close(); open = Math.min(open, q.teams.length - 1); const s = box.firstChild, y = s.scrollTop;
  s.innerHTML = `<div class="hd"><h3>Score card</h3><button class="x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#1b1a2b" stroke-width="3.6" stroke-linecap="round"/></svg></button></div><div class="tabs">${q.teams.map((t, i) => `<button class="c${t.side}" aria-pressed="${i === open}"><span>${esc(t.name)}</span><b>${score(t.I)}</b></button>`).join('')}</div>${q.note ? `<p class="nt">${esc(q.note)}</p>` : ''}${innings(q.teams[open].I, all)}${opt.acts?.length ? `<div class="acts">${opt.acts.map(([t, v]) => `<button value="${v}">${t}</button>`).join('')}</div>` : ''}`;
  s.scrollTop = y; s.querySelector('.x').onclick = () => { opt.tap?.(); close(); };
  s.querySelectorAll('.tabs button').forEach((b, i) => { b.onclick = () => { opt.tap?.(); open = i; s.scrollTop = 0; draw(); }; }); const m = s.querySelector('.more'); if (m) m.onclick = () => { opt.tap?.(); all = true; draw(); };
  for (const b of s.querySelectorAll('.acts button')) b.onclick = () => { opt.tap?.(); const f = opt.act; opt.shut = null; close(); f(b.value); };
}
// data() gives { note, teams: [{ name, side, I }] } and is asked again after every ball. o: tap (the sound), shut (called when it closes), acts and act (buttons at the end)
export function show(data, o = {}) {
  if (!box) { document.head.insertAdjacentHTML('beforeend', `<style>${CSS}</style>`); box = document.createElement('div'); box.id = 'full'; box.className = 'panel'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Score card'); box.innerHTML = '<div class="sheet"></div>'; $('ui').append(box); box.onclick = (e) => { if (e.target === box) close(); }; addEventListener('keydown', (e) => { if (e.key === 'Escape' && close()) e.stopImmediatePropagation(); }, true); }
  get = data; opt = o; all = false; open = 99; box.classList.add('show'); draw(); box.firstChild.scrollTop = 0;
}
export const news = () => { if (box?.classList.contains('show')) draw(); };
export function close() { if (!box?.classList.contains('show')) return false; box.classList.remove('show'); get = null; const f = opt.shut; opt = {}; f?.(); return true; }
// the score itself becomes the button
export function onScore(has, may, go) {
  const c = document.querySelector('.cards'); document.head.insertAdjacentHTML('beforeend', `<style>${TAP}</style>`); c.setAttribute('aria-label', 'Open the score card');
  c.addEventListener('pointerdown', (e) => { if (may()) e.stopPropagation(); }); c.addEventListener('click', () => { if (may()) go(); });
  return () => { const on = has(); c.classList.toggle('tap', on); if (on) c.setAttribute('role', 'button'); else c.removeAttribute('role'); };
}
const CSS = `
#full{background:#101b2ac9;justify-content:center;z-index:6;display:none}#full.show{display:flex}#full .sheet{width:min(430px,calc(100vw - 16px));max-height:100%;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:12px 11px 13px;text-align:left}
#full .hd{display:flex;align-items:center;justify-content:space-between;margin:0 3px 8px}#full .x{width:42px;height:42px;padding:0;border:3px solid var(--ink);border-radius:13px;background:#fff;display:grid;place-items:center}#full .x svg{width:22px;height:22px}
#full .tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px}#full .tabs button{display:flex;align-items:center;justify-content:space-between;gap:6px;height:50px;padding:3px 11px 0;border:3px solid var(--ink);border-radius:14px;font:400 19px/1 Bangers;background:#fff;opacity:.72}#full .tabs span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#full .tabs b{font-weight:400;font-size:25px}#full .tabs [aria-pressed=true]{opacity:1;box-shadow:0 4px 0 var(--ink)}#full .tabs .c0[aria-pressed=true]{background:#23d3c8}#full .tabs .c1[aria-pressed=true]{background:#ee4630;color:#fff}
#full p{margin:9px 5px 0;font:800 15px/1.25 Baloo}#full p.fow{font-weight:600;font-size:14px;margin:6px 5px 0}#full .half{min-width:0}
#full table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:3px solid var(--ink);border-radius:14px;overflow:hidden;margin-top:10px;font:600 16px/1.15 Baloo;font-variant-numeric:tabular-nums}#full thead tr{background:var(--ink)}#full th{color:var(--cream);font:800 13.5px/1 Baloo;padding:7px 3px 5px;text-align:right}#full th:first-child{font:400 19px/1 Bangers;letter-spacing:.4px;text-align:left;padding-left:10px;color:var(--y)}#full td{padding:5px 3px 3px;text-align:right;width:36px}#full td:last-child,#full th:last-child{padding-right:10px;width:50px}#full td:first-child{text-align:left;padding-left:10px;width:auto}
#full .ba tbody tr+tr td,#full .bo tbody+tbody tr:first-child td{border-top:1.5px solid #1b1a2b22}#full td b{font-weight:800;font-size:16.5px}#full td small{display:block;font:600 13px/1.2 Baloo;color:#5b5866}#full .k{font:400 23px/1 Bangers;padding-top:6px}#full thead th:not(:last-child){box-shadow:1px 0 var(--ink)}#full tr.on{background:#ffe89a}#full tr.on td:not(:last-child){box-shadow:1px 0 #ffe89a}#full .more{height:38px;width:100%;margin-top:8px;border:2.5px solid var(--ink);border-radius:12px;background:var(--cream);font:800 14.5px/1 Baloo;padding-top:3px}#full .acts{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px;margin-top:12px}#full .acts button{min-height:46px;border:3px solid var(--ink);border-radius:14px;background:var(--t);font:400 20px/1 Bangers;padding:5px 6px 2px}#full tr.yet td{width:auto;padding-right:10px;line-height:1.25}#full em{font:800 11.5px/1 Baloo;background:var(--ink);color:var(--y);border-radius:6px;padding:3px 6px 1px;margin-left:3px;vertical-align:2px}
#full .tot{display:flex;align-items:center;gap:14px;background:var(--cream);margin:6px 5px 0;font:600 15px/1 Baloo}#full .tot span:first-child{flex:1}#full .tot .k{font-size:27px;padding:0 4px}
#full .bb td{padding:0 8px 8px 10px!important}#full .bb div{display:flex;flex-wrap:wrap;gap:6px}#full .bb span{display:flex;gap:3px;background:#efe6cf;border-radius:9px;padding:3px 4px}#full .bb i{min-width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:800 13.5px/1 Baloo;padding-top:2px;background:#fff;color:var(--ink)}#full .bb .z{color:#77737f}#full .bb .f{background:#23d3c8}#full .bb .s{background:var(--y)}#full .bb .w{background:#d8311f;color:#fff}#full .bb .n{background:#ffe0b0;font-size:11.5px;border-radius:8px;padding:2px 4px 0}#full .bb .wd{font-size:11.5px;border-radius:8px;padding:2px 3px 0;background:#ffc9ea}
@media(min-width:720px){#full .sheet{width:min(900px,94vw)!important;display:grid;grid-template-columns:1fr 1fr;gap:0 14px;align-items:start}#full .hd,#full .tabs,#full .nt,#full .acts{grid-column:1/-1}}
`;
const TAP = `.cards.tap{width:fit-content;pointer-events:auto;cursor:pointer;position:relative}.cards.tap::after{content:"";position:absolute;right:-34px;bottom:6px;width:26px;height:26px;border:2.5px solid var(--ink);border-radius:9px;background:var(--y) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 7h12M6 12h12M6 17h7' stroke='%231b1a2b' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E") center/20px no-repeat}`;
