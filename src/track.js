// Site insights: a tiny, cookie-free visit counter + saving form sign-ups to the email list.
// No personal data is collected for visits: each page view adds +1 to that day's counters in Firestore
// (stats/{YYYY-MM-DD}, Dubai time). A browser counts as one visitor per day (a date in localStorage).
// Country comes from the visitor's time zone (mapped to a country only in the admin dashboard).
// Talks to the Firestore REST API directly, so visitors don't download the Firebase SDK.
import { firebaseConfig } from './firebase-config.js';

const DOCS = `projects/${firebaseConfig.projectId}/databases/(default)/documents`;
const API = `https://firestore.googleapis.com/v1/${DOCS}:commit?key=${firebaseConfig.apiKey}`;
const LIVE = /^(www\.)?grittech\.io$|^grittech-io\.(web\.app|firebaseapp\.com)$/.test(location.hostname);

const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
export const dayKey = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(d);
const clean = (s, max = 60) => String(s || '').replace(/[^A-Za-z0-9_.~-]/g, '_').slice(0, max) || 'unknown';
const field = (map, key) => `${map}.\`${clean(key)}\``;
const inc = path => ({ fieldPath: path, increment: { integerValue: '1' } });
const commit = writes => fetch(API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) });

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

// Email list: saves a sign-up / enquiry to leads/{id}. kind: newsletter | waitlist | enquiry | contact
export async function saveLead(data) {
  const id = (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '');
  const fields = {};
  for (const [k, v] of Object.entries({ ...data, page: location.pathname })) {
    if (v != null && String(v).trim() !== '') fields[k] = { stringValue: String(v).trim().slice(0, k === 'message' ? 4000 : 200) };
  }
  const res = await commit([{
    update: { name: `${DOCS}/leads/${id}`, fields },
    updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }],
    currentDocument: { exists: false },
  }]);
  if (!res.ok) throw new Error('save failed ' + res.status);
}

window.saveLead = saveLead;
if (!location.pathname.startsWith('/admin')) trackView();
