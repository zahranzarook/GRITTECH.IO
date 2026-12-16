// Alternatives pages: /alternatives/ (hub) and /alternatives/<slug>/, from src/alternatives.js.
// Honest comparisons for "<tool> alternative" searches: a direct answer first, a comparison table, when the other
// tool is the better choice, other good options, and an FAQ. Article + FAQPage + BreadcrumbList structured data.
// Called from build-pages.mjs, which passes in its shared page shell and helpers.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { ALTERNATIVES, ALTERNATIVES_UPDATED } from '../src/alternatives.js';
import { pic } from './pic.mjs';

export function buildAlternativesPages({ page, esc, ico, SITE, breadcrumbLd }) {
  rmSync('alternatives', { recursive: true, force: true }); // start clean, so a removed page leaves nothing behind
  const write = (dir, html) => { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/index.html`, html); };
  const strip = s => String(s).replace(/<[^>]+>/g, '');
  const head = (path, graph) => `  <link rel="canonical" href="${SITE}${path}" />\n  <meta property="og:type" content="article" />\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
  const crumb = trail => `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      ${trail.map(([name, href], i) => i === trail.length - 1
        ? `<span class="text-industrialLime">${esc(name)}</span>`
        : `<a href="${href}" class="hover:text-softWhite">${esc(name)}</a> <span class="mx-2">/</span>`).join('\n      ')}
    </nav>`;
  const updated = new Date(`${ALTERNATIVES_UPDATED}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const author = { '@type': 'Person', '@id': `${SITE}/about/#founder`, name: 'Zahran Zarook', jobTitle: 'Founder, GRIT Technologies', url: `${SITE}/about/#founder` };

  // --- One page per comparison --------------------------------------------
  for (const a of ALTERNATIVES) {
    const path = `/alternatives/${a.slug}/`;
    const body = `${crumb([['Alternatives', '/alternatives/'], [`${a.tool} alternative`, path]])}
    <article class="max-w-4xl space-y-12">
      <header class="space-y-5 pb-10 border-b border-softWhite/10">
        <span class="mt-label text-industrialLime block">${esc(a.tool)} alternative · ${esc(a.job)}</span>
        <h1 class="mt-h1 text-4xl sm:text-5xl text-softWhite">${esc(a.h1)}</h1>
        <p class="mt-plate p-6 text-lg text-softWhite/85 leading-relaxed">${esc(a.answer)}</p>
        <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage">By <a href="/about/#founder" class="hover:text-softWhite">Zahran</a>, founder of GRIT · Last updated ${updated}</p>
      </header>
${a.image ? `
      <figure class="mt-plate p-1.5 space-y-2 ${a.image.h > a.image.w ? 'max-w-xl' : ''}">
        ${pic(a.image.src, a.image.alt, { w: a.image.w, h: a.image.h, cls: 'w-full h-auto rounded-lg', sizes: '(min-width: 1024px) 900px, 100vw' })}
        <figcaption class="text-sm text-softWhite/65 px-1.5 pb-1">${esc(a.image.caption)}</figcaption>
      </figure>
` : ''}
      <section class="space-y-5">
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">${esc(a.compareH2)}</h2>
        <div class="mt-plate p-1.5 overflow-x-auto">
          <table class="w-full text-sm text-left min-w-[560px]">
            <thead><tr class="font-mono text-[11px] uppercase tracking-wider text-industrialSage"><th class="p-3 w-[22%]"></th>${a.compare.cols.map(c => `<th class="p-3">${esc(c)}</th>`).join('')}</tr></thead>
            <tbody>${a.compare.rows.map(([k, ours, theirs]) => `
              <tr class="border-t border-softWhite/10"><th scope="row" class="p-3 font-display font-bold text-softWhite">${esc(k)}</th><td class="p-3 text-softWhite/85">${esc(ours)}</td><td class="p-3 text-softWhite/70">${esc(theirs)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </section>
${a.sections.map(([h, p]) => `
      <section class="space-y-3">
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">${esc(h)}</h2>
        <p class="text-base sm:text-lg text-softWhite/80 leading-relaxed">${esc(p)}</p>
      </section>`).join('')}

      <aside class="mt-plate p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div class="space-y-1.5">
          <span class="mt-label text-industrialLime block">Try it</span>
          <p class="font-display font-bold text-xl text-softWhite">${esc(a.product.name)}</p>
          <p class="text-sm text-softWhite/75">${esc(a.product.blurb)}</p>
        </div>
        <a href="${a.product.href}" class="mt-btn mt-btn--primary shrink-0">${esc(a.product.cta)}</a>
      </aside>

      <section id="faq" class="space-y-3">
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">Questions</h2>${a.faq.map(([q, ans], i) => `
        <details class="mt-faq mt-well p-5"${i === 0 ? ' open' : ''}><summary><h3 class="font-display font-bold text-softWhite text-base">${esc(q)}</h3></summary><p class="text-sm sm:text-base text-softWhite/75 leading-relaxed pt-3">${esc(ans)}</p></details>`).join('')}
      </section>

      <p class="text-sm text-softWhite/60">Product names belong to their owners and are used only to describe them. GRIT is not affiliated with ${esc(a.tool)}’s maker. <a href="/alternatives/" class="text-industrialLime hover:text-softWhite">More comparisons →</a></p>
    </article>`;
    write(path.slice(1, -1), page({
      title: a.title, desc: a.desc, route: 'tools', body,
      head: head(path, [
        { '@type': 'Article', '@id': `${SITE}${path}#article`, headline: a.h1, description: a.desc, url: `${SITE}${path}`,
          datePublished: ALTERNATIVES_UPDATED, dateModified: ALTERNATIVES_UPDATED, author, ...(a.image ? { image: SITE + a.image.src } : {}), publisher: { '@id': `${SITE}/#organization` },
          mainEntityOfPage: `${SITE}${path}`, about: [{ '@type': 'Thing', name: a.tool }, { '@type': 'Thing', name: a.product.name }] },
        { '@type': 'FAQPage', '@id': `${SITE}${path}#faq`, mainEntity: a.faq.map(([q, ans]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(ans) } })) },
        breadcrumbLd([['Alternatives', '/alternatives/'], [`${a.tool} alternative`, path]]),
      ]),
    }));
  }

  // --- Hub ------------------------------------------------------------------
  const hub = `${crumb([['Alternatives', '/alternatives/']])}
    <header class="pb-12 border-b border-softWhite/10 space-y-5 max-w-3xl">
      <span class="mt-label text-industrialLime block">Honest comparisons</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Alternatives to the tools you pay for every month.</h1>
      <p class="text-lg sm:text-xl text-softWhite/75">Where a GRIT product does one job well, we compare it with the tool people usually reach for, and say plainly when the other tool is the better choice.</p>
    </header>
    <section class="py-14 grid grid-cols-1 md:grid-cols-3 gap-4">${ALTERNATIVES.map(a => `
      <article class="mt-plate mt-lift p-1.5 flex flex-col gap-3">
        ${a.image ? pic(a.image.src, a.image.alt, { w: a.image.w, h: a.image.h, cls: `w-full aspect-video rounded-lg ${a.image.w / a.image.h > 2 ? 'object-contain bg-white' : 'object-cover object-top'}`, sizes: '(min-width: 768px) 33vw, 100vw' }) : ''}
        <div class="px-4 pb-4 flex flex-col gap-3 flex-1">
        <span class="font-mono text-[10px] uppercase tracking-wider text-industrialLime">${esc(a.tool)} alternative</span>
        <h2 class="font-display font-bold text-lg leading-snug text-softWhite"><a href="/alternatives/${a.slug}/" class="mt-tile__link">${esc(a.job)}</a></h2>
        <p class="text-sm text-softWhite/70 flex-1">${esc(a.product.blurb)}</p>
        <span class="font-mono text-[10.5px] text-industrialLime">Compare →</span>
        </div>
      </article>`).join('')}
    </section>`;
  write('alternatives', page({
    title: 'Honest Alternatives to Photoshop, ChatGPT and Wix | GRIT',
    desc: 'Plain comparisons of GRIT tools with Photoshop, ChatGPT and Wix for specific jobs, including when the other tool is the better choice.',
    route: 'tools', body: hub,
    head: `  <link rel="canonical" href="${SITE}/alternatives/" />\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
      { '@type': 'CollectionPage', '@id': `${SITE}/alternatives/#page`, name: 'Alternatives', url: `${SITE}/alternatives/`, isPartOf: { '@id': `${SITE}/#website` },
        mainEntity: { '@type': 'ItemList', itemListElement: ALTERNATIVES.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/alternatives/${a.slug}/`, name: a.h1 })) } },
      breadcrumbLd([['Alternatives', '/alternatives/']]),
    ] })}</script>`,
  }));
  return ALTERNATIVES.length;
}
