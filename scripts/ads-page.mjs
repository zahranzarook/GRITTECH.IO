// AI Ads & Content service page (/services/ads-video/).
// Content lives here; behaviour (before/after sliders, shoot tabs, video players, prefill, form) in src/ads-service.js,
// styles under .ad- in src/main.css (it also reuses the .ws- layout of the websites page).
//
// The real work is picked up from public/media/services/ads/ at build time, so adding work needs no code:
//   shoots/<nn-key>/before.webp (+ before-800.webp)   the plain phone photo the client sent
//   shoots/<nn-key>/1…5.webp    (+ 1-800.webp …)      the AI shoot we made from it (titles in SHOOT_COPY)
//   video-ads/<name>.mp4 (+ <name>.webp|jpg poster)    AI video ads, 15–60 s
//   motion/<name>.mp4    (+ <name>.webp|jpg poster)    motion graphics, 1–2 min
// <name> becomes the label ("gold-necklace-set" → "Gold Necklace Set"). Order with a number prefix: "01-jewellery".
// Until a video folder has files, the section shows labelled empty frames (fine for a preview, not for going live).
import { existsSync, readdirSync } from 'node:fs';
import { SERVICE_FAQS } from '../src/service-faqs.js';

const DIR = 'public/media/services/ads';
const URL = '/media/services/ads';
const IMG = /\.(webp|jpe?g|png|avif)$/i;

export const ADS_TITLE = 'AI Product Photography, Video Ads & Motion Graphics from $29 | GRIT';
export const ADS_DESC = 'Turn one product photo into a luxury AI photo shoot, get AI video ads and motion graphics for your brand from $29, or a monthly content engine for $199. GRIT Technologies, UAE.';

// The offers (the "plan" of this page). Prices in USD.
export const OFFERS = [
  { key: 'shoot', n: '01', name: 'AI Product Shoot', price: 29, unit: 'per 5 images', icon: 'i-shape', href: '#shoots',
    line: 'One simple product photo in. A luxury, photorealistic photo shoot out.',
    inc: ['5 photorealistic images', 'Models, lifestyle or studio scenes', 'Your product kept true to the original', 'High-resolution files', 'Sizes for web, feed and stories', 'Commercial use'],
    send: 'One clear photo of your product.', more: 'Need more? Every extra set of 5 images is $29.' },
  { key: 'video', n: '02', name: 'AI Video Ad', price: 29, unit: 'per video', len: '15–60 seconds', icon: 'i-play', href: '#video-ads',
    line: 'A finished video ad built around your product, without a film crew.',
    inc: ['Script written for you', 'AI scenes built around your product', 'Voice-over', 'Music and sound', 'Captions', 'Ready for Reels, TikTok, Stories and YouTube'],
    send: 'Your product photos, logo and the offer.', more: 'Several ads? Each one is $29.' },
  { key: 'motion', n: '03', name: 'Motion Graphics', price: 29, unit: 'per video', len: '1–2 minutes', icon: 'i-film', href: '#motion',
    line: 'Animated videos that explain your brand, product, launch or offer.',
    inc: ['Script and storyboard', 'Animated text, icons and shapes', 'Your app or software screens, animated', 'Your colours, fonts and logo', 'Voice-over or music', 'Captions'],
    send: 'Your logo, brand colours and what to say.', more: 'A series? Each video is $29.' },
  { key: 'engine', n: '04', name: 'Monthly Content Engine', price: 199, unit: 'per month', icon: 'i-auto', href: '#engine', pick: true,
    line: 'A full content engine: strategy, pillars and a steady mix of images and videos, every month.',
    inc: ['Content strategy', 'Content pillars for your brand', 'Monthly content calendar', 'AI product shoots', 'AI video ads', 'Motion graphics', 'Captions for every post', 'Monthly review and next steps'],
    send: 'A short call about your brand and goals.', more: 'The monthly mix is agreed with you upfront.' },
];

const SHOOT_FOR = ['Jewellery', 'Perfume & fragrance', 'Watches', 'Skincare & beauty', 'Fashion & bags', 'Shoes', 'Food & drink', 'Home & decor', 'Tech & gadgets'];

// Words for the shoots in public/media/services/ads/shoots/<nn-key>/, by key (folder name without the number).
// A shoot without an entry here still shows, with plain labels.
const SHOOT_COPY = {
  jewellery: { name: 'Jewellery', before: 'What the brand sent: a phone photo on the kitchen table.', shots: [
    ['Campaign portrait', 'Black silk, a dark studio and the emerald catching the light.'],
    ['Macro detail', 'Every facet and every diamond, razor sharp.'],
    ['Marble & water', 'Black marble, still water and a perfect reflection.'],
    ['Golden hour, Dubai', 'A penthouse terrace above the city at sunset.'],
    ['Beauty profile', 'Soft skin, warm light and a single sparkle.'],
  ] },
  perfume: { name: 'Perfume', before: 'What the brand sent: a photo on the office desk.', shots: [
    ['Stone plinth', 'Rim light, smoke and the amber glowing through the glass.'],
    ['The splash', 'Golden perfume frozen in mid-air.'],
    ['Campaign model', 'A direct gaze, the bottle held at the neck.'],
    ['Desert golden hour', 'Dunes outside Dubai, the sun shining through the bottle.'],
    ['Oud & amber', 'The notes of the scent, styled around the bottle.'],
  ] },
};

