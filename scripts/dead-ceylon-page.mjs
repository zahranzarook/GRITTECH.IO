// Beta sign-up page for our game Dead Ceylon (/dead-ceylon/). It stands alone, in the look of the game's own screens
// (dark, thin Saira letters, red veins), so it does not use the site's Matte Tactile styles.
// Styles: src/dead-ceylon.css. Behaviour and saving: src/dead-ceylon.js. Vein drawings: src/dead-ceylon-veins.js.
// Sign-ups are kept apart per platform by their topic, "Dead Ceylon beta: Android" and so on (Admin -> Beta testers).
// Text rules: requirements are "expected" until measured; never "first zombie game"; no map of Sri Lanka; 18+.
import { mkdirSync, writeFileSync } from 'node:fs';
import { TRUNK, BRANCH, ROOTS } from '../src/dead-ceylon-veins.js';
import { pic } from './pic.mjs';

const SITE = 'https://grittech.io', URL_ = `${SITE}/dead-ceylon/`, M = '/media/games/dead-ceylon/beta';
const TITLE = 'Dead Ceylon Beta: Sign Up for Android, iOS, Mac & PC | GRIT';
const DESC = 'Register as a beta tester for Dead Ceylon, a zombie story game set in five real Sri Lankan cities. Free, on Android, iPhone, Mac and Windows PC.';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

// key, name, small word, expected minimum [label, value], how the invite arrives, optional spec fields [name, label, example]
const PLATFORMS = [
  { k: 'android', name: 'Android', menu: 'ANDROID', small: 'Phones and tablets', need: [['System', 'Android 12 or newer'], ['Memory', '6 GB'], ['Free space', '2 GB']],
    how: 'Use the email of your Google Play account. The invite is tied to it.', specs: [['model', 'Phone model', 'Galaxy S23'], ['memory', 'Memory', '8 GB']] },
  { k: 'ios', name: 'iPhone', menu: 'iOS', small: 'iPhone', need: [['Phone', 'iPhone 11 Pro Max or newer'], ['System', 'iOS 16 or newer'], ['Free space', '2 GB']],
    how: 'Your invite comes through TestFlight, Apple’s own app for beta testing.', specs: [['model', 'iPhone model', 'iPhone 14 Pro'], ['system', 'iOS version', 'iOS 18']] },
  { k: 'macos', name: 'Mac', menu: 'MAC', small: 'macOS', need: [['Chip', 'Apple M1 or newer'], ['Memory', '8 GB'], ['Free space', '4 GB']],
    how: 'We send the invite and the steps to install it to this email.', specs: [['model', 'Mac and chip', 'MacBook Air M2'], ['memory', 'Memory', '16 GB']] },
  { k: 'pc', name: 'PC', menu: 'PC', small: 'Windows', need: [['System', 'Windows 10 or 11, 64 bit'], ['Memory', '8 GB'], ['Graphics', 'Separate card, 4 GB'], ['Free space', '4 GB']],
    how: 'We send the invite and the steps to install it to this email.', specs: [['graphics', 'Graphics card', 'RTX 3060'], ['memory', 'Memory', '16 GB'], ['processor', 'Processor', 'Ryzen 5 5600']] },
];

const FAQ = [
  ['Is the Dead Ceylon beta free?', 'Yes. Registering is free and so is playing the beta. We will never ask you for a payment or a password to join.'],
  ['When does the beta start?', 'We open each platform when its version is ready and send invites by email, in groups. The full game is planned for 4 February 2027.'],
  ['Will everyone who registers get in?', 'We want as many different phones and computers as possible, but we can’t promise a place. If your platform is full, we tell you when the game is out.'],
  ['My phone or PC is below the minimum. Can I still register?', 'Yes. The list is what we expect, not a final rule. Older devices show us where the game needs work, so tell us what you have.'],
  ['Can I stream the beta or post videos of it?', 'Yes. Stream it, record it, cut it into shorts. Say that it is a beta version and mark the video as 18+, because the game has blood and violence.'],
  ['What do you do with my email?', 'We use it to invite you to the beta and to tell you about Dead Ceylon. We don’t sell it. Write to hello@grittech.io and we delete it.'],
];

