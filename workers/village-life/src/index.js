// Player counter for Village Life. The game's own files are served without running this code;
// it only answers POST /played (once per player per day), GET /players (the numbers)
// /room (cricket between two friends, see room.js) and /board (the leaderboard, see board.js).
import { DurableObject } from 'cloudflare:workers';
import { CODE, newCode } from './room.js';
import { LIMITS } from './board.js';
export { Room } from './room.js';
export { Board } from './board.js';

const ROOMS_A_DAY = 1200, TEAMS_A_DAY = 100;
const APPS = ['https://localhost', 'capacitor://localhost'];      // the Android and iPhone apps
const day = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10); // Dubai's date

export class Counter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS played (day TEXT, country TEXT, players INTEGER, fresh INTEGER, PRIMARY KEY (day, country)) WITHOUT ROWID');
  }
  add(country, fresh) {
    this.sql.exec('INSERT INTO played VALUES (?, ?, 1, ?) ON CONFLICT DO UPDATE SET players = players + 1, fresh = fresh + excluded.fresh', day(), country, fresh ? 1 : 0);
  }
  // new rooms are limited each day (UTC, like Cloudflare's own limit), so that friend matches never outgrow the free plan
  // a team match has up to six phones, so it counts as three rooms and has its own, lower limit
  room(team) {
    const d = new Date().toISOString().slice(0, 10), kv = this.ctx.storage.kv, n = (kv.get('rooms')?.[d] ?? 0) + (team ? 3 : 1), t = (kv.get('teams')?.[d] ?? 0) + 1;
    if (n > ROOMS_A_DAY || team && t > TEAMS_A_DAY) return false;
    kv.put('rooms', { [d]: n }); if (team) kv.put('teams', { [d]: t }); return true;
  }
  // team matches that anyone may join. Each stays on the list for 15 minutes at most
  open(code, m) {
    const kv = this.ctx.storage.kv, t = Date.now(), was = kv.get('open') ?? {}, all = Object.fromEntries(Object.entries(was).filter(([k, v]) => k !== code && v.until > t).slice(-49));
    if (m) all[code] = m; kv.put('open', all);
  }
  waiting(world) { const t = Date.now(); return Object.entries(this.ctx.storage.kv.get('open') ?? {}).filter(([, m]) => m.until > t && m.players < (m.size ?? 6) && !(world && m.ground === 'galle')).map(([code, m]) => ({ code, ...m, until: undefined, left: Math.ceil((m.until - t) / 6e4) })).sort((a, b) => b.left - a.left).slice(0, 12); }
  read() {
    const all = (q, ...a) => this.sql.exec(q, ...a).toArray();
    return {
      rooms: this.ctx.storage.kv.get('rooms')?.[new Date().toISOString().slice(0, 10)] ?? 0,
      total: all('SELECT COALESCE(SUM(fresh), 0) AS n FROM played')[0].n,
      today: all('SELECT COALESCE(SUM(players), 0) AS n FROM played WHERE day = ?', day())[0].n,
      days: all('SELECT day, SUM(players) AS players, SUM(fresh) AS fresh FROM played GROUP BY day ORDER BY day DESC LIMIT 30'),
      countries: all('SELECT country, SUM(fresh) AS n FROM played GROUP BY country HAVING n > 0 ORDER BY n DESC LIMIT 15'),
    };
  }
}