// What a traditional shoot needs (crossed out as the visitor scrolls).
const OLD_WAY = [
  ['i-user', 'A photographer'],
  ['i-globe', 'A studio or a location'],
  ['i-user', 'Models and agency fees'],
  ['i-shape', 'A stylist and a make-up artist'],
  ['i-tools', 'Lighting and equipment'],
  ['i-theme', 'Retouching every image'],
  ['i-file', 'Weeks of planning and shipping samples'],
];

const FEED_PAINS = {
  today: [['Every post looks the same', 'One plain photo, posted again and again.'], ['It looks cheaper than it is', 'A kitchen table says "small shop", whatever the price.'], ['People scroll past', 'Nothing makes them stop for a second look.']],
  grit: [['A new scene for every post', 'Models, studios and locations from one photo.'], ['It looks like a luxury brand', 'The photos finally match the product.'], ['People stop scrolling', 'Every post earns a second look.']],
};

const MOTION_USES = [
  ['i-studio', 'Brand story', 'Who you are and why it matters, in two minutes.'],
  ['i-web', 'SaaS & software', 'Your product\'s screens, animated to show how it works.'],
  ['i-down', 'Product launch', 'Build excitement before and on launch day.'],
  ['i-bag', 'Offers & promotions', 'Sales, bundles and seasonal offers that stop the scroll.'],
  ['i-app', 'App walkthrough', 'Show new users what to tap and why.'],
  ['i-learn', 'Explainers', 'Turn a complicated service into something simple.'],
];

const PILLARS = ['Product', 'Education', 'Behind the scenes', 'Social proof', 'Offers'];
const ENGINE = [
  ['Strategy', 'Who you sell to, what they care about and where they spend time.'],
  ['Pillars', 'Three to five themes your content keeps coming back to.'],
  ['Calendar', 'A month of posts planned, dated and approved by you.'],
  ['Create', 'Product shoots, video ads and motion graphics made for the plan.'],
  ['Deliver', 'Everything ready to post, with captions, in one shared folder.'],
  ['Review', 'We look at what worked and plan next month around it.'],
];

// AED amounts use the fixed USD peg (1 USD = 3.6725 AED), rounded.
export const GUIDE = [
  ['shoots', 'AI product photography', 'How one photo becomes a full shoot, and what you need to send.', [
    ['What is an AI product shoot?', 'You send one simple photo of your product, even one taken on a phone. We use AI to place it in new, photorealistic scenes: on a model, in a styled studio, outdoors or in a lifestyle setting. Our team art-directs and checks every image, so it looks like a professional photo shoot without booking a studio, photographer or model.'],
    ['Will my product look the same in the AI photos?', 'That is the point of the shoot. We keep the shape, colour, logo, label and details of your product true to the original, and check every image before it reaches you. Fine details such as stones, metal finish and engraved text are checked closely on jewellery and watches.'],
    ['What photo do I need to send?', 'One clear, well-lit photo of the product on its own, with nothing covering it. A plain background helps but is not required. If the product has a front and a back that matter, send both.'],
    ['Can you show my jewellery or clothing on a model?', 'Yes. Jewellery, watches, bags, clothing and beauty products can be shown worn or held by a photorealistic AI model, in the setting and style that suits your brand.'],
    ['How much does AI product photography cost?', 'An AI product shoot is $29 (about AED 107) for 5 images of one product. Each extra set of 5 images is another $29.'],
    ['Can I use the images in ads, on my website and on marketplaces?', 'Yes. The images are yours to use in ads, on social media, on your website and in online stores. Some marketplaces have their own rules for main product images, so check those before uploading.'],
  ]],
  ['video', 'AI video ads', 'Short ads for social media, made without filming.', [
    ['What is an AI video ad?', 'A short video advert where the scenes, presenter or setting are made with AI around your real product. We write the script, build the scenes, add voice-over, music and captions, and edit it into a finished ad.'],
    ['How long is each AI video ad?', 'Each ad runs 15 to 60 seconds: short reels for Stories and TikTok, or up to a minute when there is more to show about the product, the problem it solves and the offer.'],
    ['Do I need to film anything?', 'No. Send your product photos, logo and the message or offer you want to push. If you already have footage, we can use it too.'],
    ['How much does an AI video ad cost?', 'An AI video ad is $29 (about AED 107) per video, 15 to 60 seconds long.'],
    ['Which platforms are the ads made for?', 'Instagram Reels and Stories, TikTok, YouTube, Facebook and Snapchat. Tell us where the ad will run and we make it in the right shape for it.'],
  ]],
  ['motion', 'Motion graphics', 'Animated videos for brands, software and launches.', [
    ['What are motion graphics?', 'Animated text, shapes, icons and screens that move to tell a story. They are ideal for explaining a service, showing how software works, or announcing a launch or offer in a clean, branded way.'],
    ['Should I choose motion graphics or an AI video ad?', 'Choose an AI video ad to show a physical product in real-looking scenes. Choose motion graphics to explain an idea, a service, an app or software, or to announce something in your brand style.'],
    ['Can you animate my app or SaaS screens?', 'Yes. Send screenshots or give us access to a demo, and we animate the screens to show the steps and features that matter most.'],
    ['How long is a motion graphics video, and what does it cost?', 'Each video runs 1 to 2 minutes and costs $29 (about AED 107).'],
  ]],
  ['engine', 'Monthly content engine', 'Strategy and content, every month.', [
    ['What is the Monthly Content Engine?', 'A monthly retainer where we plan and make your content for you. It starts with a content strategy and content pillars, then each month we plan a calendar and make a mix of AI product photos, video ads and motion graphics to fill it.'],
    ['What are content pillars?', 'Three to five themes your brand keeps posting about, such as your products, tips that educate your customers, behind-the-scenes moments, reviews and offers. Pillars keep your feed varied and on-message, and make planning each month quicker.'],
    ['How much content do I get each month?', 'The mix of images and videos is agreed with you upfront, based on your strategy and where you post. It follows a fair monthly allowance, not an unlimited one.'],
    ['How much does the Monthly Content Engine cost?', '$199 (about AED 731) per month.'],
    ['Is ad spend included?', 'No. Any money you spend promoting posts or running paid ads on Meta, TikTok, Google or other platforms is paid by you, directly to that platform.'],
  ]],
  ['grit', 'Working with GRIT', 'Approvals, formats, ownership and changes.', SERVICE_FAQS['ads-video']],
];

