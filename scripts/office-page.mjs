// GRIT AI Office launch page (/products/grit-ai-office/): a long, scroll-told product story.
// Screens are real (a demo office with neutral sample data, cropped to the app; the looks strip is real renders). Behaviour lives in src/office.js, styles under .ofc- in src/main.css.
const M = '/media/products/grit-ai-office';
const V = '?v=3';  // bump when the screenshots change, so browsers fetch the new ones
const shot = (name, alt, cls = '') =>
  `<img src="${M}/${name}.webp${V}" srcset="${M}/${name}-800.webp${V} 800w, ${M}/${name}.webp${V} 1480w" sizes="(min-width: 1024px) 50vw, 100vw" alt="${alt}" loading="lazy" decoding="async" class="${cls}" />`;

const CHAPTERS = [
  ['talk', '01', 'Just ask.',
    'Your office has a front desk. Talk or type to your assistant like you would to a colleague: "research this", "summarise my email", "make a sheet for my expenses", "make a video about it". It answers out loud and knows what the whole team is working on.',
    ['Voice in, voice out', 'Knows your brands', 'Works offline'],
    'Your assistant, ready when you are.'],
  ['office', '02', 'Watch your team work.',
    'Your AI staff sit at real desks in a little 3D office. They type, grab a coffee and walk to the meeting table. Tap anyone to give them a job.',
    ['3D office', 'Departments', 'Tap to run'],
    'The office, live. Every desk is an AI teammate.'],
  ['team', '03', 'Teams that pass the work along.',
    'Chain your teammates into teams: research → write → review for a blog post, find leads → write emails for outreach, or idea → script → brief → video for your channel. Run a team with one tap, or put it on a schedule.',
    ['Ready-made teams', 'Hand-offs', 'Daily schedules'],
    'Ready-made teams: idea to video, article or post, leads to emails.'],
  ['hire', '04', 'Hire anyone. In plain English.',
    'Need a new team member? Describe the job: "every Monday, find 5 trending topics and turn the best one into a video". Your assistant designs the role; you press Hire. No code, no setup.',
    ['Describe the job', 'Ready-made ideas', 'Schedules'],
    'New hire: describe the job, press Hire.'],
  ['meeting', '05', 'Call a team meeting.',
    'Ask one question and everyone answers from their own job. Want one opinion? Start with @name. Tap "Do it" and they get to work.',
    ['Everyone replies', '@mention one person', 'One tap to start'],
    'Team meeting. Everyone gets a say.'],
  ['video', '06', 'One sentence. One finished video.',
    'Type "make a stick figure video about how to keep bread fresh" and your video editor does the rest: research, script, voice-over, scenes and captions. A minute or two later the finished video is in your folder.',
    ['Prompt to video', 'AI voice-over included', 'Vertical, horizontal or square'],
    'Asked in plain English. Saved as a finished video.'],
  ['looks', '07', '38 looks. Or write your own direction.',
    'Product promos, sales and offers, before and after, menus, property tours, top 5 countdowns, podcast clips, app showcases, data stories, stick figures, clay 3D, whiteboard and more, grouped for selling, for creators, stories and motion. Each look has its own colours, music and text size, or paste a full video direction and the editor follows it exactly.',
    ['38 ready-made looks', 'Settings per look', 'Your own direction'],
    'Looks grouped by what you need, with settings for each.'],
  ['outreach', '08', 'Outreach that sounds like you.',
    'Your outreach writer reads each lead\'s website and writes them a short, personal email with two subject lines and two follow-ups. One click opens it in your own email (Mail, Gmail or Outlook) and you press Send. He tracks who you\'ve emailed, who\'s due a follow-up and who replied.',
    ['Personal emails', 'Follow-ups', 'Replies spotted'],
    'The outreach desk: every lead, from first email to reply.'],
  ['spy', '09', 'Know what competitors are doing.',
    'Your competitor spy checks their websites and YouTube channels every day: new offers, prices, pages, the words they use, new videos, views and tags. He shows what changed, with ideas for you, and exports it all to Word and Excel. Public pages only; he never logs in anywhere.',
    ['Daily watch', 'YouTube insights', 'Word and Excel export'],
    'Your competitor spy: what changed, and what you could do.'],
  ['engine', '10', 'Runs on your computer.',
    'No cloud office and no per-video bill. The AI runs on your own computer and your files stay in your folders. On first launch it checks your machine and sets up the best free AI model for it.',
    ['Local AI model', 'Private by default', 'Optional free boost keys'],
    'Status check: AI running, everything installed.'],
  ['voice', '11', 'Make it yours.',
    'Name your office and your team. Pick Dark, Light or Midnight with any accent colour, choose your assistant\'s look and one of 22 narrator voices. Updates arrive with a popup and install themselves.',
    ['Themes and colours', 'Your names', '22 narrator voices'],
    'Themes, assistant and voice, a click away.'],
];

