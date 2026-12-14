// Content Creators pack (the free showcase pack): 6 workflows that share one Google Sheet
// (tabs: Content, Ideas, Sponsors, Episodes, Newsletter notes, Calendar).
// New uploads are read from the channel's public YouTube RSS feed: no YouTube account or API key needed.
import { createHash } from 'node:crypto';
import { S, ex, parseAi, NOW_FN } from '../lib/n8n.mjs';

const js = String.raw; // Code node bodies: written as plain JavaScript (no double escaping).
const wid = s => { const h = createHash('sha1').update(`content-creators/${s}`).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['creatorName', 'Alex Rivers'],
  ['channelName', 'Small Room Sound'],
  ['channelAbout', 'home recording and music production on a small budget, for beginners'],
  ['yourEmail', 'you@example.com'],
  ['timezone', 'Europe/London'],
];

export const SHEETS = {
  Content: ['Date', 'Video ID', 'Video title', 'Video URL', 'Platform', 'Post', 'Characters', 'Status'],
  Ideas: ['Date', 'Idea', 'Working title', 'Title options', 'Hook', 'Outline', 'Format', 'Potential', 'Effort', 'Priority', 'Status', 'Similar to'],
  Sponsors: ['Date', 'From', 'Email', 'Brand', 'Product', 'Deliverables', 'Budget', 'Deadline', 'Fit', 'Red flags', 'Summary', 'Status'],
  Episodes: ['Date', 'Episode', 'Guest', 'Title', 'Summary', 'Show notes', 'Status'],
  'Newsletter notes': ['Date', 'Note', 'Link', 'Used'],
  Calendar: ['Publish date', 'Time', 'Platform', 'Title', 'Status', 'Notes'],
};

// ---- sample data (test runs and the sheet template) ---------------------------------------------
const hoursAgo = h => new Date(Date.now() - h * 3600e3).toISOString().replace(/\.\d{3}Z$/, '+00:00');
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const VIDEOS = [
  { id: 'a1B2c3D4e5F', title: '5 cheap fixes for a home studio that sounds bad', published: hoursAgo(5), views: 1834, short: false,
    description: `Your recordings sound boxy? Before you buy a new mic, try these five fixes. Every one of them costs less than a takeaway.

00:00 Why small rooms sound bad
01:42 Fix 1: a thick rug under your desk
03:10 Fix 2: heavy curtains behind you
04:55 Fix 3: mic distance (the fist rule)
06:30 Fix 4: turn the gain down
08:05 Fix 5: the wardrobe test
09:40 Before and after

Gear mentioned: any thick rug, blackout curtains and the mic you already own.` },
  { id: 'Sh0rTv1d3o9', title: 'The fist rule for mic distance #shorts', published: hoursAgo(20), views: 5120, short: true, description: 'One fist from the mic. That is the whole trick.' },
  { id: 'oLd5V1de0Xy', title: 'Budget audio interface shoot-out', published: hoursAgo(40), views: 9055, short: false, description: 'Three audio interfaces under £150, recorded side by side.' },
];
const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const FEED_XML = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
 <title>Small Room Sound</title>
${VIDEOS.map(v => ` <entry>
  <id>yt:video:${v.id}</id>
  <yt:videoId>${v.id}</yt:videoId>
  <title>${xmlEsc(v.title)}</title>
  <link rel="alternate" href="https://www.youtube.com/${v.short ? 'shorts/' : 'watch?v='}${v.id}"/>
  <published>${v.published}</published>
  <media:group>
   <media:title>${xmlEsc(v.title)}</media:title>
   <media:thumbnail url="https://i1.ytimg.com/vi/${v.id}/hqdefault.jpg" width="480" height="360"/>
   <media:description>${xmlEsc(v.description)}</media:description>
   <media:community><media:statistics views="${v.views}"/></media:community>
  </media:group>
 </entry>`).join('\n')}
</feed>`;
const CONTENT = [
  { Date: '2026-12-12 18:05', 'Video ID': 'oLd5V1de0Xy', 'Video title': 'Budget audio interface shoot-out', 'Video URL': 'https://www.youtube.com/watch?v=oLd5V1de0Xy', Platform: 'X', Post: 'Three audio interfaces under £150, side by side. Which one would you pick? https://www.youtube.com/watch?v=oLd5V1de0Xy', Characters: 98, Status: 'Posted' },
];
const IDEAS = [
  { Date: '2026-12-02 21:14', Idea: 'can you mix on headphones? my honest take', 'Working title': 'Can you mix on headphones? My honest take', 'Title options': '', Hook: '', Outline: '', Format: 'long video', Potential: 4, Effort: 2, Priority: 'High', Status: 'Idea', 'Similar to': '' },
  { Date: '2026-12-05 08:40', Idea: 'desk tour for 2027', 'Working title': 'My 2027 desk tour', 'Title options': '', Hook: '', Outline: '', Format: 'long video', Potential: 3, Effort: 3, Priority: 'Medium', Status: 'Idea', 'Similar to': '' },
];
const NOTES = [
  { Date: day(-4), Note: 'A free plug-in that shows your room’s problem frequencies. Worth ten minutes.', Link: 'https://example.com/free-room-analyser', Used: '' },
  { Date: day(-2), Note: 'Live Q&A on the channel next Thursday at 7pm. Bring your worst recordings.', Link: '', Used: '' },
  { Date: day(-12), Note: 'Old note already used last week', Link: '', Used: 'Yes' },
];
const CALENDAR = [
  { 'Publish date': day(0), Time: '17:00', Platform: 'YouTube', Title: 'Studio tour 2027', Status: 'Scheduled', Notes: '' },
  { 'Publish date': day(1), Time: '12:00', Platform: 'Shorts', Title: 'The fist rule, part 2', Status: 'Editing', Notes: '' },
  { 'Publish date': day(3), Time: '17:00', Platform: 'YouTube', Title: 'Mixing on headphones: what works', Status: 'Scripting', Notes: 'Guest clip from Lena' },
  { 'Publish date': day(-2), Time: '08:00', Platform: 'Newsletter', Title: 'Newsletter #14', Status: 'Editing', Notes: '' },
  { 'Publish date': day(10), Time: '19:00', Platform: 'YouTube', Title: 'Q&A livestream', Status: 'Idea', Notes: '' },
];

// ---- shared Code snippets ---------------------------------------------------------------------
// Reads the YouTube channel feed (Atom XML) into plain video records.
const FEED_FN = js`const decode = s => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').trim();
const tag = (b, name) => { const i = b.indexOf('<' + name); if (i < 0) return ''; const s = b.indexOf('>', i) + 1; const e = b.indexOf('</' + name + '>', s); return e < 0 ? '' : decode(b.slice(s, e)); };
const attr = (b, name, a) => { const i = b.indexOf('<' + name + ' '); if (i < 0) return ''; const m = b.slice(i, b.indexOf('>', i)).match(new RegExp(a + '="([^"]*)"')); return m ? decode(m[1]) : ''; };
const readFeed = xml => String(xml || '').split('<entry>').slice(1).map(b => {
  const id = tag(b, 'yt:videoId');
  const link = attr(b, 'link', 'href') || 'https://www.youtube.com/watch?v=' + id;
  return { videoId: id, title: tag(b, 'title'), url: link.includes('/shorts/') ? link : 'https://www.youtube.com/watch?v=' + id,
    published: tag(b, 'published'), description: tag(b, 'media:description'), thumbnail: attr(b, 'media:thumbnail', 'url'),
    views: Number(attr(b, 'media:statistics', 'views')) || 0, isShort: link.includes('/shorts/') };
}).filter(v => v.videoId);`;

const TODAY_FN = js`const tz = $('Settings').first().json.timezone || 'UTC';
const ymd = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const today = ymd();
// Reads 2026-12-14, 14/12/2026 and Google Sheets date numbers.
const toISO = v => {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 10);
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
  m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);
  if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  const t = Date.parse(s); return isNaN(t) ? '' : new Date(t).toISOString().slice(0, 10);
};
const daysFrom = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const nice = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });`;

const feedUrl = ex(`'https://www.youtube.com/feeds/videos.xml?channel_id=' + String(${S('youtubeChannelId')}).trim()`);
const FEED_SETUP = 'Set **youtubeChannelId** in Settings. Find it in YouTube Studio → **Settings → Channel → Advanced settings** (it starts with `UC`), or on your channel page via **About → Share channel → Copy channel ID**. The workflow reads your public feed, `https://www.youtube.com/feeds/videos.xml?channel_id=YOUR_ID`, so no YouTube login is needed.';

