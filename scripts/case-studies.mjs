// Case studies ("Built at GRIT"): the homepage cards, /work/ and one page per project at /work/<slug>/.
// Data: src/case-studies.js. Called from build-pages.mjs, which passes in its page shell and helpers.
// Each page tells the build story (problem, build, money, timeline, result) and ends with "Build me one like this",
// so Built at GRIT sells our services while Tools sells the products.
import { mkdirSync, writeFileSync } from 'node:fs';
import { CASE_STUDIES, CASE_TYPES, CASE_UPDATED } from '../src/case-studies.js';

const cover = c => `/media/work/${c.slug}/cover.webp`;
const typeLabel = t => (CASE_TYPES.find(([k]) => k === t) || [t, t])[1].replace(/s$/, '');
const startKey = c => c.type === 'Website' ? 'web' : 'app';

// One card, the same size everywhere (homepage, /work/, "more case studies").
export function caseCard(c, { esc, h = 'h3', eager = false }) {
  return `
          <article class="mt-tile mt-plate mt-lift p-1.5 flex flex-col gap-2" data-type="${c.type}">
            <div class="mt-media"><img src="${cover(c)}" srcset="${cover(c).replace('.webp', '-800.webp')} 800w, ${cover(c)} 1600w" sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" width="1600" height="900" alt="${esc(c.name)} case study" loading="${eager ? 'eager' : 'lazy'}" decoding="async" /></div>
            <div class="px-2 pb-2 pt-1 flex flex-col gap-2 flex-1">
              <div class="flex items-center justify-between gap-2"><span class="font-mono text-[10px] uppercase tracking-wider text-industrialLime">${esc(typeLabel(c.type))}</span><span class="font-mono text-[10px] uppercase tracking-wider text-industrialSage truncate">${esc(c.facts[0][1])}</span></div>
              <${h} class="font-display font-bold text-[17px] leading-snug text-softWhite"><a href="/work/${c.slug}/" class="mt-tile__link">${esc(c.title)}</a></${h}>
              <p class="text-[13px] text-softWhite/70 flex-1 cs-clamp">${esc(c.summary)}</p>
              <div class="pt-2 mt-1 border-t border-softWhite/10 flex items-center justify-between gap-2 font-mono text-[10.5px]">
                <span class="text-industrialSage truncate">${esc(c.status)}</span>
                <span class="text-industrialLime shrink-0">Read the case study →</span>
              </div>
            </div>
          </article>`;
}

// Homepage "Built at GRIT" grid (between the @tiles:work markers in index.html).
export const caseTiles = ({ esc }) => CASE_STUDIES.map(c => caseCard(c, { esc })).join('');

const filters = () => `<div class="mt-seg" data-work-filters role="tablist" aria-label="Filter case studies">
          <button type="button" role="tab" aria-selected="true" data-work="all">All</button>${CASE_TYPES.filter(([k]) => CASE_STUDIES.some(c => c.type === k)).map(([k, label]) => `
          <button type="button" role="tab" aria-selected="false" data-work="${k}">${label}</button>`).join('')}
        </div>`;
export const caseFilters = filters;

