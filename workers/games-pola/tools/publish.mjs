// node tools/publish.mjs https://pola.grittech.io : writes the approved games into public/ before a deploy, so players get free static files.
// Prints "same" when the live site already has exactly these games. A game that was taken out is simply not written again.
import fs from 'node:fs'; import path from 'node:path'; import { each, check, boxed } from '../src/check.mjs';
const U = process.argv[2], out = new URL('../public/', import.meta.url).pathname, get = async p => { const r = await fetch(U + p); if (!r.ok) throw Error(p + ' ' + r.status); return r; };
let fresh; try { fresh = await (await get('/fresh.json')).text(); } catch (e) { if (process.argv[3] === '--first') { console.log('No pola yet: ' + e.message); process.exit(0); } throw e; }      // never publish an empty pola by mistake
// "static" tells this list from the worker's own answer, so the first approved game is published too
const list = JSON.stringify({ ...JSON.parse(fresh), static: true }); if (await (await get('/list.json')).text() === list) console.log('same');
for (const d of ['g', 'c']) fs.rmSync(out + d, { recursive: true, force: true });
for (const g of JSON.parse(fresh).games) { const k = `${g.id}-${g.v}`; if (!/^\w+-\d+$/.test(k)) throw Error('bad id'); const zip = new Uint8Array(await (await get('/zip/' + k)).arrayBuffer()), r = await check(zip); if (!r.ok) throw Error(k + ': ' + r.why);
  const dir = path.join(out, 'g', k); for await (const [n, b] of each(zip)) { const f = path.join(dir, n); if (!f.startsWith(dir + path.sep)) throw Error('bad name'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, boxed(n, b)); } fs.mkdirSync(out + 'c', { recursive: true }); fs.writeFileSync(`${out}c/${k}.${g.pic}`, new Uint8Array(await (await get(`/c/${k}.${g.pic}`)).arrayBuffer())); console.log(k, g.n); }
fs.writeFileSync(out + 'list.json', list);
