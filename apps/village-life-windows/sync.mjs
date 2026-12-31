// Copies the game (workers/village-life/public) into www/ and marks both pages as the installed app.
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
process.chdir(import.meta.dirname);
rmSync('www', { recursive: true, force: true }); cpSync('../../workers/village-life/public', 'www', { recursive: true });
for (const f of ['art/share.jpg', 'art/share-cricket.jpg', '_headers', 'robots.txt', 'sitemap.xml', 'team.html']) rmSync('www/' + f, { force: true });
cpSync('desktop.js', 'www/desktop.js'); cpSync('../village-life/update.js', 'www/update.js'); cpSync('../village-life/lorry.mp3', 'www/snd/lorry.mp3');        // our own lorry sound, as in the phone apps
for (const p of ['index', 'cricket']) {
  const was = readFileSync(`www/${p}.html`, 'utf8'), now = was.replace(/^.*application\/ld\+json.*\n?/gm, '').replace(/<head>/, '<head><script src="desktop.js"></script>').replace('</body>', '<script defer src="update.js"></script></body>');
  if (!now.includes('desktop.js') || !now.includes('played.js') || !now.includes('update.js')) throw new Error(p + '.html changed, look at sync.mjs'); writeFileSync(`www/${p}.html`, now);
}
