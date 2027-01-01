// The boards for rent take their pictures from our own server, so they change for everybody without a new app.
// boards/now.json (changed with ../boards.mjs) says which picture hangs from when until when. "boards" hang everywhere,
// "own" only where their list "on" says: moon/left is one board, moon every board there, */left the left one on every
// ground (straight, left, right or back, as the batter sees them). The closest match wins; equal ones share the places. Nothing there, or no internet: the usual words.
import { site } from './net.js';
const again = [], PLACES = ['straight', 'left', 'right', 'back']; let list = [], up = [], key = null, ground = 'village', tries = 0;
export const standAt = (g) => { ground = g || 'village'; };
const picture = (file) => new Promise((ok) => { if (!file) return ok(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `${site}/boards/${encodeURIComponent(file)}`; });
const fits = (b, place) => !b.on ? 1 : b.on.includes(`${ground}/${place}`) ? 4 : b.on.includes(ground) ? 3 : b.on.includes(`*/${place}`) ? 2 : 0;
const pick = (place) => { const best = Math.max(1, ...up.map((b) => fits(b, place))), L = up.filter((b) => fits(b, place) === best); return L[PLACES.indexOf(place) % L.length]; };
// the name of what hangs there, for the count of views
export const hanging = (place) => (pick(place) || place === 'back' && pick('straight') || null)?.name;
// paints the picture of one place in one of three shapes: wide, tall, or strip (long and low). false = nothing hangs there
export function hang(x, X, Y, W, H, shape, place) {
  const b = pick(place) || place === 'back' && pick('straight'); if (!b) return false; if (b[shape]) { x.drawImage(b[shape], X, Y, W, H); return true; }
  const i = b.wide, put = (k) => x.drawImage(i, X + (W - i.width * k) / 2, Y + (H - i.height * k) / 2, i.width * k, i.height * k), a = W / i.width, c = H / i.height;        // only the wide picture was made: all of it, on its own colours
  x.save(); x.beginPath(); x.rect(X, Y, W, H); x.clip(); put(Math.max(a, c) * 1.6); x.fillStyle = 'rgba(16,18,40,.72)'; x.fillRect(X, Y, W, H); put(Math.min(a, c)); x.restore(); return true;
}
export const onHang = (f) => { if (again.push(f) === 1) { look(); setInterval(() => { if (!document.hidden) look(); }, 6e5); } };      // asks only where there are boards
async function choose() {
  const t = Date.now(), now = list.filter((b) => b.wide && !(Date.parse(b.from) > t) && !(Date.parse(b.until) <= t) && PLACES.some((q) => fits(b, q))), k = JSON.stringify(now); if (k === key) return;
  const got = (await Promise.all(now.map(async (b) => { const [wide, tall, strip] = await Promise.all([b.wide, b.tall, b.strip].map(picture)); return { ...b, wide, tall, strip }; }))).filter((b) => b.wide);
  key = got.length === now.length ? k : null; up = got; for (const f of again) f();
}
async function look() {
  try { const r = await fetch(site + '/boards/now.json', { cache: 'no-cache', signal: AbortSignal.timeout(3e4) }); if (!r.ok) throw 0; const j = await r.json(); list = [...(j.boards || []), ...(j.own || [])]; tries = 0; } catch { if (++tries < 4) setTimeout(look, 15e3); else tries = 0; }      // what we know stays; a slow phone or a weak signal gets three more tries soon, then every ten minutes
  await choose();
}
