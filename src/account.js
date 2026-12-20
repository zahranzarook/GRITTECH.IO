// GRIT member area: sign in / create account, then a personal dashboard.
// Sections: Overview, My Purchases, My Downloads, My Academy, My Tools, My Projects, Billing, Saved, Support, Settings.
// Stage 1: accounts, profile, free Academy area.
// Stage 2 (payments) fills users/{uid}/purchases; services fill users/{uid}/projects;
// Stage 3 (courses) fills users/{uid}/enrollments. The dashboard already reads all three.
import { auth, db, isConfigured } from './firebase.js';
import { notify, saveLead } from './track.js';
import { startCheckout, checkoutPending, payApi } from './pay.js';
import { markActive } from './idle.js';
import { OFFICE_DL, officePlatform } from './office-dl.js';
import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, GoogleAuthProvider, sendPasswordResetEmail, sendEmailVerification,
  updateProfile, signOut, sendSignInLinkToEmail, isSignInWithEmailLink, signInWithEmailLink,
} from 'firebase/auth';
import {
  doc, getDoc, setDoc, updateDoc, addDoc, deleteDoc, collection, getDocs, query, orderBy, where, serverTimestamp,
} from 'firebase/firestore/lite';
import { PLANS, PRODUCTS } from './data.js';
import { STUDIO_APPS, STUDIO_BUNDLE, STUDIO_ICON } from './grit-studio.js';
import { COURSE_IDS, loadCourse } from './academy/data.js';
import { courseStats, continueTarget, emptyProgress, BADGES } from './academy/progress.js';

// ---------------------------------------------------------------
// Content that is not per-user (moves to Firestore when the catalogue is live)
// ---------------------------------------------------------------
const FREE_DOWNLOADS = [
  { id: 'starter-prompts', title: 'Starter Prompt Pack', type: 'Prompt pack', icon: 'i-prompt', size: '1.2 MB' },
  { id: 'html-starter', title: 'HTML + Tailwind Starter', type: 'Starter file', icon: 'i-file', size: '340 KB' },
  { id: 'launch-checklist', title: 'Website Launch Checklist', type: 'Checklist', icon: 'i-check', size: '180 KB' },
];

const PROJECT_STAGES = ['Brief', 'Quote', 'Build', 'Review', 'Live'];

// ---------------------------------------------------------------
// State
// Firestore layout (all under users/{uid}; written by GRIT / Cloud Functions unless noted):
//   (doc)          name, email, plan ('free' | 'pro'), createdAt, prefs (member-editable)
//   purchases      title, category, price, licence, licenceKey, version, latestVersion, files[[name, size]], purchasedAt, invoiceId
//   downloads      title, file, size, version, downloadedAt                (log of every download)
//   enrollments    progress (lessons done), lastLesson, certificate, updatedAt
//   tools          name, icon, kind ('download' | 'subscription' | 'waitlist'), status, plan, version, devices [used, max],
//                  licenceKey, price, renewsAt, usage {used, limit, unit}
//   subscriptions  name, plan, price, period, renewsAt, status
//   invoices       title, amount, status, paidAt, method                    (doc id = invoice number)
//   projects       title, type, stage, note, updatedAt
//   saved          title, price, href, addedAt                              (member can add / remove)
//   tickets        subject, message, status, createdAt, updatedAt           (member can open)
// ---------------------------------------------------------------
const params = new URLSearchParams(location.search);
// ?demo shows the whole dashboard with sample data, without signing in (nothing is read or written).
const DEMO = params.has('demo');
const EMPTY = () => ({ user: null, profile: null, purchases: [], downloads: [], projects: [], enrollments: {}, tools: [], subscriptions: [], invoices: [], saved: [], tickets: [], notices: [], memberships: [], unlocks: [], access: null, reviews: {} });
let state = EMPTY();
let authMode = params.get('mode') === 'signup' ? 'signup' : 'signin';
let currentTab = params.get('tab') || 'overview';

