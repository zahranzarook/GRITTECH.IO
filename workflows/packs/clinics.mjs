// Clinics & Dental pack: 6 workflows that share one Google Sheet (tabs: Reminders, Visits, Patients, New patients, Inbox log).
// Patient data stays minimal: names and contact details only, never clinical notes. The AI sorts and drafts admin messages;
// it never makes clinical decisions (clinical messages always get the clinic's own holding reply and go to a clinician).
import { S, ex, parseAi, NOW_FN } from '../lib/n8n.mjs';
import { DATES_FN, PEOPLE_FN, PAGE_FN, linkHook, HTML, day } from './home-services.mjs';

const R = String.raw;
const LOCAL_AI = 'Want patient messages to stay in-house? Import **workflow-local-ollama.json** instead: the AI runs on your own machine through Ollama and no message text goes to an AI provider.';

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['clinicName', 'Your Clinic'],
  ['clinicPhone', '+447700900000'],
  ['frontDeskEmail', 'frontdesk@example.com'],
  ['managerName', 'Alex Reed'],
  ['managerEmail', 'manager@example.com'],
  ['bookingLink', 'https://example.com/book'],
  ['timezone', 'Europe/London'],
  ['dateOrder', 'DMY'],
  ['defaultCountryCode', '+44'],
];
const TWILIO = ['twilioNumber', '+447700900000'];
const URGENT_LINE = ['urgentLine', 'If it’s urgent, please call us on {phone}. In an emergency, call your local emergency number.'];

export const SHEETS = {
  Reminders: ['Appointment ID', 'Sent', 'Patient', 'Phone', 'Email', 'Appointment', 'Status', 'Reply'],
  Visits: ['Visit ID', 'Date', 'Patient', 'Phone', 'Email', 'Status', 'Contact OK', 'Follow-up sent', 'Review asked', 'Rating'],
  Patients: ['Patient ID', 'Name', 'Phone', 'Email', 'Last visit', 'Recall months', 'Contact OK', 'Recall sent', 'Recalls'],
  'New patients': ['Date', 'Name', 'Email', 'Phone', 'Preferred times', 'Appointment type', 'Reason (their words)', 'Insurance', 'Texts OK', 'Flag', 'Status'],
  'Inbox log': ['Date', 'From', 'Subject', 'Category', 'Urgent', 'For clinician', 'Summary', 'Draft'],
};

