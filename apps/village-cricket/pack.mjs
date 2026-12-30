// Finds every file the cricket page uses, starting from cricket.html, and copies only those into www/.
import { cpSync, existsSync, readFileSync, readdirSync, mkdirSync } from 'node:fs'; import { dirname, join } from 'node:path';
const from = process.argv[2], seen = new Set(), left = ['cricket.html', 'three-LICENSE.txt'], not = /^main\.js$|lorry\.mp3|tuktuk\.mp3|share|noto-|pick-|food|shirt-sl/;
while (left.length) {
  const f = left.pop(); if (seen.has(f) || not.test(f) || !existsSync(join(from, f))) continue; seen.add(f); mkdirSync(join('www', dirname(f)), { recursive: true }); cpSync(join(from, f), join('www', f === 'cricket.html' ? 'index.html' : f));
  if (!/\.(js|html)$/.test(f)) continue; const t = readFileSync(join(from, f), 'utf8');
  for (const m of t.matchAll(/(?:from\s*|import\s*\(?\s*|src=|url\(|href=)['"]?\.?\/?([\w./-]+\.(?:js|css|woff2|webp|png|svg|mp3))/g)) left.push(m[1]);
  for (const m of t.matchAll(/['"]\.\/([\w-]+\.js)['"]/g)) { if (!not.test(m[1]) && !existsSync(join(from, m[1]))) throw new Error(`${f} asks for ${m[1]}, which is not there`); left.push(m[1]); }        // also files loaded by a choice, like import(moon ? './moon.js' : './grounds.js')
  if (f === 'cricket.html') left.push(...['art', 'art/kit'].flatMap((d) => readdirSync(join(from, d), { withFileTypes: true }).filter((n) => n.isFile()).map((n) => `${d}/${n.name}`)));        // the game builds these names itself
  if (f === 'audio.js') left.push(...readdirSync(join(from, 'snd')).map((n) => 'snd/' + n));
}
console.log(`${seen.size} files`);