const DAY = [
  ['08:30', 'Competitor spy', 'Checks your competitors\' websites and YouTube: a new offer at one of them, two new videos at another.'],
  ['09:00', 'Researcher', 'Finds what people in your market are talking about and writes up the 5 things that matter.'],
  ['10:00', 'Assistant', 'Summarises your inbox and flags the two emails that actually need you.'],
  ['11:00', 'Content writer', 'Turns the best idea into a post, a newsletter and a video script, in your brand voice.'],
  ['12:00', 'Video creator', 'Makes the finished video: vertical for Reels and Shorts, square for the feed.'],
  ['14:00', 'Lead researcher', 'Finds new businesses that could buy from you. The outreach writer reads their websites and writes each a personal email, ready for you to send.'],
  ['18:00', 'Office manager', 'Writes your daily brief: what got done, what needs you, what competitors did and what\'s next.'],
];

const CAN = [
  ['i-globe', 'Research', 'Searches the web, reads the best sources and brings back the facts, with links.'],
  ['i-file', 'Writing', 'Posts, articles, newsletters, scripts and captions, in your brand\'s voice.'],
  ['i-film', 'Videos', 'Idea to finished video in 38 looks or your own direction, with music, sound effects and your logo at the end.'],
  ['i-grid', 'Leads & outreach', 'Finds new customers, writes each a personal email with follow-ups and spots their replies. You send from your own email.'],
  ['i-search', 'Competitor watch', 'Watches competitors\' websites and YouTube every day and shows you what changed.'],
  ['i-mail', 'Inbox', 'Reads your email and tells you what matters. Read-only, nothing is sent.'],
  ['i-theme', 'Documents & sheets', 'Saves real Word and Excel files into your folders, ready to use.'],
  ['i-auto', 'Schedules', 'Runs any teammate or team every morning, every Monday, whenever you like.'],
];

const STAFF = [
  ['i-user', 'Office manager', 'Checks quality, runs meetings and writes your daily brief.'],
  ['i-globe', 'Researcher', 'Searches the web and brings back sources.'],
  ['i-file', 'Content writer', 'Scripts, posts, articles and captions.'],
  ['i-shape', 'Video brief writer', 'Plans every scene, caption and title.'],
  ['i-film', 'Video editor', 'Turns an idea, a script or a folder into a finished video.'],
  ['i-grid', 'Lead researcher', 'Finds new customers and keeps the list.'],
  ['i-mail', 'Outreach writer', 'Personal emails and follow-ups to your leads. You send them.'],
  ['i-search', 'Competitor spy', 'Watches competitors\' websites and YouTube every day.'],
];

const PERKS = [
  ['Unlimited videos', 'No per-video fees. Make as many as you like on your own computer.'],
  ['38 looks, plus your own', 'Promos, sales, menus, countdowns, podcasts, stick figures, clay 3D and more.'],
  ['Any size', 'Vertical, horizontal, square or 4:5.'],
  ['Music, sounds and voices', '8 music tracks, 30 sound effects, 22 narrator voices and your logo at the end.'],
];

