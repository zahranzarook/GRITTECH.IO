// GRIT Insights — private admin dashboard (/admin).
// Opens only for a verified @grittech.io account (enforced again by firestore.rules).
// Reads: stats/{day} (visit counters from src/track.js), users (sign-ups), leads (email list).
// /admin/?demo shows the layout with sample data.
import { auth, db } from './firebase.js';
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut, sendEmailVerification } from 'firebase/auth';
import { collection, getDocs, getDoc, doc, query, where, documentId } from 'firebase/firestore/lite';
import { initOps } from './admin-ops.js';
import { markActive } from './idle.js';
import { TZ_COUNTRY } from './tz-country.js';
import { dayKey } from './track.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = n => Number(n || 0).toLocaleString('en-US');
const DEMO = new URLSearchParams(location.search).has('demo');
const LIME = 'var(--ad-a)', BLUE = 'var(--ad-b)'; // per-skin chart colours (src/main.css)
const regionName = (() => { try { const d = new Intl.DisplayNames(['en'], { type: 'region' }); return cc => d.of(cc) || cc; } catch { return cc => cc; } })();
const flag = cc => /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map(c => 127397 + c.charCodeAt(0))) : '🌐';

let state = { range: 30, stats: {}, users: [], leads: [], kind: 'all', q: '' };

// ---------------------------------------------------------------- views
function show(v) { ['signin', 'denied', 'loading', 'dash'].forEach(x => $('v-' + x).classList.toggle('hidden', x !== v)); $('bar-signed').classList.toggle('hidden', v !== 'dash' && v !== 'denied'); }
let tt; function toast(m) { $('toast-message').textContent = m; $('toast-box').classList.remove('hidden'); clearTimeout(tt); tt = setTimeout(() => $('toast-box').classList.add('hidden'), 3500); }
const isAdmin = u => u && u.emailVerified && /@grittech\.io$/i.test(u.email || '');

