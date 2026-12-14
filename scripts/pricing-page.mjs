// /pricing/: one page for all three price systems (Market, Academy, Tools), plus the Founder's Pass strip
// used on Market pages. Buy buttons add the plan to the cart; src/page.js swaps them for the customer's status.
import { PLANS, TOOLS, PRODUCTS, LICENCES } from '../src/data.js';
import { STUDIO_APPS, STUDIO_BUNDLE, STUDIO_PRICE, STUDIO_SAVE } from '../src/grit-studio.js';

const plan = id => PLANS.find(p => p.id === id);
const bundle = () => PRODUCTS.find(p => p.id === 'grit-ui-bundle');

// Short offer strip for Market pages (hidden by src/page.js for pass holders).
export function passStrip({ ico }) {
  const p = plan('founders-pass');
  return `
    <aside class="mt-row ofc-pass flex-col sm:flex-row !items-start sm:!items-center gap-4" data-pass-offer>
      <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico('i-bag')}</span>
      <div class="flex-1"><span class="font-display font-bold text-softWhite block">GRIT Founder's Pass · <s class="text-industrialSage font-normal">$${p.worth}</s> $${p.price} per 30 days</span>
        <span class="text-sm text-softWhite/70">Every theme, UI element, icon pack, AI skill and workflow in GRIT Market, plus everything we add each month.</span></div>
      <a href="/pricing/#market" class="mt-btn mt-btn--sm shrink-0">See the pass →</a>
    </aside>`;
}

// Product pages: the product on its own, or everything with the Founder's Pass (hidden by src/access-ui.js for pass holders).
export function passChoice({ ico, product, noun }) {
  const p = plan('founders-pass');
  const own = product.monthly ? `$${product.price} <span class="mt-label">per 30 days</span>` : `$${product.price} <span class="mt-label">once</span>`;
  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3" data-pass-offer>
      <div class="mt-well p-4 space-y-1.5">
        <span class="mt-label block">Just this ${noun}</span>
        <span class="font-display font-bold text-2xl text-softWhite block">${own}</span>
        <span class="text-xs text-softWhite/65 block">${product.monthly ? 'The whole UI library, new elements included while active.' : 'Yours to keep, with free updates and commercial rights.'}</span>
      </div>
      <div class="mt-well p-4 space-y-1.5 border border-industrialLime/40">
        <span class="mt-label text-industrialLime block">Everything in GRIT Market</span>
        <span class="font-display font-bold text-2xl text-softWhite block"><s class="text-industrialSage text-lg font-normal">$${p.worth}</s> $${p.price} <span class="mt-label">per 30 days</span></span>
        <span class="text-xs text-softWhite/65 block">This ${noun}, plus every theme, UI element, icon pack, AI skill and workflow, and everything we add each month.</span>
        <span class="flex flex-wrap gap-2 pt-1"><button type="button" class="mt-btn mt-btn--sm" data-buy="founders-pass">Get the Founder's Pass</button><a href="/pricing/#market" class="mt-btn mt-btn--sm">Compare →</a></span>
      </div>
    </div>`;
}

// AI Skills collection and AI Workflows pack pages: this one on its own, or the complete collection (all industries).
// bundle.label / bundle.blurb / bundle.what default to the AI Skills wording.
export function bundleChoice({ product, bundle }) {
  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3" data-pass-offer>
      <div class="mt-well p-4 space-y-1.5">
        <span class="mt-label block">Just this ${bundle.what || 'collection'}</span>
        <span class="font-display font-bold text-2xl text-softWhite block">$${product.price} <span class="mt-label">once</span></span>
        <span class="text-xs text-softWhite/65 block">Yours to keep, with free updates.</span>
      </div>
      <div class="mt-well p-4 space-y-1.5 border border-industrialLime/40">
        <span class="mt-label text-industrialLime block">${bundle.label || 'Complete AI Skills Collection'}</span>
        <span class="font-display font-bold text-2xl text-softWhite block"><s class="text-industrialSage text-lg font-normal">$${bundle.wasPrice}</s> <span data-price-of="${bundle.id}">$${bundle.price}</span> <span class="mt-label">once</span></span>
        <span class="text-xs text-softWhite/65 block">${bundle.blurb || '100+ skills across every industry, including this one. Yours to keep forever.'}</span>
        <span class="flex flex-wrap gap-2 pt-1"><button type="button" class="mt-btn mt-btn--sm" data-buy="${bundle.id}">Get the complete collection</button></span>
      </div>
    </div>`;
}

