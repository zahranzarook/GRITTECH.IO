// The cricket leaderboard: one nickname per player, no account and no email. It keeps the name, the player code (hashed),
// the country, the batting totals and a picture if the player adds one. Reports of a player keep a hash, never an address.
import { DurableObject } from 'cloudflare:workers';
import { clean, keyOf, wrong } from './names.js';

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';         // no 0, O, 1, I or L
const TOP = 50, DEEP = 3000;                               // rows shown, and how far down a player is told their rank
const HOUR = 36e5, DAY = 864e5, LONGEST = 300, MOST = 1010;  // the longest innings is fifty overs, and a chase ends at 1,000
// What the board may use in a day, so that the free plan always has room for the rest of the account.
export const LIMITS = { send: 12000, join: 3000, login: 1500, top: 8000, face: 1500, report: 500 };
const REPORTS = 2, NAMED = 5;                              // this many different people hide a photo, or a name, for everybody
const NUMS = ['runs', 'balls', 'sixes', 'fours', 'matches', 'best'];

const dubai = (t) => new Date(t + 4 * HOUR);
const dayOf = (t) => dubai(t).toISOString().slice(0, 10);
const weekOf = (t) => dayOf(t - ((dubai(t).getUTCDay() + 6) % 7) * DAY);      // the Monday it started on
const hash = async (salt, code) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${code}`))), (n) => n.toString(16).padStart(2, '0')).join('');
const random = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n * 2)).filter((x) => x < 248).slice(0, n), (x) => LETTERS[x % LETTERS.length]).join('');
const secret = () => { let s = ''; while (s.length < 6) s = (s + random(6)).slice(0, 6); return s; };
const say = (status, body) => ({ status, body });

// the numbers as sent, or null when no real batting could give them
export function real(d) {
  if (!d || typeof d !== 'object') return null; const o = {};
  for (const k of NUMS) { const v = d[k]; if (!Number.isInteger(v) || v < 0 || v > 1e6) return null; o[k] = v; }
  if (o.sixes * 6 + o.fours * 4 > o.runs || o.sixes + o.fours > o.balls) return null;
  if (o.runs > 6 * o.balls + 6 * (o.matches + 1) || o.balls > LONGEST * (o.matches + 1) || o.matches > o.balls + 3) return null;      // the few extra runs are wides
  if (o.best > MOST) return null;
  return o;
}

// a drawn face, a small JPEG photo, or '' for no picture; null when it is something else
export function picture(s) {
  if (s === '' || /^f[0-7]$/.test(s)) return s;
  if (typeof s !== 'string' || s.length > 7000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(s)) return null;
  try { const b = atob(s.slice(23)), n = b.length; return b.charCodeAt(n - 2) === 255 && b.charCodeAt(n - 1) === 217 ? s : null; } catch { return null; }
}

export class Board extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, salt TEXT NOT NULL, code TEXT NOT NULL, country TEXT NOT NULL,
      runs INTEGER NOT NULL, balls INTEGER NOT NULL, sixes INTEGER NOT NULL, fours INTEGER NOT NULL, matches INTEGER NOT NULL, best INTEGER NOT NULL,
      day TEXT NOT NULL, dayruns INTEGER NOT NULL, week TEXT NOT NULL, weekruns INTEGER NOT NULL, at INTEGER NOT NULL, done TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS by_runs ON players (runs DESC); CREATE INDEX IF NOT EXISTS by_day ON players (day, dayruns DESC); CREATE INDEX IF NOT EXISTS by_week ON players (week, weekruns DESC);
      CREATE TABLE IF NOT EXISTS faces (id INTEGER PRIMARY KEY, pic TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS reports (id INTEGER, who TEXT, PRIMARY KEY (id, who)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS badnames (id INTEGER, who TEXT, PRIMARY KEY (id, who)) WITHOUT ROWID;`);
    this.lists = {}; this.fails = new Map(); this.joins = new Map();
    const u = ctx.storage.kv.get('used'); this.used = u ?? { day: '', n: {} }; this.dirty = 0; if (u) for (const k in u.n) u.n[k] += 10;      // up to ten were not written down
  }
  // counts a request against the day's limit; written down every tenth time, because writing is limited too
  allow(kind) {
    const day = new Date().toISOString().slice(0, 10); if (this.used.day !== day) this.used = { day, n: {} };
    const n = this.used.n[kind] = (this.used.n[kind] ?? 0) + 1; if (++this.dirty % 10 === 0) this.ctx.storage.kv.put('used', this.used); return n <= LIMITS[kind];
  }
  // a few tries an hour; kept in memory only, never stored
  often(map, k, max, add = true) { const t = Date.now(); if (map.size > 5000) map.clear(); let c = map.get(k); if (!c || t - c.t > HOUR) map.set(k, c = { t, n: 0 }); if (add) c.n++; return add ? c.n > max : c.n >= max; }

  one(key) { return this.sql.exec('SELECT * FROM players WHERE key = ?', key).toArray()[0]; }
  totals(p) { return Object.fromEntries(NUMS.map((k) => [k, p[k]])); }

  // The best of a day, a week or all time stays in memory while the board is awake; every change goes through place()
  list(by) {
    const t = Date.now(), when = by === 'day' ? dayOf(t) : by === 'week' ? weekOf(t) : 'all', l = this.lists[by]; if (l?.when === when) return l;
    const col = by === 'all' ? 'runs' : by + 'runs';
    const rows = this.sql.exec(`SELECT id, name, country, ${col} AS runs FROM players WHERE ${by === 'all' ? "'all' = ?" : by + ' = ?'} AND ${col} > 0 ORDER BY ${col} DESC LIMIT ${DEEP}`, when).toArray();
    return this.lists[by] = { when, rows };
  }
  place(p) {
    for (const by of ['day', 'week', 'all']) {
      if (!this.lists[by]) continue; const { rows } = this.list(by), i = rows.findIndex((r) => r.id === p.id); if (i >= 0) rows.splice(i, 1);
      const runs = by === 'all' ? p.runs : p[by + 'runs']; if (!runs) continue;
      let a = 0, b = rows.length; while (a < b) { const m = (a + b) >> 1; if (rows[m].runs >= runs) a = m + 1; else b = m; }
      rows.splice(a, 0, { id: p.id, name: p.name, country: p.country, runs }); if (rows.length > DEEP) rows.pop();
    }
  }
  rank(by, id) { return this.list(by).rows.findIndex((r) => r.id === id) + 1; }

  async join(m, country, from) {
    if (!this.allow('join')) return say(429, { why: 'day' }); if (this.often(this.joins, from, 120)) return say(429, { why: 'hour' });
    const name = clean(m.name), bad = wrong(name); if (bad) return say(400, { why: bad });
    let d = real(m.d); if (!d) d = { runs: 0, balls: 0, sixes: 0, fours: 0, matches: 0, best: 0 };
    // what was scored before the player had a name comes along once, but only a believable amount of it
    const big = d.balls > 1500 ? 1500 / d.balls : 1, fast = d.balls > 60 && d.runs > 4.5 * d.balls ? 4.5 * d.balls / d.runs : 1;
    for (const k of NUMS) if (k !== 'best') d[k] = Math.floor(d[k] * big * (['runs', 'sixes', 'fours'].includes(k) ? fast : 1));
    const code = secret(), salt = random(12), h = await hash(salt, code), key = keyOf(name), t = Date.now(), now = d.balls <= LONGEST ? d.runs : 0, n = String(m.n ?? '').slice(0, 16);
    // nothing waits between this look and the insert, so two people can never get the same name
    const old = this.one(key);
    if (old && n.length === 16 && old.done === n && t - old.at < HOUR) {           // the same phone asking again, because the first answer got lost on the way
      this.sql.exec('UPDATE players SET salt = ?, code = ? WHERE id = ?', salt, h, old.id); return say(200, { name: old.name, code, totals: this.totals(old) });
    }
    if (old) return say(409, { why: 'taken', free: this.free(name) });
    this.sql.exec('INSERT INTO players (key, name, salt, code, country, runs, balls, sixes, fours, matches, best, day, dayruns, week, weekruns, at, done) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
      key, name, salt, h, country, d.runs, d.balls, d.sixes, d.fours, d.matches, Math.min(d.best, d.runs), dayOf(t), now, weekOf(t), now, t, n);
    const p = this.one(key); this.place(p); return say(200, { name, code, totals: this.totals(p), rank: this.rank('all', p.id) });
  }
  face(id) { const f = this.sql.exec('SELECT pic, hidden FROM faces WHERE id = ?', id).toArray()[0]; return f && !(f.hidden && f.pic.length > 2) ? f.pic : ''; }
  // sets, changes or takes away the player's own picture. After a photo was hidden the player can only use the drawn faces
  async setFace(m) {
    if (!this.allow('face')) return say(429, { why: 'day' }); const pic = picture(m.pic); if (pic === null) return say(400, { why: 'pic' });
    const { p, slow } = await this.who(m.name, m.code); if (slow) return say(429, { why: 'hour' }); if (!p) return say(401, { why: 'code' });
    const old = this.sql.exec('SELECT pic, hidden FROM faces WHERE id = ?', p.id).toArray()[0]; if (old?.hidden && pic.length > 2) return say(403, { why: 'hidden' });
    if (old?.pic !== pic) { this.sql.exec('INSERT INTO faces (id, pic) VALUES (?, ?) ON CONFLICT DO UPDATE SET pic = excluded.pic', p.id, pic); this.sql.exec('DELETE FROM reports WHERE id = ?', p.id); }
    return say(200, { pic });
  }
  async report(m, from) {
    if (!this.allow('report') || this.often(this.joins, 'r' + from, 20)) return say(429, { why: 'day' });
    const p = this.one(keyOf(clean(m.about))), pic = p && this.face(p.id); if (!p) return say(200, {}); const who = await hash(p.salt, from);
    this.sql.exec('INSERT OR IGNORE INTO badnames VALUES (?, ?)', p.id, who); this.bad = null; if (!pic || pic.length < 3) return say(200, {});
    this.sql.exec('INSERT OR IGNORE INTO reports VALUES (?, ?)', p.id, who);
    if (this.sql.exec('SELECT COUNT(*) AS n FROM reports WHERE id = ?', p.id).toArray()[0].n >= REPORTS) this.sql.exec("UPDATE faces SET hidden = 1, pic = '' WHERE id = ?", p.id);
    return say(200, {});
  }
  // the players whose name was reported by enough people, kept in memory while the board is awake
  hidden(id) { this.bad ??= new Set(this.sql.exec('SELECT id FROM badnames GROUP BY id HAVING COUNT(*) >= ?', NAMED).toArray().map((r) => r.id)); return this.bad.has(id); }
  // the player's own wish: the name, scores, picture and reports are all deleted, and the name is free again
  async remove(m) {
    if (!this.allow('login')) return say(429, { why: 'day' });
    const { p, slow } = await this.who(m.name, m.code); if (slow) return say(429, { why: 'hour' }); if (!p) return say(401, { why: 'code' });
    for (const t of ['faces', 'reports', 'badnames', 'players']) this.sql.exec(`DELETE FROM ${t} WHERE id = ?`, p.id);
    this.lists = {}; this.bad = null; return say(200, {});
  }
  free(name) {
    const out = [], base = Array.from(name.replace(/\d+$/, '').trim() || name);
    for (let i = 0; i < 24 && out.length < 3; i++) { const n = String(crypto.getRandomValues(new Uint8Array(1))[0] % 90 + 10 + (i > 11 ? 100 : 0)), s = base.slice(0, 12 - n.length).join('') + n; if (!out.includes(s) && !wrong(s) && !this.one(keyOf(s))) out.push(s); }
    return out;
  }
  // the player behind a name and code, or nothing
  async who(name, code) {
    const key = keyOf(clean(name)); if (this.often(this.fails, key, 8, false)) return { slow: true };
    const p = this.one(key); if (p && await hash(p.salt, String(code ?? '').toUpperCase().slice(0, 12)) === p.code) return { p: this.one(key) };
    this.often(this.fails, key, 8); return {};
  }
  async login(m) {
    if (!this.allow('login')) return say(429, { why: 'day' });
    const { p, slow } = await this.who(m.name, m.code); if (slow) return say(429, { why: 'hour' }); if (!p) return say(401, { why: 'code' });
    return say(200, { name: p.name, totals: this.totals(p), pic: this.face(p.id) });
  }
  async send(m) {
    if (!this.allow('send')) return say(429, { why: 'day' });
    const { p, slow } = await this.who(m.name, m.code); if (slow) return say(429, { why: 'hour' }); if (!p) return say(401, { why: 'code' });
    const n = String(m.n ?? '').slice(0, 16), done = p.done ? p.done.split(',') : []; if (!n) return say(400, { why: 'no' });
    if (!done.includes(n)) {                                 // the same match sent twice counts once
      const d = real(m.d), t = Date.now(); if (!d) return say(400, { why: 'no' });
      if (d.balls > 14 + (t - p.at) / 4000) return say(425, { why: 'soon' });                 // nobody bats faster than a ball every four seconds
      const day = dayOf(t), week = weekOf(t);
      for (const k of NUMS) if (k !== 'best') p[k] += d[k]; p.best = Math.max(p.best, Math.min(d.best, p.runs));
      p.dayruns = (p.day === day ? p.dayruns : 0) + d.runs; p.weekruns = (p.week === week ? p.weekruns : 0) + d.runs; p.day = day; p.week = week;
      this.sql.exec('UPDATE players SET runs=?, balls=?, sixes=?, fours=?, matches=?, best=?, day=?, dayruns=?, week=?, weekruns=?, at=?, done=? WHERE id=?',
        p.runs, p.balls, p.sixes, p.fours, p.matches, p.best, day, p.dayruns, week, p.weekruns, t, [...done, n].slice(-8).join(','), p.id);
      this.place(p);
    }
    return say(200, { totals: this.totals(p), rank: this.rank('all', p.id) });
  }
  top(by, name) {
    if (!this.allow('top')) return say(429, { why: 'day' }); if (!['day', 'week', 'all'].includes(by)) by = 'all';
    const { rows } = this.list(by), row = (r, i) => ({ n: i + 1, name: r.name, c: r.country, runs: r.runs, pic: this.face(r.id) || undefined }), out = [];
    for (let i = 0; i < rows.length && i < TOP; i++) out.push(wrong(rows[i].name) || this.hidden(rows[i].id) ? { ...row(rows[i], i), name: 'Player' } : row(rows[i], i));        // a word added to the list later hides old names too
    let me = null; if (name) { const p = this.one(keyOf(clean(name))); if (p) { const i = this.rank(by, p.id); me = { n: i, runs: i ? rows[i - 1].runs : 0 }; } }
    return say(200, { by, rows: out, me });
  }
  numbers() { return { names: this.sql.exec('SELECT MAX(id) AS n FROM players').toArray()[0].n ?? 0, sent: this.used.day === new Date().toISOString().slice(0, 10) ? this.used.n.send ?? 0 : 0 }; }
}
