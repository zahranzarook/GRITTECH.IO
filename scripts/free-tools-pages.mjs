// GRIT Free Tools: /free-tools/ (directory with search and filters), /free-tools/<category>/ and one page per tool,
// all from src/free-tools/registry.js. Every page is real static HTML with its own title, description, canonical URL,
// breadcrumb and structured data, so Google can index each tool on its own. A tool's code
// (src/free-tools/tools/<slug>.js) is loaded only on that tool's page.
// Called from build-pages.mjs, which passes in its shared page shell and helpers.
import { mkdirSync, writeFileSync } from 'node:fs';
import { FREE_TOOLS, CATEGORIES, FREE_TOOLS_TITLE, FREE_TOOLS_DESC, toolHref, catHref } from '../src/free-tools/registry.js';
import { STUDIO_PRICE } from '../src/grit-studio.js';

export function buildFreeToolsPages({ page, esc, ico, SITE, breadcrumbLd }) {
  const write = (dir, html) => { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/index.html`, html); };
  const ld = graph => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
  const head = (path, graph) => `  <link rel="canonical" href="${SITE}${path}" />\n  ${ld(graph)}`;
  const catOf = key => CATEGORIES.find(c => c.key === key);
  const crumb = trail => `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      ${trail.map(([name, href], i) => i === trail.length - 1
        ? `<span class="text-industrialLime">${esc(name)}</span>`
        : `<a href="${href}" class="hover:text-softWhite">${esc(name)}</a> <span class="mx-2">/</span>`).join('\n      ')}
    </nav>`;
  const privacy = `
    <div class="mt-row !py-3 gap-3">
      <span class="mt-key !w-9 shrink-0 text-industrialLime">${ico('i-lock')}</span>
      <p class="text-sm text-softWhite/75"><b class="font-semibold text-softWhite">Private by design.</b> Runs in your browser. Your files and text are not uploaded to GRIT or anyone else.</p>
    </div>`;
  const card = t => `
        <article class="mt-tile mt-plate mt-lift p-5 flex flex-col gap-3" data-ft-card data-cat="${t.cat}" data-q="${esc(`${t.name} ${t.short} ${catOf(t.cat).name} ${t.title}`.toLowerCase())}">
          <div class="flex items-center gap-3">
            <span class="mt-key !w-10 shrink-0 text-industrialLime">${ico(t.icon)}</span>
            <h3 class="font-display font-bold text-[17px] leading-snug text-softWhite"><a href="${toolHref(t.slug)}" class="mt-tile__link">${esc(t.name)}</a></h3>
            <span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span>
          </div>
          <p class="text-sm text-softWhite/70 flex-1">${esc(t.short)}</p>
          <div class="flex flex-wrap gap-2"><span class="mt-tag">${esc(catOf(t.cat).name)}</span><span class="mt-tag mt-tag--accent">Free</span></div>
        </article>`;
  const listLd = (path, name, tools) => ({ '@type': 'CollectionPage', '@id': `${SITE}${path}#page`, name, url: SITE + path, isPartOf: { '@id': `${SITE}/#website` },
    mainEntity: { '@type': 'ItemList', itemListElement: tools.map((t, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + toolHref(t.slug), name: t.name })) } });

  // --- /free-tools/ ---------------------------------------------------------
  const directory = `${crumb([['Free tools', '/free-tools/']])}
    <header class="pb-10 border-b border-softWhite/10 space-y-5 max-w-3xl">
      <span class="mt-label text-industrialLime block">Free online tools</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Free tools that run in your browser.</h1>
      <p class="text-lg sm:text-xl text-softWhite/75">PDF tools, image tools, calculators and generators. No sign-up, no watermark, no limits, and your files never leave your device.</p>
    </header>

    <section class="py-8 space-y-4" aria-label="Find a tool">
      <label class="block max-w-xl"><span class="sr-only">Search tools</span>
        <input id="ft-search" type="search" class="mt-input" placeholder="Search tools, e.g. merge PDF, QR code, resize" autocomplete="off" />
      </label>
      <div class="mt-seg" role="tablist" aria-label="Filter by category">
        <button type="button" role="tab" data-ft-filter="" aria-selected="true">All</button>
        ${CATEGORIES.map(c => `<button type="button" role="tab" data-ft-filter="${c.key}" aria-selected="false">${esc(c.name)}</button>`).join('\n        ')}
      </div>
      <p id="ft-empty" class="hidden text-softWhite/70">No tool matches that search yet. <a href="/#contact" class="text-industrialLime hover:underline">Tell us what you need →</a></p>
    </section>

    ${FREE_TOOLS.filter(t => t.featured).map(t => `
    <section class="pb-12" data-ft-section="${t.cat}">
      <a href="${toolHref(t.slug)}" class="mt-plate mt-lift p-6 sm:p-8 flex flex-col md:flex-row md:items-center gap-6 group" data-ft-card data-cat="${t.cat}" data-q="${esc(`${t.name} ${t.short} ${t.desc} convert converter`.toLowerCase())}">
        <span class="mt-key mt-key--lg shrink-0 text-industrialLime">${ico(t.icon)}</span>
        <span class="space-y-1.5 flex-1">
          <span class="mt-label text-industrialLime block">Featured</span>
          <span class="block font-display font-bold text-2xl sm:text-3xl text-softWhite">${esc(t.name)}: drop a file on a format.</span>
          <span class="block text-softWhite/70">${esc(t.lead)}</span>
        </span>
        <span class="mt-btn mt-btn--primary shrink-0">Open ${esc(t.name)} →</span>
      </a>
    </section>`).join('')}
    ${CATEGORIES.map(c => `
    <section class="pb-12" data-ft-section="${c.key}">
      <div class="flex items-end justify-between gap-4 mb-4">
        <div class="space-y-1">
          <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite"><a href="${catHref(c.key)}" class="hover:text-industrialLime">${esc(c.name)}</a></h2>
          <p class="text-sm text-softWhite/65">${esc(c.line)}</p>
        </div>
        <a href="${catHref(c.key)}" class="mt-label hover:text-softWhite shrink-0">All ${esc(c.name.toLowerCase())} →</a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${FREE_TOOLS.filter(t => t.cat === c.key).map(card).join('')}
      </div>
    </section>`).join('')}

    <section class="pt-4 grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="mt-plate p-8 space-y-3">
        <span class="mt-label text-industrialLime block">Why free?</span>
        <h2 class="font-display font-bold text-2xl text-softWhite">Useful tools shouldn't need an account.</h2>
        <p class="text-softWhite/75">These tools do one job well and run on your own device, so there is nothing to sign up for and nothing to upload. When you need more power, our desktop apps are a one-time purchase.</p>
      </div>
      <div class="mt-plate p-8 space-y-3">
        <span class="mt-label text-industrialLime block">Grit Studio</span>
        <h2 class="font-display font-bold text-2xl text-softWhite">Need the full desktop app?</h2>
        <p class="text-softWhite/75">44 pro apps for photo, PDF, video, 3D and office work. From $${STUDIO_PRICE}, pay once and keep it. No subscription.</p>
        <a href="/products/grit-studio/" class="mt-btn self-start">Explore Grit Studio →</a>
      </div>
    </section>`;
  write('free-tools', page({
    title: FREE_TOOLS_TITLE, desc: FREE_TOOLS_DESC, route: 'tools', body: directory,
    extra: '  <script type="module" src="/src/free-tools/directory.js"></script>',
    head: head('/free-tools/', [listLd('/free-tools/', 'GRIT free online tools', FREE_TOOLS), breadcrumbLd([['Free tools', '/free-tools/']])]),
  }));

  // --- /free-tools/<category>/ ----------------------------------------------
  for (const c of CATEGORIES) {
    const tools = FREE_TOOLS.filter(t => t.cat === c.key);
    const body = `${crumb([['Free tools', '/free-tools/'], [c.name, catHref(c.key)]])}
    <header class="pb-10 border-b border-softWhite/10 space-y-5 max-w-3xl">
      <span class="mt-label text-industrialLime block">Free online tools</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Free ${esc(c.name.toLowerCase())}</h1>
      <p class="text-lg sm:text-xl text-softWhite/75">${esc(c.line)} Everything runs in your browser, with no sign-up and no uploads.</p>
    </header>
    <section class="py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${tools.map(card).join('')}
    </section>
    ${privacy}
    <section class="pt-12 space-y-4">
      <h2 class="mt-h2 text-2xl text-softWhite">More free tools</h2>
      <div class="flex flex-wrap gap-2">
        ${CATEGORIES.filter(x => x.key !== c.key).map(x => `<a href="${catHref(x.key)}" class="mt-tag hover:text-softWhite">${esc(x.name)}</a>`).join('\n        ')}
        <a href="/free-tools/" class="mt-tag mt-tag--accent">All free tools</a>
      </div>
    </section>`;
    write(`free-tools/${c.key}`, page({
      title: c.title, desc: c.desc, route: 'tools', body,
      head: head(catHref(c.key), [listLd(catHref(c.key), c.name, tools), breadcrumbLd([['Free tools', '/free-tools/'], [c.name, catHref(c.key)]])]),
    }));
  }

  // --- /free-tools/<tool>/ --------------------------------------------------
  for (const t of FREE_TOOLS) {
    const c = catOf(t.cat);
    const path = toolHref(t.slug);
    const related = t.related.map(s => FREE_TOOLS.find(x => x.slug === s)).filter(Boolean);
    const body = `${crumb([['Free tools', '/free-tools/'], [c.name, catHref(c.key)], [t.name, path]])}
    <header class="pb-8 space-y-4 max-w-3xl">
      <div class="flex flex-wrap gap-2"><span class="mt-pill mt-pill--accent !py-1 !px-3 !text-[10px]">Free</span><span class="mt-pill !py-1 !px-3 !text-[10px]">Runs in your browser</span><span class="mt-pill !py-1 !px-3 !text-[10px]">No sign-up</span></div>
      <h1 class="mt-h1 text-4xl sm:text-5xl text-softWhite">${esc(t.h1)}</h1>
      <p class="text-lg text-softWhite/75">${esc(t.lead)}</p>
    </header>

    <section id="ft-root" class="mt-plate p-4 sm:p-6 min-h-[260px]" data-tool="${t.slug}" aria-label="${esc(t.name)}">
      <p class="text-softWhite/60 text-sm" data-ft-loading>Loading the tool…</p>
      <noscript><p class="text-softWhite/75">This tool runs in your browser and needs JavaScript. Please turn JavaScript on and reload the page.</p></noscript>
    </section>
    <div class="mt-4">${privacy}</div>

    <section class="pt-14 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-5 space-y-5">
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">How to use ${esc(t.name)}</h2>
        <ol class="space-y-3">
          ${t.steps.map((s, i) => `<li class="mt-row"><span class="mt-key !w-10 shrink-0 font-mono text-xs font-bold text-industrialLime">0${i + 1}</span><p class="text-sm text-softWhite/80">${esc(s)}</p></li>`).join('\n          ')}
        </ol>
      </div>
      <div class="lg:col-span-7 space-y-3">
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">Questions</h2>
        ${t.faq.map(([q, a], i) => `<details class="mt-faq mt-well p-5"${i === 0 ? ' open' : ''}><summary><h3 class="font-display font-bold text-softWhite text-base">${esc(q)}</h3></summary><p class="text-sm sm:text-base text-softWhite/75 leading-relaxed pt-3">${esc(a)}</p></details>`).join('\n        ')}
      </div>
    </section>
    ${t.upgrade ? `
    <section class="pt-14">
      <div class="mt-plate p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div class="space-y-1.5">
          <span class="mt-label text-industrialLime block">Need more?</span>
          <h2 class="font-display font-bold text-xl sm:text-2xl text-softWhite">Do it all on your desktop with ${esc(t.upgrade.name)}.</h2>
          <p class="text-sm text-softWhite/70">Part of Grit Studio. $${STUDIO_PRICE} once, yours to keep. No subscription.</p>
        </div>
        <a href="${t.upgrade.href}" class="mt-btn shrink-0">See ${esc(t.upgrade.name)} →</a>
      </div>
    </section>` : ''}
    <section class="pt-14 space-y-4">
      <h2 class="mt-h2 text-2xl text-softWhite">Related free tools</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        ${related.map(r => `<a href="${toolHref(r.slug)}" class="mt-row mt-lift"><span class="mt-key !w-10 shrink-0 text-industrialLime">${ico(r.icon)}</span><span class="font-display font-bold text-softWhite">${esc(r.name)}</span><span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span></a>`).join('\n        ')}
      </div>
      <a href="/free-tools/" class="inline-flex items-center gap-2 pt-2 font-mono text-[11px] uppercase tracking-wider text-industrialSage hover:text-industrialLime">All free tools <span aria-hidden="true">→</span></a>
    </section>`;
    write(`free-tools/${t.slug}`, page({
      title: t.title, desc: t.desc, route: 'tools', body,
      extra: `  <script type="module" src="/src/free-tools/tools/${t.slug}.js"></script>`,
      head: head(path, [
        { '@type': 'WebApplication', '@id': `${SITE}${path}#app`, name: `${t.name} by GRIT`, url: SITE + path, description: t.desc,
          applicationCategory: t.cat === 'calculators' ? 'FinanceApplication' : t.cat === 'developer' ? 'DeveloperApplication' : 'UtilitiesApplication',
          operatingSystem: 'Any', browserRequirements: 'Requires JavaScript and a modern web browser.', isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': `${SITE}/#organization` } },
        { '@type': 'FAQPage', '@id': `${SITE}${path}#faq`, mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
        breadcrumbLd([['Free tools', '/free-tools/'], [c.name, catHref(c.key)], [t.name, path]]),
      ]),
    }));
  }
  return FREE_TOOLS.length;
}
