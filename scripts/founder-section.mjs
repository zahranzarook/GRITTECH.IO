// Founder section on /about/ (#founder): Zahran Zarook in his own words, short chapters with line drawings,
// the "noob to nerd" path (clickable, src/founder.js) and what he believes. Plus Person structured data, which the
// "By Zahran" bylines on the Journal and Alternatives pages point to.
// Copy rules: first person, plain words, only facts Zahran gave. No exact AI skills count.
import { pic } from './pic.mjs';

// Line drawings (stroke only, currentColor), one per part.
const draw = {
  mountain: '<path d="M4 54 22 24l9 14 9-13 20 29Z"/><path d="M40 25V7l11 4-11 4"/><path d="M15 54c3-5 6-5 9 0s6 5 9 0 6-5 9 0" opacity=".5"/>',
  passport: '<rect x="8" y="8" width="26" height="38" rx="4"/><circle cx="21" cy="23" r="6.5"/><path d="M14.5 23h13M21 16.5c-3 4-3 9 0 13M21 16.5c3 4 3 9 0 13M14 37h14"/><path d="m36 50 20-9-3-3-11 3-6-6-3 1 4 7-6 3-3-2-2 1 3 4Z"/>',
  tangle: '<path d="M4 34c5-16 11 12 15-3s9 13 13-1-6-10-8 1 9 9 14 1"/><path d="M42 31h17"/><path d="m53 25 6 6-6 6"/>',
  globe: '<circle cx="32" cy="32" r="22"/><path d="M10 32h44M32 10c-9 8-9 36 0 44M32 10c9 8 9 36 0 44M14 21h36M14 43h36"/><circle cx="20" cy="17" r="2.5" fill="currentColor"/><circle cx="47" cy="27" r="2.5" fill="currentColor"/><circle cx="26" cy="46" r="2.5" fill="currentColor"/>',
  medal: '<path d="m20 6 6 16M44 6l-6 16"/><circle cx="32" cy="38" r="15"/><path d="m32 29 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2-4.5-4.4 6.2-.9Z"/>',
  spark: '<path d="M14 50 40 24l6 6-26 26-8 2Z"/><path d="m36 28 6 6"/><path d="M48 6v8M44 10h8M54 20v6M51 23h6M38 10v4M36 12h4"/>',
  bolt: '<path d="M36 4 14 36h15l-4 24 25-34H35Z"/>',
  chip: '<rect x="16" y="16" width="32" height="32" rx="6"/><path d="M26 38V27l6 11 6-11v11" opacity=".9"/><path d="M24 16V8M32 16V8M40 16V8M24 56v-8M32 56v-8M40 56v-8M16 24H8M16 32H8M16 40H8M56 24h-8M56 32h-8M56 40h-8"/>',
  code: '<rect x="6" y="10" width="52" height="40" rx="6"/><path d="M6 20h52"/><circle cx="12" cy="15" r="1.4" fill="currentColor"/><circle cx="17" cy="15" r="1.4" fill="currentColor"/><path d="m24 29-6 6 6 6M40 29l6 6-6 6M35 27l-6 16"/><path d="M24 56h16"/>',
  film: '<rect x="6" y="14" width="40" height="36" rx="5"/><path d="m46 26 12-7v26l-12-7"/><path d="m22 25 11 7-11 7Z"/><path d="M12 8l6 6M26 8l-4 6" opacity=".6"/>',
  compass: '<circle cx="32" cy="32" r="24"/><path d="m40 24-5 11-11 5 5-11Z"/><circle cx="32" cy="32" r="1.8" fill="currentColor"/><path d="M32 8v5M32 51v5M8 32h5M51 32h5"/>',
  question: '<rect x="8" y="8" width="48" height="48" rx="10" stroke-dasharray="5 5"/><path d="M25 25a7 7 0 1 1 10 6c-2 1-3 3-3 5v2"/><circle cx="32" cy="45" r="1.8" fill="currentColor"/>',
};
export const svg = (name, cls = 'w-12 h-12') => `<svg class="${cls} text-industrialLime" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${draw[name]}</svg>`;

