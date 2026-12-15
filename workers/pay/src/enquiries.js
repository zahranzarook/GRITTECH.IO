// Enquiry inbox API for the owner and the daily digest. Reads and writes leads/{id} (kind 'enquiry').
// Calls from outside the site need the ENQUIRY_KEY secret in the x-grit-key header.
import { getDoc, query, setDoc } from './google.js';
import { notify } from './mail.js';
import { sendEmail, emailHtml } from './brevo.js';

export const STATUSES = ['new', 'replied', 'call', 'quoted', 'paid', 'won', 'lost', 'archived'];
const OPEN = ['new', 'replied', 'call', 'quoted'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function keyOk(req, env) {
  const got = req.headers.get('x-grit-key') || '';
  const want = env.ENQUIRY_KEY || '';
  return want.length > 0 && got.length === want.length && got === want;
}

const ticket = l => ({
  id: l.id, status: l.status || 'new', createdAt: l.createdAt || '', repliedAt: l.repliedAt || '',
  name: l.name || '', email: l.email || '', topic: l.topic || '', path: l.path || '', need: l.need || '',
  details: l.details || '', budget: l.budget || '', timeline: l.timeline || '', reply_via: l.reply_via || '',
  reply_time: l.reply_time || '', phone: l.phone || '', source: l.source || '', message: l.message || '', notes: l.notes || '',
});

export async function listEnquiries(env) {
  const rows = await query(env, 'leads', [['kind', 'EQUAL', 'enquiry']], { limit: 300 });
  return rows.map(ticket).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export async function setStatus(env, id, status, notes) {
  if (!STATUSES.includes(status)) throw new Error('bad status');
  const data = { status, updatedAt: new Date().toISOString() };
  if (typeof notes === 'string') data.notes = notes.slice(0, 4000);
  await setDoc(env, `leads/${id}`, data, { merge: true, precondition: { exists: true } });
}

// Sends a reply from hello@grittech.io in the branded layout, then marks the ticket as replied.
export async function sendReply(env, id, { subject, lines, button, url }) {
  const lead = await getDoc(env, `leads/${id}`);
  if (!lead || !lead.email) throw new Error('enquiry not found');
  const safeUrl = /^https:\/\/(grittech\.io|www\.grittech\.io)\//.test(url || '') ? url : '';
  const html = emailHtml({
    title: esc(subject),
    lines: lines.map(esc),
    button: button && safeUrl ? esc(button) : '',
    url: safeUrl,
  });
  await sendEmail(env, { to: lead.email, name: lead.name || '', subject, html });
  await setDoc(env, `leads/${id}`, { status: 'replied', repliedAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    { merge: true, precondition: { exists: true } });
}

// Daily digest to hello@grittech.io: every enquiry still open, newest first.
export async function enquiryDigest(env) {
  const open = (await listEnquiries(env)).filter(t => OPEN.includes(t.status));
  if (!open.length) return false;
  const rows = open.map(t => `${t.name || '(no name)'} <${t.email}> · ${t.path || t.topic} · ${t.budget || 'no budget'} · ${t.status}`).join('\n');
  return notify(env, `Open enquiries: ${open.length}`, { Open: rows.slice(0, 4000), Review: 'Admin → Enquiries' });
}
