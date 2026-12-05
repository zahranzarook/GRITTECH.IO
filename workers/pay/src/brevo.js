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
