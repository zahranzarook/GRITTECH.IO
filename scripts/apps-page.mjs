// Mobile app development service page (/services/mobile-apps/).
// Same layout and styles as the websites page (.ws- in src/main.css) and the same behaviour (src/websites-service.js).
// Pricing is a SUGGESTION awaiting Zahran's OK. Running costs (stores, servers, AI, maps, SMS, payments) stay on the client's own accounts.
// Demo images come from the app themes in the GRIT Market (bite. and GRIT Fit).
import { SERVICE_FAQS } from '../src/service-faqs.js';
import { pic as rpic } from './pic.mjs';

export const APP_TITLE = 'iOS & Android App Development from $299 | GRIT Technologies';
export const APP_DESC = 'iOS and Android apps for businesses: bring any idea for a quote, or launch fast with fixed-price packages from $299. Ordering, booking, loyalty and more.';
export const APP_OG = { img: '/media/mobile-apps-3.webp', alt: 'Four phones showing food, fitness, salon and delivery apps by GRIT Technologies' };

// The open option (any idea, quoted after a short brief) comes first on the page; these are the faster fixed-price routes.
// price: null shows "Price coming" until a price is set.
export const APP_PACKAGES = [
  { key: 'app-theme', n: '01', name: 'Theme App', price: 299, per: 'One-time', img: '/media/app-themes-1.webp',
    desc: 'The fastest way to launch. One of our app themes, rebuilt in your brand with your content.',
    inc: ['iOS and Android app', 'A GRIT app theme of your choice', 'Your logo, colours and content', 'Up to 5 screens', 'Call, WhatsApp and contact buttons', 'Published to the stores in your name'],
    meta: [['Design', 'Based on a GRIT app theme.'], ['Backend', 'None needed: no running costs.'], ['Support', '14 days after launch.']],
    cta: 'Choose Theme App' },
  { key: 'app-business', n: '02', name: 'Business App', price: 999, per: 'One-time', pick: true, img: '/media/mobile-apps-1.webp',
    desc: 'For businesses that take orders, bookings or memberships in the app.',
    inc: ['Everything in Theme App', 'Design tailored to your brand', 'User accounts and login', 'Bookings or ordering', 'Push notifications', 'Basic admin dashboard', 'Analytics', 'Backend set up on your own account'],
    meta: [['Design', 'Theme or custom, tailored to you.'], ['Admin dashboard', 'Basic dashboard.'], ['Support', '30 days after launch.']],
    cta: 'Choose Business App' },
  { key: 'app-custom', n: '03', name: 'Custom App', price: 2499, per: 'Starting price', from: true, img: '/media/store/grit-fit-app-1.webp', w: 1600, h: 900,
    desc: 'Your own app, designed from scratch, with the features your business runs on.',
    inc: ['Everything in Business App', 'Custom UI/UX design', 'In-app payments', 'Loyalty, rewards or subscriptions', 'Integrations with your systems', 'AI features on your own AI account', 'Advanced admin dashboard'],
    meta: [['Design', 'Fully custom.'], ['Admin dashboard', 'Advanced dashboard.'], ['Support', '30 days after launch.']],
    cta: 'Choose Custom App' },
];

// Monthly app care: optional, billed monthly, a fair allowance (never unlimited). Anything bigger is quoted.
export const APP_CARE = [
  { key: 'app-care', name: 'App Care', price: 29, line: 'Someone watching your app, and on call when you need us.',
    inc: ['App monitoring and crash alerts', 'Ongoing consultation', 'Small changes and feature requests that need no paid services', 'Store account and renewal reminders'],
    exc: ['Yearly iOS and Android updates', 'Features that add running costs', 'Big new features (quoted)'] },
  { key: 'app-growth', name: 'App Growth', price: 99, line: 'Your app kept current and growing every month.', pick: true,
    inc: ['Everything in App Care', 'Yearly iOS and Android updates', 'Keeping the store listings compliant', 'Small fixes and content changes', 'A small monthly feature allowance', 'Store listing improvements', 'Priority support', 'Monthly report'],
    exc: ['Big new features (quoted)', 'AI, server, SMS and maps usage'] },
];

