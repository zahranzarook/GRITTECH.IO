// The GRIT Journal: /journal/ (newest first, with category chips), one page per post at /journal/<slug>/,
// and an RSS feed at /journal/feed.xml. Posts are Markdown files with front matter in src/journal/posts/
// (see src/journal/README.md). The build stops on a post that breaks the brief's rules, so nothing off-spec
// goes live. Called from build-pages.mjs, which passes in its shared page shell and helpers.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import yaml from 'js-yaml';
import { Marked } from 'marked';

const DIR = 'src/journal/posts';
const AUTHOR = { name: 'Zahran', role: 'Founder of GRIT Technologies', bio: 'Zahran founded GRIT Technologies and builds its products, themes and programs.' };
const NEWS = 'AI, Actually';
const TYPES = ['answer', 'how-to', 'comparison', 'build-in-public', 'news', 'roundup'];
// Word ranges from the brief: core posts 900–1,500, "AI, Actually" news 600–900.
const RANGE = { news: [600, 900], default: [900, 1500] };

const strip = s => String(s).replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ');
const words = s => strip(s).trim().split(/\s+/).filter(Boolean).length;
const iso = d => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d));
const dateLabel = d => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Width and height of a local image (webp, png or svg in public/), so every <img> gets both.
export function imageSize(src) {
  const file = `public${src}`;
  if (!existsSync(file)) throw new Error(`journal: image not found: ${file}`);
  const b = readFileSync(file);
  if (src.endsWith('.svg')) {
    const s = b.toString('utf8');
    const vb = s.match(/viewBox="\s*[\d.-]+\s+[\d.-]+\s+([\d.]+)\s+([\d.]+)"/);
    if (vb) return [Math.round(+vb[1]), Math.round(+vb[2])];
  } else if (b.toString('ascii', 0, 4) === 'RIFF') {
    const kind = b.toString('ascii', 12, 16);
    if (kind === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (kind === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
  } else if (b.readUInt32BE(0) === 0x89504e47) return [b.readUInt32BE(16), b.readUInt32BE(20)];
  throw new Error(`journal: can't read the size of ${file}`);
}

// Markdown: GitHub-flavoured, with lazy images that carry width/height, and external links in a new tab.
const md = new Marked({ gfm: true });
md.use({ renderer: {
  image({ href, title, text }) {
    const [w, h] = imageSize(href);
    return `<figure class="j-fig"><img src="${href}" alt="${xml(text)}" width="${w}" height="${h}" loading="lazy" decoding="async" />${title ? `<figcaption>${title}</figcaption>` : ''}</figure>`;
  },
  link({ href, title, tokens }) {
    const inner = this.parser.parseInline(tokens);
    const ext = /^https?:/.test(href) && !href.startsWith('https://grittech.io');
    return `<a href="${href}"${title ? ` title="${xml(title)}"` : ''}${ext ? ' rel="noopener" target="_blank"' : ''}>${inner}</a>`;
  },
} });
// Tables scroll sideways on phones instead of widening the page.
const renderBody = src => md.parse(src).replace(/<table>/g, '<div class="j-table"><table>').replace(/<\/table>/g, '</table></div>');

// --- Load and check every post -------------------------------------------------
export function loadPosts() {
  if (!existsSync(DIR)) return [];
  const posts = [];
  for (const f of readdirSync(DIR).filter(f => f.endsWith('.md')).sort()) {
    const raw = readFileSync(`${DIR}/${f}`, 'utf8');
    const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    const fail = why => { throw new Error(`journal: ${f}: ${why}`); };
    if (!m) fail('no front matter');
    const p = yaml.load(m[1]);
    p.body = m[2].trim();
    for (const k of ['title', 'slug', 'description', 'date', 'updated', 'type', 'category', 'answer', 'faq', 'links', 'cover', 'seo_title', 'try']) if (p[k] == null) fail(`missing "${k}"`);
    p.date = iso(p.date); p.updated = iso(p.updated);
    if (`${p.slug}.md` !== f) fail('file name must be <slug>.md');
    if (!TYPES.includes(p.type)) fail(`type must be one of ${TYPES.join(', ')}`);
    if (p.description.length > 155) fail(`description is ${p.description.length} characters; keep it to 155`);
    if (p.seo_title.length > 60 || !p.seo_title.endsWith('| GRIT Journal')) fail('seo_title must be 60 characters or fewer and end "| GRIT Journal"');
    const a = words(p.answer);
    if (a < 40 || a > 60) fail(`the answer is ${a} words; keep it 40–60`);
    if (!Array.isArray(p.faq) || p.faq.length < 3 || p.faq.length > 4) fail('the FAQ needs 3–4 questions');
    if (p.updated < p.date) fail('"updated" is earlier than "date"');
    if (!p.try.href || p.try.href !== p.links[0]) fail('"try.href" must be the first of "links"');
    p.news = p.type === 'news';
    if (p.news && (!p.sources?.length || !p.citation)) fail('news posts need "sources" and "citation" (the official announcement)');
    const html = renderBody(p.body);
    p.html = html;
    p.wordCount = words(p.answer) + words(html);
    const [lo, hi] = RANGE[p.news ? 'news' : 'default'];
    if (p.wordCount < lo || p.wordCount > hi) fail(`${p.wordCount} words; ${p.type} posts are ${lo}–${hi}`);
    if (!p.news && p.type !== 'roundup') {
      const h2s = [...html.matchAll(/<h2>([\s\S]*?)<\/h2>/g)].map(x => strip(x[1]).trim());
      if (!h2s.length || !h2s.every(h => h.endsWith('?'))) fail('every H2 should be a question');
    }
    p.readMinutes = Math.max(1, Math.round(p.wordCount / 230));
    p.section = p.news ? NEWS : p.category;
    posts.push(p);
  }
  const slugs = new Set();
  for (const p of posts) { if (slugs.has(p.slug)) throw new Error(`journal: duplicate slug ${p.slug}`); slugs.add(p.slug); }
  return posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export async function buildJournalPages({ page, esc, ico, SITE, breadcrumbLd }) {
  const posts = loadPosts();
  if (!posts.length) return 0;
  const write = (dir, html) => { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/index.html`, html); };
  const crumb = trail => `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      ${trail.map(([name, href]) => href ? `<a href="${href}" class="hover:text-softWhite">${esc(name)}</a> <span class="mx-2">/</span>` : `<span class="text-industrialLime">${esc(name)}</span>`).join('\n      ')}
    </nav>`;
  const head = ({ path, title, desc, image, type, graph, extra = [] }) => [
    `  <link rel="canonical" href="${SITE}${path}" />`,
    `  <link rel="alternate" type="application/rss+xml" title="GRIT Journal" href="${SITE}/journal/feed.xml" />`,
    `  <meta property="og:type" content="${type}" />`,
    `  <meta property="og:url" content="${SITE}${path}" />`,
    `  <meta property="og:title" content="${esc(title)}" />`,
    `  <meta property="og:description" content="${esc(desc)}" />`,
    `  <meta property="og:image" content="${SITE}${image}" />`,
    `  <meta property="og:image:width" content="1200" />`,
    `  <meta property="og:image:height" content="630" />`,
    ...extra,
    `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`,
  ].join('\n');
  const img = (src, alt, { lazy = true, cls = '' } = {}) => {
    const [w, h] = imageSize(src);
    return `<img src="${src}" alt="${esc(alt)}" width="${w}" height="${h}"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async" class="${cls}" />`;
  };
  const kicker = p => p.news ? NEWS : p.category;

  // Prose styles for Markdown output (in every skin). Kept here so Tailwind sees the classes.
  const prose = [
    '[&_h2]:mt-h2 [&_h2]:text-2xl sm:[&_h2]:text-3xl [&_h2]:text-softWhite [&_h2]:pt-8 [&_h2]:mt-8 [&_h2]:border-t [&_h2]:border-softWhite/10 [&_h2]:mb-4',
    '[&_h3]:font-display [&_h3]:font-bold [&_h3]:text-lg [&_h3]:text-softWhite [&_h3]:mt-6 [&_h3]:mb-2',
    '[&_p]:text-softWhite/80 [&_p]:leading-relaxed [&_p]:my-4',
    '[&_ul]:my-4 [&_ul]:space-y-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-4 [&_ol]:space-y-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:text-softWhite/80 [&_li]:leading-relaxed [&_li::marker]:text-industrialLime',
    '[&_a]:text-industrialLime [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-softWhite [&_strong]:text-softWhite',
    '[&_code]:font-mono [&_code]:text-[0.88em] [&_code]:text-industrialLime [&_pre]:mt-well [&_pre]:p-4 [&_pre]:my-5 [&_pre]:overflow-x-auto [&_pre]:text-sm [&_pre]:leading-relaxed [&_pre_code]:text-softWhite/85',
    '[&_blockquote]:border-l-2 [&_blockquote]:border-industrialLime [&_blockquote]:pl-4 [&_blockquote]:italic',
    '[&_.j-table]:overflow-x-auto [&_.j-table]:my-6 [&_table]:w-full [&_table]:text-sm [&_th]:text-left [&_th]:font-mono [&_th]:text-[11px] [&_th]:uppercase [&_th]:tracking-wider [&_th]:text-industrialSage [&_th]:p-3 [&_th]:border-b [&_th]:border-softWhite/15 [&_td]:p-3 [&_td]:align-top [&_td]:text-softWhite/80 [&_td]:border-b [&_td]:border-softWhite/10',
    '[&_video]:w-full [&_video]:h-auto [&_video]:my-8 [&_video]:rounded-xl [&_video]:border [&_video]:border-softWhite/10 [&_.j-fig]:my-8 [&_.j-fig_img]:w-full [&_.j-fig_img]:h-auto [&_.j-fig_img]:rounded-xl [&_.j-fig_img]:border [&_.j-fig_img]:border-softWhite/10 [&_figcaption]:mt-3 [&_figcaption]:text-sm [&_figcaption]:text-industrialSage',
  ].join(' ');

  const related = p => {
    // Posts that point at the same pages first (same topic), then the same category, then the newest.
    const score = x => x.links.filter(l => p.links.includes(l)).length * 2 + (x.category === p.category ? 1 : 0);
    return posts.filter(x => x !== p).map((x, i) => [x, score(x), i]).sort((a, b) => b[1] - a[1] || a[2] - b[2]).slice(0, 3).map(([x]) => x);
  };
  const card = (p, { h = 'h2', lazy = true } = {}) => `
      <article class="mt-tile mt-plate mt-lift p-1.5 flex flex-col gap-2" data-cat="${esc(kicker(p))}">
        <div class="mt-media" style="aspect-ratio:1200/630">${img(p.cover, `Cover: ${p.title}`, { lazy, cls: 'w-full h-full object-cover' })}</div>
        <div class="px-2.5 pb-2.5 pt-1 flex flex-col gap-2 flex-1">
          <span class="font-mono text-[10px] uppercase tracking-wider text-industrialLime">${esc(kicker(p))}</span>
          <${h} class="font-display font-bold text-lg leading-snug text-softWhite"><a href="/journal/${p.slug}/" class="mt-tile__link">${esc(p.title)}</a></${h}>
          <p class="text-sm text-softWhite/70 flex-1">${esc(p.description)}</p>
          <div class="pt-2 mt-1 border-t border-softWhite/10 flex items-center justify-between gap-2 font-mono text-[10.5px]">
            <span class="text-industrialSage"><time datetime="${p.date}">${dateLabel(p.date)}</time> · ${p.readMinutes} min read</span>
            <span class="text-industrialLime shrink-0">Read →</span>
          </div>
        </div>
      </article>`;

  // --- /journal/<slug>/ -----------------------------------------------------------
  for (const p of posts) {
    const path = `/journal/${p.slug}/`;
    const shot = p.screenshot;
    const credits = [...(p.sources || []).map(s => `<a href="${s.url}" rel="noopener" target="_blank">${esc(s.name)}</a>`), ...(p.credits || []).map(esc)];
    const body = `${crumb([['Journal', '/journal/'], [p.title]])}
    <article class="max-w-3xl">
      <header class="space-y-6">
        <span class="mt-label text-industrialLime block">${esc(kicker(p))}</span>
        <h1 class="mt-h1 text-4xl sm:text-5xl text-softWhite">${esc(p.title)}</h1>
        <div class="mt-plate p-6 sm:p-7 space-y-2 border-industrialLime/40" role="note" aria-label="Short answer">
          <span class="mt-label text-industrialLime block">Short answer</span>
          <p class="text-lg sm:text-xl leading-relaxed text-softWhite/90">${esc(p.answer)}</p>
        </div>
        <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage">
          By <a href="/about/#founder" class="hover:text-softWhite">${esc(AUTHOR.name)}</a> · Published <time datetime="${p.date}">${dateLabel(p.date)}</time> · Last updated <time datetime="${p.updated}">${dateLabel(p.updated)}</time> · ${p.readMinutes} min read
        </p>
        <div class="mt-media" style="aspect-ratio:1200/630">${img(p.cover, p.cover_alt || `${p.title} — GRIT Journal`, { lazy: false, cls: 'w-full h-full object-cover' })}</div>
      </header>

      <div class="pb-6 ${prose}">
${p.html}
      </div>

      ${shot ? `
      <figure class="py-8 border-t border-softWhite/10 space-y-3">
        <a href="${p.try.href}" class="mt-media block" style="aspect-ratio:${imageSize(shot.src).join('/')}" aria-label="${esc(p.try.name)}">${img(shot.src, shot.alt, { cls: 'w-full h-full object-cover object-top' })}</a>
        <figcaption class="text-sm text-industrialSage">${esc(shot.caption)}</figcaption>
      </figure>` : ''}

      <section class="py-8 border-t border-softWhite/10" aria-label="Try it">
        <div class="mt-plate p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-industrialLime/40">
          <div class="space-y-2">
            <span class="mt-label text-industrialLime block">Try it · ${esc(p.try.label)}</span>
            <h2 class="mt-h2 text-2xl text-softWhite">${esc(p.try.name)}</h2>
            <p class="text-softWhite/75">${esc(p.try.blurb)}</p>
          </div>
          <a href="${p.try.href}" class="mt-btn mt-btn--primary shrink-0">${esc(p.try.cta)}</a>
        </div>
      </section>

      <section class="py-8 border-t border-softWhite/10 space-y-5">
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">Questions</h2>
        <div class="space-y-3">
          ${p.faq.map(({ q, a }) => `
          <details class="mt-plate p-5">
            <summary class="font-display font-bold text-softWhite cursor-pointer">${esc(q)}</summary>
            <p class="mt-3 text-softWhite/75">${esc(a)}</p>
          </details>`).join('')}
        </div>
      </section>

      ${credits.length ? `<p class="pb-8 text-sm text-industrialSage [&_a]:text-industrialLime [&_a]:underline [&_a]:underline-offset-4"><strong class="text-softWhite/80">Sources and image credits:</strong> ${credits.join(' · ')}</p>` : ''}

      <footer class="py-8 border-t border-softWhite/10">
        <div class="mt-row items-start gap-4">
          <span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime" aria-hidden="true">Z</span>
          <div class="space-y-1">
            <p class="font-display font-bold text-softWhite">${esc(AUTHOR.name)}, ${esc(AUTHOR.role)}</p>
            <p class="text-sm text-softWhite/70">${esc(AUTHOR.bio)} <a href="/about/#founder" class="text-industrialLime hover:text-softWhite">More about Zahran →</a></p>
          </div>
        </div>
      </footer>
    </article>

    <section class="py-14 border-t border-softWhite/10 space-y-6">
      <div class="flex items-end justify-between gap-4">
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">Related posts</h2>
        <a href="/journal/" class="mt-btn mt-btn--sm shrink-0">All posts →</a>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">${related(p).map(r => card(r, { h: 'h3' })).join('')}</div>
    </section>`;

    const images = [p.cover, ...(shot ? [shot.src] : []), ...[...p.html.matchAll(/<img src="([^"]+\.webp)"/g)].map(x => x[1])].map(s => `${SITE}${s}`);
    const graph = [
      { '@type': 'BlogPosting', '@id': `${SITE}${path}#post`, headline: p.title, description: p.description, url: `${SITE}${path}`,
        mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE}${path}` }, image: [...new Set(images)], inLanguage: 'en',
        datePublished: p.date, dateModified: p.updated, wordCount: p.wordCount, articleSection: p.section,
        author: { '@type': 'Person', '@id': `${SITE}/about/#founder`, name: 'Zahran Zarook', jobTitle: 'Founder', url: `${SITE}/about/#founder`, worksFor: { '@id': `${SITE}/#organization` } },
        publisher: { '@id': `${SITE}/#organization` }, isPartOf: { '@id': `${SITE}/journal/#blog` },
        ...(p.about ? { about: { '@type': 'Thing', name: p.about } } : {}),
        ...(p.citation ? { citation: { '@type': 'CreativeWork', name: p.citation.name, url: p.citation.url } } : {}),
        ...(p.video ? { video: { '@type': 'VideoObject', name: p.video.name, description: p.video.description, thumbnailUrl: `${SITE}${p.video.thumbnail}`, uploadDate: iso(p.video.uploaded), ...(p.video.duration ? { duration: p.video.duration } : {}), contentUrl: `${SITE}${p.video.src}` } } : {}) },
      breadcrumbLd([['Journal', '/journal/'], [p.title, path]]),
      { '@type': 'FAQPage', '@id': `${SITE}${path}#faq`, mainEntity: p.faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ];
    write(`journal/${p.slug}`, page({ title: p.seo_title, desc: p.description, route: 'journal', body,
      head: head({ path, title: p.seo_title, desc: p.description, image: p.cover, type: 'article', graph, extra: [
        `  <meta property="article:published_time" content="${p.date}" />`,
        `  <meta property="article:modified_time" content="${p.updated}" />`,
        `  <meta property="article:section" content="${esc(p.section)}" />`,
      ] }) }));
  }

  // --- /journal/ -----------------------------------------------------------------
  const cats = [...new Set(posts.map(kicker))];
  const index = `${crumb([['Journal']])}
    <header class="pb-10 border-b border-softWhite/10 space-y-5 max-w-3xl">
      <span class="mt-label text-industrialLime block">GRIT Journal</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Straight answers on building with AI.</h1>
      <p class="text-lg sm:text-xl text-softWhite/75">Practical posts on AI skills, vibe coding, websites and the newest tools for people who build. Every post answers one question first.</p>
      <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage"><a href="/journal/feed.xml" class="hover:text-softWhite">RSS feed</a></p>
    </header>
    <nav class="pt-8 flex flex-wrap gap-2" aria-label="Filter by category">
      <button type="button" class="mt-pill mt-pill--accent" data-filter="" aria-pressed="true">All</button>
      ${cats.map(c => `<button type="button" class="mt-pill" data-filter="${esc(c)}" aria-pressed="false">${esc(c)}</button>`).join('\n      ')}
    </nav>
    <section class="py-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" id="journal-list">
      ${posts.map((p, i) => card(p, { lazy: i > 2 })).join('')}
    </section>
    <script>
      document.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => {
        const f = b.dataset.filter;
        document.querySelectorAll('[data-filter]').forEach(x => { const on = x === b; x.setAttribute('aria-pressed', on); x.classList.toggle('mt-pill--accent', on); });
        document.querySelectorAll('#journal-list [data-cat]').forEach(a => { a.hidden = !!f && a.dataset.cat !== f; });
      }));
    </script>`;
  write('journal', page({
    title: 'Journal: Building with AI, Explained | GRIT Journal',
    desc: 'Answer-first posts on AI skills, vibe coding, websites and the newest AI and web tools, from GRIT Technologies.',
    route: 'journal', body: index,
    head: head({ path: '/journal/', title: 'GRIT Journal', desc: 'Answer-first posts on AI skills, vibe coding, websites and the newest AI and web tools.', image: posts[0].cover, type: 'website', graph: [
      { '@type': 'Blog', '@id': `${SITE}/journal/#blog`, name: 'GRIT Journal', url: `${SITE}/journal/`, inLanguage: 'en',
        publisher: { '@id': `${SITE}/#organization` }, isPartOf: { '@id': `${SITE}/#website` },
        blogPost: posts.map(p => ({ '@type': 'BlogPosting', '@id': `${SITE}/journal/${p.slug}/#post`, headline: p.title, url: `${SITE}/journal/${p.slug}/`, datePublished: p.date, dateModified: p.updated })) },
      breadcrumbLd([['Journal', '/journal/']]),
    ] }),
  }));

  // --- /journal/feed.xml (RSS 2.0) ------------------------------------------------
  // Written into public/ (gitignored) so Vite copies it into dist/ as-is.
  const rfc = d => new Date(`${d}T09:00:00Z`).toUTCString();
  mkdirSync('public/journal', { recursive: true });
  writeFileSync('public/journal/feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>GRIT Journal</title>
    <link>${SITE}/journal/</link>
    <atom:link href="${SITE}/journal/feed.xml" rel="self" type="application/rss+xml" />
    <description>Answer-first posts on AI skills, vibe coding, websites and the newest AI and web tools, from GRIT Technologies.</description>
    <language>en</language>
    <lastBuildDate>${rfc(posts.map(p => p.updated).sort().pop())}</lastBuildDate>
${posts.map(p => `    <item>
      <title>${xml(p.title)}</title>
      <link>${SITE}/journal/${p.slug}/</link>
      <guid isPermaLink="true">${SITE}/journal/${p.slug}/</guid>
      <pubDate>${rfc(p.date)}</pubDate>
      <category>${xml(kicker(p))}</category>
      <description>${xml(p.answer)}</description>
      <enclosure url="${SITE}${p.cover}" type="image/webp" length="${readFileSync(`public${p.cover}`).length}" />
    </item>`).join('\n')}
  </channel>
</rss>
`);

  // --- "Read: <post>" links on the pages each post promotes -----------------------------
  // One line, added to generated pages only (Market, service and Academy pages built earlier in this run).
  const GENERATED = /^\/(market|services|learn\/[a-z0-9-]+|products)\//;
  const byPage = {};
  for (const p of posts) for (const href of p.links) if (GENERATED.test(href)) (byPage[href] ||= []).push(p);
  for (const [href, list] of Object.entries(byPage)) {
    const file = `${href.slice(1)}index.html`;
    if (!existsSync(file)) continue;
    const html = readFileSync(file, 'utf8');
    const line = `
    <aside class="pt-10 mt-10 border-t border-softWhite/10 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-wider text-industrialSage" aria-label="From the Journal">
      ${list.slice(0, 2).map(p => `<a href="/journal/${p.slug}/" class="hover:text-softWhite">Read: <span class="text-industrialLime normal-case tracking-normal font-sans text-sm">${esc(p.title)}</span></a>`).join('\n      ')}
    </aside>
  </main>`;
    writeFileSync(file, html.replace(/\n {2}<\/main>/, line));
  }
  return posts.length;
}
