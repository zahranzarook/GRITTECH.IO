// Marketing & Agencies pack: 6 workflows that share one Google Sheet
// (tabs: Leads, Clients, Metrics, Reports, Content, Watchlist, Changes, SEO, Onboarding).
import { S, ex, parseAi, NOW_FN } from '../lib/n8n.mjs';

const js = String.raw; // Code node bodies: written as plain JavaScript (no double escaping).

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['agencyName', 'Your Agency'],
  ['yourName', 'Sam Carter'],
  ['yourEmail', 'you@example.com'],
  ['timezone', 'Europe/London'],
];

export const SHEETS = {
  Leads: ['Date', 'Name', 'Email', 'Company', 'Website', 'Service', 'Budget', 'Message', 'Need', 'Urgency', 'Score', 'Grade', 'Reason', 'Status'],
  Clients: ['Client', 'Contact name', 'Contact email', 'Account manager', 'Services', 'Start date', 'Website', 'Active'],
  Metrics: ['Month', 'Client', 'Sessions', 'Leads', 'Ad spend', 'Revenue', 'Top channel', 'Notes'],
  Reports: ['Date', 'Month', 'Client', 'Sent to', 'Status'],
  Content: ['Date', 'Source title', 'Source URL', 'Platform', 'Post', 'Characters', 'Status'],
  Watchlist: ['Name', 'URL', 'What to watch', 'Active', 'Last checked', 'Last hash', 'Last change', 'Last snapshot'],
  Changes: ['Date', 'Name', 'URL', 'Category', 'Importance', 'Summary', 'Added', 'Removed'],
  SEO: ['URL', 'Target keyword', 'Brand', 'Status', 'Current title', 'Current description', 'H1', 'Recommended title', 'Recommended description', 'Title options', 'Description options', 'Notes'],
  Onboarding: ['Client', 'Task', 'Owner', 'Due', 'Status'],
};

// ---- shared Code snippets ---------------------------------------------------------------------
// Visible text of a web page, one line per block, without scripts, styles and markup.
const PAGE_FN = js`const decodeHtml = s => String(s || '').replace(/&nbsp;/g, ' ').replace(/&pound;/g, '£').replace(/&euro;/g, '€').replace(/&rsquo;|&#8217;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&');
const pageText = html => decodeHtml(String(html || '')
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<(script|style|noscript|svg|iframe|template|head)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/?(p|div|section|article|li|ul|ol|h[1-6]|tr|td|th|br|header|footer|nav|main|aside|blockquote|dd|dt|figcaption|table|form|label)\b[^>]*>/gi, '\n')
  .replace(/<[^>]+>/g, ' '))
  .split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l.length > 2)
  .filter((l, i, a) => l !== a[i - 1]).join('\n');
const visibleLines = (html, ignore) => pageText(html).split('\n').filter(l => !ignore.some(w => w && l.toLowerCase().includes(w)));`;
// A short fingerprint of the page text (cyrb53), so changes are spotted without storing two copies.
const HASH_FN = js`const cyrb53 = (str, seed = 0) => { let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed; for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0'); };`;
const page = new Function(`${PAGE_FN}\n${HASH_FN}\nreturn { visibleLines, cyrb53 };`)();
const IGNORE_DEFAULT = 'cookie, ©, all rights reserved';
const ignoreList = IGNORE_DEFAULT.split(',').map(w => w.trim().toLowerCase()).filter(Boolean);

// A web page fetched as text. Never stops the workflow on a 404 or timeout: the status code is checked instead.
const fetchPage = (f, name, mockHtml) => f.raw(name, 'n8n-nodes-base.httpRequest', 4.2, {
  url: ex('$json.URL'),
  sendHeaders: true, specifyHeaders: 'keypair', headerParameters: { parameters: [{ name: 'User-Agent', value: 'Mozilla/5.0 (compatible; PageCheck/1.0)' }] },
  options: { response: { response: { fullResponse: true, neverError: true, responseFormat: 'text' } }, timeout: 20000 },
}, { external: true, mock: { output: { statusCode: 200, statusMessage: 'OK', headers: { 'content-type': 'text/html' }, body: mockHtml } } });