const ADS = [['kandy', 'Kandy'], ['jaffna', 'Jaffna'], ['anuradhapura', 'Anuradhapura']];
const SHOTS = [
  ['bus-stand', 'Pettah bus stand', 'One bus still runs. First find the key.'],
  ['clock-tower', 'The clock tower', 'They come out of the fog. All of them.'],
  ['infected', 'The infected', 'She used to live here.'],
  ['sea', 'The open sea', 'Jet ski, one hand on the trigger.'],
  ['jaffna', 'Jaffna Fort', 'The searchlight helps you. It helps them too.'],
];

const svg = (cls, vb, paths) => `<svg class="${cls}" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true">${paths}</svg>`;
const mark = '<span class="mark"><i>Dead</i> <b>Ceylon</b></span>';

const page = () => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="dark" />
  <meta name="theme-color" content="#060708" />
  <title>${esc(TITLE)}</title>
  <meta name="description" content="${esc(DESC)}" />
  <link rel="canonical" href="${URL_}" />
  <meta property="og:title" content="Dead Ceylon: beta testers wanted" />
  <meta property="og:description" content="${esc(DESC)}" />
  <meta property="og:url" content="${URL_}" />
  <meta property="og:image" content="${SITE}${M}/og.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Four soldiers mirrored in the eye of an infected woman, with the title Dead Ceylon" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="preload" as="image" href="${M}/eye-tall.webp" media="(max-width: 760px)" />
  <link rel="preload" as="image" href="${M}/eye.webp" media="(min-width: 761px)" />
  <link rel="stylesheet" href="/src/dead-ceylon.css" />
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'VideoGame', '@id': `${URL_}#game`, name: 'Dead Ceylon', url: URL_, image: `${SITE}${M}/og.jpg`, description: DESC, genre: ['Shooter', 'Survival horror'],
      gamePlatform: ['Android', 'iOS', 'macOS', 'Windows'], applicationCategory: 'Game', contentRating: '18+', author: { '@id': `${SITE}/#organization` }, publisher: { '@id': `${SITE}/#organization` } },
    { '@type': 'FAQPage', '@id': `${URL_}#faq`, mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ] })}</script>
