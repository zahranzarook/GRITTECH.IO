// Home Services & Trades pack: 6 workflows that share one Google Sheet (tabs: Missed calls, Quotes, Jobs, Service reminders).
// The Code-node helpers exported here (dates, phone numbers, the rating page) are also used by the clinics and salons packs.
import { createHash } from 'node:crypto';
import { S, ex, parseAi, NOW_FN } from '../lib/n8n.mjs';

const R = String.raw;

// ---- shared helpers (Code-node snippets and builder shortcuts) ------------------------------------
/** Dates as YYYY-MM-DD in the Settings time zone. Needs NOW_FN before it. Reads 2026-12-14, 14/12/2026, 12/14/2026 and sheet serial numbers. */
export const DATES_FN = R`const today = stamp().slice(0, 10);
const order = String(${S('dateOrder')} || 'DMY').toUpperCase();
const pad = v => String(v).padStart(2, '0');
const toDate = v => {
  if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5).toISOString().slice(0, 10);
  const s = String(v == null ? '' : v).trim(); let m;
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  if ((m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/))) {
    const a = +m[1], b = +m[2], y = m[3].length === 2 ? '20' + m[3] : m[3];
    const [d, mo] = a > 12 ? [a, b] : b > 12 ? [b, a] : order === 'MDY' ? [b, a] : [a, b];
    return y + '-' + pad(mo) + '-' + pad(d);
  }
  const t = Date.parse(s); return s && !isNaN(t) ? new Date(t).toISOString().slice(0, 10) : '';
};
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const daysFrom = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const addMonths = (d, n) => { const [y, m, dd] = d.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1 + n, 1)); const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(Math.min(dd, last)); };
const nice = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const monthYear = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });`;

/** Phone numbers to +E.164, emails, first names and {placeholder} templates. */
export const PEOPLE_FN = R`const cc = String(${S('defaultCountryCode')} || '+44');
const phone = v => { let p = String(v == null ? '' : v).replace(/[^+\d]/g, ''); if (!p) return ''; if (p.startsWith('00')) p = '+' + p.slice(2); else if (p.startsWith('0')) p = cc + p.slice(1); else if (!p.startsWith('+')) p = (p.length > 10 ? '+' : cc) + p; return /^\+\d{8,15}$/.test(p) ? p : ''; };
const email = v => { const e = String(v == null ? '' : v).trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ''; };
const first = n => String(n || '').trim().split(/\s+/)[0] || 'there';
const fill = (t, vals) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => vals[k] !== undefined && vals[k] !== null ? String(vals[k]) : m);
const said = v => /^(y|yes|true|1|ok)$/i.test(String(v == null ? '' : v).trim());
const refused = v => /^(n|no|false|0|stop)$/i.test(String(v == null ? '' : v).trim());`;

/** A small, mobile-friendly HTML page for the rating link. */
export const PAGE_FN = R`const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const page = (title, body, head) => '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">' + (head || '') + '<title>' + esc(title) + '</title><style>body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:460px;margin:48px auto;padding:0 16px;text-align:center;color:#1f2421;background:#fafaf7}h1{font-size:24px}p{line-height:1.5}a.star{display:block;margin:10px auto;padding:12px;border:1px solid #d9dcd6;border-radius:12px;background:#fff;font-size:28px;color:#e2a400;text-decoration:none}a.star span{color:#d9dcd6}a.btn{display:inline-block;margin-top:12px;padding:12px 20px;border-radius:10px;background:#1f2421;color:#fff;text-decoration:none}</style></head><body>' + body + '</body></html>';
const stars = (base, key, id) => [5, 4, 3, 2, 1].map(n => '<a class="star" href="' + esc(base + '?' + key + '=' + encodeURIComponent(id) + '&r=' + n) + '" aria-label="' + n + ' out of 5">' + '★'.repeat(n) + '<span>' + '★'.repeat(5 - n) + '</span></a>').join('');`;

const hookId = s => { const h = createHash('sha1').update(s).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };
/** A GET webhook that answers with a page (the rating link). Removed when verifying, like other triggers. */
export const linkHook = (f, name, path) => f.raw(name, 'n8n-nodes-base.webhook', 2, { httpMethod: 'GET', path, responseMode: 'responseNode', options: {} }, { trigger: true, webhookId: hookId(`${f.name}/${path}`) });
export const HTML = { contentType: 'text/html; charset=utf-8' };
/** YYYY-MM-DD n days from now (for sample rows that need to be "tomorrow" or "yesterday" when you test). */
export const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

// ---- this pack ------------------------------------------------------------------------------------
const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['businessName', 'Your Trade Co'],
  ['ownerName', 'Sam Carter'],
  ['ownerEmail', 'you@example.com'],
  ['ownerMobile', '+447700900001'],
  ['businessPhone', '+447700900000'],
  ['timezone', 'Europe/London'],
  ['dateOrder', 'DMY'],
  ['defaultCountryCode', '+44'],
];
const TWILIO = ['twilioNumber', '+447700900000'];

export const SHEETS = {
  'Missed calls': ['Date', 'Caller', 'Type', 'Details', 'Texted back'],
  Quotes: ['Quote ID', 'Date', 'Name', 'Email', 'Phone', 'Address', 'Postcode', 'Job type', 'Details', 'Photos', 'Urgency', 'In area', 'Estimate', 'Questions', 'Status', 'Last contacted', 'Chases', 'Notes'],
  Jobs: ['Job ID', 'Date', 'Time', 'Customer', 'Phone', 'Email', 'Address', 'Job type', 'Price', 'Status', 'Contact OK', 'Reminder sent', 'Review asked', 'Rating', 'Notes'],
  'Service reminders': ['Date', 'Job ID', 'Customer', 'Job type', 'Last done', 'Sent by'],
};

