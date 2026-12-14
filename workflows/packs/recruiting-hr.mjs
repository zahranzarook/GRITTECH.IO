// Recruiting & HR pack: 6 workflows that share one Google Sheet (tabs: Candidates, Roles, Onboarding, Staff, Leave).
// AI never makes a hiring or HR decision here: CV screening gives a suggested score with reasons for a person to review,
// leave goes to the manager to approve, and candidate emails come from your own templates.
import { createHash } from 'node:crypto';
import { S, ex, parseAi } from '../lib/n8n.mjs';

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['businessName', 'Your Company'],
  ['hrName', 'Sam Carter'],
  ['hrEmail', 'you@example.com'],
  ['timezone', 'Europe/London'],
];

// Date helpers pasted into Code nodes. Dates can be YYYY-MM-DD, DD/MM/YYYY or "4 January 2027".
const DATE_FN = `const tz = ${S('timezone')} || 'UTC';
const todayISO = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const toDay = v => { const s = String(v ?? '').trim(); let m = s.match(/^(\\d{4})-(\\d{1,2})-(\\d{1,2})/); if (m) return Date.UTC(+m[1], m[2] - 1, +m[3]); m = s.match(/^(\\d{1,2})[\\/.](\\d{1,2})[\\/.](\\d{4})/); if (m) return Date.UTC(+m[3], m[2] - 1, +m[1]); const t = Date.parse(s + ' UTC'); return s && !isNaN(t) ? t : NaN; };
const iso = t => isNaN(t) ? '' : new Date(t).toISOString().slice(0, 10);
const addDays = (v, n) => iso(toDay(v) + n * 864e5);
const daysUntil = v => Math.round((toDay(v) - toDay(todayISO)) / 864e5);
const nice = v => isNaN(toDay(v)) ? '' : new Date(toDay(v)).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const stamp = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value])); return p.year + '-' + p.month + '-' + p.day + ' ' + p.hour + ':' + p.minute; };
const validEmail = e => /^[^@\\s,]+@[^@\\s,]+\\.[^@\\s,]+$/.test(String(e || '').trim());`;

const PICK_FN = `const b = $json.body || $json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && v !== null && String(v).trim()) return String(v).trim(); } return ''; };`;

const uuid = s => { const h = createHash('sha1').update(s).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };

// A day relative to when the pack is built (keeps the test data current).
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

export const SHEETS = {
  Candidates: ['Candidate ID', 'Date', 'Name', 'Email', 'Role', 'Source', 'CV file', 'Score', 'Suggested stage', 'Must-haves', 'Strengths', 'Gaps', 'Reasons', 'Interview questions', 'Status', 'Emailed status', 'Last emailed', 'Reviewer notes'],
  Roles: ['Role ID', 'Status', 'Job title', 'Team', 'Location', 'Work pattern', 'Salary', 'Hiring manager email', 'About the role', 'Must-haves', 'Nice-to-haves', 'Benefits', 'Closing date', 'Headline', 'Job post', 'Short post', 'Wording to check'],
  Onboarding: ['Hire ID', 'New hire', 'Role', 'Start date', 'Task', 'Owner', 'Owner email', 'Due', 'Done'],
  Staff: ['Name', 'Email', 'Manager email', 'Team', 'Annual allowance'],
  Leave: ['Request ID', 'Date', 'Name', 'Email', 'Type', 'From', 'To', 'Working days', 'Reason', 'Manager email', 'Status', 'Decided on'],
};

// ---- sample data ---------------------------------------------------------------------------------
// The sample CV and the PDF below hold the same text. The PDF is a real one-page file, so the
// "Test workflow" run in n8n reads it like an emailed application.
const CV_TEXT = `Jamie Rivera
jamie.rivera@example.com | +44 7700 900321 | Leeds
Date of birth: 14/03/1991 | Nationality: Spanish | Marital status: Married
PROFILE
Customer success manager with 4 years in B2B software. I look after mid-market accounts from onboarding to renewal.
EXPERIENCE
Customer Success Manager, Brightlane Software (2022 to present)
- Manage 45 mid-market accounts worth GBP 1.2m in yearly revenue; gross retention of 94% in 2025.
- Run onboarding calls for new customers and wrote the onboarding checklist the team now uses.
- Work in HubSpot every day and own the quarterly renewal forecast for my accounts.
Account Coordinator, Parcelpoint Logistics (2019 to 2022)
- First point of contact for 120 business customers; handled complaints and escalations.
EDUCATION
BA (Hons) Business Management, University of Leeds
SKILLS
HubSpot, Intercom, Excel, basic SQL. Spanish and English.`;
const CV_PDF = 'JVBERi0xLjMKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSCj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIC9OYW1lIC9GMSAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL0NvbnRlbnRzIDcgMCBSIC9NZWRpYUJveCBbIDAgMCA1OTUuMjc1NiA4NDEuODg5OCBdIC9QYXJlbnQgNiAwIFIgL1Jlc291cmNlcyA8PAovRm9udCAxIDAgUiAvUHJvY1NldCBbIC9QREYgL1RleHQgL0ltYWdlQiAvSW1hZ2VDIC9JbWFnZUkgXQo+PiAvUm90YXRlIDAgL1RyYW5zIDw8Cgo+PiAKICAvVHlwZSAvUGFnZQo+PgplbmRvYmoKNCAwIG9iago8PAovUGFnZU1vZGUgL1VzZU5vbmUgL1BhZ2VzIDYgMCBSIC9UeXBlIC9DYXRhbG9nCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9BdXRob3IgKCkgL0NyZWF0aW9uRGF0ZSAoRDoyMDI2MTIxNDE4NTUyNSswMCcwMCcpIC9DcmVhdG9yICgpIC9LZXl3b3JkcyAoKSAvTW9kRGF0ZSAoRDoyMDI2MTIxNDE4NTUyNSswMCcwMCcpIC9Qcm9kdWNlciAoKSAKICAvU3ViamVjdCAodW5zcGVjaWZpZWQpIC9UaXRsZSAoU2FtcGxlKSAvVHJhcHBlZCAvRmFsc2UKPj4KZW5kb2JqCjYgMCBvYmoKPDwKL0NvdW50IDEgL0tpZHMgWyAzIDAgUiBdIC9UeXBlIC9QYWdlcwo+PgplbmRvYmoKNyAwIG9iago8PAovRmlsdGVyIFsgL0FTQ0lJODVEZWNvZGUgL0ZsYXRlRGVjb2RlIF0gL0xlbmd0aCA4ODYKPj4Kc3RyZWFtCkdhdD1oOWknTS8mO0taT01SY108Mj9fY1NePk1tJTlNJDBHOW5NKCRRXGRNVFFlOG9ZRz4zbkMrNV41VTpscCIlWCU4QWNsXjwlXVNdQmNDYSQ3PzZPIyk9JiopOCw3bixvJl1eXmxuWGJmOjo+JXBtUHBpXVIhV2w7bjsvKnFWUy9jL0EoQUFxRkQ/U2subFJiVEM2bG5SIzQ6SF51QSJLMWpWQTc+ZkZgTjdnK2NBdW1jXyJlV1hDXG02cj1wVWpQYm8/IUE1QyRISyEjIj4zblppaytJJF9fRVhhclIrIVhWOEosR0JuLFIkNy5EQUcoMGsqL1A5RmE1LydLPC8+Y2YrZz4mNDBCLltlIj0kWEIhI2FlOygwMVknJEREW2pAVTUtOmEuTyxCTE8oMHBMMTZmPDJrRkpnYEtXbGlSIyklWHEwRUBrS0cpKU5UMFMzOSclSCxEIlgtbScyQjtkYiIhVFI7RGRNYzUlcDAsUmw2RzQoUiU5RCFvZklDJU4sXGAkSlpZbTlbRVkvMj43KzUiVDFUWUdUKFZEXD88Wi0hYilVczpnKEAvbzktamFMTjBsVlVaR1g5LiRfSClqREMlJSp0ZidXK1BZb1p1IytEaCkuaTE0PzZpNixMMElQXSgjS1xXTlM0X1QtY1JGPCVUWzo2XDgvQl9FMCpNaVonSzZyZT5bZCtqY2wlWUorQmVKOjwyVEBUOEdxMD1kLiM5Q2MlJXBrQjorUTwpQ2RSUmwmckpXSTBYZUtxS0dkPWdLQTtRZi9aUmkyVTQrTihFTk5PLk1xTS02P2tgL1JRRkpTaVcxPkpzNG0mXTJmWVhIZC8jU2tHQTFhczhEI2BkPUQnYFc0Z05hWUk2YCIlc0JHSF5kNW9pbjg8SXVtREM8YGw9ZkcoRl5JRS40VFZFUUUxVF4pSlJCUHNKOmNVM19YWmwjLE1xMS9kL2deKi9jSUBcViMsalwscTk3RTNELDc0Wz9vOCpsT1pXTEUoJUlkIy5VUGxiQ3EwWzoyO2BFUGBxJjVkMDBpb3BhcldpXV1iMCpSKEB1cVhLLWYlWlpdTWkrQnMwSztrcks8VyZcJ11GX1d1S2hHI0AybzNKPD1COmZaKzFhY1RMOm4vQzkxaUImQ1lSZjpEQkNOVD9QJTpZdHBUI0pVPD0wKVMwfj5lbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA4CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDA2MSAwMDAwMCBuIAowMDAwMDAwMDkyIDAwMDAwIG4gCjAwMDAwMDAxOTkgMDAwMDAgbiAKMDAwMDAwMDQwMiAwMDAwMCBuIAowMDAwMDAwNDcwIDAwMDAwIG4gCjAwMDAwMDA2NzMgMDAwMDAgbiAKMDAwMDAwMDczMiAwMDAwMCBuIAp0cmFpbGVyCjw8Ci9JRCAKWzw1OWM4MzJmOTc0Mzc1NzZhZjYwYmUyYTAyZDI3NThkNz48NTljODMyZjk3NDM3NTc2YWY2MGJlMmEwMmQyNzU4ZDc+XQolIFJlcG9ydExhYiBnZW5lcmF0ZWQgUERGIGRvY3VtZW50IC0tIGRpZ2VzdCAob3BlbnNvdXJjZSkKCi9JbmZvIDUgMCBSCi9Sb290IDQgMCBSCi9TaXplIDgKPj4Kc3RhcnR4cmVmCjE3MDgKJSVFT0YK';