// ---------------------------------------------------------------- dates
const days = (n, end = new Date()) => { const out = []; for (let i = n - 1; i >= 0; i--) out.push(dayKey(new Date(end.getTime() - i * 864e5))); return out; };
const shortDate = k => new Date(k + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const toDay = ts => ts ? dayKey(ts.toDate ? ts.toDate() : new Date(ts)) : '';
const longDate = ts => ts ? (ts.toDate ? ts.toDate() : new Date(ts)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' }) : '—';

// ---------------------------------------------------------------- data
async function load() {
  show('loading');
  if (DEMO) { Object.assign(state, demoData()); render(); return; }
  try {
    const from = days(180)[0];
    const none = { docs: [] }; // team roles that can't see members / leads still get the visit numbers
    const [s, u, l] = await Promise.all([
      getDocs(query(collection(db, 'stats'), where(documentId(), '>=', from))),
      getDocs(collection(db, 'users')).catch(() => none),
      getDocs(collection(db, 'leads')).catch(() => none),
    ]);
    state.stats = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
    state.users = u.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    state.leads = l.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
    render();
  } catch (err) {
    console.error(err);
    show('dash');
    $('kpis').innerHTML = `<div class="col-span-full mt-well p-5 text-sm text-softWhite/80">Couldn't read the data (${esc(err.code || err.message)}). If this is the first time, publish the latest <b>firestore.rules</b> in the Firebase console, then refresh.</div>`;
  }
}

// ---------------------------------------------------------------- aggregate
function sum(keys) {
  const t = { views: 0, visitors: 0, pages: {}, zones: {}, sources: {}, devices: {} };
  for (const k of keys) {
    const d = state.stats[k]; if (!d) continue;
    t.views += d.views || 0; t.visitors += d.visitors || 0;
    for (const m of ['pages', 'zones', 'sources', 'devices']) for (const [x, n] of Object.entries(d[m] || {})) t[m][x] = (t[m][x] || 0) + n;
  }
  return t;
}
const toCountries = zones => { const c = {}; for (const [z, n] of Object.entries(zones)) { const cc = TZ_COUNTRY[z.replace(/~/g, '/')] || '??'; c[cc] = (c[cc] || 0) + n; } return c; };
const countryName = cc => cc === '??' ? 'Unknown' : regionName(cc);
const pageName = p => p === 'home' ? 'Homepage' : '/' + p.replace(/~/g, '/') + '/';
const countIn = (list, keys) => { const set = new Set(keys); return list.filter(x => set.has(toDay(x.createdAt))).length; };

// ---------------------------------------------------------------- render
function render() {
  show('dash');
  const cur = days(state.range), prev = days(state.range, new Date(Date.now() - state.range * 864e5));
  const a = sum(cur), b = sum(prev);
  $('period-label').textContent = `${shortDate(cur[0])} – ${shortDate(cur[cur.length - 1])} · Dubai time`;
  $('demo-note').classList.toggle('hidden', !DEMO);

  const kpi = (label, now, before) => {
    const d = before ? Math.round((now - before) / before * 100) : null;
    const delta = d === null ? (now ? 'New this period' : '—') : `${d >= 0 ? '↑' : '↓'} ${Math.abs(d)}% vs previous ${state.range} days`;
    return `<div class="mt-plate p-4 sm:p-5"><span class="mt-label block mb-2">${label}</span><b class="ad-kpi">${fmt(now)}</b><span class="ad-delta ${d === null ? '' : d >= 0 ? 'is-up' : 'is-down'}">${delta}</span></div>`;
  };
  $('kpis').innerHTML = kpi('Visitors', a.visitors, b.visitors) + kpi('Page views', a.views, b.views)
    + kpi('Sign-ups', countIn(state.users, cur), countIn(state.users, prev)) + kpi('Email leads', countIn(state.leads, cur), countIn(state.leads, prev));

  trend(cur);

  const countries = toCountries(a.zones);
  bars('countries', countries, cc => cc === '??' ? '🌐 Unknown' : `${flag(cc)} ${regionName(cc)}`, 'visitors');
  bars('pages', a.pages, p => p === 'home' ? 'Homepage' : '/' + p.replace(/~/g, '/') + '/', 'views');
  bars('sources', a.sources, s => s === 'direct' ? 'Direct / typed in' : s, 'visitors');
  bars('devices', a.devices, d => d[0].toUpperCase() + d.slice(1), 'visitors');

  $('signup-total').textContent = `${fmt(state.users.length)} total`;
  $('signups').innerHTML = state.users.length ? `<table class="ad-table"><thead><tr><th>Name</th><th>Email</th><th>Plan</th><th>Joined</th></tr></thead><tbody>${
    state.users.slice(0, 200).map(u => `<tr><td>${esc(u.name || '—')}</td><td>${esc(u.email)}</td><td>${esc(u.plan || 'free')}</td><td>${longDate(u.createdAt)}</td></tr>`).join('')}</tbody></table>`
    : empty('No sign-ups yet.');
  emails();
}

const empty = m => `<p class="mt-well px-4 py-6 text-center text-sm text-industrialSage">${m}</p>`;

function bars(id, obj, label, unit, limit = 8) {
  const rows = Object.entries(obj).sort((x, y) => y[1] - x[1]);
  const total = rows.reduce((s, r) => s + r[1], 0);
  if (!total) { $(id).innerHTML = empty('No data in this period yet.'); return; }
  const max = rows[0][1];
  const row = ([k, n]) => {
    const name = label(k), pct = Math.round(n / total * 100);
    return `<li tabindex="0" data-tip="${esc(name)}|${fmt(n)} ${unit} · ${pct}%"><span class="ad-bars__name">${esc(name)}</span><span class="ad-bars__track"><i style="width:${Math.max(2, n / max * 100)}%"></i></span><b>${fmt(n)}</b></li>`;
  };
  const top = rows.slice(0, limit), rest = rows.slice(limit);
  // Everything past the top N sits behind one dropdown row, so the card stays short.
  const more = rest.length
    ? `<details class="ad-bars-more"><summary class="ad-bars-more__sum">Show ${rest.length} more · ${fmt(rest.reduce((s, r) => s + r[1], 0))} ${unit}</summary><ul class="ad-bars">${rest.map(row).join('')}</ul></details>`
    : '';
  $(id).innerHTML = `<ul class="ad-bars">${top.map(row).join('')}</ul>${more}`;
}

// Line chart: visitors + page views, one axis, crosshair tooltip.
function trend(keys) {
  const el = $('trend');
  const W = Math.max(320, el.clientWidth), H = 240, P = { l: 40, r: 12, t: 12, b: 26 };
  const v = keys.map(k => state.stats[k]?.visitors || 0), pv = keys.map(k => state.stats[k]?.views || 0);
  const top = Math.max(4, ...pv, ...v); const step = Math.pow(10, Math.floor(Math.log10(top))) / 2; const ymax = Math.ceil(top / step) * step;
  const x = i => P.l + (keys.length === 1 ? 0 : i * (W - P.l - P.r) / (keys.length - 1));
  const y = n => P.t + (1 - n / ymax) * (H - P.t - P.b);
  const line = arr => arr.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(n).toFixed(1)}`).join('');
  const ticks = [0, .25, .5, .75, 1].map(f => Math.round(ymax * f));
  const every = Math.ceil(keys.length / Math.floor((W - 60) / 64));
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}">
    ${ticks.map(t => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(t)}" y2="${y(t)}" class="ad-grid"/><text x="${P.l - 8}" y="${y(t) + 4}" text-anchor="end" class="ad-axis">${fmt(t)}</text>`).join('')}
    ${keys.map((k, i) => i % every ? '' : `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="ad-axis">${shortDate(k)}</text>`).join('')}
    <path d="${line(pv)}" fill="none" class="ad-line-b" stroke-width="2" stroke-linejoin="round"/>
    <path d="${line(v)}" fill="none" class="ad-line-a" stroke-width="2" stroke-linejoin="round"/>
    <line id="xh" y1="${P.t}" y2="${H - P.b}" class="ad-xh" visibility="hidden"/>
    <circle id="dot-pv" r="4" class="ad-dot-b" stroke-width="2" visibility="hidden"/>
    <circle id="dot-v" r="4" class="ad-dot-a" stroke-width="2" visibility="hidden"/>
    <rect x="${P.l}" y="0" width="${W - P.l - P.r}" height="${H}" fill="transparent" id="hit"/>
  </svg>`;
  const hit = el.querySelector('#hit'), tip = $('ad-tip');
  const at = e => {
    const r = el.getBoundingClientRect();
    const i = Math.max(0, Math.min(keys.length - 1, Math.round((e.clientX - r.left - P.l) / ((W - P.l - P.r) / Math.max(1, keys.length - 1)))));
    for (const [id, val] of [['xh'], ['dot-pv', pv[i]], ['dot-v', v[i]]]) {
      const n = el.querySelector('#' + id); n.setAttribute('visibility', 'visible');
      if (id === 'xh') { n.setAttribute('x1', x(i)); n.setAttribute('x2', x(i)); } else { n.setAttribute('cx', x(i)); n.setAttribute('cy', y(val)); }
    }
    tip.innerHTML = `<span class="ad-tip__t">${shortDate(keys[i])}</span><span><i style="--c:${LIME}"></i><b>${fmt(v[i])}</b> visitors</span><span><i style="--c:${BLUE}"></i><b>${fmt(pv[i])}</b> page views</span>`;
    placeTip(e.clientX, r.top + y(Math.max(v[i], pv[i])));
  };
  hit.addEventListener('pointermove', at);
  hit.addEventListener('pointerleave', () => { tip.hidden = true; el.querySelectorAll('#xh,#dot-pv,#dot-v').forEach(n => n.setAttribute('visibility', 'hidden')); });

  $('trend-table').innerHTML = `<table class="ad-table"><thead><tr><th>Day</th><th>Visitors</th><th>Page views</th></tr></thead><tbody>${
    keys.slice().reverse().map((k, j) => `<tr><td>${shortDate(k)}</td><td>${fmt(v[keys.length - 1 - j])}</td><td>${fmt(pv[keys.length - 1 - j])}</td></tr>`).join('')}</tbody></table>`;
}
function placeTip(cx, cy) {
  const tip = $('ad-tip'); tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.min(innerWidth - w - 8, Math.max(8, cx - w / 2)) + 'px';
  tip.style.top = Math.max(8, cy - h - 14) + 'px';
}

// Email list = members + leads, one row per email.
function emailRows() {
  const map = new Map();
  const add = (email, name, kind, detail, ts) => {
    if (!email) return;
    const key = email.toLowerCase();
    const r = map.get(key) || { email, name: '', kinds: new Set(), details: new Set(), first: ts };
    if (name && !r.name) r.name = name;
    r.kinds.add(kind); if (detail) r.details.add(detail);
    if (ts && (!r.first || ts.seconds < r.first.seconds)) r.first = ts;
    map.set(key, r);
  };
  state.users.forEach(u => add(u.email, u.name, 'member', u.plan === 'pro' ? 'Pro' : '', u.createdAt));
  state.leads.forEach(l => add(l.email, l.name, l.kind === 'contact' ? 'enquiry' : l.kind, l.topic, l.createdAt));
  return [...map.values()].sort((a, b) => (b.first?.seconds || 0) - (a.first?.seconds || 0));
}
const KIND = { member: 'Member', newsletter: 'Newsletter', waitlist: 'Waitlist', enquiry: 'Enquiry' };
function filtered() {
  const q = state.q.toLowerCase();
  return emailRows().filter(r => (state.kind === 'all' || r.kinds.has(state.kind)) && (!q || r.email.toLowerCase().includes(q) || (r.name || '').toLowerCase().includes(q)));
}
function emails() {
  const rows = filtered();
  $('emails').innerHTML = rows.length ? `<table class="ad-table"><thead><tr><th>Email</th><th>Name</th><th>Source</th><th>Details</th><th>First seen</th></tr></thead><tbody>${
    rows.map(r => `<tr><td>${esc(r.email)}</td><td>${esc(r.name || '—')}</td><td>${[...r.kinds].map(k => `<span class="ui-kind">${KIND[k] || esc(k)}</span>`).join(' ')}</td><td>${esc([...r.details].join(', ') || '—')}</td><td>${longDate(r.first)}</td></tr>`).join('')}</tbody></table>
    <p class="mt-3 font-mono text-[11px] text-industrialSage">${fmt(rows.length)} email${rows.length === 1 ? '' : 's'}</p>`
    : empty(state.q || state.kind !== 'all' ? 'No matches.' : 'No emails yet. Form sign-ups appear here.');
}

// ---- Excel (.xlsx): every section of the dashboard for the selected range, one sheet each.
async function exportExcel(only) {
  const btn = only ? $('export-xlsx-list') : $('export-xlsx'); const label = btn.textContent;
  btn.disabled = true; btn.textContent = 'Preparing…';
  try {
    const { default: writeExcelFile } = await import('write-excel-file/browser');
    const H = t => ({ value: t, fontWeight: 'bold' });
    const toDate = ts => ts ? (ts.toDate ? ts.toDate() : new Date(ts)) : null;
    // Excel dates have no time zone: write Dubai wall-clock time (UTC+4, no daylight saving).
    const D = d => d ? { value: new Date(d.getTime() + 4 * 3600e3), type: Date, format: 'dd mmm yyyy' } : null;
    const emailSheet = () => ({ sheet: 'Email list', stickyRowsCount: 1, columns: [{ width: 34 }, { width: 22 }, { width: 22 }, { width: 34 }, { width: 14 }],
      data: [['Email', 'Name', 'Source', 'Details', 'First seen'].map(H),
        ...filtered().map(r => [r.email, r.name || null, [...r.kinds].map(k => KIND[k] || k).join(' + '), [...r.details].join('; ') || null, D(toDate(r.first))])] });
    let sheets;
    if (only) sheets = [emailSheet()];
    else {
      const cur = days(state.range), prev = days(state.range, new Date(Date.now() - state.range * 864e5));
      const a = sum(cur), b = sum(prev);
      const day = k => new Date(k + 'T00:00:00+04:00');
      const byDay = list => { const m = {}; list.forEach(x => { const k = toDay(x.createdAt); m[k] = (m[k] || 0) + 1; }); return m; };
      const su = byDay(state.users), le = byDay(state.leads);
      const share = (obj, name) => { const rows = Object.entries(obj).sort((x, y) => y[1] - x[1]); const t = rows.reduce((s, r) => s + r[1], 0) || 1;
        return rows.map(([k, n]) => [name(k), n, { value: n / t, format: '0.0%' }]); };
      const breakdown = (sheet, head, obj, name) => ({ sheet, stickyRowsCount: 1, columns: [{ width: 34 }, { width: 12 }, { width: 10 }], data: [[head, 'Count', 'Share'].map(H), ...share(obj, name)] });
      const change = (n, o) => o ? { value: (n - o) / o, format: '+0%;-0%;0%' } : null;
      sheets = [
        { sheet: 'Summary', columns: [{ width: 22 }, { width: 16 }, { width: 18 }, { width: 14 }], data: [
          [H('GRIT Insights'), `${shortDate(cur[0])} – ${shortDate(cur[cur.length - 1])}`, 'Dubai time', null],
          [null, null, null, null],
          ['Measure', 'This period', `Previous ${state.range} days`, 'Change'].map(H),
          ['Visitors', a.visitors, b.visitors, change(a.visitors, b.visitors)],
          ['Page views', a.views, b.views, change(a.views, b.views)],
          ['Sign-ups', countIn(state.users, cur), countIn(state.users, prev), change(countIn(state.users, cur), countIn(state.users, prev))],
          ['Email leads', countIn(state.leads, cur), countIn(state.leads, prev), change(countIn(state.leads, cur), countIn(state.leads, prev))],
          ['Members (all time)', state.users.length, null, null],
          ['Emails on list (all time)', emailRows().length, null, null],
        ] },
        { sheet: 'Daily', stickyRowsCount: 1, columns: [{ width: 14 }, { width: 11 }, { width: 12 }, { width: 10 }, { width: 12 }],
          data: [['Date', 'Visitors', 'Page views', 'Sign-ups', 'Email leads'].map(H),
            ...cur.map(k => [D(day(k)), state.stats[k]?.visitors || 0, state.stats[k]?.views || 0, su[k] || 0, le[k] || 0])] },
        breakdown('Countries', 'Country', toCountries(a.zones), countryName),
        breakdown('Pages', 'Page', a.pages, pageName),
        breakdown('Sources', 'Source', a.sources, x => x === 'direct' ? 'Direct / typed in' : x),
        breakdown('Devices', 'Device', a.devices, x => x[0].toUpperCase() + x.slice(1)),
        { sheet: 'Sign-ups', stickyRowsCount: 1, columns: [{ width: 22 }, { width: 34 }, { width: 8 }, { width: 14 }],
          data: [['Name', 'Email', 'Plan', 'Joined'].map(H), ...state.users.map(u => [u.name || null, u.email || null, u.plan || 'free', D(toDate(u.createdAt))])] },
        emailSheet(),
      ];
    }
    const name = only ? `GRIT email list ${dayKey()}.xlsx` : `GRIT insights ${state.range}d ${dayKey()}.xlsx`;
    await writeExcelFile(sheets, { fontFamily: 'Calibri', fontSize: 11 }).toFile(name);
    toast('Excel file downloaded.');
  } catch (err) { console.error(err); toast('Could not create the Excel file.'); }
  finally { btn.disabled = false; btn.textContent = label; }
}

function exportCsv() {
  const cell = s => `"${String(s ?? '').replace(/"/g, '""')}"`.replace(/^"([=+\-@])/, '"\'$1'); // no spreadsheet formulas
  const rows = filtered().map(r => [r.email, r.name, [...r.kinds].map(k => KIND[k] || k).join(' + '), [...r.details].join('; '), longDate(r.first)].map(cell).join(','));
  const blob = new Blob([['Email,Name,Source,Details,First seen', ...rows].join('\n')], { type: 'text/csv' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `grit-email-list-${dayKey()}.csv` });
  a.click(); URL.revokeObjectURL(a.href);
}

