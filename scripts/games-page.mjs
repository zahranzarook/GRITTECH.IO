// Game development service page (/services/game-development/): a hero that switches between our games, a game builder made of
// clickable boxes, a small racer that carries the visitor's brand name, our four games, and the enquiry flow.
// Data: src/games.js. Styles: .gm- in src/main.css, on top of the shared .ws- service styles. Behaviour: src/games-service.js.
// All text is in the HTML, so search engines read every game and game type without running the script.
import { GAMES, GAME_TYPES } from '../src/games.js';
import { SERVICE_FAQS } from '../src/service-faqs.js';
import { pic } from './pic.mjs';
import { badges, badgeCredit, storeLinks } from './store-badges.mjs';

export const GAME_TITLE = 'Game Development: Arcade, Racing, 3D & Brand Games | GRIT';
export const GAME_DESC = 'Have a game in mind? GRIT builds arcade, racing, promotional and 3D games for phones and browsers, for your own project or your company. Get a clear quote.';
export const GAME_OG = { img: '/media/games/village-life/race.webp', alt: 'Four friends racing bicycles through a village in Village Life, a game by GRIT Technologies' };
export const GAME_FAQ = SERVICE_FAQS['game-development'];

const WHO = [
  ['personal', 'A personal project', 'The game you have been describing to friends for years. Bring the idea, a sketch or just a feeling. We turn it into something they can play.', 'Bring my idea', 'for a personal project'],
  ['company', 'A brand or company', 'Launches, events, staff days, loyalty. People skip an advert in seconds, but they will play a good game and ask for another go.', 'Plan a brand game', 'for a brand or company'],
  ['startup', 'A game to launch and sell', 'You want it in the stores and earning. We plan ads, purchases and reasons to come back from the first version.', 'Build it to earn', 'to launch and earn from'],
];
const WHERE = [['web', 'In the browser', 'played in the browser'], ['phone', 'iPhone and Android', 'on iPhone and Android'], ['both', 'Both', 'in the browser and on phones'], ['unsure', 'Not sure yet', '']];

const STEPS = [
  ['The idea', 'Tell us what the player does and how it should feel. One sentence is enough to begin.'],
  ['Plan & quote', 'We write down the game, the stages, the timeline and the price before work starts.'],
  ['First playable', 'A rough version you can play early. If it is not fun yet, this is when we fix it.'],
  ['Art & sound', 'Characters, places, effects and audio, all in one style.'],
  ['Test', 'You play every stage on your own phone and tell us what to change.'],
  ['Launch', 'On the App Store, on Google Play in your name, or live on a web link.'],
];