const $ = id => document.getElementById(id);
const icon = (id, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = ts => {
  const d = ts?.toDate ? ts.toDate() : (ts ? new Date(ts) : null);
  return d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
};
const money = n => `$${Number(n).toFixed(2).replace(/\.00$/, '')}`;
const firstName = () => (state.profile?.name || state.user?.displayName || state.user?.email || '').split(/[ @]/)[0];
const initials = () => (state.profile?.name || state.user?.email || '?').split(/[ @.]/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
const isPro = () => state.profile?.plan === 'pro' || !!state.access?.plans?.['noob-to-nerd']?.paid;

function show(view) {
  ['view-loading', 'view-auth', 'view-dashboard', 'view-setup', 'view-verify'].forEach(v => $(v).classList.toggle('hidden', v !== view));
  $('nav-signout').classList.toggle('hidden', view !== 'view-dashboard');
}

let toastTimer;
function toast(msg) {
  $('toast-message').textContent = msg;
  $('toast-box').classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast-box').classList.add('hidden'), 4200);
}

// ---------------------------------------------------------------
// Auth view
// ---------------------------------------------------------------
const AUTH_ERRORS = {
  'auth/invalid-action-code': 'That sign-in link has already been used or has expired. Request a new one.',
  'auth/expired-action-code': 'That sign-in link has expired. Request a new one.',
  'auth/invalid-email': 'Enter a valid email address.',
  'auth/invalid-credential': 'That email and password don\'t match. Try again or reset your password.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/email-already-in-use': 'There\'s already an account with this email. Sign in instead.',
  'auth/weak-password': 'Use at least 8 characters for your password.',
  'auth/too-many-requests': 'Too many attempts. Please wait a minute and try again.',
  'auth/popup-closed-by-user': 'The Google window was closed before signing in.',
  'auth/network-request-failed': 'Network problem. Check your connection and try again.',
  'auth/unauthorized-domain': 'Google sign-in isn\'t enabled on this address yet. Use email instead.',
};
// Email-link sign-in: a one-time link is emailed; opening it on this device signs the member in.
const LINK_KEY = 'grit-link-email';
const linkUrl = () => `${location.origin}/account/?link=1`;

async function handleEmailLink() {
  const email = $('a-email').value.trim();
  if (!email) { showAuthError('Type your email above, then tap "Email me a sign-in link" again.'); return; }
  try {
    await sendSignInLinkToEmail(auth, email, { url: linkUrl(), handleCodeInApp: true });
    try { localStorage.setItem(LINK_KEY, email); } catch { /* private mode */ }
    $('auth-error').classList.add('hidden');
    toast('Check your inbox for a sign-in link. Open it on this device.');
  } catch (err) {
    showAuthError(authError(err));
  }
}

// Completes the sign-in when the member opens the emailed link.
async function completeEmailLink() {
  if (!isSignInWithEmailLink(auth, location.href)) return;
  let email = '';
  try { email = localStorage.getItem(LINK_KEY) || ''; } catch { /* */ }
  if (!email) email = $('a-email').value.trim();
  if (!email) { showAuthError('Type the email you asked the link to be sent to, then open the link again.'); return; }
  try {
    markActive();
    await signInWithEmailLink(auth, email, location.href);
    try { localStorage.removeItem(LINK_KEY); } catch { /* */ }
    history.replaceState(null, '', '/account/');
  } catch (err) {
    showAuthError(authError(err));
  }
}

const authError = e => AUTH_ERRORS[e?.code] || 'Something went wrong. Please try again.';

function setAuthMode(mode) {
  authMode = mode;
  const signup = mode === 'signup';
  document.querySelectorAll('#auth-tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.mode === mode ? 'true' : 'false'));
  $('auth-title').textContent = signup ? 'Create your free account.' : 'Welcome back.';
  $('auth-sub').textContent = signup ? 'Free downloads, your purchases and your projects, all in one place.' : 'Sign in to your purchases, projects and Academy.';
  $('field-name').classList.toggle('hidden', !signup);
  $('field-marketing').classList.toggle('hidden', !signup);
  $('a-name').required = signup;
  $('a-password').autocomplete = signup ? 'new-password' : 'current-password';
  $('auth-submit').textContent = signup ? 'Create Free Account →' : 'Sign In →';
  $('forgot-link').classList.toggle('hidden', signup);
  $('link-btn').classList.toggle('hidden', signup);
  $('auth-error').classList.add('hidden');
}

function showAuthError(msg) {
  $('auth-error').textContent = msg;
  $('auth-error').classList.remove('hidden');
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const email = $('a-email').value.trim();
  const password = $('a-password').value;
  const btn = $('auth-submit');
  btn.disabled = true;
  try {
    if (authMode === 'signup') {
      if (password.length < 8) throw { code: 'auth/weak-password' };
      const name = $('a-name').value.trim();
      markActive();
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: name });
      await ensureProfile(cred.user, name);
      sendVerify(cred.user).catch(() => {});
      // Marketing consent is saved once the email is verified (see flushConsent), so nobody can sign up someone else's address.
      try { localStorage.setItem(CONSENT_KEY, $('a-marketing').checked ? '1' : '0'); } catch { /* */ }
    } else {
      markActive();
      await signInWithEmailAndPassword(auth, email, password);
    }
  } catch (err) {
    showAuthError(authError(err));
  } finally {
    btn.disabled = false;
  }
}

// ---- Email verification gate ----------------------------------------------------
const VERIFY_LINK = { url: `${location.origin}/account/` };
const CONSENT_KEY = 'grit-consent-pending';
let verifyPoll = 0;
// Branded email from hello@grittech.io via the GRIT server; Firebase's own email only if that fails.
async function sendVerify(user) {
  try { await payApi('/auth/verify-email', { method: 'POST', body: {} }); }
  catch (e) { if (e.status === 429) throw e; await sendEmailVerification(user, VERIFY_LINK); }
}
function showVerify(user) {
  $('verify-email').textContent = user.email || 'your email';
  show('view-verify');
  clearInterval(verifyPoll);
  // Opened the link in another tab? Carry on here automatically.
  verifyPoll = setInterval(() => checkVerified(false), 5000);
}
async function checkVerified(manual) {
  const u = auth.currentUser;
  if (!u) { clearInterval(verifyPoll); return; }
  await u.reload().catch(() => {});
  if (!auth.currentUser?.emailVerified) { if (manual) toast('Not verified yet. Open the link in the email we sent, then try again.'); return; }
  clearInterval(verifyPoll);
  await auth.currentUser.getIdToken(true).catch(() => {}); // fresh token carries email_verified
  location.reload();
}
// Sends the sign-up marketing choice once the email is verified.
function flushConsent() {
  let c = null;
  try { c = localStorage.getItem(CONSENT_KEY); } catch { /* */ }
  if (c === null) return;
  payApi('/marketing/consent', { method: 'POST', body: { consent: c === '1', source: 'signup' } })
    .then(() => { try { localStorage.removeItem(CONSENT_KEY); } catch { /* */ } }).catch(() => {});
}

async function handleGoogle() {
  try {
    markActive();
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (err) {
    showAuthError(authError(err));
  }
}

async function handleForgot() {
  const email = $('a-email').value.trim();
  if (!email) { showAuthError('Type your email above, then tap "Forgot password?" again.'); return; }
  try {
    await sendPasswordResetEmail(auth, email);
    toast('If that email has an account, a reset link is on its way.');
  } catch (err) {
    showAuthError(authError(err));
  }
}

// ---------------------------------------------------------------
// Data
// ---------------------------------------------------------------
async function ensureProfile(user, name) {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return snap.data();
  const profile = { name: name || user.displayName || '', email: user.email, plan: 'free', createdAt: serverTimestamp() };
  await setDoc(ref, profile);
  notify(`New account — ${profile.name || user.email}`, { name: profile.name, email: user.email, signed_up_with: user.providerData?.[0]?.providerId === 'google.com' ? 'Google' : 'Email' });
  return profile;
}

async function loadMemberData(user) {
  state.profile = await ensureProfile(user);
  const sub = async (name, order) => {
    try {
      const snap = await getDocs(order ? query(collection(db, 'users', user.uid, name), orderBy(order, 'desc')) : collection(db, 'users', user.uid, name));
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    } catch { return []; }
  };
  const [purchases, downloads, projects, enrollments, tools, subscriptions, invoices, saved, tickets] = await Promise.all([
    sub('purchases', 'purchasedAt'), sub('downloads', 'downloadedAt'), sub('projects', 'updatedAt'), sub('enrollments'),
    sub('tools'), sub('subscriptions'), sub('invoices', 'paidAt'), sub('saved', 'addedAt'), sub('tickets', 'createdAt'),
  ]);
  const [memberships, unlocks, access, reviews] = await Promise.all([
    getDocs(query(collection(db, 'memberships'), where('uid', '==', user.uid))).then(q => q.docs.map(d => ({ id: d.id, ...d.data() }))).catch(() => []),
    sub('unlocks', 'unlockedAt'), payApi('/me/access').catch(() => null),
    getDocs(query(collection(db, 'reviews'), where('uid', '==', user.uid))).then(q => Object.fromEntries(q.docs.map(d => [d.data().productId, d.data()]))).catch(() => ({})),
  ]);
  Object.assign(state, { purchases, downloads, projects, tools, subscriptions, invoices, saved, tickets, memberships, unlocks, access, reviews,
    enrollments: Object.fromEntries(enrollments.map(e => [e.id, e])) });
  await loadLearning(() => getDoc(doc(db, 'users', user.uid, 'learning', 'progress')).then(d => (d.exists() ? JSON.parse(d.data().json || 'null') : null)));
}

// GRIT Academy programs and this member's saved progress (written by the learning app at /learn/).
async function loadLearning(read) {
  state.programs = await Promise.all(COURSE_IDS.map(id => loadCourse(id))).catch(() => []);
  state.learning = (await read().catch(() => null)) || emptyProgress();
}
const programInfo = c => {
  const st = courseStats(state.learning, c), cp = state.learning.courses[c.id];
  const next = continueTarget(state.learning, c), started = !!cp && Object.values(cp.lessons || {}).some(l => l.status !== 'not_started');
  return { c, st, next, started, nextLesson: next && c.byId[next], href: st.completed ? `/learn/#/c/${c.id}/complete` : next ? `/learn/#/c/${c.id}/l/${next}` : '/learn/' };
};

// Sample member for the preview (?demo): an Academy Pro member with purchases, tools, courses and a project.
function loadDemoData() {
  const d = s => new Date(s);
  state.user = { uid: 'demo', email: 'alex@example.com', displayName: 'Alex Morgan', emailVerified: true };
  state.profile = { name: 'Alex Morgan', email: 'alex@example.com', plan: 'pro', createdAt: d('2026-09-14'),
    prefs: { productUpdates: true, newReleases: true, academyNews: true, offers: false } };
  state.purchases = [
    { id: 'grit-ui-bundle', title: 'GRIT UI Bundle', category: 'UI Elements', price: 19, licence: 'Commercial', licenceKey: 'GRIT-UIB-7Q4M-2KXD', version: '1.0', latestVersion: '1.1', purchasedAt: d('2026-11-28'), invoiceId: 'GT-1042',
      files: [['grit-ui-bundle-html.zip', '18.4 MB'], ['grit-ui-bundle-react-vue.zip', '9.7 MB'], ['grit-ui-bundle-figma-ready.zip', '42.1 MB']] },
    { id: 'bite-food-app', title: 'bite. Food Ordering App Theme', category: 'App Themes', price: 9.99, licence: 'Commercial', licenceKey: 'GRIT-BTE-9JH2-6CVA', version: '1.0', latestVersion: '1.0', purchasedAt: d('2026-12-03'), invoiceId: 'GT-1051',
      files: [['bite-app-theme.zip', '4.9 MB']] },
    { id: 'atlas-travel', title: 'Atlas Travel & Visa Theme', category: 'Website Themes', price: 9.99, licence: 'Commercial', licenceKey: 'GRIT-ATL-3PZ8-W1RN', version: '1.0', latestVersion: '1.0', purchasedAt: d('2026-11-26'), invoiceId: 'GT-1037',
      files: [['atlas-travel-theme.zip', '6.2 MB'], ['atlas-figma-ready.zip', '14.8 MB']] },
  ];
  state.downloads = [
    { id: 'd1', title: 'GRIT UI Bundle', file: 'grit-ui-bundle-html.zip', size: '18.4 MB', version: '1.0', downloadedAt: d('2026-11-28') },
    { id: 'd2', title: 'Atlas Travel & Visa Theme', file: 'atlas-travel-theme.zip', size: '6.2 MB', version: '1.0', downloadedAt: d('2026-11-26') },
    { id: 'd3', title: 'Starter Prompt Pack', file: 'starter-prompts.pdf', size: '1.2 MB', version: '1.0', downloadedAt: d('2026-09-14') },
  ];
  state.purchases[2].source = 'founders-pass';
  state.memberships = [
    { plan: 'founders-pass', kind: 'monthly', status: 'active', price: 49, anchor: d('2026-11-26'), paidUntil: new Date(Date.now() + 19 * 864e5) },
  ];
  state.unlocks = [];
  state.access = { plans: {}, allowance: null };
  state.enrollments = { 'noob-to-nerd': { progress: 9, lastLesson: 'Build your first website · Lesson 3: Your homepage', updatedAt: d('2026-12-02') }, 'ai-agents': { progress: 8, certificate: true, updatedAt: d('2026-11-10') } };
  state.tools = [
    { id: 'grit-ai-office', name: 'GRIT AI Office', icon: 'i-office', kind: 'download', status: 'Early access', plan: 'Desktop licence', version: '0.9 beta', devices: [1, 2], licenceKey: 'GRIT-OFC-4D7T-QM8Z' },
    { id: 'nyra', name: 'NYRA', icon: 'i-voice', kind: 'subscription', status: 'Active', plan: 'Starter · monthly', price: 49, renewsAt: d('2026-12-28'), usage: { used: 312, limit: 500, unit: 'call minutes' } },
  ];
  state.subscriptions = [
    { id: 'founders-pass', name: 'GRIT Founder\'s Pass', plan: 'Monthly', price: 49, period: '30 days', renewsAt: new Date(Date.now() + 19 * 864e5), status: 'Active' },
    { name: 'NYRA', plan: 'Starter · monthly', price: 49, period: 'month', renewsAt: d('2026-12-28'), status: 'Active' },
  ];
  state.invoices = [
    { id: 'GT-1051', title: 'bite. Food Ordering App Theme', amount: 9.99, status: 'Paid', paidAt: d('2026-12-03'), method: 'Visa •••• 4242' },
    { id: 'GT-1048', title: 'NYRA Starter · Nov 28 – Dec 28', amount: 49, status: 'Paid', paidAt: d('2026-11-28'), method: 'Visa •••• 4242' },
    { id: 'GT-1042', title: 'GRIT UI Bundle', amount: 19, status: 'Paid', paidAt: d('2026-11-28'), method: 'Visa •••• 4242' },
    { id: 'GT-1037', title: 'Atlas Travel & Visa Theme', amount: 9.99, status: 'Paid', paidAt: d('2026-11-26'), method: 'Apple Pay' },
    { id: 'GT-1021', title: 'GRIT Founder\'s Pass · 30 days', amount: 49, status: 'Paid', paidAt: d('2026-10-01'), method: 'Visa •••• 4242' },
  ];
  state.saved = [
    { id: 'ember-restaurant', title: 'Ember & Salt Restaurant Theme', price: 9.99, href: '/market/website-themes/ember-restaurant/' },
  ];
  state.projects = [{ id: 'p1', title: 'Clinic booking website', type: 'Website', stage: 2, updatedAt: d('2026-11-24'), note: 'Homepage design is ready for your review.' }];
  state.tickets = [{ id: 'T-208', subject: 'Using the UI Bundle in Webflow', status: 'Answered', updatedAt: d('2026-11-29') }];
  state.notices = [
    ['i-down', 'GRIT UI Bundle 1.1 is out: 4 new elements.', 'purchases'],
    ['i-learn', 'New free program: The New Way of Building.', 'academy'],
    ['i-card', 'NYRA renews on 28 Dec for $49.', 'billing'],
  ];
}

// ---------------------------------------------------------------
// Dashboard: sidebar sections
// ---------------------------------------------------------------
const SECTIONS = [
  ['overview', 'Overview', 'i-home'],
  ['purchases', 'My Purchases', 'i-bag'],
  ['downloads', 'My Downloads', 'i-down'],
  ['academy', 'My Academy', 'i-learn'],
  ['tools', 'My Tools', 'i-office'],
  ['projects', 'My Projects', 'i-web'],
  ['billing', 'Billing', 'i-card'],
  ['saved', 'Saved', 'i-heart'],
  ['support', 'Support', 'i-help'],
  ['settings', 'Settings', 'i-gear'],
];
const TABS = SECTIONS.map(s => s[0]);
// The owner's account (a verified @grittech.io email) also gets the Insights dashboard (/admin).
const isAdmin = () => !!state.user?.emailVerified && /@grittech\.io$/i.test(state.user?.email || '');
const countFor = tab => ({ purchases: state.purchases.length, tools: state.tools.length, saved: state.saved.length,
  projects: state.projects.filter(p => (p.stage ?? 0) < PROJECT_STAGES.length - 1).length }[tab] || 0);

function renderDashboard() {
  $('dash-name').textContent = firstName() || 'there';
  $('dash-avatar').textContent = initials();
  $('dash-plan').textContent = isAdmin() ? 'Owner · Admin' : isPro() ? 'Academy Pro' : 'Free member';
  $('verify-banner').classList.toggle('hidden', !!state.user?.emailVerified);
  $('demo-banner').classList.toggle('hidden', !DEMO);
  $('dash-nav').innerHTML = (isAdmin() ? `<a href="/admin/" class="acc-admin">${icon('i-grid')}<span>Insights</span><em>Admin</em></a>` : '')
    + SECTIONS.map(([id, label, ic]) => {
    const n = countFor(id);
    return `<button type="button" data-tab="${id}" aria-current="false">${icon(ic)}<span>${label}</span>${n ? `<em>${n}</em>` : ''}</button>`;
  }).join('');
  selectTab(TABS.includes(currentTab) ? currentTab : 'overview');
}

const RENDER = {
  overview: () => renderOverview(), purchases: () => renderPurchases(), downloads: () => renderDownloads(), academy: () => renderAcademy(),
  tools: () => renderTools(), projects: () => renderProjects(), billing: () => renderBilling(), saved: () => renderSaved(),
  support: () => renderSupport(), settings: () => renderSettings(),
};

function selectTab(tab) {
  currentTab = tab;
  document.querySelectorAll('#dash-nav [data-tab]').forEach(b => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  $('dash-panel').innerHTML = RENDER[tab]();
  if (tab === 'settings') bindSettings();
  if (tab === 'support') bindSupport();
  const q = new URLSearchParams();
  if (tab !== 'overview') q.set('tab', tab);
  if (DEMO) q.set('demo', '');
  history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString().replace(/=$|=(?=&)/g, '') : ''));
  document.querySelector(`#dash-nav [data-tab="${tab}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
}

// ---- Building blocks -------------------------------------------------------
const emptyState = (ic, title, text, cta, href) => `
  <div class="mt-well p-10 text-center space-y-4">
    <span class="mt-key mx-auto text-industrialLime">${icon(ic)}</span>
    <h3 class="font-display font-bold text-lg text-softWhite">${title}</h3>
    <p class="text-sm text-softWhite/70 max-w-sm mx-auto">${text}</p>
    ${cta ? `<a href="${href}" class="mt-btn mt-btn--primary mt-btn--sm">${cta}</a>` : ''}
  </div>`;
const sectionHead = (title, sub, action = '') => `
  <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
    <div><h2 class="font-display font-bold text-2xl text-softWhite">${title}</h2>${sub ? `<p class="text-sm text-softWhite/70 mt-1">${sub}</p>` : ''}</div>${action}
  </div>`;
const label = t => `<span class="mt-label block mb-3">${t}</span>`;
const pill = (t, accent = false) => `<span class="mt-pill ${accent ? 'mt-pill--accent' : ''} !py-1 !px-2.5 !text-[10px]">${esc(t)}</span>`;
const meter = pct => `<div class="mt-meter" style="--v:${pct}%"><span></span></div>`;
const key = ic => `<span class="mt-key !w-10 shrink-0 text-industrialLime">${icon(ic)}</span>`;

// ---- Overview ---------------------------------------------------------------
function renderOverview() {
  const progs = (state.programs || []).map(programInfo);
  const started = progs.filter(p => p.started && !p.st.completed);
  const subs = state.subscriptions || state.tools.filter(t => t.kind === 'subscription');
  const nextBill = subs.filter(x => x.renewsAt).sort((a, b) => new Date(a.renewsAt) - new Date(b.renewsAt))[0];
  const stat = (lab, value, sub, tab) => `
    <button type="button" data-goto="${tab}" class="mt-well mt-lift p-5 text-left space-y-1.5 w-full">
      <span class="mt-label block">${lab}</span>
      <span class="font-display font-bold text-3xl text-softWhite block">${value}</span>
      <span class="text-xs text-softWhite/60">${sub}</span>
    </button>`;
  const next = started[0];
  return `
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      ${stat('Purchases', state.purchases.length, state.purchases.length ? 'Ready to download' : 'Nothing yet', 'purchases')}
      ${stat('Programs', started.length, started.length ? 'In progress' : progs.some(p => p.st.completed) ? 'Completed' : 'Start learning free', 'academy')}
      ${stat('Tools', state.tools.filter(t => t.kind !== 'waitlist').length, 'Active or downloaded', 'tools')}
      ${stat('Next bill', nextBill ? money(nextBill.price) : '—', nextBill ? `${esc(nextBill.name)} · ${fmtDate(nextBill.renewsAt)}` : 'No subscriptions', 'billing')}
    </div>

    ${paidPlan('founders-pass') || paidPlan('noob-to-nerd') ? `
    <div class="flex flex-wrap gap-2 mt-5">
      ${paidPlan('founders-pass') ? `<button type="button" data-goto="purchases" class="mt-tag mt-tag--accent">Founder's Pass · unlimited Market until ${fmtDate(toDate(paidPlan('founders-pass').paidUntil))}</button>` : ''}
      ${paidPlan('noob-to-nerd') && state.access?.allowance ? `<button type="button" data-goto="academy" class="mt-tag mt-tag--accent">Noob to Nerd · ${state.access.allowance.themes.limit - state.access.allowance.themes.used} themes + ${state.access.allowance.ui.limit - state.access.allowance.ui.used} UI kits left</button>` : ''}
    </div>` : ''}
    ${next ? `
    <div class="mt-plate p-5 mt-5 flex flex-col sm:flex-row sm:items-center gap-4">
      ${key('i-play')}
      <div class="flex-1 space-y-2 min-w-0">
        <span class="mt-label block">Continue learning</span>
        <div class="flex justify-between gap-4"><span class="font-display font-bold text-softWhite">${esc(next.c.title)}</span><span class="font-mono text-xs text-industrialSage shrink-0">${next.st.done}/${next.st.total} chapters</span></div>
        ${meter(next.st.pct)}
        ${next.nextLesson ? `<p class="text-xs text-softWhite/60 truncate">Next: Chapter ${next.nextLesson.number} · ${esc(next.nextLesson.title)}</p>` : ''}
      </div>
      <a href="${next.href}" class="mt-btn mt-btn--primary mt-btn--sm shrink-0">Continue →</a>
    </div>` : ''}

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-5">
      <div class="mt-plate p-5">
        ${label('Updates for you')}
        <div class="space-y-2">
          ${(state.notices || []).length ? state.notices.map(([ic, text, tab]) => `
            <button type="button" data-goto="${tab}" class="acc-line w-full">${icon(ic, 'ico text-industrialLime')}<span class="flex-1 text-left">${esc(text)}</span><span class="mt-tile__arrow">→</span></button>`).join('')
            : '<p class="text-sm text-softWhite/60">You\'re all caught up.</p>'}
        </div>
      </div>
      <div class="mt-plate p-5">
        ${label('Recent purchases')}
        <div class="space-y-2">
          ${state.purchases.slice(0, 3).map(p => `
            <button type="button" data-goto="purchases" class="acc-line w-full">${icon('i-file', 'ico text-industrialLime')}<span class="flex-1 text-left truncate">${esc(p.title)}</span><span class="font-mono text-[11px] text-industrialSage">${fmtDate(p.purchasedAt)}</span></button>`).join('')
            || '<p class="text-sm text-softWhite/60">Nothing yet. <a href="/#market" class="text-industrialLime">Browse the Market →</a></p>'}
        </div>
      </div>
    </div>

    <div class="mt-6">
      ${label('Quick actions')}
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <a href="/#market" class="mt-row mt-lift">${key('i-bag')}<span class="font-display font-bold text-sm text-softWhite">Browse the Market</span></a>
        <a href="/?start=web" class="mt-row mt-lift">${key('i-web')}<span class="font-display font-bold text-sm text-softWhite">Start a Project</span></a>
        <button type="button" data-goto="downloads" class="mt-row mt-lift text-left">${key('i-down')}<span class="font-display font-bold text-sm text-softWhite">Free Downloads</span></button>
      </div>
    </div>`;
}

// Cancel asks for a second tap (no browser dialogs).
function confirmStep(b) {
  if (b.dataset.armed) return true;
  b.dataset.armed = '1'; const txt = b.textContent; b.textContent = 'Tap again to cancel';
  setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = txt; } }, 4000);
  return false;
}

