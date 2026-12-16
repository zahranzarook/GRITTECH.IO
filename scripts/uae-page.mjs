// /uae/: one page for businesses in Dubai, Abu Dhabi and the rest of the UAE, for "website design Dubai",
// "AI automation UAE" and similar searches. One honest page, not a page per city: the company is UAE-registered
// but has no walk-in office, so there is no street address, no map and no LocalBusiness data here.
// Every price and claim must match the service pages. AED uses the fixed peg (1 USD = 3.6725 AED), rounded.
// Called from build-pages.mjs, which passes in its shared page shell and helpers.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pic, SERVICE_PIC } from './pic.mjs';

export const UAE_UPDATED = '2026-12-16';

const SERVICES_UAE = [
  { slug: 'websites', name: 'Website design & development', from: 99, price: 'From $99 (about AED 365), one-time',
    text: 'Bespoke websites, online stores and web platforms. Four one-time packages: Launch $99 (about AED 365), Growth $499 (about AED 1,835), Professional $1,499 (about AED 5,505) and Enterprise from $4,999 (about AED 18,360). Optional care plans from $19 a month.',
    local: ['.ae or .com domain, connected for you', 'Payments through UAE gateways such as Network International, Telr, Stripe or Ziina', 'WhatsApp and map on the contact page', 'Arabic: tell us in the brief and the quote says how it is handled'] },
  { slug: 'mobile-apps', name: 'iOS & Android apps', price: 'Quoted in writing before work starts',
    text: 'Apps for iPhone and Android, with a clickable prototype first and publishing to the App Store and Google Play. A focused first version usually takes 6 to 12 weeks.',
    local: ['Card payments through a UAE gateway', 'User accounts, push notifications and an admin dashboard', 'Built in stages you test on your own phone'] },
  { slug: 'ai-automation', name: 'AI agents & automation', price: 'Fixed project quote after a free chat',
    text: 'AI that takes over repetitive work: answering messages, booking appointments, reading invoices and forms, following up leads. Every project starts with a pilot on your real work.',
    local: ['WhatsApp, the channel most UAE customers message on', 'NYRA, our AI receptionist for calls and WhatsApp (in pilot)', 'Private AI on your own machines for sensitive documents'] },
  { slug: 'ads-video', name: 'AI ads, photo shoots & video', from: 29, price: 'From $29 (about AED 107)',
    text: 'AI product shoots ($29 for 5 images), AI video ads of 15 to 60 seconds ($29 each), motion graphics videos ($29), and a Monthly Content Engine at $199 (about AED 731) a month.',
    local: ['Scenes such as a Dubai penthouse at sunset or desert dunes at golden hour, with no location shoot', 'Vertical for Reels, TikTok and Stories; square and wide too', 'You approve the script and storyboard first'] },
];

// Before/after pairs from the AI product shoots on /services/ads-video/ (public/media/services/ads/shoots/).
const SHOOTS = [
  ['/media/services/ads/shoots/01-jewellery/before.webp', '/media/services/ads/shoots/01-jewellery/4.webp',
    'An emerald necklace and earrings photographed on a kitchen table', 'A model wearing the emerald necklace on a penthouse terrace above Dubai',
    'Jewellery: a phone photo on the kitchen table, then the emerald set on a penthouse terrace above Dubai.'],
  ['/media/services/ads/shoots/02-perfume/before.webp', '/media/services/ads/shoots/02-perfume/4.webp',
    'A perfume bottle photographed on an office desk', 'The same perfume bottle on a desert dune at golden hour',
    'Perfume: a photo on the office desk, then the bottle on the dunes outside Dubai at golden hour.'],
];

