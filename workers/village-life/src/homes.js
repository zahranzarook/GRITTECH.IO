// The houses people build in the village, kept under a secret code so that a new phone can open them again.
// A house is how far it is built, its colours and plants, and the player's rupees. No name, no address; the code itself is kept only as a hash.
import { DurableObject } from 'cloudflare:workers';

const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', HOUR = 36e5;       // no 0, O, 1, I or L
export const HOME = /^[A-HJKMNP-Z2-9]{8}$/;
// what houses may use in a day, so that the free plan always has room for the rest: one save for each finished step is the normal case
export const LIMITS = { save: 15000, fresh: 5000, load: 3000 };
const hash = async (code) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('home:' + code))), (n) => n.toString(16).padStart(2, '0')).join('');
const newHome = () => { let s = ''; while (s.length < 8) s += Array.from(crypto.getRandomValues(new Uint8Array(16)).filter((x) => x < 248), (x) => LETTERS[x % LETTERS.length]).join(''); return s.slice(0, 8); };
const say = (status, body = {}) => ({ status, body });

// what came in, or null when it is not a house. The game reads it through its own list of known things when it comes back
export function house(m) {
  const h = m?.h, rs = m?.rs; if (!h || typeof h !== 'object' || Array.isArray(h)) return null;
  if (!Number.isInteger(h.n) || h.n < 1 || h.n > 12 || !Number.isInteger(h.last) || h.last < 20000 || h.last > 60000 || !Number.isInteger(rs) || rs < 0 || rs > 1e7) return null;
  const d = JSON.stringify({ h, rs }); return d.length > 1500 ? null : { n: h.n, last: h.last, d };
}

export class Homes extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS homes (key TEXT PRIMARY KEY, n INTEGER NOT NULL, last INTEGER NOT NULL, d TEXT NOT NULL) WITHOUT ROWID'); this.tries = new Map(); const u = ctx.storage.kv.get('used'); this.used = u ?? { day: '', n: {} }; this.dirty = 0; if (u) for (const k in u.n) u.n[k] += 10; }
  allow(kind) { const day = new Date().toISOString().slice(0, 10); if (this.used.day !== day) this.used = { day, n: {} }; const n = this.used.n[kind] = (this.used.n[kind] ?? 0) + 1; if (++this.dirty % 10 === 0) this.ctx.storage.kv.put('used', this.used); return n <= LIMITS[kind]; }
  // a few tries an hour for each connection; in memory only, never stored
  often(k, max) { const t = Date.now(); if (this.tries.size > 5000) this.tries.clear(); let c = this.tries.get(k); if (!c || t - c.t > HOUR) this.tries.set(k, c = { t, n: 0 }); return ++c.n > max; }
  async save(m, ip) {
    const q = house(m); if (!q) return say(400); if (!this.allow('save')) return say(429);
    if (HOME.test(m.code)) { const key = await hash(m.code), was = this.sql.exec('SELECT n, last FROM homes WHERE key = ?', key).toArray()[0]; if (was) { if (q.n < was.n || q.n === was.n && q.last < was.last) return say(409); this.sql.exec('UPDATE homes SET n = ?, last = ?, d = ? WHERE key = ?', q.n, q.last, q.d, key); return say(200, { code: m.code }); } }
    if (this.often('new' + ip, 30) || !this.allow('fresh')) return say(429);
    const code = newHome(); this.sql.exec('INSERT INTO homes VALUES (?, ?, ?, ?)', await hash(code), q.n, q.last, q.d); return say(200, { code });
  }
  async load(m, ip) {
    if (!HOME.test(m?.code)) return say(404); if (this.often('load' + ip, 15) || !this.allow('load')) return say(429);
    const r = this.sql.exec('SELECT d FROM homes WHERE key = ?', await hash(m.code)).toArray()[0]; return r ? say(200, JSON.parse(r.d)) : say(404);
  }
}