const JOB = { 'Reminder sent': '', 'Review asked': '', Rating: '', Notes: '', 'Contact OK': 'Yes' };
const JOBS = [
  { ...JOB, 'Job ID': 'J-1041', Date: day(1), Time: '08:00-10:00', Customer: 'Alex Morgan', Phone: '+447700900123', Email: 'alex.morgan@example.com', Address: '12 High Street, Hillside', 'Job type': 'Boiler service', Price: 95, Status: 'Booked', Notes: 'Dog in the garden' },
  { ...JOB, 'Job ID': 'J-1042', Date: day(1), Time: '13:00', Customer: 'Jordan Lee', Phone: '', Email: 'jordan.lee@example.com', Address: 'Flat 2, 8 Mill Road', 'Job type': 'Tap replacement', Price: 140, Status: 'Booked' },
  { ...JOB, 'Job ID': 'J-1039', Date: day(-1), Time: '09:00', Customer: 'Priya Shah', Phone: '07700 900456', Email: '', Address: '3 Church Close', 'Job type': 'Leak repair', Price: 120, Status: 'Done', 'Reminder sent': `${day(-2)} 17:00` },
  { ...JOB, 'Job ID': 'J-1040', Date: day(0), Time: '11:00', Customer: 'Tom Reid', Phone: '', Email: 'tom.reid@example.com', Address: '41 Station Road', 'Job type': 'Radiator fitting', Price: 260, Status: 'Done', 'Reminder sent': `${day(-1)} 17:00` },
  { ...JOB, 'Job ID': 'J-0950', Date: day(-350), Time: '10:00', Customer: 'Chris Patel', Phone: '+447700900789', Email: 'chris.patel@example.com', Address: '7 Orchard Lane', 'Job type': 'Boiler service', Price: 90, Status: 'Done', 'Review asked': `${day(-350)} 18:00`, Rating: 5 },
  { ...JOB, 'Job ID': 'J-0961', Date: day(-176), Time: '14:00', Customer: 'Dana Ward', Phone: '', Email: 'dana.ward@example.com', Address: '19 Beech Avenue', 'Job type': 'Gutter clean', Price: 85, Status: 'Done', 'Review asked': `${day(-176)} 18:00`, Rating: 4 },
];
const SERVICE_LOG = [{ Date: `${day(-200)} 09:00`, 'Job ID': 'J-0702', Customer: 'Chris Patel', 'Job type': 'Boiler service', 'Last done': day(-715), 'Sent by': 'Text' }];
const QUOTE = { Address: '', Photos: '', 'In area': 'Yes', Questions: '', Notes: '' };
const QUOTES = [
  { ...QUOTE, 'Quote ID': 'Q-2612041030K7', Date: `${day(-5)} 10:30`, Name: 'Sophie Turner', Email: 'sophie.turner@example.com', Phone: '+447700900321', Postcode: 'HG2 7LP', 'Job type': 'Bathroom tap replacement', Details: 'Mixer tap in the bathroom drips and is stiff. Would like it replaced with a similar one.', Urgency: 'Flexible', Estimate: '£120–£180 plus the tap', Status: 'Sent', 'Last contacted': `${day(-4)} 09:00`, Chases: 0, row_number: 2 },
  { ...QUOTE, 'Quote ID': 'Q-2612020915P2', Date: `${day(-7)} 09:15`, Name: 'Ben Hughes', Email: 'ben.hughes@example.com', Phone: '', Postcode: 'HG1 3AA', 'Job type': 'Radiator fitting', Details: 'Swap two old radiators for new ones.', Urgency: 'Flexible', Estimate: '£220–£300 per radiator', Status: 'Won', 'Last contacted': `${day(-6)} 12:00`, Chases: 1, row_number: 3 },
  { ...QUOTE, 'Quote ID': 'Q-2612091402M4', Date: `${day(-1)} 14:02`, Name: 'Ella Brooks', Email: 'ella.brooks@example.com', Phone: '', Postcode: 'HG4 1QT', 'Job type': 'Boiler service', Details: 'Annual service please.', Urgency: 'Flexible', Estimate: '£80–£110', Status: 'Sent', 'Last contacted': `${day(-1)} 15:00`, Chases: 0, row_number: 4 },
];
const strip = rows => rows.map(({ row_number, ...r }) => r);