export default {
  id: 'content-creators',
  sheets: SHEETS,
  examples: { Content: CONTENT, Ideas: IDEAS, 'Newsletter notes': NOTES, Calendar: CALENDAR },
  workflows: [
    {
      slug: '01-new-video-repurposer',
      name: 'New video repurposer',
      summary: 'Every new YouTube upload is turned into an X post, a LinkedIn post, an Instagram caption, a Community post, a newsletter blurb and three Shorts ideas, saved to your sheet and emailed to you ready to copy.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks your channel’s public YouTube feed every 30 minutes.',
      setup: [
        FEED_SETUP,
        'Describe your style in **voice** (for example “friendly, nerdy, no hype”). The posts are written from your video title and description, so a good description with chapters gives better posts.',
        'Shorts are skipped unless you set **includeShorts** to true. **lookbackDays** stops old uploads being picked up the first time you run it.',
      ],
      test: 'Set **youtubeChannelId** (raise **lookbackDays** if your last upload is older) and click **Test workflow**. Your newest upload gets six drafts in the Content tab and an email with all of them. Shorts and videos already in the Content tab are skipped.',
      build(f) {
        f.schedule('Every 30 minutes', '*/30 * * * *'); f.manual();
        f.settings([...BASE, ['youtubeChannelId', 'PASTE_YOUR_CHANNEL_ID'], ['voice', 'friendly, practical and a little nerdy, no hype'], ['includeShorts', false], ['lookbackDays', 3, 'number'], ['maxVideosPerRun', 2, 'number']]);
        f.http('Get the channel feed', { url: feedUrl, json: false, mock: { output: { data: FEED_XML } } });
        f.sheetRead('Read Content', 'Content', { mock: CONTENT });
        f.code('New uploads only', js`${FEED_FN}
const s = $('Settings').first().json;
const done = new Set($('Read Content').all().map(i => String(i.json['Video ID'] || '').trim()).filter(Boolean));
const maxAge = (Number(s.lookbackDays) || 3) * 864e5;
return readFeed($('Get the channel feed').first().json.data)
  .filter(v => !done.has(v.videoId))
  .filter(v => s.includeShorts || !v.isShort)
  .filter(v => Date.now() - Date.parse(v.published) <= maxAge)
  .sort((a, b) => Date.parse(a.published) - Date.parse(b.published))
  .slice(0, Number(s.maxVideosPerRun) || 2)
  .map(v => ({ json: { ...v, description: v.description.slice(0, 5000) } }));`);
        f.ai('Repurpose the video', {
          system: ex(`'You write social posts for ' + ${S('creatorName')} + ', who runs the YouTube channel ' + ${S('channelName')} + ' about ' + ${S('channelAbout')} + '. Voice: ' + ${S('voice')} + '. You turn one video into posts for other platforms using only what the title and description say. Never invent facts, numbers, tips, guests or links, and never promise results the video does not show. Keep every post short and natural. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=New video
Title: {{ $json.title }}
Type: {{ $json.isShort ? 'YouTube Short' : 'YouTube video' }}
Description:
{{ $json.description }}

Write {link} wherever the video link should go. It is replaced with the real link for you.

Return JSON with these keys:
- x_post: one post for X, under 240 characters plus {link} at the end. A clear hook, no more than 2 hashtags.
- linkedin_post: 80-150 words. First line is a hook. Then the key points as short lines. End with "Full video: {link}". At most 3 hashtags.
- instagram_caption: 2-4 short lines, a question to get comments, "Link in bio", then 5 relevant hashtags.
- community_post: a YouTube Community post under 300 characters that asks viewers a question about the topic.
- newsletter_blurb: 50-80 words for your email list, ending with "Watch: {link}".
- shorts_ideas: an array of 3 objects, each { "hook": a line under 12 words, "moment": which part of the video to cut it from, using the description or chapters }.`,
          mock: JSON.stringify({
            x_post: 'Your home recordings sound boxy? Don’t buy a new mic yet. Five fixes that each cost less than a takeaway, from a rug to the wardrobe test. {link} #homestudio',
            linkedin_post: 'Most bad home recordings are a room problem, not a mic problem.\n\nIn my new video I test five cheap fixes:\n• A thick rug under your desk\n• Heavy curtains behind you\n• The fist rule for mic distance\n• Turning the gain down\n• The wardrobe test\n\nThere’s a before-and-after at the end so you can hear the difference.\n\nFull video: {link}\n\n#homestudio #podcasting #audio',
            instagram_caption: 'Boxy recordings? It’s probably your room, not your mic 🎙️\nFive fixes, all cheaper than a takeaway.\nWhich one are you trying first?\nLink in bio.\n#homestudio #homerecording #podcasttips #audiotips #bedroomstudio',
            community_post: 'New video is up: 5 cheap fixes for a home studio that sounds bad. Quick question first: what’s under your desk right now? Bare floor, rug or a pile of cables?',
            newsletter_blurb: 'If your recordings sound boxy, this week’s video is for you. I tried five cheap fixes in a small room, from a thick rug and heavy curtains to the fist rule for mic distance and the wardrobe test, with a before-and-after at the end. None of them need new gear. Watch: {link}',
            shorts_ideas: [
              { hook: 'Your mic isn’t the problem. Your room is.', moment: '00:00 Why small rooms sound bad' },
              { hook: 'The fist rule: perfect mic distance in one second', moment: '04:55 Fix 3: mic distance' },
              { hook: 'Can a wardrobe fix your vocals?', moment: '08:05 Fix 5: the wardrobe test' },
            ],
          }),
        });
        f.code('Read the AI answer', parseAi('Repurpose the video', 'New uploads only', { x_post: '', linkedin_post: '', instagram_caption: '', community_post: '', newsletter_blurb: '', shorts_ideas: [] }), { each: true });
        f.code('Posts for the sheet', js`${NOW_FN}
// One row per platform. The real video link replaces {link}; X counts every link as 23 characters.
const rows = [];
for (const { json: v } of $('Read the AI answer').all()) {
  const fill = s => String(s || '').split('{link}').join(v.url).trim();
  const add = (platform, post, chars, note) => { if (post) rows.push({ json: { Date: stamp(), 'Video ID': v.videoId, 'Video title': v.title, 'Video URL': v.url, Platform: platform, Post: post, Characters: chars || post.length, Status: note || 'Draft' } }); };
  let x = fill(v.x_post);
  if (x && !x.includes(v.url)) x = x + ' ' + v.url;
  const xLen = x.split(v.url).join('x'.repeat(23)).length;
  add('X', x, xLen, xLen > 280 ? 'Draft: too long for X (' + xLen + '/280)' : '');
  add('LinkedIn', fill(v.linkedin_post));
  const insta = fill(v.instagram_caption);
  const tags = (insta.match(/#\w+/g) || []).length;
  add('Instagram', insta, 0, tags > 30 ? 'Draft: too many hashtags (' + tags + ')' : '');
  const community = fill(v.community_post);
  add('YouTube Community', community, 0, community.length > 500 ? 'Draft: long for a Community post' : '');
  add('Newsletter', fill(v.newsletter_blurb));
  const ideas = Array.isArray(v.shorts_ideas) ? v.shorts_ideas : [];
  add('Shorts ideas', ideas.map((s, i) => (i + 1) + '. ' + (s.hook || s) + (s.moment ? ' (cut from ' + s.moment + ')' : '')).join('\n'));
  if (!v.ai_ok) add('All', 'The AI reply could not be read. Run the workflow again or check the AI step.', 0, 'Error');
}
return rows;`);
        f.sheetAppend('Save to Content', 'Content');
        f.code('Email with all the posts', js`// One email per video, with every draft ready to copy.
const byVideo = {};
for (const { json: r } of $('Posts for the sheet').all()) (byVideo[r['Video ID']] ||= []).push(r);
return Object.values(byVideo).map(rows => ({ json: {
  subject: 'Posts ready: ' + rows[0]['Video title'],
  body: 'Your new video is live: ' + rows[0]['Video title'] + '\n' + rows[0]['Video URL'] + '\n\nHere are your drafts. They are also in the Content tab of your sheet.\n\n'
    + rows.map(r => '━━ ' + r.Platform + (r.Status !== 'Draft' ? ' · ' + r.Status : '') + ' ━━\n' + r.Post).join('\n\n')
    + '\n\nCheck each one before you post it.',
} }));`);
        f.gmailSend('Email them to you', { to: ex(S('yourEmail')), subject: ex('$json.subject'), message: ex('$json.body') });
        f.chain('Every 30 minutes', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Get the channel feed', 'Read Content', 'New uploads only', 'Repurpose the video', 'Read the AI answer', 'Posts for the sheet', 'Save to Content', 'Email with all the posts', 'Email them to you');
      },
    },
    {
      slug: '02-content-idea-bank',
      name: 'Content idea bank',
      summary: 'Text any video idea to your own Telegram bot, wherever you are. It comes back as a working title, a hook, an outline and a priority, saved to your Ideas tab, with a nudge if you already have something similar.',
      accounts: ['Telegram (your own bot)', 'Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs when you send a message to your Telegram bot.',
      setup: [
        'In Telegram, message **@BotFather**, send `/newbot` and follow the steps. Copy the token into a new **Telegram** credential in n8n.',
        'Send your bot any message, then open `https://api.telegram.org/botYOUR_TOKEN/getUpdates` in a browser and copy the `chat` → `id` number into **telegramChatId** in Settings. Messages from anyone else are ignored.',
        'Fill **channelAbout** so ideas are judged against what your audience comes for.',
      ],
      test: 'Paste the example rows from `sheet-template/examples/Ideas.csv` and click **Test workflow**. The sample idea (mixing vocals on headphones) is developed, saved to the Ideas tab and flagged as similar to the headphone idea already there. The reply goes to your Telegram chat.',
      build(f) {
        f.raw('Message to your bot', 'n8n-nodes-base.telegramTrigger', 1.1, { updates: ['message'], additionalFields: {} }, { trigger: true, webhookId: wid('idea-bank') });
        f.manual(); f.sample([{ update_id: 100000001, message: { message_id: 42, from: { id: 123456789, first_name: 'Alex' }, chat: { id: 123456789, type: 'private' }, date: 1765700000, text: 'idea: mixing vocals on headphones only. what actually works and what your headphones lie to you about' } }]);
        f.settings([...BASE, ['telegramChatId', 'PASTE_YOUR_CHAT_ID']]);
        f.code('Read the message', js`${NOW_FN}
const m = $json.message || {};
const allowed = String($('Settings').first().json.telegramChatId || '').trim();
const fromOwner = !/^-?\d+$/.test(allowed) || String((m.chat || {}).id) === allowed;
const text = String(m.text || m.caption || '').trim();
const idea = text.replace(/^(idea|video|short)\s*[:\-]\s*/i, '').trim();
return { json: { Date: stamp(), idea, isIdea: fromOwner && idea.length >= 8 && !text.startsWith('/'), fromOwner, name: (m.from || {}).first_name || '' } };`, { each: true });
        f.if('Is it an idea?', [[ex('$json.isIdea'), 'boolean:true']]);
        f.sheetRead('Read Ideas', 'Ideas', { mock: IDEAS });
        f.code('Look for repeats', js`// Compares the new idea with your saved ones (shared keywords), so you don't film the same thing twice.
const stop = new Set('the and for you your with that this what how why are can about from into just only when then than have has was were will not but all out get got make made one two three most more some any very really actually'.split(' '));
const words = s => new Set(String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !stop.has(w)).map(w => w.length > 4 ? w.replace(/(ing|es|s)$/, '') : w));
const idea = $('Read the message').first().json;
const mine = words(idea.idea);
let best = { score: 0, title: '' };
for (const { json: r } of $('Read Ideas').all()) {
  const theirs = words((r['Working title'] || '') + ' ' + (r.Idea || ''));
  const shared = [...mine].filter(w => theirs.has(w)).length;
  const score = shared >= 2 ? shared / Math.min(mine.size, theirs.size) : 0;
  if (score > best.score) best = { score, title: r['Working title'] || r.Idea };
}
return [{ json: { ...idea, similarTo: best.score >= 0.5 ? best.title : '' }, pairedItem: 0 }];`);
        f.ai('Develop the idea', {
          system: ex(`'You help ' + ${S('creatorName')} + ' plan videos for the channel ' + ${S('channelName')} + ' about ' + ${S('channelAbout')} + '. Turn a rough idea into a plan. Be honest when an idea is weak. Never invent facts, statistics or claims. Keep it short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Rough idea: {{ $json.idea }}
{{ $json.similarTo ? 'You already have a similar idea saved: "' + $json.similarTo + '".' : '' }}

Return JSON with these keys:
- working_title: under 60 characters
- title_options: an array of 3 more titles, each under 60 characters, no clickbait the video can't back up
- hook: what to say in the first 15 seconds, under 40 words
- outline: an array of 3-6 short points, in order
- format: "long video", "short" or "both"
- potential: 1-5, how strongly it speaks to a real problem or wish of this audience
- effort: 1-5, how much filming and editing it needs (1 = one take at the desk)
- angle_vs_similar: if a similar idea was given, one line on how to make this one different, else ""`,
          mock: JSON.stringify({ working_title: 'Mixing vocals on headphones: what works', title_options: ['Your headphones are lying about your vocals', 'Headphone-only vocal mixing: 5 honest rules', 'Can you mix vocals on headphones? I tested it'], hook: 'Mixing on headphones is fine, until your vocal sounds great on them and awful in the car. Here’s what headphones hide and how to check for it.', outline: ['What headphones exaggerate: reverb, stereo width, low end', 'Set your vocal level against a reference track', 'Check in mono', 'The car and phone speaker test', 'A simple chain that translates'], format: 'both', potential: 4, effort: 2, angle_vs_similar: 'Make this one a practical vocal walkthrough, not a yes/no opinion piece.' }),
        });
        f.code('Read the AI answer', parseAi('Develop the idea', 'Look for repeats', { working_title: '', title_options: [], hook: '', outline: [], format: 'long video', potential: 3, effort: 3, angle_vs_similar: '' }), { each: true });
        f.code('Row for the sheet', js`const i = $json;
const clamp = v => Math.min(5, Math.max(1, Math.round(Number(v) || 3)));
const potential = clamp(i.potential), effort = clamp(i.effort);
// Priority: strong ideas that are quick to make come first.
const points = potential * 2 - effort;
const priority = points >= 6 ? 'High' : points >= 3 ? 'Medium' : 'Low';
const list = v => Array.isArray(v) ? v : String(v || '').split('\n').filter(Boolean);
return { json: { Date: i.Date, Idea: i.idea, 'Working title': i.working_title || i.idea.slice(0, 60), 'Title options': list(i.title_options).join(' | '), Hook: i.hook,
  Outline: list(i.outline).map(p => '• ' + p).join('\n'), Format: i.format, Potential: potential, Effort: effort, Priority: priority, Status: 'Idea',
  'Similar to': i.similarTo ? i.similarTo + (i.angle_vs_similar ? ' (' + i.angle_vs_similar + ')' : '') : '' } };`, { each: true });
        f.sheetAppend('Save to Ideas', 'Ideas');
        f.code('Reply text', js`const r = $('Row for the sheet').item.json;
return { json: { text: 'Saved to your idea bank ✅\n\n' + r['Working title'] + '\nPriority: ' + r.Priority + ' (potential ' + r.Potential + '/5, effort ' + r.Effort + '/5) · ' + r.Format
  + '\n\nHook: ' + r.Hook + '\n\nOutline:\n' + r.Outline + '\n\nOther titles:\n' + r['Title options'].split(' | ').join('\n')
  + (r['Similar to'] ? '\n\n⚠️ Similar to: ' + r['Similar to'] : '') } };`, { each: true });
        f.telegram('Reply on Telegram', ex('$json.text'));
        f.if('From you?', [[ex(`$('Read the message').item.json.fromOwner`), 'boolean:true']]);
        f.telegram('Explain how it works', 'Send me any video idea as a message, for example “idea: a desk tour on a budget”, and I’ll turn it into a title, a hook and an outline and save it to your idea bank.');
        f.chain('Message to your bot', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Read the message', 'Is it an idea?', 'Read Ideas', 'Look for repeats', 'Develop the idea', 'Read the AI answer', 'Row for the sheet', 'Save to Ideas', 'Reply text', 'Reply on Telegram');
        f.link('Is it an idea?', 'From you?', { out: 1 });
        f.link('From you?', 'Explain how it works');
      },
    },
    {
      slug: '03-sponsor-enquiry-triage',
      name: 'Sponsor enquiry triage',
      summary: 'Brand deal emails are picked out of your inbox, checked against your minimum rate and no-go list, logged in your Sponsors tab and answered with a reply draft that asks for the details you need. Good fits ping you on Telegram.',
      accounts: ['Gmail', 'Google Sheets', 'Telegram (your own bot)', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks Gmail every minute for new emails about sponsorships, partnerships or brand deals.',
      setup: [
        'Set **minRate** (your lowest fee for one integration), **currency**, **noGo** (categories you never promote) and **rateCardLink** in Settings.',
        'Replies are always saved as Gmail drafts in the same thread, never sent automatically. Edit the search in the **New sponsor email** node if your enquiries use other words.',
        'Set up the Telegram bot as in **Content idea bank** and fill **telegramChatId**.',
      ],
      test: 'Click **Test workflow**. The sample is a paid offer from a brand that fits your channel: it is logged, its usage-rights request is flagged, a reply draft is created and you get a Telegram alert.',
      build(f) {
        f.gmailTrigger('New sponsor email', { q: '-from:me (sponsor OR sponsorship OR partnership OR collab OR collaboration OR "brand deal" OR "paid promotion" OR ambassador OR "media kit" OR "rate card")' });
        f.manual(); f.sample([{ id: '18c2f0a1b2c3d4e5', threadId: '18c2f0a1b2c3d4e5', subject: 'Paid partnership: SoundNest acoustic panels x Small Room Sound', date: '2026-12-14T09:12:00.000Z',
          from: { value: [{ address: 'maya.lopez@example.com', name: 'Maya Lopez' }], text: 'Maya Lopez <maya.lopez@example.com>' },
          text: 'Hi Alex,\n\nI’m Maya, creator partnerships at SoundNest. We make foam-free acoustic panels for small rooms and loved your video on cheap home studio fixes.\n\nWe’d like to sponsor a 60-90 second integration in a video in January, plus one Instagram story. Our budget for this is $1,200. We’d also like to use the clip in our paid ads for 6 months.\n\nCould you send your rates and availability?\n\nThanks,\nMaya Lopez\nCreator Partnerships, SoundNest' }]);
        f.settings([...BASE, ['currency', '$'], ['minRate', 800, 'number'], ['noGo', 'gambling, betting, crypto, forex, payday loans, vaping, adult'], ['rateCardLink', 'https://example.com/rate-card'], ['telegramChatId', 'PASTE_YOUR_CHAT_ID']]);
        f.code('Read the email', js`${NOW_FN}
const e = $json;
const from = ((e.from || {}).value || [])[0] || {};
const body = String(e.text || e.textPlain || e.snippet || String(e.html || '').replace(/<[^>]+>/g, ' ')).replace(/\n{3,}/g, '\n\n').trim().slice(0, 6000);
const s = $('Settings').first().json;
const all = (e.subject || '') + '\n' + body;
// Money amounts written in the email (k = thousand). The highest one is taken as the budget.
const amounts = (all.match(/(?:[$£€]\s?\d[\d,.]*\s?k?\b|\b\d[\d,.]*\s?k?\s?(?:usd|gbp|eur|dollars|pounds|euros)\b)/gi) || [])
  .map(a => { const k = /\dk/i.test(a.replace(/\s/g, '')); const n = parseFloat(a.replace(/[^\d.]/g, '')); return k ? n * 1000 : n; }).filter(n => n > 0);
const budgetFound = amounts.length ? Math.max(...amounts) : 0;
const plain = t => ' ' + String(t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const blocked = String(s.noGo || '').split(',').map(w => plain(w).trim()).filter(Boolean).find(w => plain(all).includes(' ' + w + ' ')) || '';
const unpaid = /(free product|in exchange for|exposure|gifted|no budget|unpaid|affiliate only|commission only)/i.test(all);
return { json: { Date: stamp(), messageId: e.id || '', threadId: e.threadId || '', fromName: from.name || '', Email: String(from.address || '').toLowerCase(), subject: e.subject || '', body, budgetFound, blocked, unpaid } };`, { each: true });
        f.ai('Read the enquiry', {
          system: ex(`'You triage brand deal emails for ' + ${S('creatorName')} + ', a creator whose channel ' + ${S('channelName')} + ' is about ' + ${S('channelAbout')} + '. Pull out the facts and write a short, professional reply. Use only what the email says: never invent budgets, dates, products or audience numbers. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=From: {{ $json.fromName }} <{{ $json.Email }}>
Subject: {{ $json.subject }}

{{ $json.body }}

Return JSON with these keys:
- is_sponsorship: true if a brand or agency is offering paid or gifted promotion, otherwise false (newsletters, spam, viewers, invoices)
- brand: company name, or ""
- product: what they want promoted, or ""
- deliverables: what they ask for, as written (e.g. "60-90s integration + 1 Instagram story"), or ""
- budget: the budget exactly as written, or ""
- deadline: dates or timing mentioned, or ""
- category: the product category in one or two words
- fit: "good", "maybe" or "poor" for this channel's audience
- red_flags: an array of short notes on anything to check that is in the email (usage rights, exclusivity, payment only after results, upfront fees, vague brand). [] if none.
- summary: one sentence
- reply_subject: "Re: " + the original subject
- reply_body: under 130 words. Thank them by first name. If fit is good or maybe, say you're interested, ask for whatever is missing (budget, deliverables, timeline, usage rights, exclusivity) and share the rate card: {{ $('Settings').first().json.rateCardLink }}. If fit is poor, decline politely. Sign off as {{ $('Settings').first().json.creatorName }}.`,
          mock: JSON.stringify({ is_sponsorship: true, brand: 'SoundNest', product: 'foam-free acoustic panels', deliverables: '60-90 second integration + 1 Instagram story', budget: '$1,200', deadline: 'January', category: 'audio gear', fit: 'good', red_flags: ['Wants to use the clip in paid ads for 6 months (usage rights)'], summary: 'SoundNest offers $1,200 for a January video integration and an Instagram story, plus 6 months of paid ad usage.', reply_subject: 'Re: Paid partnership: SoundNest acoustic panels x Small Room Sound', reply_body: 'Hi Maya,\n\nThanks for reaching out, and glad the home studio video landed. Acoustic panels for small rooms are a natural fit for my audience.\n\nA January integration plus a story works for me. Paid ad usage is priced separately from the video itself, so could you confirm which platforms the ads would run on and whether you need any exclusivity?\n\nMy rate card is here: https://example.com/rate-card\n\nHappy to jump on a call to plan the details.\n\nBest,\nAlex Rivers' }),
        });
        f.code('Read the AI answer', parseAi('Read the enquiry', 'Read the email', { is_sponsorship: false, brand: '', product: '', deliverables: '', budget: '', deadline: '', category: '', fit: 'maybe', red_flags: [], summary: '', reply_subject: '', reply_body: '' }), { each: true });
        f.code('Check your rules', js`// Your own rules win over the AI: no-go categories get a polite decline, low offers are flagged.
const e = $json, s = $('Settings').first().json;
const flags = Array.isArray(e.red_flags) ? [...e.red_flags] : (e.red_flags ? [String(e.red_flags)] : []);
let fit = ['good', 'maybe', 'poor'].includes(e.fit) ? e.fit : 'maybe';
let subject = e.reply_subject || 'Re: ' + e.subject, reply = e.reply_body;
const min = Number(s.minRate) || 0;
if (e.budgetFound > 0 && min && e.budgetFound < min) { flags.push('Budget ' + s.currency + e.budgetFound.toLocaleString('en-GB') + ' is below your minimum of ' + s.currency + min.toLocaleString('en-GB')); if (fit === 'good') fit = 'maybe'; }
if (e.unpaid) flags.push('Looks unpaid (gifted, exposure or commission only)');
if (e.blocked) {
  fit = 'poor';
  flags.push('Mentions "' + e.blocked + '", which is on your no-go list');
  const first = (e.fromName || '').split(' ')[0] || 'there';
  reply = 'Hi ' + first + ',\n\nThanks for thinking of me. I don’t promote ' + e.blocked + ' products on ' + s.channelName + ', so I’ll pass on this one, but I appreciate you getting in touch.\n\nAll the best,\n' + s.creatorName;
}
const isDeal = e.is_sponsorship === true || e.is_sponsorship === 'true';
return { json: { ...e, isDeal, fit, flags, reply_subject: subject, reply_body: reply, status: e.blocked ? 'Decline drafted' : fit === 'poor' ? 'Decline drafted' : 'Reply drafted' } };`, { each: true });
        f.if('Is it a sponsorship?', [[ex('$json.isDeal'), 'boolean:true']]);
        f.code('Row for the sheet', js`const e = $json;
const s = $('Settings').first().json;
return { json: { Date: e.Date, From: e.fromName, Email: e.Email, Brand: e.brand, Product: e.product, Deliverables: e.deliverables, Budget: e.budget || (e.budgetFound ? s.currency + e.budgetFound.toLocaleString('en-GB') : ''),
  Deadline: e.deadline, Fit: e.fit, 'Red flags': e.flags.join('; '), Summary: e.summary, Status: e.status } };`, { each: true });
        f.sheetAppend('Save to Sponsors', 'Sponsors');
        f.raw('Draft the reply', 'n8n-nodes-base.gmail', 2.1, { resource: 'draft', subject: ex(`$('Check your rules').item.json.reply_subject`), emailType: 'text', message: ex(`$('Check your rules').item.json.reply_body`), options: { sendTo: ex(`$('Check your rules').item.json.Email`), threadId: ex(`$('Check your rules').item.json.threadId`) } }, { external: true });
        f.if('Worth a look?', [[ex(`$('Check your rules').item.json.fit`), 'string:notEquals', 'poor']]);
        f.telegram('Ping you on Telegram', `=💰 Sponsor enquiry: {{ $('Check your rules').item.json.brand || $('Check your rules').item.json.fromName }} ({{ $('Check your rules').item.json.fit }} fit)

{{ $('Check your rules').item.json.summary }}
Budget: {{ $('Row for the sheet').item.json.Budget || 'not given' }}
{{ $('Check your rules').item.json.flags.length ? '⚠️ ' + $('Check your rules').item.json.flags.join('\\n⚠️ ') : 'No red flags spotted' }}

A reply is waiting in your Gmail drafts.`);
        f.chain('New sponsor email', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Read the email', 'Read the enquiry', 'Read the AI answer', 'Check your rules', 'Is it a sponsorship?', 'Row for the sheet', 'Save to Sponsors', 'Draft the reply', 'Worth a look?', 'Ping you on Telegram');
      },
    },
    {
      slug: '04-podcast-show-notes',
      name: 'Podcast show notes',
      summary: 'Paste an episode transcript into a simple form and get title ideas, a description, key points, chapters and pull quotes. Chapters and quotes are checked against the transcript, so nothing made up gets through.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs when you submit the episode form (an n8n form, no extra account needed).',
      setup: [
        'Activate the workflow, open the **Episode form** node and bookmark its Production URL. That is your form.',
        'Paste the transcript from your recording or transcription tool. Timestamps like `[00:12:30]` or `12:30` give you chapters; without them, chapters are skipped.',
        'Long episodes are cut at **maxTranscriptChars**. Raise it if your AI model has a large context window (local models usually need it lower).',
      ],
      test: 'Click **Test workflow**. The sample interview becomes full show notes in the Episodes tab and your inbox. One chapter the AI timed wrongly and one quote that isn’t in the transcript are removed by the checks.',
      build(f) {
        f.raw('Episode form', 'n8n-nodes-base.formTrigger', 2.2, {
          formTitle: 'New episode: show notes',
          formDescription: 'Paste the transcript and the show notes arrive in your inbox in about a minute.',
          formFields: { values: [
            { fieldLabel: 'Episode', placeholder: 'e.g. 12', requiredField: false },
            { fieldLabel: 'Guest', placeholder: 'Name and role, if any' },
            { fieldLabel: 'Transcript', fieldType: 'textarea', requiredField: true },
            { fieldLabel: 'Links mentioned', fieldType: 'textarea', placeholder: 'One per line' },
          ] },
          responseMode: 'onReceived', options: { path: 'podcast-show-notes', buttonLabel: 'Write my show notes', appendAttribution: false },
        }, { trigger: true, webhookId: wid('show-notes') });
        f.manual(); f.sample([{ Episode: '12', Guest: 'Lena Fox, acoustician', 'Links mentioned': 'https://example.com/room-eq-guide',
          Transcript: `[00:00:12] Alex: Welcome back to Small Room Sound. Today I'm talking to Lena Fox, who has spent fifteen years treating rooms for home studios.
[00:00:25] Lena: Thanks for having me. Most people I visit have spent money on gear before they spent anything on the room.
[00:02:40] Alex: So where should someone start if they only have a bedroom?
[00:02:48] Lena: Start with where you sit. Move your desk so you're not right against the wall, and keep the speakers the same distance from the side walls.
[00:06:15] Alex: What about those foam panels everyone buys?
[00:06:20] Lena: Thin foam only takes the top end off. It makes the room sound dull, not controlled. Thick panels in the corners do far more for the low end.
[00:11:05] Alex: And if someone mostly records vocals?
[00:11:09] Lena: Record close to the mic and put something soft behind you. The wall behind the singer matters more than the wall behind the mic.
[00:15:30] Alex: How do you check if a room is getting better?
[00:15:36] Lena: A free measurement app and a cheap measurement mic will tell you more than your ears on day one. Measure, change one thing, measure again.
[00:19:50] Alex: Where can people find you?
[00:19:55] Lena: My site is lenafox.example.com, and I post a room makeover every week.` }]);
        f.settings([...BASE, ['showName', 'Small Room Sound Podcast'], ['maxTranscriptChars', 60000, 'number']]);
        f.code('Prepare the transcript', js`${NOW_FN}
const pick = (...keys) => { for (const k of keys) { const v = $json[k]; if (v !== undefined && String(v).trim()) return String(v).trim(); } return ''; };
const max = Number($('Settings').first().json.maxTranscriptChars) || 60000;
const full = pick('Transcript', 'transcript').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n');
// Timestamps found in the transcript (as HH:MM:SS), used to check the AI's chapters.
const norm = t => { const p = String(t).replace(/[\[\]()]/g, '').split(':').map(n => n.padStart(2, '0')); while (p.length < 3) p.unshift('00'); return p.join(':'); };
const stamps = [...new Set((full.match(/\[?\b(?:\d{1,2}:)?\d{1,2}:\d{2}\b\]?/g) || []).map(norm))];
const links = [...new Set([...pick('Links mentioned', 'links').split(/\s+/), ...(full.match(/https?:\/\/[^\s)]+/g) || [])].map(l => l.replace(/[.,;]$/, '')).filter(l => /^https?:\/\//.test(l)))];
return { json: { Date: stamp(), episode: pick('Episode', 'episode'), guest: pick('Guest', 'guest'), transcript: full.slice(0, max), truncated: full.length > max, words: full.split(/\s+/).filter(Boolean).length, stamps, links } };`, { each: true });
        f.ai('Write the show notes', {
          system: ex(`'You write show notes for the podcast ' + ${S('showName')} + ', hosted by ' + ${S('creatorName')} + '. Use only what is said in the transcript. Never invent facts, numbers, credentials, links or quotes. Plain, friendly English. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Episode {{ $json.episode }}{{ $json.guest ? ' with ' + $json.guest : '' }}
Transcript{{ $json.truncated ? ' (cut short for length)' : '' }}:
{{ $json.transcript }}

Return JSON with these keys:
- title_options: an array of 3 episode titles, under 70 characters, no clickbait
- summary: 2 sentences
- description: 100-150 words for podcast apps
- key_points: an array of 4-6 short takeaways
- chapters: an array of { "time": "HH:MM:SS", "title": short title }, using ONLY timestamps that appear in the transcript. [] if there are none.
- quotes: an array of 2-3 sentences copied word for word from the transcript
- guest_bio: one sentence using only what the guest says about themselves, or ""`,
          mock: JSON.stringify({ title_options: ['Fix the room before you buy more gear', 'Why thin foam makes your room sound worse', 'Treating a bedroom studio with Lena Fox'], summary: 'Acoustician Lena Fox explains why the room matters more than new gear. She covers desk placement, why thin foam disappoints, vocal recording and how to measure progress.', description: 'Most home studios get new gear before the room gets any attention. In this episode, acoustician Lena Fox, who has spent fifteen years treating rooms for home studios, walks through where to start in a bedroom: where to put your desk and speakers, why thin foam makes a room sound dull rather than controlled, and why thick corner panels do more for the low end. For vocals she explains why the wall behind the singer matters most. She also shares a simple habit for improving any room: measure, change one thing, measure again.', key_points: ['Move your desk away from the wall and keep speakers evenly spaced from the side walls', 'Thin foam only removes the top end and can make a room sound dull', 'Thick corner panels do more for the low end', 'For vocals, put something soft behind the singer', 'Measure, change one thing, then measure again'], chapters: [{ time: '00:00:12', title: 'Welcome and introductions' }, { time: '00:02:40', title: 'Where to start in a bedroom' }, { time: '00:06:15', title: 'The trouble with thin foam' }, { time: '00:11:05', title: 'Recording better vocals' }, { time: '00:15:30', title: 'Measuring your progress' }, { time: '00:21:00', title: 'Bonus tips' }], quotes: ['The wall behind the singer matters more than the wall behind the mic.', 'Foam is a complete waste of money.'], guest_bio: 'Lena Fox has spent fifteen years treating rooms for home studios.' }),
        });
        f.code('Read the AI answer', parseAi('Write the show notes', 'Prepare the transcript', { title_options: [], summary: '', description: '', key_points: [], chapters: [], quotes: [], guest_bio: '' }), { each: true });
        f.code('Check and build the notes', js`// Keeps only chapters whose timestamp is really in the transcript, and quotes that appear word for word.
const e = $json;
const norm = t => { const p = String(t).replace(/[\[\]()]/g, '').split(':').map(n => n.padStart(2, '0')); while (p.length < 3) p.unshift('00'); return p.join(':'); };
const flat = s => String(s || '').toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const said = flat(e.transcript);
const arr = v => Array.isArray(v) ? v : [];
const chapters = arr(e.chapters).map(c => ({ time: norm(c.time || ''), title: String(c.title || '').trim() })).filter(c => c.title && e.stamps.includes(c.time)).sort((a, b) => a.time.localeCompare(b.time));
const quotes = arr(e.quotes).map(q => String(q).trim().replace(/^["“]|["”]$/g, '')).filter(q => q.length > 10 && said.includes(flat(q)));
const removed = (arr(e.chapters).length - chapters.length) + (arr(e.quotes).length - quotes.length);
const title = arr(e.title_options)[0] || 'Episode ' + e.episode;
const short = t => t.startsWith('00:') ? t.slice(3) : t;
const notes = [
  '# ' + title, '', e.description, '',
  arr(e.key_points).length ? '## In this episode\n' + arr(e.key_points).map(p => '- ' + p).join('\n') : '',
  chapters.length ? '## Chapters\n' + chapters.map(c => short(c.time) + ' ' + c.title).join('\n') : '',
  quotes.length ? '## Quotes\n' + quotes.map(q => '> ' + q).join('\n\n') : '',
  e.guest ? '## Guest\n' + e.guest + (e.guest_bio ? '. ' + e.guest_bio : '') : '',
  e.links.length ? '## Links\n' + e.links.map(l => '- ' + l).join('\n') : '',
].filter(Boolean).join('\n\n');
return { json: { ...e, title, notes, removed, otherTitles: arr(e.title_options).slice(1) } };`, { each: true });
        f.code('Row for the sheet', js`const e = $json;
return { json: { Date: e.Date, Episode: e.episode, Guest: e.guest, Title: e.title, Summary: e.summary, 'Show notes': e.notes.slice(0, 45000), Status: e.ai_ok ? 'Draft' : 'AI reply unreadable' } };`, { each: true });
        f.sheetAppend('Save to Episodes', 'Episodes');
        f.gmailSend('Email the show notes', {
          to: ex(S('yourEmail')),
          subject: ex(`'Show notes ready: ' + $('Check and build the notes').item.json.title`),
          message: `={{ $('Check and build the notes').item.json.notes }}

---
Other title ideas: {{ $('Check and build the notes').item.json.otherTitles.join(' / ') || 'none' }}
{{ $('Check and build the notes').item.json.removed ? $('Check and build the notes').item.json.removed + ' chapter(s) or quote(s) were removed because they did not match the transcript.' : 'Every chapter and quote matched the transcript.' }}{{ $('Check and build the notes').item.json.truncated ? '\\nThe transcript was cut short for length, so the end of the episode is not covered.' : '' }}`,
        });
        f.chain('Episode form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Prepare the transcript', 'Write the show notes', 'Read the AI answer', 'Check and build the notes', 'Row for the sheet', 'Save to Episodes', 'Email the show notes');
      },
    },
    {
      slug: '05-weekly-newsletter-draft',
      name: 'Weekly newsletter draft',
      summary: 'Every Friday your week’s uploads and the notes you jotted in your sheet become a ready-to-edit newsletter, with subject lines, a personal intro and real links, waiting in your Gmail drafts.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every Friday at 10:00.',
      setup: [
        FEED_SETUP,
        'During the week, add anything worth sharing to the **Newsletter notes** tab (a sentence and an optional link). Used notes are marked so they don’t repeat.',
        'The draft is HTML: copy it into Beehiiv, Substack, Kit or Mailchimp, or send it straight from Gmail.',
      ],
      test: 'Set **youtubeChannelId**, paste the example rows from `sheet-template/examples/Newsletter notes.csv` (or add your own notes) and click **Test workflow**. This week’s uploads and the unused notes become a newsletter draft in Gmail, and the notes are marked as used.',
      build(f) {
        f.schedule('Every Friday', '0 10 * * 5'); f.manual();
        f.settings([...BASE, ['youtubeChannelId', 'PASTE_YOUR_CHANNEL_ID'], ['newsletterName', 'The Small Room Letter'], ['daysToInclude', 7, 'number']]);
        f.http('Get the channel feed', { url: feedUrl, json: false, mock: { output: { data: FEED_XML } } });
        f.sheetRead('Read Newsletter notes', 'Newsletter notes', { mock: NOTES });
        f.code('Gather the week', js`${FEED_FN}
const s = $('Settings').first().json;
const since = Date.now() - (Number(s.daysToInclude) || 7) * 864e5;
const videos = readFeed($('Get the channel feed').first().json.data).filter(v => Date.parse(v.published) >= since).sort((a, b) => Date.parse(a.published) - Date.parse(b.published));
const notes = $('Read Newsletter notes').all().map(i => i.json).filter(n => String(n.Note || '').trim() && !/^(yes|y|true)$/i.test(String(n.Used || '').trim()));
if (!videos.length && !notes.length) return [];
const list = videos.map((v, i) => 'Video ' + (i + 1) + (v.isShort ? ' (Short)' : '') + ': ' + v.title + '\n' + v.description.slice(0, 600)).join('\n\n');
const noteList = notes.map((n, i) => 'Note ' + (i + 1) + ': ' + n.Note).join('\n');
return [{ json: { videos, notes, list, noteList } }];`);
        f.ai('Write the newsletter', {
          system: ex(`'You write the weekly email ' + ${S('newsletterName')} + ' for ' + ${S('creatorName')} + ', a creator who makes videos about ' + ${S('channelAbout')} + '. Write in first person, warm and plain. Use only the videos and notes given. Never invent news, numbers or links: links are added for you. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=This week's videos:
{{ $json.list || 'none' }}

Notes to include:
{{ $json.noteList || 'none' }}

Return JSON with these keys:
- subject_options: an array of 3 subject lines, under 55 characters
- preview_text: under 90 characters
- intro: 50-90 words opening the email
- video_blurbs: an array with one 1-2 sentence blurb per video, in the same order
- note_blurbs: an array with one short line per note, in the same order
- sign_off: one friendly closing line`,
          mock: JSON.stringify({ subject_options: ['Your room is the cheapest upgrade', 'Five fixes, one fist and a shoot-out', 'This week: fix the room, not the mic'], preview_text: 'Three new videos, a free tool for your room and a live Q&A date.', intro: 'Hi there,\n\nThis week was all about the room. I spent a few evenings moving rugs, curtains and mics around a very small space, and the difference surprised me. If your recordings sound boxy, start with the first video below. There’s also a quick Short and an interface comparison for anyone shopping this month.', video_blurbs: ['Three audio interfaces under £150, recorded side by side so you can hear them for yourself.', 'The fist rule in under a minute: the quickest mic distance check there is.', 'Five cheap fixes for a boxy home studio, with a before-and-after at the end.'], note_blurbs: ['A free plug-in that shows your room’s problem frequencies. Worth ten minutes.', 'Live Q&A on the channel next Thursday at 7pm. Bring your worst recordings.'], sign_off: 'See you next Friday, and send me your before-and-afters.' }),
        });
        f.code('Read the AI answer', parseAi('Write the newsletter', 'Gather the week', { subject_options: [], preview_text: '', intro: '', video_blurbs: [], note_blurbs: [], sign_off: '' }), { each: true });
        f.code('Build the email', js`// Builds the HTML newsletter. Titles, links and thumbnails come from your feed and sheet, never from the AI.
const e = $json, s = $('Settings').first().json;
const h = t => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const p = t => h(t).split(/\n{2,}/).map(x => '<p>' + x.replace(/\n/g, '<br>') + '</p>').join('');
const vb = Array.isArray(e.video_blurbs) ? e.video_blurbs : [], nb = Array.isArray(e.note_blurbs) ? e.note_blurbs : [];
const videos = e.videos.map((v, i) => '<div style="margin:0 0 24px"><a href="' + h(v.url) + '"><img src="' + h(v.thumbnail) + '" alt="" width="480" style="max-width:100%;border-radius:8px"></a><h3 style="margin:8px 0 4px"><a href="' + h(v.url) + '">' + h(v.title) + '</a></h3><p style="margin:0">' + h(vb[i] || v.description.split('\n')[0]) + '</p></div>').join('');
const notes = e.notes.map((n, i) => '<li>' + h(nb[i] || n.Note) + (n.Link ? ' <a href="' + h(n.Link) + '">Link</a>' : '') + '</li>').join('');
const subjects = (Array.isArray(e.subject_options) ? e.subject_options : []).filter(Boolean);
const html = '<div style="font-family:Arial,sans-serif;max-width:600px;line-height:1.5">'
  + '<p style="color:#888;font-size:12px">Subject ideas: ' + h(subjects.join(' · ')) + '<br>Preview text: ' + h(e.preview_text) + '</p>'
  + p(e.intro)
  + (videos ? '<h2>New this week</h2>' + videos : '')
  + (notes ? '<h2>Worth a look</h2><ul>' + notes + '</ul>' : '')
  + p(e.sign_off) + '<p>' + h(s.creatorName) + '</p></div>';
return { json: { subject: subjects[0] || s.newsletterName, html } };`, { each: true });
        f.raw('Save as Gmail draft', 'n8n-nodes-base.gmail', 2.1, { resource: 'draft', subject: ex('$json.subject'), emailType: 'html', message: ex('$json.html'), options: { sendTo: ex(S('yourEmail')) } }, { external: true });
        f.code('Notes to mark as used', js`return $('Gather the week').first().json.notes.map(n => ({ json: { Note: n.Note, Used: 'Yes' } }));`);
        f.sheetUpdate('Mark notes as used', 'Newsletter notes', 'Note');
        f.chain('Every Friday', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Get the channel feed', 'Read Newsletter notes', 'Gather the week', 'Write the newsletter', 'Read the AI answer', 'Build the email', 'Save as Gmail draft', 'Notes to mark as used', 'Mark notes as used');
      },
    },
    {
      slug: '06-content-calendar-reminders',
      name: 'Content calendar reminders',
      summary: 'Every morning your phone gets one Telegram message from your content calendar: what goes out today and tomorrow, what is behind schedule and what you missed.',
      accounts: ['Google Sheets', 'Telegram (your own bot)'],
      trigger: 'Runs every day at 08:00.',
      setup: [
        'Plan in the **Calendar** tab: Publish date (YYYY-MM-DD or DD/MM/YYYY), Time, Platform, Title and Status (`Idea`, `Scripting`, `Filming`, `Editing`, `Scheduled`, `Published`).',
        'Set **editingBy** (days before publishing a piece should be at least in Editing) and **scheduledBy** (days before it should be Scheduled). Anything behind is flagged.',
        'Set up the Telegram bot as in **Content idea bank** and fill **telegramChatId**.',
      ],
      test: 'Paste the example rows from `sheet-template/examples/Calendar.csv` and move their dates around today (one today, one tomorrow, one in three days, one two days ago), then click **Test workflow**. Your Telegram message lists what’s due, what’s behind schedule and what you missed.',
      build(f) {
        f.schedule('Every morning', '0 8 * * *'); f.manual();
        f.settings([...BASE, ['telegramChatId', 'PASTE_YOUR_CHAT_ID'], ['editingBy', 3, 'number'], ['scheduledBy', 1, 'number']]);
        f.sheetRead('Read Calendar', 'Calendar', { mock: CALENDAR });
        f.code('Plan the day', js`${TODAY_FN}
const s = $('Settings').first().json;
const stages = ['idea', 'scripting', 'filming', 'editing', 'scheduled', 'published'];
const stageOf = v => { const i = stages.indexOf(String(v || '').trim().toLowerCase()); return i < 0 ? 0 : i; };
const items = $('Read Calendar').all().map(i => i.json).map(r => ({ ...r, date: toISO(r['Publish date']), stage: stageOf(r.Status) })).filter(r => r.date && r.Title);
const line = r => (r.Time ? r.Time + ' ' : '') + (r.Platform ? r.Platform + ': ' : '') + r.Title + ' (' + (r.Status || 'no status') + ')';
const todays = [], tomorrows = [], risk = [], missed = [];
let week = 0;
for (const r of items) {
  const d = daysFrom(today, r.date);
  if (r.stage === 5) continue;
  if (d < 0) { missed.push('• ' + nice(r.date) + ' · ' + line(r) + ': publish it or move the date'); continue; }
  if (d <= 7) week++;
  const behind = (d <= (Number(s.scheduledBy) || 1) && r.stage < 4) ? 'should be Scheduled by now' : (d <= (Number(s.editingBy) || 3) && r.stage < 3) ? 'should be in Editing by now' : '';
  if (d === 0) todays.push('• ' + line(r) + (behind ? ' ⚠️ ' + behind : ' ✅'));
  else if (d === 1) tomorrows.push('• ' + line(r) + (behind ? ' ⚠️ ' + behind : ''));
  else if (behind) risk.push('• ' + nice(r.date) + ' · ' + line(r) + ': ' + behind);
}
if (!todays.length && !tomorrows.length && !risk.length && !missed.length) return [];
const part = (t, l) => l.length ? '\n\n' + t + '\n' + l.join('\n') : '';
const text = '📅 Your content plan for ' + nice(today)
  + part('Today', todays) + part('Tomorrow', tomorrows) + part('Behind schedule', risk) + part('Missed', missed)
  + '\n\n' + week + ' piece' + (week === 1 ? '' : 's') + ' due in the next 7 days.';
return [{ json: { text } }];`);
        f.telegram('Send the morning message', ex('$json.text'));
        f.chain('Every morning', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Calendar', 'Plan the day', 'Send the morning message');
      },
    },
  ],
};
