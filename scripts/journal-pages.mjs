// The Journal: /journal/ (every post, newest first) and one page per post at /journal/<slug>/.
// Posts are data, one file per post in src/journal/ (see src/journal/README.md for the fields).
// Each post page follows the plan's AEO rules: the question as the H1, a 40–60 word answer first,
// question-shaped H2s, a real product screenshot, an FAQ block, an author box, a visible "Last updated" date
// and one clear link to a product or program. Structured data: Article, FAQPage and BreadcrumbList.
// Called from build-pages.mjs, which passes in its shared page shell and helpers.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';

const AUTHOR = { name: 'Zahran', role: 'founder of GRIT Technologies' };
const words = s => String(s).replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length;
const text = s => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const dateLabel = iso => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Load and check every post. A post that breaks the rules stops the build, so nothing off-spec goes live.
export async function loadPosts() {
  const files = readdirSync('src/journal').filter(f => f.endsWith('.js')).sort();
  const posts = [];
  for (const f of files) {
    const p = (await import(`../src/journal/${f}`)).default;
    const fail = why => { throw new Error(`journal: ${f}: ${why}`); };
    for (const k of ['slug', 'title', 'seoTitle', 'desc', 'published', 'updated', 'answer', 'sections', 'faq', 'image', 'product']) if (!p[k]) fail(`missing "${k}"`);
    if (`${p.slug}.js` !== f) fail('file name must be <slug>.js');
    const n = words(p.answer);
    if (n < 40 || n > 60) fail(`the direct answer is ${n} words; keep it 40–60`);
    if (p.faq.length < 3 || p.faq.length > 4) fail('the FAQ needs 3–4 questions');
    if (p.updated < p.published) fail('"updated" is earlier than "published"');
    if (!p.sections.every(s => s.h2.trim().endsWith('?'))) fail('every H2 should be a question');
    posts.push(p);
  }
  return posts.sort((a, b) => b.published.localeCompare(a.published) || a.title.localeCompare(b.title));
}