// ---------------------------------------------------------------- events
window.gritAdmin = { get range() { return state.range; }, toast };
function setRange(n) { state.range = n; dispatchEvent(new Event('grit-range')); document.querySelectorAll('[data-range]').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.range === n))); render(); }
document.querySelectorAll('[data-range]').forEach(b => b.addEventListener('click', () => setRange(+b.dataset.range)));
document.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => { state.kind = b.dataset.kind; document.querySelectorAll('[data-kind]').forEach(x => x.setAttribute('aria-selected', String(x === b))); emails(); }));
$('q').addEventListener('input', e => { state.q = e.target.value; emails(); });
$('export').addEventListener('click', exportCsv);
$('export-xlsx').addEventListener('click', () => exportExcel(false));
$('export-xlsx-list').addEventListener('click', () => exportExcel(true));
$('copy-emails').addEventListener('click', async () => { const list = filtered().map(r => r.email).join(', '); try { await navigator.clipboard.writeText(list); toast(`Copied ${filtered().length} emails.`); } catch { toast('Copy failed.'); } });
$('refresh').addEventListener('click', load);
$('toggle-table').addEventListener('click', e => { const open = $('trend-table').classList.toggle('hidden') === false; e.currentTarget.setAttribute('aria-expanded', open); e.currentTarget.textContent = open ? 'Chart only' : 'Table'; });
const nt = $('notrack'); try { nt.checked = localStorage.getItem('grit-notrack') === '1'; } catch { /* */ }
nt.addEventListener('change', () => { try { localStorage.setItem('grit-notrack', nt.checked ? '1' : '0'); } catch { /* */ } toast(nt.checked ? 'Your visits on this browser are no longer counted.' : 'Your visits on this browser count again.'); });
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (!$('v-dash').classList.contains('hidden')) trend(days(state.range)); }, 150); });
// bar tooltips (hover + keyboard)
document.addEventListener('pointerover', e => { const li = e.target.closest?.('[data-tip]'); if (li) tipFor(li); });
document.addEventListener('focusin', e => { const li = e.target.closest?.('[data-tip]'); if (li) tipFor(li); });
document.addEventListener('pointerout', e => { if (e.target.closest?.('[data-tip]')) $('ad-tip').hidden = true; });
document.addEventListener('focusout', e => { if (e.target.closest?.('[data-tip]')) $('ad-tip').hidden = true; });
function tipFor(li) {
  const [name, val] = li.dataset.tip.split('|'); const tip = $('ad-tip');
  tip.textContent = ''; const t = document.createElement('span'); t.className = 'ad-tip__t'; t.textContent = name; const b = document.createElement('b'); b.textContent = val;
  tip.append(t, b); const r = li.getBoundingClientRect(); placeTip(r.left + r.width / 2, r.top);
}

