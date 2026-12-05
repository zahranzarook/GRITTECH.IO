// Launch stories for GRIT tools (/products/<slug>/): the same scroll-told layout as GRIT AI Office,
// driven by one config per tool. Screens are real GRIT screens (public/media/products/<slug>/).
// Styles live under .ofc- in src/main.css; behaviour in src/office.js (reads data-tag, data-note, data-ways).

const shot = (dir, name, alt) =>
  `<img src="${dir}/${name}.webp" srcset="${dir}/${name}-800.webp 800w, ${dir}/${name}.webp 1480w" sizes="(min-width: 1024px) 50vw, 100vw" alt="${alt}" loading="lazy" decoding="async" />`;

export const STORIES = {
  nyra: {
    slug: 'nyra',
    tag: 'NYRA',
    note: "Hi GRIT! I'd like a pilot spot for NYRA, the AI receptionist. Please get in touch.",
    heroIcon: 'i-voice',
    heroPill: 'NYRA · AI receptionist',
    statusPill: 'Pilot open',
    title: 'Your receptionist<br><span class="text-industrialLime">never clocks off.</span>',
    lede: 'Meet NYRA: an AI receptionist that answers your calls and WhatsApp messages, books appointments into your calendar and passes anything that needs a real person straight to you. Day and night.',
    cta: { label: 'Request a pilot spot →', href: '#notify' },
    stats: [['24/7', 'answering calls'], ['Calls + WhatsApp', 'one receptionist'], ['Your calendar', 'bookings confirmed live'], ['Daily summary', 'what happened today']],
    idea: 'A missed call is a lost customer. Most small businesses can\'t staff the phone around the clock, so calls go to voicemail and the booking goes elsewhere. NYRA picks up every one, using your services, hours and prices.',
    tour: { title: 'Watch a booking happen.', lead: 'These are real NYRA screens, from one enquiry to a confirmed booking.' },
    chapters: [
      { img: 'live', n: '01', h: 'It picks up the call.', p: 'A caller asks about an inspection. NYRA checks what\'s free, answers in plain language and keeps the conversation moving. You can follow the live transcript as it happens.', tags: ['Live transcript', 'Plain-language answers', 'Hands over to a person'], cap: 'Live call, with a transcript and a booking tag.' },
      { img: 'bookings', n: '02', h: 'It fills your calendar.', p: 'The slot is checked against your real calendar, then booked with the service and the customer\'s name. Nothing is double-booked because the check happens first.', tags: ['Checks your calendar', 'Service-aware slots', 'Confirmed on the spot'], cap: 'Bookings: confirmed slots on the day\'s calendar.' },
      { img: 'whatsapp', n: '03', h: 'Same brain on WhatsApp.', p: 'Customers message the way they always do. NYRA answers with the same knowledge, offers a time and confirms the booking in the same thread.', tags: ['WhatsApp', 'Same knowledge', 'Confirmed in-thread'], cap: 'WhatsApp: a customer books a slot in one thread.' },
      { img: 'summary', n: '04', h: 'See the whole day at a glance.', p: 'Calls, bookings and missed calls in one view, a chart of the day and short notes on every call, so anything that needs you is easy to spot.', tags: ['Daily summary', 'Call notes', 'Missed calls'], cap: 'Summary: calls, bookings and today\'s call notes.' },
    ],
    flow: { label: 'How it works', title: 'From first ring to confirmed booking.', steps: [
      ['Set up once', 'We load your services, opening hours and booking calendar.'],
      ['Answers', 'Calls and WhatsApp are picked up straight away, around the clock.'],
      ['Books', 'NYRA checks your calendar and confirms the slot with the customer.'],
      ['Hands over', 'Anything that needs a person comes to you, with a summary.'],
    ] },
    faq: [
      ['Will callers know it\'s AI?', 'Yes. NYRA says it\'s an AI assistant when asked, and it hands over to a person whenever the call needs one.'],
      ['Which businesses is it for?', 'Clinics, salons, agencies, hotels and busy service businesses.'],
      ['How is it priced?', 'A monthly subscription. We set it up with your services, hours and booking calendar.'],
      ['Is it available now?', 'NYRA is in pilot. Request a spot and we\'ll get in touch to set yours up.'],
    ],
    launch: {
      pill: 'Pilot open',
      title: 'Want a pilot <span class="text-industrialLime">spot?</span>',
      lede: 'We\'re taking a small number of pilot businesses. Tell us what you do and we\'ll set NYRA up with your services and calendar.',
      perks: [
        ['Set up for your business', 'Your services, hours and booking calendar.'],
        ['Calls and WhatsApp', 'Answered day and night, in one place.'],
        ['Bookings in your calendar', 'Confirmed live with the customer.'],
        ['A summary every day', 'Calls, bookings and anything that needs you.'],
      ],
      form: { label: 'Request a pilot spot', lede: 'Tell us a little about your business and we\'ll reply personally.', placeholder: 'What does your business do, and which calls should NYRA handle?', submit: 'Request a pilot spot →', doneTitle: 'Thanks, we\'ll be in touch.', doneText: 'We\'ll reply to <b class="text-softWhite" data-done-email></b> personally.', ways: null },
    },
    og: 'nyra',
  },

  'grit-studio': {
    slug: 'grit-studio',
    tag: 'GRIT Studio',
    note: "Hi GRIT! Please let me know when GRIT Studio is out. I'd love to try the creator tools.",
    heroIcon: 'i-studio',
    heroPill: 'GRIT Studio · Creator toolkit',
    statusPill: 'Coming soon',
    title: 'Your creator toolkit.<br><span class="text-industrialLime">Cut the busywork.</span>',
    lede: 'GRIT Studio puts the small jobs every creator does daily in one place: remove backgrounds, add styled captions, build a full campaign from one brief and export every size you need.',
    cta: { label: 'Notify me at launch →', href: '#notify' },
    stats: [['1 click', 'to build a full campaign'], ['3', 'caption styles'], ['9:16 · 1:1 · 16:9', 'every format'], ['PNG', 'clean cut-outs']],
    idea: 'Creators lose hours to the work around the work: cutting out the subject, typing captions, resizing for every platform, writing the ads. GRIT Studio does those jobs in a few clicks, so the time goes on the idea.',
    tour: { title: 'Four jobs, one studio.', lead: 'Real GRIT Studio screens. Pick a job and it\'s done.' },
    chapters: [
      { img: 'remover', n: '01', h: 'Remove the background in one go.', p: 'Drop in a photo, check the edges with the refine slider and get a clean cut-out, ready for a product shot, a thumbnail or an ad.', tags: ['Clean cut-outs', 'Edge refine', 'Photos to PNG'], cap: 'Background remover: original next to the cut-out.' },
      { img: 'captions', n: '02', h: 'Captions that look like they belong.', p: 'Pick a style, Bold, Clean or Pop, and your captions land on the video, lined up on the timeline and ready to post.', tags: ['3 caption styles', 'Timeline sync', 'Subtitle files'], cap: 'Captions: a 9:16 video with bold captions on the timeline.' },
      { img: 'campaign', n: '03', h: 'One brief. A full campaign.', p: 'Tell it the product, the goal and the tone. GRIT Studio builds a set of ads in square, portrait and banner sizes, each with a headline and a call to action.', tags: ['One click', 'Square, portrait, banner', 'Headlines and CTAs'], cap: 'One-click campaign: the brief on the left, generated ads on the right.' },
      { img: 'export', n: '04', h: 'Export everything, in every size.', p: 'Your ad set, caption files and cut-outs in one download. Choose 9:16, 1:1 or 16:9 and go.', tags: ['Every format', 'Caption files', 'Download all'], cap: 'Export: finished assets and the format picker.' },
    ],
    flow: { label: 'How it works', title: 'From raw clip to finished campaign.', steps: [
      ['Drop it in', 'A photo or video, straight from your phone or your folder.'],
      ['Clean it up', 'Remove the background and add captions in a few clicks.'],
      ['Build the campaign', 'One brief becomes a full set of ads.'],
      ['Export', 'Every format and every file, in one download.'],
    ] },
    faq: [
      ['Is it a desktop app or a browser tool?', 'Both. Download the desktop app, or subscribe to use it in your browser.'],
      ['Who is it for?', 'YouTubers, reel makers, podcasters and social media teams.'],
      ['How does the campaign builder work?', 'Give it the product, the goal and the tone. It builds the ad set around them, in every format you need.'],
      ['When does it launch?', 'It\'s coming soon. Tap notify and you\'ll hear first.'],
    ],
    launch: {
      pill: 'Coming soon',
      title: 'Make it <span class="text-industrialLime">your studio.</span>',
      lede: 'GRIT Studio is coming soon. Get notified at launch and tell us which job you\'d use first.',
      perks: [
        ['Background remover', 'Clean cut-outs from any photo.'],
        ['Captions and subtitles', 'Styled captions, ready to post.'],
        ['One-click campaigns', 'Ads in every format from one brief.'],
        ['Download or subscribe', 'The desktop app or your browser.'],
      ],
      form: { label: 'Get notified at launch', lede: 'We\'ll email you first, with the launch offer.', placeholder: 'Which job would you use first?', submit: 'Notify me when it launches →', doneTitle: 'You\'re on the list.', doneText: 'We\'ll email <b class="text-softWhite" data-done-email></b> the moment GRIT Studio opens.', ways: ['Download', 'Subscribe'] },
    },
    og: 'grit-studio',
  },
};

