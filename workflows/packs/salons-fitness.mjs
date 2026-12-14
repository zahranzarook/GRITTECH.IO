// Salons, Spas & Fitness Studios pack: 7 workflows. The diary is Google Calendar; clients live in one Google Sheet
// (tabs: Clients, Follow-ups). Appointments put the client on the first line of the event description.
import { S, ex, parseAi, NOW_FN } from '../lib/n8n.mjs';
import { DATES_FN, PEOPLE_FN, PAGE_FN, linkHook, HTML, day } from './home-services.mjs';

const R = String.raw;

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['businessName', 'Your Studio'],
  ['businessType', 'hair and beauty salon'],
  ['ownerName', 'Jess Taylor'],
  ['ownerEmail', 'you@example.com'],
  ['businessPhone', '+447700900000'],
  ['bookingLink', 'https://example.com/book'],
  ['timezone', 'Europe/London'],
  ['dateOrder', 'DMY'],
  ['defaultCountryCode', '+44'],
];
const TWILIO = ['twilioNumber', '+447700900000'];
const CAL = ['calendarId', 'primary'];
const DIARY_STEP = 'Book appointments in Google Calendar (or let your booking tool sync to it) with the service in the title and the client on the first line of the description, for example: `Client: Maya Collins, +447700900222, maya@example.com`.';

export const SHEETS = {
  Clients: ['Client ID', 'Name', 'Phone', 'Email', 'Birthday', 'Joined', 'Goal', 'Last visit', 'Last service', 'Rebook weeks', 'Next booking', 'Marketing OK', 'Welcome step', 'Last welcome', 'Last nudge', 'Last birthday offer', 'Win-back sent', 'Notes'],
  'Follow-ups': ['Date', 'Event ID', 'Client', 'Phone', 'Email', 'Type', 'Rating'],
};

/** Reads the client from a calendar event, and whether staff marked it NO-SHOW / LATE CANCEL. Needs PEOPLE_FN. */
const EVENT_FN = R`const clientOf = e => {
  const text = String(e.description || '').replace(/<[^>]+>/g, '\n');
  const line = (text.match(/client:\s*([^\n]+)/i) || [])[1] || '';
  return { name: line.split(',')[0].trim(), phone: phone((line.match(/\+?\d[\d ()-]{7,17}\d/) || [''])[0]), email: email((line.match(/[^\s,;<>]+@[^\s,;<>]+/) || [''])[0]) };
};
const marked = e => { const t = String(e.summary || '').toLowerCase(); return /no.?show/.test(t) ? 'No-show' : /late.?cancel/.test(t) ? 'Late cancel' : /cancel/.test(t) ? 'Cancelled' : ''; };
const service = e => String(e.summary || '').replace(/no.?show|late.?cancell?(ed)?|cancell?ed/ig, '').replace(/^[\s:–-]+|[\s:–-]+$/g, '').split(/\s[–-]\s/)[0].trim() || 'appointment';`;

// Sample data (dates relative to today, so the test run always has something to do).
const hrs = h => new Date(Date.now() + h * 3600e3);
const roundHr = h => new Date(Math.ceil((Date.now() + h * 3600e3) / 36e5) * 36e5).toISOString();
const ev = (id, summary, client, start) => ({ id, status: 'confirmed', summary, description: client ? `Client: ${client}` : '', start: { dateTime: start } });
const mmdd = n => day(n).slice(5);
const CLIENT = { Birthday: '', Joined: '', Goal: '', 'Last visit': '', 'Last service': '', 'Rebook weeks': '', 'Next booking': '', 'Marketing OK': 'Yes', 'Welcome step': '', 'Last welcome': '', 'Last nudge': '', 'Last birthday offer': '', 'Win-back sent': '', Notes: '' };
const CLIENTS = [
  { ...CLIENT, 'Client ID': 'C-1001', Name: 'Maya Collins', Phone: '+447700900222', Email: 'maya.collins@example.com', Birthday: `1992-${mmdd(5)}`, Joined: day(-400), 'Last visit': day(-44), 'Last service': 'Cut & colour', Notes: 'Usually books Saturday mornings with Jess' },
  { ...CLIENT, 'Client ID': 'C-1002', Name: 'Ben Hughes', Phone: '', Email: 'ben.hughes@example.com', Joined: day(-500), 'Last visit': day(-95), 'Last service': 'Sports massage', 'Last nudge': day(-60), Notes: 'Marathon runner, likes evening slots' },
  { ...CLIENT, 'Client ID': 'C-1003', Name: 'Ella Brooks', Phone: '+447700900888', Email: 'ella.brooks@example.com', Joined: day(-2), Goal: 'Get stronger and sleep better', 'Last visit': day(-1), 'Last service': 'Intro class', 'Welcome step': 1, 'Last welcome': day(-2) },
  { ...CLIENT, 'Client ID': 'C-1004', Name: 'Sam Owens', Phone: '+447700900444', Email: 'sam.owens@example.com', Joined: day(-300), 'Last visit': day(-80), 'Last service': 'Haircut', 'Marketing OK': 'No' },
  { ...CLIENT, 'Client ID': 'C-1005', Name: 'Leah Dunn', Phone: '', Email: 'leah.dunn@example.com', Birthday: `14/${day(40).slice(5, 7)}`, Joined: day(-200), 'Last visit': day(-10), 'Last service': 'Gel nails', 'Next booking': day(11) },
];
const FOLLOW_UPS = [
  { Date: `${day(-60)} 19:00`, 'Event ID': 'evt_old1', Client: 'Ella Brooks', Phone: '+447700900888', Email: '', Type: 'No-show', Rating: '' },
  { Date: `${day(-30)} 10:20`, 'Event ID': 'evt_old2', Client: 'Leah Dunn', Phone: '', Email: 'leah.dunn@example.com', Type: 'Review request', Rating: '' },
  { Date: `${day(-1)} 15:20`, 'Event ID': 'evt_r1', Client: 'Priya Shah', Phone: '+447700900456', Email: 'priya.shah@example.com', Type: 'Review request', Rating: '' },
  { Date: `${day(-1)} 18:20`, 'Event ID': 'evt_r2', Client: 'Tom Reid', Phone: '', Email: 'tom.reid@example.com', Type: 'Review request', Rating: '' },
];

