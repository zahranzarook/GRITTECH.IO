// Player counter for Village Life. The game's own files are served without running this code;
// it only answers POST /played (a few times per player per day), GET /players (the numbers, see stats.js)
// /room (cricket between two friends, see room.js), /board (the leaderboard, see board.js),
// /house (the houses people build, see homes.js)
// and /wind (the real wind at the stadiums, see wind.js).
import { DurableObject } from 'cloudflare:workers';
import { CODE, newCode } from './room.js';
import { add, page, report } from './stats.js';
import { wind, windPlace } from './wind.js';
export { Room } from './room.js';
export { Board } from './board.js';
export { Homes } from './homes.js';

const ROOMS_A_DAY = 1200, TEAMS_A_DAY = 100, REPORTS_A_DAY = 40000;
const LANKA = ['galle', 'khettarama', 'pallekele', 'dambulla'];      // never shown in Village Cricket
const APPS = ['https://localhost', 'capacitor://localhost'];      // the Android and iPhone apps
const day = () => new Date(Date.now() + 4 * 36e5).toISOString().slice(0, 10); // Dubai's date

export class Counter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS played (day TEXT, country TEXT, players INTEGER, fresh INTEGER, PRIMARY KEY (day, country)) WITHOUT ROWID; CREATE TABLE IF NOT EXISTS stats (day TEXT PRIMARY KEY, d TEXT) WITHOUT ROWID');
  }
  add(country, fresh) {
    this.sql.exec('INSERT INTO played VALUES (?, ?, 1, ?) ON CONFLICT DO UPDATE SET players = players + 1, fresh = fresh + excluded.fresh', day(), country, fresh ? 1 : 0);
  }
  // everything else about a day is one row, so a report writes two rows at most. Answers false when phones should report only once a day
  day() { const d = this.sql.exec('SELECT d FROM stats WHERE day = ?', day()).toArray()[0]; return d ? JSON.parse(d.d) : {}; }
  keep(d) { this.sql.exec('INSERT INTO stats VALUES (?, ?) ON CONFLICT DO UPDATE SET d = excluded.d', day(), JSON.stringify(d)); }
  report(country, r) { if (r.first) this.add(country, r.fresh); const d = add(this.day(), r); this.keep(d); return d.n < REPORTS_A_DAY; }
  // a match of two (pairs) or a group was created, or started with this many players
  match(team, players, ground) { const d = this.day(), k = team ? 'groups' : 'pairs', up = (q, n) => { d[q] = (d[q] ?? 0) + n; }; if (players) { up(k + '-on', 1); up(k + '-p', players); up('f-' + ground, 1); } else up(k, 1); this.keep(d); }
  // new rooms are limited each day (UTC, like Cloudflare's own limit), so that friend matches never outgrow the free plan
  // a team match has up to six phones, so it counts as three rooms and has its own, lower limit
  room(team) {
    const d = new Date().toISOString().slice(0, 10), kv = this.ctx.storage.kv, n = (kv.get('rooms')?.[d] ?? 0) + (team ? 3 : 1), t = (kv.get('teams')?.[d] ?? 0) + 1;
    if (n > ROOMS_A_DAY || team && t > TEAMS_A_DAY) return false;
    kv.put('rooms', { [d]: n }); if (team) kv.put('teams', { [d]: t }); return true;
  }
  wind(ground) { return wind(this.ctx.storage.kv, ground); }
  // team matches that anyone may join. Each stays on the list for 15 minutes at most
  open(code, m) {
    const kv = this.ctx.storage.kv, t = Date.now(), was = kv.get('open') ?? {}, all = Object.fromEntries(Object.entries(was).filter(([k, v]) => k !== code && v.until > t).slice(-49));
    if (m) all[code] = m; kv.put('open', all);
  }
  waiting(world) { const t = Date.now(); return Object.entries(this.ctx.storage.kv.get('open') ?? {}).filter(([, m]) => m.until > t && m.players < (m.size ?? 6) && !(world && LANKA.includes(m.ground))).map(([code, m]) => ({ code, ...m, until: undefined, left: Math.ceil((m.until - t) / 6e4) })).sort((a, b) => b.left - a.left).slice(0, 12); }
  read() {
    const all = (q, ...a) => this.sql.exec(q, ...a).toArray();
    return {
      today: day(), rooms: this.ctx.storage.kv.get('rooms')?.[new Date().toISOString().slice(0, 10)] ?? 0, limit: ROOMS_A_DAY,
      total: all('SELECT COALESCE(SUM(fresh), 0) AS n FROM played')[0].n,
      days: all('SELECT day, SUM(players) AS players, SUM(fresh) AS fresh FROM played GROUP BY day ORDER BY day DESC LIMIT 60'),
      countries: all('SELECT country, SUM(fresh) AS n FROM played GROUP BY country HAVING n > 0 ORDER BY n DESC LIMIT 15'),
      stats: all('SELECT day, d FROM stats ORDER BY day DESC LIMIT 800').map((r) => ({ day: r.day, d: JSON.parse(r.d) })),
    };
  }
}

