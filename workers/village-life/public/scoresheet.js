// The full score card of a match, like on a real scoreboard: both innings, every batter, every bowler and every ball they bowled.
// It opens with a tap on the score and closes with a tap; the match screen itself stays as it is.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`), overs = (b) => b % 6 ? `${b / 6 | 0}.${b % 6}` : `${b / 6}`;
const HOW = { BOWLED: (o) => `b ${o.bowl}`, LBW: (o) => `lbw b ${o.bowl}`, CAUGHT: (o) => o.by === o.bowl ? `c & b ${o.bowl}` : `c ${o.by ? o.by + ' ' : ''}b ${o.bowl}`, 'RUN OUT': (o) => `run out${o.by ? ` (${o.by})` : ''}`, 'OVER THE FENCE': (o) => `over the fence b ${o.bowl}` };

// balls: every ball of an innings in order, { bat, bowl, runs, wide, out, by }. order: the batting side. at: who is batting now
export function sum(balls, order, at) {
  const men = order.map((n) => ({ n, r: 0, b: 0, f: 0, s: 0, how: '' })), bowl = [], I = { runs: 0, wk: 0, balls: 0, wide: 0, men, bowl, fall: [], at }; let last = null, clean = 0;
  for (const q of balls) {
    const b = men.find((m) => m.n === q.bat); let o = bowl.find((m) => m.n === q.bowl); if (!o) bowl.push(o = { n: q.bowl, b: 0, r: 0, w: 0, m: 0, overs: [] }); if (last !== o || I.balls % 6 === 0 && !o.open) { o.overs.push([]); o.open = true; clean = 0; } last = o;
    const runs = q.wide ? 1 : q.runs; I.runs += runs; o.r += runs; clean += runs; o.overs.at(-1).push(q.wide ? 'wd' : q.out ? 'W' : runs); if (q.wide) { I.wide++; continue; }
    I.balls++; o.b++; b.b++; b.r += runs; if (runs === 4) b.f++; if (runs === 6) b.s++;
    if (q.out) { I.wk++; if (q.out !== 'RUN OUT') o.w++; b.how = (HOW[q.out] ?? (() => q.out.toLowerCase()))(q); I.fall.push(`${I.runs}/${I.wk} ${q.bat} (${overs(I.balls)})`); }
    if (I.balls % 6 === 0) { o.open = false; if (!clean) o.m++; }
  }
  return I;
}
const ball = (t) => `<i class="${t === 'W' ? 'w' : t === 4 ? 'f' : t === 6 ? 's' : t === 'wd' ? 'wd' : t ? '' : 'z'}">${t}</i>`;
export function innings(I) {
  const seen = (m) => m.b || m.how || I.at?.includes(m.n), yet = I.men.filter((m) => !seen(m)).map((m) => m.n);
  const bat = I.men.filter(seen).map((m) => { const on = I.at?.includes(m.n); return `<tr class="${on ? 'on' : ''}"><td><b>${esc(m.n)}${on ? ' <em>batting</em>' : ''}</b><small>${m.how ? esc(m.how) : 'not out'}</small></td><td class="k">${m.r}</td><td>${m.b}</td><td>${m.f}</td><td>${m.s}</td><td>${m.b ? Math.round(m.r / m.b * 100) : '-'}</td></tr>`; }).join('');
  const bowl = I.bowl.map((o) => `<tbody><tr><td><b>${esc(o.n)}</b></td><td>${overs(o.b)}</td><td>${o.m}</td><td>${o.r}</td><td class="k">${o.w}</td><td>${(o.r / Math.max(1, o.b) * 6).toFixed(1)}</td></tr><tr class="bb"><td colspan="6"><div>${o.overs.map((v) => `<span>${v.map(ball).join('')}</span>`).join('')}</div></td></tr></tbody>`).join('');
  return `<div class="half"><table class="ba"><thead><tr><th>Batting</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead><tbody>${bat}${yet.length ? `<tr class="yet"><td colspan="6"><small>${I.at ? 'Still to bat' : 'Did not bat'}</small>${esc(yet.join(', '))}</td></tr>` : ''}</tbody></table><div class="tot"><span>Extras <b>${I.wide}</b></span><span>${overs(I.balls)} overs</span><b class="k">${I.runs}/${I.wk}</b></div>${I.fall.length ? `<p class="fow"><b>Fall of wickets</b> ${esc(I.fall.join(', '))}</p>` : ''}</div>
<div class="half"><table class="bo"><thead><tr><th>Bowling</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th></tr></thead>${bowl}</table></div>`;
}
// q: { note, teams: [{ name, side, I }] } in batting order. open: which innings is shown first
export function sheet(q, open) {
  return `<div class="hd"><h3>Score card</h3><button class="x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="#1b1a2b" stroke-width="3.6" stroke-linecap="round"/></svg></button></div><div class="tabs">${q.teams.map((t, i) => `<button class="c${t.side}" aria-pressed="${i === open}"><span>${esc(t.name)}</span><b>${t.I.runs}/${t.I.wk}</b></button>`).join('')}</div>${q.note ? `<p class="nt">${esc(q.note)}</p>` : ''}${innings(q.teams[open].I)}`;
}
export const CSS = `
#full{background:#101b2ac9;justify-content:center;z-index:6;display:none}#full.show{display:flex}#full .sheet{width:min(430px,calc(100vw - 16px));max-height:100%;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;padding:12px 11px 13px;text-align:left}
#full .hd{display:flex;align-items:center;justify-content:space-between;margin:0 3px 8px}#full .x{width:42px;height:42px;padding:0;border:3px solid var(--ink);border-radius:13px;background:#fff;display:grid;place-items:center}#full .x svg{width:22px;height:22px}
#full .tabs{display:grid;grid-template-columns:1fr 1fr;gap:8px}#full .tabs button{display:flex;align-items:center;justify-content:space-between;gap:6px;height:50px;padding:3px 11px 0;border:3px solid var(--ink);border-radius:14px;font:400 19px/1 Bangers;background:#fff;opacity:.72}#full .tabs span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#full .tabs b{font-weight:400;font-size:25px}#full .tabs [aria-pressed=true]{opacity:1;box-shadow:0 4px 0 var(--ink)}#full .tabs .c0[aria-pressed=true]{background:#23d3c8}#full .tabs .c1[aria-pressed=true]{background:#ee4630;color:#fff}
#full p{margin:9px 5px 0;font:800 15px/1.25 Baloo}#full p.fow{font-weight:600;font-size:14px;margin:6px 5px 0}#full .half{min-width:0}
#full table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:3px solid var(--ink);border-radius:14px;overflow:hidden;margin-top:10px;font:600 16px/1.15 Baloo;font-variant-numeric:tabular-nums}#full thead tr{background:var(--ink)}#full th{color:var(--cream);font:800 13.5px/1 Baloo;padding:7px 3px 5px;text-align:right}#full th:first-child{font:400 19px/1 Bangers;letter-spacing:.4px;text-align:left;padding-left:10px;color:var(--y)}#full td{padding:5px 3px 3px;text-align:right;width:36px}#full td:last-child,#full th:last-child{padding-right:10px;width:50px}#full td:first-child{text-align:left;padding-left:10px;width:auto}
#full .ba tbody tr+tr td,#full .bo tbody+tbody tr:first-child td{border-top:1.5px solid #1b1a2b22}#full td b{font-weight:800;font-size:16.5px}#full td small{display:block;font:600 13px/1.2 Baloo;color:#5b5866}#full .k{font:400 23px/1 Bangers;padding-top:6px}#full thead th:not(:last-child){box-shadow:1px 0 var(--ink)}#full tr.on{background:#ffe89a}#full tr.on td:not(:last-child){box-shadow:1px 0 #ffe89a}#full tr.yet td{width:auto;padding-right:10px;line-height:1.25}#full em{font:800 11.5px/1 Baloo;background:var(--ink);color:var(--y);border-radius:6px;padding:3px 6px 1px;margin-left:3px;vertical-align:2px}
#full .tot{display:flex;align-items:center;gap:14px;background:var(--cream);margin:6px 5px 0;font:600 15px/1 Baloo}#full .tot span:first-child{flex:1}#full .tot .k{font-size:27px;padding:0 4px}
#full .bb td{padding:0 8px 8px 10px!important}#full .bb div{display:flex;flex-wrap:wrap;gap:6px}#full .bb span{display:flex;gap:3px;background:#efe6cf;border-radius:9px;padding:3px 4px}#full .bb i{min-width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font:800 13.5px/1 Baloo;padding-top:2px;background:#fff;color:var(--ink)}#full .bb .z{color:#77737f}#full .bb .f{background:#23d3c8}#full .bb .s{background:var(--y)}#full .bb .w{background:#d8311f;color:#fff}#full .bb .wd{font-size:11.5px;border-radius:8px;padding:2px 3px 0;background:#ffc9ea}
.cards.tap{width:fit-content;pointer-events:auto;cursor:pointer;position:relative}.cards.tap::after{content:"";position:absolute;right:-34px;bottom:6px;width:26px;height:26px;border:2.5px solid var(--ink);border-radius:9px;background:var(--y) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 7h12M6 12h12M6 17h7' stroke='%231b1a2b' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E") center/20px no-repeat}
@media(min-width:720px){#full .sheet{width:min(900px,94vw)!important;display:grid;grid-template-columns:1fr 1fr;gap:0 14px;align-items:start}#full .hd,#full .tabs,#full .nt{grid-column:1/-1}}
`;