// ---- Founder's Pass and monthly plans ----------------------------------------------
const toDate = v => (v?.toDate ? v.toDate() : v ? new Date(v) : null);
const planOf = id => PLANS.find(p => p.id === id) || PRODUCTS.find(p => p.id === id) || { title: id };
const membership = id => (state.memberships || []).find(m => m.plan === id);
const paidPlan = id => { const m = membership(id); return m && ['active', 'cancelled'].includes(m.status) && toDate(m.paidUntil) > new Date() ? m : null; };
// Market access: the Founder's Pass is paid 30 days at a time. While active, everything it covers downloads from
// here; files already downloaded stay licensed after access ends. (The UI Bundle is a one-time purchase now.)
const monthlyOf = id => membership(id)?.kind === 'monthly' && !PRODUCTS.some(p => p.id === id && !p.monthly);
function passCard() {
  const pass = paidPlan('founders-pass');
  const cards = (monthlyOf('founders-pass') ? planCard('founders-pass') : '') + (monthlyOf('grit-ui-bundle') ? planCard('grit-ui-bundle') : '');
  const offer = pass ? '' : `
    <div class="mt-row flex-col sm:flex-row !items-start sm:!items-center gap-4 mb-5">${key('i-bag')}
      <div class="flex-1"><span class="font-display font-bold text-softWhite block">GRIT Founder's Pass · <s class="text-industrialSage font-normal">$150+</s> $49 per 30 days</span><span class="text-sm text-softWhite/70">Every theme, UI element, icon pack, AI skill and workflow in GRIT Market, plus everything we add each month.</span></div>
      <a href="/pricing/#market" class="mt-btn mt-btn--sm shrink-0">See the pass →</a></div>`;
  return cards + offer + includedList();
}
function includedList() {
  const pass = paidPlan('founders-pass'), ui = paidPlan('grit-ui-bundle');
  const owned = new Set(state.purchases.map(p => p.id));
  const list = PRODUCTS.filter(p => !owned.has(p.id) && (pass ? p.price > 0 && !p.placeholder && p.pass !== false : ui && p.id === 'grit-ui-bundle'));
  if (!list.length) return '';
  return `<div class="mb-6">${label(pass ? 'Included with your Founder\'s Pass' : 'Included with your access')}
    <p class="text-xs text-industrialSage mb-3">Download anything while your access is active. Files you download keep their commercial licence.</p>
    <div class="space-y-2">${list.map(p => `
      <div class="acc-line">${icon('i-file', 'ico text-industrialLime')}<span class="flex-1"><b class="font-semibold text-softWhite">${esc(p.title)}</b><span class="block text-xs text-industrialSage">v${esc(p.version || '1.0')}${p.added ? ` · added ${fmtDate(new Date(p.added))}` : ''}</span></span>
        <button type="button" data-download="${esc(p.id)}" class="mt-btn mt-btn--sm">${icon('i-down', 'ico !w-3 !h-3')}Download</button></div>`).join('')}
    </div></div>`;
}
function planCard(id) {
  const pl = planOf(id), m = membership(id), paid = paidPlan(id), a = state.access?.allowance;
  if (!m) return '';
  const end = toDate(m.paidUntil);
  const status = paid ? (m.status === 'cancelled' ? `Ends ${fmtDate(end)} · reminders off` : `Paid until ${fmtDate(end)}`) : m.status === 'refunded' ? 'Refunded' : `Ended ${fmtDate(end)}`;
  const meterRow = (lab, x) => x ? `<div class="space-y-1.5"><div class="flex justify-between text-xs"><span class="text-softWhite/80">${lab}</span><span class="font-mono text-industrialSage">${x.used} / ${x.limit} unlocked</span></div>${meter(Math.round(100 * x.used / x.limit))}</div>` : '';
  return `
    <div class="mt-plate p-5 space-y-4 mb-5">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div><span class="mt-label block">${esc(pl.area === 'academy' ? 'Academy membership' : pl.area === 'market' || pl.cat ? 'Market access' : 'Subscription')}</span><h3 class="font-display font-bold text-lg text-softWhite">${esc(pl.title)}</h3>
          <p class="text-xs text-industrialSage">${esc(status)} · ${money(m.price ?? pl.price)} per 30 days</p></div>
        <div class="flex flex-wrap gap-2">
          <button type="button" data-renew="${id}" class="mt-btn mt-btn--primary mt-btn--sm">${paid ? 'Renew · +30 days' : 'Restart'}</button>
          ${paid ? (m.status === 'cancelled' ? `<button type="button" data-plan-resume="${id}" class="mt-btn mt-btn--sm">Turn reminders back on</button>` : `<button type="button" data-plan-cancel="${id}" class="mt-btn mt-btn--sm">Cancel</button>`) : ''}
        </div>
      </div>
      ${id === 'noob-to-nerd' && paid && a ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">${meterRow('Website themes', a.themes)}${meterRow('UI kits & design assets', a.ui)}</div>
        <p class="text-xs text-industrialSage">Unlocks reset ${fmtDate(toDate(a.resetsAt))}. Unused unlocks don't roll over. Downloading something again is free.</p>` : ''}
      <p class="text-xs text-softWhite/55">Paid 30 days at a time. We email you before it ends. Cancel stops the reminders and access ends on the paid date.</p>
    </div>`;
}
function unlockedList() {
  const list = state.unlocks || [];
  if (!list.length) return '';
  const paid = !!paidPlan('noob-to-nerd');
  return `<div class="mt-6">${label('Unlocked with Noob to Nerd')}
    <p class="text-xs text-industrialSage mb-3">${paid ? 'Available while your membership is paid.' : 'Your membership has ended. Renew to download these again.'}</p>
    <div class="space-y-2">${list.map(u => `
      <div class="acc-line">${icon('i-file', 'ico text-industrialLime')}<span class="flex-1"><b class="font-semibold text-softWhite">${esc(u.title)}</b><span class="block text-xs text-industrialSage">${esc(u.category || '')} · unlocked ${fmtDate(toDate(u.unlockedAt))}</span></span>
        ${paid ? `<button type="button" data-download="${esc(u.id)}" class="mt-btn mt-btn--sm">${icon('i-down', 'ico !w-3 !h-3')}Download</button>` : `<button type="button" data-renew="noob-to-nerd" class="mt-btn mt-btn--sm">Renew</button>`}</div>`).join('')}
    </div></div>`;
}

// ---- My Purchases -------------------------------------------------------------
// Grit Studio, all apps: one row per app, each with its own installers.
function studioList() {
  return `<div class="mt-well p-3">
    <p class="text-xs text-industrialSage px-1 pb-2">All ${STUDIO_APPS.length} apps are yours. Download the ones you need, whenever you need them.</p>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6">${STUDIO_APPS.map(a => `
      <div class="acc-line"><img src="${STUDIO_ICON(a.gid).replace(/\.webp$/, '-256.webp')}" alt="" width="28" height="28" class="rounded-md shrink-0" loading="lazy" />
        <span class="flex-1 min-w-0"><b class="font-semibold text-softWhite">${esc(a.name)}</b><span class="block text-xs text-industrialSage truncate">${esc(a.what)}</span></span>
        <button type="button" data-download="${a.gid}" class="mt-btn mt-btn--sm shrink-0">${icon('i-down', 'ico !w-3 !h-3')}Download</button></div>`).join('')}
    </div></div>`;
}

