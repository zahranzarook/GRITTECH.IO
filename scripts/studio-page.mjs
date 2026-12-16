// /products/grit-studio/ (the Grit Studio sales page) and /products/grit-studio/<app>/ (one page per app).
// Apps, copy and prices come from src/grit-studio.js; live prices and "ready to download" come from src/page.js
// and src/studio.js. Downloads happen in the member's account, never on GitHub.
import { existsSync } from 'node:fs';
import { STUDIO_APPS, STUDIO_GROUPS, STUDIO_BUNDLE, STUDIO_PRICE, STUDIO_SAVE, STUDIO_ICON } from '../src/grit-studio.js';

// Screenshots of each app: public/media/products/grit-studio/shots/<app>-1.webp, -2, -3 (1600 x 1000, with -800 copies).
export const studioShots = gid => [1, 2, 3].map(n => `/media/products/grit-studio/shots/${gid}-${n}.webp`).filter(src => existsSync(`public${src}`));

const money = n => `$${Number(n).toFixed(2)}`;
const N = STUDIO_APPS.length;
const WAS = +(N * STUDIO_PRICE).toFixed(2);
const groupOf = key => STUDIO_GROUPS.find(g => g.key === key);
// Apps with no desktop window: they ship as source with their install scripts instead of an installer.
const SOURCE_ONLY = {
  gritbridge: { runs: 'Inside ComfyUI, on macOS, Windows and Linux', download: 'The ComfyUI add-on for macOS, Windows and Linux with install steps, and the full source code' },
  gritmemory: { runs: 'macOS, Windows and Linux (command line and background service)', download: 'Ready-to-run downloads for macOS, Windows and Linux (one-step install, nothing to compile), and the full source code' },
};
export const studioHref = gid => `/products/grit-studio/${gid}/`;
const icon256 = gid => STUDIO_ICON(gid).replace(/\.webp$/, '-256.webp');

export const STUDIO_FAQ = [
  ['Is it really a one-time payment?', `Yes. ${money(STUDIO_PRICE)} for one app, or ${money(STUDIO_BUNDLE.price)} for all ${N}. No subscription, no renewals, no account check to keep an app working. You buy it, it is yours.`],
  ['Where do I download the apps?', 'Right here on grittech.io. After checkout, every app you own is in My Purchases in your GRIT account with its installers. Download as often as you like.'],
  ['Which computers does it run on?', 'Grit Studio apps are desktop apps for macOS, Windows and Linux, with an installer for each. Two are different: GritBridge is a node pack that runs inside ComfyUI, and GritMemory is a command-line tool and background service; both come as source with their install scripts. Each app page says what is in its download.'],
  ['Do I get the source code?', 'Yes. Every download includes the full source code next to the installer, so you can see how it works, change it and build it yourself.'],
  ['Do the AI apps need a subscription?', 'No subscription from us. The AI features run on the provider you choose: bring your own key for a cloud model, or point the app at a model running on your own computer.'],
  ['Do I get updates?', 'You get the version you buy, and it is yours forever. Grit Studio does not need updates to keep working, and nothing switches off when you stop paying, because you never start paying monthly.'],
  ['My computer warns me the first time I open an app. Is that normal?', 'Yes. On macOS, right-click the app and choose Open the first time, or allow it in System Settings, Privacy & Security. On Windows, if SmartScreen shows "Windows protected your PC", choose More info, then Run anyway. You only do this once per app.'],
  ['Can I use it for client and commercial work?', 'Yes. Use the apps for your own work, your business and your clients, and keep everything you make with them.'],
  ['Can I buy one app now and the rest later?', `Yes. Start with the app you need for ${money(STUDIO_PRICE)}. When you want the whole set, all ${N} apps are ${money(STUDIO_BUNDLE.price)} in one payment.`],
];

const DISCLAIMER = 'Grit Studio is built and sold by GRIT Technologies FZE LLC. Product names such as Adobe Photoshop, Microsoft Word or ChatGPT are trademarks of their owners and appear only to describe what each Grit app is an alternative to. GRIT is not affiliated with, endorsed by or sponsored by those companies. Grit Studio builds on open-source software; licences and notices are included in every download.';

const tick = (ico, esc) => t => `<li class="flex items-center gap-2">${ico('i-check', 'ico text-industrialLime')}${esc(t)}</li>`;