export function pricingBody({ esc, ico }) {
  const pass = plan('founders-pass');
  const office = TOOLS.find(t => t.slug === 'grit-ai-office'), nyra = TOOLS.find(t => t.slug === 'nyra');
  const list = pts => `<ul class="space-y-2.5 text-sm text-softWhite/85">${pts.map(x => `<li class="flex gap-3">${ico('i-check', 'ico text-industrialLime shrink-0 mt-0.5')}<span>${esc(x)}</span></li>`).join('')}</ul>`;
  const planBtn = (p, label) => p.soon
    ? `<button type="button" class="w-full mt-btn" data-plan-soon="${p.id}" data-notify="${esc(p.title)}">Opening soon · notify me</button>`
    : `<button type="button" class="w-full mt-btn mt-btn--primary" data-buy="${p.id}">${label}</button>`;
  const head = (n, label, h, p) => `
      <div class="max-w-2xl mb-8">
        <span class="mt-label text-industrialLime block mb-3">${n} // ${label}</span>
        <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">${h}</h2>
        <p class="text-softWhite/70 mt-3">${p}</p>
      </div>`;
  const FAQ = [
    ['Which one should I pick?', 'One project? Buy that product once. Want the interactive UI library? Get the UI Bundle. Building for clients or launching more than one site? The Founder\'s Pass covers everything in the Market for less than the price of a few products.'],
    ['What does the Founder\'s Pass include?', 'Unlimited downloads of every product in GRIT Market for 30 days: website themes, app themes, the GRIT UI Bundle, icon packs, 3D and design assets, AI skills and workflows. We add new ones every month, and everything added while your pass is active is included.'],
    ['What happens when my access ends?', 'Files you downloaded while your Founder\'s Pass or UI Bundle access was active keep their commercial licence for projects you started in that time. To download anything new, or download again, renew for another 30 days.'],
    ['Why is the UI Bundle priced per 30 days?', `We keep adding new UI elements to the library. $${bundle().price} unlocks the whole library for 30 days, including everything we add in that time.`],
    ['Does the Founder\'s Pass include Academy programs or Tools?', 'No. Academy programs, software and services are priced separately.'],
    ['What if a product is removed from the Market?', 'Anything you own stays in My Purchases and can be downloaded again.'],
    ['Refunds?', 'If you are refunded, the access that order gave is removed. Anything you bought separately stays yours.'],
    ['GRIT AI Office: Standard or Developer?', 'Standard gives you the whole office: every department, the video creator, new hires and free 1.x updates. Developer adds developer mode, so your own AI agent can change the code, add tools and put your own name and look on your copy.'],
    ['Can I rebrand GRIT AI Office and sell it?', 'No. A Developer licence lets you change and rebrand your own copy for you and your own business. Selling, sharing or giving away the app, changed or not, isn\'t allowed with either licence.'],
  ];
  return `
    <section class="ofc-hero !pt-4 !text-left">
      <span class="mt-pill">${ico('i-bag', 'ico text-industrialLime')}Pricing</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite mt-5 max-w-3xl">One account. <span class="text-industrialLime">Three simple ways to pay.</span></h1>
      <p class="text-lg text-softWhite/75 mt-5 max-w-2xl">Market products, Academy learning and GRIT tools each have their own pricing. Everything you buy lives in one account.</p>
      <nav class="flex flex-wrap gap-2 mt-6" aria-label="Pricing sections"><a href="#market" class="mt-tag">Market</a><a href="#academy" class="mt-tag">Academy</a><a href="#tools" class="mt-tag">Tools</a><a href="#pricing-faq" class="mt-tag">Questions</a></nav>
    </section>

    <section id="market" class="py-14 border-t border-softWhite/10">
      ${head('01', 'GRIT Market', 'Buy one, or get everything.', 'Website themes, app themes, UI kits, icons and design assets, AI workflows and AI skill files.')}
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="mt-plate p-7 space-y-5">
          <div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">Individual products</span><span class="mt-label">One-time</span></div>
          <div class="flex items-baseline gap-2"><span class="mt-label">from</span><span class="font-display font-bold text-5xl text-softWhite">$9.99</span></div>
          <p class="text-softWhite/70 text-sm">Pay once for the one product you need. Yours to keep, with re-downloads and commercial rights.</p>
          ${list(['Website and app themes', 'Icon packs, AI workflows and skill files', 'Free updates to the version you bought'])}
          <a href="/#market" class="w-full mt-btn">Browse the Market →</a>
        </div>
        <div class="mt-plate p-7 space-y-5" data-plan-card="grit-ui-bundle">
          <div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">GRIT UI Bundle</span><span class="mt-label">Per 30 days</span></div>
          <div class="flex items-baseline gap-2"><span class="font-display font-bold text-5xl text-softWhite" data-price-of="grit-ui-bundle">$${bundle().price}</span><span class="mt-label">per 30 days</span></div>
          <p class="text-softWhite/70 text-sm">The whole interactive UI library, for every major platform.</p>
          ${list(['Every GRIT UI element, Figma-ready', 'New elements included while active', 'Downloaded files keep their commercial licence'])}
          <button type="button" class="w-full mt-btn" data-buy="grit-ui-bundle">Unlock the UI Bundle · $${bundle().price}</button>
        </div>
        <div class="mt-plate p-7 space-y-5 border-industrialLime/40" data-plan-card="founders-pass">
          <div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">${esc(pass.title)}</span><span class="mt-pill mt-pill--accent !py-1 !px-3 !text-[10px]">Best value</span></div>
          <p class="text-softWhite/85">${esc(pass.line)}</p>
          <div class="flex items-baseline gap-3"><s class="font-display text-2xl text-industrialSage">$${pass.worth}</s><span class="font-display font-bold text-5xl text-softWhite">$${pass.price}</span><span class="mt-label">per 30 days</span></div>
          ${list(pass.points)}
          <div class="mt-well px-4 py-3 flex items-center justify-between gap-3"><span class="mt-label">In the Market now</span><span class="font-display font-bold text-softWhite"><span data-pass-count>${PRODUCTS.filter(p => p.price > 0).length}</span> products, more every month</span></div>
          <p class="text-xs text-industrialSage">Not included: Academy programs and GRIT tools.</p>
          ${planBtn(pass, `Get the Founder's Pass · $${pass.price}`)}
        </div>
      </div>

      <div class="mt-8">
        <span class="mt-label text-industrialLime block mb-4">Which one is right for you?</span>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div class="mt-well p-5 space-y-1"><b class="font-display text-softWhite">One project?</b><p class="text-sm text-softWhite/70">Buy the one theme or pack you need. Pay once, keep it.</p></div>
          <div class="mt-well p-5 space-y-1"><b class="font-display text-softWhite">Need standout interactions?</b><p class="text-sm text-softWhite/70">Get the UI Bundle: every element, ready to paste into any platform.</p></div>
          <div class="mt-well p-5 space-y-1"><b class="font-display text-softWhite">Building for clients, or more than one site?</b><p class="text-sm text-softWhite/70">Get the Founder's Pass: everything in the Market, for less than a few products.</p></div>
        </div>
      </div>
    </section>

    <section id="academy" class="py-14 border-t border-softWhite/10">
      ${head('02', 'GRIT Academy', 'Start free. Go deeper when you\'re ready.', 'Free programs to get you started, and focused paid programs at one fixed price. No membership.')}
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div class="mt-plate p-7 space-y-5"><div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">Understanding AI</span><span class="mt-label">Free program</span></div>
          <p class="text-softWhite/75 text-sm">What AI really is, how it works and where it's going, in plain language.</p>
          ${list(['Short interactive chapters', 'Progress saved to your account', 'A score card to share when you finish'])}
          <a href="/learn/" class="w-full mt-btn">Learn for FREE →</a></div>
        <div class="mt-plate p-7 space-y-5"><div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">The New Way of Building</span><span class="mt-label">Free program</span></div>
          <p class="text-softWhite/75 text-sm">How AI made it possible for one person to build what used to take a team.</p>
          ${list(['Short interactive chapters', 'Hands-on activities', 'A score card to share when you finish'])}
          <a href="/learn/" class="w-full mt-btn">Learn for FREE →</a></div>
        <div class="mt-plate p-7 space-y-5"><div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">Running a Business with AI</span><span class="mt-pill mt-pill--accent !py-1 !px-3 !text-[10px]">New</span></div>
          <div class="flex items-baseline gap-2"><span class="font-display font-bold text-5xl text-softWhite">$9.99</span><span class="mt-label">one-time</span></div>
          ${list(['Lifetime access to all 24 lessons', 'Save time without sounding generic', 'Your own 7-day AI plan and blueprint'])}
          <a href="/learn/#/c/running-business-with-ai/m/ch1" class="w-full mt-btn mt-btn--primary">Get the program →</a></div>
        <div class="mt-plate p-7 space-y-5 border-industrialLime/40"><div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">From Vibe Coder to Confident Developer</span><span class="mt-pill mt-pill--accent !py-1 !px-3 !text-[10px]">Flagship</span></div>
          <div class="flex items-baseline gap-2"><span class="font-display font-bold text-5xl text-softWhite">$19.99</span><span class="mt-label">one-time</span></div>
          ${list(['Lifetime access to this program', 'First 3 lessons free', 'Go from prompting to building properly'])}
          <a href="/learn/#/p/vibe-coder-to-developer" class="w-full mt-btn">Coming soon · get notified →</a></div>
      </div>
    </section>

    <section id="tools" class="py-14 border-t border-softWhite/10">
      ${head('03', 'GRIT Tools', 'Software, priced on its own.', 'Tools are never part of the Founder\'s Pass or Academy programs.')}
      <div id="office" class="mt-plate p-6 sm:p-8 mb-4 space-y-7">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div class="max-w-2xl">
            <span class="mt-label text-industrialLime block mb-3">GRIT AI Office · Desktop licence</span>
            <h3 class="mt-h2 text-3xl sm:text-4xl text-softWhite">Own your AI office. Pay once.</h3>
            <p class="text-softWhite/70 mt-3">${esc(office.tagline)} Try it free for 7 days, then choose the licence that fits how you work. No subscription, no per-video fees, Mac and Windows.</p>
          </div>
          <a href="/products/grit-ai-office/#trial" class="mt-btn shrink-0">Start the 7-day free trial →</a>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4" data-office-buy>
          ${LICENCES.map((l, i) => `<div id="office-${(l.plan || 'standard').toLowerCase()}" data-office-opt="${l.id}" class="mt-well p-6 sm:p-7 space-y-5 flex flex-col${i ? ' border border-industrialLime/40' : ''}">
            <div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">${esc(l.plan || l.title)}</span>${i ? '<span class="mt-pill mt-pill--accent !py-1 !px-3 !text-[10px]">Full control</span>' : '<span class="mt-label">For creators &amp; businesses</span>'}</div>
            <div class="flex items-baseline gap-2"><span class="font-display font-bold text-5xl text-softWhite" data-buy-price style="visibility:hidden">$${l.price}</span><span class="mt-label">one payment</span></div>
            <p class="text-sm text-softWhite/75">${i ? 'Make it yours. Hand the code to your own AI agent, describe what you want in plain English and watch it rebuild the office around the way you work.' : 'Everything you need to run your AI office every day. Open it, give your team the work, collect the results.'}</p>
            ${list(i ? ['Everything in Standard', 'Developer mode: connect Claude Code, Codex, Gemini, Cursor or your own agent', 'Change anything: new tools, workflows and departments', 'Your own name, logo and look on your copy', 'For you and your own business'] : ['The full office: every department, team and specialist', 'Hire new AI teammates in plain English', 'The video creator: idea to finished video, every look', 'Runs on your computer with your own local AI model', 'Free updates for every 1.x version', 'One key for one computer, move it any time'])}
            <div class="mt-auto space-y-3 pt-2">
              <button type="button" class="w-full mt-btn mt-btn--primary hidden" data-buy-office="${l.id}">Get ${esc(l.plan || l.title)} →</button>
              <a href="/products/grit-ai-office/#trial" class="w-full mt-btn" data-office-soon>Try it free first →</a>
              <p class="text-xs text-industrialSage">${i ? 'Your changes are for you and your own business. Reselling or giving the app away, changed or not, isn\'t allowed. <a href="/terms/#grit-ai-office-licences" class="text-industrialLime">Licence terms</a>' : 'Runs the official app as it ships. Changing the code or the branding needs Developer.'}</p>
            </div></div>`).join('')}
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="mt-plate p-7 space-y-5"><div class="flex items-baseline justify-between"><span class="font-display font-bold text-2xl text-softWhite">Grit Studio</span><span class="mt-label">Pay once</span></div>
          <div class="flex items-baseline gap-2 flex-wrap"><span class="font-display font-bold text-5xl text-softWhite" data-price-of="${STUDIO_BUNDLE.id}">$${STUDIO_BUNDLE.price}</span><span class="mt-label">all ${STUDIO_APPS.length} apps · once</span></div>
          ${list([`${STUDIO_APPS.length} desktop apps for photo, video, 3D, office and AI`, `Or any single app for $${STUDIO_PRICE}`, `Save ${STUDIO_SAVE}% with all ${STUDIO_APPS.length}`, 'No subscription. Yours forever', 'Installers and source code in your account'])}
          <a href="/products/grit-studio/" class="mt-btn mt-btn--primary">See all ${STUDIO_APPS.length} apps →</a></div>
        <div class="mt-plate p-7 space-y-5"><div class="flex items-baseline justify-between"><span class="font-display font-bold text-2xl text-softWhite">${esc(nyra.name)}</span><span class="mt-label">Monthly</span></div>
          <p class="text-softWhite/75 text-sm">${esc(nyra.tagline)}</p>
          ${list(['Set up for your business', 'Priced to your call volume'])}
          <a href="/products/nyra/#notify" class="w-full mt-btn">Request a pilot spot →</a></div>
      </div>
    </section>

    <section id="pricing-faq" class="py-14 border-t border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-6">Good questions</span>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${FAQ.map(([q, a]) => `
        <div class="mt-well p-5 space-y-2"><h3 class="font-display font-bold text-softWhite">${esc(q)}</h3><p class="text-sm text-softWhite/70">${esc(a)}</p></div>`).join('')}
      </div>
    </section>`;
}