// What the client pays for directly, on their own accounts, so no surprise bills land on either side.
const BILLED = [
  ['i-app', 'App store accounts', 'Your app is published in your name, as an individual or a business. We help you set up the accounts and get it live. Apple $99 a year, Google Play $25 once.'],
  ['i-grid', 'Servers and database', 'Hosted on your own account (for example Firebase). Small apps often fit the free tier.'],
  ['i-auto', 'AI, maps, SMS and payments', 'Usage-based services run on your own keys and accounts, with spending limits set. We never resell usage.'],
  ['i-file', 'New features later', 'Anything beyond the agreed scope is quoted first, in writing.'],
];

// [key, name, line, features, image, w, h, alt]
const CATS = [
  ['ordering', 'Food Ordering & Delivery Apps', 'Menus customers love to scroll, a checkout that takes seconds, and live tracking from kitchen to door.', ['Menus & add-ons', 'Cart & checkout', 'Order tracking', 'Rider updates'],
    '/media/store/bite-app-1.webp', 1376, 774, 'The bite. food ordering app: a restaurant menu with offers on a phone'],
  ['booking', 'Booking & Appointment Apps', 'Salons, clinics, studios and classes. Customers pick a time, pay a deposit and get reminders, all in the app.', ['Live availability', 'Reminders', 'Deposits', 'Staff calendars'],
    '/media/mobile-apps-1.webp', 1376, 768, 'Three phones showing a booking app: treatments, a time picker and a calendar'],
  ['fitness', 'Fitness & Health Apps', 'Workouts, progress and goals that keep people coming back every day.', ['Workout plans', 'Progress tracking', 'Timers', 'Goals & streaks'],
    '/media/store/grit-fit-app-1.webp', 1600, 900, 'The GRIT Fit fitness app: activity rings, a workout timer and progress'],
  ['customer', 'Customer & Loyalty Apps', 'One app for your regulars: offers, rewards, orders and bookings, with push notifications to bring them back.', ['Rewards & points', 'Offers', 'Push notifications', 'Customer accounts'],
    '/media/mobile-apps-3.webp', 1376, 768, 'Four phones showing food, fitness, salon and delivery apps'],
  ['business', 'Internal Business Apps', 'Tools your team uses on the move: jobs, stock, check-ins and reports, connected to the systems you already use.', ['Bookings & payments', 'Notifications', 'Accounts & roles', 'Integrations'],
    '/media/mobile-apps-2.webp', 1376, 768, 'A phone surrounded by app features: bookings, payments, notifications and accounts'],
  ['mvp', 'Startup MVPs', 'Test your idea with real users fast: from a sketch to a clickable prototype to a live app.', ['Product planning', 'Clickable prototype', 'Launch', 'Iterate'],
    '/media/mobile-apps-4.webp', 1376, 768, 'An app idea from paper sketch to prototype to a live app on a phone'],
];

// App themes from the GRIT Market, shown as live demos.
const DEMOS = [
  ['bite.', 'Food ordering app', 'Browse restaurants, customise a dish, check out and track the rider.', '/demo/app-food/', '/market/app-themes/bite-food-app/', '/media/store/bite-app-1.webp', 1376, 774],
  ['GRIT Fit', 'Fitness tracker app', 'Activity rings, live workouts with timers, progress and goals.', '/demo/app-fitness/', '/market/app-themes/grit-fit-app/', '/media/store/grit-fit-app-2.webp', 1600, 900],
  ['Rishta', 'Matrimony app', 'Profiles, matches, proposals, private chat and premium plans, in four editions.', '/demo/app-matrimony/', '/market/app-themes/rishta-matrimony-app/', '/media/store/rishta-matrimony-app-2.webp', 1600, 900],
  ['Glow Room', 'Salon booking app', 'Salons, stylists, inspo boards, time slots, deposits and a loyalty card.', '/demo/app-salon/', '/market/app-themes/glow-room-salon-app/', '/media/store/glow-room-salon-app-1.webp', 1600, 900],
];

// Every app includes (from the service data).
const INCLUDED = [['i-app', 'iOS & Android'], ['i-check', 'App store submission'], ['i-user', 'User accounts'], ['i-voice', 'Push notifications'], ['i-search', 'Analytics'], ['i-grid', 'Admin dashboard']];

