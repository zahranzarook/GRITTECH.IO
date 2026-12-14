// /market/ai-workflows/: the AI Workflows landing page (its own layout, like AI Skills).
// Content comes from src/ai-workflows.js; products and prices from src/data.js (live prices sync in src/page.js).
import { WORKFLOW_PACKS, WORKFLOW_BUNDLE, WORKFLOW_COUNT, PACK_PRICE, FREE_PACK_IDS, packProductId } from '../src/ai-workflows.js';

const money = n => `$${Number(n).toFixed(2)}`;
const isFree = id => FREE_PACK_IDS.includes(id);
const freePacks = FREE_PACK_IDS.map(id => WORKFLOW_PACKS.find(p => p.id === id));
const saving = Math.round((1 - WORKFLOW_BUNDLE.price / WORKFLOW_BUNDLE.was) * 100);

export const WORKFLOWS_FAQ = [
  ['What is an n8n workflow?', 'n8n is an automation tool that connects your apps (Gmail, Google Sheets, your calendar, Twilio, Shopify, Slack and hundreds more) and runs steps for you. A workflow is one automation, saved as a file. Ours are already built: you import the file and it appears in n8n, ready to set up.'],
  ['How long does setup take?', 'Fill in one Settings node (your sheet, email, phone number), then connect each account n8n asks for. Each workflow has a step-by-step guide and a test run on sample data, so you see it work before it touches a real customer.'],
  ['Do I need n8n?', 'Yes. The workflows run in n8n Cloud or a self-hosted n8n, which you can run on your own server for free. They are plain n8n JSON files, so nothing is locked to us.'],
  ['Which AI do they use?', 'Every workflow comes in two versions: one with OpenAI (swap in Claude or Gemini in one click) and one with a local model through Ollama, so your data can stay on your own machine. Some workflows need no AI at all.'],
  ['Are my keys or data in the files?', 'No. The files contain no keys, passwords or accounts. You connect your own accounts inside n8n, and they stay there.'],
  ['Can you set it up for me?', 'Yes. Our AI and automation team can install the workflows, connect your accounts and adapt them to how you work. Start a project and tell us your industry.'],
  ['Is it a one-time payment?', `Yes. Each industry pack is ${money(PACK_PRICE)} once, and the complete collection is ${money(WORKFLOW_BUNDLE.price)} once. The files you buy are yours to keep.`],
];