// ---- Media discovery -------------------------------------------------------
const label = s => s.replace(/\.[a-z0-9]+$/i, '').replace(/^\d+[-_ ]*/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const list = dir => (existsSync(dir) ? readdirSync(dir).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) : []);
const SMALL = /-800\.[a-z]+$/i;  // small copies made next to each image (used in srcset, never listed on their own)

function shoots() {
  return list(`${DIR}/shoots`).filter(d => !d.startsWith('.')).map(d => {
    const files = list(`${DIR}/shoots/${d}`).filter(f => IMG.test(f));
    const full = files.filter(f => !SMALL.test(f));
    const src = f => {
      const small = f.replace(/\.([a-z]+)$/i, '-800.$1');
      return { src: `${URL}/shoots/${d}/${f}`, small: files.includes(small) ? `${URL}/shoots/${d}/${small}` : '' };
    };
    const before = full.find(f => /^before\./i.test(f));
    const key = d.replace(/^\d+[-_ ]*/, '');
    const copy = SHOOT_COPY[key] || {};
    return { key, name: copy.name || label(d), beforeLine: copy.before || 'The original product photo.',
      before: before && src(before), after: full.filter(f => f !== before).map((f, i) => ({ ...src(f), title: copy.shots?.[i]?.[0] || `Shot ${i + 1}`, line: copy.shots?.[i]?.[1] || '' })) };
  }).filter(s => s.before && s.after.length);
}

// Captions for videos, by file name without the number and extension. Others use their file name.
const VIDEO_TITLES = {
  'saas-launch': 'SaaS launch · GRIT AI Office',
  'product-shoot-explainer': 'Explainer · How an AI product shoot works',
  'schengen-visa': 'Schengen visa · GRIT Visa',
  'japan-visa-anime': 'Japan visa, anime style · GRIT Visa',
  'japan-with-friends': 'Japan with friends · GRIT Visa',
  'japan-cinematic': 'Cinematic Japan · travel reel',
};

function videos(folder) {
  const files = list(`${DIR}/${folder}`);
  return files.filter(f => /\.(mp4|webm)$/i.test(f)).map(f => {
    const base = f.replace(/\.[a-z0-9]+$/i, '');
    const poster = files.find(p => p.startsWith(base + '.') && IMG.test(p));
    return { name: VIDEO_TITLES[base.replace(/^\d+[-_ ]*/, '')] || label(f), src: `${URL}/${folder}/${f}`, poster: poster ? `${URL}/${folder}/${poster}` : '' };
  });
}

export function adsMediaStatus() {
  return { shoots: shoots().length, videoAds: videos('video-ads').length, motion: videos('motion').length };
}

const usd = n => '$' + n.toLocaleString('en-US');