// One tile: the app icon, what it is and what it replaces; no price, so people open the app page and see the screenshots first.
function tile(a, { esc }) {
  const href = studioHref(a.gid);
  return `<article class="gs-tile mt-tile mt-plate mt-lift p-1.5 flex flex-col gap-2" data-gs-app="${a.gid}" data-gs-group="${a.group}" data-gs-text="${esc([a.name, a.what, a.alt, groupOf(a.group).name].join(' ').toLowerCase())}">
      <div class="gs-art">
        <img src="${icon256(a.gid)}" srcset="${icon256(a.gid)} 256w, ${STUDIO_ICON(a.gid)} 512w" sizes="128px" alt="${esc(a.name)} icon" width="128" height="128" loading="lazy" decoding="async" />
        <span class="gs-alt">Alternative to ${esc(a.alt)}</span>
      </div>
      <div class="px-2 pt-1 space-y-1 flex-1">
        <h3 class="font-display font-bold text-base leading-snug text-softWhite"><a href="${href}" class="mt-tile__link">${esc(a.name)}</a></h3>
        <p class="text-[13px] text-softWhite/70">${esc(a.what)}</p>
      </div>
      <div class="px-2 pb-2 flex items-center justify-between gap-3 relative z-[2]">
        <span class="font-mono text-[10px] uppercase tracking-wider text-industrialSage">${esc(groupOf(a.group).name)}</span>
        <a href="${href}" class="mt-btn mt-btn--sm shrink-0">Download</a>
      </div>
    </article>`;
}

function bundleBox({ esc, ico }, big = false) {
  return `
    <div class="mt-plate p-7 sm:p-8 space-y-5 border-industrialLime/40" data-gs-bundle>
      <div class="flex items-center justify-between gap-3"><span class="mt-pill mt-pill--accent !py-1 !px-3 !text-[10px]">Best value</span><span class="mt-label">Save ${STUDIO_SAVE}%</span></div>
      <div class="flex items-baseline gap-3 flex-wrap"><span class="font-display font-bold ${big ? 'text-6xl' : 'text-5xl'} text-softWhite" data-price-of="${STUDIO_BUNDLE.id}">${money(STUDIO_BUNDLE.price)}</span><s class="font-mono text-sm text-industrialSage">${money(WAS)}</s><span class="mt-label">one-time</span></div>
      <p class="text-softWhite/80">All ${N} apps. Photo, video, 3D, office and AI. One payment. Yours forever.</p>
      <ul class="space-y-2 text-sm text-softWhite/80">${['No subscription, ever', 'Installers and full source code', 'Downloads from your GRIT account', 'Commercial use included'].map(tick(ico, esc)).join('')}</ul>
      <button type="button" data-buy="${STUDIO_BUNDLE.id}" class="mt-btn mt-btn--primary">Get all ${N} apps</button>
      <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage">Or pick single apps below for ${money(STUDIO_PRICE)} each</p>
    </div>`;
}