const num = (n) => Number(n).toLocaleString('en-US');
const place = (c) => { try { return c === 'XX' || c === 'T1' ? 'Unknown' : new Intl.DisplayNames(['en'], { type: 'region' }).of(c); } catch { return 'Unknown'; } };
const date = (d) => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const page = (s) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Players · Village Life</title>
<style>body{margin:0;background:#101211;color:#e9ece7;font:16px/1.5 system-ui,sans-serif}main{max-width:560px;margin:auto;padding:32px 20px}h1{font-size:22px;margin:0 0 20px}h2{font-size:16px;margin:32px 0 6px}
.two{display:flex;gap:12px}.two div{flex:1;background:#1b1f1c;border-radius:14px;padding:16px}.two b{display:block;font-size:36px;line-height:1.15}table{width:100%;border-collapse:collapse}td,th{padding:9px 0;border-bottom:1px solid #2b302c;text-align:right;font-weight:400}td:first-child,th:first-child{text-align:left}th,p,.two span{color:#9aa39b}p{font-size:14px}</style></head>
<body><main><h1>Village Life players</h1><div class="two"><div><b>${num(s.total)}</b><span>players in all</span></div><div><b>${num(s.today)}</b><span>played today</span></div></div>
<h2>Friend matches</h2><p id="rooms" data-rooms="${s.rooms}" data-limit="${ROOMS_A_DAY}">${num(s.rooms)} of ${num(ROOMS_A_DAY)} free match rooms used today. The count starts again at 4 AM Dubai time.</p>
<h2>Leaderboard</h2><p>${num(s.names)} players have a name on the board. ${num(s.sent)} of ${num(LIMITS.send)} free score updates used today.</p>
<h2>By day</h2><table><tr><th>Day</th><th>Played</th><th>First time</th></tr>${s.days.map((d) => `<tr><td>${date(d.day)}</td><td>${num(d.players)}</td><td>${num(d.fresh)}</td></tr>`).join('')}</table>
<h2>By country</h2><table>${s.countries.map((c) => `<tr><td>${place(c.country)}</td><td>${num(c.n)}</td></tr>`).join('')}</table>
<p>A player is one browser that played for at least 10 seconds, counted once a day. Days follow Dubai time.</p></main></body></html>`;

const local = (url) => /^(localhost|127\.0\.0\.1)$/.test(url.hostname);      // trying it on a computer
const room = (env, code) => env.ROOM.get(env.ROOM.idFromName(code));

export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('Origin'), app = APPS.includes(from), ours = app || from === url.origin, counter = () => env.COUNTER.get(env.COUNTER.idFromName('all')), board = () => env.BOARD.get(env.BOARD.idFromName('all'));
    if (url.pathname === '/played' && req.method === 'POST') {
      if (req.headers.get('Origin') !== url.origin) return new Response(null, { status: 403 });
      await counter().add(/^[A-Z][A-Z0-9]$/.test(req.cf?.country) ? req.cf.country : 'XX', url.searchParams.has('new'));
      return new Response(null, { status: 204 });
    }
    if (url.pathname === '/players' && req.method === 'GET') {
      return new Response(page({ ...await counter().read(), ...await board().numbers() }), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    if (url.pathname === '/room' && req.method === 'POST') {
      if (!ours) return new Response(null, { status: 403 });
      const headers = app ? { 'Access-Control-Allow-Origin': from } : {}, q = Object.fromEntries(url.searchParams), team = q.team === '1';
      if (team && !app && !local(url)) return new Response(null, { status: 403 });            // team matches are only in the phone apps
      if (!await counter().room(team)) return new Response(null, { status: 429, headers });
      const overs = Number(url.searchParams.get('overs')), rules = url.searchParams.get('rules'), ground = url.searchParams.get('ground');
      for (let i = 0; i < 5; i++) { const code = newCode(); if (await room(env, code).create(overs, rules, ground, team && { code, format: q.format, world: q.world === '1', size: +q.size })) return Response.json({ code }, { headers }); }
      return new Response(null, { status: 503 });
    }
    if (url.pathname === '/open' && req.method === 'GET') {
      if (!app && !local(url)) return new Response(null, { status: 403 });
      return Response.json(await counter().waiting(url.searchParams.has('world')), { headers: { 'Cache-Control': 'no-store', ...(app && { 'Access-Control-Allow-Origin': from }) } });
    }
    const ask = url.pathname.match(/^\/board\/(top|join|login|send|face|report|remove)$/)?.[1];
    if (ask) {
      const headers = { 'Cache-Control': 'no-store', ...(app && { 'Access-Control-Allow-Origin': from }) }; let r;
      if (ask === 'top') { if (req.method !== 'GET') return new Response(null, { status: 405 }); r = await board().top(url.searchParams.get('by'), url.searchParams.get('name')?.slice(0, 40)); }
      else {
        const most = ask === 'face' ? 7500 : 1000;       // a picture is the only long message
        if (req.method !== 'POST' || !ours) return new Response(null, { status: 403 }); if (Number(req.headers.get('Content-Length')) > most) return new Response(null, { status: 413 });
        let m; try { m = JSON.parse((await req.text()).slice(0, most)); } catch { /* not ours */ } if (!m || typeof m !== 'object') return new Response(null, { status: 400, headers });
        r = ask === 'join' ? await board().join(m, /^[A-Z]{2}$/.test(req.cf?.country) ? req.cf.country : 'XX', req.headers.get('CF-Connecting-IP') ?? '') : ask === 'report' ? await board().report(m, req.headers.get('CF-Connecting-IP') ?? '') : await board()[ask === 'face' ? 'setFace' : ask](m);
      }
      return Response.json(r.body, { status: r.status, headers });
    }
    const code = url.pathname.match(/^\/room\/([^/]+)$/)?.[1];
    if (code && req.method === 'GET') {
      if (!CODE.test(code)) return new Response('No such match', { status: 404, headers: app ? { 'Access-Control-Allow-Origin': from } : {} });
      if (req.headers.get('Upgrade') === 'websocket') return ours ? room(env, code).fetch(req) : new Response(null, { status: 403 });
      const seen = await room(env, code).look();
      return Response.json(seen, { status: seen ? 200 : 404, headers: { 'Cache-Control': 'no-store', ...(app && { 'Access-Control-Allow-Origin': from }) } });
    }
    return new Response('Not found', { status: 404 });
  },
};