const MUST_HAVES = `At least 2 years in a customer-facing role at a software or SaaS company
Experience looking after a group of customer accounts through renewal
Clear written communication with customers`;
const NICE_TO_HAVES = `HubSpot or Salesforce
Running customer onboarding or training
Working to renewal or upsell targets`;

const CANDIDATES = [
  { 'Candidate ID': 'CV-261201-A1F2', Date: '2026-12-01 10:02', Name: 'Jamie Rivera', Email: 'jamie.rivera@example.com', Role: 'Customer Success Manager', Source: 'Email', 'CV file': 'Jamie Rivera CV.pdf', Score: 82, 'Suggested stage': 'Suggested shortlist', 'Must-haves': '✓ 2+ years customer-facing at a software company\n✓ Accounts through renewal\n✓ Clear written communication', Strengths: 'Owns renewals for 45 accounts; built an onboarding checklist; daily HubSpot user', Gaps: 'No upsell targets mentioned', Reasons: 'Meets every must-have with clear evidence and two of three nice-to-haves.', 'Interview questions': 'Tell us about a renewal you saved. / How do you spot an account at risk? / Have you worked to upsell targets?', Status: 'Interview', 'Emailed status': 'New', 'Last emailed': '2026-12-01 10:30', 'Reviewer notes': 'Strong, invite' },
  { 'Candidate ID': 'CV-261202-B7C3', Date: '2026-12-02 14:40', Name: 'Alex Morgan', Email: 'alex.morgan@example.com', Role: 'Customer Success Manager', Source: 'Email', 'CV file': 'Alex Morgan - Resume.pdf', Score: 68, 'Suggested stage': 'Maybe', 'Must-haves': '✓ 2+ years customer-facing at a software company\n~ Accounts through renewal\n✓ Clear written communication', Strengths: 'Three years in SaaS support; trains new customers', Gaps: 'Renewal ownership not clear; no CRM named', Reasons: 'Solid SaaS customer experience, but the CV does not show owning renewals.', 'Interview questions': 'Have you been responsible for renewals? / Which CRM have you used? / Walk us through a training session you ran.', Status: 'Interview', 'Emailed status': 'Interview', 'Last emailed': '2026-12-03 09:10', 'Reviewer notes': 'Check renewal experience' },
  { 'Candidate ID': 'CV-261203-C9D4', Date: '2026-12-03 09:15', Name: 'Sam Lee', Email: 'sam.lee@example.com', Role: 'Customer Success Manager', Source: 'Email', 'CV file': 'SamLeeCV.pdf', Score: 35, 'Suggested stage': 'Review: must-have not shown', 'Must-haves': '✗ 2+ years customer-facing at a software company\n? Accounts through renewal\n✓ Clear written communication', Strengths: 'Strong retail customer service', Gaps: 'No software or B2B experience shown', Reasons: 'Customer-facing experience is in retail, not software.', 'Interview questions': '', Status: 'Not progressing', 'Emailed status': 'New', 'Last emailed': '2026-12-03 09:40', 'Reviewer notes': 'Not enough B2B' },
  { 'Candidate ID': 'CV-261210-D2E5', Date: '2026-12-10 16:22', Name: 'Chris Patel', Email: 'chris.patel@example.com', Role: 'Customer Success Manager', Source: 'Email', 'CV file': 'Chris Patel CV.pdf', Score: 74, 'Suggested stage': 'Suggested shortlist', 'Must-haves': '✓ 2+ years customer-facing at a software company\n✓ Accounts through renewal\n? Clear written communication', Strengths: 'Account manager at a payroll software firm', Gaps: 'Short CV, little detail on results', Reasons: 'Meets the must-haves on paper; detail is thin.', 'Interview questions': '', Status: 'New', 'Emailed status': '', 'Last emailed': '', 'Reviewer notes': '' },
  { 'Candidate ID': 'CV-261211-E4F6', Date: '2026-12-11 11:05', Name: 'Pat Kim', Email: 'pat.kim@example.com', Role: 'Customer Success Manager', Source: 'Referral', 'CV file': 'Pat Kim CV.pdf', Score: 88, 'Suggested stage': 'Suggested shortlist', 'Must-haves': '✓ all three', Strengths: 'Team lead for renewals', Gaps: '', Reasons: 'Strong match.', 'Interview questions': '', Status: 'Offer', 'Emailed status': 'Interview', 'Last emailed': '2026-12-11 12:00', 'Reviewer notes': 'Offer call booked' },
];
const ROLES = [
  { 'Role ID': 'R-07', Status: 'New', 'Job title': 'Customer Success Manager', Team: 'Customer Success', Location: 'Leeds office, 2 days a week; rest remote', 'Work pattern': 'Full time, flexible hours', Salary: 'GBP 38,000 to 44,000', 'Hiring manager email': 'priya.shah@example.com', 'About the role': 'Look after around 40 mid-market customers from onboarding to renewal, run training calls and be their voice in product discussions.', 'Must-haves': MUST_HAVES, 'Nice-to-haves': NICE_TO_HAVES, Benefits: '27 days holiday plus public holidays; pension; learning budget; enhanced parental leave', 'Closing date': '2027-01-15', Headline: '', 'Job post': '', 'Short post': '', 'Wording to check': '' },
  { 'Role ID': 'R-06', Status: 'Draft ready', 'Job title': 'Support Specialist', Team: 'Support', Location: 'Remote', 'Work pattern': 'Full time', Salary: 'GBP 27,000', 'Hiring manager email': 'dana.ward@example.com', 'About the role': 'Answer customer questions by email and chat.', 'Must-haves': 'Clear written English', 'Nice-to-haves': 'Zendesk', Benefits: 'Pension', 'Closing date': '2026-12-20', Headline: 'Help our customers get unstuck', 'Job post': 'x', 'Short post': 'x', 'Wording to check': '' },
];
const STAFF = [
  { Name: 'Chris Patel', Email: 'chris.patel@example.com', 'Manager email': 'priya.shah@example.com', Team: 'Customer Success', 'Annual allowance': 25 },
  { Name: 'Dana Ward', Email: 'dana.ward@example.com', 'Manager email': 'priya.shah@example.com', Team: 'Customer Success', 'Annual allowance': 25 },
  { Name: 'Priya Shah', Email: 'priya.shah@example.com', 'Manager email': 'you@example.com', Team: 'Customer Success', 'Annual allowance': 28 },
];
const LEAVE = [
  { 'Request ID': 'LV-260302-CP', Date: '2026-03-02 09:12', Name: 'Chris Patel', Email: 'chris.patel@example.com', Type: 'Annual leave', From: '2026-04-02', To: '2026-04-03', 'Working days': 2, Reason: '', 'Manager email': 'priya.shah@example.com', Status: 'Approved', 'Decided on': '2026-03-02 11:40' },
  { 'Request ID': 'LV-260615-CP', Date: '2026-06-15 14:30', Name: 'Chris Patel', Email: 'chris.patel@example.com', Type: 'Annual leave', From: '2026-08-10', To: '2026-08-21', 'Working days': 10, Reason: 'Summer holiday', 'Manager email': 'priya.shah@example.com', Status: 'Approved', 'Decided on': '2026-06-16 09:05' },
  { 'Request ID': 'LV-261120-DW', Date: '2026-11-20 10:00', Name: 'Dana Ward', Email: 'dana.ward@example.com', Type: 'Annual leave', From: '2026-12-22', To: '2026-12-24', 'Working days': 3, Reason: '', 'Manager email': 'priya.shah@example.com', Status: 'Approved', 'Decided on': '2026-11-20 15:20' },
];

const HOLIDAYS = '2026-12-25, 2026-12-28, 2027-01-01, 2027-03-26, 2027-03-29, 2027-05-03, 2027-05-31, 2027-08-30, 2027-12-27, 2027-12-28';

const CHECKLIST = `-14 | HR | Send the contract and collect right-to-work documents
-10 | IT | Order a laptop and set up email and accounts
-7 | Manager | Plan the first week and book intro meetings
-5 | Manager | Pick a buddy and tell the team who is joining
-3 | HR | Add to payroll and benefits
0 | Manager | Welcome on day one and show them around
0 | IT | Hand over the laptop and check logins and security set-up
4 | Manager | End-of-first-week check-in
30 | Manager | 30-day check-in and agree goals
85 | HR | Book the end-of-probation review`;

