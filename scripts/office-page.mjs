// GRIT AI Office launch page (/products/grit-ai-office/): a long, scroll-told product story.
// Screens are real (from our own office, cropped to the app). Behaviour lives in src/office.js, styles under .ofc- in src/main.css.
const M = '/media/products/grit-ai-office';
const shot = (name, alt, cls = '') =>
  `<img src="${M}/${name}.webp" srcset="${M}/${name}-800.webp 800w, ${M}/${name}.webp 1480w" sizes="(min-width: 1024px) 50vw, 100vw" alt="${alt}" loading="lazy" decoding="async" class="${cls}" />`;

const CHAPTERS = [
  ['talk', '01', 'Say "Hey GRIT".',
    'Your office has a front desk. Talk or type to your assistant like you would to a colleague: "research this", "write that", "summarise my email". It answers out loud, and it knows what the whole team is up to.',
    ['Voice in, voice out', 'Wake word', 'Knows your brands'],
    'Your assistant, ready when you are.'],
  ['office', '02', 'Watch your team work.',
    'This is the fun part. Your bots sit at real desks in a little 3D office. They type, grab a coffee, walk to the meeting table. Tap anyone to give them a job. Throw a pizza party when they\'ve earned it.',
    ['3D isometric office', 'Tap to run', 'Pizza party (yes, really)'],
    'The office, live. Every desk is a bot.'],
  ['team', '03', 'One job each. Then they pass it on.',
    'Every bot does one thing well: research, write, polish, check, edit video, read your inbox. Chain them with "hand off to" and they work like a relay team. Put them on a schedule and the work is waiting for you at 5 pm.',
    ['Hand-offs', 'Schedules', 'Run one or the whole team'],
    'A team chain: research → polish → review → video.'],
  ['hire', '04', 'Hire anyone. In plain English.',
    'Need a new team member? Tap Hire, give them a name, pick a look and choose a job, or just describe it: "check my competitors\' prices every Monday and send me a short report". They work it out step by step, with web search and real files. No code, no setup.',
    ['Pick an avatar', 'Ready-made jobs', 'Or describe your own'],
    'New hire: name, avatar, job. That\'s it.'],
  ['meeting', '05', 'Call a team meeting.',
    'Ask one question and everyone answers in turn, each from their own job. Want just one opinion? Start with @name. It\'s the stand-up you never have to sit through.',
    ['Everyone replies in turn', '@mention one bot'],
    'Team meeting mode. Everyone gets a say.'],
  ['engine', '06', 'Runs on your computer.',
    'No cloud office, no per-message bill. The AI runs locally on your own machine, and your files stay there too. On first launch the app checks your computer and sets up the best free AI model for it. Want more speed? Add your own free Gemini or Groq key. Totally optional.',
    ['Local AI model', 'Private by default', 'Optional free boost keys'],
    'Status check: local model running, everything installed.'],
  ['voice', '07', 'Make it yours.',
    'Name your office. Name your bots. Pick a look (Matte, Glass or Light), choose a voice and give every hire their own 3D avatar. It\'s your company. Run it your way.',
    ['3 themes', 'Your names', 'Avatars for every hire'],
    'Themes and voice, a click away.'],
];

const DAY = [
  ['09:00', 'Researcher', 'Finds what\'s new in your industry and writes up the 5 things that matter.'],
  ['10:30', 'Writer', 'Turns that into a post, a newsletter and three captions, in your brand voice.'],
  ['12:00', 'Inbox Assistant', 'Reads your email and flags the two that actually need you.'],
  ['14:00', 'Video Editor', 'Cuts a short video from the script, with scenes and captions.'],
  ['16:00', 'Data & Sheets', 'Updates the tracker and saves a clean Excel report.'],
  ['17:00', 'Manager', 'Checks everyone\'s work, fixes the weak bits and tells you what\'s done.'],
];