// [drawing, title, the short card text (a glance), the full story in the popup (paragraphs)]
// Social reach of Zahran's own content, as he gave it.
const STATS = [
  ['100M+', 'views on my content'],
  ['1M+', 'people read what I write every month'],
  ['100K+', 'followers and subscribers'],
];

const CHAPTERS = [
  ['mountain', 'The word', 'I found the word grit at my lowest point, juggling jobs and startup ideas. Long-term courage. The will to keep going. Everything I build carries that name.', [
    'There was a time I was stretched thin. Multiple jobs. Startup ideas that kept falling short. Days when it felt like I was running hard and getting nowhere.',
    'That’s when I came across one word: grit. Not talent. Not luck. The long-term courage to keep going when nothing is working yet.',
    'I didn’t just like the word. I needed it. It carried me through that stretch, and it has stayed with me ever since.',
    'That’s why everything I build carries the name. It’s a promise I made to myself, and it’s the same one I make to everyone who works with us: we don’t quit halfway.',
  ]],
  ['passport', '12 years in digital', 'A travel tech platform that takes visa applications online. E-commerce brands. Creators. Campaigns for brands. Twelve years of building, testing and starting again.', [
    'I didn’t start with a big office or big money. I started by building.',
    'First came GRIT Visa, a travel tech platform that helps people get through visa applications online. Then e-commerce brands. Then content creators, and digital marketing campaigns for brands.',
    'Along the way I started sharing what I learn on social media. That content has now passed 100 million views. More than 100,000 people follow and subscribe across my channels, and over a million people read what I write every month. I don’t take that lightly. Every one of them is someone who decided my work was worth their time.',
    'Some of it worked. Some of it didn’t. Every project taught me something no course can: how real customers think, what makes them trust you, and what it takes to keep going after launch day.',
    'Twelve years of that is what I bring to every project now.',
  ]],
  ['tangle', 'Why GRIT, why now', 'With AI, anyone can build something in a day. What’s missing is the plan, the creativity, the work behind the scenes. New apps land every week and people are overwhelmed. GRIT puts it in order.', [
    'Today, AI lets anyone build an app or a website in a day or two. That’s incredible. But I keep seeing the same thing: people get stuck.',
    'Hundreds of new tools every week. Endless tutorials. No plan, no creative direction, no idea what to build first. Building got easy. Knowing what to build, and building it well, didn’t.',
    'That’s the gap GRIT fills. One place where you go from noob to nerd: learn for free, experiment with AI, start from hand-picked designs, and use free tools every day. And if you run a business and just need it done, our experts are here.',
    'Everybody has something to build. We help you build it right.',
  ]],
  ['globe', 'Not a one-man show', 'We’re a team of experts, based in Dubai and working remotely worldwide, with people in 60+ countries using GRIT. AI is our tool. Creativity and experience do the work.', [
    'Mine is the face on this page, but GRIT isn’t one person.',
    'We’re a team of experts, based in Dubai and working remotely around the world. People in more than 60 countries already use what we make.',
    'We use AI every day, and we’re proud of it. But AI is a tool, nothing more. What makes the work good is what AI can’t do on its own: creativity, taste, experience, and caring how it turns out.',
    'When you work with us, you get real people who think about your project, tell you the truth, and build it like it’s our own.',
  ]],
];

const PATH = [
  ['Learn', 'Start with free lessons in GRIT Academy.', '/learn/', 'Open the Academy'],
  ['Experiment', 'Try AI workflows and AI skills on real work.', '/market/ai-workflows/', 'See AI workflows'],
  ['Start from a design', 'Pick a hand-picked theme or template, not a blank page.', '/market/website-themes/', 'Browse themes'],
  ['Build', 'Use our free tools every day: converters, PDFs, images, calculators.', '/free-tools/', 'Open free tools'],
  ['Hand it over', 'Running a business? Skip the learning and work with our experts.', '/services/', 'Talk to our team'],
];

const BELIEFS = [
  ['spark', 'Creative freedom', 'Your idea, your way. Tools should get out of the way.'],
  ['bolt', 'A rebellious mindset', 'The usual way is not the only way.'],
  ['question', 'Question the system', 'If it feels overpriced or overcomplicated, ask why.'],
];