// ---- Reviews ----------------------------------------------------------------
// One review per product, written by a member who bought it (it is in their purchases). Reviews wait for GRIT to
// approve them, then show on the product's page at the next site update (firestore.rules: reviews/{uid}__{productId}).
const reviewable = id => PRODUCTS.some(p => p.id === id && p.cat !== 'studio');
const ownsForReview = id => state.purchases.some(p => p.id === id);
const REVIEW_STATE = { pending: 'Review waiting for approval', approved: 'Your review is live', rejected: 'Review not published' };
function reviewButton(id) {
  if (!reviewable(id)) return '';
  const r = state.reviews[id];
  return `<button type="button" data-write-review="${esc(id)}" class="${r ? 'text-industrialSage' : 'text-industrialLime'} hover:text-softWhite">${r ? `${esc(REVIEW_STATE[r.status] || 'Your review')} · Edit` : '★ Write a review'}</button>`;
}
const shortName = () => { const n = (state.profile?.name || '').trim().split(/\s+/).filter(Boolean); return n.length ? (n.length > 1 ? `${n[0]} ${n[n.length - 1][0]}.` : n[0]) : ''; };
function openReview(id) {
  const p = PRODUCTS.find(x => x.id === id);
  if (!p || !reviewable(id)) return;
  if (!ownsForReview(id)) { toast(`Only members who own ${p.title} can review it.`); return; }
  const r = state.reviews[id] || {};
  const box = document.createElement('div');
  box.className = 'mt-modal';
  box.innerHTML = `<form class="mt-plate p-6 w-full max-w-lg space-y-4" role="dialog" aria-modal="true" aria-labelledby="rv-h" novalidate>
    <div class="flex items-center justify-between gap-3"><h3 id="rv-h" class="font-display font-bold text-lg text-softWhite">Review ${esc(p.title)}</h3>
      <button type="button" data-rv-close class="text-industrialSage hover:text-softWhite" aria-label="Close">${icon('i-close', 'ico')}</button></div>
    ${r.status === 'rejected' ? '<p class="mt-well px-3 py-2 text-xs text-softWhite/80">This review wasn\'t published. You can edit it and send it again, or email hello@grittech.io to ask why.</p>' : ''}
    <fieldset><legend class="mt-label block mb-2">Your rating</legend>
      <div class="flex gap-1" role="radiogroup">${[1, 2, 3, 4, 5].map(n => `<label class="cursor-pointer"><input type="radio" name="rating" value="${n}" class="sr-only" ${r.rating === n ? 'checked' : ''} required><span data-star="${n}" class="block text-2xl leading-none text-softWhite/25" aria-hidden="true">★</span><span class="sr-only">${n} star${n > 1 ? 's' : ''}</span></label>`).join('')}</div></fieldset>
    <label class="block space-y-1.5"><span class="mt-label block">Headline</span><input name="title" class="mt-input" maxlength="80" required value="${esc(r.title || '')}" placeholder="Sum it up in a few words"></label>
    <label class="block space-y-1.5"><span class="mt-label block">Your review</span><textarea name="text" class="mt-input" rows="5" minlength="20" maxlength="1500" required placeholder="What did you use it for? What worked, and what could be better?">${esc(r.text || '')}</textarea></label>
    <label class="block space-y-1.5"><span class="mt-label block">Name shown with your review</span><input name="name" class="mt-input" maxlength="40" required value="${esc(r.name || shortName())}" placeholder="e.g. Sara K."></label>
    <p class="text-xs text-industrialSage">Reviews are checked by the GRIT team before they appear on the product page, marked as a verified buyer. Your email is never shown. Editing a review sends it for approval again.</p>
    <p data-rv-err class="text-sm text-red-300 hidden" role="alert"></p>
    <div class="flex flex-wrap gap-2"><button type="submit" class="mt-btn mt-btn--primary">${state.reviews[id] ? 'Save changes' : 'Send review'}</button>
      ${state.reviews[id] ? '<button type="button" data-rv-delete class="mt-btn">Delete review</button>' : ''}</div>
  </form>`;
  const form = box.querySelector('form'), err = box.querySelector('[data-rv-err]');
  const paint = () => { const v = +(form.elements.rating.value || 0); box.querySelectorAll('[data-star]').forEach(s => s.classList.toggle('text-industrialLime', +s.dataset.star <= v)); };
  const close = () => { box.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  form.addEventListener('change', paint); paint();
  box.addEventListener('click', async e => {
    if (e.target === box || e.target.closest('[data-rv-close]')) return close();
    if (e.target.closest('[data-rv-delete]')) {
      const b = e.target.closest('[data-rv-delete]');
      if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to delete'; return; }
      try { if (!DEMO) await deleteDoc(doc(db, 'reviews', `${state.user.uid}__${id}`)); delete state.reviews[id]; close(); selectTab(currentTab); toast('Review deleted.'); }
      catch { toast('Could not delete the review. Please try again.'); }
    }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = form.elements, data = { rating: +f.rating.value, title: f.title.value.trim(), text: f.text.value.trim(), name: f.name.value.trim() };
    const bad = !data.rating ? 'Choose a star rating.' : data.title.length < 2 ? 'Add a short headline.' : data.text.length < 20 ? 'Write at least 20 characters about it.' : !data.name ? 'Add the name to show with your review.' : '';
    if (bad) { err.textContent = bad; err.classList.remove('hidden'); return; }
    const btn = form.querySelector('[type=submit]'); btn.disabled = true;
    const prev = state.reviews[id];
    const review = { uid: state.user?.uid || 'demo', productId: id, ...data, status: 'pending', createdAt: prev?.createdAt || serverTimestamp(), updatedAt: serverTimestamp() };
    try {
      const ref = doc(db, 'reviews', `${state.user?.uid}__${id}`);
      if (!DEMO) await setDoc(ref, review);
      // Keep the server's copy (its createdAt is needed, unchanged, for the next edit).
      state.reviews[id] = DEMO ? { ...review, createdAt: new Date() } : (await getDoc(ref)).data();
      close(); selectTab(currentTab);
      toast(prev ? 'Changes saved. Your review will show again once approved.' : 'Thank you! Your review will show on the product page once it\'s approved.');
      if (!DEMO) notify(`New review — ${p.title} (${data.rating}★)`, { product: p.title, rating: data.rating, headline: data.title });
    } catch { err.textContent = 'Could not send your review. Please try again.'; err.classList.remove('hidden'); btn.disabled = false; }
  });
  document.addEventListener('keydown', onKey);
  document.body.append(box);
  form.elements.title.focus();
}

function renderPurchases() {
  if (!state.purchases.length) {
    return sectionHead('My Purchases', 'Themes, UI kits and files you buy live here, with their licence and every update.') + passCard() +
      emptyState('i-bag', 'No purchases yet', 'When you buy from the GRIT Market, your files and licences live here.', 'Browse the Market →', '/#market') + unlockedList();
  }
  return sectionHead('My Purchases', 'Every product you own, its licence and its files. Updates are free.') + passCard() + `
    <div class="space-y-4">
      ${state.purchases.map(p => {
        const update = p.latestVersion && p.latestVersion !== p.version;
        return `
        <article class="mt-plate p-5 space-y-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="flex items-center gap-3">
              ${key('i-file')}
              <div>
                <span class="font-mono text-[10px] uppercase tracking-wider text-industrialLime block">${esc(p.category || 'Product')}</span>
                <h3 class="font-display font-bold text-base text-softWhite">${esc(p.title)}</h3>
                <p class="text-xs text-industrialSage">${p.source === 'founders-pass' ? `Founder's Pass · ${fmtDate(p.purchasedAt)}` : `Bought ${fmtDate(p.purchasedAt)} · ${money(p.price)}`} · v${esc(p.version || '1.0')}</p>
              </div>
            </div>
            <div class="flex flex-wrap gap-1.5">${pill(`${p.licence || 'Commercial'} licence`)}${update ? pill(`Update v${p.latestVersion}`, true) : ''}</div>
          </div>
          ${p.id === STUDIO_BUNDLE.id ? studioList() : `<div class="mt-well p-3 space-y-1.5">
            ${!p.files ? `<div class="flex items-center justify-between gap-3 text-sm"><span class="text-softWhite/85">All files for ${esc(p.title)}</span><button type="button" data-download="${esc(p.id)}" class="mt-btn mt-btn--sm">${icon('i-down', 'ico !w-3 !h-3')}Download</button></div>` : ''}
            ${(p.files || []).map(([f, size]) => `
              <div class="flex items-center justify-between gap-3 text-sm">
                <span class="flex items-center gap-2 min-w-0">${icon('i-file', 'ico text-industrialSage')}<span class="truncate text-softWhite/85">${esc(f)}</span></span>
                <span class="flex items-center gap-3 shrink-0"><span class="font-mono text-[11px] text-industrialSage">${esc(size)}</span><button type="button" data-download="${esc(p.id)}" data-file="${esc(f)}" class="mt-btn mt-btn--sm">${icon('i-down', 'ico !w-3 !h-3')}Download</button></span>
              </div>`).join('')}
          </div>`}
          <div class="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] uppercase tracking-wider">
            ${p.licenceKey ? `<button type="button" data-copy-text="${esc(p.licenceKey)}" class="text-industrialSage hover:text-softWhite">Licence key: <span class="text-softWhite">${esc(p.licenceKey)}</span> ⧉</button>` : ''}
            ${p.invoiceId ? `<button type="button" data-invoice="${esc(p.invoiceId)}" class="text-industrialSage hover:text-softWhite">Invoice ${esc(p.invoiceId)}</button>` : ''}
            <a href="/licence/" class="text-industrialSage hover:text-softWhite">Licence terms</a>
            ${reviewButton(p.id)}
          </div>
        </article>`;
      }).join('')}
    </div>` + unlockedList();
}

// ---- My Downloads -------------------------------------------------------------
// GRIT AI Office download buttons (files come from pay.grittech.io); this computer's one is highlighted.
function officeButtons(highlight = true) {
  const pf = officePlatform();
  return [['mac-arm64', 'Mac · Apple chip'], ['mac-x86_64', 'Mac · Intel'], ['windows', 'Windows']].map(([id, label]) =>
    `<a href="${OFFICE_DL}${id}" class="mt-btn mt-btn--sm${highlight && id === pf ? ' mt-btn--primary' : ''}">${icon('i-down', 'ico !w-3 !h-3')}${label}</a>`).join('');
}

// GRIT AI Office free trial key: one per account, shown in My Downloads with a Copy button (loaded after the tab renders).
async function loadTrialKey() {
  const slot = document.getElementById('trial-key-slot');
  if (!slot) return;
  const box = (inner) => `<div class="mt-plate p-4 sm:p-5 mb-8 flex flex-col sm:flex-row sm:items-center gap-4">${key('i-office')}<div class="flex-1 min-w-0 space-y-1">
    <span class="mt-label block text-industrialLime">Your free trial key</span>${inner}</div></div>`;
  try {
    const r = DEMO ? { key: 'GRIT-DEMO0-TRIAL-KEY00-00000', started: '', ends: '', downloads: '#' } : await payApi('/licence/trial-key');
    if (!document.getElementById('trial-key-slot')) return;
    if (r.none) {
      slot.innerHTML = box(`<h3 class="font-display font-bold text-sm text-softWhite">GRIT AI Office · 7 days free</h3>
        <p class="text-xs text-industrialSage">Get your free trial key, download the app for Mac or Windows and paste the key when it opens.</p>
        <div class="flex flex-wrap gap-2 pt-1"><button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-trial-get>Get my free trial key</button></div>`);
      slot.querySelector('[data-trial-get]').onclick = async (e) => {
        e.currentTarget.disabled = true;
        try { await payApi('/licence/trial-key', { method: 'POST', body: {} }); toast('Your trial key is ready. We emailed you a copy.'); loadTrialKey(); }
        catch (err) { toast(err.message); e.currentTarget.disabled = false; }
      };
      return;
    }
    const when = r.over ? `Trial ended ${esc(r.ends)}` : r.started ? `Trial running · ends ${esc(r.ends)}` : '7 days from the moment you activate it';
    slot.innerHTML = box(`<h3 class="font-display font-bold text-sm text-softWhite">GRIT AI Office</h3>
      <button type="button" data-copy-text="${esc(r.key)}" class="mt-well p-3 text-left w-full"><span class="font-mono text-xs text-softWhite break-all">${esc(r.key)}</span></button>
      <p class="text-xs text-industrialSage">${when}. Paste it in GRIT AI Office when it first opens. One free trial per computer.</p>
      <div class="flex flex-wrap gap-2 pt-1"><button type="button" class="mt-btn mt-btn--primary mt-btn--sm" data-copy-text="${esc(r.key)}">Copy</button>
        ${officeButtons(false)}</div>`);
  } catch { slot.innerHTML = ''; }
}

function renderDownloads() {
  setTimeout(loadTrialKey, 0);
  return sectionHead('My Downloads', 'Free files from your account, plus a history of everything you\'ve downloaded.') + `
    <div id="trial-key-slot"></div>
    ${label('Free with your account')}
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3 mb-8">
      ${FREE_DOWNLOADS.map(d => `
        <div class="mt-well p-4 flex items-center gap-3">
          ${key(d.icon)}
          <div class="flex-1 min-w-0"><span class="font-mono text-[10px] uppercase tracking-wider text-industrialSage block">${d.type} · ${d.size}</span><h3 class="font-display font-bold text-sm text-softWhite truncate">${d.title}</h3></div>
          <button type="button" data-free="${d.id}" class="mt-btn mt-btn--sm shrink-0" aria-label="Download ${d.title}">${icon('i-down', 'ico !w-3 !h-3')}</button>
        </div>`).join('')}
    </div>
    ${label('Download history')}
    ${state.downloads.length ? `
    <div class="mt-plate overflow-hidden">
      <table class="acc-table">
        <thead><tr><th>File</th><th class="hidden sm:table-cell">Product</th><th class="hidden md:table-cell">Version</th><th>Date</th><th></th></tr></thead>
        <tbody>${state.downloads.map(d => `
          <tr><td><span class="text-softWhite">${esc(d.file)}</span><span class="block text-[11px] text-industrialSage">${esc(d.size)}</span></td>
              <td class="hidden sm:table-cell">${esc(d.title)}</td><td class="hidden md:table-cell font-mono text-xs">v${esc(d.version)}</td>
              <td class="font-mono text-xs whitespace-nowrap">${fmtDate(d.downloadedAt)}</td>
              <td class="text-right"><button type="button" data-download="${esc(d.productId || d.id)}" class="mt-btn mt-btn--sm">Again</button></td></tr>`).join('')}
        </tbody>
      </table>
    </div>` : '<p class="text-sm text-softWhite/60">Nothing downloaded yet.</p>'}
    <p class="text-xs text-industrialSage mt-4">Download links are created fresh each time and expire after 15 minutes, so your files stay private.</p>`;
}

// ---- My Academy ---------------------------------------------------------------
// Programs come from the learning app's catalogue; progress, XP and badges from the member's saved progress.
function renderAcademy() {
  // Only programs this member has started (or finished). Others live in the learning app, not here.
  const progs = (state.programs || []).map(programInfo).filter(p => p.started || p.st.completed)
    .sort((a, b) => (b.started && !b.st.completed) - (a.started && !a.st.completed) || b.st.done - a.st.done);
  const pr = state.learning.profile;
  const badgeNames = { ...BADGES, ...Object.fromEntries((state.programs || []).filter(c => c.badge).map(c => [c.badge.id, c.badge.name])) };
  const badges = (pr.badges || []).filter(b => badgeNames[b]);
  return sectionHead('My Academy', 'Your programs, progress and badges. Pick up exactly where you stopped.',
    '<a href="/learn/" class="mt-btn mt-btn--primary mt-btn--sm self-start">Open GRIT Academy →</a>') + `
    <div class="grid grid-cols-3 gap-3 mb-5">
      <div class="mt-well p-4"><span class="mt-label block">XP</span><span class="font-display font-bold text-2xl text-softWhite">${pr.xp || 0}</span></div>
      <div class="mt-well p-4"><span class="mt-label block">Day streak</span><span class="font-display font-bold text-2xl text-softWhite">${pr.streakDays || 0}</span></div>
      <div class="mt-well p-4"><span class="mt-label block">Badges</span><span class="font-display font-bold text-2xl text-softWhite">${badges.length}</span></div>
    </div>
    <div class="space-y-3">
      ${progs.map(({ c, st, started, nextLesson, href }) => `
      <article class="mt-plate p-3 sm:p-4 flex flex-col sm:flex-row gap-4">
        ${c.cover ? `<a href="${href}" class="block sm:w-56 shrink-0"><img src="${esc(c.cover.replace('/cover.webp', '/cover-800.webp'))}" alt="" class="w-full aspect-video object-cover rounded-xl" loading="lazy" /></a>` : ''}
        <div class="flex-1 min-w-0 space-y-2 py-1">
          <div class="flex flex-wrap items-center gap-2">${pill(c.kind === 'free' ? 'Free program' : 'Program', true)}${st.completed ? pill('Completed') : started ? pill('In progress') : ''}</div>
          <h3 class="font-display font-bold text-lg text-softWhite">${esc(c.title)}</h3>
          <p class="text-sm text-softWhite/70">${esc(c.subtitle || '')}</p>
          <div class="flex items-center gap-3"><div class="flex-1 min-w-0">${meter(st.pct)}</div><span class="font-mono text-[11px] text-industrialSage shrink-0">${st.done}/${st.total} ${(c.unit || 'chapter').toLowerCase()}s</span></div>
          ${st.completed ? `<p class="text-xs text-softWhite/60">Score ${st.score ?? 0}%${c.badge ? ` · ${esc(c.badge.name)} badge earned` : ''}</p>` : started && nextLesson ? `<p class="text-xs text-softWhite/60 truncate">Next: ${c.unit || 'Chapter'} ${nextLesson.number} · ${esc(nextLesson.title)}</p>` : `<p class="text-xs text-softWhite/60">${esc(String(c.estMinutes))} minutes · ${c.order.length} chapters</p>`}
          <a href="${href}" class="mt-btn ${st.completed ? '' : 'mt-btn--primary'} mt-btn--sm">${st.completed ? 'View your score card →' : started ? 'Continue →' : 'Start free →'}</a>
        </div>
      </article>`).join('') || emptyState('i-learn', 'No programs started yet', 'Programs you start show up here with your progress, so you can pick up where you stopped.', 'Browse free programs →', '/learn/')}
    </div>
    ${badges.length ? `<div class="mt-6">${label('Your badges')}<div class="flex flex-wrap gap-2">${badges.map(b => pill(badgeNames[b], true)).join('')}</div></div>` : ''}`;
}

// ---- My Tools -----------------------------------------------------------------
function renderTools() {
  if (!state.tools.length) {
    return sectionHead('My Tools', 'GRIT software you\'ve downloaded or subscribed to.') +
      emptyState('i-office', 'No tools yet', 'GRIT AI Office and NYRA show up here once you download or subscribe. Grit Studio apps are in My Purchases.', 'See GRIT Tools →', '/#tools');
  }
  return sectionHead('My Tools', 'Downloads, licences and subscriptions for GRIT software.') + `
    <div class="space-y-4">
      ${state.tools.map(t => `
      <article class="mt-plate p-5 space-y-4">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="flex items-center gap-3">${key(t.icon || 'i-tools')}
            <div><span class="font-mono text-[10px] uppercase tracking-wider text-industrialLime block">${t.kind === 'download' ? 'Download' : t.kind === 'subscription' ? 'Subscription' : 'Waitlist'}</span>
            <h3 class="font-display font-bold text-base text-softWhite">${esc(t.name)}</h3><p class="text-xs text-industrialSage">${esc(t.plan || '')}</p></div>
          </div>
          ${pill(t.status, t.status === 'Active' || t.status === 'Early access')}
        </div>
        ${t.kind === 'download' ? `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="mt-well p-3"><span class="mt-label block">Version</span><span class="text-sm text-softWhite">${esc(t.version)}</span></div>
          <div class="mt-well p-3"><span class="mt-label block">Devices</span><span class="text-sm text-softWhite">${t.devices?.[0] ?? 0} of ${t.devices?.[1] ?? 1} activated</span></div>
          <button type="button" data-copy-text="${esc(t.licenceKey)}" class="mt-well p-3 text-left"><span class="mt-label block">Licence key ⧉</span><span class="font-mono text-xs text-softWhite">${esc(t.licenceKey)}</span></button>
        </div>
        <div class="flex flex-wrap gap-2">
          ${t.id.startsWith('grit-ai-office') ? officeButtons() : `
          <button type="button" data-download="${t.id}-mac" class="mt-btn mt-btn--primary mt-btn--sm">${icon('i-down', 'ico !w-3 !h-3')}Download for Mac</button>
          <button type="button" data-download="${t.id}-win" class="mt-btn mt-btn--sm">${icon('i-down', 'ico !w-3 !h-3')}Windows</button>`}
          <button type="button" data-devices class="mt-btn mt-btn--sm">Manage devices</button>
          <a href="/products/${t.id.startsWith('grit-ai-office') ? 'grit-ai-office' : t.id}/" class="mt-btn mt-btn--sm">Setup guide</a>
        </div>` : t.kind === 'subscription' ? `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="mt-well p-3"><span class="mt-label block">Renews</span><span class="text-sm text-softWhite">${fmtDate(t.renewsAt)} · ${money(t.price)}</span></div>
          <div class="mt-well p-3 sm:col-span-2 space-y-2"><div class="flex justify-between"><span class="mt-label">Usage this month</span><span class="font-mono text-[11px] text-industrialSage">${t.usage.used} / ${t.usage.limit} ${esc(t.usage.unit)}</span></div>${meter(Math.round(t.usage.used / t.usage.limit * 100))}</div>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" data-open-tool="${t.id}" class="mt-btn mt-btn--primary mt-btn--sm">Open ${esc(t.name)} ↗</button>
          <button type="button" data-goto="billing" class="mt-btn mt-btn--sm">Change plan</button>
          <button type="button" data-goto="billing" class="mt-btn mt-btn--sm">Cancel</button>
        </div>` : `
        <p class="text-sm text-softWhite/70">You'll get an email the day it launches, with early-access pricing.</p>
        <a href="/products/${t.id}/" class="mt-btn mt-btn--sm">About ${esc(t.name)}</a>`}
      </article>`).join('')}
    </div>`;
}

// ---- My Projects --------------------------------------------------------------
function renderProjects() {
  if (!state.projects.length) {
    return sectionHead('My Projects', 'Websites, apps and AI work we build for you, with live progress.') +
      emptyState('i-web', 'No projects yet', 'Start a project and follow every step here: brief, quote, build, review, launch.', 'Start a Project →', '/?start=web');
  }
  return sectionHead('My Projects', 'Follow every stage of your build.', '<a href="/?start=web" class="mt-btn mt-btn--sm self-start">New project</a>') + `
    <div class="space-y-4">
      ${state.projects.map(p => {
        const stage = Math.min(p.stage ?? 0, PROJECT_STAGES.length - 1);
        return `
        <div class="mt-plate p-5 space-y-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div><span class="font-mono text-[10px] uppercase tracking-wider text-industrialLime block">${esc(p.type || 'Project')}</span>
              <h3 class="font-display font-bold text-lg text-softWhite">${esc(p.title)}</h3></div>
            ${pill(PROJECT_STAGES[stage], true)}
          </div>
          ${meter(((stage + 1) / PROJECT_STAGES.length) * 100)}
          <div class="grid grid-cols-5 gap-1 font-mono text-[10px] uppercase tracking-wider">
            ${PROJECT_STAGES.map((s, i) => `<span class="${i <= stage ? 'text-softWhite' : 'text-industrialSage/60'}">${s}</span>`).join('')}
          </div>
          ${p.note ? `<p class="mt-well p-3 text-sm text-softWhite/80">${esc(p.note)}</p>` : ''}
          <div class="flex flex-wrap items-center justify-between gap-2"><p class="text-xs text-industrialSage">Updated ${fmtDate(p.updatedAt)}</p>
            <div class="flex gap-2"><button type="button" data-review class="mt-btn mt-btn--primary mt-btn--sm">Review design</button><button type="button" data-goto="support" class="mt-btn mt-btn--sm">Message us</button></div></div>
        </div>`;
      }).join('')}
    </div>`;
}

// ---- Billing ------------------------------------------------------------------
function renderBilling() {
  const subs = state.subscriptions || [];
  return sectionHead('Billing', 'Plans, payment method and every invoice. Payments are processed securely by our payment provider.') + `
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div class="mt-plate p-5 lg:col-span-2">${label('Active plans')}
        ${subs.length ? subs.map(x => `
          <div class="acc-line">${icon('i-auto', 'ico text-industrialLime')}<span class="flex-1"><b class="font-semibold text-softWhite">${esc(x.name)}</b> <span class="text-softWhite/60">· ${esc(x.plan)}</span><span class="block text-xs text-industrialSage">${money(x.price)} / ${x.period} · ${x.status && x.status !== 'Active' ? `${esc(x.status)} · until` : 'paid until'} ${fmtDate(toDate(x.renewsAt))}</span></span>
          <span class="flex gap-2">${planOf(x.id).price ? `<button type="button" data-renew="${esc(x.id)}" class="mt-btn mt-btn--sm">Renew</button>${x.status === 'Active' ? `<button type="button" data-plan-cancel="${esc(x.id)}" class="mt-btn mt-btn--sm">Cancel</button>` : ''}` : `<button type="button" data-plan="${esc(x.name)}" class="mt-btn mt-btn--sm">Change</button><button type="button" data-cancel="${esc(x.name)}" class="mt-btn mt-btn--sm">Cancel</button>`}</span></div>`).join('')
          : '<p class="text-sm text-softWhite/60">No active plans. Market products, including the UI Bundle, are one-time payments; the Founder\'s Pass is 30 days at a time.</p>'}
      </div>
      <div class="mt-plate p-5 space-y-3">${label('Payment method')}
        ${DEMO ? `<div class="mt-well p-4 flex items-center gap-3">${icon('i-card', 'ico text-industrialLime')}<span class="flex-1 text-sm text-softWhite">Visa •••• 4242<span class="block text-xs text-industrialSage">Expires 08 / 28</span></span></div>`
          : '<p class="text-sm text-softWhite/60">Saved at checkout. We never store your card details.</p>'}
        <button type="button" data-paymethod class="mt-btn mt-btn--sm w-full">Update payment method</button>
      </div>
    </div>

    <div class="mt-6">${label('Invoices')}
      ${state.invoices.length ? `
      <div class="mt-plate overflow-hidden">
        <table class="acc-table">
          <thead><tr><th>Invoice</th><th>Item</th><th class="hidden md:table-cell">Method</th><th class="hidden sm:table-cell">Date</th><th class="text-right">Amount</th><th></th></tr></thead>
          <tbody>${state.invoices.map(i => `
            <tr><td class="font-mono text-xs text-softWhite">${esc(i.id)}</td><td>${esc(i.title)}</td><td class="hidden md:table-cell text-xs">${esc(i.method)}</td>
                <td class="hidden sm:table-cell font-mono text-xs whitespace-nowrap">${fmtDate(i.paidAt)}</td>
                <td class="text-right font-mono text-sm text-softWhite whitespace-nowrap">${money(i.amount)}</td>
                <td class="text-right"><button type="button" data-invoice="${esc(i.id)}" class="mt-btn mt-btn--sm">PDF</button></td></tr>`).join('')}
          </tbody>
        </table>
      </div>` : '<p class="text-sm text-softWhite/60">No invoices yet.</p>'}
    </div>

    <div class="mt-plate p-5 mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div><span class="mt-label block">Billing details</span><p class="text-sm text-softWhite/80">${DEMO ? 'Alex Morgan · Morgan Studio Ltd · VAT/TRN optional' : 'Add a company name and tax number to your invoices.'}</p></div>
      <button type="button" data-billing-details class="mt-btn mt-btn--sm shrink-0">Edit details</button>
    </div>`;
}

// ---- Saved --------------------------------------------------------------------
function renderSaved() {
  if (!state.saved.length) {
    return sectionHead('Saved', 'Products you\'ve saved for later.') +
      emptyState('i-heart', 'Nothing saved yet', 'Tap the heart on any Market product to keep it here.', 'Browse the Market →', '/#market');
  }
  return sectionHead('Saved', 'Products you\'ve saved for later.') + `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
      ${state.saved.map(x => `
        <div class="mt-row">${key('i-heart')}<a href="${x.href || '/#market'}" class="flex-1 font-display font-bold text-sm text-softWhite hover:text-industrialLime">${esc(x.title)}</a>
          <span class="font-mono text-sm text-softWhite">${money(x.price)}</span>
          <a href="${x.href || '/#market'}" class="mt-btn mt-btn--primary mt-btn--sm">Get this</a>
          <button type="button" data-unsave="${esc(x.id)}" class="mt-btn mt-btn--sm" aria-label="Remove">${icon('i-close', 'ico !w-3 !h-3')}</button></div>`).join('')}
    </div>`;
}

// ---- Support ------------------------------------------------------------------
function renderSupport() {
  return sectionHead('Support', 'Questions about a purchase, a tool or a project. A real person replies within 24 hours.') + `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <form id="ticket-form" class="mt-plate p-5 space-y-4">
        ${label('New request')}
        <div><label for="t-topic" class="mt-label block mb-2">About</label>
          <select id="t-topic" class="mt-input"><option>A Market purchase</option><option>GRIT AI Office / NYRA / Grit Studio</option><option>Academy & courses</option><option>My project</option><option>Billing</option><option>Something else</option></select></div>
        <div><label for="t-msg" class="mt-label block mb-2">Message</label><textarea id="t-msg" rows="4" required class="mt-input" placeholder="What do you need help with?"></textarea></div>
        <button type="submit" class="mt-btn mt-btn--primary mt-btn--sm">Send request →</button>
      </form>
      <div class="space-y-5">
        <div class="mt-plate p-5">${label('Your requests')}
          ${state.tickets.length ? state.tickets.map(t => `<div class="acc-line">${icon('i-mail', 'ico text-industrialLime')}<span class="flex-1">${esc(t.subject)}<span class="block text-xs text-industrialSage">${esc(String(t.id).slice(0, 8))} · ${fmtDate(t.updatedAt || t.createdAt)}</span></span>${pill(t.status, t.status === 'Answered')}</div>${(t.replies || []).map(r => `<div class="mt-well ml-7 mb-2 px-3 py-2 text-sm text-softWhite/85"><span class="block font-mono text-[10px] uppercase tracking-wider text-industrialLime mb-1">GRIT · ${fmtDate(r.at)}</span>${esc(r.text)}</div>`).join('')}`).join('')
            : '<p class="text-sm text-softWhite/60">No requests yet.</p>'}
        </div>
        <div class="mt-plate p-5 space-y-2">${label('Self-help')}
          <a href="/faq/" class="acc-line">${icon('i-learn', 'ico text-industrialLime')}<span class="flex-1">Guides & FAQ</span><span class="mt-tile__arrow">→</span></a>
          <a href="/licence/" class="acc-line">${icon('i-file', 'ico text-industrialLime')}<span class="flex-1">Licence terms</span><span class="mt-tile__arrow">→</span></a>
          <a href="mailto:hello@grittech.io" class="acc-line">${icon('i-mail', 'ico text-industrialLime')}<span class="flex-1">hello@grittech.io</span><span class="mt-tile__arrow">→</span></a>
        </div>
      </div>
    </div>`;
}
function bindSupport() {
  $('ticket-form').addEventListener('submit', e => {
    e.preventDefault();
    const subject = $('t-topic').value, message = $('t-msg').value;
    const save = DEMO ? Promise.resolve({ id: `T-${210 + state.tickets.length}` })
      : addDoc(collection(db, 'users', state.user.uid, 'tickets'), { subject, message, status: 'Open', createdAt: serverTimestamp() }).catch(() => ({ id: 'new' }));
    Promise.all([save, saveLead({ kind: 'support', email: state.user?.email, name: state.profile?.name, topic: 'Support: ' + subject, message })])
      .then(([ref]) => {
        state.tickets.unshift({ id: ref.id, subject, message, status: 'Open', createdAt: new Date() });
        toast('Request sent. We reply within 24 hours.');
        selectTab('support');
      })
      .catch(() => toast('Could not send. Email hello@grittech.io instead.'));
  });
}

// ---- Settings -----------------------------------------------------------------
function renderSettings() {
  const verified = state.user?.emailVerified;
  const prefs = state.profile?.prefs || { productUpdates: true, newReleases: true, academyNews: true, offers: false };
  const toggle = (k, t, sub) => `
    <div class="acc-line"><span class="flex-1">${t}<span class="block text-xs text-industrialSage">${sub}</span></span>
      <label class="mt-toggle"><input type="checkbox" data-pref="${k}" ${prefs[k] ? 'checked' : ''} aria-label="${t}"><span class="mt-toggle__track"></span><span class="mt-toggle__knob"></span></label></div>`;
  return sectionHead('Settings') + `
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <form id="profile-form" class="mt-plate p-5 space-y-4">
        ${label('Profile')}
        <div><label for="s-name" class="mt-label block mb-2">Name</label><input id="s-name" name="name" type="text" required maxlength="80" value="${esc(state.profile?.name)}" class="mt-input" /></div>
        <div>
          <label for="s-email" class="mt-label block mb-2">Email</label>
          <input id="s-email" type="email" value="${esc(state.user?.email)}" disabled class="mt-input opacity-70" />
          <p class="text-xs mt-2 ${verified ? 'text-industrialLime' : 'text-industrialSage'}">${verified ? 'Verified' : 'Not verified yet'}</p>
        </div>
        <button type="submit" class="mt-btn mt-btn--primary mt-btn--sm">Save changes</button>
      </form>

      <div class="mt-plate p-5">
        ${label('Email preferences')}
        ${toggle('productUpdates', 'Updates to things I own', 'New versions of my themes, kits and tools')}
        ${toggle('newReleases', 'New in the Market', 'New themes, UI elements and AI skills')}
        ${toggle('academyNews', 'Academy news', 'New lessons and programs')}
        ${toggle('offers', 'Offers', 'Occasional discounts and bundles')}
      </div>

      <div class="mt-plate p-5 space-y-1 lg:col-span-2">
        ${label('Security & account')}
        <div class="acc-line"><span class="flex-1">Password<span class="block text-xs text-industrialSage">We'll email you a reset link.</span></span><button type="button" id="s-reset" class="mt-btn mt-btn--sm">Send link</button></div>
        <div class="acc-line"><span class="flex-1">Sign in with Google<span class="block text-xs text-industrialSage">${DEMO ? 'Connected' : 'Use Google on the sign-in page to connect it.'}</span></span></div>
        <div class="acc-line"><span class="flex-1">Sign out<span class="block text-xs text-industrialSage">On this device.</span></span><button type="button" id="s-signout" class="mt-btn mt-btn--sm">Sign out</button></div>
        <div class="acc-line"><span class="flex-1">Export my data<span class="block text-xs text-industrialSage">A copy of your profile, purchases and invoices.</span></span><button type="button" data-export class="mt-btn mt-btn--sm">Request</button></div>
        <div class="acc-line"><span class="flex-1">Delete account<span class="block text-xs text-industrialSage">Member since ${fmtDate(state.profile?.createdAt)}. Email hello@grittech.io and we'll remove everything.</span></span></div>
      </div>
    </div>`;
}

function bindSettings() {
  $('profile-form').addEventListener('submit', async e => {
    e.preventDefault();
    const name = $('s-name').value.trim();
    if (!name) return;
    try {
      if (!DEMO) {
        await updateProfile(auth.currentUser, { displayName: name });
        await updateDoc(doc(db, 'users', state.user.uid), { name });
      }
      state.profile.name = name;
      $('dash-name').textContent = firstName();
      $('dash-avatar').textContent = initials();
      toast('Saved.');
    } catch { toast('Could not save. Please try again.'); }
  });
  document.querySelectorAll('[data-pref]').forEach(c => c.addEventListener('change', async () => {
    const prefs = { ...(state.profile.prefs || {}), [c.dataset.pref]: c.checked };
    state.profile.prefs = prefs;
    try { if (!DEMO) await updateDoc(doc(db, 'users', state.user.uid), { prefs }); toast('Preferences saved.'); }
    catch { toast('Could not save. Please try again.'); }
  }));
  $('s-reset').addEventListener('click', async () => {
    try { if (!DEMO) await sendPasswordResetEmail(auth, state.user.email); toast('Reset link sent to your email.'); }
    catch { toast('Could not send the link. Please try again.'); }
  });
  $('s-signout').addEventListener('click', doSignOut);
}

async function doSignOut() {
  if (DEMO) { location.href = '/account/'; return; }
  await signOut(auth);
}

// Real downloads: the payments server checks the member owns the product and returns 15-minute links.
async function download(productId, btn) {
  if (btn) btn.disabled = true;
  try {
    const { files } = await payApi('/download', { method: 'POST', body: { productId } });
    if (files.length > 1 && PRODUCTS.find(x => x.id === productId)?.cat === 'studio') { pickFile(productId, files); return; }
    files.forEach((f, i) => setTimeout(() => { const a = Object.assign(document.createElement('a'), { href: f.url, download: f.name, rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); }, i * 600));
    toast(files.length > 1 ? `Downloading ${files.length} files…` : `Downloading ${files[0].name}…`);
  } catch (e) { toast(e.message); }
  finally { if (btn) btn.disabled = false; }
}
// Grit Studio downloads: installers for each computer plus the source code, so the member picks which one.
function pickFile(productId, files) {
  const p = PRODUCTS.find(x => x.id === productId);
  const box = document.createElement('div');
  box.className = 'mt-modal';
  box.innerHTML = `<div class="mt-plate p-6 w-full max-w-md space-y-4" role="dialog" aria-modal="true" aria-label="Download ${esc(p?.title || '')}">
    <div class="flex items-center justify-between gap-3"><h3 class="font-display font-bold text-lg text-softWhite">Download ${esc(p?.title || '')}</h3>
      <button type="button" data-pick-close class="text-industrialSage hover:text-softWhite" aria-label="Close">${icon('i-close', 'ico')}</button></div>
    <p class="text-xs text-industrialSage">Links work for 15 minutes. Come back here any time for fresh ones.</p>
    <div class="space-y-2">${files.map(f => `<a href="${esc(f.url)}" download="${esc(f.name)}" rel="noopener" class="acc-line">${icon('i-down', 'ico text-industrialLime')}<span class="flex-1 min-w-0 truncate">${esc(f.name)}</span><span class="font-mono text-[11px] text-industrialSage">${esc(f.size || '')}</span></a>`).join('')}</div>
  </div>`;
  const close = () => box.remove();
  box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-pick-close]')) close(); });
  document.addEventListener('keydown', function esc_(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc_); } });
  document.body.append(box);
}
// Printable receipt for an invoice (opens in a new tab; use the browser's Print / Save as PDF).
function receipt(id) {
  const i = state.invoices.find(x => x.id === id);
  if (!i) { toast(`Invoice ${id}`); return; }
  const w = window.open('', '_blank');
  if (!w) { toast('Allow pop-ups to open the receipt.'); return; }
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Receipt ${esc(id)}</title><body style="font:15px/1.5 system-ui,sans-serif;max-width:640px;margin:48px auto;padding:0 24px;color:#111">
    <h1 style="font-size:22px;margin:0 0 4px">GRIT Technologies FZE LLC</h1><p style="margin:0 0 28px;color:#555">grittech.io · hello@grittech.io · Dubai, UAE</p>
    <h2 style="font-size:18px">Receipt ${esc(id)}</h2>
    <p>Billed to: ${esc(state.profile?.name || '')} &lt;${esc(state.user?.email || '')}&gt;<br>Date: ${fmtDate(i.paidAt)}<br>Paid with: ${esc(i.method || 'Card')}</p>
    <table style="width:100%;border-collapse:collapse;margin:20px 0"><tr><th style="text-align:left;border-bottom:1px solid #ccc;padding:8px 0">Item</th><th style="text-align:right;border-bottom:1px solid #ccc">Amount</th></tr>
    <tr><td style="padding:8px 0">${esc(i.title)}</td><td style="text-align:right">${money(i.amount)} USD</td></tr>
    <tr><td style="padding:8px 0;font-weight:600">Total</td><td style="text-align:right;font-weight:600">${money(i.amount)} USD</td></tr></table>
    <p style="color:#555">Status: ${esc(i.status || 'Paid')}. Thank you for your purchase.</p><script>print()<\/script>`);
  w.document.close();
}

// Delegated clicks inside the dashboard (some actions are previews until their feature launches)
const SIM = 'Preview only: this switches on when payments and downloads go live.';
document.addEventListener('click', async e => {
  const pb = e.target.closest('[data-renew],[data-plan-cancel],[data-plan-resume]');
  if (pb) {
    if (DEMO) { toast(SIM); return; }
    if (pb.dataset.renew) {
      const pl = planOf(pb.dataset.renew);
      try { const c = JSON.parse(localStorage.getItem('grit-cart')) || []; if (!c.some(x => x.id === pl.id)) c.push({ id: pl.id, title: pl.title, price: pl.price, categoryLabel: `${pl.area === 'market' || pl.cat ? 'Market access' : 'Plan'} · 30 days` }); localStorage.setItem('grit-cart', JSON.stringify(c)); } catch { /* */ }
      startCheckout(toast, pb);
      return;
    }
    const plan = pb.dataset.planCancel || pb.dataset.planResume;
    if (pb.dataset.planCancel && !confirmStep(pb)) return;
    pb.disabled = true;
    try {
      await payApi('/plan/cancel', { method: 'POST', body: { plan, resume: !!pb.dataset.planResume } });
      const m = membership(plan); if (m) m.status = pb.dataset.planResume ? 'active' : 'cancelled';
      const sx = (state.subscriptions || []).find(x => x.id === plan); if (sx) sx.status = pb.dataset.planResume ? 'Active' : 'Cancelled';
      toast(pb.dataset.planResume ? 'Reminders are back on.' : 'Cancelled. You keep access until the paid date.');
      renderDashboard(); selectTab(currentTab);
    } catch (err) { toast(err.message); pb.disabled = false; }
    return;
  }
  const t = e.target.closest('[data-tab],[data-goto],[data-download],[data-free],[data-copy-text],[data-invoice],[data-lesson],[data-lesson-files],[data-cert],[data-devices],[data-open-tool],[data-plan],[data-cancel],[data-paymethod],[data-billing-details],[data-unsave],[data-review],[data-export],[data-write-review]');
  if (!t) return;
  const ds = t.dataset;
  if ('writeReview' in ds) openReview(ds.writeReview);
  else if (ds.tab && t.closest('#dash-nav')) selectTab(ds.tab);
  else if (ds.goto) selectTab(ds.goto);
  else if ('copyText' in ds) { try { await navigator.clipboard.writeText(ds.copyText); toast('Key copied.'); } catch { toast(ds.copyText); } }
  else if ('unsave' in ds) { state.saved = state.saved.filter(x => x.id !== ds.unsave); if (!DEMO) deleteDoc(doc(db, 'users', state.user.uid, 'saved', ds.unsave)).catch(() => {}); renderDashboard(); selectTab('saved'); toast('Removed from Saved.'); }
  else if ('download' in ds) DEMO ? toast(`Downloading ${ds.file || 'your file'}… (${SIM})`) : download(ds.download, t);
  else if ('free' in ds) DEMO ? toast(`Downloading… (${SIM})`) : ds.free === 'starter-prompts' ? download(ds.free, t) : toast('This download is being finished. We\'ll email you when it\'s ready.');
  else if ('invoice' in ds) receipt(ds.invoice);
  else if ('lesson' in ds) toast('Opening your next lesson… Lessons play here once courses launch.');
  else if ('lessonFiles' in ds) toast('Project files for this module. ' + SIM);
  else if ('cert' in ds) toast('Certificate PDF. ' + SIM);
  else if ('devices' in ds) toast(DEMO ? 'Device list: MacBook Pro (this device). You can deactivate a device to move your licence.' : 'Your key works on one computer. To move it: GRIT AI Office › Settings › Product key › Release this computer, then activate on the new one. Old computer lost? Email hello@grittech.io.');
  else if ('openTool' in ds) toast('Opens the NYRA dashboard in a new tab. ' + SIM);
  else if ('plan' in ds || 'cancel' in ds || 'paymethod' in ds) toast(DEMO ? 'Opens the secure billing portal. ' + SIM : 'Your card is entered on Ziina\'s secure page each time you pay. We never store it.');
  else if ('billingDetails' in ds) toast('Edit company name, address and tax number for invoices. ' + SIM);
  else if ('review' in ds) toast('Opens the design preview with comments. ' + SIM);
  else if ('export' in ds) toast('We\'ll email you a copy of your data within 48 hours.');
});

// ---------------------------------------------------------------
// Boot
// ---------------------------------------------------------------
async function init() {
  document.querySelectorAll('#auth-tabs button').forEach(b => b.addEventListener('click', () => setAuthMode(b.dataset.mode)));
  $('auth-form').addEventListener('submit', handleAuthSubmit);
  $('google-btn').addEventListener('click', handleGoogle);
  $('forgot-link').addEventListener('click', handleForgot);
  $('link-btn').addEventListener('click', handleEmailLink);
  $('nav-signout').addEventListener('click', doSignOut);
  $('verify-resend').addEventListener('click', async () => {
    try { if (!DEMO) await sendVerify(auth.currentUser); toast('Verification email sent.'); }
    catch { toast('Please wait a minute before asking again.'); }
  });
  $('verify-send').addEventListener('click', async () => {
    try { await sendVerify(auth.currentUser); toast('Verification email sent. Check your inbox.'); }
    catch { toast('Please wait a minute before asking again.'); }
  });
  $('verify-done').addEventListener('click', () => checkVerified(true));
  $('verify-signout').addEventListener('click', doSignOut);
  setAuthMode(authMode);

  if (DEMO) {
    loadDemoData();
    // Sample learner: halfway through Understanding AI.
    await loadLearning(async () => ({ v: 1, profile: { xp: 145, streakDays: 3, badges: ['first-lesson'], review: {} },
      courses: { 'understanding-ai': { lastLessonId: 'c03', lessons: { c01: { status: 'completed' }, c02: { status: 'completed' }, c03: { status: 'in_progress', step: 1 } } } } }));
    show('view-dashboard'); renderDashboard(); if (params.get('review')) openReview(params.get('review')); return;
  }
  if (!isConfigured) { show('view-setup'); return; }

  completeEmailLink();
  onAuthStateChanged(auth, async user => {
    // Lets other pages know to load this member's prices (src/access-ui.js) without loading Firebase first.
    try { user ? localStorage.setItem('grit-member', '1') : localStorage.removeItem('grit-member'); } catch { /* */ }
    if (!user) { state = EMPTY(); show('view-auth'); if (params.has('timeout')) showAuthError('You were signed out after 15 minutes without activity. Please sign in again.'); return; }
    show('view-loading');
    // Email + password accounts must verify their email before anything else opens.
    if (!user.emailVerified) await user.reload().catch(() => {});
    if (!auth.currentUser?.emailVerified) { state = EMPTY(); showVerify(user); return; }
    clearInterval(verifyPoll);
    flushConsent();
    state.user = user;
    if (isAdmin() && !new URLSearchParams(location.search).has('member') && !DEMO) { location.replace('/admin/'); return; }
    // Signed in from GRIT Academy: go straight back to the lesson (same-site paths only).
    const back = params.get('next') || '';
    if ((back.startsWith('/learn/') || back.startsWith('/products/grit-ai-office/')) && !DEMO) { location.replace(back); return; }
    try {
      await loadMemberData(user);
    } catch {
      state.profile = { name: user.displayName || '', email: user.email, plan: 'free' };
      toast('Some account details could not load. Please refresh.');
    }
    show('view-dashboard');
    renderDashboard();
    if (params.get('review')) openReview(params.get('review'));
    // Signed in from the cart: carry on to checkout.
    if (checkoutPending() || params.get('next') === 'checkout') { toast('Taking you to secure checkout…'); startCheckout(toast); }
  });
}

init();