</head>
<body>
  <a class="skip" href="#register">Go to the sign-up form</a>

  <header class="hero">
    <picture class="hero__eye"><source media="(max-width: 760px)" srcset="${M}/eye-tall.webp" width="1080" height="1130" /><img src="${M}/eye.webp" width="2200" height="1023" alt="The eye of an infected woman. Four soldiers are mirrored in it." fetchpriority="high" /></picture>
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">GRIT</a><a href="/services/game-development/">Games</a><span>Dead Ceylon</span></nav>
    <div class="hero__copy">
      <h1>${mark} <span class="hero__want">Beta testers wanted</span></h1>
      <p>Five real Sri Lankan cities. Four soldiers. Play it before it comes out on 4 February 2027, and help us make it scarier.</p>
      <div class="menu" role="group" aria-label="Choose your platform">
        ${svg('menu__trunk', '0 0 60 400', TRUNK)}
        ${PLATFORMS.map((p, i) => `<a class="menu__item" href="#register" data-pick="${p.k}"><b>${p.menu}</b><small>${p.small}</small>${svg('menu__branch', '0 -10 300 40', BRANCH[i])}</a>`).join('\n        ')}
      </div>
    </div>
  </header>

  <main>
    <section class="reg" id="register" aria-labelledby="reg-h">
      ${svg('reg__roots', '0 0 400 400', ROOTS)}
      <div class="reg__in">
        <div class="reg__side">
          <h2 id="reg-h">Register for the <span data-name>Android</span> beta</h2>
          <p>It takes one minute. We keep a separate list for each platform and invite people from it.</p>
          <div class="tabs" role="radiogroup" aria-label="Platform">
            ${PLATFORMS.map((p, i) => `<label><input type="radio" name="platform" value="${p.k}" form="beta"${i ? '' : ' checked'} /><span>${p.name}</span></label>`).join('')}
          </div>
          ${PLATFORMS.map((p, i) => `<div class="req" data-for="${p.k}"${i ? ' hidden' : ''}>
            <h3>Expected minimum for ${p.name}</h3>
            <dl>${p.need.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
          </div>`).join('\n          ')}
          <p class="quiet">We are still measuring, so this may change. Below it? Register anyway: that is what a beta is for.</p>
        </div>

        <form id="beta" class="form" novalidate>
          <div class="field"><label for="f-name">Your name</label><input id="f-name" name="name" type="text" autocomplete="name" maxlength="80" required aria-describedby="e-name" /><p class="err" id="e-name" hidden>Please enter your name.</p></div>
          <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="200" required aria-describedby="e-email h-email" /><p class="err" id="e-email" hidden>Please enter a full email address, like name@example.com.</p>
            <div id="h-email">${PLATFORMS.map((p, i) => `<p class="hint" data-for="${p.k}"${i ? ' hidden' : ''}>${p.how}</p>`).join('')}</div></div>
          <fieldset>
            <legend>Your device <em>optional</em></legend>
            ${PLATFORMS.map((p, i) => `<div class="specs" data-for="${p.k}"${i ? ' hidden' : ''}>${p.specs.map(([n, l, e]) => `<div class="field"><label for="f-${p.k}-${n}">${l}</label><input id="f-${p.k}-${n}" data-spec="${l}" type="text" maxlength="50" autocomplete="off" placeholder="${e}" /></div>`).join('')}</div>`).join('\n            ')}
          </fieldset>
          <div class="field"><label for="f-channel">Your channel, if you make videos or stream <em>optional</em></label><input id="f-channel" name="channel" type="text" maxlength="180" autocomplete="off" placeholder="YouTube, TikTok or Twitch link" /></div>
          <input class="trap" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true" />
          <div class="field"><label class="check"><input type="checkbox" name="adult" required aria-describedby="e-adult" /><span>I am 18 or older. The game has blood, violence and flashing lights.</span></label><p class="err" id="e-adult" hidden>Dead Ceylon is for adults only. Tick this if you are 18 or older.</p></div>
          <button class="go" type="submit">Join the <span data-name>Android</span> beta</button>
          <p class="err err--form" role="alert" hidden><span data-why></span> Still stuck? Write to <a href="mailto:hello@grittech.io">hello@grittech.io</a>.</p>
          <p class="quiet">By joining you agree that we email you about Dead Ceylon. See our <a href="/privacy/">privacy policy</a>.</p>
        </form>

        <form id="code" class="form code" novalidate hidden>
          <h3>Check your email</h3>
          <p>We sent a 6-digit code to <b data-code-email></b>. Enter it here to join the <span data-name>Android</span> beta. It can take a minute, and it may be in your spam folder.</p>
          <div class="field"><label for="f-code">Code</label><input id="f-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required aria-describedby="e-code" /><p class="err" id="e-code" role="alert" hidden></p></div>
          <button class="go" type="submit">Confirm my email</button>
          <div class="code__more"><button type="button" class="link" data-resend>Send a new code</button><button type="button" class="link" data-back>Change my email</button></div>
          <p class="quiet" role="status" data-sent></p>
        </form>

        <div class="done" tabindex="-1" hidden>
          <h3>You are on the <span data-done-name>Android</span> list.</h3>
          <p data-done-text>We will write to <b data-done-email></b> when your group opens.</p>
          <p data-done-later hidden>We could not send your code right now, but your sign-up is saved. You don’t need to do it again.</p>
          <p>Know somebody who would scream louder than you?</p>
          <div class="done__go"><button type="button" class="go" data-share>Share the beta</button><button type="button" class="plain" data-again>Add another device</button></div>
          <p class="quiet" data-copied role="status"></p>
        </div>
      </div>
    </section>

    <section class="make" aria-labelledby="make-h">
      ${pic(`${M}/street.webp`, 'A soldier on a burning shopping street in Pettah', { w: 1600, h: 900, sizes: '100vw', cls: 'make__bg' })}
      <div class="make__copy">
        <h2 id="make-h">Stream it. Clip it. Post it.</h2>
        <p>Beta testers can show the game in public from the first day they get in. Good or bad, say what you think.</p>
        <ul>
          <li><b>Live</b><span>YouTube, Twitch, Facebook, TikTok</span></li>
          <li><b>Videos</b><span>First reactions, full missions, honest reviews</span></li>
          <li><b>Shorts</b><span>TikToks, Reels, your best jump scare</span></li>
        </ul>
        <p class="quiet">Say it is a beta, mark it 18+, and tag <a href="https://www.tiktok.com/@grittechio" rel="noopener">@grittechio</a> so we can share it.</p>
      </div>
    </section>

    <section class="shots" aria-labelledby="shots-h">
      <h2 id="shots-h">Streets you know, on a night you have never seen.</h2>
      <p>Colombo, Galle, Kandy, Anuradhapura and Jaffna, built from the real streets. The first zombie story game set in five real Sri Lankan cities.</p>
      <div class="shots__grid">
        ${SHOTS.map(([f, n, t], i) => `<figure>${pic(`${M}/${f}.webp`, `${n} in Dead Ceylon`, { w: 1600, h: 900, sizes: i === 0 ? '(min-width: 900px) 66vw, 100vw' : '(min-width: 900px) 33vw, 100vw' })}<figcaption><b>${n}</b> ${t}</figcaption></figure>`).join('\n        ')}
      </div>
    </section>

    <section class="how" aria-labelledby="how-h">
      <h2 id="how-h">What happens next</h2>
      <ol>
        <li><b>You register</b><span>Pick your platform and confirm your email with a code.</span></li>
        <li><b>We invite you</b><span>Each platform opens in groups. Your invite comes by email.</span></li>
        <li><b>You play and tell us</b><span>Where it lagged, where you got lost, where you jumped.</span></li>
      </ol>
    </section>

    <section class="faq" aria-labelledby="faq-h">
      <h2 id="faq-h">Questions</h2>
      <div>${FAQ.map(([q, a]) => `<details><summary><h3>${esc(q)}</h3></summary><p>${esc(a)}</p></details>`).join('')}</div>
    </section>

    <section class="end">
      ${pic(`${M}/flag.webp`, 'A soldier salutes the raised flag at sunrise', { w: 1600, h: 900, sizes: '100vw', cls: 'end__bg' })}
      <div><h2>Bring the island back.</h2><a class="go" href="#register">Join the beta</a></div>
    </section>

    <section class="ads" aria-labelledby="ads-h">
      ${pic(`${M}/ad-space.webp`, 'An empty billboard on a rainy Colombo street in Dead Ceylon. It says: Your brand could be here, hello@grittech.io', { w: 1600, h: 900, sizes: '100vw', cls: 'ads__bg' })}
      <div class="ads__copy">
        <h2 id="ads-h">Your brand on these streets.</h2>
        <p>Billboards and shop boards inside the game are open for sponsors, in all five cities. Players walk past them, fight under them and film them.</p>
        <a class="go" href="mailto:hello@grittech.io?subject=Dead%20Ceylon%20sponsor">Ask for a space</a>
      </div>
      <div class="ads__grid">
        ${ADS.map(([f, n]) => `<figure>${pic(`${M}/ad-${f}.webp`, `An example billboard on a street in ${n} in Dead Ceylon`, { w: 1000, h: 562, sizes: '(min-width: 900px) 33vw, 100vw' })}<figcaption><b>${n}</b> Billboard</figcaption></figure>`).join('\n        ')}
      </div>
      <p class="quiet">The brands on these three boards are invented examples.</p>
    </section>
  </main>

  <footer>
    <p>${mark}</p>
    <p>Made by <a href="/">GRIT Technologies</a>. Write to us: <a href="mailto:hello@grittech.io">hello@grittech.io</a></p>
    <p class="quiet">Dead Ceylon is a work of fiction. Real places are used only as locations; no person, business or force shown is connected to the game or endorses it. Pictures are from a version in development. Map data © OpenStreetMap contributors, Overture Maps Foundation.</p>
  </footer>
  <script type="module" src="/src/track.js"></script>
  <script type="module" src="/src/dead-ceylon.js"></script>
</body>
</html>
`;

export function buildDeadCeylon() {
  mkdirSync('dead-ceylon', { recursive: true });
  writeFileSync('dead-ceylon/index.html', page());
}
