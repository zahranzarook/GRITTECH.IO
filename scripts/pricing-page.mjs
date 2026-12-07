// /pricing/: one page for all three price systems (Market, Academy, Tools), plus the Founder's Pass strip
// used on Market pages. Buy buttons add the plan to the cart; src/page.js swaps them for the customer's status.
import { PLANS, TOOLS, PRODUCTS } from '../src/data.js';

const plan = id => PLANS.find(p => p.id === id);
const bundle = () => PRODUCTS.find(p => p.id === 'grit-ui-bundle');

// Short offer strip for Market pages (hidden by src/page.js for pass holders).
export function passStrip({ ico }) {
  const p = plan('founders-pass');
  return `
    <aside class="mt-row ofc-pass flex-col sm:flex-row !items-start sm:!items-center gap-4" data-pass-offer>
      <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico('i-bag')}</span>
      <div class="flex-1"><span class="font-display font-bold text-softWhite block">GRIT Founder's Pass · $${p.price} per 30 days</span>
        <span class="text-sm text-softWhite/70">Unlimited downloads of everything in GRIT Market, with new themes, UI, 3D assets and AI skills added every week.</span></div>
      <a href="/pricing/#market" class="mt-btn mt-btn--sm shrink-0">See the pass →</a>
    </aside>`;
}

