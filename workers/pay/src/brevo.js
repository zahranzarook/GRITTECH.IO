// Brevo (email marketing) sync. Only contacts who opted in are sent to Brevo.
// List ids are the Brevo list numbers created for GRIT.
export const LISTS = {
  newSignups: 3, freeMembers: 4, webThemes: 5, appThemes: 6, uiElements: 7,
  aiWorkflows: 8, courses: 9, developers: 10, launches: 11, bizEnquiries: 12, bizLeads: 13,
};
// Consumer lists that marketing sequences use. Business lists are managed from Admin.
export const CONSUMER_LISTS = [LISTS.newSignups, LISTS.freeMembers, LISTS.webThemes, LISTS.appThemes, LISTS.uiElements, LISTS.aiWorkflows, LISTS.courses, LISTS.developers, LISTS.launches];

// Product category (from src/data.js) to the Bought list it belongs in.
export const BOUGHT_LIST = { themes: LISTS.webThemes, apps: LISTS.appThemes, ui: LISTS.uiElements, files: LISTS.aiWorkflows, prompts: LISTS.aiWorkflows };

const API = 'https://api.brevo.com/v3';

async function brevo(env, path, method, body) {
  const res = await fetch(API + path, {
    method,
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok && res.status !== 204) throw new Error(`brevo ${res.status} ${path}`);
  return res.status === 204 ? null : res.json().catch(() => null);
}

// Create or update a contact and set its lists. Unlinked lists are removed.
export async function upsertContact(env, email, { name = '', listIds = [], unlinkListIds = [], blacklisted = false } = {}) {
  if (!env.BREVO_API_KEY) return false;
  await brevo(env, '/contacts', 'POST', {
    email, attributes: { FIRSTNAME: name.split(' ')[0] || '' }, listIds, unlinkListIds, updateEnabled: true, emailBlacklisted: blacklisted,
  });
  return true;
}

// Remove a contact from every consumer list, e.g. when they unsubscribe.
export async function leaveConsumerLists(env, email) {
  if (!env.BREVO_API_KEY) return false;
  await upsertContact(env, email, { unlinkListIds: CONSUMER_LISTS, blacklisted: true });
  return true;
}

// Interest lists by tag (e.g. "GRIT Office"): found by name, or created next to the Launches list.
const listCache = {};
export async function listByName(env, name) {
  if (!env.BREVO_API_KEY) return null;
  if (listCache[name]) return listCache[name];
  for (let offset = 0; offset < 1000; offset += 50) {
    const page = await brevo(env, `/contacts/lists?limit=50&offset=${offset}`, 'GET');
    const hit = (page?.lists || []).find(l => l.name.toLowerCase() === name.toLowerCase());
    if (hit) return (listCache[name] = hit.id);
    if ((page?.lists || []).length < 50) break;
  }
  const launches = await brevo(env, `/contacts/lists/${LISTS.launches}`, 'GET');
  const made = await brevo(env, '/contacts/lists', 'POST', { name, folderId: launches.folderId });
  return (listCache[name] = made.id);
}

// One email to one customer (Brevo transactional). The sender (hello@grittech.io) must be a verified sender in Brevo.
export async function sendEmail(env, { to, name = '', subject, html }) {
  if (!env.BREVO_API_KEY || !to) return false;
  await brevo(env, '/smtp/email', 'POST', { sender: { name: 'GRIT Technologies', email: env.OWNER_EMAIL }, to: [{ email: to, ...(name ? { name } : {}) }], subject, htmlContent: html });
  return true;
}

// How many emails Brevo will still send today (free plan: a daily limit). Infinity on plans without one.
export async function emailsLeft(env) {
  const plan = ((await brevo(env, '/account', 'GET'))?.plan || []).find(p => p.creditsType === 'sendLimit');
  return plan ? plan.credits : Infinity;
}

// Plain, on-brand email body: a heading, a few lines and one button.
export function emailHtml({ title, lines = [], button, url }) {
  const p = lines.map(l => `<p style="margin:0 0 14px;color:#C9CEC7;font-size:15px;line-height:1.6">${l}</p>`).join('');
  return `<div style="background:#101211;padding:32px 16px;font-family:Helvetica,Arial,sans-serif"><div style="max-width:520px;margin:0 auto;background:#171C18;border:1px solid #252A26;border-radius:14px;padding:28px">
<p style="margin:0 0 18px;font-weight:800;letter-spacing:3px;color:#E9ECE7">GRIT</p><h1 style="margin:0 0 16px;color:#E9ECE7;font-size:22px">${title}</h1>${p}
${button ? `<a href="${url}" style="display:inline-block;margin-top:6px;background:#83A94B;color:#101211;text-decoration:none;font-weight:700;padding:12px 20px;border-radius:10px">${button}</a>` : ''}
<p style="margin:22px 0 0;color:#788078;font-size:12px">GRIT Technologies · grittech.io · Questions? Reply to this email.</p></div></div>`;
}