export function storyBody(c, { esc, ico }) {
  const dir = `/media/products/${c.slug}`;
  const chapters = c.chapters.map((ch, i) => `
        <article class="ofc-chapter" data-chapter="${i}">
          <span class="ofc-chapter__num font-mono">${ch.n}</span>
          <h3 class="mt-h2 text-3xl sm:text-4xl text-softWhite">${esc(ch.h)}</h3>
          <p class="text-base sm:text-lg text-softWhite/75 leading-relaxed">${esc(ch.p)}</p>
          <ul class="flex flex-wrap gap-2">${ch.tags.map(t => `<li class="mt-tag">${esc(t)}</li>`).join('')}</ul>
          <figure class="ofc-chapter__shot lg:hidden">${shot(dir, ch.img, esc(ch.cap))}<figcaption>${esc(ch.cap)}</figcaption></figure>
        </article>`).join('');
  const stack = c.chapters.map((ch, i) => `
            <figure class="ofc-stage__shot${i === 0 ? ' is-on' : ''}" data-shot="${i}">${shot(dir, ch.img, esc(ch.cap))}<figcaption>${esc(ch.cap)}</figcaption></figure>`).join('');
  const f = c.launch.form;
  const ways = f.ways ? `<div class="mt-seg" role="radiogroup" aria-label="How would you like it?">${f.ways.map((w, i) => `<button type="button" role="radio" aria-selected="${i === 0}" data-way-pick="${w}">${w}</button>`).join('')}</div>` : '';

  return `
    <section class="ofc-hero">
      <div class="ofc-hero__text">
        <div class="flex flex-wrap items-center justify-center gap-2 ofc-in" style="--d:0ms">
          <span class="mt-pill">${ico(c.heroIcon, 'ico text-industrialLime')}${esc(c.heroPill)}</span>
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>${esc(c.statusPill)}</span>
        </div>
        <h1 class="mt-h1 ofc-hero__title text-softWhite ofc-in" style="--d:80ms">${c.title}</h1>
        <p class="ofc-hero__lede text-softWhite/75 ofc-in" style="--d:160ms">${esc(c.lede)}</p>
        <div class="flex flex-wrap justify-center gap-3 ofc-in" style="--d:240ms">
          <a href="${c.cta.href}" class="mt-btn mt-btn--primary" data-office-notify>${esc(c.cta.label)}</a>
          <a href="#tour" class="mt-btn">See it in action</a>
        </div>
      </div>
      <div class="ofc-hero__stage" data-hero-stage>
        <div class="mt-window ofc-hero__window">
          <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">${esc(c.tag)}</span></div>
          <img src="${dir}/overview.webp" srcset="${dir}/overview-800.webp 800w, ${dir}/overview.webp 1376w" sizes="(min-width: 1024px) 70vw, 100vw" alt="${esc(c.tag)} screens" fetchpriority="high" decoding="async" />
        </div>
      </div>
    </section>

    <section class="ofc-stats">
      ${c.stats.map(([n, t], i) => `
      <div class="ofc-stat mt-well ofc-in" style="--d:${i * 80}ms"><span class="ofc-stat__n font-display text-softWhite">${esc(n)}</span><span class="text-sm text-softWhite/65">${esc(t)}</span></div>`).join('')}
    </section>

    <section class="ofc-intro ofc-in">
      <span class="mt-label text-industrialLime block mb-4">The idea</span>
      <p class="ofc-big font-display text-softWhite">${esc(c.idea)}</p>
    </section>

    <section id="tour" class="ofc-tour">
      <div class="ofc-tour__head ofc-in">
        <span class="mt-label text-industrialLime block mb-3">A quick tour</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">${esc(c.tour.title)}</h2>
        <p class="text-sm text-industrialSage mt-3">${esc(c.tour.lead)}</p>
      </div>
      <div class="ofc-tour__grid">
        <div class="ofc-tour__chapters">${chapters}
        </div>
        <div class="ofc-stage hidden lg:block" aria-hidden="true">
          <div class="ofc-stage__sticky">
            <div class="mt-window ofc-stage__window">
              <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">${esc(c.tag)}</span>
                <span class="ofc-stage__dots">${c.chapters.map((_, i) => `<b data-dot="${i}"${i === 0 ? ' class="is-on"' : ''}></b>`).join('')}</span></div>
              <div class="ofc-stage__frame">${stack}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="ofc-day">
      <div class="ofc-in max-w-2xl">
        <span class="mt-label text-industrialLime block mb-3">${esc(c.flow.label)}</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">${esc(c.flow.title)}</h2>
      </div>
      <ol class="ofc-day__line">${c.flow.steps.map(([h, p], i) => `
        <li class="ofc-day__item ofc-in" style="--d:${(i % 3) * 90}ms">
          <span class="ofc-day__time font-mono">${String(i + 1).padStart(2, '0')}</span>
          <div class="mt-plate ofc-day__card"><span class="font-display font-bold text-softWhite">${esc(h)}</span><p class="text-sm text-softWhite/70">${esc(p)}</p></div>
        </li>`).join('')}
      </ol>
    </section>

    <section class="ofc-faq">
      <span class="mt-label text-industrialLime block mb-6 ofc-in">Good questions</span>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${c.faq.map(([q, a], i) => `
        <div class="mt-well p-5 space-y-2 ofc-in" style="--d:${(i % 2) * 80}ms"><h3 class="font-display font-bold text-softWhite">${esc(q)}</h3><p class="text-sm text-softWhite/70">${esc(a)}</p></div>`).join('')}
      </div>
    </section>

    <section id="notify" class="ofc-launch">
      <div class="ofc-launch__inner mt-plate">
        <div class="ofc-launch__copy">
          <span class="mt-pill mt-pill--accent ofc-in"><span class="mt-pill__dot"></span>${esc(c.launch.pill)}</span>
          <h2 class="mt-h1 text-4xl sm:text-6xl text-softWhite ofc-in" style="--d:80ms">${c.launch.title}</h2>
          <p class="text-softWhite/75 text-lg ofc-in" style="--d:140ms">${esc(c.launch.lede)}</p>
          <ul class="ofc-perks">${c.launch.perks.map(([h, p], i) => `
            <li class="ofc-in" style="--d:${i * 60}ms">${ico('i-check', 'ico text-industrialLime shrink-0')}<span><b class="text-softWhite">${esc(h)}.</b> <span class="text-softWhite/70">${esc(p)}</span></span></li>`).join('')}
          </ul>
        </div>
        <form class="ofc-form mt-well" data-office-form data-tag="${esc(c.tag)}" data-note="${esc(c.note)}" data-done-title="${esc(f.doneTitle)}" novalidate>
          <span class="mt-label text-industrialLime block">${esc(f.label)}</span>
          <p class="text-sm text-softWhite/70">${esc(f.lede)}</p>
          ${ways}
          <label class="block"><span class="sr-only">Your name</span><input name="name" type="text" autocomplete="name" maxlength="80" placeholder="Your name" class="mt-input" /></label>
          <label class="block"><span class="sr-only">Email</span><input name="email" type="email" required autocomplete="email" maxlength="200" placeholder="you@email.com" class="mt-input" /></label>
          <label class="block"><span class="sr-only">Message</span><textarea name="message" rows="3" maxlength="600" class="mt-input ofc-form__msg" placeholder="${esc(f.placeholder)}"></textarea></label>
          <input name="website" type="text" tabindex="-1" autocomplete="off" class="ofc-hp" aria-hidden="true" />
          <button type="submit" class="w-full mt-btn mt-btn--primary">${esc(f.submit)}</button>
          <p class="text-xs text-industrialSage">One email at launch, plus the occasional update. Unsubscribe anytime.</p>
          <div class="ofc-form__done" hidden>
            <span class="mt-key !w-12 text-industrialLime">${ico('i-check')}</span>
            <h3 class="font-display font-bold text-xl text-softWhite">${esc(f.doneTitle)}</h3>
            <p class="text-sm text-softWhite/70">${f.doneText}</p>
          </div>
        </form>
      </div>
    </section>`;
}
