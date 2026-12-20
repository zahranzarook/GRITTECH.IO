// Runs after `vite build`. Every journal post lists the pages it relates to in its `links:` front matter.
// This adds a "From the Journal" block to each of those pages (and, for Market categories, to the products in them),
// so posts are linked from the pages they support, not only from /journal/.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { loadPosts } from './journal-pages.mjs';

const DIST = new URL('../dist/', import.meta.url);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const posts = loadPosts();

const byPage = new Map();
for (const p of posts) for (const l of p.links) {
  if (!/^\/[a-z0-9/-]+\/$/.test(l)) continue;
  if (!byPage.has(l)) byPage.set(l, []);
  byPage.get(l).push(p);
}

let pages = 0;
for (const [path, list] of byPage) {
  const file = new URL(`.${path}index.html`, DIST);
  if (!existsSync(file)) continue;
  let html = readFileSync(file, 'utf8');
  const show = list.filter(p => !html.includes(`href="/journal/${p.slug}/"`)).slice(0, 4);
  if (!show.length || html.includes('id="from-journal"') || (html.match(/<\/main>/g) || []).length !== 1) continue;
  const block = `
  <section id="from-journal" class="mt-16" aria-labelledby="from-journal-h">
    <p class="mt-label text-industrialLime">From the Journal</p>
    <h2 id="from-journal-h" class="mt-h2 text-2xl text-softWhite mt-2">Read more on this</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mt-6">
      ${show.map(p => `<a href="/journal/${p.slug}/" class="mt-row mt-lift items-start"><span class="flex flex-col gap-1 min-w-0"><span class="font-display font-bold text-softWhite leading-snug">${esc(p.title)}</span><span class="text-sm text-softWhite/65">${esc(p.description)}</span></span><span class="ml-auto mt-tile__arrow shrink-0" aria-hidden="true">→</span></a>`).join('\n      ')}
    </div>
  </section>
`;
  html = html.replace('</main>', `${block}</main>`);
  writeFileSync(file, html);
  pages++;
}
console.log(`journal-backlinks: linked posts from ${pages} pages`);