// Sample rows (dates are relative to today, so the test run always has something to do).
const hour = h => new Date(Math.ceil((Date.now() + h * 3600e3) / 36e5) * 36e5);
const at = h => hour(h).toISOString();
const shown = h => hour(h).toLocaleString('en-GB', { timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const EVENTS = [
  { id: 'evt_a1', status: 'confirmed', summary: 'Check-up', description: 'Patient: Ravi Kumar, +447700900555', start: { dateTime: at(20) } },
  { id: 'evt_b2', status: 'confirmed', summary: 'Hygiene', description: 'Patient: Grace Hall, grace.hall@example.com', start: { dateTime: at(6) } },
  { id: 'evt_c3', status: 'confirmed', summary: 'Check-up', description: 'Patient: Sam Owens, +447700900444', start: { dateTime: at(22) } },
  { id: 'evt_d4', status: 'confirmed', summary: 'Team meeting', description: '', start: { dateTime: at(3) } },
];
const REMINDERS = [
  { 'Appointment ID': 'evt_x7', Sent: `${day(-1)} 10:15`, Patient: 'Maya Collins', Phone: '+447700900222', Email: '', Appointment: shown(5), Status: 'Reminder sent', Reply: '' },
  { 'Appointment ID': 'evt_x8', Sent: `${day(-1)} 11:15`, Patient: 'Leah Dunn', Phone: '+447700900333', Email: 'leah.dunn@example.com', Appointment: shown(9), Status: 'Reminder sent', Reply: '' },
  { 'Appointment ID': 'evt_c3', Sent: `${day(0)} 08:15`, Patient: 'Sam Owens', Phone: '+447700900444', Email: '', Appointment: shown(22), Status: 'Reminder sent', Reply: '' },
];
const VISIT = { 'Contact OK': 'Yes', 'Follow-up sent': '', 'Review asked': '', Rating: '' };
const VISITS = [
  { ...VISIT, 'Visit ID': 'V-2001', Date: day(0), Patient: 'Maya Collins', Phone: '+447700900222', Email: '', Status: 'Attended' },
  { ...VISIT, 'Visit ID': 'V-2002', Date: day(0), Patient: 'Omar Haddad', Phone: '07700 900666', Email: 'omar.haddad@example.com', Status: 'No-show' },
  { ...VISIT, 'Visit ID': 'V-1950', Date: day(-90), Patient: 'Omar Haddad', Phone: '07700 900666', Email: 'omar.haddad@example.com', Status: 'No-show', 'Follow-up sent': `${day(-90)} 16:30` },
  { ...VISIT, 'Visit ID': 'V-2003', Date: day(-1), Patient: 'Grace Hall', Phone: '', Email: 'grace.hall@example.com', Status: 'Late cancel' },
  { ...VISIT, 'Visit ID': 'V-2004', Date: day(-1), Patient: 'Ravi Kumar', Phone: '+447700900555', Email: '', Status: 'Attended', 'Contact OK': 'No' },
  { ...VISIT, 'Visit ID': 'V-2005', Date: day(-1), Patient: 'Leah Dunn', Phone: '', Email: 'leah.dunn@example.com', Status: 'Attended' },
];
const PATIENTS = [
  { 'Patient ID': 'P-101', Name: 'Ravi Kumar', Phone: '+447700900555', Email: '', 'Last visit': day(-176), 'Recall months': 6, 'Contact OK': 'Yes', 'Recall sent': '', Recalls: 0 },
  { 'Patient ID': 'P-102', Name: 'Maya Collins', Phone: '+447700900222', Email: '', 'Last visit': day(-60), 'Recall months': 6, 'Contact OK': 'Yes', 'Recall sent': '', Recalls: 0 },
  { 'Patient ID': 'P-103', Name: 'Grace Hall', Phone: '', Email: 'grace.hall@example.com', 'Last visit': day(-215), 'Recall months': 6, 'Contact OK': 'Yes', 'Recall sent': day(-25), Recalls: 1 },
  { 'Patient ID': 'P-104', Name: 'Sam Owens', Phone: '+447700900444', Email: '', 'Last visit': day(-200), 'Recall months': 6, 'Contact OK': 'No', 'Recall sent': '', Recalls: 0 },
];

export default {
  id: 'clinics',
  sheets: SHEETS,
  examples: { Visits: VISITS, Patients: PATIENTS },
  workflows: [
    {
      slug: '01-appointment-reminders',
      name: 'Appointment reminders with confirm or cancel',
      summary: 'Patients get a reminder text the day before their appointment and reply YES or NO. Confirmations are recorded, and cancellations or questions go straight to the front desk so the slot can be filled.',
      accounts: ['Google Calendar', 'Twilio (a phone number)', 'Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every hour to send reminders; patient replies arrive through the **Patient text reply** webhook.',
      setup: [
        'Book appointments in Google Calendar with the patient on the first line of the description, for example: `Patient: Maya Collins, +447700900222, maya@example.com`. Keep treatment details out of the calendar invite.',
        'Set **calendarId** (`primary` for your main calendar), **twilioNumber** and **reminderHours** (how far ahead to remind) in Settings. Set **appointmentWord** if only some events are appointments (for example `Appt`).',
        'In Twilio, set your number’s **A message comes in** webhook to the **Patient text reply** node’s Production URL (HTTP POST). Replies are matched to the latest reminder sent to that number.',
        'Plain YES and NO replies are handled without AI. Anything else (“can I move it to Thursday?”) is sorted by the AI, and the front desk gets an email. The AI never answers clinical questions.',
        LOCAL_AI,
      ],
      test: 'Click **Test workflow**. The sample runs the hourly check (Ravi gets a text, Grace an email, Sam already had one) and two replies: Maya’s YES is confirmed, Leah’s “Can I move it to Thursday afternoon?” is sorted by the AI and the front desk gets an email.',
      build(f) {
        f.schedule('Every hour', '15 * * * *');
        f.webhook('Patient text reply', 'clinic-sms-reply', { respond: true });
        f.manual(); f.sample([
          { check: 'Hourly reminder check (same as the schedule)' },
          { body: { From: '+447700900222', To: '+447700900000', Body: 'Yes', MessageSid: 'SM0000000000000000000000000000tst1' } },
          { body: { From: '+447700900333', To: '+447700900000', Body: 'Can I move it to Thursday afternoon instead?', MessageSid: 'SM0000000000000000000000000000tst2' } },
        ]);
        f.settings([...BASE, TWILIO, ['calendarId', 'primary'], ['reminderHours', 24, 'number'], ['appointmentWord', ''], URGENT_LINE,
          ['smsText', 'Hi {first}, this is {clinic}: a reminder of your appointment on {when}. Reply YES to confirm or NO if you need to cancel.'],
          ['emailText', 'Hi {first},\n\nThis is a reminder of your appointment at {clinic} on {when}.\n\nIf you need to change or cancel, please reply to this email or call us on {phone}.\n\nSee you soon,\n{clinic}']]);
        f.if('Text reply from a patient?', [[ex(`(($json.body || {}).From || '')`), 'string:notEmpty']]);
        // Hourly: send reminders.
        f.calendarEvents('Get upcoming appointments', { calendar: ex(S('calendarId')), after: ex('$now.toISO()'), before: ex(`$now.plus({ hours: Number(${S('reminderHours')}) + 1 }).toISO()`), mock: EVENTS });
        f.sheetRead('Read the reminder log', 'Reminders', { mock: REMINDERS });
        f.code('Who needs a reminder?', R`${NOW_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const word = String(s.appointmentWord || '').trim().toLowerCase();
const ahead = Number(s.reminderHours) || 24;
const done = new Set($input.all().map(i => String(i.json['Appointment ID'] || '').trim()).filter(Boolean));
const out = [];
for (const { json: e } of $('Get upcoming appointments').all()) {
  if (!e.id || e.status === 'cancelled' || done.has(e.id)) continue;
  if (word && !String(e.summary || '').toLowerCase().includes(word)) continue;
  if (!e.start || !e.start.dateTime) continue;
  const start = new Date(e.start.dateTime), hours = (start - Date.now()) / 3600e3;
  if (hours < 2 || hours > ahead) continue;
  const text = String(e.description || '').replace(/<[^>]+>/g, '\n');
  const line = (text.match(/patient:\s*([^\n]+)/i) || [])[1] || '';
  const name = line.split(',')[0].trim();
  const p = phone((line.match(/\+?\d[\d ()-]{7,17}\d/) || [''])[0]);
  const em = email((line.match(/[^\s,;<>]+@[^\s,;<>]+/) || [''])[0]);
  if (!name || (!p && !em)) continue;
  const when = start.toLocaleString('en-GB', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const vals = { first: first(name), clinic: s.clinicName, when, phone: s.clinicPhone };
  out.push({ json: { appointmentId: e.id, patient: name, phone: p, email: em, when, sms: fill(s.smsText, vals), emailText: fill(s.emailText, vals) } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the reminder', { to: ex('$json.phone'), message: ex('$json.sms') });
        f.gmailSend('Email the reminder', { to: ex('$json.email'), subject: ex(`'Your appointment at ' + ${S('clinicName')} + ' on ' + $json.when`), message: ex('$json.emailText') });
        f.code('Row for the log', `${NOW_FN}
const a = $('Who needs a reminder?').item.json;
return { json: { 'Appointment ID': a.appointmentId, Sent: stamp(), Patient: a.patient, Phone: a.phone, Email: a.email, Appointment: a.when, Status: 'Reminder sent', Reply: '' } };`, { each: true });
        f.sheetAppend('Log the reminder', 'Reminders');
        // Replies: confirm, cancel or pass to the front desk.
        f.code('Read the reply', R`${PEOPLE_FN}
const b = $json.body || {};
const text = String(b.Body || '').trim().slice(0, 500);
const t = text.toLowerCase().replace(/[.!\s]+$/g, '').trim();
const yes = /^(y|yes|yes please|yep|yeah|yup|ok|okay|confirm|confirmed|c|see you then|👍)$/.test(t);
const no = /^(n|no|no sorry|no thanks|cancel|cancel please|please cancel|x)$/.test(t);
return { json: { from: phone(b.From), text, quick: yes ? 'confirm' : no ? 'cancel' : '' } };`, { each: true });
        f.sheetRead('Find their reminder', 'Reminders', { mock: REMINDERS });
        f.code('Match the reminder', R`${PEOPLE_FN}
const rows = $input.all().map(i => i.json);
return $('Read the reply').all().map(i => {
  const r = i.json;
  const mine = rows.filter(x => x['Appointment ID'] && phone(x.Phone) === r.from);
  const a = mine[mine.length - 1];
  return { json: { ...r, appointmentId: a ? String(a['Appointment ID']).trim() : '', patient: a ? String(a.Patient || '') : '', appointment: a ? String(a.Appointment || '') : '' } };
});`);
        f.if('Clear yes or no?', [[ex('$json.quick'), 'string:notEmpty']]);
        f.ai('Understand the reply', {
          system: ex(`'You sort text replies to appointment reminders for ' + ${S('clinicName')} + '. You only work out what the patient wants to do with their appointment. Never give medical advice, never judge symptoms, never promise a time. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Appointment: {{ $json.appointment || 'unknown' }}
Patient's text: "{{ $json.text }}"

Return JSON with these keys:
- intent: "confirm", "cancel", "reschedule", "question" or "other"
- note: one short line for the front desk saying what they asked, in plain words (no medical terms or advice)
- preferred_time: a new day or time they suggest, as written, or ""`,
          mock: '{"intent":"reschedule","note":"Asks to move the appointment to Thursday afternoon.","preferred_time":"Thursday afternoon"}',
        });
        f.code('Read the AI answer', parseAi('Understand the reply', 'Match the reminder', { intent: 'other', note: '', preferred_time: '' }), { each: true });
        f.code('Decide what to do', R`const s = $('Settings').first().json;
const r = $json;
const intent = r.quick || r.intent || 'other';
const name = String(r.patient || '').trim().split(/\s+/)[0];
const thanks = name ? 'Thanks ' + name : 'Thank you';
const urgent = String(s.urgentLine || '').replace('{phone}', s.clinicPhone);
const status = { confirm: 'Confirmed', cancel: 'Cancel requested', reschedule: 'Wants to move', question: 'Question' }[intent] || 'Unclear reply';
let reply;
if (!r.appointmentId) reply = 'Thank you for your message. The team will get back to you shortly. ' + urgent;
else if (intent === 'confirm') reply = thanks + ', you’re confirmed for ' + r.appointment + '. See you then.';
else if (intent === 'cancel') reply = thanks + ' for letting us know. We’ve told the team, and they’ll be in touch to find you a new time.';
else if (intent === 'reschedule') reply = thanks + '. We’ll be in touch shortly to find a new time.';
else reply = 'Thank you for your message. The team will get back to you shortly. ' + urgent;
const xml = v => String(v).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);
return { json: { ...r, intent, status, reply, twiml: '<Response><Message>' + xml(reply) + '</Message></Response>', alertDesk: intent !== 'confirm' || !r.appointmentId } };`, { each: true });
        f.respond('Reply to the patient', ex('$json.twiml'));
        f.if('Matched an appointment?', [[ex(`$('Decide what to do').item.json.appointmentId`), 'string:notEmpty']]);
        f.code('Row for the sheet', `const d = $('Decide what to do').item.json;
return { json: { 'Appointment ID': d.appointmentId, Status: d.status, Reply: d.text } };`, { each: true });
        f.sheetUpdate('Update the reminder', 'Reminders', 'Appointment ID');
        f.if('Tell the front desk?', [[ex(`$('Decide what to do').item.json.alertDesk`), 'boolean:true']]);
        f.gmailSend('Email the front desk', {
          to: ex(S('frontDeskEmail')),
          subject: ex(`$('Decide what to do').item.json.status + ': ' + ($('Decide what to do').item.json.patient || $('Decide what to do').item.json.from)`),
          message: `={{ $('Decide what to do').item.json.patient || 'Someone' }} ({{ $('Decide what to do').item.json.from }}) replied to their reminder{{ $('Decide what to do').item.json.appointment ? ' for ' + $('Decide what to do').item.json.appointment : ' (no matching reminder found)' }}:

"{{ $('Decide what to do').item.json.text }}"

What they want: {{ $('Decide what to do').item.json.status }}{{ $('Decide what to do').item.json.note ? ' (' + $('Decide what to do').item.json.note + ')' : '' }}{{ $('Decide what to do').item.json.preferred_time ? '\\nSuggested time: ' + $('Decide what to do').item.json.preferred_time : '' }}

They were sent this reply: "{{ $('Decide what to do').item.json.reply }}"

{{ $('Decide what to do').item.json.intent === 'cancel' ? 'Free the slot in the diary and offer it to your waiting list.' : 'Please call or text them back.' }}`,
        });
        f.chain('Every hour', 'Settings'); f.chain('Patient text reply', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Text reply from a patient?', 'Read the reply', 'Find their reminder', 'Match the reminder', 'Clear yes or no?', 'Decide what to do', 'Reply to the patient', 'Matched an appointment?', 'Row for the sheet', 'Update the reminder', 'Tell the front desk?', 'Email the front desk');
        f.link('Clear yes or no?', 'Understand the reply', { out: 1 }); f.chain('Understand the reply', 'Read the AI answer', 'Decide what to do');
        f.link('Matched an appointment?', 'Tell the front desk?', { out: 1 });
        f.link('Text reply from a patient?', 'Get upcoming appointments', { out: 1 });
        f.chain('Get upcoming appointments', 'Read the reminder log', 'Who needs a reminder?', 'Has a mobile?', 'Text the reminder', 'Row for the log', 'Log the reminder');
        f.link('Has a mobile?', 'Email the reminder', { out: 1 }); f.link('Email the reminder', 'Row for the log');
      },
    },
    {
      slug: '02-no-show-follow-up',
      name: 'No-show follow-up',
      summary: 'Patients who missed or late-cancelled an appointment get a kind, no-blame message with your booking link the same day. Repeat no-shows are flagged to the practice manager.',
      accounts: ['Google Sheets', 'Twilio', 'Gmail'],
      trigger: 'Runs every day at 16:30.',
      setup: [
        'Record visits in the **Visits** tab (or paste a daily export from your practice software): **Date**, **Patient**, **Phone**, **Email** and **Status** (`Attended`, `No-show` or `Late cancel`).',
        'Edit **noShowText** and **lateCancelText** in Settings. Messages never mention the treatment.',
        'Set **repeatLimit**: when a patient reaches that many no-shows in 12 months, the practice manager gets an email so your policy can be applied by a person.',
      ],
      test: 'Paste the rows from `sheet-template/examples/Visits.csv` into Visits (Omar’s first row dated today, Grace’s late cancel yesterday) and click **Test workflow**. Omar gets a text, Grace an email, both rows get **Follow-up sent**, and the manager hears that Omar has missed twice.',
      build(f) {
        f.schedule('Every day at 16:30', '30 16 * * *'); f.manual();
        f.settings([...BASE, TWILIO, ['followUpWithinDays', 2, 'number'], ['repeatLimit', 2, 'number'],
          ['noShowText', 'Hi {first}, we missed you at {clinic} {date}. We hope everything is OK. When you’re ready, you can book a new time here: {link} or call us on {phone}.'],
          ['lateCancelText', 'Hi {first}, thanks for letting us know you couldn’t make it {date}. When you’re ready, you can book a new time here: {link} or call us on {phone}.']]);
        f.sheetRead('Read Visits', 'Visits', { mock: VISITS });
        f.code('Missed appointments', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const within = Number(s.followUpWithinDays) || 2, limit = Number(s.repeatLimit) || 2;
const rows = $input.all().map(i => i.json);
const kind = v => { const t = String(v || '').toLowerCase(); return /no.?show|dna|did not attend/.test(t) ? 'no-show' : /late.?cancel/.test(t) ? 'late cancel' : ''; };
const who = r => phone(r.Phone) || email(r.Email) || String(r.Patient || '').trim().toLowerCase();
const out = [];
for (const v of rows) {
  const k = kind(v.Status), d = toDate(v.Date);
  if (!k || !d || String(v['Follow-up sent'] || '').trim()) continue;
  const age = daysFrom(d, today);
  if (age < 0 || age > within) continue;
  const missed = rows.filter(x => who(x) === who(v) && kind(x.Status) === 'no-show' && toDate(x.Date) && daysFrom(toDate(x.Date), today) <= 365).length;
  const ok = !refused(v['Contact OK']);
  const vals = { first: first(v.Patient), clinic: s.clinicName, date: age === 0 ? 'today' : 'on ' + nice(d), link: s.bookingLink, phone: s.clinicPhone };
  out.push({ json: { visitId: String(v['Visit ID'] || '').trim(), patient: v.Patient, date: d, phone: ok ? phone(v.Phone) : '', email: ok ? email(v.Email) : '', kind: k, missed, repeat: k === 'no-show' && missed >= limit,
    message: fill(k === 'no-show' ? s.noShowText : s.lateCancelText, vals) } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the patient', { to: ex('$json.phone'), message: ex('$json.message') });
        f.if('Has an email?', [[ex('$json.email'), 'string:notEmpty']]);
        f.gmailSend('Email the patient', { to: ex('$json.email'), subject: ex(`'Booking a new time at ' + ${S('clinicName')}`), message: ex('$json.message') });
        f.code('Mark as followed up', `${NOW_FN}
return { json: { 'Visit ID': $('Missed appointments').item.json.visitId, 'Follow-up sent': stamp() } };`, { each: true });
        f.sheetUpdate('Update the visit', 'Visits', 'Visit ID');
        f.if('Missed more than once?', [[ex(`$('Missed appointments').item.json.repeat`), 'boolean:true']]);
        f.gmailSend('Tell the practice manager', {
          to: ex(S('managerEmail')),
          subject: ex(`$('Missed appointments').item.json.patient + ' has missed ' + $('Missed appointments').item.json.missed + ' appointments in 12 months'`),
          message: `={{ $('Missed appointments').item.json.patient }} did not attend on {{ $('Missed appointments').item.json.date }}. That is {{ $('Missed appointments').item.json.missed }} missed appointments in the last 12 months.

They have been sent your usual rebooking message. You may want to call them or apply your missed-appointment policy.

Visit ID: {{ $('Missed appointments').item.json.visitId }}`,
        });
        f.chain('Every day at 16:30', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Visits', 'Missed appointments', 'Has a mobile?', 'Text the patient', 'Mark as followed up', 'Update the visit', 'Missed more than once?', 'Tell the practice manager');
        f.link('Has a mobile?', 'Has an email?', { out: 1 });
        f.chain('Has an email?', 'Email the patient', 'Mark as followed up');
      },
    },
    {
      slug: '03-new-patient-intake',
      name: 'New patient intake',
      summary: 'New patient forms are tidied into your sheet, the patient gets a warm welcome email with your practical details, and the front desk gets a one-line summary. Forms that mention pain or other words you choose are flagged for a call the same day.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your new-patient form posts to the workflow’s webhook URL.',
      setup: [
        'Point your new-patient form at the **Intake form** node’s Production URL. Fields it reads: name, email, phone, preferred_times, reason, insurance, texts_ok.',
        'Keep medical history in your clinical system, not in this form or sheet. The sheet only keeps contact details, preferred times and the reason in the patient’s own words.',
        'List your bookable types in **appointmentTypes** and the words that should trigger a same-day call in **flagWords** (the flag is a simple word match you control, not an AI judgement). Put your address, parking and what to bring in **welcomeInfo**.',
        'Leave **autoSend** off to start: welcome emails are saved as Gmail drafts.',
        LOCAL_AI,
      ],
      test: 'Click **Test workflow**. The sample is a new patient with a chipped tooth: the row is saved to New patients with the flag “chipped, sensitive”, a welcome draft appears in Gmail and the front desk gets a CALL TODAY email.',
      build(f) {
        f.webhook('Intake form', 'clinic-new-patient');
        f.manual(); f.sample([{ body: { name: 'Hannah Price', email: 'hannah.price@example.com', phone: '07700 900777', preferred_times: 'Weekday mornings, or Saturday', reason: 'I chipped a front tooth yesterday and it is a bit sensitive. I also haven’t had a check-up for a couple of years.', insurance: 'Paying privately', texts_ok: 'yes' } }]);
        f.settings([...BASE, ['autoSend', false], ['appointmentTypes', 'New patient check-up, Hygiene appointment, Cosmetic consultation, Front desk to decide'],
          ['flagWords', 'pain, painful, swelling, swollen, bleeding, broken, chipped, sensitive, knocked out, urgent, emergency'],
          ['welcomeInfo', 'We’re at 1 High Street, with free parking behind the building. Please arrive 10 minutes early for your first visit and bring photo ID and a list of any medicines you take.']]);
        f.code('Clean up the form', R`${NOW_FN}
${PEOPLE_FN}
const b = $json.body || $json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && v !== null && String(v).trim()) return String(v).trim(); } return ''; };
const reason = pick('reason', 'reason_for_visit', 'message', 'concern', 'notes').slice(0, 600);
const words = String(${S('flagWords')} || '').toLowerCase().split(',').map(w => w.trim().replace(/[^a-z0-9' ]/g, '')).filter(Boolean);
const flags = words.filter(w => new RegExp('\\b' + w + '\\b').test(reason.toLowerCase()));
return { json: { Date: stamp(), Name: pick('name', 'full_name', 'Name'), Email: email(pick('email', 'Email')), Phone: phone(pick('phone', 'mobile', 'Phone')),
  'Preferred times': pick('preferred_times', 'availability', 'times').slice(0, 200), 'Reason (their words)': reason, Insurance: pick('insurance', 'insurer', 'payment').slice(0, 100),
  'Texts OK': said(pick('texts_ok', 'sms_ok', 'consent_sms')) ? 'Yes' : 'No', flags } };`, { each: true });
        f.ai('Sort the request and draft a welcome', {
          system: ex(`'You help the front desk of ' + ${S('clinicName')} + ' with admin. You never give medical advice, never assess symptoms or how urgent they are, and never promise a diagnosis, treatment, price or appointment time. Use only the facts given. Keep it short and warm. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=New patient form
Name: {{ $json.Name }}
Preferred times: {{ $json['Preferred times'] || 'not given' }}
Reason for visiting (their words): {{ $json['Reason (their words)'] || 'not given' }}
Insurance or payment: {{ $json.Insurance || 'not given' }}
Mentions words the clinic asks us to call about the same day: {{ $json.flags.length ? 'yes' : 'no' }}

Our appointment types: {{ $('Settings').first().json.appointmentTypes }}
Practical information: {{ $('Settings').first().json.welcomeInfo }}
Clinic phone: {{ $('Settings').first().json.clinicPhone }}

Return JSON with these keys:
- appointment_type: exactly one of our appointment types, based only on what they ask for. If unsure, "Front desk to decide"
- preferred_times: their preferred times, short and tidy, or ""
- summary: one line for the front desk, under 20 words, admin only, using the patient's own words for the reason
- welcome_subject: a short, friendly subject line
- welcome_body: the welcome email, under 130 words. Thank them by first name, say we've received their details and the team will contact them to book (mention their preferred times), include the practical information as given, and give the clinic phone number. If the same-day words answer is "yes", add: "If you're in pain or it's urgent, please call us on <clinic phone> so we can help sooner." Sign off as the team at {{ $('Settings').first().json.clinicName }}.`,
          mock: '{"appointment_type":"New patient check-up","preferred_times":"Weekday mornings or Saturday","summary":"New patient, chipped front tooth (a bit sensitive), overdue check-up, paying privately.","welcome_subject":"Welcome to Your Clinic, Hannah","welcome_body":"Hi Hannah,\\n\\nThank you for choosing Your Clinic. We’ve received your details, and the team will be in touch shortly to book your first appointment, ideally on a weekday morning or a Saturday.\\n\\nWe’re at 1 High Street, with free parking behind the building. Please arrive 10 minutes early and bring photo ID and a list of any medicines you take.\\n\\nIf you’re in pain or it’s urgent, please call us on +447700900000 so we can help sooner.\\n\\nSee you soon,\\nThe team at Your Clinic"}',
        });
        f.code('Read the AI answer', parseAi('Sort the request and draft a welcome', 'Clean up the form', { appointment_type: 'Front desk to decide', preferred_times: '', summary: '', welcome_subject: 'Welcome', welcome_body: '' }), { each: true });
        f.code('Row for the sheet', `const p = $json;
const types = String($('Settings').first().json.appointmentTypes || '').split(',').map(t => t.trim());
return { json: { Date: p.Date, Name: p.Name, Email: p.Email, Phone: p.Phone, 'Preferred times': p.preferred_times || p['Preferred times'],
  'Appointment type': types.includes(p.appointment_type) ? p.appointment_type : 'Front desk to decide', 'Reason (their words)': p['Reason (their words)'],
  Insurance: p.Insurance, 'Texts OK': p['Texts OK'], Flag: p.flags.length ? 'Call today: ' + p.flags.join(', ') : '', Status: 'New' } };`, { each: true });
        f.sheetAppend('Save to New patients', 'New patients');
        f.if('Has an email and a welcome?', [[ex(`$('Read the AI answer').item.json.Email`), 'string:notEmpty'], [ex(`$('Read the AI answer').item.json.welcome_body`), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Read the AI answer').item.json.Email`), subject: ex(`$('Read the AI answer').item.json.welcome_subject`), message: ex(`$('Read the AI answer').item.json.welcome_body`) };
        f.gmailSend('Send the welcome', mail);
        f.gmailDraft('Save welcome as draft', mail);
        f.gmailSend('Tell the front desk', {
          to: ex(S('frontDeskEmail')),
          subject: ex(`($('Row for the sheet').item.json.Flag ? 'CALL TODAY: ' : 'New patient: ') + $('Row for the sheet').item.json.Name`),
          message: `={{ $('Read the AI answer').item.json.summary || 'New patient form received.' }}
{{ $('Row for the sheet').item.json.Flag ? '\\nFlag: ' + $('Row for the sheet').item.json.Flag + '. Please call them today.\\n' : '' }}
Suggested type: {{ $('Row for the sheet').item.json['Appointment type'] }}
Preferred times: {{ $('Row for the sheet').item.json['Preferred times'] || 'not given' }}
Phone: {{ $('Row for the sheet').item.json.Phone || 'not given' }} (texts OK: {{ $('Row for the sheet').item.json['Texts OK'] }})
Email: {{ $('Row for the sheet').item.json.Email || 'not given' }}

The welcome email is {{ $('Settings').first().json.autoSend ? 'sent' : 'in Gmail drafts' }}. The details are in the New patients tab.`,
        });
        f.chain('Intake form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Clean up the form', 'Sort the request and draft a welcome', 'Read the AI answer', 'Row for the sheet', 'Save to New patients', 'Has an email and a welcome?', 'Send automatically?', 'Send the welcome', 'Tell the front desk');
        f.link('Send automatically?', 'Save welcome as draft', { out: 1 });
        f.link('Save welcome as draft', 'Tell the front desk');
        f.link('Has an email and a welcome?', 'Tell the front desk', { out: 1 });
      },
    },
    {
      slug: '04-post-visit-review-request',
      name: 'Post-visit review request',
      summary: 'After each visit the patient gets a one-tap rating link. Patients who rate you well go straight to your Google review page; a low rating alerts your practice manager right away, and they’re still offered the review link.',
      accounts: ['Google Sheets', 'Twilio', 'Gmail'],
      trigger: 'Runs every day at 18:00 to send the links; the rating page itself is the **Rating link** webhook.',
      setup: [
        'Turn the workflow **Active**, open the **Rating link** node and copy its **Production URL** into **ratingPageUrl** in Settings.',
        'Paste your Google review link into **reviewLink** (Google Business Profile → Ask for reviews → copy link).',
        'Visits with **Status** `Attended` in the Visits tab get the link once, the same day or the day after. Set **Contact OK** to `No` for anyone who shouldn’t be contacted. Messages never mention the treatment.',
        '**happyFrom** sets which ratings count as happy (4 = four and five stars). **alsoInviteUnhappy** is on, so everyone who rates also sees your review link (low ratings still alert you first). Google’s review policy doesn’t allow asking only happy customers for reviews, so keep it on unless you don’t link to a public review site.',
      ],
      test: 'Click **Test workflow**. The sample runs the daily check (paste `sheet-template/examples/Visits.csv` into Visits and set a couple of Attended visits to today to try it for real) plus three clicks: the star page, a 5-star rating (sent to Google) and a 2-star rating (the practice manager gets an email).',
      build(f) {
        f.schedule('Every day at 18:00', '0 18 * * *');
        linkHook(f, 'Rating link', 'clinic-rating');
        f.manual(); f.sample([
          { check: 'Daily check for attended visits (same as the schedule)' },
          { query: { v: 'V-2001' } },
          { query: { v: 'V-2001', r: '5' } },
          { query: { v: 'V-2005', r: '2' } },
        ]);
        f.settings([...BASE, TWILIO, ['ratingPageUrl', 'https://YOUR-N8N-DOMAIN/webhook/clinic-rating'], ['reviewLink', 'https://g.page/r/YOUR_REVIEW_LINK/review'], ['happyFrom', 4, 'number'], ['alsoInviteUnhappy', true], ['askWithinDays', 1, 'number'],
          ['askText', 'Thank you for visiting {clinic}, {first}. How was your experience with us? One tap to rate: {link}']]);
        f.if('Rating link opened?', [[ex(`(($json.query || {}).v || '')`), 'string:notEmpty']]);
        f.sheetRead('Read Visits', 'Visits', { mock: VISITS });
        f.code('Visits to ask about', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const base = String(s.ratingPageUrl || '').split('?')[0];
const out = [];
for (const { json: v } of $input.all()) {
  if (!/^attended/i.test(String(v.Status || '').trim())) continue;
  const d = toDate(v.Date), age = d ? daysFrom(d, today) : -1;
  if (age < 0 || age > (Number(s.askWithinDays) || 1)) continue;
  if (String(v['Review asked'] || '').trim() || refused(v['Contact OK'])) continue;
  const p = phone(v.Phone), e = email(v.Email);
  if (!p && !e) continue;
  const id = String(v['Visit ID'] || '').trim();
  const message = fill(s.askText, { first: first(v.Patient), clinic: s.clinicName, link: base + '?v=' + encodeURIComponent(id) });
  out.push({ json: { visitId: id, patient: v.Patient, phone: p, email: e, message } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the rating link', { to: ex('$json.phone'), message: ex('$json.message') });
        f.if('Has an email?', [[ex('$json.email'), 'string:notEmpty']]);
        f.gmailSend('Email the rating link', { to: ex('$json.email'), subject: ex(`'How was your visit to ' + ${S('clinicName')} + '?'`), message: ex('$json.message') });
        f.code('Mark as asked', `${NOW_FN}
return { json: { 'Visit ID': $('Visits to ask about').item.json.visitId, 'Review asked': stamp() } };`, { each: true });
        f.sheetUpdate('Update the visit', 'Visits', 'Visit ID');
        f.code('Read the click', `const q = $json.query || {};
const r = parseInt(q.r, 10);
return { json: { visit: String(q.v || '').replace(/[^\\w-]/g, '').slice(0, 40), r: r >= 1 && r <= 5 ? r : 0, base: String($json.webhookUrl || $('Settings').first().json.ratingPageUrl || '').split('?')[0] } };`, { each: true });
        f.if('Star rating given?', [[ex('$json.r'), 'number:gt', 0]]);
        f.code('Star page', R`${PAGE_FN}
const s = $('Settings').first().json;
return { json: { ...$json, html: page('How was your visit?', '<h1>How was your visit?</h1><p>Thank you for choosing ' + esc(s.clinicName) + '. Tap a row to rate your experience.</p>' + stars($json.base, 'v', $json.visit)) } };`, { each: true });
        f.respond('Show the star page', ex('$json.html'), HTML);
        f.sheetRead('Look up the visit', 'Visits', { mock: VISITS });
        f.code('Match the visit', `const rows = $input.all().map(i => i.json);
return $('Read the click').all().map(i => i.json).filter(c => c.r > 0).map(c => {
  const v = rows.find(r => String(r['Visit ID'] || '').trim() === c.visit) || {};
  return { json: { ...c, found: !!v['Visit ID'], patient: v.Patient || 'Unknown patient', phone: v.Phone || '', email: v.Email || '', date: v.Date || '' } };
});`);
        f.if('Happy?', [[ex('$json.r'), 'number:gte', ex(S('happyFrom'))]]);
        f.code('Thank-you page', R`${PAGE_FN}
const s = $('Settings').first().json;
const link = esc(s.reviewLink);
return { json: { ...$json, html: page('Thank you!', '<h1>Thank you!</h1><p>We’re so glad your visit went well. Would you share that on Google? It helps other patients find us.</p><a class="btn" href="' + link + '">Leave a Google review</a>', '<meta http-equiv="refresh" content="3;url=' + link + '">') } };`, { each: true });
        f.respond('Send them to your reviews', ex('$json.html'), HTML);
        f.code('Sorry page', R`${PAGE_FN}
const s = $('Settings').first().json;
const invite = s.alsoInviteUnhappy === true ? '<p>You can also leave a public review if you wish.</p><a class="btn" href="' + esc(s.reviewLink) + '">Leave a review</a>' : '';
return { json: { ...$json, html: page('Thank you for telling us', '<h1>Thank you for telling us</h1><p>We’re sorry your visit wasn’t everything it should have been. Our practice manager, ' + esc(s.managerName) + ', will be in touch.</p>' + invite) } };`, { each: true });
        f.respond('Show the sorry page', ex('$json.html'), HTML);
        f.gmailSend('Tell the practice manager', {
          to: ex(S('managerEmail')),
          subject: ex(`$json.r + '-star rating from ' + $json.patient`),
          message: `={{ $json.patient }} rated their visit on {{ $json.date }} {{ $json.r }} out of 5.

Phone: {{ $json.phone || 'not on file' }}
Email: {{ $json.email || 'not on file' }}
Visit ID: {{ $json.visit }}

They were not sent to your review page. A personal call is usually the best next step.`,
        });
        f.code('Rating for the sheet', `const m = $('Match the visit').item.json;
return { json: { 'Visit ID': m.visit, Rating: m.r } };`, { each: true });
        f.sheetUpdate('Save the rating', 'Visits', 'Visit ID');
        f.chain('Every day at 18:00', 'Settings'); f.chain('Rating link', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Rating link opened?', 'Read the click', 'Star rating given?', 'Look up the visit', 'Match the visit', 'Happy?', 'Thank-you page', 'Send them to your reviews', 'Rating for the sheet', 'Save the rating');
        f.link('Star rating given?', 'Star page', { out: 1 }); f.link('Star page', 'Show the star page');
        f.link('Happy?', 'Sorry page', { out: 1 }); f.chain('Sorry page', 'Show the sorry page', 'Tell the practice manager', 'Rating for the sheet');
        f.link('Rating link opened?', 'Read Visits', { out: 1 });
        f.chain('Read Visits', 'Visits to ask about', 'Has a mobile?', 'Text the rating link', 'Mark as asked', 'Update the visit');
        f.link('Has a mobile?', 'Has an email?', { out: 1 });
        f.chain('Has an email?', 'Email the rating link', 'Mark as asked');
      },
    },
    {
      slug: '05-recall-reminders',
      name: 'Recall reminders',
      summary: 'Patients due their next check-up or hygiene visit get a reminder with your booking link, and one gentle follow-up if they haven’t booked. The front desk gets a weekly list of who was contacted.',
      accounts: ['Google Sheets', 'Twilio', 'Gmail'],
      trigger: 'Runs every Monday at 09:30.',
      setup: [
        'Keep the **Patients** tab up to date (or paste an export from your practice software): **Last visit**, **Recall months** (empty = **defaultRecallMonths**) and contact details. Set **Contact OK** to `No` to leave someone out.',
        'Patients are reminded **leadDays** before they are due, then once more after **resendAfterDays** (up to **maxRecalls**). When their **Last visit** changes, the count starts again.',
        'Edit **recallText** and **secondRecallText** in Settings; put your online booking page in **bookingLink**.',
      ],
      test: 'Paste the rows from `sheet-template/examples/Patients.csv` into Patients (Ravi’s last visit almost 6 months ago, Grace’s first recall over 3 weeks ago) and click **Test workflow**. Ravi gets a text, Grace a second email, Maya (not due) and Sam (Contact OK = No) are skipped, and the front desk gets the list.',
      build(f) {
        f.schedule('Every Monday at 09:30', '30 9 * * 1'); f.manual();
        f.settings([...BASE, TWILIO, ['defaultRecallMonths', 6, 'number'], ['leadDays', 14, 'number'], ['resendAfterDays', 21, 'number'], ['maxRecalls', 2, 'number'],
          ['recallText', 'Hi {first}, it’s {clinic}. You’re due your next check-up in {due}. Book a time that suits you here: {link} or call us on {phone}. If you’ve moved to another practice, just let us know.'],
          ['secondRecallText', 'Hi {first}, a gentle reminder from {clinic} that your check-up is due. Book online: {link} or call {phone}. If you’ve already booked, please ignore this.']]);
        f.sheetRead('Read Patients', 'Patients', { mock: PATIENTS });
        f.code('Due for a recall', R`${NOW_FN}
${DATES_FN}
${PEOPLE_FN}
const s = $('Settings').first().json;
const lead = Number(s.leadDays) || 14, again = Number(s.resendAfterDays) || 21, max = Number(s.maxRecalls) || 2;
const out = [];
for (const { json: p } of $input.all()) {
  const last = toDate(p['Last visit']);
  if (!last || refused(p['Contact OK'])) continue;
  const due = addMonths(last, Number(p['Recall months']) || Number(s.defaultRecallMonths) || 6);
  const until = daysFrom(today, due);
  if (until > lead || until < -365) continue;
  const sent = toDate(p['Recall sent']);
  const count = sent && sent > last ? (Number(p.Recalls) || 0) : 0;
  if (count >= max || (count > 0 && daysFrom(sent, today) < again)) continue;
  const ph = phone(p.Phone), em = email(p.Email);
  if (!ph && !em) continue;
  const message = fill(count ? s.secondRecallText : s.recallText, { first: first(p.Name), clinic: s.clinicName, due: monthYear(due), link: s.bookingLink, phone: s.clinicPhone });
  out.push({ json: { patientId: String(p['Patient ID'] || '').trim(), name: p.Name, phone: ph, email: em, due, count, message } });
}
return out;`);
        f.if('Has a mobile?', [[ex('$json.phone'), 'string:notEmpty']]);
        f.sms('Text the recall', { to: ex('$json.phone'), message: ex('$json.message') });
        f.gmailSend('Email the recall', { to: ex('$json.email'), subject: ex(`'Time for your check-up at ' + ${S('clinicName')}`), message: ex('$json.message') });
        f.code('Update for the sheet', `${NOW_FN}
const p = $('Due for a recall').item.json;
return { json: { 'Patient ID': p.patientId, 'Recall sent': stamp().slice(0, 10), Recalls: p.count + 1 } };`, { each: true });
        f.sheetUpdate('Update the patient', 'Patients', 'Patient ID');
        f.code('List for the front desk', `const list = $input.all().map(i => i.json);
const lines = list.map(p => '- ' + p.name + ' (due ' + p.due + ', ' + (p.phone ? 'text' : 'email') + (p.count ? ', second reminder' : '') + ')');
return [{ json: { count: list.length, text: 'Recall reminders sent this week: ' + list.length + '\\n\\n' + lines.join('\\n') + '\\n\\nPatients who book will drop off the list once their Last visit is updated.' } }];`);
        f.gmailSend('Email the front desk', { to: ex(S('frontDeskEmail')), subject: ex(`'Recall reminders: ' + $json.count + ' sent this week'`), message: ex('$json.text') });
        f.chain('Every Monday at 09:30', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Patients', 'Due for a recall', 'Has a mobile?', 'Text the recall', 'Update for the sheet', 'Update the patient');
        f.link('Has a mobile?', 'Email the recall', { out: 1 }); f.link('Email the recall', 'Update for the sheet');
        f.chain('Due for a recall', 'List for the front desk', 'Email the front desk');
      },
    },
    {
      slug: '06-front-desk-inbox-triage',
      name: 'Front-desk inbox triage',
      summary: 'Every email to the front desk is sorted (booking, change, billing, clinical, complaint), logged, and given a reply draft. Clinical questions get your own holding reply and go to a clinician; the AI never answers them.',
      accounts: ['Gmail', 'Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks the front-desk Gmail inbox every minute for new emails.',
      setup: [
        'Connect the **New email** trigger to the front-desk Gmail account. Change its search (**q**) if you only want some emails, for example `to:reception@example.com`.',
        'Fill **clinicianEmail** (where clinical questions go) and edit **holdingReply**: it is the only reply clinical emails get, word for word. Words in **urgentWords** always mark an email as urgent.',
        'Replies are saved as drafts in the same Gmail thread for a person to check and send. Every email is logged in the **Inbox log** tab (sender, category and a one-line summary, never the full message).',
        LOCAL_AI,
      ],
      test: 'Click **Test workflow**. The sample is a patient asking whether pain after an extraction is normal: it is marked for a clinician, your holding reply is saved as a draft in the thread, the email is logged and the clinician gets an alert with a link to the thread.',
      build(f) {
        // Gmail trigger without attachments (not needed here). Poll time is n8n's default: every minute.
        f.raw('New email', 'n8n-nodes-base.gmailTrigger', 1.2, { simple: false, filters: { q: 'in:inbox -category:promotions -category:social', readStatus: 'unread' }, options: {} }, { trigger: true });
        f.manual(); f.sample([{
          id: '18c9a2f0b1d4e7a1', threadId: '18c9a2f0b1d4e7a1', date: new Date().toISOString(), subject: 'Still sore after my extraction',
          from: { value: [{ address: 'omar.haddad@example.com', name: 'Omar Haddad' }], text: 'Omar Haddad <omar.haddad@example.com>' },
          to: { value: [{ address: 'frontdesk@example.com', name: 'Your Clinic' }], text: 'frontdesk@example.com' },
          text: 'Hi, I had a tooth out on Monday and it is still quite sore today. Is that normal? Should I keep taking painkillers?\n\nThanks,\nOmar',
        }]);
        f.settings([...BASE, ['clinicianEmail', 'clinician@example.com'], ['urgentWords', 'urgent, emergency, swelling, swollen, bleeding, can’t breathe, severe'],
          ['holdingReply', 'Thank you for your message. We’ve passed it to one of our clinicians, who will reply as soon as they can. If your symptoms are severe or getting worse, please call us on {phone}, or your local emergency number in an emergency.']]);
        f.code('Read the email', R`${PEOPLE_FN}
const m = $json;
const sender = (m.from && m.from.value && m.from.value[0]) || {};
const addr = email(sender.address || '');
const own = email(${S('frontDeskEmail')});
const body = String(m.text || m.snippet || '').split(/\n(?:On .{5,200}wrote:|-{3,} ?Original Message)/)[0].trim().slice(0, 3000);
return { json: { messageId: m.id, threadId: m.threadId || m.id, from: addr, name: String(sender.name || '').trim(), subject: String(m.subject || '(no subject)').slice(0, 200), body,
  skip: !addr || addr === own || /no-?reply|mailer-daemon|notifications?@/i.test(addr) } };`, { each: true });
        f.if('Worth reading?', [[ex('$json.skip'), 'boolean:false']]);
        f.ai('Sort the email', {
          system: ex(`'You sort the front-desk inbox of ' + ${S('clinicName')} + ', a clinic. You are not a clinician: never give medical advice, never say whether a symptom is normal, never suggest medicines or treatment, never promise an appointment time. When in doubt, mark it for a clinician. Use only the facts in the email. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=From: {{ $json.name }} <{{ $json.from }}>
Subject: {{ $json.subject }}

{{ $json.body }}

Return JSON with these keys:
- category: one of "appointment_request", "change_or_cancel", "billing_or_insurance", "clinical_question", "results_or_records", "complaint", "supplier_or_admin", "marketing_or_spam", "other"
- for_clinician: true if they ask about symptoms, pain, medicines, treatment, results or anything needing a clinician; otherwise false
- urgent: true if they say it is urgent, ask for help today, or say something is getting worse; otherwise false
- summary: one line for the team, under 20 words, no medical opinions
- reply_body: only for appointment_request, change_or_cancel, billing_or_insurance and complaint (and only when for_clinician is false): a short, polite reply under 90 words that thanks them, says what happens next (the team will confirm a time, or look into it), and signs off as "{{ $('Settings').first().json.clinicName }} reception". Never confirm a specific time or amount. For every other case: ""`,
          mock: '{"category":"clinical_question","for_clinician":true,"urgent":false,"summary":"Patient still sore after an extraction on Monday, asks if normal and about painkillers.","reply_body":""}',
        });
        f.code('Read the AI answer', parseAi('Sort the email', 'Read the email', { category: 'other', for_clinician: true, urgent: false, summary: 'Could not be sorted automatically: please read.', reply_body: '' }), { each: true });
        f.code('Decide the reply', R`const s = $('Settings').first().json;
const m = $json;
const words = String(s.urgentWords || '').toLowerCase().split(',').map(w => w.trim()).filter(Boolean);
const urgent = m.urgent === true || words.some(w => (m.subject + ' ' + m.body).toLowerCase().includes(w));
const clinical = m.for_clinician === true || ['clinical_question', 'results_or_records'].includes(m.category);
const noReply = ['marketing_or_spam', 'supplier_or_admin'].includes(m.category);
const hello = 'Dear ' + (m.name ? m.name.split(/\s+/)[0] : 'patient') + ',\n\n';
const holding = hello + String(s.holdingReply || '').replace('{phone}', s.clinicPhone) + '\n\nKind regards,\n' + s.clinicName + ' reception';
const reply = noReply ? '' : clinical ? holding : String(m.reply_body || '');
return { json: { ...m, urgent, clinical, reply, flag: urgent || clinical, replySubject: /^re:/i.test(m.subject) ? m.subject : 'Re: ' + m.subject } };`, { each: true });
        f.code('Row for the log', `${NOW_FN}
const m = $json;
return { json: { Date: stamp(), From: m.from, Subject: m.subject, Category: m.category, Urgent: m.urgent ? 'Yes' : 'No', 'For clinician': m.clinical ? 'Yes' : 'No', Summary: m.summary, Draft: m.reply ? 'Yes' : 'No' } };`, { each: true });
        f.sheetAppend('Log the email', 'Inbox log');
        f.if('Draft a reply?', [[ex(`$('Decide the reply').item.json.reply`), 'string:notEmpty']]);
        f.raw('Save reply as draft', 'n8n-nodes-base.gmail', 2.1, {
          resource: 'draft', subject: ex(`$('Decide the reply').item.json.replySubject`), emailType: 'text', message: ex(`$('Decide the reply').item.json.reply`),
          options: { threadId: ex(`$('Decide the reply').item.json.threadId`), sendTo: ex(`$('Decide the reply').item.json.from`) },
        }, { external: true });
        f.if('Flag it?', [[ex(`$('Decide the reply').item.json.flag`), 'boolean:true']]);
        f.gmailSend('Alert the team', {
          to: ex(`$('Decide the reply').item.json.clinical ? ${S('clinicianEmail')} : ${S('frontDeskEmail')}`),
          subject: ex(`($('Decide the reply').item.json.urgent ? 'URGENT: ' : '') + ($('Decide the reply').item.json.clinical ? 'For a clinician: ' : 'Front desk: ') + $('Decide the reply').item.json.subject`),
          message: `=From: {{ $('Decide the reply').item.json.name }} <{{ $('Decide the reply').item.json.from }}>
Summary: {{ $('Decide the reply').item.json.summary }}
Category: {{ $('Decide the reply').item.json.category }}{{ $('Decide the reply').item.json.urgent ? ' (marked urgent)' : '' }}

Open the thread: https://mail.google.com/mail/u/0/#all/{{ $('Decide the reply').item.json.threadId }}

{{ $('Decide the reply').item.json.reply ? 'A holding reply is waiting in Gmail drafts in that thread. Check it and send it, or reply yourself.' : 'No reply was drafted.' }}`,
        });
        f.chain('New email', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Read the email', 'Worth reading?', 'Sort the email', 'Read the AI answer', 'Decide the reply', 'Row for the log', 'Log the email', 'Draft a reply?', 'Save reply as draft', 'Flag it?', 'Alert the team');
        f.link('Draft a reply?', 'Flag it?', { out: 1 });
      },
    },
  ],
};
