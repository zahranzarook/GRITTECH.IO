// /market/ai-skills/: the AI Skills landing page (its own layout, like UI Elements).
// Content comes from src/ai-skills.js; products and prices from src/data.js (live prices sync in src/page.js).
import { SKILL_SETS, SKILL_BUNDLE, SKILL_PRICE, SKILL_LABEL, FREE_SET_IDS } from '../src/ai-skills.js';

const money = n => `$${Number(n).toFixed(2)}`;
const isFree = id => FREE_SET_IDS.includes(id);
const freeSets = SKILL_SETS.filter(s => isFree(s.id));
const saving = Math.round((1 - SKILL_BUNDLE.price / SKILL_BUNDLE.was) * 100);

export const SKILLS_FAQ = [
  ['What is an AI skill?', 'A skill is a ready-made instruction file (SKILL.md) that teaches your AI how a specialist works: what to ask, which steps to follow, which frameworks to use and how to check the result. Instead of a generic answer, you get the work a professional would do.'],
  ['Which AI tools do they work with?', 'Claude reads them natively as Skills. In ChatGPT, add one to a custom GPT or a Project. In Gemini, paste it into a Gem. Codex, Cursor and any agent that reads Markdown instructions can use them too. A setup guide comes with every download.'],
  ['Is it a one-time payment?', `Yes. Each collection is ${money(SKILL_PRICE)} once, and the complete collection is ${money(SKILL_BUNDLE.price)} once. The files you buy are yours to keep.`],
  ['Can I start with one industry and upgrade later?', `Yes. Buy the collection you need today for ${money(SKILL_PRICE)}. When you want every industry, the complete collection gives you all ${SKILL_LABEL} skills in one download.`],
  ['Can I use them for client work?', 'Yes. Use them in your own business and in work you do for clients. Please don\'t resell or share the files themselves.'],
];

