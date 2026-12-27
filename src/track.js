// Site insights: a tiny, cookie-free visit counter + saving form sign-ups to the email list.
// No personal data is collected for visits: each page view adds +1 to that day's counters in Firestore
// (stats/{YYYY-MM-DD}, Dubai time). A browser counts as one visitor per day (a date in localStorage).
// Country comes from the visitor's time zone (mapped to a country only in the admin dashboard).
// Talks to the Firestore REST API directly, so visitors don't download the Firebase SDK.
import { firebaseConfig } from './firebase-config.js';

const DOCS = `projects/${firebaseConfig.projectId}/databases/(default)/documents`;
const API = `https://firestore.googleapis.com/v1/${DOCS}:commit?key=${firebaseConfig.apiKey}`;
const LIVE = /^(www\.)?grittech\.io$|^grittech-io\.(web\.app|firebaseapp\.com)$/.test(location.hostname);
const PREVIEW = /^grittech-io--.+\.web\.app$/.test(location.hostname);

// Email notifications to the owner (every enquiry, waitlist, contact, support request and new account).
// Sent through FormSubmit (free, no backend); the very first one asks hello@grittech.io to confirm once.
export const OWNER_EMAIL = 'hello@grittech.io';
export function notify(subject, fields = {}) {
  if (!LIVE && !PREVIEW) return Promise.resolve(false);
  const body = { _subject: (PREVIEW ? '[Preview] ' : '') + subject, _template: 'table', _captcha: 'false', page: location.href };
  for (const [k, v] of Object.entries(fields)) if (v != null && String(v).trim() !== '') body[k] = String(v).slice(0, 4000);
  if (fields.email) body._replyto = fields.email;
  return fetch(`https://formsubmit.co/ajax/${OWNER_EMAIL}`, { method: 'POST', keepalive: true, signal: AbortSignal.timeout(15000), headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) })
    .then(r => r.ok).catch(() => false);
}
const KIND_SUBJECT = { enquiry: 'New project enquiry', contact: 'New contact message', waitlist: 'New waitlist sign-up', newsletter: 'New newsletter sign-up', support: 'New support request' };

const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
export const dayKey = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(d);
const clean = (s, max = 60) => String(s || '').replace(/[^A-Za-z0-9_.~-]/g, '_').slice(0, max) || 'unknown';
const field = (map, key) => `${map}.\`${clean(key)}\``;
const inc = path => ({ fieldPath: path, increment: { integerValue: '1' } });
const commit = writes => fetch(API, { method: 'POST', keepalive: true, signal: AbortSignal.timeout(10000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) });

function device() {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobi/i.test(ua)) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua))) return 'tablet';
  return /Mobi|iPhone|Android/i.test(ua) ? 'mobile' : 'desktop';
}
function source() {
  const utm = new URLSearchParams(location.search).get('utm_source');
  if (utm) return utm.toLowerCase();
  try {
    const host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : '';
    if (!host || /grittech/.test(host)) return 'direct';
    return host;
  } catch { return 'direct'; }
}

