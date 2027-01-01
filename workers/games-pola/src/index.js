// Games Pola: takes games from makers, lets the owner decide, hands out the approved ones.
// Everything lives in one Durable Object: a few requests a day. Players get static files (see tools/publish.mjs).
import { DurableObject } from 'cloudflare:workers';
import { check, one, boxed, BOX, TYPES, MAX_ZIP, ext } from './check.mjs';

const A_DAY = 20, STALLS = 100;               // the owner's rule: 20 new games a day, 100 stalls
const TRIES = 12, ALL_TRIES = 300, WAITING = 120;    // tries a day from one connection, from everybody; games waiting at most
const PIECE = 1024 * 1024, KINDS = ['Action', 'Racing', 'Puzzle', 'Sports', 'Music', 'Word', 'Maze', 'Other'];
const day = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);      // Sri Lanka's date
const rand = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b & 31]).join('');
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
const OPEN = { 'Access-Control-Allow-Origin': '*' };
const json = (d, status = 200, h = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...OPEN, ...h } });
const no = (why, status = 400) => json({ ok: false, why }, status);
const line = (f, k, max) => String(f.get(k) ?? '').replace(/[\0-\x1f\x7f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export class Pola extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.mem = new Map();
    this.sql.exec(`CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, key TEXT UNIQUE, gone INTEGER DEFAULT 0) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS versions (id TEXT, v INTEGER, state TEXT, at INTEGER, done INTEGER, peek TEXT, meta TEXT, look TEXT, why TEXT, PRIMARY KEY (id, v)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS pieces (id TEXT, v INTEGER, kind TEXT, n INTEGER, d BLOB, PRIMARY KEY (id, v, kind, n));
      CREATE TABLE IF NOT EXISTS tries (day TEXT, who TEXT, n INTEGER, PRIMARY KEY (day, who)) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS reports (id TEXT, why TEXT, n INTEGER, at INTEGER, PRIMARY KEY (id, why)) WITHOUT ROWID`);
  }
  all(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  put(id, v, kind, b) { for (let n = 0; n * PIECE < b.length; n++) this.sql.exec('INSERT INTO pieces VALUES (?, ?, ?, ?, ?)', id, v, kind, n, b.slice(n * PIECE, (n + 1) * PIECE)); }
  get(id, v, kind) { const p = this.all('SELECT d FROM pieces WHERE id = ? AND v = ? AND kind = ? ORDER BY n', id, v, kind).map(r => new Uint8Array(r.d)); if (!p.length) return null; const o = new Uint8Array(p.reduce((s, b) => s + b.length, 0)); let n = 0; for (const b of p) { o.set(b, n); n += b.length; } return o; }
  count(who) { const d = day(); this.sql.exec('DELETE FROM tries WHERE day < ?', d); this.sql.exec('INSERT INTO tries VALUES (?, ?, 1) ON CONFLICT DO UPDATE SET n = n + 1', d, who); return this.all('SELECT n FROM tries WHERE day = ? AND who = ?', d, who)[0].n; }
  today() { const from = Date.parse(day() + 'T00:00:00+05:30'); return this.all('SELECT COUNT(*) AS n FROM versions WHERE v = 1 AND at >= ?', from)[0].n; }
  live() { return this.all("SELECT v.id, v.v, v.meta, v.done FROM versions v JOIN games g ON g.id = v.id WHERE g.gone = 0 AND v.state = 'approved' ORDER BY v.done").map(r => { const { email, phone, ...m } = JSON.parse(r.meta); return { id: r.id, v: r.v, ...m, at: r.done }; }); }

  async send(req) {
    const who = (await sha(day() + (req.headers.get('cf-connecting-ip') || 'x'))).slice(0, 20);
    if (this.count('all') > ALL_TRIES || this.count(who) > TRIES) return no('Too many tries today. Please come back tomorrow.', 429);
    let f; try { f = await req.formData(); } catch { return no('The file did not arrive complete. Please try again.'); }
    if (line(f, 'website', 9)) return no('Please try again.');       // a field people never see, only robots fill it
    const key = line(f, 'key', 40), old = key && this.all('SELECT * FROM games WHERE key = ? AND gone = 0', key)[0]; if (key && !old) return no('This link does not work any more.', 404);
    if (!old && this.today() >= A_DAY) return no(`We take ${A_DAY} games a day and today is full. Please send yours tomorrow.`, 429);
    if (!old && this.all("SELECT COUNT(DISTINCT id) AS n FROM versions WHERE state = 'waiting'")[0].n >= WAITING) return no('Many games are waiting to be checked. Please try again in a few days.', 429);
    const m = { by: line(f, 'by', 40), email: line(f, 'email', 80), from: line(f, 'from', 30), n: line(f, 'n', 26), kind: line(f, 'kind', 12), t: line(f, 't', 90), how: line(f, 'how', 110), ai: line(f, 'ai', 24) };
    for (const [k, w] of [['by', 'your name'], ['from', 'your town'], ['n', 'the name of the game'], ['t', 'what the game is about'], ['how', 'how to play'], ['ai', 'which AI you used']]) if (m[k].length < 2) return no(`Please fill in ${w}.`);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.email)) return no('Please check your email address.'); if (!KINDS.includes(m.kind)) m.kind = 'Other';
    if (f.get('mine') !== 'yes' || f.get('rules') !== 'yes') return no('Please tick both boxes.');
    const z = f.get('zip'), c = f.get('cover'); if (!z?.arrayBuffer || !z.size) return no('Please choose the ZIP file.'); if (z.size > MAX_ZIP) return no('The ZIP is bigger than 25 MB. Make the pictures and sounds smaller.'); if (!c?.arrayBuffer || !c.size || c.size > 600000) return no('Please choose a picture for your stall.');
    const pic = new Uint8Array(await c.arrayBuffer()), type = pic[0] === 0xff && pic[1] === 0xd8 ? 'jpg' : pic[0] === 82 && pic[8] === 87 ? 'webp' : pic[0] === 0x89 && pic[1] === 80 ? 'png' : ''; if (!type) return no('The picture has to be a JPG, PNG or WebP.');
    const zip = new Uint8Array(await z.arrayBuffer()), r = await check(zip); if (!r.ok) return no(r.why, 422);
    if (!old && this.today() >= A_DAY) return no(`We take ${A_DAY} games a day and today is full. Please send yours tomorrow.`, 429);
    const id = old?.id || rand(8), k = old?.key || rand(32), v = (this.all('SELECT MAX(v) AS v FROM versions WHERE id = ?', id)[0].v || 0) + 1; m.pic = type; m.size = r.sizes.open;
    this.ctx.storage.transactionSync(() => {
      if (!old) this.sql.exec('INSERT INTO games (id, key) VALUES (?, ?)', id, k);
      for (const w of this.all("SELECT v FROM versions WHERE id = ? AND state = 'waiting'", id)) this.drop(id, w.v, 'replaced');
      this.sql.exec("INSERT INTO versions VALUES (?, ?, 'waiting', ?, NULL, ?, ?, ?, '')", id, v, Date.now(), rand(24), JSON.stringify(m), JSON.stringify({ look: r.look, sizes: r.sizes })); this.put(id, v, 'zip', zip); this.put(id, v, 'pic', pic);
    });
    return json({ ok: true, key: k });
  }
  drop(id, v, state, why = '') { this.sql.exec('DELETE FROM pieces WHERE id = ? AND v = ?', id, v); this.sql.exec('UPDATE versions SET state = ?, why = ?, done = ? WHERE id = ? AND v = ?', state, why, Date.now(), id, v); this.mem.delete(id + v); }
  // the maker's own page
  mine(key, out) {
    const g = this.all('SELECT * FROM games WHERE key = ?', String(key || ''))[0]; if (!g) return no('This link does not work.', 404);
    if (out && !g.gone) this.ctx.storage.transactionSync(() => { for (const v of this.all("SELECT v FROM versions WHERE id = ? AND state IN ('waiting', 'approved')", g.id)) this.drop(g.id, v.v, 'taken out'); this.sql.exec('UPDATE games SET gone = 1 WHERE id = ?', g.id); });
    return json({ ok: true, gone: !!g.gone || !!out, versions: this.all('SELECT v, state, at, done, why, meta FROM versions WHERE id = ? ORDER BY v DESC', g.id).map(r => ({ ...r, meta: JSON.parse(r.meta) })) });
  }
  // the owner's page
  queue() { const g = s => this.all(`SELECT id, v, state, at, done, peek, meta, look, why FROM versions WHERE state ${s} LIMIT 200`).map(r => ({ ...r, meta: JSON.parse(r.meta), ...JSON.parse(r.look), update: r.v > 1, reports: this.all('SELECT why, n FROM reports WHERE id = ?', r.id) })); return json({ ok: true, today: this.today(), aDay: A_DAY, stalls: STALLS, waiting: g("= 'waiting' ORDER BY at"), approved: g("= 'approved' ORDER BY done DESC"), refused: g("= 'refused' ORDER BY done DESC") }); }
  decide({ id, v, yes, why = '' }) {
    const r = this.all('SELECT state FROM versions WHERE id = ? AND v = ?', String(id), +v)[0]; if (!r) return no('Not found.', 404); if (r.state !== 'waiting' && !(r.state === 'approved' && !yes)) return no('This one is already decided.');
    if (yes && this.live().filter(g => g.id !== id).length >= STALLS) return no(`All ${STALLS} stalls are taken.`);
    this.ctx.storage.transactionSync(() => { if (!yes) return this.drop(id, +v, 'refused', String(why).slice(0, 300)); for (const o of this.all("SELECT v FROM versions WHERE id = ? AND state = 'approved'", id)) this.drop(id, o.v, 'replaced'); this.sql.exec("UPDATE versions SET state = 'approved', done = ? WHERE id = ? AND v = ?", Date.now(), id, +v); });
    return json({ ok: true });
  }
  // a player's report: the reason is one of a few, so nothing can be written into the owner's page
  async report(req) { const b = await req.json().catch(() => ({})), why = ['Broken', 'Copied from somebody', 'Hate or politics', 'Not for children', 'Something else'].find(w => w === b.why); if (!why || !this.live().some(g => g.id === b.id)) return no('Not found.', 404); if (this.count('r' + (await sha(day() + (req.headers.get('cf-connecting-ip') || 'x'))).slice(0, 20)) > 10) return no('Thank you.', 429); this.sql.exec('INSERT INTO reports VALUES (?, ?, 1, ?) ON CONFLICT DO UPDATE SET n = n + 1, at = excluded.at', b.id, why, Date.now()); return json({ ok: true }); }
  async file(id, v, name) {
    let z = this.mem.get(id + v); if (!z) { this.mem.clear(); z = this.get(id, v, 'zip'); if (!z) return null; this.mem.set(id + v, z); }
    const b = await one(z, name); return b ? boxed(name, b) : null;
  }
  async fetch(req) {
    const u = new URL(req.url), p = u.pathname, boss = async () => await sha(req.headers.get('x-key') || '') === this.env.OWNER; let m;
    if (p === '/send') return this.send(req); if (p === '/report') return this.report(req);
    if (p === '/list.json' || p === '/fresh.json') return json({ stalls: STALLS, games: this.live() }, 200, { 'cache-control': 'public, max-age=60' });
    if (p === '/day.json') return json({ left: Math.max(0, A_DAY - this.today()), aDay: A_DAY });
    if (p === '/mine.json') { const b = await req.json().catch(() => ({})); return this.mine(b.key, b.out === true); }
    if (p === '/queue.json') return await boss() ? this.queue() : no('Wrong key.', 403);
    if (p === '/decide') return await boss() ? this.decide(await req.json()) : no('Wrong key.', 403);
    if (m = p.match(/^\/c\/(\w+)-(\d+)\.\w+$/)) { const b = this.get(m[1], +m[2], 'pic'); return b ? new Response(b, { headers: { 'content-type': b[0] === 0xff ? 'image/jpeg' : b[0] === 82 ? 'image/webp' : 'image/png', 'cache-control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', ...OPEN } }) : no('Not found.', 404); }
    if (m = p.match(/^\/zip\/(\w+)-(\d+)$/)) { const ok = this.live().some(g => g.id === m[1] && g.v === +m[2]), b = ok && this.get(m[1], +m[2], 'zip'); return b ? new Response(b, { headers: { 'content-type': 'application/zip' } }) : no('Not found.', 404); }
    m = p.match(/^\/g\/(\w+)-(\d+)\/(.+)$/); let g = m && this.live().find(g => g.id === m[1] && g.v === +m[2]);
    if (!g && (m = p.match(/^\/peek\/(\w{24})\/(.+)$/))) { g = this.all("SELECT id, v FROM versions WHERE peek = ? AND state = 'waiting'", m[1])[0]; m = g && [0, 0, 0, m[2]]; }
    if (g) { let name; try { name = decodeURIComponent(m[3]); } catch { return no('Not found.', 404); } const b = await this.file(g.id, g.v, name); if (b) return new Response(b, { headers: { ...BOX, 'content-type': TYPES[ext(name)], 'cache-control': p.startsWith('/g/') ? 'public, max-age=86400' : 'no-store' } }); }
    return new Response('Not found', { status: 404, headers: OPEN });
  }
}

const PAGES = { '/': '/index.html', '/mine': '/mine.html', '/review': '/review.html' }, POSTS = ['/send', '/mine.json', '/decide', '/report'];
export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname; if (PAGES[p]) return env.ASSETS.fetch(new URL(PAGES[p], u));
    const post = POSTS.includes(p); if (req.method === 'OPTIONS') return new Response(null, { headers: OPEN }); if (post !== (req.method === 'POST') || !post && req.method !== 'GET') return no('Not allowed.', 405);
    // only our own pages may send: a browser always says where a request comes from. A report comes from inside Village Life
    if (post && p !== '/report' && req.headers.get('origin') !== u.origin) return no('Not allowed.', 403);
    if (+(req.headers.get('content-length') || 0) > MAX_ZIP + 900000) return no('The ZIP is bigger than 25 MB. Make the pictures and sounds smaller.', 413);
    return env.POLA.get(env.POLA.idFromName('pola')).fetch(req);
  },
};