export function gamesBody({ esc, ico, crumb }) {
  const wide = (g, [k, cap], o = {}) => pic(`/media/games/${g.slug}/${k}.webp`, `${g.name}: ${cap}`, { w: 1376, h: 774, sizes: '(min-width: 1024px) 60vw, 100vw', ...o });
  const phone = (g, [k, cap]) => `<img src="/media/games/${g.slug}/${k}.webp" srcset="/media/games/${g.slug}/${k}-400.webp 330w, /media/games/${g.slug}/${k}.webp 660w" sizes="(min-width: 1024px) 220px, 44vw" width="660" height="1431" alt="${esc(`${g.name}: ${cap}`)}" loading="lazy" decoding="async" />`;
  const cover = (g, o) => g.phones ? pic(`/media/games/${g.slug}/cover.webp`, `${g.name}: three screens from the game`, { w: 1600, h: 900, sizes: '100vw', ...o }) : wide(g, g.shots.find(s => s[0] === g.cover), { sizes: '100vw', ...o });

  const heroLayer = (g, i) => `<div class="gm-hero__layer${i ? '' : ' is-on'}" data-hero-layer="${g.slug}">${cover(g, { eager: !i })}</div>`;
  const heroPick = (g, i) => `<button type="button" class="gm-pick" data-hero-pick="${g.slug}" aria-pressed="${i ? 'false' : 'true'}"><b>${esc(g.name)}</b><span>${esc(g.kind)}</span></button>`;

  const typeBox = ([k, name, line, , , src, alt], i) => `
          <button type="button" class="gm-box" role="radio" aria-checked="${i ? 'false' : 'true'}" tabindex="${i ? '-1' : '0'}" data-type="${k}" data-name="${esc(name)}">
            ${pic(src, alt, { w: 1376, h: 774, sizes: '(min-width: 1024px) 30vw, 50vw' })}
            <span class="gm-box__txt"><b>${esc(name)}</b><small>${esc(line)}</small></span>
            <span class="gm-box__tick" aria-hidden="true">${ico('i-check')}</span>
          </button>`;

  const game = (g, i) => `
        <article class="gm-game" id="${g.slug}" data-game="${g.slug}" role="tabpanel" aria-labelledby="gm-tab-${g.slug}">
          <div class="gm-game__media">
            ${g.phones ? `<ul class="gm-phones">${g.phones.map(s => `<li><figure>${phone(g, s)}<figcaption>${esc(s[1])}</figcaption></figure></li>`).join('')}</ul>` : `<div class="gm-stage" data-stage>
              ${g.shots.map((s, n) => `<figure class="gm-stage__frame${n ? '' : ' is-on'}" data-shot="${s[0]}">${wide(g, s)}<figcaption>${esc(s[1])}</figcaption></figure>`).join('')}
              ${g.video ? `<figure class="gm-stage__frame" data-shot="video"><video data-src="${g.video}" muted loop playsinline preload="none" aria-label="${esc(g.name)} gameplay"></video><figcaption>Gameplay</figcaption></figure>` : ''}
            </div>
            <div class="gm-thumbs" role="group" aria-label="${esc(g.name)} pictures">
              ${g.video ? `<button type="button" data-show="video" aria-pressed="false" class="gm-thumbs__play">${ico('i-play', 'ico')}<span>Watch</span></button>` : ''}
              ${g.shots.map((s, n) => `<button type="button" data-show="${s[0]}" aria-pressed="${n ? 'false' : 'true'}" aria-label="${esc(s[1])}"><img src="/media/games/${g.slug}/${s[0]}-800.webp" width="800" height="450" alt="" loading="lazy" decoding="async" /></button>`).join('')}
            </div>`}
          </div>
          <div class="gm-game__info">
            <div class="flex flex-wrap items-center gap-2"><span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>${esc(g.status)}</span></div>
            <h3 class="ws-display ws-display--md">${esc(g.name)}</h3>
            <p class="gm-game__line">${esc(g.line)}</p>
            <dl class="gm-facts">${g.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
            <ul class="ws-pkg__inc">${g.made.map(x => `<li>${ico('i-check', 'ico')}<span>${esc(x)}</span></li>`).join('')}</ul>
            ${storeLinks(g.slug).length ? badges(g.slug, g.name) : ''}
            <div class="flex flex-wrap gap-3 pt-1">
              ${g.play ? `<a href="${g.play}" target="_blank" rel="noopener" class="mt-btn mt-btn--primary">Play it free →</a>` : ''}
              ${g.links.map(([l, h]) => `<a href="${h}"${h.startsWith('/') ? '' : ' target="_blank" rel="noopener"'} class="mt-btn">${esc(l)}</a>`).join('')}
              <a href="#enquire" class="mt-btn${g.play ? '' : ' mt-btn--primary'}" data-pick-package="" data-pick-name="${esc(`A game like ${g.name}`)}">Build a game like this</a>
            </div>
            ${g.credit ? `<p class="ws-note">${esc(g.credit)}</p>` : ''}
          </div>
        </article>`;

  const first = GAME_TYPES[0];
  return `${crumb('Services', '/services/', 'Game Development')}

    <!-- HERO: a stage that switches between our games -->
    <section class="gm-hero" aria-labelledby="gm-title" data-hero>
      <div class="gm-hero__bg">${GAMES.map(heroLayer).join('')}</div>
      <div class="gm-hero__copy">
        <span class="ws-eyebrow">Game Development</span>
        <h1 id="gm-title" class="ws-display">Have a game in mind? <span>Let's build it.</span></h1>
        <p>From a simple arcade game to a full 3D world. For yourself, for your company, or for the App Store.</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="#builder" class="mt-btn mt-btn--primary">Start your game →</a>
          <a href="#games" class="mt-btn">See our games</a>
        </div>
      </div>
      <div class="gm-hero__picks" role="group" aria-label="Games we made">${GAMES.map(heroPick).join('')}</div>
    </section>

    <!-- BUILDER: pick a type, who it is for, where it runs -->
    <section id="builder" class="ws-sec" aria-labelledby="gm-build-h" data-builder>
      <header class="ws-sec__head" data-rv>
        <h2 id="gm-build-h" class="ws-h2">What kind of game is it?</h2>
        <p class="ws-sec__sub">Pick the closest one. You can mix them later.</p>
      </header>
      <div class="gm-boxes" role="radiogroup" aria-labelledby="gm-build-h">${GAME_TYPES.map(typeBox).join('')}
      </div>
      <div class="mt-plate gm-brief">
        <div class="gm-brief__about" aria-live="polite">${GAME_TYPES.map(([k, name, , text, feats], i) => `
          <div data-type-info="${k}"${i ? ' hidden' : ''}><h3>${esc(name)}</h3><p>${esc(text)}</p><ul class="ws-chips">${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>`).join('')}
        </div>
        <div class="gm-brief__opts">
          <div><span class="mt-label block mb-2" id="gm-who">Who is it for?</span><div class="eq-chips" role="group" aria-labelledby="gm-who">${WHO.map(([k, n, , , s], i) => `<button type="button" class="eq-chip" data-who="${k}" data-say="${esc(s)}" aria-pressed="${i ? 'false' : 'true'}">${esc(n)}</button>`).join('')}</div></div>
          <div><span class="mt-label block mb-2" id="gm-where">Where do people play it?</span><div class="eq-chips" role="group" aria-labelledby="gm-where">${WHERE.map(([k, n, s], i) => `<button type="button" class="eq-chip" data-where="${k}" data-say="${esc(s)}" aria-pressed="${i ? 'false' : 'true'}">${esc(n)}</button>`).join('')}</div></div>
          <div class="gm-brief__go">
            <p data-brief>${esc(first[1])} ${WHO[0][4]}, ${WHERE[0][2]}.</p>
            <a href="#enquire" class="mt-btn mt-btn--primary" data-brief-go data-pick-package="" data-pick-name="${esc(`${first[1]} ${WHO[0][4]}, ${WHERE[0][2]}`)}">Get a quote for this game →</a>
          </div>
        </div>
      </div>
    </section>

    <!-- PLAY: a small racer with the visitor's brand on it -->
    <section id="play" class="ws-sec" aria-labelledby="gm-play-h">
      <div class="gm-play" data-racer>
        <div class="gm-play__copy" data-rv>
          <h2 id="gm-play-h" class="ws-h2">Put your name on it. Then play it.</h2>
          <p class="ws-sec__sub">Type a brand, pick a colour and drive for 30 seconds. This is how a promotional game works: people remember what they played.</p>
          <div><label class="mt-label block mb-2" for="gm-brand">Your brand</label>
            <input id="gm-brand" class="mt-input" type="text" maxlength="14" value="YOUR BRAND" autocomplete="organization" data-brand /></div>
          <div><span class="mt-label block mb-2" id="gm-col">Colour</span>
            <div class="gm-swatches" role="group" aria-labelledby="gm-col">${[['#E8432E', 'Red'], ['#F2A81D', 'Yellow'], ['#83A94B', 'Green'], ['#2B7FD9', 'Blue'], ['#D6447A', 'Pink']].map(([c, n], i) => `<button type="button" style="--c:${c}" data-colour="${c}" aria-label="${n}" aria-pressed="${i ? 'false' : 'true'}"></button>`).join('')}</div></div>
          <a href="#enquire" class="mt-btn justify-self-start" data-pick-package="" data-pick-name="Promotional game for a brand or company">Make one for my brand</a>
        </div>
        <div class="gm-screen">
          <canvas data-racer-canvas width="960" height="600" role="img" aria-label="A small racing game. Use the left and right arrow keys, or tap the left or right side."></canvas>
          <div class="gm-screen__hud" aria-hidden="true"><span data-score>0</span><span data-time>30</span></div>
          <div class="gm-screen__over" data-over><p data-over-text>Collect the coins, miss the barriers.</p><button type="button" class="mt-btn mt-btn--primary" data-go>Play</button><small>Arrow keys, or tap left and right</small></div>
        </div>
      </div>
    </section>

    <!-- OUR GAMES -->
    <section id="games" class="ws-sec" aria-labelledby="gm-games-h">
      <header class="ws-sec__head" data-rv>
        <h2 id="gm-games-h" class="ws-h2">Games we made.</h2>
        <p class="ws-sec__sub">Four very different games by the same team. Every picture here comes from the game itself.</p>
      </header>
      <div class="gm-tabs" role="tablist" aria-label="Our games">${GAMES.map((g, i) => `
        <button type="button" role="tab" class="gm-tab" id="gm-tab-${g.slug}" aria-controls="${g.slug}" aria-selected="${i ? 'false' : 'true'}" tabindex="${i ? '-1' : '0'}" data-tab="${g.slug}">
          ${cover(g, { sizes: '(min-width: 768px) 33vw, 34vw' })}<span><b>${esc(g.name)}</b><small>${esc(g.kind)}</small></span></button>`).join('')}
      </div>
      <div class="gm-games">${GAMES.map(game).join('')}
      </div>
      ${badgeCredit}
    </section>

    <!-- WHO IT IS FOR -->
    <section id="for" class="ws-sec" aria-labelledby="gm-for-h">
      <header class="ws-sec__head" data-rv><h2 id="gm-for-h" class="ws-h2">Your idea, your brand or your next business.</h2></header>
      <div class="gm-for">${WHO.map(([k, n, t, cta], i) => `
        <a href="#builder" class="mt-plate mt-lift gm-for__card" data-for="${k}" data-rv style="--rd:${i * 80}ms"><h3>${esc(n)}</h3><p>${esc(t)}</p><span>${esc(cta)} →</span></a>`).join('')}
      </div>
    </section>

    <!-- PROCESS -->
    <section id="process" class="ws-sec" aria-labelledby="gm-proc-h">
      <header class="ws-sec__head" data-rv><h2 id="gm-proc-h" class="ws-h2">You play it early, and often.</h2></header>
      <ol class="ws-steps" data-ws-steps>
        ${STEPS.map(([n, t], i) => `<li class="ws-step" data-rv style="--rd:${i * 70}ms"><span class="ws-step__n">${i + 1}</span><h3>${esc(n)}</h3><p>${esc(t)}</p></li>`).join('')}
      </ol>
    </section>

    <!-- FAQ -->
    <section id="faq" class="ws-sec" aria-labelledby="gm-faq-h">
      <header class="ws-sec__head" data-rv><h2 id="gm-faq-h" class="ws-h2">Questions about making a game</h2></header>
      <div class="space-y-3">
        ${GAME_FAQ.map(([q, a]) => `<details class="ws-q" data-q><summary><h3 class="text-base">${esc(q)}</h3></summary><div class="ws-q__a"><p>${esc(a)}</p></div></details>`).join('')}
      </div>
    </section>

    <!-- ENQUIRY -->
    <section id="enquire" class="ws-sec ws-enq" aria-labelledby="gm-enq-h">
      <div class="ws-enq__copy" data-rv>
        <h2 id="gm-enq-h" class="ws-display ws-display--md">Tell us the idea. <span>We'll make it playable.</span></h2>
        <p class="ws-sec__sub">Two minutes, a few taps. We reply within 24 hours with questions, a plan and a clear quote.</p>
        <ul class="ws-enq__direct">
          <li><a href="mailto:hello@grittech.io">${ico('i-mail', 'ico')}hello@grittech.io</a></li>
          <li><a href="https://wa.me/971545605512" target="_blank" rel="noopener">${ico('i-phone', 'ico')}WhatsApp +971 54 560 5512</a></li>
        </ul>
      </div>
      <div class="mt-plate ws-form-wrap" data-rv>
        <div id="ws-flow" data-enquiry-flow data-need="game" data-label="Game enquiry"></div>
      </div>
    </section>`;
}

// Structured data: the service with its game types, our games as VideoGame, and the FAQ.
export function gamesLd(SITE) {
  const url = `${SITE}/services/game-development/`;
  return [
    { '@type': 'Service', '@id': `${url}#service`, name: 'Game development', serviceType: 'Game development', description: GAME_DESC, url,
      provider: { '@id': `${SITE}/#organization` }, image: SITE + GAME_OG.img, areaServed: 'Worldwide',
      hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Kinds of games', itemListElement: GAME_TYPES.map(([, name, line]) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name, description: line } })) } },
    ...GAMES.map(g => ({ '@type': 'VideoGame', '@id': `${url}#${g.slug}`, name: g.name, description: g.seo, url: g.play || `${url}#${g.slug}`, image: `${SITE}/media/games/${g.slug}/${g.cover}.webp`,
      genre: g.genre, gamePlatform: g.platform, applicationCategory: 'Game', author: { '@id': `${SITE}/#organization` }, publisher: { '@id': `${SITE}/#organization` },
      ...(g.live ? { isAccessibleForFree: true } : {}) })),
    { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: GAME_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
}