export function workflowsBody({ ico, esc, crumb, passStrip, miniTiles, STORE, productHref, PRODUCTS }) {
  const p = id => PRODUCTS.find(x => x.id === id);
  const bundle = p(WORKFLOW_BUNDLE.id);
  const tick = t => `<li class="flex items-center gap-2">${ico('i-check', 'ico text-industrialLime')}${esc(t)}</li>`;
  const ordered = [...freePacks, ...WORKFLOW_PACKS.filter(w => !isFree(w.id))];
  const others = PRODUCTS.filter(x => x.cat === 'files' && x.id !== bundle.id && !x.id.startsWith('ai-workflows-'));

  const tile = w => {
    const prod = p(packProductId(w.id)), href = productHref(prod), id = prod.id;
    return `<article class="mt-tile mt-plate mt-lift p-1.5 flex flex-col gap-2">
      <a href="${href}" class="mt-media relative block" style="aspect-ratio:16/9" tabindex="-1" aria-hidden="true">
        <img src="/media/store/${id}-1-800.webp" srcset="/media/store/${id}-1-800.webp 800w, /media/store/${id}-1.webp 1600w" sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" alt="" loading="lazy" decoding="async" class="w-full h-full object-cover" />
      </a>
      <div class="px-2.5 pb-2.5 pt-1 flex flex-col gap-3 flex-1">
        <span class="mt-label text-industrialLime">${w.workflows.length} ready-to-run workflows</span>
        <div class="space-y-1">
          <h3 class="font-display font-bold text-lg leading-snug text-softWhite"><a href="${href}" class="mt-tile__link">${esc(w.name)}</a></h3>
          <p class="text-sm text-softWhite/70">${esc(w.hook)}</p>
        </div>
        <ul class="flex flex-wrap gap-1.5">${w.workflows.slice(0, 3).map(k => `<li class="mt-tag !text-[10px]">${esc(k)}</li>`).join('')}<li class="mt-tag !text-[10px]">+${w.workflows.length - 3} more</li></ul>
        <div class="mt-auto flex items-center justify-between gap-3 pt-1 relative z-[1]">
          ${isFree(w.id)
            ? `<a href="${href}" class="font-mono text-[11px] uppercase tracking-wider text-industrialSage hover:text-softWhite"><s>${money(prod.wasPrice)}</s> <span class="text-industrialLime">FREE</span> · See the workflows →</a>
          <a href="${href}" class="mt-btn mt-btn--sm shrink-0">Download FREE</a>`
            : `<a href="${href}" class="font-mono text-[11px] uppercase tracking-wider text-industrialSage hover:text-softWhite"><span data-price-of="${id}">${money(prod.price)}</span> · See the workflows →</a>
          <button type="button" data-add="${id}" class="mt-btn mt-btn--sm shrink-0">Add to cart</button>`}
        </div>
      </div>
    </article>`;
  };

  const buyBox = (big = false) => `
    <div class="mt-plate p-7 sm:p-8 space-y-5 border-industrialLime/40">
      <div class="flex items-center justify-between gap-3"><span class="mt-pill mt-pill--accent !py-1 !px-3 !text-[10px]">Best value</span><span class="mt-label">Save ${saving}%</span></div>
      <div class="flex items-baseline gap-3 flex-wrap"><span class="font-display font-bold ${big ? 'text-6xl' : 'text-5xl'} text-softWhite" data-price-of="${bundle.id}">${money(bundle.price)}</span><s class="font-mono text-sm text-industrialSage">${money(WORKFLOW_BUNDLE.was)}</s><span class="mt-label">one-time</span></div>
      <p class="text-softWhite/80">${WORKFLOW_COUNT} workflows. ${WORKFLOW_PACKS.length} industries. One payment. Yours to keep.</p>
      <button type="button" data-buy="${bundle.id}" class="w-full mt-btn mt-btn--primary">Get all ${WORKFLOW_COUNT} workflows →</button>
      <a href="#packs" class="block text-center font-mono text-[11px] uppercase tracking-wider text-industrialSage hover:text-softWhite">Or pick one industry for ${money(PACK_PRICE)}</a>
    </div>`;

  const inside = [
    ['i-file', 'The workflow, built', 'An n8n file you import in one click. Every node, prompt and rule is already in place.'],
    ['i-auto', 'Cloud or local AI', 'An OpenAI version (Claude or Gemini in one swap) and a local Ollama version.'],
    ['i-grid', 'One Settings node', 'Your sheet, email, numbers and options in one place. No digging through nodes.'],
    ['i-check', 'Test before it’s live', 'Sample data and a test run, so you see the result before a customer does.'],
    ['i-prompt', 'Step-by-step guide', 'Which accounts to connect, how to set them up and what the test should show.'],
    ['i-down', 'Diagram + sheet template', 'See the flow at a glance. Sheet templates come with the columns already named.'],
  ];
  const steps = [
    ['i-grid', 'Pick', 'Choose your industry', 'One pack for your business, or every industry in one go.'],
    ['i-down', 'Import', 'Drop it into n8n', 'Import the file, fill in one Settings node and connect your accounts.'],
    ['i-auto', 'Run', 'Let it work', 'Test it on the sample data, switch it on, and get back to your day.'],
  ];
  const examples = WORKFLOW_PACKS.slice(0, 6).map(w => [w.name.split(/,| &/)[0], w.workflows[0]]);

  return `${crumb('Market', '/#market', 'AI Workflows')}

    <section class="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center pb-16 border-b border-softWhite/10">
      <div class="lg:col-span-7 space-y-6">
        <span class="mt-pill">${ico('i-auto', 'ico text-industrialLime')}${WORKFLOW_COUNT} ready-to-run AI automations</span>
        <h1 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Stop doing the busywork.<br><span class="text-industrialLime">Import the workflow.</span></h1>
        <p class="text-lg sm:text-xl text-softWhite/75 max-w-xl">Slow replies, missed calls, no-shows and evening admin cost you customers. Pick your industry, import the ready-made n8n workflows, connect your accounts, and they handle it for you every day.</p>
        <p class="text-base font-semibold text-industrialLime max-w-xl">${freePacks.map(w => esc(w.name)).join(' and ')}: download for FREE. Every other industry is ${money(PACK_PRICE)}, yours to keep.</p>
        <ul class="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-wider text-industrialSage">
          ${['Already built', 'Tested in n8n', 'Cloud or local AI', 'Setup guide included'].map(tick).join('')}
        </ul>
      </div>
      <div class="lg:col-span-5">
        <div class="mt-media relative max-w-none" style="aspect-ratio:16/9"><img src="/media/store/${bundle.id}-1-800.webp" srcset="/media/store/${bundle.id}-1-800.webp 800w, /media/store/${bundle.id}-1.webp 1600w" sizes="(min-width: 1024px) 600px, 100vw" alt="Complete AI Workflows Collection: ${WORKFLOW_COUNT} n8n workflows across ${WORKFLOW_PACKS.length} industries" class="w-full h-full object-cover" /></div>
        <div class="mt-6 space-y-3">
          <a href="#packs" class="w-full mt-btn mt-btn--primary">Download ${freePacks.length} packs FREE →</a>
          <p class="text-sm text-industrialSage">${freePacks.map(w => esc(w.name)).join(' and ')} are free. Or get all ${WORKFLOW_COUNT} workflows for ${money(WORKFLOW_BUNDLE.price)}.</p>
        </div>
      </div>
    </section>

    <section class="py-16 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div class="lg:col-span-5 space-y-5">
        <span class="mt-label text-industrialLime block">The problem isn't effort</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Customers don't wait until you're free.</h2>
        <p class="text-softWhite/75">The enquiry lands while you're on a job. The reminder never goes out. The follow-up slips to next week. None of it is hard, there's just too much of it. A workflow does it the moment it's needed, every time, and tells you only when you're needed.</p>
      </div>
      <div class="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="mt-well p-6 space-y-3">
          <span class="mt-label">Doing it by hand</span>
          <p class="text-sm text-softWhite/60 italic">A buyer fills in your form at 9pm. You see it at 10 the next morning. By then they've booked a viewing with the agent who replied first.</p>
          <ul class="space-y-1.5 text-xs text-softWhite/60">${['Replies when you get to them', 'Missed calls go to voicemail', 'Follow-ups forgotten'].map(t => `<li class="flex items-center gap-2">${ico('i-close', 'ico text-industrialSage')}${t}</li>`).join('')}</ul>
        </div>
        <div class="mt-plate p-6 space-y-3 border-industrialLime/40">
          <span class="mt-label text-industrialLime">With a GRIT workflow</span>
          <p class="text-sm text-softWhite/85">9:01pm: the lead is scored, saved to your sheet and has a personal reply in their inbox. Your phone shows: “Hot lead, call them.”</p>
          <ul class="space-y-1.5 text-xs text-softWhite/85">${['Every lead answered straight away', 'Missed calls texted back', 'Follow-ups sent on schedule'].map(tick).join('')}</ul>
        </div>
      </div>
    </section>

    <section class="py-16 border-b border-softWhite/10 space-y-8">
      <div class="max-w-2xl space-y-3">
        <span class="mt-label text-industrialLime block">Skip the build</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Your industry? It's already built.</h2>
        <p class="text-softWhite/75">Building an automation from a blank canvas means learning nodes, writing prompts and testing edge cases. We did that part. Each pack is the set of automations a business in that industry actually runs.</p>
      </div>
      <ul class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${examples.map(([ind, wf]) => `
        <li class="mt-row"><span class="mt-key !w-11 shrink-0 text-industrialLime">${ico('i-auto')}</span><span><span class="mt-label block">${esc(ind)}?</span><span class="font-display font-bold text-softWhite">${esc(wf)}</span></span></li>`).join('')}
      </ul>
    </section>

    <section id="packs" class="py-16 border-b border-softWhite/10 scroll-mt-24">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div class="space-y-3 max-w-2xl">
          <span class="mt-label text-industrialLime block">${WORKFLOW_PACKS.length} industry packs</span>
          <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Find the workflows for your business.</h2>
          <p class="text-softWhite/75">Each pack is the full set of automations for one industry, built and tested. Start with the one you need.</p>
        </div>
        <span class="font-mono text-xs uppercase tracking-wider text-industrialSage">${WORKFLOW_COUNT} workflows · ${money(PACK_PRICE)} each pack</span>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${ordered.map(tile).join('')}</div>
    </section>

    <section class="py-16 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">In every workflow</span>
      <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite mb-8">Everything you need to run it.</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${inside.map(([i, t, d]) => `
        <div class="mt-well p-6 space-y-3"><span class="mt-key !w-11 text-industrialLime">${ico(i)}</span><h3 class="font-display font-bold text-lg text-softWhite">${t}</h3><p class="text-sm text-softWhite/70">${d}</p></div>`).join('')}
      </div>
    </section>

    <section class="py-16 border-b border-softWhite/10">
      <span class="mt-label text-industrialLime block mb-3">How it works</span>
      <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite mb-8">Three steps to a business that follows up.</h2>
      <ol class="grid grid-cols-1 md:grid-cols-3 gap-4">${steps.map(([i, k, t, d], n) => `
        <li class="mt-well p-6 space-y-3"><div class="flex items-center justify-between"><span class="mt-key !w-11 text-industrialLime">${ico(i)}</span><span class="font-mono text-xs text-industrialSage">0${n + 1}</span></div>
          <span class="mt-label block">${k}</span><h3 class="font-display font-bold text-xl text-softWhite">${t}</h3><p class="text-sm text-softWhite/70">${d}</p></li>`).join('')}
      </ol>
      <div class="mt-row !items-start flex-col sm:flex-row sm:!items-center gap-4 border-industrialLime/30 mt-6">
        <div class="flex-1"><h3 class="font-display font-bold text-softWhite text-base">Rather have it done for you?</h3>
          <p class="text-sm text-softWhite/70">You still connect your own accounts, and that part is yours. If you'd rather not, our AI and automation team sets the workflows up and adapts them to how you work.</p></div>
        <a href="/services/ai-automation/" class="mt-btn mt-btn--sm shrink-0">Set it up for me →</a>
      </div>
    </section>

    <div class="pt-10">${passStrip({ ico })}</div>

    <section class="py-16 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-4"><h2 class="mt-h2 text-2xl sm:text-3xl text-softWhite">Questions</h2></div>
      <div class="lg:col-span-8 space-y-3">${WORKFLOWS_FAQ.map(([q, a], i) => `
        <details class="mt-faq mt-well p-5"${i === 0 ? ' open' : ''}><summary><h3 class="font-display font-bold text-softWhite text-base">${esc(q)}</h3></summary><p class="text-sm sm:text-base text-softWhite/75 leading-relaxed pt-3">${esc(a)}</p></details>`).join('')}
      </div>
    </section>

    <section class="py-20 text-center space-y-6 border-b border-softWhite/10">
      <h2 class="mt-h1 text-4xl sm:text-6xl text-softWhite">You run the business.<br><span class="text-industrialLime">Let the workflows run the busywork.</span></h2>
      <div class="flex flex-col sm:flex-row gap-3 justify-center">
        <button type="button" data-buy="${bundle.id}" class="mt-btn mt-btn--primary">Get all ${WORKFLOW_COUNT} workflows · ${money(bundle.price)} →</button>
        <a href="#packs" class="mt-btn">Explore packs</a>
      </div>
    </section>

    <section class="py-16 border-b border-softWhite/10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
      <div class="lg:col-span-7 space-y-5">
        <span class="mt-label text-industrialLime block">Run more than one business? Or build for clients?</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Get every workflow.</h2>
        <p class="text-lg text-softWhite/80">All ${WORKFLOW_COUNT} workflows across ${WORKFLOW_PACKS.length} industries for ${money(WORKFLOW_BUNDLE.price)}. Use them for your own business and in work you do for clients.</p>
        <ul class="space-y-2.5 text-softWhite/85">${[`${WORKFLOW_COUNT} ready-to-run n8n workflows`, `All ${WORKFLOW_PACKS.length} industry packs`, 'OpenAI, Claude, Gemini or local Ollama', 'One-time payment', 'Free updates'].map(tick).join('')}</ul>
      </div>
      <div class="lg:col-span-5">${buyBox(true)}</div>
    </section>
${others.length ? `
    <section class="pt-16">
      <span class="mt-label block mb-4">Also in AI Workflows</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${others.map(o => `
        <a href="${productHref(o)}" class="mt-row mt-lift"><span class="mt-key !w-11 shrink-0 text-industrialLime">${ico('i-file')}</span>
          <span><span class="font-display font-bold text-softWhite block">${esc(o.title)}</span><span class="text-sm text-softWhite/70">${esc(o.summary)}</span></span><span class="ml-auto mt-tile__arrow" aria-hidden="true">→</span></a>`).join('')}
      </div>
    </section>` : ''}

    <section class="pt-10">
      <span class="mt-label block mb-4">More in the market</span>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">${miniTiles(STORE, '/market', 'ai-workflows')}
      </div>
    </section>`;
}
