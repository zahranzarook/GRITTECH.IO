// Website development service page (/services/websites/).
// Content lives here; behaviour (category showcase, compare, prefill, form) in src/websites-service.js, styles under .ws- in src/main.css.
// Package and category images: public/media/services/websites/ (made by tools/web-service-art/render.mjs).
import { SERVICE_FAQS } from '../src/service-faqs.js';
const M = '/media/services/websites';
const V = '?v=3';  // bump when the images change

export const WEB_TITLE = 'Website Design & Development in the UAE from $99 | GRIT Technologies';
export const WEB_DESC = 'Bespoke websites, online stores and web platforms for businesses in Dubai, the UAE and worldwide. One-time packages from $99, plus optional care plans.';
export const WEB_OG = { img: '/media/services/websites/hero-scene.webp', alt: 'A laptop, tablet and phone showing bold, modern websites by GRIT Technologies' };

export const PACKAGES = [
  { key: 'launch', n: '01', name: 'Launch', price: 99, per: 'One-time', tone: 'launch',
    desc: 'For individuals, startups and small businesses that need a simple online presence.',
    inc: ['5–10 simple static pages', 'Bespoke design and development', 'Mobile-responsive layout', 'Contact form', 'WhatsApp integration', 'Basic SEO setup', 'Social media integration', 'Domain connection', 'Website deployment'],
    meta: [['Content', 'Supplied by you.'], ['Admin dashboard', 'Not included.'], ['Maintenance', 'Not included. Optional care plan.']],
    cta: 'Choose Launch' },
  { key: 'growth', n: '02', name: 'Growth', price: 499, per: 'One-time', tone: 'growth', pick: true,
    desc: 'For businesses ready to build their online presence and attract customers.',
    inc: ['Everything in Launch', 'Custom UI/UX design', 'Dynamic content sections', 'Basic content management dashboard', 'Blog or portfolio management', 'Enquiry management', 'Advanced SEO setup', 'Analytics integration', 'Initial content strategy', '30-day content calendar'],
    meta: [['Content', 'Initial content planning included.'], ['Admin dashboard', 'Basic custom admin portal.'], ['Maintenance', '30 days of post-launch support. Ongoing care optional.']],
    cta: 'Choose Growth' },
  { key: 'professional', n: '03', name: 'Professional', price: 1499, per: 'One-time', tone: 'pro',
    desc: 'For established businesses that want their website and content working together.',
    inc: ['Everything in Growth', 'Fully customised UI/UX', 'Advanced admin dashboard', 'Dynamic product/service management', 'Advanced content management', 'Custom integrations and automations', 'Advanced SEO', 'Conversion optimisation', 'Content strategy', 'Monthly content calendar', '8 AI-assisted image creatives per month*', '4 social media post designs per month*'],
    meta: [['Content', 'Content strategy and a monthly calendar.'], ['Admin dashboard', 'Fully customised to your business.'], ['Maintenance', 'First month included. Monthly plan available after.']],
    cta: 'Choose Professional' },
  { key: 'enterprise', n: '04', name: 'Enterprise', price: 4999, per: 'Starting price', tone: 'ent', from: true,
    desc: 'For businesses that need a comprehensive digital ecosystem.',
    inc: ['Everything in Professional', 'Bespoke web application functionality', 'Advanced user management and permissions', 'Custom booking, ordering or payment systems', 'Multiple integrations and APIs', 'Advanced business dashboards', 'Custom automation workflows', 'Advanced analytics and reporting', 'Dedicated technical architecture', 'Content strategy and campaign planning', '16 AI-assisted image creatives per month*', '8 social media post designs per month*'],
    meta: [['Content', 'Strategy and campaign planning.'], ['Admin dashboard', 'A full business management system.'], ['Maintenance', 'First month included. Dedicated support plan available.']],
    cta: 'Request a Custom Quote' },
];

export const CARE = [
  { key: 'essential', name: 'Essential', price: 19, line: 'Keep it safe and running.',
    inc: ['Basic website monitoring', 'Regular technical checks', 'Backup management', 'Basic security checks'],
    exc: ['Content or design changes', 'Creative assets', 'New features'] },
  { key: 'business', name: 'Business', price: 49, line: 'Small changes, handled for you.',
    inc: ['Everything in Essential', 'Minor website content updates', 'Technical support', 'Priority assistance'],
    exc: ['New pages or redesigns', 'Creative assets', 'New features'] },
  { key: 'creative', name: 'Creative', price: 99, line: 'A steady supply of fresh visuals.',
    inc: ['Everything in Business', '8 AI-assisted image creatives', '4 social media post designs', 'Basic website content updates', 'Website health checks'],
    exc: ['Content planning and calendars', 'Ad spend and paid tools', 'New features'] },
  { key: 'partner', name: 'Growth Partner', price: 199, line: 'A team working on your growth every month.',
    inc: ['Everything in Creative', 'Content planning', 'Monthly content calendar', 'Additional creative assets', 'Campaign visuals', 'Additional website support'],
    exc: ['Ad spend and paid tools', 'Major feature development', 'Video production'] },
];

