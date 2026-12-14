// Legal & Compliance pack: 6 workflows. Four share one Google Sheet (tabs: Contracts, Matters, Document requests, NDAs).
// Every AI step writes a first-pass summary or flag list for a qualified person to check. Nothing here gives legal advice,
// and nothing is sent to a client or the other side without a person choosing to (drafts by default).
import { S, ex, parseAi } from '../lib/n8n.mjs';

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['businessName', 'Your Firm'],
  ['ownerName', 'Alex Kerr'],
  ['ownerEmail', 'you@example.com'],
  ['timezone', 'Europe/London'],
];

// Date helpers pasted into Code nodes. Dates in the sheet can be YYYY-MM-DD, DD/MM/YYYY or "31 March 2027".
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

// A day relative to when the pack is built (keeps the test data current).
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

export const SHEETS = {
  Contracts: ['Contract ID', 'Date received', 'Title', 'Type', 'Counterparty', 'From', 'File', 'Start date', 'End date', 'Auto-renews', 'Notice period (days)', 'Notice deadline', 'Value', 'Payment terms', 'Governing law', 'Key obligations', 'Risks', 'Risk level', 'Summary', 'Questions for reviewer', 'Owner', 'Status', 'Reminders sent', 'Checked by'],
  Matters: ['Matter ID', 'Date', 'Client name', 'Client email', 'Client phone', 'Company', 'Matter type', 'Description', 'Other parties', 'Key dates', 'Urgency', 'Summary', 'Missing information', 'Possible conflicts', 'Conflict check', 'Status', 'Responsible'],
  'Document requests': ['Request ID', 'Matter ID', 'Client name', 'Client email', 'Document', 'Requested on', 'Due date', 'Status', 'Last chased', 'Chases', 'Notes'],
  NDAs: ['NDA ID', 'Date', 'Requested by', 'Requester email', 'Counterparty', 'Counterparty contact', 'Type', 'Purpose', 'Term (years)', 'Governing law', 'Flags', 'Needs legal review', 'Status'],
};

// ---- sample data ---------------------------------------------------------------------------------
// The sample contract and the PDF below hold the same text. The PDF is a real one-page file, so the
// "Test workflow" run in n8n reads it like an emailed contract.
const CONTRACT_TEXT = `SERVICES AGREEMENT
This agreement is dated 1 April 2026 and is made between Northwind Analytics Ltd (the Supplier) and Your Firm Ltd (the Customer).
1. Services. The Supplier will provide its hosted reporting software and email support as described in Schedule 1.
2. Term. This agreement starts on 1 April 2026 and runs for an initial term of 12 months. It then renews automatically for further 12-month terms unless either party gives at least 60 days' written notice before the end of the current term.
3. Fees. The Customer will pay GBP 2,400 per month, invoiced monthly in advance and payable within 30 days. The Supplier may increase the fees by up to 8% at each renewal.
4. Liability. The Supplier's total liability under this agreement is limited to the fees paid in the 3 months before the claim.
5. Data. The Supplier processes Customer personal data as a processor. The Supplier may appoint sub-processors without notice to the Customer.
6. Termination. Either party may end this agreement if the other commits a material breach that is not fixed within 30 days of notice. The Customer may not end this agreement for convenience during a term.
7. Governing law. This agreement is governed by the laws of England and Wales.
Signed for the Supplier: R. Hale, Director. Signed for the Customer: (unsigned)`;
const CONTRACT_PDF = 'JVBERi0xLjMKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSCj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIC9OYW1lIC9GMSAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL0NvbnRlbnRzIDcgMCBSIC9NZWRpYUJveCBbIDAgMCA1OTUuMjc1NiA4NDEuODg5OCBdIC9QYXJlbnQgNiAwIFIgL1Jlc291cmNlcyA8PAovRm9udCAxIDAgUiAvUHJvY1NldCBbIC9QREYgL1RleHQgL0ltYWdlQiAvSW1hZ2VDIC9JbWFnZUkgXQo+PiAvUm90YXRlIDAgL1RyYW5zIDw8Cgo+PiAKICAvVHlwZSAvUGFnZQo+PgplbmRvYmoKNCAwIG9iago8PAovUGFnZU1vZGUgL1VzZU5vbmUgL1BhZ2VzIDYgMCBSIC9UeXBlIC9DYXRhbG9nCj4+CmVuZG9iago1IDAgb2JqCjw8Ci9BdXRob3IgKCkgL0NyZWF0aW9uRGF0ZSAoRDoyMDI2MTIxNDE4NDg0OSswMCcwMCcpIC9DcmVhdG9yICgpIC9LZXl3b3JkcyAoKSAvTW9kRGF0ZSAoRDoyMDI2MTIxNDE4NDg0OSswMCcwMCcpIC9Qcm9kdWNlciAoKSAKICAvU3ViamVjdCAodW5zcGVjaWZpZWQpIC9UaXRsZSAoU2FtcGxlKSAvVHJhcHBlZCAvRmFsc2UKPj4KZW5kb2JqCjYgMCBvYmoKPDwKL0NvdW50IDEgL0tpZHMgWyAzIDAgUiBdIC9UeXBlIC9QYWdlcwo+PgplbmRvYmoKNyAwIG9iago8PAovRmlsdGVyIFsgL0FTQ0lJODVEZWNvZGUgL0ZsYXRlRGVjb2RlIF0gL0xlbmd0aCAxMDUwCj4+CnN0cmVhbQpHYXQ9aT9aNENJJ1pKdSonX19kSWNqM0A4Wz11J2poKjtrYVhVdGhRMD1RZW0oY2NiTTQiXkYpKjhCai8pXDMnR1NKOys3NTU0bnRPKWw1dTA5Py42UUtXMFdZSERvZ2EmSzJqMD0kMlApZDhKJU5vUWxvNTVtXjYqcyotdFJaQi9XZGR1U1twP1RiQ01eO1k4aF8jXDooOCZjKy5YdDpqaWEyZjRrMGswR0Nucjw0PTxVa0E0bE4vSjA1PCZMbSZYL0MqZlspOVxkZ01KZjdJJj9tdEInW2ZpWy51LFxBWWRYMWFqYlVEbVJoaC9oSFo+NHU3IlVwLCZVRVYiRCc+SXAhKypORi08TltmTWBJYi1aImcoNjRfKVhDaVJBKiJSW0wjJ21EXDtcUURYZ0Y5YTsubi1TLCNAR0QyOSg+Uj1PQTlwV0Fpbl5nQCpbT1IkOzglImBpN1Q9Xms/KlxCO3IvRyI+P05XWSdCV2ApKV5mRURTWjtqITlhQTdULiszK2dqT1BlcDRccGFscGNIQ08+R15EKElsRD5eRk1MNENYRC9WbVQiayMuPTxrI3JlTVMlUDtqQVc0WTdfYF1eSmM1bW8zTk8sJ2xiSjshNE5qLVQ7M0dkTzVQLylfSFMpKC5NJWhwWSY0ImBqMTAiP1RFLiZSYUcsQj0sIm5IUlI+SUpITVgmLnRVazlcZk4+Q1BgUzkjK1tGUl4pcC9zYiVEQHFoNDpzTm9rWGxoLzNzJ2YmTlZAUG5wJ1psKyRacFFJaUUxX1JnciVcY1FUQlBpPCdaPywvYUZuJkxRL3JFIWA9PnRXQ1xTWUAia3JIaHVZOUNjdU0rSlpEX2FtaVlwZmpbQVVfYERlVCwsZ2puPV84TDFNWUktTlBePiVEXyJHcFNhSnFgZTxUUkRWVDsob2xVWUdjNz1cNUkpZGM+OGBrRGIzbFpcLzdUM0ZKXVdLIycuU2FaL0o+WFtAUUJzMDhdJ145VVxGLU5KYEZPXj9wYkVlbiQpaXBjRzM7MCVzKVwpNS0/WzdfPHU4PiUvNW48JW9ubEIxMHFZQEdvdGoyUXFadDBJPDZuJTs7MHNYN2daPjRFWzdYM3Atcl0lMyxSb0EiLkpsMGBNVyZaRUZpXzgyVjlgbzI+VCNaZSZrLFtJRFpXdSNjPiQtI24wXXIkcmhRQzNXWE5pVT5VQnQiOm5ab0xeY2xRNzwhNE9iMzV0UztNNipuSFErIjdyXCo8QVFtTGEoKS1yYDZZV0BHOF1SKzJTcHQzTGdhO2JYLThxcG4zSlZEc1o/a2hTb05UJF5kNzgrQio5PVlBZjZcOzNocV0hLGtrUTptWWRzR2R0alREKGJlZkc0biMqMV8iUW9LQThHK3NWXHF1WiZFVUJefj5lbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA4CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDA2MSAwMDAwMCBuIAowMDAwMDAwMDkyIDAwMDAwIG4gCjAwMDAwMDAxOTkgMDAwMDAgbiAKMDAwMDAwMDQwMiAwMDAwMCBuIAowMDAwMDAwNDcwIDAwMDAwIG4gCjAwMDAwMDA2NzMgMDAwMDAgbiAKMDAwMDAwMDczMiAwMDAwMCBuIAp0cmFpbGVyCjw8Ci9JRCAKWzxjNzkyN2Q1ZGY4NTc3MWFhYTk2OWNlNTViOWUzNjIyMT48Yzc5MjdkNWRmODU3NzFhYWE5NjljZTU1YjllMzYyMjE+XQolIFJlcG9ydExhYiBnZW5lcmF0ZWQgUERGIGRvY3VtZW50IC0tIGRpZ2VzdCAob3BlbnNvdXJjZSkKCi9JbmZvIDUgMCBSCi9Sb290IDQgMCBSCi9TaXplIDgKPj4Kc3RhcnR4cmVmCjE4NzMKJSVFT0YK';

