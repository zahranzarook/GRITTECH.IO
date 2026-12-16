// Real, indexable pages for the homepage's Services, Work and About sections: /services/, /work/, /about/.
// The homepage keeps its own sections; these pages give Google (and AI answer engines) a URL for each topic.
// Called from build-pages.mjs, which passes in its shared page shell and helpers.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pic, SERVICE_PIC } from './pic.mjs';
import { founderSection, founderLd, svg } from './founder-section.mjs';

export function buildSectionPages({ home, page, esc, ico, SITE, SERVICES, breadcrumbLd }) {
  const crumb = name => `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      <span class="text-industrialLime">${esc(name)}</span>
    </nav>`;
  const head = (path, ld) => `  <link rel="canonical" href="${SITE}${path}" />\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': ld })}</script>`;
  const write = (dir, html) => { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/index.html`, html); };
  const cta = `
    <section class="pt-14">
      <div class="mt-plate p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div class="space-y-2">
          <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">Have a project in mind?</h2>
          <p class="text-softWhite/75">Tell us your idea in a two-minute form. You get scope, timeline and price in writing.</p>
        </div>
        <div class="flex flex-col sm:flex-row gap-3 shrink-0">
          <a href="/?start=web" class="mt-btn mt-btn--primary">Get a Free Quote →</a>
          <a href="mailto:hello@grittech.io" class="mt-btn">hello@grittech.io</a>
        </div>
      </div>
    </section>`;

  // --- /services/ -----------------------------------------------------------
  const services = `${crumb('Services')}
    <header class="pb-12 border-b border-softWhite/10 space-y-5 max-w-3xl">
      <span class="mt-label text-industrialLime block">For businesses</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Websites, apps, AI automation and AI ads for growing businesses.</h1>
      <p class="text-lg sm:text-xl text-softWhite/75">GRIT Technologies designs and builds websites, mobile apps, AI agents and AI-made ads for businesses worldwide. Every project starts with a clear written quote, and nothing goes live until you have reviewed it.</p>
    </header>

    <section class="py-14 grid grid-cols-1 md:grid-cols-2 gap-5">
      ${SERVICES.map((s, i) => `
      <article class="mt-plate p-7 space-y-4 flex flex-col">
        ${SERVICE_PIC[s.slug] ? pic(SERVICE_PIC[s.slug][0], SERVICE_PIC[s.slug][1], { w: 1376, h: 768, eager: i === 0, cls: 'w-full aspect-video object-cover rounded-xl' }) : ''}
        <div class="flex items-center gap-3">
          <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico(s.icon)}</span>
          <h2 class="font-display font-bold text-2xl text-softWhite"><a href="/services/${s.slug}/" class="hover:text-industrialLime">${esc(s.name)}</a></h2>
        </div>
        <p class="text-softWhite/80">${esc(s.tagline)}</p>
        <ul class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-softWhite/75 flex-1">
          ${s.build.map(([, name]) => `<li class="flex items-center gap-2">${ico('i-check', 'ico text-industrialLime')}${esc(name)}</li>`).join('')}
        </ul>
        <p class="text-sm text-softWhite/60"><strong class="text-softWhite/80">Ideal for:</strong> ${esc(s.idealFor)}</p>
        <a href="/services/${s.slug}/" class="mt-btn self-start">${esc(s.name)} in detail →</a>
      </article>`).join('')}
    </section>

    <section class="py-14 border-t border-softWhite/10 space-y-6">
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">How it works</h2>
      <ol class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <li class="mt-row"><span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">01</span><div><h3 class="font-display font-bold text-base text-softWhite">Tell us your idea</h3><p class="text-sm text-softWhite/70">A short form. Two minutes.</p></div></li>
        <li class="mt-row"><span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">02</span><div><h3 class="font-display font-bold text-base text-softWhite">Get a clear quote</h3><p class="text-sm text-softWhite/70">Scope, timeline and price in writing.</p></div></li>
        <li class="mt-row"><span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">03</span><div><h3 class="font-display font-bold text-base text-softWhite">We build &amp; launch</h3><p class="text-sm text-softWhite/70">You review it before it goes live.</p></div></li>
      </ol>
      <p class="text-softWhite/70">In Dubai, Abu Dhabi or elsewhere in the Emirates? <a href="/uae/" class="text-industrialLime hover:text-softWhite">See prices in AED and what we set up for UAE businesses →</a></p>
    </section>${cta}`;
  write('services', page({
    title: 'Services: Websites, Apps, AI Automation & AI Ads — GRIT Technologies',
    desc: 'GRIT Technologies builds websites, iOS and Android apps, AI agents and automation, and AI-made ads for growing businesses worldwide. Clear written quotes.',
    route: 'services', body: services,
    head: head('/services/', [
      { '@type': 'CollectionPage', '@id': `${SITE}/services/#page`, name: 'GRIT Technologies services', url: `${SITE}/services/`, isPartOf: { '@id': `${SITE}/#website` },
        mainEntity: { '@type': 'ItemList', itemListElement: SERVICES.map((s, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/services/${s.slug}/`, name: s.name })) } },
      breadcrumbLd([['Services', '/services/']]),
    ]),
  }));

  // --- /work/ ---------------------------------------------------------------
  // The homepage keeps its work list in its page script; read it from there so both stay in step.
  const m = home.match(/const work = (\[[\s\S]*?\n {4}\]);/);
  if (!m) throw new Error('section-pages: could not find the work list in index.html');
  const work = new Function(`return ${m[1]}`)();
  const workBody = `${crumb('Work')}
    <header class="pb-12 border-b border-softWhite/10 space-y-5 max-w-3xl">
      <span class="mt-label text-industrialLime block">Recent work</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Built at GRIT.</h1>
      <p class="text-lg sm:text-xl text-softWhite/75">Websites, apps, AI tools and AI ad campaigns we have built for clients and for ourselves.</p>
    </header>
    <section class="py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      ${work.map(w => {
        const href = w.link || `/?start=${w.start}`;
        return `
      <article class="mt-tile mt-plate mt-lift p-1.5 flex flex-col gap-2">
        ${w.media ? `<div class="mt-media"><img src="${w.media}" alt="${esc(w.title)}" loading="lazy" decoding="async" /></div>`
                  : `<div class="mt-media" data-media="">${ico(w.icon, 'ico')}<span class="mt-media__label">Preview soon</span></div>`}
        <div class="px-1.5 pb-1.5 flex flex-col gap-1.5 flex-1">
          <span class="font-mono text-[10px] uppercase tracking-wider text-industrialLime">${esc(w.type)}</span>
          <h2 class="font-display font-bold text-[17px] leading-snug text-softWhite"><a href="${href}" class="mt-tile__link">${esc(w.title)}</a></h2>
          <p class="text-sm text-softWhite/70 flex-1">${esc(w.text)}</p>
          <div class="pt-2 mt-1 border-t border-softWhite/10 flex items-center justify-between gap-2 font-mono text-[10.5px]">
            <span class="text-industrialSage truncate">${esc(w.tag)}</span>
            <span class="text-industrialLime shrink-0">${esc(w.link === '/' ? 'Visit →' : w.linkText)}</span>
          </div>
        </div>
      </article>`;
      }).join('')}
    </section>${cta}`;
  write('work', page({
    title: 'Our Work: Websites, Apps, AI Tools & Ads — GRIT Technologies',
    desc: 'Recent GRIT Technologies projects: websites, client portals, the GRIT AI Office, the NYRA AI receptionist and AI product ad campaigns.',
    route: 'work', body: workBody,
    head: head('/work/', [
      { '@type': 'CollectionPage', '@id': `${SITE}/work/#page`, name: 'GRIT Technologies work', url: `${SITE}/work/`, isPartOf: { '@id': `${SITE}/#website` },
        mainEntity: { '@type': 'ItemList', itemListElement: work.map((w, i) => ({ '@type': 'ListItem', position: i + 1, name: w.title, description: w.text })) } },
      breadcrumbLd([['Work', '/work/']]),
    ]),
  }));

  // --- /about/ --------------------------------------------------------------
  const areas = [
    ['GRIT Software', 'Websites, apps and platforms.', '/services/websites/', 'Websites'],
    ['GRIT Intelligence', 'AI agents and automation.', '/services/ai-automation/', 'AI & automation'],
    ['GRIT Creative', 'AI ads, video and content.', '/services/ads-video/', 'AI ads & content'],
    ['GRIT Resources', 'Website themes, app themes, UI kits and AI skills.', '/market/website-themes/', 'Market'],
    ['GRIT Ventures', 'GRIT AI Office, NYRA and our own tools.', '/products/grit-ai-office/', 'Tools'],
    ['GRIT Academy', 'Free lessons and downloads for people who build.', '/learn/', 'Academy'],
  ];
  const about = `${crumb('About')}

    <header class="pb-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
      <div class="lg:col-span-7 space-y-5">
        <span class="mt-label text-industrialLime block">About GRIT Technologies</span>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Websites, apps and AI automation, built to grow your business.</h1>
        <p class="text-lg sm:text-xl text-softWhite/75">GRIT Technologies is a UAE-licensed technology company. Our team designs and builds business websites, web and mobile apps, and AI automation setups, from AI agents and chatbots to workflows that save hours every week, for clients worldwide.</p>
        <p class="text-base text-softWhite/65">Prefer to build it yourself? Our Academy, Market and tools are here too, and people in 60+ countries already use them.</p>
        <div class="flex flex-wrap gap-3 pt-1">
          <a href="/#contact" class="mt-btn mt-btn--primary">Start a project</a>
          <a href="/services/websites/" class="mt-btn">Websites</a>
          <a href="/services/mobile-apps/" class="mt-btn">Mobile apps</a>
          <a href="/services/ai-automation/" class="mt-btn">AI automation</a>
        </div>
      </div>
      <div class="lg:col-span-5 mt-plate p-7 space-y-4">
        <div class="flex items-center gap-4">${svg('mountain', 'w-14 h-14 shrink-0')}<span class="mt-label text-industrialLime">Our vision</span></div>
        <p class="font-display font-bold text-2xl text-softWhite leading-snug">Everybody has something to build. We help you build it right.</p>
        <p class="text-sm text-softWhite/75 leading-relaxed">AI made building fast. Building it well still takes a plan, taste and experience. That’s what our team brings to every website, app and automation, and what we share with everyone learning in the Academy.</p>
      </div>
    </header>

    <section class="pb-14 space-y-5" aria-labelledby="licence-h">
      <h2 id="licence-h" class="mt-label text-industrialSage">Licensed in the UAE for</h2>
      <ul class="grid grid-cols-2 lg:grid-cols-4 gap-3">${[
        ['code', 'Web and software', 'Business websites, web apps and mobile apps.'],
        ['chip', 'AI development', 'AI agents, chatbots and automation setups for businesses.'],
        ['film', 'Digital content and multimedia', 'AI ads, product video and content for brands.'],
        ['compass', 'Management consultancy', 'Plans and advice on going digital and using AI.'],
      ].map(([d, h, p]) => `
        <li class="mt-plate p-5 space-y-3">${svg(d, 'w-11 h-11')}
          <h3 class="font-display font-bold text-base sm:text-lg text-softWhite leading-snug">${esc(h)}</h3>
          <p class="text-sm text-softWhite/70 leading-relaxed">${esc(p)}</p>
        </li>`).join('')}
      </ul>
    </section>
    <section class="py-14 space-y-6" aria-labelledby="areas-h">
      <div class="space-y-2"><span class="mt-label text-industrialLime block">What’s on GRIT</span>
      <h2 id="areas-h" class="mt-h2 text-3xl sm:text-4xl text-softWhite">One team. Six ways to build.</h2></div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${areas.map(([name, text, href, label], i) => `
        <div class="mt-row justify-between gap-4">
          <div class="flex items-center gap-4"><span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">${String(i + 1).padStart(2, '0')}</span>
            <div><h3 class="font-display font-bold text-base text-softWhite">${esc(name)}</h3><p class="text-sm text-softWhite/70">${esc(text)}</p></div></div>
          <a href="${href}" class="mt-btn mt-btn--sm shrink-0">${esc(label)}</a>
        </div>`).join('')}
      </div>
    </section>
${founderSection({ esc })}

    <section class="pt-12 border-t border-softWhite/10 grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Some of our work">${[
      ['/media/websites-1.webp', 'A business website shown on a laptop and a phone', 'GRIT Software'],
      ['/media/ai-automation-1.webp', 'A phone where an AI assistant books an appointment in chat', 'GRIT Intelligence'],
      ['/media/ads-video-1.webp', 'An AI-made perfume ad on a plinth and on a phone', 'GRIT Creative'],
      ['/media/website-themes-1.webp', 'A website theme shown on a monitor and a laptop', 'GRIT Resources'],
    ].map(([src, alt, label], i) => `
      <figure class="mt-plate p-1.5 space-y-2">
        ${pic(src, alt, { w: 1376, h: 768, cls: 'w-full aspect-[4/3] object-cover rounded-lg', sizes: '(min-width: 1024px) 25vw, 50vw' })}
        <figcaption class="font-mono text-[10.5px] uppercase tracking-wider text-industrialSage px-1.5 pb-1">${label}</figcaption>
      </figure>`).join('')}
    </section>


    <section class="py-14 border-t border-softWhite/10 grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="mt-plate p-8 space-y-4">
        <h2 class="mt-h2 text-2xl text-softWhite">Company details</h2>
        <dl class="grid grid-cols-[auto,1fr] gap-x-6 gap-y-3 text-sm">
          <dt class="text-industrialSage">Legal name</dt><dd class="text-softWhite/85">GRIT Technologies FZE LLC</dd>
          <dt class="text-industrialSage">Country</dt><dd class="text-softWhite/85">United Arab Emirates</dd>
          <dt class="text-industrialSage">Licensed for</dt><dd class="text-softWhite/85">AI development · Web and software · Digital content and multimedia · Management consultancy</dd>
          <dt class="text-industrialSage">Founder</dt><dd><a href="#founder" class="text-industrialLime hover:text-softWhite">Zahran Zarook</a></dd>
          <dt class="text-industrialSage">Clients</dt><dd class="text-softWhite/85">Worldwide</dd>
          <dt class="text-industrialSage">Email</dt><dd><a href="mailto:hello@grittech.io" class="text-industrialLime hover:text-softWhite">hello@grittech.io</a></dd>
        </dl>
      </div>
      <div class="mt-plate p-8 space-y-4">
        <h2 class="mt-h2 text-2xl text-softWhite">Follow @grittechio</h2>
        <ul class="space-y-2 text-sm">
          <li><a href="https://www.youtube.com/@grittechio" rel="noopener" class="text-industrialLime hover:text-softWhite">YouTube</a></li>
          <li><a href="https://www.instagram.com/grittechio" rel="noopener" class="text-industrialLime hover:text-softWhite">Instagram</a></li>
          <li><a href="https://www.tiktok.com/@grittechio" rel="noopener" class="text-industrialLime hover:text-softWhite">TikTok</a></li>
          <li><a href="https://www.facebook.com/grittechio" rel="noopener" class="text-industrialLime hover:text-softWhite">Facebook</a></li>
        </ul>
        <p class="text-sm text-softWhite/70">See <a href="/work/" class="text-industrialLime hover:text-softWhite">our work</a> or read the <a href="/faq/" class="text-industrialLime hover:text-softWhite">guides &amp; FAQ</a>.</p>
      </div>
    </section>${cta}`;
  write('about', page({
    title: 'About GRIT Technologies — Websites, Apps & AI Automation, UAE',
    desc: 'GRIT Technologies FZE LLC is a UAE-licensed company that builds websites, apps and AI automation for businesses worldwide. Founded by Zahran Zarook.',
    route: 'about', body: about, extra: '  <script type="module" src="/src/founder.js"></script>',
    head: head('/about/', [
      { '@type': 'AboutPage', '@id': `${SITE}/about/#page`, name: 'About GRIT Technologies', url: `${SITE}/about/`, isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': `${SITE}/#organization` }, mentions: { '@id': `${SITE}/about/#founder` } },
      founderLd(SITE),
      breadcrumbLd([['About', '/about/']]),
    ]),
  }));
}