const CATS = [
  ['business', 'Business Websites', 'The place customers check before they call you. Clear services, proof that you are good at what you do, and an easy way to get in touch.', ['Service pages', 'Team & about', 'WhatsApp & maps', 'Enquiry forms']],
  ['ecommerce', 'Ecommerce & Online Stores', 'A shop built around how you sell: your products, your delivery areas, your payment options. Easy to browse on a phone, easy to manage behind the scenes.', ['Product catalogue', 'Cart & checkout', 'Order management', 'Stock & variants']],
  ['portfolio', 'Portfolio & Creative Websites', 'Your work, shown the way it deserves. Layouts that put images first and load fast, so the work does the talking.', ['Project galleries', 'Case studies', 'Client enquiries', 'Fast image delivery']],
  ['booking', 'Booking & Reservation Platforms', 'Tables, appointments, classes or rooms. Customers pick a time that suits them, you see every booking in one place.', ['Live availability', 'Reminders', 'Deposits & payments', 'Staff calendars']],
  ['realestate', 'Real Estate & Property Platforms', 'Listings people can actually search: filters, maps, galleries and enquiry forms that go straight to the right agent.', ['Search & filters', 'Map view', 'Listing manager', 'Agent enquiries']],
  ['management', 'Business Management Platforms', 'The internal tools your team works in every day: orders, clients, stock and reports, in one place instead of ten spreadsheets.', ['Dashboards', 'Roles & permissions', 'Reports', 'Workflows']],
  ['webapp', 'Custom Web Applications', 'When nothing off the shelf fits. We plan, design and build the product your idea needs, from the first screen to launch.', ['Product planning', 'User accounts', 'Integrations & APIs', 'Scalable architecture']],
];

// Compare: [row, launch, growth, professional, enterprise]. true = included, false = not included, text = detail.
const COMPARE = [
  ['Design & pages', 'i-theme', [
    ['Pages', '5–10 static pages', 'Dynamic sections', 'Fully custom', 'Web application'],
    ['Bespoke design and development', true, true, true, true],
    ['Mobile-responsive layout', true, true, true, true],
    ['UI/UX design', false, 'Custom', 'Fully customised', 'Bespoke product design'],
  ]],
  ['Content', 'i-file', [
    ['Website content', 'Supplied by you', 'Initial planning', 'Strategy', 'Strategy + campaigns'],
    ['Content calendar', false, '30 days', 'Monthly', 'Monthly + campaigns'],
    ['Blog or portfolio management', false, true, true, true],
  ]],
  ['Admin dashboard', 'i-grid', [
    ['Dashboard', false, 'Basic portal', 'Fully customised', 'Business management system'],
    ['Enquiry management', false, true, true, true],
    ['Product / service management', false, false, true, true],
    ['User management & permissions', false, false, false, true],
    ['Booking, ordering or payment systems', false, false, false, true],
  ]],
  ['Integrations & automation', 'i-auto', [
    ['Contact form & WhatsApp', true, true, true, true],
    ['Social media integration', true, true, true, true],
    ['Analytics', false, true, true, 'Advanced + reporting'],
    ['Custom integrations & automations', false, false, true, 'Multiple + APIs'],
    ['Dedicated technical architecture', false, false, false, true],
  ]],
  ['SEO & growth', 'i-search', [
    ['SEO', 'Basic setup', 'Advanced setup', 'Advanced', 'Advanced'],
    ['Conversion optimisation', false, false, true, true],
    ['AI-assisted image creatives / month*', false, false, '8', '16'],
    ['Social media post designs / month*', false, false, '4', '8'],
  ]],
  ['Launch & support', 'i-check', [
    ['Domain connection & deployment', true, true, true, true],
    ['Post-launch support', false, '30 days', 'First month', 'First month'],
    ['Ongoing maintenance', 'Optional', 'Optional', 'Monthly plan', 'Dedicated plan'],
  ]],
];

const STEPS = [
  ['Discover', 'Understand your business, audience and objectives.'],
  ['Plan', 'Define website structure, functionality and content requirements.'],
  ['Design', 'Create a bespoke design and user experience.'],
  ['Build', 'Develop, integrate and test the website.'],
  ['Launch', 'Connect the domain, deploy and perform final checks.'],
  ['Grow', 'Provide ongoing support, maintenance and content services where required.'],
];

export const WEB_FAQ = SERVICE_FAQS.websites;

