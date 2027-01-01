// The player's house, kept on the phone and, under a secret code, on our own server, so that it can move to another phone.
// The server gets what is built, the colours, the plants and the rupees: no name, no address, nothing about the person.
import { site, online } from './net.js';
import { TILE, PAINT, FLOOR, NAMES, WRONG, GOODS } from './house-days.js';
export const fresh = () => ({ v: 2, n: 0, start: 0, last: 0, mend: 0, hit: 0, weak: 0, why: '', paid: -1, hired: false, out: false, load: {}, have: {}, q: [], fix: [], deco: [], name: 0, again: 0, code: '', look: { wall: '#f0c04e', low: '#8f4a34', wood: '#2f7f5a', trim: '#fff4dc', tile: 'red', floor: '#a8321f', door: 0, win: 0 } });
// whatever comes from the phone's memory or from the server is read through this: only what the game knows gets in
const PLANTS = ['path', 'pots', 'anthurium', 'chairs', 'hedge', 'coconut', 'swing', 'pond', 'lamp', 'fence', 'post', 'kennel'];
export function tidy(d) {
  if (!d || typeof d !== 'object') return null; const o = fresh(), int = (v, a, b, z = 0) => Number.isInteger(v) && v >= a && v <= b ? v : z, some = (l, ok) => [...new Set(Array.isArray(l) ? l : [])].filter(q => ok.includes(q));
  o.n = int(d.n, 0, 12); for (const k of ['start', 'last', 'mend']) o[k] = int(d[k], 0, 1e5); o.hit = int(d.hit, 0, 3); o.weak = int(d.weak, 0, 1); o.again = int(d.again, 0, 1); o.why = ['weak', 'away'].includes(d.why) ? d.why : ''; o.paid = int(d.paid, -1, 12, -1); o.hired = d.hired === true; o.name = int(d.name, 0, NAMES.length);
  const was = d.v === 2 ? {} : { cement: 3, bricks: 5, timber: 2, tiles: 2, paint: 4 };       // the first test counted in bigger pieces
  for (const w of ['load', 'have']) for (const g in GOODS) { const v = int(d[w]?.[g], 0, 99) * (was[g] || 1); if (v) o[w][g] = v; } o.fix = some(d.fix, Object.keys(WRONG)); o.deco = some(d.deco, PLANTS); o.q = (Array.isArray(d.q) ? d.q : []).slice(0, 12).map(v => typeof v === 'number' && v >= 0 && v <= 1 ? v : 1); o.code = /^[A-Z2-9]{8}$/.test(d.code) ? d.code : '';
  const l = d.look || {}; for (const k in PAINT) if (PAINT[k][1].some(c => c[0] === l[k])) o.look[k] = l[k]; if (TILE.some(t => t[0] === l.tile)) o.look.tile = l.tile; if (FLOOR.some(t => t[0] === l.floor)) o.look.floor = l.floor; o.look.door = int(l.door, 0, 2); o.look.win = int(l.win, 0, 2); return o;
}
const post = (what, body) => fetch(`${site}/house/${what}`, { method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
// answers the code, or nothing when there is no connection: the next finished day tries again
export async function keepHouse(h, rs) { if (!online || !h.n) return null; try { const { code, ...d } = h, r = await post('save', { code, rs, h: d }); return r.ok ? (await r.json()).code : null; } catch { return null; } }
export async function fetchHouse(text) {
  const code = String(text).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (!/^[A-Z2-9]{8}$/.test(code)) return { why: 'A house code has eight letters and numbers.' }; if (!online) return { why: 'This works online only.' };
  try { const r = await post('load', { code }); if (r.status === 404) return { why: 'No house has this code. Please check it.' }; if (!r.ok) return { why: r.status === 429 ? 'Too many tries. Please wait an hour.' : 'That did not work. Please try again.' }; const d = await r.json(), h = tidy(d.h); return h ? { h: { ...h, code }, rs: Number.isInteger(d.rs) ? d.rs : 0 } : { why: 'That did not work. Please try again.' }; } catch { return { why: 'No connection. Please try again.' }; }
}
