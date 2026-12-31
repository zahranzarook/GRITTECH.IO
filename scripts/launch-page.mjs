// App page for GRIT phone apps and games (/products/<slug>/), used when an entry has `launch: {...}` (TOOLS in src/data.js, APPS in src/apps.js).
// Phone screens go in `screens`; a game played sideways uses `wide` pictures (and `video`) instead.
// Built for App Store and Google Play launches: the app's icon and store name, real phone screens in phone frames,
// official store badges (a store without a link in src/apps.js shows a notify form instead), a screens rail,
// highlights, privacy and FAQ. Styles live under .ln- in src/main.css.

import { badge, badges, badgeCredit, storeLink, storeName } from './store-badges.mjs';
import { pic } from './pic.mjs';

export function launchBody(t, others, { esc, ico, crumb, updated, section = ['Tools', '/#tools'], more = 'More GRIT tools' }) {
  const L = t.launch;
  const dir = t.mediaDir || `/media/products/${t.slug}`;
  const img = (name, alt, cls = '', eager = false) =>
    `<img src="${dir}/${name}.webp" srcset="${dir}/${name}-400.webp 330w, ${dir}/${name}.webp 660w" sizes="(min-width: 1024px) 300px, 60vw" width="660" height="1434" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${cls ? ` class="${cls}"` : ''} />`;
  const phone = (name, alt, cls = '', eager = false) => `<div class="ln-phone ${cls}">${img(name, alt, '', eager)}</div>`;
  const live = s => !!storeLink(t.slug, s.store);
  const soon = L.stores.filter(s => !live(s));
  const wide = ([name, cap], o = {}) => pic(`${dir}/${name}.webp`, `${t.name}: ${cap}`, { w: 1376, h: 774, ...o });
  const hero = L.screens?.[0], second = L.screens?.[L.heroSecond ?? 1];
  const osId = s => s.os.toLowerCase().replace(/[^a-z]+/g, '-');

  return `${crumb(...section, t.name)}${updated}

    <section class="ln-hero grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center pb-14 border-b border-softWhite/10">
      <div class="lg:col-span-7 space-y-6">
        <div class="flex items-center gap-4">
          <img src="${dir}/icon.webp" width="256" height="256" alt="${esc(t.name)} app icon" class="ln-icon" />
          <div class="min-w-0">
            <p class="font-display font-bold text-xl text-softWhite leading-tight">${esc(L.storeName)}</p>
            <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mt-1">${esc(L.subtitle)}</p>
          </div>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <span class="mt-pill">${ico(t.icon, 'ico text-industrialLime')}${esc(t.label)}</span>
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>${esc(t.status)}</span>
        </div>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">${esc(t.title)}</h1>
        <p class="text-lg text-softWhite/75 max-w-xl">${esc(t.tagline)}</p>
        ${badges(t.slug, t.name)}${L.play || soon.length ? `
        <div class="flex flex-wrap items-center gap-x-5 gap-y-3">${L.play ? `<a href="${L.play}" class="mt-btn" target="_blank" rel="noopener">${ico('i-play', 'ico')}Play in your browser</a>` : ''}${soon.map(s => `<a href="#get-${osId(s)}" class="sb-soon">${esc(s.os)}: coming soon</a>`).join('')}</div>` : ''}
        <dl class="ln-facts">${L.facts.map(([v, k]) => `
          <div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}
        </dl>
      </div>
      <div class="lg:col-span-5">
        ${L.wide ? `<div class="ln-wide">${wide(L.wide[0], { eager: true, sizes: '(min-width: 1024px) 42vw, 100vw' })}</div>` : `<div class="ln-stack">
          ${phone(second[0], `${t.name}: ${second[1]}`, 'ln-phone--back')}
          ${phone(hero[0], `${t.name}: ${hero[1]}`, 'ln-phone--front', true)}
        </div>`}
      </div>
    </section>

    <section id="screens" class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">Screens</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">${esc(L.screensTitle)}</h2>
      ${L.wide ? `<ul class="ln-shots">${L.video ? `
        <li class="ln-shots__video"><figure><video src="${dir}/${L.video}" poster="${dir}/${L.poster || L.wide[1][0]}.webp" controls muted loop playsinline preload="none" width="1376" height="774" aria-label="${esc(t.name)} gameplay"></video><figcaption>Watch it being played</figcaption></figure></li>` : ''}${L.wide.slice(1).map(s => `
        <li><figure>${wide(s, { sizes: '(min-width: 1024px) 40vw, 100vw' })}<figcaption>${esc(s[1])}</figcaption></figure></li>`).join('')}
      </ul>` : `<ol class="ln-rail" aria-label="${esc(t.name)} screens">${L.screens.map(([name, cap], i) => `
        <li><figure>${phone(name, `${t.name}: ${cap}`)}<figcaption><span>${String(i + 1).padStart(2, '0')}</span>${esc(cap)}</figcaption></figure></li>`).join('')}
      </ol>`}
    </section>