// ---------------------------------------------------------------- auth
const authMsg = e => ({ 'auth/invalid-credential': 'Wrong email or password.', 'auth/too-many-requests': 'Too many tries. Wait a minute and try again.', 'auth/popup-closed-by-user': 'Google sign-in was closed.' })[e.code] || 'Could not sign in. Please try again.';
$('signin-form').addEventListener('submit', async e => {
  e.preventDefault(); $('s-error').classList.add('hidden');
  markActive();
  try { await signInWithEmailAndPassword(auth, $('s-email').value.trim(), $('s-pass').value); }
  catch (err) { $('s-error').textContent = authMsg(err); $('s-error').classList.remove('hidden'); }
});
$('s-google').addEventListener('click', async () => { markActive(); try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (err) { $('s-error').textContent = authMsg(err); $('s-error').classList.remove('hidden'); } });
[$('signout'), $('signout2')].forEach(b => b.addEventListener('click', () => DEMO ? location.assign('/admin/') : signOut(auth)));
$('resend').addEventListener('click', async () => { try { await sendEmailVerification(auth.currentUser); toast('Verification email sent. Open it, then sign in again.'); } catch { toast('Could not send. Try again in a minute.'); } });

if (DEMO) { $('who').textContent = 'demo'; initOps({ user: null, role: 'owner', toast, demo: true }); load(); }
else onAuthStateChanged(auth, async user => {
  // Lets src/idle.js sign staff out after 15 idle minutes too.
  try { user ? localStorage.setItem('grit-member', '1') : localStorage.removeItem('grit-member'); } catch { /* */ }
  if (!user) { show('signin'); if (new URLSearchParams(location.search).has('timeout')) { $('s-error').textContent = 'Signed out after 15 minutes without activity.'; $('s-error').classList.remove('hidden'); } return; }
  if (!user.emailVerified) await user.reload().catch(() => {});
  $('who').textContent = user.email;
  // Team members added in Settings get a role; @grittech.io accounts are the owner.
  let role = isAdmin(user) ? 'owner' : '';
  if (!role && user.emailVerified) role = (await getDoc(doc(db, 'team', user.email.toLowerCase())).catch(() => null))?.data()?.role || '';
  if (!role) {
    const grit = /@grittech\.io$/i.test(user.email || '');
    $('denied-why').textContent = grit ? `${user.email} isn't verified yet. Open the verification email we sent, then sign in again.` : `Admin opens only for @grittech.io accounts and people added to the team${user.emailVerified ? '' : ' (with a verified email)'}. You're signed in as ${user.email}.`;
    $('resend').classList.toggle('hidden', !grit);
    show('denied'); return;
  }
  try { localStorage.setItem('grit-notrack', localStorage.getItem('grit-notrack') ?? '1'); nt.checked = localStorage.getItem('grit-notrack') === '1'; } catch { /* */ }
  initOps({ user, role, toast });
  load();
});

