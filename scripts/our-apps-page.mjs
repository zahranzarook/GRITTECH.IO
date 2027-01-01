// /our-apps/: every app we have published, with its official store badges. The same cards are used on the homepage (@tiles:apps).
// Data: src/apps.js. Styles: .oa- and .sb- in src/main.css.
import { APP_CARDS } from '../src/apps.js';
import { badges, badgeCredit } from './store-badges.mjs';
import { pic } from './pic.mjs';

export const OUR_APPS_TITLE = 'Our Apps: Download on App Store, Google Play & Windows | GRIT';
export const OUR_APPS_DESC = 'Apps and games made by GRIT Technologies: Village Life, Poop Break, GRIT Invoice Keyboard, Waqt and Village Cricket. Free on the App Store, Google Play and Windows.';

export function appCards({ esc, h = 'h3' }) {
  const [lead, ...rest] = APP_CARDS;
  const head = a => `<div class="oa-head"><img src="${a.icon}" width="256" height="256" alt="${esc(a.name)} app icon" class="ln-icon" loading="lazy" decoding="async" />
              <div class="min-w-0"><span class="mt-label text-industrialLime block">${esc(a.kind)}</span><${h} class="font-display font-bold text-xl leading-tight text-softWhite"><a href="/products/${a.slug}/" class="hover:text-industrialLime">${esc(a.name)}</a></${h}></div></div>`;
  return `
          <article class="oa-lead mt-plate">
            <a href="/products/${lead.slug}/" class="oa-lead__pic" tabindex="-1" aria-hidden="true">${pic(lead.pic, lead.alt, { w: 1376, h: 774, sizes: '(min-width: 1024px) 55vw, 100vw' })}</a>
            <div class="oa-lead__body">
              ${head(lead)}
              <p class="text-softWhite/80">${esc(lead.line)}</p>
              <p class="text-sm text-softWhite/65">${esc(lead.where)}</p>
              ${badges(lead.slug, lead.name)}
              <div class="flex flex-wrap gap-3"><a href="${lead.play}" class="mt-btn mt-btn--sm" target="_blank" rel="noopener">Play in your browser</a><a href="/products/${lead.slug}/" class="mt-btn mt-btn--sm">See ${esc(lead.name)} →</a></div>
            </div>
          </article>
          <div class="oa-grid">${rest.map(a => `
            <article class="oa-card mt-plate">
              ${head(a)}
              <p class="text-sm text-softWhite/75">${esc(a.line)}</p>
              <p class="text-xs text-softWhite/60">${esc(a.where)}</p>
              ${badges(a.slug, a.name, 'sb-row--stack')}
              <a href="/products/${a.slug}/" class="oa-more">See ${esc(a.name)} →</a>
            </article>`).join('')}
          </div>`;
}

export function ourAppsBody({ esc }) {
  return `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      <span class="text-industrialLime">Our apps</span>
    </nav>
    <header class="pb-10 space-y-5 max-w-3xl">
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Apps we made. Ready to download.</h1>
      <p class="text-lg text-softWhite/75">Games to unwind with and tools for work, made by GRIT Technologies. All of them are free to download.</p>
    </header>
    <section class="oa" aria-label="Our apps">${appCards({ esc, h: 'h2' })}
    </section>

    <section class="pt-14">
      <div class="mt-plate p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div class="oa-head"><span class="mt-key !w-14 shrink-0 text-industrialLime"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-film"/></svg></span>
          <div><h2 class="font-display font-bold text-xl text-softWhite"><a href="/products/grit-film-studio/" class="hover:text-industrialLime">GRIT Film Studio</a></h2><p class="text-sm text-softWhite/70">For your computer: paste a script and get a finished explainer video. Windows from the Microsoft Store, Mac from its own page.</p></div></div>
        <div class="flex flex-wrap items-center gap-3 shrink-0">${badges('grit-film-studio', 'GRIT Film Studio')}<a href="/products/grit-film-studio/" class="mt-btn">Get it for Mac</a></div>
      </div>
    </section>

    <section class="pt-14">
      <div class="mt-plate p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div class="space-y-2"><h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">Want an app of your own in the stores?</h2>
          <p class="text-softWhite/75">We design it, build it and publish it on the App Store and Google Play.</p></div>
        <a href="/services/mobile-apps/" class="mt-btn mt-btn--primary shrink-0">See app development →</a>
      </div>
    </section>
    ${badgeCredit}`;
}

export function ourAppsLd(SITE) {
  return { '@type': 'CollectionPage', '@id': `${SITE}/our-apps/#page`, name: 'Our apps', url: `${SITE}/our-apps/`, isPartOf: { '@id': `${SITE}/#website` },
    mainEntity: { '@type': 'ItemList', itemListElement: APP_CARDS.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/products/${a.slug}/`, name: a.name })) } };
}
