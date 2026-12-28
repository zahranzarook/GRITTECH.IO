// What a phone or browser reports about play, and the page that shows the totals (/players).
// Everything here is a sum for a whole day. No name, no id and no internet address is kept.
const PLACES = { ios: 'iPhone and iPad', mac: 'Mac', android: 'Android', windows: 'Windows', 'web-m': 'Website on phones', 'web-c': 'Website on computers' };
const GROUNDS = { village: 'The village', city: 'City car park', flats: 'The flats', school: 'School ground', street: 'Main road', london: 'London', melbourne: 'Melbourne', capetown: 'Cape Town', dharamshala: 'Dharamshala', galle: 'Galle', khettarama: 'Khettarama', pallekele: 'Pallekele', dambulla: 'Dambulla' };
const upTo = (x, most) => Math.min(most, Math.max(0, Math.trunc(Number(x)) || 0));
const plus = (o, k, n = 1) => { if (n) o[k] = (o[k] ?? 0) + n; };

// one report, checked. site: it came from the website, not from an app
export function report(m, site) {
  const on = Object.hasOwn(PLACES, m.on) && m.on.startsWith('web') === site ? m.on : site ? 'web-c' : null; if (!on) return null;
  const g = {}, s = {}; for (const k of Object.keys(GROUNDS)) { const n = upTo(m.g?.[k], 60), b = m.v === 2 ? upTo(m.s?.[k], 200) : n; if (n) g[k] = n; if (b) s[k] = b; }      // a page from before the starts were counted: what it finished, it started
  return { on, app: m.app === 'cricket' ? 'cricket' : 'life', first: m.first === true, fresh: m.fresh === true, week: m.week === true, month: m.month === true, friends: m.friends === true, world: upTo(m.world, 600), cricket: upTo(m.cricket, 600), boards: upTo(m.boards, 300), views: upTo(m.views, 3000), sixes: upTo(m.sixes, 2000), runs: upTo(m.runs, 12000), g, s };
}
// d: everything about one day
export function add(d, r) {
  plus(d, 'n'); const s = d[r.on] ??= {};
  if (r.first) { plus(s, 'p'); plus(d, 'app-' + r.app); if (r.fresh) plus(s, 'f'); if (r.week) plus(s, 'w'); if (r.month) plus(s, 'm'); }
  if (r.friends) plus(d, 'friends');
  for (const k of ['world', 'cricket']) { plus(d, k, r[k]); plus(s, 't', r[k]); } for (const k of ['boards', 'views', 'sixes', 'runs']) plus(d, k, r[k]);
  if (!d.starts) { d.starts = 1; for (const k in GROUNDS) plus(d, 's-' + k, d['g-' + k] ?? 0); }      // the same for the matches of a day that began without this count
  for (const k in r.g) plus(d, 'g-' + k, r.g[k]); for (const k in r.s) plus(d, 's-' + k, r.s[k]); return d;
}

const num = (n) => Number(n ?? 0).toLocaleString('en-US'), esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const place = (c) => { try { return c === 'XX' || c === 'T1' ? 'Unknown' : new Intl.DisplayNames(['en'], { type: 'region' }).of(c); } catch { return 'Unknown'; } };
const date = (d, o = { weekday: 'short' }) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { ...o, day: 'numeric', month: 'short', timeZone: 'UTC' });
const hours = (min) => min < 600 ? `${num(Math.round(min))} min` : `${num(Math.round(min / 60))} h`;
const box = (n, t, small) => `<div><b>${n}</b><span>${t}</span>${small ? `<small>${small}</small>` : ''}</div>`;
// rows with a bar, longest first
const bars = (rows, unit = '') => { const top = Math.max(1, ...rows.map((r) => r[1])); return `<table class="bars">${rows.map(([t, n, more]) => `<tr><td>${esc(t)}</td><td><i style="width:${n ? Math.max(1.5, n / top * 100).toFixed(1) : 0}%"></i></td><td>${num(n)}${unit}${more ? `<small>${more}</small>` : ''}</td></tr>`).join('')}</table>`; };