export default {
  id: 'salons-fitness',
  sheets: SHEETS,
  examples: { Clients: CLIENTS, 'Follow-ups': FOLLOW_UPS },
  workflows: [
    {
      slug: '01-appointment-reminders',
      name: 'Appointment reminders',
      summary: 'Clients get a friendly reminder the day before (and a short one a couple of hours before), by text or email, with your cancellation policy, so fewer slots go empty.',
      accounts: ['Google Calendar', 'Twilio', 'Gmail'],
      trigger: 'Runs every hour.',
      setup: [
        DIARY_STEP,
        'Set **calendarId** (`primary` for your main calendar) and **twilioNumber** in Settings. Edit **dayBeforeText** and **sameDayText** (set **sameDayReminder** to false to send only the day-before one).',
        'Events with NO-SHOW, LATE CANCEL or CANCELLED in the title are skipped, and nobody gets the same reminder twice.',
      ],
      test: 'Click **Test workflow**. In the sample diary, Maya (tomorrow, has a mobile) gets a text and Ben (in a couple of hours, email only) gets an email. To try it with your calendar, create a test event about 23½ hours from now.',
      build(f) {
        f.schedule('Every hour', '5 * * * *'); f.manual();
        f.settings([...BASE, TWILIO, CAL, ['sameDayReminder', true],
          ['dayBeforeText', 'Hi {first}, see you tomorrow at {time} for your {service} at {business}. Need to change it? Please give us 24 hours’ notice: call or text {phone}.'],
          ['sameDayText', 'Hi {first}, see you at {time} today for your {service}. {business}']]);
        f.calendarEvents('Get the next day of appointments', {
          calendar: ex(S('calendarId')), after: ex('$now.toISO()'), before: ex(`$now.plus({ hours: 25 }).toISO()`),
          mock: [
            ev('evt_t1', 'Cut & colour – Maya', 'Maya Collins, +447700900222, maya.collins@example.com', hrs(23.5).toISOString()),
            ev('evt_t2', 'Sports massage – Ben', 'Ben Hughes, ben.hughes@example.com', hrs(2.5).toISOString()),
            ev('evt_t3', 'LATE CANCEL: Gel nails – Leah', 'Leah Dunn, leah.dunn@example.com', hrs(23.2).toISOString()),
            ev('evt_t4', 'Staff training', '', roundHr(5)),
          ],
        });
        f.code('Who needs a reminder?', R`${NOW_FN}
${PEOPLE_FN}
${EVENT_FN}
const s = $('Settings').first().json;
// Remember what was sent (between runs of the active workflow), so nobody gets the same reminder twice.
const memory = $getWorkflowStaticData('global');
memory.sent = memory.sent || {};
for (const k of Object.keys(memory.sent)) if (Date.now() - memory.sent[k] > 3 * 864e5) delete memory.sent[k];
const out = [];
for (const { json: e } of $input.all()) {
  if (!e.id || e.status === 'cancelled' || marked(e) || !e.start || !e.start.dateTime) continue;
  const start = new Date(e.start.dateTime), hours = (start - Date.now()) / 3600e3;
  const kind = hours >= 23 && hours < 24 ? 'day' : s.sameDayReminder === true && hours >= 2 && hours < 3 ? 'soon' : '';
  if (!kind || memory.sent[e.id + kind]) continue;
  const c = clientOf(e);
  if (!c.name || (!c.phone && !c.email)) continue;
  memory.sent[e.id + kind] = Date.now();
  const time = start.toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' });
  const message = fill(kind === 'day' ? s.dayBeforeText : s.sameDayText, { first: first(c.name), time, service: service(e).toLowerCase(), business: s.businessName, phone: s.businessPhone });
  out.push({ json: { client: c.name, phone: c.phone, email: c.email, kind, time, service: service(e), message } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the reminder', { to: ex('$json.phone'), message: ex('$json.message') });
        f.gmailSend('Email the reminder', { to: ex('$json.email'), subject: ex(`($json.kind === 'day' ? 'See you tomorrow at ' : 'See you today at ') + $json.time`), message: ex('$json.message') });
        f.chain('Every hour', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Get the next day of appointments', 'Who needs a reminder?', 'Has a mobile?', 'Text the reminder');
        f.link('Has a mobile?', 'Email the reminder', { out: 1 });
      },
    },
    {
      slug: '02-no-show-late-cancel',
      name: 'No-show and late-cancel follow-up',
      summary: 'Clients who missed or late-cancelled get a friendly message with your booking link (and your fee policy, if you have one) the same evening. Repeat no-shows are flagged to you.',
      accounts: ['Google Calendar', 'Google Sheets', 'Twilio', 'Gmail'],
      trigger: 'Runs every day at 19:00.',
      setup: [
        DIARY_STEP,
        'When a client doesn’t turn up, add **NO-SHOW** to the start of the event title; for a late cancellation add **LATE CANCEL** (instead of deleting the event).',
        'Edit **noShowText** and **lateCancelText** in Settings. Put your policy in **feeNote** (for example “As per our policy, a £10 fee applies.”) or leave it empty.',
        'Every message is logged in the **Follow-ups** tab. When someone reaches **repeatLimit** no-shows in a year, you get an email.',
      ],
      test: 'Click **Test workflow**. In the sample diary, Ella’s no-show gets a text (and, as it’s her second, you get an email) and Ben’s late cancellation gets an email. Both are logged in Follow-ups (paste `sheet-template/examples/Follow-ups.csv` to try it with Ella’s earlier no-show).',
      build(f) {
        f.schedule('Every day at 19:00', '0 19 * * *'); f.manual();
        f.settings([...BASE, TWILIO, CAL, ['repeatLimit', 2, 'number'], ['feeNote', ''],
          ['noShowText', 'Hi {first}, we missed you at your {service} {date}. We hope everything’s OK! {fee}Rebook any time here: {link}'],
          ['lateCancelText', 'Hi {first}, thanks for letting us know about your {service}. {fee}When you’re ready, rebook here: {link}']]);
        f.calendarEvents('Get recent appointments', {
          calendar: ex(S('calendarId')), after: ex(`$now.minus({ days: 3 }).toISO()`), before: ex(`$now.plus({ days: 1 }).toISO()`),
          mock: [
            ev('evt_n1', 'NO-SHOW Gel nails – Ella', 'Ella Brooks, +447700900888', roundHr(-26)),
            ev('evt_n2', 'LATE CANCEL: Sports massage – Ben', 'Ben Hughes, ben.hughes@example.com', roundHr(-4)),
            ev('evt_n3', 'Cut & colour – Maya', 'Maya Collins, +447700900222', roundHr(-5)),
          ],
        });
        f.sheetRead('Read Follow-ups', 'Follow-ups', { mock: FOLLOW_UPS });
        f.code('Missed appointments', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
${EVENT_FN}
const s = $('Settings').first().json;
const log = $input.all().map(i => i.json);
const done = new Set(log.map(l => String(l['Event ID'] || '').trim() + '|' + String(l.Type || '').trim()));
const limit = Number(s.repeatLimit) || 2;
const out = [];
for (const { json: e } of $('Get recent appointments').all()) {
  const type = marked(e);
  if (!e.id || !['No-show', 'Late cancel'].includes(type) || done.has(e.id + '|' + type)) continue;
  const c = clientOf(e);
  if (!c.name) continue;
  const same = l => (c.phone && phone(l.Phone) === c.phone) || (c.email && email(l.Email) === c.email);
  const before = log.filter(l => String(l.Type).trim() === 'No-show' && same(l) && daysFrom(toDate(l.Date) || today, today) <= 365).length;
  const missed = before + (type === 'No-show' ? 1 : 0);
  const d = String(e.start && (e.start.dateTime || e.start.date) || '').slice(0, 10);
  const vals = { first: first(c.name), service: service(e).toLowerCase(), date: d === today ? 'today' : 'on ' + nice(d), fee: s.feeNote ? String(s.feeNote).trim() + ' ' : '', link: s.bookingLink };
  out.push({ json: { eventId: e.id, type, client: c.name, phone: c.phone, email: c.email, service: service(e), date: d, missed, repeat: type === 'No-show' && missed >= limit,
    message: fill(type === 'No-show' ? s.noShowText : s.lateCancelText, vals) } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the client', { to: ex('$json.phone'), message: ex('$json.message') });
        f.if('Has an email?', [[ex('$json.email'), 'string:notEmpty']]);
        f.gmailSend('Email the client', { to: ex('$json.email'), subject: ex(`'Your ' + String($json.service).toLowerCase() + ' at ' + ${S('businessName')}`), message: ex('$json.message') });
        f.code('Row for the log', `${NOW_FN}
const m = $('Missed appointments').item.json;
return { json: { Date: stamp(), 'Event ID': m.eventId, Client: m.client, Phone: m.phone, Email: m.email, Type: m.type, Rating: '' } };`, { each: true });
        f.sheetAppend('Log the follow-up', 'Follow-ups');
        f.if('Missed more than once?', [[ex(`$('Missed appointments').item.json.repeat`), 'boolean:true']]);
        f.gmailSend('Tell the owner', {
          to: ex(S('ownerEmail')),
          subject: ex(`$('Missed appointments').item.json.client + ' has missed ' + $('Missed appointments').item.json.missed + ' appointments this year'`),
          message: `={{ $('Missed appointments').item.json.client }} didn't turn up for their {{ $('Missed appointments').item.json.service }} on {{ $('Missed appointments').item.json.date }}. That's {{ $('Missed appointments').item.json.missed }} no-shows in the last 12 months.

Phone: {{ $('Missed appointments').item.json.phone || 'not on file' }}
Email: {{ $('Missed appointments').item.json.email || 'not on file' }}

They've had your usual rebooking message. You might want to ask for a deposit next time they book.`,
        });
        f.chain('Every day at 19:00', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Get recent appointments', 'Read Follow-ups', 'Missed appointments', 'Has a mobile?', 'Text the client', 'Row for the log', 'Log the follow-up', 'Missed more than once?', 'Tell the owner');
        f.link('Has a mobile?', 'Has an email?', { out: 1 });
        f.chain('Has an email?', 'Email the client', 'Row for the log');
      },
    },
    {
      slug: '03-rebooking-nudge',
      name: 'Rebooking nudge',
      summary: 'When a client is due their next cut, colour, nails or session and hasn’t booked, they get a short personal nudge written from their last visit and notes, with your booking link.',
      accounts: ['Google Sheets', 'Gmail', 'Twilio', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every day at 11:00.',
      setup: [
        'Keep the **Clients** tab up to date (or paste an export from your booking tool): **Last visit**, **Last service**, **Next booking** and **Marketing OK** (`Yes` to receive nudges).',
        'Set how often each service is usually rebooked in **rebookWeeks** (`Service = weeks`). A client’s own **Rebook weeks** cell wins over the list.',
        'Leave **autoSend** off to start: nudges are saved as Gmail drafts (clients without an email are left until you switch autoSend on, then they get a text).',
      ],
      test: 'Paste the rows from `sheet-template/examples/Clients.csv` into Clients (Maya’s last cut & colour about 6 weeks ago) and click **Test workflow**. Maya gets a personal nudge draft and her **Last nudge** is filled in; Leah (already booked) and Sam (no marketing) are skipped.',
      build(f) {
        f.schedule('Every day at 11:00', '0 11 * * *'); f.manual();
        f.settings([...BASE, TWILIO, ['autoSend', false], ['rebookWeeks', 'Haircut = 6\nCut & colour = 6\nColour = 8\nGel nails = 3\nFacial = 5\nSports massage = 4\nPT session = 1'], ['defaultRebookWeeks', 6, 'number'], ['nudgeWindowDays', 21, 'number']]);
        f.sheetRead('Read Clients', 'Clients', { mock: CLIENTS });
        f.code('Due to rebook', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const weeksFor = {};
String(s.rebookWeeks || '').split(/[,\n]/).forEach(p => { const m = p.match(/^\s*(.+?)\s*=\s*(\d+)\s*$/); if (m) weeksFor[m[1].toLowerCase()] = Number(m[2]); });
const windowDays = Number(s.nudgeWindowDays) || 21, auto = s.autoSend === true;
const out = [];
for (const { json: c } of $input.all()) {
  if (!said(c['Marketing OK'])) continue;
  const last = toDate(c['Last visit']), next = toDate(c['Next booking']), nudged = toDate(c['Last nudge']);
  if (!last || (next && next >= today) || (nudged && nudged >= last)) continue;
  const weeks = Number(c['Rebook weeks']) || weeksFor[String(c['Last service'] || '').trim().toLowerCase()] || Number(s.defaultRebookWeeks) || 6;
  const since = daysFrom(last, today);
  if (since < weeks * 7 || since > weeks * 7 + windowDays) continue;
  const p = phone(c.Phone), e = email(c.Email);
  if (auto ? (!p && !e) : !e) continue;
  out.push({ json: { clientId: String(c['Client ID'] || '').trim(), name: c.Name, phone: p, email: e, service: c['Last service'] || 'visit', weeksSince: Math.round(since / 7), notes: c.Notes || '', goal: c.Goal || '' } });
}
return out;`);
        f.ai('Write the nudge', {
          system: ex(`'You write short, friendly rebooking messages for ' + ${S('businessName')} + ', a ' + ${S('businessType')} + '. Sound like a real person at the front desk, not an advert. Never invent offers, prices or availability, and never give health or medical advice. Do not include any links. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Client: {{ $json.name }}
Last service: {{ $json.service }}, about {{ $json.weeksSince }} weeks ago
Notes: {{ $json.notes || 'none' }}
Goal: {{ $json.goal || 'none' }}

Return JSON with these keys:
- sms: under 240 characters, first name, mentions their last service and that it's about time for the next one, warm and casual
- email_subject: under 50 characters
- email_body: under 90 words. Greet by first name, refer to their last service (and their notes if it helps, e.g. a usual day or person), invite them to book, sign off as {{ $('Settings').first().json.ownerName }}, {{ $('Settings').first().json.businessName }}.`,
          mock: '{"sms":"Hi Maya, it’s been about 6 weeks since your cut & colour, so your roots might be saying hello! Fancy a Saturday morning with Jess again?","email_subject":"Time for your next cut & colour?","email_body":"Hi Maya,\\n\\nIt’s been about six weeks since your last cut & colour, which is usually when it’s time for a refresh.\\n\\nJess has Saturday mornings coming up, so if you’d like your usual slot, now’s a good time to grab it.\\n\\nSee you soon,\\nJess Taylor, Your Studio"}',
        });
        f.code('Read the AI answer', parseAi('Write the nudge', 'Due to rebook', { sms: '', email_subject: 'Time for your next visit?', email_body: '' }), { each: true });
        f.code('Add the booking link', `const s = $('Settings').first().json;
const m = $json;
return { json: { ...m, sms: m.sms ? String(m.sms).trim() + ' Book here: ' + s.bookingLink : '', email_body: m.email_body ? String(m.email_body).trim() + '\\n\\nBook online: ' + s.bookingLink : '' } };`, { each: true });
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty'], [ex('$json.sms'), 'string:notEmpty']]);
        f.sms('Text the nudge', { to: ex('$json.phone'), message: ex('$json.sms') });
        const mail = { to: ex(`$('Add the booking link').item.json.email`), subject: ex(`$('Add the booking link').item.json.email_subject`), message: ex(`$('Add the booking link').item.json.email_body`) };
        f.gmailSend('Email the nudge', mail);
        f.gmailDraft('Save nudge as draft', mail);
        f.code('Mark as nudged', `${NOW_FN}
return { json: { 'Client ID': $('Add the booking link').item.json.clientId, 'Last nudge': stamp().slice(0, 10) } };`, { each: true });
        f.sheetUpdate('Update the client', 'Clients', 'Client ID');
        f.chain('Every day at 11:00', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Clients', 'Due to rebook', 'Write the nudge', 'Read the AI answer', 'Add the booking link', 'Send automatically?', 'Has a mobile?', 'Text the nudge', 'Mark as nudged', 'Update the client');
        f.link('Has a mobile?', 'Email the nudge', { out: 1 }); f.link('Email the nudge', 'Mark as nudged');
        f.link('Send automatically?', 'Save nudge as draft', { out: 1 }); f.link('Save nudge as draft', 'Mark as nudged');
      },
    },
    {
      slug: '04-birthday-offer',
      name: 'Birthday offer',
      summary: 'A week before a client’s birthday they get a short, warm message with your birthday treat and a booking link. Each client gets it once a year.',
      accounts: ['Google Sheets', 'Twilio', 'Gmail'],
      trigger: 'Runs every day at 09:00.',
      setup: [
        'Add birthdays to the **Clients** tab (`1992-03-14`, `14/03/1992` or just `14/03`). Only clients with **Marketing OK** set to `Yes` get the offer.',
        'Set your treat in **offer**, how long it lasts in **offerValidDays** and how early to send it in **daysBefore**. Edit **birthdayText**; the {placeholders} are filled in for you.',
      ],
      test: 'Paste the rows from `sheet-template/examples/Clients.csv` into Clients and set Maya’s birthday to a few days from now, then click **Test workflow**. Maya gets a birthday text and her **Last birthday offer** is filled in.',
      build(f) {
        f.schedule('Every day at 09:00', '0 9 * * *'); f.manual();
        f.settings([...BASE, TWILIO, ['daysBefore', 7, 'number'], ['offer', 'a free deep-conditioning treatment with any booking'], ['offerValidDays', 30, 'number'],
          ['birthdayText', 'Hi {first}, your birthday’s coming up, so here’s a little gift from all of us at {business}: {offer} when you book before {expires}. {link}']]);
        f.sheetRead('Read Clients', 'Clients', { mock: CLIENTS });
        f.code('Birthdays coming up', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const ahead = Number(s.daysBefore) || 7;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const monthDay = v => {
  const full = toDate(v); if (full) return full.slice(5);
  const t = String(v == null ? '' : v).trim().toLowerCase(); let m;
  if ((m = t.match(/^(\d{1,2})[\/.-](\d{1,2})$/))) { const a = +m[1], b = +m[2]; const [d, mo] = a > 12 ? [a, b] : b > 12 ? [b, a] : order === 'MDY' ? [b, a] : [a, b]; return pad(mo) + '-' + pad(d); }
  if ((m = t.match(/^(\d{1,2})\s*([a-z]{3})/))) return MONTHS.includes(m[2]) ? pad(MONTHS.indexOf(m[2]) + 1) + '-' + pad(m[1]) : '';
  if ((m = t.match(/^([a-z]{3})[a-z]*\s*(\d{1,2})/))) return MONTHS.includes(m[1]) ? pad(MONTHS.indexOf(m[1]) + 1) + '-' + pad(m[2]) : '';
  return '';
};
const out = [];
for (const { json: c } of $input.all()) {
  if (!said(c['Marketing OK'])) continue;
  const md = monthDay(c.Birthday); if (!md) continue;
  const y = Number(today.slice(0, 4));
  const next = [y, y + 1].map(yr => new Date(Date.UTC(yr, Number(md.slice(0, 2)) - 1, Number(md.slice(3)))).toISOString().slice(0, 10)).find(d => d >= today);
  const until = daysFrom(today, next);
  if (until > ahead) continue;
  const sent = toDate(c['Last birthday offer']);
  if (sent && daysFrom(sent, today) < 300) continue;
  const p = phone(c.Phone), e = email(c.Email);
  if (!p && !e) continue;
  const message = fill(s.birthdayText, { first: first(c.Name), business: s.businessName, offer: s.offer, expires: nice(addDays(today, Number(s.offerValidDays) || 30)), link: s.bookingLink });
  out.push({ json: { clientId: String(c['Client ID'] || '').trim(), name: c.Name, phone: p, email: e, birthday: next, message } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the offer', { to: ex('$json.phone'), message: ex('$json.message') });
        f.gmailSend('Email the offer', { to: ex('$json.email'), subject: ex(`'A birthday treat from ' + ${S('businessName')}`), message: ex('$json.message') });
        f.code('Mark as sent', `${NOW_FN}
return { json: { 'Client ID': $('Birthdays coming up').item.json.clientId, 'Last birthday offer': stamp().slice(0, 10) } };`, { each: true });
        f.sheetUpdate('Update the client', 'Clients', 'Client ID');
        f.chain('Every day at 09:00', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Clients', 'Birthdays coming up', 'Has a mobile?', 'Text the offer', 'Mark as sent', 'Update the client');
        f.link('Has a mobile?', 'Email the offer', { out: 1 }); f.link('Email the offer', 'Mark as sent');
      },
    },
    {
      slug: '05-review-request',
      name: 'Review request',
      summary: 'A few hours after an appointment the client gets a one-tap rating link. Clients who rate you well go straight to your Google review page; a low rating alerts you right away, and they’re still offered the review link.',
      accounts: ['Google Calendar', 'Google Sheets', 'Twilio', 'Gmail'],
      trigger: 'Runs every hour to send the links; the rating page itself is the **Rating link** webhook.',
      setup: [
        DIARY_STEP,
        'Turn the workflow **Active**, open the **Rating link** node and copy its **Production URL** into **ratingPageUrl** in Settings. Paste your Google review link into **reviewLink**.',
        'Clients are asked once per appointment, a few hours after it starts, and not more than once every **askAgainDays** (so regulars aren’t asked every week). NO-SHOW and cancelled events are skipped. Everything is logged in **Follow-ups**.',
        '**happyFrom** sets which ratings count as happy (4 = four and five stars). **alsoInviteUnhappy** is on, so everyone who rates also sees your review link (low ratings still alert you first). Google’s review policy doesn’t allow asking only happy customers for reviews, so keep it on unless you don’t link to a public review site.',
      ],
      test: 'Click **Test workflow**. The sample runs the hourly check (Maya gets a text, Ben an email; Leah was asked recently and the no-show is skipped) plus three clicks on the rating link: the star page, a 5-star rating (sent to Google) and a 2-star rating (you get an email).',
      build(f) {
        f.schedule('Every hour', '20 * * * *');
        linkHook(f, 'Rating link', 'studio-rating');
        f.manual(); f.sample([
          { check: 'Hourly check for finished appointments (same as the schedule)' },
          { query: { a: 'evt_r1' } },
          { query: { a: 'evt_r1', r: '5' } },
          { query: { a: 'evt_r2', r: '2' } },
        ]);
        f.settings([...BASE, TWILIO, CAL, ['ratingPageUrl', 'https://YOUR-N8N-DOMAIN/webhook/studio-rating'], ['reviewLink', 'https://g.page/r/YOUR_REVIEW_LINK/review'], ['happyFrom', 4, 'number'], ['alsoInviteUnhappy', true], ['hoursAfter', 3, 'number'], ['askAgainDays', 90, 'number'],
          ['askText', 'Hi {first}, thanks for coming in to {business} today! How was your {service}? One tap to rate us: {link}']]);
        f.if('Rating link opened?', [[ex(`(($json.query || {}).a || '')`), 'string:notEmpty']]);
        f.calendarEvents('Get recent appointments', {
          calendar: ex(S('calendarId')), after: ex(`$now.minus({ hours: 26 }).toISO()`), before: ex('$now.toISO()'),
          mock: [
            ev('evt_v1', 'Cut & colour – Maya', 'Maya Collins, +447700900222, maya.collins@example.com', roundHr(-5)),
            ev('evt_v2', 'Sports massage – Ben', 'Ben Hughes, ben.hughes@example.com', roundHr(-8)),
            ev('evt_v3', 'Gel nails – Leah', 'Leah Dunn, leah.dunn@example.com', roundHr(-6)),
            ev('evt_v4', 'NO-SHOW Facial – Ella', 'Ella Brooks, +447700900888', roundHr(-7)),
          ],
        });
        f.sheetRead('Read Follow-ups', 'Follow-ups', { mock: FOLLOW_UPS });
        f.code('Who to ask', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
${EVENT_FN}
const s = $('Settings').first().json;
const base = String(s.ratingPageUrl || '').split('?')[0];
const log = $input.all().map(i => i.json).filter(l => String(l.Type).trim() === 'Review request');
const asked = new Set(log.map(l => String(l['Event ID'] || '').trim()));
const again = Number(s.askAgainDays) || 90, after = Number(s.hoursAfter) || 3;
const out = [], seen = new Set();
for (const { json: e } of $('Get recent appointments').all()) {
  if (!e.id || e.status === 'cancelled' || marked(e) || asked.has(e.id) || !e.start || !e.start.dateTime) continue;
  if ((Date.now() - new Date(e.start.dateTime)) / 3600e3 < after) continue;
  const c = clientOf(e);
  if (!c.name || (!c.phone && !c.email)) continue;
  const key = c.phone || c.email;
  const recent = log.some(l => ((c.phone && phone(l.Phone) === c.phone) || (c.email && email(l.Email) === c.email)) && daysFrom(toDate(l.Date) || today, today) < again);
  if (recent || seen.has(key)) continue;
  seen.add(key);
  const message = fill(s.askText, { first: first(c.name), business: s.businessName, service: service(e).toLowerCase(), link: base + '?a=' + encodeURIComponent(e.id) });
  out.push({ json: { eventId: e.id, client: c.name, phone: c.phone, email: c.email, service: service(e), message } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the rating link', { to: ex('$json.phone'), message: ex('$json.message') });
        f.gmailSend('Email the rating link', { to: ex('$json.email'), subject: ex(`'How was your ' + String($json.service).toLowerCase() + '?'`), message: ex('$json.message') });
        f.code('Row for the log', `${NOW_FN}
const m = $('Who to ask').item.json;
return { json: { Date: stamp(), 'Event ID': m.eventId, Client: m.client, Phone: m.phone, Email: m.email, Type: 'Review request', Rating: '' } };`, { each: true });
        f.sheetAppend('Log the request', 'Follow-ups');
        f.code('Read the click', `const q = $json.query || {};
const r = parseInt(q.r, 10);
return { json: { appt: String(q.a || '').replace(/[^\\w-]/g, '').slice(0, 120), r: r >= 1 && r <= 5 ? r : 0, base: String($json.webhookUrl || $('Settings').first().json.ratingPageUrl || '').split('?')[0] } };`, { each: true });
        f.if('Star rating given?', [[ex('$json.r'), 'number:gt', 0]]);
        f.code('Star page', R`${PAGE_FN}
const s = $('Settings').first().json;
return { json: { ...$json, html: page('How was your visit?', '<h1>How was your visit?</h1><p>Thanks for coming to ' + esc(s.businessName) + '. Tap a row to rate us.</p>' + stars($json.base, 'a', $json.appt)) } };`, { each: true });
        f.respond('Show the star page', ex('$json.html'), HTML);
        f.sheetRead('Look up the request', 'Follow-ups', { mock: FOLLOW_UPS });
        f.code('Match the request', `const rows = $input.all().map(i => i.json).filter(l => String(l.Type).trim() === 'Review request');
return $('Read the click').all().map(i => i.json).filter(c => c.r > 0).map(c => {
  const l = rows.find(x => String(x['Event ID'] || '').trim() === c.appt) || {};
  return { json: { ...c, found: !!l['Event ID'], client: l.Client || 'Unknown client', phone: l.Phone || '', email: l.Email || '', asked: l.Date || '' } };
});`);
        f.if('Happy?', [[ex('$json.r'), 'number:gte', ex(S('happyFrom'))]]);
        f.code('Thank-you page', R`${PAGE_FN}
const s = $('Settings').first().json;
const link = esc(s.reviewLink);
return { json: { ...$json, html: page('Thank you!', '<h1>Thank you!</h1><p>We’re so happy you enjoyed it. Would you share that on Google? It really helps a small business like ours.</p><a class="btn" href="' + link + '">Leave a Google review</a>', '<meta http-equiv="refresh" content="3;url=' + link + '">') } };`, { each: true });
        f.respond('Send them to your reviews', ex('$json.html'), HTML);
        f.code('Sorry page', R`${PAGE_FN}
const s = $('Settings').first().json;
const invite = s.alsoInviteUnhappy === true ? '<p>You can also leave a public review if you wish.</p><a class="btn" href="' + esc(s.reviewLink) + '">Leave a review</a>' : '';
return { json: { ...$json, html: page('Thank you for telling us', '<h1>Thank you for telling us</h1><p>We’re sorry your visit wasn’t perfect. ' + esc(s.ownerName) + ' will be in touch to make it right.</p>' + invite) } };`, { each: true });
        f.respond('Show the sorry page', ex('$json.html'), HTML);
        f.gmailSend('Tell the owner', {
          to: ex(S('ownerEmail')),
          subject: ex(`$json.r + '-star rating from ' + $json.client`),
          message: `={{ $json.client }} rated their visit {{ $json.r }} out of 5.

Phone: {{ $json.phone || 'not on file' }}
Email: {{ $json.email || 'not on file' }}
Asked on: {{ $json.asked || '?' }} (appointment {{ $json.appt }})

They were not sent to your review page. A personal message or call today is usually the best way to put it right.`,
        });
        f.code('Rating for the log', `${NOW_FN}
const m = $('Match the request').item.json;
return { json: { Date: stamp(), 'Event ID': m.appt, Client: m.client, Phone: m.phone, Email: m.email, Type: 'Rating', Rating: m.r } };`, { each: true });
        f.sheetAppend('Log the rating', 'Follow-ups');
        f.chain('Every hour', 'Settings'); f.chain('Rating link', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Rating link opened?', 'Read the click', 'Star rating given?', 'Look up the request', 'Match the request', 'Happy?', 'Thank-you page', 'Send them to your reviews', 'Rating for the log', 'Log the rating');
        f.link('Star rating given?', 'Star page', { out: 1 }); f.link('Star page', 'Show the star page');
        f.link('Happy?', 'Sorry page', { out: 1 }); f.chain('Sorry page', 'Show the sorry page', 'Tell the owner', 'Rating for the log');
        f.link('Rating link opened?', 'Get recent appointments', { out: 1 });
        f.chain('Get recent appointments', 'Read Follow-ups', 'Who to ask', 'Has a mobile?', 'Text the rating link', 'Row for the log', 'Log the request');
        f.link('Has a mobile?', 'Email the rating link', { out: 1 }); f.link('Email the rating link', 'Row for the log');
      },
    },
    {
      slug: '06-new-member-welcome',
      name: 'New member welcome sequence',
      summary: 'New members and clients get a personal welcome email the moment they sign up, then three short check-ins over their first three weeks, each written around the goal they gave you.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your sign-up form posts to the workflow’s webhook URL; the follow-up emails go out from a daily check at 10:00.',
      setup: [
        'Point your sign-up or membership form at the **Sign-up form** node’s Production URL. Fields it reads: name, email, phone, goal, birthday, marketing_ok.',
        'New sign-ups are added to the **Clients** tab with **Welcome step** 1. Emails 2, 3 and 4 follow on the days in **stepDays** (days after joining). Clear a client’s **Welcome step** to stop the sequence.',
        'Describe each email in **step1Brief** to **step4Brief** and put your address, parking and what to bring in **practicalInfo**. The AI never gives medical, diet or injury advice.',
        'Leave **autoSend** off to start: every email is saved as a Gmail draft.',
      ],
      test: 'Click **Test workflow**. The sample is a new sign-up (Noah, training for a 10k): he is added to Clients and his welcome draft appears in Gmail. The daily check also runs on the sample Clients rows: Ella (joined 2 days ago) gets email 2 as a draft and her step moves on.',
      build(f) {
        f.webhook('Sign-up form', 'studio-new-member');
        f.schedule('Every day at 10:00', '0 10 * * *');
        f.manual(); f.sample([
          { body: { name: 'Noah Price', email: 'noah.price@example.com', phone: '07700 900999', goal: 'Get fitter for a charity 10k in the spring', birthday: '12/04/1990', marketing_ok: 'yes' } },
          { check: 'Daily check for the next welcome emails (same as the schedule)' },
        ]);
        f.settings([...BASE, ['businessType', 'fitness studio'], ['autoSend', false], ['stepDays', '0, 2, 7, 21'],
          ['practicalInfo', 'We’re at 1 High Street (free parking behind the building). Arrive 10 minutes early for your first class, and bring water and a towel. Lockers and showers are on site.'],
          ['step1Brief', 'Welcome them warmly, say what to expect on their first visit and what to bring, and invite them to book their first session.'],
          ['step2Brief', 'Check in after their first few days: ask how their first session went, invite questions and suggest booking their next one.'],
          ['step3Brief', 'Share one simple, practical tip that fits their goal (no medical, diet or injury advice) and point them to the timetable.'],
          ['step4Brief', 'Three weeks in: ask how it’s going, remind them we’re here to help, and invite them to bring a friend along.']]);
        f.if('New sign-up?', [[ex(`(($json.body || {}).email || ($json.body || {}).name || '')`), 'string:notEmpty']]);
        const SYSTEM = ex(`'You write warm, short emails for ' + ${S('businessName')} + ', a ' + ${S('businessType')} + ', to people who just joined. Sound like a friendly person, not an advert. Use only the facts given. Never give medical, diet or injury advice, never promise results, never invent offers or prices. Reply ONLY with a JSON object, no other text.'`);
        const KEYS = `Return JSON with these keys:
- subject: under 50 characters
- body: under 140 words. Greet by first name, follow the brief, link it to their goal where it fits naturally, include the exact text {link} once where the booking link should go, and sign off as {{ $('Settings').first().json.ownerName }}, {{ $('Settings').first().json.businessName }}.`;
        // New sign-up: add to Clients and send email 1.
        f.code('Clean up the sign-up', R`${NOW_FN}
${PEOPLE_FN}
const b = $json.body || $json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && v !== null && String(v).trim()) return String(v).trim(); } return ''; };
return { json: { clientId: 'C-' + Date.now().toString(36).toUpperCase().slice(-6), name: pick('name', 'full_name', 'Name'), email: email(pick('email', 'Email')), phone: phone(pick('phone', 'mobile', 'Phone')),
  goal: pick('goal', 'goals', 'message', 'notes').slice(0, 300), birthday: pick('birthday', 'dob', 'date_of_birth'), marketing: said(pick('marketing_ok', 'marketing', 'consent')), joined: stamp().slice(0, 10) } };`, { each: true });
        f.ai('Write the welcome email', {
          system: SYSTEM,
          prompt: `=New member: {{ $json.name }}
Their goal: {{ $json.goal || 'not given' }}
Brief for this email: {{ $('Settings').first().json.step1Brief }}
Practical information: {{ $('Settings').first().json.practicalInfo }}

${KEYS}`,
          mock: '{"subject":"Welcome to Your Studio, Noah!","body":"Hi Noah,\\n\\nWelcome to Your Studio! A charity 10k in the spring is a great thing to train for, and we’re glad you’re doing it with us.\\n\\nFor your first visit: we’re at 1 High Street with free parking behind the building. Arrive 10 minutes early and bring water and a towel; lockers and showers are on site.\\n\\nWhen you’re ready, book your first session here: {link}\\n\\nSee you soon,\\nJess Taylor, Your Studio"}',
        });
        f.code('Read the welcome', parseAi('Write the welcome email', 'Clean up the sign-up', { subject: 'Welcome!', body: '' }), { each: true });
        f.code('Row for Clients', `const s = $('Settings').first().json;
const m = $json;
const body = m.body ? (String(m.body).includes('{link}') ? String(m.body).replace('{link}', s.bookingLink) : String(m.body).trim() + '\\n\\nBook online: ' + s.bookingLink) : '';
return { json: { 'Client ID': m.clientId, Name: m.name, Phone: m.phone, Email: m.email, Birthday: m.birthday, Joined: m.joined, Goal: m.goal, 'Last visit': '', 'Last service': '', 'Rebook weeks': '', 'Next booking': '',
  'Marketing OK': m.marketing ? 'Yes' : 'No', 'Welcome step': m.email && body ? 1 : '', 'Last welcome': m.email && body ? m.joined : '', 'Last nudge': '', 'Last birthday offer': '', 'Win-back sent': '', Notes: '', welcomeBody: body } };`, { each: true });
        f.code('Clients columns only', `const { welcomeBody, ...row } = $json;
return { json: row };`, { each: true });
        f.sheetAppend('Add to Clients', 'Clients');
        f.if('Has an email and a welcome?', [[ex(`$('Row for Clients').item.json.Email`), 'string:notEmpty'], [ex(`$('Row for Clients').item.json.welcomeBody`), 'string:notEmpty']]);
        f.if('Send the welcome automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const welcome = { to: ex(`$('Row for Clients').item.json.Email`), subject: ex(`$('Read the welcome').item.json.subject`), message: ex(`$('Row for Clients').item.json.welcomeBody`) };
        f.gmailSend('Send the welcome', welcome);
        f.gmailDraft('Save welcome as draft', welcome);
        f.gmailSend('Tell the owner', {
          to: ex(S('ownerEmail')),
          subject: ex(`'New member: ' + $('Row for Clients').item.json.Name`),
          message: `={{ $('Row for Clients').item.json.Name }} just signed up.

Goal: {{ $('Row for Clients').item.json.Goal || 'not given' }}
Phone: {{ $('Row for Clients').item.json.Phone || 'not given' }}
Email: {{ $('Row for Clients').item.json.Email || 'not given' }}

Their welcome email is {{ $('Settings').first().json.autoSend ? 'sent' : 'in Gmail drafts' }}, and they're in the Clients tab.`,
        });
        // Daily: the next email in the sequence.
        f.sheetRead('Read Clients', 'Clients', { mock: CLIENTS });
        f.code('Due their next email', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const days = String(s.stepDays || '0, 2, 7, 21').split(',').map(n => Number(n.trim()) || 0);
const out = [];
for (const { json: c } of $input.all()) {
  const step = Number(c['Welcome step']);
  if (!(step >= 1 && step < 4)) continue;
  const joined = toDate(c.Joined), e = email(c.Email);
  if (!joined || !e || toDate(c['Last welcome']) === today) continue;
  const since = daysFrom(joined, today), due = days[step] === undefined ? 999 : days[step];
  if (since < due || since > due + 14) continue;
  out.push({ json: { clientId: String(c['Client ID'] || '').trim(), name: c.Name, email: e, goal: c.Goal || '', since, nextStep: step + 1, visited: !!toDate(c['Last visit']), brief: s['step' + (step + 1) + 'Brief'] } });
}
return out;`);
        f.ai('Write the next email', {
          system: SYSTEM,
          prompt: `=Member: {{ $json.name }}, joined {{ $json.since }} days ago
Their goal: {{ $json.goal || 'not given' }}
Have they been in yet: {{ $json.visited ? 'yes' : 'not yet' }}
Brief for this email (email {{ $json.nextStep }} of 4): {{ $json.brief }}

${KEYS}`,
          mock: '{"subject":"How was your first class, Ella?","body":"Hi Ella,\\n\\nYou’ve been with us a couple of days now. How did your intro class feel? If anything was unclear, or you’d like a hand picking the right classes, just reply to this email.\\n\\nA steady routine helps most with getting stronger, so booking your next session now is a good move: {link}\\n\\nSee you soon,\\nJess Taylor, Your Studio"}',
        });
        f.code('Read the next email', parseAi('Write the next email', 'Due their next email', { subject: 'Checking in', body: '' }), { each: true });
        f.code('Add the booking link', `const s = $('Settings').first().json;
const m = $json;
const body = m.body ? (String(m.body).includes('{link}') ? String(m.body).replace('{link}', s.bookingLink) : String(m.body).trim() + '\\n\\nBook online: ' + s.bookingLink) : '';
return { json: { ...m, body } };`, { each: true });
        f.if('Has an email body?', [[ex('$json.body'), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const next = { to: ex(`$('Add the booking link').item.json.email`), subject: ex(`$('Add the booking link').item.json.subject`), message: ex(`$('Add the booking link').item.json.body`) };
        f.gmailSend('Send the next email', next);
        f.gmailDraft('Save next email as draft', next);
        f.code('Update for the sheet', `${NOW_FN}
const m = $('Add the booking link').item.json;
return { json: { 'Client ID': m.clientId, 'Welcome step': m.nextStep, 'Last welcome': stamp().slice(0, 10) } };`, { each: true });
        f.sheetUpdate('Update the client', 'Clients', 'Client ID');
        f.chain('Sign-up form', 'Settings'); f.chain('Every day at 10:00', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'New sign-up?', 'Clean up the sign-up', 'Write the welcome email', 'Read the welcome', 'Row for Clients', 'Clients columns only', 'Add to Clients', 'Has an email and a welcome?', 'Send the welcome automatically?', 'Send the welcome', 'Tell the owner');
        f.link('Send the welcome automatically?', 'Save welcome as draft', { out: 1 }); f.link('Save welcome as draft', 'Tell the owner');
        f.link('Has an email and a welcome?', 'Tell the owner', { out: 1 });
        f.link('New sign-up?', 'Read Clients', { out: 1 });
        f.chain('Read Clients', 'Due their next email', 'Write the next email', 'Read the next email', 'Add the booking link', 'Has an email body?', 'Send automatically?', 'Send the next email', 'Update for the sheet', 'Update the client');
        f.link('Send automatically?', 'Save next email as draft', { out: 1 }); f.link('Save next email as draft', 'Update for the sheet');
      },
    },
    {
      slug: '07-win-back',
      name: 'Win-back for inactive clients',
      summary: 'Clients you haven’t seen for a couple of months get a personal “we miss you” message with your comeback offer. Each lapsed client gets it once per absence.',
      accounts: ['Google Sheets', 'Gmail', 'Twilio', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every Tuesday at 10:00.',
      setup: [
        'Keep **Last visit**, **Next booking** and **Marketing OK** (`Yes` to receive offers) up to date in the **Clients** tab.',
        'Set **inactiveDays** (how long counts as lapsed), **maxInactiveDays** (older than this is left alone), your **offer** and **offerValidDays**. **maxPerRun** caps how many go out each week.',
        'Leave **autoSend** off to start: messages are saved as Gmail drafts (clients without an email are left until you switch autoSend on, then they get a text).',
      ],
      test: 'Paste the rows from `sheet-template/examples/Clients.csv` into Clients (Ben’s last visit over 2 months ago) and click **Test workflow**. Ben gets a personal win-back draft with the offer and his **Win-back sent** is filled in.',
      build(f) {
        f.schedule('Every Tuesday at 10:00', '0 10 * * 2'); f.manual();
        f.settings([...BASE, TWILIO, ['autoSend', false], ['inactiveDays', 60, 'number'], ['maxInactiveDays', 365, 'number'], ['offer', '15% off your next visit'], ['offerValidDays', 21, 'number'], ['maxPerRun', 30, 'number']]);
        f.sheetRead('Read Clients', 'Clients', { mock: CLIENTS });
        f.code('Lapsed clients', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const min = Number(s.inactiveDays) || 60, max = Number(s.maxInactiveDays) || 365, auto = s.autoSend === true;
const out = [];
for (const { json: c } of $input.all()) {
  if (!said(c['Marketing OK'])) continue;
  const last = toDate(c['Last visit']), next = toDate(c['Next booking']), sent = toDate(c['Win-back sent']), nudged = toDate(c['Last nudge']);
  if (!last || (next && next >= today) || (sent && sent >= last)) continue;
  if (nudged && nudged >= last && daysFrom(nudged, today) < 14) continue;
  const since = daysFrom(last, today);
  if (since < min || since > max) continue;
  const p = phone(c.Phone), e = email(c.Email);
  if (auto ? (!p && !e) : !e) continue;
  out.push({ json: { clientId: String(c['Client ID'] || '').trim(), name: c.Name, phone: p, email: e, service: c['Last service'] || '', weeksSince: Math.round(since / 7), notes: c.Notes || '', expires: nice(addDays(today, Number(s.offerValidDays) || 21)) } });
}
return out.slice(0, Number(s.maxPerRun) || 30);`);
        f.ai('Write the win-back message', {
          system: ex(`'You write short, genuine “we miss you” messages for ' + ${S('businessName')} + ', a ' + ${S('businessType')} + '. Warm and personal, never guilt-tripping or pushy. Mention only the offer you are given, exactly as written. Never give health or medical advice. Do not include any links. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Client: {{ $json.name }}
Last visit: about {{ $json.weeksSince }} weeks ago{{ $json.service ? ' (' + $json.service + ')' : '' }}
Notes: {{ $json.notes || 'none' }}
Our offer: {{ $('Settings').first().json.offer }}, valid until {{ $json.expires }}

Return JSON with these keys:
- sms: under 240 characters, first name, we miss you, the offer and its end date
- email_subject: under 50 characters
- email_body: under 100 words. Greet by first name, say it's been a while and we'd love to see them, mention their last service or notes if it helps, give the offer and end date, sign off as {{ $('Settings').first().json.ownerName }}, {{ $('Settings').first().json.businessName }}.`,
          mock: '{"sms":"Hi Ben, it’s been a while since your last sports massage and we’d love to see you! Enjoy 15% off your next visit until Monday 4 January.","email_subject":"We’ve missed you, Ben","email_body":"Hi Ben,\\n\\nIt’s been a few months since your last sports massage, and we’d love to see you back, especially with race season coming up.\\n\\nAs a welcome back, enjoy 15% off your next visit, any time until Monday 4 January. Evening slots are available.\\n\\nHope to see you soon,\\nJess Taylor, Your Studio"}',
        });
        f.code('Read the AI answer', parseAi('Write the win-back message', 'Lapsed clients', { sms: '', email_subject: 'We’ve missed you', email_body: '' }), { each: true });
        f.code('Add the booking link', `const s = $('Settings').first().json;
const m = $json;
return { json: { ...m, sms: m.sms ? String(m.sms).trim() + ' Book: ' + s.bookingLink : '', email_body: m.email_body ? String(m.email_body).trim() + '\\n\\nBook online: ' + s.bookingLink : '' } };`, { each: true });
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty'], [ex('$json.sms'), 'string:notEmpty']]);
        f.sms('Text the offer', { to: ex('$json.phone'), message: ex('$json.sms') });
        const mail = { to: ex(`$('Add the booking link').item.json.email`), subject: ex(`$('Add the booking link').item.json.email_subject`), message: ex(`$('Add the booking link').item.json.email_body`) };
        f.gmailSend('Email the offer', mail);
        f.gmailDraft('Save as draft', mail);
        f.code('Mark as sent', `${NOW_FN}
return { json: { 'Client ID': $('Add the booking link').item.json.clientId, 'Win-back sent': stamp().slice(0, 10) } };`, { each: true });
        f.sheetUpdate('Update the client', 'Clients', 'Client ID');
        f.chain('Every Tuesday at 10:00', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Clients', 'Lapsed clients', 'Write the win-back message', 'Read the AI answer', 'Add the booking link', 'Send automatically?', 'Has a mobile?', 'Text the offer', 'Mark as sent', 'Update the client');
        f.link('Has a mobile?', 'Email the offer', { out: 1 }); f.link('Email the offer', 'Mark as sent');
        f.link('Send automatically?', 'Save as draft', { out: 1 }); f.link('Save as draft', 'Mark as sent');
      },
    },
  ],
};
