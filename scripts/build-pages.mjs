// Builds the service, market and tool pages from src/data.js, and refreshes the homepage tiles.
// Shared chrome (head, icon sprite, nav, footer, cart, toast) is taken from index.html so every page stays in sync.
// Runs automatically before `npm run dev` and `npm run build`.
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { SERVICES, STORE, PRODUCTS, TOOLS, buildForMeUrl } from '../src/data.js';
import { FAQ_GROUPS } from '../src/faq.js';
import { officeBody } from './office-page.mjs';
import { buildSectionPages } from './section-pages.mjs';
import { buildUaePage } from './uae-page.mjs';
import { SERVICE_FAQS } from '../src/service-faqs.js';
import { PRODUCT_SEO } from '../src/product-seo.js';
import { buildAcademyPages } from './academy-pages.mjs';
import { buildJournalPages } from './journal-pages.mjs';
import { loadReviews } from './reviews.mjs';
import { buildFreeToolsPages } from './free-tools-pages.mjs';
import { buildAlternativesPages } from './alternatives-pages.mjs';
import { websitesBody, websitesLd, WEB_TITLE, WEB_DESC, WEB_OG } from './websites-page.mjs';
import { appsBody, appsLd, APP_TITLE, APP_DESC, APP_OG } from './apps-page.mjs';
import { buildDeadCeylon } from './dead-ceylon-page.mjs';
import { buildDeadCeylonPress } from './dead-ceylon-press.mjs';
import { gamesBody, gamesLd, GAME_TITLE, GAME_DESC, GAME_OG } from './games-page.mjs';
import { aiBody, aiLd, AI_TITLE, AI_DESC, AI_OG } from './ai-page.mjs';
import { adsBody, adsLd, adsMediaStatus, ADS_TITLE, ADS_DESC } from './ads-page.mjs';
import { STORIES, storyBody } from './story-pages.mjs';
import { launchBody } from './launch-page.mjs';
import { APPS } from '../src/apps.js';
import { badge, badges, badgeCredit, storeLinks } from './store-badges.mjs';
import { appCards, ourAppsBody, ourAppsLd, OUR_APPS_TITLE, OUR_APPS_DESC } from './our-apps-page.mjs';
import { buildCaseStudies, caseTiles, caseFilters } from './case-studies.mjs';
import { pricingBody, passStrip, passChoice, bundleChoice } from './pricing-page.mjs';
import { skillsBody, SKILLS_FAQ } from './ai-skills-page.mjs';
import { SKILL_LABEL, SKILL_SETS, SKILL_BUNDLE } from '../src/ai-skills.js';
import { workflowsBody, WORKFLOWS_FAQ } from './ai-workflows-page.mjs';
import { WORKFLOW_PACKS, WORKFLOW_BUNDLE, WORKFLOW_COUNT, PACK_PRICE } from '../src/ai-workflows.js';
import { STUDIO_APPS, STUDIO_BUNDLE, STUDIO_PRICE } from '../src/grit-studio.js';
import { studioBody, studioAppBody, studioHref, STUDIO_TITLE, STUDIO_DESC } from './studio-page.mjs';

const HOME = 'index.html';
const SITE = 'https://grittech.io';
// The real AI workflow packs (workflows/packs/<industry>.mjs): each product page lists what every workflow does, from the same source as the files sold.
const WF_PACKS = Object.fromEntries(await Promise.all(readdirSync(new URL('../workflows/packs/', import.meta.url)).filter(f => f.endsWith('.mjs'))
  .map(async f => [f.replace(/\.mjs$/, ''), (await import(new URL(`../workflows/packs/${f}`, import.meta.url))).default])));
const plain = t => String(t).replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
// Return policy for Google merchant listings, as in /terms/ (9. Refunds): digital products can't be returned;
// a refund is only for a fault we can't fix. Countries: where GRIT customers and search traffic come from.
const RETURN_POLICY = { '@type': 'MerchantReturnPolicy', returnPolicyCategory: 'https://schema.org/MerchantReturnNotPermitted', merchantReturnLink: `${SITE}/terms/`,
  applicableCountry: ['AE', 'SA', 'QA', 'KW', 'BH', 'OM', 'US', 'GB', 'CA', 'AU', 'IN', 'PK', 'LK', 'BR', 'DE'] };
let home = readFileSync(HOME, 'utf8');