export function skillsBody({ ico, esc, crumb, passStrip, miniTiles, STORE, productHref, PRODUCTS }) {
  const p = id => PRODUCTS.find(x => x.id === id);
  const bundle = p(SKILL_BUNDLE.id);
  const starter = p('starter-prompts');
  const tick = t => `<li class="flex items-center gap-2">${ico('i-check', 'ico text-industrialLime')}${esc(t)}</li>`;

  const tile = s => {
    const prod = p(s.id), href = productHref(prod);
    return `<article class="mt-tile mt-plate mt-lift p-1.5 flex flex-col gap-2">
      <a href="${href}" class="mt-media relative block" style="aspect-ratio:16/9" tabindex="-1" aria-hidden="true">
        <img src="/media/store/${s.id}-1-800.webp" srcset="/media/store/${s.id}-1-800.webp 800w, /media/store/${s.id}-1.webp 1600w" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" alt="" loading="lazy" decoding="async" class="w-full h-full object-cover" />
      </a>
      <div class="px-2.5 pb-2.5 pt-1 flex flex-col gap-3 flex-1">
        <span class="mt-label text-industrialLime">${s.skills.length} specialised skills</span>
        <div class="space-y-1">
          <h3 class="font-display font-bold text-lg leading-snug text-softWhite"><a href="${href}" class="mt-tile__link">${esc(s.name)}</a></h3>
          <p class="text-sm text-softWhite/70">${esc(s.hook)}</p>
        </div>
        <ul class="flex flex-wrap gap-1.5">${s.skills.slice(0, 3).map(k => `<li class="mt-tag !text-[10px]">${esc(k)}</li>`).join('')}<li class="mt-tag !text-[10px]">+${s.skills.length - 3} more</li></ul>
        <div class="mt-auto flex items-center justify-between gap-3 pt-1 relative z-[1]">
          ${isFree(s.id)
            ? `<a href="${href}" class="font-mono text-[11px] uppercase tracking-wider text-industrialSage hover:text-softWhite"><s>${money(prod.wasPrice)}</s> <span class="text-industrialLime">FREE</span> · Explore collection →</a>
          <a href="${href}" class="mt-btn mt-btn--sm shrink-0">Download FREE</a>`
            : `<a href="${href}" class="font-mono text-[11px] uppercase tracking-wider text-industrialSage hover:text-softWhite">From <span data-price-of="${s.id}">${money(prod.price)}</span> · Explore collection →</a>
          <button type="button" data-add="${s.id}" class="mt-btn mt-btn--sm shrink-0">Add to cart</button>`}
        </div>
      </div>
    </article>`;
  };

  const buyBox = (big = false) => `
    <div class="mt-plate p-7 sm:p-8 space-y-5 border-industrialLime/40">
      <div class="flex items-center justify-between gap-3"><span class="mt-pill mt-pill--accent !py-1 !px-3 !text-[10px]">Best value</span><span class="mt-label">Save ${saving}%</span></div>
      <div class="flex items-baseline gap-3 flex-wrap"><span class="font-display font-bold ${big ? 'text-6xl' : 'text-5xl'} text-softWhite" data-price-of="${bundle.id}">${money(bundle.price)}</span><s class="font-mono text-sm text-industrialSage">${money(SKILL_BUNDLE.was)}</s><span class="mt-label">one-time</span></div>
      <p class="text-softWhite/80">100+ skills. All industries. One payment. Yours to keep.</p>
      <button type="button" data-buy="${bundle.id}" class="w-full mt-btn mt-btn--primary">Unlock all 100+ skills →</button>
      <a href="#collections" class="block text-center font-mono text-[11px] uppercase tracking-wider text-industrialSage hover:text-softWhite">Or explore individual industry collections from ${money(SKILL_PRICE)}</a>
    </div>`;

  const steps = [
    ['i-grid', 'Explore', 'Find your skills', 'Pick your industry, or take every collection in one go.'],
    ['i-down', 'Download', 'Get your files', 'Your SKILL.md files are in your account the moment you pay.'],
    ['i-prompt', 'Activate', 'Equip your AI', 'Add them to Claude, ChatGPT, Gemini or your agent. Done in minutes.'],
  ];

  return `${crumb('Market', '/#market', 'AI Skills')}

    <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-16 border-b border-softWhite/10">
      <div class="lg:col-span-7 space-y-6">
        <span class="mt-pill">${ico('i-prompt', 'ico text-industrialLime')}100+ specialised AI skills</span>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Stop chatting with AI.<br><span class="text-industrialLime">Start giving it skills.</span></h1>
        <p class="text-lg sm:text-xl text-softWhite/75 max-w-xl">Unlock its full potential. Give your AI the knowledge, workflows and specialised capabilities of a real expert, so it does the work instead of just talking about it.</p>
        <p class="text-base font-semibold text-industrialLime max-w-xl">${freeSets.map(s => esc(s.name)).join(' and ')}: download for FREE. Every other industry is one payment, yours to keep.</p>
        <ul class="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-wider text-industrialSage">
          ${['Research-backed', 'Professionally curated', 'Multi-platform', 'Ready to use'].map(tick).join('')}
        </ul>
      </div>
      <div class="lg:col-span-5">
  <div class="mt-media relative max-w-none" style="aspect-ratio:16/9"><img src="/media/store/${bundle.id}-1-800.webp" srcset="/media/store/${bundle.id}-1-800.webp 800w, /media/store/${bundle.id}-1.webp 1600w" sizes="(min-width: 1024px) 600px, 100vw" alt="Complete AI Skills Collection: ${SKILL_LABEL} skills across ${SKILL_SETS.length} industries" class="w-full h-full object-cover" /></div>
        <div class="mt-6 space-y-3">
          <a href="#collections" class="w-full mt-btn mt-btn--primary">Download 2 collections FREE →</a>
          <p class="text-sm text-industrialSage">Content Creation and Ecommerce &amp; Retail are free. Every other industry is one payment, yours to keep.</p>
        </div>
      </div>
    </section>

    <section class="py-16 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div class="lg:col-span-5 space-y-5">
        <span class="mt-label text-industrialLime block">Give AI a speciality</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Don't settle for generic answers.</h2>
        <p class="text-softWhite/75">Out of the box, AI knows a little about everything. A skill gives it the playbook of someone who does the job every day: the right questions, the right steps, the right checks. Equip your AI with skills designed for real-world tasks.</p>
      </div>
      <div class="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="mt-well p-6 space-y-3">
          <span class="mt-label">Generic AI</span>
          <p class="text-sm text-softWhite/60 italic">"Here are some general tips for improving your Meta ads: test different creatives, refine your audience…"</p>
          <ul class="space-y-1.5 text-xs text-softWhite/60">${['Vague, one-size-fits-all', 'Skips the questions that matter', 'You still do the thinking'].map(t => `<li class="flex items-center gap-2">${ico('i-close', 'ico text-industrialSage')}${t}</li>`).join('')}</ul>
        </div>
        <div class="mt-plate p-6 space-y-3 border-industrialLime/40">
          <span class="mt-label text-industrialLime">AI with a GRIT skill</span>
          <p class="text-sm text-softWhite/85">"Your CPM rose 38% while CTR held, so this is an auction problem, not a creative one. Check frequency on these two ad sets first, then…"</p>
          <ul class="space-y-1.5 text-xs text-softWhite/85">${['Works through a proven method', 'Asks for the data it needs', 'Checks its own output'].map(tick).join('')}</ul>
        </div>
      </div>
    </section>

    <section id="collections" class="py-16 border-b border-softWhite/10 scroll-mt-24">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div class="space-y-3 max-w-2xl">
          <span class="mt-label text-industrialLime block">${SKILL_SETS.length} industry collections</span>
          <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Explore AI skills by industry.</h2>
          <p class="text-softWhite/75">Each collection is a complete specialist toolkit for one industry. Start with the one you need.</p>
        </div>
        <span class="font-mono text-xs uppercase tracking-wider text-industrialSage">${SKILL_LABEL} skills · ${money(SKILL_PRICE)} each collection</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${[...freeSets, ...SKILL_SETS.filter(s => !isFree(s.id))].map(tile).join('')}</div>
    </section>

    <section class="py-16 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">How it works</span>
      <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite mb-8">Three steps to a smarter AI.</h2>
      <ol class="grid grid-cols-1 md:grid-cols-3 gap-4">${steps.map(([i, k, t, d], n) => `
        <li class="mt-well p-6 space-y-3"><div class="flex items-center justify-between"><span class="mt-key !w-11 text-industrialLime">${ico(i)}</span><span class="font-mono text-xs text-industrialSage">0${n + 1}</span></div>
          <span class="mt-label block">${k}</span><h3 class="font-display font-bold text-xl text-softWhite">${t}</h3><p class="text-sm text-softWhite/70">${d}</p></li>`).join('')}
      </ol>
    </section>

    <div class="pt-10">${passStrip({ ico })}</div>

    <section class="py-16 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-4"><h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">Questions</h2></div>
      <div class="lg:col-span-8 space-y-3">${SKILLS_FAQ.map(([q, a], i) => `
        <details class="mt-faq mt-well p-5"${i === 0 ? ' open' : ''}><summary><h3 class="font-display font-bold text-softWhite text-base">${esc(q)}</h3></summary><p class="text-sm sm:text-base text-softWhite/75 leading-relaxed pt-3">${esc(a)}</p></details>`).join('')}
      </div>
    </section>

    ${starter ? `<section class="pt-10 mt-row justify-between flex-col sm:flex-row items-start sm:items-center">
      <div><h2 class="font-display font-bold text-base text-softWhite">Not ready yet? Start free.</h2><p class="text-sm text-softWhite/70">${esc(starter.summary)}</p></div>
      <a href="${productHref(starter)}" class="mt-btn mt-btn--sm shrink-0">Get the ${esc(starter.title)} →</a>
    </section>` : ''}

    <section class="py-20 text-center space-y-6">
      <h2 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Your AI has the intelligence.<br><span class="text-industrialLime">Give it the skills.</span></h2>
      <div class="flex flex-col sm:flex-row gap-3 justify-center">
        <button type="button" data-buy="${bundle.id}" class="mt-btn mt-btn--primary">Unlock Complete Collection · ${money(bundle.price)} →</button>
        <a href="#collections" class="mt-btn">Explore collections</a>
      </div>
    </section>

    <section class="py-16 border-t border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div class="lg:col-span-7 space-y-5">
        <span class="mt-label text-industrialLime block">Want everything? Boost your business.</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Get the best outcome from your AI agent.</h2>
        <p class="text-lg text-softWhite/80">Download all ${SKILL_LABEL} skills across ${SKILL_SETS.length} industries for just ${money(SKILL_BUNDLE.price)}. Yours to keep forever.</p>
        <ul class="space-y-2.5 text-softWhite/85">${[`${SKILL_LABEL} specialised AI skills`, `All ${SKILL_SETS.length} industry collections`, 'One-time payment', 'Permanent access to purchased files', 'Works with Claude, ChatGPT, Gemini and more'].map(tick).join('')}</ul>
      </div>
      <div class="lg:col-span-5">${buyBox(true)}</div>
    </section>

    <section class="pt-4">
      <span class="mt-label block mb-4">More in the market</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${miniTiles(STORE, '/market', 'ai-skills')}
      </div>
    </section>`;
}
