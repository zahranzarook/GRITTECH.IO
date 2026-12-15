// AI Ads & Content service page (/services/ads-video/).
// Content lives here; behaviour (before/after sliders, shoot tabs, video players, prefill, form) in src/ads-service.js,
// styles under .ad- in src/main.css (it also reuses the .ws- layout of the websites page).
//
// The real work is picked up from public/media/services/ads/ at build time, so adding work needs no code:
//   shoots/<name>/before.(webp|jpg|png)   the plain product photo the client sent
//   shoots/<name>/1…5.(webp|jpg|png)      the AI shoot we made from it
//   video-ads/<name>.mp4 (+ <name>.webp|jpg poster)    AI video ads, 45–60 s
//   motion/<name>.mp4    (+ <name>.webp|jpg poster)    motion graphics, 1–2 min
// <name> becomes the label ("gold-necklace-set" → "Gold Necklace Set"). Order with a number prefix: "01-jewellery".
// Until a folder has files, the section shows labelled empty frames (fine for a preview, not for going live).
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
  { key: 'video', n: '02', name: 'AI Video Ad', price: 29, unit: 'per video', len: '45–60 seconds', icon: 'i-play', href: '#video-ads',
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

// Shown in place of a shoot until real files exist in shoots/<name>/. Order = tab order.
const SHOOT_EXAMPLES = [
  ['jewellery', 'Jewellery', 'A jewellery set photographed on a table, turned into a high-end campaign with a model.'],
  ['perfume', 'Perfume', 'A perfume bottle on a desk, turned into a luxury studio and lifestyle shoot.'],
];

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

const STEPS = [
  ['Brief', 'Tell us about your product, your customers and where the content will run.'],
  ['Send your files', 'A product photo, your logo or brand colours. Whatever the job needs.'],
  ['We create', 'We generate, art-direct and edit every image and scene.'],
  ['Review', 'You check the work and tell us what to change.'],
  ['Deliver', 'Final files in the sizes you need, ready to post.'],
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
    ['How long is each AI video ad?', 'Each ad runs 45 to 60 seconds, long enough to show the product, the problem it solves and the offer.'],
    ['Do I need to film anything?', 'No. Send your product photos, logo and the message or offer you want to push. If you already have footage, we can use it too.'],
    ['How much does an AI video ad cost?', 'An AI video ad is $29 (about AED 107) per video, 45 to 60 seconds long.'],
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

function shoots() {
  const found = list(`${DIR}/shoots`).filter(d => !d.startsWith('.')).map(d => {
    const files = list(`${DIR}/shoots/${d}`).filter(f => IMG.test(f));
    const before = files.find(f => /^before\./i.test(f));
    const after = files.filter(f => f !== before);
    return { key: d.replace(/^\d+[-_ ]*/, ''), name: label(d), before: before && `${URL}/shoots/${d}/${before}`, after: after.map(f => `${URL}/shoots/${d}/${f}`) };
  }).filter(s => s.before || s.after.length);
  if (found.length) return { real: true, items: found };
  return { real: false, items: SHOOT_EXAMPLES.map(([key, name, line]) => ({ key, name, line, before: '', after: [] })) };
}

function videos(folder) {
  const files = list(`${DIR}/${folder}`);
  return files.filter(f => /\.(mp4|webm)$/i.test(f)).map(f => {
    const base = f.replace(/\.[a-z0-9]+$/i, '');
    const poster = files.find(p => p.startsWith(base + '.') && IMG.test(p));
    return { name: label(f), src: `${URL}/${folder}/${f}`, poster: poster ? `${URL}/${folder}/${poster}` : '' };
  });
}

export function adsMediaStatus() {
  const s = shoots();
  return { shoots: s.real ? s.items.length : 0, videoAds: videos('video-ads').length, motion: videos('motion').length };
}

const usd = n => '$' + n.toLocaleString('en-US');

export function adsBody({ esc, ico, crumb }) {
  const tick = ico('i-check', 'ico');
  const S = shoots(), ADS = videos('video-ads'), MOTION = videos('motion');
  const offer = k => OFFERS.find(o => o.key === k);

  const empty = (text, cls = '') => `<div class="ad-empty ${cls}"><span>${esc(text)}</span></div>`;
  const img = (src, alt, cls = '') => `<img src="${src}" alt="${esc(alt)}" loading="lazy" decoding="async" class="${cls}" />`;

  // Before/after: the AI shot sits on top and is revealed by the slider.
  const compare = s => {
    const after = s.after[0];
    return `<div class="ad-ba" data-ba style="--pos:50%">
        ${s.before ? img(s.before, `${s.name}: the original product photo`, 'ad-ba__img') : empty('Original product photo', 'ad-ba__img')}
        <div class="ad-ba__after">${after ? img(after, `${s.name}: AI photo shoot by GRIT`, 'ad-ba__img') : empty('AI photo shoot', 'ad-ba__img ad-empty--lit')}</div>
        <span class="ad-ba__tag ad-ba__tag--l">Before</span><span class="ad-ba__tag ad-ba__tag--r">After · AI shoot</span>
        <span class="ad-ba__line" aria-hidden="true"><i></i></span>
        <input type="range" min="0" max="100" value="50" class="ad-ba__range" aria-label="Compare the original photo of the ${esc(s.name.toLowerCase())} with the AI shoot" data-ba-range />
      </div>`;
  };
  const strip = s => {
    const shots = s.after.length ? s.after.slice(0, 5) : Array(5).fill('');
    return `<ul class="ad-strip">${shots.map((src, i) => `<li>${src ? `<button type="button" class="ad-strip__btn" data-ba-show="${src}" aria-label="Show image ${i + 1} of the ${esc(s.name.toLowerCase())} shoot">${img(src, `${s.name} AI shoot, image ${i + 1}`)}</button>` : empty(String(i + 1).padStart(2, '0'))}</li>`).join('')}</ul>`;
  };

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
          <a href="#enquire" class="mt-btn mt-btn--primary ad-price__cta" data-pick-offer="${o.key}">${o.key === 'engine' ? 'Start the engine' : `Order ${o.key === 'shoot' ? 'a shoot' : 'a video'}`} →</a>
        </aside>`;

  const hero = S.items[0];
  return `${crumb('Services', '/services/', 'AI Ads & Content')}

    <!-- HERO -->
    <section class="ws-hero ad-hero" aria-labelledby="ad-title">
      <div class="ws-hero__copy">
        <span class="ws-eyebrow">GRIT Creative <i>/</i> AI Ads &amp; Content</span>
        <h1 id="ad-title" class="ws-display">One product photo. <span>A whole campaign.</span></h1>
        <p class="ws-hero__lead">AI product shoots, video ads and motion graphics, art-directed by our team. Send us a simple photo of your product and get back luxury, photorealistic content that's ready to post.</p>
        <div class="flex flex-col sm:flex-row gap-3">
          <a href="#shoots" class="mt-btn mt-btn--primary">See the Work →</a>
          <a href="#pricing" class="mt-btn">View Prices</a>
        </div>
        <ul class="ws-hero__facts">
          <li><b>$29</b><span>5 product photos</span></li>
          <li><b>$29</b><span>per video ad</span></li>
          <li><b>$199</b><span>monthly content engine</span></li>
        </ul>
      </div>
      <figure class="ad-hero__shot">${S.real && hero.before ? compare(hero)
        : `<img src="/media/work/ad-campaign.webp" srcset="/media/work/ad-campaign-800.webp 800w, /media/work/ad-campaign.webp 1376w" sizes="(min-width: 1024px) 50vw, 100vw" width="1376" height="768" alt="A perfume campaign made with AI, shown on a phone, tablet and screen" fetchpriority="high" decoding="async" />`}</figure>
    </section>

    <!-- PRICING OVERVIEW -->
    <section id="pricing" class="ws-sec" aria-labelledby="ad-pricing-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">01 // What we make</span>
        <h2 id="ad-pricing-h" class="ws-h2">Four ways to fill your feed. Simple, fixed prices.</h2></div>
        <p class="ws-sec__sub">Order one piece when you need it, or let us run your content every month. All prices are in USD, agreed before we start.</p>
      </header>
      <div class="ad-offers">
        ${OFFERS.map((o, i) => `
        <a href="${o.href}" class="ad-offer${o.pick ? ' ad-offer--pick' : ''}" data-rv style="--rd:${i * 80}ms">
          <span class="ad-offer__top"><span class="ws-pkg__n">${o.n}</span>${o.pick ? '<span class="ws-pkg__flag !static">Best value</span>' : ico(o.icon, 'ico')}</span>
          <h3>${esc(o.name)}</h3>
          <p>${esc(o.line)}</p>
          <span class="ad-offer__price"><b>${usd(o.price)}</b><span>${esc(o.unit)}${o.len ? `<br>${esc(o.len)}` : ''}</span></span>
          <span class="ad-offer__go">See examples ↓</span>
        </a>`).join('')}
      </div>
    </section>

    <!-- AI PRODUCT SHOOTS -->
    <section id="shoots" class="ws-sec" aria-labelledby="ad-shoot-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">02 // AI product shoots</span>
        <h2 id="ad-shoot-h" class="ws-h2">From a photo on a table to a luxury campaign.</h2></div>
        <p class="ws-sec__sub">Drag the slider to compare. On the left, the photo the brand sent us. On the right, the shoot we made from it: models, light and settings that would cost thousands to book.</p>
      </header>
      <div class="ad-shoot" data-ad-shoot>
        ${S.items.length > 1 ? `<div class="mt-seg ad-shoot__tabs" role="tablist" aria-label="Example shoots">
          ${S.items.map((s, i) => `<button type="button" role="tab" id="ad-tab-${s.key}" aria-controls="ad-shoot-${s.key}" aria-selected="${i ? 'false' : 'true'}" tabindex="${i ? '-1' : '0'}" data-shoot-tab="${s.key}">${esc(s.name)}</button>`).join('')}
        </div>` : ''}
        ${S.items.map((s, i) => `<div class="ad-shoot__panel" id="ad-shoot-${s.key}" role="tabpanel" aria-labelledby="ad-tab-${s.key}" data-shoot="${s.key}"${i ? ' hidden' : ''}>
          ${compare(s)}
          ${s.line ? `<p class="ad-shoot__line">${esc(s.line)}</p>` : ''}
          ${strip(s)}
        </div>`).join('')}
      </div>
      <div class="ad-split">
        <div class="ad-split__copy" data-rv>
          <h3 class="ad-h3">Works for almost anything you sell.</h3>
          <ul class="ws-chips">${SHOOT_FOR.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          <ol class="ad-mini">
            <li><b>01</b><span>Send one clear photo of your product.</span></li>
            <li><b>02</b><span>Tell us the mood: luxury, minimal, outdoor, on a model.</span></li>
            <li><b>03</b><span>Get 5 finished, photorealistic images.</span></li>
          </ol>
        </div>
        ${priceCard(offer('shoot'))}
      </div>
    </section>

    <!-- AI VIDEO ADS -->
    <section id="video-ads" class="ws-sec" aria-labelledby="ad-video-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">03 // AI video ads</span>
        <h2 id="ad-video-h" class="ws-h2">Real ads we made. No film crew, no studio.</h2></div>
        <p class="ws-sec__sub">Each ad runs 45 to 60 seconds, with a script, AI scenes built around the product, voice-over, music and captions. Press play.</p>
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
        <div><span class="ws-kicker">04 // Motion graphics</span>
        <h2 id="ad-motion-h" class="ws-h2">Your brand, your software, your launch, in motion.</h2></div>
        <p class="ws-sec__sub">Clean, animated videos of 1 to 2 minutes for when you need to explain something, show how your product works or announce what's new.</p>
      </header>
      <ul class="ad-uses">
        ${MOTION_USES.map(([ic, t, d], i) => `<li data-rv style="--rd:${i * 60}ms">${ico(ic, 'ico')}<b>${t}</b><span>${esc(d)}</span></li>`).join('')}
      </ul>
      <div class="ad-vids ad-vids--wide">${MOTION.length ? MOTION.map(v => player(v, 'ad-vid--wide')).join('') : slots(2, 'ad-vid--wide', 'Motion graphics video')}</div>
      <div class="ad-split">
        <div class="ad-split__copy" data-rv>
          <h3 class="ad-h3">Animated in your brand, not a template.</h3>
          <p class="ws-sec__sub">We start from your logo, colours and fonts, write the script with you and storyboard it before animating. SaaS and app teams can send screenshots or a demo account, and we turn the screens into a walkthrough.</p>
        </div>
        ${priceCard(offer('motion'))}
      </div>
    </section>

    <!-- MONTHLY CONTENT ENGINE -->
    <section id="engine" class="ws-sec ad-engine" aria-labelledby="ad-engine-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">05 // Monthly content engine</span>
        <h2 id="ad-engine-h" class="ws-h2">Stop planning posts. Run a content engine.</h2></div>
        <p class="ws-sec__sub">A monthly retainer that plans and makes your content: a strategy, content pillars and a calendar, filled with a mix of AI product shoots, video ads and motion graphics. One price, every month.</p>
      </header>
      <div class="ad-split ad-split--top">
        <div class="ad-split__copy">
          <ol class="ad-cycle" data-rv>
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

    <!-- PROCESS -->
    <section id="process" class="ws-sec" aria-labelledby="ad-proc-h">
      <header class="ws-sec__head" data-rv>
        <span class="ws-kicker">06 // How it works</span>
        <h2 id="ad-proc-h" class="ws-h2">From your product photo to finished content.</h2>
      </header>
      <ol class="ws-steps ad-steps">
        ${STEPS.map(([n, t], i) => `<li class="ws-step" data-rv style="--rd:${i * 70}ms"><span class="ws-step__n">${String(i + 1).padStart(2, '0')}</span><h3>${n}</h3><p>${t}</p></li>`).join('')}
      </ol>
    </section>

    <!-- GUIDE + FAQ -->
    <section id="faq" class="ws-sec" aria-labelledby="ad-faq-h">
      <header class="ws-sec__head ws-sec__head--split" data-rv>
        <div><span class="ws-kicker">07 // Guide &amp; FAQ</span>
        <h2 id="ad-faq-h" class="ws-h2">Questions about AI photos, ads and content.</h2></div>
        <p class="ws-sec__sub">How AI product shoots work, what you need to send, what video ads and motion graphics cost, and how the monthly content engine runs. Can't find it? Ask in the form below.</p>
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
        <span class="ws-kicker">08 // Start</span>
        <h2 id="ad-enq-h" class="ws-display ws-display--md">Got a product? <span>Let's shoot it.</span></h2>
        <p class="ws-sec__sub">Tell us what you sell and what you need. We'll confirm the details and the price in writing before we start.</p>
        <div class="ws-enq__hint">${ico('i-voice', 'ico')}<p>Not sure what you need? Pick "Not sure yet" and tell us where you want to post. We'll suggest the right mix.</p></div>
        <ul class="ws-enq__direct">
          <li><a href="mailto:hello@grittech.io">${ico('i-mail', 'ico')}hello@grittech.io</a></li>
          <li><a href="https://wa.me/971545605512" target="_blank" rel="noopener">${ico('i-phone', 'ico')}WhatsApp +971 54 560 5512</a></li>
        </ul>
      </div>
      <div class="mt-plate ws-form-wrap" data-rv>
        <form id="ad-form" class="ws-form" novalidate>
          <div class="ws-form__grid">
            <div><label for="a-name" class="mt-label block mb-2">Name *</label><input id="a-name" name="name" required autocomplete="name" maxlength="120" class="mt-input" placeholder="Your name" /></div>
            <div><label for="a-biz" class="mt-label block mb-2">Brand or business</label><input id="a-biz" name="business" autocomplete="organization" maxlength="120" class="mt-input" placeholder="Your brand" /></div>
            <div><label for="a-email" class="mt-label block mb-2">Email *</label><input id="a-email" name="email" type="email" required autocomplete="email" maxlength="200" class="mt-input" placeholder="you@brand.com" /></div>
            <div><label for="a-phone" class="mt-label block mb-2">Phone / WhatsApp</label><input id="a-phone" name="phone" type="tel" autocomplete="tel" maxlength="40" class="mt-input" placeholder="+971 …" /></div>
            <div><label for="a-offer" class="mt-label block mb-2">What do you need?</label>
              <select id="a-offer" name="offer" class="mt-input">
                <option value="">Not sure yet</option>
                ${OFFERS.map(o => `<option value="${o.key}">${o.name} · ${usd(o.price)} ${o.unit}</option>`).join('')}
              </select></div>
            <div><label for="a-qty" class="mt-label block mb-2">How many?</label><input id="a-qty" name="qty" type="number" min="1" max="100" inputmode="numeric" class="mt-input" placeholder="e.g. 2 shoots or 3 videos" /></div>
            <div><label for="a-type" class="mt-label block mb-2">What do you sell?</label>
              <select id="a-type" name="type" class="mt-input">
                ${['Choose one', ...SHOOT_FOR, 'Software or app', 'A service', 'Other'].map((t, i) => `<option${i ? '' : ' value=""'}>${t}</option>`).join('')}
              </select></div>
            <div><label for="a-link" class="mt-label block mb-2">Link to your product photos</label><input id="a-link" name="link" type="url" maxlength="400" class="mt-input" placeholder="Drive, Dropbox, Instagram or website" /></div>
          </div>
          <div><label for="a-msg" class="mt-label block mb-2">Tell us more</label><textarea id="a-msg" name="message" rows="4" maxlength="3000" class="mt-input" placeholder="The look you like, where you'll post, the offer to promote, brands you admire."></textarea></div>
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
    </section>`;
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