// ---------------------------------------------------------------- sample data (?demo)
function demoData() {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stats = {}; const ks = days(180);
  const zones = ['Asia~Dubai', 'Asia~Colombo', 'Asia~Kolkata', 'Asia~Riyadh', 'Europe~London', 'Asia~Qatar', 'America~New_York', 'Asia~Karachi', 'Asia~Muscat', 'Europe~Berlin', 'Asia~Singapore', 'Africa~Cairo'];
  const zw = [40, 18, 12, 9, 5, 4, 3, 3, 2, 2, 1, 1];
  const pages = { home: 50, 'store~ui-elements': 16, 'store~website-themes': 12, 'services~websites': 9, 'services~mobile-apps': 6, 'store~ai-workflows': 5, 'account': 4, 'faq': 2 };
  ks.forEach((k, i) => {
    const vis = Math.round((18 + i * .5) * (0.7 + rnd() * .6) * ([5, 6].includes(new Date(k).getDay()) ? .75 : 1));
    const d = { visitors: vis, views: Math.round(vis * (2.1 + rnd())), zones: {}, pages: {}, sources: {}, devices: {} };
    zones.forEach((z, j) => { const n = Math.round(vis * zw[j] / 100 * (0.6 + rnd() * .8)); if (n) d.zones[z] = n; });
    for (const [p, w] of Object.entries(pages)) { const n = Math.round(d.views * w / 104 * (0.7 + rnd() * .6)); if (n) d.pages[p] = n; }
    d.sources = { direct: Math.round(vis * .38), 'instagram.com': Math.round(vis * .24), 'google.com': Math.round(vis * .2), 'youtube.com': Math.round(vis * .1), 'linkedin.com': Math.round(vis * .05), 'facebook.com': Math.round(vis * .03) };
    d.devices = { mobile: Math.round(vis * .64), desktop: Math.round(vis * .31), tablet: Math.round(vis * .05) };
    stats[k] = d;
  });
  const names = ['Aisha Rahman', 'Omar Khalid', 'Nimal Perera', 'Sara Ahmed', 'Rohan Mehta', 'Fatima Noor', 'Kasun Silva', 'Layla Hassan', 'Imran Ali', 'Dilini Fernando', 'Yusuf Saleh', 'Priya Nair'];
  const ts = d => ({ seconds: Math.floor(d / 1000), toDate: () => new Date(d) });
  const users = names.map((n, i) => ({ name: n, email: n.toLowerCase().replace(' ', '.') + '@example.com', plan: i === 3 ? 'pro' : 'free', createdAt: ts(Date.now() - (i * 4.3 + 0.4) * 864e5) }));
  const topics = [['newsletter', 'Free web tools'], ['waitlist', 'NYRA'], ['waitlist', 'GRIT Studio'], ['enquiry', 'Start a project'], ['waitlist', 'Academy Pro'], ['contact', 'New project']];
  const leads = Array.from({ length: 26 }, (_, i) => { const [kind, topic] = topics[i % topics.length]; return { kind, topic, email: `lead${i + 1}@example.com`, name: kind === 'enquiry' || kind === 'contact' ? names[(i + 5) % names.length] : '', createdAt: ts(Date.now() - (i * 2.6 + 0.2) * 864e5) }; });
  leads.push({ kind: 'waitlist', topic: 'NYRA', email: users[0].email, createdAt: ts(Date.now() - 3 * 864e5) });
  return { stats, users, leads };
}
