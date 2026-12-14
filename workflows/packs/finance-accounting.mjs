// Finance & Accounting pack: 6 workflows that share one Google Sheet
// (tabs: Invoices, Sales invoices, Transactions, Rules, Expenses, Close checklist, Accounts, Cash).
// Every sum, date and check is worked out in Code nodes. The AI only reads documents and writes text.
import { createHash } from 'node:crypto';
import { S, ex, parseAi, NOW_FN } from '../lib/n8n.mjs';

const js = String.raw; // Code node bodies: written as plain JavaScript (no double escaping).
const wid = s => { const h = createHash('sha1').update(`finance-accounting/${s}`).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };

const BASE = [
  ['sheetId', 'PASTE_YOUR_GOOGLE_SHEET_ID'],
  ['businessName', 'Your Company'],
  ['yourName', 'Sam Carter'],
  ['financeEmail', 'finance@example.com'],
  ['timezone', 'Europe/London'],
  ['baseCurrency', 'GBP'],
  ['dateFormat', 'DD/MM/YYYY'],
];

export const SHEETS = {
  Invoices: ['Received', 'From', 'Subject', 'Type', 'Supplier', 'Invoice number', 'Invoice date', 'Due date', 'Currency', 'Net', 'Tax', 'Total', 'Category', 'Description', 'File', 'Check', 'Status'],
  'Sales invoices': ['Invoice number', 'Client', 'Contact name', 'Email', 'Amount', 'Currency', 'Issued', 'Due date', 'Status', 'Reminders sent', 'Last reminder'],
  Transactions: ['ID', 'Date', 'Description', 'Amount', 'Category', 'Categorised by', 'Needs review', 'Note'],
  Rules: ['Contains', 'Category'],
  Expenses: ['Expense ID', 'Submitted', 'Name', 'Email', 'Date', 'Merchant', 'Category', 'Amount', 'Currency', 'Description', 'Receipt', 'Policy flags', 'AI notes', 'Status', 'Decided'],
  'Close checklist': ['Task', 'Owner', 'Owner email', 'Due working day', 'Month', 'Status', 'Done on', 'Notes'],
  Accounts: ['Account', 'Type', 'Currency', 'Balance', 'Updated'],
  Cash: ['Week', 'Cash', 'Money due in', 'Overdue from clients', 'Bills due', 'Fixed costs', 'Projected', 'Change'],
};

// ---- shared Code snippets ---------------------------------------------------------------------
const DATES = js`const tzone = $('Settings').first().json.timezone || 'UTC';
const ymd = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: tzone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const today = ymd();
// Reads 2026-12-14, 14/12/2026 (12/14/2026 when dateFormat starts with MM), "14 Dec 2026" and Google Sheets date numbers.
const toISO = (v, fmt) => {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'number' && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + v * 864e5).toISOString().slice(0, 10);
  const s = String(v).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
  m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);
  if (m) { const us = /^MM/i.test(fmt || $('Settings').first().json.dateFormat || ''); const y = m[3].length === 2 ? '20' + m[3] : m[3]; return y + '-' + (us ? m[1] : m[2]).padStart(2, '0') + '-' + (us ? m[2] : m[1]).padStart(2, '0'); }
  const t = Date.parse(s + (/\d{4}$/.test(s) ? ' 12:00 UTC' : '')); return isNaN(t) ? '' : new Date(t).toISOString().slice(0, 10);
};
const daysFrom = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const nice = iso => iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';`;

const MONEY = js`// Reads 1,234.56 · 1.234,56 · 1 234,56 · (45.00) · -45 · £45.00 as numbers.
const toNum = v => {
  if (typeof v === 'number') return v;
  let s = String(v === null || v === undefined ? '' : v).trim(); if (!s) return NaN;
  const neg = /^\(.*\)$/.test(s) || /^[^\d]*-/.test(s) || /-\s*$/.test(s);
  s = s.replace(/[^\d.,]/g, '');
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  if (c > -1 && d > -1) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c > -1) s = /^\d+,\d{1,2}$/.test(s) ? s.replace(',', '.') : s.replace(/,/g, '');
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  const n = parseFloat(s); return isNaN(n) ? NaN : (neg ? -n : n);
};
const round2 = n => Math.round(n * 100) / 100;
const money = (n, cur) => { try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency: cur || $('Settings').first().json.baseCurrency || 'GBP' }).format(n); } catch (e) { return (cur || '') + ' ' + Number(n).toFixed(2); } };`;

const HASH = js`const cyrb53 = (str, seed = 0) => { let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed; for (let i = 0, ch; i < str.length; i++) { ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507); h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507); h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0'); };`;
const cyrb53 = new Function(`${HASH}\nreturn cyrb53;`)();

const NO_ADVICE = 'Not professional advice. Have a qualified person check anything important before you rely on it.';

// ---- sample data (test runs and the sheet template) ---------------------------------------------
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
const monthOf = back => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - back); return d.toISOString().slice(0, 7); };
const SALES = [
  { 'Invoice number': 'INV-1001', Client: 'Brightside Café', 'Contact name': 'Ana Silva', Email: 'ana.silva@example.com', Amount: 2400, Currency: 'GBP', Issued: day(-50), 'Due date': day(-20), Status: 'Sent', 'Reminders sent': 1, 'Last reminder': day(-9) },
  { 'Invoice number': 'INV-1004', Client: 'J Smith Design', 'Contact name': 'Jo Smith', Email: 'jo.smith@example.com', Amount: 1800, Currency: 'GBP', Issued: day(-33), 'Due date': day(-3), Status: 'Sent', 'Reminders sent': 0, 'Last reminder': '' },
  { 'Invoice number': 'INV-1006', Client: 'Oakview Dental', 'Contact name': 'Raj Patel', Email: 'raj.patel@example.com', Amount: 950, Currency: 'GBP', Issued: day(-40), 'Due date': day(-10), Status: 'Paid', 'Reminders sent': 0, 'Last reminder': '' },
  { 'Invoice number': 'INV-1007', Client: 'Lumen Studio', 'Contact name': 'Kim Lowe', Email: 'kim.lowe@example.com', Amount: 3600, Currency: 'GBP', Issued: day(-28), 'Due date': day(2), Status: 'Sent', 'Reminders sent': 0, 'Last reminder': '' },
  { 'Invoice number': 'INV-1008', Client: 'Harbour Coffee Co', 'Contact name': 'Lucy Bennett', Email: 'lucy.bennett@example.com', Amount: 1250, Currency: 'GBP', Issued: day(-12), 'Due date': day(18), Status: 'Sent', 'Reminders sent': 0, 'Last reminder': '' },
  { 'Invoice number': 'INV-1003', Client: 'Pine & Co', 'Contact name': 'Lee Pine', Email: 'lee.pine@example.com', Amount: 700, Currency: 'GBP', Issued: day(-70), 'Due date': day(-40), Status: 'Disputed', 'Reminders sent': 2, 'Last reminder': day(-25) },
];
const BILLS = [
  { Received: day(-4) + ' 09:14', From: 'accounts@example.com', Subject: 'Invoice INV-2190 from Brightline Software', Type: 'invoice', Supplier: 'Brightline Software Ltd', 'Invoice number': 'INV-2190', 'Invoice date': day(-34), 'Due date': day(-4), Currency: 'GBP', Net: 900, Tax: 180, Total: 1080, Category: 'Software', Description: 'Project management licences', File: 'INV-2190.pdf', Check: '', Status: 'Paid' },
  { Received: day(-10) + ' 11:02', From: 'billing@example.com', Subject: 'Your office lease invoice', Type: 'invoice', Supplier: 'Northgate Offices', 'Invoice number': 'NG-5521', 'Invoice date': day(-10), 'Due date': day(5), Currency: 'GBP', Net: 1750, Tax: 350, Total: 2100, Category: 'Rent', Description: 'Office rent, January', File: 'NG-5521.pdf', Check: '', Status: 'To pay' },
  { Received: day(-17) + ' 08:40', From: 'invoices@example.com', Subject: 'Cloudhost invoice 88412', Type: 'invoice', Supplier: 'Cloudhost', 'Invoice number': '88412', 'Invoice date': day(-16), 'Due date': day(-2), Currency: 'GBP', Net: 74.99, Tax: 15, Total: 89.99, Category: 'Software', Description: 'Web hosting', File: '', Check: '', Status: 'To pay' },
];
const BANK_CSV = [
  { Date: '01/12/2026', Description: 'STRIPE PAYOUT', 'Money out': '', 'Money in': '2,340.50', Balance: '20,180.40' },
  { Date: '02/12/2026', Description: 'GOOGLE *ADS4471', 'Money out': '450.00', 'Money in': '', Balance: '19,730.40' },
  { Date: '03/12/2026', Description: 'ADOBE *CREATIVE CLD', 'Money out': '59.98', 'Money in': '', Balance: '19,670.42' },
  { Date: '04/12/2026', Description: 'TFL TRAVEL CH', 'Money out': '12.40', 'Money in': '', Balance: '19,658.02' },
  { Date: '05/12/2026', Description: 'PRET A MANGER 123', 'Money out': '8.95', 'Money in': '', Balance: '19,649.07' },
  { Date: '08/12/2026', Description: 'HMRC VAT', 'Money out': '3,120.00', 'Money in': '', Balance: '16,529.07' },
  { Date: '09/12/2026', Description: 'J SMITH DESIGN INV-0998', 'Money out': '', 'Money in': '1,800.00', Balance: '18,329.07' },
  { Date: '10/12/2026', Description: 'NORTHGATE OFFICES', 'Money out': '2,100.00', 'Money in': '', Balance: '16,229.07' },
  { Date: '11/12/2026', Description: 'AMZNMKTPLACE', 'Money out': '34.99', 'Money in': '', Balance: '16,194.08' },
];
const RULES = [
  { Contains: 'stripe payout', Category: 'Sales' }, { Contains: 'google *ads', Category: 'Advertising' }, { Contains: 'adobe', Category: 'Software' },
  { Contains: 'hmrc', Category: 'Tax' }, { Contains: 'northgate offices', Category: 'Rent' },
];
const TRANSACTIONS = [{ ID: cyrb53('2026-12-03|-59.98|adobe *creative cld'), Date: '2026-12-03', Description: 'ADOBE *CREATIVE CLD', Amount: -59.98, Category: 'Software', 'Categorised by': 'Rule', 'Needs review': '', Note: '' }];
const CLOSE = [
  ['Bank reconciliation (all accounts)', 'Priya Shah', 'priya.shah@example.com', 3, 'Done', day(-5)],
  ['Post sales invoices and credit notes', 'Priya Shah', 'priya.shah@example.com', 3, 'Done', day(-6)],
  ['Supplier bills and accruals', 'Tom Reid', 'tom.reid@example.com', 4, 'In progress', ''],
  ['Payroll journal', 'Tom Reid', 'tom.reid@example.com', 5, 'To do', ''],
  ['Prepayments and deferred income', 'Tom Reid', 'tom.reid@example.com', 6, 'To do', ''],
  ['VAT return check', 'Priya Shah', 'priya.shah@example.com', 8, 'To do', ''],
  ['Management accounts pack', 'Sam Carter', 'sam.carter@example.com', 10, 'To do', ''],
  ['Board report', 'Sam Carter', 'sam.carter@example.com', 15, 'To do', ''],
].map(([Task, Owner, email, due, Status, done], i) => ({ Task, Owner, 'Owner email': email, 'Due working day': due, Month: i === 7 ? monthOf(2) : monthOf(1), Status: i === 7 ? 'Done' : Status, 'Done on': i === 7 ? day(-40) : done, Notes: '' }));
const ACCOUNTS = [
  { Account: 'Business current account', Type: 'Bank', Currency: 'GBP', Balance: 18450.2, Updated: day(-2) },
  { Account: 'Business savings', Type: 'Savings', Currency: 'GBP', Balance: 25000, Updated: day(-30) },
  { Account: 'Euro account', Type: 'Bank', Currency: 'EUR', Balance: 3200, Updated: day(-1) },
];
const CASH = [{ Week: day(-7), Cash: 41200, 'Money due in': 6100, 'Overdue from clients': 2400, 'Bills due': 3800, 'Fixed costs': 7828.95, Projected: 35671.05, Change: '' }];
const EXPENSES = [{ 'Expense ID': 'EXP-261201-3F2A', Submitted: '2026-12-01 10:12', Name: 'Jordan Lee', Email: 'jordan.lee@example.com', Date: '2026-11-28', Merchant: 'Pret A Manger', Category: 'Meals', Amount: 12.5, Currency: 'GBP', Description: 'Lunch during client workshop', Receipt: '', 'Policy flags': '', 'AI notes': '', Status: 'Auto-approved', Decided: '2026-12-01 10:12' }];