export function studioBody({ esc, ico, crumb }) {
  const t = tick(ico, esc);
  const promise = [
    ['i-lock', 'Pay once', 'One payment. No monthly bill, no renewal, no card on file.'],
    ['i-down', 'Keep it forever', 'The apps live on your computer. Nothing switches off, nothing expires.'],
    ['i-file', 'Source included', 'Every download comes with the full source code. Look inside, change anything.'],
    ['i-globe', 'Runs on your computer', 'Your files stay on your disk. No cloud lock-in, no forced sign-in.'],
  ];
  const steps = [
    ['Pick your apps', `One app for ${money(STUDIO_PRICE)}, or the whole studio for ${money(STUDIO_BUNDLE.price)}.`],
    ['Pay once', 'Secure checkout by Ziina. Card, Apple Pay or Google Pay.'],
    ['Download from your account', 'Your installers are in My Purchases straight away. Download whenever you need them.'],
    ['Create without limits', 'Install, open and get to work. No seat count, no usage caps, no monthly reminder.'],
  ];
  const tiles = STUDIO_APPS.map(a => tile(a, { esc })).join('');
  const row = STUDIO_APPS.slice(0, 12);
  return `${crumb('Tools', '/#tools', 'Grit Studio')}

    <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-14 border-b border-softWhite/10">
      <div class="lg:col-span-7 space-y-6">
        <div class="flex flex-wrap items-center gap-2">
          <span class="mt-pill">${ico('i-studio', 'ico text-industrialLime')}Grit Studio</span>
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>${N} desktop apps</span>
        </div>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Stop renting your tools. Own them.</h1>
        <p class="text-lg sm:text-xl text-softWhite/75 max-w-2xl">${N} pro desktop apps for photo, video, 3D, office and AI. Pay once, keep them forever, and unleash your creative freedom without another monthly bill.</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <button type="button" data-buy="${STUDIO_BUNDLE.id}" class="mt-btn mt-btn--primary">Get all ${N} apps</button>
          <a href="#apps" class="mt-btn">Browse the apps</a>
        </div>
        <ul class="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-wider text-industrialSage">
          ${['Pay once', 'Yours forever', 'No subscription', 'Source code included'].map(t).join('')}
        </ul>
      </div>
      <div class="lg:col-span-5">
        <div class="gs-wall mt-plate p-4" aria-hidden="true">
          ${row.map(a => `<img src="${icon256(a.gid)}" alt="" width="96" height="96" decoding="async" />`).join('')}
        </div>
        <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mt-3 text-center">${row.length} of ${N} apps · <a href="#apps" class="text-industrialLime hover:text-softWhite">see them all</a></p>
      </div>
    </section>

    <section class="py-12 border-b border-softWhite/10">
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        ${promise.map(([ic, h, p]) => `
        <div class="mt-well p-5 space-y-2"><span class="mt-key !w-11 text-industrialLime">${ico(ic)}</span><h3 class="font-display font-bold text-softWhite">${esc(h)}</h3><p class="text-sm text-softWhite/70">${esc(p)}</p></div>`).join('')}
      </div>
    </section>

    <section class="py-14 border-b border-softWhite/10">
      <div class="space-y-5">
        <span class="mt-label text-industrialLime block">The subscription stack, replaced</span>
        <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">Everything you rent today has a Grit app you can own.</h2>
        <p class="text-softWhite/75 text-lg">Photoshop, Premiere Pro, Word, Excel, Notion, ChatGPT Desktop, Cursor and more. Every month the bills come in, and the day you stop paying, your tools stop working. Grit Studio flips that: pay once, keep the app, and keep creating on your terms.</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          ${STUDIO_GROUPS.map(g => `
          <a href="#apps" data-gs-jump="${g.key}" class="mt-row mt-lift"><span><span class="font-display font-bold text-softWhite block">${esc(g.name)}</span><span class="text-xs text-softWhite/65">${STUDIO_APPS.filter(a => a.group === g.key).length} apps · ${esc(g.line)}</span></span><span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span></a>`).join('')}
        </div>
      </div>
    </section>

    <section id="apps" class="py-14 border-b border-softWhite/10">
      <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div class="space-y-3 max-w-2xl">
          <span class="mt-label text-industrialLime block">The apps</span>
          <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">${N} apps. Pay once. Yours forever.</h2>
          <p class="text-softWhite/70">Every tile tells you what the app does and which paid app it stands in for. Open one to see everything it can do.</p>
        </div>
        <div class="flex flex-col gap-3 lg:items-end">
          <label for="gs-search" class="sr-only">Search the apps</label>
          <input type="search" id="gs-search" placeholder="Search: Photoshop, video, PDF…" class="mt-input font-mono text-xs lg:w-72" />
        </div>
      </div>
      <div class="mt-seg mb-8" role="tablist" aria-label="Filter apps">
        <button type="button" role="tab" aria-selected="true" data-gs-filter="all">All ${N}</button>
        ${STUDIO_GROUPS.map(g => `<button type="button" role="tab" aria-selected="false" data-gs-filter="${g.key}">${esc(g.name)}</button>`).join('')}
      </div>
      <p id="gs-count" class="font-mono text-xs uppercase tracking-wider text-industrialSage mb-5">${N} apps</p>
      <div id="gs-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">${tiles}
      </div>
      <div id="gs-empty" class="hidden mt-well p-10 text-center font-mono text-sm text-industrialSage">No app matches that yet. Try another word.</div>
    </section>

    <section class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-6">How it works</span>
      <ol class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        ${steps.map(([n, p], i) => `
        <li class="mt-row !items-start">
          <span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">${String(i + 1).padStart(2, '0')}</span>
          <div><h3 class="font-display font-bold text-base text-softWhite">${esc(n)}</h3><p class="text-sm text-softWhite/70">${esc(p)}</p></div>
        </li>`).join('')}
      </ol>
    </section>

    <section class="py-14 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div class="lg:col-span-7 space-y-5">
        <span class="mt-label text-industrialLime block">Creative freedom</span>
        <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">Your tools. Your files. Your rules.</h2>
        <p class="text-softWhite/75 text-lg">No seat limits. No export watermarks. No feature held back for a higher tier. No company deciding your software is now a subscription. Grit Studio is built for people who make things and want to keep making them, on their own computer, for as long as they like.</p>
        <ul class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-softWhite/80">${['Install on your own computers', 'Open your existing files', 'Bring your own AI key or local model', 'Use it for client work'].map(t).join('')}</ul>
      </div>
      <div class="lg:col-span-5">${bundleBox({ esc, ico })}</div>
    </section>

    <section class="py-12 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-4 space-y-3">
        <span class="mt-label text-industrialLime block">Questions</span>
        <h2 class="mt-h2 text-3xl text-softWhite">Before you buy.</h2>
        <p class="text-sm text-softWhite/70">Anything else? Email <a href="mailto:hello@grittech.io" class="text-industrialLime hover:text-softWhite">hello@grittech.io</a> and a real person will answer.</p>
      </div>
      <div class="lg:col-span-8 space-y-3">
        ${STUDIO_FAQ.map(([q, a]) => `
        <details class="mt-faq mt-well p-5"><summary class="font-display font-bold text-softWhite">${esc(q)}</summary><p class="text-sm text-softWhite/70 pt-3">${esc(a)}</p></details>`).join('')}
      </div>
    </section>

    <section class="pt-12 space-y-6">
      <div class="mt-row justify-between flex-col sm:flex-row items-start sm:items-center gap-4">
        <div><h2 class="font-display font-bold text-lg text-softWhite">Own your whole studio for ${money(STUDIO_BUNDLE.price)}.</h2><p class="text-sm text-softWhite/70">${N} apps, one payment, yours forever. That is ${money(STUDIO_BUNDLE.price / N)} an app.</p></div>
        <button type="button" data-buy="${STUDIO_BUNDLE.id}" class="mt-btn mt-btn--primary shrink-0">Get all ${N} apps →</button>
      </div>
      <p class="text-xs text-industrialSage max-w-4xl">${esc(DISCLAIMER)}</p>
    </section>`;
}

