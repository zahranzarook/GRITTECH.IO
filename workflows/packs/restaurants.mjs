// Restaurants & Cafés pack: 6 workflows that share one Google Sheet
// (tabs: Bookings, Reviews, Enquiries, Daily sales, Menu, Social posts, Suppliers, Stock).
import { S, ex, parseAi, NOW_FN } from '../lib/n8n.mjs';

// Gmail trigger without pollTimes: n8n adds that setting itself (default: every minute).
const gmailTrigger = (f, name, q) => f.raw(name, 'n8n-nodes-base.gmailTrigger', 1.2, { simple: false, filters: { q, readStatus: 'unread' }, options: { downloadAttachments: true } }, { trigger: true });

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['businessName', 'Your Restaurant'],
  ['ownerName', 'Jamie'],
  ['ownerEmail', 'you@example.com'],
  ['timezone', 'Europe/London'],
];

export const SHEETS = {
  Bookings: ['Booking ID', 'Booked at', 'Date', 'Time', 'Name', 'Email', 'Phone', 'Party size', 'Occasion', 'Notes', 'Status', 'Confirmed by', 'Reminder sent'],
  Reviews: ['Date', 'Source', 'Reviewer', 'Stars', 'Review', 'Sentiment', 'Topics', 'Reply draft', 'Needs owner', 'Status'],
  Enquiries: ['Date', 'Name', 'Email', 'Phone', 'Event type', 'Event date', 'Guests', 'Package', 'Estimate', 'Flags', 'Status', 'Message'],
  'Daily sales': ['Date', 'Covers', 'Net sales', 'Card', 'Cash', 'Delivery', 'Top items', 'Waste', 'Notes'],
  Menu: ['Dish', 'Description', 'Price', 'Dietary', 'Category', 'Feature this week', 'Available'],
  'Social posts': ['Week of', 'Day', 'Dish', 'Caption', 'Hashtags', 'Photo idea', 'Status'],
  Suppliers: ['Supplier', 'Contact', 'Email', 'Order days', 'Cut-off', 'Min order', 'Active'],
  Stock: ['Item', 'Supplier', 'Unit', 'Pack size', 'On hand', 'Par level', 'Last counted'],
};

// ---- dates for the mocks (worked out at build time, so the test always has something due) -----------
const TZ = 'Europe/London';
const parts = d => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value]));
const dayStr = (offsetDays = 0, d = new Date(Date.now() + offsetDays * 864e5)) => { const p = parts(d); return `${p.year}-${p.month}-${p.day}`; };
const inHours = h => { const p = parts(new Date(Date.now() + h * 3600e3)); return { Date: `${p.year}-${p.month}-${p.day}`, Time: `${p.hour}:${p.minute === '00' ? '00' : p.minute < '30' ? '00' : '30'}` }; };
const todayShort = parts(new Date()).weekday; // Mon, Tue...

// Code helper: epoch ms for a local date + time in the Settings time zone.
const ZONED_FN = `const zoned = (date, time) => {
  const [y, m, d] = String(date || '').split('-').map(Number);
  const [h, mi] = String(time || '00:00').split(':').map(Number);
  if (!y || !m || !d) return NaN;
  const guess = Date.UTC(y, m - 1, d, h || 0, mi || 0);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(guess)).map(x => [x.type, x.value]));
  const asLocal = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return guess - (asLocal - guess);
};`;

// ---- sample rows (sheet template examples) ------------------------------------------------------
const BOOKINGS_EXAMPLE = [
  { 'Booking ID': 'B-261219-K7QX', 'Booked at': '2026-12-12 10:02', Date: '2026-12-19', Time: '19:30', Name: 'Maya Collins', Email: 'maya.collins@example.com', Phone: '+447700900321', 'Party size': 6, Occasion: 'Birthday', Notes: 'One guest is coeliac', Status: 'Confirmed', 'Confirmed by': 'SMS', 'Reminder sent': '' },
  { 'Booking ID': 'B-261220-P2LM', 'Booked at': '2026-12-13 18:45', Date: '2026-12-20', Time: '13:00', Name: 'Ravi Kumar', Email: 'ravi.kumar@example.com', Phone: '', 'Party size': 2, Occasion: '', Notes: '', Status: 'Confirmed', 'Confirmed by': 'Email', 'Reminder sent': '' },
];
const MENU = [
  { Dish: 'Slow-roast lamb shoulder', Description: 'Rosemary and garlic, crushed new potatoes, salsa verde', Price: 21, Dietary: 'GF', Category: 'Mains', 'Feature this week': 'Yes', Available: 'Yes' },
  { Dish: 'Wild mushroom risotto', Description: 'Arborio, three mushrooms, aged parmesan, truffle oil', Price: 16, Dietary: 'V, GF', Category: 'Mains', 'Feature this week': 'Yes', Available: 'Yes' },
  { Dish: 'Sticky toffee pudding', Description: 'Dates, toffee sauce, clotted cream', Price: 8, Dietary: 'V', Category: 'Desserts', 'Feature this week': 'Yes', Available: 'Yes' },
  { Dish: 'Fish and chips', Description: 'Beer-battered haddock, triple-cooked chips, mushy peas', Price: 17, Dietary: '', Category: 'Mains', 'Feature this week': '', Available: 'Yes' },
];
const SUPPLIERS_EXAMPLE = [
  { Supplier: 'Greenleaf Produce', Contact: 'Dev', Email: 'greenleaf.orders@example.com', 'Order days': 'Mon, Thu', 'Cut-off': '14:00', 'Min order': 60, Active: 'Yes' },
  { Supplier: 'Harbour Fish Co', Contact: 'Lena', Email: 'harbourfish.sales@example.com', 'Order days': 'Tue, Fri', 'Cut-off': '12:00', 'Min order': 80, Active: 'Yes' },
];
const STOCK_EXAMPLE = [
  { Item: 'Vine tomatoes', Supplier: 'Greenleaf Produce', Unit: 'kg', 'Pack size': 5, 'On hand': 3, 'Par level': 12, 'Last counted': '2026-12-14' },
  { Item: 'Chestnut mushrooms', Supplier: 'Greenleaf Produce', Unit: 'kg', 'Pack size': 2.5, 'On hand': 1, 'Par level': 6, 'Last counted': '2026-12-14' },
  { Item: 'Lemons', Supplier: 'Greenleaf Produce', Unit: 'each', 'Pack size': 20, 'On hand': 45, 'Par level': 40, 'Last counted': '2026-12-14' },
  { Item: 'Haddock fillets', Supplier: 'Harbour Fish Co', Unit: 'kg', 'Pack size': 1, 'On hand': 2, 'Par level': 8, 'Last counted': '2026-12-14' },
];
const SALES_EXAMPLE = [
  { Date: '2026-12-13', Covers: 112, 'Net sales': 3480, Card: 3010, Cash: 190, Delivery: 280, 'Top items': 'Fish and chips, Lamb shoulder, Sticky toffee pudding', Waste: 38, Notes: 'Christmas party of 18' },
];