${L.highlights.map((h, i) => `
    <section class="ln-feature py-14 border-b border-softWhite/10${i % 2 ? ' is-flipped' : ''}">
      <div class="ln-feature__shot">${phone(h.img, `${t.name}: ${h.label}`)}</div>
      <div class="space-y-4">
        <span class="mt-label text-industrialLime block">${String(i + 1).padStart(2, '0')} · ${esc(h.label)}</span>
        <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">${esc(h.title)}</h2>
        <p class="text-softWhite/75 max-w-xl">${esc(h.text)}</p>
        <ul class="space-y-2">${h.points.map(p => `<li class="text-sm text-softWhite/80 flex gap-2.5">${ico('i-check', 'ico text-industrialLime shrink-0 mt-0.5')}<span>${esc(p)}</span></li>`).join('')}</ul>
      </div>
    </section>`).join('')}

    <section class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">Everything in it</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">${esc(t.line)}</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${t.features.map(([ic, name, text]) => `
        <div class="mt-well p-5 space-y-2.5">
          <span class="mt-key !w-10 text-industrialLime">${ico(ic)}</span>
          <h3 class="font-display font-bold text-base text-softWhite">${esc(name)}</h3>
          <p class="text-sm text-softWhite/70">${esc(text)}</p>
        </div>`).join('')}
      </div>
    </section>
${L.privacy ? `
    <section id="privacy" class="py-14 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div class="lg:col-span-5 space-y-3">
        <span class="mt-label text-industrialLime block">Privacy</span>
        <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">${esc(L.privacy.title)}</h2>
        <p class="text-softWhite/75">${esc(L.privacy.text)}</p>
        <a href="${L.privacy.href}" class="mt-btn">${ico('i-lock', 'ico')}Read the privacy policy</a>
      </div>
      <div class="lg:col-span-7 mt-plate p-7">
        <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-1">App privacy</p>
        <p class="font-display font-bold text-2xl text-softWhite mb-5">${esc(L.privacy.label)}</p>
        <ul class="grid grid-cols-1 sm:grid-cols-2 gap-3">${L.privacy.points.map(([h, p]) => `
          <li class="mt-well p-4"><b class="font-display text-softWhite block mb-1">${esc(h)}</b><span class="text-sm text-softWhite/70">${esc(p)}</span></li>`).join('')}
        </ul>
      </div>
    </section>` : ''}

    <section id="get" class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">Get the app</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-3">${esc(L.getTitle)}</h2>
      <p class="text-softWhite/70 max-w-2xl mb-8">${esc(t.idealFor)}</p>
      <div class="grid grid-cols-1 ${L.stores.length > 2 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-6">${L.stores.map(s => `
        <div id="get-${osId(s)}" class="mt-plate p-7 space-y-4">
          <div class="flex flex-wrap items-center gap-2"><h3 class="font-display font-bold text-xl text-softWhite mr-auto">${esc(s.os)}</h3><span class="mt-pill${live(s) ? ' mt-pill--accent' : ''}"><span class="mt-pill__dot"></span>${live(s) ? `On ${s.store === 'google' ? '' : 'the '}${esc(storeName(s.store))}` : 'Coming soon'}</span></div>
          <p class="text-sm text-softWhite/75">${esc(s.note)}</p>
          ${live(s) ? badge(t.slug, s.store, t.name) : `<form data-waitlist="${esc(t.name)} ${esc(s.os)}" class="flex flex-wrap gap-2"><label class="sr-only" for="w-${osId(s)}">Email</label><input id="w-${osId(s)}" name="email" type="email" required autocomplete="email" placeholder="you@email.com" class="mt-input flex-1 min-w-[12rem]" /><button type="submit" class="mt-btn mt-btn--primary shrink-0">Tell me when it's live</button></form>`}
        </div>`).join('')}
      </div>
    </section>

    <section id="faq" class="py-14">
      <span class="mt-label text-industrialLime block mb-3">Questions</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">${esc(t.name)}: common questions</h2>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">${t.faq.map(([q, a]) => `
        <div class="mt-well p-5 space-y-2"><h3 class="font-display font-bold text-base text-softWhite">${esc(q)}</h3><p class="text-sm text-softWhite/75">${esc(a)}</p></div>`).join('')}
      </div>
    </section>

    <section class="pt-4">
      <span class="mt-label block mb-4">${more}</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${others.map(o => `
        <a href="/products/${o.slug}/" class="mt-row mt-lift">
          <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico(o.icon)}</span>
          <span><span class="font-display font-bold text-softWhite block">${esc(o.name)}</span><span class="text-xs text-softWhite/65">${esc(o.line)}</span></span>
          <span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span>
        </a>`).join('')}
      </div>
      ${badgeCredit}
    </section>`;
}
