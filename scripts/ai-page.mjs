// AI & automation service page (/services/ai-automation/).
// Same layout and styles as the websites and apps pages (.ws- in src/main.css) and the same behaviour (src/websites-service.js).
// Pricing is a SUGGESTION awaiting Zahran's OK. Usage costs (AI, WhatsApp, n8n hosting, SMS) stay on the client's own accounts.
import { SERVICE_FAQS } from '../src/service-faqs.js';
import { pic as rpic } from './pic.mjs';

export const AI_TITLE = 'AI Automation & Chatbots for Business from $149 | GRIT';
export const AI_DESC = 'AI chatbots, WhatsApp assistants and automated workflows that take repetitive work off your team. Bring any process for a quote, or start from $149.';
export const AI_OG = { img: '/media/ai-automation-2.webp', alt: 'An automation on four keys: an email arrives, AI reads it, sorts and replies, and updates the CRM' };

export const AI_PACKAGES = [
  { key: 'ai-workflow', n: '01', name: 'Workflow Setup', price: 149, per: 'One-time', img: '/media/store/ai-workflows-clinics-1.webp', w: 1600, h: 900,
    desc: 'One automation, set up and running. Start from one of our ready-made AI workflows, or a simple one of your own.',
    inc: ['One workflow, up to 5 steps', 'Set up on your own n8n (cloud or your server)', 'Connected to your email, sheets or CRM', 'Tested on your real data', 'Short handover video'],
    meta: [['Built on', 'n8n, on your account.'], ['Running costs', 'Yours, often free on small volumes.'], ['Support', '14 days after launch.']],
    cta: 'Choose Workflow Setup' },
  { key: 'ai-chatbot', n: '02', name: 'AI Chatbot', price: 499, per: 'One-time', pick: true, img: '/media/ai-automation-1.webp',
    desc: 'A website or WhatsApp assistant that knows your business and answers customers day and night.',
    inc: ['Website or WhatsApp chatbot', 'Trained on your services, prices and FAQs', 'Collects leads or books appointments', 'Hands over to a person when needed', 'Your brand’s tone of voice', 'Runs on your own AI account, with spending limits'],
    meta: [['Channels', 'Website or WhatsApp (both: quoted).'], ['Running costs', 'AI and WhatsApp usage, on your accounts.'], ['Support', '30 days after launch.']],
    cta: 'Choose AI Chatbot' },
  { key: 'ai-business', n: '03', name: 'Business Automation', price: 1499, per: 'Starting price', from: true, img: '/media/ai-automation-4.webp',
    desc: 'Several connected automations and a custom AI agent, built around how your team works.',
    inc: ['Process review of your team’s week', 'Several connected workflows', 'A custom AI agent for one job (sorting, research, follow-ups)', 'Reads invoices, forms and documents', 'Connected to your CRM, sheets and apps', 'Team training', 'Time-saved report'],
    meta: [['Built on', 'n8n and your AI account.'], ['Pilot', 'Tested on real work first.'], ['Support', '30 days after launch.']],
    cta: 'Choose Business Automation' },
];

export const AI_CARE = [
  { key: 'ai-care', name: 'Automation Care', price: 29, line: 'We keep an eye on it, and you can ask us anything.',
    inc: ['Monitoring and failure alerts', 'Ongoing consultation', 'Small tweaks that need no paid services', 'Fixes when an app you use changes'],
    exc: ['New workflows', 'Features that add running costs', 'Big changes (quoted)'] },
  { key: 'ai-growth', name: 'Automation Growth', price: 99, line: 'Your automations tuned and growing every month.', pick: true,
    inc: ['Everything in Automation Care', 'Chatbot answers updated as your business changes', 'Prompt and accuracy tuning', 'A small monthly allowance for new steps', 'Priority support', 'Monthly time-saved report'],
    exc: ['Big new automations (quoted)', 'AI, WhatsApp and hosting usage'] },
];

