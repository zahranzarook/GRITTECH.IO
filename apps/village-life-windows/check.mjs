// Starts the packed game on Windows, reads its own report and fails if a page did not load, draw or reach the server.
import { spawnSync } from 'node:child_process'; import { existsSync, readFileSync } from 'node:fs'; import { join } from 'node:path'; import { tmpdir } from 'node:os';
const to = join(tmpdir(), 'village-check'), exe = join(import.meta.dirname, 'out/Village Life-win32-x64/VillageLife.exe');
// with "read" the game was already started another way (from the installed store package)
const r = process.argv[2] === 'read' ? {} : spawnSync(exe, ['--village-check=' + to], { timeout: 390e3, encoding: 'utf8' });
if (!existsSync(to + '.json')) { console.log(`::error::no report, exit ${r.status} ${r.error || ''} ${(r.stderr || '').slice(-600).replace(/\s+/g, ' ')}`); process.exit(1); }
const text = readFileSync(to + '.json', 'utf8'), d = JSON.parse(text); console.log('::notice::' + text);
// 404: the server answered that this made-up match does not exist
if (!(d.village?.ready && d.cricket?.ready && d.village.colours > 60 && d.cricket.colours > 60 && d.stadium?.ready && d.stadium.colours > 60 && ['indoor', 'test'].every((k) => d[k]?.ready && d[k].colours > 60 && d[k].ground === k) && d.match?.started && d.match.chat && d.store?.status && d.store.status !== 'no answer' && !/ENOENT/.test(d.store.status) && d.server === 404 && d.google?.some((g) => /tid=G-4FZLLD2HC4/.test(g) && /en=board_seen/.test(g) && /windows\.villagelife/.test(g)) && !/ZZZZ2/.test(JSON.stringify(d.google)) && !d.errors.filter((e) => !/404/.test(e)).length)) { console.log('::error::the check failed'); process.exit(1); }
