// Real Estate pack: 7 workflows that share one Google Sheet (tabs: Leads, Missed calls, Listings, Buyers, Matches).
import { S, ex, parseAi, NOW_FN } from '../lib/n8n.mjs';

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['businessName', 'Your Agency'],
  ['agentName', 'Sam Carter'],
  ['agentEmail', 'you@example.com'],
  ['timezone', 'Europe/London'],
];

export const SHEETS = {
  Leads: ['Date', 'Name', 'Email', 'Phone', 'Source', 'Message', 'Intent', 'Budget', 'Area', 'Property type', 'Timeline', 'Score', 'Reason', 'Status', 'Last contacted', 'Follow-ups'],
  'Missed calls': ['Date', 'Caller', 'Call status', 'Texted back'],
  Listings: ['Listing ID', 'Status', 'Address', 'Area', 'Type', 'Price', 'Bedrooms', 'Bathrooms', 'Size', 'Features', 'Seller name', 'Seller email', 'Views this week', 'Enquiries this week', 'Viewings this week', 'Feedback', 'Headline', 'Description', 'Social caption', 'SMS blurb'],
  Buyers: ['Name', 'Email', 'Phone', 'Looking to', 'Areas', 'Type', 'Min budget', 'Max budget', 'Min bedrooms', 'Notes', 'Active'],
  Matches: ['Date', 'Listing ID', 'Buyer email'],
};

// Sample rows, used for the test data and the sheet template examples.
const LISTINGS = [
  { 'Listing ID': 'L-1042', Status: 'New', Address: '14 Orchard Lane', Area: 'Hillside', Type: 'House', Price: 485000, Bedrooms: 3, Bathrooms: 2, Size: '1,350 sq ft', Features: 'south-facing garden, new kitchen 2024, off-street parking for 2, 8 min walk to station', 'Seller name': 'Priya Shah', 'Seller email': 'priya.shah@example.com', 'Views this week': '', 'Enquiries this week': '', 'Viewings this week': '', Feedback: '', Headline: '', Description: '', 'Social caption': '', 'SMS blurb': '', row_number: 2 },
  { 'Listing ID': 'L-1037', Status: 'Live', Address: 'Flat 6, 22 Quay Street', Area: 'Marina', Type: 'Apartment', Price: 320000, Bedrooms: 2, Bathrooms: 1, Size: '780 sq ft', Features: 'balcony with water view, lift, concierge, allocated parking', 'Seller name': 'Tom Reid', 'Seller email': 'tom.reid@example.com', 'Views this week': 412, 'Enquiries this week': 6, 'Viewings this week': 3, Feedback: 'Loved the view; two felt the second bedroom is small; one asked about service charge', Headline: 'Two-bed marina apartment with balcony views', Description: 'x', 'Social caption': 'x', 'SMS blurb': 'x', row_number: 3 },
];
const BUYERS = [
  { Name: 'Alex Morgan', Email: 'alex.morgan@example.com', Phone: '+447700900123', 'Looking to': 'buy', Areas: 'Hillside, Old Town', Type: 'House', 'Min budget': 400000, 'Max budget': 500000, 'Min bedrooms': 3, Notes: 'Needs parking, two kids at Hillside Primary', Active: 'Yes' },
  { Name: 'Jordan Lee', Email: 'jordan.lee@example.com', Phone: '', 'Looking to': 'buy', Areas: 'Marina', Type: 'Apartment', 'Min budget': 250000, 'Max budget': 340000, 'Min bedrooms': 2, Notes: 'Works from home, wants a second bedroom as office', Active: 'Yes' },
];
const LEADS = [
  { Date: '2026-12-01 09:12', Name: 'Chris Patel', Email: 'chris.patel@example.com', Phone: '+447700900456', Source: 'Website', Message: 'Looking for a 2 bed flat in Marina, around 300k, first-time buyer.', Intent: 'buy', Budget: '300000', Area: 'Marina', 'Property type': 'Apartment', Timeline: '3-6 months', Score: 'warm', Reason: 'Clear budget and area, no fixed date', Status: 'New', 'Last contacted': '2026-12-01 09:13', 'Follow-ups': 0, row_number: 2 },
  { Date: '2026-12-10 16:40', Name: 'Dana Ward', Email: 'dana.ward@example.com', Phone: '', Source: 'Portal', Message: 'Can you value my house?', Intent: 'sell', Budget: '', Area: '', 'Property type': 'House', Timeline: '', Score: 'hot', Reason: 'Valuation request', Status: 'Booked', 'Last contacted': '2026-12-10 16:41', 'Follow-ups': 0, row_number: 3 },
];