const FAQ = [
  ['What can my AI office do?', 'Research, writing, videos, finding leads and writing them personal emails, watching competitors, inbox summaries, a daily brief, and Word and Excel files. Add a note taker, customer replies or quotes and proposals with one click, or hire a teammate for any other job you can describe.'],
  ['Does it send emails for me?', 'No. Your outreach writer writes the emails and follow-ups; one click opens each one in your own email (Mail, Gmail or Outlook) and you press Send. The office never sends anything.'],
  ['How does the competitor spy work?', 'Add a competitor\'s website and YouTube channel. Once a day he reads their public pages and videos and shows what changed. He never logs in to any account. A free YouTube key adds subscribers, likes, comments and tags.'],
  ['Are videos really unlimited?', 'Yes. Videos are made on your own computer, so there are no per-video or per-message fees. How fast they render depends on your computer.'],
  ['Do I need pictures or a microphone?', 'No. Many of the looks are fully drawn or animated, and the AI narrator reads the script. Have your own photos, clips or voice-over? Put them in a folder and the editor uses them.'],
  ['Can I make my own video style?', 'Yes. Paste a full video direction in your own words and the video editor follows it exactly. Every look also has its own settings: colours, text size, pace, music and captions.'],
  ['Do I need to know how to code?', 'No. You talk to it, tap buttons and describe jobs in plain English.'],
  ['Will my computer handle it?', 'It checks your machine on first launch and picks an AI model that fits. 16 GB of memory is the sweet spot; smaller computers get a lighter model.'],
  ['Is my data private?', 'The AI runs on your computer and your files stay in your folders. Online extras like web search only work if you switch them on.'],
  ['Mac or Windows?', 'Both: Mac with Apple chip or Intel, and Windows 10 or 11.'],
  ['Can I change the code or put my own brand on it?', 'Yes, with the Developer licence. Developer mode lets your own AI agent change the code, add tools and put your own name and look on your copy, for you and your own business. The Standard licence runs the official app as it ships.'],
  ['What sizes can it make?', 'Vertical 9:16 for Reels, Shorts and TikTok, horizontal 16:9 for YouTube, square 1:1 and 4:5. Just say which one you want.'],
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
          <span class="mt-pill">${ico('i-office', 'ico text-industrialLime')}AI virtual office</span>
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>Free download</span>
        </div>
        <h1 class="mt-h1 ofc-hero__title text-softWhite ofc-in" style="--d:80ms">Your own AI office.<br><span class="text-industrialLime">Fully staffed.</span></h1>
        <p class="ofc-hero__lede text-softWhite/75 ofc-in" style="--d:160ms">GRIT AI Office is a virtual office of specialist AI teammates that runs on your computer: a researcher, a writer, a video creator, a lead finder, an outreach writer, a competitor spy and more. Tell them what you need. They plan it, do it and hand you finished work. Need someone new? Describe the job and hire them in seconds.</p>
        <div class="flex flex-wrap justify-center gap-3 ofc-in" style="--d:240ms">
          <a href="#trial" class="mt-btn mt-btn--primary">Download for free →</a>
          <a href="#tour" class="mt-btn">See it in action</a>
        </div>
      </div>
      <div class="ofc-hero__stage" data-hero-stage>
        <div class="mt-window ofc-hero__window">
          <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">GRIT AI Office · The office</span></div>
          <img src="${M}/office.webp${V}" srcset="${M}/office-800.webp${V} 800w, ${M}/office.webp${V} 1480w" sizes="(min-width: 1024px) 70vw, 100vw" alt="GRIT AI Office: a 3D office where each AI teammate works at its own desk" fetchpriority="high" decoding="async" />
        </div>
      </div>
    </section>

    <section class="ofc-stats">
      ${[['8', 'specialist AI teammates from day one'], ['∞', 'new hires: any job you can describe'], ['38', 'video looks for your video creator'], ['100%', 'private, on your own computer']].map(([n, t], i) => `
      <div class="ofc-stat mt-well ofc-in" style="--d:${i * 80}ms"><span class="ofc-stat__n font-display text-softWhite">${n}</span><span class="text-sm text-softWhite/65">${t}</span></div>`).join('')}
    </section>

    <section class="ofc-intro ofc-in">
      <span class="mt-label text-industrialLime block mb-4">The idea</span>
      <p class="ofc-big font-display text-softWhite">Most AI tools are a chat box. You ask, it answers, and <span class="text-softWhite/45">you still do the rest.</span> GRIT AI Office is a whole office. <span class="text-industrialLime">Specialists with their own jobs, who pass work to each other and hand you finished files.</span></p>
    </section>

    <section id="can-do" class="ofc-staff">
      <div class="ofc-in max-w-2xl mb-8">
        <span class="mt-label text-industrialLime block mb-3">What your office can do</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">One office. Every job you keep putting off.</h2>
        <p class="text-softWhite/70 mt-4">Every teammate is an expert at one thing, and they work together. Give one of them a job, or hand the whole thing to a team.</p>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">${CAN.map(([ic, h, p], i) => `
        <div class="mt-plate p-5 space-y-2 ofc-in${h === 'Videos' ? ' border-industrialLime/40' : ''}" style="--d:${(i % 4) * 60}ms">
          <span class="mt-key !w-11 text-industrialLime">${ico(ic)}</span>
          <h3 class="font-display font-bold text-softWhite">${esc(h)}</h3>
          <p class="text-sm text-softWhite/70">${esc(p)}</p>
        </div>`).join('')}
      </div>
    </section>

    <section id="video" class="ofc-tour">
      <div class="ofc-tour__head ofc-in">
        <span class="mt-label text-industrialLime block mb-3">Featured specialist · The video creator</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Ideas in. Finished videos out.</h2>
        <p class="text-softWhite/70 mt-4 max-w-2xl">Your video creator turns an idea, a script or a folder of clips into a finished video, with voice-over, scenes and captions. Pick from 38 looks or paste your own video direction, in any size, as often as you like. Music, sound effects and your logo are added for you. No pictures, microphone or editing skills needed.</p>
      </div>
      <figure class="mt-window ofc-in mt-6">
        <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">One script, five looks: Stick Figure · Clay 3D · Whiteboard · Kinetic Type · Text Message</span></div>
        ${shot('styles', 'The same video script made in five looks: stick figure, clay 3D, whiteboard, kinetic type and text message story', 'w-full')}
      </figure>
      <figure class="mt-window ofc-in mt-4">
        <div class="mt-window__bar"><i></i><i></i><i></i><span class="font-mono text-[11px] text-industrialSage ml-2">New looks for businesses and creators: Sale · Menu · Top 5 · This vs that · Podcast clip</span></div>
        ${shot('formats', 'Five of the new video looks: a sale with a countdown, a menu, a top 5 countdown, a this vs that comparison and a podcast clip', 'w-full')}
      </figure>
      <ul class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6">${PERKS.map(([h, p], i) => `
        <li class="mt-row ofc-in" style="--d:${i * 70}ms">${ico('i-check', 'ico text-industrialLime shrink-0')}<span><span class="font-display font-bold text-softWhite block">${esc(h)}</span><span class="text-xs text-softWhite/65">${esc(p)}</span></span></li>`).join('')}
      </ul>
    </section>

    <section id="tour" class="ofc-tour">
      <div class="ofc-tour__head ofc-in">
        <span class="mt-label text-industrialLime block mb-3">A quick tour</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Take a walk around the office.</h2>
        <p class="text-sm text-industrialSage mt-3">Real screens from GRIT AI Office with a sample bakery brand. Your team gets your names and your brands.</p>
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
      <p class="ofc-in text-softWhite/80 mt-8 text-lg">At 6 pm you read one page: the research, the posts, today's video, new leads with emails ready to send and what competitors did. <span class="text-industrialLime">That's the job.</span></p>
    </section>

    <section class="ofc-staff">
      <div class="ofc-in flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div class="max-w-2xl">
          <span class="mt-label text-industrialLime block mb-3">Your starter team</span>
          <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Eight AI teammates, hired on day one.</h2>
          <p class="text-softWhite/70 mt-4">Each one is a specialist, ready to work from the moment you open the app. Rename them, give them a new look, change what they do, or hire more.</p>
        </div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">${STAFF.map(([ic, role, what], i) => `
        <div class="mt-row ofc-in" style="--d:${(i % 3) * 70}ms">
          <span class="mt-key !w-11 shrink-0 text-industrialLime">${ico(ic)}</span>
          <span><span class="font-display font-bold text-softWhite block">${esc(role)}</span><span class="text-xs text-softWhite/65">${esc(what)}</span></span>
        </div>`).join('')}
        <div class="mt-row ofc-hire ofc-in sm:col-span-2 lg:col-span-3" style="--d:120ms">
          <span class="mt-key !w-11 shrink-0 text-industrialLime font-display text-xl">+</span>
          <span><span class="font-display font-bold text-softWhite block">New hire: any job you can describe, or a ready-made hire</span><span class="text-xs text-softWhite/65">"Every Monday, find 5 trending topics and turn the best one into a post." Done. Or add a note taker, a customer-replies writer or a quotes and proposals writer with one click.</span></span>
        </div>
      </div>
    </section>

    <section id="licences" class="ofc-staff">
      <div class="ofc-in max-w-2xl mb-8">
        <span class="mt-label text-industrialLime block mb-3">After your free week</span>
        <h2 class="mt-h2 text-3xl sm:text-5xl text-softWhite">Two ways to own it. Both forever.</h2>
        <p class="text-softWhite/70 mt-4">One payment, one product key, no subscription. Pick the licence that fits how you work.</p>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="mt-plate p-6 space-y-4 ofc-in">
          <span class="font-display font-bold text-2xl text-softWhite block">Standard</span>
          <p class="text-sm text-softWhite/75">For creators and businesses who want the office working for them every day.</p>
          <ul class="space-y-2.5 text-sm text-softWhite/85">${['The full office and every specialist', 'The video creator, every look, any size', 'Hire new teammates in plain English', 'Free updates for every 1.x version'].map(x => `<li class="flex gap-3">${ico('i-check', 'ico text-industrialLime shrink-0 mt-0.5')}<span>${esc(x)}</span></li>`).join('')}</ul>
        </div>
        <div class="mt-plate p-6 space-y-4 ofc-in border border-industrialLime/40" style="--d:80ms">
          <span class="font-display font-bold text-2xl text-softWhite block">Developer</span>
          <p class="text-sm text-softWhite/75">For builders who want to make it their own. Everything in Standard, plus developer mode.</p>
          <ul class="space-y-2.5 text-sm text-softWhite/85">${['Connect Claude Code, Codex, Gemini or Cursor', 'Change anything: tools, workflows, departments', 'Your own name, logo and look on your copy', 'For you and your own business'].map(x => `<li class="flex gap-3">${ico('i-check', 'ico text-industrialLime shrink-0 mt-0.5')}<span>${esc(x)}</span></li>`).join('')}</ul>
        </div>
      </div>
      <a href="/pricing/#office" class="mt-btn mt-6 ofc-in">Compare licences on Pricing →</a>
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
          <span class="mt-pill mt-pill--accent"><span class="mt-pill__dot"></span>Free download</span>
          <h2 class="mt-h1 text-4xl sm:text-6xl text-softWhite">Download GRIT AI Office.<br><span class="text-industrialLime">For free.</span></h2>
          <p class="text-softWhite/75 text-lg">Get your whole AI office on your Mac or Windows computer in minutes. Your key appears right here, and we email you a copy.</p>
          <ul class="ofc-perks">
            <li><svg class="ico text-industrialLime shrink-0" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg><span><b class="text-softWhite">No card needed.</b> <span class="text-softWhite/70">Just a free GRIT account. Your first 7 days include everything.</span></span></li>
            <li><svg class="ico text-industrialLime shrink-0" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check"/></svg><span><b class="text-softWhite">Online once.</b> <span class="text-softWhite/70">Paste the key when the app first opens. After that it runs on your computer.</span></span></li>
          </ul>
        </div>
        <div class="ofc-form mt-well" data-trial-box>
          <span class="mt-label text-industrialLime block">GRIT AI Office · Free download</span>
          <div data-trial-start class="space-y-3">
            <p class="text-sm text-softWhite/70">Mac (Apple chip or Intel) and Windows 10 or 11.</p>
            <button type="button" class="w-full mt-btn mt-btn--primary" data-trial-go>Download for free →</button>
            <p class="text-xs text-industrialSage">You'll sign in or create a free account first.</p>
          </div>
          <div data-trial-key hidden class="space-y-3">
            <p class="text-sm text-softWhite/80" data-trial-dlnote>Your download has started.</p>
            <span class="mt-label block">Your key</span>
            <div class="mt-well p-3 font-mono text-xs text-softWhite break-all" data-trial-text></div>
            <button type="button" class="w-full mt-btn mt-btn--primary" data-trial-copy>Copy my key</button>
            <p class="text-xs text-industrialSage" data-trial-note>Open GRIT AI Office, paste the key and press Start my free trial. We've emailed you a copy, and it's always in My Account › My Downloads.</p>
            <span class="mt-label block pt-1">Download again</span>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <a class="mt-btn mt-btn--sm" href="https://pay.grittech.io/get/office/mac-arm64" data-office-dl="mac-arm64">Mac · Apple chip</a>
              <a class="mt-btn mt-btn--sm" href="https://pay.grittech.io/get/office/mac-x86_64" data-office-dl="mac-x86_64">Mac · Intel</a>
              <a class="mt-btn mt-btn--sm" href="https://pay.grittech.io/get/office/windows" data-office-dl="windows">Windows</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <p class="text-center text-xs text-industrialSage pb-10">GRIT AI Office is designed, developed and owned by GRIT Technologies FZE LLC, United Arab Emirates. © 2026 GRIT Technologies FZE LLC. All rights reserved. <a href="/terms/#grit-ai-office-licences" class="text-industrialLime">Licence terms</a></p>

`;
}