const FAQ = [
  ['Are you a UAE company?', 'Yes. GRIT Technologies FZE LLC is registered in the UAE and works with businesses across the Emirates and worldwide.'],
  ['Can we meet in person?', 'Most projects run online from start to finish: the brief, a call or video meeting (Zoom or Google Meet), written quotes, previews and payment. We do not have a walk-in office, so tell us if you need a meeting and we will find the best way to do it.'],
  ['Do you quote in AED?', 'Prices are set in US dollars. The AED figures on this page use the fixed rate of 1 USD = 3.6725 AED, rounded. Your written quote shows the exact amount before you pay.'],
  ['How much does a website cost in Dubai or the UAE?', 'At GRIT, website packages are one-time fees: Launch $99 (about AED 365), Growth $499 (about AED 1,835), Professional $1,499 (about AED 5,505) and Enterprise from $4,999 (about AED 18,360). Domains, paid hosting plans and third-party services are billed separately.'],
  ['Do I need an Arabic website in the UAE?', 'Not always, but it helps if many of your customers prefer Arabic or you work with government and larger local companies. A proper bilingual website has Arabic written by a person, a mirrored right-to-left layout, and separate pages so each language can rank in search.'],
  ['Which payment gateways work for a UAE website or app?', 'Network International, Telr, Stripe and Ziina all work in the UAE. The gateway handles card details on its own secure page, so your website never stores them. Most need a trade licence and a business bank account to approve you.'],
  ['Which UAE businesses do you work with?', 'Small businesses, clinics, salons, restaurants, real estate, retail and e-commerce brands, startups and growing companies that want a stronger website, an app, AI that saves their team time, or a steady flow of ads.'],
];