export function adsBody({ esc, ico, crumb }) {
  const tick = ico('i-check', 'ico');
  const S = shoots(), ADS = videos('video-ads'), MOTION = videos('motion');
  const offer = k => OFFERS.find(o => o.key === k);
  const J = S[0], P = S[1] || S[0];

  const empty = (text, cls = '') => `<div class="ad-empty ${cls}"><span>${esc(text)}</span></div>`;
  const img = (m, alt, sizes, cls = '', eager = false) => m
    ? `<img src="${m.src}"${m.small ? ` srcset="${m.small} 800w, ${m.src} 1376w" sizes="${sizes}"` : ''} width="1376" height="768" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" class="${cls}" />`
    : '';

  // Before/after: the AI shot sits on top and is revealed by the slider.
  const compare = (s, i = 0, eager = false) => s ? `<div class="ad-ba" data-ba style="--pos:50%">
        ${img(s.before, `${s.name}: the original phone photo`, '(min-width: 1024px) 55vw, 100vw', 'ad-ba__img', eager)}
        <div class="ad-ba__after">${img(s.after[i], `${s.name}: ${s.after[i].title}, an AI photo shoot by GRIT`, '(min-width: 1024px) 55vw, 100vw', 'ad-ba__img', eager)}</div>
        <span class="ad-ba__tag ad-ba__tag--l">Before · phone photo</span><span class="ad-ba__tag ad-ba__tag--r">After · AI shoot</span>
        <span class="ad-ba__line" aria-hidden="true"><i></i></span>
        <span class="ad-ba__hint" aria-hidden="true">Drag</span>
        <input type="range" min="0" max="100" value="50" class="ad-ba__range" aria-label="Compare the phone photo of the ${esc(s.name.toLowerCase())} with the AI shoot" data-ba-range />
      </div>` : empty('Before / after');

  const player = (v, cls) => `<figure class="ad-vid ${cls}" data-rv>
      <div class="ad-vid__frame"><video src="${v.src}"${v.poster ? ` poster="${v.poster}"` : ''} preload="${v.poster ? 'none' : 'metadata'}" playsinline controls controlslist="nodownload" aria-label="${esc(v.name)}"></video></div>
      <figcaption>${esc(v.name)}</figcaption></figure>`;
  const slots = (n, cls, text) => Array.from({ length: n }, (_, i) => `<figure class="ad-vid ${cls}" data-rv style="--rd:${i * 70}ms"><div class="ad-vid__frame">${empty(text)}</div><figcaption>Coming soon</figcaption></figure>`).join('');

  const priceCard = o => `
        <aside class="ad-price${o.pick ? ' ad-price--pick' : ''}" id="offer-${o.key}" data-rv>
          <div class="ad-price__head">
            <div><span class="ws-pkg__n">${o.n} // ${esc(o.name)}</span>
            <p class="ad-price__amt"><b>${usd(o.price)}</b><span>${esc(o.unit)}${o.len ? ` · ${esc(o.len)}` : ''}</span></p></div>
            ${ico(o.icon, 'ico ad-price__ico')}
          </div>
          <ul class="ad-price__inc">${o.inc.map(x => `<li>${tick}<span>${esc(x)}</span></li>`).join('')}</ul>
          <dl class="ad-price__meta"><div><dt>You send</dt><dd>${esc(o.send)}</dd></div><div><dt>More</dt><dd>${esc(o.more)}</dd></div></dl>
          <a href="#order" class="mt-btn mt-btn--primary ad-price__cta" data-add="${o.key}">${o.key === 'engine' ? 'Choose the Engine' : 'Add to my order'} →</a>
        </aside>`;

  // Phone feed: 9 tiles, each with the plain photo and a shoot stacked; the toggle swaps them.
  const feedBefore = [J, P, J, P, J, P, J, P, J].map(s => s?.before);
  const feedAfter = [J?.after[0], P?.after[0], J?.after[2], P?.after[1], J?.after[3], P?.after[3], J?.after[1], P?.after[4], J?.after[4]];
  const pos = ['50% 50%', '50% 40%', '40% 60%', '60% 50%', '45% 45%', '55% 60%', '35% 50%', '50% 70%', '65% 40%'];

  return `${crumb('Services', '/services/', 'AI Ads & Content')}

    <!-- HERO: the problem and the proof in one look -->
    <section class="ad-hero" aria-labelledby="ad-title">
      <div class="ad-hero__copy">
        <span class="ws-eyebrow">GRIT Creative <i>/</i> AI product shoots &amp; ads</span>
        <h1 id="ad-title" class="ws-display">Your product is beautiful. <span>Your photos aren't selling it.</span></h1>
        <p class="ws-hero__lead">Send us one phone photo. We turn it into a luxury, photorealistic campaign: models, studios and locations, without booking any of them. <b class="text-softWhite">5 images for $29.</b></p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="#transform" class="mt-btn mt-btn--primary">Watch it transform ↓</a>
          <a href="#order" class="mt-btn">Build my order</a>
        </div>
        <ul class="ws-hero__facts">
          <li><b>$29</b><span>5 product photos</span></li>
          <li><b>$29</b><span>per video ad</span></li>
          <li><b>$199</b><span>content engine / month</span></li>
        </ul>
      </div>
      <figure class="ad-hero__shot">${compare(J, 0, true)}
        <figcaption>${J ? 'Drag the line. Left: the photo the brand sent. Right: what we made from it.' : ''}</figcaption></figure>
    </section>

    <!-- 01 THE PROBLEM: a feed you can switch -->
    <section id="problem" class="ws-sec ad-problem" aria-labelledby="ad-prob-h">
      <div class="ad-problem__copy" data-ad-feed-copy>
        <span class="ws-kicker">01 // The problem</span>
        <h2 id="ad-prob-h" class="ws-h2">Customers judge your product by its photo.</h2>
        <p class="ws-sec__sub">Online, nobody can touch it, smell it or try it on. The photo is the product. Switch the feed and see the difference.</p>
        <div class="mt-seg ad-feed__switch" role="group" aria-label="Show the feed">
          <button type="button" aria-pressed="true" data-feed="today">Your feed today</button>
          <button type="button" aria-pressed="false" data-feed="grit">With GRIT</button>
        </div>
        ${Object.entries(FEED_PAINS).map(([k, rows]) => `<ul class="ad-pains ad-pains--${k}" data-feed-pains="${k}"${k === 'grit' ? ' hidden' : ''}>
          ${rows.map(([t, d], i) => `<li style="--i:${i}"><i aria-hidden="true">${k === 'grit' ? '✓' : '×'}</i><div><b>${t}</b><span>${d}</span></div></li>`).join('')}
        </ul>`).join('')}
      </div>
      <div class="ad-phone" data-ad-feed data-state="today" aria-label="Example social media feed">
        <div class="ad-phone__screen">
          <div class="ad-phone__bar"><span class="ad-phone__avatar"></span><span><b>yourbrand</b><small data-feed-sub>12 posts</small></span><span class="ad-phone__btn">Follow</span></div>
          <ul class="ad-phone__grid">
            ${feedBefore.map((b, i) => `<li style="--i:${i}">${b ? `<img src="${b.small || b.src}" alt="" loading="lazy" decoding="async" style="object-position:${pos[i]}" class="ad-phone__b" />` : ''}${feedAfter[i] ? `<img src="${feedAfter[i].small || feedAfter[i].src}" alt="" loading="lazy" decoding="async" class="ad-phone__a" />` : ''}</li>`).join('')}
          </ul>
        </div>
      </div>
    </section>

    <!-- 02 THE OLD WAY: crossed out as you scroll -->
    <section id="old-way" class="ad-old" aria-labelledby="ad-old-h" data-ad-pin="old">
      <div class="ad-old__stick">
        <div class="ad-old__inner">
          <span class="ws-kicker">02 // The old way</span>
          <h2 id="ad-old-h" class="ws-h2">A real photo shoot needs all of this.</h2>
          <ul class="ad-old__list">
            ${OLD_WAY.map(([ic, t], i) => `<li data-old="${i}">${ico(ic, 'ico')}<span>${t}</span></li>`).join('')}
          </ul>
          <div class="ad-old__reveal" data-old-reveal>
            <p class="ad-old__or">Or…</p>
            <p class="ad-old__big">One phone photo. <b>$29.</b></p>
            <a href="#transform" class="mt-btn mt-btn--primary">See what $29 gets you ↓</a>
          </div>
        </div>
      </div>
    </section>

    <!-- 03 THE TRANSFORMATION: one photo becomes five, as you scroll -->
    <section id="transform" class="ad-story" aria-labelledby="ad-story-h" data-ad-pin="story" style="--steps:${(J?.after.length || 5) + 1}">
      <div class="ad-story__stick">
        <div class="ad-story__head">
          <div><span class="ws-kicker">03 // The transformation</span>
          <h2 id="ad-story-h" class="ws-h2">One photo in. Five campaign shots out.</h2></div>
          ${S.length > 1 ? `<div class="mt-seg" role="group" aria-label="Choose a product">${S.map((s, i) => `<button type="button" aria-pressed="${i ? 'false' : 'true'}" data-story-set="${s.key}">${esc(s.name)}</button>`).join('')}</div>` : ''}
        </div>
        <div class="ad-story__body">
          <div class="ad-story__stage">
            ${S.map((s, si) => `<div class="ad-story__set" data-story="${s.key}"${si ? ' hidden' : ''}>
              <figure class="ad-story__frame is-on" data-frame="0">${img(s.before, `${s.name}: the original phone photo`, '(min-width: 1024px) 62vw, 100vw')}</figure>
              ${s.after.map((a, i) => `<figure class="ad-story__frame" data-frame="${i + 1}">${img(a, `${s.name}: ${a.title}`, '(min-width: 1024px) 62vw, 100vw')}</figure>`).join('')}
            </div>`).join('')}
            <span class="ad-story__badge" data-story-badge>Before</span>
            <div class="ad-story__bar"><i data-story-fill></i></div>
          </div>
          <div class="ad-story__side">
            ${S.map((s, si) => `<ol class="ad-story__steps" data-story-steps="${s.key}"${si ? ' hidden' : ''}>
              <li class="is-on" data-step="0"><span>00</span><div><b>The phone photo</b><small>${esc(s.beforeLine)}</small></div></li>
              ${s.after.map((a, i) => `<li data-step="${i + 1}"><span>${String(i + 1).padStart(2, '0')}</span><div><b>${esc(a.title)}</b><small>${esc(a.line)}</small></div></li>`).join('')}
            </ol>`).join('')}
            <div class="ad-story__end" data-story-end>
              <p><b>All five: $29.</b> No studio, no model, no photographer.</p>
              <a href="#order" class="mt-btn mt-btn--primary mt-btn--sm" data-add="shoot">Add a shoot to my order →</a>
            </div>
          </div>
        </div>
        <p class="ad-story__scroll" aria-hidden="true">Keep scrolling ↓</p>
      </div>
    </section>

    <!-- SHOOT OFFER -->
    <section id="shoots" class="ws-sec" aria-labelledby="ad-shoot-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">04 // AI product shoots</span>
        <h2 id="ad-shoot-h" class="ws-h2">Try it on a perfume bottle.</h2></div>
        <p class="ws-sec__sub">Same idea, a different product: a photo taken on an office desk, turned into a studio campaign. Your product is kept true to the original, down to the label.</p>
      </header>
      <div class="ad-split ad-split--top">
        <div class="ad-split__copy">
          ${compare(P, 0)}
          <ul class="ws-chips" aria-label="Works for">${SHOOT_FOR.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
        ${priceCard(offer('shoot'))}
      </div>
    </section>

    <!-- VIDEO ADS -->
    <section id="video-ads" class="ws-sec" aria-labelledby="ad-video-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">05 // AI video ads</span>
        <h2 id="ad-video-h" class="ws-h2">Photos stop the scroll. Video closes the sale.</h2></div>
        <p class="ws-sec__sub">15 to 60 second ads with a script, AI scenes built around your product, voice-over, music and captions. No film crew, no studio. Press play.</p>
      </header>
      <div class="ad-vids ad-vids--tall">${ADS.length ? ADS.map(v => player(v, 'ad-vid--tall')).join('') : slots(4, 'ad-vid--tall', 'AI video ad')}</div>
      <div class="ad-split ad-split--rev">
        <div class="ad-split__copy" data-rv>
          <h3 class="ad-h3">Built for the platforms your customers scroll.</h3>
          <ul class="ad-feats">
            ${[['i-prompt', 'Hook in the first seconds', 'Every script opens with a reason to keep watching.'], ['i-voice', 'Voice-over and captions', 'Clear with the sound on or off.'], ['i-phone', 'Made for phones', 'Vertical for Reels, TikTok and Stories, wide for YouTube.'], ['i-bag', 'Your real product', 'Built from your photos, so what they see is what they get.']].map(([ic, t, d]) => `<li>${ico(ic, 'ico')}<div><b>${t}</b><span>${d}</span></div></li>`).join('')}
          </ul>
        </div>
        ${priceCard(offer('video'))}
      </div>
    </section>

    <!-- MOTION GRAPHICS -->
    <section id="motion" class="ws-sec" aria-labelledby="ad-motion-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">06 // Motion graphics</span>
        <h2 id="ad-motion-h" class="ws-h2">Hard to explain? Animate it.</h2></div>
        <p class="ws-sec__sub">Clean, animated videos of 1 to 2 minutes for your brand, your software, your launch or your offer. Pick what you need to explain.</p>
      </header>
      <div class="ad-uses" role="group" aria-label="What the video is for">
        ${MOTION_USES.map(([ic, t, d], i) => `<button type="button" class="ad-use" aria-pressed="${i ? 'false' : 'true'}" data-use="${i}">${ico(ic, 'ico')}<b>${t}</b><span>${esc(d)}</span></button>`).join('')}
      </div>
      <div class="ad-vids ad-vids--wide">${MOTION.length ? MOTION.map(v => player(v, 'ad-vid--wide')).join('') : slots(2, 'ad-vid--wide', 'Motion graphics video')}</div>
      <div class="ad-split">
        <div class="ad-split__copy" data-rv>
          <h3 class="ad-h3">Animated in your brand, not a template.</h3>
          <p class="ws-sec__sub">We start from your logo, colours and fonts, write the script with you and storyboard it before animating. SaaS and app teams can send screenshots or a demo account, and we turn the screens into a walkthrough.</p>
        </div>
        ${priceCard(offer('motion'))}
      </div>
    </section>

    <!-- CONTENT ENGINE -->
    <section id="engine" class="ws-sec ad-engine" aria-labelledby="ad-engine-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">07 // Monthly content engine</span>
        <h2 id="ad-engine-h" class="ws-h2">Posting every week? Stop doing it piece by piece.</h2></div>
        <p class="ws-sec__sub">A monthly retainer that plans and makes your content: a strategy, content pillars and a calendar, filled with a mix of product shoots, video ads and motion graphics. One price, every month.</p>
      </header>
      <div class="ad-split ad-split--top">
        <div class="ad-split__copy">
          <ol class="ad-cycle" data-ad-cycle>
            ${ENGINE.map(([t, d], i) => `<li style="--i:${i}"><span class="ad-cycle__n">${String(i + 1).padStart(2, '0')}</span><div><b>${t}</b><span>${d}</span></div></li>`).join('')}
          </ol>
          <div class="ad-pillars" data-rv>
            <span class="mt-label block mb-3">Example content pillars</span>
            <ul class="ws-chips">${PILLARS.map(p => `<li>${p}</li>`).join('')}</ul>
          </div>
        </div>
        ${priceCard(offer('engine'))}
      </div>
      <div class="ws-terms" data-rv>
        <div>${ico('i-check', 'ico')}<p><b>A mix of images and videos.</b> The monthly mix is planned around your strategy and agreed with you upfront.</p></div>
        <div>${ico('i-lock', 'ico')}<p><b>A fair monthly allowance.</b> Content follows the plan we agree. Nothing is unlimited.</p></div>
        <div>${ico('i-file', 'ico')}<p><b>Ad spend is separate.</b> Money for boosting posts or running paid ads is paid by you, directly to the platform.</p></div>
        <div>${ico('i-auto', 'ico')}<p><b>Monthly.</b> The engine is a subscription billed every month.</p></div>
      </div>
    </section>

    <!-- BUILD YOUR ORDER -->
    <section id="order" class="ws-sec" aria-labelledby="ad-order-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">08 // Build your order</span>
        <h2 id="ad-order-h" class="ws-h2">What do you need this month?</h2></div>
        <p class="ws-sec__sub">Add what you need and see the price as you go. Nothing is charged here: we confirm everything with you before we start.</p>
      </header>
      <div class="ad-order" data-ad-order>
        <div class="ad-order__rows">
          ${OFFERS.filter(o => o.key !== 'engine').map(o => `
          <div class="ad-order__row" data-row="${o.key}" data-price="${o.price}">
            ${ico(o.icon, 'ico')}
            <div class="ad-order__what"><b>${esc(o.name)}</b><span>${usd(o.price)} ${esc(o.unit)}${o.len ? ` · ${esc(o.len)}` : ''}</span></div>
            <div class="ad-step" role="group" aria-label="${esc(o.name)} quantity">
              <button type="button" data-dec aria-label="One less ${esc(o.name)}">−</button>
              <output data-qty aria-live="polite">0</output>
              <button type="button" data-inc aria-label="One more ${esc(o.name)}">+</button>
            </div>
            <span class="ad-order__sub" data-sub>$0</span>
          </div>`).join('')}
          <label class="ad-order__row ad-order__row--engine" data-row="engine" data-price="199">
            ${ico('i-auto', 'ico')}
            <div class="ad-order__what"><b>Monthly Content Engine</b><span>$199 per month · strategy, pillars and a monthly mix of all three</span></div>
            <span class="ad-switch"><input type="checkbox" data-engine /><i aria-hidden="true"></i><span class="sr-only">Add the Monthly Content Engine</span></span>
            <span class="ad-order__sub" data-sub>$0</span>
          </label>
        </div>
        <aside class="ad-order__sum">
          <span class="mt-label">Your order</span>
          <p class="ad-order__total"><b data-total>$0</b><span data-total-note>Add something to start</span></p>
          <ul class="ad-order__lines" data-lines></ul>
          <p class="ad-order__nudge" data-nudge hidden>${ico('i-auto', 'ico')}<span>You're at <b data-nudge-amt></b>. For <b>$199 a month</b> the Content Engine plans and makes a mix of all three for you, with a strategy. <button type="button" data-nudge-go>Switch to the Engine</button></span></p>
          <a href="#enquire" class="mt-btn mt-btn--primary w-full" data-send-order aria-disabled="true">Send this order →</a>
          <p class="ws-note">Pay nothing now. We reply within 24 hours to confirm.</p>
        </aside>
      </div>
    </section>

    <!-- GUIDE + FAQ -->
    <section id="faq" class="ws-sec" aria-labelledby="ad-faq-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">09 // Questions</span>
        <h2 id="ad-faq-h" class="ws-h2">Still wondering? Ask away.</h2></div>
        <p class="ws-sec__sub">How AI product shoots work, what you need to send, what video ads and motion graphics cost, and how the content engine runs.</p>
      </header>
      <div class="ws-guide" data-ws-guide>
        <nav class="ws-guide__nav" aria-label="Question topics">
          <label class="ws-guide__search"><span class="sr-only">Search questions</span>${ico('i-search', 'ico')}<input type="search" placeholder="Search questions" data-guide-q autocomplete="off" /></label>
          ${GUIDE.map(([id, name, , qa], i) => `<a href="#faq-${id}" class="ws-guide__tab${i ? '' : ' is-on'}" data-guide-tab="${id}"><span>${esc(name)}</span><small>${qa.length}</small></a>`).join('')}
        </nav>
        <div class="ws-guide__body">
          ${GUIDE.map(([id, name, intro, qa]) => `
          <div class="ws-guide__group" id="faq-${id}" data-guide-group>
            <h3 class="ws-guide__h">${esc(name)}</h3>
            <p class="ws-guide__intro">${esc(intro)}</p>
            ${qa.map(([q, a]) => `<details class="ws-q" data-q><summary><h4>${esc(q)}</h4></summary><div class="ws-q__a"><p>${esc(a)}</p></div></details>`).join('')}
          </div>`).join('')}
          <p class="ws-guide__none" data-guide-none hidden>No question matches that. Ask us in the form below and we'll answer it.</p>
        </div>
      </div>
    </section>

    <!-- ENQUIRY -->
    <section id="enquire" class="ws-sec ws-enq" aria-labelledby="ad-enq-h">
      <div class="ws-enq__copy" data-rv>
        <span class="ws-kicker">10 // Start</span>
        <h2 id="ad-enq-h" class="ws-display ws-display--md">Got a product? <span>Let's shoot it.</span></h2>
        <p class="ws-sec__sub">Tell us what you sell and send a link to your photos. We'll confirm the details and the price in writing before we start.</p>
        ${J ? `<figure class="ad-enq__shot">${img(J.after[3], `${J.name}: ${J.after[3]?.title || ''}`, '(min-width: 1024px) 40vw, 100vw')}</figure>` : ''}
        <ul class="ws-enq__direct">
          <li><a href="mailto:hello@grittech.io">${ico('i-mail', 'ico')}hello@grittech.io</a></li>
          <li><a href="https://wa.me/971545605512" target="_blank" rel="noopener">${ico('i-phone', 'ico')}WhatsApp +971 54 560 5512</a></li>
        </ul>
      </div>
      <div class="mt-plate ws-form-wrap" data-rv>
        <form id="ad-form" class="ws-form" novalidate>
          <div class="ad-orderbox" data-order-box hidden><span class="mt-label">Your order</span><p data-order-text></p><a href="#order" class="ad-orderbox__edit">Change</a></div>
          <input type="hidden" name="order" data-order-input />
          <div class="ws-form__grid">
            <div><label for="a-name" class="mt-label block mb-2">Name *</label><input id="a-name" name="name" required autocomplete="name" maxlength="120" class="mt-input" placeholder="Your name" /></div>
            <div><label for="a-biz" class="mt-label block mb-2">Brand or business</label><input id="a-biz" name="business" autocomplete="organization" maxlength="120" class="mt-input" placeholder="Your brand" /></div>
            <div><label for="a-email" class="mt-label block mb-2">Email *</label><input id="a-email" name="email" type="email" required autocomplete="email" maxlength="200" class="mt-input" placeholder="you@brand.com" /></div>
            <div><label for="a-phone" class="mt-label block mb-2">Phone / WhatsApp</label><input id="a-phone" name="phone" type="tel" autocomplete="tel" maxlength="40" class="mt-input" placeholder="+971 …" /></div>
            <div data-offer-field><label for="a-offer" class="mt-label block mb-2">What do you need?</label>
              <select id="a-offer" name="offer" class="mt-input">
                <option value="">Not sure yet</option>
                ${OFFERS.map(o => `<option value="${o.key}">${o.name} · ${usd(o.price)} ${o.unit}</option>`).join('')}
              </select></div>
            <div><label for="a-type" class="mt-label block mb-2">What do you sell?</label>
              <select id="a-type" name="type" class="mt-input">
                ${['Choose one', ...SHOOT_FOR, 'Software or app', 'A service', 'Other'].map((t, i) => `<option${i ? '' : ' value=""'}>${t}</option>`).join('')}
              </select></div>
          </div>
          <div><label for="a-link" class="mt-label block mb-2">Link to your product photos</label><input id="a-link" name="link" type="url" maxlength="400" class="mt-input" placeholder="Google Drive, Dropbox, Instagram or your website" /></div>
          <div><label for="a-msg" class="mt-label block mb-2">Tell us more</label><textarea id="a-msg" name="message" rows="3" maxlength="3000" class="mt-input" placeholder="The look you like, where you'll post, the offer to promote, brands you admire."></textarea></div>
          <fieldset class="ws-meet">
            <legend class="mt-label mb-2">How should we get back to you?</legend>
            <div class="ws-meet__opts">
              ${[['email', 'i-mail', 'Email reply'], ['whatsapp', 'i-phone', 'WhatsApp'], ['meeting', 'i-globe', 'Zoom or online meeting']].map(([v, ic, t], i) => `<label class="ws-meet__opt"><input type="radio" name="meet" value="${v}"${i ? '' : ' checked'} />${ico(ic, 'ico')}<span>${t}</span></label>`).join('')}
            </div>
          </fieldset>
          <p class="ws-form__err" data-form-err role="alert" hidden></p>
          <button type="submit" class="w-full mt-btn mt-btn--primary">Send Request →</button>
          <p class="ws-note text-center">We reply within 24 hours. No spam, no obligation.</p>
        </form>
        <div class="ws-done" data-form-done hidden tabindex="-1">
          <span class="mt-key !w-14 text-industrialLime">${tick}</span>
          <h3 class="ws-h2 !text-2xl">Thank you<span data-done-name></span>.</h3>
          <p class="text-softWhite/75">We have your request and will reply within 24 hours.</p>
          <button type="button" class="mt-btn mt-btn--sm" data-form-again>Send another request</button>
        </div>
      </div>
    </section>

    <a href="#order" class="ad-pill" data-ad-pill hidden><span data-pill-label>Build your order</span><b data-pill-total>from $29</b></a>`;
}

