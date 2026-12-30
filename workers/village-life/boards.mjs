// Changes what hangs on the billboards in both games, on the website and in every app that has live boards. No app
// update: it is up about a minute after it is merged to main, and players see it when they next open the game (or
// within ten minutes while they play). Every ground has three: straight, left and right of the batter.
//   node boards.mjs list
//   node boards.mjs set <name> --wide a.webp [--tall b.webp] [--strip c.webp] [--on moon/left,village] [--from t] [--until t]
//   node boards.mjs remove <name>
// --on: moon/left = that one board, moon = all three there, */left = the left one on every ground, left out = everywhere
// Times such as 2026-12-31T00:00+04:00. Pictures: wide 1100x448 is enough; tall 760x1050 is for the close look on a phone
// held upright, strip 1160x300 for the moon. Without them the wide picture is fitted in.
import fs from 'node:fs';
import path from 'node:path';
const GROUNDS = ['village', 'city', 'flats', 'school', 'street', 'indoor', 'test', 'london', 'melbourne', 'capetown', 'dharamshala', 'galle', 'khettarama', 'pallekele', 'dambulla', 'moon'], PLACES = ['straight', 'left', 'right', 'back'];
const dir = new URL('./public/boards/', import.meta.url).pathname, file = dir + 'now.json', all = JSON.parse(fs.readFileSync(file)); all.own ??= [];
const [what, name, ...rest] = process.argv.slice(2), o = {}; for (let i = 0; i < rest.length; i += 2) o[rest[i].replace('--', '')] = rest[i + 1];
const stop = (t) => { console.error(t); process.exit(1); }, save = () => fs.writeFileSync(file, JSON.stringify(all, null, 2) + '\n');
const drop = () => { for (const k of ['boards', 'own']) { const b = all[k].find((q) => q.name === name); if (!b) continue; for (const s of ['wide', 'tall', 'strip']) if (b[s]) fs.rmSync(dir + b[s], { force: true }); all[k] = all[k].filter((q) => q !== b); return true; } };
if (what === 'set') {
  const pics = ['wide', 'tall', 'strip'].filter((k) => o[k]), on = o.on?.split(',');
  if (!/^[a-z0-9-]+$/.test(name)) stop('The name: small letters, numbers and dashes.'); if (!o.wide) stop('The wide picture is missing.');
  for (const k of pics) if (path.extname(o[k]) !== '.webp' || !fs.existsSync(o[k])) stop(`No such webp picture: ${o[k]}`);
  for (const t of [o.from, o.until]) if (t && isNaN(Date.parse(t))) stop(`Not a time: ${t}`);
  for (const q of on || []) { const [g, p] = q.split('/'); if (!(GROUNDS.includes(g) || g === '*' && p) || p !== undefined && !PLACES.includes(p)) stop(`No such board: ${q}`); }
  // the first apps with live boards (31 December 2026) hang everything in "boards" on every ground and need all three pictures
  if (!on && pics.length < 3) stop('A board for everywhere needs all three pictures.');
  const data = pics.map((k) => fs.readFileSync(o[k])), v = Date.now().toString(36), b = { name, ...(on && { on }), ...(o.from && { from: o.from }), ...(o.until && { until: o.until }) }; drop();      // a new file name each time, so nobody sees the old picture
  pics.forEach((k, i) => { b[k] = `${name}-${k}-${v}.webp`; fs.writeFileSync(dir + b[k], data[i]); }); all[on ? 'own' : 'boards'].push(b); save();
} else if (what === 'remove') { if (!drop()) stop('No such board.'); save(); } else if (what !== 'list') stop('list, set or remove. See the first lines of this file.');
const L = [...all.boards, ...all.own]; console.log(L.length ? L.map((b) => `${b.name}: ${b.on?.join(', ') ?? 'everywhere'}, ${b.from ?? 'now'} to ${b.until ?? 'further notice'}`).join('\n') : 'The usual words on every board.');