export const FOUNDER = {
  name: 'Zahran Zarook',
  photo: '/media/about/zahran-zarook.webp',
  sameAs: [], // public profile URLs, e.g. 'https://www.linkedin.com/in/<handle>/'
};

export function founderSection({ esc }) {
  return `
    <section id="founder" class="py-14 border-t border-softWhite/10 space-y-14" aria-labelledby="founder-h">
      <span class="mt-label text-industrialLime block -mb-6">Meet the founder</span>
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <figure class="lg:col-span-4 fd-photo">
          ${pic(FOUNDER.photo, 'Zahran Zarook, founder of GRIT Technologies FZE LLC, Dubai', { w: 1000, h: 1000, eager: true, cls: 'w-full aspect-square object-cover object-top rounded-2xl', sizes: '(min-width: 1024px) 33vw, 100vw' })}
        </figure>
        <div class="lg:col-span-8 space-y-6">
          <div class="flex flex-wrap gap-2">
            <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>Founder</span>
            <span class="mt-pill">Entrepreneur</span>
            <span class="mt-pill">12 years in digital</span>
          </div>
          <h2 id="founder-h" class="mt-h1 text-4xl sm:text-6xl text-softWhite">Hi, I’m Zahran Zarook.</h2>
          <p class="text-lg sm:text-xl text-softWhite/80 max-w-2xl">I’m the founder of GRIT Technologies FZE LLC. I’ve spent 12 years building things online, and today I lead GRIT with a team of experts, from Dubai to the rest of the world.</p>
          <div class="mt-plate fd-badge p-5 flex items-center gap-5 max-w-2xl">
            ${svg('medal', 'w-14 h-14 shrink-0')}
            <div class="space-y-1">
              <span class="mt-label text-industrialLime block">First cohort of 2,000 pioneers</span>
              <p class="font-display font-bold text-lg sm:text-xl text-softWhite leading-snug">Agentic AI for Business Leaders</p>
              <p class="text-sm text-softWhite/70">Dubai Chambers Academy · completed December 2026</p>
            </div>
          </div>
          <dl class="fd-stats grid grid-cols-3 gap-3 max-w-2xl">${STATS.map(([n, l]) => `
            <div class="mt-plate p-4">
              <dt class="sr-only">${esc(l)}</dt>
              <dd class="font-display font-bold text-2xl sm:text-3xl text-softWhite leading-none">${esc(n)}</dd>
              <dd class="text-xs sm:text-sm text-softWhite/70 mt-2 leading-snug" aria-hidden="true">${esc(l)}</dd>
            </div>`).join('')}
          </dl>
        </div>
      </div>

      <ol class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${CHAPTERS.map(([d, h, p], i) => `
        <li class="flex">
          <button type="button" class="fd-card mt-plate mt-lift p-6 space-y-4" data-fd-open="fd-story-${i}" aria-haspopup="dialog">
            <span class="flex items-start justify-between">${svg(d)}<span class="font-mono text-[11px] text-industrialSage">0${i + 1}</span></span>
            <span class="block font-display font-bold text-xl text-softWhite">${esc(h)}</span>
            <span class="block text-sm text-softWhite/75 leading-relaxed">${esc(p)}</span>
            <span class="fd-card__more">Read the story <i aria-hidden="true">+</i></span>
          </button>
        </li>`).join('')}
      </ol>${CHAPTERS.map(([d, h, , full], i) => `
      <dialog id="fd-story-${i}" class="fd-dialog" aria-labelledby="fd-story-${i}-h">
        <div class="fd-dialog__box mt-plate" data-lenis-prevent>
          <button type="button" class="fd-dialog__close" data-fd-close aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
          <div class="flex items-center gap-4 pr-12">${svg(d, 'w-16 h-16 shrink-0')}<span class="font-mono text-[11px] uppercase tracking-wider text-industrialSage">Chapter 0${i + 1} of 0${CHAPTERS.length} · Zahran Zarook</span></div>
          <h3 id="fd-story-${i}-h" class="mt-h2 text-3xl sm:text-4xl text-softWhite">${esc(h)}</h3>
          ${full.map(t => `<p class="text-base sm:text-lg text-softWhite/85 leading-relaxed">${esc(t)}</p>`).join('\n          ')}
          <div class="fd-dialog__foot">
            ${i < CHAPTERS.length - 1
              ? `<button type="button" class="mt-btn mt-btn--primary" data-fd-open="fd-story-${i + 1}">Next: ${esc(CHAPTERS[i + 1][1])} →</button>`
              : `<a href="#fd-path" class="mt-btn mt-btn--primary" data-fd-close>See how GRIT works →</a>`}
            <button type="button" class="mt-btn" data-fd-close>Close</button>
          </div>
        </div>
      </dialog>`).join('')}

      <div id="fd-path" class="mt-plate p-6 sm:p-8 space-y-6" data-fd-path>
        <div class="space-y-2">
          <span class="mt-label text-industrialLime block">How GRIT works</span>
          <h3 class="mt-h2 text-3xl sm:text-4xl text-softWhite">From noob to nerd.</h3>
          <p class="text-softWhite/70">Start anywhere. Go as far as you like. Tap a step.</p>
        </div>
        <div class="fd-path" role="tablist" aria-label="From noob to nerd">${PATH.map(([name], i) => `
          <button type="button" role="tab" id="fd-tab-${i}" aria-controls="fd-panel-${i}" aria-selected="${i === 0}" class="fd-step" data-fd-step="${i}">
            <span class="fd-step__dot">${i + 1}</span><span class="fd-step__name">${esc(name)}</span>
          </button>`).join('')}
        </div>${PATH.map(([name, text, href, cta], i) => `
        <div role="tabpanel" id="fd-panel-${i}" aria-labelledby="fd-tab-${i}" class="fd-panel" data-fd-panel="${i}">
          <p class="text-lg text-softWhite/85"><b class="text-softWhite">${esc(name)}.</b> ${esc(text)}</p>
          <a href="${href}" class="mt-btn mt-btn--sm">${esc(cta)} →</a>
        </div>`).join('')}
      </div>

      <div class="space-y-6">
        <h3 class="mt-h2 text-3xl sm:text-4xl text-softWhite">What I believe.</h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">${BELIEFS.map(([d, h, p]) => `
          <div class="mt-plate p-6 space-y-3">
            ${svg(d, 'w-14 h-14')}
            <p class="font-display font-bold text-2xl text-softWhite">${esc(h)}</p>
            <p class="text-sm text-softWhite/70">${esc(p)}</p>
          </div>`).join('')}
        </div>
      </div>
    </section>`;
}

