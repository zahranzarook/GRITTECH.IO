// GRIT Free Tools: /free-tools/ (directory with search and filters), /free-tools/<category>/ and one page per tool,
// all from src/free-tools/registry.js. Every page is real static HTML with its own title, description, canonical URL,
// breadcrumb and structured data, so Google can index each tool on its own. A tool's code
// (src/free-tools/tools/<slug>.js) is loaded only on that tool's page.
// Called from build-pages.mjs, which passes in its shared page shell and helpers.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { FREE_TOOLS, CATEGORIES, FREE_TOOLS_TITLE, FREE_TOOLS_DESC, NEXT_STEPS, CATEGORY_NEXT, toolHref, catHref, STUDIO_SHOWCASE, CATEGORY_APPS, creditsFor } from '../src/free-tools/registry.js';
import { STUDIO_APPS, STUDIO_ICON } from '../src/grit-studio.js';

// Longer guides per tool (about, uses, tips, a worked example, a screenshot of the tool): src/free-tools/guides.json.
const GUIDES = JSON.parse(readFileSync(new URL('../src/free-tools/guides.json', import.meta.url), 'utf8'));

export function buildFreeToolsPages({ page, esc, ico, SITE, breadcrumbLd }) {
  rmSync('free-tools', { recursive: true, force: true }); // start clean, so a removed tool leaves no stale page behind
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
  // The promise, shown on the directory, category and tool pages.
  const PROMISE = [
    ['i-check', '100% free', 'Every feature, every time. Nothing locked.'],
    ['i-user', 'No sign-up', 'No account, no email, no login. Just open and use.'],
    ['i-grid', 'No limits', 'No daily caps, no file counts, no watermarks.'],
    ['i-lock', 'Nothing uploaded', 'Runs in your browser. Your files stay on your device.'],
  ];
  const promise = (compact = false) => compact ? `
      <ul class="flex flex-wrap gap-2" aria-label="Free to use">
        ${PROMISE.map(([i, t]) => `<li class="mt-pill !py-1 !px-3 !text-[10px]">${ico(i, 'ico text-industrialLime')}${esc(t)}</li>`).join('\n        ')}
      </ul>` : `
    <ul class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Free to use">
      ${PROMISE.map(([i, t, d]) => `<li class="mt-row !items-start gap-3"><span class="mt-key !w-10 shrink-0 text-industrialLime">${ico(i)}</span><span><b class="block font-display font-bold text-softWhite">${esc(t)}</b><span class="text-sm text-softWhite/65">${esc(d)}</span></span></li>`).join('\n      ')}
    </ul>`;
  const nextStrip = key => {
    const n = NEXT_STEPS[key];
    return `
    <aside class="mt-row mt-lift !py-3.5 mt-14 flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4" aria-label="More from GRIT">
      <span class="mt-key !w-10 shrink-0 text-industrialLime">${ico(n.icon)}</span>
      <p class="text-sm text-softWhite/75 flex-1"><span class="mt-label text-industrialLime mr-2">${esc(n.label)}</span>${esc(n.text)}</p>
      <a href="${n.href}" class="mt-btn mt-btn--sm shrink-0">${esc(n.cta)} →</a>
    </aside>`;
  };
  // Grit Studio promotion (no prices).
  const APP = gid => STUDIO_APPS.find(a => a.gid === gid);
  const STUDIO_COUNT = STUDIO_APPS.length;
  const icon256 = gid => STUDIO_ICON(gid).replace(/\.webp$/, '-256.webp');
  const TM = 'Product names are trademarks of their owners and are used only to describe what each Grit app is an alternative to. GRIT is not affiliated with them.';
  const appTile = gid => { const a = APP(gid); return `
        <a href="/products/grit-studio/${a.gid}/" class="mt-plate mt-lift p-4 flex items-center gap-4">
          <img src="${icon256(a.gid)}" alt="${esc(a.name)} icon" width="56" height="56" class="w-14 h-14 shrink-0 rounded-xl" loading="lazy" decoding="async" />
          <span class="min-w-0"><b class="block font-display text-softWhite">${esc(a.name)}</b><span class="block text-sm text-softWhite/65">${esc(a.what)}</span><span class="block font-mono text-[10.5px] text-industrialSage mt-0.5">Alternative to ${esc(a.alt)}</span></span>
        </a>`; };
  const studioBlock = (gids, heading, text) => `
    <section class="pt-14 space-y-5" aria-label="Grit Studio desktop apps">
      <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div class="space-y-2 max-w-2xl">
          <span class="mt-label text-industrialLime block">Grit Studio · ${STUDIO_COUNT} desktop apps</span>
          <h2 class="mt-h2 text-2xl sm:text-4xl text-softWhite">${heading}</h2>
          <p class="text-softWhite/70">${text}</p>
        </div>
        <a href="/products/grit-studio/" class="mt-btn shrink-0">Explore all ${STUDIO_COUNT} apps →</a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 ${gids.length > 3 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-3">${gids.map(appTile).join('')}
      </div>
      <p class="text-[11px] text-softWhite/40">${TM}</p>
    </section>`;
  // A small, static tangerine for the converter cards (the live one is in src/free-tools/tangerine.js).
  const miniWheel = labels => {
    const N = labels.length, STEP = (Math.PI * 2) / N, START = -Math.PI / 2 - STEP / 2, R = 92, r = 34;
    const pt = (rad, a) => `${(rad * Math.cos(a)).toFixed(1)} ${(rad * Math.sin(a)).toFixed(1)}`;
    return `<svg viewBox="-100 -100 200 200" class="ft-mini" aria-hidden="true"><circle r="96" class="ft-peel" />${labels.map((l, i) => {
      const a0 = START + i * STEP, a1 = a0 + STEP, am = a0 + STEP / 2;
      return `<path class="ft-mini__seg" d="M ${pt(r, a0)} L ${pt(R, a0)} A ${R} ${R} 0 0 1 ${pt(R, a1)} L ${pt(r, a1)} A ${r} ${r} 0 0 0 ${pt(r, a0)} Z" /><text class="ft-mini__label" x="${(64 * Math.cos(am)).toFixed(1)}" y="${(64 * Math.sin(am)).toFixed(1)}">${esc(l)}</text>`;
    }).join('')}<circle r="${r - 5}" class="ft-mini__core" /></svg>`;
  };
  const tangerineCard = t => `
        <article class="mt-tile mt-plate mt-lift p-5 flex flex-col gap-4 items-center text-center" data-ft-card data-cat="${t.cat}" data-q="${esc(`${t.name} ${t.short} ${t.wheel.join(' ')} convert converter ${t.title}`.toLowerCase())}">
          ${miniWheel(t.wheel)}
          <div class="space-y-1">
            <h3 class="font-display font-bold text-lg text-softWhite"><a href="${toolHref(t.slug)}" class="mt-tile__link">${esc(t.name)}</a></h3>
            <p class="text-sm text-softWhite/65">${esc(t.short)}</p>
          </div>
          <span class="mt-btn mt-btn--sm mt-auto">Open converter →</span>
        </article>`;
  const cardsFor = list => list.map(t => (t.wheel ? tangerineCard(t) : card(t))).join('');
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
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Free tools.<br class="hidden sm:block" /> No catch.</h1>
      <p class="text-lg sm:text-xl text-softWhite/75">Convert files, fix PDFs, resize images and run the numbers. Every tool is completely free, with no account, no limits and no watermark. They run right in your browser, so your files never leave your device.</p>
    </header>
    <div class="pt-8">${promise()}</div>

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

    ${CATEGORIES.map(c => `
    <section class="pb-12" data-ft-section="${c.key}">
      <div class="flex items-end justify-between gap-4 mb-4">
        <div class="space-y-1">
          <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite"><a href="${catHref(c.key)}" class="hover:text-industrialLime">${esc(c.name)}</a></h2>
          <p class="text-sm text-softWhite/65">${esc(c.line)}</p>
        </div>
        <a href="${catHref(c.key)}" class="mt-label hover:text-softWhite shrink-0">All ${esc(c.name.toLowerCase())} →</a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 ${c.key === 'converters' ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4">${cardsFor(FREE_TOOLS.filter(t => t.cat === c.key))}
      </div>
    </section>`).join('')}

    ${studioBlock(STUDIO_SHOWCASE, 'When you need the full power, go desktop.', `Pro apps for photo, design, PDF, video, 3D and office work, made by GRIT. Pay once, keep them forever, no subscription. Work offline on big files, right on your own computer.`)}

    <section class="pt-14 grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="mt-plate p-8 space-y-3">
        <span class="mt-label text-industrialLime block">Why free?</span>
        <h2 class="font-display font-bold text-2xl text-softWhite">Useful tools shouldn't come with strings.</h2>
        <p class="text-softWhite/75">No trial that runs out, no "sign up to download", no watermark on your work. The tools run on your own device, so they cost us almost nothing to offer, and you never have to hand over your files. Bookmark the page and come back whenever you need it.</p>
      </div>
      <div class="mt-plate p-8 space-y-3">
        <span class="mt-label text-industrialLime block">Built by GRIT</span>
        <h2 class="font-display font-bold text-2xl text-softWhite">Need something built for your business?</h2>
        <p class="text-softWhite/75">The team behind these tools builds websites, apps and AI automation for businesses. Tell us what you need and get a clear plan in writing.</p>
        <a href="/?start=web" class="mt-btn self-start">Start a project →</a>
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
    <div class="pt-8">${promise()}</div>
    <section class="py-10 grid grid-cols-1 sm:grid-cols-2 ${c.key === 'converters' ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4">${cardsFor(tools)}
    </section>
    <section class="pt-12 space-y-4">
      <h2 class="mt-h2 text-2xl text-softWhite">More free tools</h2>
      <div class="flex flex-wrap gap-2">
        ${CATEGORIES.filter(x => x.key !== c.key).map(x => `<a href="${catHref(x.key)}" class="mt-tag hover:text-softWhite">${esc(x.name)}</a>`).join('\n        ')}
        <a href="/free-tools/" class="mt-tag mt-tag--accent">All free tools</a>
      </div>
    </section>${studioBlock(CATEGORY_APPS[c.key], `Go further with the desktop apps.`, `When the free tools aren't enough: pro Grit Studio apps you buy once and keep. No subscription.`)}${nextStrip(CATEGORY_NEXT[c.key])}`;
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
      ${promise(true)}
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
    ${(g => g ? `
    <section class="pt-14 grid grid-cols-1 lg:grid-cols-12 gap-8" aria-labelledby="ft-about">
      <div class="lg:col-span-7 space-y-4">
        <h2 id="ft-about" class="mt-h2 text-2xl sm:text-3xl text-softWhite">About the ${esc(t.name)}</h2>
        ${g.about.map(x => `<p class="text-softWhite/80 leading-relaxed">${esc(x)}</p>`).join('\n        ')}
        <figure class="mt-plate p-1.5 !mt-6">
          <img src="/media/free-tools/${t.slug}.webp" alt="${esc(g.alt)}" width="${g.shot[0]}" height="${g.shot[1]}" class="w-full h-auto rounded-xl" loading="lazy" decoding="async" />
          <figcaption class="px-2 pt-2 pb-1 font-mono text-[10.5px] uppercase tracking-wider text-industrialSage">The ${esc(t.name)} in your browser</figcaption>
        </figure>
      </div>
      <div class="lg:col-span-5 space-y-6">
        <div class="space-y-3">
          <h3 class="font-display font-bold text-lg text-softWhite">When to use it</h3>
          <ul class="space-y-2">${g.uses.map(x => `<li class="flex gap-2 text-sm text-softWhite/80">${ico('i-check', 'ico text-industrialLime shrink-0 mt-0.5')}<span>${esc(x)}</span></li>`).join('')}</ul>
        </div>
        <div class="space-y-3">
          <h3 class="font-display font-bold text-lg text-softWhite">Tips</h3>
          <ul class="space-y-2">${g.tips.map(x => `<li class="mt-row !items-start text-sm text-softWhite/80">${esc(x)}</li>`).join('')}</ul>
        </div>
        <div class="mt-well p-5 space-y-2">
          <span class="mt-label text-industrialLime block">Example</span>
          <h3 class="font-display font-bold text-base text-softWhite">${esc(g.example.title)}</h3>
          <p class="text-sm text-softWhite/80 leading-relaxed">${esc(g.example.text)}</p>
        </div>
      </div>
    </section>` : '')(GUIDES[t.slug])}
    ${t.upgrade ? (a => `
    <section class="pt-14">
      <div class="mt-plate p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div class="md:col-span-7 flex gap-5">
          <img src="${icon256(a.gid)}" alt="${esc(a.name)} icon" width="80" height="80" class="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-2xl" loading="lazy" decoding="async" />
          <div class="space-y-2">
            <span class="mt-label text-industrialLime block">Want more? Go desktop</span>
            <h2 class="font-display font-bold text-xl sm:text-2xl text-softWhite">${esc(a.name)}: ${esc(a.what.toLowerCase())}</h2>
            <p class="text-sm text-softWhite/70">${esc(a.pitch)}</p>
            <p class="font-mono text-[10.5px] text-industrialSage">Alternative to ${esc(a.alt)} · Pay once, keep it forever · No subscription</p>
          </div>
        </div>
        <div class="md:col-span-5 space-y-4">
          <ul class="space-y-1.5 text-sm text-softWhite/80">
            ${a.features.map(f => `<li class="flex items-center gap-2">${ico('i-check', 'ico text-industrialLime shrink-0')}${esc(f)}</li>`).join('')}
          </ul>
          <div class="flex flex-wrap gap-2">
            <a href="${t.upgrade.href}" class="mt-btn mt-btn--primary mt-btn--sm">See ${esc(a.name)} →</a>
            <a href="/products/grit-studio/" class="mt-btn mt-btn--sm">All ${STUDIO_COUNT} apps</a>
          </div>
        </div>
      </div>
      <p class="text-[11px] text-softWhite/40 mt-2">${TM}</p>
    </section>`)(APP(t.upgrade.href.split('/').filter(Boolean).pop())) : ''}
    <section class="pt-14 space-y-4">
      <h2 class="mt-h2 text-2xl text-softWhite">Related free tools</h2>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        ${related.map(r => `<a href="${toolHref(r.slug)}" class="mt-row mt-lift"><span class="mt-key !w-10 shrink-0 text-industrialLime">${ico(r.icon)}</span><span class="font-display font-bold text-softWhite">${esc(r.name)}</span><span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span></a>`).join('\n        ')}
      </div>
      <a href="/free-tools/" class="inline-flex items-center gap-2 pt-2 font-mono text-[11px] uppercase tracking-wider text-industrialSage hover:text-industrialLime">All free tools <span aria-hidden="true">→</span></a>
    </section>${nextStrip(t.next || CATEGORY_NEXT[t.cat])}${creditsFor(t.slug).length ? `
    <p class="pt-8 text-[11px] text-softWhite/45">Built with open-source software: ${creditsFor(t.slug).map(([n, l, u]) => `<a href="${u}" rel="noopener" class="underline hover:text-softWhite">${esc(n)}</a> (${esc(l)})`).join(', ')}.${t.slug === 'audio-converter' || t.slug === 'video-converter' ? ' FFmpeg is a trademark of Fabrice Bellard; the source code of the build used here is available at the link above.' : ''}</p>` : ''}`;
    write(`free-tools/${t.slug}`, page({
      title: t.title, desc: t.desc, route: 'tools', body,
      extra: `  <script type="module" src="/src/free-tools/tools/${t.slug}.js"></script>`,
      head: head(path, [
        { '@type': 'WebApplication', '@id': `${SITE}${path}#app`, name: `${t.name} by GRIT`, url: SITE + path, description: t.desc,
          applicationCategory: t.cat === 'calculators' ? 'FinanceApplication' : t.cat === 'developer' ? 'DeveloperApplication' : 'UtilitiesApplication',
          operatingSystem: 'Any', browserRequirements: 'Requires JavaScript and a modern web browser.', isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: SITE + path }, publisher: { '@id': `${SITE}/#organization` } },
        { '@type': 'FAQPage', '@id': `${SITE}${path}#faq`, mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
        breadcrumbLd([['Free tools', '/free-tools/'], [c.name, catHref(c.key)], [t.name, path]]),
      ]),
    }));
  }
  return FREE_TOOLS.length;
}