const grab = (re, what) => {
  const m = home.match(re);
  if (!m) throw new Error(`build-pages: could not find ${what} in index.html`);
  return m[0];
};
// Point in-page links at the homepage (only <a> tags; SVG <use href="#icon"> must stay as is).
const absolute = html => html.replace(/(<a\b[^>]*?\shref=")#/g, '$1/#');

const headBase = grab(/^[\s\S]*?<\/head>/, 'head')
  .replace(/<title>[\s\S]*?<\/title>/, '<title>__TITLE__</title>')
  .replace(/<meta name="description"[^>]*>/, '<meta name="description" content="__DESC__" />');
const sprite = grab(/ {2}<svg width="0" height="0"[\s\S]*?<\/svg>\n/, 'icon sprite');
const nav = absolute(grab(/ {2}<!-- =+\s+NAV[\s\S]*?(?=\n {2}<main>)/, 'nav'));
const footer = absolute(grab(/ {2}<footer[\s\S]*?<\/footer>/, 'footer'));
const cart = grab(/ {2}<!-- Cart -->[\s\S]*?(?=\n\n {2}<div id="toast-box")/, 'cart drawer');
const toast = grab(/ {2}<div id="toast-box"[\s\S]*?<\/div>\n {2}<\/div>|<div id="toast-box"[\s\S]*?<\/p>\n {2}<\/div>/, 'toast');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ico = (id, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;

// Cover slot: a slideshow when `media` is a list, one image/video when it's a path, otherwise the engraved placeholder.
const SLIDE_NAMES = ['Overview', 'Features', 'Examples', 'How it works'];
const srcset = src => (/\.webp$/i.test(src) ? ` srcset="${src.replace(/\.webp$/i, '-800.webp')} 800w, ${src} 1376w" sizes="(min-width: 1024px) 50vw, 100vw"` : '');
function slide(src, alt, active, poster = '') {
  if (/\.(mp4|webm)$/i.test(src)) return `<video class="mt-slide${active ? ' is-active' : ''}" data-live src="${src}"${poster ? ` poster="${poster}"` : ''} muted loop playsinline preload="none" aria-label="${esc(alt)}"></video>`;
  return `<img class="mt-slide${active ? ' is-active' : ''}" src="${src}"${srcset(src)} alt="${esc(alt)}" loading="lazy" decoding="async" />`;
}
function media(src, icon, label, extra = '', { name = '', controls = false, names = SLIDE_NAMES } = {}) {
  const list = Array.isArray(src) ? src : (src ? [src] : []);
  if (!list.length) return `<div class="mt-media ${extra}" data-media="">${ico(icon, 'ico')}<span class="mt-media__label">${label}</span></div>`;
  const imgs = list.map((s, i) => slide(s, `${name} ${names[i] || ''}`.trim(), i === 0, list.find(x => !/\.(mp4|webm)$/i.test(x)))).join('');
  if (list.length === 1) return `<div class="mt-media ${extra}">${imgs}</div>`;
  const dots = list.map((_, i) => controls
    ? `<button type="button" data-dot aria-label="Show slide ${i + 1}" aria-current="${i === 0}"></button>`
    : `<span data-dot aria-hidden="true" aria-current="${i === 0}"></span>`).join('');
  const arrows = controls
    ? `<button type="button" class="mt-slides__arrow mt-slides__arrow--prev" data-prev aria-label="Previous slide"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg></button><button type="button" class="mt-slides__arrow mt-slides__arrow--next" data-next aria-label="Next slide"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5.5L16 12l-6.5 6.5"/></svg></button>`
    : '';
  return `<div class="mt-media mt-slides ${extra}" data-slides>${imgs}${arrows}<div class="mt-slides__dots">${dots}</div></div>`;
}

// size(i, n) can return 'mt-tile--feature' (2x2) or 'mt-tile--wide' / 'mt-tile--full' (a horizontal card); see main.css.
function tiles(items, base, label, size = () => '') {
  // A card, not one big link: the slideshow arrows/dots are real buttons, and the title link
  // stretches over the rest of the card so clicking anywhere else still opens the page.
  return items.map((it, i) => `
          <article class="mt-tile mt-plate mt-lift p-1.5 flex flex-col gap-2${size(i, items.length) ? ' ' + size(i, items.length) : ''}">
            ${media(it.media, it.icon, label, '', { name: it.name, controls: true })}
            <div class="px-1.5 pb-1.5 space-y-1">
              <div class="flex items-center justify-between gap-2">
                <h3 class="font-display font-bold text-[15px] leading-snug text-softWhite"><a href="${base}/${it.slug}/" class="mt-tile__link">${esc(it.name)}</a></h3>
                <span class="mt-tile__arrow" aria-hidden="true">→</span>
              </div>
              <p class="text-xs leading-relaxed text-softWhite/65">${esc(it.card)}</p>
            </div>
          </article>`).join('');
}

function miniTiles(items, base, current) {
  return items.filter(it => it.slug !== current).map(it => `
        <a href="${base}/${it.slug}/" class="mt-row mt-lift">
          <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico(it.icon)}</span>
          <span class="font-display font-bold text-softWhite">${esc(it.name)}</span>
          <span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span>
        </a>`).join('');
}

// --- Homepage tiles -------------------------------------------------------
const region = (name, html) => {
  const re = new RegExp(`(<!-- @tiles:${name} -->)[\\s\\S]*?(\\s*<!-- /@tiles:${name} -->)`);
  if (!re.test(home)) throw new Error(`build-pages: missing @tiles:${name} markers in index.html`);
  home = home.replace(re, `$1${html}$2`);
};
// AI Ads & Content is shown by the AI product shoots block under these tiles, so the tile row is the four main services.
region('services', tiles(SERVICES.filter(s => s.slug !== 'ads-video'), '/services', 'Cover soon'));
// Market: the first category is the big 2x2 tile, the last one a full-width card under the grid.
region('market', tiles(STORE, '/market', 'Preview soon', (i, n) => i === 0 ? 'mt-tile--feature' : i === n - 1 ? 'mt-tile--full' : ''));
// GRIT Tools: product cards with a screenshot slideshow, all the same size (4 across on wide screens), so the grid
// has no gaps. The flagship keeps its lime rim; the last card links to the free online tools (/free-tools/).
const FREE_TOOLS_TILE = { slug: '', href: '/free-tools/', icon: 'i-grid', name: 'Free online tools', label: 'Free · In your browser', status: 'Free',
  line: '45+ free tools: convert files, edit PDFs and images, make QR codes and more. No sign-up.', ways: ['Converters', 'PDF', 'Image'],
  shots: '/media/products/free-tools/directory.webp' };
region('tools', [...TOOLS, FREE_TOOLS_TILE].map(t => `
          <article class="mt-tile mt-plate mt-lift mt-tool${t.flagship ? ' mt-tool--flagship' : ''} p-1.5">
            ${media(t.shots || t.media, t.icon, 'Preview soon', '', { name: t.name, controls: true })}
            <div class="px-1.5 pb-1.5 flex flex-col gap-3 flex-1">
              <div class="flex items-center gap-3">
                <span class="mt-key !w-10 shrink-0 text-industrialLime">${ico(t.icon)}</span>
                <div class="min-w-0">
                  <span class="mt-label text-industrialLime block">${esc(t.label)}</span>
                  <h3 class="font-display font-bold text-lg leading-tight text-softWhite"><a href="${t.href || `/products/${t.slug}/`}" class="mt-tile__link">${esc(t.name)}</a></h3>
                </div>
                <span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span>
              </div>
              <p class="text-sm text-softWhite/70">${esc(t.line)}</p>
              <div class="mt-tool__ways mt-auto">
                ${t.ways.map(w => `<span class="mt-tag">${esc(w)}</span>`).join('')}
                <span class="mt-tag mt-tag--accent">${esc(t.status)}</span>
              </div>
            </div>
          </article>`).join(''));
// Our published apps with their store badges (src/apps.js, scripts/our-apps-page.mjs).
region('apps', `${appCards({ esc, h: 'h4' })}
          ${badgeCredit}`);
// Built at GRIT: case study cards and their filters (src/case-studies.js, scripts/case-studies.mjs).
region('work', caseTiles({ esc }));
region('work-filters', caseFilters());
writeFileSync(HOME, home);

// --- Page shell -----------------------------------------------------------
function page({ title, desc, route, body, extra = '', head = '' }) {
  const navActive = nav.replace(`data-route="${route}" class="nav-item"`, `data-route="${route}" class="nav-item active"`);
  return `${headBase.replace('__TITLE__', esc(title)).replace('__DESC__', esc(desc)).replace('</head>', head ? `${head}
</head>` : '</head>')}
<body class="selection:bg-industrialLime selection:text-obsidian">

${sprite}
${navActive}

  <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24">
${body}
  </main>

${footer}

${cart}
${extra}
${toast}

  <script type="module" src="/src/page.js"></script>
</body>
</html>
`;
}

const crumb = (section, href, name) => `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      <a href="${href}" class="hover:text-softWhite">${section}</a> <span class="mx-2">/</span>
      <span class="text-industrialLime">${esc(name)}</span>
    </nav>`;

const breadcrumbLd = trail => ({ '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ...trail].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) });

// --- Service pages --------------------------------------------------------
for (const s of SERVICES) {
  if (s.slug === 'websites') {  // its own page: packages, compare, care plans and an enquiry form (scripts/websites-page.mjs)
    const body = websitesBody({ esc, ico, crumb }) + `

    <section class="pt-6">
      <span class="mt-label block mb-4">Other services</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${miniTiles(SERVICES, '/services', s.slug)}
      </div>
    </section>`;
    mkdirSync('services/websites', { recursive: true });
    const ld = { '@context': 'https://schema.org', '@graph': [...websitesLd(SITE), breadcrumbLd([['Services', '/services/'], [s.name, '/services/websites/']])] };
    writeFileSync('services/websites/index.html', page({ title: WEB_TITLE, desc: WEB_DESC, route: 'services', body,
      extra: '  <script type="module" src="/src/websites-service.js"></script>',
      head: `  <link rel="canonical" href="${SITE}/services/websites/" />\n  <meta property="og:image" content="${SITE}${WEB_OG.img}" />\n  <meta property="og:image:width" content="1200" />\n  <meta property="og:image:height" content="896" />\n  <meta property="og:image:alt" content="${esc(WEB_OG.alt)}" />\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
    continue;
  }
  if (s.slug === 'ai-automation') {  // its own page: packages, care plans, ready-made AI products and an enquiry form (scripts/ai-page.mjs)
    const body = aiBody({ esc, ico, crumb }) + `

    <section class="pt-6">
      <span class="mt-label block mb-4">Other services</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${miniTiles(SERVICES, '/services', s.slug)}
      </div>
    </section>`;
    mkdirSync('services/ai-automation', { recursive: true });
    const ld = { '@context': 'https://schema.org', '@graph': [...aiLd(SITE), breadcrumbLd([['Services', '/services/'], [s.name, '/services/ai-automation/']])] };
    writeFileSync('services/ai-automation/index.html', page({ title: AI_TITLE, desc: AI_DESC, route: 'services', body,
      extra: '  <script type="module" src="/src/websites-service.js"></script>',
      head: `  <link rel="canonical" href="${SITE}/services/ai-automation/" />\n  <meta property="og:image" content="${SITE}${AI_OG.img}" />\n  <meta property="og:image:width" content="1376" />\n  <meta property="og:image:height" content="768" />\n  <meta property="og:image:alt" content="${esc(AI_OG.alt)}" />\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
    continue;
  }
  if (s.slug === 'mobile-apps') {  // its own page: app types, live demos, packages and an enquiry form (scripts/apps-page.mjs)
    const body = appsBody({ esc, ico, crumb }) + `

    <section class="pt-6">
      <span class="mt-label block mb-4">Other services</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${miniTiles(SERVICES, '/services', s.slug)}
      </div>
    </section>`;
    mkdirSync('services/mobile-apps', { recursive: true });
    const ld = { '@context': 'https://schema.org', '@graph': [...appsLd(SITE), breadcrumbLd([['Services', '/services/'], [s.name, '/services/mobile-apps/']])] };
    writeFileSync('services/mobile-apps/index.html', page({ title: APP_TITLE, desc: APP_DESC, route: 'services', body,
      extra: '  <script type="module" src="/src/websites-service.js"></script>',
      head: `  <link rel="canonical" href="${SITE}/services/mobile-apps/" />\n  <meta property="og:image" content="${SITE}${APP_OG.img}" />\n  <meta property="og:image:width" content="1376" />\n  <meta property="og:image:height" content="768" />\n  <meta property="og:image:alt" content="${esc(APP_OG.alt)}" />\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
    continue;
  }
  if (s.slug === 'game-development') {  // its own page: game builder, playable racer, our games and an enquiry form (scripts/games-page.mjs)
    const body = gamesBody({ esc, ico, crumb }) + `

    <section class="pt-6">
      <span class="mt-label block mb-4">Other services</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${miniTiles(SERVICES, '/services', s.slug)}
      </div>
    </section>`;
    mkdirSync('services/game-development', { recursive: true });
    const ld = { '@context': 'https://schema.org', '@graph': [...gamesLd(SITE), breadcrumbLd([['Services', '/services/'], [s.name, '/services/game-development/']])] };
    writeFileSync('services/game-development/index.html', page({ title: GAME_TITLE, desc: GAME_DESC, route: 'services', body,
      extra: '  <script type="module" src="/src/games-service.js"></script>',
      head: `  <link rel="canonical" href="${SITE}/services/game-development/" />\n  <meta property="og:image" content="${SITE}${GAME_OG.img}" />\n  <meta property="og:image:width" content="1376" />\n  <meta property="og:image:height" content="774" />\n  <meta property="og:image:alt" content="${esc(GAME_OG.alt)}" />\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
    continue;
  }
  if (s.slug === 'ads-video') {  // its own page: product shoots, video ads, motion graphics, content engine (scripts/ads-page.mjs)
    const body = adsBody({ esc, ico, crumb }) + `

    <section class="pt-6">
      <span class="mt-label block mb-4">Other services</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${miniTiles(SERVICES, '/services', s.slug)}
      </div>
    </section>`;
    const m = adsMediaStatus();
    if (!m.shoots || !m.videoAds || !m.motion) console.warn(`ads page: real work missing in public/media/services/ads/ (shoots ${m.shoots}, video ads ${m.videoAds}, motion ${m.motion}); empty frames shown.`);
    mkdirSync('services/ads-video', { recursive: true });
    const ld = { '@context': 'https://schema.org', '@graph': [...adsLd(SITE), breadcrumbLd([['Services', '/services/'], [s.name, '/services/ads-video/']])] };
    writeFileSync('services/ads-video/index.html', page({ title: ADS_TITLE, desc: ADS_DESC, route: 'services', body,
      extra: '  <script type="module" src="/src/ads-service.js"></script>',
      head: `  <link rel="canonical" href="${SITE}/services/ads-video/" />\n  <meta property="og:image" content="${SITE}/media/work/ad-campaign.webp" />\n  <meta property="og:image:width" content="1376" />\n  <meta property="og:image:height" content="768" />\n  <meta property="og:image:alt" content="A perfume campaign made with AI by GRIT Technologies" />\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
    continue;
  }
  const body = `${crumb('Services', '/services/', s.name)}

    <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-20 border-b border-softWhite/10">
      <div class="lg:col-span-6 space-y-6">
        <span class="mt-pill">${ico(s.icon, 'ico text-industrialLime')}${esc(s.name)}</span>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">${esc(s.title)}</h1>
        <p class="text-lg sm:text-xl text-softWhite/75 max-w-xl">${esc(s.tagline)}</p>
        <div class="flex flex-col sm:flex-row gap-4">
          <a href="/?start=${s.key}" class="mt-btn mt-btn--primary">Start a Project →</a>
          <a href="#approach" class="mt-btn">How We Work</a>
        </div>
      </div>
      <div class="lg:col-span-6">
        <div class="mt-window">
          <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">${esc(s.name)}</span></div>
          ${media(s.media, s.icon, 'Cover soon', '!rounded-none !shadow-none !border-0', { name: s.name, controls: true })}
        </div>
      </div>
    </section>

${s.demos ? `
    <section class="py-16 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">Live demos</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">Try one before you talk to us.</h2>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        ${s.demos.map(([n, t, href, img, vid]) => `
        <article class="mt-tile mt-plate mt-lift p-4 flex flex-col gap-4">
          <div class="mt-media">${vid ? `<video data-live src="${vid}" poster="${img}" muted loop playsinline preload="none" aria-label="${esc(n)} demo"></video>` : `<img src="${img}" alt="${esc(n)} demo" loading="lazy" decoding="async" />`}<span class="mt-badge">Live demo</span></div>
          <div class="px-2 pb-2 flex items-center justify-between gap-4">
            <div><h3 class="font-display font-bold text-xl text-softWhite"><a href="${href}" target="_blank" rel="noopener" class="mt-tile__link">${esc(n)}</a></h3><p class="text-sm text-softWhite/70">${esc(t)}</p></div>
            <span class="mt-tile__arrow" aria-hidden="true">↗</span>
          </div>
        </article>`).join('')}
      </div>
    </section>` : ''}
    <section class="py-20 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">What we build</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-10">Everything you need, built properly.</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        ${s.build.map(([ic, name, text]) => `
        <div class="mt-well p-6 space-y-3">
          <span class="mt-key !w-11 text-industrialLime">${ico(ic)}</span>
          <h3 class="font-display font-bold text-lg text-softWhite">${esc(name)}</h3>
          <p class="text-sm text-softWhite/70">${esc(text)}</p>
        </div>`).join('')}
      </div>
    </section>

    <section id="approach" class="py-20 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div class="lg:col-span-4 space-y-4">
        <span class="mt-label text-industrialLime block">How we approach it</span>
        <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">Step by step, with you at every stage.</h2>
        <p class="text-softWhite/70">You always know what's happening next, and nothing goes live until you're happy.</p>
      </div>
      <ol class="lg:col-span-8 space-y-3">
        ${s.steps.map(([name, text], i) => `
        <li class="mt-row">
          <span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">${String(i + 1).padStart(2, '0')}</span>
          <div><h3 class="font-display font-bold text-base text-softWhite">${esc(name)}</h3><p class="text-sm text-softWhite/70">${esc(text)}</p></div>
        </li>`).join('')}
      </ol>
    </section>

    <section class="py-20 grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="mt-plate p-8 space-y-5">
        <span class="mt-label text-industrialLime block">Included</span>
        <ul class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-softWhite/85">
          ${s.included.map(x => `<li class="flex items-center gap-3">${ico('i-check', 'ico text-industrialLime')}${esc(x)}</li>`).join('')}
        </ul>
      </div>
      <div class="mt-plate p-8 space-y-5 flex flex-col">
        <span class="mt-label text-industrialLime block">Ideal for</span>
        <p class="text-lg text-softWhite/85 flex-1">${esc(s.idealFor)}</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="/?start=${s.key}" class="mt-btn mt-btn--primary">Get a Free Quote →</a>
          <a href="/#contact" class="mt-btn">Ask a Question</a>
        </div>
      </div>
    </section>

${(SERVICE_FAQS[s.slug] || []).length ? `
    <section id="faq" class="pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div class="lg:col-span-4 space-y-4">
        <span class="mt-label text-industrialLime block">Questions</span>
        <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite">${esc(s.name)} FAQ</h2>
        <p class="text-softWhite/70">Straight answers to what businesses ask us before they start. More in our <a href="/faq/" class="text-industrialLime hover:text-softWhite">guides &amp; FAQ</a>.</p>
      </div>
      <div class="lg:col-span-8 space-y-3">${SERVICE_FAQS[s.slug].map(([q, a], i) => `
        <details class="mt-faq mt-well p-5"${i === 0 ? ' open' : ''}><summary><h3 class="font-display font-bold text-softWhite text-base">${esc(q)}</h3></summary><p class="text-sm sm:text-base text-softWhite/75 leading-relaxed pt-3">${esc(a)}</p></details>`).join('')}
      </div>
    </section>` : ''}

    <section class="pt-6">
      <span class="mt-label block mb-4">Other services</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${miniTiles(SERVICES, '/services', s.slug)}
      </div>
    </section>`;
  mkdirSync(`services/${s.slug}`, { recursive: true });
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Service', '@id': `${SITE}/services/${s.slug}/#service`, name: s.name, serviceType: s.name, description: s.tagline,
      url: `${SITE}/services/${s.slug}/`, provider: { '@id': `${SITE}/#organization` }, areaServed: 'Worldwide', audience: { '@type': 'BusinessAudience', name: s.idealFor },
      hasOfferCatalog: { '@type': 'OfferCatalog', name: `${s.name} services`, itemListElement: s.build.map(([, name, text]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, description: text } })) } },
    breadcrumbLd([['Services', '/services/'], [s.name, `/services/${s.slug}/`]]),
    ...((SERVICE_FAQS[s.slug] || []).length ? [{ '@type': 'FAQPage', '@id': `${SITE}/services/${s.slug}/#faq`, mainEntity: SERVICE_FAQS[s.slug].map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }] : []),
  ] };
  writeFileSync(`services/${s.slug}/index.html`, page({ title: `${s.name} — GRIT Technologies`, desc: s.seoDesc || s.tagline, route: 'services', body,
    head: `  <link rel="canonical" href="${SITE}/services/${s.slug}/" />\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
}

// --- Store pages ----------------------------------------------------------
const priceText = p => (p.price === 0 ? 'Free' : `$${p.price}`);
const catBy = key => STORE.find(c => c.cat === key);
const productHref = p => `/market/${catBy(p.cat).slug}/${p.id}/`;
// Category pages list their products as an ItemList of links (Google's summary-page pattern). Full Product
// markup (price, image, availability) lives only on each product's own page, so Search Console sees no half-filled products.
const itemList = items => ({ '@type': 'ItemList', itemListElement: items.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title, url: SITE + productHref(p) })) });

const NOUN = { themes: 'theme', apps: 'app theme', ui: 'bundle', assets: 'pack', files: 'pack', prompts: 'pack' };
const HOW = [
  ['Preview it live', 'Open the live demo and click around before you buy. What you see is what you get.'],
  ['Pick how you pay', 'Buy just this one, or get everything in the Market with the Founder\'s Pass. Your files are in your account straight away.'],
  ['Make it yours', 'Swap in your logo, colours and content with the setup guide, then publish.'],
];
const FAQ = [
  ['Is this a one-time payment?', 'Yes. You pay once and keep the files, including every update to that product. Need more than one? The Founder\'s Pass covers everything in the Market for 30 days.'],
  ['Can I use it commercially?', 'Yes. You get full access and full commercial rights: use it for your business, your clients and anything you sell. Just don\'t resell the files themselves.'],
  ['Do I need to know how to code?', 'Themes come with a step-by-step setup guide. If you\'d rather not touch code, we can set it up for you as a service.'],
  ['What if something doesn\'t work?', 'Email hello@grittech.io and a real person will help you fix it.'],
  ['Can you customise it for my business?', 'Yes. Every theme can be tailored by our team. Start a project and tell us what you need.'],
];

const howItWorks = `
    <section class="py-12 border-t border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-6">How it works</span>
      <ol class="grid grid-cols-1 md:grid-cols-3 gap-4">
        ${HOW.map(([n, t], i) => `
        <li class="mt-row !items-start">
          <span class="mt-key !w-11 shrink-0 font-mono text-xs font-bold text-industrialLime">${String(i + 1).padStart(2, '0')}</span>
          <div><h3 class="font-display font-bold text-base text-softWhite">${esc(n)}</h3><p class="text-sm text-softWhite/70">${esc(t)}</p></div>
        </li>`).join('')}
      </ol>
    </section>`;

// Buyer reviews (scripts/reviews.mjs): approved reviews only, shown in full; the star rating in the Product data counts exactly these.
const REVIEWS = await loadReviews();
const reviewDate = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
const starRow = n => `<span class="text-industrialLime tracking-wider" aria-hidden="true">${'★'.repeat(n)}<span class="text-softWhite/20">${'★'.repeat(5 - n)}</span></span>`;
const avgOf = list => Math.round(list.reduce((s, r) => s + r.rating, 0) / list.length * 10) / 10;
const reviewsFor = (p, list) => {
  const write = `<a href="/account/?tab=purchases&amp;review=${p.id}" rel="nofollow" class="mt-btn mt-btn--sm">${list.length ? 'Bought it? Write a review' : 'Bought it? Write the first review'}</a>`;
  if (!list.length) return `
    <section class="py-10 border-t border-softWhite/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4" aria-labelledby="reviews-h">
      <div><h2 id="reviews-h" class="font-display font-bold text-xl text-softWhite">Reviews</h2><p class="text-sm text-softWhite/70">No reviews yet. Reviews come only from verified buyers.</p></div>
      ${write}
    </section>`;
  const avg = avgOf(list);
  return `
    <section class="py-12 border-t border-softWhite/10 space-y-6" aria-labelledby="reviews-h">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div class="space-y-2"><span class="mt-label text-industrialLime block">Verified buyers</span>
          <h2 id="reviews-h" class="mt-h2 text-3xl text-softWhite">Reviews</h2>
          <p class="text-sm text-softWhite/80">${starRow(Math.round(avg))} <b class="text-softWhite">${avg} out of 5</b> · ${list.length} review${list.length === 1 ? '' : 's'}</p></div>
        ${write}
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${list.map(r => `<article class="mt-plate p-5 space-y-2">
          <p>${starRow(r.rating)} <span class="sr-only">${r.rating} out of 5</span></p>
          <h3 class="font-display font-bold text-softWhite">${esc(r.title)}</h3>
          <p class="text-sm text-softWhite/80 leading-relaxed whitespace-pre-line">${esc(r.text)}</p>
          <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage">${esc(r.name)} · Verified buyer${r.createdAt ? ` · ${reviewDate(r.createdAt)}` : ''}</p>
          ${r.reply ? `<p class="mt-well px-3 py-2 text-sm text-softWhite/75"><b class="text-softWhite font-semibold">Reply from GRIT:</b> ${esc(r.reply)}</p>` : ''}
        </article>`).join('\n        ')}
      </div>
    </section>`;
};
const reviewLd = list => list.length ? {
  aggregateRating: { '@type': 'AggregateRating', ratingValue: avgOf(list), reviewCount: list.length, bestRating: 5, worstRating: 1 },
  review: list.map(r => ({ '@type': 'Review', name: r.title, reviewBody: r.text, author: { '@type': 'Person', name: r.name },
    reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5, worstRating: 1 }, ...(r.createdAt ? { datePublished: r.createdAt.slice(0, 10) } : {}) })),
} : {};
const faqFor = list => `
    <section class="py-12 border-t border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-4 space-y-3">
        <span class="mt-label text-industrialLime block">Questions</span>
        <h2 class="mt-h2 text-3xl text-softWhite">Before you buy.</h2>
        <p class="text-sm text-softWhite/70">Read the full <a href="/licence/" class="text-industrialLime hover:text-softWhite">licence</a> or email <a href="mailto:hello@grittech.io" class="hover:text-softWhite">hello@grittech.io</a>.</p>
      </div>
      <div class="lg:col-span-8 space-y-3">
        ${list.map(([q, a]) => `
        <details class="mt-faq mt-well p-5"><summary class="font-display font-bold text-softWhite">${esc(q)}</summary><p class="text-sm text-softWhite/70 pt-3">${esc(a)}</p></details>`).join('')}
      </div>
    </section>`;
const faq = faqFor(FAQ);
// Monthly-access products (products with monthly: true): the payment question is about 30-day access.
const MONTHLY_FAQ = [
  ['How does monthly access work?', 'Each payment unlocks everything in this product for 30 days, including every new addition we release in that time. Renew every 30 days to keep downloading new additions. Want themes, icons and AI files too? The Founder\'s Pass includes the UI Bundle and everything else in the Market.'],
  ['What happens when my access ends?', 'Files you downloaded while your access was active keep their commercial licence for projects you started in that time. Downloading anything new, or again, needs active access.'],
  ...FAQ.slice(1),
];

const includes = `
    <section class="py-12 border-t border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-6">Every purchase includes</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="mt-well p-5 space-y-2"><span class="mt-key !w-11 text-industrialLime">${ico('i-down')}</span><h3 class="font-display font-bold text-softWhite">Instant download</h3><p class="text-sm text-softWhite/70">Files are in your account right after checkout.</p></div>
        <div class="mt-well p-5 space-y-2"><span class="mt-key !w-11 text-industrialLime">${ico('i-file')}</span><h3 class="font-display font-bold text-softWhite">Commercial rights</h3><p class="text-sm text-softWhite/70">Full access, use it for anything. <a href="/licence/" class="text-industrialLime hover:text-softWhite">Read it</a></p></div>
        <div class="mt-well p-5 space-y-2"><span class="mt-key !w-11 text-industrialLime">${ico('i-auto')}</span><h3 class="font-display font-bold text-softWhite">Free updates</h3><p class="text-sm text-softWhite/70">Download new versions any time.</p></div>
        <div class="mt-well p-5 space-y-2"><span class="mt-key !w-11 text-industrialLime">${ico('i-mail')}</span><h3 class="font-display font-bold text-softWhite">Real support</h3><p class="text-sm text-softWhite/70"><a href="mailto:hello@grittech.io" class="hover:text-softWhite">hello@grittech.io</a></p></div>
      </div>
    </section>`;

for (const c of STORE) {
  if (c.cat === 'ui' || c.cat === 'prompts' || c.slug === 'ai-workflows') continue; // UI Elements, AI Skills and AI Workflows have their own pages (built below)
  const body = `${crumb('Market', '/#market', c.name)}

    <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-16 border-b border-softWhite/10">
      <div class="lg:col-span-6 space-y-6">
        <span class="mt-pill">${ico(c.icon, 'ico text-industrialLime')}${esc(c.name)}</span>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">${esc(c.title)}</h1>
        <p class="text-lg sm:text-xl text-softWhite/75 max-w-xl">${esc(c.tagline)}</p>
        <ul class="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-wider text-industrialSage">
          ${c.perks.map(p => `<li class="flex items-center gap-2">${ico('i-check', 'ico text-industrialLime')}${esc(p)}</li>`).join('')}
        </ul>
      </div>
      <div class="lg:col-span-6">${media(c.media, c.icon, 'Preview soon', '', { name: c.name, controls: true })}</div>
    </section>
    <div class="pt-10">${passStrip({ ico })}</div>

    <section class="py-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <aside class="lg:col-span-3" aria-label="Filters">
        <details class="mt-plate p-5 lg:sticky lg:top-24 group" open>
          <summary class="flex items-center justify-between cursor-pointer list-none lg:pointer-events-none">
            <span class="mt-label text-industrialLime">Filter</span>
            <button type="button" id="store-clear" class="hidden font-mono text-[11px] uppercase tracking-wider text-industrialSage hover:text-softWhite lg:pointer-events-auto">Clear all</button>
          </summary>
          <div id="store-filters" class="space-y-6 pt-5"></div>
        </details>
      </aside>
      <div class="lg:col-span-9">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <p id="product-count" class="font-mono text-xs uppercase tracking-wider text-industrialSage"></p>
          <div class="flex flex-col sm:flex-row gap-3 sm:w-auto w-full">
            <label for="store-search" class="sr-only">Search ${esc(c.name)}</label>
            <input type="search" id="store-search" placeholder="Search name, tag or format…" class="mt-input font-mono text-xs sm:w-64" />
            <label for="store-sort" class="sr-only">Sort</label>
            <select id="store-sort" class="mt-input font-mono text-xs sm:w-48">
              <option value="featured">Featured</option>
              <option value="popular">Most popular</option>
              <option value="newest">Newest</option>
              <option value="az">A to Z</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </div>
        </div>
        <div id="product-grid" data-cat="${c.cat}" class="grid grid-cols-1 md:grid-cols-2 gap-7"></div>

        <div class="mt-row justify-between flex-col sm:flex-row items-start sm:items-center mt-10">
          <div><h2 class="font-display font-bold text-base text-softWhite">More ${esc(c.name.toLowerCase())} are on the way.</h2><p class="text-sm text-softWhite/70">Create a free account and we'll tell you when new ones land.</p></div>
          <a href="/account/?mode=signup" class="mt-btn mt-btn--sm shrink-0">Get Notified →</a>
        </div>
      </div>
    </section>
${howItWorks}
${includes}
${faq}

    <section class="pt-10">
      <span class="mt-label block mb-4">More in the market</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${miniTiles(STORE, '/market', c.slug)}
      </div>
    </section>`;
  const items = PRODUCTS.filter(p => p.cat === c.cat);
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${c.name} — GRIT Market`, url: `${SITE}/market/${c.slug}/`,
    mainEntity: itemList(items) };
  mkdirSync(`market/${c.slug}`, { recursive: true });
  writeFileSync(`market/${c.slug}/index.html`, page({ title: `${c.name} — GRIT Market`, desc: c.seoDesc || c.tagline, route: 'market', body,
    head: `  <link rel="canonical" href="${SITE}/market/${c.slug}/" />\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
}

// --- Product pages --------------------------------------------------------
const tagLinks = (p, key, param) => (p[key] || []).map(v => `<a href="/market/${catBy(p.cat).slug}/#${param}=${encodeURIComponent(v)}" class="mt-tag">${esc(v)}</a>`).join('');
function related(p) {
  const score = q => (q.cat === p.cat ? 2 : 0) + (q.tags || []).filter(t => (p.tags || []).includes(t)).length;
  return PRODUCTS.filter(q => q.id !== p.id && q.cat !== 'studio').sort((a, b) => score(b) - score(a)).slice(0, 3);
}
// Search copy per product (src/product-seo.js): {price} becomes the price, wrapped so live prices update it too.
const words = s => s.trim().split(/\s+/).length;
function productSeo(p) {
  const s = PRODUCT_SEO[p.id];
  const fail = why => { throw new Error(`build-pages: src/product-seo.js "${p.id}": ${why}`); };
  if (!s) fail('missing: every Market product needs search copy');
  const plain = t => t.replaceAll('{price}', priceText(p));
  const out = { ...s, desc: plain(s.desc), answerText: plain(s.answer),
    answerHtml: esc(s.answer).replaceAll('{price}', `<span data-price-of="${p.id}">${priceText(p)}</span>`) };
  if (s.title.length > 60) fail(`title is ${s.title.length} characters; keep it to 60`);
  if (out.desc.length > 155) fail(`desc is ${out.desc.length} characters; keep it to 155`);
  const n = words(out.answerText);
  if (n < 40 || n > 60) fail(`answer is ${n} words; keep it 40–60`);
  return out;
}
for (const p of PRODUCTS) {
  if (p.cat === 'studio') continue; // Grit Studio apps have their own pages (built below)
  const c = catBy(p.cat);
  const seo = productSeo(p);
  // Product questions first, then licence and support (monthly products explain 30-day access instead).
  const qa = [...seo.faq, ...(p.monthly ? MONTHLY_FAQ.slice(0, 2) : [FAQ[0]]), FAQ[2]];
  const badge = p.badge || (p.price === 0 ? 'Free' : '');
  // AI Skills collections: offer the complete collection instead of the Founder's Pass (which moves to the bottom).
  const isAiSkillSet = p.id !== SKILL_BUNDLE.id && p.id.startsWith('ai-skills-');
  const aiBundle = { id: SKILL_BUNDLE.id, price: SKILL_BUNDLE.price, wasPrice: SKILL_BUNDLE.was };
  // AI Workflows packs: the same choice, with the complete workflows collection.
  const isWorkflowPack = p.id.startsWith('ai-workflows-');
  const wfBundle = { id: WORKFLOW_BUNDLE.id, price: WORKFLOW_BUNDLE.price, wasPrice: WORKFLOW_BUNDLE.was, label: 'Complete AI Workflows Collection', what: 'pack', blurb: `All ${WORKFLOW_COUNT} workflows across every industry, including this one. Yours to keep forever.` };
  const buy = p.price === 0
    ? `<a href="/account/?mode=signup&tab=academy" class="mt-btn mt-btn--primary">Download Free →</a>`
    : `<button type="button" data-buy="${p.id}" class="mt-btn mt-btn--primary">${p.monthly ? 'Unlock the UI Bundle' : 'Buy now'} · ${priceText(p)}</button>
       <button type="button" data-add="${p.id}" class="mt-btn">Add to cart</button>`;
  const meta = [
    ['Category', `<a href="/market/${c.slug}/" class="hover:text-industrialLime">${esc(c.name)}</a>`],
    ['Formats', esc((p.formats || []).join(', '))],
    ['Works with', esc(p.compatibility)],
    ...(p.version ? [['Version', esc(p.version)]] : []),
    ['Updated', new Date(p.added + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })],
    ['Made by', 'GRIT Technologies'],
    ['Licence', `<a href="/licence/" class="hover:text-industrialLime">Full access + commercial rights</a>`],
  ];
  const body = `
    <nav class="font-mono text-[11px] uppercase tracking-wider text-industrialSage mb-8" aria-label="Breadcrumb">
      <a href="/" class="hover:text-softWhite">Home</a> <span class="mx-2">/</span>
      <a href="/#market" class="hover:text-softWhite">Market</a> <span class="mx-2">/</span>
      <a href="/market/${c.slug}/" class="hover:text-softWhite">${esc(c.name)}</a> <span class="mx-2">/</span>
      <span class="text-industrialLime">${esc(p.title)}</span>
    </nav>

    <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pb-16 border-b border-softWhite/10">
      <div class="lg:col-span-7">
        <div class="mt-window">
          <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">${esc(p.demo ? 'grittech.io' + p.demo : p.title)}</span></div>
          ${media(p.video ? [p.video, ...(p.media || [])] : p.media, c.icon, 'Preview soon', '!rounded-none !shadow-none !border-0', { name: p.title, controls: true })}
        </div>
      </div>
      <div class="lg:col-span-5 space-y-6">
        <div class="flex flex-wrap items-center gap-2">
          <span class="mt-pill">${ico(c.icon, 'ico text-industrialLime')}${esc(c.name)}</span>
          ${badge ? `<span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>${esc(badge)}</span>` : ''}
        </div>
        <h1 class="mt-h1 text-4xl sm:text-5xl text-softWhite">${seo.brand ? `${esc(seo.brand)}: <span class="text-softWhite/70">${esc(seo.phrase)}</span>` : esc(seo.phrase)}</h1>
        <p class="text-lg text-softWhite/80 leading-relaxed">${seo.answerHtml}</p>
        <div class="flex items-baseline gap-3">
          <span data-price-of="${p.id}" class="font-display font-bold text-4xl ${p.price === 0 ? 'text-industrialLime' : 'text-softWhite'}">${priceText(p)}</span>
          <span class="font-mono text-[11px] uppercase tracking-wider text-industrialSage" data-price-note="${p.id}">${p.price === 0 ? 'with a free account' : p.monthly ? 'per 30 days · USD' : 'one-time · USD'}</span>
        </div>
        <div class="flex flex-col sm:flex-row gap-3">
          ${buy}
          ${p.demo ? `<a href="${p.demo}" target="_blank" rel="noopener" class="mt-btn">Live Demo ↗</a>` : ''}
        </div>
        <div data-access-slot="${p.id}"></div>
        ${p.price > 0 ? (isAiSkillSet || isWorkflowPack ? bundleChoice({ product: p, bundle: isWorkflowPack ? wfBundle : aiBundle }) : passChoice({ ico, product: p, noun: NOUN[p.cat] || 'product' })) : ''}
        ${p.cat === 'themes' || p.cat === 'apps' ? `
        <div class="mt-row !items-start flex-col sm:flex-row sm:!items-center gap-4 border-industrialLime/30">
          <div class="flex-1"><h3 class="font-display font-bold text-softWhite text-base">Rather have it done for you?</h3>
            <p class="text-sm text-softWhite/70">${p.cat === 'apps' ? 'We turn this into your real iOS and Android app with your brand, your content, payments and an admin dashboard, and the theme is free when we build it.' : 'We set this theme up with your content, logo, domain and languages, and the theme is free when we build your site.'}</p></div>
          <a href="${buildForMeUrl(p)}" class="mt-btn mt-btn--sm shrink-0">Build this for me →</a>
        </div>` : ''}
        <dl class="mt-well p-5 grid grid-cols-[auto,1fr] gap-x-6 gap-y-2.5 text-sm">
          ${meta.map(([k, v]) => `<dt class="mt-label">${k}</dt><dd class="text-softWhite/85">${v}</dd>`).join('')}
        </dl>
        <div class="flex flex-wrap gap-1.5">${tagLinks(p, 'tags', 'tag')}</div>
      </div>
    </section>

    <section class="py-16 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-10">
      <div class="lg:col-span-7 space-y-4">
        <span class="mt-label text-industrialLime block">About this ${esc(c.name.toLowerCase().replace(/s$/, ''))}</span>
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">${esc(p.seo || p.title)}</h2>
        <p class="text-base text-softWhite/75 leading-relaxed">${esc(p.about || p.summary)}</p>
        ${p.notes ? `<ul class="space-y-2 pt-2 text-sm text-softWhite/70">${p.notes.map(n => `<li class="flex items-center gap-3">${ico('i-check', 'ico text-industrialSage')}${esc(n)}</li>`).join('')}</ul>` : ''}
      </div>
      <div class="lg:col-span-5 mt-plate p-7 space-y-4 self-start">
        <span class="mt-label text-industrialLime block">What's included</span>
        <ul class="space-y-2.5 text-sm text-softWhite/85">${p.features.map(f => `<li class="flex items-center gap-3">${ico('i-check', 'ico text-industrialLime')}${esc(f)}</li>`).join('')}</ul>
        <div class="pt-3 border-t border-softWhite/10 flex flex-wrap gap-1.5">${tagLinks(p, 'formats', 'format')}</div>
      </div>
    </section>
${includes}${(pack => pack ? `
    <section class="py-16 border-b border-softWhite/10 space-y-6" aria-labelledby="wf-how">
      <div class="max-w-3xl space-y-3">
        <span class="mt-label text-industrialLime block">Inside the pack</span>
        <h2 id="wf-how" class="mt-h2 text-2xl sm:text-3xl text-softWhite">How each ${esc(p.title.replace(/ AI Workflows$/, '').toLowerCase())} workflow works</h2>
        <p class="text-softWhite/75">What starts each workflow, what it does and the accounts it connects. Every one comes with a setup guide and sample data, so you can run a test before anything goes live.</p>
      </div>
      <ol class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${pack.workflows.map((w, i) => `<li class="mt-plate p-5 space-y-3">
          <div class="flex items-center gap-3"><span class="mt-key !w-10 shrink-0 font-mono text-xs font-bold text-industrialLime">${String(i + 1).padStart(2, '0')}</span><h3 class="font-display font-bold text-softWhite">${esc(plain(w.name))}</h3></div>
          <p class="text-sm text-softWhite/80 leading-relaxed">${esc(plain(w.summary))}</p>
          <p class="text-sm text-softWhite/70"><b class="font-semibold text-softWhite">Starts:</b> ${esc(plain(w.trigger))}</p>
          <p class="font-mono text-[10.5px] uppercase tracking-wider text-industrialSage">Connects: ${esc(w.accounts.map(plain).join(' · '))}</p>
        </li>`).join('\n        ')}
      </ol>
      <p class="text-sm text-softWhite/70 leading-relaxed">Packs for other industries: ${PRODUCTS.filter(q => q.id !== p.id && q.id.startsWith('ai-workflows-') && WF_PACKS[q.id.replace(/^ai-workflows-/, '')]).map(q => `<a href="${productHref(q)}" class="text-industrialLime underline underline-offset-4 hover:text-softWhite">${esc(q.title.replace(/ AI Workflows$/, ''))}</a>`).join(' · ')}.</p>
    </section>` : '')(isWorkflowPack ? WF_PACKS[p.id.replace(/^ai-workflows-/, '')] : null)}
${reviewsFor(p, REVIEWS[p.id] || [])}
${faqFor(qa)}

    <section class="pt-10">
      <span class="mt-label block mb-4">You might also like</span>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        ${related(p).map(q => `
        <a href="${productHref(q)}" class="mt-row mt-lift">
          <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico(catBy(q.cat).icon)}</span>
          <span><span class="font-display font-bold text-softWhite block">${esc(q.title)}</span><span class="font-mono text-[11px] text-industrialSage">${priceText(q)} · ${esc(catBy(q.cat).name)}</span></span>
          <span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span>
        </a>`).join('')}
      </div>
    </section>${isAiSkillSet || isWorkflowPack ? `
    <div class="pt-10">${passStrip({ ico })}</div>` : ''}`;
  const url = SITE + productHref(p);
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: p.title, description: seo.answerText, url, sku: p.id,
    category: c.name, brand: { '@type': 'Brand', name: 'GRIT Technologies' }, keywords: (p.tags || []).join(', '),
    ...(p.media?.[0] ? { image: SITE + p.media[0] } : {}), ...reviewLd(REVIEWS[p.id] || []),
    offers: { '@type': 'Offer', price: String(p.price), priceCurrency: 'USD', availability: 'https://schema.org/InStock', url, hasMerchantReturnPolicy: RETURN_POLICY } };
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  const og = [['og:type', 'product'], ['og:title', seo.title], ['og:description', seo.desc], ['og:url', url], ...(p.media?.[0] ? [['og:image', SITE + p.media[0]]] : [])]
    .map(([k, v]) => `  <meta property="${k}" content="${esc(v)}" />`).join('\n');
  mkdirSync(`market/${c.slug}/${p.id}`, { recursive: true });
  writeFileSync(`market/${c.slug}/${p.id}/index.html`, page({ title: seo.title, desc: seo.desc, route: 'market', body,
    head: `  <link rel="canonical" href="${url}" />\n${og}\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>\n  <script type="application/ld+json">${JSON.stringify(faqLd)}</script>` }));
}


// --- GRIT Tools: our own products (/products/<slug>/) ------------------------
// "Last updated" on the /products/ pages: the date the page's content last changed. Set by hand (from the git history
// of the page's source) and changed whenever the page's text or offer changes; never the build date.
const PAGE_UPDATED = { 'grit-ai-office': '2026-12-14', nyra: '2026-12-12', 'grit-prompter': '2026-12-13', 'grit-studio': '2026-12-14', 'grit-receipts': '2027-01-02', waqt: '2026-12-31', 'village-life': '2026-12-31', 'poop-break': '2026-12-31', 'village-cricket': '2026-12-31' };
const updatedLine = slug => PAGE_UPDATED[slug] ? `
    <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage -mt-5 mb-8">Last updated <time datetime="${PAGE_UPDATED[slug]}">${new Date(PAGE_UPDATED[slug] + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</time></p>` : '';
for (const t of [...TOOLS, ...APPS]) {
  if (t.slug === 'grit-studio') continue; // built below from scripts/studio-page.mjs
  const isApp = APPS.includes(t);
  const others = (isApp ? APPS : TOOLS).filter(x => x.slug !== t.slug);
  // Phone apps launching on the App Store / Google Play use the launch page (scripts/launch-page.mjs).
  const body = t.launch ? launchBody(t, others, { esc, ico, crumb, updated: updatedLine(t.slug), ...(isApp ? { section: ['Our apps', '/our-apps/'], more: 'More games by GRIT' } : {}) }) : `${crumb('Tools', '/#tools', t.name)}${updatedLine(t.slug)}

    <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-14 border-b border-softWhite/10">
      <div class="lg:col-span-6 space-y-5">
        <div class="flex flex-wrap items-center gap-2">
          <span class="mt-pill">${ico(t.icon, 'ico text-industrialLime')}${esc(t.label)}</span>
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>${esc(t.status)}</span>
        </div>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">${esc(t.title)}</h1>
        <p class="text-lg text-softWhite/75 max-w-xl">${esc(t.tagline)}</p>
        <div class="flex flex-wrap items-center gap-3">
          ${t.platforms ? badges(t.slug, t.name)
            : t.open ? `<a href="${t.open}"${t.openLabel ? ' download' : ''} class="mt-btn mt-btn--primary">${ico(t.openIcon || 'i-play', 'ico')}${t.openLabel ? esc(t.openLabel) : `Open ${esc(t.name)}`}</a>${storeLinks(t.slug).length ? badges(t.slug, t.name) : ''}`
            : t.ways.map((w, i) => `<a href="#early-access" data-way="${w}" class="mt-btn${i === 0 ? ' mt-btn--primary' : ''}">${w === 'Download' ? `${ico('i-down', 'ico')}Download` : 'Subscribe'}</a>`).join('')}
        </div>
        ${t.open && !t.platforms ? `<div class="mt-well p-4 space-y-2.5 max-w-xl">
          <span class="mt-label text-industrialLime block">${esc(t.installTitle || 'Save it as an app')}</span>
          <ul class="space-y-1.5">${t.install.map(([name, text]) => `<li class="text-sm text-softWhite/80"><b class="font-display text-softWhite">${esc(name)}:</b> ${esc(text)}</li>`).join('')}</ul>
          <p class="text-xs text-industrialSage">${esc(t.installNote)}</p>
        </div>` : `<p class="text-sm text-industrialSage max-w-xl">${esc(t.waysNote)}</p>`}
      </div>
      <div class="lg:col-span-6">
        <div class="mt-window">
          <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">${esc(t.name)}</span></div>
          ${media(t.media, t.icon, 'Preview soon', '!rounded-none !shadow-none !border-0', { name: t.name, names: t.slideNames })}
        </div>
      </div>
    </section>

    <section class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">What it does</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">${esc(t.line)}</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        ${t.features.map(([ic, name, text]) => `
        <div class="mt-well p-5 space-y-2.5">
          <span class="mt-key !w-10 text-industrialLime">${ico(ic)}</span>
          <h3 class="font-display font-bold text-base text-softWhite">${esc(name)}</h3>
          <p class="text-sm text-softWhite/70">${esc(text)}</p>
        </div>`).join('')}
      </div>
    </section>
${t.walkthrough ? `
    <section id="walkthrough" class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">${esc(t.walkthrough.label)}</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-3">${esc(t.walkthrough.title)}</h2>
      <p class="text-softWhite/70 max-w-2xl mb-6">${esc(t.walkthrough.text)}</p>
      <div class="mt-window">
        <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">${esc(t.name)}: ${esc(t.walkthrough.label.toLowerCase())}</span></div>
        <video src="${t.walkthrough.src}" poster="${t.walkthrough.poster}" controls playsinline preload="none" width="1920" height="1080" class="w-full h-auto block bg-black" aria-label="${esc(t.name)} ${esc(t.walkthrough.label.toLowerCase())}"></video>
      </div>
      <ol class="flex flex-wrap gap-2 mt-5">${t.walkthrough.steps.map((st, i) => `<li class="mt-tag">${i + 1}. ${esc(st)}</li>`).join('')}</ol>
    </section>
` : ''}
${t.designs ? `
    <section id="designs" class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">Invoice designs</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-3">${esc(t.designsTitle)}</h2>
      <p class="text-softWhite/70 max-w-2xl mb-8">${esc(t.designsNote)}</p>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">${t.designs.map(([id, name, plan]) => `
        <figure class="mt-well p-2.5 space-y-2">
          <img src="/media/products/${t.slug}/designs/${id}.webp" alt="${esc(name)} invoice design" width="480" height="679" loading="lazy" decoding="async" class="w-full h-auto rounded-md bg-white" />
          <figcaption class="flex items-center justify-between gap-2 px-1"><span class="font-display font-bold text-sm text-softWhite">${esc(name)}</span><span class="mt-tag${plan === 'Free' ? ' mt-tag--accent' : ''}">${esc(plan)}</span></figcaption>
        </figure>`).join('')}
      </div>
    </section>
` : ''}${t.plans ? `
    <section id="pricing" class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">${esc(t.plansLabel || 'Free and Pro')}</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">${esc(t.plansTitle)}</h2>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">${t.plans.map((pl, i) => `
        <div class="mt-plate p-7 space-y-4${i ? ' ring-1 ring-industrialLime/40' : ''}">
          <div class="flex flex-wrap items-baseline gap-3"><h3 class="font-display font-bold text-2xl text-softWhite mr-auto">${esc(pl.name)}</h3><span class="font-display font-bold text-xl text-industrialLime">${esc(pl.price)}</span></div>
          <ul class="space-y-2">${pl.items.map(it => `<li class="text-sm text-softWhite/80 flex gap-2.5">${ico('i-check', 'ico text-industrialLime shrink-0')}<span>${esc(it)}</span></li>`).join('')}</ul>
          <p class="text-xs text-industrialSage">${esc(pl.note)}</p>
        </div>`).join('')}
      </div>
    </section>
` : ''}${t.platforms ? `
    <section id="install" class="py-14 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">Download and install</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-3">How to install the ${esc(t.name)} keyboard</h2>
      <p class="text-softWhite/70 max-w-2xl mb-8">A keyboard is installed like any app, then switched on in your phone's settings. After that, you pick it from the keyboard button in any chat.</p>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">${t.platforms.map((pl, i) => `
        <div id="install-${pl.os.toLowerCase()}" class="mt-plate p-7 space-y-4">
          <div class="flex flex-wrap items-center gap-2"><h3 class="font-display font-bold text-xl text-softWhite mr-auto">${esc(pl.os)}</h3><span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>${esc(pl.status)}</span></div>
          <ol class="space-y-2.5">${pl.steps.map(([name, text], n) => `<li class="text-sm text-softWhite/80 flex gap-3"><span class="mt-key !w-7 !h-7 shrink-0 text-xs text-industrialLime">${n + 1}</span><span><b class="font-display text-softWhite">${esc(name)}:</b> ${esc(text)}</span></li>`).join('')}</ol>
          <p class="text-xs text-industrialSage">${esc(pl.note)}</p>
          ${pl.store ? badge(t.slug, pl.store, t.name)
          : `<form data-waitlist="${esc(t.name)} ${esc(pl.os)}" class="flex gap-2"><label class="sr-only" for="w-${pl.os.toLowerCase()}">Email</label><input id="w-${pl.os.toLowerCase()}" name="email" type="email" required autocomplete="email" placeholder="you@email.com" class="mt-input flex-1 min-w-0" /><button type="submit" class="mt-btn mt-btn--primary shrink-0">Tell me when it's ready</button></form>`}
        </div>`).join('')}
      </div>
    </section>
` : ''}
    <section id="early-access" class="py-14 grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="mt-plate p-7 space-y-4">
        <span class="mt-label text-industrialLime block">Made for</span>
        <p class="text-lg text-softWhite/85">${esc(t.idealFor)}</p>
        <ul class="flex flex-wrap gap-2">${t.ways.map(w => `<li class="mt-tag">${w === 'Download' ? 'Download · runs on your computer' : w === 'Subscribe' ? 'Subscribe · we host it' : esc(w)}</li>`).join('')}</ul>
      </div>
      ${t.open || t.platforms ? `<div class="mt-plate p-7 space-y-4">
        <span class="mt-label text-industrialLime block">${esc(t.status)}</span>
        <h2 class="font-display font-bold text-xl text-softWhite">Try ${esc(t.name)} now.</h2>
        <p class="text-sm text-softWhite/70">${esc(t.waysNote)}</p>
        <a href="${t.platforms ? '#install' : t.open}"${t.openLabel ? ' download' : ''} class="w-full mt-btn mt-btn--primary">${t.platforms ? 'See how to install it' : t.openLabel ? esc(t.openLabel) : `Open ${esc(t.name)}`} →</a>${storeLinks(t.slug).length && !t.platforms ? `
        ${badges(t.slug, t.name)}` : ''}
        <ul class="space-y-1.5">${(t.install || []).map(([name, text]) => `<li class="text-xs text-industrialSage"><b class="text-softWhite/80">${esc(name)}:</b> ${esc(text)}</li>`).join('')}</ul>
      </div>` : `<form class="mt-plate p-7 space-y-4" data-waitlist="${esc(t.name)}">
        <span class="mt-label text-industrialLime block">${esc(t.status)}</span>
        <h2 class="font-display font-bold text-xl text-softWhite">Get ${esc(t.name)} first.</h2>
        ${t.ways.length > 1 ? `<div class="mt-seg" role="radiogroup" aria-label="How do you want it?">${t.ways.map((w, i) => `<button type="button" role="radio" aria-selected="${i === 0}" data-way-pick="${w}">${w}</button>`).join('')}</div>` : ''}
        <label for="w-email" class="sr-only">Email</label>
        <input id="w-email" name="email" type="email" required autocomplete="email" placeholder="you@email.com" class="mt-input" />
        <button type="submit" class="w-full mt-btn mt-btn--primary">Join early access →</button>
        <p class="text-xs text-industrialSage">No spam. We email you when it's ready.</p>
      </form>`}
    </section>

${t.faq ? `    <section id="faq" class="pb-14">
      <span class="mt-label text-industrialLime block mb-3">Questions</span>
      <h2 class="mt-h2 text-3xl sm:text-4xl text-softWhite mb-8">${esc(t.name)}: common questions</h2>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">${t.faq.map(([q, a]) => `
        <div class="mt-well p-5 space-y-2"><h3 class="font-display font-bold text-base text-softWhite">${esc(q)}</h3><p class="text-sm text-softWhite/75">${esc(a)}</p></div>`).join('')}
      </div>
    </section>
` : ''}
    <section class="pt-4">
      <span class="mt-label block mb-4">More GRIT tools</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${others.map(o => `
        <a href="/products/${o.slug}/" class="mt-row mt-lift">
          <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico(o.icon)}</span>
          <span><span class="font-display font-bold text-softWhite block">${esc(o.name)}</span><span class="text-xs text-softWhite/65">${esc(o.line)}</span></span>
          <span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span>
        </a>`).join('')}
      </div>${storeLinks(t.slug).length ? `
      ${badgeCredit}` : ''}
    </section>`;
  mkdirSync(`products/${t.slug}`, { recursive: true });
  // Launch stories: GRIT AI Office (scripts/office-page.mjs) and the story configs in scripts/story-pages.mjs.
  // All of them run src/office.js for the sign-up form.
  const isOffice = t.slug === 'grit-ai-office';
  const story = isOffice ? officeBody({ esc, ico }) : STORIES[t.slug] ? storyBody(STORIES[t.slug], { esc, ico }) : null;
  const ogImg = isOffice ? `${SITE}/media/products/grit-ai-office/office.webp` : `${SITE}/media/products/${t.slug}/overview.webp`;
  const ogTitle = isOffice ? 'GRIT AI Office: your own little AI office, inside your laptop' : `${t.name}: ${t.title}`;
  const faqLd = t.faq ? `\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) })}</script>` : '';
  const w = t.walkthrough;
  const videoLd = w ? `\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'VideoObject', name: `${t.name}: ${w.label.toLowerCase()}`, description: w.text,
    thumbnailUrl: SITE + w.poster, contentUrl: SITE + w.src, uploadDate: w.uploaded, duration: w.duration, publisher: { '@type': 'Organization', name: 'GRIT Technologies', url: SITE + '/' } })}</script>` : '';
  const appLd = t.app ? `\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: t.name, description: t.seoDesc || t.tagline, url: `${SITE}/products/${t.slug}/`,
    applicationCategory: t.app.category, operatingSystem: t.app.os, image: SITE + [].concat(t.media || t.shots)[0], publisher: { '@type': 'Organization', name: 'GRIT Technologies', url: SITE + '/' },
    ...(t.app.version ? { softwareVersion: t.app.version } : {}), ...(t.app.download ? { downloadUrl: [t.open, ...storeLinks(t.slug)].filter(Boolean).map(u => /^https?:/.test(u) ? u : SITE + u) } : storeLinks(t.slug).length ? { downloadUrl: storeLinks(t.slug) } : {}),
    // Several offers (for example a free app with a one-time Pro upgrade), each written out on the page.
    ...(t.app.offers ? { offers: t.app.offers.map(o => ({ '@type': 'Offer', name: o.name, price: String(o.price), priceCurrency: 'USD', availability: `https://schema.org/${o.availability || 'InStock'}`, url: `${SITE}/products/${t.slug}/${t.launch ? '#get' : '#pricing'}` })) } : {}),
    ...(t.app.price != null ? { offers: { '@type': 'Offer', price: String(t.app.price), priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: `${SITE}/products/${t.slug}/` } } : {}) })}</script>` : '';
  writeFileSync(`products/${t.slug}/index.html`, page({ title: t.seoTitle || `${t.name}: ${t.line} — GRIT Technologies`, desc: t.seoDesc || t.tagline, route: isApp ? 'apps' : 'tools',
    body: story ? `${crumb('Tools', '/#tools', t.name)}${updatedLine(t.slug)}\n<div class="ofc">${story}\n</div>` : body,
    extra: story ? '  <script type="module" src="/src/office.js"></script>' : '',
    head: `  <link rel="canonical" href="${SITE}/products/${t.slug}/" />${appLd}${videoLd}${faqLd}${story ? `\n  <meta property="og:title" content="${esc(ogTitle)}" />\n  <meta property="og:description" content="${esc(t.tagline)}" />\n  <meta property="og:image" content="${ogImg}" />\n  <meta name="twitter:card" content="summary_large_image" />` : t.launch ? `\n  <meta property="og:title" content="${esc(t.seoTitle)}" />\n  <meta property="og:description" content="${esc(t.seoDesc)}" />\n  <meta property="og:image" content="${SITE}${t.media}" />\n  <meta name="twitter:card" content="summary_large_image" />` : t.platforms ? `\n  <meta property="og:image" content="${SITE}${[].concat(t.media)[1] || [].concat(t.media)[0]}" />` : ''}` }));
}

// --- Grit Studio: the sales page and one page per app ----------------------------
{
  const ogFor = (title, desc, url, img) => [['og:type', 'product'], ['og:title', title], ['og:description', desc], ['og:url', url], ['og:image', img]]
    .map(([k, v]) => `  <meta property="${k}" content="${esc(v)}" />`).join('\n') + '\n  <meta name="twitter:card" content="summary_large_image" />';
  const url = `${SITE}/products/grit-studio/`;
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Grit Studio', url,
    hasPart: [{ '@type': 'Product', name: 'Grit Studio: all apps', sku: 'grit-studio-all', description: STUDIO_DESC, image: `${SITE}/media/products/grit-studio/studio-all.webp`, url, brand: { '@type': 'Brand', name: 'GRIT Technologies' },
      offers: { '@type': 'Offer', price: String(STUDIO_BUNDLE.price), priceCurrency: 'USD', availability: 'https://schema.org/PreOrder', url, hasMerchantReturnPolicy: RETURN_POLICY } },
      ...STUDIO_APPS.map(a => ({ '@type': 'WebPage', name: a.name, url: SITE + studioHref(a.gid) }))] };
  mkdirSync('products/grit-studio', { recursive: true });
  writeFileSync('products/grit-studio/index.html', page({ title: `Grit Studio: ${STUDIO_APPS.length} pro desktop apps you own — GRIT`, desc: `${STUDIO_APPS.length} desktop apps for photo, video, 3D, office and AI. Alternatives to Photoshop, Premiere Pro, Word and Excel. $${STUDIO_PRICE} each, no subscription.`, route: 'tools',
    body: studioBody({ esc, ico, crumb: (...x) => crumb(...x) + updatedLine('grit-studio') }), extra: '  <script type="module" src="/src/studio.js"></script>',
    head: `  <link rel="canonical" href="${url}" />\n${ogFor(STUDIO_TITLE, STUDIO_DESC, url, `${SITE}/media/products/grit-studio/studio-all.webp`)}\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
  for (const a of STUDIO_APPS) {
    const u = SITE + studioHref(a.gid);
    const title = `${a.name}: ${a.what}. An alternative to ${a.alt}`; // og:title (social cards show longer titles)
    const seoTitle = `${a.name}: ${a.alt} alternative — Grit Studio`.length <= 62 ? `${a.name}: ${a.alt} alternative — Grit Studio` : `${a.name}: ${a.alt} alternative`;
    const tail = ` $${STUDIO_PRICE} once, yours forever.`;
    const desc = (a.pitch + tail + ' Part of Grit Studio.').length <= 158 ? a.pitch + tail + ' Part of Grit Studio.' : (a.pitch + tail).length <= 158 ? a.pitch + tail : a.pitch.slice(0, 157 - tail.length).replace(/[\s,;:]+\S*$/, '') + '…' + tail;
    const ald = { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: a.name, description: a.pitch, url: u,
      applicationCategory: 'DesignApplication', operatingSystem: 'macOS, Windows, Linux', image: `${SITE}/media/products/grit-studio/apps/${a.gid}.webp`,
      publisher: { '@type': 'Organization', name: 'GRIT Technologies' },
      offers: { '@type': 'Offer', price: String(STUDIO_PRICE), priceCurrency: 'USD', availability: 'https://schema.org/PreOrder', url: u } };
    mkdirSync(`products/grit-studio/${a.gid}`, { recursive: true });
    writeFileSync(`products/grit-studio/${a.gid}/index.html`, page({ title: seoTitle, desc, route: 'tools',
      body: studioAppBody(a, { esc, ico, crumb, media, updated: new Date(PAGE_UPDATED['grit-studio'] + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) }), extra: '  <script type="module" src="/src/studio.js"></script>',
      head: `  <link rel="canonical" href="${u}" />\n${ogFor(title, desc, u, `${SITE}/media/products/grit-studio/apps/${a.gid}.webp`)}\n  <script type="application/ld+json">${JSON.stringify(ald)}</script>` }));
  }
}

// --- Licence page ---------------------------------------------------------
const LICENCE = [
  ['Full access', ['Every file in the download is yours, source included.', 'Use it in unlimited projects.', 'Change anything you like.']],
  ['Commercial rights', ['Use it for your business or your clients.', 'Sell the websites, apps and designs you build with it.', 'No attribution needed.']],
  ['One rule', ['Don\'t resell or share the files themselves as a template, kit or download.']],
  ['Monthly access', ['The Founder\'s Pass is paid 30 days at a time. (The GRIT UI Bundle is a one-time purchase.)', 'While your access is active you can download everything it covers, including new additions.', 'Files you downloaded while active keep this licence for projects you started in that time.', 'Downloading anything new, or again, needs active access.']],
];
// Checkout result page: Ziina sends buyers back here (?order=…&s=success|cancel|failed); src/checkout-page.js confirms the order.
mkdirSync('checkout', { recursive: true });
writeFileSync('checkout/index.html', page({ title: 'Checkout — GRIT', desc: 'Your GRIT order.', route: 'market', head: '  <meta name="robots" content="noindex" />', body: `
    <section class="max-w-xl mx-auto py-10 sm:py-16">
      <div class="mt-plate p-6 sm:p-9 space-y-6" id="co-card" aria-live="polite">
        <span class="mt-label text-industrialLime block" id="co-label">Checkout</span>
        <h1 class="mt-h1 text-3xl sm:text-4xl text-softWhite" id="co-title">Confirming your payment…</h1>
        <p class="text-softWhite/75" id="co-text">This takes a few seconds. Please keep this page open.</p>
        <div id="co-items" class="space-y-2"></div>
        <div id="co-actions" class="flex flex-col sm:flex-row gap-3"></div>
        <p class="font-mono text-[11px] uppercase tracking-wider text-industrialSage" id="co-foot">Payments are processed securely by Ziina. We never see your card.</p>
      </div>
    </section>`, extra: '  <script type="module" src="/src/checkout-page.js"></script>' }));

mkdirSync('pricing', { recursive: true });
writeFileSync('pricing/index.html', page({ title: "GRIT Pricing: Themes from $9.99, Founder's Pass $49, Free Courses", desc: 'Every GRIT price in one place: Market products from $9.99 one-time, all of GRIT Market for $49 per 30 days, free AI courses, and software you pay for once.', route: 'market',
  body: `<div class="ofc">${pricingBody({ esc, ico })}</div>`, head: `  <link rel="canonical" href="${SITE}/pricing/" />`,
  extra: '  <script type="module" src="/src/office.js"></script>' }));  // GRIT AI Office: the price and buy button when it's on sale

mkdirSync('licence', { recursive: true });
writeFileSync('licence/index.html', page({ title: 'Licence — GRIT Market', desc: 'The GRIT Market licence: full access and commercial rights on every GRIT Market product, and what the licence covers.', route: 'market', body: `${crumb('Market', '/#market', 'Licence')}
    <section class="max-w-3xl space-y-6 pb-12">
      <h1 class="mt-h1 text-4xl sm:text-5xl text-softWhite">One simple licence.</h1>
      <p class="text-lg text-softWhite/75">We build everything in the GRIT Market ourselves, so once you buy, you get full access and full commercial rights. Buy a product once and use it forever, or download everything with the Founder\'s Pass.</p>
    </section>
    <section class="grid grid-cols-1 md:grid-cols-2 gap-5 pb-12">
      ${LICENCE.map(([h, items]) => `
      <div class="mt-plate p-7 space-y-4">
        <span class="mt-label text-industrialLime block">${esc(h)}</span>
        <ul class="space-y-2.5 text-sm text-softWhite/85">${items.map(x => `<li class="flex gap-3">${ico('i-check', 'ico text-industrialLime shrink-0 mt-0.5')}${esc(x)}</li>`).join('')}</ul>
      </div>`).join('')}
    </section>
    <p class="font-mono text-xs text-industrialSage">GRIT Technologies FZE LLC · Questions: <a href="mailto:hello@grittech.io" class="hover:text-softWhite">hello@grittech.io</a></p>` }));

// --- Privacy & Terms: plain-language legal pages linked from the footer ------
const LEGAL_CONTACT = `<a href="mailto:hello@grittech.io" class="hover:text-softWhite">hello@grittech.io</a>`;
const legalSection = (h, paras) => `
      <section class="space-y-3"${h === 'GRIT AI Office software licences' ? ' id="grit-ai-office-licences"' : ''}>
        <h2 class="font-display font-bold text-xl text-softWhite">${esc(h)}</h2>
        ${paras.map(x => `<p class="text-softWhite/80 leading-relaxed">${x}</p>`).join('')}
      </section>`;
const legalPage = ({ slug, title, intro, sections, updated, desc }) => {
  mkdirSync(slug, { recursive: true });
  writeFileSync(`${slug}/index.html`, page({ title: `${title} — GRIT`, desc: desc || intro, route: 'market', body: `${crumb('Company', '/#about', title)}
    <article class="max-w-3xl space-y-10 pb-12">
      <header class="space-y-4">
        <h1 class="mt-h1 text-4xl sm:text-5xl text-softWhite">${esc(title)}</h1>
        <p class="text-lg text-softWhite/75">${intro}</p>
        <p class="font-mono text-xs text-industrialSage">Last updated ${esc(updated)} · GRIT Technologies FZE LLC, United Arab Emirates · ${LEGAL_CONTACT}</p>
      </header>
      ${sections.map(([h, paras]) => legalSection(h, paras)).join('')}
    </article>` }));
};
const LEGAL_UPDATED = '15 December 2026';

legalPage({
  slug: 'privacy',
  title: 'Privacy Policy',
  desc: 'How GRIT Technologies FZE LLC collects, uses and protects your data on grittech.io, who we share it with, and the choices and rights you have.',
  updated: LEGAL_UPDATED,
  intro: 'This Privacy Policy explains what GRIT Technologies FZE LLC collects when you visit grittech.io, create an account, buy a product or contact us, how we use it, who we share it with, and the choices and rights you have over it.',
  sections: [
    ['1. Who we are', [
      'grittech.io and the GRIT products sold on it are operated by GRIT Technologies FZE LLC, a company registered in the United Arab Emirates. In this policy, "GRIT", "we", "us" and "our" mean GRIT Technologies FZE LLC.',
      'For any question about this policy or your personal data, write to ' + LEGAL_CONTACT + '. We answer every privacy request, wherever you live.',
    ]],
    ['2. Information you give us', [
      'Account details: when you create an account, we collect your name, email address and how you sign in (email and password, or Google). If you verify your email address, we record that the address was confirmed.',
      'Purchase details: when you buy a product, we record what you bought, the order number, the amount, the currency, the date and the status of the payment, plus your name and email address so we can send your receipt and your download access.',
      'Messages and enquiries: when you send a support request, a project enquiry, a contact form message or an application, we keep what you wrote, your name, your email address and any other details you choose to share, such as a phone or WhatsApp number, a preferred meeting time or a business name.',
      'Preferences: whether you want marketing emails, and any products you save to your account.',
    ]],
    ['3. Information collected automatically', [
      'Visit counts: the site counts page views, visitors, the pages and products viewed, the country based on your browser time zone, the device type and the referring site or campaign. These counts are added up for each day. They are not linked to your name, email address or account.',
      'Browser storage: the site keeps a few items in your browser, such as your cart, your saved preferences, and a short-lived record that lets a visit count only once a day. You can clear these at any time through your browser settings.',
      'Error and performance records: if a page fails to load or a form does not send, we record which page it happened on, so we can fix it. These records do not include the content you typed into a form.',
      'Technical records: our servers keep standard technical information, such as the time of a request and the type of request, for security and to diagnose faults.',
    ]],
    ['4. Payments', [
      'We do not receive or store your full card number, expiry date or security code. Card payments are taken by Ziina, which processes the card details under its own privacy policy. We receive confirmation of the payment, the amount and the order status from Ziina.',
    ]],
    ['5. How we use your information', [
      'We use your information to create and run your account; to take payment, issue receipts and give you access to the products you buy; to send order, licence and account emails; to answer your messages and enquiries; to provide support; to prevent fraud, abuse and unauthorised downloads; to keep the site working and fix problems; to understand which products and pages are useful; and to meet our legal and accounting duties.',
      'We send marketing emails only to people who have chosen to receive them, and you can unsubscribe at any time from the link in any marketing email.',
      'Where the law requires a legal basis for this processing, our basis is the contract between you and us (for purchases, accounts and support), our legitimate interest in running and protecting a business (for security, fraud prevention and improving the site), and your consent (for marketing emails).',
    ]],
    ['6. Who we share it with', [
      'We share information only with the service providers that run our business, and only to the extent they need it to do their job for us. These are: Google Firebase, which hosts accounts, orders and site data and handles sign-in; Cloudflare, which runs our payments server and secure downloads; Ziina, which processes card payments; Brevo, which sends our account and order emails and manages our mailing lists; Zoho Mail, which hosts our hello@grittech.io mailbox; and FormSubmit, which delivers the owner alert emails for new enquiries and accounts. Each provider processes data under its own terms and security measures.',
      'We may also share information when the law requires it, to respond to a valid legal request, or to protect our rights, customers or the public.',
      'We do not sell your personal information.',
    ]],
    ['7. International transfers', [
      'Our service providers operate servers in several countries, including countries outside the UAE and outside your own country. Where your information is transferred, we rely on those providers\' safeguards and contracts to protect it to a standard consistent with this policy.',
    ]],
    ['8. How long we keep it', [
      'Account details are kept while your account is active. When you delete your account, we remove your personal details, except where we must keep them for accounting, tax or legal reasons.',
      'Order and payment records are kept for the period required by UAE accounting and tax law, and then deleted or anonymised.',
      'Enquiries and messages are kept while they are being handled and for a reasonable period after, so we can refer back to earlier conversations.',
      'Visit counts are kept only as daily totals, without personal identifiers.',
    ]],
    ['9. Your rights and choices', [
      'You can view and update your name in your account at any time. You can ask us for a copy of the personal information we hold about you, ask us to correct it, ask us to delete it, object to or restrict some uses, and withdraw consent for marketing emails. To make a request, write to ' + LEGAL_CONTACT + ' from the email address linked to your account. We may ask you to confirm your identity first.',
      'Some information must be kept for legal and accounting reasons, and we will tell you if that applies to your request. You also have the right to complain to the data protection authority in your country.',
    ]],
    ['10. Security', [
      'We protect your information with access controls that limit staff to the information they need, encrypted connections (HTTPS) and secure storage with our providers. Download links expire.',
      'No online service can be guaranteed completely secure. Keep your password private, use a unique password for your GRIT account, and tell us straight away if you think someone else has access to it.',
    ]],
    ['11. Children', [
      'The site and our products are not aimed at children under 18. We do not knowingly collect personal information from anyone under 18. If you believe a child has given us information, write to ' + LEGAL_CONTACT + ' and we will delete it.',
    ]],
    ['12. Links and third-party sites', [
      'Our site may link to other websites, including demos and sites built with our products. This policy does not cover those sites, so please read their privacy policies before giving them information.',
    ]],
    ['13. Changes to this policy', [
      'We may update this policy as our services change. The date at the top shows when it was last revised. The date at the top shows when it was last revised.',
    ]],
  ],
});

legalPage({
  slug: 'terms',
  title: 'Terms & Conditions',
  desc: 'The terms for using grittech.io and the products, licences, programs and services GRIT sells, including downloads, refunds and support.',
  updated: LEGAL_UPDATED,
  intro: 'These Terms & Conditions govern your use of grittech.io and the products, licences, courses and services sold by GRIT Technologies FZE LLC. Please read them before you buy, download or use anything from GRIT.',
  sections: [
    ['1. About these terms', [
      'grittech.io is operated by GRIT Technologies FZE LLC, a company registered in the United Arab Emirates. GRIT Technologies FZE LLC creates software, AI systems, websites, apps and related digital products and services. In these terms, "GRIT", "we", "us" and "our" mean GRIT Technologies FZE LLC, and "you" means the person or business using the site or buying from us.',
      'By creating an account, buying a product, downloading a file or using the site, you agree to these terms. If you do not agree, please do not use the site.',
      'All communication about these terms, including disputes, goes to ' + LEGAL_CONTACT + '.',
    ]],
    ['2. Who can buy', [
      'Anyone can create an account and buy from grittech.io, wherever they live, provided they can enter a binding contract under the law that applies to them. If you buy on behalf of a business, you confirm that you are authorised to accept these terms for it.',
    ]],
    ['3. Accounts', [
      'You must give accurate information when you create an account and keep your sign-in details private. You are responsible for activity under your account. Tell us straight away if you think your account has been accessed without permission.',
      'We may suspend or close an account that breaks these terms, is used to commit fraud, or is used to share or resell products.',
    ]],
    ['4. Products and licences', [
      'Market products are digital products such as website themes, templates, UI elements, design systems, icons, starter kits, prompt packs and workflow resources. When you buy a Market product, we give you a non-exclusive licence to use it for your own personal and commercial projects, including projects for your clients, for as long as you keep the product.',
      'You may customise a product for your own projects and combine it with your own work. The final websites, apps and designs you build with a product belong to you, but the product itself, in its original or modified form, remains GRIT\'s property.',
      'You may not resell, redistribute, sublicense or share a product or its files; upload it to another marketplace, template library, file-sharing site or AI training dataset; or offer it as a competing product, whether modified or not.',
      'Each product page states what is included, the formats and the compatibility. Where a product has a specific licence or extra terms, those apply in addition to this section.',
    ]],
    ['5. GRIT AI Office licence', [
      'GRIT AI Office is designed, developed and owned by GRIT Technologies FZE LLC. It is licensed to you, not sold. Your licence comes with a product key that works on one computer at a time. You can move the key to another computer by releasing it on the first one.',
      'The free trial lasts 7 days. Each account gets one trial, and each computer can run one trial.',
      'Standard licence: you may install and use the official GRIT AI Office app for your personal work and your own business, including commercial work and any videos or documents you create with it. You may not change, decompile, reverse-engineer or extract the app or its code; remove, hide or replace the GRIT AI Office name, logo or GRIT Technologies credits; or present the app as your own product.',
      'Developer licence: everything in the Standard licence, plus developer mode. You may change the app\'s code, features and appearance, including adding your own name and branding to your copy, for use by you and your own business on the computer the key is active on. Changed copies do not receive official updates, and we cannot support problems caused by your changes.',
      'Under either licence, you may not sell, resell, sublicense, rent, lease, share, give away or distribute the app, its installers, its code or any copy of it, changed or not; offer it to others as your own product or service under any name; or get around the trial, product key or licence checks, or share your product key.',
      'The work you create with GRIT AI Office, such as documents, scripts and videos, belongs to you. Some tools inside the app use third-party components and models, each of which has its own licence. Those licences are shown in the app and apply to those components.',
      'If you break these licence terms, we may switch off your product key. In that case no refund is due, because the breach is yours.',
    ]],
    ['6. Courses and learning materials', [
      'Courses, lessons and learning materials on GRIT Academy are for your own learning and practice. Free lessons and downloads are provided as they are. Paid courses are licensed to you for your personal learning, and you may not record, copy, share or resell them.',
      'We do not issue certificates for courses. A course\'s description states what it covers and how long it takes, but results depend on the time and effort you put in, and we do not guarantee any particular outcome.',
    ]],
    ['7. Prices and payment', [
      'Prices are shown in the currency at checkout, and they include any tax we are required to charge. We may change prices at any time, but a change does not affect orders you have already paid for.',
      'Payment is taken securely by Ziina. Your order is complete when payment is confirmed and the product or course appears in your account. We send your receipt by email.',
      'Subscription and monthly access periods last for the number of days shown on the product page. Access stops at the end of the period unless you renew it. We remind you before it ends.',
    ]],
    ['8. Downloads and access', [
      'Downloads are available from your account. Download links are personal to you and expire after a set time, after which you can request a fresh link from your account. Please keep your files safe after you download them, because we cannot replace a file you have lost unless you still have access to the product in your account.',
    ]],
    ['9. Refunds', [
      'Digital products are not refundable once they have been purchased and downloaded, because they cannot be returned.',
      'We will refund a product where it has a technical fault that stops it from working as described on its page, and we cannot fix that fault within a reasonable time. To request a refund, write to ' + LEGAL_CONTACT + ' with your order number and a clear description of the problem, including any error message or screenshot. We will respond within a reasonable time and confirm the outcome by email.',
      'Where a refund is approved, the access that the order gave you is removed.',
      'Subscriptions and monthly access can be cancelled at any time from your account. Cancelling stops future renewals; it does not refund the period you have already paid for.',
    ]],
    ['10. Support', [
      'Customers who have bought a product can contact us for help with installing and using it. Free members can use the self-help guides on the site. We will respond to support messages within a reasonable time.',
      'Support covers how to use a product as described. It does not include changing a product for you, custom development or fixing problems caused by third-party software, hosting or changes you have made.',
    ]],
    ['11. Your content and conduct', [
      'You are responsible for what you build with our products and for complying with the laws that apply to you, including laws on advertising, consumer protection, data protection and intellectual property.',
      'You must not use our products or site to break the law, infringe anyone\'s rights, send spam or malware, collect personal data unlawfully, or harm other people or systems. You must not try to disrupt, test or break the site or its security.',
    ]],
    ['12. Intellectual property', [
      'GRIT Technologies FZE LLC and its licensors own the site, the products, the designs, the code, the trademarks and the content, except where a product page says otherwise. These terms give you only the licences described above, and no other rights.',
      'Feedback you send us about our products or site may be used by us without payment or obligation to you.',
    ]],
    ['13. Third-party services', [
      'Some features rely on third-party services, such as Google sign-in, payment processing by Ziina, email delivery, and the AI models and tools that some products connect to. Those services have their own terms, and we are not responsible for their availability or changes they make.',
    ]],
    ['14. Availability', [
      'We work to keep the site and downloads available, but we do not promise that they will be uninterrupted or error-free. We may suspend parts of the site for maintenance, security or improvements, and we will try to give notice where that is practical.',
    ]],
    ['15. Limitation of liability', [
      'Products are provided as described on their page. To the fullest extent the law allows, GRIT is not liable for indirect, incidental or consequential loss, including lost profits, lost data or lost business, arising from the use of a product or the site.',
      'Our total liability for any claim is limited to the amount you paid for the product in question.',
      'Nothing in these terms limits liability that cannot be limited under the law.',
    ]],
    ['16. Termination', [
      'You may stop using the site at any time. We may end your access if you break these terms. When access ends, you must stop using the licensed products, except where a licence states otherwise.',
    ]],
    ['17. Governing law and disputes', [
      'These terms are governed by the laws of the United Arab Emirates. Before taking any formal step, please contact ' + LEGAL_CONTACT + ' so we can try to resolve the matter together. Any dispute that cannot be resolved this way will be dealt with by the competent courts of the United Arab Emirates, unless the law where you live gives you the right to bring it in your own courts.',
    ]],
    ['18. Changes to these terms', [
      'We may update these terms. The updated version applies to purchases made, and downloads and access used, after the date shown at the top. The date at the top shows when these terms were last revised.',
    ]],
    ['19. Contact', [
      'For any question about these terms, write to ' + LEGAL_CONTACT + '.',
    ]],
  ],
});

// --- UI Elements: the live library IS the category page ---------------------
{
  const c = STORE.find(x => x.cat === 'ui');
  const bundle = PRODUCTS.find(p => p.id === 'grit-ui-bundle');
  const ELEMENTS_COUNT = (await import('../src/elements/batch1.js')).ELEMENTS.length + (await import('../src/elements/batch2.js')).ELEMENTS2.length + (await import('../src/elements/batch3.js')).ELEMENTS3.length + (await import('../src/elements/batch4.js')).ELEMENTS4.length;
  const body = `${crumb('Market', '/#market', c.name)}
    <section class="max-w-3xl space-y-5 pb-10">
      <span class="mt-pill">${ico(c.icon, 'ico text-industrialLime')}${esc(c.name)}</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Interactive UI, ready to paste.</h1>
      <p class="text-lg text-softWhite/75">Buttons, cards, pickers, calculators and scroll effects for real industries. Everything below is live. Play with any of them, open one for the details, download the free ones, and unlock the full set with the UI Bundle: ready for HTML, React, Vue, WordPress, Webflow, Shopify and more, and Figma-ready designs for every element.</p>
    </section>
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
      <div id="ui-filters" class="flex flex-wrap gap-2"></div>
      <div class="flex items-center gap-3">
        <span id="ui-count" class="font-mono text-xs uppercase tracking-wider text-industrialSage whitespace-nowrap"></span>
        <input type="search" id="ui-search" placeholder="Search elements…" class="mt-input font-mono text-xs sm:w-64" aria-label="Search elements" />
      </div>
    </div>
    <div id="ui-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"></div>
    <div class="ui-bundle" id="ui-bundle">
      <div class="ui-bundle__txt"><b>GRIT UI Bundle</b><span>All ${ELEMENTS_COUNT} elements + every new one we add · every platform · Figma-ready · commercial licence · pay once, yours forever</span></div>
      <div class="ui-bundle__buy"><span class="ui-bundle__price" data-price-of="${bundle.id}">$${bundle.price}<small> once</small></span><button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-buy="grit-ui-bundle">Unlock the UI Bundle</button></div>
    </div>
    <div class="mt-6">${passStrip({ ico })}</div>


    <section class="mt-16 mt-row justify-between flex-col sm:flex-row items-start sm:items-center">
      <div><h2 class="font-display font-bold text-base text-softWhite">Need a custom element for your brand?</h2><p class="text-sm text-softWhite/70">We design and build interactive UI for websites and apps.</p></div>
      <a href="/?start=web" class="mt-btn mt-btn--sm shrink-0">Start a Project →</a>
    </section>

    <section class="pt-10">
      <span class="mt-label block mb-4">More in the market</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${miniTiles(STORE, '/market', c.slug)}
      </div>
    </section>`;
  // Element detail: opens from any card (filled in by src/ui-gallery.js)
  const detail = `
  <div id="ui-modal" class="mt-modal hidden" role="dialog" aria-modal="true" aria-labelledby="ui-d-name">
    <div class="mt-plate ui-detail" data-lenis-prevent>
      <div class="ui-stage" id="ui-d-stage"></div>
      <div class="flex flex-col gap-4 p-2">
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-2"><div id="ui-d-meta" class="flex flex-wrap gap-1.5"></div><h2 id="ui-d-name" class="font-display font-bold text-2xl text-softWhite"></h2></div>
          <button type="button" data-close-modal class="mt-key mt-key--round !w-9 shrink-0" aria-label="Close">${ico('i-close')}</button>
        </div>
        <p id="ui-d-desc" class="text-sm text-softWhite/75 leading-relaxed"></p>
        <div class="mt-well p-4 space-y-2">
          <span class="mt-label block">Ready for</span>
          <p class="text-sm text-softWhite/85">HTML, React, Next.js, Vue, WordPress, Webflow, Shopify, Wix, Framer and Squarespace. Figma-ready (SVG + PNG).</p>
        </div>
        <div id="ui-d-tags" class="flex flex-wrap gap-1.5"></div>
        <div id="ui-d-buy" class="mt-auto pt-3 border-t border-softWhite/10 space-y-3"></div>
      </div>
    </div>
  </div>
  <script type="module" src="/src/ui-gallery.js"></script>`;
  mkdirSync(`market/${c.slug}`, { recursive: true });
  writeFileSync(`market/${c.slug}/index.html`, page({
    title: 'Interactive UI Elements: Copy-Paste HTML, CSS & JS — GRIT',
    desc: 'Live UI elements for restaurants, real estate, fashion, travel, salons and fitness, plus GSAP scroll effects. Copy the HTML, CSS and JavaScript in one click.',
    route: 'market', body, extra: detail,
    head: `  <link rel="canonical" href="${SITE}/market/${c.slug}/" />` }));
}

// --- AI Skills: its own landing page --------------------------------------
{
  const c = STORE.find(x => x.cat === 'prompts');
  const items = PRODUCTS.filter(p => p.cat === 'prompts');
  const ld = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'AI Skills — GRIT Market', url: `${SITE}/market/${c.slug}/`,
      mainEntity: itemList(items) },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: SKILLS_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  mkdirSync(`market/${c.slug}`, { recursive: true });
  writeFileSync(`market/${c.slug}/index.html`, page({
    title: `${SKILL_LABEL} AI Skills for Claude, ChatGPT & Gemini — GRIT Market`,
    desc: `Stop chatting with AI. Start giving it skills. ${SKILL_LABEL} ready-to-use AI skills across ${SKILL_SETS.length} industries, from $4.99. Works with Claude, ChatGPT, Gemini and more.`,
    route: 'market', body: skillsBody({ ico, esc, crumb, passStrip, miniTiles, STORE, productHref, PRODUCTS }),
    head: `  <link rel="canonical" href="${SITE}/market/${c.slug}/" />\n  <meta property="og:image" content="${SITE}/media/store/ai-skills-complete-1.webp" />\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
}

// --- AI Workflows: its own landing page -----------------------------------
{
  const c = STORE.find(x => x.slug === 'ai-workflows');
  const items = PRODUCTS.filter(p => p.cat === c.cat);
  const ld = [
    { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'AI Workflows — GRIT Market', url: `${SITE}/market/${c.slug}/`,
      mainEntity: itemList(items) },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: WORKFLOWS_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
  mkdirSync(`market/${c.slug}`, { recursive: true });
  writeFileSync(`market/${c.slug}/index.html`, page({
    title: `${WORKFLOW_COUNT} Ready-to-Run n8n AI Workflows by Industry — GRIT Market`,
    desc: `Pick your industry: the workflow is already built. ${WORKFLOW_COUNT} n8n automations across ${WORKFLOW_PACKS.length} industries, from $${PACK_PRICE}. OpenAI, Claude, Gemini or local AI.`,
    route: 'market', body: workflowsBody({ ico, esc, crumb, passStrip, miniTiles, STORE, productHref, PRODUCTS }),
    head: `  <link rel="canonical" href="${SITE}/market/${c.slug}/" />\n  <meta property="og:image" content="${SITE}/media/store/${WORKFLOW_BUNDLE.id}-1.webp" />\n  <script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
}

// --- Guides & FAQ (SEO help centre) ---------------------------------------
{
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: FAQ_GROUPS.flatMap(g => g.qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } }))) };
  const body = `${crumb('Home', '/', 'Guides & FAQ').replace(/<a href="\/" class="hover:text-softWhite">Home<\/a> <span class="mx-2">\/<\/span>\s*/, '')}
    <section class="max-w-3xl space-y-6 pb-12 border-b border-softWhite/10">
      <span class="mt-pill">${ico('i-learn', 'ico text-industrialLime')}Guides &amp; FAQ</span>
      <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Websites, apps &amp; digital assets: your questions answered.</h1>
      <p class="text-lg text-softWhite/75">Straight answers on AI tools like ChatGPT, Claude and Google Antigravity, building a website or app for your business, using AI in your business, making video ads, and finding themes, UI elements and 3D assets.</p>
      <nav class="flex flex-wrap gap-2" aria-label="Topics">
        ${FAQ_GROUPS.map(g => `<a href="#${g.id}" class="mt-tag">${esc(g.title)}</a>`).join('')}
      </nav>
    </section>
    ${FAQ_GROUPS.map(g => `
    <section id="${g.id}" class="py-14 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-4 space-y-4">
        <h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite lg:sticky lg:top-28">${esc(g.title)}</h2>
      </div>
      <div class="lg:col-span-8 space-y-3">
        ${g.qa.map(([q, a], i) => `
        <details class="mt-faq mt-well p-5"${i === 0 ? ' open' : ''}><summary><h3 class="font-display font-bold text-softWhite text-base">${esc(q)}</h3></summary><p class="text-sm sm:text-base text-softWhite/75 leading-relaxed pt-3">${esc(a)}</p></details>`).join('')}
        <a href="${g.more[0]}" class="inline-flex items-center gap-2 pt-3 font-mono text-[11px] uppercase tracking-wider text-industrialSage hover:text-industrialLime">${esc(g.more[1])} <span aria-hidden="true">→</span></a>
      </div>
    </section>`).join('')}

    <section class="pt-14 grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="mt-plate p-8 space-y-4">
        <span class="mt-label text-industrialLime block">Still have a question?</span>
        <p class="text-softWhite/80">Ask us directly. We usually reply the same day.</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="/#contact" class="mt-btn mt-btn--primary">Ask a Question →</a>
          <a href="mailto:hello@grittech.io" class="mt-btn">hello@grittech.io</a>
        </div>
      </div>
      <div class="mt-plate p-8 space-y-4">
        <span class="mt-label text-industrialLime block">Do it yourself</span>
        <p class="text-softWhite/80">Themes, UI elements and project files with full commercial rights.</p>
        <a href="/market/website-themes/" class="mt-btn self-start">Browse the Market →</a>
      </div>
    </section>`;
  mkdirSync('faq', { recursive: true });
  writeFileSync('faq/index.html', page({
    title: 'Web Design, App Development & 3D Assets FAQ | GRIT Technologies',
    desc: 'Clear answers on AI tools like ChatGPT and Claude, getting a website or app built, AI in your business, video ads, and GRIT themes, UI elements and 3D assets.',
    route: 'faq', body,
    head: `  <link rel="canonical" href="${SITE}/faq/" />\n  <meta property="og:title" content="Web Design, App Development &amp; 3D Assets FAQ" />\n  <meta property="og:url" content="${SITE}/faq/" />\n  <script type="application/ld+json">${JSON.stringify(faqLd)}</script>` }));
}

// --- /our-apps/: every published app with its store badges ---------------------
mkdirSync('our-apps', { recursive: true });
writeFileSync('our-apps/index.html', page({ title: OUR_APPS_TITLE, desc: OUR_APPS_DESC, route: 'apps', body: ourAppsBody({ esc }),
  head: `  <link rel="canonical" href="${SITE}/our-apps/" />\n  <meta property="og:image" content="${SITE}/media/games/village-life/menu.webp" />\n  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [ourAppsLd(SITE), breadcrumbLd([['Our apps', '/our-apps/']])] })}</script>` }));

buildSectionPages({ home, page, esc, ico, SITE, SERVICES, breadcrumbLd });
buildCaseStudies({ page, esc, ico, SITE, breadcrumbLd });
buildUaePage({ page, esc, ico, SITE, breadcrumbLd });
buildDeadCeylon();
buildDeadCeylonPress();
const academyCount = await buildAcademyPages({ page, esc, ico, SITE, breadcrumbLd });
console.log(`build-pages: ${academyCount} Academy program pages under /learn/.`);
const journalCount = await buildJournalPages({ page, esc, ico, SITE, breadcrumbLd });
console.log(`build-pages: ${journalCount} Journal posts under /journal/.`);
const freeToolCount = buildFreeToolsPages({ page, esc, ico, SITE, breadcrumbLd });
console.log(`build-pages: ${freeToolCount} free tools under /free-tools/.`);
const altCount = buildAlternativesPages({ page, esc, ico, SITE, breadcrumbLd });
console.log(`build-pages: ${altCount} alternatives pages under /alternatives/.`);

console.log(`build-pages: ${SERVICES.length} service pages, ${STORE.length} market pages, ${TOOLS.length} tool pages, ${PRODUCTS.length} product pages, licence, FAQ, services/about/work hubs, homepage tiles refreshed.`);
