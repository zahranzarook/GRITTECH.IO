// Press kit of our game Dead Ceylon (/dead-ceylon/press/): the one link every email to a news site or creator points to.
// Same look as the beta page (src/dead-ceylon.css), with a few additions in src/dead-ceylon-press.css.
// When the trailer is public, put its YouTube id in TRAILER: the player and the video data for Google then appear.
// Text rules: never "first zombie game"; no platform is named as tested; no map of Sri Lanka; 18+.
import { mkdirSync, writeFileSync } from 'node:fs';
import { pic } from './pic.mjs';

const TRAILER = 'RoCz2OoJQ7A';
const TRAILER_DAY = '2026-12-30';

const SITE = 'https://grittech.io', URL_ = `${SITE}/dead-ceylon/press/`, M = '/media/games/dead-ceylon/press';
const TITLE = 'Dead Ceylon Press Kit: Trailer, Pictures and Facts | GRIT';
const DESC = 'Press kit for Dead Ceylon, a zombie story game set in five real Sri Lankan cities. Trailer, full-size pictures, facts, texts to copy and a contact.';
const MAIL = 'hello@grittech.io';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const FACTS = [
  ['Game', 'Dead Ceylon'],
  ['Type', 'First-person zombie story game'],
  ['Set in', 'Colombo, Galle, Kandy, Anuradhapura and Jaffna'],
  ['Release', 'Planned for 4 February 2027'],
  ['Planned for', 'iPhone, Android, Mac and Windows PC'],
  ['Length', 'About 4 to 5 hours, our estimate'],
  ['Age', 'For adults, 18+. Blood, violence, flashing lights'],
  ['Made by', 'One independent creator at GRIT Technologies'],
  ['Made with', 'Unity and Blender. The trailer song and some voices and artwork were made with AI tools'],
];

const TEXTS = [
  ['One sentence', 'Dead Ceylon is the first zombie story game set in five real Sri Lankan cities.'],
  ['Short', 'Five cities. Four soldiers. One island to bring back. Dead Ceylon is a first-person zombie story game set in the real streets of Colombo, Galle, Kandy, Anuradhapura and Jaffna. It is planned for 4 February 2027.'],
  ['Longer', 'The power is out and the streets are not empty. In Dead Ceylon, four soldiers fight their way through Sri Lanka to find out who did this, and to bring the island back. The streets follow real maps, from Pettah bus stand and Fort railway station to Galle Fort and the lake in Kandy. Players go on foot, by motorbike, by bus and by jet ski, rescue survivors and face the infected in the rain and the dark. The game is made by one independent creator and is planned for 4 February 2027.'],
];

const SHOTS = [
  ['street-of-fire', 'A burning street in Pettah'], ['pettah-bus-stand', 'Pettah bus stand'], ['fort-railway-station', 'Fort railway station'],
  ['khan-clock-tower', 'The clock tower, Colombo'], ['majestic-plaza', 'Majestic Plaza, Colombo'], ['the-infected', 'One of the infected'],
  ['stf-truck', 'Soldiers leave the truck'], ['air-force-helicopter', 'The helicopter comes in'], ['four-soldiers', 'The four soldiers'],
  ['boat-explosion', 'By jet ski off Galle'], ['jaffna-searchlight', 'A searchlight over Jaffna Fort'], ['raise-the-flag', 'The flag at sunrise'],
];

const mark = '<span class="mark"><i>Dead</i> <b>Ceylon</b></span>';
const day = new Date(`${TRAILER_DAY}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const trailer = TRAILER
  ? `<div class="film"><iframe src="https://www.youtube-nocookie.com/embed/${TRAILER}" title="Dead Ceylon, the trailer" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
      <p><b>Premiere on YouTube: ${day}, 8:30 AM in Dubai, 10 AM in Sri Lanka, 11:30 PM on 29 December in New York.</b> Before that, the player shows the countdown.</p>
      <p>Embed it from <a href="https://www.youtube.com/watch?v=${TRAILER}" rel="noopener">YouTube</a>, or ask us for the video file to publish it on your own channel.</p>`
  : `<div class="film film--soon">${pic(`${M}/khan-clock-tower.webp`, 'A soldier in front of the clock tower in Colombo, facing a crowd of infected', { w: 1600, h: 900, sizes: '(min-width: 900px) 66vw, 100vw' })}<p><b>The trailer comes out on ${day}.</b></p></div>
      <p>It will play here on that day. To publish it on your own channel, ask us for the video file.</p>`;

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
  <meta property="og:title" content="Dead Ceylon: press kit" />
  <meta property="og:description" content="${esc(DESC)}" />
  <meta property="og:url" content="${URL_}" />
  <meta property="og:image" content="${SITE}${M}/og.jpg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Four soldiers stand in front of a bright light in the fog" />
  <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  <link rel="stylesheet" href="/src/dead-ceylon.css" />
  <link rel="stylesheet" href="/src/dead-ceylon-press.css" />
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': URL_, url: URL_, name: 'Dead Ceylon press kit', description: DESC, about: { '@id': `${SITE}/dead-ceylon/#game` }, primaryImageOfPage: `${SITE}${M}/four-soldiers.jpg` },
    { '@type': 'BreadcrumbList', itemListElement: [['GRIT', '/'], ['Dead Ceylon', '/dead-ceylon/'], ['Press kit', '/dead-ceylon/press/']].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) },
    ...(TRAILER ? [{ '@type': 'VideoObject', name: 'Dead Ceylon, the trailer', description: TEXTS[1][1], uploadDate: `${TRAILER_DAY}T08:30:00+04:00`, thumbnailUrl: `${SITE}${M}/og.jpg`, embedUrl: `https://www.youtube-nocookie.com/embed/${TRAILER}` }] : []),
  ] })}</script>