// The guide: SEO questions people search for, grouped by topic, then the questions about working with us.
// AED amounts use the fixed USD peg (1 USD = 3.6725 AED), rounded.
export const GUIDE = [
  ['build', 'Building a website', 'The practical steps, costs and timings, for a small business or a growing brand.', [
    ['How do I build a website for my business?', 'Start with the goal: enquiries, bookings, sales or credibility. List the pages you need, gather your logo, photos and text, then choose how to build it: a website builder, a template, or a custom website from a studio. A custom build starts with a short discovery call, then design, development, testing and launch on your own domain.'],
    ['How much does a website cost in the UAE?', 'It depends on pages, features and how custom the design is. At GRIT, packages are one-time fees: Launch $99 (about AED 365), Growth $499 (about AED 1,835), Professional $1,499 (about AED 5,505) and Enterprise from $4,999 (about AED 18,360). Domains, paid hosting plans and third-party services are billed separately.'],
    ['How long does it take to build a website?', 'A simple 5 to 10 page website usually takes 1 to 3 weeks once the content is ready. Online stores, booking systems and custom dashboards often take 4 to 8 weeks. Large web applications are planned in phases, with dates agreed in writing.'],
    ['Should I use a website builder or hire a web developer?', 'A builder is fine for a quick personal page. A developer is worth it when the website has to win customers: a design made for your brand, faster loading, better search visibility, and features such as bookings, payments or a dashboard that builders handle poorly or charge extra for each month.'],
    ['What pages does a small business website need?', 'Most need a home page, a page for each main service or product range, an about page, a contact page with a map and WhatsApp, and a page for reviews or past work. A blog or guides section helps you show up in Google for the questions your customers ask.'],
  ]],
  ['3d', 'Modern & 3D websites', 'What immersive websites are, and when they are worth it.', [
    ['What is a 3D website?', 'A 3D website uses real-time 3D graphics in the browser (with technologies such as WebGL and Three.js) so visitors can rotate a product, walk through a space or watch scenes react as they scroll. Done well, it feels like an app or a brand film rather than a page of text and photos.'],
    ['Do 3D and animated websites load slowly?', 'They don\'t have to. Models are compressed, loaded only when they are about to appear, and replaced with a still image on slow phones or when a visitor prefers reduced motion. The rest of the page stays light, so it can still load quickly and score well on Core Web Vitals.'],
    ['Are 3D websites good for SEO?', 'Yes, if they are built properly. Search engines read the text, headings and structured data, not the 3D scene. A good immersive site keeps real text on the page, fast loading and clear page titles, and uses 3D as an extra layer on top.'],
    ['Which businesses benefit most from an immersive website?', 'Brands where the look sells: fashion, beauty, furniture, real estate, cars, hospitality, events and product launches. A rotating product, a 3D floor plan or a scroll-driven story keeps visitors on the page longer and makes the brand feel premium.'],
    ['What makes a website feel modern?', 'Bold typography, large high-quality photography, smooth scrolling and motion that responds to the visitor, a clear layout on phones first, and fast loading. Modern also means easy to update, accessible to everyone and ready for AI search.'],
  ]],
  ['2027', 'Websites in 2027', 'What is changing, and what still matters.', [
    ['Do I still need a website in 2027 if I am active on social media?', 'Yes. Social platforms decide who sees your posts and can change the rules at any time. A website is the one place you own: it appears in Google and AI answers, takes bookings and payments, and gives customers a trustworthy place to check you out before they call.'],
    ['What are the web design trends for 2027?', 'Immersive 3D and scroll-driven storytelling, bold editorial typography, rich real photography over stock images, AI-powered search and chat on the site, personalised content, and pages built to load instantly on phones. Underneath it all: clear structure that both people and AI can understand.'],
    ['How do I get my website found in AI search like ChatGPT, Gemini or Google AI Overviews?', 'Answer the real questions your customers ask in plain language, keep your business details consistent everywhere, add structured data (such as Organization, Service and FAQ), build genuine reviews and mentions, and keep pages fast and crawlable. This is often called AEO or GEO, and it builds on good SEO.'],
    ['How often should I redesign my website?', 'Most businesses refresh the design every 2 to 4 years, and update content every month. Redesign sooner if the site is slow, hard to use on a phone, hard for you to update, or no longer matches your brand or prices.'],
  ]],
  ['uae', 'Websites in the UAE', 'Languages, domains and payments for businesses in Dubai, Abu Dhabi and across the Emirates.', [
    ['Do I need an Arabic version of my website in the UAE?', 'Not always, but it helps if many of your customers prefer Arabic or you work with government and larger local companies. A proper bilingual website has Arabic written by a person, a mirrored right-to-left layout, and separate pages so each language can rank in search.'],
    ['Can I get a .ae domain for my business?', 'Yes. .ae domains are registered through accredited registrars and need UAE details, usually a trade licence for companies. Many UAE businesses use a .com, or own both and point one to the other. We connect whichever you choose.'],
    ['How can I accept online payments on a UAE website?', 'Use a payment gateway that works in the UAE, such as Network International, Telr, Stripe or Ziina. The gateway handles card details on its own secure page, so your website never stores them. Most need a trade licence and a business bank account to approve you.'],
    ['Do you build websites for businesses in Dubai and Abu Dhabi?', 'Yes. GRIT Technologies is based in the UAE and builds for businesses across the Emirates and worldwide. We can meet online or arrange a call at a time that suits you.'],
  ]],
  ['grit', 'Working with GRIT', 'Ownership, hosting, updates and support.', SERVICE_FAQS.websites.filter(([q]) => !/^How long/.test(q))],
];