// What the client pays for directly, on their own accounts, so no surprise bills land on either side.
const BILLED = [
  ['i-auto', 'AI usage', 'On your own AI account (such as OpenAI, Anthropic or Google), with monthly spending limits set. We never resell usage.'],
  ['i-social', 'WhatsApp messages', 'The WhatsApp Business Platform charges per conversation, billed by Meta to your business account.'],
  ['i-grid', 'Automation hosting', 'n8n on your own server or n8n’s cloud plan. Small setups often run on a low-cost server.'],
  ['i-file', 'New automations later', 'Anything beyond the agreed scope is quoted first, in writing.'],
];

// [key, name, line, features, image, w, h, alt]
const CATS = [
  ['receptionist', 'AI Receptionist', 'Answers calls and WhatsApp messages, books appointments and passes on what needs a person. Our NYRA does exactly this.', ['Calls & WhatsApp', 'Bookings', 'After hours', 'Summaries'],
    '/media/products/nyra/overview.webp', 1376, 768, 'NYRA, the GRIT AI receptionist: a live call, bookings, WhatsApp and a daily summary'],
  ['chatbot', 'Website & WhatsApp Chatbots', 'Instant answers to the questions customers ask every day, in your tone, with a person one tap away.', ['Trained on your FAQs', 'Lead capture', 'Booking links', 'Human handover'],
    '/media/ai-automation-1.webp', 1376, 768, 'A phone where an AI assistant books an appointment in chat, next to a week calendar'],
  ['workflow', 'Workflow Automation', 'Connect your apps so work moves on its own: a new enquiry lands in your CRM, gets a reply and alerts the right person.', ['Email & forms', 'Sheets & CRM', 'Alerts', 'Follow-ups'],
    '/media/ai-automation-2.webp', 1376, 768, 'An automation on four keys: an email arrives, AI reads it, sorts and replies, and updates the CRM'],
  ['documents', 'Document & Data Automation', 'AI reads invoices, receipts and forms and files the data where it belongs. Hours of typing, gone.', ['Invoices & receipts', 'Forms', 'Data entry', 'Reports'],
    '/media/ai-automation-4.webp', 1376, 768, 'Before and after: a desk of paper invoices, then a laptop showing hours saved'],
  ['agents', 'Custom AI Agents', 'Assistants that do one job well for your team: research leads, sort requests, draft replies, chase follow-ups.', ['Research', 'Sorting', 'Drafting', 'Follow-ups'],
    '/media/store/ai-workflows-clinics-1.webp', 1600, 900, 'A clinic AI workflow: a new enquiry, an appointment reminder and a no-show follow-up'],
  ['private', 'Private, On-site AI', 'For sensitive data: AI that runs on your own machines, so documents never leave your business.', ['Runs locally', 'No data sharing', 'Your hardware', 'Team access'],
    '/media/ai-automation-3.webp', 1376, 768, 'AI automation set up for clinics, real estate, hotels and retail'],
];

// Ready-made things to try first.
const DEMOS = [
  ['NYRA', 'AI receptionist', 'Answers calls and WhatsApp, books appointments and sends you a summary. A monthly subscription, set up with your services and hours.', '/products/nyra/', 'Meet NYRA →', '/media/products/nyra/overview.webp', 1376, 768],
  ['AI Workflows', 'Ready-made n8n automations', 'Packs of automations by industry, each with a setup guide and sample data. Install one yourself, or let us set it up for $149.', '/market/ai-workflows/', 'Browse AI Workflows →', '/media/store/ai-workflows-clinics-1.webp', 1600, 900],
];

const INCLUDED = [['i-search', 'Process review'], ['i-check', 'Pilot on real work'], ['i-auto', 'Connection to your apps'], ['i-user', 'Team training'], ['i-lock', 'Your data, your accounts'], ['i-grid', 'Usage reports']];

const STEPS = [
  ['Find the bottleneck', 'We map where your team loses the most time each week.'],
  ['Pick the right fix', 'We recommend the simplest tool that solves it, AI or not.'],
  ['Pilot', 'A small test on real work, so you see results before committing.'],
  ['Roll out', 'We connect it to your systems and train your team.'],
  ['Measure & improve', 'We track time saved and keep tuning it.'],
];

export const AI_FAQ = SERVICE_FAQS['ai-automation'];