// ---- sample data (test runs and the sheet template) ---------------------------------------------
const day = n => new Date(Date.now() + n * 864e5).toISOString();
const CLIENTS = [
  { Client: 'Northfield Dental', 'Contact name': 'Priya Shah', 'Contact email': 'priya.shah@example.com', 'Account manager': 'Sam Carter', Services: 'Paid ads, SEO', 'Start date': '2026-03-02', Website: 'https://northfield-dental.example.com', Active: 'Yes' },
  { Client: 'Harbour Coffee Co', 'Contact name': 'Lucy Bennett', 'Contact email': 'lucy.bennett@example.com', 'Account manager': 'Jo Hart', Services: 'Social media, Email marketing', 'Start date': '2026-06-15', Website: 'https://harbourcoffee.example.com', Active: 'Yes' },
];
const METRICS = [
  { Month: '2026-10', Client: 'Northfield Dental', Sessions: 4210, Leads: 61, 'Ad spend': 2400, Revenue: '', 'Top channel': 'Google Ads', Notes: '' },
  { Month: '2026-11', Client: 'Northfield Dental', Sessions: 4890, Leads: 78, 'Ad spend': 2500, Revenue: '', 'Top channel': 'Google Ads', Notes: 'New implants landing page went live on 6 Nov. Paused two keywords with no calls. Black Friday whitening offer ran 24-30 Nov.' },
  { Month: '2026-10', Client: 'Harbour Coffee Co', Sessions: 9120, Leads: 310, 'Ad spend': 900, Revenue: 14250, 'Top channel': 'Instagram', Notes: '' },
  { Month: '2026-11', Client: 'Harbour Coffee Co', Sessions: 11040, Leads: 362, 'Ad spend': 1100, Revenue: 18900, 'Top channel': 'Email', Notes: 'Gift box launch email on 20 Nov.' },
];
const REPORTS = [{ Date: '2026-12-03 08:01', Month: '2026-11', Client: 'Harbour Coffee Co', 'Sent to': 'lucy.bennett@example.com', Status: 'Sent' }];
const BLOG = [
  { title: 'Why your Google Ads get clicks but no calls', link: 'https://example.com/blog/clicks-but-no-calls', isoDate: day(-0.2), creator: 'Sam Carter',
    content: '<p>Plenty of local businesses see clicks in Google Ads and still wait for the phone to ring. In most accounts we audit, the problem sits in one of three places.</p><h2>1. The landing page answers the wrong question</h2><p>If someone searches for an emergency appointment and lands on your home page, they have to work to find out if you can see them today. Send each ad group to a page that answers that search.</p><h2>2. Call tracking is missing</h2><p>Without call tracking, the campaigns that drive calls look like they do nothing, and budgets drift to the wrong keywords.</p><h2>3. Broad keywords with no negatives</h2><p>Searches like “dentist jobs” or “free dental course” eat budget. Review the search terms report weekly and add negatives.</p><p>Fix these three and you will know which clicks turn into calls.</p>' },
  { title: 'Our agency’s 2026 Christmas opening hours', link: 'https://example.com/blog/christmas-hours', isoDate: day(-20), creator: 'Sam Carter', content: '<p>We close on 24 December and reopen on 2 January.</p>' },
];
const CONTENT = [{ Date: '2026-11-20 10:02', 'Source title': 'Five email subject lines that got opened', 'Source URL': 'https://example.com/blog/subject-lines', Platform: 'LinkedIn', Post: '…', Characters: 640, Status: 'Posted' }];
const RIVAL_OLD = `<html><head><title>Pricing | Rival Studio</title><style>.x{color:red}</style></head><body><nav><a href="/">Home</a></nav>
<h1>Simple pricing for growing brands</h1><div class="plan"><h2>Growth</h2><p>&pound;1,200 a month</p><ul><li>SEO and content</li><li>Monthly report</li></ul></div>
<div class="plan"><h2>Scale</h2><p>&pound;2,400 a month</p><ul><li>SEO, content and paid ads</li><li>Fortnightly calls</li></ul></div>
<p>Free website audit for every new client</p><footer><p>&copy; 2026 Rival Studio. All rights reserved.</p><p>We use cookies.</p></footer><script>track()</script></body></html>`;
const RIVAL_NEW = `<html><head><title>Pricing | Rival Studio</title><style>.x{color:red}</style></head><body><nav><a href="/">Home</a></nav>
<h1>Simple pricing for growing brands</h1><div class="plan"><h2>Starter</h2><p>&pound;600 a month</p><ul><li>Local SEO</li><li>Monthly report</li></ul></div><div class="plan"><h2>Growth</h2><p>&pound;1,450 a month</p><ul><li>SEO and content</li><li>Monthly report</li></ul></div>
<div class="plan"><h2>Scale</h2><p>&pound;2,400 a month</p><ul><li>SEO, content and paid ads</li><li>Fortnightly calls</li></ul></div>
<p>No setup fee if you sign before 31 January</p><footer><p>&copy; 2027 Rival Studio. All rights reserved.</p><p>We use cookies.</p></footer><script>track()</script></body></html>`;
const snap = html => page.visibleLines(html, ignoreList).join('\n');
const WATCHLIST = [
  { Name: 'Rival Studio: pricing', URL: 'https://rival-studio.example.com/pricing', 'What to watch': 'Prices, plans and offers', Active: 'Yes', 'Last checked': '2026-12-13 07:00', 'Last hash': page.cyrb53(snap(RIVAL_OLD)), 'Last change': '', 'Last snapshot': snap(RIVAL_OLD), row_number: 2 },
  { Name: 'Rival Studio: services', URL: 'https://rival-studio.example.com/services', 'What to watch': 'New services', Active: 'Yes', 'Last checked': '2026-12-13 07:00', 'Last hash': page.cyrb53(snap(RIVAL_NEW)), 'Last change': '2026-11-02', 'Last snapshot': snap(RIVAL_NEW), row_number: 3 },
  { Name: 'Old competitor', URL: 'https://closed.example.com', 'What to watch': '', Active: 'No', 'Last checked': '', 'Last hash': '', 'Last change': '', 'Last snapshot': '', row_number: 4 },
];
const DENTAL_PAGE = `<html><head><title>Emergency Dentist - Northfield Dental - Book Today - Same Day Appointments Available</title></head><body>
<h1>Need a dentist today?</h1><p>If you are in pain, call us before 10am and we will do our best to see you the same day. Emergency slots are held every weekday morning.</p>
<h2>What counts as a dental emergency?</h2><p>Severe toothache, a broken or knocked-out tooth, swelling in your face or gums, or a lost filling or crown that hurts.</p>
<h2>What happens at your appointment</h2><p>We find the cause, ease the pain and talk you through the options and costs before any treatment.</p>
<h2>Out of hours</h2><p>Outside opening hours, our answerphone gives you the number for the local urgent dental service.</p><p>Call 01234 000000 or book online.</p></body></html>`;
const SEO_ROWS = [
  { URL: 'https://northfield-dental.example.com/emergency-dentist', 'Target keyword': 'emergency dentist', Brand: 'Northfield Dental', Status: 'New', 'Current title': '', 'Current description': '', H1: '', 'Recommended title': '', 'Recommended description': '', 'Title options': '', 'Description options': '', Notes: '' },
  { URL: 'https://northfield-dental.example.com/implants', 'Target keyword': 'dental implants', Brand: 'Northfield Dental', Status: 'Done', 'Current title': 'Dental Implants | Northfield Dental', 'Current description': '…', H1: 'Dental implants', 'Recommended title': '…', 'Recommended description': '…', 'Title options': '', 'Description options': '', Notes: '' },
];
const LEADS = [{ Date: '2026-12-08 14:20', Name: 'Tom Reid', Email: 'tom.reid@example.com', Company: 'Reid Plumbing', Website: '', Service: 'SEO', Budget: '£500', Message: 'How much is SEO?', Need: 'Wants SEO pricing', Urgency: 'low', Score: 30, Grade: 'cold', Reason: 'budget well under your minimum, business email, low urgency', Status: 'New' }];
const ONBOARDING = [{ Client: 'Harbour Coffee Co', Task: 'Social account access', Owner: 'Client', Due: '2026-06-17', Status: 'Done' }];

const TASKS = `all | Send welcome email and contract copy | Account manager | 0
all | Set up shared folder and reporting sheet | Account manager | 2
all | Brand assets, logo files and tone of voice notes | Client | 3
all | Kick-off call | Account manager | 3
SEO | Google Search Console and Analytics access | Client | 2
SEO | Technical SEO audit | SEO lead | 10
Paid ads | Google Ads and Meta ad account access | Client | 2
Paid ads | Conversion and call tracking check | Ads lead | 5
Social media | Social media account access | Client | 2
Social media | First month content plan | Content lead | 7
Websites | Hosting and domain access | Client | 3
Email marketing | Email platform access | Client | 2`;

