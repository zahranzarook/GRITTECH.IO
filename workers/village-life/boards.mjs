// Changes what hangs on the boards for rent in both games, on the website and in every app that has live boards.
// No app update: it is up about a minute after it is merged to main, and players see it when they next open the game
// (or within ten minutes while they play).
//   node boards.mjs list
//   node boards.mjs set <name> <from> <until> <wide> <tall> <strip>     times such as 2026-12-31T00:00+04:00, or - for none
//   node boards.mjs remove <name>
// Pictures: webp. wide 1100x448, tall 760x1050 (for phones held upright), strip 1160x300 (on the moon).
import fs from 'node:fs';
import path from 'node:path';
const dir = new URL('./public/boards/', import.meta.url).pathname, file = dir + 'now.json', all = JSON.parse(fs.readFileSync(file)), [what, name, from, until, ...pics] = process.argv.slice(2);
const save = () => fs.writeFileSync(file, JSON.stringify(all, null, 2) + '\n'), drop = () => { const b = all.boards.find((q) => q.name === name); if (b) for (const k of ['wide', 'tall', 'strip']) fs.rmSync(dir + b[k], { force: true }); all.boards = all.boards.filter((q) => q !== b); return b; };
if (what === 'set') {
  if (!/^[a-z0-9-]+$/.test(name) || pics.length !== 3 || pics.some((p) => path.extname(p) !== '.webp' || !fs.existsSync(p)) || [from, until].some((t) => t !== '-' && isNaN(Date.parse(t)))) { console.error('Please look at the first lines of this file.'); process.exit(1); }
  const data = pics.map((p) => fs.readFileSync(p)), v = Date.now().toString(36), b = { name, ...(from !== '-' && { from }), ...(until !== '-' && { until }) }; drop();      // a new file name each time, so nobody sees the old picture
  ['wide', 'tall', 'strip'].forEach((k, i) => { b[k] = `${name}-${k}-${v}.webp`; fs.writeFileSync(dir + b[k], data[i]); }); all.boards.push(b); save();
} else if (what === 'remove') { if (!drop()) { console.error('No such board.'); process.exit(1); } save(); }
console.log(all.boards.length ? all.boards.map((b) => `${b.name}: ${b.from ?? 'now'} to ${b.until ?? 'further notice'}`).join('\n') : 'The usual words on every board.');
