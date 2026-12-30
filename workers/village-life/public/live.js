// The boards for rent take their pictures from our own server, so they change for everybody without a new app.
// boards/now.json says which picture hangs from when until when (see ../boards.mjs). Nothing there, or no internet: the
// boards show their usual words. Several at the same time share the boards between them.
import { site } from './net.js';
const again = []; let list = [], up = [], key = '';
const picture = (file) => new Promise((ok) => { if (!file) return ok(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `${site}/boards/${encodeURIComponent(file)}`; });
// the picture for board number n in one of three shapes: wide, tall, or strip (long and low). null = the usual words
export const hangs = (shape, n = 0) => up.length ? up[n % up.length][shape] : null;
export const onHang = (f) => { if (again.push(f) === 1) { look(); setInterval(() => { if (!document.hidden) look(); }, 6e5); } };      // asks only where there are boards
async function choose() {
  const t = Date.now(), now = list.filter((b) => !(Date.parse(b.from) > t) && !(Date.parse(b.until) <= t)), k = now.map((b) => b.wide).join(); if (k === key) return;
  const got = (await Promise.all(now.map(async (b) => { const [wide, tall, strip] = await Promise.all([b.wide, b.tall, b.strip].map(picture)); return { wide, tall, strip }; }))).filter((b) => b.wide && b.tall && b.strip);
  if (got.length === now.length) key = k; up = got; for (const f of again) f();
}
async function look() {
  try { const r = await fetch(site + '/boards/now.json', { cache: 'no-cache', signal: AbortSignal.timeout(8000) }); if (r.ok) list = (await r.json()).boards || []; } catch { /* no net: what we know stays */ }
  await choose();
}