const CONTRACTS = [
  { 'Contract ID': 'C-1001', 'Date received': '2026-01-12 09:40', Title: 'Office lease', Type: 'Lease', Counterparty: 'Harbour Properties Ltd', From: 'lettings@example.com', File: 'Office lease 2026.pdf', 'Start date': '2026-01-15', 'End date': day(148), 'Auto-renews': 'no', 'Notice period (days)': 90, 'Notice deadline': day(58), Value: 'GBP 3,100 per month', 'Payment terms': 'Quarterly in advance', 'Governing law': 'England and Wales', 'Key obligations': 'Pay rent quarterly; keep the premises in repair', Risks: 'Break clause only on the anniversary (clause 9)', 'Risk level': 'medium', Summary: 'Lease of the first-floor office.', 'Questions for reviewer': '', Owner: 'you@example.com', Status: 'Active', 'Reminders sent': '90', 'Checked by': 'AK' },
  { 'Contract ID': 'C-1002', 'Date received': '2025-12-20 14:05', Title: 'Cloud hosting order form', Type: 'Software / SaaS', Counterparty: 'Skyline Hosting Ltd', From: 'billing@example.com', File: 'Skyline order form.pdf', 'Start date': '2026-01-10', 'End date': day(27), 'Auto-renews': 'no', 'Notice period (days)': '', 'Notice deadline': '', Value: 'GBP 450 per month', 'Payment terms': 'Monthly', 'Governing law': 'England and Wales', 'Key obligations': 'Pay monthly', Risks: '', 'Risk level': 'low', Summary: 'Hosting for the client portal.', 'Questions for reviewer': '', Owner: 'ops@example.com', Status: 'Active', 'Reminders sent': '90, 60', 'Checked by': 'AK' },
  { 'Contract ID': 'C-1003', 'Date received': '2026-03-02 11:30', Title: 'Marketing retainer', Type: 'Services', Counterparty: 'Brightside Studio Ltd', From: 'hello@example.com', File: 'Retainer.pdf', 'Start date': '2026-03-01', 'End date': day(200), 'Auto-renews': 'no', 'Notice period (days)': 30, 'Notice deadline': day(170), Value: 'GBP 1,200 per month', 'Payment terms': 'Monthly in arrears', 'Governing law': 'England and Wales', 'Key obligations': 'Approve content within 5 days', Risks: '', 'Risk level': 'low', Summary: 'Monthly marketing support.', 'Questions for reviewer': '', Owner: 'you@example.com', Status: 'Active', 'Reminders sent': '', 'Checked by': 'AK' },
  { 'Contract ID': 'C-1004', 'Date received': '2025-02-01 10:00', Title: 'Printer lease', Type: 'Lease', Counterparty: 'OfficeKit Ltd', From: 'sales@example.com', File: 'Printer lease.pdf', 'Start date': '2025-02-01', 'End date': day(-40), 'Auto-renews': 'no', 'Notice period (days)': '', 'Notice deadline': '', Value: 'GBP 60 per month', 'Payment terms': 'Monthly', 'Governing law': 'England and Wales', 'Key obligations': '', Risks: '', 'Risk level': 'low', Summary: 'Printer rental.', 'Questions for reviewer': '', Owner: 'ops@example.com', Status: 'Ended', 'Reminders sent': '90, 60, 30', 'Checked by': 'AK' },
  { 'Contract ID': 'C-1005', 'Date received': '2026-02-03 16:20', Title: 'Practice management software licence', Type: 'Software / SaaS', Counterparty: 'CaseDesk Software Ltd', From: 'accounts@example.com', File: 'CaseDesk licence.pdf', 'Start date': '2026-02-10', 'End date': day(57), 'Auto-renews': 'yes', 'Notice period (days)': 60, 'Notice deadline': day(-3), Value: 'GBP 9,600 per year', 'Payment terms': 'Yearly in advance', 'Governing law': 'England and Wales', 'Key obligations': 'Pay yearly in advance', Risks: 'Auto-renews for 12 months; price rise at renewal (clause 4)', 'Risk level': 'medium', Summary: 'Licence for our case management system.', 'Questions for reviewer': '', Owner: 'you@example.com', Status: 'Active', 'Reminders sent': '90, 60, 30', 'Checked by': 'AK' },
];
const MATTERS = [
  { 'Matter ID': 'M-2026-014', Date: '2026-10-03 10:12', 'Client name': 'Daniel Harbour', 'Client email': 'daniel.harbour@example.com', 'Client phone': '', Company: 'Harbour Joinery Limited', 'Matter type': 'Debt recovery', Description: 'Unpaid invoices from a building contractor.', 'Other parties': 'Coastline Builders Ltd', 'Key dates': '', Urgency: 'routine', Summary: 'Recovery of three unpaid invoices.', 'Missing information': '', 'Possible conflicts': '', 'Conflict check': 'Cleared by AK', Status: 'Open', Responsible: 'Alex Kerr' },
  { 'Matter ID': 'M-2026-009', Date: '2026-07-21 15:40', 'Client name': 'Priya Nair', 'Client email': 'priya.nair@example.com', 'Client phone': '', Company: '', 'Matter type': 'Employment', Description: 'Review of a settlement agreement.', 'Other parties': 'Lumen Retail Ltd', 'Key dates': '', Urgency: 'soon', Summary: 'Settlement agreement review for an employee.', 'Missing information': '', 'Possible conflicts': '', 'Conflict check': 'Cleared by AK', Status: 'Closed', Responsible: 'Alex Kerr' },
];
const DOC_REQUESTS = [
  { 'Request ID': 'R-101', 'Matter ID': 'M-2026-015', 'Client name': 'Morgan Blake', 'Client email': 'morgan.blake@example.com', Document: 'Signed client care letter', 'Requested on': day(-8), 'Due date': day(-1), Status: 'Requested', 'Last chased': '', Chases: 0, Notes: '' },
  { 'Request ID': 'R-102', 'Matter ID': 'M-2026-015', 'Client name': 'Morgan Blake', 'Client email': 'morgan.blake@example.com', Document: 'Copy of the order with Harbour Joinery', 'Requested on': day(-8), 'Due date': day(-1), Status: 'Requested', 'Last chased': `${day(-4)} 09:30`, Chases: 1, Notes: '' },
  { 'Request ID': 'R-103', 'Matter ID': 'M-2026-009', 'Client name': 'Priya Nair', 'Client email': 'priya.nair@example.com', Document: 'Proof of address', 'Requested on': day(-20), 'Due date': day(-12), Status: 'Requested', 'Last chased': `${day(-3)} 09:30`, Chases: 3, Notes: '' },
  { 'Request ID': 'R-104', 'Matter ID': 'M-2026-009', 'Client name': 'Priya Nair', 'Client email': 'priya.nair@example.com', Document: 'Payslips for the last 3 months', 'Requested on': day(-20), 'Due date': day(-12), Status: 'Received', 'Last chased': `${day(-9)} 09:30`, Chases: 1, Notes: '' },
  { 'Request ID': 'R-105', 'Matter ID': 'M-2026-014', 'Client name': 'Daniel Harbour', 'Client email': 'daniel.harbour@example.com', Document: 'Copies of the unpaid invoices', 'Requested on': day(-1), 'Due date': day(6), Status: 'Requested', 'Last chased': '', Chases: 0, Notes: '' },
];
const NDAS = [
  { 'NDA ID': 'NDA-261102-GRE', Date: '2026-11-02 11:05', 'Requested by': 'Sam Okafor', 'Requester email': 'sam.okafor@example.com', Counterparty: 'Greenway Logistics Ltd', 'Counterparty contact': 'ops@example.com', Type: 'Mutual', Purpose: 'discussing a delivery partnership', 'Term (years)': 2, 'Governing law': 'England and Wales', Flags: '', 'Needs legal review': 'No', Status: 'Signed' },
];

const NDA_TEMPLATE = `{TITLE}
SAMPLE WORDING: replace this template in the Settings node with your firm's approved NDA before using it.

This agreement is dated {DATE} and is made between:
(1) {OUR_NAME} of {OUR_ADDRESS}; and
(2) {COUNTERPARTY} of {COUNTERPARTY_ADDRESS}.

1. Purpose. The parties wish to share information for the purpose of {PURPOSE} (the Purpose).
2. Confidential information. {WHO_DISCLOSES} Confidential information means any information disclosed for the Purpose that is marked as confidential or would reasonably be seen as confidential.
3. Duties. The receiving party will use confidential information only for the Purpose, keep it secure, and share it only with its staff and advisers who need to know it and who are bound by similar duties.
4. Exceptions. These duties do not apply to information that is public, was already known to the receiving party, is developed independently, or must be disclosed by law.
5. Term. This agreement lasts for {TERM_YEARS} years from the date above, and the duties of confidentiality continue for {TERM_YEARS} years after it ends.
6. Return of information. On request, the receiving party will return or destroy the confidential information.
7. Governing law. This agreement is governed by the laws of {GOVERNING_LAW}.

Signed for {OUR_NAME}: ____________________  {OUR_SIGNATORY}
Signed for {COUNTERPARTY}: ____________________  Name and title:`;

const ACK_TEMPLATE = `Hi {first_name},

Thank you for contacting {firm}. We have received your enquiry (our reference {matter_id}).

Before we can help, we need to run our usual checks, including a conflict check. We will be in touch shortly about next steps. Please don't treat this email as advice.

If your matter has a deadline in the next few days, please call us.

Kind regards,
{name}
{firm}`;

