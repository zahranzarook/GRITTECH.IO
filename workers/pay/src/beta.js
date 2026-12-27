// Dead Ceylon beta sign-ups (the site's /dead-ceylon/ page).
//   POST /beta/join   { email, name, platform, device, channel, adult }   saves the tester and sends the two emails
// Saved in leads/ as beta-<platform>-<hash of the email>, so registering twice for a platform updates one entry
// and sends no second email.
import { getDoc, setDoc } from './google.js';
import { sendEmail, emailHtml, upsertContact, listByName, emailsLeft } from './brevo.js';

export const PLATFORMS = { android: ['Android', 'Android'], ios: ['iOS', 'iPhone'], macos: ['macOS', 'Mac'], pc: ['PC', 'PC'] };
const PER_IP_HOUR = 40;
// Brevo's free plan sends 300 emails a day for the whole site. Order receipts and account emails come first:
// below these numbers we stop these emails. The sign-up itself is always saved.
const KEEP = { thanks: 120, owner: 80 };

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const text = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
async function hash(env, s) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.FIREBASE_PROJECT_ID), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return [...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

function read(b) {
  const email = text(b.email, 200).toLowerCase(), p = Object.hasOwn(PLATFORMS, b.platform) ? b.platform : '';
  const error = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? 'Please enter a full email address.' : !p ? 'Please choose a platform.' : !text(b.name, 80) ? 'Please enter your name.' : b.adult !== true ? 'The beta is for adults only.' : '';
  return { error, email, p, name: text(b.name, 80), device: text(b.device, 200), channel: text(b.channel, 180) };
}

// Saves the tester. Returns true when this email was not on this platform's list before.
async function save(env, t) {
  const path = `leads/beta-${t.p}-${await hash(env, t.email)}`, old = await getDoc(env, path);
  await setDoc(env, path, {
    kind: 'waitlist', topic: `Dead Ceylon beta: ${PLATFORMS[t.p][0]}`, email: t.email, name: t.name, page: '/dead-ceylon/',
    ...(t.device ? { need: t.device } : {}), ...(t.channel ? { details: `Channel: ${t.channel}` } : {}),
    ...(old ? { updatedAt: new Date() } : { createdAt: new Date() }),
  }, { merge: true });
  return !old;
}

async function join(req, env, b, { json, fail }) {
  const t = read(b);
  if (t.error) return fail(req, t.error);
  const ipPath = `betaLimits/${await hash(env, (req.headers.get('cf-connecting-ip') || 'none') + new Date().toISOString().slice(0, 13))}`;
  const ip = await getDoc(env, ipPath);
  if ((ip?.count || 0) >= PER_IP_HOUR) return fail(req, 'That is a lot of sign-ups. Please try again in an hour.', 429);
  const [isNew] = await Promise.all([save(env, t), setDoc(env, ipPath, { count: (ip?.count || 0) + 1, at: new Date() })]);
  const [list, label] = PLATFORMS[t.p], topic = `Dead Ceylon beta: ${list}`;
  const left = isNew ? await emailsLeft(env).catch(() => 0) : 0;
  const log = what => e => console.error(`beta ${what}`, e.message);
  await Promise.all([
    listByName(env, topic).then(id => id && upsertContact(env, t.email, { name: t.name, listIds: [id] })).catch(log('brevo list')),
    left >= KEEP.owner && sendEmail(env, { to: env.OWNER_EMAIL, name: 'GRIT', subject: `${topic} tester: ${t.name}`, html: emailHtml({
      title: `New ${label} beta tester`, button: 'Open Admin', url: `${env.SITE}/admin/`,
      lines: [['Name', t.name], ['Email', t.email], ['Platform', list], ['Device', t.device || 'Not given'], ['Channel', t.channel || 'Not given']].map(([k, v]) => `<b>${k}:</b> ${esc(v)}`) }) }).catch(log('owner email')),
    left >= KEEP.thanks && sendEmail(env, { to: t.email, name: t.name, subject: `You are on the Dead Ceylon ${label} list`, html: emailHtml({
      title: `You are on the ${label} list`, button: 'Share the beta', url: `${env.SITE}/dead-ceylon/`,
      lines: ['You are registered. We open the beta in groups and write to this address when yours is ready.',
        'When you are in, you can stream it, record it and post it. Say it is a beta and mark it 18+.',
        'Changed your mind? Reply to this email and we take you off the list.'] }) }).catch(log('thanks email')),
  ]);
  return json(req, { ok: true, later: true }); // later: pages opened before the email code was removed then show "saved"
}

export async function betaApi(req, env, path, helpers) {
  const b = await req.json().catch(() => null) || {};
  if (path === '/beta/join' || path === '/beta/code') // /beta/code: the same older pages
    return join(req, env, b, helpers);
  return helpers.fail(req, 'Not found.', 404);
}