const usd = n => '$' + n.toLocaleString('en-US');
const TONES = ['launch', 'growth', 'pro'];
const price = p => p.price == null ? '<b>Soon</b><span>Price coming</span>' : `${p.from ? '<small>From</small>' : ''}<b>${usd(p.price)}</b><span>${p.per}</span>`;

export function aiBody({ esc, ico, crumb }) {
  const tick = ico('i-check', 'ico');
  const pkgTile = (p, i) => `
        <article class="ws-pkg ws-pkg--${TONES[i]}" id="pkg-${p.key}" data-rv style="--rd:${i * 90}ms">
          <div class="ws-pkg__art">${rpic(p.img, `Example of the ${p.name} package`, { w: p.w || 1376, h: p.h || 768, sizes: '(min-width: 1024px) 33vw, 100vw' })}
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

  return `${crumb('Services', '/services/', 'AI & Automation')}

    <!-- HERO -->
    <section class="ws-hero" aria-labelledby="ws-title">
      <div class="ws-hero__copy">
        <span class="ws-eyebrow">GRIT Technologies <i>/</i> AI &amp; Automation</span>
        <h1 id="ws-title" class="ws-display">AI can do the busywork. <span>The right team makes it work for your business.</span></h1>
        <p class="ws-hero__lead">Every week there’s a new AI tool. Knowing which job to hand over, connecting it to your apps and trusting the result is the hard part. We find the hours your team loses, automate them, and prove it with a pilot first.</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="#start" class="mt-btn mt-btn--primary">Automate a Process →</a>
          <a href="#packages" class="mt-btn">See Fixed-Price Packages</a>
        </div>
        <ul class="ws-hero__facts">
          <li><b>From $149</b><span>one-time setup</span></li>
          <li><b>Pilot</b><span>before roll-out</span></li>
          <li><b>Yours</b><span>your accounts, your data</span></li>
        </ul>
      </div>
      <figure class="ws-hero__shot">${rpic(AI_OG.img, AI_OG.alt, { w: 1376, h: 768, eager: true, sizes: '(min-width: 1024px) 46vw, 100vw' })}</figure>
    </section>

    <!-- WAYS TO START: open project first, then fixed-price packages -->
    <section id="start" class="ws-sec" aria-labelledby="ws-start-h">
      <header class="ws-sec__head" data-rv>
        <span class="ws-kicker">01 // Ways to start</span>
        <h2 id="ws-start-h" class="ws-h2">Bring any process. Or pick a faster package.</h2>
      </header>
      <article class="mt-plate ws-open" data-rv>
        <figure class="ws-open__art">${rpic('/media/ai-automation-3.webp', 'AI automation set up for clinics, real estate, hotels and retail', { w: 1376, h: 768, sizes: '(min-width: 1024px) 50vw, 100vw' })}</figure>
        <div class="ws-open__body">
          <span class="ws-pkg__n">Open project · Any process</span>
          <h3 class="ws-display ws-display--md">Something eating your team’s time? <span>Let's automate it.</span></h3>
          <p class="ws-sec__sub">No fixed menu. Tell us the job your team repeats every day and the apps you use. We’ll map it, suggest the simplest fix, AI or not, and send a clear quote.</p>
          <ul class="ws-chips">${['The task', 'How often', 'Apps you use', 'Who does it now', 'Budget'].map(x => `<li>${x}</li>`).join('')}</ul>
          <div class="flex flex-col sm:flex-row gap-3 pt-2">
            <a href="#enquire" class="mt-btn mt-btn--primary" data-pick-package="" data-pick-name="Open project: automate a process">Get a Quote →</a>
            <a href="/market/ai-workflows/" class="mt-btn">Explore Ready-Made Workflows</a>
          </div>
          <p class="ws-note">Looking for ideas? Browse our ready-made AI workflows by industry.</p>
        </div>
      </article>
    </section>

    <section id="packages" class="ws-sec" aria-labelledby="ws-pkg-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">02 // Fixed-price packages</span>
        <h2 id="ws-pkg-h" class="ws-h2">Want it faster? Three packages, clear prices.</h2></div>
        <p class="ws-sec__sub">One-time setup fees in USD. Pick the closest fit and we’ll confirm the scope with you before any work begins.</p>
      </header>
      <div class="ws-pkgs ws-pkgs--3">
        ${AI_PACKAGES.map(pkgTile).join('')}
      </div>
      <div class="ws-terms" data-rv>
        ${BILLED.map(([ic, h, t]) => `<div>${ico(ic, 'ico')}<p><b>${h}.</b> ${t}</p></div>`).join('')}
      </div>
    </section>

    <!-- WHAT WE BUILD -->
    <section id="build" class="ws-sec" aria-labelledby="ws-build-h">
      <header class="ws-sec__head" data-rv>
        <span class="ws-kicker">03 // What we build</span>
        <h2 id="ws-build-h" class="ws-h2">The jobs we hand to AI.</h2>
        <p class="ws-sec__sub">Six kinds of automation we set up. Every one is planned around the team that will use it.</p>
      </header>
      <div class="ws-show" data-ws-show>
        <div class="ws-show__list" role="tablist" aria-label="Types of automation">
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
        <div><span class="ws-kicker">04 // Ready-made</span>
        <h2 id="ws-demo-h" class="ws-h2">Start from something already built.</h2></div>
        <p class="ws-sec__sub">Our own AI products. Use them as they are, or let us set them up and adapt them to your business.</p>
      </header>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5">${DEMOS.map(([name, kind, line, href, cta, src, w, h], i) => `
        <article class="mt-plate p-2 space-y-4" data-rv style="--rd:${i * 90}ms">
          ${rpic(src, `${name}: ${kind.toLowerCase()} by GRIT`, { w, h, cls: 'w-full aspect-video object-cover rounded-xl', sizes: '(min-width: 768px) 50vw, 100vw' })}
          <div class="px-4 pb-4 space-y-3">
            <span class="mt-label text-industrialLime block">${esc(kind)}</span>
            <h3 class="font-display font-bold text-2xl text-softWhite">${esc(name)}</h3>
            <p class="text-sm text-softWhite/75">${esc(line)}</p>
            <div class="flex flex-wrap gap-3 pt-1">
              <a href="${href}" class="mt-btn mt-btn--primary mt-btn--sm">${cta}</a>
              <a href="#enquire" class="mt-btn mt-btn--sm" data-pick-package="" data-pick-name="${esc(`Set up ${name} for me`)}">Set it up for me</a>
            </div>
          </div>
        </article>`).join('')}
      </div>
    </section>

    <!-- CARE PLANS -->
    <section id="care" class="ws-sec" aria-labelledby="ws-care-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">05 // Monthly care</span>
        <h2 id="ws-care-h" class="ws-h2">Automations need a little looking after.</h2></div>
        <p class="ws-sec__sub">Optional and billed monthly. Anything bigger than a plan covers, we quote first, in writing.</p>
      </header>
      <div class="ws-care ws-care--2">
        ${AI_CARE.map((c, i) => `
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
        <span class="ws-kicker">06 // In every project</span>
        <h2 id="ws-inc-h" class="ws-h2">What every automation project includes.</h2>
      </header>
      <ul class="grid grid-cols-2 lg:grid-cols-3 gap-3" data-rv>
        ${INCLUDED.map(([ic, t]) => `<li class="mt-row">${ico(ic, 'ico text-industrialLime')}<span class="font-display font-bold text-softWhite">${t}</span></li>`).join('')}
      </ul>
      <figure class="ws-band mt-8" data-rv>${rpic('/media/ai-automation-3.webp', 'AI automation set up for clinics, real estate, hotels and retail', { w: 1376, h: 768, sizes: '(min-width: 1280px) 1216px, 100vw' })}</figure>
    </section>

    <!-- PROCESS -->
    <section id="process" class="ws-sec" aria-labelledby="ws-proc-h">
      <header class="ws-sec__head" data-rv>
        <span class="ws-kicker">07 // How we work</span>
        <h2 id="ws-proc-h" class="ws-h2">From the first chat to hours saved every week.</h2>
      </header>
      <ol class="ws-steps" data-ws-steps>
        ${STEPS.map(([n, t], i) => `<li class="ws-step" data-rv style="--rd:${i * 70}ms"><span class="ws-step__n">${String(i + 1).padStart(2, '0')}</span><h3>${n}</h3><p>${t}</p></li>`).join('')}
      </ol>
    </section>

    <!-- FAQ -->
    <section id="faq" class="ws-sec" aria-labelledby="ws-faq-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">08 // FAQ</span>
        <h2 id="ws-faq-h" class="ws-h2">Everything you wanted to ask about AI automation.</h2></div>
        <p class="ws-sec__sub">Can’t find it? Ask in the form below.</p>
      </header>
      <div class="space-y-3">
        ${AI_FAQ.map(([q, a]) => `<details class="ws-q" data-q><summary><h3 class="text-base">${esc(q)}</h3></summary><div class="ws-q__a"><p>${esc(a)}</p></div></details>`).join('')}
      </div>
    </section>

    <!-- FINAL CTA + ENQUIRY -->
    <section id="enquire" class="ws-sec ws-enq" aria-labelledby="ws-enq-h">
      <div class="ws-enq__copy" data-rv>
        <span class="ws-kicker">09 // Start a project</span>
        <h2 id="ws-enq-h" class="ws-display ws-display--md">Ready to hand over the busywork? <span>Let's automate it.</span></h2>
        <p class="ws-sec__sub">Tell us the job your team repeats and the apps you use. We’ll come back with the simplest fix and a clear quote.</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="#ws-flow" class="mt-btn mt-btn--primary" data-focus-form>Start a Project →</a>
          <a href="#ws-flow" class="mt-btn" data-pick-meet="call">Schedule a Call</a>
        </div>
        <figure class="ws-shot">${rpic('/media/ai-automation-4.webp', 'Before and after: a desk of paper invoices, then a laptop showing hours saved', { w: 1376, h: 768, sizes: '(min-width: 1024px) 40vw, 100vw' })}</figure>
        <ul class="ws-enq__direct">
          <li><a href="mailto:hello@grittech.io">${ico('i-mail', 'ico')}hello@grittech.io</a></li>
          <li><a href="https://wa.me/971545605512" target="_blank" rel="noopener">${ico('i-phone', 'ico')}WhatsApp +971 54 560 5512</a></li>
        </ul>
      </div>
      <div class="mt-plate ws-form-wrap" data-rv>
        <!-- Guided enquiry flow (src/enquiry-flow.js); package buttons above add the package to the enquiry -->
        <div id="ws-flow" data-enquiry-flow data-need="ai" data-label="AI automation enquiry"></div>
      </div>
    </section>`;
}

// Structured data: the service with its packages and care plans, and the FAQ.
export function aiLd(SITE) {
  const url = `${SITE}/services/ai-automation/`;
  const priced = AI_PACKAGES.filter(p => p.price != null);
  return [
    { '@type': 'Service', '@id': `${url}#service`, name: 'AI automation', serviceType: 'AI automation and chatbots', description: AI_DESC, url,
      provider: { '@id': `${SITE}/#organization` }, image: SITE + AI_OG.img, areaServed: 'Worldwide',
      ...(priced.length ? { hasOfferCatalog: { '@type': 'OfferCatalog', name: 'AI automation packages and care plans', itemListElement: [...priced.map(p => ({ '@type': 'Offer', name: `${p.name} package`, description: p.desc, url: `${url}#pkg-${p.key}`, price: p.price, priceCurrency: 'USD', priceSpecification: { '@type': 'PriceSpecification', price: p.price, priceCurrency: 'USD', ...(p.from ? { minPrice: p.price } : {}) } })), ...AI_CARE.map(c => ({ '@type': 'Offer', name: `${c.name} plan`, description: c.line, url: `${url}#care-${c.key}`, price: c.price, priceCurrency: 'USD', priceSpecification: { '@type': 'UnitPriceSpecification', price: c.price, priceCurrency: 'USD', unitText: 'MONTH' } }))] } } : {}) },
    { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: AI_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
}