// Structured data: the service with its offers, plus the FAQ.
export function adsLd(SITE) {
  const url = `${SITE}/services/ads-video/`;
  return [
    { '@type': 'Service', '@id': `${url}#service`, name: 'AI product photography, video ads and motion graphics', serviceType: 'AI advertising and content production', description: ADS_DESC, url,
      provider: { '@id': `${SITE}/#organization` }, image: `${SITE}/media/work/ad-campaign.webp`,
      areaServed: [{ '@type': 'Country', name: 'United Arab Emirates' }, { '@type': 'Place', name: 'Worldwide' }],
      hasOfferCatalog: { '@type': 'OfferCatalog', name: 'AI ads and content', itemListElement: OFFERS.map(o => ({
        '@type': 'Offer', name: o.name, description: o.line, url: `${url}#offer-${o.key}`, price: o.price, priceCurrency: 'USD',
        priceSpecification: o.key === 'engine'
          ? { '@type': 'UnitPriceSpecification', price: o.price, priceCurrency: 'USD', unitText: 'MONTH' }
          : { '@type': 'UnitPriceSpecification', price: o.price, priceCurrency: 'USD', unitText: o.key === 'shoot' ? '5 images' : 'video' } })) } },
    { '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: GUIDE.flatMap(g => g[3]).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  ];
}