export function buildUaePage({ page, esc, ico, SITE, breadcrumbLd }) {
  const path = '/uae/';
  const strip = s => String(s).replace(/<[^>]+>/g, '');
  const updated = new Date(`${UAE_UPDATED}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const body = `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      <span class="text-industrialLime">UAE</span>
    </nav>
    <header class="pb-12 border-b border-softWhite/10 space-y-5 max-w-3xl">
      <span class="mt-label text-industrialLime block">Dubai · Abu Dhabi · Sharjah · across the UAE</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Websites, apps, AI automation and AI ads for UAE businesses.</h1>
      <p class="text-lg sm:text-xl text-softWhite/75">GRIT Technologies FZE LLC is a UAE-registered technology company. We build websites from $99 (about AED 365), iOS and Android apps, AI that answers WhatsApp and books appointments, and AI-made ads from $29 (about AED 107). Every project starts with a written quote, and you review everything before it goes live.</p>
      <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage">Last updated ${updated}</p>
    </header>

    <section class="pt-14 space-y-5">
      <div class="max-w-3xl space-y-2">
        <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">A Dubai photo shoot, from one phone photo</h2>
        <p class="text-softWhite/75">Two real AI product shoots we made. On the left, what the brand sent us. On the right, one of the five campaign images we made from it, with no studio, models or location.</p>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">${SHOOTS.map(([before, after, beforeAlt, afterAlt, caption]) => `
        <figure class="mt-plate p-1.5 space-y-2">
          <div class="grid grid-cols-2 gap-1.5">
            <div class="relative">${pic(before, beforeAlt, { w: 1376, h: 768, cls: 'w-full aspect-[4/5] object-cover rounded-lg', sizes: '(min-width: 1024px) 25vw, 50vw' })}<span class="absolute left-2 top-2 mt-pill !text-[10px]">Before</span></div>
            <div class="relative">${pic(after, afterAlt, { w: 1376, h: 768, cls: 'w-full aspect-[4/5] object-cover rounded-lg', sizes: '(min-width: 1024px) 25vw, 50vw' })}<span class="absolute left-2 top-2 mt-pill mt-pill--accent !text-[10px]">After</span></div>
          </div>
          <figcaption class="text-sm text-softWhite/70 px-1.5 pb-1">${esc(caption)}</figcaption>
        </figure>`).join('')}
      </div>
      <a href="/services/ads-video/" class="mt-btn self-start inline-flex">See all the shoots and video ads →</a>
    </section>

    <section class="py-14 grid grid-cols-1 md:grid-cols-2 gap-5">${SERVICES_UAE.map(s => `
      <article class="mt-plate p-7 space-y-4 flex flex-col">
        ${SERVICE_PIC[s.slug] ? pic(SERVICE_PIC[s.slug][0], SERVICE_PIC[s.slug][1], { w: 1376, h: 768, cls: 'w-full aspect-video object-cover rounded-xl' }) : ''}
        <h2 class="font-display font-bold text-2xl text-softWhite"><a href="/services/${s.slug}/" class="hover:text-industrialLime">${esc(s.name)}</a></h2>
        <p class="font-mono text-xs text-industrialLime">${esc(s.price)}</p>
        <p class="text-softWhite/80">${esc(s.text)}</p>
        <ul class="space-y-2 text-sm text-softWhite/75 flex-1">${s.local.map(l => `
          <li class="flex items-start gap-2">${ico('i-check', 'ico text-industrialLime shrink-0 mt-0.5')}${esc(l)}</li>`).join('')}
        </ul>
        <a href="/services/${s.slug}/" class="mt-btn self-start">${esc(s.name)} in detail →</a>
      </article>`).join('')}
    </section>

    <section class="py-14 border-t border-softWhite/10 space-y-6 max-w-4xl">
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">How a project works from the UAE</h2>
      <ol class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <li class="mt-row"><span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">01</span><div><h3 class="font-display font-bold text-base text-softWhite">Tell us your idea</h3><p class="text-sm text-softWhite/70">A two-minute form, then a call or video meeting at a time that suits you (Dubai time).</p></div></li>
        <li class="mt-row"><span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">02</span><div><h3 class="font-display font-bold text-base text-softWhite">Get a clear quote</h3><p class="text-sm text-softWhite/70">Scope, timeline and price in writing, in US dollars with the AED amount.</p></div></li>
        <li class="mt-row"><span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">03</span><div><h3 class="font-display font-bold text-base text-softWhite">We build &amp; launch</h3><p class="text-sm text-softWhite/70">You review previews before anything goes live.</p></div></li>
      </ol>
    </section>

    <section id="faq" class="py-14 border-t border-softWhite/10 space-y-3 max-w-4xl">
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite pb-3">Questions from UAE businesses</h2>${FAQ.map(([q, a], i) => `
      <details class="mt-faq mt-well p-5"${i === 0 ? ' open' : ''}><summary><h3 class="font-display font-bold text-softWhite text-base">${esc(q)}</h3></summary><p class="text-sm sm:text-base text-softWhite/75 leading-relaxed pt-3">${esc(a)}</p></details>`).join('')}
    </section>

    <section class="pt-6">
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

  const uae = { '@type': 'Country', name: 'United Arab Emirates' };
  const desc = 'Website design from $99 (AED 365), iOS and Android apps, AI automation for WhatsApp and bookings, and AI ads from $29, for businesses in Dubai and the UAE.';
  mkdirSync('uae', { recursive: true });
  writeFileSync('uae/index.html', page({
    title: 'Websites, Apps, AI & Ads for UAE Businesses | GRIT', desc, route: 'services', body,
    head: `  <link rel="canonical" href="${SITE}${path}" />\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
      { '@type': 'WebPage', '@id': `${SITE}${path}#page`, name: 'GRIT Technologies for UAE businesses', url: `${SITE}${path}`, description: desc,
        isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': `${SITE}/#organization` }, dateModified: UAE_UPDATED,
        mainEntity: { '@type': 'ItemList', itemListElement: SERVICES_UAE.map((s, i) => ({ '@type': 'ListItem', position: i + 1, item: {
          '@type': 'Service', name: s.name, url: `${SITE}/services/${s.slug}/`, areaServed: uae, provider: { '@id': `${SITE}/#organization` },
          ...(s.from ? { offers: { '@type': 'Offer', priceSpecification: { '@type': 'PriceSpecification', minPrice: s.from, priceCurrency: 'USD' } } } : {}),
        } })) } },
      { '@type': 'FAQPage', '@id': `${SITE}${path}#faq`, mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) },
      breadcrumbLd([['UAE', path]]),
    ] })}</script>`,
  }));
}