export async function buildJournalPages({ page, esc, ico, SITE, breadcrumbLd }) {
  const posts = await loadPosts();
  const write = (dir, html) => { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/index.html`, html); };
  const crumb = (name, parent) => `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      ${parent ? `<a href="/journal/" class="hover:text-softWhite">Journal</a> <span class="mx-2">/</span>` : ''}
      <span class="text-industrialLime">${esc(name)}</span>
    </nav>`;
  const head = (path, title, desc, image, type, graph) => [
    `  <link rel="canonical" href="${SITE}${path}" />`,
    `  <meta property="og:type" content="${type}" />`,
    `  <meta property="og:url" content="${SITE}${path}" />`,
    `  <meta property="og:title" content="${esc(title)}" />`,
    `  <meta property="og:description" content="${esc(desc)}" />`,
    `  <meta property="og:image" content="${SITE}${image}" />`,
    `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`,
  ].join('\n');
  // Post copy is authored HTML (links, <strong>, <code>); these classes style it in every skin.
  // Links only inside paragraphs and list items, so buttons keep their own colours.
  const prose = '[&_:is(p,li)_a]:text-industrialLime [&_:is(p,li)_a]:underline [&_:is(p,li)_a]:underline-offset-4 [&_:is(p,li)_a:hover]:text-softWhite [&_strong]:text-softWhite [&_code]:font-mono [&_code]:text-[0.9em] [&_code]:text-industrialLime';
  const meta = p => `<time datetime="${p.published}">${dateLabel(p.published)}</time> · ${p.readMinutes} min read`;

  // --- /journal/<slug>/ -------------------------------------------------------
  for (const p of posts) {
    const path = `/journal/${p.slug}/`;
    const body = `${crumb(p.kicker || 'Post', true)}
    <article class="max-w-3xl ${prose}">
      <header class="pb-10 border-b border-softWhite/10 space-y-5">
        <span class="mt-label text-industrialLime block">${esc(p.kicker)}</span>
        <h1 class="mt-h1 text-4xl sm:text-5xl text-softWhite">${esc(p.title)}</h1>
        <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage">By ${esc(AUTHOR.name)} · ${meta(p)}</p>
      </header>

      <section class="py-10 space-y-6" aria-label="Short answer">
        <div class="mt-plate p-6 sm:p-7 space-y-2">
          <span class="mt-label text-industrialLime block">Short answer</span>
          <p class="text-lg sm:text-xl leading-relaxed text-softWhite/90">${p.answer}</p>
        </div>
        <figure class="space-y-3">
          <a href="${p.product.href}" class="mt-media block" style="aspect-ratio:${p.image.width}/${p.image.height}" aria-label="${esc(p.product.name)}">
            <img src="${p.image.src}" srcset="${p.image.src.replace(/\.webp$/, '-800.webp')} 800w, ${p.image.src} ${p.image.width}w" sizes="(min-width: 768px) 768px, 100vw" alt="${esc(p.image.alt)}" width="${p.image.width}" height="${p.image.height}" decoding="async" class="w-full h-full object-cover object-top" />
          </a>
          <figcaption class="text-sm text-industrialSage">${esc(p.image.caption)}</figcaption>
        </figure>
      </section>

      ${p.sections.map(s => `
      <section class="py-8 border-t border-softWhite/10 space-y-4">
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">${esc(s.h2)}</h2>
        ${(s.paras || []).map(t => `<p class="text-softWhite/80 leading-relaxed">${t}</p>`).join('\n        ')}
        ${s.list ? `<${s.ordered ? 'ol' : 'ul'} class="space-y-2 text-softWhite/80">
          ${s.list.map((t, i) => `<li class="flex gap-3"><span class="shrink-0 font-mono text-xs text-industrialLime pt-1">${s.ordered ? String(i + 1).padStart(2, '0') : '—'}</span><span>${t}</span></li>`).join('\n          ')}
        </${s.ordered ? 'ol' : 'ul'}>` : ''}
        ${(s.after || []).map(t => `<p class="text-softWhite/80 leading-relaxed">${t}</p>`).join('\n        ')}
      </section>`).join('')}

      <section class="py-10 border-t border-softWhite/10">
        <div class="mt-plate p-7 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-industrialLime/40">
          <div class="space-y-2">
            <span class="mt-label text-industrialLime block">${esc(p.product.label)}</span>
            <h2 class="mt-h2 text-2xl text-softWhite">${esc(p.product.name)}</h2>
            <p class="text-softWhite/75">${esc(p.product.blurb)}</p>
          </div>
          <a href="${p.product.href}" class="mt-btn mt-btn--primary shrink-0">${esc(p.product.cta)}</a>
        </div>
      </section>

      <section class="py-10 border-t border-softWhite/10 space-y-5">
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">Questions</h2>
        <div class="space-y-3">
          ${p.faq.map(([q, a]) => `
          <details class="mt-plate p-5">
            <summary class="font-display font-bold text-softWhite cursor-pointer">${esc(q)}</summary>
            <p class="mt-3 text-softWhite/75">${esc(a)}</p>
          </details>`).join('')}
        </div>
      </section>

      <footer class="pt-10 border-t border-softWhite/10 space-y-6">
        <div class="mt-row items-start gap-4">
          <span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime" aria-hidden="true">Z</span>
          <div class="space-y-1">
            <p class="font-display font-bold text-softWhite">Written by ${esc(AUTHOR.name)}, ${esc(AUTHOR.role)}</p>
            <p class="text-sm text-softWhite/70">Zahran builds the products, themes and programs at GRIT. Questions about this post: <a href="mailto:hello@grittech.io">hello@grittech.io</a>.</p>
          </div>
        </div>
        <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage">Last updated <time datetime="${p.updated}">${dateLabel(p.updated)}</time></p>
        <a href="/journal/" class="mt-btn">← All Journal posts</a>
      </footer>
    </article>`;

    const graph = [
      { '@type': 'Article', '@id': `${SITE}${path}#article`, headline: p.title, description: p.desc, url: `${SITE}${path}`,
        mainEntityOfPage: `${SITE}${path}`, image: `${SITE}${p.image.src}`, inLanguage: 'en',
        datePublished: p.published, dateModified: p.updated, wordCount: words([p.answer, ...p.sections.flatMap(s => [...(s.paras || []), ...(s.list || []), ...(s.after || [])])].join(' ')),
        author: { '@type': 'Person', name: AUTHOR.name, jobTitle: 'Founder', worksFor: { '@id': `${SITE}/#organization` } },
        publisher: { '@id': `${SITE}/#organization` }, isPartOf: { '@id': `${SITE}/journal/#blog` },
        about: p.about || undefined, mentions: { '@type': 'WebPage', name: p.product.name, url: `${SITE}${p.product.href}` } },
      { '@type': 'FAQPage', '@id': `${SITE}${path}#faq`, mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      breadcrumbLd([['Journal', '/journal/'], [p.title, path]]),
    ];
    write(`journal/${p.slug}`, page({ title: p.seoTitle, desc: p.desc, route: 'journal', body,
      head: head(path, p.seoTitle, p.desc, p.image.src, 'article', graph)
        + `\n  <meta property="article:published_time" content="${p.published}" />\n  <meta property="article:modified_time" content="${p.updated}" />` }));
  }

  // --- /journal/ --------------------------------------------------------------
  const index = `${crumb('Journal')}
    <header class="pb-12 border-b border-softWhite/10 space-y-5 max-w-3xl">
      <span class="mt-label text-industrialLime block">GRIT Journal</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Straight answers on building with AI.</h1>
      <p class="text-lg sm:text-xl text-softWhite/75">Short, practical posts on AI skills, vibe coding and the tools we build. Each one answers a single question first.</p>
    </header>
    <section class="py-14 grid grid-cols-1 md:grid-cols-2 gap-5">
      ${posts.map(p => `
      <article class="mt-tile mt-plate mt-lift p-1.5 flex flex-col gap-2">
        <div class="mt-media"><img src="${p.image.src.replace(/\.webp$/, '-800.webp')}" alt="${esc(p.image.alt)}" loading="lazy" decoding="async" class="w-full h-full object-cover object-top" /></div>
        <div class="px-2.5 pb-2.5 pt-1 flex flex-col gap-3 flex-1">
          <span class="font-mono text-[10px] uppercase tracking-wider text-industrialLime">${esc(p.kicker)}</span>
          <h2 class="font-display font-bold text-xl leading-snug text-softWhite"><a href="/journal/${p.slug}/" class="mt-tile__link">${esc(p.title)}</a></h2>
          <p class="text-sm text-softWhite/70 flex-1">${esc(text(p.answer))}</p>
          <div class="pt-2 mt-1 border-t border-softWhite/10 flex items-center justify-between gap-2 font-mono text-[10.5px]">
            <span class="text-industrialSage">${meta(p)}</span>
            <span class="text-industrialLime shrink-0">Read →</span>
          </div>
        </div>
      </article>`).join('')}
    </section>`;
  write('journal', page({
    title: 'Journal: Building with AI, Explained — GRIT Technologies',
    desc: 'The GRIT Journal: short, answer-first posts on AI skills, vibe coding and building websites and apps with AI.',
    route: 'journal', body: index,
    head: head('/journal/', 'GRIT Journal', 'Short, answer-first posts on AI skills, vibe coding and building with AI.', posts[0]?.image.src || '/media/hero/hero-wall-1200.webp', 'website', [
      { '@type': 'Blog', '@id': `${SITE}/journal/#blog`, name: 'GRIT Journal', url: `${SITE}/journal/`, inLanguage: 'en',
        publisher: { '@id': `${SITE}/#organization` }, isPartOf: { '@id': `${SITE}/#website` },
        blogPost: posts.map(p => ({ '@type': 'BlogPosting', '@id': `${SITE}/journal/${p.slug}/#article`, headline: p.title, url: `${SITE}/journal/${p.slug}/`, datePublished: p.published, dateModified: p.updated })) },
      breadcrumbLd([['Journal', '/journal/']]),
    ]),
  }));
  return posts.length;
}
