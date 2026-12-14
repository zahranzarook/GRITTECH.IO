// Public, indexable pages for every GRIT Academy program: /learn/<program-id>/.
// The learning app at /learn/ is a JavaScript app with # routes, which search engines and AI assistants see as one
// empty page. These pages are plain HTML built from the same program files (src/academy/courses/*.js and
// src/academy/flagship.js), so each program has its own URL with its outline, key terms, FAQ and Course data.
// Lessons stay inside the app, behind the free account. Called from build-pages.mjs with its shared page shell.
import { mkdirSync, writeFileSync } from 'node:fs';
import { UPCOMING } from '../src/academy/flagship.js';

const IDS = ['understanding-ai', 'the-new-way-of-building', 'the-ai-generation', 'running-business-with-ai'];

export async function buildAcademyPages({ page, esc, ico, SITE, breadcrumbLd }) {
  const programs = [];
  for (const id of IDS) programs.push((await import(`../src/academy/courses/${id}.js`)).default);
  const upcoming = Object.values(UPCOMING);

  const write = (dir, html) => { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/index.html`, html); };
  const crumb = name => `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      <a href="/learn/" class="hover:text-softWhite">Academy</a> <span class="mx-2">/</span>
      <span class="text-industrialLime">${esc(name)}</span>
    </nav>`;
  const isFree = c => c.kind === 'free';
  const unit = c => c.unit || 'Chapter';
  const plural = (n, word) => `${n} ${word.toLowerCase()}${n === 1 ? '' : 's'}`;
  // "25–30" -> 30 minutes, the upper bound, as an ISO 8601 duration for Course data.
  const workload = est => { const m = Math.max(...String(est).match(/\d+/g).map(Number)); return m >= 60 ? `PT${Math.floor(m / 60)}H${m % 60 ? `${m % 60}M` : ''}` : `PT${m}M`; };
  const startHref = c => isFree(c) ? `/learn/#/c/${c.id}/l/${c.modules[0].lessonIds[0]}` : `/learn/#/c/${c.id}/m/${c.modules[0].id}`;
  const startLabel = c => isFree(c) ? 'Start learning, free →' : `Get the program · $${c.price.toFixed(2)} →`;
  const ageRange = c => (c.label.match(/Ages?\s*(\d+)\s*[–-]\s*(\d+)/) || []).slice(1);
  const clip = (s, n = 158) => (s.length <= n ? s : `${s.slice(0, s.lastIndexOf(' ', n - 1))}…`);
  const head = (path, title, desc, image, graph) => [
    `  <link rel="canonical" href="${SITE}${path}" />`,
    `  <meta property="og:type" content="website" />`,
    `  <meta property="og:url" content="${SITE}${path}" />`,
    `  <meta property="og:title" content="${esc(title)}" />`,
    `  <meta property="og:description" content="${esc(desc)}" />`,
    `  <meta property="og:image" content="${SITE}${image}" />`,
    `  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`,
  ].join('\n');
  const faqBlock = qa => `
    <section class="py-14 border-t border-softWhite/10 space-y-6 max-w-3xl">
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">Questions</h2>
      <div class="space-y-3">
        ${qa.map(([q, a]) => `
        <details class="mt-plate p-5 group">
          <summary class="font-display font-bold text-softWhite cursor-pointer">${esc(q)}</summary>
          <p class="mt-3 text-softWhite/75">${esc(a)}</p>
        </details>`).join('')}
      </div>
    </section>`;
  const faqLd = qa => ({ '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  const others = current => {
    const list = [...programs.filter(p => p.id !== current).map(p => [p.title, p.subtitle, `/learn/${p.id}/`, isFree(p) ? 'Free' : `$${p.price.toFixed(2)}`]),
      ...upcoming.filter(u => u.id !== current).map(u => [u.title, u.tagline, `/learn/${u.id}/`, 'Coming soon'])];
    return `
    <section class="py-14 border-t border-softWhite/10 space-y-6">
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">More programs</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${list.map(([t, s, href, tag]) => `
        <a href="${href}" class="mt-row hover:text-industrialLime">
          <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico('i-learn', 'ico')}</span>
          <span class="flex-1"><strong class="font-display text-softWhite block">${esc(t)}</strong><span class="text-sm text-softWhite/70">${esc(s)}</span></span>
          <span class="mt-pill !py-1 !px-3 !text-[10px] shrink-0">${esc(tag)}</span>
        </a>`).join('')}
      </div>
    </section>`;
  };

  // --- One page per program ---------------------------------------------------
  for (const c of programs) {
    const path = `/learn/${c.id}/`;
    const lessons = Object.fromEntries(c.lessons.map(l => [l.id, l]));
    const terms = c.lessons.flatMap(l => l.keyTerms || []);
    const lessonCount = c.lessons.length;
    const free = isFree(c);
    const ages = ageRange(c);
    const facts = [
      c.level,
      `${c.estMinutes} minutes`,
      plural(lessonCount, unit(c)),
      terms.length ? plural(terms.length, 'key term') : '',
      c.badge ? `${c.badge.name} badge` : '',
      free ? 'Free with an account' : `$${c.price.toFixed(2)} one-time`,
    ].filter(Boolean);
    const qa = [
      free
        ? [`Is ${c.title} free?`, `Yes. ${c.title} is free. Create a free GRIT account with a verified email to start the lessons and save your progress.`]
        : [`How much does ${c.title} cost?`, `${c.title} is a one-time payment of $${c.price.toFixed(2)} for lifetime access to this program. You need a GRIT account with a verified email.`],
      [`How long does ${c.title} take?`, `About ${c.estMinutes} minutes in total, across ${plural(lessonCount, unit(c))}. You can stop at any point and continue where you left off.`],
      [`Who is ${c.title} for?`, ages.length
        ? `Children aged ${ages[0]} to ${ages[1]}, learning on their own or with a parent or teacher. No technical knowledge is needed.`
        : `${c.level}. No programming knowledge is needed.`],
      ['How does the program work?', `Each ${unit(c).toLowerCase()} mixes short explanation cards with hands-on activities, key-term flip cards and a quick knowledge check. Finish every ${unit(c).toLowerCase()} to earn ${c.badge ? `the ${c.badge.name} badge` : 'a badge'} and a score card you can share.`],
      ['Do I get a certificate?', 'No. GRIT programs are for self-study and practical knowledge. You earn a badge and a shareable score card when you finish.'],
    ];
    const curriculum = c.modules.map((m, mi) => `
        <div class="space-y-3">
          ${c.modules.length > 1 ? `<h3 class="font-display font-bold text-xl text-softWhite">${esc(m.title)}</h3>` : ''}
          <ol class="space-y-2">
            ${m.lessonIds.map(lid => { const l = lessons[lid]; return `
            <li class="mt-row items-start">
              <span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">${String(l.number).padStart(2, '0')}</span>
              <div class="space-y-1">
                <h4 class="font-display font-bold text-base text-softWhite">${esc(l.title)}</h4>
                ${l.objectives?.length ? `<p class="text-sm text-softWhite/70">${esc(l.objectives[0])}</p>` : ''}
              </div>
            </li>`; }).join('')}
          </ol>
        </div>`).join('');
    const body = `${crumb(c.title)}
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-14 border-b border-softWhite/10">
      <div class="lg:col-span-6 space-y-6">
        <span class="mt-pill">${ico('i-learn', 'ico text-industrialLime')}${esc(c.label)}</span>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">${esc(c.title)}</h1>
        <p class="text-lg sm:text-xl text-softWhite/80">${esc(c.subtitle)}</p>
        ${c.intro.map(p => `<p class="text-softWhite/75">${esc(p)}</p>`).join('')}
        <div class="flex flex-col sm:flex-row gap-4">
          <a href="${startHref(c)}" class="mt-btn mt-btn--primary">${startLabel(c)}</a>
          <a href="#inside" class="mt-btn">What's inside</a>
        </div>
      </div>
      <div class="lg:col-span-6">
        <img src="${esc(c.cover)}" alt="${esc(c.title)} program cover" width="1600" height="900" class="w-full h-auto rounded-xl mt-plate" loading="eager" decoding="async" />
      </div>
    </section>

    <section class="py-10 border-b border-softWhite/10">
      <ul class="flex flex-wrap gap-2">
        ${facts.map(f => `<li class="mt-pill">${ico('i-check', 'ico text-industrialLime')}${esc(f)}</li>`).join('')}
      </ul>
    </section>

    <section id="inside" class="py-14 border-b border-softWhite/10 space-y-8">
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">What you'll learn</h2>
      <div class="grid grid-cols-1 ${c.modules.length > 1 ? 'lg:grid-cols-2' : ''} gap-8">${curriculum}
      </div>
    </section>
${terms.length ? `
    <section class="py-14 border-b border-softWhite/10 space-y-6">
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">Key terms you'll know</h2>
      <dl class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${terms.slice(0, 8).map(t => `
        <div class="mt-plate p-5 space-y-1"><dt class="font-display font-bold text-softWhite">${esc(t.term)}</dt><dd class="text-sm text-softWhite/75">${esc(t.definition)}</dd></div>`).join('')}
      </dl>
      ${terms.length > 8 ? `<p class="text-sm text-softWhite/60">Plus ${terms.length - 8} more in the program's glossary.</p>` : ''}
    </section>` : ''}

    <section class="py-14">
      <div class="mt-plate p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div class="space-y-2">
          <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">${free ? 'Start now. It\'s free.' : 'Ready to bring AI into your business?'}</h2>
          <p class="text-softWhite/75">${free ? 'Create a free account and begin the first ' + unit(c).toLowerCase() + ' in under a minute.' : `One-time payment of $${c.price.toFixed(2)}. Lifetime access to this program.`}</p>
        </div>
        <a href="${startHref(c)}" class="mt-btn mt-btn--primary shrink-0">${startLabel(c)}</a>
      </div>
    </section>
${faqBlock(qa)}
${others(c.id)}`;
    const title = `${c.title} — ${free ? 'Free AI Program' : 'AI Program'} | GRIT Academy`;
    const desc = clip(`${c.subtitle}. ${c.intro[0]}`);
    const course = {
      '@type': 'Course', '@id': `${SITE}${path}#course`, name: c.title, alternativeName: c.subtitle,
      description: c.intro.join(' '), url: `${SITE}${path}`, image: SITE + c.cover, inLanguage: 'en',
      provider: { '@id': `${SITE}/#organization` }, educationalLevel: c.level, isAccessibleForFree: free,
      ...(ages.length ? { typicalAgeRange: `${ages[0]}-${ages[1]}` } : {}),
      teaches: terms.map(t => t.term),
      syllabusSections: c.modules.map(m => ({ '@type': 'Syllabus', name: m.title, description: m.lessonIds.map(l => lessons[l].title).join('; ') })),
      hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', courseWorkload: workload(c.estMinutes) },
      offers: { '@type': 'Offer', category: free ? 'Free' : 'Paid', price: free ? 0 : c.price, priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: `${SITE}${path}` },
    };
    write(`learn/${c.id}`, page({ title, desc, route: 'academy', body,
      head: head(path, title, desc, c.cover, [course, breadcrumbLd([['Academy', '/learn/'], [c.title, path]]), faqLd(qa)]) }));
  }

  // --- Upcoming (announced) programs -------------------------------------------
  for (const u of upcoming) {
    const path = `/learn/${u.id}/`;
    const notify = `/learn/#/p/${u.id}`;
    const price = Number(String(u.price).replace(/[^\d.]/g, ''));
    const qa = [
      [`When does ${u.title} open?`, `It is coming soon. Leave your email on the program page and we will tell you the day it opens.`],
      [`How much will ${u.title} cost?`, `${u.price}. ${u.priceNote}.`],
      ['Do I need programming experience?', 'No prior programming experience is required.'],
    ];
    const body = `${crumb(u.title)}
    <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-14 border-b border-softWhite/10">
      <div class="lg:col-span-6 space-y-6">
        <span class="mt-pill">${ico('i-learn', 'ico text-industrialLime')}${esc(u.label)} · Coming soon</span>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">${esc(u.title)}</h1>
        <p class="text-lg sm:text-xl text-softWhite/80">${esc(u.tagline)}</p>
        ${u.text.map(p => `<p class="text-softWhite/75">${esc(p)}</p>`).join('')}
        <p class="text-softWhite"><strong class="text-2xl font-display">${esc(u.price)}</strong> <span class="text-sm text-softWhite/70">${esc(u.priceNote)}</span></p>
        <a href="${notify}" class="mt-btn mt-btn--primary self-start">Get notified →</a>
      </div>
      <div class="lg:col-span-6">
        <img src="${esc(u.cover)}" alt="${esc(u.title)} program cover" width="1600" height="900" class="w-full h-auto rounded-xl mt-plate" loading="eager" decoding="async" />
      </div>
    </section>

    <section class="py-10 border-b border-softWhite/10">
      <ul class="flex flex-wrap gap-2">
        ${u.facts.map(f => `<li class="mt-pill">${ico('i-check', 'ico text-industrialLime')}${esc(f)}</li>`).join('')}
      </ul>
    </section>
${faqBlock(qa)}
${others(u.id)}`;
    const title = `${u.title} — GRIT Academy`;
    const desc = clip(`${u.tagline} ${u.text[0]}`);
    const course = {
      '@type': 'Course', '@id': `${SITE}${path}#course`, name: u.title, description: u.text.join(' '), url: `${SITE}${path}`,
      image: SITE + u.cover, inLanguage: 'en', provider: { '@id': `${SITE}/#organization` }, isAccessibleForFree: false,
      offers: { '@type': 'Offer', category: 'Paid', price, priceCurrency: 'USD', availability: 'https://schema.org/PreOrder', url: `${SITE}${path}` },
    };
    write(`learn/${u.id}`, page({ title, desc, route: 'academy', body,
      head: head(path, title, desc, u.cover, [course, breadcrumbLd([['Academy', '/learn/'], [u.title, path]]), faqLd(qa)]) }));
  }

  return programs.length + upcoming.length;
}