export function trackView() {
  if (!LIVE || store.get('grit-notrack') === '1' || navigator.webdriver) return;
  const day = dayKey();
  const path = location.pathname.replace(/^\/+|\/+$/g, '').replace(/\//g, '~') || 'home';
  const t = [inc('views'), inc(field('pages', path))];
  if (store.get('grit-seen') !== day) {           // first page today in this browser = one visitor
    store.set('grit-seen', day);
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'unknown';
    t.push(inc('visitors'), inc(field('zones', tz.replace(/\//g, '~'))), inc(field('sources', source())), inc(field('devices', device())));
  }
  commit([{ transform: { document: `${DOCS}/stats/${day}`, fieldTransforms: t } }]).catch(() => {});
}

// Email list: saves a sign-up / enquiry to leads/{id} and emails the owner. kind: newsletter | waitlist | enquiry | contact
// Resolves when at least one of the two (saved to the dashboard, emailed to you) worked.
// The guided enquiry flow (src/enquiry-flow.js) adds structured fields: path, details, budget, reply_via, reply_time,
// phone, source, enquiry_id. If the live firestore.rules don't allow them yet, the lead is saved with the core fields
// only (its `message` still holds every answer).
const CORE_LEAD = ['email', 'name', 'kind', 'topic', 'message', 'need', 'timeline', 'page'];
async function storeLead(data) {
  const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '');
  const fields = {};
  for (const [k, v] of Object.entries({ ...data, page: location.pathname })) {
    if (v != null && String(v).trim() !== '') fields[k] = { stringValue: String(v).trim().slice(0, k === 'message' ? 4000 : k === 'details' ? 1000 : 200) };
  }
  const write = f => commit([{
    update: { name: `${DOCS}/leads/${id}`, fields: f },
    updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
    currentDocument: { exists: false },
  }]);
  let res = await write(fields);
  if (!res.ok && Object.keys(fields).some(k => !CORE_LEAD.includes(k))) {
    res = await write(Object.fromEntries(Object.entries(fields).filter(([k]) => CORE_LEAD.includes(k))));
  }
  return res.ok;
}
export async function saveLead(data) {
  const { kind, subject: own, ...rest } = data; // own: a subject line of the form's choice
  const subject = own || `${KIND_SUBJECT[kind] || 'New message'}${rest.name ? ' — ' + rest.name : rest.email ? ' — ' + rest.email : ''}`;
  // Save first; the owner email goes out in the background so the visitor isn't kept waiting on it.
  const saved = await storeLead({ ...rest, kind: kind === 'support' ? 'contact' : kind }).catch(() => false);
  if (saved) {
    notify(subject, rest).then(ok => { if (!ok) trackEvent('formfail', 'email'); });
    return;
  }
  const mailed = await notify(subject, rest);
  trackEvent('formfail', kind);
  if (!mailed) throw new Error('save failed');
}

// Shop and health events: +1 on events/{day} (Dubai time). Same privacy as page views: counters only.
// group: funnel (product_view | add_to_cart | begin_checkout) | views | carts | searches | campaigns | errors | slow | formfail
export function trackEvent(group, key) {
  if (!LIVE || store.get('grit-notrack') === '1' || navigator.webdriver) return;
  commit([{ transform: { document: `${DOCS}/events/${dayKey()}`, fieldTransforms: [inc('n'), inc(field(group, key))] } }]).catch(() => {});
}
const pagePath = () => location.pathname.replace(/^\/+|\/+$/g, '').replace(/\//g, '~') || 'home';
function trackPage() {
  const product = location.pathname.match(/^\/market\/[^/]+\/([a-z0-9-]+)\/?$/);
  if (product) { trackEvent('funnel', 'product_view'); trackEvent('views', product[1]); }
  const campaign = new URLSearchParams(location.search).get('utm_campaign');
  try { if (campaign && sessionStorage.getItem('grit-campaign') !== campaign) { sessionStorage.setItem('grit-campaign', campaign); trackEvent('campaigns', campaign.toLowerCase()); } } catch { /* storage blocked */ }
  let errored = false;
  const onError = () => { if (!errored) { errored = true; trackEvent('errors', pagePath()); } };
  addEventListener('error', e => { if (!e.filename || e.filename.startsWith(location.origin)) onError(); });
  addEventListener('unhandledrejection', onError);
  addEventListener('load', () => setTimeout(() => {
    const nav = performance.getEntriesByType?.('navigation')?.[0];
    if (nav && nav.loadEventEnd > 5000) trackEvent('slow', pagePath());
  }, 0));
}

window.saveLead = saveLead;
window.notifyOwner = notify;
window.gritTrack = trackEvent;
if (!location.pathname.startsWith('/admin')) { trackView(); trackPage(); }
