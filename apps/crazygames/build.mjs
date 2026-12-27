// Makes the CrazyGames version of Village Life from the website's files: node build.mjs  ->  www/ and village-life-crazygames.zip
// Their rules (docs.crazygames.com/requirements): no outside ads, no links to a playable page elsewhere, no share links, relative paths,
// 50 MB at the start. Playing a friend and the leaderboard need our own server, so they are off here (net.js switches them off on other hosts).
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), www = join(here, 'www'), zip = join(here, 'village-life-crazygames.zip');
rmSync(www, { recursive: true, force: true }); rmSync(zip, { force: true }); cpSync(join(here, '../../workers/village-life/public'), www, { recursive: true });
for (const f of ['_headers', 'robots.txt', 'sitemap.xml', 'played.js', 'art/share.jpg', 'art/share-cricket.jpg']) rmSync(join(www, f), { force: true });
cpSync(join(here, 'portal.js'), join(www, 'portal.js')); cpSync(join(here, '../village-life/lorry.mp3'), join(www, 'snd/lorry.mp3'));        // our own lorry sound, as in the phone apps

// every change must find its text, or the build stops: then the game has changed and this list needs a look
function edit(file, ...changes) {
  let s = readFileSync(join(www, file), 'utf8');
  for (const [a, b] of changes) { const n = a instanceof RegExp ? (s.match(a) || []).length : s.split(a).length - 1; if (!n) throw new Error(`${file}: not found: ${a}`); s = a instanceof RegExp ? s.replace(a, b) : s.split(a).join(b); }
  writeFileSync(join(www, file), s);
}
const page = (title, about) => [
  [/<title>[^<]*<\/title>/, `<title>${title}</title>`], [/<meta name="description" content="[^"]*">/, `<meta name="description" content="${about}">`],
  [/<meta name="claude:search"[^>]*>\n?/g, ''], [/<script type="application\/ld\+json">.*?<\/script>\n?/gs, ''], [/<meta (?:property="og:|name="twitter:)[^>]*>/g, ''], [/<link rel="canonical"[^>]*>/, ''],
];
edit('index.html', ...page('Village Life', 'Play village cricket, or ride, climb, fish and explore a village full of missions.'),
  ['Five grounds. Bat, bowl, or play a friend on their own phone.', 'Five grounds. Bat or bowl, and set your own field.'],
  ['<style>', '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script><style>'], ['</body>', '<script type="module" src="portal.js"></script></body>']);
edit('cricket.html', ...page('Village Cricket', 'Village cricket: bat, bowl and set your field on five grounds.'),
  ['<script type="module" src="played.js"></script>', '<script type="module" src="portal.js"></script>'],
  ['</style></head>', '#shareM,#shareE,#share,#soc{display:none!important}</style></head>']);
// our own web address, and the empty boards for brands, become signs of the village
edit('folk.js', ["'WWW.GRITTECH.IO'", "'VILLAGE LIFE'"], ["'www.grittech.io'", "'Village Life'"], ['800 ${px}px GritSign, Bangers', '400 ${px}px Bangers']);
edit('paan.js', ["'www.grittech.io'", "'VILLAGE LIFE'"]);
edit('grounds.js', ["'WWW.GRITTECH.IO'", "'VILLAGE LIFE'"], ["'GAMES, APPS, WEBSITES'", "'PLAY UNTIL DARK'"]);
edit('map.js', ["'Your brand'", "'VILLAGE'"], ["'could be here'", "'CRICKET'"], ["'hello@grittech.io'", "'PLAY UNTIL DARK'"], ["['Your', 'brand', 'could', 'be here']", "['VILLAGE', 'CRICKET', 'CLUB', '']"]);
edit('about.js', [/<div class="duo">.*?<\/section><\/div>\n?/s, ''], [/<div class="at">.*?<\/div>\n?/s, ''], [/ <a href="https:\/\/grittech\.io\/village-life\/rules\/"[^>]*>Player rules<\/a>/, '']);

const files = readdirSync(www, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
for (const f of files) if (/\.(js|html)$/.test(f.name) && !f.name.startsWith('three')) { const s = readFileSync(join(f.parentPath, f.name), 'utf8'); if (/sri ?lanka/i.test(s.replace(/\/\/.*$/gm, ''))) throw new Error(f.name + ' still says Sri Lanka'); if (/could be here/.test(s)) throw new Error(f.name + ' still offers ad space'); }
execFileSync('zip', ['-qr9X', zip, '.'], { cwd: www }); console.log(files.length, 'files,', (readFileSync(zip).length / 1048576).toFixed(1), 'MB zipped');