const usd = n => '$' + n.toLocaleString('en-US');
// Full-size widths of the images (the -800 copies are 800 wide).
const WIDTH = { pkg: 1376, cat: 1200, 'hero-scene': 1200, 'build-divider': 1584, 'care-plans': 1584, 'dashboard-hero': 1264, 'cta-studio': 1376, 'dashboard-detail': 1600 };
const HEIGHT = { pkg: 768, cat: 896, 'hero-scene': 896, 'build-divider': 672, 'care-plans': 672, 'dashboard-hero': 848, 'cta-studio': 768, 'dashboard-detail': 900 };
const dim = (map, name) => map[name] || map[name.split('-')[0]];
const pic = (name, alt, sizes, cls = '', eager = false) =>
  `<img src="${M}/${name}.webp${V}" srcset="${M}/${name}-800.webp${V} 800w, ${M}/${name}.webp${V} ${dim(WIDTH, name)}w" sizes="${sizes}" width="${dim(WIDTH, name)}" height="${dim(HEIGHT, name)}" alt="${alt}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" class="${cls}" />`;

export function websitesBody({ esc, ico, crumb }) {
  const tick = ico('i-check', 'ico');
  const cell = v => v === true ? `<span class="ws-yes" aria-label="Included">${tick}</span>` : v === false ? '<span class="ws-no" aria-label="Not included">—</span>' : `<span class="ws-txt">${esc(v)}</span>`;

  const pkgTile = (p, i) => `
        <article class="ws-pkg ws-pkg--${p.tone}" id="pkg-${p.key}" data-rv style="--rd:${i * 90}ms">
          <div class="ws-pkg__art">${pic('pkg-' + p.key, `Example ${p.name} package websites`, p.tone === 'growth' || p.tone === 'ent' ? '(min-width: 1024px) 58vw, 100vw' : '(min-width: 1024px) 42vw, 100vw')}
            ${p.pick ? '<span class="ws-pkg__flag">Recommended</span>' : ''}</div>
          <div class="ws-pkg__body">
            <div class="ws-pkg__head">
              <div><span class="ws-pkg__n">Package ${p.n}</span><h3 class="ws-pkg__name">${p.name}</h3></div>
              <div class="ws-pkg__price">${p.from ? '<small>From</small>' : ''}<b>${usd(p.price)}</b><span>${p.per}</span></div>
            </div>
            <p class="ws-pkg__desc">${esc(p.desc)}</p>
            <ul class="ws-pkg__inc">${p.inc.map((x, j) => `<li${j === 0 && i ? ' class="is-base"' : ''}>${tick}<span>${esc(x)}</span></li>`).join('')}</ul>
            <dl class="ws-pkg__meta">${p.meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
            <a href="#enquire" class="mt-btn ${p.pick || p.tone === 'ent' ? 'mt-btn--primary' : ''} ws-pkg__cta" data-pick-package="${p.key}">${p.cta} →</a>
          </div>
        </article>`;

  // What each step up adds (the inclusions minus "Everything in …").
  const ups = PACKAGES.slice(1).map((p, i) => [PACKAGES[i], p, p.inc.slice(1)]);

  return `${crumb('Services', '/services/', 'Websites')}

    <!-- HERO -->
    <section class="ws-hero" aria-labelledby="ws-title">
      <div class="ws-hero__copy">
        <span class="ws-eyebrow">GRIT Technologies <i>/</i> Web Development</span>
        <h1 id="ws-title" class="ws-display">Your business isn't a template. <span>Your website shouldn't be either.</span></h1>
        <p class="ws-hero__lead">We design and build digital experiences around your business, your customers and what you want to achieve. From a simple business website to a complete digital platform.</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="#packages" class="mt-btn mt-btn--primary">Explore Packages →</a>
          <a href="#enquire" class="mt-btn" data-pick-package="">Discuss a Project</a>
        </div>
        <ul class="ws-hero__facts">
          <li><b>From $99</b><span>one-time fee</span></li>
          <li><b>100%</b><span>bespoke design</span></li>
          <li><b>Yours</b><span>you own the site</span></li>
        </ul>
      </div>
      <figure class="ws-hero__shot">${pic('hero-scene', 'A laptop, tablet and phone showing bold, modern websites', '(min-width: 1024px) 46vw, 100vw', '', true)}</figure>
    </section>

    <!-- WHAT WE BUILD -->
    <section id="build" class="ws-sec" aria-labelledby="ws-build-h">
      <header class="ws-sec__head" data-rv>
        <span class="ws-kicker">01 // What we build</span>
        <h2 id="ws-build-h" class="ws-h2">Whatever your business runs on, we build it.</h2>
        <p class="ws-sec__sub">Seven kinds of projects we take on. Every one is planned and designed from scratch for the business behind it.</p>
      </header>
      <div class="ws-show" data-ws-show>
        <div class="ws-show__list" role="tablist" aria-label="Types of websites">
          ${CATS.map(([k, n], i) => `<button type="button" role="tab" id="ws-tab-${k}" aria-controls="ws-panel" aria-selected="${i ? 'false' : 'true'}" tabindex="${i ? '-1' : '0'}" data-cat="${k}"><span class="ws-show__n">${String(i + 1).padStart(2, '0')}</span><span class="ws-show__name">${n}</span><span class="ws-show__arrow" aria-hidden="true">→</span></button>`).join('')}
        </div>
        <div class="ws-show__stage" id="ws-panel" role="tabpanel" aria-labelledby="ws-tab-${CATS[0][0]}" aria-live="polite">
          <div class="ws-show__frames">
            ${CATS.map(([k, n], i) => `<figure class="ws-show__frame${i ? '' : ' is-on'}" data-frame="${k}">${pic('cat-' + k, `Example of a ${n.toLowerCase()} project`, '(min-width: 1024px) 56vw, 100vw')}</figure>`).join('')}
          </div>
          ${CATS.map(([k, n, line, feats], i) => `<div class="ws-show__info${i ? '' : ' is-on'}" data-info="${k}"${i ? ' hidden' : ''}>
            <h3 class="ws-show__title">${n}</h3><p>${esc(line)}</p>
            <ul class="ws-chips">${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>`).join('')}
          <p class="ws-note">Examples are illustrations of the kind of work we do, not ready-made themes.</p>
        </div>
      </div>
    </section>

    <figure class="ws-band" data-rv>${pic('build-divider', 'One website shown on a monitor, laptop, tablet and phone', '(min-width: 1280px) 1216px, 100vw')}</figure>

    <!-- PACKAGES -->
    <section id="packages" class="ws-sec" aria-labelledby="ws-pkg-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">02 // Packages</span>
        <h2 id="ws-pkg-h" class="ws-h2">Four ways to start. One-time fees, no surprises.</h2></div>
        <p class="ws-sec__sub">All prices are in USD and paid once for development. Pick the closest fit; we'll confirm the scope with you before any work begins.</p>
      </header>
      <div class="ws-pkgs">
        ${PACKAGES.map(pkgTile).join('')}
      </div>
      <p class="ws-note mt-6">* Monthly creatives run while an included support month or a monthly care plan is active. They are a recurring service, not a permanent part of the one-time fee.</p>
    </section>

    <!-- COMPARE -->
    <section id="compare" class="ws-sec" aria-labelledby="ws-cmp-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">03 // Compare packages</span>
        <h2 id="ws-cmp-h" class="ws-h2">See exactly what changes as you move up.</h2></div>
        <div class="ws-up" data-ws-up>
          <span class="mt-label block mb-3">What each step up adds</span>
          <div class="mt-seg" role="tablist" aria-label="Upgrade step">
            ${ups.map(([a, b], i) => `<button type="button" role="tab" aria-selected="${i ? 'false' : 'true'}" data-up="${i}">${a.name} → ${b.name}</button>`).join('')}
          </div>
        </div>
      </header>
      <div class="ws-upgrade" data-rv>
        ${ups.map(([a, b, adds], i) => `<div class="ws-upgrade__panel" data-up-panel="${i}"${i ? ' hidden' : ''}>
          <div class="ws-upgrade__from"><span class="mt-label">From</span><b>${a.name}</b><span>${usd(a.price)}</span></div>
          <div class="ws-upgrade__arrow" aria-hidden="true">→</div>
          <div class="ws-upgrade__to"><span class="mt-label">To</span><b>${b.name}</b><span>${b.from ? 'from ' : ''}${usd(b.price)}</span></div>
          <ul class="ws-upgrade__adds">${adds.map(x => `<li><i>+</i>${esc(x)}</li>`).join('')}</ul>
        </div>`).join('')}
      </div>
      <div class="ws-cmp" data-rv data-ws-cmp data-show="growth">
        <div class="ws-cmp__pick" role="group" aria-label="Package to show">
          <span class="mt-label">Show</span>
          ${PACKAGES.map(p => `<button type="button" data-cmp-pick="${p.key}" aria-pressed="${p.pick ? 'true' : 'false'}" class="ws-cmp__pickbtn ws-cmp__pickbtn--${p.tone}">${p.name}</button>`).join('')}
        </div>
        <div class="ws-cmp__head" aria-hidden="true"><span></span>${PACKAGES.map(p => `<span class="ws-cmp__col ws-cmp__col--${p.tone}" data-col="${p.key}">${p.name}<small>${p.from ? 'from ' : ''}${usd(p.price)}</small></span>`).join('')}</div>
        ${COMPARE.map(([group, ic, rows], gi) => `
        <details class="ws-cmp__group"${gi < 2 ? ' open' : ''}>
          <summary><span class="ws-cmp__gname">${ico(ic, 'ico')}${group}</span><span class="ws-cmp__count">${rows.length} features</span></summary>
          <div class="ws-cmp__rows" role="table" aria-label="${group}">
            <div class="sr-only" role="row"><span role="columnheader">Feature</span>${PACKAGES.map(p => `<span role="columnheader">${p.name}</span>`).join('')}</div>
            ${rows.map(([name, ...v]) => `<div class="ws-cmp__row" role="row"><span class="ws-cmp__feat" role="rowheader">${esc(name)}</span>${v.map((x, j) => `<span role="cell" data-col="${PACKAGES[j].key}">${cell(x)}</span>`).join('')}</div>`).join('')}
          </div>
        </details>`).join('')}
        <div class="ws-cmp__foot"><span></span>${PACKAGES.map(p => `<span data-col="${p.key}"><a href="#enquire" class="mt-btn mt-btn--sm ${p.pick ? 'mt-btn--primary' : ''}" data-pick-package="${p.key}">${p.tone === 'ent' ? 'Get a quote' : 'Choose'}<span class="sr-only"> ${p.name}</span></a></span>`).join('')}</div>
      </div>
    </section>

    <!-- DASHBOARD -->
    <section id="dashboard" class="ws-sec ws-dash" aria-labelledby="ws-dash-h">
      <div class="ws-dash__copy" data-rv>
        <span class="ws-kicker">04 // Admin dashboard</span>
        <h2 id="ws-dash-h" class="ws-h2">Your website. Your content. Your control.</h2>
        <p class="ws-sec__sub">Growth, Professional and Enterprise packages come with an admin dashboard built for your business, so everyday changes don't need a developer.</p>
        <ul class="ws-dash__can">
          ${[['i-theme', 'Upload and manage images'], ['i-bag', 'Add and edit products or services'], ['i-file', 'Publish blog posts'], ['i-web', 'Update website content'], ['i-mail', 'Manage enquiries'], ['i-grid', 'Manage your business information']].map(([ic, t]) => `<li>${ico(ic, 'ico')}<span>${t}</span></li>`).join('')}
        </ul>
        <p class="ws-note">The Launch package is a static website and does not include a dashboard.</p>
      </div>
      <div class="ws-dash__visuals" data-rv>
        <figure class="ws-dash__shot" data-tilt>${pic('dashboard-hero', 'An admin dashboard on a tablet and laptop: products, enquiries and sales at a glance', '(min-width: 1024px) 50vw, 100vw')}</figure>
        <figure class="ws-dash__shot ws-dash__shot--2" data-tilt>${pic('dashboard-detail', 'Editing a product on a phone and writing a blog post on a tablet in the admin dashboard', '(min-width: 1024px) 38vw, 100vw')}</figure>
      </div>
    </section>

    <!-- CARE PLANS -->
    <section id="care" class="ws-sec" aria-labelledby="ws-care-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">05 // Monthly care plans</span>
        <h2 id="ws-care-h" class="ws-h2">Your website doesn't stop at launch.</h2></div>
        <p class="ws-sec__sub">We can take care of the technical side while you focus on running your business. Optional and billed monthly.</p>
      </header>
      <figure class="ws-band ws-band--care" data-rv>${pic('care-plans', 'A website health centre on a laptop and phone: uptime, security and backups', '(min-width: 1280px) 1216px, 100vw')}</figure>
      <div class="ws-care">
        ${CARE.map((c, i) => `
        <article class="ws-plan" id="care-${c.key}" data-rv style="--rd:${i * 80}ms">
          <div class="ws-plan__top"><span class="ws-plan__n">${String(i + 1).padStart(2, '0')}</span><h3>${c.name}</h3><p>${c.line}</p></div>
          <div class="ws-plan__price"><b>${usd(c.price)}</b><span>/ month</span></div>
          <div class="ws-plan__lists">
            <div><span class="mt-label block mb-2">Included</span><ul class="ws-plan__inc">${c.inc.map(x => `<li>${tick}<span>${esc(x)}</span></li>`).join('')}</ul></div>
            <div><span class="mt-label block mb-2">Not included</span><ul class="ws-plan__exc">${c.exc.map(x => `<li><i aria-hidden="true">×</i><span>${esc(x)}</span></li>`).join('')}</ul></div>
          </div>
          <a href="#enquire" class="mt-btn mt-btn--sm ws-plan__cta" data-pick-care="${c.key}">Choose ${c.name} →</a>
        </article>`).join('')}
      </div>
      <div class="ws-terms" data-rv>
        <div>${ico('i-check', 'ico')}<p><b>Optional.</b> Maintenance is only included where a package says so. Every other plan is a choice, not a requirement.</p></div>
        <div>${ico('i-lock', 'ico')}<p><b>A fair monthly allowance.</b> Updates, support and creatives follow an allowance we agree with you upfront. Nothing is unlimited.</p></div>
        <div>${ico('i-file', 'ico')}<p><b>Billed separately:</b> domain renewals, hosting overages, paid third-party services and major new features.</p></div>
        <div>${ico('i-auto', 'ico')}<p><b>Recurring, not permanent.</b> Monthly creative services are a subscription. They are not part of the one-time development fee.</p></div>
      </div>
    </section>

    <!-- PROCESS -->
    <section id="process" class="ws-sec" aria-labelledby="ws-proc-h">
      <header class="ws-sec__head" data-rv>
        <span class="ws-kicker">06 // How we work</span>
        <h2 id="ws-proc-h" class="ws-h2">From the first call to the day it goes live, and after.</h2>
      </header>
      <ol class="ws-steps" data-ws-steps>
        ${STEPS.map(([n, t], i) => `<li class="ws-step" data-rv style="--rd:${i * 70}ms"><span class="ws-step__n">${String(i + 1).padStart(2, '0')}</span><h3>${n}</h3><p>${t}</p></li>`).join('')}
      </ol>
    </section>

    <!-- GUIDE + FAQ -->
    <section id="faq" class="ws-sec" aria-labelledby="ws-faq-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">07 // Website guide &amp; FAQ</span>
        <h2 id="ws-faq-h" class="ws-h2">Everything you wanted to ask about building a website.</h2></div>
        <p class="ws-sec__sub">How websites are built, what they cost in the UAE, what modern and 3D websites can do, and what matters for websites in 2027. Can't find it? Ask in the form below.</p>
      </header>
      <div class="ws-guide" data-ws-guide>
        <nav class="ws-guide__nav" aria-label="Question topics">
          <label class="ws-guide__search"><span class="sr-only">Search questions</span>${ico('i-search', 'ico')}<input type="search" placeholder="Search questions" data-guide-q autocomplete="off" /></label>
          ${GUIDE.map(([id, name, , qa], i) => `<a href="#faq-${id}" class="ws-guide__tab${i ? '' : ' is-on'}" data-guide-tab="${id}"><span>${esc(name)}</span><small>${qa.length}</small></a>`).join('')}
        </nav>
        <div class="ws-guide__body">
          ${GUIDE.map(([id, name, intro, qa]) => `
          <div class="ws-guide__group" id="faq-${id}" data-guide-group>
            <h3 class="ws-guide__h">${esc(name)}</h3>
            <p class="ws-guide__intro">${esc(intro)}</p>
            ${qa.map(([q, a]) => `<details class="ws-q" data-q><summary><h4>${esc(q)}</h4></summary><div class="ws-q__a"><p>${esc(a)}</p></div></details>`).join('')}
          </div>`).join('')}
          <p class="ws-guide__none" data-guide-none hidden>No question matches that. Ask us in the form below and we'll answer it.</p>
        </div>
      </div>
    </section>

    <!-- FINAL CTA + ENQUIRY -->
    <section id="enquire" class="ws-sec ws-enq" aria-labelledby="ws-enq-h">
      <div class="ws-enq__copy" data-rv>
        <span class="ws-kicker">08 // Start a project</span>
        <h2 id="ws-enq-h" class="ws-display ws-display--md">Have something in mind? <span>Let's build it.</span></h2>
        <p class="ws-sec__sub">Tell us a little about your business and what you're looking to create. We'll help you figure out the right approach.</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="#ws-form" class="mt-btn mt-btn--primary" data-focus-form>Start a Project →</a>
          <a href="#ws-form" class="mt-btn" data-pick-meet="call">Schedule a Call</a>
        </div>
        <figure class="ws-shot">${pic('cta-studio', 'A website taking shape, from wireframe to finished design', '(min-width: 1024px) 40vw, 100vw')}</figure>
        <div class="ws-enq__hint">${ico('i-voice', 'ico')}<p>Not sure which package is right for you? Tell us what you're planning, and we'll help you figure it out.</p></div>
        <ul class="ws-enq__direct">
          <li><a href="mailto:hello@grittech.io">${ico('i-mail', 'ico')}hello@grittech.io</a></li>
          <li><a href="https://wa.me/971545605512" target="_blank" rel="noopener">${ico('i-phone', 'ico')}WhatsApp +971 54 560 5512</a></li>
        </ul>
      </div>
      <div class="mt-plate ws-form-wrap" data-rv>
        <form id="ws-form" class="ws-form" novalidate>
          <div class="ws-form__grid">
            <div><label for="w-name" class="mt-label block mb-2">Name *</label><input id="w-name" name="name" required autocomplete="name" maxlength="120" class="mt-input" placeholder="Your name" /></div>
            <div><label for="w-biz" class="mt-label block mb-2">Business name</label><input id="w-biz" name="business" autocomplete="organization" maxlength="120" class="mt-input" placeholder="Your business" /></div>
            <div><label for="w-email" class="mt-label block mb-2">Email *</label><input id="w-email" name="email" type="email" required autocomplete="email" maxlength="200" class="mt-input" placeholder="you@business.com" /></div>
            <div><label for="w-phone" class="mt-label block mb-2">Phone / WhatsApp</label><input id="w-phone" name="phone" type="tel" autocomplete="tel" maxlength="40" class="mt-input" placeholder="+971 …" /></div>
            <div><label for="w-pkg" class="mt-label block mb-2">Package</label>
              <select id="w-pkg" name="package" class="mt-input">
                <option value="">Not sure yet</option>
                ${PACKAGES.map(p => `<option value="${p.key}">${p.name} · ${p.from ? 'from ' : ''}${usd(p.price)}</option>`).join('')}
              </select></div>
            <div><label for="w-care" class="mt-label block mb-2">Monthly care plan</label>
              <select id="w-care" name="care" class="mt-input">
                <option value="">No care plan / decide later</option>
                ${CARE.map(c => `<option value="${c.key}">${c.name} · ${usd(c.price)}/month</option>`).join('')}
              </select></div>
            <div><label for="w-type" class="mt-label block mb-2">Business type</label>
              <select id="w-type" name="type" class="mt-input">
                ${['Choose one', 'Restaurant or café', 'Retail or online shop', 'Clinic or healthcare', 'Beauty or wellness', 'Real estate', 'Professional services', 'Education or training', 'Hospitality or travel', 'Creative or portfolio', 'Startup or tech', 'Other'].map((t, i) => `<option${i ? '' : ' value=""'}>${t}</option>`).join('')}
              </select></div>
            <div><label for="w-need" class="mt-label block mb-2">What do you need?</label>
              <select id="w-need" name="need" class="mt-input">
                ${['A new website', 'A redesign of my current website', 'An online store', 'A booking or reservation system', 'A business management platform', 'A custom web application', 'Not sure yet'].map(t => `<option>${t}</option>`).join('')}
              </select></div>
          </div>
          <div><label for="w-msg" class="mt-label block mb-2">Additional requirements</label><textarea id="w-msg" name="message" rows="4" maxlength="3000" class="mt-input" placeholder="Pages, features, examples you like, timeline, anything that helps."></textarea></div>
          <fieldset class="ws-meet">
            <legend class="mt-label mb-2">How should we get back to you?</legend>
            <div class="ws-meet__opts">
              ${[['email', 'i-mail', 'Email reply'], ['call', 'i-phone', 'Phone / WhatsApp call'], ['meeting', 'i-globe', 'Zoom or online meeting']].map(([v, ic, t], i) => `<label class="ws-meet__opt"><input type="radio" name="meet" value="${v}"${i ? '' : ' checked'} />${ico(ic, 'ico')}<span>${t}</span></label>`).join('')}
            </div>
            <div class="ws-meet__when" data-meet-when hidden><label for="w-when" class="mt-label block mb-2">Preferred day and time (with time zone)</label><input id="w-when" name="when" maxlength="120" class="mt-input" placeholder="e.g. Tuesday afternoon, Dubai time" /></div>
          </fieldset>
          <p class="ws-form__err" data-form-err role="alert" hidden></p>
          <button type="submit" class="w-full mt-btn mt-btn--primary">Send Enquiry →</button>
          <p class="ws-note text-center">We reply within 24 hours. No spam, no obligation.</p>
        </form>
        <div class="ws-done" data-form-done hidden tabindex="-1">
          <span class="mt-key !w-14 text-industrialLime">${tick}</span>
          <h3 class="ws-h2 !text-2xl">Thank you<span data-done-name></span>.</h3>
          <p class="text-softWhite/75" data-done-line>We have your enquiry and will reply within 24 hours.</p>
          <button type="button" class="mt-btn mt-btn--sm" data-form-again>Send another enquiry</button>
        </div>
      </div>
    </section>`;
}

// Structured data: the service with its packages and care plans as offers, plus the FAQ.
export function websitesLd(SITE) {
  const url = `${SITE}/services/websites/`;
  return [
    { '@type': 'Service', '@id': `${url}#service`, name: 'Website development', serviceType: 'Website development', description: WEB_DESC, url,
      provider: { '@id': `${SITE}/#organization` }, image: SITE + WEB_OG.img,
      areaServed: [{ '@type': 'Country', name: 'United Arab Emirates' }, { '@type': 'Place', name: 'Worldwide' }],
      hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Website development packages and care plans', itemListElement: [
        ...PACKAGES.map(p => ({ '@type': 'Offer', name: `${p.name} website package`, description: p.desc, url: `${url}#pkg-${p.key}`, price: p.price, priceCurrency: 'USD',
          priceSpecification: { '@type': 'PriceSpecification', price: p.price, priceCurrency: 'USD', ...(p.from ? { minPrice: p.price } : {}) } })),
        ...CARE.map(c => ({ '@type': 'Offer', name: `${c.name} website care plan`, description: c.line, url: `${url}#care-${c.key}`, price: c.price, priceCurrency: 'USD',
          priceSpecification: { '@type': 'UnitPriceSpecification', price: c.price, priceCurrency: 'USD', unitText: 'MONTH' } })),
      ] } },
    { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: GUIDE.flatMap(g => g[3]).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
}
