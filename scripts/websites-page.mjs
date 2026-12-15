// Website development service page (/services/websites/).
// Content lives here; behaviour (category showcase, compare, prefill, form) in src/websites-service.js, styles under .ws- in src/main.css.
// Package and category images: public/media/services/websites/ (made by tools/web-service-art/render.mjs).
import { SERVICE_FAQS } from '../src/service-faqs.js';
const M = '/media/services/websites';
const V = '?v=2';  // bump when the images change

export const WEB_TITLE = 'Website Development Packages from $99 | GRIT Technologies';
export const WEB_DESC = 'Bespoke websites and web platforms built around your business. One-time packages from $99, optional monthly care plans, and a custom admin dashboard on selected packages.';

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

const usd = n => '$' + n.toLocaleString('en-US');
// Full-size widths of the images (the -800 copies are 800 wide).
const WIDTH = { pkg: 1376, cat: 1200, 'hero-scene': 1200, 'build-divider': 1584, 'care-plans': 1584, 'dashboard-hero': 1264, 'cta-studio': 1376 };
const pic = (name, alt, sizes, cls = '', eager = false) =>
  `<img src="${M}/${name}.webp${V}" srcset="${M}/${name}-800.webp${V} 800w, ${M}/${name}.webp${V} ${WIDTH[name] || WIDTH[name.split('-')[0]]}w" sizes="${sizes}" alt="${alt}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" class="${cls}" />`;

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
      <div class="ws-cmp" data-rv>
        <div class="ws-cmp__head" aria-hidden="true"><span></span>${PACKAGES.map(p => `<span class="ws-cmp__col ws-cmp__col--${p.tone}">${p.name}<small>${p.from ? 'from ' : ''}${usd(p.price)}</small></span>`).join('')}</div>
        ${COMPARE.map(([group, ic, rows], gi) => `
        <details class="ws-cmp__group"${gi < 2 ? ' open' : ''}>
          <summary><span class="ws-cmp__gname">${ico(ic, 'ico')}${group}</span><span class="ws-cmp__count">${rows.length} features</span></summary>
          <div class="ws-cmp__rows" role="table" aria-label="${group}">
            <div class="sr-only" role="row"><span role="columnheader">Feature</span>${PACKAGES.map(p => `<span role="columnheader">${p.name}</span>`).join('')}</div>
            ${rows.map(([name, ...v]) => `<div class="ws-cmp__row" role="row"><span class="ws-cmp__feat" role="rowheader">${esc(name)}</span>${v.map((x, j) => `<span role="cell" data-col="${PACKAGES[j].name}">${cell(x)}</span>`).join('')}</div>`).join('')}
          </div>
        </details>`).join('')}
        <div class="ws-cmp__foot"><span></span>${PACKAGES.map(p => `<a href="#enquire" class="mt-btn mt-btn--sm ${p.pick ? 'mt-btn--primary' : ''}" data-pick-package="${p.key}">${p.tone === 'ent' ? 'Get a quote' : 'Choose'}<span class="sr-only"> ${p.name}</span></a>`).join('')}</div>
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
        <figure class="ws-shot">${pic('dashboard-hero', 'An admin dashboard on a tablet and laptop', '(min-width: 1024px) 40vw, 100vw')}</figure>
      </div>
      <div class="ws-app" data-ws-app data-rv aria-label="Example admin dashboard" role="region">
        <div class="ws-app__bar"><i></i><i></i><i></i><span>admin.yourbusiness.com</span><em>Example</em></div>
        <div class="ws-app__main">
          <nav class="ws-app__nav" aria-label="Example dashboard sections">
            <b class="ws-app__brand">Okra<span>.</span></b>
            ${[['overview', 'i-grid', 'Overview'], ['products', 'i-bag', 'Products'], ['posts', 'i-file', 'Blog'], ['enquiries', 'i-mail', 'Enquiries'], ['media', 'i-theme', 'Media']].map(([k, ic, t], i) => `<button type="button" data-app="${k}" aria-pressed="${i ? 'false' : 'true'}">${ico(ic, 'ico')}<span>${t}</span></button>`).join('')}
          </nav>
          <div class="ws-app__view">
            <div data-app-view="overview">
              <h4>Good morning, Sara</h4>
              <div class="ws-app__kpis"><div><small>Visitors this week</small><b>2,418</b><em>+12%</em></div><div><small>New enquiries</small><b>18</b><em>+4</em></div><div><small>Orders</small><b>63</b><em>+9%</em></div></div>
              <div class="ws-app__chart" aria-hidden="true">${[38, 52, 44, 61, 58, 72, 66, 80, 74, 88, 83, 95].map(h => `<i style="--h:${h}%"></i>`).join('')}</div>
            </div>
            <div data-app-view="products" hidden>
              <h4>Products <button type="button" class="ws-app__add" tabindex="-1">+ Add product</button></h4>
              <table class="ws-app__table"><tbody>${[['Sourdough loaf', '$7.50', 'In stock'], ['Olive focaccia', '$9.00', 'In stock'], ['Seasonal tart', '$24.00', 'Pre-order'], ['Coffee beans 250g', '$14.00', 'Low stock']].map(([a, b, c]) => `<tr><td><i class="ws-app__thumb"></i>${a}</td><td>${b}</td><td><span class="ws-app__pill">${c}</span></td></tr>`).join('')}</tbody></table>
            </div>
            <div data-app-view="posts" hidden>
              <h4>Blog <button type="button" class="ws-app__add" tabindex="-1">+ New post</button></h4>
              <ul class="ws-app__posts">${[['How we bake our sourdough', 'Published'], ['Five breads for the weekend', 'Draft'], ['Meet our new pastry chef', 'Scheduled']].map(([a, b]) => `<li><i class="ws-app__thumb"></i><span>${a}</span><span class="ws-app__pill">${b}</span></li>`).join('')}</ul>
            </div>
            <div data-app-view="enquiries" hidden>
              <h4>Enquiries</h4>
              <ul class="ws-app__posts">${[['Catering for 40 people', 'Lina M.', 'New'], ['Wholesale bread order', 'Ahmed K.', 'Replied'], ['Birthday cake, Saturday', 'Priya S.', 'New']].map(([a, b, c]) => `<li><i class="ws-app__avatar">${b[0]}</i><span>${a}<small>${b}</small></span><span class="ws-app__pill">${c}</span></li>`).join('')}</ul>
            </div>
            <div data-app-view="media" hidden>
              <h4>Media <button type="button" class="ws-app__add" tabindex="-1">Upload</button></h4>
              <div class="ws-app__media">${Array.from({ length: 8 }, (_, i) => `<i style="--m:${i}"></i>`).join('')}</div>
            </div>
          </div>
        </div>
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

    <!-- FAQ -->
    <section id="faq" class="ws-sec grid grid-cols-1 lg:grid-cols-12 gap-10" aria-labelledby="ws-faq-h">
      <div class="lg:col-span-4 space-y-4" data-rv>
        <span class="ws-kicker">07 // Questions</span>
        <h2 id="ws-faq-h" class="ws-h2">Straight answers.</h2>
        <p class="ws-sec__sub">Anything else? Ask in the form below or see our <a href="/faq/" class="text-industrialLime hover:text-softWhite">guides &amp; FAQ</a>.</p>
      </div>
      <div class="lg:col-span-8 space-y-3">${WEB_FAQ.map(([q, a], i) => `
        <details class="mt-faq mt-well p-5"${i === 0 ? ' open' : ''}><summary><h3 class="font-display font-bold text-softWhite text-base">${esc(q)}</h3></summary><p class="text-sm sm:text-base text-softWhite/75 leading-relaxed pt-3">${esc(a)}</p></details>`).join('')}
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
      provider: { '@id': `${SITE}/#organization` }, areaServed: 'Worldwide',
      hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Website development packages and care plans', itemListElement: [
        ...PACKAGES.map(p => ({ '@type': 'Offer', name: `${p.name} website package`, description: p.desc, url: `${url}#pkg-${p.key}`,
          priceSpecification: { '@type': 'PriceSpecification', price: p.price, priceCurrency: 'USD', ...(p.from ? { minPrice: p.price } : {}) } })),
        ...CARE.map(c => ({ '@type': 'Offer', name: `${c.name} website care plan`, description: c.line, url: `${url}#care-${c.key}`,
          priceSpecification: { '@type': 'UnitPriceSpecification', price: c.price, priceCurrency: 'USD', unitText: 'MONTH' } })),
      ] } },
    { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: WEB_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
}