const STATUS_TEMPLATES = [
  ['msgNew', 'Hi {first_name},\n\nThanks for applying for the {role} role at {company}. We have your CV and a person on our team will read it. We aim to let everyone know where they stand, whatever the outcome.\n\nBest wishes,\n{sender}\n{company}'],
  ['msgInterview', 'Hi {first_name},\n\nThank you for your application for the {role} role. We would like to invite you to an interview.\n\nPlease pick a time that suits you here: {booking_link}\n\nIf none of the times work, just reply and we will find another.\n\nBest wishes,\n{sender}\n{company}'],
  ['msgOnHold', 'Hi {first_name},\n\nA quick update on your application for the {role} role: we are still reviewing applications and have not made a decision yet. We will be in touch as soon as we have news.\n\nThank you for your patience,\n{sender}\n{company}'],
  ['msgNotProgressing', 'Hi {first_name},\n\nThank you for applying for the {role} role at {company}, and for the time you put into your application.\n\nAfter careful review, we have decided not to take your application further this time. We know this is disappointing, and we wish you every success in your search.\n\nBest wishes,\n{sender}\n{company}'],
];

export default {
  id: 'recruiting-hr',
  sheets: SHEETS,
  examples: { Candidates: CANDIDATES, Roles: ROLES, Staff: STAFF, Leave: LEAVE },
  workflows: [
    {
      slug: '01-cv-screening-and-shortlist',
      name: 'CV screening and shortlist',
      summary: 'CVs that arrive by email are read against the must-haves you set, given a suggested score with reasons and interview questions, and added to your Candidates sheet. A person reviews every one: the AI never rejects anybody.',
      accounts: ['Gmail', 'Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks Gmail every minute for new emails with a PDF CV attached.',
      setup: [
        'The **New application email** trigger looks for unread emails matching `has:attachment filename:pdf {cv resume "curriculum vitae" application}`. Narrow it to your jobs inbox, for example `to:jobs@yourcompany.com`.',
        'In Settings, set **role**, **mustHaves** and **niceToHaves** (one per line). Write criteria about skills and experience only. Set **shortlistScore** (the suggested-shortlist line, out of 100) and **reviewerEmail**.',
        'Before the AI sees a CV, email addresses, phone numbers and lines such as date of birth, age, gender, nationality, marital status, religion and health are removed. The AI is also told to ignore and not infer protected characteristics. Check your local rules on automated screening and tell candidates how you use it.',
        'Every CV lands in Candidates with Status `New` and comes to the reviewer by email. The score and stage are suggestions: change **Status** yourself (`Interview`, `On hold`, `Not progressing`) and **Candidate status emails** lets the candidate know.',
      ],
      test: 'Click **Test workflow**. The sample is an application email with a real one-page CV attached: personal details are removed, the CV is scored against the sample criteria, added to Candidates and the review email reaches you.',
      build(f) {
        f.gmailTrigger('New application email', { q: 'has:attachment filename:pdf {cv resume "curriculum vitae" application}' });
        f.manual();
        f.code('Sample data', `// Example input, so you can test before connecting Gmail: an application email with a CV attached.\nreturn ${JSON.stringify([{
          json: { id: '18c3a1d07e55b2c9', threadId: '18c3a1d07e55b2c9', subject: 'Application: Customer Success Manager', date: '2026-12-14T08:41:00.000Z', from: { value: [{ address: 'jamie.rivera@example.com', name: 'Jamie Rivera' }], text: 'Jamie Rivera <jamie.rivera@example.com>' }, text: 'Hello, please find my CV attached for the Customer Success Manager role. Kind regards, Jamie' },
          binary: { attachment_0: { data: CV_PDF, mimeType: 'application/pdf', fileName: 'Jamie Rivera CV.pdf', fileExtension: 'pdf' } },
        }], null, 2)};`);
        f.settings([...BASE, ['role', 'Customer Success Manager'], ['mustHaves', MUST_HAVES], ['niceToHaves', NICE_TO_HAVES], ['shortlistScore', 70, 'number'], ['reviewerEmail', 'hiring@example.com'], ['maxChars', 20000, 'number']]);
        f.code('Find the CV', `${DATE_FN}
// Picks the PDF attachment (one named like a CV first) and keeps it as "cv".
const bin = $input.item.binary || {};
const pdfs = Object.keys(bin).filter(k => /pdf/i.test(bin[k].mimeType || '') || /\\.pdf$/i.test(bin[k].fileName || ''));
const key = pdfs.find(k => /cv|resume|résumé|curriculum/i.test(bin[k].fileName || '')) || pdfs[0];
const from = ($json.from && $json.from.value && $json.from.value[0]) || {};
const json = { emailId: $json.id || '', subject: $json.subject || '', fromEmail: String(from.address || '').toLowerCase(), fromName: from.name || '', received: stamp(), fileName: key ? (bin[key].fileName || 'cv.pdf') : '', hasPdf: !!key };
return key ? { json, binary: { cv: bin[key] } } : { json };`, { each: true });
        f.if('Has a CV?', [[ex('$json.hasPdf'), 'boolean:true']]);
        f.extractPdf('Read the CV text', { binary: 'cv', mock: CV_TEXT });
        f.code('Remove personal details', `// Removes contact details and personal characteristics before the AI sees the CV.
const meta = $('Find the CV').item.json;
const max = Number(${S('maxChars')}) || 20000;
const LABEL = /^\\s*(date of birth|d\\.?o\\.?b\\.?|birth ?date|born|age|aged|gender|sex|pronouns|nationality|citizenship|ethnicity|ethnic origin|race|religion|faith|marital status|civil status|children|dependants|dependents|disability|disabilities|health|medical|sexual orientation|pregnan\\w*|photo|photograph)\\b\\s*[:\\-–]/i;
const removed = new Set();
const lines = String($json.text || '').replace(/\\r/g, '').split('\\n').map(line => line.split(/\\s[|•·]\\s/).filter(seg => {
  const m = seg.match(LABEL) || seg.match(/^\\s*(born|aged)\\s+\\d/i);
  if (m) { removed.add(m[1].replace(/^./, c => c.toUpperCase())); return false; }
  return true;
}).join(' | '));
let text = lines.join('\\n')
  .replace(/[\\w.+-]+@[\\w-]+\\.[\\w.-]+/g, '[email]')
  .replace(/(\\+|\\b0)\\d[\\d\\s().-]{7,}\\d/g, m => (m.match(/\\d/g) || []).length >= 9 ? '[phone]' : m)
  .replace(/[ \\t]+/g, ' ').replace(/\\n{3,}/g, '\\n\\n').trim();
return { json: { ...meta, cvText: text.slice(0, max), chars: text.length, removed: [...removed] } };`, { each: true });
        f.if('Readable text?', [[ex('$json.chars'), 'number:gte', 200]]);
        f.ai('Screen against the criteria', {
          system: ex(`'You help the hiring team at ' + ${S('businessName')} + ' do a first-pass review of CVs against the criteria they set. You suggest; a person decides. Judge only job-related skills and experience shown in the CV. Ignore, and never infer or mention, age, date of birth, gender, ethnicity, race, nationality, religion or belief, marital or family status, pregnancy, disability, health or sexual orientation. Do not treat names, photos, graduation years, career breaks, addresses or the language a CV is written in as signals of anything. Never invent experience the CV does not show: if it is not there, say "unclear". Keep it short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Role: {{ $('Settings').first().json.role }}

Must-haves (one per line):
{{ $('Settings').first().json.mustHaves }}

Nice-to-haves (one per line):
{{ $('Settings').first().json.niceToHaves }}

CV (personal details removed):
"""
{{ $json.cvText }}
"""

Return JSON with these keys:
- candidate_name: the name at the top of the CV, or ""
- must_haves: one entry per must-have, each {"criterion": short version, "met": "yes", "partly", "no" or "unclear", "evidence": a few words from the CV, or ""}
- nice_to_haves: the same for each nice-to-have
- score: 0-100, a suggested match to the criteria only (must-haves weigh most)
- strengths: up to 3 short points
- gaps: up to 3 short points (things the CV does not show)
- reasons: 1-2 sentences explaining the score
- interview_questions: 3 questions that would test the gaps or check the evidence`,
          mock: JSON.stringify({ candidate_name: 'Jamie Rivera', must_haves: [{ criterion: '2+ years customer-facing at a software company', met: 'yes', evidence: 'Customer Success Manager, Brightlane Software, 2022 to present' }, { criterion: 'Accounts through renewal', met: 'yes', evidence: 'Manages 45 accounts and owns the renewal forecast' }, { criterion: 'Clear written communication', met: 'unclear', evidence: '' }], nice_to_haves: [{ criterion: 'HubSpot or Salesforce', met: 'yes', evidence: 'Works in HubSpot every day' }, { criterion: 'Onboarding or training', met: 'yes', evidence: 'Runs onboarding calls; wrote the team checklist' }, { criterion: 'Renewal or upsell targets', met: 'partly', evidence: 'Gross retention of 94%; no upsell target mentioned' }], score: 82, strengths: ['Owns renewals for 45 mid-market accounts', 'Built the onboarding checklist the team uses', 'Daily HubSpot user'], gaps: ['No upsell or expansion targets mentioned', 'Written communication not shown directly'], reasons: 'Meets the experience and renewal must-haves with clear evidence and matches most nice-to-haves. Written communication is not shown directly in the CV.', interview_questions: ['Tell us about an account at risk of not renewing and what you did.', 'Have you worked to upsell or expansion targets? How did you approach them?', 'Can you share an example of a customer email or guide you wrote?'] }),
        });
        f.code('Read the AI answer', parseAi('Screen against the criteria', 'Remove personal details', { candidate_name: '', must_haves: [], nice_to_haves: [], score: '', strengths: [], gaps: [], reasons: 'Not scored (the AI reply could not be read). Please read the CV.', interview_questions: [] }), { each: true });
        f.code('Suggested stage', `${DATE_FN}
// A suggestion for the reviewer, never a decision: nobody is rejected or contacted here.
const c = $json;
const min = Number(${S('shortlistScore')}) || 70;
const arr = a => Array.isArray(a) ? a : a ? [a] : [];
const score = c.ai_ok && c.score !== '' ? Math.max(0, Math.min(100, Math.round(Number(c.score) || 0))) : '';
const must = arr(c.must_haves), niceToHave = arr(c.nice_to_haves);
const met = m => String((m && m.met) || 'unclear').toLowerCase();
const notShown = must.filter(m => met(m) === 'no');
const stage = score === '' ? 'Read the CV (no AI score)' : notShown.length ? 'Review: must-have not shown' : score >= min ? 'Suggested shortlist' : score >= min - 20 ? 'Maybe' : 'Probably not a fit';
const mark = { yes: '✓', partly: '~', no: '✗', unclear: '?' };
const line = m => (mark[met(m)] || '?') + ' ' + (m.criterion || '') + (m.evidence ? ': ' + m.evidence : '');
const name = c.candidate_name || c.fromName || c.fromEmail;
const id = 'CV-' + todayISO.replace(/-/g, '').slice(2) + '-' + (String(c.emailId).replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase() || Math.random().toString(36).slice(2, 6).toUpperCase());
const role = ${S('role')};
const body = [
  name + ' applied for ' + role + '. Suggested score: ' + (score === '' ? 'none' : score + '/100') + ' · ' + stage,
  'This is an AI first-pass suggestion, not a decision. Please read the CV (it is in the original email) and decide yourself. Nobody has been rejected or contacted.',
  '',
  'Why: ' + (c.reasons || '-'),
  '',
  'Must-haves', ...must.map(m => '  ' + line(m)),
  '',
  'Nice-to-haves', ...niceToHave.map(m => '  ' + line(m)),
  '',
  'Strengths', ...arr(c.strengths).map(s => '- ' + s),
  '',
  'Gaps', ...(arr(c.gaps).length ? arr(c.gaps).map(s => '- ' + s) : ['- none noted']),
  '',
  'Questions for an interview', ...arr(c.interview_questions).map(s => '- ' + s),
  '',
  'Removed before the AI saw the CV: email, phone' + (c.removed.length ? ', ' + c.removed.join(', ').toLowerCase() : '') + '.',
  'Candidate ID ' + id + '. Change the Status in the Candidates tab to Interview, On hold or Not progressing, and Candidate status emails will let them know.',
].join('\\n');
return { json: { ...c, candidateId: id, name, scoreFinal: score, stage, mustText: must.map(line).join('\\n'), reviewSubject: 'CV to review: ' + name + ' · ' + role + ' · suggested ' + (score === '' ? '?' : score) + '/100 (' + stage + ')', reviewBody: body } };`, { each: true });
        f.code('Row for the sheet', `const c = $json;
const arr = a => Array.isArray(a) ? a : a ? [a] : [];
return { json: { 'Candidate ID': c.candidateId, Date: c.received, Name: c.name, Email: c.fromEmail, Role: ${S('role')}, Source: 'Email', 'CV file': c.fileName, Score: c.scoreFinal, 'Suggested stage': c.stage,
  'Must-haves': c.mustText, Strengths: arr(c.strengths).join('; '), Gaps: arr(c.gaps).join('; '), Reasons: c.reasons, 'Interview questions': arr(c.interview_questions).join(' / '),
  Status: 'New', 'Emailed status': '', 'Last emailed': '', 'Reviewer notes': '' } };`, { each: true });
        f.sheetAppend('Add to Candidates', 'Candidates');
        f.gmailSend('Send to the reviewer', { to: ex(S('reviewerEmail')), subject: ex(`$('Suggested stage').item.json.reviewSubject`), message: ex(`$('Suggested stage').item.json.reviewBody`) });
        f.gmailSend('Ask for a readable CV', {
          to: ex(S('reviewerEmail')),
          subject: ex(`'Could not read CV: ' + $('Remove personal details').item.json.fileName`),
          message: `=The CV "{{ $('Remove personal details').item.json.fileName }}" from {{ $('Remove personal details').item.json.fromName }} <{{ $('Remove personal details').item.json.fromEmail }}> has little or no text (it may be a scan or an image).

It has not been added to Candidates. Please read it yourself and add a row, or ask the candidate for a text PDF.`,
        });
        f.chain('New application email', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Find the CV', 'Has a CV?', 'Read the CV text', 'Remove personal details', 'Readable text?', 'Screen against the criteria', 'Read the AI answer', 'Suggested stage', 'Row for the sheet', 'Add to Candidates', 'Send to the reviewer');
        f.link('Readable text?', 'Ask for a readable CV', { out: 1 });
      },
    },
    {
      slug: '02-interview-reminders',
      name: 'Interview reminders',
      summary: 'Reads your Google Calendar every hour: candidates get a friendly reminder the day before their interview, and interviewers get a briefing an hour before with the candidate’s notes and suggested questions from your sheet.',
      accounts: ['Google Calendar', 'Google Sheets', 'Gmail'],
      trigger: 'Runs every hour.',
      setup: [
        'Book interviews in Google Calendar with **Interview** in the title, for example `Interview: Jamie Rivera (Customer Success Manager)`. Put the candidate in the description as `Candidate: Jamie Rivera, jamie@example.com` and invite the interviewers.',
        'Set **calendarId** (`primary` for your main calendar), **whatToBring** and **timezone** in Settings.',
        'Interviewer briefings pull the candidate’s row from the Candidates tab (matched on email): suggested score, strengths, gaps and interview questions.',
      ],
      test: 'Click **Test workflow**. It reminds candidates with an interview 23–24 hours from now and briefs interviewers 1–2 hours before. Create a test event at the right time (with a Candidates row for the same email) to see both fire.',
      build(f) {
        f.schedule('Every hour', '10 * * * *'); f.manual();
        f.settings([...BASE, ['calendarId', 'primary'], ['whatToBring', 'Please bring photo ID. For video interviews, test your camera and microphone beforehand.']]);
        const soon = h => new Date(Date.now() + h * 3600e3).toISOString();
        f.calendarEvents('Get the next day of events', {
          calendar: ex(S('calendarId')), after: ex('$now.toISO()'), before: ex(`$now.plus({ hours: 25 }).toISO()`),
          mock: [
            { summary: 'Interview: Jamie Rivera (Customer Success Manager)', location: 'Video call', hangoutLink: 'https://meet.example.com/abc-defg-hij', description: 'Candidate: Jamie Rivera, jamie.rivera@example.com', start: { dateTime: soon(23.5) }, end: { dateTime: soon(24.25) }, organizer: { email: 'you@example.com' }, attendees: [{ email: 'jamie.rivera@example.com' }, { email: 'priya.shah@example.com', displayName: 'Priya Shah' }, { email: 'you@example.com', displayName: 'Sam Carter', self: true }] },
            { summary: 'Interview: Alex Morgan (Customer Success Manager)', location: '1 Example Street, Leeds, meeting room 2', description: 'Candidate: Alex Morgan, alex.morgan@example.com', start: { dateTime: soon(1.5) }, end: { dateTime: soon(2.25) }, organizer: { email: 'you@example.com' }, attendees: [{ email: 'alex.morgan@example.com' }, { email: 'priya.shah@example.com', displayName: 'Priya Shah' }, { email: 'dana.ward@example.com', displayName: 'Dana Ward', responseStatus: 'accepted' }, { email: 'room2@example.com', resource: true }] },
            { summary: 'Team stand-up', start: { dateTime: soon(3) }, end: { dateTime: soon(3.25) } },
          ],
        });
        f.sheetRead('Read Candidates', 'Candidates', { mock: CANDIDATES });
        f.code('Who needs a reminder?', `${DATE_FN}
const candidates = {};
for (const { json: r } of $('Read Candidates').all()) if (r.Email) candidates[String(r.Email).trim().toLowerCase()] = r;
const s = $('Settings').first().json;
const out = [];
for (const { json: e } of $('Get the next day of events').all()) {
  if (!/interview/i.test(e.summary || '')) continue;
  const start = new Date((e.start && (e.start.dateTime || e.start.date)) || 0);
  const hours = (start - Date.now()) / 3600e3;
  const kind = hours >= 23 && hours < 24 ? 'candidate' : hours >= 1 && hours < 2 ? 'interviewers' : '';
  if (!kind) continue;
  const desc = String(e.description || '').replace(/<[^>]+>/g, ' ');
  const line = (desc.match(/candidate:\\s*([^\\n]+)/i) || [])[1] || '';
  const email = ((line.match(/[\\w.+-]+@[\\w-]+\\.[\\w.-]+/) || [])[0] || '').toLowerCase();
  const name = (line.split(',')[0] || '').trim() || (e.summary.match(/interview:?\\s*([^(]+)/i) || [])[1]?.trim() || 'the candidate';
  const role = (e.summary.match(/\\(([^)]+)\\)/) || [])[1] || '';
  const people = (e.attendees || []).filter(a => !a.resource && a.responseStatus !== 'declined' && String(a.email).toLowerCase() !== email);
  const panel = people.filter(a => !a.self).map(a => a.displayName || a.email);
  const when = start.toLocaleString('en-GB', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const where = [e.location, e.hangoutLink].filter(Boolean).join(' · ') || 'see the calendar invite';
  if (kind === 'candidate') {
    if (!validEmail(email)) continue;
    const first = name.split(' ')[0];
    out.push({ json: { kind, to: email, subject: 'Reminder: your interview with ' + s.businessName + ' tomorrow', message: 'Hi ' + first + ',\\n\\nA reminder of your interview' + (role ? ' for the ' + role + ' role' : '') + ' with ' + s.businessName + ' on ' + when + ' (' + tz + ' time).\\n\\nWhere: ' + where + (panel.length ? '\\nYou will meet: ' + panel.join(', ') : '') + '\\n\\n' + s.whatToBring + '\\n\\nIf you need to change the time, just reply to this email.\\n\\nBest wishes,\\n' + s.hrName + '\\n' + s.businessName } });
  } else {
    const to = people.map(a => a.email).filter(validEmail);
    if (!to.length && e.organizer && validEmail(e.organizer.email)) to.push(e.organizer.email);
    if (!to.length) continue;
    const c = candidates[email];
    const notes = c ? ['From the Candidates tab (' + c['Candidate ID'] + ', status ' + (c.Status || '?') + '):', 'Suggested score: ' + (c.Score || '?') + '/100 · ' + (c['Suggested stage'] || ''), 'Must-haves:\\n' + (c['Must-haves'] || '-'), 'Strengths: ' + (c.Strengths || '-'), 'Gaps: ' + (c.Gaps || '-'), 'Questions to ask: ' + (c['Interview questions'] || '-'), c['Reviewer notes'] ? 'Reviewer notes: ' + c['Reviewer notes'] : ''].filter(Boolean).join('\\n')
      : 'No row for ' + (email || 'this candidate') + ' in the Candidates tab.';
    out.push({ json: { kind, to: to.join(','), subject: 'Interview in about an hour: ' + name + (role ? ' (' + role + ')' : ''), message: 'Interview with ' + name + (role ? ' for ' + role : '') + ' at ' + start.toLocaleTimeString('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }) + '.\\nWhere: ' + where + '\\n\\n' + notes + '\\n\\nThe score and questions are an AI first-pass suggestion from the CV. Please judge the interview on the role’s criteria and your own notes.' } });
  }
}
return out;`);
        f.gmailSend('Send the reminder', { to: ex('$json.to'), subject: ex('$json.subject'), message: ex('$json.message') });
        f.chain('Every hour', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Get the next day of events', 'Read Candidates', 'Who needs a reminder?', 'Send the reminder');
      },
    },
    {
      slug: '03-candidate-status-emails',
      name: 'Candidate status emails',
      summary: 'Change a candidate’s Status in your sheet and they get the right email from your own templates: application received, interview invite with your booking link, on hold or not progressing. Every candidate hears back.',
      accounts: ['Google Sheets', 'Gmail'],
      trigger: 'Runs every hour on weekdays, 09:00 to 17:00.',
      setup: [
        'Works with the Candidates tab (filled by **CV screening and shortlist**, or by hand). Statuses it emails: `New`, `Interview`, `On hold` and `Not progressing` (`Rejected` counts as Not progressing). Other statuses, such as `Offer`, are left for you to handle personally.',
        'Edit the four templates in Settings. `{first_name}`, `{role}`, `{company}`, `{sender}` and `{booking_link}` are filled in. Set **bookingLink** to your scheduling page.',
        'Each candidate is emailed once per status: **Emailed status** records what they were last told. Leave **autoSend** off to get drafts first.',
      ],
      test: 'Paste the example rows from `sheet-template/examples/Candidates.csv` and click **Test workflow**. Jamie gets an interview invite, Sam a not-progressing email and Chris an application-received email (as Gmail drafts); Alex (already told) and Pat (Offer) are skipped.',
      build(f) {
        f.schedule('Weekdays 09:00-17:00', '0 9-17 * * 1-5'); f.manual();
        f.settings([...BASE, ['bookingLink', 'https://example.com/book-an-interview'], ['autoSend', false], ...STATUS_TEMPLATES]);
        f.sheetRead('Read Candidates', 'Candidates', { mock: CANDIDATES });
        f.code('Who needs an email?', `const s = $('Settings').first().json;
const norm = v => String(v || '').trim().toLowerCase().replace(/\\s+/g, ' ');
const alias = { received: 'new', applied: 'new', rejected: 'not progressing', unsuccessful: 'not progressing', 'on-hold': 'on hold' };
const tpl = {
  'new': [s.msgNew, 'Thanks for applying: {role}'],
  'interview': [s.msgInterview, 'Interview invitation: {role} at {company}'],
  'on hold': [s.msgOnHold, 'An update on your application: {role}'],
  'not progressing': [s.msgNotProgressing, 'Your application for {role}'],
};
const out = [];
for (const { json: c } of $input.all()) {
  const status = alias[norm(c.Status)] || norm(c.Status);
  const told = alias[norm(c['Emailed status'])] || norm(c['Emailed status']);
  if (!c['Candidate ID'] || !tpl[status] || !tpl[status][0] || status === told) continue;
  if (!/^[^@\\s,]+@[^@\\s,]+\\.[^@\\s,]+$/.test(String(c.Email || '').trim())) continue;
  const fill = t => String(t).replace(/\\{first_name\\}/g, String(c.Name || '').split(' ')[0] || 'there').replace(/\\{role\\}/g, c.Role || 'the').replace(/\\{company\\}/g, s.businessName).replace(/\\{sender\\}/g, s.hrName).replace(/\\{booking_link\\}/g, s.bookingLink);
  out.push({ json: { 'Candidate ID': c['Candidate ID'], to: String(c.Email).trim(), status: c.Status, subject: fill(tpl[status][1]), message: fill(tpl[status][0]) } });
}
return out;`);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Who needs an email?').item.json.to`), subject: ex(`$('Who needs an email?').item.json.subject`), message: ex(`$('Who needs an email?').item.json.message`) };
        f.gmailSend('Send the email', mail);
        f.gmailDraft('Save as draft', mail);
        f.code('Update for the sheet', `${DATE_FN}
const c = $('Who needs an email?').item.json;
return { json: { 'Candidate ID': c['Candidate ID'], 'Emailed status': c.status, 'Last emailed': stamp() } };`, { each: true });
        f.sheetUpdate('Record what was sent', 'Candidates', 'Candidate ID');
        f.chain('Weekdays 09:00-17:00', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Candidates', 'Who needs an email?', 'Send automatically?', 'Send the email', 'Update for the sheet', 'Record what was sent');
        f.link('Send automatically?', 'Save as draft', { out: 1 });
        f.link('Save as draft', 'Update for the sheet');
      },
    },
    {
      slug: '04-new-hire-onboarding-checklist',
      name: 'New hire onboarding checklist',
      summary: 'Add a new starter through a short form and their whole onboarding checklist is created in your sheet with due dates worked back from the start date. HR, IT and the manager each get their tasks, and a warm welcome email is drafted for the new hire.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your new-hire form posts to the workflow’s webhook URL.',
      setup: [
        'Point your internal form at the **New hire form** node’s Production URL. Fields it reads: name, personal_email, role, team, start_date (YYYY-MM-DD), manager_name, manager_email, location.',
        'Edit **checklist** in Settings: one task per line as `days from start | owner | task`, for example `-10 | IT | Order a laptop`. Owners `HR`, `IT` and `Manager` go to **hrEmail**, **itEmail** and the manager from the form; you can also put an email address as the owner.',
        'Due dates that fall on a weekend or one of your **publicHolidays** move to the working day before (or after, for tasks after the start date). Tasks already overdue are due today.',
        'Owners tick off tasks by writing `Yes` in **Done** in the Onboarding tab. Set **firstDayTime**, **officeAddress** and **whatToBring** for the welcome email, and leave **autoSendWelcome** off to check it as a draft first.',
      ],
      test: 'Click **Test workflow**. Jamie’s ten tasks are added to Onboarding with due dates, HR, IT and the manager each get one email with their tasks, and a welcome email is drafted in Gmail.',
      build(f) {
        f.webhook('New hire form', 'new-hire');
        f.manual(); f.sample([{ body: { name: 'Jamie Rivera', personal_email: 'jamie.rivera@example.com', role: 'Customer Success Manager', team: 'Customer Success', start_date: day(21), manager_name: 'Priya Shah', manager_email: 'priya.shah@example.com', location: 'Leeds office' } }]);
        f.settings([...BASE, ['itEmail', 'it@example.com'], ['officeAddress', '1 Example Street, Leeds'], ['firstDayTime', '09:30'], ['whatToBring', 'Photo ID and your bank details for payroll'], ['autoSendWelcome', false], ['publicHolidays', HOLIDAYS], ['checklist', CHECKLIST]]);
        f.code('Clean up the form', `${DATE_FN}
${PICK_FN}
const start = iso(toDay(pick('start_date', 'startDate', 'start')));
const name = pick('name', 'full_name');
return { json: { Date: stamp(), name, personalEmail: pick('personal_email', 'email').toLowerCase(), role: pick('role', 'job_title'), team: pick('team', 'department'),
  startDate: start, managerName: pick('manager_name', 'manager'), managerEmail: pick('manager_email').toLowerCase(), location: pick('location', 'office'),
  hireId: 'H-' + (start || todayISO).replace(/-/g, '').slice(2) + '-' + name.split(/\\s+/).map(w => w[0] || '').join('').toUpperCase() } };`, { each: true });
        f.code('Build the checklist', `${DATE_FN}
const h = $('Clean up the form').first().json;
const s = $('Settings').first().json;
if (!h.startDate) return [];
const owners = { hr: s.hrEmail, it: s.itEmail, manager: h.managerEmail };
// Due dates on a weekend or public holiday move to the working day before (tasks up to day one) or after.
const holidays = new Set(String(s.publicHolidays || '').split(/[,\\s]+/).map(d => iso(toDay(d))).filter(Boolean));
const workday = (d, back) => { let t = toDay(d); for (let i = 0; i < 10; i++) { const w = new Date(t).getUTCDay(); if (w !== 0 && w !== 6 && !holidays.has(iso(t))) break; t += (back ? -1 : 1) * 864e5; } return iso(t); };
const out = [];
for (const raw of String(s.checklist || '').split('\\n')) {
  const parts = raw.split('|').map(x => x.trim());
  if (parts.length < 3 || isNaN(Number(parts[0]))) continue;
  const offset = Number(parts[0]);
  const owner = parts[1];
  let due = workday(addDays(h.startDate, offset), offset <= 0);
  const late = daysUntil(due) < 0;
  if (late) due = todayISO;
  const ownerEmail = validEmail(owner) ? owner : owners[owner.toLowerCase()] || s.hrEmail;
  out.push({ json: { hireId: h.hireId, name: h.name, role: h.role, startDate: h.startDate, task: parts.slice(2).join(' | '), owner, ownerEmail, due, late } });
}
return out;`);
        f.code('Rows for the sheet', `return $input.all().map(({ json: t }) => ({ json: { 'Hire ID': t.hireId, 'New hire': t.name, Role: t.role, 'Start date': t.startDate, Task: t.task, Owner: t.owner, 'Owner email': t.ownerEmail, Due: t.due, Done: '' } }));`);
        f.sheetAppend('Add to Onboarding', 'Onboarding');
        f.code('Group tasks by owner', `${DATE_FN}
const h = $('Clean up the form').first().json;
const groups = {};
for (const { json: t } of $('Build the checklist').all()) (groups[t.ownerEmail] ||= []).push(t);
return Object.entries(groups).map(([to, tasks]) => ({ json: { to,
  subject: 'Onboarding: ' + h.name + ' starts ' + nice(h.startDate) + ' · ' + tasks.length + ' task' + (tasks.length === 1 ? '' : 's') + ' for you',
  message: h.name + ' joins as ' + h.role + (h.team ? ' (' + h.team + ')' : '') + ' on ' + nice(h.startDate) + (h.managerName ? ', reporting to ' + h.managerName : '') + '.\\n\\nYour tasks:\\n'
    + tasks.sort((a, b) => a.due.localeCompare(b.due)).map(t => '- ' + nice(t.due) + ': ' + t.task + (t.late ? ' (overdue: the start date is close)' : '')).join('\\n')
    + '\\n\\nWrite Yes in the Done column of the Onboarding tab (Hire ID ' + h.hireId + ') when each one is finished.' } }));`);
        f.gmailSend('Email each owner', { to: ex('$json.to'), subject: ex('$json.subject'), message: ex('$json.message') });
        f.ai('Write the welcome email', {
          system: ex(`'You write warm, short welcome emails to new starters at ' + ${S('businessName')} + '. Use only the facts given. Never promise pay, benefits, equipment or anything not listed. Plain, friendly British English. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=New starter: {{ $json.name }}
Role: {{ $json.role }}{{ $json.team ? ' in the ' + $json.team + ' team' : '' }}
Start date: {{ $json.startDate }}
First day: arrive at {{ $('Settings').first().json.firstDayTime }}, {{ $json.location }}, {{ $('Settings').first().json.officeAddress }}
Ask for: {{ $json.managerName || $('Settings').first().json.hrName }}
Bring: {{ $('Settings').first().json.whatToBring }}
Signed by: {{ $('Settings').first().json.hrName }}, {{ $('Settings').first().json.businessName }}

Return JSON with:
- subject: short and friendly
- body: under 150 words. Welcome them by first name, give the first-day time and place, who to ask for and what to bring, say a little about what the first week will involve in general terms (meeting the team, getting set up), invite questions by reply, sign off.`,
          mock: JSON.stringify({ subject: 'Welcome to Your Company, Jamie', body: 'Hi Jamie,\n\nWe are really pleased you are joining us as Customer Success Manager in the Customer Success team.\n\nOn your first day, please arrive at 09:30 at our Leeds office, 1 Example Street, and ask for Priya Shah, your manager. Please bring photo ID and your bank details for payroll.\n\nYour first week is mostly about meeting the team, getting set up and finding your feet, so there is no need to prepare anything else.\n\nIf you have any questions before you start, just reply to this email.\n\nSee you soon,\nSam Carter\nYour Company' }),
        });
        f.code('Read the AI answer', parseAi('Write the welcome email', 'Clean up the form', { subject: 'Welcome to the team', body: '' }), { each: true });
        f.if('Welcome email ready?', [[ex('$json.personalEmail'), 'string:notEmpty'], [ex('$json.body'), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(S('autoSendWelcome')), 'boolean:true']]);
        const welcome = { to: ex(`$('Read the AI answer').item.json.personalEmail`), subject: ex(`$('Read the AI answer').item.json.subject`), message: ex(`$('Read the AI answer').item.json.body`) };
        f.gmailSend('Send the welcome', welcome);
        f.gmailDraft('Draft the welcome', welcome);
        f.chain('New hire form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Clean up the form', 'Build the checklist', 'Rows for the sheet', 'Add to Onboarding', 'Group tasks by owner', 'Email each owner');
        f.chain('Clean up the form', 'Write the welcome email', 'Read the AI answer', 'Welcome email ready?', 'Send automatically?', 'Send the welcome');
        f.link('Send automatically?', 'Draft the welcome', { out: 1 });
      },
    },
    {
      slug: '05-leave-request-approval',
      name: 'Leave request approval',
      summary: 'Leave requests from a simple form are checked for working days, remaining allowance and who else in the team is off, then sent to the manager with Approve and Decline buttons. The decision is logged, the employee is told and approved leave goes on the team calendar.',
      accounts: ['Google Sheets', 'Gmail', 'Google Calendar'],
      trigger: 'Your leave request form posts to the workflow’s webhook URL.',
      setup: [
        'Point your form at the **Leave request form** node’s Production URL. Fields it reads: name, email, type (for example Annual leave, Sick, Unpaid), from, to (YYYY-MM-DD), half_day (yes for a single half day), reason.',
        'List your people in the **Staff** tab with their manager’s email, team and **Annual allowance** (days). Anyone not listed goes to **hrEmail** with the default allowance.',
        'Set **publicHolidays** (YYYY-MM-DD, comma-separated) and **leaveYearStart** (MM-DD) in Settings. Only **Annual leave** counts against the allowance.',
        'The manager gets an email with **Approve** and **Decline** buttons; the workflow waits up to **waitDays** for an answer (your n8n must be reachable from the internet for the buttons to work). If nobody answers, HR is told.',
        'Approved leave is added to **teamCalendarId** as an all-day event that shows you as free, so it doesn’t block meetings.',
      ],
      test: 'Click **Test workflow**. Chris asks for 21 December to 4 January: weekends and the bank holidays are left out (8 working days), his remaining allowance and Dana’s overlapping leave are shown, and his manager’s approval request is sent. In n8n the run then waits for the button; the decision updates the sheet, the calendar and Chris.',
      build(f) {
        f.webhook('Leave request form', 'leave-request');
        f.manual(); f.sample([{ body: { name: 'Chris Patel', email: 'chris.patel@example.com', type: 'Annual leave', from: '2026-12-21', to: '2027-01-04', half_day: '', reason: 'Visiting family over the holidays' } }]);
        f.settings([...BASE, ['defaultAllowance', 25, 'number'], ['leaveYearStart', '01-01'], ['publicHolidays', HOLIDAYS], ['teamCalendarId', 'primary'], ['waitDays', 5, 'number']]);
        f.code('Work out the days', `${DATE_FN}
${PICK_FN}
const holidays = new Set(String(${S('publicHolidays')} || '').split(/[,\\s]+/).map(d => iso(toDay(d))).filter(Boolean));
let from = iso(toDay(pick('from', 'start', 'from_date'))), to = iso(toDay(pick('to', 'end', 'to_date'))) || from;
const problems = [];
if (!from) problems.push('No valid start date.');
if (from && to < from) { problems.push('The end date was before the start date, so they were swapped.'); [from, to] = [to, from]; }
const days = [];
for (let t = toDay(from); from && t <= toDay(to) && days.length < 400; t += 864e5) { const w = new Date(t).getUTCDay(); if (w !== 0 && w !== 6 && !holidays.has(iso(t))) days.push(iso(t)); }
const half = /^(y|yes|true|1|half)/i.test(pick('half_day', 'halfDay')) && days.length === 1;
if (from && daysUntil(from) < 0) problems.push('The leave starts in the past.');
if (from && !days.length) problems.push('There are no working days in these dates.');
const name = pick('name', 'full_name');
return { json: { Date: stamp(), name, email: pick('email').toLowerCase(), type: pick('type', 'leave_type') || 'Annual leave', from, to, days, workingDays: half ? 0.5 : days.length, half, reason: pick('reason', 'notes'), problems,
  requestId: 'LV-' + todayISO.replace(/-/g, '').slice(2) + '-' + name.split(/\\s+/).map(w => w[0] || '').join('').toUpperCase() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase() } };`, { each: true });
        f.sheetRead('Read Staff', 'Staff', { mock: STAFF });
        f.sheetRead('Read Leave', 'Leave', { mock: LEAVE });
        f.code('Check allowance and overlaps', `${DATE_FN}
const r = $('Work out the days').first().json;
const s = $('Settings').first().json;
const holidays = new Set(String(s.publicHolidays || '').split(/[,\\s]+/).map(d => iso(toDay(d))).filter(Boolean));
const [ym, yd] = String(s.leaveYearStart || '01-01').split('-').map(Number);
const leaveYear = d => { const t = toDay(d), y = new Date(t).getUTCFullYear(); return t < Date.UTC(y, (ym || 1) - 1, yd || 1) ? y - 1 : y; };
const span = (a, b) => { const out = []; for (let t = toDay(a); !isNaN(t) && t <= toDay(b || a) && out.length < 400; t += 864e5) { const w = new Date(t).getUTCDay(); if (w !== 0 && w !== 6 && !holidays.has(iso(t))) out.push(iso(t)); } return out; };
const staff = $('Read Staff').all().map(i => i.json);
const me = staff.find(p => String(p.Email || '').trim().toLowerCase() === r.email) || {};
const team = String(me.Team || '').trim().toLowerCase();
const allowance = Number(me['Annual allowance']) || Number(s.defaultAllowance) || 25;
const managerEmail = validEmail(me['Manager email']) ? String(me['Manager email']).trim() : s.hrEmail;
const rows = $('Read Leave').all().map(i => i.json).filter(l => l['Request ID']);
const isAnnual = t => /annual|holiday|vacation/i.test(String(t || ''));
// Days used per leave year (approved annual leave only).
const used = {};
for (const l of rows) {
  if (String(l.Email || '').trim().toLowerCase() !== r.email || !/approved/i.test(l.Status || '') || !isAnnual(l.Type)) continue;
  const d = span(l.From, l.To);
  if (d.length === 1 && Number(l['Working days']) === 0.5) { used[leaveYear(d[0])] = (used[leaveYear(d[0])] || 0) + 0.5; continue; }
  for (const x of d) used[leaveYear(x)] = (used[leaveYear(x)] || 0) + 1;
}
const asked = {};
for (const x of r.days) asked[leaveYear(x)] = (asked[leaveYear(x)] || 0) + (r.half ? 0.5 : 1);
const balance = Object.keys(asked).sort().map(y => ({ year: y, used: used[y] || 0, asked: asked[y], left: allowance - (used[y] || 0) - asked[y] }));
const problems = [...r.problems];
if (isAnnual(r.type)) for (const b of balance) if (b.left < 0) problems.push('This takes them ' + (-b.left) + ' day' + (b.left === -1 ? '' : 's') + ' over their allowance for the leave year starting ' + b.year + '.');
// Others in the same team (or with the same manager) off at the same time.
const sameTeam = new Set(staff.filter(p => (team && String(p.Team || '').trim().toLowerCase() === team) || String(p['Manager email'] || '').toLowerCase() === managerEmail.toLowerCase()).map(p => String(p.Email || '').trim().toLowerCase()));
const overlaps = rows.filter(l => String(l.Email || '').trim().toLowerCase() !== r.email && sameTeam.has(String(l.Email || '').trim().toLowerCase()) && /approved|pending/i.test(l.Status || '')
  && toDay(l.From) <= toDay(r.to) && toDay(l.To || l.From) >= toDay(r.from)).map(l => l.Name + ' (' + l.Status + ', ' + nice(l.From) + ' to ' + nice(l.To || l.From) + ')');
const first = r.name.split(' ')[0];
const message = [
  r.name + ' has asked for ' + r.type.toLowerCase() + '.',
  '',
  'Dates: ' + nice(r.from) + ' to ' + nice(r.to) + ' (' + r.workingDays + ' working day' + (r.workingDays === 1 ? '' : 's') + '; weekends and public holidays left out)',
  'Reason: ' + (r.reason || 'not given'),
  isAnnual(r.type) ? 'Allowance (' + allowance + ' days a year): ' + balance.map(b => 'leave year ' + b.year + ': ' + b.used + ' used, ' + b.asked + ' asked, ' + b.left + ' left after this').join('; ') : 'Not counted against annual leave.',
  'Also off in the team: ' + (overlaps.length ? overlaps.join('; ') : 'nobody'),
  ...(problems.length ? ['', 'Please note:', ...problems.map(p => '- ' + p)] : []),
  '',
  'Please approve or decline using the buttons below. ' + first + ' will be told straight away.',
].join('\\n');
return [{ json: { ...r, managerEmail, allowance, balance, overlaps, problems, approvalSubject: 'Leave request: ' + r.name + ', ' + nice(r.from) + ' to ' + nice(r.to) + ' (' + r.workingDays + ' days)', approvalMessage: message } }];`);
        f.code('Row for the sheet', `const r = $json;
return { json: { 'Request ID': r.requestId, Date: r.Date, Name: r.name, Email: r.email, Type: r.type, From: r.from, To: r.to, 'Working days': r.workingDays, Reason: r.reason, 'Manager email': r.managerEmail, Status: 'Pending', 'Decided on': '' } };`, { each: true });
        f.sheetAppend('Add to Leave', 'Leave');
        f.raw('Ask the manager', 'n8n-nodes-base.gmail', 2.1, {
          operation: 'sendAndWait',
          sendTo: ex(`$('Check allowance and overlaps').first().json.managerEmail`),
          subject: ex(`$('Check allowance and overlaps').first().json.approvalSubject`),
          message: ex(`$('Check allowance and overlaps').first().json.approvalMessage`),
          responseType: 'approval',
          approvalOptions: { values: { approvalType: 'double', approveLabel: 'Approve', disapproveLabel: 'Decline' } },
          options: { limitWaitTime: { values: { limitType: 'afterTimeInterval', resumeAmount: ex(S('waitDays')), resumeUnit: 'days' } }, appendAttribution: false },
        }, { external: true, webhookId: uuid('recruiting-hr/leave-approval'), mock: { output: { data: { approved: true } } } });
        f.code('Read the decision', `${DATE_FN}
const r = $('Check allowance and overlaps').first().json;
const approved = $json.data ? $json.data.approved : undefined;
const status = approved === true ? 'Approved' : approved === false ? 'Declined' : 'No reply';
const first = r.name.split(' ')[0];
const dates = nice(r.from) + ' to ' + nice(r.to) + ' (' + r.workingDays + ' working day' + (r.workingDays === 1 ? '' : 's') + ')';
const text = {
  Approved: 'Hi ' + first + ',\\n\\nGood news: your ' + r.type.toLowerCase() + ' from ' + dates + ' has been approved. It has been added to the team calendar.\\n\\nEnjoy the time off.\\n' + ${S('hrName')},
  Declined: 'Hi ' + first + ',\\n\\nYour ' + r.type.toLowerCase() + ' request for ' + dates + ' was not approved this time. Please talk to your manager about it, or about other dates that might work.\\n\\n' + ${S('hrName')},
  'No reply': 'Hi ' + first + ',\\n\\nYour ' + r.type.toLowerCase() + ' request for ' + dates + ' has not had a decision yet. HR has been told and will follow it up with your manager.\\n\\n' + ${S('hrName')},
}[status];
// All-day events end the day after the last day.
return { json: { ...r, status, decidedOn: stamp(), employeeSubject: r.type + ' ' + status.toLowerCase() + ': ' + nice(r.from) + ' to ' + nice(r.to), employeeMessage: text, calendarEnd: addDays(r.to, 1) } };`, { each: true });
        f.code('Update for the sheet', `const d = $json;
return { json: { 'Request ID': d.requestId, Status: d.status, 'Decided on': d.decidedOn } };`, { each: true });
        f.sheetUpdate('Update the request', 'Leave', 'Request ID');
        f.if('Approved?', [[ex(`$('Read the decision').item.json.status`), 'string:equals', 'Approved']]);
        f.raw('Add to the team calendar', 'n8n-nodes-base.googleCalendar', 1.3, {
          operation: 'create',
          calendar: { __rl: true, value: ex(S('teamCalendarId')), mode: 'id' },
          start: ex(`$('Read the decision').item.json.from + 'T00:00:00'`),
          end: ex(`$('Read the decision').item.json.calendarEnd + 'T00:00:00'`),
          additionalFields: { allday: 'yes', showMeAs: 'transparent', summary: ex(`$('Read the decision').item.json.name + ': ' + $('Read the decision').item.json.type`), description: ex(`'Approved leave, ' + $('Read the decision').item.json.workingDays + ' working days. Request ' + $('Read the decision').item.json.requestId`) },
        }, { external: true });
        f.if('Has an email?', [[ex(`$('Read the decision').item.json.email`), 'string:notEmpty']]);
        f.gmailSend('Tell the employee', { to: ex(`$('Read the decision').item.json.email`), subject: ex(`$('Read the decision').item.json.employeeSubject`), message: ex(`$('Read the decision').item.json.employeeMessage`) });
        f.if('No reply?', [[ex(`$('Read the decision').item.json.status`), 'string:equals', 'No reply']]);
        f.gmailSend('Tell HR', {
          to: ex(S('hrEmail')),
          subject: ex(`'No decision on leave request: ' + $('Read the decision').item.json.name`),
          message: `={{ $('Read the decision').item.json.managerEmail }} did not answer the leave request from {{ $('Read the decision').item.json.name }} within {{ $('Settings').first().json.waitDays }} days.

{{ $('Read the decision').item.json.approvalMessage }}

The request ({{ $('Read the decision').item.json.requestId }}) is marked "No reply" in the Leave tab. Please follow it up and update the Status by hand.`,
        });
        f.chain('Leave request form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Work out the days', 'Read Staff', 'Read Leave', 'Check allowance and overlaps', 'Row for the sheet', 'Add to Leave', 'Ask the manager', 'Read the decision', 'Update for the sheet', 'Update the request', 'Approved?', 'Add to the team calendar', 'Has an email?', 'Tell the employee', 'No reply?', 'Tell HR');
        f.link('Approved?', 'Has an email?', { out: 1 });
        f.link('Has an email?', 'No reply?', { out: 1 });
      },
    },
    {
      slug: '06-job-post-writer',
      name: 'Job post writer',
      summary: 'Add a role to your Roles sheet with the facts (pay, location, must-haves, benefits) and a clear, inclusive job post and a short social post are written back next to it, with any wording worth a second look flagged.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every hour (and on demand) and picks up rows with Status = New.',
      setup: [
        'In the Roles tab, add a row with the facts (job title, team, location, work pattern, salary, about the role, must-haves, nice-to-haves, benefits, closing date, hiring manager email) and set **Status** to `New`.',
        'Set **aboutCompany** and **tone** in Settings. The post uses only what is in the row and Settings: no invented benefits or pay.',
        'After writing, the post is scanned for words that can put people off or suggest an age or gender preference (for example "young", "digital native", "rockstar", "native speaker"). Anything found is listed in **Wording to check** for a person to decide on.',
        'The hiring manager gets an email when the draft is ready. Status becomes `Draft ready`; change it to anything else once published.',
      ],
      test: 'Add a role with Status `New` (or paste the Customer Success Manager row from `sheet-template/examples/Roles.csv`) and click **Test workflow**. The row gets its headline, job post and short post, one word is flagged for a second look, and the hiring manager is emailed.',
      build(f) {
        f.schedule('Every hour', '20 * * * *'); f.manual();
        f.settings([...BASE, ['aboutCompany', 'Your Company makes reporting software used by small businesses. We are a team of 30, mostly in Leeds, and we care about doing good work at a sustainable pace.'], ['tone', 'warm, plain and specific']]);
        f.sheetRead('Read Roles', 'Roles', { mock: ROLES });
        f.code('New roles only', `return $input.all().filter(i => String(i.json.Status || '').trim().toLowerCase() === 'new' && i.json['Job title']);`);
        f.ai('Write the job post', {
          system: ex(`'You write job adverts for ' + ${S('businessName')} + '. Tone: ' + ${S('tone')} + '. Use only the facts given: never invent pay, benefits, perks, team size or requirements. Write inclusively: use "you" and "we", gender-neutral words, no age-related words (such as young, energetic, digital native, recent graduate), no jargon like rockstar or ninja, and do not ask for "native" language skills. Keep must-haves exactly as the short list given. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=About us: {{ $('Settings').first().json.aboutCompany }}

Role: {{ $json['Job title'] }} ({{ $json.Team }})
Location: {{ $json.Location }} · {{ $json['Work pattern'] }}
Salary: {{ $json.Salary || 'not given' }}
About the role: {{ $json['About the role'] }}
Must-haves:
{{ $json['Must-haves'] }}
Nice-to-haves:
{{ $json['Nice-to-haves'] }}
Benefits: {{ $json.Benefits || 'not given' }}
Closing date: {{ $json['Closing date'] || 'not given' }}

Return JSON with:
- headline: under 70 characters, says what the job is
- job_post: 250-400 words of plain text with short headings: About us, The role, What you'll do (4-6 bullets), What you'll need (the must-haves), Nice to have, What we offer (pay, location and benefits as given), How to apply (mention the closing date if given). Add one line inviting people to apply even if they don't meet every nice-to-have.
- short_post: under 500 characters for LinkedIn or other social, with the job title, location, salary if given and a call to apply`,
          mock: JSON.stringify({ headline: 'Customer Success Manager, Leeds (hybrid), GBP 38-44k', job_post: "About us\nYour Company makes reporting software used by small businesses. We are a team of 30, mostly in Leeds, and we care about doing good work at a sustainable pace.\n\nThe role\nYou'll look after around 40 mid-market customers from onboarding to renewal, run training calls and bring their feedback into product discussions.\n\nWhat you'll do\n- Be the main contact for your customers after they sign\n- Run onboarding and training calls\n- Spot accounts at risk early and help them get value\n- Own renewals for your accounts\n- Share what customers need with our product team\n\nWhat you'll need\n- At least 2 years in a customer-facing role at a software or SaaS company\n- Experience looking after a group of customer accounts through renewal\n- Clear written communication with customers\n\nNice to have\n- HubSpot or Salesforce\n- Running customer onboarding or training\n- Working to renewal or upsell targets\nIf you don't tick every nice-to-have, we'd still like to hear from you.\n\nWhat we offer\nGBP 38,000 to 44,000. Full time with flexible hours, in our Leeds office 2 days a week and remote the rest. 27 days holiday plus public holidays, pension, a learning budget and enhanced parental leave.\n\nHow to apply\nSend your CV and a few lines on why the role interests you by 15 January 2027.", short_post: "We're hiring a Customer Success Manager in Leeds (hybrid, 2 days in the office), GBP 38-44k. Looking for an energetic person to look after around 40 customers from onboarding to renewal. Flexible hours, 27 days holiday and a learning budget. Apply by 15 January." }),
        });
        f.code('Read the AI answer', parseAi('Write the job post', 'New roles only', { headline: '', job_post: '', short_post: '' }), { each: true });
        f.code('Check the wording', `// Flags wording for a person to look at. It changes nothing by itself.
const r = $json;
const WORDS = ['young', 'youthful', 'energetic', 'digital native', 'recent graduate', 'fresh graduate', 'new graduate', 'native english', 'native speaker', 'mother tongue', 'rockstar', 'rock star', 'ninja', 'guru', 'wizard', 'aggressive', 'dominant', 'manpower', 'salesman', 'chairman', 'he/she', 'he or she', 'his/her', 'culture fit', 'able-bodied', 'work hard play hard', 'mature', 'overqualified', 'clean-shaven'];
const text = (r.headline + '\\n' + r.job_post + '\\n' + r.short_post).toLowerCase();
const found = WORDS.filter(w => new RegExp('(^|[^a-z])' + w.replace(/[.*+?^\${}()|[\\]\\\\/]/g, '\\\\$&') + '([^a-z]|$)').test(text));
const notes = found.map(w => '"' + w + '"');
if (!String(r.Salary || '').trim()) notes.push('no salary given: consider adding a range');
if (String(r['Must-haves'] || '').split('\\n').filter(x => x.trim()).length > 6) notes.push('long must-have list: could some be nice-to-haves?');
return { json: { ...r, wording: notes.join('; ') } };`, { each: true });
        f.code('Copy for the sheet', `const r = $json;
return { json: { 'Role ID': r['Role ID'], Headline: r.headline, 'Job post': r.job_post, 'Short post': r.short_post, 'Wording to check': r.wording || 'nothing flagged', Status: r.ai_ok && r.job_post ? 'Draft ready' : 'New' } };`, { each: true });
        f.sheetUpdate('Save the draft', 'Roles', 'Role ID');
        f.if('Draft written?', [[ex(`$('Check the wording').item.json.job_post`), 'string:notEmpty']]);
        f.gmailSend('Tell the hiring manager', {
          to: ex(`/@/.test($('Check the wording').item.json['Hiring manager email'] || '') ? $('Check the wording').item.json['Hiring manager email'] : $('Settings').first().json.hrEmail`),
          subject: ex(`'Job post draft ready: ' + $('Check the wording').item.json['Job title']`),
          message: `=The draft job post for {{ $('Check the wording').item.json['Job title'] }} ({{ $('Check the wording').item.json['Role ID'] }}) is in the Roles tab.

Wording to check: {{ $('Check the wording').item.json.wording || 'nothing flagged' }}

{{ $('Check the wording').item.json.headline }}

{{ $('Check the wording').item.json.job_post }}

Short post:
{{ $('Check the wording').item.json.short_post }}

Please read it through, check the facts and make any changes in the sheet before it is published.`,
        });
        f.chain('Every hour', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Roles', 'New roles only', 'Write the job post', 'Read the AI answer', 'Check the wording', 'Copy for the sheet', 'Save the draft', 'Draft written?', 'Tell the hiring manager');
      },
    },
  ],
};