export const founderLd = SITE => ({
  '@type': 'Person', '@id': `${SITE}/about/#founder`, name: FOUNDER.name, givenName: 'Zahran', familyName: 'Zarook', alternateName: 'Mohamed Zahran',
  jobTitle: 'Founder', url: `${SITE}/about/#founder`, image: SITE + FOUNDER.photo,
  description: 'Zahran Zarook is an entrepreneur and the founder of GRIT Technologies FZE LLC, a UAE-licensed company in AI development, web and software, digital content and multimedia, and management consultancy. He has 12 years in digital, from the travel tech platform GRIT Visa to e-commerce brands, creators and marketing campaigns, and his own content has passed 100 million views.',
  worksFor: { '@id': `${SITE}/#organization` },
  workLocation: { '@type': 'Place', name: 'Dubai, United Arab Emirates', address: { '@type': 'PostalAddress', addressLocality: 'Dubai', addressCountry: 'AE' } },
  knowsAbout: ['Agentic AI', 'AI development', 'AI automation', 'Web development', 'Software development', 'Digital content', 'Multimedia production', 'Digital marketing', 'Management consulting', 'E-commerce', 'Travel tech'],
  hasCredential: { '@type': 'EducationalOccupationalCredential', name: 'Agentic AI for Business Leaders', credentialCategory: 'Certificate of completion',
    recognizedBy: { '@type': 'Organization', name: 'Dubai Chambers Academy' }, validFrom: '2026-12-08' },
  ...(FOUNDER.sameAs.length ? { sameAs: FOUNDER.sameAs } : {}),
});