export default {
  id: 'marketing-agency',
  sheets: SHEETS,
  examples: { Leads: LEADS, Clients: CLIENTS, Metrics: METRICS, Reports: REPORTS, Content: CONTENT, Watchlist: WATCHLIST.map(({ row_number, ...r }) => r), SEO: SEO_ROWS, Onboarding: ONBOARDING },
  workflows: [
    {
      slug: '01-lead-capture-and-scoring',
      name: 'Lead capture and scoring',
      summary: 'Every enquiry from your website form gets a 0-100 score from clear rules (budget, fit, urgency), lands in your lead sheet and gets a personal first reply. Hot leads are posted to Slack straight away.',
      accounts: ['Google Sheets', 'Gmail', 'Slack', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your website form posts to the workflow’s webhook URL.',
      setup: [
        'Point your form at the **Website form** node’s Production URL (Webflow, WordPress form plugins, Typeform and most form tools can send a POST webhook). Fields it reads: name, email, company, website, service, budget, message, source.',
        'Set **minBudget** (the smallest monthly budget you take on), **servicesOffered** and **bookingLink** in Settings. The scoring rules are in the **Score the lead** node if you want to change the weights.',
        'Leave **autoSend** off to start: replies are saved as Gmail drafts. Pick the Slack channel for hot leads in **slackChannel**.',
      ],
      test: 'Click **Test workflow**. The sample enquiry (a dental clinic with a £3,000 monthly budget that wants to start soon) scores as hot, is added to Leads, gets a reply draft in Gmail and is posted to Slack.',
      build(f) {
        f.webhook('Website form', 'agency-lead');
        f.manual(); f.sample([{ body: { name: 'Jamie Clarke', email: 'jamie.clarke@example.com', company: 'Northfield Dental', website: 'https://northfield-dental.example.com', service: 'Paid ads', budget: '£3,000 a month', source: 'Website', message: 'We opened a second clinic in March and need more new-patient bookings there. We tried Google Ads ourselves but spent a lot and got very few calls. Hoping to start in the next few weeks.' } }]);
        f.settings([...BASE, ['currency', '£'], ['minBudget', 1500, 'number'], ['servicesOffered', 'SEO, Paid ads, Social media, Websites, Email marketing'], ['bookingLink', 'https://example.com/book-a-call'], ['autoSend', false], ['slackChannel', '#new-leads']]);
        f.code('Clean up the lead', js`${NOW_FN}
const b = $json.body || $json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && String(v).trim()) return String(v).trim(); } return ''; };
const budget = pick('budget', 'Budget', 'monthly_budget');
// Budget as a number: the highest amount written, with "k" meaning thousand ("3-5k" counts as 5,000).
const k = /\d\s*k\b/i.test(budget);
const nums = (budget.match(/\d[\d,.]*/g) || []).map(n => parseFloat(n.replace(/,/g, ''))).filter(n => n > 0).map(n => k && n < 1000 ? n * 1000 : n);
return { json: {
  Date: stamp(),
  Name: pick('name', 'full_name', 'Name'),
  Email: pick('email', 'Email', 'email_address').toLowerCase(),
  Company: pick('company', 'Company', 'business', 'organisation', 'organization'),
  Website: pick('website', 'Website', 'url', 'site'),
  Service: pick('service', 'Service', 'services', 'interest'),
  Budget: budget,
  Message: pick('message', 'Message', 'details', 'comments', 'notes'),
  Source: pick('source', 'utm_source') || 'Website',
  budgetValue: nums.length ? Math.max(...nums) : 0,
} };`, { each: true });
        f.ai('Read the enquiry', {
          system: ex(`'You are the new business assistant at ' + ${S('agencyName')} + ', a marketing agency offering ' + ${S('servicesOffered')} + '. Read each enquiry, judge how urgent it is and write the first reply. Never invent prices, results, case studies or availability. Keep it short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=New enquiry
Name: {{ $json.Name }}
Company: {{ $json.Company }}
Website: {{ $json.Website }}
Service asked for: {{ $json.Service }}
Budget: {{ $json.Budget }}
Message: {{ $json.Message }}

Return JSON with these keys:
- need: one sentence on what they want
- service: the closest of: {{ $('Settings').first().json.servicesOffered }}, or "other"
- urgency: "high" (wants to start within a month, or describes a problem costing them now), "medium" (clear need, no timing) or "low" (just asking or researching)
- urgency_reason: one short sentence
- reply_subject: short and specific
- reply_body: under 120 words. Thank them by first name, reflect their need in one line, ask at most two questions for what's missing, invite them to book a call here: {{ $('Settings').first().json.bookingLink }}, and sign off as {{ $('Settings').first().json.yourName }}, {{ $('Settings').first().json.agencyName }}.`,
          mock: JSON.stringify({ need: 'More new-patient bookings for their second clinic, after a self-run Google Ads campaign brought few calls.', service: 'Paid ads', urgency: 'high', urgency_reason: 'Wants to start within weeks and is losing ad spend now.', reply_subject: 'More bookings for your second clinic', reply_body: 'Hi Jamie,\n\nThanks for getting in touch. Getting a second clinic busy is a great problem to solve, and clicks that don’t turn into calls is something we look at a lot.\n\nTwo quick questions: do you track calls from your ads at the moment, and which treatments matter most for the new clinic?\n\nIf it’s easier, book a 20-minute call here and we’ll go through your account together: https://example.com/book-a-call\n\nBest,\nSam Carter, Your Agency' }),
        });
        f.code('Read the AI answer', parseAi('Read the enquiry', 'Clean up the lead', { need: '', service: 'other', urgency: 'medium', urgency_reason: 'Not judged (AI reply unreadable)', reply_subject: 'Thanks for your enquiry', reply_body: '' }), { each: true });
        f.code('Score the lead', js`// Transparent scoring, out of 100. Change the weights here to match how you sell.
const l = $json, s = $('Settings').first().json;
const free = ['gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'hotmail.com', 'hotmail.co.uk', 'outlook.com', 'live.com', 'icloud.com', 'aol.com', 'proton.me', 'protonmail.com', 'gmx.com'];
let score = 0; const why = [];
const add = (n, reason) => { score += n; why.push(reason); };
const min = Number(s.minBudget) || 0;
if (!l.budgetValue) add(5, 'no budget given');
else if (l.budgetValue >= min) add(30, 'budget meets your minimum');
else if (l.budgetValue >= min / 2) add(15, 'budget a little under your minimum');
else why.push('budget well under your minimum');
const domain = l.Email.split('@')[1] || '';
if (domain && !free.includes(domain)) add(10, 'business email');
if (l.Website) add(10, 'has a website');
const offered = String(s.servicesOffered || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
const service = offered.includes(String(l.service || '').toLowerCase()) ? l.service : '';
if (service) add(15, 'wants a service you offer');
if (l.Message.length > 80) add(5, 'detailed message');
const urgency = ['high', 'medium', 'low'].includes(l.urgency) ? l.urgency : 'medium';
add(urgency === 'high' ? 30 : urgency === 'medium' ? 15 : 0, urgency + ' urgency');
const grade = score >= 70 ? 'hot' : score >= 40 ? 'warm' : 'cold';
return { json: { ...l, service: service || l.Service || 'other', urgency, score, grade, reason: why.join(', ') } };`, { each: true });
        f.code('Row for the sheet', js`const l = $json;
return { json: { Date: l.Date, Name: l.Name, Email: l.Email, Company: l.Company, Website: l.Website, Service: l.service, Budget: l.Budget, Message: l.Message,
  Need: l.need, Urgency: l.urgency, Score: l.score, Grade: l.grade, Reason: l.reason, Status: 'New' } };`, { each: true });
        f.sheetAppend('Save to Leads', 'Leads');
        f.if('Has an email and a reply?', [[ex(`$('Score the lead').item.json.Email`), 'string:notEmpty'], [ex(`$('Score the lead').item.json.reply_body`), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Score the lead').item.json.Email`), subject: ex(`$('Score the lead').item.json.reply_subject`), message: ex(`$('Score the lead').item.json.reply_body`) };
        f.gmailSend('Send the reply', mail);
        f.gmailDraft('Save reply as draft', mail);
        f.if('Hot lead?', [[ex(`$('Score the lead').item.json.grade`), 'string:equals', 'hot']]);
        f.slack('Post to Slack', `=🔥 *Hot lead: {{ $('Score the lead').item.json.Name }}{{ $('Score the lead').item.json.Company ? ' (' + $('Score the lead').item.json.Company + ')' : '' }}* · {{ $('Score the lead').item.json.score }}/100
{{ $('Score the lead').item.json.need }}
Service: {{ $('Score the lead').item.json.service }} · Budget: {{ $('Score the lead').item.json.Budget || 'not given' }} · {{ $('Score the lead').item.json.urgency_reason }}
Why hot: {{ $('Score the lead').item.json.reason }}
{{ $('Score the lead').item.json.Email }}{{ $('Score the lead').item.json.Website ? ' · ' + $('Score the lead').item.json.Website : '' }}`);
        f.chain('Website form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Clean up the lead', 'Read the enquiry', 'Read the AI answer', 'Score the lead', 'Row for the sheet', 'Save to Leads', 'Has an email and a reply?', 'Send automatically?', 'Send the reply', 'Hot lead?', 'Post to Slack');
        f.link('Send automatically?', 'Save reply as draft', { out: 1 });
        f.link('Save reply as draft', 'Hot lead?');
        f.link('Has an email and a reply?', 'Hot lead?', { out: 1 });
      },
    },
    {
      slug: '02-monthly-client-report-summary',
      name: 'Monthly client report summary',
      summary: 'Once a month each client gets a clear email from their account manager: the numbers with month-on-month changes, what went well, what to watch and next month’s focus, written from your Metrics sheet.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs on the 3rd of every month at 08:00.',
      setup: [
        'List clients in the **Clients** tab (Active = `Yes`). Each month, add one row per client to **Metrics**: Month as `YYYY-MM` (format that column as plain text), Sessions, Leads, Ad spend, Revenue (leave blank if it doesn’t apply), Top channel and Notes on what you did.',
        'The workflow reports on the latest month in the sheet for each client and logs it in **Reports**, so nobody gets the same report twice. Set **reportMonth** (e.g. `2026-11`) to report on a specific month instead.',
        'Leave **autoSend** off to get Gmail drafts you can check first. All the numbers and changes are worked out in the **Numbers for each client** node, not by the AI.',
      ],
      test: 'Paste the example rows from `sheet-template/examples/` into Clients, Metrics and Reports, then click **Test workflow**. Northfield Dental gets a November report draft; Harbour Coffee Co is skipped because its November report is already in Reports.',
      build(f) {
        f.schedule('Monthly on the 3rd', '0 8 3 * *'); f.manual();
        f.settings([...BASE, ['currency', '£'], ['reportMonth', ''], ['autoSend', false]]);
        f.sheetRead('Read Clients', 'Clients', { mock: CLIENTS });
        f.sheetRead('Read Metrics', 'Metrics', { mock: METRICS });
        f.sheetRead('Read Reports', 'Reports', { mock: REPORTS });
        f.code('Numbers for each client', js`// All the maths happens here, so the AI only ever words numbers it is given.
const s = $('Settings').first().json, cur = s.currency || '';
const toMonth = v => {
  if (typeof v === 'number' && v > 20000) return new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 7);
  const t = String(v || '').trim(); const m = t.match(/^(\d{4})-(\d{1,2})/); if (m) return m[1] + '-' + m[2].padStart(2, '0');
  const d = Date.parse('1 ' + t); return isNaN(d) ? '' : new Date(d + 12 * 3600e3).toISOString().slice(0, 7);
};
const label = m => new Date(m + '-15T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const num = v => { const n = parseFloat(String(v === undefined || v === null ? '' : v).replace(/[^\d.\-]/g, '')); return isNaN(n) ? null : n; };
const whole = n => Math.round(n).toLocaleString('en-GB');
const money = (n, dp = 0) => cur + n.toLocaleString('en-GB', { minimumFractionDigits: dp, maximumFractionDigits: dp });
const change = (a, b) => b ? (a >= b ? 'up ' : 'down ') + Math.abs(Math.round((a - b) / b * 100)) + '%' : '';
const done = new Set($('Read Reports').all().map(r => toMonth(r.json.Month) + '|' + String(r.json.Client).trim().toLowerCase()));
const metrics = $('Read Metrics').all().map(r => ({ ...r.json, month: toMonth(r.json.Month) })).filter(r => r.month && r.Client);
const out = [];
for (const { json: c } of $('Read Clients').all()) {
  if (!c.Client || !/@/.test(c['Contact email'] || '') || /^no$/i.test(String(c.Active || '').trim())) continue;
  const rows = metrics.filter(r => String(r.Client).trim().toLowerCase() === String(c.Client).trim().toLowerCase()).sort((a, b) => a.month.localeCompare(b.month));
  if (!rows.length) continue;
  const now = s.reportMonth ? rows.find(r => r.month === toMonth(s.reportMonth)) : rows[rows.length - 1];
  if (!now || done.has(now.month + '|' + String(c.Client).trim().toLowerCase())) continue;
  const prev = rows.filter(r => r.month < now.month).pop();
  const pl = prev ? label(prev.month) : '';
  const lines = [];
  const points = (a, b) => (a >= b ? 'up ' : 'down ') + Math.abs(a - b).toFixed(1) + ' points';
const line = (name, a, b, fmt, diff = change) => { if (a === null) return; lines.push(name + ': ' + fmt(a) + (b !== null && b !== undefined && prev ? ' (' + diff(a, b) + ' on ' + pl + ': ' + fmt(b) + ')' : '')); };
  const v = k => num(now[k]), p = k => prev ? num(prev[k]) : null;
  line('Website sessions', v('Sessions'), p('Sessions'), whole);
  line('Leads', v('Leads'), p('Leads'), whole);
  line('Ad spend', v('Ad spend'), p('Ad spend'), n => money(n));
  line('Revenue', v('Revenue'), p('Revenue'), n => money(n));
  const ratio = (a, b) => a !== null && b ? a / b : null;
  line('Cost per lead', ratio(v('Ad spend'), v('Leads')), prev ? ratio(p('Ad spend'), p('Leads')) : null, n => money(n, 2));
  line('Lead conversion rate', ratio(v('Leads'), v('Sessions')) !== null ? ratio(v('Leads'), v('Sessions')) * 100 : null, prev && ratio(p('Leads'), p('Sessions')) !== null ? ratio(p('Leads'), p('Sessions')) * 100 : null, n => n.toFixed(1) + '%', points);
  line('Return on ad spend', ratio(v('Revenue'), v('Ad spend')), prev ? ratio(p('Revenue'), p('Ad spend')) : null, n => n.toFixed(1) + 'x');
  out.push({ json: { client: c.Client, contact: c['Contact name'] || '', email: c['Contact email'], manager: c['Account manager'] || s.yourName, month: now.month, monthLabel: label(now.month),
    numbers: lines.join('\n'), topChannel: now['Top channel'] || '', notes: now.Notes || '', previous: pl } });
}
return out;`);
        f.ai('Write the summary', {
          system: ex(`'You are an account manager at ' + ${S('agencyName')} + ' writing a monthly results email to a client. Be clear, honest and brief. Use only the figures and notes given and copy figures exactly as written. Never calculate new numbers, never invent reasons for a change and never promise results. If something went down, say so plainly. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Client: {{ $json.client }} (contact: {{ $json.contact }})
Month: {{ $json.monthLabel }}
The numbers:
{{ $json.numbers }}
Top channel: {{ $json.topChannel }}
What we did / notes: {{ $json.notes || 'none' }}

Return JSON with these keys:
- subject: e.g. "Your November results: leads up 28%", using a figure from the list
- intro: 2 sentences summing up the month
- wins: an array of 2-3 short points, each tied to a figure or a note above
- watch: an array of 0-2 short points on anything that went the wrong way or needs a decision. [] if nothing.
- next_month: an array of 2-3 practical focus points, based only on the notes and numbers`,
          mock: JSON.stringify({ subject: 'Your November results: leads up 28%', intro: 'November was a strong month for Northfield Dental. Leads rose to 78 while ad spend only went up slightly, so each lead cost less.', wins: ['Leads up 28% on October, to 78', 'Cost per lead down 19% to £32.05', 'The new implants landing page went live on 6 November'], watch: ['Ad spend went up 4% to £2,500, so it is worth agreeing the budget for next month'], next_month: ['Compare enquiries from the new implants page with the old page', 'Review the search terms report and add negatives after pausing two keywords', 'Plan a January follow-up for the whitening offer enquiries'] }),
        });
        f.code('Read the AI answer', parseAi('Write the summary', 'Numbers for each client', { subject: '', intro: '', wins: [], watch: [], next_month: [] }), { each: true });
        f.code('Build the email', js`const r = $json;
const list = v => (Array.isArray(v) ? v : []).filter(Boolean).map(x => '• ' + x).join('\n');
const first = (r.contact || '').split(' ')[0] || 'there';
const body = 'Hi ' + first + ',\n\n' + (r.intro ? r.intro + '\n\n' : '')
  + 'The numbers for ' + r.monthLabel + '\n' + r.numbers
  + (list(r.wins) ? '\n\nWhat went well\n' + list(r.wins) : '')
  + (list(r.watch) ? '\n\nWorth watching\n' + list(r.watch) : '')
  + (list(r.next_month) ? '\n\nNext month we’ll focus on\n' + list(r.next_month) : '')
  + '\n\nHappy to talk any of this through.\n\nBest,\n' + r.manager + '\n' + $('Settings').first().json.agencyName;
return { json: { ...r, subject: r.subject || 'Your ' + r.monthLabel + ' results', body } };`, { each: true });
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Build the email').item.json.email`), subject: ex(`$('Build the email').item.json.subject`), message: ex(`$('Build the email').item.json.body`) };
        f.gmailSend('Send to the client', mail);
        f.gmailDraft('Save as draft', mail);
        f.code('Row for Reports', js`${NOW_FN}
const r = $('Build the email').item.json;
return { json: { Date: stamp(), Month: r.month, Client: r.client, 'Sent to': r.email, Status: $('Settings').first().json.autoSend ? 'Sent' : 'Draft' } };`, { each: true });
        f.sheetAppend('Log in Reports', 'Reports');
        f.chain('Monthly on the 3rd', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Clients', 'Read Metrics', 'Read Reports', 'Numbers for each client', 'Write the summary', 'Read the AI answer', 'Build the email', 'Send automatically?', 'Send to the client', 'Row for Reports', 'Log in Reports');
        f.link('Send automatically?', 'Save as draft', { out: 1 });
        f.link('Save as draft', 'Row for Reports');
      },
    },
    {
      slug: '03-blog-to-social-posts',
      name: 'Blog to social posts',
      summary: 'Each new blog post becomes a LinkedIn post, an X thread, an Instagram caption, a Facebook post and a newsletter blurb, saved to your Content tab for review, with a note in Slack when they’re ready.',
      accounts: ['Google Sheets', 'Slack', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks your blog’s RSS feed every 2 hours.',
      setup: [
        'Put your blog’s RSS feed address in **blogFeedUrl** (WordPress: `yoursite.com/feed`; Webflow, Ghost, Squarespace and Substack all have one). For a client’s blog, duplicate the workflow and change the feed and **brandVoice**.',
        'Only posts from the last **lookbackDays** are picked up, at most **maxPostsPerRun** at a time. Posts already in the Content tab are skipped.',
        'Drafts land in the Content tab with Status `Draft`. Change it to `Posted` when they go out.',
      ],
      test: 'Set **blogFeedUrl** and click **Test workflow**. Your newest post from the last week gets five drafts in the Content tab and a Slack message. Posts already in the Content tab are skipped.',
      build(f) {
        f.schedule('Every 2 hours', '0 */2 * * *'); f.manual();
        f.settings([...BASE, ['blogFeedUrl', 'https://example.com/blog/feed'], ['brandVoice', 'clear, practical and friendly, no jargon or hype'], ['lookbackDays', 7, 'number'], ['maxPostsPerRun', 2, 'number'], ['slackChannel', '#content']]);
        f.rss('Read the blog feed', ex(S('blogFeedUrl')), { mock: BLOG });
        f.sheetRead('Read Content', 'Content', { mock: CONTENT });
        f.code('New posts only', js`const s = $('Settings').first().json;
const done = new Set($('Read Content').all().map(i => String(i.json['Source URL'] || '').trim()).filter(Boolean));
const since = Date.now() - (Number(s.lookbackDays) || 7) * 864e5;
const text = h => String(h || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<\/(p|h[1-6]|li)>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#8217;|&rsquo;/g, "'").replace(/[ \t]+/g, ' ').replace(/\n\s+/g, '\n').trim();
return $('Read the blog feed').all().map(i => i.json)
  .filter(p => p.link && !done.has(p.link) && Date.parse(p.isoDate || p.pubDate || 0) >= since)
  .sort((a, b) => Date.parse(a.isoDate || a.pubDate) - Date.parse(b.isoDate || b.pubDate))
  .slice(0, Number(s.maxPostsPerRun) || 2)
  .map(p => ({ json: { title: p.title, url: p.link, article: text(p['content:encoded'] || p.content || p.contentSnippet || p.summary).slice(0, 6000) } }));`);
        f.ai('Write the social posts', {
          system: ex(`'You write social posts for ' + ${S('agencyName')} + '. Voice: ' + ${S('brandVoice')} + '. Turn one article into posts for each platform using only points the article makes. Never invent statistics, quotes, results or claims. Keep each post natural for its platform. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Article: {{ $json.title }}
{{ $json.article }}

Write {link} wherever the article link should go. It is replaced with the real link for you.

Return JSON with these keys:
- linkedin_post: 120-200 words. A strong first line, short paragraphs, ends with "Read more: {link}", at most 3 hashtags.
- x_thread: an array of 3-5 posts, each under 260 characters. The first is the hook; the last ends with {link}.
- instagram_caption: 3-5 short lines, ends with "Link in bio" and 5 relevant hashtags.
- facebook_post: 60-100 words, ends with {link}.
- newsletter_blurb: 40-70 words, ends with "Read it here: {link}".`,
          mock: JSON.stringify({ linkedin_post: 'Clicks but no calls? It’s rarely the ads themselves.\n\nWhen local businesses tell us Google Ads isn’t working, we usually find one of three things:\n\n1. The landing page answers the wrong question. Someone searching for an emergency appointment shouldn’t have to dig for it.\n2. Call tracking is missing, so the campaigns that bring calls look like they do nothing.\n3. Broad keywords with no negatives, quietly spending on searches like “dentist jobs”.\n\nFix those three and you’ll know which clicks turn into calls.\n\nRead more: {link}\n\n#GoogleAds #PPC #LocalMarketing', x_thread: ['Getting clicks from Google Ads but no calls? It’s usually one of three things 🧵', '1. The landing page answers the wrong question. Send each ad group to a page that answers that exact search.', '2. No call tracking. Without it, the campaigns that drive calls look useless and budget drifts to the wrong keywords.', '3. Broad keywords, no negatives. Check the search terms report weekly. Full breakdown: {link}'], instagram_caption: 'Clicks but no calls? 📞\nCheck your landing page first.\nThen your call tracking.\nThen your search terms.\nLink in bio.\n#GoogleAds #PPCtips #LocalBusiness #DigitalMarketing #SmallBusinessTips', facebook_post: 'If your Google Ads get clicks but the phone stays quiet, the ads might not be the problem. We see the same three issues again and again: landing pages that don’t answer the search, missing call tracking, and broad keywords with no negatives eating the budget. Our new article walks through each one and how to fix it. {link}', newsletter_blurb: 'Clicks but no calls? This week’s article covers the three places we usually find the problem in local Google Ads accounts, from landing pages to call tracking and negative keywords, with a fix for each. Read it here: {link}' }),
        });
        f.code('Read the AI answer', parseAi('Write the social posts', 'New posts only', { linkedin_post: '', x_thread: [], instagram_caption: '', facebook_post: '', newsletter_blurb: '' }), { each: true });
        f.code('Posts for the sheet', js`${NOW_FN}
// One row per platform. The real link replaces {link}; X counts every link as 23 characters.
const rows = [];
for (const { json: p } of $('Read the AI answer').all()) {
  const fill = s => String(s || '').split('{link}').join(p.url).trim();
  const add = (platform, post, chars, status) => { if (post) rows.push({ json: { Date: stamp(), 'Source title': p.title, 'Source URL': p.url, Platform: platform, Post: post, Characters: chars || post.length, Status: status || 'Draft' } }); };
  add('LinkedIn', fill(p.linkedin_post));
  const thread = (Array.isArray(p.x_thread) ? p.x_thread : [p.x_thread]).map(fill).filter(Boolean);
  const xLen = t => t.split(p.url).join('x'.repeat(23)).length;
  const longest = Math.max(0, ...thread.map(xLen));
  add('X thread', thread.map((t, i) => (thread.length > 1 ? (i + 1) + '/' + thread.length + ' ' : '') + t).join('\n\n'), longest, longest > 274 ? 'Draft: a post is over 280 characters' : '');
  add('Instagram', fill(p.instagram_caption));
  add('Facebook', fill(p.facebook_post));
  add('Newsletter', fill(p.newsletter_blurb));
  if (!p.ai_ok) add('All', 'The AI reply could not be read. Run the workflow again or check the AI step.', 0, 'Error');
}
return rows;`);
        f.sheetAppend('Save to Content', 'Content');
        f.code('Message for the team', js`const rows = $('Posts for the sheet').all().map(i => i.json);
const titles = [...new Set(rows.map(r => r['Source title']))];
const sheet = 'https://docs.google.com/spreadsheets/d/' + $('Settings').first().json.sheetId;
return [{ json: { text: '📝 ' + rows.length + ' social drafts ready from: ' + titles.map(t => '“' + t + '”').join(', ') + '\n' + [...new Set(rows.map(r => r.Platform))].join(' · ') + '\nReview them in the Content tab: ' + sheet } }];`);
        f.slack('Tell the team on Slack', ex('$json.text'));
        f.chain('Every 2 hours', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read the blog feed', 'Read Content', 'New posts only', 'Write the social posts', 'Read the AI answer', 'Posts for the sheet', 'Save to Content', 'Message for the team', 'Tell the team on Slack');
      },
    },
    {
      slug: '04-competitor-page-change-monitor',
      name: 'Competitor page change monitor',
      summary: 'Watches competitor pricing, offer and service pages every morning. When a page really changes you get a plain-English summary of what was added and removed in Slack, and every change is logged.',
      accounts: ['Google Sheets', 'Slack', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every day at 07:00.',
      setup: [
        'Add pages to the **Watchlist** tab: Name, URL, What to watch (e.g. “prices and plans”) and Active = `Yes`. Leave the other columns empty: the workflow fills them.',
        'The first check of a page saves a baseline. From then on, only real text changes count. Tiny edits under **minChangedChars** are logged quietly, and lines containing any word in **ignoreText** (cookie banners, copyright years) are ignored.',
        'Alerts go to **slackChannel** for medium and high importance changes. Pages built entirely in JavaScript may show little text; check the **Last snapshot** column after the first run.',
      ],
      test: 'Add a page to the Watchlist and click **Test workflow** twice: the first run saves a baseline, the second shows “no change”. To see a change alert, edit one line of its **Last snapshot** cell, type anything into **Last hash** and run it again: the summary appears in Slack and the Changes tab.',
      build(f) {
        f.schedule('Every morning', '0 7 * * *'); f.manual();
        f.settings([...BASE, ['slackChannel', '#competitors'], ['minChangedChars', 40, 'number'], ['ignoreText', IGNORE_DEFAULT]]);
        f.sheetRead('Read Watchlist', 'Watchlist', { mock: WATCHLIST });
        f.code('Pages to check', js`return $input.all().filter(i => /^https?:\/\//.test(String(i.json.URL || '').trim()) && !/^no$/i.test(String(i.json.Active || '').trim()));`);
        fetchPage(f, 'Fetch the page', RIVAL_NEW);
        f.code('Compare with last check', js`${NOW_FN}
${PAGE_FN}
${HASH_FN}
const row = $('Pages to check').item.json, s = $('Settings').first().json;
const status = Number($json.statusCode) || 0;
const html = typeof $json.body === 'string' ? $json.body : typeof $json.data === 'string' ? $json.data : '';
const base = { Name: row.Name, URL: row.URL, watch: row['What to watch'] || '', checked: stamp(), lastChange: row['Last change'] || '', changed: false, added: [], removed: [] };
if (status >= 400 || !html) return { json: { ...base, result: 'Could not load the page (' + (status || 'no response') + ')', hash: row['Last hash'] || '', snapshot: row['Last snapshot'] || '' } };
const ignore = String(s.ignoreText || '').split(',').map(w => w.trim().toLowerCase()).filter(Boolean);
const lines = visibleLines(html, ignore);
const text = lines.join('\n');
const hash = cyrb53(text);
const snapshot = text.slice(0, 40000); // a Google Sheets cell holds up to 50,000 characters
if (!row['Last hash']) return { json: { ...base, result: 'Baseline saved', hash, snapshot } };
if (hash === String(row['Last hash'])) return { json: { ...base, result: 'No change', hash, snapshot } };
const before = String(row['Last snapshot'] || '').split('\n').filter(Boolean);
const was = new Set(before), now = new Set(lines);
const added = lines.filter(l => !was.has(l)), removed = before.filter(l => !now.has(l));
const size = [...added, ...removed].join('').length;
const real = size >= (Number(s.minChangedChars) || 0);
return { json: { ...base, result: real ? 'Changed' : 'Small change (' + size + ' characters)', changed: real, lastChange: real ? stamp().slice(0, 10) : base.lastChange, added: added.slice(0, 40), removed: removed.slice(0, 40), hash, snapshot } };`, { each: true });
        f.code('Update for Watchlist', js`const p = $json;
return { json: { URL: p.URL, 'Last checked': p.checked + ' · ' + p.result, 'Last hash': p.hash, 'Last change': p.lastChange, 'Last snapshot': p.snapshot } };`, { each: true });
        f.sheetUpdate('Save the check', 'Watchlist', 'URL');
        f.if('Changed?', [[ex(`$('Compare with last check').item.json.changed`), 'boolean:true']]);
        f.ai('Explain the change', {
          system: ex(`'You monitor competitor websites for ' + ${S('agencyName')} + '. Explain what changed on a page using only the lines added and removed. Never guess at reasons, never invent figures, and say so if the change looks cosmetic. Keep it short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Page: {{ $json.Name }} ({{ $json.URL }})
What we watch here: {{ $json.watch || 'anything important' }}

Lines added:
{{ $json.added.join('\\n') || 'none' }}

Lines removed:
{{ $json.removed.join('\\n') || 'none' }}

Return JSON with these keys:
- summary: 1-2 sentences in plain English on what changed, quoting prices or offers exactly as written
- category: "pricing", "offer", "product", "messaging", "team" or "other"
- importance: "high" (prices, plans, offers or new products), "medium" (new claims or services) or "low" (wording, layout or dates)
- action: one short suggestion for what to check or do, or ""`,
          mock: JSON.stringify({ summary: 'Rival Studio added a Starter plan at £600 a month and raised Growth from £1,200 to £1,450 a month. The free website audit offer was replaced with “No setup fee if you sign before 31 January”.', category: 'pricing', importance: 'high', action: 'Compare your entry-level package with their new £600 Starter plan.' }),
        });
        f.code('Read the AI answer', parseAi('Explain the change', 'Compare with last check', { summary: 'The page changed (summary unavailable).', category: 'other', importance: 'medium', action: '' }), { each: true });
        f.code('Row for Changes', js`const c = $json;
return { json: { Date: c.checked, Name: c.Name, URL: c.URL, Category: c.category, Importance: c.importance, Summary: c.summary + (c.action ? ' Next: ' + c.action : ''),
  Added: c.added.join('\n').slice(0, 20000), Removed: c.removed.join('\n').slice(0, 20000) } };`, { each: true });
        f.sheetAppend('Log in Changes', 'Changes');
        f.if('Worth an alert?', [[ex(`$('Read the AI answer').item.json.importance`), 'string:notEquals', 'low']]);
        f.slack('Alert on Slack', `=👀 *{{ $('Read the AI answer').item.json.Name }}* changed ({{ $('Read the AI answer').item.json.category }}, {{ $('Read the AI answer').item.json.importance }})
{{ $('Read the AI answer').item.json.summary }}
{{ $('Read the AI answer').item.json.action ? '→ ' + $('Read the AI answer').item.json.action : '' }}
{{ $('Read the AI answer').item.json.URL }}`);
        f.chain('Every morning', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Watchlist', 'Pages to check', 'Fetch the page', 'Compare with last check', 'Update for Watchlist', 'Save the check', 'Changed?', 'Explain the change', 'Read the AI answer', 'Row for Changes', 'Log in Changes', 'Worth an alert?', 'Alert on Slack');
      },
    },
    {
      slug: '05-seo-title-and-description-writer',
      name: 'SEO title and description writer',
      summary: 'Add a page and its target keyword to your sheet and the workflow reads the live page, checks the current title, description and H1, and writes three length-checked options for each, with the best pick filled in.',
      accounts: ['Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every hour (and on demand) and picks up rows with Status = New.',
      setup: [
        'In the **SEO** tab, add the page URL, the **Target keyword** and the **Brand** name, and set **Status** to `New`.',
        'The page is fetched as a normal visitor would see it, so it must be public. Titles are kept to 60 characters and descriptions to 160, and the keyword is checked in each option.',
        'Copy the recommended title and description into your CMS or SEO plugin, then set Status to `Done`.',
      ],
      test: 'Add a page with Status `New` (or paste the rows from `sheet-template/examples/SEO.csv` and change the URL to one of your pages), then click **Test workflow**. The row gets the current tags, three options each, a recommended pair and notes, and its status changes to `Ready`.',
      build(f) {
        f.schedule('Every hour', '20 * * * *'); f.manual();
        f.settings(BASE);
        f.sheetRead('Read SEO', 'SEO', { mock: SEO_ROWS });
        f.code('Pages to do', js`return $input.all().filter(i => String(i.json.Status || '').trim().toLowerCase() === 'new' && /^https?:\/\//.test(String(i.json.URL || '').trim()));`);
        fetchPage(f, 'Fetch the page', DENTAL_PAGE);
        f.code('Read the page', js`${PAGE_FN}
const row = $('Pages to do').item.json;
const html = typeof $json.body === 'string' ? $json.body : typeof $json.data === 'string' ? $json.data : '';
const get = re => { const m = html.match(re); return m ? decodeHtml(m[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim() : ''; };
const title = get(/<title[^>]*>([\s\S]*?)<\/title>/i);
const description = get(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i) || get(/<meta[^>]+content=["']([^"']*)["'][^>]*name=["']description["']/i);
const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => decodeHtml(m[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim());
const h2s = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/gi)].map(m => decodeHtml(m[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()).slice(0, 8);
const text = pageText(html.replace(/<h1[\s\S]*?<\/h1>/i, ''));
const status = Number($json.statusCode) || 0;
return { json: { ...row, loaded: status < 400 && !!html, status, title, description, h1: h1s[0] || '', h1Count: h1s.length, h2s, text: text.slice(0, 2500), words: text.split(/\s+/).filter(Boolean).length } };`, { each: true });
        f.ai('Write titles and descriptions', {
          system: 'You are an SEO copywriter. Write page titles and meta descriptions that match what the page really offers. Use only facts from the page text: never invent prices, awards, ratings, years or locations. Write for people first: clear, specific, no keyword stuffing, no ALL CAPS. Reply ONLY with a JSON object, no other text.',
          prompt: `=Page: {{ $json.URL }}
Brand: {{ $json.Brand }}
Target keyword: {{ $json['Target keyword'] }}
Current title: {{ $json.title || 'none' }}
Current meta description: {{ $json.description || 'none' }}
H1: {{ $json.h1 || 'none' }}
Subheadings: {{ $json.h2s.join(' | ') }}
Page text:
{{ $json.text }}

Return JSON with these keys:
- titles: an array of 3 page titles, 45-60 characters each, with the target keyword near the start and the brand at the end if it fits
- descriptions: an array of 3 meta descriptions, 130-155 characters each, using the keyword once, with a clear benefit and a call to action
- notes: one short sentence on the most useful on-page fix you can see (for example the H1 not matching the keyword), or ""`,
          mock: JSON.stringify({ titles: ['Emergency Dentist: Same-Day Appointments | Northfield Dental', 'Emergency Dentist | Call Before 10am | Northfield Dental', 'Emergency Dental Care for Toothache and Broken Teeth'], descriptions: ['In pain? Our emergency dentist holds same-day slots every weekday morning. Call before 10am and we’ll do our best to see you today.', 'Emergency dentist for severe toothache, broken teeth or swelling. We ease the pain first and explain options and costs. Call or book online.', 'Need an emergency dentist? Northfield Dental keeps emergency slots every weekday morning for toothache, broken teeth and lost fillings.'], notes: 'The H1 “Need a dentist today?” doesn’t include “emergency dentist”; consider adding it.' }),
        });
        f.code('Read the AI answer', parseAi('Write titles and descriptions', 'Read the page', { titles: [], descriptions: [], notes: '' }), { each: true });
        f.code('Pick the best', js`// Length and keyword checks happen here, so the recommendation always fits.
const p = $json;
const kw = String(p['Target keyword'] || '').trim().toLowerCase();
const has = t => !kw || t.toLowerCase().includes(kw);
const clean = v => (Array.isArray(v) ? v : []).map(t => String(t).replace(/\s+/g, ' ').trim()).filter(Boolean);
const pick = (list, min, max) => list.find(t => t.length >= min && t.length <= max && has(t)) || list.find(t => t.length >= min && t.length <= max) || list.filter(t => t.length <= max).sort((a, b) => b.length - a.length)[0] || '';
const titles = clean(p.titles), descs = clean(p.descriptions);
const bestTitle = pick(titles, 30, 60), bestDesc = pick(descs, 70, 160);
const notes = [];
if (!p.loaded) notes.push('Could not load the page (status ' + (p.status || 'none') + ')');
if (p.title.length > 60) notes.push('Current title is ' + p.title.length + ' characters (over 60, likely cut off in Google)');
if (!p.title) notes.push('Page has no title');
if (!p.description) notes.push('Page has no meta description');
else if (p.description.length > 160) notes.push('Current description is ' + p.description.length + ' characters (over 160)');
if (kw && p.h1 && !p.h1.toLowerCase().includes(kw)) notes.push('H1 does not contain the keyword');
if (p.h1Count !== 1) notes.push('Page has ' + p.h1Count + ' H1 headings (aim for one)');
if (p.loaded && p.words < 300) notes.push('Thin content: about ' + p.words + ' words');
if (p.notes) notes.push(p.notes);
const opt = list => list.map(t => '(' + t.length + ') ' + t).join('\n');
return { json: { URL: p.URL, 'Current title': p.title, 'Current description': p.description, H1: p.h1, 'Recommended title': bestTitle, 'Recommended description': bestDesc,
  'Title options': opt(titles), 'Description options': opt(descs), Notes: notes.join('. '), Status: p.loaded && bestTitle && bestDesc ? 'Ready' : 'Check' } };`, { each: true });
        f.sheetUpdate('Save to the SEO tab', 'SEO', 'URL');
        f.chain('Every hour', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read SEO', 'Pages to do', 'Fetch the page', 'Read the page', 'Write titles and descriptions', 'Read the AI answer', 'Pick the best', 'Save to the SEO tab');
      },
    },
    {
      slug: '06-new-client-onboarding',
      name: 'New client onboarding',
      summary: 'When a client signs, they get a warm welcome email with their next steps and what you need from them, the onboarding tasks are added to your sheet with due dates, and the team gets the checklist in Slack.',
      accounts: ['Google Sheets', 'Gmail', 'Slack', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your onboarding form, CRM or proposal tool posts to the workflow’s webhook URL when a client signs.',
      setup: [
        'Point your form or CRM at the **New client** node’s Production URL. Fields it reads: client, contact_name, email, services (comma separated), start_date (YYYY-MM-DD), website, account_manager, notes.',
        'Edit the task list in **tasks** (Settings): one task per line as `service | task | owner | working days after start`. Use `all` for tasks every client gets. Tasks owned by `Client` become the “what we need from you” list in the welcome email.',
        'Set **kickoffLink** (your booking page) and leave **autoSend** off to check the first few welcome emails as drafts.',
      ],
      test: 'Click **Test workflow**. Harbour Coffee Co (SEO and social media) gets a welcome draft, a row in Clients, eight onboarding tasks with due dates and a checklist in Slack.',
      build(f) {
        f.webhook('New client', 'agency-new-client');
        f.manual(); f.sample([{ body: { client: 'Harbour Coffee Co', contact_name: 'Lucy Bennett', email: 'lucy.bennett@example.com', services: 'SEO, Social media', start_date: '2027-01-04', website: 'https://harbourcoffee.example.com', account_manager: 'Jo Hart', notes: 'Opening a second roastery café in February and wants local buzz before then.' } }]);
        f.settings([...BASE, ['kickoffLink', 'https://example.com/book-kickoff'], ['autoSend', false], ['slackChannel', '#clients'], ['tasks', TASKS]]);
        f.code('Clean up the client', js`${NOW_FN}
const b = $json.body || $json, s = $('Settings').first().json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && String(v).trim()) return String(v).trim(); } return ''; };
const services = pick('services', 'service', 'Services').split(/[,;\n]/).map(x => x.trim()).filter(Boolean);
const iso = d => d.toISOString().slice(0, 10);
const startRaw = pick('start_date', 'startDate', 'start');
const start = /^\d{4}-\d{2}-\d{2}/.test(startRaw) ? startRaw.slice(0, 10) : stamp().slice(0, 10);
const addWorkingDays = (from, n) => { const d = new Date(from + 'T12:00:00Z'); let left = n; while (left > 0) { d.setUTCDate(d.getUTCDate() + 1); if (d.getUTCDay() % 6 !== 0) left--; } return iso(d); };
const wanted = services.map(x => x.toLowerCase());
const tasks = String(s.tasks || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(p => p.length >= 4 && p[1])
  .filter(p => p[0].toLowerCase() === 'all' || wanted.some(w => w.includes(p[0].toLowerCase()) || p[0].toLowerCase().includes(w)))
  .map(p => ({ task: p[1], owner: p[2], due: addWorkingDays(start, Number(p[3]) || 0) }))
  .sort((a, b) => a.due.localeCompare(b.due));
const manager = pick('account_manager', 'accountManager', 'owner') || s.yourName;
return { json: { Date: stamp(), client: pick('client', 'company', 'Client'), contact: pick('contact_name', 'name', 'contact'), email: pick('email', 'Email').toLowerCase(),
  services, start, website: pick('website', 'url'), manager, notes: pick('notes', 'message'),
  tasks: tasks.map(t => ({ ...t, owner: /^account manager$/i.test(t.owner) ? manager : t.owner })),
  needs: tasks.filter(t => /^client$/i.test(t.owner)).map(t => t.task + ' (by ' + t.due + ')') } };`, { each: true });
        f.ai('Write the welcome email', {
          system: ex(`'You are an account manager at ' + ${S('agencyName')} + ', a marketing agency, welcoming a new client. Warm, organised and brief. Use only the services, dates and tasks given. Never promise results or invent deliverables. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=New client: {{ $json.client }}
Contact: {{ $json.contact }}
Services: {{ $json.services.join(', ') }}
Start date: {{ $json.start }}
Their notes: {{ $json.notes || 'none' }}
Our first steps: {{ $json.tasks.filter(t => !/^client$/i.test(t.owner)).map(t => t.task + ' (' + t.due + ')').join('; ') }}
What we need from them: {{ $json.needs.join('; ') || 'nothing yet' }}
Kick-off booking link: {{ $('Settings').first().json.kickoffLink }}

Return JSON with these keys:
- subject: a warm, specific subject line
- body: under 170 words. Welcome them by first name, confirm the services and start date, mention their notes in one line if given, say what happens in the first two weeks, list what we need from them as bullet points with the dates given, ask them to book the kick-off call with the link, and sign off as {{ $json.manager }}, {{ $('Settings').first().json.agencyName }}.`,
          mock: JSON.stringify({ subject: 'Welcome to Your Agency, Harbour Coffee Co', body: 'Hi Lucy,\n\nWelcome aboard! We’re looking forward to starting SEO and social media for Harbour Coffee Co on 4 January, and to helping build some local buzz before the new roastery café opens in February.\n\nIn the first two weeks we’ll set up your shared folder and reporting sheet, start a technical SEO audit and put together your first month’s content plan.\n\nTo get going, we’ll need:\n• Brand assets, logo files and tone of voice notes (by 2027-01-07)\n• Google Search Console and Analytics access (by 2027-01-06)\n• Social media account access (by 2027-01-06)\n\nPlease book our kick-off call here: https://example.com/book-kickoff\n\nBest,\nJo Hart, Your Agency' }),
        });
        f.code('Read the AI answer', parseAi('Write the welcome email', 'Clean up the client', { subject: '', body: '' }), { each: true });
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Read the AI answer').item.json.email`), subject: ex(`$('Read the AI answer').item.json.subject || 'Welcome to ' + $('Settings').first().json.agencyName`), message: ex(`$('Read the AI answer').item.json.body`) };
        f.gmailSend('Send the welcome email', mail);
        f.gmailDraft('Save welcome as draft', mail);
        f.code('Row for Clients', js`const c = $('Read the AI answer').item.json;
return { json: { Client: c.client, 'Contact name': c.contact, 'Contact email': c.email, 'Account manager': c.manager, Services: c.services.join(', '), 'Start date': c.start, Website: c.website, Active: 'Yes' } };`, { each: true });
        f.sheetAppend('Add to Clients', 'Clients');
        f.code('Task list', js`const c = $('Read the AI answer').first().json;
return c.tasks.map(t => ({ json: { Client: c.client, Task: t.task, Owner: t.owner, Due: t.due, Status: 'To do' } }));`);
        f.sheetAppend('Add to Onboarding', 'Onboarding');
        f.code('Message for the team', js`const c = $('Read the AI answer').first().json;
const lines = c.tasks.map(t => '• ' + t.due + ' · ' + t.task + ' (' + t.owner + ')');
return [{ json: { text: '🎉 New client: *' + c.client + '* (' + c.services.join(', ') + '), starting ' + c.start + '. Account manager: ' + c.manager + '.\n' + (c.notes ? 'Notes: ' + c.notes + '\n' : '') + '\nOnboarding checklist:\n' + lines.join('\n') + '\n\nWelcome email ' + ($('Settings').first().json.autoSend ? 'sent' : 'is waiting in Gmail drafts') + '.' } }];`);
        f.slack('Post the checklist', ex('$json.text'));
        f.chain('New client', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Clean up the client', 'Write the welcome email', 'Read the AI answer', 'Send automatically?', 'Send the welcome email', 'Row for Clients', 'Add to Clients', 'Task list', 'Add to Onboarding', 'Message for the team', 'Post the checklist');
        f.link('Send automatically?', 'Save welcome as draft', { out: 1 });
        f.link('Save welcome as draft', 'Row for Clients');
      },
    },
  ],
};