const STEPS = [
  ['Discovery', 'We define who the app is for and the few things it must do brilliantly.'],
  ['Clickable prototype', 'You tap through the app on your phone before any code is written.'],
  ['Plan & quote', 'Features, stages, timeline and price, agreed in writing.'],
  ['Build in stages', 'You test each stage as it’s ready, so there are no surprises.'],
  ['App store launch', 'We prepare the listing and help you publish to the App Store and Google Play, in your name.'],
  ['Improve', 'Optional updates and new features as your users grow.'],
];

export const APP_FAQ = SERVICE_FAQS['mobile-apps'];

const usd = n => '$' + n.toLocaleString('en-US');
const TONES = ['launch', 'growth', 'pro'];
const price = p => p.price == null ? '<b>Soon</b><span>Price coming</span>' : `${p.from ? '<small>From</small>' : ''}<b>${usd(p.price)}</b><span>${p.per}</span>`;

export function appsBody({ esc, ico, crumb }) {
  const tick = ico('i-check', 'ico');
  const pkgTile = (p, i) => `
        <article class="ws-pkg ws-pkg--${TONES[i]}" id="pkg-${p.key}" data-rv style="--rd:${i * 90}ms">
          <div class="ws-pkg__art">${rpic(p.img, `Example ${p.name} package apps`, { w: p.w || 1376, h: p.h || 768, sizes: '(min-width: 1024px) 33vw, 100vw' })}
            ${p.pick ? '<span class="ws-pkg__flag">Recommended</span>' : ''}</div>
          <div class="ws-pkg__body">
            <div class="ws-pkg__head">
              <div><span class="ws-pkg__n">Package ${p.n}</span><h3 class="ws-pkg__name">${p.name}</h3></div>
              <div class="ws-pkg__price">${price(p)}</div>
            </div>
            <p class="ws-pkg__desc">${esc(p.desc)}</p>
            <ul class="ws-pkg__inc">${p.inc.map((x, j) => `<li${j === 0 && i ? ' class="is-base"' : ''}>${tick}<span>${esc(x)}</span></li>`).join('')}</ul>
            <dl class="ws-pkg__meta">${p.meta.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
            <a href="#enquire" class="mt-btn ${p.pick ? 'mt-btn--primary' : ''} ws-pkg__cta" data-pick-package="${p.key}" data-pick-name="${esc(p.name)}">${p.cta} →</a>
          </div>
        </article>`;

  return `${crumb('Services', '/services/', 'Mobile Apps')}

    <!-- HERO -->
    <section class="ws-hero" aria-labelledby="ws-title">
      <div class="ws-hero__copy">
        <span class="ws-eyebrow">GRIT Technologies <i>/</i> App Development</span>
        <h1 id="ws-title" class="ws-display">Building an app is faster than ever. <span>Building the right one takes the right team.</span></h1>
        <p class="ws-hero__lead">Anyone can put an app together in a weekend now. Getting people to download it, use it and come back is the hard part. We structure it, plan it and design it to win your audience, for iOS and Android.</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="#start" class="mt-btn mt-btn--primary">Start with Your Idea →</a>
          <a href="#packages" class="mt-btn">See Fixed-Price Packages</a>
        </div>
        <ul class="ws-hero__facts">
          <li><b>iOS + Android</b><span>one project</span></li>
          <li><b>Prototype</b><span>before code</span></li>
          <li><b>Yours</b><span>you own the app</span></li>
        </ul>
      </div>
      <figure class="ws-hero__shot">${rpic('/media/mobile-apps-3.webp', APP_OG.alt, { w: 1376, h: 768, eager: true, sizes: '(min-width: 1024px) 46vw, 100vw' })}</figure>
    </section>

    <!-- WAYS TO START: open project first, then fixed-price packages -->
    <section id="start" class="ws-sec" aria-labelledby="ws-start-h">
      <header class="ws-sec__head" data-rv>
        <span class="ws-kicker">01 // Ways to start</span>
        <h2 id="ws-start-h" class="ws-h2">Bring any idea. Or pick a faster package.</h2>
      </header>
      <article class="mt-plate ws-open" data-rv>
        <figure class="ws-open__art">${rpic('/media/mobile-apps-4.webp', 'An app idea from paper sketch to prototype to a live app on a phone', { w: 1376, h: 768, sizes: '(min-width: 1024px) 50vw, 100vw' })}</figure>
        <div class="ws-open__body">
          <span class="ws-pkg__n">Open project · Any size</span>
          <h3 class="ws-display ws-display--md">Have an amazing idea? <span>Let's build it.</span></h3>
          <p class="ws-sec__sub">No fixed menu. Tell us what the app should do, who it’s for and when you need it. We’ll ask the right questions, then send a plan and a clear quote, priced to your scope.</p>
          <ul class="ws-chips">${['Your idea', 'Who it’s for', 'Key features', 'Timeline', 'Budget'].map(x => `<li>${x}</li>`).join('')}</ul>
          <div class="flex flex-col sm:flex-row gap-3 pt-2">
            <a href="#enquire" class="mt-btn mt-btn--primary" data-pick-package="" data-pick-name="Open project: my own idea">Get a Quote →</a>
            <a href="/market/app-themes/" class="mt-btn">Explore the Theme Gallery</a>
          </div>
          <p class="ws-note">Looking for inspiration? Browse our app themes, or start from one of them to launch faster.</p>
        </div>
      </article>
    </section>

    <section id="packages" class="ws-sec" aria-labelledby="ws-pkg-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">02 // Fixed-price packages</span>
        <h2 id="ws-pkg-h" class="ws-h2">Want it faster? Three packages, clear prices.</h2></div>
        <p class="ws-sec__sub">One-time fees in USD for design and development. Pick the closest fit and we’ll confirm the scope with you before any work begins.</p>
      </header>
      <div class="ws-pkgs ws-pkgs--3">
        ${APP_PACKAGES.map(pkgTile).join('')}
      </div>
      <div class="ws-terms" data-rv>
        ${BILLED.map(([ic, h, t]) => `<div>${ico(ic, 'ico')}<p><b>${h}.</b> ${t}</p></div>`).join('')}
      </div>
    </section>

    <!-- WHAT WE BUILD -->
    <section id="build" class="ws-sec" aria-labelledby="ws-build-h">
      <header class="ws-sec__head" data-rv>
        <span class="ws-kicker">03 // What we build</span>
        <h2 id="ws-build-h" class="ws-h2">Whatever your customers tap for, we build it.</h2>
        <p class="ws-sec__sub">Six kinds of apps we take on. Every one is planned and designed for the business behind it.</p>
      </header>
      <div class="ws-show" data-ws-show>
        <div class="ws-show__list" role="tablist" aria-label="Types of apps">
          ${CATS.map(([k, n], i) => `<button type="button" role="tab" id="ws-tab-${k}" aria-controls="ws-panel" aria-selected="${i ? 'false' : 'true'}" tabindex="${i ? '-1' : '0'}" data-cat="${k}"><span class="ws-show__n">${String(i + 1).padStart(2, '0')}</span><span class="ws-show__name">${n}</span><span class="ws-show__arrow" aria-hidden="true">→</span></button>`).join('')}
        </div>
        <div class="ws-show__stage" id="ws-panel" role="tabpanel" aria-labelledby="ws-tab-${CATS[0][0]}" aria-live="polite">
          <div class="ws-show__frames">
            ${CATS.map(([k, , , , src, w, h, alt], i) => `<figure class="ws-show__frame${i ? '' : ' is-on'}" data-frame="${k}">${rpic(src, alt, { w, h, sizes: '(min-width: 1024px) 56vw, 100vw' })}</figure>`).join('')}
          </div>
          ${CATS.map(([k, n, line, feats], i) => `<div class="ws-show__info${i ? '' : ' is-on'}" data-info="${k}"${i ? ' hidden' : ''}>
            <h3 class="ws-show__title">${n}</h3><p>${esc(line)}</p>
            <ul class="ws-chips">${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>`).join('')}
        </div>
      </div>
    </section>

    <!-- LIVE DEMOS -->
    <section id="demos" class="ws-sec" aria-labelledby="ws-demo-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">04 // Live demos</span>
        <h2 id="ws-demo-h" class="ws-h2">Tap through a real app, right in your browser.</h2></div>
        <p class="ws-sec__sub">These demos come from our app theme library. We can build your app from one of them, in your brand, or design one from scratch.</p>
      </header>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">${DEMOS.map(([name, kind, line, demo, theme, src, w, h], i) => `
        <article class="mt-plate p-2 space-y-4" data-rv style="--rd:${i * 90}ms">
          ${rpic(src, `${name} ${kind.toLowerCase()} demo by GRIT`, { w, h, cls: 'w-full aspect-video object-cover rounded-xl', sizes: '(min-width: 768px) 50vw, 100vw' })}
          <div class="px-4 pb-4 space-y-3">
            <span class="mt-label text-industrialLime block">${esc(kind)}</span>
            <h3 class="font-display font-bold text-2xl text-softWhite">${esc(name)}</h3>
            <p class="text-sm text-softWhite/75">${esc(line)}</p>
            <div class="flex flex-wrap gap-3 pt-1">
              <a href="${demo}" class="mt-btn mt-btn--primary mt-btn--sm">Open live demo →</a>
              <a href="#enquire" class="mt-btn mt-btn--sm" data-pick-package="" data-pick-name="${esc(`An app like ${name}`)}">Build an app like this</a>
              <a href="${theme}" class="mt-btn mt-btn--sm">See the theme</a>
            </div>
          </div>
        </article>`).join('')}
      </div>
    </section>

    <!-- CARE PLANS -->
    <section id="care" class="ws-sec" aria-labelledby="ws-care-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">05 // Monthly care</span>
        <h2 id="ws-care-h" class="ws-h2">Your app doesn't stop at launch.</h2></div>
        <p class="ws-sec__sub">Optional and billed monthly. Anything bigger than a plan covers, we quote first, in writing.</p>
      </header>
      <div class="ws-care ws-care--2">
        ${APP_CARE.map((c, i) => `
        <article class="ws-plan" id="care-${c.key}" data-rv style="--rd:${i * 80}ms">
          <div class="ws-plan__top"><span class="ws-plan__n">${String(i + 1).padStart(2, '0')}</span><h3>${c.name}</h3><p>${c.line}</p></div>
          <div class="ws-plan__price"><b>${usd(c.price)}</b><span>/ month</span></div>
          <div class="ws-plan__lists">
            <div><span class="mt-label block mb-2">Included</span><ul class="ws-plan__inc">${c.inc.map(x => `<li>${tick}<span>${esc(x)}</span></li>`).join('')}</ul></div>
            <div><span class="mt-label block mb-2">Not included</span><ul class="ws-plan__exc">${c.exc.map(x => `<li><i aria-hidden="true">×</i><span>${esc(x)}</span></li>`).join('')}</ul></div>
          </div>
          <a href="#enquire" class="mt-btn mt-btn--sm ${c.pick ? 'mt-btn--primary' : ''} ws-plan__cta" data-pick-package="" data-pick-name="${esc(c.name + ' care plan')}">Choose ${c.name} →</a>
        </article>`).join('')}
      </div>
    </section>

    <!-- EVERY APP INCLUDES -->
    <section id="included" class="ws-sec" aria-labelledby="ws-inc-h">
      <header class="ws-sec__head" data-rv>
        <span class="ws-kicker">06 // In every app</span>
        <h2 id="ws-inc-h" class="ws-h2">The parts every app needs, built in.</h2>
      </header>
      <ul class="grid grid-cols-2 lg:grid-cols-3 gap-3" data-rv>
        ${INCLUDED.map(([ic, t]) => `<li class="mt-row">${ico(ic, 'ico text-industrialLime')}<span class="font-display font-bold text-softWhite">${t}</span></li>`).join('')}
      </ul>
      <figure class="ws-band mt-8" data-rv>${rpic('/media/mobile-apps-2.webp', 'A phone surrounded by app features: bookings, payments, notifications and accounts', { w: 1376, h: 768, sizes: '(min-width: 1280px) 1216px, 100vw' })}</figure>
    </section>

    <!-- PROCESS -->
    <section id="process" class="ws-sec" aria-labelledby="ws-proc-h">
      <header class="ws-sec__head" data-rv>
        <span class="ws-kicker">07 // How we work</span>
        <h2 id="ws-proc-h" class="ws-h2">From the first sketch to the app store, and after.</h2>
      </header>
      <ol class="ws-steps" data-ws-steps>
        ${STEPS.map(([n, t], i) => `<li class="ws-step" data-rv style="--rd:${i * 70}ms"><span class="ws-step__n">${String(i + 1).padStart(2, '0')}</span><h3>${n}</h3><p>${t}</p></li>`).join('')}
      </ol>
    </section>

    <!-- FAQ -->
    <section id="faq" class="ws-sec" aria-labelledby="ws-faq-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">08 // FAQ</span>
        <h2 id="ws-faq-h" class="ws-h2">Everything you wanted to ask about building an app.</h2></div>
        <p class="ws-sec__sub">Can’t find it? Ask in the form below.</p>
      </header>
      <div class="space-y-3">
        ${APP_FAQ.map(([q, a]) => `<details class="ws-q" data-q><summary><h3 class="text-base">${esc(q)}</h3></summary><div class="ws-q__a"><p>${esc(a)}</p></div></details>`).join('')}
      </div>
    </section>

    <!-- FINAL CTA + ENQUIRY -->
    <section id="enquire" class="ws-sec ws-enq" aria-labelledby="ws-enq-h">
      <div class="ws-enq__copy" data-rv>
        <span class="ws-kicker">09 // Start a project</span>
        <h2 id="ws-enq-h" class="ws-display ws-display--md">Have an app in mind? <span>Let's build it.</span></h2>
        <p class="ws-sec__sub">Tell us who the app is for and what it should do. We’ll come back with a plan, a prototype idea and a clear quote.</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="#ws-flow" class="mt-btn mt-btn--primary" data-focus-form>Start a Project →</a>
          <a href="#ws-flow" class="mt-btn" data-pick-meet="call">Schedule a Call</a>
        </div>
        <figure class="ws-shot">${rpic('/media/mobile-apps-4.webp', 'An app idea from paper sketch to prototype to a live app on a phone', { w: 1376, h: 768, sizes: '(min-width: 1024px) 40vw, 100vw' })}</figure>
        <ul class="ws-enq__direct">
          <li><a href="mailto:hello@grittech.io">${ico('i-mail', 'ico')}hello@grittech.io</a></li>
          <li><a href="https://wa.me/971545605512" target="_blank" rel="noopener">${ico('i-phone', 'ico')}WhatsApp +971 54 560 5512</a></li>
        </ul>
      </div>
      <div class="mt-plate ws-form-wrap" data-rv>
        <!-- Guided enquiry flow (src/enquiry-flow.js); package buttons above add the package to the enquiry -->
        <div id="ws-flow" data-enquiry-flow data-need="app" data-label="App enquiry"></div>
      </div>
    </section>`;
}

// Structured data: the service (offers are added once packages have real prices) and the FAQ.
export function appsLd(SITE) {
  const url = `${SITE}/services/mobile-apps/`;
  const priced = APP_PACKAGES.filter(p => p.price != null);
  return [
    { '@type': 'Service', '@id': `${url}#service`, name: 'Mobile app development', serviceType: 'Mobile app development', description: APP_DESC, url,
      provider: { '@id': `${SITE}/#organization` }, image: SITE + APP_OG.img, areaServed: 'Worldwide',
      ...(priced.length ? { hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Mobile app packages', itemListElement: [...priced.map(p => ({ '@type': 'Offer', name: `${p.name} package`, description: p.desc, url: `${url}#pkg-${p.key}`, price: p.price, priceCurrency: 'USD', priceSpecification: { '@type': 'PriceSpecification', price: p.price, priceCurrency: 'USD', ...(p.from ? { minPrice: p.price } : {}) } })), ...APP_CARE.map(c => ({ '@type': 'Offer', name: `${c.name} plan`, description: c.line, url: `${url}#care-${c.key}`, price: c.price, priceCurrency: 'USD', priceSpecification: { '@type': 'UnitPriceSpecification', price: c.price, priceCurrency: 'USD', unitText: 'MONTH' } }))] } } : {}) },
    { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: APP_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
}