// One app's page.
export function studioAppBody(a, { esc, ico, crumb, media, updated }) {
  const shots = studioShots(a.gid);
  const g = groupOf(a.group);
  const t = tick(ico, esc);
  const more = STUDIO_APPS.filter(x => x.group === a.group && x.gid !== a.gid).slice(0, 6);
  const meta = [
    ['Alternative to', esc(a.alt)],
    ['Category', `<a href="/products/grit-studio/#apps" class="hover:text-industrialLime">${esc(g.name)}</a>`],
    ['Runs on', SOURCE_ONLY[a.gid]?.runs || 'macOS, Windows and Linux'],
    ['In the download', SOURCE_ONLY[a.gid]?.download || 'Desktop installers for macOS, Windows and Linux, and the full source code'],
    ['Payment', 'One-time. No subscription'],
    ...(updated ? [['Updated', updated]] : []),
    ['Made by', 'GRIT Technologies'],
  ];
  return `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      <a href="/products/grit-studio/" class="hover:text-softWhite">Grit Studio</a> <span class="mx-2">/</span>
      <span class="text-industrialLime">${esc(a.name)}</span>
    </nav>

    <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pb-14 border-b border-softWhite/10">
      <div class="${shots.length ? 'lg:col-span-7' : 'lg:col-span-5'}">
        ${shots.length ? `<div class="mt-window">
          <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">${esc(a.name)}</span></div>
          ${media(shots, 'i-studio', 'Preview', '!rounded-none !shadow-none !border-0 gs-shots', { name: `${a.name} screenshot`, controls: true })}
        </div>
        <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mt-3">Real screenshots of ${esc(a.name)}.${shots.length > 1 ? ' Use the arrows to see more.' : ''}</p>` : `<div class="gs-hero mt-plate">
          <img src="${STUDIO_ICON(a.gid)}" alt="${esc(a.name)} icon" width="256" height="256" decoding="async" />
        </div>`}
      </div>
      <div class="${shots.length ? 'lg:col-span-5' : 'lg:col-span-7'} space-y-6">
        ${shots.length ? `<img src="${STUDIO_ICON(a.gid)}" alt="${esc(a.name)} icon" width="72" height="72" class="gs-appicon" decoding="async" />` : ''}
        <div class="flex flex-wrap items-center gap-2">
          <span class="mt-pill">${ico('i-studio', 'ico text-industrialLime')}Grit Studio · ${esc(g.name)}</span>
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>Alternative to ${esc(a.alt)}</span>
        </div>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">${esc(a.name)}</h1>
        <p class="font-display font-semibold text-xl text-softWhite/90">${esc(a.what)}.</p>
        <p class="text-lg text-softWhite/75">${esc(a.pitch)}</p>
        <a href="#buy" class="mt-btn mt-btn--primary self-start inline-flex">Download ${esc(a.name)}</a>
      </div>
    </section>

    <section class="py-14 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div class="lg:col-span-7 space-y-5">
        <span class="mt-label text-industrialLime block">What you can do</span>
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">Everything you used ${esc(a.alt)} for. Without the subscription.</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          ${a.features.map(f => `
          <div class="mt-well p-5 flex items-start gap-3">${ico('i-check', 'ico text-industrialLime shrink-0 mt-0.5')}<span class="font-display font-semibold text-softWhite">${esc(f)}</span></div>`).join('')}
        </div>
      </div>
      <div class="lg:col-span-5 space-y-4">
        <dl class="mt-well p-5 grid grid-cols-[auto,1fr] gap-x-6 gap-y-2.5 text-sm">
          ${meta.map(([k, v]) => `<dt class="mt-label">${k}</dt><dd class="text-softWhite/85">${v}</dd>`).join('')}
        </dl>
        <ul class="mt-plate p-6 space-y-2.5 text-sm text-softWhite/85">${['Pay once, keep it forever', 'Installer and source code in your GRIT account', 'Runs on your computer, your files stay on your disk', 'Commercial use included'].map(t).join('')}</ul>
      </div>
    </section>

    <section id="buy" class="py-14 border-b border-softWhite/10 scroll-mt-24">
      <div class="mt-plate p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div class="lg:col-span-7 space-y-5">
          <span class="mt-label text-industrialLime block">Get ${esc(a.name)}</span>
          <div class="flex items-baseline gap-3 flex-wrap">
            <span data-price-of="${a.gid}" class="font-display font-bold text-4xl text-softWhite">${money(STUDIO_PRICE)}</span>
            <span class="font-mono text-[11px] uppercase tracking-wider text-industrialSage">one-time · USD · yours forever</span>
          </div>
          <div class="flex flex-col sm:flex-row gap-3">
            <button type="button" data-buy="${a.gid}" class="mt-btn mt-btn--primary">Buy ${esc(a.name)}</button>
            <button type="button" data-add="${a.gid}" class="mt-btn">Add to cart</button>
          </div>
          <div data-access-slot="${a.gid}"></div>
        </div>
        <div class="lg:col-span-5 mt-row !items-start flex-col gap-4 border-industrialLime/30">
          <div><h3 class="font-display font-bold text-softWhite text-base">Get ${esc(a.name)} and all ${N - 1} other apps.</h3>
            <p class="text-sm text-softWhite/70">The whole Grit Studio is ${money(STUDIO_BUNDLE.price)} once. Save ${STUDIO_SAVE}% on buying apps one by one.</p></div>
          <button type="button" data-buy="${STUDIO_BUNDLE.id}" class="mt-btn mt-btn--sm">Get all ${N} apps</button>
        </div>
      </div>
    </section>

    <section class="py-12 border-b border-softWhite/10">
      <span class="mt-label block mb-4">More in ${esc(g.name.toLowerCase())}</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${more.map(x => `
        <a href="${studioHref(x.gid)}" class="mt-row mt-lift">
          <img src="${icon256(x.gid)}" alt="" width="44" height="44" class="gs-mini" loading="lazy" decoding="async" />
          <span><span class="font-display font-bold text-softWhite block">${esc(x.name)}</span><span class="font-mono text-[11px] text-industrialSage">Alternative to ${esc(x.alt)}</span></span>
          <span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span>
        </a>`).join('')}
      </div>
      <a href="/products/grit-studio/#apps" class="inline-block mt-6 font-mono text-[11px] uppercase tracking-wider text-industrialLime hover:text-softWhite">See all ${N} apps →</a>
    </section>

    <section class="py-12 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-4 space-y-3">
        <span class="mt-label text-industrialLime block">Questions</span>
        <h2 class="mt-h2 text-3xl text-softWhite">Before you buy.</h2>
      </div>
      <div class="lg:col-span-8 space-y-3">
        ${STUDIO_FAQ.slice(0, 6).map(([q, x]) => `
        <details class="mt-faq mt-well p-5"><summary class="font-display font-bold text-softWhite">${esc(q)}</summary><p class="text-sm text-softWhite/70 pt-3">${esc(x)}</p></details>`).join('')}
      </div>
    </section>
    <p class="pt-8 text-xs text-industrialSage max-w-4xl">${esc(DISCLAIMER)}</p>`;
}

export const STUDIO_TITLE = `Grit Studio: ${N} pro desktop apps. Pay once, own them forever`;
export const STUDIO_DESC = `${N} desktop apps for photo, video, 3D, office and AI. Alternatives to Photoshop, Premiere Pro, Word, Excel, ChatGPT and more. ${money(STUDIO_PRICE)} each or all ${N} for ${money(STUDIO_BUNDLE.price)}. No subscription.`;