// s: { today, total, days: [{ day, players, fresh }], countries, names, stats: [{ day, d }] } newest day first
export function page(s) {
  const from = (n) => new Date(Date.parse(s.today) - n * 864e5).toISOString().slice(0, 10), monday = from((new Date(s.today).getUTCDay() + 6) % 7), month = s.today.slice(0, 7), since = s.stats.at(-1)?.day ?? s.today;
  const sum = (k, ok = () => true) => s.stats.reduce((a, r) => a + (ok(r.day) ? r.d[k] ?? 0 : 0), 0), of = (p, k, ok = () => true) => s.stats.reduce((a, r) => a + (ok(r.day) ? r.d[p]?.[k] ?? 0 : 0), 0), all = (k, ok) => Object.keys(PLACES).reduce((a, p) => a + of(p, k, ok), 0);
  const today = (d) => d === s.today, last30 = (d) => d > from(30), played = s.days.find((d) => d.day === s.today) ?? { players: 0, fresh: 0 }, apps = ['ios', 'mac', 'android', 'windows'], appFresh = apps.reduce((a, p) => a + of(p, 'f'), 0);
  const firstView = s.stats.findLast((r) => r.d.views)?.day, seen = (ok) => sum('boards', ok) + sum('views', ok), minutes = sum('world') + sum('cricket'), visits = all('p'), chart = s.days.filter((d) => last30(d.day)).reverse(), top = Math.max(1, ...chart.map((d) => d.players)), started = (g, ok = () => true) => s.stats.reduce((a, r) => a + (ok(r.day) ? r.d[(r.d.starts ? 's-' : 'g-') + g] ?? 0 : 0), 0), games = Object.keys(GROUNDS).map((g) => [GROUNDS[g], started(g), sum('g-' + g), sum('f-' + g)]).filter((r) => r[1] || r[3]).sort((a, b) => b[1] + b[3] - a[1] - a[3]), col = (i) => games.reduce((a, r) => a + r[i], 0);
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Players · Village Life</title>
<style>*{box-sizing:border-box}body{margin:0;background:#101211;color:#e9ece7;font:16px/1.5 system-ui,sans-serif}main{max-width:920px;margin:auto;padding:32px 20px 48px}h1{font-size:26px;margin:0}h2{font-size:17px;margin:0 0 10px}p,small,th,.two span{color:#9aa39b}p{font-size:14px;margin:8px 0 0}
section{margin-top:36px}.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:16px}.two div{background:#1b1f1c;border-radius:14px;padding:14px 16px}.two b{display:block;font-size:30px;line-height:1.2}.two span{display:block;font-size:14px}small{display:block;font-size:13px}
.side{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:36px;margin-top:36px}.side section{margin:0}table{width:100%;border-collapse:collapse}td,th{padding:8px 0;border-bottom:1px solid #2b302c;text-align:right;font-weight:400;font-variant-numeric:tabular-nums}td:first-child,th:first-child{text-align:left}th{font-size:14px}
.bars{table-layout:fixed}.bars td:first-child{width:40%}.bars td:last-child{width:62px}.bars td:nth-child(2){padding:0 12px}.bars i{display:block;height:10px;border-radius:0 4px 4px 0;background:#7fb23f}.cols{display:flex;align-items:flex-end;gap:2px;height:150px;border-bottom:1px solid #454c46;margin-top:26px}.cols div{flex:1;max-width:44px;height:100%;display:flex;align-items:flex-end;position:relative}.cols i{display:block;width:100%;border-radius:4px 4px 0 0;background:#7fb23f}.cols div:hover i,.cols div:focus i{background:#a5d860}
.cols em{display:none;position:absolute;bottom:100%;left:50%;transform:translateX(-50%);background:#e9ece7;color:#101211;font-style:normal;font-size:13px;line-height:1.3;border-radius:8px;padding:5px 9px;white-space:nowrap;z-index:1}.cols div:hover em,.cols div:focus em{display:block}.cols div:first-child em{left:0;transform:none}.cols div:last-child em{left:auto;right:0;transform:none}.ends{display:flex;justify-content:space-between;font-size:13px;color:#9aa39b;margin-top:4px}details{margin-top:14px}summary{cursor:pointer;color:#9aa39b;font-size:14px}</style></head>
<body><main><h1>Village Life and Village Cricket</h1><p>${date(s.today, { weekday: 'long' })}, Dubai time</p>
<div class="two">${box(num(s.total), 'players in all', 'since 22 Dec 2026')}${box(num(played.players), 'played today', `${num(played.fresh)} for the first time`)}${box(num(all('w', (d) => d >= monday)), 'different players this week', since > monday ? `counted from ${date(since, {})}` : 'since Monday')}${box(num(all('m', (d) => d.startsWith(month))), 'different players this month', since > month + '-01' ? `counted from ${date(since, {})}` : '')}</div>
<section><h2>Where they play</h2><table><tr><th></th><th>Today</th><th>This month</th><th>New players, in all</th></tr>${Object.entries(PLACES).map(([p, t]) => `<tr><td>${t}</td><td>${num(of(p, 'p', today))}</td><td>${num(of(p, 'm', (d) => d.startsWith(month)))}</td><td>${num(of(p, 'f'))}</td></tr>`).join('')}</table>
<p>${num(appFresh)} players in the apps and ${num(Math.max(0, s.total - appFresh))} on the website since the start. The split by device began on ${date(since, {})}.</p></section>
<section><h2>Players each day</h2><div style="max-width:${Math.max(7, chart.length) * 46}px"><div class="cols">${chart.map((d) => `<div tabindex="0"><i style="height:${(d.players / top * 100).toFixed(1)}%"></i><em>${date(d.day)}<br>${num(d.players)} played, ${num(d.fresh)} new</em></div>`).join('')}</div>${chart.length ? `<div class="ends"><span>${date(chart[0].day)}</span><span>Most in one day: ${num(top)}</span><span>${date(chart.at(-1).day)}</span></div>` : ''}</div>
<details><summary>Show as a table</summary><table><tr><th>Day</th><th>Played</th><th>First time</th><th>Came back</th></tr>${s.days.slice(0, 60).map((d) => `<tr><td>${date(d.day)}</td><td>${num(d.players)}</td><td>${num(d.fresh)}</td><td>${num(d.players - d.fresh)}</td></tr>`).join('')}</table></details></section>
<section><h2>How much they play</h2><div class="two">${box(hours(minutes), 'played in all', `${hours(sum('world', today) + sum('cricket', today))} today`)}${box(visits ? `${(minutes / visits).toFixed(1)} min` : '0 min', 'per player a day')}${box(num(col(1)), 'matches started against the computer', `${num(col(2))} played to the end`)}${box(num(sum('sixes')), 'sixes hit', `${num(sum('runs'))} runs`)}${box(num(seen()), 'times a brand board was seen', `${num(seen(today))} today`)}${box(num(sum('boards')), 'of these in a close-up', `${num(sum('boards', today))} today, about 2 seconds each`)}</div>
<p>Cricket ${hours(sum('cricket'))}, open world ${hours(sum('world'))}. ${num(s.names)} players have a name on the leaderboard. Counted from ${date(since, {})}.</p>
<p>A brand board counts as seen when at least half of it is on the screen for one second, and again each time it comes back into view.${firstView ? ` Until ${date(firstView, {})} only the close-ups were counted.` : ''}</p></section>
<section><h2>Playing together</h2><div class="two">${box(num(sum('friends', today)), 'played with friends today', `${num(sum('friends'))} player days in all`)}${box(num(sum('groups')), 'groups created', `${num(sum('groups-on'))} started a match`)}${box(num(sum('groups-p')), 'players in those matches', sum('groups-on') ? `${(sum('groups-p') / sum('groups-on')).toFixed(1)} in each` : '')}${box(num(sum('pairs')), 'matches of two created', `${num(sum('pairs-on'))} were played`)}</div>
<p>A group is a team match with up to six people. ${num(s.rooms)} of ${num(s.limit)} free match rooms used today.</p></section>
<div class="side"><section><h2>Countries, players in all</h2>${bars(s.countries.map((c) => [place(c.country), c.n, `${Math.round(c.n / Math.max(1, s.total) * 100) || 'under 1'}%`]))}</section>
<section><h2>Matches on each ground</h2>${games.length ? `<table><tr><th></th><th>Started</th><th>Finished</th><th>With friends</th></tr>${games.map((r) => `<tr><td>${r[0]}</td>${r.slice(1).map((n) => `<td>${num(n)}</td>`).join('')}</tr>`).join('')}</table>
<p>Started and finished are matches against the computer. Matches with friends are counted when they start, by ground from the afternoon of 28 Dec.</p>` : '<p>Nothing yet.</p>'}</section></div>
<section><p>A player is one phone, computer or browser that played for at least 10 seconds, counted once a day. Someone who uses two devices counts twice. Version 1.0 of the apps is not counted. All numbers are totals: no names, ids or internet addresses are kept.</p></section></main></body></html>`;
}