export function pricingBody({ esc, ico }) {
  const pass = plan('founders-pass'), noob = plan('noob-to-nerd'), studio = plan('grit-studio');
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
    ['What does the Founder\'s Pass include?', 'Unlimited downloads of every eligible product in GRIT Market for 30 days: website themes, app themes, the GRIT UI Bundle, 3D and design assets, AI skills and workflows. We add new ones every week, and everything added while your pass is active is included.'],
    ['What happens when my access ends?', 'Files you downloaded while your Founder\'s Pass or UI Bundle access was active keep their commercial licence for projects you started in that time. To download anything new, or download again, renew for another 30 days.'],
    ['Why is the UI Bundle monthly?', `We keep adding new UI elements to the library. $${bundle().price} unlocks the whole library for 30 days, including everything we add in that time. Renew every 30 days to keep getting new additions.`],
    ['Does the Founder\'s Pass include Academy or Tools?', 'No. Academy courses, the Noob to Nerd membership, software and services are priced separately.'],
    ['What do Noob to Nerd members get from the Market?', `Each 30 days you can unlock ${noob.allowance.themes} website themes and ${noob.allowance.ui} UI kits or design assets. Downloading something you've unlocked again is free. Unused unlocks don't roll over. Unlocked products are available while your membership is paid; they are not yours to keep after it ends, though files you already downloaded stay covered by the licence.`],
    ['How do monthly plans renew?', 'You pay for 30 days at a time. We email you a few days before it ends with a one-click renew link. Paying early adds 30 days. If you don\'t renew, the plan simply ends. Nothing is charged automatically.'],
    ['What if a product is removed from the Market?', 'Anything you own stays in My Purchases and can be downloaded again.'],
    ['Refunds?', 'If you are refunded, the access that order gave is removed. Anything you bought separately stays yours.'],
  ];
  return `
    <section class="ofc-hero !pt-4 !text-left">
      <span class="mt-pill">${ico('i-bag', 'ico text-industrialLime')}Pricing</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite mt-5 max-w-3xl">One account. <span class="text-industrialLime">Three simple ways to pay.</span></h1>
      <p class="text-lg text-softWhite/75 mt-5 max-w-2xl">Market products, Academy learning and GRIT tools each have their own pricing. Everything you buy lives in one account.</p>
      <nav class="flex flex-wrap gap-2 mt-6" aria-label="Pricing sections"><a href="#market" class="mt-tag">Market</a><a href="#academy" class="mt-tag">Academy</a><a href="#tools" class="mt-tag">Tools</a><a href="#pricing-faq" class="mt-tag">Questions</a></nav>
    </section>

    <section id="market" class="py-14 border-t border-softWhite/10">
      ${head('01', 'GRIT Market', 'Buy one, or get everything.', 'Website themes, app themes, UI kits, design assets, AI workflows and AI skill files.')}
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="mt-plate p-7 space-y-5">
          <div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">Individual products</span><span class="mt-label">One-time</span></div>
          <p class="text-softWhite/70 text-sm">Pay once for the product you need. Lifetime access, re-downloads and commercial rights.</p>
          ${list(['Website and app themes from $9.99', 'Design assets, AI workflows and skill files', 'Free updates to the version you bought'])}
          <a href="/#market" class="w-full mt-btn">Browse the Market →</a>
        </div>
        <div class="mt-plate p-7 space-y-5" data-plan-card="grit-ui-bundle">
          <div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">GRIT UI Bundle</span><span class="mt-label">Monthly access</span></div>
          <div class="flex items-baseline gap-2"><span class="font-display font-bold text-5xl text-softWhite" data-price-of="grit-ui-bundle">$${bundle().price}</span><span class="mt-label">per 30 days</span></div>
          ${list(['Every GRIT UI element, ready for every major platform', 'New elements added all the time, included while active', 'Download anything for 30 days', 'Downloaded files keep their commercial licence'])}
          <p class="text-xs text-industrialSage">Renew every 30 days to keep getting new additions. Nothing renews automatically.</p>
          <button type="button" class="w-full mt-btn" data-buy="grit-ui-bundle">Unlock the UI Bundle · $${bundle().price}</button>
        </div>
        <div class="mt-plate p-7 space-y-5 border-industrialLime/40" data-plan-card="founders-pass">
          <div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">${esc(pass.title)}</span><span class="mt-pill mt-pill--accent !py-1 !px-3 !text-[10px]">All access</span></div>
          <p class="text-softWhite/85">${esc(pass.line)}</p>
          <div class="flex items-baseline gap-3"><span class="font-display font-bold text-5xl text-softWhite">$${pass.price}</span><span class="mt-label">per 30 days</span></div>
          ${list(pass.points)}
          <div class="mt-well px-4 py-3 flex items-center justify-between gap-3"><span class="mt-label">In the Market now</span><span class="font-display font-bold text-softWhite"><span data-pass-count>${PRODUCTS.filter(p => p.price > 0).length}</span> products, growing weekly</span></div>
          <p class="text-xs text-industrialSage">Not included: Academy programs and GRIT tools. Paid 30 days at a time; we remind you before it ends and nothing renews automatically.</p>
          ${planBtn(pass, `Get the Founder's Pass · $${pass.price}`)}
        </div>
      </div>
    </section>

    <section id="academy" class="py-14 border-t border-softWhite/10">
      ${head('02', 'GRIT Academy', 'Learn, build and grow with GRIT.', 'Separate from the Market pass. Courses are yours for life; the membership is paid month by month.')}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="mt-plate p-7 space-y-5"><div class="flex items-baseline justify-between"><span class="font-display font-bold text-2xl text-softWhite">Free</span><span class="mt-label">Free account</span></div>
          ${list(['Free interactive lessons', 'Progress saved to your account', 'Prompt packs and starter files'])}
          <a href="/account/?mode=signup&tab=academy" class="w-full mt-btn">Create a free account →</a></div>
        <div class="mt-plate p-7 space-y-5"><div class="flex items-baseline justify-between"><span class="font-display font-bold text-2xl text-softWhite">Courses</span><span class="mt-label">One-time</span></div>
          ${list(['Mini-courses from $9', 'Course bundles from $19', 'Lifetime access, even without a membership'])}
          <button type="button" class="w-full mt-btn" data-notify="Academy courses">First courses soon · notify me</button></div>
        <div class="mt-plate p-7 space-y-5 border-industrialLime/40" data-plan-card="noob-to-nerd"><div class="flex items-baseline justify-between gap-3"><span class="font-display font-bold text-2xl text-softWhite">Noob to Nerd</span><span class="mt-pill mt-pill--accent !py-1 !px-3 !text-[10px]">Flagship</span></div>
          <div class="flex items-baseline gap-2"><span class="font-display font-bold text-5xl text-softWhite">$${noob.price}</span><span class="mt-label">per 30 days</span></div>
          ${list(noob.points)}
          <p class="text-xs text-industrialSage">Paid 30 days at a time. We remind you before it ends; nothing renews automatically.</p>
          ${planBtn(noob, `Join Noob to Nerd · $${noob.price}`)}</div>
      </div>
    </section>

    <section id="tools" class="py-14 border-t border-softWhite/10">
      ${head('03', 'GRIT Tools', 'Software, priced on its own.', 'Tools are never part of the Founder\'s Pass or the Academy membership.')}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="mt-plate p-7 space-y-5" data-plan-card="grit-studio"><div class="flex items-baseline justify-between"><span class="font-display font-bold text-2xl text-softWhite">GRIT Studio</span><span class="mt-label">Monthly</span></div>
          <div class="flex items-baseline gap-2"><span class="font-display font-bold text-5xl text-softWhite">$${studio.price}</span><span class="mt-label">per 30 days</span></div>
          ${list(studio.points)}
          ${planBtn(studio, `Subscribe · $${studio.price}`)}</div>
        <div class="mt-plate p-7 space-y-5"><div class="flex items-baseline justify-between"><span class="font-display font-bold text-2xl text-softWhite">${esc(office.name)}</span><span class="mt-label">Licence</span></div>
          <p class="text-softWhite/75 text-sm">${esc(office.tagline)}</p>
          ${list(['One-time licence for your computer', 'Mac and Windows', 'Price announced at launch'])}
          <a href="/products/grit-ai-office/#notify" class="w-full mt-btn">Notify me at launch →</a></div>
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