const STAFF = [
  ['i-user', 'Manager', 'Hands out work, checks quality, runs the meetings.'],
  ['i-globe', 'Researcher', 'Searches the web and brings back sources.'],
  ['i-file', 'Writer', 'Posts, articles, scripts, emails, proposals.'],
  ['i-grid', 'Planner', 'Content calendars and to-do lists.'],
  ['i-mail', 'Inbox Assistant', 'A daily summary of your email.'],
  ['i-theme', 'Data & Sheets', 'Excel files, tables and simple reports.'],
  ['i-shape', 'Creative Director', 'Ideas, briefs, captions and image prompts.'],
  ['i-film', 'Video Editor', 'Turns a script into a finished video.'],
  ['i-voice', 'Customer Support', 'Drafts replies and FAQs from your own docs.'],
];

const PERKS = [
  ['One-click install', 'Download, open, done. No terminal, no setup weekend.'],
  ['AI bots that get work done', 'Real files in your folders, not just chat replies.'],
  ['Hire new bots anytime', 'Describe the job in plain English. A new bot moves in.'],
  ['A little AI office on your laptop', 'Mac or Windows. It lives on your computer.'],
  ['Automate the boring stuff', 'Schedules, hand-offs, daily reports, inbox summaries.'],
  ['Get hours back', 'Every single week. Spend them on the work only you can do.'],
];

const FAQ = [
  ['Do I need to know how to code?', 'No. You talk to it, tap buttons and describe jobs in plain English.'],
  ['Will my computer handle it?', 'It checks your machine on first launch and picks an AI model that fits. 16 GB of memory is the sweet spot; smaller computers get a lighter model.'],
  ['Is my data private?', 'The AI runs on your computer and your files stay in your folders. Online extras like web search or boost keys only work if you switch them on.'],
  ['Mac or Windows?', 'Both. You download it straight from grittech.io.'],
];