export default {
  id: 'finance-accounting',
  sheets: SHEETS,
  examples: { Invoices: BILLS, 'Sales invoices': SALES, Transactions: TRANSACTIONS, Rules: RULES, Expenses: EXPENSES, 'Close checklist': CLOSE, Accounts: ACCOUNTS, Cash: CASH },
  workflows: [
    {
      slug: '01-invoice-and-receipt-extraction',
      name: 'Invoice and receipt extraction',
      summary: 'Bills and receipts that land in Gmail are read (PDF or email body), checked and added to your Invoices sheet: supplier, number, dates, net, tax, total and category. You get an email when something doesn’t add up, a bill is large or one is due soon.',
      accounts: ['Gmail', 'Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Checks Gmail every minute for new emails that look like invoices or receipts.',
      setup: [
        'Edit the search in the **New invoice email** node if your suppliers use other words, or point it at a label (e.g. `label:bills`) and set up a Gmail filter that applies it.',
        'Set **categories** to match your chart of accounts, plus **alertOver** (a total that always gets an email) and **alertDays** (bills due within this many days) in Settings.',
        'The AI copies figures exactly as printed; the **Check the numbers** node then checks net + tax = total, works out the due date from the payment terms and spots duplicates. Scanned PDFs without a text layer are flagged for a manual check.',
      ],
      test: 'Click **Test workflow**. The sample Brightline Software invoice (net £1,200, VAT £240, total £1,440, 30 days) is added to Invoices with its due date worked out, and you get an alert because it is over your **alertOver** amount.',
      build(f) {
        f.gmailTrigger('New invoice email', { q: '-from:me -in:sent (invoice OR receipt OR bill OR "credit note" OR "payment confirmation" OR "amount due")' });
        f.code('Find the PDF', js`// Picks the first PDF attachment (logos in email signatures are skipped). No PDF? The email text is used instead.
const e = $json, bin = $input.item.binary || {};
const key = Object.keys(bin).find(k => /pdf/i.test(bin[k].mimeType || '') || /\.pdf$/i.test(bin[k].fileName || ''));
const from = ((e.from || {}).value || [])[0] || {};
const body = String(e.text || String(e.html || '').replace(/<[^>]+>/g, ' ')).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
return { json: { messageId: e.id || '', from: String(from.address || '').toLowerCase(), fromName: from.name || '', subject: e.subject || '', received: e.date || '', body: body.slice(0, 8000), pdfName: key ? bin[key].fileName || 'attachment.pdf' : '' }, binary: key ? { invoice: bin[key] } : {} };`, { each: true });
        f.if('Has a PDF?', [[ex('$json.pdfName'), 'string:notEmpty']]);
        f.extractPdf('Read the PDF', { binary: 'invoice', mock: 'INVOICE INV-2291' });
        f.code('PDF text', js`const e = $('Find the PDF').item.json, text = String($json.text || '').trim();
// A scanned PDF has no text layer: fall back to the email text and flag it.
return { json: { ...e, scanned: text.length < 40, docText: (text.length < 40 ? e.body : text).slice(0, 15000) } };`, { each: true });
        f.code('Use the email text', js`return { json: { ...$json, scanned: false, docText: $json.body } };`, { each: true });
        f.manual(); f.sample([{ messageId: '18c3a9f0d1e2b3c4', from: 'accounts@example.com', fromName: 'Brightline Software', subject: 'Invoice INV-2291 from Brightline Software', received: '2026-12-14T09:12:00.000Z', body: 'Hi, please find attached invoice INV-2291. Thanks, Brightline accounts', pdfName: 'INV-2291.pdf', scanned: false,
          docText: `BRIGHTLINE SOFTWARE LTD
12 Mill Yard, Leeds LS1 4AB
VAT reg. GB 123 4567 89

INVOICE
Invoice number: INV-2291
Invoice date: 10 December 2026
Bill to: Your Company

Description                         Qty   Unit price    Amount
Project management licences          12      £75.00    £900.00
Onboarding workshop (half day)        1     £300.00    £300.00

Subtotal                                             £1,200.00
VAT at 20%                                             £240.00
Total due                                            £1,440.00

Payment terms: 30 days from invoice date
Please quote INV-2291 with your payment.` }]);
        f.settings([...BASE, ['categories', 'Software, Advertising, Rent, Utilities, Travel, Meals, Office supplies, Professional fees, Equipment, Subcontractors, Insurance, Other'], ['alertOver', 1000, 'number'], ['alertDays', 7, 'number']]);
        f.ai('Read the document', {
          system: 'You read invoices and receipts for a bookkeeper. Copy facts exactly as printed in the document. Never calculate, round or guess a figure, and never invent an invoice number, date or supplier: use "" when something is not in the document. Reply ONLY with a JSON object, no other text.',
          prompt: `=Email from: {{ $json.fromName }} <{{ $json.from }}>
Subject: {{ $json.subject }}
Document text:
{{ $json.docText }}

Return JSON with these keys:
- doc_type: "invoice" (a bill to pay), "receipt" (already paid), "credit note", "statement" or "other"
- supplier: the company that issued it
- invoice_number: as printed, or ""
- invoice_date: YYYY-MM-DD, or ""
- due_date: YYYY-MM-DD if a due date is printed, or ""
- payment_terms: as written (e.g. "30 days from invoice date"), or ""
- currency: 3-letter code (GBP, EUR, USD...) if shown or clear from the symbol, or ""
- net: the amount before tax as printed, or ""
- tax: the tax/VAT amount as printed, or ""
- total: the total as printed
- description: what was bought, under 10 words
- category: the best fit from: {{ $('Settings').first().json.categories }}`,
          mock: JSON.stringify({ doc_type: 'invoice', supplier: 'Brightline Software Ltd', invoice_number: 'INV-2291', invoice_date: '2026-12-10', due_date: '', payment_terms: '30 days from invoice date', currency: 'GBP', net: '£1,200.00', tax: '£240.00', total: '£1,440.00', description: 'Project management licences and onboarding workshop', category: 'Software' }),
        });
        f.code('Read the AI answer', parseAi('Read the document', 'Settings', { doc_type: 'other', supplier: '', invoice_number: '', invoice_date: '', due_date: '', payment_terms: '', currency: '', net: '', tax: '', total: '', description: '', category: 'Other' }), { each: true });
        f.sheetRead('Read Invoices', 'Invoices', { mock: BILLS });
        f.code('Check the numbers', js`${DATES}
${MONEY}
const s = $('Settings').first().json;
const cats = String(s.categories || '').split(',').map(c => c.trim()).filter(Boolean);
const norm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const seen = new Map($('Read Invoices').all().map((r, i) => [norm(r.json.Supplier) + '|' + norm(r.json['Invoice number']), r.json.row_number || i + 2]));
const out = [];
for (const { json: d } of $('Read the AI answer').all()) {
  const type = ['invoice', 'receipt', 'credit note', 'statement', 'other'].includes(String(d.doc_type).toLowerCase()) ? String(d.doc_type).toLowerCase() : 'other';
  let net = toNum(d.net), tax = toNum(d.tax), total = toNum(d.total);
  if ((type === 'other' || type === 'statement') && isNaN(total)) continue; // newsletters, reminders without an amount
  const issues = [];
  if (!d.ai_ok) issues.push('The AI reply could not be read');
  if (isNaN(total)) issues.push('No total found');
  if (!isNaN(net) && !isNaN(tax) && !isNaN(total) && Math.abs(net + tax - total) > 0.02) issues.push('Net + tax (' + round2(net + tax).toFixed(2) + ') does not match the total (' + total.toFixed(2) + ')');
  if (isNaN(net) && !isNaN(tax) && !isNaN(total)) net = round2(total - tax);
  if (isNaN(tax) && !isNaN(net) && !isNaN(total)) tax = round2(total - net);
  if (isNaN(tax) && isNaN(net) && !isNaN(total)) { net = total; tax = 0; }
  if (type === 'credit note') { net = -Math.abs(net); tax = -Math.abs(tax); total = -Math.abs(total); }
  const invDate = toISO(d.invoice_date, 'YYYY-MM-DD');
  let due = toISO(d.due_date, 'YYYY-MM-DD');
  const terms = String(d.payment_terms || '');
  if (!due && invDate) { const m = terms.match(/(\d{1,3})\s*days?/i) || terms.match(/net\s*(\d{1,3})/i); if (m) due = addDays(invDate, Number(m[1])); else if (/on receipt|immediate/i.test(terms)) due = invDate; }
  if (type === 'invoice' && !d.invoice_number) issues.push('No invoice number');
  if (type === 'invoice' && !due) issues.push('No due date or payment terms found');
  const dup = d.invoice_number && seen.get(norm(d.supplier) + '|' + norm(d.invoice_number));
  if (dup) issues.push('Possible duplicate of sheet row ' + dup);
  if (d.scanned) issues.push('Scanned PDF without text: figures read from the email, check by hand');
  if (type === 'other' || type === 'statement') issues.push('Not a bill or receipt (' + type + ')');
  const currency = /^[A-Za-z]{3}$/.test(String(d.currency || '').trim()) ? String(d.currency).trim().toUpperCase() : s.baseCurrency;
  const category = cats.find(c => c.toLowerCase() === String(d.category || '').toLowerCase()) || 'Other';
  const status = type === 'receipt' ? 'Paid' : type === 'credit note' ? 'Credit' : type === 'invoice' ? 'To pay' : 'Check';
  const daysToDue = due ? daysFrom(today, due) : null;
  const alerts = [...issues];
  if (status === 'To pay' && daysToDue !== null && daysToDue <= (Number(s.alertDays) || 7)) alerts.push(daysToDue < 0 ? 'Already overdue by ' + (-daysToDue) + ' days' : 'Due in ' + daysToDue + ' days');
  if (!isNaN(total) && Math.abs(total) >= (Number(s.alertOver) || Infinity)) alerts.push('Large amount: ' + money(total, currency));
  out.push({ json: { ...d, type, net, tax, total, currency, category, invDate, due, issues, alerts, status, totalText: isNaN(total) ? '?' : money(total, currency), dueText: nice(due) } });
}
return out;`);
        f.code('Row for the sheet', js`${NOW_FN}
const d = $json, n = v => isNaN(v) ? '' : v;
const got = Date.parse(d.received);
return { json: { Received: stamp(isNaN(got) ? new Date() : new Date(got)), From: d.from, Subject: d.subject, Type: d.type, Supplier: d.supplier, 'Invoice number': d.invoice_number,
  'Invoice date': d.invDate, 'Due date': d.due, Currency: d.currency, Net: n(d.net), Tax: n(d.tax), Total: n(d.total), Category: d.category, Description: d.description,
  File: d.pdfName, Check: d.issues.join('; '), Status: d.issues.length ? 'Check' : d.status } };`, { each: true });
        f.sheetAppend('Save to Invoices', 'Invoices');
        f.if('Anything to flag?', [[ex(`$('Check the numbers').item.json.alerts.length`), 'number:gt', 0]]);
        f.gmailSend('Email finance', {
          to: ex(S('financeEmail')),
          subject: ex(`'Bill to look at: ' + ($('Check the numbers').item.json.supplier || $('Check the numbers').item.json.fromName) + ' ' + $('Check the numbers').item.json.totalText`),
          message: `={{ $('Check the numbers').item.json.supplier || $('Check the numbers').item.json.fromName }} · {{ $('Check the numbers').item.json.type }} {{ $('Check the numbers').item.json.invoice_number }}
Total: {{ $('Check the numbers').item.json.totalText }} · Due: {{ $('Check the numbers').item.json.dueText || 'not given' }} · Category: {{ $('Check the numbers').item.json.category }}

Why you’re getting this:
- {{ $('Check the numbers').item.json.alerts.join('\\n- ') }}

It has been added to the Invoices tab{{ $('Check the numbers').item.json.issues.length ? ' with Status “Check”' : '' }}. Email subject: “{{ $('Check the numbers').item.json.subject }}”`,
        });
        f.chain('New invoice email', 'Find the PDF', 'Has a PDF?', 'Read the PDF', 'PDF text', 'Settings');
        f.link('Has a PDF?', 'Use the email text', { out: 1 });
        f.link('Use the email text', 'Settings');
        f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Read the document', 'Read the AI answer', 'Read Invoices', 'Check the numbers', 'Row for the sheet', 'Save to Invoices', 'Anything to flag?', 'Email finance');
      },
    },
    {
      slug: '02-overdue-invoice-reminders',
      name: 'Overdue invoice reminders',
      summary: 'Unpaid invoices get the right email at the right time: a heads-up before the due date, then a polite, a firmer and a final reminder as they get later. Every email quotes the exact invoice number and amount, and you get a summary.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs on weekdays at 09:30.',
      setup: [
        'Keep your sales invoices in the **Sales invoices** tab. Set **Status** to `Paid` when the money arrives; `Disputed` or `On hold` also stops reminders.',
        'Set **paymentDetails** (how to pay you), **firmAfterDays**, **finalAfterDays**, **minDaysBetween** and **remindBeforeDays** in Settings. **lateFeeText** is only mentioned in final reminders, and only if you fill it in: check your contract terms first.',
        'Leave **autoSend** off to start: reminders are saved as Gmail drafts. If the AI ever leaves out the invoice number or amount, a standard reminder is used instead.',
      ],
      test: 'Paste the example rows from `sheet-template/examples/Sales invoices.csv`, change the due dates so some are past, then click **Test workflow**. Late invoices get a reminder draft matched to how late they are, paid and disputed ones are skipped, and you get a summary email.',
      build(f) {
        f.schedule('Weekdays at 09:30', '30 9 * * 1-5'); f.manual();
        f.settings([...BASE, ['paymentDetails', 'Bank transfer to Your Company, account 00000000, sort code 00-00-00. Please use the invoice number as the reference.'], ['remindBeforeDays', 3, 'number'], ['firmAfterDays', 14, 'number'], ['finalAfterDays', 30, 'number'], ['minDaysBetween', 7, 'number'], ['lateFeeText', ''], ['autoSend', false]]);
        f.sheetRead('Read Sales invoices', 'Sales invoices', { mock: SALES });
        f.code('Who needs a reminder?', js`${DATES}
${MONEY}
const s = $('Settings').first().json;
const stop = ['paid', 'cancelled', 'canceled', 'void', 'written off', 'disputed', 'on hold'];
const firm = Number(s.firmAfterDays) || 14, final = Number(s.finalAfterDays) || 30, gap = Number(s.minDaysBetween) || 7, before = Number(s.remindBeforeDays) || 0;
const open = $('Read Sales invoices').all().map(i => i.json).filter(r => r['Invoice number'] && /@/.test(r.Email || '') && !stop.includes(String(r.Status || '').trim().toLowerCase()));
const owed = {};
for (const r of open) { const k = String(r.Email).toLowerCase() + '|' + (r.Currency || s.baseCurrency); owed[k] = round2((owed[k] || 0) + (toNum(r.Amount) || 0)); }
const out = [];
for (const r of open) {
  const due = toISO(r['Due date']); if (!due) continue;
  const late = daysFrom(due, today); // days past the due date (negative = not due yet)
  const sent = Number(r['Reminders sent']) || 0;
  const last = toISO(r['Last reminder']);
  if (last && daysFrom(last, today) < gap) continue;
  let stage;
  if (late >= 1) stage = Math.min(3, Math.max(late >= final ? 3 : late >= firm ? 2 : 1, sent));
  else if (-late <= before && sent === 0) stage = 0;
  else continue;
  const cur = String(r.Currency || s.baseCurrency).toUpperCase();
  const amount = toNum(r.Amount);
  if (isNaN(amount) || amount <= 0) continue;
  const total = owed[String(r.Email).toLowerCase() + '|' + (r.Currency || s.baseCurrency)];
  out.push({ json: { invoice: String(r['Invoice number']), client: r.Client || '', contact: r['Contact name'] || '', email: r.Email, amount, currency: cur, amountText: money(amount, cur),
    due, dueText: nice(due), late: Math.max(0, late), stage, stageName: ['Due soon', 'Friendly reminder', 'Second reminder', 'Final reminder'][stage], sent,
    payBy: nice(addDays(today, 7)), otherOpen: total > amount ? money(total, cur) : '' } });
}
return out;`);
        f.ai('Write the reminder', {
          system: ex(`'You write payment reminders for ' + ${S('businessName')} + ', signed by ' + ${S('yourName')} + '. Be polite and human at every stage; firmer means clearer, never rude. Copy the invoice number, amount, dates and payment details exactly as given. Never invent fees, interest, legal steps or deadlines that are not given. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Client: {{ $json.client }} (contact: {{ $json.contact || 'not given' }})
Invoice: {{ $json.invoice }} for {{ $json.amountText }}, due {{ $json.dueText }}
{{ $json.late ? $json.late + ' days overdue' : 'Not due yet' }}. Reminders already sent: {{ $json.sent }}.
{{ $json.otherOpen ? 'Their total unpaid with us is ' + $json.otherOpen + '.' : '' }}
Stage: {{ $json.stageName }}
How to pay: {{ $('Settings').first().json.paymentDetails }}
{{ $json.stage === 3 && $('Settings').first().json.lateFeeText ? 'Late payment terms you may mention: ' + $('Settings').first().json.lateFeeText : 'Do not mention fees or interest.' }}

Tone by stage: Due soon = a friendly heads-up. Friendly reminder = polite, assume it was missed. Second reminder = clear and direct, ask for a payment date. Final reminder = firm, ask for payment by {{ $json.payBy }} or a call to agree a plan.

Return JSON with these keys:
- subject: includes the invoice number
- body: under 120 words. Greet by first name (or the company), include the invoice number and the amount exactly as written above, the due date, the payment details, invite them to reply if there is a problem, and sign off as {{ $('Settings').first().json.yourName }}, {{ $('Settings').first().json.businessName }}.`,
          mock: JSON.stringify({ subject: 'Second reminder: invoice INV-1001', body: 'Hi Ana,\n\nI’m following up on invoice INV-1001 for £2,400.00, which was due on {{due}} and is still unpaid.\n\nCould you let me know when we can expect payment? You can pay by bank transfer to Your Company, account 00000000, sort code 00-00-00. Please use the invoice number as the reference.\n\nIf there’s a problem with the invoice, just reply and we’ll sort it out.\n\nBest,\nSam Carter, Your Company' }).replace('{{due}}', new Date(day(-20) + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })),
        });
        f.code('Read the AI answer', parseAi('Write the reminder', 'Who needs a reminder?', { subject: '', body: '' }), { each: true });
        f.code('Safety check', js`// The email must quote the right invoice number and amount. If the AI missed either, a standard reminder is used.
const r = $json, s = $('Settings').first().json;
const first = (r.contact || '').split(' ')[0] || r.client || 'there';
const pay = String(s.paymentDetails || '').trim();
const ok = r.ai_ok && String(r.body).includes(r.invoice) && String(r.body).includes(r.amountText);
const standard = [
  'Hi ' + first + ',\n\nA quick heads-up that invoice ' + r.invoice + ' for ' + r.amountText + ' is due on ' + r.dueText + '.',
  'Hi ' + first + ',\n\nThis is a friendly reminder that invoice ' + r.invoice + ' for ' + r.amountText + ' was due on ' + r.dueText + '. If you’ve already paid, thank you, and please ignore this email.',
  'Hi ' + first + ',\n\nInvoice ' + r.invoice + ' for ' + r.amountText + ' was due on ' + r.dueText + ' and is now ' + r.late + ' days overdue. Could you let us know when we can expect payment?',
  'Hi ' + first + ',\n\nInvoice ' + r.invoice + ' for ' + r.amountText + ' is now ' + r.late + ' days overdue, and this is our final reminder. Please pay by ' + r.payBy + ', or reply so we can agree a payment plan.',
][r.stage] + '\n\nIf there is a problem with the invoice, just reply to this email.\n\nBest,\n' + s.yourName + ', ' + s.businessName;
let body = ok ? String(r.body) : standard;
if (pay && !body.includes(pay)) body = body.replace(/\n\n(Best|Kind regards|Thanks|Many thanks|Regards),/, '\n\nHow to pay: ' + pay + '\n\n$1,');
if (pay && !body.includes(pay)) body += '\n\nHow to pay: ' + pay;
const subject = ok && r.subject ? r.subject : r.stageName + ': invoice ' + r.invoice + ' (' + r.amountText + ')';
return { json: { ...r, subject, body, wording: ok ? 'AI' : 'standard' } };`, { each: true });
        f.if('Send automatically?', [[ex(S('autoSend')), 'boolean:true']]);
        const mail = { to: ex(`$('Safety check').item.json.email`), subject: ex(`$('Safety check').item.json.subject`), message: ex(`$('Safety check').item.json.body`) };
        f.gmailSend('Send the reminder', mail);
        f.gmailDraft('Save as draft', mail);
        f.code('Update for the sheet', js`${DATES}
const r = $('Safety check').item.json;
return { json: { 'Invoice number': r.invoice, 'Reminders sent': r.sent + 1, 'Last reminder': today } };`, { each: true });
        f.sheetUpdate('Update the invoice', 'Sales invoices', 'Invoice number');
        f.code('Summary for you', js`${DATES}
${MONEY}
const s = $('Settings').first().json;
const done = $('Safety check').all().map(i => i.json);
const stop = ['paid', 'cancelled', 'canceled', 'void', 'written off'];
const late = {};
for (const { json: r } of $('Read Sales invoices').all()) {
  const due = toISO(r['Due date']);
  if (!due || stop.includes(String(r.Status || '').trim().toLowerCase()) || daysFrom(due, today) < 1) continue;
  const cur = String(r.Currency || s.baseCurrency).toUpperCase();
  late[cur] = round2((late[cur] || 0) + (toNum(r.Amount) || 0));
}
const lines = done.map(r => '• ' + r.invoice + ' · ' + r.client + ' · ' + r.amountText + ' · ' + (r.late ? r.late + ' days late' : 'due ' + r.dueText) + ' · ' + r.stageName + (r.wording === 'standard' ? ' (standard wording)' : ''));
const totals = Object.entries(late).map(([c, n]) => money(n, c)).join(' + ') || money(0);
return [{ json: { subject: done.length + ' payment reminder' + (done.length === 1 ? '' : 's') + (s.autoSend ? ' sent' : ' drafted') + ' · ' + totals + ' overdue',
  body: (s.autoSend ? 'Sent today:\n' : 'Drafted today (check Gmail drafts and send):\n') + lines.join('\n') + '\n\nTotal overdue (including disputed and on hold): ' + totals + '\n\nUpdate the Status column to Paid as money comes in, so nobody gets chased by mistake.' } }];`);
        f.gmailSend('Email the summary', { to: ex(S('financeEmail')), subject: ex('$json.subject'), message: ex('$json.body') });
        f.chain('Weekdays at 09:30', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Sales invoices', 'Who needs a reminder?', 'Write the reminder', 'Read the AI answer', 'Safety check', 'Send automatically?', 'Send the reminder', 'Update for the sheet', 'Update the invoice', 'Summary for you', 'Email the summary');
        f.link('Send automatically?', 'Save as draft', { out: 1 });
        f.link('Save as draft', 'Update for the sheet');
      },
    },
    {
      slug: '03-bank-transaction-categorisation',
      name: 'Bank transaction categorisation',
      summary: 'Drop your bank’s CSV export into a Google Drive folder and every transaction is cleaned up, de-duplicated and categorised, first by your own rules and then by AI for the rest, with unsure ones marked for review and totals emailed to you.',
      accounts: ['Google Drive', 'Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs when a new file appears in your chosen Google Drive folder.',
      setup: [
        'Create a Drive folder such as “Bank exports”, open it and copy the ID from the address bar (the part after `/folders/`). Paste it into the **New bank CSV in Drive** node.',
        'Export transactions from your bank as **CSV** and drop the file in that folder. Common column names are recognised (Date, Description/Details/Payee, Amount, or Money in/Money out, Paid in/Paid out, Debit/Credit). Set **dateFormat** to how your bank writes dates.',
        'Add your own rules to the **Rules** tab (a word the description contains, and its category). Rules always win; the AI only handles what they don’t match, and only uses your **categories**.',
        'Each transaction gets an ID from its date, amount and description, so the same export dropped twice is not added twice.',
      ],
      test: 'Click **Test workflow**. Nine sample bank lines are read: one is already in Transactions (skipped), five match your rules, and the AI categorises the rest, marking the Amazon purchase for review. The totals arrive by email.',
      build(f) {
        f.raw('New bank CSV in Drive', 'n8n-nodes-base.googleDriveTrigger', 1, { triggerOn: 'specificFolder', folderToWatch: { __rl: true, value: 'PASTE_YOUR_FOLDER_ID', mode: 'id' }, event: 'fileCreated', options: {} }, { trigger: true });
        f.raw('Download the file', 'n8n-nodes-base.googleDrive', 3, { operation: 'download', fileId: { __rl: true, value: ex('$json.id'), mode: 'id' }, options: {} }, { external: true });
        f.raw('Read the CSV', 'n8n-nodes-base.extractFromFile', 1, { operation: 'csv', binaryPropertyName: 'data', options: {} }, { external: true, mock: { rows: BANK_CSV } });
        f.manual(); f.sample(BANK_CSV);
        f.settings([...BASE, ['categories', 'Sales, Advertising, Software, Travel, Meals, Office supplies, Rent, Utilities, Bank fees, Payroll, Tax, Professional fees, Transfers, Owner drawings, Other']]);
        f.sheetRead('Read Rules', 'Rules', { mock: RULES });
        f.sheetRead('Read Transactions', 'Transactions', { mock: TRANSACTIONS });
        f.code('Clean and apply rules', js`${DATES}
${MONEY}
${HASH}
const s = $('Settings').first().json;
// Finds a column by any of its usual names.
const col = (row, names) => { for (const k of Object.keys(row)) { if (names.includes(k.trim().toLowerCase()) && String(row[k]).trim() !== '') return row[k]; } return ''; };
const rules = $('Read Rules').all().map(r => ({ text: String(r.json.Contains || '').trim().toLowerCase(), cat: String(r.json.Category || '').trim() })).filter(r => r.text && r.cat);
const known = new Set($('Read Transactions').all().map(r => String(r.json.ID || '')));
const rows = [], seen = new Set();
for (const { json: r } of $('Settings').all()) {
  const date = toISO(col(r, ['date', 'transaction date', 'posted', 'posting date', 'booking date', 'value date', 'completed date']));
  const desc = String(col(r, ['description', 'details', 'narrative', 'payee', 'merchant', 'memo', 'transaction description', 'name', 'counter party', 'reference'])).replace(/\s+/g, ' ').trim();
  let amount = toNum(col(r, ['amount', 'value', 'amount (gbp)', 'amount (eur)', 'amount (usd)']));
  if (isNaN(amount)) {
    const out = toNum(col(r, ['money out', 'paid out', 'debit', 'withdrawal', 'withdrawals', 'out'])), inn = toNum(col(r, ['money in', 'paid in', 'credit', 'deposit', 'deposits', 'in']));
    amount = (isNaN(inn) ? 0 : Math.abs(inn)) - (isNaN(out) ? 0 : Math.abs(out));
    if (isNaN(out) && isNaN(inn)) amount = NaN;
  }
  if (!date || !desc || isNaN(amount) || amount === 0) continue;
  amount = round2(amount);
  const ID = cyrb53(date + '|' + amount.toFixed(2) + '|' + desc.toLowerCase());
  if (known.has(ID) || seen.has(ID)) continue;
  seen.add(ID);
  const rule = rules.find(x => desc.toLowerCase().includes(x.text));
  rows.push({ json: { ID, Date: date, Description: desc, Amount: amount, Category: rule ? rule.cat : '', by: rule ? 'Rule' : '', note: rule ? 'Rule: ' + rule.text : '' } });
}
return rows;`);
        f.code('Unmatched for the AI', js`const rows = $('Clean and apply rules').all().map((i, n) => ({ ...i.json, n: n + 1 })).filter(r => !r.Category);
return [{ json: { count: rows.length, list: rows.map(r => r.n + ' | ' + r.Date + ' | ' + (r.Amount < 0 ? 'money out ' : 'money in ') + Math.abs(r.Amount).toFixed(2) + ' | ' + r.Description).join('\n') } }];`);
        f.if('Anything for the AI?', [[ex('$json.count'), 'number:gt', 0]]);
        f.ai('Categorise the rest', {
          system: ex(`'You categorise business bank transactions for ' + ${S('businessName')} + '. Choose only from the categories given. Judge from the description and whether money came in or went out. Never guess a business purpose you cannot see: when unsure, pick the closest category with low confidence. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=Categories: {{ $('Settings').first().json.categories }}

Transactions (number | date | direction and amount | description):
{{ $json.list }}

Return JSON: { "results": [ { "n": the transaction number, "category": one of the categories, "confidence": "high", "medium" or "low", "note": what you think it is, under 8 words } ] } with one entry per transaction.`,
          mock: JSON.stringify({ results: [{ n: 3, category: 'Travel', confidence: 'high', note: 'Transport for London fare' }, { n: 4, category: 'Meals', confidence: 'medium', note: 'Food shop purchase' }, { n: 6, category: 'Sales', confidence: 'high', note: 'Client payment quoting an invoice' }, { n: 8, category: 'Office supplies', confidence: 'low', note: 'Amazon purchase, item unknown' }] }),
        });
        f.code('Rows for the sheet', js`// Merges rule and AI results. Unknown categories and low-confidence answers are marked for review.
const cats = String($('Settings').first().json.categories || '').split(',').map(c => c.trim()).filter(Boolean);
let results = [];
try {
  if ($('Categorise the rest').isExecuted) {
    const raw = String($('Categorise the rest').first().json.text || '');
    const found = raw.match(/\{[\s\S]*\}/);
    results = JSON.parse(found ? found[0] : raw).results || [];
  }
} catch (e) { results = []; }
const byN = new Map((Array.isArray(results) ? results : []).map(r => [Number(r.n), r]));
return $('Clean and apply rules').all().map((i, n) => {
  const t = i.json;
  if (t.Category) return { json: { ID: t.ID, Date: t.Date, Description: t.Description, Amount: t.Amount, Category: t.Category, 'Categorised by': 'Rule', 'Needs review': '', Note: t.note } };
  const a = byN.get(n + 1) || {};
  const cat = cats.find(c => c.toLowerCase() === String(a.category || '').trim().toLowerCase());
  const review = !cat || !['high', 'medium'].includes(String(a.confidence || '').toLowerCase());
  return { json: { ID: t.ID, Date: t.Date, Description: t.Description, Amount: t.Amount, Category: cat || 'Other', 'Categorised by': a.category ? 'AI (' + (a.confidence || '?') + ')' : 'Not categorised', 'Needs review': review ? 'Yes' : '', Note: a.note || '' } };
});`);
        f.sheetAppend('Save to Transactions', 'Transactions');
        f.code('Totals by category', js`${MONEY}
const rows = $('Rows for the sheet').all().map(i => i.json);
const t = {};
for (const r of rows) { const c = (t[r.Category] ||= { in: 0, out: 0, n: 0 }); c.n++; if (r.Amount > 0) c.in = round2(c.in + r.Amount); else c.out = round2(c.out - r.Amount); }
const totalIn = round2(rows.filter(r => r.Amount > 0).reduce((a, r) => a + r.Amount, 0)), totalOut = round2(rows.filter(r => r.Amount < 0).reduce((a, r) => a - r.Amount, 0));
const review = rows.filter(r => r['Needs review']);
const dates = rows.map(r => r.Date).sort();
const lines = Object.entries(t).sort((a, b) => (b[1].in + b[1].out) - (a[1].in + a[1].out)).map(([c, v]) => '• ' + c + ': ' + [v.in ? 'in ' + money(v.in) : '', v.out ? 'out ' + money(v.out) : ''].filter(Boolean).join(', ') + ' (' + v.n + ')');
return [{ json: { subject: 'Bank import: ' + rows.length + ' transactions categorised' + (review.length ? ', ' + review.length + ' to review' : ''),
  body: 'New transactions from ' + dates[0] + ' to ' + dates[dates.length - 1] + ' are in the Transactions tab.\n\nMoney in: ' + money(totalIn) + '\nMoney out: ' + money(totalOut) + '\nNet: ' + money(round2(totalIn - totalOut)) + '\n\nBy category:\n' + lines.join('\n')
    + (review.length ? '\n\nPlease check (marked “Needs review”):\n' + review.map(r => '• ' + r.Date + ' · ' + r.Description + ' · ' + money(r.Amount) + ' → ' + r.Category + (r.Note ? ' (' + r.Note + ')' : '')).join('\n') + '\n\nTip: add a rule to the Rules tab for anything that comes up often.' : '') } }];`);
        f.gmailSend('Email the totals', { to: ex(S('financeEmail')), subject: ex('$json.subject'), message: ex('$json.body') });
        f.chain('New bank CSV in Drive', 'Download the file', 'Read the CSV', 'Settings');
        f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Read Rules', 'Read Transactions', 'Clean and apply rules', 'Unmatched for the AI', 'Anything for the AI?', 'Categorise the rest', 'Rows for the sheet', 'Save to Transactions', 'Totals by category', 'Email the totals');
        f.link('Anything for the AI?', 'Rows for the sheet', { out: 1 });
      },
    },
    {
      slug: '04-expense-approval',
      name: 'Expense approval',
      summary: 'Expense claims from your form are checked against your policy (limits, receipts, categories, dates). Small claims within policy are approved at once; the rest go to the approver as an email with Approve and Decline buttons, and the claimant hears back either way.',
      accounts: ['Gmail', 'Google Sheets', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Your expense form posts to the workflow’s webhook URL.',
      setup: [
        'Point your form (Google Forms via an add-on, Tally, Typeform, Jotform...) at the **Expense form** node’s Production URL. Fields it reads: name, email, date, merchant, category, amount, currency, description, receipt_url.',
        'Set your policy in Settings: **autoApproveUpTo**, **receiptRequiredOver**, **maxAgeDays**, **allowedCategories** and **categoryLimits** (e.g. `Meals: 40, Accommodation: 180`), plus **approverEmail**.',
        'The approver gets an email with **Approve** and **Decline** buttons. The workflow waits up to **waitDays** for an answer, then marks the claim “No answer” and tells finance. Your n8n must be reachable from the internet for the buttons to work (n8n Cloud always is).',
      ],
      test: 'Click **Test workflow**. Jordan’s £186.40 train ticket is over the auto-approve limit, so it is logged as waiting, sent to the approver (approved in the test) and Jordan gets the decision by email.',
      build(f) {
        f.webhook('Expense form', 'expense-claim');
        f.manual(); f.sample([{ body: { name: 'Jordan Lee', email: 'jordan.lee@example.com', date: '2026-12-09', merchant: 'Northern Rail', category: 'Travel', amount: '186.40', currency: 'GBP', description: 'Return train to Leeds for the Harbour Coffee kick-off workshop', receipt_url: 'https://example.com/receipts/r-5521.pdf' } }]);
        f.settings([...BASE, ['approverEmail', 'approver@example.com'], ['autoApproveUpTo', 50, 'number'], ['receiptRequiredOver', 25, 'number'], ['maxAgeDays', 60, 'number'], ['allowedCategories', 'Travel, Meals, Accommodation, Software, Office supplies, Training, Client entertainment, Other'], ['categoryLimits', 'Meals: 40, Accommodation: 180, Client entertainment: 150'], ['waitDays', 3, 'number']]);
        f.code('Check against the policy', js`${NOW_FN}
${DATES}
${MONEY}
${HASH}
const b = $json.body || $json, s = $('Settings').first().json;
const pick = (...keys) => { for (const k of keys) { const v = b[k]; if (v !== undefined && String(v).trim()) return String(v).trim(); } return ''; };
const amount = round2(Math.abs(toNum(pick('amount', 'Amount', 'total'))));
const currency = (pick('currency', 'Currency') || s.baseCurrency).toUpperCase();
const date = toISO(pick('date', 'Date', 'expense_date')) || today;
const allowed = String(s.allowedCategories || '').split(',').map(c => c.trim()).filter(Boolean);
const asked = pick('category', 'Category');
const category = allowed.find(c => c.toLowerCase() === asked.toLowerCase()) || '';
const limits = Object.fromEntries(String(s.categoryLimits || '').split(',').map(p => p.split(':')).filter(p => p.length === 2).map(([c, n]) => [c.trim().toLowerCase(), toNum(n)]));
const receipt = pick('receipt_url', 'receipt', 'Receipt');
const flags = [];
if (isNaN(amount) || !amount) flags.push('No amount');
if (!category) flags.push('Category “' + (asked || 'none') + '” is not in the policy');
if (amount > (Number(s.receiptRequiredOver) || 0) && !receipt) flags.push('No receipt for a claim over ' + money(Number(s.receiptRequiredOver) || 0));
const limit = limits[(category || asked).toLowerCase()];
if (limit && amount > limit) flags.push((category || asked) + ' limit is ' + money(limit) + ' per claim');
const age = daysFrom(date, today);
if (age > (Number(s.maxAgeDays) || 60)) flags.push('Spent ' + age + ' days ago (policy: within ' + (Number(s.maxAgeDays) || 60) + ' days)');
if (age < 0) flags.push('Date is in the future');
if (currency !== String(s.baseCurrency).toUpperCase()) flags.push('Paid in ' + currency + ': check the amount in ' + s.baseCurrency);
const email = pick('email', 'Email').toLowerCase();
const merchant = pick('merchant', 'Merchant', 'supplier', 'vendor');
return { json: { id: 'EXP-' + date.replace(/-/g, '').slice(2) + '-' + cyrb53(email + amount + merchant + date).slice(-4).toUpperCase(), submitted: stamp(),
  name: pick('name', 'Name'), email, date, merchant, category: category || asked, amount, currency, amountText: isNaN(amount) ? '?' : money(amount, currency),
  description: pick('description', 'Description', 'purpose', 'notes'), receipt, flags, auto: !flags.length && amount <= (Number(s.autoApproveUpTo) || 0) } };`, { each: true });
        f.ai('Review the claim', {
          system: 'You help a finance team review staff expense claims. Read the claim and point out only what a careful approver would ask about: a description that does not fit the category, something that sounds personal, or a description too vague to approve. Do not judge amounts or policy limits; those are checked separately. Never invent facts. Keep it short. Reply ONLY with a JSON object, no other text.',
          prompt: `=Claim from {{ $json.name }}
Date: {{ $json.date }}
Merchant: {{ $json.merchant }}
Category: {{ $json.category }}
Amount: {{ $json.amountText }}
Description: {{ $json.description || 'none given' }}
Receipt: {{ $json.receipt ? 'attached' : 'none' }}

Return JSON with these keys:
- summary: one line: who, what and why
- concerns: an array of 0-2 short points (only from the rules above). [] if it reads as a normal business expense.
- question: one question the approver might want to ask, or ""`,
          mock: JSON.stringify({ summary: 'Jordan Lee: return train to Leeds for the Harbour Coffee kick-off workshop.', concerns: [], question: '' }),
        });
        f.code('Read the AI answer', parseAi('Review the claim', 'Check against the policy', { summary: '', concerns: [], question: '' }), { each: true });
        f.code('Row for the sheet', js`const e = $json, concerns = Array.isArray(e.concerns) ? e.concerns : [];
return { json: { 'Expense ID': e.id, Submitted: e.submitted, Name: e.name, Email: e.email, Date: e.date, Merchant: e.merchant, Category: e.category, Amount: e.amount, Currency: e.currency,
  Description: e.description, Receipt: e.receipt, 'Policy flags': e.flags.join('; '), 'AI notes': [e.summary, ...concerns, e.question].filter(Boolean).join(' · '),
  Status: e.auto ? 'Auto-approved' : 'Waiting for approval', Decided: e.auto ? e.submitted : '' } };`, { each: true });
        f.sheetAppend('Save to Expenses', 'Expenses');
        f.if('Needs an approver?', [[ex(`$('Read the AI answer').item.json.auto`), 'boolean:false']]);
        f.raw('Ask the approver', 'n8n-nodes-base.gmail', 2.1, {
          operation: 'sendAndWait', sendTo: ex(S('approverEmail')),
          subject: ex(`'Approve expense: ' + $('Read the AI answer').item.json.amountText + ' from ' + $('Read the AI answer').item.json.name`),
          message: `={{ $('Read the AI answer').item.json.summary || $('Read the AI answer').item.json.description }}

Amount: {{ $('Read the AI answer').item.json.amountText }} · {{ $('Read the AI answer').item.json.category }} · {{ $('Read the AI answer').item.json.merchant }} · {{ $('Read the AI answer').item.json.date }}
Receipt: {{ $('Read the AI answer').item.json.receipt || 'none' }}
Policy checks: {{ $('Read the AI answer').item.json.flags.length ? $('Read the AI answer').item.json.flags.join('; ') : 'all passed (over the auto-approve limit)' }}
{{ ($('Read the AI answer').item.json.concerns || []).length ? 'Worth asking: ' + $('Read the AI answer').item.json.concerns.join('; ') : '' }}{{ $('Read the AI answer').item.json.question ? '\\nQuestion: ' + $('Read the AI answer').item.json.question : '' }}

Expense ID: {{ $('Read the AI answer').item.json.id }}`,
          responseType: 'approval',
          approvalOptions: { values: { approvalType: 'double', approveLabel: 'Approve', disapproveLabel: 'Decline' } },
          options: { limitWaitTime: { values: { limitType: 'afterTimeInterval', resumeAmount: ex(`Number(${S('waitDays')}) || 3`), resumeUnit: 'days' } }, appendAttribution: false },
        }, { external: true, webhookId: wid('expense-approval'), mock: { output: { data: { approved: true } } } });
        f.code('Record the decision', js`${NOW_FN}
const e = $('Read the AI answer').item.json;
const answer = ($json.data || {}).approved;
const status = e.auto ? 'Auto-approved' : answer === true ? 'Approved' : answer === false ? 'Declined' : 'No answer';
return { json: { 'Expense ID': e.id, Status: status, Decided: status === 'No answer' ? '' : stamp() } };`, { each: true });
        f.sheetUpdate('Update the claim', 'Expenses', 'Expense ID');
        f.if('Decided?', [[ex(`$('Record the decision').item.json.Status`), 'string:notEquals', 'No answer']]);
        f.gmailSend('Tell the claimant', {
          to: ex(`$('Read the AI answer').item.json.email`),
          subject: ex(`'Your expense claim (' + $('Read the AI answer').item.json.amountText + ', ' + $('Read the AI answer').item.json.merchant + '): ' + $('Record the decision').item.json.Status`),
          message: `=Hi {{ ($('Read the AI answer').item.json.name || '').split(' ')[0] || 'there' }},

Your expense claim {{ $('Read the AI answer').item.json.id }} for {{ $('Read the AI answer').item.json.amountText }} ({{ $('Read the AI answer').item.json.merchant }}, {{ $('Read the AI answer').item.json.date }}) has been {{ $('Record the decision').item.json.Status.toLowerCase() }}.
{{ $('Record the decision').item.json.Status === 'Declined' ? 'If you think this is a mistake, please reply to this email with any details or receipts that might help.' : 'It will be included in the next expenses payment.' }}

{{ $('Settings').first().json.businessName }} finance`,
        });
        f.gmailSend('Tell finance there was no answer', {
          to: ex(S('financeEmail')),
          subject: ex(`'No decision on expense ' + $('Read the AI answer').item.json.id`),
          message: `=The approver didn’t answer within {{ $('Settings').first().json.waitDays }} days.

{{ $('Read the AI answer').item.json.name }} · {{ $('Read the AI answer').item.json.amountText }} · {{ $('Read the AI answer').item.json.merchant }} · {{ $('Read the AI answer').item.json.date }}
It is marked “No answer” in the Expenses tab.`,
        });
        f.chain('Expense form', 'Settings'); f.chain('Test with sample data', 'Sample data', 'Settings');
        f.chain('Settings', 'Check against the policy', 'Review the claim', 'Read the AI answer', 'Row for the sheet', 'Save to Expenses', 'Needs an approver?', 'Ask the approver', 'Record the decision', 'Update the claim', 'Decided?', 'Tell the claimant');
        f.link('Needs an approver?', 'Record the decision', { out: 1 });
        f.link('Decided?', 'Tell finance there was no answer', { out: 1 });
      },
    },
    {
      slug: '05-month-end-close-checklist',
      name: 'Month-end close checklist',
      summary: 'Your month-end close runs from one checklist: each morning, owners get an email with the tasks due or late for them, the checklist resets itself for each new month, and the finance lead gets a progress update in Slack.',
      accounts: ['Google Sheets', 'Gmail', 'Slack'],
      trigger: 'Runs on weekdays at 08:30.',
      setup: [
        'List your close tasks in the **Close checklist** tab: Task (each name unique), Owner, Owner email and **Due working day** (3 = the 3rd working day of the month). Format the **Month** column as plain text.',
        'Owners set **Status** to `Done` (and the date in **Done on**) as they finish. On the first run of each month the tasks reset to `To do` for the month being closed.',
        'Add your public holidays to **holidays** (YYYY-MM-DD, comma separated) so working days are counted correctly. **remindDaysAhead** warns owners before a task is due.',
      ],
      test: 'Paste the example rows from `sheet-template/examples/Close checklist.csv` and click **Test workflow** on a weekday. Owners with late or upcoming tasks get a reminder, the row from an older month is reset and a progress update goes to Slack.',
      build(f) {
        f.schedule('Weekdays at 08:30', '30 8 * * 1-5'); f.manual();
        f.settings([...BASE, ['holidays', '2026-12-25, 2026-12-28, 2027-01-01, 2027-04-02, 2027-04-05'], ['remindDaysAhead', 1, 'number'], ['slackChannel', '#finance']]);
        f.sheetRead('Read Close checklist', 'Close checklist', { mock: CLOSE });
        f.code('Where are we in the close?', js`${DATES}
const s = $('Settings').first().json;
const holidays = new Set(String(s.holidays || '').split(',').map(d => toISO(d.trim())).filter(Boolean));
const isWork = iso => { const d = new Date(iso + 'T12:00:00Z').getUTCDay(); return d !== 0 && d !== 6 && !holidays.has(iso); };
const manual = (() => { try { return $('Test with sample data').isExecuted; } catch (e) { return false; } })();
let day = today;
if (!isWork(day)) { if (!manual) return []; while (!isWork(day)) day = addDays(day, -1); } // test runs at the weekend use the last working day
let wd = 0;
for (let d = day.slice(0, 8) + '01'; d <= day; d = addDays(d, 1)) if (isWork(d)) wd++;
const y = Number(day.slice(0, 4)), m = Number(day.slice(5, 7));
const closing = m === 1 ? (y - 1) + '-12' : y + '-' + String(m - 1).padStart(2, '0');
const closingLabel = new Date(closing + '-15T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const toMonth = v => { const iso = toISO(v); if (iso) return iso.slice(0, 7); const t = String(v || '').trim().match(/^(\d{4})-(\d{1,2})$/); return t ? t[1] + '-' + t[2].padStart(2, '0') : ''; };
const ahead = Number(s.remindDaysAhead) || 0;
return $('Read Close checklist').all().map(i => i.json).filter(r => String(r.Task || '').trim()).map(r => {
  const reset = toMonth(r.Month) !== closing;
  const status = reset ? 'To do' : String(r.Status || 'To do');
  const done = /^(done|complete|completed|yes)$/i.test(status.trim());
  const due = Number(r['Due working day']) || 0;
  const state = done ? 'done' : due < wd ? 'overdue' : due === wd ? 'today' : due <= wd + ahead ? 'soon' : 'later';
  return { json: { task: r.Task, owner: r.Owner || '', email: r['Owner email'] || '', due, status, state, reset, doneOn: reset ? '' : toISO(r['Done on']), wd, today: day, closing, closingLabel } };
});`);
        f.if('Reset for the new month?', [[ex('$json.reset'), 'boolean:true']]);
        f.code('Fresh row', js`return { json: { Task: $json.task, Month: $json.closing, Status: 'To do', 'Done on': '' } };`, { each: true });
        f.sheetUpdate('Reset the task', 'Close checklist', 'Task');
        f.code('Reminders per owner', js`const tasks = $('Where are we in the close?').all().map(i => i.json);
const by = {};
for (const t of tasks) if (/@/.test(t.email) && ['overdue', 'today', 'soon'].includes(t.state)) (by[t.email.toLowerCase()] ||= []).push(t);
const label = { overdue: 'Late', today: 'Due today', soon: 'Due soon' };
return Object.entries(by).map(([email, list]) => {
  const first = (list[0].owner || '').split(' ')[0] || 'there';
  const late = list.filter(t => t.state === 'overdue').length;
  return { json: { email, subject: (late ? late + ' late · ' : '') + list[0].closingLabel + ' close: your tasks for today',
    body: 'Hi ' + first + ',\n\nIt’s working day ' + list[0].wd + ' of the ' + list[0].closingLabel + ' close. Your open tasks:\n\n'
      + list.sort((a, b) => a.due - b.due).map(t => '• ' + label[t.state] + ' (working day ' + t.due + '): ' + t.task + ' [' + t.status + ']').join('\n')
      + '\n\nWhen one is finished, set its Status to Done in the Close checklist tab.\n\nThanks!' } };
});`);
        f.gmailSend('Remind the owner', { to: ex('$json.email'), subject: ex('$json.subject'), message: ex('$json.body') });
        f.code('Progress for the lead', js`const tasks = $('Where are we in the close?').all().map(i => i.json);
if (!tasks.length) return [];
const done = tasks.filter(t => t.state === 'done'), open = tasks.filter(t => t.state !== 'done');
const finishedToday = done.filter(t => t.doneOn === t.today);
if (!open.length && !finishedToday.length) return [];
const list = (title, state) => { const l = open.filter(t => t.state === state); return l.length ? '\n' + title + '\n' + l.map(t => '• ' + t.task + ' (' + (t.owner || 'no owner') + ', working day ' + t.due + ')').join('\n') : ''; };
const t0 = tasks[0];
return [{ json: { text: (open.length ? '📋' : '✅') + ' *' + t0.closingLabel + ' close* · working day ' + t0.wd + ' · ' + done.length + ' of ' + tasks.length + ' done'
  + (open.length ? list('Late:', 'overdue') + list('Due today:', 'today') + list('Coming up:', 'soon') : '\nAll tasks are done. Nice work!') } }];`);
        f.slack('Post progress to Slack', ex('$json.text'));
        f.chain('Weekdays at 08:30', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Close checklist', 'Where are we in the close?', 'Reset for the new month?', 'Fresh row', 'Reset the task');
        f.link('Where are we in the close?', 'Reminders per owner');
        f.link('Where are we in the close?', 'Progress for the lead');
        f.chain('Reminders per owner', 'Remind the owner');
        f.chain('Progress for the lead', 'Post progress to Slack');
      },
    },
    {
      slug: '06-weekly-cash-snapshot',
      name: 'Weekly cash snapshot',
      summary: 'Every Monday you get one email with cash in the bank, money due in from clients, bills due out and a simple four-week projection, compared with last week and explained in plain English.',
      accounts: ['Google Sheets', 'Gmail', 'OpenAI (or Ollama for the local version)'],
      trigger: 'Runs every Monday at 07:30.',
      setup: [
        'Update balances in the **Accounts** tab (Account, Type, Currency, Balance, Updated) before Monday. Balances older than a week are pointed out in the email.',
        'Money due in comes from **Sales invoices** (used by **Overdue invoice reminders**) and bills from **Invoices** (filled by **Invoice and receipt extraction**, Status `To pay`).',
        'Set **monthlyFixedCosts** (payroll, rent and other regular costs not in Invoices), **weeksAhead** and **lowCashAlert** in Settings. Only amounts in **baseCurrency** are added up; other currencies are listed separately, never converted.',
      ],
      test: 'Paste the example rows from `sheet-template/examples/` into Accounts, Sales invoices, Invoices and Cash, then click **Test workflow**. You get the snapshot email (cash, money in and out, projection and change on last week) and a new row in the Cash tab.',
      build(f) {
        f.schedule('Every Monday', '30 7 * * 1'); f.manual();
        f.settings([...BASE, ['monthlyFixedCosts', 8500, 'number'], ['weeksAhead', 4, 'number'], ['lowCashAlert', 10000, 'number']]);
        f.sheetRead('Read Accounts', 'Accounts', { mock: ACCOUNTS });
        f.sheetRead('Read Sales invoices', 'Sales invoices', { mock: SALES });
        f.sheetRead('Read Invoices', 'Invoices', { mock: BILLS });
        f.sheetRead('Read Cash', 'Cash', { mock: CASH });
        f.code('Work out the numbers', js`${DATES}
${MONEY}
const s = $('Settings').first().json, base = String(s.baseCurrency || 'GBP').toUpperCase();
const days = (Number(s.weeksAhead) || 4) * 7, horizon = addDays(today, days);
const rows = n => $(n).all().map(i => i.json);
const cur = r => String(r.Currency || base).trim().toUpperCase() || base;
// Cash
let cash = 0; const other = {}; const stale = [];
for (const a of rows('Read Accounts')) {
  const bal = toNum(a.Balance); if (isNaN(bal)) continue;
  if (cur(a) === base) cash = round2(cash + bal); else other[cur(a)] = round2((other[cur(a)] || 0) + bal);
  const upd = toISO(a.Updated); if (!upd || daysFrom(upd, today) > 7) stale.push(a.Account + (upd ? ' (updated ' + nice(upd) + ')' : ' (no date)'));
}
// Money due in
const shut = ['paid', 'cancelled', 'canceled', 'void', 'written off'];
let dueIn = 0, overdueIn = 0; const late = [];
for (const r of rows('Read Sales invoices')) {
  if (shut.includes(String(r.Status || '').trim().toLowerCase()) || cur(r) !== base) continue;
  const amt = toNum(r.Amount), due = toISO(r['Due date']); if (isNaN(amt) || !due) continue;
  if (due < today) { overdueIn = round2(overdueIn + amt); late.push({ who: r.Client, amt, days: daysFrom(due, today), status: r.Status }); }
  else if (due <= horizon) dueIn = round2(dueIn + amt);
}
// Bills due out (overdue bills count too: they still need paying)
let billsDue = 0; const bills = [];
for (const r of rows('Read Invoices')) {
  if (!/^to pay$/i.test(String(r.Status || '').trim()) || cur(r) !== base) continue;
  const amt = toNum(r.Total), due = toISO(r['Due date']); if (isNaN(amt)) continue;
  if (!due || due <= horizon) { billsDue = round2(billsDue + amt); bills.push({ who: r.Supplier, amt, due }); }
}
const fixed = round2((Number(s.monthlyFixedCosts) || 0) * days / 30.4);
const projected = round2(cash + dueIn - billsDue - fixed);
const last = rows('Read Cash').filter(r => !isNaN(toNum(r.Cash))).pop();
const change = last ? round2(cash - toNum(last.Cash)) : null;
const low = projected < (Number(s.lowCashAlert) || 0);
const m = n => money(n, base);
late.sort((a, b) => b.amt - a.amt); bills.sort((a, b) => (a.due || '').localeCompare(b.due || ''));
const facts = [
  'Cash in the bank today: ' + m(cash) + (change !== null ? ' (' + (change >= 0 ? 'up ' : 'down ') + m(Math.abs(change)) + ' on last week)' : ''),
  'Money due in over the next ' + days / 7 + ' weeks: ' + m(dueIn),
  'Overdue from clients (not counted in the projection): ' + m(overdueIn) + (late.length ? ', largest: ' + late.slice(0, 3).map(l => l.who + ' ' + m(l.amt) + ' (' + l.days + ' days late' + (/disputed/i.test(l.status) ? ', disputed' : '') + ')').join('; ') : ''),
  'Bills due out over the next ' + days / 7 + ' weeks (including any overdue): ' + m(billsDue),
  'Regular fixed costs for the period: ' + m(fixed),
  'Projected cash in ' + days / 7 + ' weeks: ' + m(projected) + (low ? ' (below your alert level of ' + m(Number(s.lowCashAlert)) + ')' : ''),
];
return [{ json: { week: today, weekText: nice(today), base, cash, dueIn, overdueIn, billsDue, fixed, projected, change, low, facts: facts.join('\n'),
  late: late.slice(0, 5).map(l => l.who + ': ' + m(l.amt) + ', ' + l.days + ' days late' + (/disputed/i.test(l.status) ? ' (disputed)' : '')),
  bills: bills.slice(0, 6).map(b => (b.due ? nice(b.due) : 'no date') + ' · ' + b.who + ': ' + m(b.amt)),
  other: Object.entries(other).map(([c, n]) => money(n, c)), stale } }];`);
        f.ai('Write the commentary', {
          system: ex(`'You write a short weekly cash note for the owner of ' + ${S('businessName')} + '. Plain English, calm and factual. Use only the figures given and copy them exactly. Never calculate, estimate or add figures, and never give tax, legal or investment advice. Reply ONLY with a JSON object, no other text.'`),
          prompt: `=This week's figures:
{{ $json.facts }}
Largest overdue: {{ $json.late.join('; ') || 'none' }}
Next bills: {{ $json.bills.join('; ') || 'none' }}

Return JSON with these keys:
- headline: one sentence on the overall position
- commentary: 2-3 sentences on what moved and what matters this week
- actions: an array of up to 3 practical steps (e.g. chase a named overdue client, check a large bill), using only names and figures above`,
          mock: JSON.stringify({ headline: 'Cash is £43,450.20, up £2,250.20 on last week, with £38,281.26 projected in 4 weeks.', commentary: 'Cash rose this week and the 4-week projection stays above your alert level. £4,900.00 is overdue from clients, including £700.00 from Pine & Co that is disputed, and is not counted in the projection. £2,189.99 of bills fall due over the period, including one Cloudhost bill that is already overdue.', actions: ['Chase Brightside Café for £2,400.00 (20 days late)', 'Pay the overdue Cloudhost bill of £89.99', 'Follow up the disputed Pine & Co invoice'] }),
        });
        f.code('Read the AI answer', parseAi('Write the commentary', 'Work out the numbers', { headline: '', commentary: '', actions: [] }), { each: true });
        f.code('Build the email', js`${MONEY}
const r = $json, m = n => money(n, r.base);
const h = t => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const row = (label, value, note) => '<tr><td style="padding:6px 12px 6px 0">' + h(label) + '</td><td style="padding:6px 0;text-align:right;font-weight:bold">' + h(value) + '</td><td style="padding:6px 0 6px 12px;color:#777">' + h(note || '') + '</td></tr>';
const list = (title, l) => l && l.length ? '<h3 style="margin:18px 0 6px">' + h(title) + '</h3><ul>' + l.map(x => '<li>' + h(x) + '</li>').join('') + '</ul>' : '';
const weeks = Number($('Settings').first().json.weeksAhead) || 4;
const html = '<div style="font-family:Arial,sans-serif;max-width:640px;line-height:1.5">'
  + (r.low ? '<p style="background:#fdecea;padding:10px;border-radius:6px"><b>Heads-up:</b> projected cash is below your alert level.</p>' : '')
  + '<p><b>' + h(r.headline) + '</b></p><p>' + h(r.commentary) + '</p>'
  + '<table style="border-collapse:collapse">'
  + row('Cash in the bank', m(r.cash), r.change === null ? '' : (r.change >= 0 ? '▲ ' : '▼ ') + m(Math.abs(r.change)) + ' on last week')
  + row('+ Due in (next ' + weeks + ' weeks)', m(r.dueIn)) + row('− Bills due', m(r.billsDue), 'includes overdue bills')
  + row('− Fixed costs', m(r.fixed)) + row('= Projected in ' + weeks + ' weeks', m(r.projected))
  + row('Overdue from clients', m(r.overdueIn), 'not in the projection') + '</table>'
  + list('Do this week', Array.isArray(r.actions) ? r.actions : []) + list('Overdue from clients', r.late) + list('Bills coming up', r.bills)
  + list('Other currencies (not converted)', r.other) + list('Balances to update', r.stale)
  + '<p style="color:#888;font-size:12px">Worked out from your Google Sheet. ' + h(${JSON.stringify(NO_ADVICE)}) + '</p></div>';
return { json: { ...r, subject: 'Cash snapshot ' + r.weekText + ': ' + m(r.cash) + ' in the bank, ' + m(r.projected) + ' projected', html } };`, { each: true });
        f.gmailSend('Email the snapshot', { to: ex(S('financeEmail')), subject: ex('$json.subject'), message: ex('$json.html'), html: true });
        f.code('Row for Cash', js`const r = $('Build the email').item.json;
return { json: { Week: r.week, Cash: r.cash, 'Money due in': r.dueIn, 'Overdue from clients': r.overdueIn, 'Bills due': r.billsDue, 'Fixed costs': r.fixed, Projected: r.projected, Change: r.change === null ? '' : r.change } };`, { each: true });
        f.sheetAppend('Save to Cash', 'Cash');
        f.chain('Every Monday', 'Settings'); f.chain('Test with sample data', 'Settings');
        f.chain('Settings', 'Read Accounts', 'Read Sales invoices', 'Read Invoices', 'Read Cash', 'Work out the numbers', 'Write the commentary', 'Read the AI answer', 'Build the email', 'Email the snapshot', 'Row for Cash', 'Save to Cash');
      },
    },
  ],
};