export default {
  id: 'real-estate',
  sheets: SHEETS,
  examples: { Listings: LISTINGS.map(({ row_number, ...r }) => r), Buyers: BUYERS, Leads: LEADS.map(({ row_number, ...r }) => r) },
  workflows: [
    {
      slug: '01-instant-lead-reply',
      name: 'Instant lead reply and scoring',
      summary: 'Every website or portal enquiry is scored hot, warm or cold, saved to your lead sheet and answered by email within a minute. Hot leads ping you straight away.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your website or portal form posts to the workflow’s webhook URL.',
      setup: [
        'Point your form at the **Website form** node’s Production URL (most form tools, Webflow, WordPress plugins and Zapier-style forwarders can send a POST webhook). Fields it reads: name, email, phone, message, source.',
        'Leave **autoSend** off to start: replies are saved as Gmail drafts so you can check the tone. Switch it on when you’re happy.',
      ],
      test: 'Click **Test workflow**. The sample enquiry (Chris, 2-bed in Marina) is scored, added to Leads and a reply draft appears in Gmail.',
      build(f) {
        f.webhook('Website form', 'real-estate-lead');
        f.manual(); f.sample([{ body: { name: 'Chris Patel', email: 'chris.patel@example.com', phone: '+44 7700 900456', source: 'Website', message: 'Hi, we are looking for a 2 bed flat in the Marina area, budget around £300k. First-time buyers, mortgage agreed in principle. Could we see something this month?' } }]);
        f.settings([...BASE, ['autoSend', false], ['areasYouCover', 'Marina, Hillside, Old Town']]);
        f.code('Clean up the lead', `${NOW_FN}
const b = $json.body || $json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && String(v).trim()) return String(v).trim(); } return ''; };
return { json: {
  Date: stamp(),
  Name: pick('name', 'full_name', 'Name', 'fullName'),
  Email: pick('email', 'Email', 'email_address').toLowerCase(),
  Phone: pick('phone', 'Phone', 'mobile', 'tel').replace(/[^+\\d]/g, ''),
  Source: pick('source', 'utm_source', 'Source') || 'Website',
  Message: pick('message', 'Message', 'enquiry', 'comments', 'notes'),
} };`, { each: true });
        f.ai('Qualify and draft a reply', {
          system: ex(`'You are the lead assistant for ' + ${S('businessName')} + ', a real estate agency covering ' + ${S('areasYouCover')} + '. Score new enquiries and write the first reply. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=New enquiry
Name: {{ $json.Name }}
Email: {{ $json.Email }}
Phone: {{ $json.Phone }}
Source: {{ $json.Source }}
Message: {{ $json.Message }}

Return JSON with these keys:
- intent: "buy", "rent", "sell", "let", "invest" or "other"
- budget: number or range as written, or ""
- area: area or street mentioned, or ""
- property_type: e.g. "Apartment", "House", or ""
- timeline: e.g. "this month", "3-6 months", or ""
- score: "hot" (wants a viewing or valuation, or has budget and a timeline under 3 months), "warm" (some details, no urgency) or "cold" (vague or just browsing)
- reason: one short sentence explaining the score
- reply_subject: a short, specific subject line
- reply_body: the email reply. Under 120 words. Thank them by first name, refer to what they asked, ask at most two questions for missing details (budget, area, timeline, mortgage or selling status), suggest a quick call or a viewing, and sign off as {{ $('Settings').first().json.agentName }}, {{ $('Settings').first().json.businessName }}. Never invent properties, prices or availability.`,
          mock: '{"intent":"buy","budget":"300000","area":"Marina","property_type":"Apartment","timeline":"this month","score":"hot","reason":"Mortgage agreed, clear budget and area, wants to view this month.","reply_subject":"Your 2-bed search in Marina","reply_body":"Hi Chris,\\n\\nThanks for getting in touch. A 2-bed in Marina around £300k with your mortgage agreed puts you in a strong position.\\n\\nTwo quick questions so I only send what fits: do you need parking, and is a balcony a must?\\n\\nIf it helps, I can call you tomorrow and line up viewings this month.\\n\\nBest,\\nSam Carter, Your Agency"}',
        });
        f.code('Read the AI answer', parseAi('Qualify and draft a reply', 'Clean up the lead', { intent: 'other', budget: '', area: '', property_type: '', timeline: '', score: 'warm', reason: 'Not scored (AI reply unreadable)', reply_subject: 'Thanks for your enquiry', reply_body: '' }), { each: true });
        f.code('Row for the sheet', `const l = $json;
return { json: { Date: l.Date, Name: l.Name, Email: l.Email, Phone: l.Phone, Source: l.Source, Message: l.Message,
  Intent: l.intent, Budget: l.budget, Area: l.area, 'Property type': l.property_type, Timeline: l.timeline,
  Score: l.score, Reason: l.reason, Status: 'New', 'Last contacted': l.Email && l.reply_body ? l.Date : '', 'Follow-ups': 0 } };`, { each: true });
        f.sheetAppend('Save to Leads', 'Leads');
        f.if('Has an email and a reply?', [[ex(`$('Read the AI answer').item.json.Email`), 'string:notEmpty'], [ex(`$('Read the AI answer').item.json.reply_body`), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Read the AI answer').item.json.Email`), subject: ex(`$('Read the AI answer').item.json.reply_subject`), message: ex(`$('Read the AI answer').item.json.reply_body`) };
        f.gmailSend('Send the reply', mail);
        f.gmailDraft('Save reply as draft', mail);
        f.if('Hot lead?', [[ex(`$('Read the AI answer').item.json.score`), 'string:equals', 'hot']]);
        f.gmailSend('Alert the agent', {
          to: ex(S('agentEmail')),
          subject: ex(`'🔥 Hot lead: ' + $('Read the AI answer').item.json.Name + ' (' + $('Read the AI answer').item.json.intent + ')'`),
          message: `={{ $('Read the AI answer').item.json.Name }} just enquired and looks ready to move.

Why: {{ $('Read the AI answer').item.json.reason }}
Phone: {{ $('Read the AI answer').item.json.Phone || 'not given' }}
Email: {{ $('Read the AI answer').item.json.Email || 'not given' }}
Budget: {{ $('Read the AI answer').item.json.budget || '?' }} · Area: {{ $('Read the AI answer').item.json.area || '?' }} · Timeline: {{ $('Read the AI answer').item.json.timeline || '?' }}

Their message:
{{ $('Read the AI answer').item.json.Message }}

Call them while they’re still on your website.`,
        });
        f.chain('Website form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Clean up the lead', 'Qualify and draft a reply', 'Read the AI answer', 'Row for the sheet', 'Save to Leads', 'Has an email and a reply?', 'Send automatically?', 'Send the reply', 'Hot lead?', 'Alert the agent');
        f.link('Send automatically?', 'Save reply as draft', { out: 1 });
        f.link('Save reply as draft', 'Hot lead?');
        f.link('Has an email and a reply?', 'Hot lead?', { out: 1 });
      },
    },
    {
      slug: '02-missed-call-text-back',
      name: 'Missed-call text back',
      summary: 'When you can’t pick up, the caller gets a friendly text from your business number within seconds, the call is logged, and you get an email with their number.',
      accounts: ['Twilio (a phone number)', 'Google Sheets', 'Gmail'],
      trigger: 'Twilio calls the workflow when a forwarded call ends unanswered.',
      setup: [
        'In Twilio, buy a local number (or port yours) and create a **TwiML Bin** with: `<Response><Dial timeout="20" action="YOUR_PRODUCTION_URL">+YOUR_MOBILE</Dial></Response>`. Use the **Twilio call ended** node’s Production URL for the action.',
        'Set that TwiML Bin as the number’s “A call comes in” handler. Calls ring your mobile; if you don’t answer in 20 seconds, the caller gets your text.',
        'Fill **twilioNumber** (the Twilio number, in +44… format) and edit **textMessage** in Settings.',
      ],
      test: 'Click **Test workflow**. The sample is a missed call (no-answer) from a UK number: the text, the log row and your email are created.',
      build(f) {
        f.webhook('Twilio call ended', 'missed-call', { respond: true });
        f.manual(); f.sample([{ body: { From: '+447700900789', To: '+447700900000', DialCallStatus: 'no-answer', CallSid: 'CA0000000000000000000000000000test' } }]);
        f.settings([...BASE, ['twilioNumber', '+447700900000'], ['textMessage', 'Hi, it’s {business}. Sorry we missed your call! Are you looking to buy, sell or rent? Reply here and we’ll get straight back to you.']]);
        f.respond('Answer Twilio', ex(`['no-answer', 'busy', 'failed', 'canceled'].includes(($json.body || {}).DialCallStatus) ? '<Response><Say>Sorry we missed you. We will text you right away.</Say></Response>' : '<Response><Hangup/></Response>'`));
        f.code('Was the call missed?', `${NOW_FN}
const b = $json.body || $json;
const status = String(b.DialCallStatus || b.CallStatus || '').toLowerCase();
const caller = String(b.From || '').trim();
const missed = ['no-answer', 'busy', 'failed', 'canceled'].includes(status) && /^\\+\\d{7,15}$/.test(caller);
// Text each caller at most once every 12 hours (remembered between runs of the active workflow).
const memory = $getWorkflowStaticData('global');
memory.texted = memory.texted || {};
const recent = memory.texted[caller] && Date.now() - memory.texted[caller] < 12 * 3600e3;
if (missed && !recent) memory.texted[caller] = Date.now();
const text = String(${S('textMessage')}).replace('{business}', ${S('businessName')});
return { json: { Date: stamp(), Caller: caller, 'Call status': status, sendText: missed && !recent, text } };`, { each: true });
        f.if('Text them back?', [[ex('$json.sendText'), 'boolean:true']]);
        f.sms('Send the text', { to: ex(`$('Was the call missed?').item.json.Caller`), message: ex(`$('Was the call missed?').item.json.text`) });
        f.code('Row for the log', `const c = $('Was the call missed?').item.json;
return { json: { Date: c.Date, Caller: c.Caller, 'Call status': c['Call status'], 'Texted back': 'Yes' } };`, { each: true });
        f.sheetAppend('Log the call', 'Missed calls');
        f.gmailSend('Tell the agent', {
          to: ex(S('agentEmail')),
          subject: ex(`'Missed call from ' + $('Was the call missed?').item.json.Caller + ' (texted back)'`),
          message: `=You missed a call from {{ $('Was the call missed?').item.json.Caller }} at {{ $('Was the call missed?').item.json.Date }}.

They’ve been sent this text:
"{{ $('Was the call missed?').item.json.text }}"

Replies go to your Twilio number. Call them back when you can.`,
        });
        f.chain('Twilio call ended', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Answer Twilio', 'Was the call missed?', 'Text them back?', 'Send the text', 'Row for the log', 'Log the call', 'Tell the agent');
      },
    },
    {
      slug: '03-listing-copy-writer',
      name: 'Listing copy writer',
      summary: 'Add a property to your Listings sheet with status “New” and the workflow writes the portal headline and description, a social caption and an SMS blurb, then fills them in for you.',
      accounts: ['Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every hour (and on demand) and picks up rows with Status = New.',
      setup: ['In the Listings tab, add a row with the facts (address, area, type, price, bedrooms, bathrooms, size, features) and set **Status** to `New`.', 'Change **tone** in Settings to match your brand.'],
      test: 'Add a listing with Status `New` (or paste the 14 Orchard Lane row from `sheet-template/examples/Listings.csv`) and click **Test workflow**. The row gets its headline, description, caption and SMS blurb, and its status changes to “Copy ready”.',
      build(f) {
        f.schedule('Every hour', '0 * * * *'); f.manual();
        f.settings([...BASE, ['tone', 'warm, confident and factual'], ['currency', '£']]);
        f.sheetRead('Read Listings', 'Listings', { mock: LISTINGS });
        f.code('New listings only', `return $input.all().filter(i => String(i.json.Status || '').trim().toLowerCase() === 'new' && i.json.Address);`);
        f.ai('Write the listing copy', {
          system: ex(`'You write property listings for ' + ${S('businessName')} + '. Tone: ' + ${S('tone')} + '. Use only the facts given. Never invent features, distances or prices. Describe the property, never the kind of person who should live there. Reply ONLY with a JSON object.'`),
          prompt: `=Property
Address: {{ $json.Address }} ({{ $json.Area }})
Type: {{ $json.Type }}
Price: {{ $('Settings').first().json.currency }}{{ $json.Price }}
Bedrooms: {{ $json.Bedrooms }} · Bathrooms: {{ $json.Bathrooms }} · Size: {{ $json.Size }}
Features: {{ $json.Features }}

Return JSON with:
- headline: under 70 characters, leads with the best feature
- description: 120-180 words for property portals, short paragraphs, ends with a call to book a viewing
- social_caption: 2-3 short lines for Instagram or Facebook plus 5 relevant hashtags
- sms_blurb: under 155 characters for texting matched buyers`,
          mock: '{"headline":"3-bed Hillside home with south-facing garden","description":"Set on a quiet lane in Hillside, this three-bedroom house pairs a brand-new 2024 kitchen with a sunny south-facing garden.\\n\\nThe ground floor flows from the kitchen into the living space, with the garden just outside. Upstairs are three bedrooms and two bathrooms across 1,350 sq ft.\\n\\nOff-street parking for two cars and an 8-minute walk to the station make daily life easy.\\n\\nBook a viewing today.","social_caption":"Just listed in Hillside 🏡\\nNew kitchen, south-facing garden, parking for two.\\n#JustListed #Hillside #HouseForSale #NewHome #PropertyForSale","sms_blurb":"Just listed: 3-bed Hillside house, new kitchen, south garden, parking for 2, 8 min to station. £485,000. Reply VIEW to book."}',
        });
        f.code('Read the AI answer', parseAi('Write the listing copy', 'New listings only', { headline: '', description: '', social_caption: '', sms_blurb: '' }), { each: true });
        f.code('Copy for the sheet', `const l = $json;
return { json: { 'Listing ID': l['Listing ID'], Headline: l.headline, Description: l.description, 'Social caption': l.social_caption, 'SMS blurb': l.sms_blurb, Status: l.ai_ok ? 'Copy ready' : 'New' } };`, { each: true });
        f.sheetUpdate('Save the copy', 'Listings', 'Listing ID');
        f.chain('Every hour', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Listings', 'New listings only', 'Write the listing copy', 'Read the AI answer', 'Copy for the sheet', 'Save the copy');
      },
    },
    {
      slug: '04-viewing-reminders',
      name: 'Viewing reminders',
      summary: 'Reads your Google Calendar every hour and reminds buyers about their viewing 24 hours and 2 hours before: by text if there’s a mobile number, by email otherwise.',
      accounts: ['Google Calendar', 'Twilio', 'Gmail'],
      trigger: 'Runs every hour.',
      setup: [
        'Book viewings in Google Calendar with **Viewing** in the title and the property in **Location**. Put the buyer’s name, mobile and email in the description, for example: `Buyer: Alex Morgan, +447700900123, alex@example.com`.',
        'Set **calendarId** (`primary` for your main calendar), **twilioNumber** and **timezone** in Settings.',
      ],
      test: 'Click **Test workflow**. It reminds anyone with a viewing 23–24 hours or 1–2 hours from now. Create a test event at the right time to see it fire.',
      build(f) {
        f.schedule('Every hour', '5 * * * *'); f.manual();
        f.settings([...BASE, ['calendarId', 'primary'], ['twilioNumber', '+447700900000']]);
        const soon = h => new Date(Date.now() + h * 3600e3).toISOString();
        f.calendarEvents('Get the next day of events', {
          calendar: ex(S('calendarId')), after: ex('$now.toISO()'), before: ex(`$now.plus({ hours: 25 }).toISO()`),
          mock: [
            { summary: 'Viewing: 14 Orchard Lane', location: '14 Orchard Lane, Hillside', description: 'Buyer: Alex Morgan, +447700900123, alex.morgan@example.com', start: { dateTime: soon(23.5) } },
            { summary: 'Viewing: Flat 6, 22 Quay Street', location: 'Flat 6, 22 Quay Street, Marina', description: 'Buyer: Jordan Lee, jordan.lee@example.com', start: { dateTime: soon(1.5) } },
            { summary: 'Team meeting', start: { dateTime: soon(3) } },
          ],
        });
        f.code('Who needs a reminder?', `const tz = ${S('timezone')} || 'UTC';
const out = [];
for (const { json: e } of $input.all()) {
  if (!/viewing/i.test(e.summary || '')) continue;
  const start = new Date((e.start && (e.start.dateTime || e.start.date)) || 0);
  const hours = (start - Date.now()) / 3600e3;
  const kind = hours >= 23 && hours < 24 ? 'tomorrow' : hours >= 1 && hours < 2 ? 'soon' : '';
  if (!kind) continue;
  const text = String(e.description || '');
  const phone = (text.match(/\\+\\d[\\d ]{7,16}\\d/) || [''])[0].replace(/ /g, '');
  const email = (text.match(/[\\w.+-]+@[\\w-]+\\.[\\w.-]+/) || [(e.attendees || [])[0]?.email || ''])[0];
  const name = ((text.match(/buyer:\\s*([^,\\n]+)/i) || [])[1] || 'there').trim();
  const when = start.toLocaleString('en-GB', { timeZone: tz, weekday: 'long', hour: '2-digit', minute: '2-digit' });
  const place = e.location || e.summary.replace(/viewing:?\\s*/i, '');
  const first = name.split(' ')[0];
  const message = kind === 'tomorrow'
    ? \`Hi \${first}, a reminder of your viewing at \${place} on \${when}. Reply if you need to change the time. \${${S('agentName')}}, \${${S('businessName')}}\`
    : \`Hi \${first}, see you soon at \${place} (\${when}). \${${S('agentName')}}, \${${S('businessName')}}\`;
  out.push({ json: { name, phone, email, place, when, kind, message } });
}
return out;`);
        f.if('Has a mobile number?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the reminder', { to: ex('$json.phone'), message: ex('$json.message') });
        f.if('Has an email?', [[ex('$json.email'), 'string:notEmpty']]);
        f.gmailSend('Email the reminder', { to: ex('$json.email'), subject: ex(`'Your viewing at ' + $json.place`), message: ex('$json.message') });
        f.chain('Every hour', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Get the next day of events', 'Who needs a reminder?', 'Has a mobile number?', 'Text the reminder');
        f.link('Has a mobile number?', 'Has an email?', { out: 1 });
        f.link('Has an email?', 'Email the reminder');
      },
    },
    {
      slug: '05-new-listing-buyer-match',
      name: 'New listing buyer match',
      summary: 'Every morning, new listings are matched against your buyer list (area, type, budget, bedrooms) and a personal email for each match is waiting in your Gmail drafts.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every day at 09:00.',
      setup: ['Keep your buyers in the Buyers tab (areas as a comma list; leave a column empty to mean “any”). Set **Active** to `No` to pause someone.', 'Matches are recorded in the Matches tab, so nobody gets the same property twice.'],
      test: 'Paste the example rows from `sheet-template/examples/` into Listings and Buyers, then click **Test workflow**. Alex is matched to 14 Orchard Lane, a draft appears in Gmail and the match is recorded.',
      build(f) {
        f.schedule('Every morning', '0 9 * * *'); f.manual();
        f.settings([...BASE, ['currency', '£'], ['budgetStretch', 5, 'number']]);
        f.sheetRead('Read Listings', 'Listings', { mock: LISTINGS });
        f.sheetRead('Read Buyers', 'Buyers', { mock: BUYERS });
        f.sheetRead('Read Matches', 'Matches', { mock: [{ Date: '2026-12-01 09:00', 'Listing ID': 'L-1037', 'Buyer email': 'jordan.lee@example.com' }] });
        f.code('Match buyers to listings', `const stretch = 1 + (Number(${S('budgetStretch')}) || 0) / 100;
const num = v => Number(String(v || '').replace(/[^\\d.]/g, '')) || 0;
const list = v => String(v || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
const done = new Set($('Read Matches').all().map(m => m.json['Listing ID'] + '|' + String(m.json['Buyer email']).toLowerCase()));
const listings = $('Read Listings').all().map(i => i.json).filter(l => ['new', 'copy ready', 'live'].includes(String(l.Status).toLowerCase()) && l['Listing ID']);
const buyers = $('Read Buyers').all().map(i => i.json).filter(b => b.Email && String(b.Active).toLowerCase() !== 'no');
const out = [];
for (const l of listings) for (const b of buyers) {
  const key = l['Listing ID'] + '|' + String(b.Email).toLowerCase();
  if (done.has(key)) continue;
  const areas = list(b.Areas), type = String(b.Type || '').toLowerCase();
  if (areas.length && !areas.includes(String(l.Area).toLowerCase())) continue;
  if (type && type !== String(l.Type).toLowerCase()) continue;
  const price = num(l.Price);
  if (num(b['Max budget']) && price > num(b['Max budget']) * stretch) continue;
  if (num(b['Min budget']) && price < num(b['Min budget']) / stretch) continue;
  if (num(b['Min bedrooms']) && num(l.Bedrooms) < num(b['Min bedrooms'])) continue;
  out.push({ json: { listing: l, buyer: b } });
}
return out;`);
        f.ai('Write a personal email', {
          system: ex(`'You are ' + ${S('agentName')} + ' at ' + ${S('businessName')} + '. Write short, personal emails telling a buyer about a new property that fits what they asked for. Use only the facts given. Reply ONLY with a JSON object.'`),
          prompt: `=Buyer: {{ $json.buyer.Name }}
Looking for: {{ $json.buyer.Type || 'any type' }} in {{ $json.buyer.Areas || 'any area' }}, {{ $('Settings').first().json.currency }}{{ $json.buyer['Min budget'] }}-{{ $json.buyer['Max budget'] }}, {{ $json.buyer['Min bedrooms'] }}+ bedrooms
Their notes: {{ $json.buyer.Notes }}

Property: {{ $json.listing.Address }} ({{ $json.listing.Area }})
{{ $json.listing.Type }}, {{ $json.listing.Bedrooms }} bed, {{ $json.listing.Bathrooms }} bath, {{ $json.listing.Size }}, {{ $('Settings').first().json.currency }}{{ $json.listing.Price }}
Features: {{ $json.listing.Features }}
Headline: {{ $json.listing.Headline }}

Return JSON with:
- subject: under 60 characters
- body: under 110 words. Greet by first name, say why this one fits what they told you (link features to their notes where true), give the key facts, invite them to a viewing, sign off as the agent.`,
          mock: '{"subject":"Just listed in Hillside: 3 bed with parking","body":"Hi Alex,\\n\\nA house came on this morning that ticks your boxes: 14 Orchard Lane in Hillside. Three bedrooms, two bathrooms, a new 2024 kitchen and a south-facing garden, with off-street parking for two, which you said was a must. It’s £485,000.\\n\\nWould you like to see it before the weekend? I can hold a slot for you.\\n\\nBest,\\nSam Carter, Your Agency"}',
        });
        f.code('Read the AI answer', parseAi('Write a personal email', 'Match buyers to listings', { subject: 'A new property you may like', body: '' }), { each: true });
        f.if('Has an email body?', [[ex('$json.body'), 'string:notEmpty']]);
        f.gmailDraft('Draft for the agent', { to: ex('$json.buyer.Email'), subject: ex('$json.subject'), message: ex('$json.body') });
        f.code('Row for Matches', `${NOW_FN}
const m = $('Read the AI answer').item.json;
return { json: { Date: stamp(), 'Listing ID': m.listing['Listing ID'], 'Buyer email': m.buyer.Email } };`, { each: true });
        f.sheetAppend('Record the match', 'Matches');
        f.chain('Every morning', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Listings', 'Read Buyers', 'Read Matches', 'Match buyers to listings', 'Write a personal email', 'Read the AI answer', 'Has an email body?', 'Draft for the agent', 'Row for Matches', 'Record the match');
      },
    },
    {
      slug: '06-weekly-seller-update',
      name: 'Weekly seller update',
      summary: 'Every Monday, each seller gets a clear update on their property: views, enquiries, viewings, what buyers said and the next step, drafted from your Listings sheet for you to check and send.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every Monday at 08:00.',
      setup: ['Keep **Views this week**, **Enquiries this week**, **Viewings this week** and **Feedback** up to date in the Listings tab (copy the numbers from your portal dashboard on Fridays).', 'Updates go to Gmail drafts. Change the Gmail node to **Send** if you prefer.'],
      test: 'With at least one Live listing that has a seller email (the Quay Street row in `sheet-template/examples/Listings.csv` works), click **Test workflow**. A seller update appears in your Gmail drafts.',
      build(f) {
        f.schedule('Every Monday', '0 8 * * 1'); f.manual();
        f.settings(BASE);
        f.sheetRead('Read Listings', 'Listings', { mock: LISTINGS });
        f.code('Live listings with a seller', `return $input.all().filter(i => String(i.json.Status).toLowerCase() === 'live' && /@/.test(i.json['Seller email'] || ''));`);
        f.ai('Write the update', {
          system: ex(`'You are ' + ${S('agentName')} + ' at ' + ${S('businessName')} + '. Write honest, calm weekly updates to home sellers. Report the numbers as given, sum up buyer feedback fairly, and suggest one practical next step. Never promise an offer or a price. Reply ONLY with a JSON object.'`),
          prompt: `=Seller: {{ $json['Seller name'] }}
Property: {{ $json.Address }}, listed at {{ $json.Price }}
This week: {{ $json['Views this week'] || 0 }} online views, {{ $json['Enquiries this week'] || 0 }} enquiries, {{ $json['Viewings this week'] || 0 }} viewings
Buyer feedback: {{ $json.Feedback || 'none yet' }}

Return JSON with:
- subject: e.g. "Your weekly update: 22 Quay Street"
- body: under 150 words. Greet by first name, give the three numbers, sum up feedback in one or two sentences, one suggested next step, sign off as the agent.`,
          mock: '{"subject":"Your weekly update: 22 Quay Street","body":"Hi Tom,\\n\\nHere’s how Flat 6 did this week: 412 online views, 6 enquiries and 3 viewings.\\n\\nBuyers loved the balcony view. Two felt the second bedroom is on the small side, and one asked about the service charge.\\n\\nNext step: let’s add the service charge and a measured floor plan to the listing, so buyers see the room sizes before they visit. I can sort that this week if you’re happy.\\n\\nBest,\\nSam Carter, Your Agency"}',
        });
        f.code('Read the AI answer', parseAi('Write the update', 'Live listings with a seller', { subject: 'Your weekly update', body: '' }), { each: true });
        f.if('Has an update?', [[ex('$json.body'), 'string:notEmpty']]);
        f.gmailDraft('Draft to the seller', { to: ex(`$json['Seller email']`), subject: ex('$json.subject'), message: ex('$json.body') });
        f.chain('Every Monday', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Listings', 'Live listings with a seller', 'Write the update', 'Read the AI answer', 'Has an update?', 'Draft to the seller');
      },
    },
    {
      slug: '07-lead-follow-up',
      name: 'Lead follow-up sequence',
      summary: 'Leads that went quiet get a short, personal follow-up every few days (up to three), each one written from what they first asked. The sheet tracks who was contacted and when.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs on weekdays at 10:00.',
      setup: ['Works with the Leads tab filled by **Instant lead reply**. Change a lead’s **Status** to `Booked`, `Closed`, `Lost` or `Do not contact` to stop follow-ups.', 'Set **followUpDays** (days between emails) and **maxFollowUps** in Settings. Leave **autoSend** off to get drafts first.'],
      test: 'Paste the example rows from `sheet-template/examples/Leads.csv` and click **Test workflow**. Chris (contacted more than 3 days ago, still New) gets a follow-up draft and his row is updated; Dana (Booked) is skipped.',
      build(f) {
        f.schedule('Weekdays at 10:00', '0 10 * * 1-5'); f.manual();
        f.settings([...BASE, ['followUpDays', 3, 'number'], ['maxFollowUps', 3, 'number'], ['autoSend', false]]);
        f.sheetRead('Read Leads', 'Leads', { mock: LEADS });
        f.code('Leads due a follow-up', `${NOW_FN}
const stop = ['booked', 'closed', 'lost', 'do not contact', 'unsubscribed'];
const gap = Number(${S('followUpDays')}) || 3, max = Number(${S('maxFollowUps')}) || 3;
return $input.all().filter(i => {
  const l = i.json;
  return /@/.test(l.Email || '') && !stop.includes(String(l.Status).toLowerCase())
    && (Number(l['Follow-ups']) || 0) < max && daysSince(l['Last contacted'] || l.Date) >= gap;
});`);
        f.ai('Write the follow-up', {
          system: ex(`'You are ' + ${S('agentName')} + ' at ' + ${S('businessName')} + ', a real estate agency. Write short, friendly follow-ups to people who enquired and went quiet. No pressure, no invented properties or prices. Reply ONLY with a JSON object.'`),
          prompt: `=Lead: {{ $json.Name }}
First enquiry ({{ $json.Date }}): {{ $json.Message }}
Looking to: {{ $json.Intent }} · Area: {{ $json.Area }} · Budget: {{ $json.Budget }} · Timeline: {{ $json.Timeline }}
This is follow-up number {{ (Number($json['Follow-ups']) || 0) + 1 }}.

Return JSON with:
- subject: short and personal
- body: under 80 words. Follow-up 1: check in and offer help with their search. Follow-up 2: offer something useful (a call, a valuation, a list of new homes in their area). Follow-up 3: a polite last check-in that makes it easy to say “not now”. End with one line saying they can reply STOP to hear no more. Sign off as the agent.`,
          mock: '{"subject":"Still looking in Marina, Chris?","body":"Hi Chris,\\n\\nJust checking in on your 2-bed search in Marina. A few flats around £300k have come up since we spoke, and I’m happy to send the best two or line up viewings.\\n\\nWould a quick call this week help?\\n\\nBest,\\nSam Carter, Your Agency\\n\\nReply STOP and I won’t email again."}',
        });
        f.code('Read the AI answer', parseAi('Write the follow-up', 'Leads due a follow-up', { subject: 'Checking in', body: '' }), { each: true });
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        f.gmailSend('Send the follow-up', { to: ex(`$('Read the AI answer').item.json.Email`), subject: ex(`$('Read the AI answer').item.json.subject`), message: ex(`$('Read the AI answer').item.json.body`) });
        f.gmailDraft('Save as draft', { to: ex(`$('Read the AI answer').item.json.Email`), subject: ex(`$('Read the AI answer').item.json.subject`), message: ex(`$('Read the AI answer').item.json.body`) });
        f.code('Update for the sheet', `${NOW_FN}
const l = $('Read the AI answer').item.json;
return { json: { Email: l.Email, 'Last contacted': stamp(), 'Follow-ups': (Number(l['Follow-ups']) || 0) + 1 } };`, { each: true });
        f.sheetUpdate('Update the lead', 'Leads', 'Email');
        f.chain('Weekdays at 10:00', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Leads', 'Leads due a follow-up', 'Write the follow-up', 'Read the AI answer', 'Send automatically?', 'Send the follow-up', 'Update for the sheet', 'Update the lead');
        f.link('Send automatically?', 'Save as draft', { out: 1 });
        f.link('Save as draft', 'Update for the sheet');
      },
    },
  ],
};