export function officeBody({ esc, ico }) {
  const chapters = CHAPTERS.map(([img, n, h, p, tags, cap], i) => `
        <article class="ofc-chapter" data-chapter="${i}">
          <span class="ofc-chapter__num font-mono">${n}</span>
          <h3 class="mt-h2 text-3xl sm:text-4xl text-softWhite">${esc(h)}</h3>
          <p class="text-base sm:text-lg text-softWhite/75 leading-relaxed">${esc(p)}</p>
          <ul class="flex flex-wrap gap-2">${tags.map(t => `<li class="mt-tag">${esc(t)}</li>`).join('')}</ul>
          <figure class="ofc-chapter__shot lg:hidden">${shot(img, cap)}<figcaption>${esc(cap)}</figcaption></figure>
        </article>`).join('');

  const stack = CHAPTERS.map(([img, , , , , cap], i) => `
            <figure class="ofc-stage__shot${i === 0 ? ' is-on' : ''}" data-shot="${i}">${shot(img, cap)}<figcaption>${esc(cap)}</figcaption></figure>`).join('');

  return `
    <section class="ofc-hero">
      <div class="ofc-hero__text">
        <div class="flex flex-wrap items-center justify-center gap-2 ofc-in" style="--d:0ms">
          <span class="mt-pill">${ico('i-office', 'ico text-industrialLime')}GRIT Flagship</span>
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>Coming very soon</span>
        </div>
        <h1 class="mt-h1 ofc-hero__title text-softWhite ofc-in" style="--d:80ms">Your own little AI office.<br><span class="text-industrialLime">Inside your laptop.</span></h1>
        <p class="ofc-hero__lede text-softWhite/75 ofc-in" style="--d:160ms">Meet GRIT AI Office: a team of AI bots that live on your computer, sit at their own desks and actually get your work done. Research, writing, video, email, reports. You just tell them what you need.</p>
        <div class="flex flex-wrap justify-center gap-3 ofc-in" style="--d:240ms">
          <a href="#notify" class="mt-btn mt-btn--primary" data-office-notify>Notify me at launch →</a>
          <a href="#tour" class="mt-btn">See it in action</a>
        </div>
      </div>
      <div class="ofc-hero__stage" data-hero-stage>
        <div class="mt-window ofc-hero__window">
          <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">GRIT AI Office · The office</span></div>
          <img src="${M}/office.webp" srcset="${M}/office-800.webp 800w, ${M}/office.webp 1480w" sizes="(min-width: 1024px) 70vw, 100vw" alt="GRIT AI Office: a 3D isometric office where each AI bot works at its own desk" fetchpriority="high" decoding="async" />
        </div>
      </div>
    </section>

    <section class="ofc-stats">
      ${[['9', 'AI staff from day one'], ['1', 'click to install'], ['0', 'per-message fees'], ['100%', 'on your computer']].map(([n, t], i) => `
      <div class="ofc-stat mt-well ofc-in" style="--d:${i * 80}ms"><span class="ofc-stat__n font-display text-softWhite">${n}</span><span class="text-sm text-softWhite/65">${t}</span></div>`).join('')}
    </section>

    <section class="ofc-intro ofc-in">
      <span class="mt-label text-industrialLime block mb-4">The idea</span>
      <p class="ofc-big font-display text-softWhite">Most AI tools are a chat box. You ask, it answers, and <span class="text-softWhite/45">you still do the rest.</span> GRIT AI Office is different: it's a whole team. <span class="text-industrialLime">They take the job, pass it along and hand you finished files.</span></p>
    </section>

    <section id="tour" class="ofc-tour">
      <div class="ofc-tour__head ofc-in">
        <span class="mt-label text-industrialLime block mb-3">A quick tour</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Take a walk around the office.</h2>
        <p class="text-sm text-industrialSage mt-3">Real screens from our own office at GRIT. Your bots get your names.</p>
      </div>
      <div class="ofc-tour__grid">
        <div class="ofc-tour__chapters">${chapters}
        </div>
        <div class="ofc-stage hidden lg:block" aria-hidden="true">
          <div class="ofc-stage__sticky">
            <div class="mt-window ofc-stage__window">
              <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">GRIT AI Office</span>
                <span class="ofc-stage__dots">${CHAPTERS.map((_, i) => `<b data-dot="${i}"${i === 0 ? ' class="is-on"' : ''}></b>`).join('')}</span></div>
              <div class="ofc-stage__frame">${stack}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="ofc-day">
      <div class="ofc-in max-w-2xl">
        <span class="mt-label text-industrialLime block mb-3">A day at your AI office</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">You grab a coffee. They clock in.</h2>
        <p class="text-softWhite/70 mt-4">Set it up once. Here's what an ordinary Tuesday could look like.</p>
      </div>
      <ol class="ofc-day__line">${DAY.map(([t, who, what], i) => `
        <li class="ofc-day__item ofc-in" style="--d:${(i % 3) * 90}ms">
          <span class="ofc-day__time font-mono">${t}</span>
          <div class="mt-plate ofc-day__card"><span class="font-display font-bold text-softWhite">${esc(who)}</span><p class="text-sm text-softWhite/70">${esc(what)}</p></div>
        </li>`).join('')}
      </ol>
      <p class="ofc-in text-softWhite/80 mt-8 text-lg">And at 5:01 pm you open one folder and it's all there. <span class="text-industrialLime">That's the job.</span></p>
    </section>

    <section class="ofc-staff">
      <div class="ofc-in flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div class="max-w-2xl">
          <span class="mt-label text-industrialLime block mb-3">Your starter team</span>
          <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Nine bots, hired on day one.</h2>
          <p class="text-softWhite/70 mt-4">They come pre-installed and ready to work. Rename them, give them a new look, change what they do.</p>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${STAFF.map(([ic, role, what], i) => `
        <div class="mt-row ofc-in" style="--d:${(i % 3) * 70}ms">
          <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico(ic)}</span>
          <span><span class="font-display font-bold text-softWhite block">${esc(role)}</span><span class="text-xs text-softWhite/65">${esc(what)}</span></span>
        </div>`).join('')}
        <div class="mt-row ofc-hire ofc-in sm:col-span-2 lg:col-span-3" style="--d:120ms">
          <span class="mt-key !w-11 shrink-0 text-industrialLime font-display text-xl">+</span>
          <span><span class="font-display font-bold text-softWhite block">New hire: any job you can describe</span><span class="text-xs text-softWhite/65">"Find 20 local cafés that need a website and draft an intro email for each." Done. You just hired someone.</span></span>
        </div>
      </div>
    </section>

    <section class="ofc-faq">
      <span class="mt-label text-industrialLime block mb-6 ofc-in">Good questions</span>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${FAQ.map(([q, a], i) => `
        <div class="mt-well p-5 space-y-2 ofc-in" style="--d:${(i % 2) * 80}ms"><h3 class="font-display font-bold text-softWhite">${esc(q)}</h3><p class="text-sm text-softWhite/70">${esc(a)}</p></div>`).join('')}
      </div>
    </section>

    <section id="trial" class="ofc-launch" data-office-trial>
      <div class="ofc-launch__inner mt-plate">
        <div class="ofc-launch__copy">
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>Free for 7 days</span>
          <h2 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Try the whole office.<br><span class="text-industrialLime">Free for a week.</span></h2>
          <p class="text-softWhite/75 text-lg">Download GRIT AI Office for Mac or Windows and use everything for 7 days. Your free trial key appears right here, and we email you a copy.</p>
          <ul class="ofc-perks">
            <li><svg class="ico text-industrialLime shrink-0" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg><span><b class="text-softWhite">No card needed.</b> <span class="text-softWhite/70">Just a free GRIT account.</span></span></li>
            <li><svg class="ico text-industrialLime shrink-0" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg><span><b class="text-softWhite">Online once.</b> <span class="text-softWhite/70">Paste the key when the app first opens. After that it runs on your computer.</span></span></li>
          </ul>
        </div>
        <div class="ofc-form mt-well" data-trial-box>
          <span class="mt-label text-industrialLime block">GRIT AI Office · Free trial</span>
          <div data-trial-start class="space-y-3">
            <p class="text-sm text-softWhite/70">Mac (Apple chip or Intel) and Windows 10 or 11.</p>
            <button type="button" class="w-full mt-btn mt-btn--primary" data-trial-go>Download free trial →</button>
            <p class="text-xs text-industrialSage">You'll sign in or create a free account first. One free trial per computer.</p>
          </div>
          <div data-trial-key hidden class="space-y-3">
            <p class="text-sm text-softWhite/80">Your download has started in a new tab. Pick your Mac or Windows file there.</p>
            <span class="mt-label block">Your free trial key</span>
            <div class="mt-well p-3 font-mono text-xs text-softWhite break-all" data-trial-text></div>
            <button type="button" class="w-full mt-btn mt-btn--primary" data-trial-copy>Copy my key</button>
            <p class="text-xs text-industrialSage" data-trial-note>Open GRIT AI Office, paste the key and press Start my free trial. We've emailed you a copy, and it's always in My Account › My Downloads.</p>
            <a class="mt-btn mt-btn--sm" data-trial-dl target="_blank" rel="noopener" href="https://github.com/zahranzarook/grit-ai-office-releases/releases/latest">Open the downloads again</a>
          </div>
        </div>
      </div>
    </section>

    <section id="buy" class="ofc-launch" data-office-buy hidden>
      <div class="ofc-launch__inner mt-plate">
        <div class="ofc-launch__copy">
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>Product key</span>
          <h2 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Make the office yours.<br><span class="text-industrialLime">For good.</span></h2>
          <p class="text-softWhite/75 text-lg">Loved the free week? Keep your whole team working. One payment, no subscription, and your key arrives by email in a minute.</p>
          <ul class="ofc-perks">${[
            ['Your whole office, unlocked', 'Departments, teams, every bot, and idea-to-video on your own computer.'],
            ['Developer mode', 'Connect Claude Code, Codex or your favourite AI agent and reshape the office however you like.'],
            ['Free updates', 'Every 1.x version, delivered inside the app.'],
            ['Nothing lost', 'Activate and carry on exactly where your trial left off.'],
          ].map(([h, p]) => `
            <li>${ico('i-check', 'ico text-industrialLime shrink-0')}<span><b class="text-softWhite">${esc(h)}.</b> <span class="text-softWhite/70">${esc(p)}</span></span></li>`).join('')}
          </ul>
        </div>
        <div class="ofc-form mt-well">
          <span class="mt-label text-industrialLime block">GRIT AI Office · Desktop licence</span>
          <p class="font-display font-bold text-5xl text-softWhite"><span data-buy-price>$—</span> <span class="text-base font-normal text-industrialSage">one payment</span></p>
          <p class="text-sm text-softWhite/70">Mac or Windows. One key for one computer, and you can move it any time.</p>
          <button type="button" class="w-full mt-btn mt-btn--primary" data-buy-office>Get my product key →</button>
          <p class="text-xs text-industrialSage">Secure card, Apple Pay or Google Pay checkout. Your key is emailed and saved in My Account › My Tools.</p>
        </div>
      </div>
    </section>

    <section id="notify" class="ofc-launch">
      <div class="ofc-launch__inner mt-plate">
        <div class="ofc-launch__copy">
          <span class="mt-pill mt-pill--accent ofc-in"><span class="mt-pill__dot"></span>Coming very soon</span>
          <h2 class="mt-h1 text-4xl sm:text-6xl text-softWhite ofc-in" style="--d:80ms">The doors open soon.<br><span class="text-industrialLime">Want a desk?</span></h2>
          <p class="text-softWhite/75 text-lg ofc-in" style="--d:140ms">We're putting the finishing touches on GRIT AI Office for Mac and Windows. Here's what you get on day one:</p>
          <ul class="ofc-perks">${PERKS.map(([h, p], i) => `
            <li class="ofc-in" style="--d:${i * 60}ms">${ico('i-check', 'ico text-industrialLime shrink-0')}<span><b class="text-softWhite">${esc(h)}.</b> <span class="text-softWhite/70">${esc(p)}</span></span></li>`).join('')}
          </ul>
        </div>
        <form class="ofc-form mt-well" data-office-form data-tag="GRIT Office" novalidate>
          <span class="mt-label text-industrialLime block">Get notified at launch</span>
          <p class="text-sm text-softWhite/70">Leave your email and you'll be first to know. Early birds get the launch offer.</p>
          <div class="mt-seg" role="radiogroup" aria-label="How would you like it?">
            <button type="button" role="radio" aria-selected="true" data-way-pick="Download">Download</button>
            <button type="button" role="radio" aria-selected="false" data-way-pick="Subscribe">Subscribe</button>
          </div>
          <label class="block"><span class="sr-only">Your name</span><input name="name" type="text" autocomplete="name" maxlength="80" placeholder="Your name" class="mt-input" /></label>
          <label class="block"><span class="sr-only">Email</span><input name="email" type="email" required autocomplete="email" maxlength="200" placeholder="you@email.com" class="mt-input" /></label>
          <label class="block"><span class="sr-only">Message</span><textarea name="message" rows="3" maxlength="600" class="mt-input ofc-form__msg" placeholder="Anything you'd love your AI office to do?"></textarea></label>
          <input name="website" type="text" tabindex="-1" autocomplete="off" class="ofc-hp" aria-hidden="true" />
          <button type="submit" class="w-full mt-btn mt-btn--primary">Notify me when it launches →</button>
          <p class="text-xs text-industrialSage">One email at launch, plus the occasional update. Unsubscribe anytime.</p>
          <div class="ofc-form__done" hidden>
            <span class="mt-key !w-12 text-industrialLime">${ico('i-check')}</span>
            <h3 class="font-display font-bold text-xl text-softWhite">You've got a desk reserved.</h3>
            <p class="text-sm text-softWhite/70">We'll email <b class="text-softWhite" data-done-email></b> the moment GRIT AI Office opens its doors.</p>
          </div>
        </form>
      </div>
    </section>`;
}