export function buildCaseStudies({ page, esc, ico, SITE, breadcrumbLd }) {
  const write = (dir, html) => { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/index.html`, html); };
  const crumbs = trail => `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a>${trail.map(([n, href], i) => ` <span class="mx-2">/</span>
      ${i === trail.length - 1 ? `<span class="text-industrialLime">${esc(n)}</span>` : `<a href="${href}" class="hover:text-softWhite">${esc(n)}</a>`}`).join('')}
    </nav>`;
  const og = (title, desc, url, img, type = 'article') => [['og:type', type], ['og:title', title], ['og:description', desc], ['og:url', url], ['og:image', img]]
    .map(([k, v]) => `  <meta property="${k}" content="${esc(v)}" />`).join('\n') + '\n  <meta name="twitter:card" content="summary_large_image" />';
  const head = (path, ld, ogTags) => `  <link rel="canonical" href="${SITE}${path}" />\n${ogTags}\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld })}</script>`;
  const cta = c => `
    <section class="pt-14">
      <div class="mt-plate p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 ring-1 ring-industrialLime/30">
        <div class="space-y-2 max-w-2xl">
          <span class="mt-label text-industrialLime block">${esc(c ? c.service[0] : 'Websites, apps and AI')}</span>
          <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">${c ? 'Have an idea like this? We build it.' : 'Have a project in mind?'}</h2>
          <p class="text-softWhite/70">${c ? `Tell us your idea and we send a clear plan, timeline and price. ${esc(c.name)} went from idea to ${c.type === 'Website' ? 'live' : 'launch-ready'} with the same team.` : 'Tell us what you want to build. We reply within 24 hours with a plan and a price.'}</p>
        </div>
        <div class="flex flex-wrap gap-3 shrink-0">
          <a href="/?start=${c ? startKey(c) : 'app'}" class="mt-btn mt-btn--primary">Build me one like this →</a>
          ${c ? `<a href="${c.service[1]}" class="mt-btn">${esc(c.service[0])}</a>` : '<a href="/services/" class="mt-btn">Our services</a>'}
        </div>
      </div>
    </section>`;

  // --- /work/: every case study -------------------------------------------------
  const title = 'Case Studies: Apps and Websites Built at GRIT Technologies';
  const desc = 'How GRIT builds apps, app templates and websites: the problem, the stack, the timeline and the result, from Waqt and GRIT Invoice Keyboard to grittech.io.';
  write('work', page({ title, desc, route: 'work',
    body: `${crumbs([['Work', '/work/']])}
    <header class="pb-10 border-b border-softWhite/10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
      <div class="space-y-5 max-w-3xl">
        <span class="mt-label text-industrialLime block">Case studies</span>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Built at GRIT.</h1>
        <p class="text-lg sm:text-xl text-softWhite/75">Apps, app templates and websites we have built, and how: the problem, the stack, how long it took and what happened next.</p>
      </div>
      ${filters()}
    </header>
    <section class="py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" data-work-grid>${CASE_STUDIES.map((c, i) => caseCard(c, { esc, h: 'h2', eager: i < 3 })).join('')}
    </section>${cta(null)}`,
    head: head('/work/', [
      { '@type': 'CollectionPage', '@id': `${SITE}/work/#page`, name: 'Case studies: built at GRIT', description: desc, url: `${SITE}/work/`, isPartOf: { '@id': `${SITE}/#website` },
        mainEntity: { '@type': 'ItemList', itemListElement: CASE_STUDIES.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/work/${c.slug}/`, name: c.title })) } },
      breadcrumbLd([['Work', '/work/']]),
    ], og(title, desc, `${SITE}/work/`, SITE + cover(CASE_STUDIES[0]), 'website')),
    extra: '  <script type="module" src="/src/work.js"></script>' }));

  // --- /work/<slug>/: one case study ---------------------------------------------------
  for (const c of CASE_STUDIES) {
    const url = `${SITE}/work/${c.slug}/`;
    const shotsDir = c.screensDir || `/media/work/${c.slug}`;
    const phone = ([name, cap], i) => `
        <li><figure><div class="ln-phone"><img src="${shotsDir}/${name}.webp" srcset="${shotsDir}/${name}-400.webp 330w, ${shotsDir}/${name}.webp 660w" sizes="(min-width: 1024px) 220px, 46vw" width="660" height="1434" alt="${esc(`${c.name}: ${cap}`)}" loading="lazy" decoding="async" /></div><figcaption><span>${String(i + 1).padStart(2, '0')}</span>${esc(cap)}</figcaption></figure></li>`;
    const shots = c.screens ? `<ol class="ln-rail" aria-label="${esc(c.name)} screens">${c.screens.map(phone).join('')}
      </ol>` : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${c.gallery.map(([src, cap]) => `
        <figure class="mt-plate p-1.5 space-y-2"><img src="${src}" srcset="${src.replace('.webp', '-800.webp')} 800w, ${src} 1600w" sizes="(min-width: 640px) 50vw, 100vw" alt="${esc(cap)}" loading="lazy" decoding="async" class="w-full h-auto rounded-lg" /><figcaption class="font-mono text-[10.5px] uppercase tracking-wider text-industrialSage px-1.5 pb-1">${esc(cap)}</figcaption></figure>`).join('')}
      </div>`;
    const others = CASE_STUDIES.filter(x => x.slug !== c.slug).slice(0, 3);
    let n = 0; const num = () => String(++n).padStart(2, '0'); // section numbers, so a missing section leaves no gap
    const body = `${crumbs([['Work', '/work/'], [c.name, `/work/${c.slug}/`]])}

    <header class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-12 border-b border-softWhite/10">
      <div class="lg:col-span-6 space-y-5">
        <div class="flex flex-wrap items-center gap-2">
          <span class="mt-pill">${ico(c.type === 'Website' ? 'i-web' : 'i-app', 'ico text-industrialLime')}${esc(typeLabel(c.type))} case study</span>
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>${esc(c.status)}</span>
        </div>
        <h1 class="mt-h1 text-4xl sm:text-5xl text-softWhite">${esc(c.title)}</h1>
        <p class="text-lg text-softWhite/75">${esc(c.summary)}</p>
        <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage">Client: ${esc(c.client)}</p>
        <div class="flex flex-wrap gap-3">
          <a href="/?start=${startKey(c)}" class="mt-btn mt-btn--primary">Build me one like this →</a>
          ${c.links.slice(0, 1).map(([l, href]) => `<a href="${href}" class="mt-btn">${esc(l)}</a>`).join('')}
        </div>
      </div>
      <div class="lg:col-span-6">
        <div class="mt-media !aspect-[16/9]"><img src="${cover(c)}" srcset="${cover(c).replace('.webp', '-800.webp')} 800w, ${cover(c)} 1600w" sizes="(min-width: 1024px) 50vw, 100vw" width="1600" height="900" alt="${esc(c.name)}: ${esc(c.summary.split('.')[0])}" fetchpriority="high" decoding="async" /></div>
      </div>
      <dl class="ln-facts lg:col-span-12 !max-w-none">${c.facts.map(([k, v]) => `
        <div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}
      </dl>
    </header>

    <article class="cs-story">
    <section class="py-14 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-4 space-y-3">
        <span class="mt-label text-industrialLime block">${num()} · The challenge</span>
        <h2 class="mt-h2 text-3xl text-softWhite">The problem ${esc(c.name)} solves</h2>
      </div>
      <div class="lg:col-span-8 space-y-5">
        <p class="cs-hook">${esc(c.hook)}</p>
        ${c.challenge.map(t => `<p class="text-lg text-softWhite/75">${esc(t)}</p>`).join('\n        ')}
      </div>
    </section>

    <section class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">${num()} · Key decisions</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-3">The decisions that shaped ${esc(c.name)}</h2>
      <p class="text-softWhite/70 max-w-2xl mb-8">Every build is a set of trade-offs. These are the calls that mattered most, and why we made them.</p>
      <ol class="cs-decisions">${c.decisions.map(([h, p], i) => `
        <li><span class="cs-decisions__n">${String(i + 1).padStart(2, '0')}</span><div><h3 class="font-display font-bold text-lg text-softWhite">${esc(h)}</h3><p class="text-softWhite/75">${esc(p)}</p></div></li>`).join('')}
      </ol>
    </section>

    <section class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">${num()} · What we built</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">What's inside ${esc(c.name)}</h2>
      <ul class="grid grid-cols-1 md:grid-cols-2 gap-4">${c.build.map(([h, p]) => `
        <li class="mt-well p-5 flex gap-4"><span class="mt-key !w-9 !h-9 shrink-0 text-industrialLime">${ico('i-check')}</span><span class="space-y-1.5"><h3 class="font-display font-bold text-base text-softWhite">${esc(h)}</h3><p class="text-sm text-softWhite/70">${esc(p)}</p></span></li>`).join('')}
      </ul>
    </section>

    <section class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">${num()} · Screens</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">${esc(c.name)}, screen by screen</h2>
      ${shots}
    </section>

    <section class="py-14 border-b border-softWhite/10 grid grid-cols-1 ${c.timeline.length ? 'lg:grid-cols-2' : ''} gap-6">
      <div class="mt-plate p-7 space-y-3">
        <span class="mt-label text-industrialLime block">${num()} · How it makes money</span>
        <h2 class="font-display font-bold text-xl text-softWhite">The business model</h2>
        <p class="text-softWhite/80">${esc(c.money)}</p>
      </div>${c.timeline.length ? `
      <div class="mt-plate p-7 space-y-4">
        <span class="mt-label text-industrialLime block">${num()} · Timeline</span>
        <h2 class="font-display font-bold text-xl text-softWhite">From idea to ${esc(c.status.toLowerCase().startsWith('live') ? 'live' : 'launch')}</h2>
        <ol class="cs-time">${c.timeline.map(([d, t]) => `<li><b>${esc(d)}</b><span>${esc(t)}</span></li>`).join('')}</ol>
      </div>` : ''}
    </section>

    <section class="py-14 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div class="lg:col-span-4 space-y-3">
        <span class="mt-label text-industrialLime block">${num()} · The result</span>
        <h2 class="mt-h2 text-3xl text-softWhite">Where ${esc(c.name)} is now</h2>
      </div>
      <div class="lg:col-span-8 space-y-6">
        <p class="text-lg text-softWhite/80">${esc(c.result)}</p>
        <div class="mt-plate p-6 space-y-3">
          <h3 class="mt-label text-industrialLime">What we learned</h3>
          <ul class="space-y-2.5">${c.lessons.map(l => `<li class="text-softWhite/80 flex gap-3">${ico('i-check', 'ico text-industrialLime shrink-0 mt-1')}<span>${esc(l)}</span></li>`).join('')}</ul>
        </div>
        <div class="flex flex-wrap gap-3">${c.links.map(([l, href]) => `<a href="${href}" class="mt-btn">${esc(l)} →</a>`).join('')}</div>
      </div>
    </section>
    </article>

    <section id="faq" class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">Questions</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">${esc(c.name)} case study: common questions</h2>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">${c.faq.map(([q, a]) => `
        <div class="mt-well p-5 space-y-2"><h3 class="font-display font-bold text-base text-softWhite">${esc(q)}</h3><p class="text-sm text-softWhite/75">${esc(a)}</p></div>`).join('')}
      </div>
    </section>
${cta(c)}

    <section class="pt-14">
      <div class="flex items-end justify-between gap-4 mb-5"><h2 class="mt-label block">More case studies</h2><a href="/work/" class="font-mono text-[11px] uppercase tracking-wider text-industrialLime hover:text-softWhite">All case studies →</a></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${others.map(o => caseCard(o, { esc })).join('')}
      </div>
    </section>`;
    const ld = [
      { '@type': 'Article', '@id': `${url}#article`, headline: c.title, description: c.seoDesc, url, image: SITE + cover(c), inLanguage: 'en', articleSection: 'Case studies', datePublished: CASE_UPDATED, dateModified: CASE_UPDATED,
        mainEntityOfPage: url, wordCount: [c.summary, c.hook, ...c.challenge, ...c.decisions.flat(), ...c.build.flat(), c.money, c.result, ...c.lessons].join(' ').split(/\s+/).length,
        author: { '@type': 'Organization', name: 'GRIT Technologies', url: SITE + '/' }, publisher: { '@type': 'Organization', name: 'GRIT Technologies', url: SITE + '/' },
        about: { '@type': c.type === 'Website' ? 'WebSite' : 'SoftwareApplication', name: c.name, ...(c.type === 'Website' ? { url: SITE + '/' } : { applicationCategory: c.type === 'Template' ? 'DeveloperApplication' : 'MobileApplication', operatingSystem: 'iOS, Android' }) } },
      { '@type': 'FAQPage', mainEntity: c.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
      breadcrumbLd([['Work', '/work/'], [c.name, `/work/${c.slug}/`]]),
    ];
    write(`work/${c.slug}`, page({ title: c.seoTitle, desc: c.seoDesc, route: 'work', body,
      head: head(`/work/${c.slug}/`, ld, og(c.title, c.seoDesc, url, SITE + cover(c))) }));
  }
}
