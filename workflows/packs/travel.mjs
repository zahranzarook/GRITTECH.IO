// Travel & Tourism pack: 6 workflows for a small travel agency or tour operator that share one Google Sheet
// (tabs: Enquiries, Bookings, Quotes, Inbox log).
// Visa, passport and entry rules are never written by the AI: every message points to official sources
// and flags them for a person to check.
import { S, ex, parseAi, NOW_FN } from '../lib/n8n.mjs';

// Gmail trigger without pollTimes: n8n adds that setting itself (default: every minute).
const gmailTrigger = (f, name, q) => f.raw(name, 'n8n-nodes-base.gmailTrigger', 1.2, { simple: false, filters: { q, readStatus: 'unread' }, options: { downloadAttachments: true } }, { trigger: true });

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['agencyName', 'Your Travel Co'],
  ['agentName', 'Sam Carter'],
  ['agentEmail', 'you@example.com'],
  ['timezone', 'Europe/London'],
  ['currency', '£'],
  ['entryInfoUrl', 'https://www.gov.uk/foreign-travel-advice'],
];

// One wording for entry requirements, used everywhere. It never states a rule itself.
const ENTRY_NOTE = `'Passports, visas and entry rules depend on your nationality and can change at short notice, so please check the official travel advice at ' + ${S('entryInfoUrl')} + ' and the website of the embassy or consulate of ' + DEST + '. We will go through this with you, but it is the traveller’s responsibility to have the right documents.'`;
const entryNote = dest => ENTRY_NOTE.replace('DEST', dest);

export const SHEETS = {
  Enquiries: ['Date', 'Name', 'Email', 'Phone', 'Destination', 'Dates', 'Nights', 'Travellers', 'Budget', 'Interests', 'Fit', 'Status', 'Notes'],
  Bookings: ['Booking ref', 'Lead traveller', 'Email', 'Phone', 'Trip', 'Destination', 'Start date', 'End date', 'Travellers', 'Flights', 'Hotel', 'Transfers', 'Balance amount', 'Balance due', 'Paid in full', 'Reminders sent', 'Review asked', 'Status'],
  Quotes: ['Date', 'Request ref', 'Supplier', 'Supplier email', 'Service', 'Total', 'Currency', 'Per person', 'Travellers', 'Includes', 'Excludes', 'Valid until', 'Cancellation terms', 'Notes'],
  'Inbox log': ['Date', 'From', 'Subject', 'Category', 'Answered from FAQ', 'Needs a person', 'Status'],
};

// ---- dates for the mocks (relative to the build, so the test always has something due) -----------
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

const BOOKING_ROW = { 'Booking ref': 'TRV-2041', 'Lead traveller': 'Hannah Okafor', Email: 'hannah.okafor@example.com', Phone: '+447700900222', Trip: 'Lisbon and Porto city break', Destination: 'Portugal',
  'Start date': '2027-04-10', 'End date': '2027-04-17', Travellers: 2, Flights: 'TP1351 London Heathrow to Lisbon, 10 Apr 07:05; TP1354 Porto to London Heathrow, 17 Apr 18:40',
  Hotel: 'Lisbon: 4 nights, Porto: 3 nights (details in your vouchers)', Transfers: 'Private airport transfer in Lisbon; train Lisbon to Porto on 14 Apr', 'Balance amount': 1240, 'Balance due': '2027-03-11',
  'Paid in full': 'No', 'Reminders sent': '', 'Review asked': '', Status: 'Confirmed' };
const BOOKINGS_MOCK = [
  { ...BOOKING_ROW, 'Booking ref': 'TRV-TEST-30', 'Start date': day(29), 'End date': day(36), 'Balance due': day(1), row_number: 2 },
  { ...BOOKING_ROW, 'Booking ref': 'TRV-TEST-07', 'Lead traveller': 'Ben Ward', Email: 'ben.ward@example.com', Phone: '', Trip: 'Amalfi Coast week', Destination: 'Italy', 'Start date': day(6), 'End date': day(13), 'Paid in full': 'Yes', 'Reminders sent': '30', Flights: 'EZY8211 London Gatwick to Naples, 08:15', Transfers: 'Shared transfer to Positano', row_number: 3 },
  { ...BOOKING_ROW, 'Booking ref': 'TRV-TEST-01', 'Lead traveller': 'Chloe Reyes', Email: 'chloe.reyes@example.com', Phone: '+447700900333', Trip: 'Marrakech long weekend', Destination: 'Morocco', 'Start date': day(1), 'End date': day(4), 'Paid in full': 'Yes', 'Reminders sent': '30, 7', Flights: 'BA2662 London Gatwick to Marrakech, 10:40', Transfers: 'Riad pick-up at arrivals (driver holds a sign with your name)', row_number: 4 },
  { ...BOOKING_ROW, 'Booking ref': 'TRV-TEST-RV', 'Lead traveller': 'Marcus Lee', Email: 'marcus.lee@example.com', Trip: 'Iceland Northern Lights tour', Destination: 'Iceland', 'Start date': day(-8), 'End date': day(-3), 'Paid in full': 'Yes', 'Reminders sent': '30, 7, 1', 'Review asked': '', row_number: 5 },
  { ...BOOKING_ROW, 'Booking ref': 'TRV-TEST-OLD', 'Lead traveller': 'Ana Silva', Email: 'ana.silva@example.com', 'Start date': day(-20), 'End date': day(-14), 'Paid in full': 'Yes', 'Reminders sent': '30, 7, 1', 'Review asked': day(-11), row_number: 6 },
];
const QUOTES_MOCK = [
  { Date: '2026-12-12 10:02', 'Request ref': 'REQ-2051', Supplier: 'Atlantic Coast DMC', 'Supplier email': 'atlantic.dmc@example.com', Service: '7 nights Algarve, 4* hotel, half board', Total: 3480, Currency: 'GBP', 'Per person': '', Travellers: 4, Includes: 'breakfast and dinner, airport transfers', Excludes: 'flights, tourist tax', 'Valid until': day(5), 'Cancellation terms': 'Free cancellation up to 30 days before arrival', Notes: '' },
  { Date: '2026-12-12 15:40', 'Request ref': 'REQ-2051', Supplier: 'Sol Holidays', 'Supplier email': 'sol.holidays@example.com', Service: '7 nights Algarve, 4* aparthotel, breakfast', Total: 2960, Currency: 'GBP', 'Per person': '', Travellers: 4, Includes: 'breakfast', Excludes: 'transfers, flights', 'Valid until': day(2), 'Cancellation terms': 'Non-refundable', Notes: '' },
  { Date: '2026-12-10 09:00', 'Request ref': 'REQ-2032', Supplier: 'Alpine Escapes', 'Supplier email': 'alpine.escapes@example.com', Service: 'Ski chalet', Total: 5200, Currency: 'EUR', 'Per person': 866.67, Travellers: 6, Includes: '', Excludes: '', 'Valid until': day(10), 'Cancellation terms': '', Notes: '' },
];
const FAQ = `Deposits: 25% to book; balance due 8 weeks before departure.
Payment: bank transfer or card (no card fees).
Changes: name changes free up to 6 weeks before departure; date changes depend on the supplier and may cost extra.
Cancellation: deposit is non-refundable; 8 to 4 weeks before departure you lose 50% of the price; under 4 weeks, 100%. We strongly recommend travel insurance from the day you book.
Luggage: depends on the airline and fare; it is shown on your flight confirmation.
Documents: e-tickets and vouchers are emailed 2 weeks before departure.
Office hours: Monday to Friday 09:00-17:30, Saturday 10:00-14:00. Emergency line for travellers abroad: on your vouchers.`;