// ---- mocks (relative to now) -------------------------------------------------------------------
const soon = inHours(20), later = inHours(22), nextWeek = inHours(24 * 6);
const BOOKINGS_MOCK = [
  { 'Booking ID': 'B-TEST-0001', 'Booked at': `${dayStr(-4)} 11:20`, ...soon, Name: 'Ravi Kumar', Email: 'ravi.kumar@example.com', Phone: '+447700900654', 'Party size': 4, Occasion: '', Notes: '', Status: 'Confirmed', 'Confirmed by': 'SMS', 'Reminder sent': '', row_number: 2 },
  { 'Booking ID': 'B-TEST-0002', 'Booked at': `${dayStr(-6)} 09:05`, ...later, Name: 'Ellie Grant', Email: 'ellie.grant@example.com', Phone: '', 'Party size': 2, Occasion: 'Anniversary', Notes: '', Status: 'Confirmed', 'Confirmed by': 'Email', 'Reminder sent': '', row_number: 3 },
  { 'Booking ID': 'B-TEST-0003', 'Booked at': `${dayStr(-3)} 15:40`, ...soon, Name: 'Tom Hughes', Email: 'tom.hughes@example.com', Phone: '+447700900987', 'Party size': 3, Occasion: '', Notes: '', Status: 'Confirmed', 'Confirmed by': 'SMS', 'Reminder sent': `${dayStr(0)} 08:10`, row_number: 4 },
  { 'Booking ID': 'B-TEST-0004', 'Booked at': `${dayStr(-1)} 20:15`, ...nextWeek, Name: 'Grace Owen', Email: 'grace.owen@example.com', Phone: '+447700900111', 'Party size': 8, Occasion: 'Leaving do', Notes: '', Status: 'Confirmed', 'Confirmed by': 'SMS', 'Reminder sent': '', row_number: 5 },
];
const TODAY_BOOKINGS = [
  { 'Booking ID': 'B-TEST-0101', Date: dayStr(0), Time: '12:30', Name: 'Ravi Kumar', 'Party size': 4, Occasion: '', Notes: '', Status: 'Confirmed' },
  { 'Booking ID': 'B-TEST-0102', Date: dayStr(0), Time: '19:00', Name: 'Maya Collins', 'Party size': 10, Occasion: 'Birthday', Notes: 'One guest is coeliac, bringing a cake', Status: 'Confirmed' },
  { 'Booking ID': 'B-TEST-0103', Date: dayStr(0), Time: '20:30', Name: 'Sam Price', 'Party size': 2, Occasion: '', Notes: 'Nut allergy', Status: 'Confirmed' },
  { 'Booking ID': 'B-TEST-0104', Date: dayStr(0), Time: '18:00', Name: 'Lucy Hart', 'Party size': 3, Occasion: '', Notes: '', Status: 'Cancelled' },
];
const SALES_MOCK = [
  { Date: dayStr(-1), Covers: 96, 'Net sales': 2915.5, Card: 2480, Cash: 155.5, Delivery: 280, 'Top items': 'Fish and chips, Wild mushroom risotto, Sticky toffee pudding', Waste: 42, Notes: 'Short one chef at lunch' },
  { Date: dayStr(-2), Covers: 88, 'Net sales': 2640, Card: 2300, Cash: 120, Delivery: 220, 'Top items': 'Fish and chips, Lamb shoulder', Waste: 30, Notes: '' },
  { Date: dayStr(-8), Covers: 104, 'Net sales': 3120, Card: 2690, Cash: 170, Delivery: 260, 'Top items': 'Lamb shoulder, Fish and chips', Waste: 35, Notes: '' },
];
const REVIEWS_MOCK = [
  { Date: `${dayStr(-1)} 21:14`, Source: 'Google', Reviewer: 'Sarah K.', Stars: 4, Review: 'Lovely brunch, slow coffee', Sentiment: 'mixed', Topics: 'food, service speed', 'Reply draft': 'x', 'Needs owner': 'No', Status: 'Draft' },
  { Date: `${dayStr(0)} 07:02`, Source: 'Tripadvisor', Reviewer: 'Mark D.', Stars: 2, Review: 'Cold chips, waited 40 minutes', Sentiment: 'negative', Topics: 'food quality, wait time', 'Reply draft': 'x', 'Needs owner': 'Yes', Status: 'Draft' },
];
const SUPPLIERS_MOCK = [
  { ...SUPPLIERS_EXAMPLE[0], 'Order days': `${todayShort}, Fri` },
  { ...SUPPLIERS_EXAMPLE[1], 'Order days': todayShort === 'Wed' ? 'Mon' : 'Wed' },
];
const STOCK_MOCK = STOCK_EXAMPLE.map((r, i) => ({ ...r, 'Last counted': i === 1 ? dayStr(-4) : dayStr(0) }));