export default {
  id: 'legal',
  sheets: SHEETS,
  examples: { Contracts: CONTRACTS, Matters: MATTERS, 'Document requests': DOC_REQUESTS, NDAs: NDAS },
  workflows: [
    {
      slug: '01-contract-intake-summary',
      name: 'Contract intake summary',
      summary: 'When a contract arrives by email as a PDF, its parties, dates, renewal terms, fees and points worth a closer look are pulled into your Contracts sheet, and you get a summary to check. Notice deadlines are worked out for you.',
      accounts: ['Gmail', 'Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks Gmail every minute for new emails with a PDF contract attached.',
      setup: [
        'The **New contract email** trigger looks for unread emails matching `has:attachment filename:pdf {contract agreement NDA "order form" "terms"}`. Change the search to fit your inbox, for example `to:contracts@yourfirm.com` or `label:contracts`.',
        'Set **ownerEmail** (who gets the summaries) and **flagWithinDays** (notice deadlines closer than this are flagged in the subject line).',
        'Scanned PDFs have no text to read: you get an email asking for a text copy instead of a summary.',
        'Every summary is an AI first pass. Rows land with Status `To check`; a qualified person should read the contract, fix the row and put their initials in **Checked by**.',
      ],
      test: 'Click **Test workflow**. The sample is an email with a real one-page services agreement attached: its text is read, summarised, added to Contracts (end date and notice deadline worked out from the term) and the summary lands in your inbox.',
      build(f) {
        f.gmailTrigger('New contract email', { q: 'has:attachment filename:pdf {contract agreement NDA "order form" "terms"}' });
        f.manual();
        f.code('Sample data', `// Example input, so you can test before connecting Gmail: an email with a contract PDF attached.\nreturn ${JSON.stringify([{
          json: { id: '18c2f0a9b7d47f3a', threadId: '18c2f0a9b7d47f3a', subject: 'Services Agreement for signature', date: '2026-03-28T10:14:00.000Z', from: { value: [{ address: 'contracts@example.com', name: 'Rachel Hale' }], text: 'Rachel Hale <contracts@example.com>' }, text: 'Hi, please find our services agreement attached for review and signature. Thanks, Rachel' },
          binary: { attachment_0: { data: CONTRACT_PDF, mimeType: 'application/pdf', fileName: 'Northwind services agreement.pdf', fileExtension: 'pdf' } },
        }], null, 2)};`);
        f.settings([...BASE, ['flagWithinDays', 90, 'number'], ['maxChars', 40000, 'number']]);
        f.code('Find the contract PDF', `${DATE_FN}
// Picks the PDF attachment (one named like a contract first) and keeps it as "contract".
const bin = $input.item.binary || {};
const pdfs = Object.keys(bin).filter(k => /pdf/i.test(bin[k].mimeType || '') || /\\.pdf$/i.test(bin[k].fileName || ''));
const key = pdfs.find(k => /contract|agreement|nda|terms|order|sow|lease|licen/i.test(bin[k].fileName || '')) || pdfs[0];
const from = ($json.from && $json.from.value && $json.from.value[0]) || {};
const json = { emailId: $json.id || '', subject: $json.subject || '', fromEmail: from.address || '', fromName: from.name || '', received: stamp(), fileName: key ? (bin[key].fileName || 'contract.pdf') : '', hasPdf: !!key };
return key ? { json, binary: { contract: bin[key] } } : { json };`, { each: true });
        f.if('Has a PDF?', [[ex('$json.hasPdf'), 'boolean:true']]);
        f.extractPdf('Read the PDF text', { binary: 'contract', mock: CONTRACT_TEXT });
        f.code('Prepare the text', `const meta = $('Find the contract PDF').item.json;
const max = Number(${S('maxChars')}) || 40000;
const clean = String($json.text || '').replace(/\\r/g, '').replace(/[ \\t]+/g, ' ').replace(/\\n{3,}/g, '\\n\\n').trim();
return { json: { ...meta, contractText: clean.slice(0, max), truncated: clean.length > max, chars: clean.length } };`, { each: true });
        f.if('Readable text?', [[ex('$json.chars'), 'number:gte', 300]]);
        f.ai('Summarise the contract', {
          system: ex(`'You help ' + ${S('businessName')} + ' log incoming contracts so a qualified person can review them. You summarise; you never give legal advice and never say whether to sign. Use only the contract text. Never invent parties, dates, amounts or clauses: use "" (or an empty list) when the text does not say. Dates as YYYY-MM-DD. Keep every field short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Email subject: {{ $json.subject }}
From: {{ $json.fromName }} <{{ $json.fromEmail }}>
File: {{ $json.fileName }}{{ $json.truncated ? ' (long contract: only the first part is included)' : '' }}
We are: {{ $('Settings').first().json.businessName }}

Contract text:
"""
{{ $json.contractText }}
"""

Return JSON with these keys:
- title: the contract's own title, e.g. "Services Agreement"
- contract_type: "Software / SaaS", "Services", "Lease", "NDA", "Employment", "Supply" or "Other"
- counterparty: the other party's legal name
- start_date: YYYY-MM-DD or ""
- end_date: YYYY-MM-DD only if the text states it, else ""
- initial_term_months: number or ""
- auto_renews: "yes", "no" or "unclear"
- notice_period_days: days of notice needed to stop renewal or end it, as a number, or ""
- value: fees or contract value as written, or ""
- payment_terms: e.g. "monthly in advance, 30 days", or ""
- governing_law: as written, or ""
- key_obligations: up to 5 short points on what we must do
- risks: up to 5 points worth a closer look, each {"issue": "...", "clause": "clause number or heading"}
- risk_level: "high", "medium" or "low", a first-pass view for the reviewer
- summary: 2-3 plain sentences on what the contract is
- questions_for_reviewer: up to 3 things a person should check or ask the other side`,
          mock: JSON.stringify({ title: 'Services Agreement', contract_type: 'Software / SaaS', counterparty: 'Northwind Analytics Ltd', start_date: '2026-04-01', end_date: '', initial_term_months: 12, auto_renews: 'yes', notice_period_days: 60, value: 'GBP 2,400 per month', payment_terms: 'Monthly in advance, payable within 30 days', governing_law: 'England and Wales', key_obligations: ['Pay GBP 2,400 a month in advance, within 30 days', 'Give 60 days\' written notice before the term ends to stop renewal', 'No ending the agreement for convenience during a term'], risks: [{ issue: 'Renews automatically for 12 months unless notice is given 60 days before the end', clause: '2. Term' }, { issue: 'Fees can rise by up to 8% at each renewal', clause: '3. Fees' }, { issue: 'Supplier liability capped at 3 months of fees', clause: '4. Liability' }, { issue: 'Sub-processors can be added without telling us', clause: '5. Data' }], risk_level: 'medium', summary: 'A 12-month agreement for Northwind\'s hosted reporting software and email support at GBP 2,400 a month. It renews automatically unless either side gives 60 days\' notice, and fees can rise at renewal.', questions_for_reviewer: ['Can we accept sub-processors being added without notice, given our own data duties?', 'Is a 3-month liability cap acceptable for this data?', 'Can renewal price rises be capped or notified in advance?'] }),
        });
        f.code('Read the AI answer', parseAi('Summarise the contract', 'Prepare the text', { title: '', contract_type: 'Other', counterparty: '', start_date: '', end_date: '', initial_term_months: '', auto_renews: 'unclear', notice_period_days: '', value: '', payment_terms: '', governing_law: '', key_obligations: [], risks: [], risk_level: 'unknown', summary: 'Not summarised (the AI reply could not be read). Please read the contract.', questions_for_reviewer: [] }), { each: true });
        f.code('Work out the key dates', `${DATE_FN}
const c = $json;
const num = v => { const n = Number(String(v ?? '').replace(/[^\\d.]/g, '')); return n > 0 ? n : 0; };
// End date: as stated, or start date + initial term.
const months = num(c.initial_term_months);
let end = iso(toDay(c.end_date));
if (!end && !isNaN(toDay(c.start_date)) && months) { const s = new Date(toDay(c.start_date)); s.setUTCMonth(s.getUTCMonth() + months); end = iso(s.getTime() - 864e5); }
const notice = num(c.notice_period_days);
const deadline = end && notice ? addDays(end, -notice) : '';
const keyDate = deadline || end;
const daysLeft = keyDate ? daysUntil(keyDate) : null;
const flagDays = Number(${S('flagWithinDays')}) || 90;
const flags = [];
if (String(c.risk_level).toLowerCase() === 'high') flags.push('high risk');
if (daysLeft !== null && daysLeft < 0) flags.push((deadline ? 'notice deadline' : 'end date') + ' already passed');
else if (daysLeft !== null && daysLeft <= flagDays) flags.push((deadline ? 'notice deadline' : 'ends') + ' in ' + daysLeft + ' days');
if (String(c.auto_renews).toLowerCase() === 'yes') flags.push('auto-renews');
const list = a => (Array.isArray(a) ? a : a ? [a] : []).map(x => typeof x === 'string' ? x : [x.issue, x.clause && '(' + x.clause + ')'].filter(Boolean).join(' ')).filter(Boolean);
const risks = list(c.risks), obligations = list(c.key_obligations), questions = list(c.questions_for_reviewer);
const id = 'C-' + todayISO.replace(/-/g, '').slice(2) + '-' + (String(c.emailId).replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase() || Math.random().toString(36).slice(2, 6).toUpperCase());
const title = c.title || c.fileName;
const body = [
  'New contract logged as ' + id + '.',
  'This is an AI first-pass summary. A qualified person must check it against the contract before anyone relies on it.',
  '',
  'Contract: ' + title + (c.contract_type ? ' (' + c.contract_type + ')' : ''),
  'With: ' + (c.counterparty || 'not found'),
  'Sent by: ' + c.fromName + ' <' + c.fromEmail + '>, subject "' + c.subject + '"',
  'Start: ' + (nice(c.start_date) || '?') + ' · End: ' + (nice(end) || '?') + (months ? ' (' + months + ' months)' : ''),
  'Auto-renews: ' + c.auto_renews + (notice ? ' · Notice: ' + notice + ' days · Notice deadline: ' + nice(deadline) : ''),
  'Value: ' + (c.value || '?') + (c.payment_terms ? ' · ' + c.payment_terms : ''),
  'Governing law: ' + (c.governing_law || '?'),
  '',
  'Summary', c.summary,
  '',
  'Points to look at (first-pass risk: ' + c.risk_level + ')', ...(risks.length ? risks.map(r => '- ' + r) : ['- none found']),
  '',
  'Our main obligations', ...(obligations.length ? obligations.map(r => '- ' + r) : ['- none found']),
  '',
  'Questions for the reviewer', ...(questions.length ? questions.map(r => '- ' + r) : ['- none']),
  '',
  'Saved to the Contracts tab with Status "To check". Renewal reminders use the End date and Notice deadline in the sheet, so correct them there if needed.',
].join('\\n');
const subject = '[Contract to check] ' + title + (c.counterparty ? ' · ' + c.counterparty : '') + (flags.length ? ' · ' + flags.join(', ') : '');
return { json: { ...c, contractId: id, endDate: end, noticeDeadline: deadline, daysLeft, flags, risks, obligations, questions, emailSubject: subject, emailBody: body } };`, { each: true });
        f.code('Row for the sheet', `const c = $json;
return { json: { 'Contract ID': c.contractId, 'Date received': c.received, Title: c.title || c.fileName, Type: c.contract_type, Counterparty: c.counterparty, From: c.fromEmail, File: c.fileName,
  'Start date': c.start_date, 'End date': c.endDate, 'Auto-renews': c.auto_renews, 'Notice period (days)': c.notice_period_days, 'Notice deadline': c.noticeDeadline,
  Value: c.value, 'Payment terms': c.payment_terms, 'Governing law': c.governing_law, 'Key obligations': c.obligations.join('; '), Risks: c.risks.join('; '), 'Risk level': c.risk_level,
  Summary: c.summary, 'Questions for reviewer': c.questions.join('; '), Owner: ${S('ownerEmail')}, Status: 'To check', 'Reminders sent': '', 'Checked by': '' } };`, { each: true });
        f.sheetAppend('Save to Contracts', 'Contracts');
        f.gmailSend('Email the summary', { to: ex(S('ownerEmail')), subject: ex(`$('Work out the key dates').item.json.emailSubject`), message: ex(`$('Work out the key dates').item.json.emailBody`) });
        f.gmailSend('Ask for a readable copy', {
          to: ex(S('ownerEmail')),
          subject: ex(`'Could not read contract: ' + $('Prepare the text').item.json.fileName`),
          message: `=The PDF "{{ $('Prepare the text').item.json.fileName }}" from {{ $('Prepare the text').item.json.fromName }} <{{ $('Prepare the text').item.json.fromEmail }}> (subject "{{ $('Prepare the text').item.json.subject }}") has little or no text, so it is probably a scan.

It has not been logged. Add it to the Contracts tab by hand, or ask the sender for a text PDF and forward it to this inbox.`,
        });
        f.chain('New contract email', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Find the contract PDF', 'Has a PDF?', 'Read the PDF text', 'Prepare the text', 'Readable text?', 'Summarise the contract', 'Read the AI answer', 'Work out the key dates', 'Row for the sheet', 'Save to Contracts', 'Email the summary');
        f.link('Readable text?', 'Ask for a readable copy', { out: 1 });
      },
    },
    {
      slug: '02-contract-renewal-reminders',
      name: 'Contract renewal reminders',
      summary: 'Every weekday morning your Contracts sheet is checked and the contract owner gets a reminder 90, 60 and 30 days before each notice deadline (or end date), plus a warning if a notice deadline has slipped past on a contract that auto-renews.',
      accounts: ['Google Sheets', 'Gmail'],
      trigger: 'Runs on weekdays at 08:00.',
      setup: [
        'Works with the Contracts tab filled by **Contract intake summary**, or add contracts by hand. It needs **End date** and, where there is one, **Notice period (days)** or **Notice deadline**. Write dates as YYYY-MM-DD (or DD/MM/YYYY).',
        'Put the person responsible in **Owner** (an email). Rows without one go to **ownerEmail** in Settings.',
        'Change **reminderDays** to the steps you want, for example `120, 90, 60, 30, 7`. Each step is sent once per contract and recorded in **Reminders sent**.',
        'Set **Status** to `Ended`, `Terminated` or `Cancelled` to stop reminders. When a contract renews, update its dates and clear **Reminders sent**.',
      ],
      test: 'Add a contract with a **Notice deadline** within the next 90 days (or paste the example rows from `sheet-template/examples/Contracts.csv` and move their dates so they fall inside the next 90 days), then click **Test workflow**. Each owner gets one reminder and **Reminders sent** is updated, so the next run does not repeat it.',
      build(f) {
        f.schedule('Weekdays at 08:00', '0 8 * * 1-5'); f.manual();
        f.settings([...BASE, ['reminderDays', '90, 60, 30']]);
        f.sheetRead('Read Contracts', 'Contracts', { mock: CONTRACTS });
        f.code('Which contracts are due a reminder?', `${DATE_FN}
const steps = String(${S('reminderDays')}).split(/[,\\s]+/).map(Number).filter(n => n > 0).sort((a, b) => b - a);
const stop = ['ended', 'terminated', 'cancelled', 'canceled', 'archived', 'expired'];
const out = [];
for (const { json: c } of $input.all()) {
  if (!c['Contract ID'] || stop.includes(String(c.Status || '').trim().toLowerCase())) continue;
  const end = c['End date'];
  const noticeDays = Number(String(c['Notice period (days)'] ?? '').replace(/[^\\d]/g, '')) || 0;
  let deadline = isNaN(toDay(c['Notice deadline'])) ? '' : iso(toDay(c['Notice deadline']));
  if (!deadline && noticeDays && !isNaN(toDay(end))) deadline = addDays(end, -noticeDays);
  const key = deadline || (isNaN(toDay(end)) ? '' : iso(toDay(end)));
  if (!key) continue;
  const days = daysUntil(key);
  const sent = String(c['Reminders sent'] ?? '').split(/[,\\s]+/).filter(Boolean);
  let stage = '';
  if (days >= 0) {
    const due = steps.filter(t => days <= t && !sent.includes(String(t)));
    if (due.length) stage = String(Math.min(...due));
  } else if (deadline && !sent.includes('passed') && !isNaN(toDay(end)) && daysUntil(end) >= 0) stage = 'passed';
  if (!stage) continue;
  // Mark every step already reached, so a contract added late gets one reminder, not three.
  const newSent = [...new Set([...sent.filter(s => s !== 'passed'), ...steps.filter(t => t >= days).map(String)])].map(Number).sort((a, b) => b - a).join(', ') + (stage === 'passed' || sent.includes('passed') ? ', passed' : '');
  const what = deadline ? 'notice deadline' : 'end date';
  const autoRenews = /^y/i.test(String(c['Auto-renews'] || ''));
  const name = (c.Title || 'Contract') + ' with ' + (c.Counterparty || 'the other party');
  const subject = stage === 'passed'
    ? 'Notice deadline passed: ' + name + (autoRenews ? ' (auto-renews ' + nice(end) + ')' : '')
    : 'Contract reminder: ' + what + ' in ' + days + ' day' + (days === 1 ? '' : 's') + ' · ' + name;
  const lines = [
    'Hi,', '',
    stage === 'passed'
      ? 'The notice deadline for this contract was ' + nice(deadline) + ', ' + (-days) + ' days ago.' + (autoRenews ? ' It is marked as auto-renewing, so it may now renew on ' + nice(end) + '.' : ' It ends on ' + nice(end) + '.')
      : 'The ' + what + ' for this contract is ' + nice(key) + ', in ' + days + ' days.',
    '',
    'Contract: ' + (c.Title || '?') + ' (' + c['Contract ID'] + ')',
    'Counterparty: ' + (c.Counterparty || '?'),
    'End date: ' + (nice(end) || '?') + ' · Auto-renews: ' + (c['Auto-renews'] || '?'),
    'Notice period: ' + (noticeDays ? noticeDays + ' days' : 'not recorded') + (deadline ? ' · Notice deadline: ' + nice(deadline) : ''),
    'Value: ' + (c.Value || '?'),
    c.Risks ? 'Noted when logged: ' + c.Risks : '',
    '',
    stage === 'passed' ? 'Check the contract for the exact renewal terms, and talk to the other side if you meant to end or renegotiate it.' : 'Decide whether to renew as it is, renegotiate or give notice, and leave time for any notice to be served properly.',
    'These dates come from your Contracts sheet. Check the contract itself for the exact notice terms.',
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '');
  out.push({ json: { 'Contract ID': c['Contract ID'], to: validEmail(c.Owner) ? String(c.Owner).trim() : ${S('ownerEmail')}, subject, message: lines.join('\\n'), newSent, stage, days } });
}
return out;`);
        f.gmailSend('Email the owner', { to: ex('$json.to'), subject: ex('$json.subject'), message: ex('$json.message') });
        f.code('Update for the sheet', `const c = $('Which contracts are due a reminder?').item.json;
return { json: { 'Contract ID': c['Contract ID'], 'Reminders sent': c.newSent } };`, { each: true });
        f.sheetUpdate('Record the reminder', 'Contracts', 'Contract ID');
        f.chain('Weekdays at 08:00', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Contracts', 'Which contracts are due a reminder?', 'Email the owner', 'Update for the sheet', 'Record the reminder');
      },
    },
    {
      slug: '03-client-intake-and-matter-sheet',
      name: 'Client intake and matter sheet',
      summary: 'New enquiries from your website form become a numbered matter in your sheet with a short neutral summary, urgency and key dates, plus a list of names to check for conflicts. You get the details; the client gets a holding reply.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your intake form posts to the workflow’s webhook URL.',
      setup: [
        'Point your enquiry form at the **Intake form** node’s Production URL (most form tools can send a POST webhook). Fields it reads: name, email, phone, company, matter_type, description, other_parties (separate names with `;`), deadline.',
        'Set **practiceAreas** to the kinds of work you take on. The AI picks one of them, or "Other".',
        'The conflict check compares the new client, their company and the other parties against every name in the Matters tab (exact, similar and same-surname matches). It only lists names for a person to check: nothing is cleared automatically.',
        'Edit **ackMessage** (the holding reply). `{first_name}`, `{firm}`, `{matter_id}` and `{name}` are filled in. Leave **autoSend** off to get it as a Gmail draft first.',
      ],
      test: 'Click **Test workflow**. Morgan Blake’s enquiry about Harbour Joinery becomes the next matter number, two possible conflicts are listed (the sample matters already include Harbour Joinery as a client), you get the summary and a holding reply is drafted.',
      build(f) {
        f.webhook('Intake form', 'legal-client-intake');
        f.manual(); f.sample([{ body: { name: 'Morgan Blake', email: 'morgan.blake@example.com', phone: '+44 7700 900654', company: 'Blake Interiors Ltd', matter_type: 'Dispute', other_parties: 'Harbour Joinery Ltd; Dan Harbour', deadline: 'Reply to court claim due 9 January', description: 'We paid Harbour Joinery a deposit of £6,000 on 15 September for fitted units that were never delivered. We have now received a court claim from them for a further invoice of £4,200. We need help responding and getting our deposit back.' } }]);
        f.settings([...BASE, ['practiceAreas', 'Commercial dispute, Debt recovery, Contracts, Employment, Property, Corporate, Other'], ['autoSend', false], ['ackMessage', ACK_TEMPLATE]]);
        f.code('Clean up the intake', `${DATE_FN}
${PICK_FN}
return { json: { Date: stamp(), name: pick('name', 'full_name', 'Name', 'fullName'), email: pick('email', 'Email', 'email_address').toLowerCase(), phone: pick('phone', 'Phone', 'mobile', 'tel').replace(/[^+\\d]/g, ''),
  company: pick('company', 'organisation', 'organization', 'Company'), matterType: pick('matter_type', 'type', 'area'), description: pick('description', 'message', 'details', 'enquiry'),
  otherParties: pick('other_parties', 'otherParties', 'opponent', 'other_side', 'parties'), keyDates: pick('deadline', 'key_dates', 'dates') } };`, { each: true });
        f.sheetRead('Read existing matters', 'Matters', { mock: MATTERS });
        f.code('Conflict check list', `// Lists names that match earlier matters, for a person to check. It never clears anyone.
const intake = $('Clean up the intake').first().json;
const SUFFIX = /\\b(ltd|limited|llc|llp|inc|incorporated|plc|gmbh|co|company|corp|corporation|the)\\b/g;
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(SUFFIX, ' ').replace(/\\s+/g, ' ').trim();
const split = s => String(s || '').split(/[;\\n,]/).map(x => x.trim()).filter(x => x.length > 1);
const ours = [{ name: intake.name, role: 'new client' }, { name: intake.company, role: 'new client company' }, ...split(intake.otherParties).map(n => ({ name: n, role: 'other party' }))].filter(x => norm(x.name));
const rows = $input.all().map(i => i.json).filter(r => r['Matter ID']);
const found = [];
for (const r of rows) {
  const theirs = [{ name: r['Client name'], role: 'client' }, { name: r.Company, role: 'client company' }, ...split(r['Other parties']).map(n => ({ name: n, role: 'other party' }))].filter(x => norm(x.name));
  for (const a of ours) for (const t of theirs) {
    const x = norm(a.name), y = norm(t.name);
    let how = '';
    if (x === y) how = 'same name';
    else if (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x))) how = 'similar name';
    else { const sx = x.split(' '), sy = y.split(' '); if (sx.length > 1 && sy.length > 1 && sx.at(-1) === sy.at(-1) && sx.at(-1).length >= 4) how = 'same surname'; }
    if (how) found.push(a.name + ' (' + a.role + ' here) / ' + t.name + ' (' + t.role + ' in ' + r['Matter ID'] + ', ' + (r.Status || 'no status') + '): ' + how);
  }
}
const year = new Date().getFullYear();
const nums = rows.map(r => String(r['Matter ID']).match(/^M-(\\d{4})-(\\d+)$/)).filter(m => m && +m[1] === year).map(m => +m[2]);
const matterId = 'M-' + year + '-' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
return [{ json: { ...intake, matterId, conflicts: [...new Set(found)], mattersChecked: rows.length } }];`);
        f.ai('Summarise the enquiry', {
          system: ex(`'You help ' + ${S('businessName')} + ' triage new client enquiries for a qualified lawyer. Summarise what the person says, neutrally. Never give legal advice, never judge the merits or the chances of success, and never invent facts, amounts or dates. Keep it short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=New enquiry
Name: {{ $json.name }}
Company: {{ $json.company || 'none given' }}
They called it: {{ $json.matterType || 'not given' }}
Other parties: {{ $json.otherParties || 'none given' }}
Dates they mention: {{ $json.keyDates || 'none' }}
What they wrote:
{{ $json.description }}

Return JSON with these keys:
- matter_type: one of {{ $('Settings').first().json.practiceAreas }}
- summary: 2-3 neutral sentences on what happened and what they want
- urgency: "urgent" (a deadline within 14 days, a court or tribunal date, or someone at risk), "soon" or "routine"
- urgency_reason: one short sentence
- key_dates: list of short strings, each a date as written plus what it is
- missing_info: up to 3 questions to ask the client before a lawyer can look at it`,
          mock: JSON.stringify({ matter_type: 'Commercial dispute', summary: 'Morgan Blake of Blake Interiors Ltd paid Harbour Joinery Ltd a £6,000 deposit for fitted units that were not delivered. Harbour Joinery has now issued a court claim for a further £4,200 invoice. Morgan wants help responding and recovering the deposit.', urgency: 'urgent', urgency_reason: 'A court claim has been received and the reply is due on 9 January.', key_dates: ['15 September: £6,000 deposit paid', '9 January: reply to the court claim due'], missing_info: ['Can you send the order or contract with Harbour Joinery and the court claim form?', 'On what date did you receive the court claim?', 'Have you written to Harbour Joinery about the missing units?'] }),
        });
        f.code('Read the AI answer', parseAi('Summarise the enquiry', 'Conflict check list', { matter_type: 'Other', summary: '', urgency: 'routine', urgency_reason: '', key_dates: [], missing_info: [] }), { each: true });
        f.code('Write the emails', `const m = $json;
const arr = a => Array.isArray(a) ? a : a ? [a] : [];
const n = m.conflicts.length;
const first = (m.name || '').split(' ')[0] || 'there';
const fill = t => String(t || '').replace(/\\{first_name\\}/g, first).replace(/\\{firm\\}/g, ${S('businessName')}).replace(/\\{matter_id\\}/g, m.matterId).replace(/\\{name\\}/g, ${S('ownerName')});
const body = [
  'New enquiry logged as ' + m.matterId + ' (' + m.urgency + ': ' + (m.urgency_reason || 'no reason given') + ')',
  '',
  'Client: ' + m.name + (m.company ? ', ' + m.company : ''),
  'Email: ' + (m.email || 'not given') + ' · Phone: ' + (m.phone || 'not given'),
  'Type: ' + m.matter_type,
  'Other parties: ' + (m.otherParties || 'none given'),
  '',
  'Summary (AI, check against what they wrote)', m.summary || '-',
  '',
  'Key dates', ...(arr(m.key_dates).length ? arr(m.key_dates).map(d => '- ' + d) : ['- none mentioned']),
  '',
  'Conflict check: ' + (n ? n + ' possible match' + (n === 1 ? '' : 'es') + ' to check' : 'no matches in ' + m.mattersChecked + ' earlier matters'), ...m.conflicts.map(c => '- ' + c),
  'Nothing has been cleared automatically. Check these names before anyone gives advice or accepts the matter.',
  '',
  'To ask the client', ...(arr(m.missing_info).length ? arr(m.missing_info).map(q => '- ' + q) : ['- nothing flagged']),
  '',
  'What they wrote:', m.description,
].join('\\n');
return { json: { ...m, notifySubject: 'New enquiry ' + m.matterId + ': ' + m.name + ' (' + m.urgency + ')' + (n ? ' · ' + n + ' possible conflict' + (n === 1 ? '' : 's') : ''), notifyBody: body,
  ackSubject: 'Your enquiry to ' + ${S('businessName')} + ' (' + m.matterId + ')', ackBody: fill(${S('ackMessage')}) } };`, { each: true });
        f.code('Row for the sheet', `const m = $json;
const arr = a => Array.isArray(a) ? a : a ? [a] : [];
return { json: { 'Matter ID': m.matterId, Date: m.Date, 'Client name': m.name, 'Client email': m.email, 'Client phone': m.phone, Company: m.company, 'Matter type': m.matter_type,
  Description: m.description, 'Other parties': m.otherParties, 'Key dates': arr(m.key_dates).join('; '), Urgency: m.urgency, Summary: m.summary, 'Missing information': arr(m.missing_info).join(' / '),
  'Possible conflicts': m.conflicts.join('\\n'), 'Conflict check': 'To check (' + m.conflicts.length + ' possible)', Status: 'New enquiry', Responsible: ${S('ownerName')} } };`, { each: true });
        f.sheetAppend('Add to Matters', 'Matters');
        f.gmailSend('Email the new matter', { to: ex(S('ownerEmail')), subject: ex(`$('Write the emails').item.json.notifySubject`), message: ex(`$('Write the emails').item.json.notifyBody`) });
        f.if('Has a client email?', [[ex(`$('Write the emails').item.json.email`), 'string:notEmpty']]);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const ack = { to: ex(`$('Write the emails').item.json.email`), subject: ex(`$('Write the emails').item.json.ackSubject`), message: ex(`$('Write the emails').item.json.ackBody`) };
        f.gmailSend('Send the holding reply', ack);
        f.gmailDraft('Draft the holding reply', ack);
        f.chain('Intake form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Clean up the intake', 'Read existing matters', 'Conflict check list', 'Summarise the enquiry', 'Read the AI answer', 'Write the emails', 'Row for the sheet', 'Add to Matters', 'Email the new matter', 'Has a client email?', 'Send automatically?', 'Send the holding reply');
        f.link('Send automatically?', 'Draft the holding reply', { out: 1 });
      },
    },
    {
      slug: '04-document-request-chaser',
      name: 'Document request chaser',
      summary: 'Clients who owe you documents get one polite reminder listing everything still outstanding, every few days, getting firmer each time. After the last reminder the request comes back to you to pick up by phone.',
      accounts: ['Google Sheets', 'Gmail'],
      trigger: 'Runs on weekdays at 09:30.',
      setup: [
        'Log each document you ask for in the **Document requests** tab: one row per document, with a **Request ID**, the client’s email and a **Due date**. Rows for the same client and matter are chased together in one email.',
        'Set **Status** to `Received` (or `Cancelled`, `Not needed`) to stop chasing a document.',
        'Set **chaseEveryDays**, **maxChases** and, if you use one, **uploadLink** in Settings. Leave **autoSend** off to get each reminder as a Gmail draft first (a draft counts as a chase in the sheet).',
        'After **maxChases** reminders, the request is marked `Escalated` and listed in an email to **ownerEmail** instead. Set it back to `Requested` and clear **Chases** to start again.',
      ],
      test: 'Paste the example rows from `sheet-template/examples/Document requests.csv`, set their **Due date** to yesterday, and click **Test workflow**. Morgan gets one reminder covering both missing documents, Priya’s request (already chased 3 times) comes to you, and received or not-yet-due rows are left alone.',
      build(f) {
        f.schedule('Weekdays at 09:30', '30 9 * * 1-5'); f.manual();
        f.settings([...BASE, ['chaseEveryDays', 3, 'number'], ['maxChases', 3, 'number'], ['uploadLink', ''], ['autoSend', false]]);
        f.sheetRead('Read Document requests', 'Document requests', { mock: DOC_REQUESTS });
        f.code('What needs chasing?', `${DATE_FN}
const every = Number(${S('chaseEveryDays')}) || 3, max = Number(${S('maxChases')}) || 3;
const stop = ['received', 'cancelled', 'canceled', 'not needed', 'escalated', 'closed'];
const groups = {}, escalate = [];
for (const { json: r } of $input.all()) {
  if (!r['Request ID'] || stop.includes(String(r.Status || '').trim().toLowerCase()) || !validEmail(r['Client email'])) continue;
  const chases = Number(r.Chases) || 0;
  // Overdue: past the due date, or (no due date) asked for at least chaseEveryDays ago.
  const overdue = isNaN(toDay(r['Due date'])) ? -daysUntil(r['Requested on']) >= every : daysUntil(r['Due date']) < 0;
  const sinceLast = isNaN(toDay(r['Last chased'])) ? Infinity : -daysUntil(r['Last chased']);
  if (!overdue || sinceLast < every) continue;
  if (chases >= max) { escalate.push(r); continue; }
  const key = String(r['Client email']).trim().toLowerCase() + '|' + (r['Matter ID'] || '');
  (groups[key] ||= []).push({ ...r, chases });
}
const sign = ${S('ownerName')} + '\\n' + ${S('businessName')};
const upload = String(${S('uploadLink')} || '').trim();
const out = [];
for (const rows of Object.values(groups)) {
  const r0 = rows[0];
  const first = String(r0['Client name'] || '').split(' ')[0] || 'there';
  const n = Math.max(...rows.map(r => r.chases)) + 1;
  const list = rows.map(r => '- ' + r.Document + (isNaN(toDay(r['Due date'])) ? '' : ' (due ' + nice(r['Due date']) + ')')).join('\\n');
  const ref = r0['Matter ID'] ? ' (' + r0['Matter ID'] + ')' : '';
  const opening = n >= max ? 'This is our last email reminder before we call you. We still need:'
    : n === 1 ? 'A quick reminder that we are still waiting for:'
    : 'We are still waiting for the documents below, and we need them to keep your matter moving:';
  const message = 'Hi ' + first + ',\\n\\n' + opening + '\\n\\n' + list + '\\n\\n'
    + (upload ? 'You can upload them here: ' + upload + '\\n' : 'You can reply to this email with them attached.\\n')
    + 'If you have already sent them, thank you, and please ignore this email.\\n\\nKind regards,\\n' + sign;
  out.push({ json: { type: 'chase', to: String(r0['Client email']).trim(), subject: (n >= max ? 'Final reminder: ' : 'Reminder: ') + 'documents we need from you' + ref, message, updates: rows.map(r => ({ id: r['Request ID'], chases: r.chases + 1 })) } });
}
if (escalate.length) out.push({ json: { type: 'escalate', to: ${S('ownerEmail')},
  subject: escalate.length + ' document request' + (escalate.length === 1 ? '' : 's') + ' still outstanding after ' + max + ' reminders',
  message: 'These requests have had ' + max + ' reminders and are still outstanding. They are now marked Escalated and will not be chased again by email.\\n\\n'
    + escalate.map(r => '- ' + r['Request ID'] + ' · ' + r['Client name'] + ' <' + r['Client email'] + '> · ' + r.Document + (r['Matter ID'] ? ' · ' + r['Matter ID'] : '') + ' · due ' + (nice(r['Due date']) || '?') + ' · last chased ' + (r['Last chased'] || 'never')).join('\\n')
    + '\\n\\nA call may be the quickest way forward. To restart email reminders, set Status back to Requested and clear Chases.',
  updates: escalate.map(r => ({ id: r['Request ID'] })) } });
return out;`);
        f.if('Chase the client?', [[ex('$json.type'), 'string:equals', 'chase']]);
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('What needs chasing?').item.json.to`), subject: ex(`$('What needs chasing?').item.json.subject`), message: ex(`$('What needs chasing?').item.json.message`) };
        f.gmailSend('Send the reminder', mail);
        f.gmailDraft('Draft the reminder', mail);
        f.code('Chase updates for the sheet', `${DATE_FN}
const out = [];
for (const it of $('What needs chasing?').all()) if (it.json.type === 'chase') for (const u of it.json.updates) out.push({ json: { 'Request ID': u.id, 'Last chased': stamp(), Chases: u.chases } });
return out;`);
        f.sheetUpdate('Update the requests', 'Document requests', 'Request ID');
        f.gmailSend('Tell the owner', { to: ex('$json.to'), subject: ex('$json.subject'), message: ex('$json.message') });
        f.code('Mark as escalated', `const out = [];
for (const it of $('What needs chasing?').all()) if (it.json.type === 'escalate') for (const u of it.json.updates) out.push({ json: { 'Request ID': u.id, Status: 'Escalated' } });
return out;`);
        f.sheetUpdate('Update escalated requests', 'Document requests', 'Request ID');
        f.chain('Weekdays at 09:30', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Document requests', 'What needs chasing?', 'Chase the client?', 'Send automatically?', 'Send the reminder', 'Chase updates for the sheet', 'Update the requests');
        f.link('Send automatically?', 'Draft the reminder', { out: 1 });
        f.link('Draft the reminder', 'Chase updates for the sheet');
        f.link('Chase the client?', 'Tell the owner', { out: 1 });
        f.chain('Tell the owner', 'Mark as escalated', 'Update escalated requests');
      },
    },
    {
      slug: '05-regulatory-news-digest',
      name: 'Regulatory news digest',
      summary: 'Every Monday the regulator and law-update feeds you follow are read, filtered to the topics you care about, and turned into one short email digest with a plain summary of each update and a link to the source.',
      accounts: ['Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every Monday at 07:30.',
      setup: [
        'Put the RSS or Atom feeds you follow in **feeds** (comma or new line between them). Most regulators, government departments and law firm blogs publish one: look for "RSS" or "subscribe" on their news page.',
        'Set **topics** to the words that matter to your practice. Only updates that mention at least one are included (leave it empty to include everything).',
        'Set **digestTo** (one or more emails, comma-separated), **lookbackDays** and **maxItems**.',
        'The summaries are written by AI from the feed text only. Always read the source before acting on an update.',
      ],
      test: 'Click **Test workflow**. With your real feeds it reads the last 7 days; to see the full path straight away, make sure at least one feed has a recent post that mentions one of your topics. The digest arrives as an HTML email.',
      build(f) {
        f.schedule('Every Monday', '30 7 * * 1'); f.manual();
        f.settings([
          ['businessName', 'Your Firm'], ['timezone', 'Europe/London'],
          ['feeds', 'https://example.com/regulator/news.rss, https://example.com/law-updates/feed.xml'],
          ['topics', 'data protection, privacy, GDPR, anti-money laundering, AML, consumer, contract, employment, AI, sanctions'],
          ['digestTo', 'team@example.com'], ['lookbackDays', 7, 'number'], ['maxItems', 12, 'number'],
        ]);
        f.code('List the feeds', `return String(${S('feeds')}).split(/[\\s,]+/).map(u => u.trim()).filter(u => /^https?:\\/\\//.test(u)).map(url => ({ json: { url } }));`);
        const ago = d => new Date(Date.now() - d * 864e5).toISOString();
        f.rss('Read the feeds', ex('$json.url'), { mock: [
          { title: 'Updated guidance on international data transfers', link: 'https://example.com/regulator/news/data-transfers-guidance', isoDate: ago(2), contentSnippet: 'The regulator has updated its guidance on transfers of personal data abroad. It explains when a transfer risk assessment is needed and adds new examples for cloud services and remote access by overseas staff.' },
          { title: 'Consultation opens on consumer contract cancellation rights', link: 'https://example.com/law-updates/consumer-cancellation-consultation', isoDate: ago(4), contentSnippet: 'A consultation proposes clearer cancellation rights for subscription contracts, including a reminder before a free trial turns into a paid plan. Responses close in eight weeks.' },
          { title: 'Anti-money laundering: supervisory priorities for next year', link: 'https://example.com/regulator/news/aml-priorities', isoDate: ago(1), content: '<p>The supervisor has published its <b>AML priorities</b>, with a focus on client due diligence records, source of funds checks and staff training for smaller firms.</p>' },
          { title: 'Office closure over the holiday period', link: 'https://example.com/regulator/news/holiday-closure', isoDate: ago(3), contentSnippet: 'Our helpline will be closed between the bank holidays.' },
          { title: 'Using AI tools in recruitment: what employers should check', link: 'https://example.com/law-updates/ai-recruitment', isoDate: ago(5), contentSnippet: 'New guidance for employers using AI to sift CVs covers transparency with candidates, human review of decisions and checking tools for bias.' },
          { title: 'Annual report published', link: 'https://example.com/regulator/news/annual-report', isoDate: ago(20), contentSnippet: 'Our annual report on data protection complaints is now available.' },
          { title: 'Updated guidance on international data transfers', link: 'https://example.com/regulator/news/data-transfers-guidance', isoDate: ago(2), contentSnippet: 'Duplicate from a second feed.' },
        ] });
        f.code('Pick what matters', `${DATE_FN}
const since = Date.now() - (Number(${S('lookbackDays')}) || 7) * 864e5;
const max = Number(${S('maxItems')}) || 12;
const topics = String(${S('topics')} || '').split(',').map(t => t.trim()).filter(Boolean);
const esc = s => s.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&');
const res = topics.map(t => ({ t, re: new RegExp('\\\\b' + esc(t) + '\\\\b', 'i') }));
const strip = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\\s+/g, ' ').trim();
const seen = new Set(), items = [];
for (const { json: e } of $input.all()) {
  const when = Date.parse(e.isoDate || e.pubDate || '');
  if (!e.title || isNaN(when) || when < since) continue;
  const key = (e.link || e.title).toLowerCase();
  if (seen.has(key)) continue; seen.add(key);
  const snippet = strip(e.contentSnippet || e.content || e.summary).slice(0, 600);
  const hits = res.filter(r => r.re.test(e.title + ' ' + snippet)).map(r => r.t);
  if (topics.length && !hits.length) continue;
  let source = ''; try { source = new URL(e.link).hostname.replace(/^www\\./, ''); } catch (err) { source = e.creator || ''; }
  items.push({ title: e.title, link: e.link || '', when, date: stamp(new Date(when)).slice(0, 10), source, snippet, topics: hits });
}
items.sort((a, b) => b.topics.length - a.topics.length || b.when - a.when);
const picked = items.slice(0, max).map((it, i) => ({ ...it, n: i + 1 }));
return [{ json: { items: picked, count: picked.length, skipped: items.length - picked.length, from: iso(since), to: todayISO } }];`);
        f.if('Anything new?', [[ex('$json.count'), 'number:gt', 0]]);
        f.ai('Summarise the updates', {
          system: ex(`'You write a short weekly regulatory digest for ' + ${S('businessName')} + '. Summarise each update using only its title and text as given. Never add facts, dates or legal conclusions that are not in the text, and never give advice: say who it may be relevant to, not what they must do. Plain English, short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Updates from the last {{ $('Settings').first().json.lookbackDays }} days:

{{ $json.items.map(i => i.n + '. ' + i.title + ' (' + i.source + ', ' + i.date + ')\\n' + i.snippet).join('\\n\\n') }}

Return JSON with:
- intro: one sentence on the main themes this week
- items: one entry per update, each {"n": the number above, "summary": 1-2 sentences from the text given, "who_it_may_affect": a few words, "priority": "high", "medium" or "low" for a small professional firm}`,
          mock: JSON.stringify({ intro: 'This week: new data transfer guidance, AML supervision priorities, AI in recruitment and a consumer contracts consultation.', items: [
            { n: 1, summary: 'The regulator has updated its guidance on sending personal data abroad, including when a transfer risk assessment is needed and new cloud and remote-access examples.', who_it_may_affect: 'Firms using overseas cloud services or staff', priority: 'high' },
            { n: 2, summary: 'The AML supervisor will focus next year on client due diligence records, source of funds checks and staff training at smaller firms.', who_it_may_affect: 'Firms in scope for AML supervision', priority: 'high' },
            { n: 3, summary: 'Guidance for employers using AI to sift CVs covers telling candidates, keeping a human in the decision and checking tools for bias.', who_it_may_affect: 'Employment clients and our own hiring', priority: 'medium' },
            { n: 4, summary: 'A consultation proposes clearer cancellation rights for subscriptions, including a reminder before a free trial becomes paid. It closes in eight weeks.', who_it_may_affect: 'Clients selling subscriptions to consumers', priority: 'medium' },
          ] }),
        });
        f.code('Read the AI answer', parseAi('Summarise the updates', 'Pick what matters', { intro: '', items: [] }).replace("...defaults, ...ai,", "...defaults, ...ai, items: $('Pick what matters').item.json.items, ai_items: Array.isArray(ai.items) ? ai.items : [],"), { each: true });
        f.code('Build the email', `${DATE_FN}
const d = $json;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const byN = Object.fromEntries(d.ai_items.map(a => [Number(a.n), a]));
const rank = { high: 0, medium: 1, low: 2 };
const items = d.items.map(i => ({ ...i, ai: byN[i.n] || {} })).sort((a, b) => (rank[a.ai.priority] ?? 1) - (rank[b.ai.priority] ?? 1));
const colour = { high: '#c4513f', medium: '#d9a441', low: '#788078' };
const blocks = items.map(i => {
  const p = i.ai.priority || 'medium';
  return '<tr><td style="padding:14px 0;border-bottom:1px solid #e5e5e5">'
    + '<div style="font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:' + (colour[p] || '#788078') + '"><b>' + esc(p) + '</b> · ' + esc(i.source) + ' · ' + esc(i.date) + (i.topics.length ? ' · ' + esc(i.topics.join(', ')) : '') + '</div>'
    + '<div style="font-size:16px;margin:4px 0"><a href="' + esc(i.link) + '" style="color:#1a1a1a">' + esc(i.title) + '</a></div>'
    + '<div style="font-size:14px;color:#333">' + esc(i.ai.summary || i.snippet) + '</div>'
    + (i.ai.who_it_may_affect ? '<div style="font-size:13px;color:#666;margin-top:4px">May be relevant to: ' + esc(i.ai.who_it_may_affect) + '</div>' : '')
    + '</td></tr>';
}).join('');
const html = '<div style="font-family:Helvetica,Arial,sans-serif;max-width:640px">'
  + '<h2 style="margin:0 0 4px">Regulatory digest</h2><div style="color:#666;font-size:13px">' + esc(nice(d.from)) + ' to ' + esc(nice(d.to)) + ' · ' + d.count + ' update' + (d.count === 1 ? '' : 's') + (d.skipped ? ' (' + d.skipped + ' more not shown)' : '') + '</div>'
  + (d.intro ? '<p style="font-size:15px">' + esc(d.intro) + '</p>' : '')
  + '<table style="width:100%;border-collapse:collapse">' + blocks + '</table>'
  + '<p style="font-size:12px;color:#888;margin-top:16px">Summaries are written by AI from the feed text only. Read the source before acting, and have a qualified person assess what an update means for you or your clients.</p></div>';
return { json: { subject: 'Regulatory digest: ' + d.count + ' update' + (d.count === 1 ? '' : 's') + ' (week to ' + nice(d.to) + ')', html } };`, { each: true });
        f.gmailSend('Send the digest', { to: ex(S('digestTo')), subject: ex('$json.subject'), message: ex('$json.html'), html: true });
        f.chain('Every Monday', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'List the feeds', 'Read the feeds', 'Pick what matters', 'Anything new?', 'Summarise the updates', 'Read the AI answer', 'Build the email', 'Send the digest');
      },
    },
    {
      slug: '06-nda-request-to-draft',
      name: 'NDA request to draft',
      summary: 'Someone in the team fills in a short NDA request and gets a draft built from your firm’s own template, waiting in Gmail drafts with a cover note. Anything outside your standard terms is flagged for a lawyer before it goes out.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your NDA request form posts to the workflow’s webhook URL.',
      setup: [
        'Paste your firm’s approved NDA wording into **ndaTemplate** in Settings, replacing the sample. Placeholders it fills: `{TITLE}`, `{DATE}`, `{OUR_NAME}`, `{OUR_ADDRESS}`, `{OUR_SIGNATORY}`, `{COUNTERPARTY}`, `{COUNTERPARTY_ADDRESS}`, `{PURPOSE}`, `{TERM_YEARS}`, `{GOVERNING_LAW}` and `{WHO_DISCLOSES}` (taken from **mutualWording** or **oneWayWording**).',
        'Point your internal form at the **NDA request form** node’s Production URL. Fields it reads: requester_name, requester_email, counterparty, counterparty_address, contact_name, contact_email, purpose, type (mutual or one-way), term_years, notes.',
        'The NDA text comes only from your template: the AI never writes or changes contract wording. It compares the request (especially the notes) with your standard terms and lists anything for a lawyer to look at.',
        'Nothing is sent to the other side. The draft waits in Gmail drafts of the connected account, and the requester and **legalEmail** get the flags.',
      ],
      test: 'Click **Test workflow**. Lena’s request for a mutual NDA with Brightwave Robotics is filled from the template, three points are flagged (a longer confidentiality period, a non-solicit request and a possible foreign law request), the NDA is logged and a draft appears in Gmail.',
      build(f) {
        f.webhook('NDA request form', 'nda-request');
        f.manual(); f.sample([{ body: { requester_name: 'Lena Ortiz', requester_email: 'lena.ortiz@example.com', counterparty: 'Brightwave Robotics GmbH', counterparty_address: '12 Example Strasse, Munich, Germany', contact_name: 'Tomas Weber', contact_email: 'tomas.weber@example.com', purpose: 'evaluating a joint product pilot', type: 'mutual', term_years: '', notes: 'They mentioned wanting a 10-year confidentiality period and a non-solicit clause. Their legal team is in Munich.' } }]);
        f.settings([
          ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'], ['businessName', 'Your Firm Ltd'], ['ourAddress', '1 Example Street, London'], ['ourSignatory', 'Alex Kerr, Director'],
          ['legalEmail', 'legal@example.com'], ['defaultTermYears', 2, 'number'], ['governingLaw', 'England and Wales'], ['timezone', 'Europe/London'],
          ['mutualWording', 'Each party may disclose confidential information to the other, and each is a receiving party.'],
          ['oneWayWording', '{OUR_NAME} will disclose confidential information to {COUNTERPARTY}, which is the receiving party.'],
          ['ndaTemplate', NDA_TEMPLATE],
        ]);
        f.code('Fill the template', `${DATE_FN}
${PICK_FN}
const s = $('Settings').first().json;
const typeRaw = pick('type', 'nda_type').toLowerCase();
const mutual = !/one|unilateral|single/.test(typeRaw);
const termGiven = Number(pick('term_years', 'term').replace(/[^\\d.]/g, '')) || 0;
const term = termGiven || Number(s.defaultTermYears) || 2;
const r = { requesterName: pick('requester_name', 'name'), requesterEmail: pick('requester_email', 'email').toLowerCase(), counterparty: pick('counterparty', 'company'), counterpartyAddress: pick('counterparty_address', 'address'),
  contactName: pick('contact_name'), contactEmail: pick('contact_email').toLowerCase(), purpose: pick('purpose'), notes: pick('notes', 'comments') };
const values = { TITLE: mutual ? 'MUTUAL NON-DISCLOSURE AGREEMENT' : 'NON-DISCLOSURE AGREEMENT (ONE-WAY)', DATE: new Date(toDay(todayISO)).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }),
  OUR_NAME: s.businessName, OUR_ADDRESS: s.ourAddress, OUR_SIGNATORY: s.ourSignatory, COUNTERPARTY: r.counterparty, COUNTERPARTY_ADDRESS: r.counterpartyAddress, PURPOSE: r.purpose,
  TERM_YEARS: term, GOVERNING_LAW: s.governingLaw, WHO_DISCLOSES: mutual ? s.mutualWording : s.oneWayWording };
let text = String(s.ndaTemplate || '');
// Two passes, because the mutual / one-way wording has placeholders of its own.
for (let i = 0; i < 2; i++) text = text.replace(/\\{([A-Z_]+)\\}/g, (m, k) => values[k] !== undefined && String(values[k]).trim() ? String(values[k]) : '[TO COMPLETE: ' + k.toLowerCase().replace(/_/g, ' ') + ']');
const missing = [...new Set(text.match(/\\[TO COMPLETE: [^\\]]+\\]/g) || [])].map(x => x.slice(14, -1));
const initials = (r.counterparty.replace(/[^A-Za-z ]/g, '').trim().slice(0, 3) || 'NDA').toUpperCase();
return { json: { ...r, ndaId: 'NDA-' + todayISO.replace(/-/g, '').slice(2) + '-' + initials, Date: stamp(), type: mutual ? 'Mutual' : 'One-way', term, termGiven, governingLaw: s.governingLaw, ndaText: text, missing } };`, { each: true });
        f.ai('Check the request', {
          system: ex(`'You help the legal team at ' + ${S('businessName')} + ' review NDA requests. The NDA itself is filled from the firm\\'s approved template: you never write or change contract wording and you never give legal advice. Compare the request with the firm\\'s standard terms and flag anything a qualified person should look at. Never invent facts. Keep it short. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Our standard terms: {{ $json.type }} NDA, {{ $('Settings').first().json.defaultTermYears }} years, governed by the laws of {{ $json.governingLaw }}, using our own template.

Request
Requested by: {{ $json.requesterName }}
Counterparty: {{ $json.counterparty }} ({{ $json.counterpartyAddress || 'no address given' }})
Contact: {{ $json.contactName }} {{ $json.contactEmail }}
Purpose: {{ $json.purpose || 'not given' }}
Type asked for: {{ $json.type }} · Term asked for: {{ $json.termGiven ? $json.termGiven + ' years' : 'not given (standard used)' }}
Notes: {{ $json.notes || 'none' }}
Fields still to complete: {{ $json.missing.join(', ') || 'none' }}

Return JSON with:
- flags: up to 5 short points that differ from our standard or need a person to look at (for example a longer term, non-solicit, IP or exclusivity terms, another governing law, personal data being shared, the other side wanting to use their own paper, missing details)
- needs_legal_review: true if there is any flag, else false
- purpose_check: one sentence on whether the purpose is clear enough to describe in the NDA
- cover_subject: subject line for sending the draft to the other side
- cover_body: under 90 words to {{ $json.contactName || 'the contact' }}, friendly, says our draft NDA is below for their review, no legal commentary, signed off as {{ $json.requesterName }}, {{ $('Settings').first().json.businessName }}`,
          mock: JSON.stringify({ flags: ['They want a 10-year confidentiality period; our standard is 2 years.', 'They asked for a non-solicitation clause, which is not in our template.', 'Their legal team is in Germany, so they may ask for a different governing law.'], needs_legal_review: true, purpose_check: 'Clear: evaluating a joint product pilot.', cover_subject: 'Draft mutual NDA: Your Firm Ltd and Brightwave Robotics GmbH', cover_body: 'Hi Tomas,\n\nThanks for the call. As promised, our draft mutual NDA for the pilot evaluation is below. Have a look and let me know if you have any comments; otherwise we can arrange signatures.\n\nBest regards,\nLena Ortiz\nYour Firm Ltd' }),
        });
        f.code('Read the AI answer', parseAi('Check the request', 'Fill the template', { flags: [], needs_legal_review: true, purpose_check: '', cover_subject: 'Draft NDA for your review', cover_body: 'Hello,\n\nOur draft NDA is below for your review.\n\nKind regards' }), { each: true });
        f.code('Row for the sheet', `const n = $json;
const flags = [...(Array.isArray(n.flags) ? n.flags : [n.flags]).filter(Boolean), ...n.missing.map(m => 'Missing: ' + m)].map(x => String(x).trim().replace(/[.;]+$/, ''));
const review = n.needs_legal_review === true || String(n.needs_legal_review).toLowerCase() === 'true' || flags.length > 0;
return { json: { 'NDA ID': n.ndaId, Date: n.Date, 'Requested by': n.requesterName, 'Requester email': n.requesterEmail, Counterparty: n.counterparty, 'Counterparty contact': n.contactEmail,
  Type: n.type, Purpose: n.purpose, 'Term (years)': n.term, 'Governing law': n.governingLaw, Flags: flags.join('; '), 'Needs legal review': review ? 'Yes' : 'No', Status: review ? 'Draft: legal review needed' : 'Draft: ready to check' } };`, { each: true });
        f.sheetAppend('Log the NDA', 'NDAs');
        f.gmailDraft('Draft to the other side', {
          to: ex(`$('Read the AI answer').item.json.contactEmail || $('Read the AI answer').item.json.requesterEmail`),
          subject: ex(`$('Read the AI answer').item.json.cover_subject`),
          message: ex(`$('Read the AI answer').item.json.cover_body + '\\n\\n----------\\n\\n' + $('Read the AI answer').item.json.ndaText`),
        });
        f.gmailSend('Tell the requester and legal', {
          to: ex(`[$('Read the AI answer').item.json.requesterEmail, $('Settings').first().json.legalEmail].filter(Boolean).join(',')`),
          subject: ex(`$('Row for the sheet').item.json.Status + ': NDA with ' + $('Read the AI answer').item.json.counterparty + ' (' + $('Read the AI answer').item.json.ndaId + ')'`),
          message: `=A draft {{ $('Read the AI answer').item.json.type.toLowerCase() }} NDA with {{ $('Read the AI answer').item.json.counterparty }} is waiting in Gmail drafts, addressed to {{ $('Read the AI answer').item.json.contactEmail || 'you (no contact email was given)' }}. Nothing has been sent.

Points to check before it goes out:
{{ $('Row for the sheet').item.json.Flags ? $('Row for the sheet').item.json.Flags.split('; ').map(x => '- ' + x).join('\\n') : '- none flagged' }}

Purpose: {{ $('Read the AI answer').item.json.purpose_check || $('Read the AI answer').item.json.purpose }}
Term: {{ $('Read the AI answer').item.json.term }} years · Law: {{ $('Read the AI answer').item.json.governingLaw }}

The wording comes from the firm's template; the flags are an AI first pass. A qualified person should review them, and any changes the other side asks for, before signature.`,
        });
        f.chain('NDA request form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Fill the template', 'Check the request', 'Read the AI answer', 'Row for the sheet', 'Log the NDA', 'Draft to the other side', 'Tell the requester and legal');
      },
    },
  ],
};