export default {
  id: 'travel',
  sheets: SHEETS,
  examples: { Bookings: [BOOKING_ROW], Quotes: QUOTES_MOCK.slice(0, 2).map(q => ({ ...q, 'Valid until': '2026-12-19' })) },
  workflows: [
    {
      slug: '01-enquiry-itinerary-draft',
      name: 'Enquiry to itinerary draft',
      summary: 'Every trip enquiry gets a personal reply with a first day-by-day itinerary idea and the questions you need answered to quote, saved as a Gmail draft for you to check. It never quotes prices, and points travellers to official sources for entry rules.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your website enquiry form posts to the workflow’s webhook URL.',
      setup: [
        'Point your enquiry form at the **Trip enquiry form** node’s Production URL. Fields it reads: name, email, phone, destination, start_date, end_date (or nights), adults, children, budget, interests, departing_from, message.',
        'In Settings, list the places you sell in **destinationsYouSell**, and set **entryInfoUrl** to the official travel advice site for your customers’ country (the UK government page is filled in as an example).',
        'Leave **autoSend** off: itineraries are a first idea and should be read by you before they go.',
      ],
      test: 'Click **Test workflow**. The sample (a couple wanting 10 nights in Japan in April) gets a day-by-day idea and questions in a Gmail draft, a row in Enquiries and an email to you. The entry-requirements note in the draft links to the official advice page.',
      build(f) {
        f.webhook('Trip enquiry form', 'travel-enquiry');
        f.manual(); f.sample([{ body: { name: 'Daniel Moore', email: 'daniel.moore@example.com', phone: '+44 7700 900555', destination: 'Japan', start_date: '2027-04-02', end_date: '2027-04-12', adults: '2', children: '0', budget: '£7,000 total', interests: 'food, temples, a couple of nights somewhere rural, not too rushed', departing_from: 'London', message: 'First time in Japan for both of us. We’d love cherry blossom if possible. Happy to use trains.' } }]);
        f.settings([...BASE, ['autoSend', false], ['destinationsYouSell', 'Japan, Thailand, Vietnam, Portugal, Italy, Greece, Morocco, Iceland']]);
        f.code('Clean up the enquiry', `${NOW_FN}
const b = $json.body || $json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && String(v).trim()) return String(v).trim(); } return ''; };
const iso = v => { const m = String(v || '').match(/^(\\d{1,2})[\\/.-](\\d{1,2})[\\/.-](\\d{4})$/); return m ? m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0') : /^\\d{4}-\\d{2}-\\d{2}$/.test(v) ? v : ''; };
const start = iso(pick('start_date', 'from', 'depart')), end = iso(pick('end_date', 'to', 'return'));
let nights = start && end ? Math.round((Date.parse(end) - Date.parse(start)) / 864e5) : parseInt(pick('nights', 'duration'), 10) || 0;
if (nights < 0) nights = 0;
const adults = parseInt(pick('adults', 'travellers', 'people'), 10) || 0, children = parseInt(pick('children', 'kids'), 10) || 0;
const destination = pick('destination', 'where', 'country');
const month = start ? new Date(start + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }) : '';
const sell = String(${S('destinationsYouSell')}).toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
const weSell = sell.some(s => destination.toLowerCase().includes(s));
const leadDays = start ? Math.round((Date.parse(start) - Date.now()) / 864e5) : null;
return { json: { Date: stamp(), Name: pick('name', 'full_name'), Email: pick('email').toLowerCase(), Phone: pick('phone').replace(/[^+\\d]/g, ''), Destination: destination,
  Dates: start ? start + (end ? ' to ' + end : '') : pick('dates', 'when'), Nights: nights, Travellers: adults + (children ? ' adults, ' + children + ' children' : ' adults'),
  Budget: pick('budget'), Interests: pick('interests'), from: pick('departing_from', 'from_city'), message: pick('message', 'notes'), month, weSell, leadDays } };`, { each: true });
        f.ai('Draft the itinerary', {
          system: ex(`'You are a travel consultant at ' + ${S('agencyName')} + '. You write a first itinerary idea to start a conversation, not a quote. Rules: never give prices, hotel availability, flight times, opening hours or dates of events; never state visa, passport, vaccination or entry rules (they are handled separately); suggest well-known places and kinds of experiences only; keep travel times realistic and the pace relaxed if asked. Keep it short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Enquiry
Name: {{ $json.Name }}
Destination: {{ $json.Destination }} (we {{ $json.weSell ? 'sell' : 'do not usually sell' }} this destination)
Dates: {{ $json.Dates || 'not given' }} · {{ $json.Nights || '?' }} nights · month: {{ $json.month || 'not given' }}
Travellers: {{ $json.Travellers }} · Departing from: {{ $json.from || 'not given' }}
Budget: {{ $json.Budget || 'not given' }}
Interests: {{ $json.Interests || 'not given' }}
Message: {{ $json.message }}

Return JSON with these keys:
- fit: "good", "partly" or "poor" (how well the trip fits the destination and their wishes)
- trip_title: a short, appealing name for the trip
- days: a list of 4-7 stages covering the whole stay, each {"days": "Day 1-3", "place": "Tokyo", "plan": "one sentence"}
- questions: 2-4 short questions you need answered to quote (e.g. hotel style, flights included, must-sees)
- reply_subject: short and specific
- reply_intro: under 70 words. Thank them by first name, show you read their wishes, say this is a first idea to shape together.
- reply_close: one or two sentences inviting a quick call or a reply with their answers.`,
          mock: '{"fit":"good","trip_title":"Cherry blossom, temples and a quiet night in the mountains","days":[{"days":"Day 1-3","place":"Tokyo","plan":"Settle in with easy neighbourhood walks, food markets and an evening in Shinjuku; one day for Asakusa and the Meiji Shrine."},{"days":"Day 4-5","place":"Hakone","plan":"A slower stay at a traditional inn with hot springs and lake views, if the weather is kind."},{"days":"Day 6-8","place":"Kyoto","plan":"Temples and gardens at a gentle pace, a day trip to Nara, and an evening food walk in Gion."},{"days":"Day 9-10","place":"Osaka","plan":"Street food in Dotonbori and an easy last day before flying home."}],"questions":["Would you like us to include flights from London, or just the land arrangements?","Which style of hotel do you prefer: modern, boutique or traditional inns throughout?","Are there any sights or experiences that are a must for you?"],"reply_subject":"Your Japan trip in April: a first idea","reply_intro":"Hi Daniel,\\n\\nThank you for getting in touch. A first trip to Japan in early April sounds wonderful, and your wish for food, temples and a slower rural stop is a great mix. Here is a first idea to shape together, travelling by train between each stop.","reply_close":"If you send me your answers, or we have a quick call this week, I’ll put together a full quote."}',
        });
        f.code('Read the AI answer', parseAi('Draft the itinerary', 'Clean up the enquiry', { fit: 'partly', trip_title: '', days: [], questions: [], reply_subject: 'Your trip enquiry', reply_intro: '', reply_close: '' }), { each: true });
        f.code('Build the email', `const e = $json;
const days = [].concat(e.days || []).filter(d => d && d.plan);
const qs = [].concat(e.questions || []).filter(Boolean);
const entry = ${entryNote("(e.Destination || 'your destination')")};
const body = [e.reply_intro || ('Hi ' + (e.Name.split(' ')[0] || 'there') + ',\\n\\nThank you for your enquiry. Here is a first idea for your trip.'),
  days.length ? (e.trip_title ? e.trip_title.toUpperCase() + '\\n' : '') + days.map(d => d.days + ', ' + d.place + ': ' + d.plan).join('\\n') : '',
  qs.length ? 'A few questions so we can quote properly:\\n' + qs.map(q => '- ' + q).join('\\n') : '',
  'Prices and availability are confirmed when we send your quote.',
  'Entry requirements: ' + entry,
  e.reply_close,
  'Best wishes,\\n' + ${S('agentName')} + ', ' + ${S('agencyName')}].filter(Boolean).join('\\n\\n');
return { json: { ...e, finalBody: body, ready: !!(e.Email && e.reply_intro && days.length) } };`, { each: true });
        f.code('Row for the sheet', `const e = $json;
return { json: { Date: e.Date, Name: e.Name, Email: e.Email, Phone: e.Phone, Destination: e.Destination, Dates: e.Dates, Nights: e.Nights, Travellers: e.Travellers, Budget: e.Budget,
  Interests: e.Interests, Fit: e.fit, Status: e.ready ? (${S('autoSend')} ? 'Itinerary sent' : 'Itinerary drafted') : 'New', Notes: 'Entry requirements: not checked, point to official sources' + (e.weSell ? '' : '. Destination not on our list') } };`, { each: true });
        f.sheetAppend('Save to Enquiries', 'Enquiries');
        const en = k => `$('Build the email').item.json${k}`;
        f.if('Ready to reply?', [[ex(en('.ready')), 'boolean:true']]);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(en('.Email')), subject: ex(en('.reply_subject')), message: ex(en('.finalBody')) };
        f.gmailSend('Send the reply', mail);
        f.gmailDraft('Save reply as draft', mail);
        f.gmailSend('Tell the agent', {
          to: ex(S('agentEmail')),
          subject: ex(`'New enquiry: ' + ${en('.Name')} + ', ' + ${en('.Destination')} + ' (' + ${en('.fit')} + ' fit)'`),
          message: `={{ ${en('.Name')} }} asked about {{ ${en('.Destination')} }}: {{ ${en('.Dates')} || 'no dates' }}, {{ ${en('.Nights')} }} nights, {{ ${en('.Travellers')} }}, budget {{ ${en('.Budget')} || 'not given' }}.
Interests: {{ ${en('.Interests')} || 'not given' }}
{{ ${en('.weSell')} ? '' : '⚠️ Not one of your listed destinations.\\n' }}{{ ${en('.leadDays')} !== null && ${en('.leadDays')} < 21 ? '⚠️ Departs in ' + ${en('.leadDays')} + ' days.\\n' : '' }}
Reply: {{ !${en('.ready')} ? 'not drafted (missing email or itinerary): reply yourself' : ${S('autoSend')} ? 'sent' : 'waiting in your Gmail drafts' }}.
Before quoting, check entry requirements for their nationality on official sources ({{ ${S('entryInfoUrl')} }} and the embassy).`,
        });
        f.chain('Trip enquiry form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Clean up the enquiry', 'Draft the itinerary', 'Read the AI answer', 'Build the email', 'Row for the sheet', 'Save to Enquiries', 'Ready to reply?', 'Send automatically?', 'Send the reply', 'Tell the agent');
        f.link('Send automatically?', 'Save reply as draft', { out: 1 });
        f.link('Save reply as draft', 'Tell the agent');
        f.link('Ready to reply?', 'Tell the agent', { out: 1 });
      },
    },
    {
      slug: '02-booking-confirmation-pack',
      name: 'Booking confirmation pack',
      summary: 'When a booking is confirmed, the traveller gets a clear trip pack email: dates, flights, hotel, transfers, what they still owe and when, plus a few packing and local tips. The booking is saved to your sheet and the balance due date goes in your calendar.',
      accounts: ['Google Sheets', 'Gmail', 'Google Calendar', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your booking system or a booking form posts to the workflow’s webhook URL.',
      setup: [
        'Send confirmed bookings to the **Confirmed booking** node’s Production URL (from your booking system, a form, or a Zapier-style forwarder). Fields it reads: booking_ref, lead_traveller, email, phone, trip, destination, start_date, end_date, travellers, flights, hotel, transfers, balance_amount, balance_due, paid_in_full.',
        'Set **calendarId** (`primary` for your main calendar), **emergencyPhone**, **balanceDueDays** (used when no balance date is sent) and **entryInfoUrl** in Settings.',
        'Leave **autoSend** off to check the first few packs in Gmail drafts before they go to travellers.',
      ],
      test: 'Click **Test workflow**. The sample (Hannah, Lisbon and Porto in April) gets a trip pack draft in Gmail, a row in Bookings and a “balance due” event in your calendar.',
      build(f) {
        f.webhook('Confirmed booking', 'travel-booking-confirmed');
        f.manual(); f.sample([{ body: { booking_ref: 'TRV-2041', lead_traveller: 'Hannah Okafor', email: 'hannah.okafor@example.com', phone: '+44 7700 900222', trip: 'Lisbon and Porto city break', destination: 'Portugal',
          start_date: '2027-04-10', end_date: '2027-04-17', travellers: '2', flights: 'TP1351 London Heathrow to Lisbon, 10 Apr 07:05; TP1354 Porto to London Heathrow, 17 Apr 18:40',
          hotel: 'Lisbon: 4 nights, Porto: 3 nights (details in your vouchers)', transfers: 'Private airport transfer in Lisbon; train Lisbon to Porto on 14 Apr', balance_amount: '1240', balance_due: '', paid_in_full: 'no' } }]);
        f.settings([...BASE, ['autoSend', false], ['calendarId', 'primary'], ['emergencyPhone', '+441234567890'], ['balanceDueDays', 56, 'number'], ['paymentLink', 'https://pay.example.com/your-agency']]);
        f.code('Clean up the booking', `const b = $json.body || $json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && String(v).trim()) return String(v).trim(); } return ''; };
const start = pick('start_date', 'departure_date'), end = pick('end_date', 'return_date');
const paid = /^(yes|true|1|paid)$/i.test(pick('paid_in_full', 'paid'));
let due = pick('balance_due');
if (!due && start && !paid) due = new Date(Date.parse(start) - (Number(${S('balanceDueDays')}) || 56) * 864e5).toISOString().slice(0, 10);
const nice = d => d ? new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
const month = start ? new Date(start + 'T12:00:00Z').toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }) : '';
return { json: { 'Booking ref': pick('booking_ref', 'reference', 'id'), 'Lead traveller': pick('lead_traveller', 'name'), Email: pick('email').toLowerCase(), Phone: pick('phone').replace(/[^+\\d]/g, ''),
  Trip: pick('trip', 'package'), Destination: pick('destination', 'country'), 'Start date': start, 'End date': end, Travellers: parseInt(pick('travellers', 'pax'), 10) || '',
  Flights: pick('flights'), Hotel: pick('hotel', 'accommodation'), Transfers: pick('transfers'), 'Balance amount': paid ? 0 : Number(pick('balance_amount').replace(/[^\\d.]/g, '')) || 0,
  'Balance due': paid ? '' : due, 'Paid in full': paid ? 'Yes' : 'No', month, startNice: nice(start), endNice: nice(end), dueNice: nice(due),
  nights: start && end ? Math.round((Date.parse(end) - Date.parse(start)) / 864e5) : '' } };`, { each: true });
        f.ai('Write the welcome and tips', {
          system: ex(`'You write the friendly welcome part of trip confirmation emails for ' + ${S('agencyName')} + '. Rules: general, widely known tips only; never state visa, passport, vaccination, health or entry rules; never give prices, opening times or weather figures; do not repeat booking details (they are added separately). Keep it short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Traveller: {{ $json['Lead traveller'] }}
Trip: {{ $json.Trip }} in {{ $json.Destination }}, {{ $json.nights }} nights in {{ $json.month }}

Return JSON with these keys:
- welcome: 2-3 warm sentences, greet by first name, say you are looking forward to their trip
- packing_tips: 3-4 short, general packing tips for this kind of trip in that month
- local_tips: 3 short, general local tips (etiquette, getting around, food to try)`,
          mock: '{"welcome":"Hi Hannah,\\n\\nThank you for booking with us. Lisbon and Porto in April is a lovely combination, and we’re really looking forward to helping you enjoy it.","packing_tips":["Comfortable shoes with good grip: both cities are hilly with cobbled streets","A light waterproof layer for spring showers","A small day bag for tram and train days","A plug adaptor for European sockets"],"local_tips":["Trams and funiculars are part of the fun in Lisbon, but quieter early in the morning","Try a pastel de nata in Lisbon and a francesinha in Porto","Meals tend to start later than in the UK, so book dinner from around 8pm"]}',
        });
        f.code('Read the AI answer', parseAi('Write the welcome and tips', 'Clean up the booking', { welcome: '', packing_tips: [], local_tips: [] }), { each: true });
        f.code('Build the trip pack', `const b = $json;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const cur = ${S('currency')};
const row = (k, v) => v ? '<tr><td style="padding:6px 12px 6px 0;color:#666;vertical-align:top">' + k + '</td><td style="padding:6px 0">' + esc(v).replace(/; /g, '<br>') + '</td></tr>' : '';
const list = a => [].concat(a || []).filter(Boolean).map(t => '<li>' + esc(t) + '</li>').join('');
const first = String(b['Lead traveller']).split(' ')[0] || 'there';
const pay = b['Paid in full'] === 'Yes' ? 'Paid in full. Thank you!' : cur + Number(b['Balance amount']).toLocaleString('en-GB') + ' due by ' + b.dueNice;
const entry = ${entryNote("(b.Destination || 'your destination')")};
const html = '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222;max-width:620px">'
  + '<p>' + esc(b.welcome || ('Hi ' + first + ',\\n\\nThank you for booking with us. Here are your trip details.')).replace(/\\n/g, '<br>') + '</p>'
  + '<h2 style="font-size:18px;margin:24px 0 8px">Your trip: ' + esc(b.Trip) + '</h2><table style="border-collapse:collapse">'
  + row('Booking ref', b['Booking ref']) + row('Dates', b.startNice + ' to ' + b.endNice + (b.nights ? ' (' + b.nights + ' nights)' : '')) + row('Travellers', b.Travellers)
  + row('Flights', b.Flights) + row('Stay', b.Hotel) + row('Transfers', b.Transfers) + row('Payment', pay) + '</table>'
  + (b['Paid in full'] === 'Yes' ? '' : '<p>Pay your balance here: <a href="' + ${S('paymentLink')} + '">' + ${S('paymentLink')} + '</a> (quote ' + esc(b['Booking ref']) + ').</p>')
  + '<h3 style="font-size:16px;margin:20px 0 6px">Before you go</h3><ul>'
  + '<li><b>Passports, visas and entry:</b> ' + esc(entry) + '</li>'
  + '<li><b>Travel insurance:</b> please make sure you are covered from today, including cancellation.</li>'
  + '<li><b>Tickets and vouchers</b> arrive by email about 2 weeks before you travel.</li></ul>'
  + (b.packing_tips.length ? '<h3 style="font-size:16px;margin:20px 0 6px">Packing ideas</h3><ul>' + list(b.packing_tips) + '</ul>' : '')
  + (b.local_tips.length ? '<h3 style="font-size:16px;margin:20px 0 6px">Good to know</h3><ul>' + list(b.local_tips) + '</ul><p style="color:#666;font-size:13px">General tips only, not official advice.</p>' : '')
  + '<p>While you are away, our emergency number is ' + ${S('emergencyPhone')} + '.</p>'
  + '<p>Best wishes,<br>' + esc(${S('agentName')}) + ', ' + esc(${S('agencyName')}) + '</p></div>';
return { json: { ...b, html, subject: 'Your trip pack: ' + b.Trip + ' (' + b['Booking ref'] + ')' } };`, { each: true });
        const bp = k => `$('Build the trip pack').item.json${k}`;
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        f.gmailSend('Send the trip pack', { to: ex(bp('.Email')), subject: ex(bp('.subject')), message: ex(bp('.html')), html: true });
        f.raw('Save trip pack as draft', 'n8n-nodes-base.gmail', 2.1, { resource: 'draft', subject: ex(bp('.subject')), emailType: 'html', message: ex(bp('.html')), options: { sendTo: ex(bp('.Email')) } }, { external: true });
        f.code('Row for the sheet', `const b = $('Build the trip pack').item.json;
return { json: { 'Booking ref': b['Booking ref'], 'Lead traveller': b['Lead traveller'], Email: b.Email, Phone: b.Phone, Trip: b.Trip, Destination: b.Destination, 'Start date': b['Start date'], 'End date': b['End date'],
  Travellers: b.Travellers, Flights: b.Flights, Hotel: b.Hotel, Transfers: b.Transfers, 'Balance amount': b['Balance amount'], 'Balance due': b['Balance due'], 'Paid in full': b['Paid in full'],
  'Reminders sent': '', 'Review asked': '', Status: 'Confirmed' } };`, { each: true });
        f.sheetAppend('Save to Bookings', 'Bookings');
        f.if('Balance to collect?', [[ex(bp("['Balance due']")), 'string:notEmpty']]);
        f.raw('Add the balance due date', 'n8n-nodes-base.googleCalendar', 1.3, {
          calendar: { __rl: true, value: ex(S('calendarId')), mode: 'id' },
          start: ex(`${bp("['Balance due']")} + 'T09:00:00'`), end: ex(`${bp("['Balance due']")} + 'T09:30:00'`), useDefaultReminders: true,
          additionalFields: { summary: ex(`'Balance due: ' + ${bp("['Booking ref']")} + ' ' + ${bp("['Lead traveller']")} + ' (' + ${S('currency')} + ${bp("['Balance amount']")} + ')'`), description: ex(`${bp('.Trip')} + ', departs ' + ${bp('.startNice')} + '. Email: ' + ${bp('.Email')}`) },
        }, { external: true, mock: { output: { id: 'evt0balance0due', status: 'confirmed', htmlLink: 'https://calendar.example.com/event?eid=evt0balance0due' } } });
        f.chain('Confirmed booking', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Clean up the booking', 'Write the welcome and tips', 'Read the AI answer', 'Build the trip pack', 'Send automatically?', 'Send the trip pack', 'Row for the sheet', 'Save to Bookings', 'Balance to collect?', 'Add the balance due date');
        f.link('Send automatically?', 'Save trip pack as draft', { out: 1 });
        f.link('Save trip pack as draft', 'Row for the sheet');
      },
    },
    {
      slug: '03-pre-trip-reminders',
      name: 'Pre-trip reminders',
      summary: 'Travellers hear from you at the right moments: a month before (with the balance reminder if unpaid), a week before with a documents checklist, and the day before with flight, transfer and emergency details, by email and text.',
      accounts: ['Google Sheets', 'Gmail', 'Twilio (a phone number)'],
      trigger: 'Runs every day at 09:15.',
      setup: [
        'Works with the Bookings tab filled by **Booking confirmation pack** (or your own rows in the same format). Dates as YYYY-MM-DD; set **Status** to `Cancelled` to stop reminders and **Paid in full** to `Yes` once paid.',
        'Fill **twilioNumber**, **emergencyPhone**, **paymentLink** and **entryInfoUrl** in Settings. The day-before message also goes by text when there is a mobile number.',
        'The **Reminders sent** column records `30`, `7` and `1`, so nobody gets the same reminder twice, even if the workflow misses a day.',
      ],
      test: 'Paste the example row from `sheet-template/examples/Bookings.csv` into Bookings, change **Start date** to 29 days from today, and click **Test workflow**. Hannah gets the one-month email with her balance reminder and the row’s **Reminders sent** becomes `30`.',
      build(f) {
        f.schedule('Every morning', '15 9 * * *'); f.manual();
        f.settings([...BASE, ['twilioNumber', '+441234567890'], ['emergencyPhone', '+441234567890'], ['paymentLink', 'https://pay.example.com/your-agency']]);
        f.sheetRead('Read Bookings', 'Bookings', { mock: BOOKINGS_MOCK });
        f.code('Who needs a reminder?', `${NOW_FN}
const today = Date.parse(stamp().slice(0, 10) + 'T00:00:00Z');
const cur = ${S('currency')};
const nice = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const out = [];
for (const { json: b } of $input.all()) {
  if (!b['Booking ref'] || !/@/.test(b.Email || '') || String(b.Status || '').toLowerCase() !== 'confirmed') continue;
  const start = String(b['Start date'] || '').slice(0, 10);
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(start)) continue;
  const days = Math.round((Date.parse(start + 'T00:00:00Z') - today) / 864e5);
  const sent = String(b['Reminders sent'] || '').split(/[ ,]+/).filter(Boolean);
  // The most urgent reminder that is due and not sent yet.
  const stage = days >= 0 && days <= 1 ? '1' : days >= 2 && days <= 7 ? '7' : days >= 25 && days <= 30 ? '30' : '';
  if (!stage || sent.includes(stage)) continue;
  const first = String(b['Lead traveller'] || '').split(' ')[0] || 'there';
  const unpaid = String(b['Paid in full']).toLowerCase() !== 'yes' && Number(b['Balance amount']) > 0;
  const entry = ${entryNote("(b.Destination || 'your destination')")};
  const sign = '\\n\\nBest wishes,\\n' + ${S('agentName')} + ', ' + ${S('agencyName')};
  let subject, body, sms = '';
  if (stage === '30') {
    subject = 'One month to go: ' + b.Trip;
    body = 'Hi ' + first + ',\\n\\nYour ' + b.Trip + ' starts on ' + nice(start) + ', just a month away.'
      + (unpaid ? '\\n\\nYour balance of ' + cur + Number(b['Balance amount']).toLocaleString('en-GB') + (b['Balance due'] && Date.parse(String(b['Balance due']).slice(0, 10) + 'T00:00:00Z') >= today ? ' is due by ' + nice(String(b['Balance due']).slice(0, 10)) : ' is now due') + '. You can pay here: ' + ${S('paymentLink')} + ' (quote ' + b['Booking ref'] + ').' : '')
      + '\\n\\nA good moment to check:\\n- Passports, visas and entry: ' + entry + '\\n- Travel insurance is in place\\n- Your names match your passports exactly' + sign;
  } else if (stage === '7') {
    subject = 'One week to go: your checklist for ' + b.Trip;
    body = 'Hi ' + first + ',\\n\\nOne week until your trip! Your checklist:\\n- Passports (and any visa or entry permit). ' + entry + '\\n- Travel insurance details\\n- Booking ref ' + b['Booking ref'] + ' and your vouchers'
      + (b.Flights ? '\\n- Flights: ' + b.Flights : '') + (b.Transfers ? '\\n- Transfers: ' + b.Transfers : '')
      + (unpaid ? '\\n\\nOur records show a balance of ' + cur + b['Balance amount'] + ' still to pay. Please pay here: ' + ${S('paymentLink')} + ' or reply if you already have.' : '')
      + '\\n\\nAny questions, just reply to this email.' + sign;
  } else {
    subject = 'Have a wonderful trip, ' + first + '!';
    body = 'Hi ' + first + ',\\n\\nYou’re off ' + (days === 0 ? 'today' : 'tomorrow') + '!' + (b.Flights ? '\\n\\nFlights: ' + b.Flights : '') + (b.Transfers ? '\\nTransfers: ' + b.Transfers : '')
      + '\\n\\nIf anything goes wrong while you’re away, call our emergency number: ' + ${S('emergencyPhone')} + '.' + sign;
    sms = 'Hi ' + first + ', have a wonderful trip! ' + (b.Transfers ? 'Transfer: ' + String(b.Transfers).split(';')[0] + '. ' : '') + 'Emergency number: ' + ${S('emergencyPhone')} + '. ' + ${S('agencyName')};
  }
  out.push({ json: { 'Booking ref': b['Booking ref'], email: b.Email, phone: String(b.Phone || ''), stage, subject, body, sms, sentAfter: [...sent, stage].join(', ') } });
}
return out;`);
        f.gmailSend('Email the reminder', { to: ex('$json.email'), subject: ex('$json.subject'), message: ex('$json.body') });
        const r = k => `$('Who needs a reminder?').item.json${k}`;
        f.if('Text them too?', [[ex(r('.sms')), 'string:notEmpty'], [ex(r('.phone')), 'string:notEmpty']]);
        f.sms('Text the traveller', { to: ex(r('.phone')), message: ex(r('.sms')) });
        f.code('Mark as sent', `const r = $('Who needs a reminder?').item.json;
return { json: { 'Booking ref': r['Booking ref'], 'Reminders sent': r.sentAfter } };`, { each: true });
        f.sheetUpdate('Update the booking', 'Bookings', 'Booking ref');
        f.chain('Every morning', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Bookings', 'Who needs a reminder?', 'Email the reminder', 'Text them too?', 'Text the traveller', 'Mark as sent', 'Update the booking');
        f.link('Text them too?', 'Mark as sent', { out: 1 });
      },
    },
    {
      slug: '04-post-trip-review-request',
      name: 'Post-trip review request',
      summary: 'A few days after travellers get home, they receive a personal welcome-home email that mentions their trip and asks for an honest review, with your review links. The sheet records who was asked, so nobody is asked twice.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every day at 10:00.',
      setup: [
        'Works with the Bookings tab. Travellers are asked **daysAfterReturn** days (default 3) after their **End date**, once; set **Status** to `Cancelled` or fill **Review asked** to skip someone.',
        'Put your Google review link in **reviewLink** (Google Business Profile → Ask for reviews) and, optionally, a second site in **secondReviewLink**.',
        'Leave **autoSend** off to check the first few in Gmail drafts.',
      ],
      test: 'Paste the example row from `sheet-template/examples/Bookings.csv` into Bookings, set its **End date** to 3 days ago, and click **Test workflow**. A welcome-home email with your review link appears in Gmail drafts and **Review asked** is filled in.',
      build(f) {
        f.schedule('Every morning', '0 10 * * *'); f.manual();
        f.settings([...BASE, ['autoSend', false], ['daysAfterReturn', 3, 'number'], ['reviewLink', 'https://g.page/r/YOUR_REVIEW_LINK/review'], ['secondReviewLink', '']]);
        f.sheetRead('Read Bookings', 'Bookings', { mock: BOOKINGS_MOCK });
        f.code('Home from their trip', `${NOW_FN}
const after = Number(${S('daysAfterReturn')}) || 3;
const today = Date.parse(stamp().slice(0, 10) + 'T00:00:00Z');
return $input.all().filter(i => {
  const b = i.json;
  const end = String(b['End date'] || '').slice(0, 10);
  if (!b['Booking ref'] || !/@/.test(b.Email || '') || String(b['Review asked'] || '').trim() || !/^\\d{4}-\\d{2}-\\d{2}$/.test(end)) return false;
  if (['cancelled', 'canceled', 'complaint'].includes(String(b.Status || '').toLowerCase())) return false;
  const daysHome = Math.round((today - Date.parse(end + 'T00:00:00Z')) / 864e5);
  return daysHome >= after && daysHome <= after + 4;
});`);
        f.ai('Write the welcome-home email', {
          system: ex(`'You are ' + ${S('agentName')} + ' at ' + ${S('agencyName')} + '. Write short, warm welcome-home emails after a trip. Ask for an honest review, whatever their experience; never ask only for positive reviews, never offer anything in return. Do not invent details of their trip beyond what is given. No links: they are added after your text. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Traveller: {{ $json['Lead traveller'] }}
Trip: {{ $json.Trip }} ({{ $json.Destination }}), {{ $json['Start date'] }} to {{ $json['End date'] }}

Return JSON with these keys:
- subject: short and personal
- body: under 90 words. Welcome them home by first name, say you hope the trip went well, ask them to reply if anything wasn’t right, then ask if they would share an honest review to help other travellers. No sign-off.`,
          mock: '{"subject":"Welcome home, Marcus","body":"Hi Marcus,\\n\\nWelcome home from Iceland! I hope the Northern Lights tour was everything you were hoping for.\\n\\nIf anything wasn’t right, please just reply to this email. I’d really like to know.\\n\\nAnd if you have two minutes, an honest review of your trip would help other travellers plan theirs."}',
        });
        f.code('Read the AI answer', parseAi('Write the welcome-home email', 'Home from their trip', { subject: 'Welcome home', body: '' }), { each: true });
        f.code('Build the email', `const b = $json;
const first = String(b['Lead traveller'] || '').split(' ')[0] || 'there';
const intro = b.body || ('Hi ' + first + ',\\n\\nWelcome home! We hope your ' + b.Trip + ' went well. If anything wasn’t right, please reply and tell us.\\n\\nIf you have two minutes, an honest review would help other travellers.');
const links = [${S('reviewLink')}, ${S('secondReviewLink')}].filter(l => /^https?:\\/\\//.test(String(l || '')));
return { json: { ...b, finalBody: intro + (links.length ? '\\n\\nLeave a review: ' + links.join('\\n') : '') + '\\n\\nThank you for travelling with us,\\n' + ${S('agentName')} + ', ' + ${S('agencyName')} } };`, { each: true });
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Build the email').item.json.Email`), subject: ex(`$('Build the email').item.json.subject`), message: ex(`$('Build the email').item.json.finalBody`) };
        f.gmailSend('Send the email', mail);
        f.gmailDraft('Save as draft', mail);
        f.code('Mark as asked', `${NOW_FN}
return { json: { 'Booking ref': $('Build the email').item.json['Booking ref'], 'Review asked': stamp() } };`, { each: true });
        f.sheetUpdate('Update the booking', 'Bookings', 'Booking ref');
        f.chain('Every morning', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Bookings', 'Home from their trip', 'Write the welcome-home email', 'Read the AI answer', 'Build the email', 'Send automatically?', 'Send the email', 'Mark as asked', 'Update the booking');
        f.link('Send automatically?', 'Save as draft', { out: 1 });
        f.link('Save as draft', 'Mark as asked');
      },
    },
    {
      slug: '05-supplier-quote-comparison',
      name: 'Supplier quote comparison',
      summary: 'Supplier quotes arriving by email (in the message or as a PDF) are read into your Quotes sheet: price, per-person cost, what’s included, validity and cancellation terms. You get a side-by-side comparison for that request every time a new one lands.',
      accounts: ['Gmail', 'Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks Gmail every minute for new supplier quote emails.',
      setup: [
        'Ask suppliers to put your request reference (for example `REQ-2051`) in the subject line, and add a Gmail filter that labels their emails **supplier-quotes**. The **Supplier quote email** node watches `label:supplier-quotes is:unread`.',
        'Set **mustHaves** in Settings (e.g. `breakfast, transfers, free cancellation`): the comparison shows which quotes include each one.',
        'Figures are read by AI: always check the supplier’s own document before you confirm anything.',
      ],
      test: 'Click **Test workflow**. The sample quote (Lagos Bay Hotels for REQ-2051, in the email body) is added to Quotes, then compared with every quote for REQ-2051 in your sheet, and the comparison is emailed to you. Paste the example rows from `sheet-template/examples/Quotes.csv` to compare against them.',
      build(f) {
        gmailTrigger(f, 'Supplier quote email', 'label:supplier-quotes is:unread');
        f.manual(); f.sample([{
          id: '18c5c0d1e2f30415', threadId: '18c5c0d1e2f30415', date: '2026-12-13T11:20:00.000Z',
          subject: 'RE: REQ-2051 Algarve family, 7 nights, 2 adults + 2 children',
          from: { text: 'Lagos Bay Hotels <lagosbay.hotels@example.com>', value: [{ address: 'lagosbay.hotels@example.com', name: 'Lagos Bay Hotels' }] },
          text: 'Dear Sam,\n\nThank you for your request REQ-2051. We are pleased to offer:\n\nFamily suite, sea view, 7 nights from 3 to 10 August 2027\n2 adults + 2 children (ages 6 and 9)\nBoard: breakfast and dinner\nIncludes: return airport transfers from Faro, kids club\nNot included: flights, tourist tax (paid locally)\n\nTotal: GBP 3,150.00 for the family\nCancellation: free until 45 days before arrival, then 100%.\nThis offer is valid until 20 December 2026.\n\nKind regards,\nMarta\nLagos Bay Hotels',
        }]);
        f.settings([...BASE, ['mustHaves', 'breakfast, transfers, free cancellation'], ['expiringDays', 3, 'number']]);
        f.code('Quote email', `const e = $json;
const v = (e.from && e.from.value && e.from.value[0]) || {};
const text = String(e.text || e.textPlain || e.snippet || '');
const ref = ((String(e.subject || '') + ' ' + text).match(/\\b([A-Z]{2,5}-\\d{2,6})\\b/) || [])[1] || '';
const pdf = Object.entries($input.item.binary || {}).find(([k, b]) => /pdf/i.test(b.mimeType || b.fileName || ''));
return { json: { supplierEmail: String(v.address || '').toLowerCase(), supplierName: v.name || '', subject: String(e.subject || ''), emailText: text.slice(0, 6000), requestRef: ref, hasPdf: !!pdf, pdfKey: pdf ? pdf[0] : '' } };`, { each: true });
        f.if('Has a PDF?', [[ex('$json.hasPdf'), 'boolean:true']]);
        f.extractPdf('Read the PDF', { binary: 'attachment_0', mock: 'QUOTATION REQ-2051\nFamily suite, 7 nights, breakfast and dinner\nTotal GBP 3,150.00\nValid until 20/12/2026' });
        f.code('Use the PDF text', `return { json: { ...$('Quote email').item.json, quoteText: String($json.text || '').slice(0, 8000) + '\\n\\nCovering email:\\n' + $('Quote email').item.json.emailText.slice(0, 1500) } };`, { each: true });
        f.code('Use the email text', `return { json: { ...$json, quoteText: $json.emailText } };`, { each: true });
        f.ai('Read the quote', {
          system: 'You read supplier quotes for a travel agency and copy the figures out exactly. Never guess or calculate a figure that is not written; use null or "" when something is not stated. Reply ONLY with a JSON object, no other text.',
          prompt: `=Request reference from the subject: {{ $json.requestRef || 'none found' }}
Supplier: {{ $json.supplierName }} <{{ $json.supplierEmail }}>
Quote text:
{{ $json.quoteText }}

Return JSON with these keys:
- is_quote: true if this contains a price quote, otherwise false
- request_ref: the request reference if stated, else ""
- supplier: supplier name
- service: one line describing what is quoted (place, room or service, nights, board)
- total: total price as a number, or null
- currency: 3-letter code, e.g. "GBP", "EUR", "USD"
- per_person: per-person price as a number only if written, else null
- travellers: number of travellers if stated, else null
- includes: comma list of what is included
- excludes: comma list of what is not included
- valid_until: date the offer expires as YYYY-MM-DD, or ""
- cancellation: the cancellation terms in one line, or ""`,
          mock: '{"is_quote":true,"request_ref":"REQ-2051","supplier":"Lagos Bay Hotels","service":"Family suite, sea view, 7 nights 3-10 Aug 2027, breakfast and dinner","total":3150,"currency":"GBP","per_person":null,"travellers":4,"includes":"breakfast and dinner, return airport transfers from Faro, kids club","excludes":"flights, tourist tax","valid_until":"2026-12-20","cancellation":"Free until 45 days before arrival, then 100%"}',
        });
        f.code('Read the AI answer', parseAi('Read the quote', 'Quote email', { is_quote: false, request_ref: '', supplier: '', service: '', total: null, currency: '', per_person: null, travellers: null, includes: '', excludes: '', valid_until: '', cancellation: '' }), { each: true });
        f.if('Is it a quote?', [[ex('$json.is_quote === true || $json.is_quote === "true"'), 'boolean:true']]);
        f.code('Row for the sheet', `${NOW_FN}
const q = $json;
const travellers = Number(q.travellers) || '';
const pp = Number(q.per_person) || (Number(q.total) && travellers ? Math.round(Number(q.total) / travellers * 100) / 100 : '');
return { json: { Date: stamp(), 'Request ref': q.request_ref || q.requestRef || 'No ref', Supplier: q.supplier || q.supplierName, 'Supplier email': q.supplierEmail, Service: q.service,
  Total: Number(q.total) || '', Currency: String(q.currency || '').toUpperCase(), 'Per person': pp, Travellers: travellers, Includes: q.includes, Excludes: q.excludes,
  'Valid until': q.valid_until, 'Cancellation terms': q.cancellation, Notes: q.per_person ? '' : 'Per person worked out from the total' } };`, { each: true });
        f.sheetAppend('Save to Quotes', 'Quotes');
        f.sheetRead('Read Quotes', 'Quotes', { mock: QUOTES_MOCK });
        f.code('Compare quotes', `${NOW_FN}
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const musts = String(${S('mustHaves')}).toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
const soonDays = Number(${S('expiringDays')}) || 3;
const today = Date.parse(stamp().slice(0, 10) + 'T00:00:00Z');
const out = [];
const refs = [...new Set($('Row for the sheet').all().map(i => i.json['Request ref']))];
for (const ref of refs) {
  const seen = new Set();
  const all = [...$('Read Quotes').all().map(i => i.json), ...$('Row for the sheet').all().map(i => i.json)]
    .filter(q => q['Request ref'] === ref && q.Supplier)
    .filter(q => { const k = String(q.Supplier).toLowerCase() + '|' + q.Total; if (seen.has(k)) return false; seen.add(k); return true; });
  const rows = all.map(q => {
    const pp = Number(q['Per person']) || (Number(q.Total) && Number(q.Travellers) ? Number(q.Total) / Number(q.Travellers) : null);
    const inc = String(q.Includes || '').toLowerCase(), exc = String(q.Excludes || '').toLowerCase(), canc = String(q['Cancellation terms'] || '').toLowerCase();
    const has = musts.filter(m => m === 'free cancellation' ? /free/.test(canc) && !/non.?refundable/.test(canc) : (inc.includes(m.replace(/s$/, '')) && !exc.includes(m.replace(/s$/, ''))));
    const valid = String(q['Valid until'] || '').slice(0, 10);
    const left = /^\\d{4}-\\d{2}-\\d{2}$/.test(valid) ? Math.round((Date.parse(valid + 'T00:00:00Z') - today) / 864e5) : null;
    return { ...q, pp, has, left, expired: left !== null && left < 0 };
  });
  const currencies = [...new Set(rows.map(r => r.Currency).filter(Boolean))];
  const live = rows.filter(r => !r.expired && r.pp);
  const cheapest = live.slice().sort((a, b) => a.pp - b.pp)[0];
  const best = live.slice().sort((a, b) => b.has.length - a.has.length || a.pp - b.pp)[0];
  const money = r => r.pp ? r.Currency + ' ' + r.pp.toLocaleString('en-GB', { maximumFractionDigits: 0 }) : '?';
  const table = '<table style="border-collapse:collapse;font-size:13px"><tr>' + ['Supplier', 'Total', 'Per person', ...musts, 'Valid until', 'Cancellation'].map(h => '<th style="text-align:left;border-bottom:1px solid #999;padding:4px 8px">' + esc(h) + '</th>').join('') + '</tr>'
    + rows.sort((a, b) => (a.pp || 1e12) - (b.pp || 1e12)).map(r => '<tr><td style="padding:4px 8px">' + esc(r.Supplier) + '</td><td style="padding:4px 8px">' + esc(r.Currency + ' ' + r.Total) + '</td><td style="padding:4px 8px">' + esc(money(r)) + '</td>'
      + musts.map(m => '<td style="padding:4px 8px">' + (r.has.includes(m) ? 'yes' : 'no') + '</td>').join('')
      + '<td style="padding:4px 8px">' + esc(r['Valid until'] || '?') + (r.expired ? ' (EXPIRED)' : r.left !== null && r.left <= soonDays ? ' (expires soon)' : '') + '</td><td style="padding:4px 8px">' + esc(r['Cancellation terms']) + '</td></tr>').join('') + '</table>';
  const notes = [];
  if (cheapest) notes.push('Lowest per person (still valid): ' + cheapest.Supplier + ' at ' + money(cheapest) + '.');
  if (best && best !== cheapest) notes.push('Most of your must-haves: ' + best.Supplier + ' (' + best.has.join(', ') + ') at ' + money(best) + '.');
  if (currencies.length > 1) notes.push('Quotes are in different currencies (' + currencies.join(', ') + '): convert before comparing.');
  const soon = rows.filter(r => !r.expired && r.left !== null && r.left <= soonDays);
  if (soon.length) notes.push('Expiring within ' + soonDays + ' days: ' + soon.map(r => r.Supplier + ' (' + r['Valid until'] + ')').join(', ') + '.');
  out.push({ json: { ref, count: rows.length, subject: 'Quotes for ' + ref + ': ' + rows.length + ' received' + (cheapest ? ', lowest ' + money(cheapest) + ' pp' : ''),
    html: '<div style="font-family:Arial,sans-serif;font-size:14px"><p>' + notes.map(esc).join('<br>') + '</p>' + table + '<p style="color:#666;font-size:12px">Figures were read from emails by AI. Check each supplier’s own quote before confirming. Per-person figures not stated by the supplier are the total divided by travellers.</p></div>' } });
}
return out;`);
        f.gmailSend('Email the comparison', { to: ex(S('agentEmail')), subject: ex('$json.subject'), message: ex('$json.html'), html: true });
        f.chain('Supplier quote email', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Quote email', 'Has a PDF?', 'Read the PDF', 'Use the PDF text', 'Read the quote', 'Read the AI answer', 'Is it a quote?', 'Row for the sheet', 'Save to Quotes', 'Read Quotes', 'Compare quotes', 'Email the comparison');
        f.link('Has a PDF?', 'Use the email text', { out: 1 });
        f.link('Use the email text', 'Read the quote');
      },
    },
    {
      slug: '06-travel-faq-inbox-replies',
      name: 'Travel FAQ inbox replies',
      summary: 'Common questions about deposits, payments, changes, cancellations and luggage get a reply drafted from your own policies, in the same email thread. Visa, passport and health questions are never answered by AI: they are flagged for you with links to official sources.',
      accounts: ['Gmail', 'Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks your inbox every minute for new emails.',
      setup: [
        'Connect the Gmail account travellers write to. The **New email** node watches `in:inbox is:unread -category:promotions -category:social`; narrow it if the inbox is shared.',
        'Write your policies in **faq** in Settings, in plain sentences (deposits, payments, changes, cancellations, documents, office hours). The AI only answers from this text.',
        'Leave **autoSend** off at first: replies wait as drafts in the thread. When on, only clear FAQ answers are sent; anything about visas, entry, health, complaints or emergencies always waits for you, and urgent ones are emailed to **agentEmail**.',
      ],
      test: 'Click **Test workflow**. The sample asks about cancellation and passport validity: the cancellation part is answered from your FAQ, the passport part is pointed to official sources and flagged for you, and a draft appears in the thread.',
      build(f) {
        gmailTrigger(f, 'New email', 'in:inbox is:unread -category:promotions -category:social');
        f.manual(); f.sample([{
          id: '18c6d0e1f2031425', threadId: '18c6d0e1f2031425', date: '2026-12-14T09:05:00.000Z',
          subject: 'Question about our Lisbon booking TRV-2041',
          from: { text: 'Hannah Okafor <hannah.okafor@example.com>', value: [{ address: 'hannah.okafor@example.com', name: 'Hannah Okafor' }] },
          text: 'Hello,\n\nTwo quick questions about our April trip (TRV-2041). If we had to cancel in February, what would we lose? And my partner’s passport runs out in July 2027, is that OK for Portugal?\n\nThanks,\nHannah',
        }]);
        f.settings([...BASE, ['autoSend', false], ['signOff', 'Sam Carter, Your Travel Co'], ['faq', FAQ]]);
        f.code('Read the email', `const e = $json;
const v = (e.from && e.from.value && e.from.value[0]) || {};
return { json: { messageId: e.id, threadId: e.threadId, fromEmail: String(v.address || '').toLowerCase(), fromName: v.name || '', subject: String(e.subject || ''), text: String(e.text || e.textPlain || e.snippet || '').slice(0, 5000),
  bookingRef: ((String(e.subject || '') + ' ' + String(e.text || '')).match(/\\b([A-Z]{2,5}-\\d{2,6})\\b/) || [])[1] || '' } };`, { each: true });
        f.ai('Answer from the FAQ', {
          system: ex(`'You answer customer emails for ' + ${S('agencyName')} + ', a travel agency, using ONLY the FAQ below. Never invent policies, prices, dates or booking details. NEVER answer questions about visas, passports, entry requirements, vaccinations or health: say a consultant will help and point them to the official travel advice at ' + ${S('entryInfoUrl')} + ' and the embassy of their destination. If a question is not covered by the FAQ, say a consultant will reply. Be warm and brief. Reply ONLY with a JSON object, no other text.\\n\\nFAQ:\\n' + ${S('faq')}`),
          prompt: `=From: {{ $json.fromName }} <{{ $json.fromEmail }}>
Subject: {{ $json.subject }}
Booking ref: {{ $json.bookingRef || 'none' }}
Message:
{{ $json.text }}

Return JSON with these keys:
- category: "booking_change", "payment", "cancellation", "luggage", "documents_entry", "general_faq", "complaint", "emergency", "sales_enquiry" or "other"
- answered_from_faq: true only if every question is fully answered by the FAQ
- needs_person: true if any question is about visas, passports, entry, health, a complaint, an emergency, or is not covered by the FAQ
- urgent: true if the traveller is travelling now or within 48 hours and has a problem, or it is an emergency
- reason: one short line for the inbox log
- reply_body: the reply, under 150 words. Greet by first name, answer each question in order using the FAQ, follow the rules above for anything else, sign off as {{ $('Settings').first().json.signOff }}.`,
          mock: '{"category":"cancellation","answered_from_faq":false,"needs_person":true,"urgent":false,"reason":"Cancellation terms answered from FAQ; passport validity question flagged for a consultant.","reply_body":"Hi Hannah,\\n\\nThanks for your message.\\n\\nCancellation: your deposit is non-refundable. If you cancel between 8 and 4 weeks before departure you would lose 50% of the price, and under 4 weeks, 100%. A consultant can confirm the exact dates for your booking.\\n\\nPassport: rules on passport validity depend on your nationality and can change, so please check the official travel advice at https://www.gov.uk/foreign-travel-advice and the Portuguese embassy’s website. One of our consultants will also get back to you on this.\\n\\nBest wishes,\\nSam Carter, Your Travel Co"}',
        });
        f.code('Read the AI answer', parseAi('Answer from the FAQ', 'Read the email', { category: 'other', answered_from_faq: false, needs_person: true, urgent: false, reason: 'Not triaged (AI reply unreadable)', reply_body: '' }), { each: true });
        f.code('Row for the sheet', `${NOW_FN}
const t = $json;
const yes = v => v === true || v === 'true';
const auto = ${S('autoSend')} && yes(t.answered_from_faq) && !yes(t.needs_person) && !yes(t.urgent) && !!t.reply_body;
return { json: { Date: stamp(), From: t.fromEmail, Subject: t.subject, Category: t.category, 'Answered from FAQ': yes(t.answered_from_faq) ? 'Yes' : 'No', 'Needs a person': yes(t.needs_person) ? 'Yes' : 'No',
  Status: auto ? 'Replied' : t.reply_body ? 'Draft ready' : 'Needs a reply' } };`, { each: true });
        f.sheetAppend('Save to Inbox log', 'Inbox log');
        const t = k => `$('Read the AI answer').item.json${k}`;
        f.if('Urgent?', [[ex(`${t('.urgent')} === true || ${t('.urgent')} === 'true' || ${t('.category')} === 'emergency'`), 'boolean:true']]);
        f.gmailSend('Alert the agent', {
          to: ex(S('agentEmail')),
          subject: ex(`'URGENT traveller email: ' + ${t('.subject')}`),
          message: `={{ ${t('.fromName')} || ${t('.fromEmail')} }} needs help{{ ${t('.bookingRef')} ? ' (booking ' + ${t('.bookingRef')} + ')' : '' }}.
{{ ${t('.reason')} }}

Their message:
{{ ${t('.text')} }}

A reply draft is in the thread. Please call or reply now.`,
        });
        f.if('Has a reply?', [[ex(t('.reply_body')), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(`${S('autoSend')} && String(${t('.answered_from_faq')}) === 'true' && String(${t('.needs_person')}) !== 'true' && String(${t('.urgent')}) !== 'true'`), 'boolean:true']]);
        f.raw('Reply in the thread', 'n8n-nodes-base.gmail', 2.1, { operation: 'reply', messageId: ex(t('.messageId')), emailType: 'text', message: ex(t('.reply_body')), options: { appendAttribution: false } }, { external: true });
        f.raw('Save reply as draft', 'n8n-nodes-base.gmail', 2.1, { resource: 'draft', subject: ex(`'Re: ' + ${t('.subject')}`), emailType: 'text', message: ex(t('.reply_body')), options: { sendTo: ex(t('.fromEmail')), threadId: ex(t('.threadId')) } }, { external: true });
        f.chain('New email', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Read the email', 'Answer from the FAQ', 'Read the AI answer', 'Row for the sheet', 'Save to Inbox log', 'Urgent?', 'Alert the agent', 'Has a reply?', 'Send automatically?', 'Reply in the thread');
        f.link('Urgent?', 'Has a reply?', { out: 1 });
        f.link('Send automatically?', 'Save reply as draft', { out: 1 });
      },
    },
  ],
};