export default {
  id: 'home-services',
  sheets: SHEETS,
  examples: { Jobs: JOBS, Quotes: strip(QUOTES), 'Service reminders': SERVICE_LOG },
  workflows: [
    {
      slug: '01-missed-call-text-back',
      name: 'Missed-call text back',
      summary: 'When you’re up a ladder and miss a call, the caller gets a text from your business number within seconds asking what they need. Their reply is forwarded to your mobile and everything is logged.',
      accounts: ['Twilio (a phone number)', 'Google Sheets'],
      trigger: 'Twilio calls the workflow when a forwarded call ends unanswered, and when someone texts your Twilio number.',
      setup: [
        'In Twilio, buy a local number (or port yours) and create a **TwiML Bin** with: `<Response><Dial timeout="20" action="YOUR_PRODUCTION_URL">+YOUR_MOBILE</Dial></Response>`. Use the **Twilio call or text** node’s Production URL for the action.',
        'On the number’s settings page, set **A call comes in** to that TwiML Bin, and **A message comes in** to the same Production URL (HTTP POST). Calls ring your mobile; texts to the number are forwarded to you.',
        'Fill **twilioNumber**, **ownerMobile** (where forwarded texts go) and edit **textMessage** in Settings. Set **forwardTexts** to false if you read replies in Twilio instead.',
      ],
      test: 'Click **Test workflow**. The sample is a missed call followed by the caller’s reply about a leak: the caller is texted back, you get two texts (the missed call and their reply) and both are logged in Missed calls.',
      build(f) {
        f.webhook('Twilio call or text', 'trades-missed-call', { respond: true });
        f.manual(); f.sample([
          { body: { From: '+447700900789', To: '+447700900000', DialCallStatus: 'no-answer', CallSid: 'CA0000000000000000000000000000test' } },
          { body: { From: '+447700900789', To: '+447700900000', Body: 'Hi, water leaking under the kitchen sink, can someone come today? HG4 2AB', MessageSid: 'SM0000000000000000000000000000test' } },
        ]);
        f.settings([...BASE, TWILIO, ['textMessage', 'Hi, it’s {business}. Sorry we missed your call, we’re probably on a job. What do you need doing, and what’s your postcode? Reply here (a photo helps) and we’ll get back to you today.'], ['forwardTexts', true]]);
        f.code('Call or text?', R`${NOW_FN}
${PEOPLE_FN}
const b = $json.body || $json;
const caller = phone(b.From);
const owner = phone(${S('ownerMobile')});
const time = stamp();
// Texts to your number: forward them to your mobile (never your own replies, to avoid loops).
if (b.Body !== undefined) {
  const message = String(b.Body || '').trim().slice(0, 1000);
  return { json: { kind: 'text', Date: time, Caller: caller, message, act: !!(caller && message && caller !== owner && ${S('forwardTexts')}),
    ownerText: 'Text from ' + caller + ': "' + message + '" Call or text them back from your phone.' } };
}
const status = String(b.DialCallStatus || b.CallStatus || '').toLowerCase();
const missed = ['no-answer', 'busy', 'failed', 'canceled'].includes(status) && !!caller && caller !== owner;
// Text each caller at most once every 12 hours (remembered between runs of the active workflow).
const memory = $getWorkflowStaticData('global');
memory.texted = memory.texted || {};
const recent = memory.texted[caller] && Date.now() - memory.texted[caller] < 12 * 3600e3;
if (missed && !recent) memory.texted[caller] = Date.now();
const text = fill(${S('textMessage')}, { business: ${S('businessName')} });
return { json: { kind: 'call', Date: time, Caller: caller, status, missed, act: missed && !recent, text,
  ownerText: 'Missed call from ' + caller + ' at ' + time.slice(11) + '. They have been texted back. Call them when you can.' } };`, { each: true });
        f.respond('Answer Twilio', ex(`$json.kind === 'call' && $json.missed ? '<Response><Say>Sorry we missed you. We will text you right away.</Say></Response>' : '<Response></Response>'`));
        f.if('Anything to send?', [[ex('$json.act'), 'boolean:true']]);
        f.if('Missed call?', [[ex(`$('Call or text?').item.json.kind`), 'string:equals', 'call']]);
        f.sms('Text the caller back', { to: ex(`$('Call or text?').item.json.Caller`), message: ex(`$('Call or text?').item.json.text`) });
        f.sms('Text the owner', { to: ex(S('ownerMobile')), message: ex(`$('Call or text?').item.json.ownerText`) });
        f.code('Row for the log', `const c = $('Call or text?').item.json;
return { json: { Date: c.Date, Caller: c.Caller, Type: c.kind === 'call' ? 'Missed call' : 'Text', Details: c.kind === 'call' ? c.status : c.message, 'Texted back': c.kind === 'call' ? 'Yes' : '' } };`, { each: true });
        f.sheetAppend('Log it', 'Missed calls');
        f.chain('Twilio call or text', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Call or text?', 'Answer Twilio', 'Anything to send?', 'Missed call?', 'Text the caller back', 'Text the owner', 'Row for the log', 'Log it');
        f.link('Missed call?', 'Text the owner', { out: 1 });
      },
    },
    {
      slug: '02-quote-request-estimate',
      name: 'Quote request to estimate draft',
      summary: 'Quote requests from your website are checked against your service area, priced from your own price guide and answered with a ballpark estimate and the right questions. Emergencies text you straight away.',
      accounts: ['Google Sheets', 'Gmail', 'Twilio', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your website quote form posts to the workflow’s webhook URL.',
      setup: [
        'Point your quote form at the **Quote form** node’s Production URL (most form tools and WordPress plugins can send a POST webhook). Fields it reads: name, email, phone, address, postcode, job, details, photos.',
        'Write your **priceGuide** in Settings, one line per job (for example `Boiler service: £80–£110`). The AI only quotes from these lines; anything else becomes “site visit needed”.',
        'Set **serviceArea** to the postcode districts or ZIP codes you cover, separated by commas (leave it empty to accept everywhere), and list the words that mean an emergency in **emergencyWords**.',
        'Leave **autoSend** off to start: replies are saved as Gmail drafts so you can check the prices and tone. When you send one, set its **Status** to `Sent` so the chaser can follow it up.',
      ],
      test: 'Click **Test workflow**. The sample is a leak under a kitchen sink: it is flagged as an emergency, priced from the guide, saved to Quotes, a reply draft appears in Gmail and you get a text.',
      build(f) {
        f.webhook('Quote form', 'trades-quote');
        f.manual(); f.sample([{ body: { name: 'Priya Shah', email: 'priya.shah@example.com', phone: '07700 900456', address: '3 Church Close', postcode: 'HG4 2AB', job: 'Leak', details: 'Water is dripping from the pipe under the kitchen sink and the cupboard floor is soaked. Can someone come today?', photos: ['https://example.com/uploads/sink-leak.jpg'] } }]);
        f.settings([...BASE, TWILIO, ['autoSend', false], ['tradeType', 'plumbing and heating'], ['serviceArea', 'HG1, HG2, HG3, HG4, HG5'],
          ['priceGuide', 'Call-out (first hour): £75\nLeak repair (accessible pipework): £90–£150\nTap replacement (labour, tap extra): £120–£180\nBoiler service: £80–£110\nRadiator fitting (like for like): £220–£300 per radiator\nUnblock sink or toilet: £80–£120'],
          ['emergencyWords', 'leak, leaking, flood, burst, no heating, no hot water, gas smell, overflowing']]);
        f.code('Clean up the request', R`${NOW_FN}
${PEOPLE_FN}
const b = $json.body || $json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (Array.isArray(v) && v.length) return v.join(', '); if (v !== undefined && v !== null && String(v).trim()) return String(v).trim(); } return ''; };
const postcode = pick('postcode', 'zip', 'postal_code', 'Postcode').toUpperCase().replace(/\s+/g, ' ');
const outward = postcode.includes(' ') ? postcode.split(' ')[0] : (/^[A-Z]/.test(postcode) && postcode.length > 4 ? postcode.slice(0, -3) : postcode);
const areas = String(${S('serviceArea')} || '').toUpperCase().split(',').map(s => s.trim()).filter(Boolean);
const inArea = !areas.length || !outward || areas.some(a => outward === a || (/^[A-Z]+$/.test(a) && outward.startsWith(a) && /^\d/.test(outward.slice(a.length))));
const job = pick('job', 'job_type', 'service', 'Job type');
const details = pick('details', 'message', 'description', 'job_details', 'notes').slice(0, 2000);
const words = String(${S('emergencyWords')} || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
const emergencyHits = words.filter(w => (job + ' ' + details).toLowerCase().includes(w));
const time = stamp();
return { json: {
  'Quote ID': 'Q-' + time.replace(/\D/g, '').slice(2, 12) + Math.random().toString(36).slice(2, 4).toUpperCase(),
  Date: time, Name: pick('name', 'full_name', 'Name'), Email: email(pick('email', 'Email')), Phone: phone(pick('phone', 'mobile', 'Phone', 'tel')),
  Address: pick('address', 'Address', 'street'), Postcode: postcode, 'Job type': job, Details: details, Photos: pick('photos', 'photo_urls', 'images', 'files'),
  inArea, emergencyHits,
} };`, { each: true });
        f.ai('Price it and draft a reply', {
          system: ex(`'You answer quote requests for ' + ${S('businessName')} + ', a ' + ${S('tradeType')} + ' business. Rules: only use prices from the price guide you are given, exactly as written. If no line fits, give no price and say a quick site visit or photos are needed. Never promise a time slot, never invent services, never give safety or technical instructions. Keep it short and friendly. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Quote request
Name: {{ $json.Name }}
Postcode: {{ $json.Postcode }} (in our area: {{ $json.inArea ? 'yes' : 'NO' }})
Job: {{ $json['Job type'] }}
Details: {{ $json.Details }}
Photos sent: {{ $json.Photos ? 'yes' : 'no' }}

Our price guide:
{{ $('Settings').first().json.priceGuide }}

Return JSON with these keys:
- job_type: a short name for the job, e.g. "Leak repair"
- summary: one line for the owner, under 15 words
- urgency: "emergency" (damage happening now, no heating or water, or they ask for today), "soon" (this week) or "flexible"
- estimate: the price range from the guide that fits, written exactly as in the guide, or "" if none fits
- estimate_basis: the guide line you used, or ""
- site_visit_needed: true or false
- questions: up to 3 short questions we need answered to confirm the price (array of strings)
- reply_subject: a short, specific subject line
- reply_body: the email reply, under 140 words. Thank them by first name, say what the job sounds like, give the estimate as a ballpark ("usually £X–£Y; we confirm the final price before starting") or explain a quick visit is needed, ask the questions, and suggest the next step (a call or a visit). If they are NOT in our area, say politely that we don't cover their postcode and give no price. Sign off as {{ $('Settings').first().json.ownerName }}, {{ $('Settings').first().json.businessName }}.`,
          mock: '{"job_type":"Leak repair","summary":"Leak under kitchen sink, cupboard soaked, wants someone today.","urgency":"emergency","estimate":"£90–£150","estimate_basis":"Leak repair (accessible pipework): £90–£150","site_visit_needed":false,"questions":["Have you been able to turn the water off at the stopcock?","Is the leak from the tap connection or the waste pipe?"],"reply_subject":"Your leak under the sink: we can help","reply_body":"Hi Priya,\\n\\nThanks for the photo. A leak under the sink is usually a quick fix: our leak repairs are typically £90–£150, and we always confirm the final price before starting.\\n\\nTwo quick questions:\\n1. Have you been able to turn the water off at the stopcock?\\n2. Is it dripping from the tap connection or the waste pipe?\\n\\nI’ll give you a call shortly to arrange a time.\\n\\nBest,\\nSam Carter, Your Trade Co"}',
        });
        f.code('Read the AI answer', parseAi('Price it and draft a reply', 'Clean up the request', { job_type: '', summary: '', urgency: 'flexible', estimate: '', estimate_basis: '', site_visit_needed: true, questions: [], reply_subject: 'Your quote request', reply_body: '' }), { each: true });
        f.code('Row for the sheet', `const q = $json;
const urgent = q.urgency === 'emergency' || (q.emergencyHits || []).length > 0;
const replied = !!(q.Email && q.reply_body);
const auto = $('Settings').first().json.autoSend === true;
return { json: { 'Quote ID': q['Quote ID'], Date: q.Date, Name: q.Name, Email: q.Email, Phone: q.Phone, Address: q.Address, Postcode: q.Postcode,
  'Job type': q.job_type || q['Job type'], Details: q.Details, Photos: q.Photos, Urgency: urgent ? 'Emergency' : q.urgency === 'soon' ? 'Soon' : 'Flexible',
  'In area': q.inArea ? 'Yes' : 'No', Estimate: q.estimate || (q.site_visit_needed ? 'Site visit needed' : ''),
  Questions: Array.isArray(q.questions) ? q.questions.join('; ') : String(q.questions || ''),
  Status: !q.inArea ? 'Out of area' : replied ? (auto ? 'Sent' : 'Draft ready') : 'Call back', 'Last contacted': replied && auto ? q.Date : '', Chases: 0, Notes: q.summary } };`, { each: true });
        f.sheetAppend('Save to Quotes', 'Quotes');
        f.if('Has an email and a reply?', [[ex(`$('Read the AI answer').item.json.Email`), 'string:notEmpty'], [ex(`$('Read the AI answer').item.json.reply_body`), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Read the AI answer').item.json.Email`), subject: ex(`$('Read the AI answer').item.json.reply_subject`), message: ex(`$('Read the AI answer').item.json.reply_body`) };
        f.gmailSend('Send the reply', mail);
        f.gmailDraft('Save reply as draft', mail);
        f.if('Emergency or no email?', [[ex(`$('Row for the sheet').item.json.Urgency === 'Emergency' || !$('Read the AI answer').item.json.Email`), 'boolean:true']]);
        f.sms('Text the owner', { to: ex(S('ownerMobile')), message: ex(`($('Row for the sheet').item.json.Urgency === 'Emergency' ? 'EMERGENCY quote: ' : 'New quote, no email: ') + $('Row for the sheet').item.json.Name + ', ' + ($('Row for the sheet').item.json.Phone || 'no phone') + ', ' + $('Row for the sheet').item.json.Postcode + '. ' + $('Row for the sheet').item.json.Notes + ' Call them now.'`) });
        f.chain('Quote form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Clean up the request', 'Price it and draft a reply', 'Read the AI answer', 'Row for the sheet', 'Save to Quotes', 'Has an email and a reply?', 'Send automatically?', 'Send the reply', 'Emergency or no email?', 'Text the owner');
        f.link('Send automatically?', 'Save reply as draft', { out: 1 });
        f.link('Save reply as draft', 'Emergency or no email?');
        f.link('Has an email and a reply?', 'Emergency or no email?', { out: 1 });
      },
    },
    {
      slug: '03-job-reminders',
      name: 'Job reminders',
      summary: 'Every evening, customers booked for tomorrow get a reminder with their arrival window and address, by text or email, and you get tomorrow’s run sheet on your phone.',
      accounts: ['Google Sheets', 'Twilio', 'Gmail'],
      trigger: 'Runs every day at 17:00.',
      setup: [
        'Keep your diary in the **Jobs** tab: one row per job with **Date** (YYYY-MM-DD or your usual date format), **Time** (for example `08:00-10:00`), customer details, **Address**, **Job type** and **Status** `Booked`.',
        'Set **Contact OK** to `No` for anyone who doesn’t want texts. Edit **reminderText** in Settings; the {placeholders} are filled in for you.',
        'Set **dateOrder** to `MDY` if you write dates the US way (12/31/2026).',
      ],
      test: 'Paste the rows from `sheet-template/examples/Jobs.csv` into Jobs and change the first two dates to tomorrow, then click **Test workflow**. Alex gets a text, Jordan an email, both rows get **Reminder sent**, and you get tomorrow’s run sheet by text.',
      build(f) {
        f.schedule('Every day at 17:00', '0 17 * * *'); f.manual();
        f.settings([...BASE, TWILIO, ['reminderText', 'Hi {first}, it’s {business}. Just confirming your {job} tomorrow, {when}, at {address}. We’ll text when we’re on the way. Need to change it? Call {phone}.'], ['sendRunSheet', true]]);
        f.sheetRead('Read Jobs', 'Jobs', { mock: JOBS });
        f.code('Jobs tomorrow', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const tomorrow = addDays(today, 1);
const out = [];
for (const { json: j } of $input.all()) {
  if (String(j.Status || '').trim().toLowerCase() !== 'booked' || toDate(j.Date) !== tomorrow) continue;
  const p = phone(j.Phone), e = email(j.Email);
  const remind = !String(j['Reminder sent'] || '').trim() && !refused(j['Contact OK']);
  const when = nice(tomorrow) + (j.Time ? ', ' + j.Time : '');
  const message = fill(s.reminderText, { first: first(j.Customer), business: s.businessName, job: String(j['Job type'] || 'job').toLowerCase(), when, address: j.Address || 'your address', phone: s.businessPhone });
  out.push({ json: { jobId: String(j['Job ID'] || '').trim(), customer: j.Customer, phone: p, email: e, address: j.Address, jobType: j['Job type'], time: String(j.Time || ''), notes: j.Notes || '', when, remind, message } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.remind'), 'boolean:true'], [ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the reminder', { to: ex('$json.phone'), message: ex('$json.message') });
        f.if('Has an email?', [[ex('$json.remind'), 'boolean:true'], [ex('$json.email'), 'string:notEmpty']]);
        f.gmailSend('Email the reminder', { to: ex('$json.email'), subject: ex(`'Your ' + String($json.jobType || 'job').toLowerCase() + ' tomorrow with ' + ${S('businessName')}`), message: ex('$json.message') });
        f.code('Mark as reminded', `${NOW_FN}
return { json: { 'Job ID': $('Jobs tomorrow').item.json.jobId, 'Reminder sent': stamp() } };`, { each: true });
        f.sheetUpdate('Update the job', 'Jobs', 'Job ID');
        f.code('Run sheet for the owner', `const jobs = $input.all().map(i => i.json).sort((a, b) => a.time.localeCompare(b.time));
const lines = jobs.map(j => (j.time || 'any time') + ' ' + j.customer + ', ' + (j.address || '?') + ' (' + (j.jobType || 'job') + ')' + (j.notes ? ' - ' + j.notes : ''));
return [{ json: { count: jobs.length, text: 'Tomorrow: ' + jobs.length + ' job' + (jobs.length === 1 ? '' : 's') + '\\n' + lines.join('\\n') } }];`);
        f.if('Send the run sheet?', [[ex(S('sendRunSheet')), 'boolean:true']]);
        f.sms('Text the owner', { to: ex(S('ownerMobile')), message: ex('$json.text') });
        f.chain('Every day at 17:00', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Jobs', 'Jobs tomorrow', 'Has a mobile?', 'Text the reminder', 'Mark as reminded', 'Update the job');
        f.link('Has a mobile?', 'Has an email?', { out: 1 });
        f.link('Has an email?', 'Email the reminder');
        f.link('Email the reminder', 'Mark as reminded');
        f.chain('Jobs tomorrow', 'Run sheet for the owner', 'Send the run sheet?', 'Text the owner');
      },
    },
    {
      slug: '04-review-request',
      name: 'Review request after the job',
      summary: 'After each finished job the customer gets a one-tap rating link. Customers who rate you well go straight to your Google review page; a low rating alerts you right away so you can put it right, and they’re still offered the review link.',
      accounts: ['Google Sheets', 'Twilio', 'Gmail'],
      trigger: 'Runs every day at 18:00 to send the links; the rating page itself is the **Rating link** webhook.',
      setup: [
        'Turn the workflow **Active**, open the **Rating link** node and copy its **Production URL** into **ratingPageUrl** in Settings. That is the page customers see.',
        'Paste your Google review link into **reviewLink** (Google Business Profile → Ask for reviews → copy link).',
        'When a job is finished, set its **Status** in Jobs to `Done`. Jobs done today or yesterday get the link once (**askWithinDays**), and the rating is written back to the job row.',
        '**happyFrom** sets which star ratings count as happy (4 = four and five stars). **alsoInviteUnhappy** is on, so everyone who rates also sees your review link (low ratings still alert you first). Google’s review policy doesn’t allow asking only happy customers for reviews, so keep it on unless you don’t link to a public review site.',
      ],
      test: 'Click **Test workflow**. The sample runs the daily check (paste `sheet-template/examples/Jobs.csv` into Jobs and set two jobs to Done today to try it for real) plus three clicks on the rating link: the star page, a 5-star rating (sent to Google) and a 2-star rating (you get an email).',
      build(f) {
        f.schedule('Every day at 18:00', '0 18 * * *');
        linkHook(f, 'Rating link', 'trades-rating');
        f.manual(); f.sample([
          { check: 'Daily check for finished jobs (same as the schedule)' },
          { query: { job: 'J-1039' } },
          { query: { job: 'J-1039', r: '5' } },
          { query: { job: 'J-1040', r: '2' } },
        ]);
        f.settings([...BASE, TWILIO, ['ratingPageUrl', 'https://YOUR-N8N-DOMAIN/webhook/trades-rating'], ['reviewLink', 'https://g.page/r/YOUR_REVIEW_LINK/review'], ['happyFrom', 4, 'number'], ['alsoInviteUnhappy', true], ['askWithinDays', 1, 'number'],
          ['askText', 'Hi {first}, thanks for choosing {business} for your {job}. How did we do? One tap to rate us: {link}']]);
        f.if('Rating link opened?', [[ex(`(($json.query || {}).job || '')`), 'string:notEmpty']]);
        // Daily: send the rating link for finished jobs.
        f.sheetRead('Read Jobs', 'Jobs', { mock: JOBS });
        f.code('Jobs to ask about', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const base = String(s.ratingPageUrl || '').split('?')[0];
const out = [];
for (const { json: j } of $input.all()) {
  if (String(j.Status || '').trim().toLowerCase() !== 'done') continue;
  const d = toDate(j.Date), age = d ? daysFrom(d, today) : -1;
  if (age < 0 || age > (Number(s.askWithinDays) || 1)) continue;
  if (String(j['Review asked'] || '').trim() || refused(j['Contact OK'])) continue;
  const p = phone(j.Phone), e = email(j.Email);
  if (!p && !e) continue;
  const id = String(j['Job ID'] || '').trim();
  const link = base + '?job=' + encodeURIComponent(id);
  const message = fill(s.askText, { first: first(j.Customer), business: s.businessName, job: String(j['Job type'] || 'job').toLowerCase(), link });
  out.push({ json: { jobId: id, customer: j.Customer, phone: p, email: e, message } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the rating link', { to: ex('$json.phone'), message: ex('$json.message') });
        f.if('Has an email?', [[ex('$json.email'), 'string:notEmpty']]);
        f.gmailSend('Email the rating link', { to: ex('$json.email'), subject: ex(`'How did we do, ' + String($json.customer || '').split(' ')[0] + '?'`), message: ex('$json.message') });
        f.code('Mark as asked', `${NOW_FN}
return { json: { 'Job ID': $('Jobs to ask about').item.json.jobId, 'Review asked': stamp() } };`, { each: true });
        f.sheetUpdate('Update the job', 'Jobs', 'Job ID');
        // Rating link: show the stars, then send happy customers to Google and tell you about the rest.
        f.code('Read the click', `const q = $json.query || {};
const r = parseInt(q.r, 10);
return { json: { job: String(q.job || '').replace(/[^\\w-]/g, '').slice(0, 40), r: r >= 1 && r <= 5 ? r : 0, base: String($json.webhookUrl || $('Settings').first().json.ratingPageUrl || '').split('?')[0] } };`, { each: true });
        f.if('Star rating given?', [[ex('$json.r'), 'number:gt', 0]]);
        f.code('Star page', R`${PAGE_FN}
const s = $('Settings').first().json;
return { json: { ...$json, html: page('How did we do?', '<h1>How did we do?</h1><p>Thanks for choosing ' + esc(s.businessName) + '. Tap a row to rate your job.</p>' + stars($json.base, 'job', $json.job)) } };`, { each: true });
        f.respond('Show the star page', ex('$json.html'), HTML);
        f.sheetRead('Look up the job', 'Jobs', { mock: JOBS });
        f.code('Match the job', `const rows = $input.all().map(i => i.json);
return $('Read the click').all().map(i => i.json).filter(c => c.r > 0).map(c => {
  const j = rows.find(r => String(r['Job ID'] || '').trim() === c.job) || {};
  return { json: { ...c, found: !!j['Job ID'], customer: j.Customer || 'Unknown customer', phone: j.Phone || '', email: j.Email || '', jobType: j['Job type'] || '', date: j.Date || '', address: j.Address || '' } };
});`);
        f.if('Happy?', [[ex('$json.r'), 'number:gte', ex(S('happyFrom'))]]);
        f.code('Thank-you page', R`${PAGE_FN}
const s = $('Settings').first().json;
const link = esc(s.reviewLink);
return { json: { ...$json, html: page('Thank you!', '<h1>Thank you!</h1><p>We’re glad the job went well. Would you share that on Google? It really helps a small business like ours.</p><a class="btn" href="' + link + '">Leave a Google review</a>', '<meta http-equiv="refresh" content="3;url=' + link + '">') } };`, { each: true });
        f.respond('Send them to your reviews', ex('$json.html'), HTML);
        f.code('Sorry page', R`${PAGE_FN}
const s = $('Settings').first().json;
const invite = s.alsoInviteUnhappy === true ? '<p>You can also leave a public review if you wish.</p><a class="btn" href="' + esc(s.reviewLink) + '">Leave a review</a>' : '';
return { json: { ...$json, html: page('Thank you for telling us', '<h1>Thank you for telling us</h1><p>We’re sorry the job wasn’t everything you expected. ' + esc(s.ownerName) + ' will be in touch to put it right.</p>' + invite) } };`, { each: true });
        f.respond('Show the sorry page', ex('$json.html'), HTML);
        f.gmailSend('Tell the owner', {
          to: ex(S('ownerEmail')),
          subject: ex(`$json.r + '-star rating from ' + $json.customer + ' (' + $json.job + ')'`),
          message: `={{ $json.customer }} rated their {{ $json.jobType || 'job' }} {{ $json.r }} out of 5.

Job: {{ $json.job }} on {{ $json.date }}, {{ $json.address }}
Phone: {{ $json.phone || 'not on file' }}
Email: {{ $json.email || 'not on file' }}

They were not sent to your review page. A quick call today is usually the best way to put it right.`,
        });
        f.code('Rating for the sheet', `const m = $('Match the job').item.json;
return { json: { 'Job ID': m.job, Rating: m.r } };`, { each: true });
        f.sheetUpdate('Save the rating', 'Jobs', 'Job ID');
        f.chain('Every day at 18:00', 'Settings'); f.chain('Rating link', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Rating link opened?', 'Read the click', 'Star rating given?', 'Look up the job', 'Match the job', 'Happy?', 'Thank-you page', 'Send them to your reviews', 'Rating for the sheet', 'Save the rating');
        f.link('Star rating given?', 'Star page', { out: 1 }); f.link('Star page', 'Show the star page');
        f.link('Happy?', 'Sorry page', { out: 1 }); f.chain('Sorry page', 'Show the sorry page', 'Tell the owner', 'Rating for the sheet');
        f.link('Rating link opened?', 'Read Jobs', { out: 1 });
        f.chain('Read Jobs', 'Jobs to ask about', 'Has a mobile?', 'Text the rating link', 'Mark as asked', 'Update the job');
        f.link('Has a mobile?', 'Has an email?', { out: 1 });
        f.chain('Has an email?', 'Email the rating link', 'Mark as asked');
      },
    },
    {
      slug: '05-quote-follow-up',
      name: 'Quote follow-up chaser',
      summary: 'Quotes that got no answer are followed up with a short, personal email every few days, up to three times. Mark a quote Won or Lost and the chasing stops.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs on weekdays at 10:00.',
      setup: [
        'Works with the Quotes tab filled by **Quote request to estimate draft**. Only quotes with **Status** `Sent` are chased; set it to `Won`, `Lost` or `Do not contact` to stop.',
        'Set **chaseAfterDays** (days between emails) and **maxChases** in Settings. Leave **autoSend** off to get drafts first.',
      ],
      test: 'Paste the rows from `sheet-template/examples/Quotes.csv` into Quotes (Sophie’s **Last contacted** must be at least 3 days ago) and click **Test workflow**. Sophie gets a follow-up draft and her row is updated; the Won quote and the one sent yesterday are skipped.',
      build(f) {
        f.schedule('Weekdays at 10:00', '0 10 * * 1-5'); f.manual();
        f.settings([...BASE, ['chaseAfterDays', 3, 'number'], ['maxChases', 3, 'number'], ['autoSend', false]]);
        f.sheetRead('Read Quotes', 'Quotes', { mock: QUOTES });
        f.code('Quotes to chase', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const gap = Number(${S('chaseAfterDays')}) || 3, max = Number(${S('maxChases')}) || 3;
return $input.all().filter(i => {
  const q = i.json;
  if (String(q.Status || '').trim().toLowerCase() !== 'sent' || !email(q.Email)) return false;
  if ((Number(q.Chases) || 0) >= max) return false;
  const last = toDate(q['Last contacted']) || toDate(q.Date);
  return !!last && daysFrom(last, today) >= gap;
});`);
        f.ai('Write the follow-up', {
          system: ex(`'You are ' + ${S('ownerName')} + ' at ' + ${S('businessName')} + ', a small trades business. Write short, friendly follow-ups to customers who had a quote and have not replied. No pressure, no discounts unless given, never change or invent prices. Reply ONLY with a JSON object.'`),
          prompt: `=Customer: {{ $json.Name }}
Job: {{ $json['Job type'] }}
What they asked: {{ $json.Details }}
Our estimate: {{ $json.Estimate || 'not priced yet (site visit needed)' }}
This is follow-up number {{ (Number($json.Chases) || 0) + 1 }} of {{ $('Settings').first().json.maxChases }}.

Return JSON with:
- subject: short and personal, e.g. "Your tap replacement quote"
- body: under 80 words. Follow-up 1: check they got the quote and offer to answer questions. Follow-up 2: offer a time to do the job or a quick call. Last follow-up: a polite final check-in that makes it easy to say “no thanks”. Mention the estimate only as given. Sign off as the owner.`,
          mock: '{"subject":"Your bathroom tap quote","body":"Hi Sophie,\\n\\nJust checking you got our quote for replacing the bathroom mixer tap (£120–£180 plus the tap). Happy to answer any questions, or help you pick a tap that fits.\\n\\nIf you’d like to go ahead, reply with a couple of days that suit and we’ll book you in.\\n\\nBest,\\nSam Carter, Your Trade Co"}',
        });
        f.code('Read the AI answer', parseAi('Write the follow-up', 'Quotes to chase', { subject: 'Your quote', body: '' }), { each: true });
        f.if('Has a message?', [[ex('$json.body'), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Read the AI answer').item.json.Email`), subject: ex(`$('Read the AI answer').item.json.subject`), message: ex(`$('Read the AI answer').item.json.body`) };
        f.gmailSend('Send the follow-up', mail);
        f.gmailDraft('Save as draft', mail);
        f.code('Update for the sheet', `${NOW_FN}
const q = $('Read the AI answer').item.json;
return { json: { 'Quote ID': q['Quote ID'], 'Last contacted': stamp(), Chases: (Number(q.Chases) || 0) + 1 } };`, { each: true });
        f.sheetUpdate('Update the quote', 'Quotes', 'Quote ID');
        f.chain('Weekdays at 10:00', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Quotes', 'Quotes to chase', 'Write the follow-up', 'Read the AI answer', 'Has a message?', 'Send automatically?', 'Send the follow-up', 'Update for the sheet', 'Update the quote');
        f.link('Send automatically?', 'Save as draft', { out: 1 });
        f.link('Save as draft', 'Update for the sheet');
      },
    },
    {
      slug: '06-seasonal-service-reminders',
      name: 'Seasonal service reminders',
      summary: 'Customers due their annual boiler service, gutter clean or any repeat job get a friendly reminder before it’s due, so the repeat work comes to you without chasing.',
      accounts: ['Google Sheets', 'Twilio', 'Gmail'],
      trigger: 'Runs every Monday at 09:00.',
      setup: [
        'List your repeat jobs in **serviceIntervals** in Settings as `Job type = months`, one per line or comma-separated. The job type must match the **Job type** column in Jobs.',
        'It looks at each customer’s last `Done` job of that type. They are reminded **leadDays** before it is due, once, and skipped if a job of that type is already booked or **Contact OK** is `No`.',
        'Every reminder is logged in the **Service reminders** tab, so nobody is reminded twice for the same job.',
      ],
      test: 'Paste the rows from `sheet-template/examples/Jobs.csv` into Jobs (Chris’s boiler service a little under a year ago, Dana’s gutter clean about six months ago) and click **Test workflow**. Chris gets a text, Dana an email, and both are logged.',
      build(f) {
        f.schedule('Every Monday at 09:00', '0 9 * * 1'); f.manual();
        f.settings([...BASE, TWILIO, ['serviceIntervals', 'Boiler service = 12\nGas safety check = 12\nGutter clean = 6\nAir-con service = 12'], ['leadDays', 21, 'number'], ['graceDays', 60, 'number'],
          ['reminderText', 'Hi {first}, it’s {business}. Your {service} at {address} is due in {due} (last done {last}). Shall we book you in? Reply here or call {phone}.']]);
        f.sheetRead('Read Jobs', 'Jobs', { mock: JOBS });
        f.sheetRead('Read Service reminders', 'Service reminders', { mock: SERVICE_LOG });
        f.code('Due for a service', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const lead = Number(s.leadDays) || 21, grace = Number(s.graceDays) || 60;
const months = {};
String(s.serviceIntervals || '').split(/[,\n]/).forEach(p => { const m = p.match(/^\s*(.+?)\s*=\s*(\d+)\s*$/); if (m) months[m[1].toLowerCase()] = Number(m[2]); });
const sent = new Set($('Read Service reminders').all().map(i => String(i.json['Job ID'] || '').trim()));
const who = j => email(j.Email) || phone(j.Phone) || String(j.Customer || '').trim().toLowerCase();
const latest = {}, booked = new Set();
for (const { json: j } of $('Read Jobs').all()) {
  const type = String(j['Job type'] || '').trim().toLowerCase();
  if (!months[type]) continue;
  const key = who(j) + '|' + type, status = String(j.Status || '').trim().toLowerCase();
  if (status === 'booked') { booked.add(key); continue; }
  const d = toDate(j.Date);
  if (status !== 'done' || !d) continue;
  if (!latest[key] || d > latest[key].d) latest[key] = { d, j, type };
}
const out = [];
for (const [key, { d, j, type }] of Object.entries(latest)) {
  const id = String(j['Job ID'] || '').trim();
  if (booked.has(key) || sent.has(id) || refused(j['Contact OK'])) continue;
  const due = addMonths(d, months[type]), until = daysFrom(today, due);
  if (until > lead || until < -grace) continue;
  const p = phone(j.Phone), e = email(j.Email);
  if (!p && !e) continue;
  const message = fill(s.reminderText, { first: first(j.Customer), business: s.businessName, service: String(j['Job type']).toLowerCase(), address: j.Address || 'your property', due: monthYear(due), last: monthYear(d), phone: s.businessPhone });
  out.push({ json: { jobId: id, customer: j.Customer, phone: p, email: e, jobType: j['Job type'], lastDone: d, due, message } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the reminder', { to: ex('$json.phone'), message: ex('$json.message') });
        f.gmailSend('Email the reminder', { to: ex('$json.email'), subject: ex(`'Your ' + String($json.jobType).toLowerCase() + ' is nearly due'`), message: ex('$json.message') });
        f.code('Row for the log', `${NOW_FN}
const r = $('Due for a service').item.json;
return { json: { Date: stamp(), 'Job ID': r.jobId, Customer: r.customer, 'Job type': r.jobType, 'Last done': r.lastDone, 'Sent by': r.phone ? 'Text' : 'Email' } };`, { each: true });
        f.sheetAppend('Log the reminder', 'Service reminders');
        f.chain('Every Monday at 09:00', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Jobs', 'Read Service reminders', 'Due for a service', 'Has a mobile?', 'Text the reminder', 'Row for the log', 'Log the reminder');
        f.link('Has a mobile?', 'Email the reminder', { out: 1 });
        f.link('Email the reminder', 'Row for the log');
      },
    },
  ],
};