</head>
<body>
  <header class="top">
    ${pic(`${M}/four-soldiers.webp`, 'Four soldiers stand in front of a bright light in the fog', { w: 1600, h: 900, sizes: '100vw', eager: true, cls: 'top__bg' })}
    <nav class="crumbs" aria-label="Breadcrumb"><a href="/">GRIT</a><a href="/dead-ceylon/">Dead Ceylon</a><span>Press kit</span></nav>
    <div class="top__copy">
      <h1>${mark} <span class="hero__want">Press kit</span></h1>
      <p>The first zombie story game set in five real Sri Lankan cities. Planned for 4 February 2027.</p>
      <div class="top__go"><a class="go" href="${M}/dead-ceylon-press-pictures.zip" download>Download all pictures</a><a class="plain" href="mailto:${MAIL}?subject=Dead%20Ceylon%20press">Write to us</a></div>
    </div>
  </header>

  <main>
    <section class="kit kit--film" aria-labelledby="film-h">
      <h2 id="film-h">Trailer</h2>
      <div>${trailer}</div>
    </section>

    <section class="kit" aria-labelledby="facts-h">
      <h2 id="facts-h">Facts</h2>
      <dl class="facts">${FACTS.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    </section>

    <section class="kit" aria-labelledby="texts-h">
      <h2 id="texts-h">Texts to copy</h2>
      <div class="texts">${TEXTS.map(([n, t]) => `<div class="text"><h3>${n}</h3><p>${esc(t)}</p><button type="button" class="plain" data-copy>Copy</button></div>`).join('')}</div>
    </section>

    <section class="pics" aria-labelledby="shots-h">
      <h2 id="shots-h">Pictures</h2>
      <p>Click a picture for the full size, 1920 by 1080. All are from a version in development.</p>
      <div class="press__grid">
        ${SHOTS.map(([f, n]) => `<figure><a href="${M}/${f}.jpg" download="dead-ceylon-${f}.jpg">${pic(`${M}/${f}.webp`, `${n} in Dead Ceylon`, { w: 1600, h: 900, sizes: '(min-width: 900px) 33vw, 100vw' })}</a><figcaption>${n}</figcaption></figure>`).join('\n        ')}
      </div>
    </section>

    <section class="kit kit--use" aria-labelledby="use-h">
      <a href="${M}/icon.png" download="dead-ceylon-icon.png">${pic(`${M}/icon.webp`, 'The icon of Dead Ceylon: a soldier in front of the clock tower, with the title', { w: 800, h: 800, sizes: '(min-width: 900px) 33vw, 60vw' })}</a>
      <div>
        <h2 id="use-h">Use them freely</h2>
        <p>You may use the pictures, the icon and the trailer in articles, videos and posts about Dead Ceylon. Please name the game and link to <a href="/dead-ceylon/">grittech.io/dead-ceylon</a>. No need to ask first.</p>
        <p>For an interview, a question or an early copy, write to <a href="mailto:${MAIL}">${MAIL}</a>.</p>
      </div>
    </section>
  </main>

  <footer>
    <p>${mark}</p>
    <p>Made by <a href="/">GRIT Technologies</a>. Write to us: <a href="mailto:${MAIL}">${MAIL}</a></p>
    <p class="quiet">Dead Ceylon is a work of fiction. Real places are used only as locations; no person, business or force shown is connected to the game or endorses it. For removal requests write to ${MAIL}. Map data © OpenStreetMap contributors, Overture Maps Foundation.</p>
  </footer>
  <script type="module" src="/src/track.js"></script>
  <script type="module" src="/src/dead-ceylon-press.js"></script>
</body>
</html>
`;

export function buildDeadCeylonPress() {
  mkdirSync('dead-ceylon/press', { recursive: true });
  writeFileSync('dead-ceylon/press/index.html', page());
}
