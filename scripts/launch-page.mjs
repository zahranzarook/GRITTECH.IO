// App launch page for GRIT phone apps (/products/<slug>/), used when a TOOLS entry has `launch: {...}` (src/data.js).
// Built for App Store and Google Play launches: the app's icon and store name, real phone screens in phone frames,
// store badges that switch from "Coming soon" (with a notify form) to a live link by setting `href`, a screens rail,
// highlights, privacy and FAQ. Styles live under .ln- in src/main.css.

// Store logos are drawn inline (filled marks), since the site's icon sprite is line art.
const LOGO = {
  'App Store': '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-3.9zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1 .1 2.1-.6 2.8-1.4z"/></svg>',
  'Google Play': '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.6 2.3c-.2.2-.3.6-.3 1v17.4c0 .4.1.8.3 1l9.6-9.7zm10.6 8.7 2.7-2.7L5 1.6c-.3-.2-.7-.2-1-.1zm0 2 2.7 2.7L5 22.4c-.3.2-.7.2-1 .1zm3.7-3.7L15 12l2.9 2.7 3.3-1.9c.9-.5.9-1.4 0-1.9z"/></svg>',
};

export function launchBody(t, others, { esc, ico, crumb, updated }) {
  const L = t.launch;
  const dir = `/media/products/${t.slug}`;
  const img = (name, alt, cls = '', eager = false) =>
    `<img src="${dir}/${name}.webp" srcset="${dir}/${name}-400.webp 330w, ${dir}/${name}.webp 660w" sizes="(min-width: 1024px) 300px, 60vw" width="660" height="1434" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${cls ? ` class="${cls}"` : ''} />`;
  const phone = (name, alt, cls = '', eager = false) => `<div class="ln-phone ${cls}">${img(name, alt, '', eager)}</div>`;
  const live = s => !!s.href;
  // A store badge: a real link once the app is live, otherwise a "Coming soon" badge that jumps to the notify form.
  const badge = s => `<a href="${live(s) ? s.href : '#get'}" class="ln-badge${live(s) ? '' : ' is-soon'}"${live(s) ? ' rel="noopener"' : ''}>
            ${LOGO[s.store]}<span><small>${live(s) ? (s.store === 'App Store' ? 'Download on the' : 'Get it on') : 'Coming soon to'}</small><b>${esc(s.store)}</b></span>
          </a>`;
  const hero = L.screens[0], second = L.screens[L.heroSecond ?? 1];

  return `${crumb('Tools', '/#tools', t.name)}${updated}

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
        <div class="flex flex-wrap gap-3">
          ${L.stores.map(badge).join('\n          ')}
        </div>
        <dl class="ln-facts">${L.facts.map(([v, k]) => `
          <div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}
        </dl>
      </div>
      <div class="lg:col-span-5">
        <div class="ln-stack">
          ${phone(second[0], `${t.name}: ${second[1]}`, 'ln-phone--back')}
          ${phone(hero[0], `${t.name}: ${hero[1]}`, 'ln-phone--front', true)}
        </div>
      </div>
    </section>

    <section id="screens" class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">Screens</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">${esc(L.screensTitle)}</h2>
      <ol class="ln-rail" aria-label="${esc(t.name)} screens">${L.screens.map(([name, cap], i) => `
        <li><figure>${phone(name, `${t.name}: ${cap}`)}<figcaption><span>${String(i + 1).padStart(2, '0')}</span>${esc(cap)}</figcaption></figure></li>`).join('')}
      </ol>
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
    </section>

    <section id="get" class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">Get the app</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-3">${esc(L.getTitle)}</h2>
      <p class="text-softWhite/70 max-w-2xl mb-8">${esc(t.idealFor)}</p>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">${L.stores.map(s => `
        <div id="get-${s.os.toLowerCase()}" class="mt-plate p-7 space-y-4">
          <div class="flex flex-wrap items-center gap-2"><h3 class="font-display font-bold text-xl text-softWhite mr-auto">${esc(s.os)}</h3><span class="mt-pill${live(s) ? ' mt-pill--accent' : ''}"><span class="mt-pill__dot"></span>${esc(s.status)}</span></div>
          <p class="text-sm text-softWhite/75">${esc(s.note)}</p>
          ${live(s) ? badge(s) : `<form data-waitlist="${esc(t.name)} ${esc(s.os)}" class="flex gap-2"><label class="sr-only" for="w-${s.os.toLowerCase()}">Email</label><input id="w-${s.os.toLowerCase()}" name="email" type="email" required autocomplete="email" placeholder="you@email.com" class="mt-input flex-1 min-w-0" /><button type="submit" class="mt-btn mt-btn--primary shrink-0">Tell me when it's live</button></form>`}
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
      <span class="mt-label block mb-4">More GRIT tools</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${others.map(o => `
        <a href="/products/${o.slug}/" class="mt-row mt-lift">
          <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico(o.icon)}</span>
          <span><span class="font-display font-bold text-softWhite block">${esc(o.name)}</span><span class="text-xs text-softWhite/65">${esc(o.line)}</span></span>
          <span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span>
        </a>`).join('')}
      </div>
    </section>`;
}