const room = (env, code) => env.ROOM.get(env.ROOM.idFromName(code));

export default {
  async fetch(req, env) {
    const url = new URL(req.url), from = req.headers.get('Origin'), app = APPS.includes(from), ours = app || from === url.origin, counter = () => env.COUNTER.get(env.COUNTER.idFromName('all')), board = () => env.BOARD.get(env.BOARD.idFromName('all'));
    if (url.pathname === '/played' && req.method === 'POST') {
      const headers = app ? { 'Access-Control-Allow-Origin': from } : {}; if (!ours) return new Response(null, { status: 403 }); if (Number(req.headers.get('Content-Length')) > 1000) return new Response(null, { status: 413, headers });
      // a page opened before this counter existed sends nothing but the address, once a day
      const text = (await req.text()).slice(0, 1000); let m; try { m = text ? JSON.parse(text) : { first: true, fresh: url.searchParams.has('new') }; } catch { /* not ours */ }
      const r = m && typeof m === 'object' && report(m, !app); if (!r) return new Response(null, { status: 400, headers });
      const more = await counter().report(/^[A-Z][A-Z0-9]$/.test(req.cf?.country) ? req.cf.country : 'XX', r);
      return new Response(null, { status: more ? 204 : 202, headers });
    }
    if (url.pathname === '/players' && req.method === 'GET') {
      return new Response(page({ ...await counter().read(), ...await board().numbers() }), { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });
    }
    if (url.pathname === '/wind' && req.method === 'GET') {
      const ground = url.searchParams.get('ground'), headers = { 'Access-Control-Allow-Origin': app ? from : url.origin, Vary: 'Origin' }; if (!windPlace(ground)) return new Response(null, { status: 404, headers });
      const w = await counter().wind(ground); return w ? Response.json(w, { headers: { ...headers, 'Cache-Control': 'public, max-age=1800' } }) : new Response(null, { status: 503, headers });
    }
    if (url.pathname === '/room' && req.method === 'POST') {
      if (!ours) return new Response(null, { status: 403 });
      const headers = app ? { 'Access-Control-Allow-Origin': from } : {}, q = Object.fromEntries(url.searchParams), team = q.team === '1';
      if (!await counter().room(team)) return new Response(null, { status: 429, headers });
      const overs = Number(url.searchParams.get('overs')), rules = url.searchParams.get('rules'), ground = url.searchParams.get('ground');
      for (let i = 0; i < 5; i++) { const code = newCode(); if (await room(env, code).create(overs, rules, ground, team && { code, format: q.format, world: q.world === '1', size: +q.size })) { await counter().match(team); return Response.json({ code }, { headers }); } }
      return new Response(null, { status: 503 });
    }
    if (url.pathname === '/open' && req.method === 'GET') {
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
    const home = url.pathname.match(/^\/house\/(save|load)$/)?.[1];
    if (home) {
      if (req.method !== 'POST' || !ours) return new Response(null, { status: 403 }); const headers = { 'Cache-Control': 'no-store', ...(app && { 'Access-Control-Allow-Origin': from }) };
      if (Number(req.headers.get('Content-Length')) > 2000) return new Response(null, { status: 413, headers }); let m; try { m = JSON.parse((await req.text()).slice(0, 2000)); } catch { /* not ours */ } if (!m || typeof m !== 'object') return new Response(null, { status: 400, headers });
      const r = await env.HOMES.get(env.HOMES.idFromName('all'))[home](m, req.headers.get('CF-Connecting-IP') ?? ''); return Response.json(r.body, { status: r.status, headers });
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