export default {
  id: 'restaurants',
  sheets: SHEETS,
  examples: { Bookings: BOOKINGS_EXAMPLE, Menu: MENU, Suppliers: SUPPLIERS_EXAMPLE, Stock: STOCK_EXAMPLE, 'Daily sales': SALES_EXAMPLE },
  workflows: [
    {
      slug: '01-booking-confirmation-reminder',
      name: 'Booking confirmation and reminder',
      summary: 'Every booking from your website form gets an instant text or email confirmation and is saved to your Bookings sheet. The day before, guests get a reminder, and you hear about big tables, allergies and special occasions straight away.',
      accounts: ['Google Sheets', 'Twilio (a phone number)', 'Gmail', 'Telegram'],
      trigger: 'Your booking form posts to the workflow’s webhook URL. A reminder sweep also runs every hour.',
      setup: [
        'Point your booking form at the **Booking form** node’s Production URL (most form tools and website builders can send a POST webhook). Fields it reads: name, email, phone, date (YYYY-MM-DD or DD/MM/YYYY), time, party_size, occasion, notes.',
        'Fill **twilioNumber**, **restaurantPhone**, **closedDays** (e.g. `Monday, Tuesday`), **maxOnlineParty** and **largeParty** in Settings. Bookings on a closed day or above the limit are saved as `Needs a call` and the guest is told you’ll ring them.',
        'Create a Telegram bot with @BotFather, send it a message, and put your chat ID in **telegramChatId** (alerts for big tables, allergies and occasions go there).',
        'Reminders go out when the table is within **reminderHours** (default 24) and the booking was made earlier than that. Change a row’s **Status** to `Cancelled` to stop its reminder.',
      ],
      test: 'Click **Test workflow**. The sample booking (Maya, table for 6, a birthday with a coeliac guest) is added to Bookings, confirmed by text and flagged to you on Telegram. The reminder sweep then runs over your Bookings tab: to see a reminder, add a Confirmed row (see `sheet-template/examples/Bookings.csv`) for about 20 hours from now with a **Booked at** a few days ago.',
      build(f) {
        f.webhook('Booking form', 'restaurant-booking');
        f.schedule('Every hour', '10 * * * *');
        f.manual(); f.sample([{ body: { name: 'Maya Collins', email: 'maya.collins@example.com', phone: '07700 900321', date: '2026-12-19', time: '7:30pm', party_size: '6', occasion: 'Birthday', notes: 'One guest is coeliac. Could we have a table by the window?' } }]);
        f.settings([...BASE, ['telegramChatId', 'PASTE_YOUR_TELEGRAM_CHAT_ID'], ['twilioNumber', '+441234567890'], ['restaurantPhone', '+441234567890'], ['countryCode', '+44'],
          ['closedDays', 'Monday'], ['maxOnlineParty', 12, 'number'], ['largeParty', 8, 'number'], ['holdMinutes', 15, 'number'], ['reminderHours', 24, 'number']]);
        f.if('New booking?', [[ex('!!$json.body'), 'boolean:true']]);
        f.code('Clean up the booking', `${NOW_FN}
const b = $json.body || {};
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && String(v).trim()) return String(v).trim(); } return ''; };
const name = pick('name', 'full_name', 'Name');
const email = pick('email', 'Email').toLowerCase();
let phone = pick('phone', 'mobile', 'Phone').replace(/[^+\\d]/g, '');
if (phone.startsWith('00')) phone = '+' + phone.slice(2);
if (phone.startsWith('0')) phone = ${S('countryCode')} + phone.slice(1);
if (phone && !/^\\+\\d{8,15}$/.test(phone)) phone = '';
// Date: YYYY-MM-DD or DD/MM/YYYY. Time: 19:30, 7:30pm, 7pm.
let date = pick('date', 'booking_date', 'Date');
const dmy = date.match(/^(\\d{1,2})[\\/.-](\\d{1,2})[\\/.-](\\d{4})$/);
if (dmy) date = dmy[3] + '-' + dmy[2].padStart(2, '0') + '-' + dmy[1].padStart(2, '0');
if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(date)) date = '';
let time = '';
const t = pick('time', 'booking_time', 'Time').toLowerCase().match(/^(\\d{1,2})(?:[:.](\\d{2}))?\\s*(am|pm)?$/);
if (t) { let h = Number(t[1]); if (t[3] === 'pm' && h < 12) h += 12; if (t[3] === 'am' && h === 12) h = 0; time = String(h).padStart(2, '0') + ':' + (t[2] || '00'); }
const party = parseInt(pick('party_size', 'guests', 'covers', 'people'), 10) || 0;
const occasion = pick('occasion', 'Occasion');
const notes = pick('notes', 'message', 'requests');
const day = date ? new Date(date + 'T12:00:00Z') : null;
const weekday = day ? day.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' }) : '';
const nice = day ? day.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }) : '';
const closed = String(${S('closedDays')}).toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
const problems = [];
if (!date || !time) problems.push('date or time missing');
if (weekday && closed.includes(weekday.toLowerCase())) problems.push('we are closed on ' + weekday + 's');
if (!party) problems.push('party size missing');
if (party > Number(${S('maxOnlineParty')})) problems.push('party of ' + party + ' is above the online limit');
const status = problems.length ? 'Needs a call' : 'Confirmed';
const first = name.split(' ')[0] || 'there';
const biz = ${S('businessName')}, tel = ${S('restaurantPhone')};
const message = status === 'Confirmed'
  ? 'Hi ' + first + ', your table for ' + party + ' at ' + biz + ' is confirmed for ' + nice + ' at ' + time + '. We hold tables for ' + ${S('holdMinutes')} + ' minutes. Need to change it? Reply here or call ' + tel + '.'
  : 'Hi ' + first + ', thanks for your booking request at ' + biz + '. We’ll call you shortly to confirm the details. Questions? Call ' + tel + '.';
const allergy = /allerg|coeliac|celiac|gluten|nut|vegan|dairy|intoleran|shellfish/i.test(notes);
const flags = [];
if (status !== 'Confirmed') flags.push('NEEDS A CALL: ' + problems.join(', '));
if (party >= Number(${S('largeParty')})) flags.push('Large table (' + party + ')');
if (allergy) flags.push('Dietary or allergy note');
if (occasion) flags.push('Occasion: ' + occasion);
const id = 'B-' + (date || stamp().slice(0, 10)).replace(/-/g, '').slice(2) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
return { json: { 'Booking ID': id, 'Booked at': stamp(), Date: date, Time: time, Name: name, Email: email, Phone: phone, 'Party size': party, Occasion: occasion, Notes: notes,
  Status: status, 'Confirmed by': phone ? 'SMS' : email ? 'Email' : 'Not sent', nice, message, flags, alertOwner: flags.length > 0 } };`, { each: true });
        f.code('Row for the sheet', `const b = $json;
return { json: { 'Booking ID': b['Booking ID'], 'Booked at': b['Booked at'], Date: b.Date, Time: b.Time, Name: b.Name, Email: b.Email, Phone: b.Phone,
  'Party size': b['Party size'], Occasion: b.Occasion, Notes: b.Notes, Status: b.Status, 'Confirmed by': b['Confirmed by'], 'Reminder sent': '' } };`, { each: true });
        f.sheetAppend('Save to Bookings', 'Bookings');
        const bk = k => `$('Clean up the booking').item.json${k}`;
        f.if('Has a mobile?', [[ex(bk('.Phone')), 'string:notEmpty']]);
        f.sms('Text the confirmation', { to: ex(bk('.Phone')), message: ex(bk('.message')) });
        f.if('Has an email?', [[ex(bk('.Email')), 'string:notEmpty']]);
        f.gmailSend('Email the confirmation', { to: ex(bk('.Email')), subject: ex(`(${bk('.Status')} === 'Confirmed' ? 'Your table is confirmed: ' : 'We got your booking request: ') + ${bk('.nice')}`), message: ex(bk('.message')) });
        f.if('Tell the owner?', [[ex(bk('.alertOwner')), 'boolean:true']]);
        f.telegram('Alert the owner', `=New booking: {{ ${bk('.Name')} }}, {{ ${bk("['Party size']")} }} people, {{ ${bk('.nice')} }} at {{ ${bk('.Time')} }}
{{ ${bk('.flags')}.join('\\n') }}
Notes: {{ ${bk('.Notes')} || 'none' }}
Phone: {{ ${bk('.Phone')} || 'not given' }} · Status: {{ ${bk('.Status')} }}`);
        f.sheetRead('Read Bookings', 'Bookings', { mock: BOOKINGS_MOCK });
        f.code('Who needs a reminder?', `${NOW_FN}
${ZONED_FN}
const window = Number(${S('reminderHours')}) || 24;
const biz = ${S('businessName')}, tel = ${S('restaurantPhone')};
const out = [];
for (const { json: b } of $input.all()) {
  if (String(b.Status || '').toLowerCase() !== 'confirmed' || String(b['Reminder sent'] || '').trim() || !b['Booking ID']) continue;
  const start = zoned(b.Date, b.Time);
  const hours = (start - Date.now()) / 3600e3;
  if (!(hours >= 2 && hours <= window)) continue;
  // Booked only a few hours ago? The confirmation is enough.
  const [bd, bt] = String(b['Booked at'] || '').split(' ');
  const bookedAt = zoned(bd, bt);
  if (!isNaN(bookedAt) && (start - bookedAt) / 3600e3 < window) continue;
  const first = String(b.Name || '').split(' ')[0] || 'there';
  const today = new Date(start).toLocaleDateString('en-GB', { timeZone: tz }) === new Date().toLocaleDateString('en-GB', { timeZone: tz });
  const message = 'Hi ' + first + ', looking forward to seeing you ' + (today ? 'today' : 'tomorrow') + ' at ' + b.Time + ', table for ' + b['Party size'] + ' at ' + biz + '. Running late or need to change? Reply here or call ' + tel + '.';
  out.push({ json: { 'Booking ID': b['Booking ID'], Name: b.Name, Email: String(b.Email || ''), Phone: String(b.Phone || ''), message, subject: 'See you ' + (today ? 'today' : 'tomorrow') + ' at ' + b.Time } });
}
return out;`);
        f.if('Reminder by text?', [[ex('$json.Phone'), 'string:notEmpty']]);
        f.sms('Text the reminder', { to: ex('$json.Phone'), message: ex('$json.message') });
        f.if('Reminder by email?', [[ex('$json.Email'), 'string:notEmpty']]);
        f.gmailSend('Email the reminder', { to: ex('$json.Email'), subject: ex('$json.subject'), message: ex('$json.message') });
        f.code('Mark as reminded', `${NOW_FN}
return { json: { 'Booking ID': $('Who needs a reminder?').item.json['Booking ID'], 'Reminder sent': stamp() } };`, { each: true });
        f.sheetUpdate('Update the booking', 'Bookings', 'Booking ID');
        f.chain('Booking form', 'Settings'); f.chain('Every hour', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'New booking?', 'Clean up the booking', 'Row for the sheet', 'Save to Bookings', 'Has a mobile?', 'Text the confirmation', 'Tell the owner?', 'Alert the owner', 'Read Bookings', 'Who needs a reminder?', 'Reminder by text?', 'Text the reminder', 'Mark as reminded', 'Update the booking');
        f.link('New booking?', 'Read Bookings', { out: 1 });
        f.link('Has a mobile?', 'Has an email?', { out: 1 });
        f.link('Has an email?', 'Email the confirmation');
        f.link('Has an email?', 'Tell the owner?', { out: 1 });
        f.link('Email the confirmation', 'Tell the owner?');
        f.link('Tell the owner?', 'Read Bookings', { out: 1 });
        f.link('Reminder by text?', 'Reminder by email?', { out: 1 });
        f.link('Reminder by email?', 'Email the reminder');
        f.link('Email the reminder', 'Mark as reminded');
      },
    },
    {
      slug: '02-review-reply-drafts',
      name: 'Review reply drafts',
      summary: 'When a new Google or Tripadvisor review lands in your inbox, the workflow reads it, drafts a warm, specific reply in your voice and sends it to your phone, ready to paste. Low ratings and complaints are flagged to you straight away.',
      accounts: ['Gmail', 'Google Sheets', 'Telegram', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks Gmail every minute for new review notification emails.',
      setup: [
        'Turn on review notification emails in your Google Business Profile (and Tripadvisor, if you use it).',
        'In Gmail, create a filter for those emails (for example, subject contains “review”) that applies the label **reviews**. The **New review email** node watches `label:reviews is:unread`; change its search if you use another label.',
        'Fill **telegramChatId**, **tone** and **signOff** in Settings. Replies are never posted for you: you paste the draft into Google or Tripadvisor yourself.',
      ],
      test: 'Click **Test workflow**. The sample is a 4-star Google review (great shakshuka, slow coffee): it is logged in Reviews and the reply draft arrives on Telegram.',
      build(f) {
        gmailTrigger(f, 'New review email', 'label:reviews is:unread');
        f.manual(); f.sample([{
          id: '18c2f0a1b2c3d4e5', threadId: '18c2f0a1b2c3d4e5', date: '2026-12-13T21:14:00.000Z',
          subject: 'Sarah K. left a review for Your Restaurant',
          from: { text: 'Google Business Profile <reviews@example.com>', value: [{ address: 'reviews@example.com', name: 'Google Business Profile' }] },
          text: 'Sarah K. left a review for Your Restaurant\n\n★★★★☆ 4 stars\n\n"Lovely brunch spot. The shakshuka was the best I’ve had in ages and the staff were so friendly with our toddler. Only downside: we waited about 25 minutes for our coffees."\n\nReply to this review',
        }]);
        f.settings([...BASE, ['telegramChatId', 'PASTE_YOUR_TELEGRAM_CHAT_ID'], ['tone', 'warm, genuine and brief, like a friendly owner'], ['signOff', 'Jamie, owner']]);
        f.code('Read the email', `const e = $json;
const text = String(e.text || e.textPlain || e.snippet || '').replace(/\\s+\\n/g, '\\n').slice(0, 4000);
const from = (e.from && (e.from.text || (e.from.value || [])[0]?.address)) || '';
const stars = (text.match(/★/g) || []).length || Number((text.match(/(\\d)\\s*(?:star|\\/\\s*5)/i) || [])[1]) || '';
const source = /tripadvisor/i.test(from + text) ? 'Tripadvisor' : /google/i.test(from + text) ? 'Google' : /facebook/i.test(from + text) ? 'Facebook' : 'Other';
return { json: { subject: String(e.subject || ''), from, text, starsSeen: stars, sourceSeen: source } };`, { each: true });
        f.ai('Read the review and draft a reply', {
          system: ex(`'You help ' + ${S('businessName')} + ', a restaurant, answer customer reviews. Tone: ' + ${S('tone')} + '. Rules: use only what the review says; never invent dishes, staff names, events or facts; never offer refunds, discounts or free meals; for complaints apologise sincerely without admitting fault or blame and invite them to get in touch at ' + ${S('ownerEmail')} + '; never argue. Keep replies short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=This email may contain a new customer review.
Subject: {{ $json.subject }}
From: {{ $json.from }}
Stars found in the email: {{ $json.starsSeen || 'unknown' }}
Email text:
{{ $json.text }}

Return JSON with these keys:
- is_review: true if this email is a new customer review, otherwise false
- source: "Google", "Tripadvisor", "Facebook" or "Other"
- reviewer: the reviewer's name as shown, or ""
- stars: number 1-5, or null if not shown
- review_text: the review itself, word for word, or ""
- sentiment: "positive", "mixed" or "negative"
- topics: short list of what they mention, e.g. ["food", "service speed"]
- needs_owner: true if 1-2 stars, or it mentions illness, allergies, hygiene, safety, rude staff or a refund; otherwise false
- reply: the public reply, under 70 words. Thank them by first name, mention one specific thing they said, answer any criticism calmly, invite them back. Sign off as {{ $('Settings').first().json.signOff }}.`,
          mock: '{"is_review":true,"source":"Google","reviewer":"Sarah K.","stars":4,"review_text":"Lovely brunch spot. The shakshuka was the best I’ve had in ages and the staff were so friendly with our toddler. Only downside: we waited about 25 minutes for our coffees.","sentiment":"mixed","topics":["food","staff","service speed"],"needs_owner":false,"reply":"Thanks so much, Sarah! We’re thrilled the shakshuka hit the spot and that the team made your little one feel welcome. Sorry about the wait for coffee: that’s not the pace we want, and I’ve shared it with the team. Hope to see you all again soon.\\n\\nJamie, owner"}',
        });
        f.code('Read the AI answer', parseAi('Read the review and draft a reply', 'Read the email', { is_review: false, source: 'Other', reviewer: '', stars: null, review_text: '', sentiment: 'mixed', topics: [], needs_owner: true, reply: '' }), { each: true });
        f.if('Is it a review?', [[ex('$json.is_review === true || $json.is_review === "true"'), 'boolean:true']]);
        f.code('Row for the sheet', `${NOW_FN}
const r = $json;
return { json: { Date: stamp(), Source: r.source || r.sourceSeen, Reviewer: r.reviewer, Stars: r.stars || r.starsSeen || '', Review: r.review_text, Sentiment: r.sentiment,
  Topics: [].concat(r.topics || []).join(', '), 'Reply draft': r.reply, 'Needs owner': r.needs_owner ? 'Yes' : 'No', Status: 'Draft' } };`, { each: true });
        f.sheetAppend('Save to Reviews', 'Reviews');
        const rv = k => `$('Read the AI answer').item.json${k}`;
        f.telegram('Send the reply draft', `={{ ${rv('.needs_owner')} ? '⚠️ Needs your attention: ' : '' }}New {{ ${rv('.source')} }} review from {{ ${rv('.reviewer')} || 'a guest' }} ({{ ${rv('.stars')} ? ${rv('.stars')} + '★' : 'no rating' }})

"{{ ${rv('.review_text')} }}"

Suggested reply (copy and paste):
{{ ${rv('.reply')} || 'No draft this time: please reply yourself.' }}`);
        f.chain('New review email', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Read the email', 'Read the review and draft a reply', 'Read the AI answer', 'Is it a review?', 'Row for the sheet', 'Save to Reviews', 'Send the reply draft');
      },
    },
    {
      slug: '03-catering-event-enquiry',
      name: 'Catering and event enquiry reply',
      summary: 'Catering and private-event enquiries get a friendly reply with an estimate worked out from your own packages and prices, saved as a draft for you to check. Dates you can’t do, short notice and over-capacity requests are flagged.',
      accounts: ['Google Sheets', 'Gmail', 'Telegram', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your events or catering form posts to the workflow’s webhook URL.',
      setup: [
        'Point your events form at the **Event enquiry form** node’s Production URL. Fields it reads: name, email, phone, event_type, event_date, guests, budget, dietary, message.',
        'In Settings, write your **packages** as `Name: price per head (min guests)` separated by `|`, for example `Canapés: 18 (min 20) | Buffet: 28 (min 25)`. Also set **serviceChargePct**, **depositPct**, **minNoticeDays**, **maxGuests** and **blackoutDates**.',
        'Leave **autoSend** off: replies wait in Gmail drafts so you can check the estimate before it goes.',
      ],
      test: 'Click **Test workflow**. The sample (a 40-guest birthday with a £1,500 budget) gets estimates for the packages that fit, a reply draft in Gmail, a row in Enquiries and a Telegram alert.',
      build(f) {
        f.webhook('Event enquiry form', 'restaurant-event-enquiry');
        f.manual(); f.sample([{ body: { name: 'Priya Desai', email: 'priya.desai@example.com', phone: '+44 7700 900432', event_type: '40th birthday party', event_date: '2027-03-13', guests: '40', budget: '£1,500', dietary: '3 vegetarian, 1 nut allergy', message: 'Hi! Looking to hire your back room for my husband’s 40th, early evening. Ideally finger food and drinks. Do you do a cake?' } }]);
        f.settings([...BASE, ['telegramChatId', 'PASTE_YOUR_TELEGRAM_CHAT_ID'], ['autoSend', false], ['currency', '£'],
          ['packages', 'Canapés: 18 (min 20) | Buffet: 28 (min 25) | Sit-down three courses: 45 (min 15)'],
          ['serviceChargePct', 12.5, 'number'], ['depositPct', 25, 'number'], ['minNoticeDays', 10, 'number'], ['maxGuests', 80, 'number'], ['blackoutDates', '2026-12-24, 2026-12-25, 2026-12-31']]);
        f.code('Work out the estimate', `${NOW_FN}
const b = $json.body || $json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && String(v).trim()) return String(v).trim(); } return ''; };
const cur = ${S('currency')};
const money = n => cur + Math.round(n).toLocaleString('en-GB');
const num = v => Number(String(v || '').replace(/[^\\d.]/g, '')) || 0;
const guests = parseInt(pick('guests', 'guest_count', 'people'), 10) || 0;
const budget = num(pick('budget'));
const eventType = pick('event_type', 'type', 'occasion');
const message = pick('message', 'details', 'notes');
let date = pick('event_date', 'date');
const dmy = date.match(/^(\\d{1,2})[\\/.-](\\d{1,2})[\\/.-](\\d{4})$/);
if (dmy) date = dmy[3] + '-' + dmy[2].padStart(2, '0') + '-' + dmy[1].padStart(2, '0');
// Packages from Settings: "Name: price (min N) | ..."
const packages = String(${S('packages')}).split('|').map(s => s.trim()).filter(Boolean).map(s => {
  const m = s.match(/^(.+?):\\s*([\\d.]+)(?:.*?min\\w*\\s*(\\d+))?/i);
  return m ? { name: m[1].trim(), perHead: Number(m[2]), min: Number(m[3] || 0) } : null;
}).filter(Boolean);
const service = (Number(${S('serviceChargePct')}) || 0) / 100, deposit = (Number(${S('depositPct')}) || 0) / 100;
const options = packages.map(p => {
  const charged = Math.max(guests, p.min);
  const food = charged * p.perHead, total = food * (1 + service);
  return { package: p.name, perHead: p.perHead, guestsCharged: charged, total: Math.round(total), deposit: Math.round(total * deposit), fitsBudget: !budget || total <= budget * 1.05 };
});
// Suggest what they asked for, else what fits the budget.
const want = (eventType + ' ' + message).toLowerCase();
const asked = options.find(o => want.includes(o.package.toLowerCase().split(' ')[0])) || options.find(o => /finger|canap|drinks|standing/.test(want) && /canap/i.test(o.package)) || options.find(o => /buffet/.test(want) && /buffet/i.test(o.package)) || options.find(o => /dinner|sit|course|wedding/.test(want) && /sit|course/i.test(o.package));
const fitting = options.filter(o => o.fitsBudget);
const shortlist = [asked, ...fitting].filter(Boolean).filter((o, i, a) => a.indexOf(o) === i).slice(0, 2);
const flags = [];
const daysAway = date ? (Date.parse(date + 'T12:00:00Z') - Date.now()) / 864e5 : NaN;
if (!date) flags.push('No event date given');
else if (daysAway < Number(${S('minNoticeDays')})) flags.push('Short notice (' + Math.max(0, Math.round(daysAway)) + ' days)');
if (String(${S('blackoutDates')}).split(',').map(s => s.trim()).includes(date)) flags.push('Date is blocked out');
if (guests > Number(${S('maxGuests')})) flags.push('Over capacity (' + guests + ' guests)');
if (!guests) flags.push('Guest numbers missing');
if (budget && !fitting.length) flags.push('Budget below our packages');
const summary = shortlist.map(o => o.package + ': ' + money(o.perHead) + ' per head x ' + o.guestsCharged + ' = ' + money(o.total) + ' incl. service (deposit ' + money(o.deposit) + ')').join('; ');
return { json: { Date: stamp(), Name: pick('name', 'full_name'), Email: pick('email').toLowerCase(), Phone: pick('phone').replace(/[^+\\d]/g, ''),
  'Event type': eventType, 'Event date': date, Guests: guests, budget: budget ? money(budget) : '', dietary: pick('dietary', 'dietary_requirements', 'allergies'), Message: message,
  options: shortlist, estimateText: summary || 'No package estimate (details missing)', flags, flagText: flags.join('; ') } };`, { each: true });
        f.ai('Draft the reply', {
          system: ex(`'You reply to catering and private-event enquiries for ' + ${S('businessName')} + '. Use ONLY the estimate lines given; never invent prices, menus, rooms, availability or extras (like cakes or decorations) that are not stated. Call figures an estimate to be confirmed. If there are flags, handle them kindly (e.g. ask to talk about another date) without promising anything. Keep it short and friendly. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Enquiry
Name: {{ $json.Name }}
Event: {{ $json['Event type'] }} on {{ $json['Event date'] || 'date not given' }}, {{ $json.Guests }} guests
Budget: {{ $json.budget || 'not given' }}
Dietary needs: {{ $json.dietary || 'none given' }}
Their message: {{ $json.Message }}

Estimate lines (the only prices you may use): {{ $json.estimateText }}
Flags: {{ $json.flagText || 'none' }}

Return JSON with these keys:
- subject: short and specific
- body: under 170 words. Thank them by first name, show the estimate lines as a short list, say the price includes service and the deposit secures the date, note their dietary needs will be catered for once confirmed with the kitchen, answer their questions only if the facts above answer them (otherwise say you'll confirm), and suggest a quick call. Sign off as {{ $('Settings').first().json.ownerName }}, {{ $('Settings').first().json.businessName }}.
- package: the package you lead with, or ""`,
          mock: '{"subject":"Your 40th birthday party on 13 March","body":"Hi Priya,\\n\\nThank you for thinking of us for your husband’s 40th. Here’s an estimate for 40 guests:\\n\\n- Canapés: £18 per head x 40 = £810 incl. service (deposit £203)\\n- Buffet: £28 per head x 40 = £1,260 incl. service (deposit £315)\\n\\nBoth include service, and the deposit secures the date. We’ll make sure the vegetarian guests and the nut allergy are looked after once we confirm the menu with the kitchen. I’ll check on the cake and come back to you.\\n\\nWould a quick call this week suit you to go through the details?\\n\\nBest,\\nJamie, Your Restaurant","package":"Canapés"}',
        });
        f.code('Read the AI answer', parseAi('Draft the reply', 'Work out the estimate', { subject: 'Your event enquiry', body: '', package: '' }), { each: true });
        f.code('Row for the sheet', `const e = $json;
return { json: { Date: e.Date, Name: e.Name, Email: e.Email, Phone: e.Phone, 'Event type': e['Event type'], 'Event date': e['Event date'], Guests: e.Guests,
  Package: e.package, Estimate: e.estimateText, Flags: e.flagText, Status: e.body && e.Email ? 'Reply drafted' : 'New', Message: e.Message } };`, { each: true });
        f.sheetAppend('Save to Enquiries', 'Enquiries');
        const en = k => `$('Read the AI answer').item.json${k}`;
        f.if('Has an email and a reply?', [[ex(en('.Email')), 'string:notEmpty'], [ex(en('.body')), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(`${S('autoSend')} && !${en('.flags')}.length`), 'boolean:true']]);
        const mail = { to: ex(en('.Email')), subject: ex(en('.subject')), message: ex(en('.body')) };
        f.gmailSend('Send the reply', mail);
        f.gmailDraft('Save reply as draft', mail);
        f.telegram('Alert the owner', `=New event enquiry: {{ ${en('.Name')} }}
{{ ${en("['Event type']")} }} · {{ ${en("['Event date']")} || 'no date' }} · {{ ${en('.Guests')} }} guests · budget {{ ${en('.budget')} || 'not given' }}
Estimate: {{ ${en('.estimateText')} }}
{{ ${en('.flagText')} ? '⚠️ ' + ${en('.flagText')} : 'No flags' }}
Reply: {{ ${S('autoSend')} && !${en('.flags')}.length ? 'sent' : 'waiting in your Gmail drafts' }}`);
        f.chain('Event enquiry form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Work out the estimate', 'Draft the reply', 'Read the AI answer', 'Row for the sheet', 'Save to Enquiries', 'Has an email and a reply?', 'Send automatically?', 'Send the reply', 'Alert the owner');
        f.link('Send automatically?', 'Save reply as draft', { out: 1 });
        f.link('Save reply as draft', 'Alert the owner');
        f.link('Has an email and a reply?', 'Alert the owner', { out: 1 });
      },
    },
    {
      slug: '04-daily-digest',
      name: 'Daily sales and bookings digest',
      summary: 'Every morning you get one message with yesterday’s sales and covers against the same day last week, today’s bookings with big tables and allergy notes, and any new reviews. A short summary picks out what to watch.',
      accounts: ['Google Sheets', 'Telegram', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every day at 08:00.',
      setup: [
        'Add one row per day to the **Daily sales** tab (covers, net sales, card, cash, delivery, top items, waste). Copy it from your till’s end-of-day report, or have your POS export to the sheet.',
        'Bookings come from the Bookings tab (filled by **Booking confirmation and reminder**) and reviews from the Reviews tab (filled by **Review reply drafts**). Empty tabs are fine.',
        'Fill **telegramChatId** and **currency** in Settings. The digest also goes to **ownerEmail**.',
      ],
      test: 'Paste the example row from `sheet-template/examples/Daily sales.csv` into Daily sales and change its date to yesterday (add one for the same day last week to see the comparison), then click **Test workflow**. The digest with yesterday’s figures, today’s bookings and new reviews arrives on Telegram and by email.',
      build(f) {
        f.schedule('Every morning', '0 8 * * *'); f.manual();
        f.settings([...BASE, ['telegramChatId', 'PASTE_YOUR_TELEGRAM_CHAT_ID'], ['currency', '£']]);
        f.sheetRead('Read Daily sales', 'Daily sales', { mock: SALES_MOCK });
        f.sheetRead('Read Bookings', 'Bookings', { mock: TODAY_BOOKINGS });
        f.sheetRead('Read Reviews', 'Reviews', { mock: REVIEWS_MOCK });
        f.code('Work out the numbers', `${NOW_FN}
const day = n => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(Date.now() + n * 864e5)).map(x => [x.type, x.value])); return p.year + '-' + p.month + '-' + p.day; };
const today = day(0), yesterday = day(-1), lastWeek = day(-8);
const cur = ${S('currency')};
const num = v => Number(String(v ?? '').replace(/[^\\d.-]/g, '')) || 0;
const money = n => cur + num(n).toLocaleString('en-GB', { maximumFractionDigits: 0 });
const ymd = v => String(v || '').slice(0, 10);
const sales = $('Read Daily sales').all().map(i => i.json);
const y = sales.find(r => ymd(r.Date) === yesterday), w = sales.find(r => ymd(r.Date) === lastWeek);
const change = (a, b) => (b ? (num(a) - num(b)) / num(b) * 100 : null);
const pct = v => v === null ? 'no figure from last week' : (v >= 0 ? '+' : '') + v.toFixed(0) + '% vs last week';
const lines = [];
if (y) {
  lines.push('YESTERDAY: ' + money(y['Net sales']) + ' net (' + pct(change(y['Net sales'], w && w['Net sales'])) + '), ' + num(y.Covers) + ' covers (' + pct(change(y.Covers, w && w.Covers)) + ')');
  if (num(y.Covers)) lines.push('Average spend per cover: ' + cur + (num(y['Net sales']) / num(y.Covers)).toFixed(2));
  lines.push('Card ' + money(y.Card) + ' · Cash ' + money(y.Cash) + ' · Delivery ' + money(y.Delivery) + (num(y.Waste) ? ' · Waste ' + money(y.Waste) : ''));
  if (y['Top items']) lines.push('Top sellers: ' + y['Top items']);
  if (y.Notes) lines.push('Notes: ' + y.Notes);
} else lines.push('YESTERDAY: no sales row for ' + yesterday + ' in the Daily sales tab.');
const bookings = $('Read Bookings').all().map(i => i.json).filter(b => ymd(b.Date) === today && String(b.Status || '').toLowerCase() !== 'cancelled' && b['Booking ID']);
bookings.sort((a, b) => String(a.Time).localeCompare(String(b.Time)));
const covers = bookings.reduce((n, b) => n + num(b['Party size']), 0);
lines.push('', 'TODAY: ' + bookings.length + ' booking' + (bookings.length === 1 ? '' : 's') + ', ' + covers + ' covers booked');
for (const b of bookings) {
  const extra = [b.Occasion, b.Notes].filter(Boolean).join('; ');
  if (num(b['Party size']) >= 8 || extra) lines.push('- ' + b.Time + ' ' + b.Name + ' (' + b['Party size'] + ')' + (extra ? ': ' + extra : ''));
}
const reviews = $('Read Reviews').all().map(i => i.json).filter(r => daysSince(r.Date) <= 1.2 && r.Reviewer !== undefined);
if (reviews.length) {
  const stars = reviews.map(r => num(r.Stars)).filter(Boolean);
  lines.push('', 'REVIEWS (last 24h): ' + reviews.length + (stars.length ? ', average ' + (stars.reduce((a, b) => a + b, 0) / stars.length).toFixed(1) + '★' : ''));
  for (const r of reviews.filter(r => String(r['Needs owner']).toLowerCase() === 'yes')) lines.push('- Needs a reply from you: ' + r.Reviewer + ' on ' + r.Source + ' (' + r.Stars + '★): ' + r.Review);
}
return [{ json: { today, yesterday, digest: lines.join('\\n') } }];`);
        f.ai('Write the summary', {
          system: ex(`'You write a two-line morning briefing for the owner of ' + ${S('businessName')} + ', a restaurant. Use ONLY the numbers and facts in the report; never invent figures, causes or trends. Be plain and practical. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Morning report for {{ $json.today }}:
{{ $json.digest }}

Return JSON with these keys:
- headline: one sentence summing up yesterday and today
- watch: up to 3 short, practical points to act on today (allergies, big tables, a review to answer, a drop worth checking). Empty list if nothing stands out.`,
          mock: '{"headline":"Yesterday was a little quieter than last week, and tonight is busy with a birthday table of 10.","watch":["Brief the kitchen on the coeliac guest at 19:00 and the nut allergy at 20:30","Reply to Mark D.’s 2-star Tripadvisor review about cold chips","Waste was higher than usual at £42: worth a look at prep levels"]}',
        });
        f.code('Read the AI answer', parseAi('Write the summary', 'Work out the numbers', { headline: '', watch: [] }), { each: true });
        f.code('Build the message', `const d = $json;
const watch = [].concat(d.watch || []).filter(Boolean);
const text = (d.headline ? d.headline + '\\n\\n' : '') + d.digest + (watch.length ? '\\n\\nTO WATCH TODAY\\n' + watch.map(w => '- ' + w).join('\\n') : '');
return { json: { text, subject: 'Morning digest ' + d.today + ': ' + ${S('businessName')} } };`, { each: true });
        f.telegram('Send to Telegram', ex('$json.text'));
        f.gmailSend('Email the digest', { to: ex(S('ownerEmail')), subject: ex(`$('Build the message').item.json.subject`), message: ex(`$('Build the message').item.json.text`) });
        f.chain('Every morning', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Daily sales', 'Read Bookings', 'Read Reviews', 'Work out the numbers', 'Write the summary', 'Read the AI answer', 'Build the message', 'Send to Telegram', 'Email the digest');
      },
    },
    {
      slug: '05-weekly-menu-social-posts',
      name: 'Weekly menu social posts',
      summary: 'Every Monday the workflow picks this week’s featured dishes from your Menu sheet and writes ready-to-post captions for the days you choose, with hashtags and a photo idea for each. They land in your Social posts tab and your inbox.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every Monday at 09:00.',
      setup: [
        'Keep your dishes in the **Menu** tab. Put `Yes` in **Feature this week** for the dishes to promote, and `No` in **Available** for anything off the menu. With nothing featured, it picks a few available dishes for you, changing each week.',
        'Set **postDays** (e.g. `Tuesday, Thursday, Saturday`), **tone** and **location** in Settings.',
        'Posts are saved as drafts in the **Social posts** tab. Copy them into Instagram or Facebook, or connect a scheduler that reads the sheet.',
      ],
      test: 'Paste the example rows from `sheet-template/examples/Menu.csv` into Menu and click **Test workflow**. The three featured dishes become three draft posts in Social posts, and the week’s plan is emailed to you.',
      build(f) {
        f.schedule('Every Monday', '0 9 * * 1'); f.manual();
        f.settings([...BASE, ['postDays', 'Tuesday, Thursday, Saturday'], ['tone', 'warm, mouth-watering and short, no clichés'], ['location', 'your neighbourhood']]);
        f.sheetRead('Read Menu', 'Menu', { mock: MENU });
        f.code('Pick this week’s dishes', `${NOW_FN}
const days = String(${S('postDays')}).split(',').map(s => s.trim()).filter(Boolean);
const menu = $input.all().map(i => i.json).filter(d => d.Dish && String(d.Available || 'yes').toLowerCase() !== 'no');
let picks = menu.filter(d => String(d['Feature this week'] || '').toLowerCase() === 'yes');
if (!picks.length && menu.length) {
  // Nothing featured: rotate through the menu by week number.
  const week = Math.floor(Date.now() / (7 * 864e5));
  picks = Array.from({ length: Math.min(days.length, menu.length) }, (_, i) => menu[(week * days.length + i) % menu.length]);
}
if (!picks.length || !days.length) return [];
const plan = days.map((day, i) => ({ day, dish: picks[i % picks.length] }));
return [{ json: { weekOf: stamp().slice(0, 10), plan, planText: plan.map(p => p.day + ': ' + p.dish.Dish + ' (' + (p.dish.Description || '') + (p.dish.Dietary ? '; ' + p.dish.Dietary : '') + (p.dish.Price ? '; price ' + p.dish.Price : '') + ')').join('\\n') } }];`);
        f.ai('Write the posts', {
          system: ex(`'You write social media posts for ' + ${S('businessName')} + ', a restaurant in ' + ${S('location')} + '. Tone: ' + ${S('tone')} + '. Use only the dish details given; never invent ingredients, prices, offers or opening times. Mention dietary labels only as given. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Plan for the week of {{ $json.weekOf }} (day: dish and details):
{{ $json.planText }}

Return JSON with one key:
- posts: a list with one object per line of the plan, in the same order, each with:
  - day: the day as given
  - dish: the dish name as given
  - caption: 2-4 short lines for Instagram or Facebook, one emoji at most, ending with a gentle call to book or visit
  - hashtags: 5 relevant hashtags in one string
  - photo_idea: one sentence on what to photograph`,
          mock: '{"posts":[{"day":"Tuesday","dish":"Slow-roast lamb shoulder","caption":"Low and slow, the way lamb should be.\\nRosemary, garlic, crushed new potatoes and a sharp salsa verde.\\nBook your table this week 🍽️","hashtags":"#SundayRoastAnyDay #LambShoulder #LocalEats #GlutenFree #FoodieFinds","photo_idea":"Overhead shot of the lamb being pulled apart with a fork, salsa verde in a small bowl beside it."},{"day":"Thursday","dish":"Wild mushroom risotto","caption":"Three kinds of mushroom, aged parmesan and a drizzle of truffle oil.\\nCreamy, earthy, and vegetarian.\\nCome and try it this week.","hashtags":"#MushroomRisotto #VegetarianEats #ComfortFood #LocalRestaurant #EatLocal","photo_idea":"Close-up of the risotto in a shallow bowl, parmesan being grated over the top in natural window light."},{"day":"Saturday","dish":"Sticky toffee pudding","caption":"Dates, warm toffee sauce and a spoonful of clotted cream.\\nSave room for this one.\\nSee you this weekend ✨","hashtags":"#StickyToffeePudding #PuddingClub #DessertTime #WeekendTreat #LocalEats","photo_idea":"Slow pour of toffee sauce over the pudding, cream melting at the side."}]}',
        });
        f.code('Read the AI answer', parseAi('Write the posts', 'Pick this week’s dishes', { posts: [] }), { each: true });
        f.code('Rows for the sheet', `const d = $input.first().json;
const posts = [].concat(d.posts || []).filter(p => p && p.caption);
return posts.map(p => ({ json: { 'Week of': d.weekOf, Day: p.day, Dish: p.dish, Caption: p.caption, Hashtags: p.hashtags, 'Photo idea': p.photo_idea, Status: 'Draft' } }));`);
        f.sheetAppend('Save to Social posts', 'Social posts');
        f.code('Email for the owner', `const rows = $('Rows for the sheet').all().map(i => i.json);
const body = rows.map(r => r.Day.toUpperCase() + ': ' + r.Dish + '\\n' + r.Caption + '\\n' + r.Hashtags + '\\nPhoto: ' + r['Photo idea']).join('\\n\\n');
return [{ json: { subject: 'Your social posts for the week of ' + (rows[0] || {})['Week of'], body: 'Here are this week’s posts (also in the Social posts tab):\\n\\n' + body } }];`);
        f.gmailSend('Email the plan', { to: ex(S('ownerEmail')), subject: ex('$json.subject'), message: ex('$json.body') });
        f.chain('Every Monday', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Menu', 'Pick this week’s dishes', 'Write the posts', 'Read the AI answer', 'Rows for the sheet', 'Save to Social posts', 'Email for the owner', 'Email the plan');
      },
    },
    {
      slug: '06-supplier-order-reminder',
      name: 'Supplier order reminder',
      summary: 'On each supplier’s order day you get a reminder before their cut-off, with a suggested order worked out from your stock count and par levels, and a ready-to-send order email in your drafts.',
      accounts: ['Google Sheets', 'Gmail', 'Telegram'],
      trigger: 'Runs every day at 10:30.',
      setup: [
        'List suppliers in the **Suppliers** tab: **Order days** as short day names (`Mon, Thu`), **Cut-off** time, email and minimum order. Set **Active** to `No` to pause one.',
        'Keep the **Stock** tab counted: **On hand**, **Par level** (what you want on the shelf after delivery), **Pack size** and **Last counted**. Order quantity = par level minus on hand, rounded up to full packs.',
        'Fill **telegramChatId** in Settings. Leave **autoSend** off so orders wait in Gmail drafts for you to check; counts older than **staleCountDays** are flagged.',
      ],
      test: 'Paste the example rows from `sheet-template/examples/` into Suppliers and Stock, set Greenleaf Produce’s **Order days** to include today (e.g. `Mon, Thu`), then click **Test workflow**. You get a Telegram reminder to order tomatoes and mushrooms, and the order email is waiting in Gmail drafts.',
      build(f) {
        f.schedule('Every morning', '30 10 * * *'); f.manual();
        f.settings([...BASE, ['telegramChatId', 'PASTE_YOUR_TELEGRAM_CHAT_ID'], ['autoSend', false], ['staleCountDays', 2, 'number'], ['deliveryAddress', 'Your restaurant address']]);
        f.sheetRead('Read Suppliers', 'Suppliers', { mock: SUPPLIERS_MOCK });
        f.sheetRead('Read Stock', 'Stock', { mock: STOCK_MOCK });
        f.code('Build today’s orders', `${NOW_FN}
const todayName = new Date().toLocaleDateString('en-GB', { weekday: 'short', timeZone: tz }).slice(0, 3).toLowerCase();
const num = v => Number(String(v ?? '').replace(/[^\\d.-]/g, '')) || 0;
const stale = Number(${S('staleCountDays')}) || 2;
const stock = $('Read Stock').all().map(i => i.json).filter(s => s.Item);
const out = [];
for (const { json: s } of $('Read Suppliers').all()) {
  if (!s.Supplier || String(s.Active || 'yes').toLowerCase() === 'no') continue;
  const days = String(s['Order days'] || '').toLowerCase().split(/[ ,]+/).map(d => d.slice(0, 3)).filter(Boolean);
  if (!days.includes(todayName)) continue;
  const items = stock.filter(i => String(i.Supplier).trim().toLowerCase() === String(s.Supplier).trim().toLowerCase());
  const lines = [], old = [];
  for (const i of items) {
    const need = num(i['Par level']) - num(i['On hand']);
    const counted = String(i['Last counted'] || '').trim();
    if (daysSince(/^\\d{4}-\\d{2}-\\d{2}$/.test(counted) ? counted + ' 12:00' : counted) > stale) old.push(i.Item);
    if (need <= 0) continue;
    const pack = num(i['Pack size']) || 1;
    const qty = Math.ceil(need / pack) * pack;
    lines.push({ item: i.Item, qty: +qty.toFixed(2), unit: i.Unit || '' });
  }
  const list = lines.map(l => '- ' + l.item + ': ' + l.qty + ' ' + l.unit).join('\\n');
  const email = 'Hi ' + (s.Contact || s.Supplier) + ',\\n\\nPlease could we order the following for our next delivery:\\n\\n' + list + '\\n\\nDeliver to: ' + ${S('deliveryAddress')} + '\\n\\nPlease confirm when you can. Thank you!\\n\\n' + ${S('ownerName')} + ', ' + ${S('businessName')};
  out.push({ json: { supplier: s.Supplier, email: String(s.Email || ''), cutOff: s['Cut-off'] || '', minOrder: s['Min order'] || '', lines, list, old, orderEmail: email, hasOrder: lines.length > 0 } });
}
return out;`);
        f.telegram('Remind the owner', `=🛒 Order day: {{ $json.supplier }}{{ $json.cutOff ? ' (cut-off ' + $json.cutOff + ')' : '' }}
{{ $json.hasOrder ? 'Suggested order:\\n' + $json.list : 'Nothing below par level today.' }}{{ $json.minOrder ? '\\nMinimum order: ' + $json.minOrder : '' }}{{ $json.old.length ? '\\n⚠️ Old stock count for: ' + $json.old.join(', ') + '. Recount before you order.' : '' }}{{ $json.hasOrder && $json.email ? '\\nThe order email is ' + ($('Settings').first().json.autoSend ? 'sent.' : 'in your Gmail drafts.') : '' }}`);
        f.if('Anything to order?', [[ex(`$('Build today’s orders').item.json.hasOrder`), 'boolean:true'], [ex(`$('Build today’s orders').item.json.email`), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const order = { to: ex(`$('Build today’s orders').item.json.email`), subject: ex(`'Order from ' + ${S('businessName')} + ': ' + $now.setZone(${S('timezone')}).toFormat('cccc d LLLL')`), message: ex(`$('Build today’s orders').item.json.orderEmail`) };
        f.gmailSend('Send the order', order);
        f.gmailDraft('Save order as draft', order);
        f.chain('Every morning', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Suppliers', 'Read Stock', 'Build today’s orders', 'Remind the owner', 'Anything to order?', 'Send automatically?', 'Send the order');
        f.link('Send automatically?', 'Save order as draft', { out: 1 });
      },
    },
  ],
};
