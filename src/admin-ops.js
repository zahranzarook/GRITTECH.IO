// GRIT Admin: the sections next to Overview (src/admin.js).
// Orders · Enquiries · Customers · Support · Products · Product keys · Marketing · Site health · Settings.
// Reads Firestore with the signed-in staff account (firestore.rules decide what each role sees);
// anything that needs a secret (refunds, payment links, file uploads, emails) goes through the
// payments server (src/pay.js -> pay.grittech.io).
import { db } from './firebase.js';
import {
  collection, collectionGroup, getDocs, getDoc, doc, setDoc, updateDoc, deleteDoc, query, where, orderBy, limit, documentId, serverTimestamp, arrayUnion,
} from 'firebase/firestore/lite';
import { PRODUCTS, STORE, PLANS, LICENCES } from './data.js';
import { payApi, PAY_API } from './pay.js';
import { dayKey } from './track.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = n => Number(n || 0).toLocaleString('en-US');
const usd = c => '$' + (Number(c || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const toD = t => t?.toDate ? t.toDate() : t?.seconds ? new Date(t.seconds * 1000) : t ? new Date(t) : null;
const when = t => { const d = toD(t); return d ? d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Dubai' }) : '—'; };
const day = t => { const d = toD(t); return d ? dayKey(d) : ''; };
const days = (n, end = new Date()) => { const out = []; for (let i = n - 1; i >= 0; i--) out.push(dayKey(new Date(end.getTime() - i * 864e5))); return out; };
const catName = c => STORE.find(x => x.cat === c)?.name || (c === 'studio' ? 'Grit Studio' : c);
const prod = id => PRODUCTS.find(p => p.id === id);
const keyName = k => String(k).replace(/_/g, ' ');
const pageName = p => p === 'home' ? 'Homepage' : '/' + String(p).replace(/~/g, '/') + '/';
const st = (s, label) => `<span class="ad-st" data-s="${esc(String(s).toLowerCase())}">${esc(label || s)}</span>`;
const empty = m => `<p class="mt-well px-4 py-6 text-center text-sm text-industrialSage">${m}</p>`;
const plate = (title, sub, body, right = '') => `<div class="mt-plate p-4 sm:p-6"><div class="flex flex-wrap items-start justify-between gap-3 mb-4"><div><h2 class="font-display font-bold text-softWhite">${title}</h2>${sub ? `<p class="text-xs text-industrialSage">${sub}</p>` : ''}</div><div class="flex flex-wrap items-center gap-2">${right}</div></div>${body}</div>`;
const head = (title, sub, right = '') => `<div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3"><div><span class="mt-label text-industrialLime block mb-1">${sub}</span><h1 class="mt-h2 text-3xl sm:text-4xl text-softWhite">${title}</h1></div><div class="flex flex-wrap items-center gap-2">${right}</div></div>`;
const btn = (act, label, cls = '', extra = '') => `<button type="button" class="mt-btn mt-btn--sm ${cls}" data-act="${act}" ${extra}>${label}</button>`;
const seg = (name, cur, opts) => `<div class="mt-seg" role="tablist">${opts.map(([v, l]) => `<button type="button" role="tab" data-set="${name}" data-val="${v}" aria-selected="${cur === v}">${l}</button>`).join('')}</div>`;
const kpi = (label, now, before, f = fmt) => {
  const d = before ? Math.round((now - before) / before * 100) : null;
  return `<div class="mt-plate p-4 sm:p-5"><span class="mt-label block mb-2">${label}</span><b class="ad-kpi">${f(now)}</b><span class="ad-delta ${d === null ? '' : d >= 0 ? 'is-up' : 'is-down'}">${d === null ? (now ? 'New this period' : '—') : `${d >= 0 ? '↑' : '↓'} ${Math.abs(d)}% vs previous period`}</span></div>`;
};
const table = (cols, rows, emptyMsg = 'Nothing here yet.') => rows.length
  ? `<div class="ad-scroll overflow-x-auto" data-lenis-prevent><table class="ad-table"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
  : empty(emptyMsg);
const bars = (rows, unit) => {
  const total = rows.reduce((s, r) => s + r[1], 0);
  if (!total) return empty('No data in this period yet.');
  const max = Math.max(...rows.map(r => r[1]));
  return `<ul class="ad-bars">${rows.slice(0, 10).map(([k, n]) => `<li tabindex="0" data-tip="${esc(k)}|${fmt(n)} ${unit} · ${Math.round(n / total * 100)}%"><span class="ad-bars__name">${esc(k)}</span><span class="ad-bars__track"><i style="width:${Math.max(2, n / max * 100)}%"></i></span><b>${fmt(n)}</b></li>`).join('')}</ul>`;
};
const sumMap = (list, field) => { const m = {}; list.forEach(e => Object.entries(e?.[field] || {}).forEach(([k, n]) => { m[k] = (m[k] || 0) + n; })); return m; };
const sorted = m => Object.entries(m).sort((a, b) => b[1] - a[1]);
const mailto = (to, subject, body = '') => `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}${body ? '&body=' + encodeURIComponent(body) : ''}`;

// ---------------------------------------------------------------- state
const ACCESS = {
  owner: null, manager: null, // null = everything
  sales: ['overview', 'orders', 'enquiries', 'beta', 'customers', 'marketing'],
  support: ['overview', 'orders', 'customers', 'support', 'reviews', 'keys'],
  viewer: ['overview', 'marketing', 'health'],
};
const S = { role: 'viewer', user: null, demo: false, tab: 'overview', data: {}, ui: { orders: 'all', kind: 'all', oq: '', leads: 'open', lq: '', lpath: 'all', tickets: 'Open', reviews: 'pending', cq: '', customer: null, payFor: null, refund: null, links: null, kq: '', kst: 'all', made: null } };
const can = (...roles) => S.role === 'owner' || roles.includes(S.role);
const range = () => window.gritAdmin?.range || 30;
const toast = m => window.gritAdmin?.toast(m);

// ---------------------------------------------------------------- data
const LOAD = {
  orders: async () => (await getDocs(query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(3000)))).docs.map(d => ({ id: d.id, ...d.data() })),
  leads: async () => (await getDocs(collection(db, 'leads'))).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (toD(b.createdAt) || 0) - (toD(a.createdAt) || 0)),
  users: async () => (await getDocs(collection(db, 'users'))).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (toD(b.createdAt) || 0) - (toD(a.createdAt) || 0)),
  tickets: async () => (await getDocs(collectionGroup(db, 'tickets'))).docs.map(d => ({ id: d.id, uid: d.ref.parent.parent.id, ...d.data() })).sort((a, b) => (toD(b.updatedAt || b.createdAt) || 0) - (toD(a.updatedAt || a.createdAt) || 0)),
  events: async () => Object.fromEntries((await getDocs(query(collection(db, 'events'), where(documentId(), '>=', days(180)[0])))).docs.map(d => [d.id, d.data()])),
  memberships: async () => (await getDocs(collection(db, 'memberships'))).docs.map(d => ({ id: d.id, ...d.data() })),
  catalog: async () => Object.fromEntries((await getDocs(collection(db, 'catalog'))).docs.map(d => [d.id, d.data()])),
  config: async () => { const [a, p] = await Promise.all(['alerts', 'payments'].map(n => getDoc(doc(db, 'config', n)).then(s => s.data() || {}).catch(() => ({})))); return { alerts: { newOrder: true, daily: true, weekly: true, ...a }, payments: { live: false, ...p } }; },
  team: async () => (await getDocs(collection(db, 'team'))).docs.map(d => ({ id: d.id, ...d.data() })),
  reviews: async () => (await getDocs(collection(db, 'reviews'))).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (toD(b.updatedAt || b.createdAt) || 0) - (toD(a.updatedAt || a.createdAt) || 0)),
  licences: async () => (await getDocs(collection(db, 'licences'))).docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (toD(b.issuedAt) || 0) - (toD(a.issuedAt) || 0)),
};
const NEEDS = {
  orders: ['orders'], enquiries: ['leads'], beta: ['leads'], customers: ['users', 'orders', 'memberships'], support: ['tickets', 'users'], reviews: ['reviews', 'users'],
  products: ['catalog', 'events', 'orders', 'memberships'], keys: ['licences'], marketing: ['events'], health: ['events'], settings: ['config', 'team'],
};
async function need(names, fresh = false) {
  await Promise.all(names.map(async n => {
    if (!fresh && n in S.data) return;
    try { S.data[n] = S.demo ? DEMO[n]() : await LOAD[n](); }
    catch (e) { console.warn(n, e); S.data[n] = n === 'events' || n === 'catalog' ? {} : n === 'config' ? { alerts: {}, payments: {} } : []; S.data['_err_' + n] = e.code || e.message; }
  }));
}
const errNote = names => names.filter(n => S.data['_err_' + n]).map(n => `<p class="mt-well px-4 py-3 text-sm text-softWhite/80">Couldn't read ${n} (${esc(S.data['_err_' + n])}). Publish the latest <b>firestore.rules</b> if this is new.</p>`).join('');
const inRange = (list, field = 'createdAt', n = range(), offset = 0) => { const set = new Set(days(n, new Date(Date.now() - offset * n * 864e5))); return list.filter(x => set.has(day(x[field]))); };
const eventsIn = (offset = 0) => days(range(), new Date(Date.now() - offset * range() * 864e5)).map(k => S.data.events?.[k]).filter(Boolean);

// ---------------------------------------------------------------- tabs
async function openTab(tab, fresh = false) {
  if (ACCESS[S.role] && !ACCESS[S.role].includes(tab)) return;
  S.tab = tab;
  document.querySelectorAll('#ad-tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  document.querySelectorAll('[data-panel]').forEach(p => p.classList.toggle('hidden', p.dataset.panel !== tab));
  try { history.replaceState(null, '', location.pathname + location.search + (tab === 'overview' ? '' : '#' + tab)); } catch { /* */ }
  if (tab === 'overview') return;
  const panel = document.querySelector(`[data-panel="${tab}"]`);
  if (!(NEEDS[tab] || []).every(n => n in S.data) || fresh) panel.innerHTML = '<p class="py-20 text-center font-mono text-xs uppercase tracking-wider text-industrialSage">Loading…</p>';
  await need(NEEDS[tab] || [], fresh);
  render();
}
function render() {
  const panel = document.querySelector(`[data-panel="${S.tab}"]`);
  if (!panel || S.tab === 'overview') return;
  const keep = document.activeElement?.id; const pos = document.activeElement?.selectionStart;
  panel.innerHTML = errNote(NEEDS[S.tab] || []) + VIEW[S.tab]();
  if (keep && $(keep)) { $(keep).focus(); try { $(keep).setSelectionRange(pos, pos); } catch { /* */ } }
  badges();
}
function badges() {
  const set = (k, n) => { const e = document.querySelector(`[data-badge="${k}"]`); if (e) e.textContent = n ? String(n) : ''; };
  if (S.data.leads) set('enquiries', S.data.leads.filter(l => isEnquiry(l) && (l.status || 'new') === 'new').length);
  if (S.data.tickets) set('support', S.data.tickets.filter(t => t.status === 'Open').length);
  if (S.data.reviews) set('reviews', S.data.reviews.filter(r => r.status === 'pending').length);
}

// ---------------------------------------------------------------- Orders
// Someone pressed Pay and left Ziina's page: the order was made, no money came. A client's payment link (service) is really waiting, so it stays Pending.
const unfinished = o => o.status === 'pending' && o.kind !== 'service' && o.kind !== 'grant';
const realOrders = () => (S.data.orders || []).filter(o => !o.test);
function ordersView() {
  const all = S.data.orders || [];
  const paid = (list) => list.filter(o => o.status === 'paid' || o.status === 'refunded');
  const cur = paid(inRange(realOrders(), 'paidAt')), prev = paid(inRange(realOrders(), 'paidAt', range(), 1));
  const rev = l => l.reduce((s, o) => s + (o.amount || 0) - (o.refunded || 0), 0);
  const refunds = l => l.reduce((s, o) => s + (o.refunded || 0), 0);
  const cnt = l => l.filter(o => o.amount > 0).length;
  const tests = all.filter(o => o.test).length;
  const q = S.ui.oq.toLowerCase();
  const left = all.filter(unfinished).length;
  const list = all.filter(o => (S.ui.orders === 'unfinished' ? unfinished(o) : S.ui.orders === 'all' ? q || !unfinished(o) : o.status === S.ui.orders && !unfinished(o)) && (S.ui.kind === 'all' || (o.kind || 'store') === S.ui.kind)
    && (!q || [o.id, o.email, o.name, ...(o.items || []).map(i => i.title)].join(' ').toLowerCase().includes(q)));
  const rows = list.slice(0, 500).map(o => {
    const refundable = can('manager') && o.status === 'paid' && o.intentId && o.amount > 0;
    const confirm = S.ui.refund === o.id;
    return `<tr><td>${when(o.createdAt)}</td><td class="font-mono">${esc(o.id)}</td><td>${esc(o.name || '')}<span class="block text-industrialSage">${esc(o.email || '—')}</span></td>
      <td class="wrap">${esc((o.items || []).map(i => i.title).join(', '))}</td><td class="font-mono text-softWhite">${usd(o.amount)}${o.refunded ? `<span class="block text-industrialSage">−${usd(o.refunded)}</span>` : ''}</td>
      <td>${unfinished(o) ? st('canceled', 'Not finished') : st(o.status)} ${o.test ? '<span class="ad-st">Test</span>' : ''} ${o.kind === 'service' ? '<span class="ad-st">Service</span>' : o.kind === 'grant' ? '<span class="ad-st">Given</span>' : ''}</td>
      <td class="text-right">${o.payUrl && o.status === 'pending' ? btn('copy', 'Copy pay link', '', `data-text="${esc(o.payUrl)}"`) : ''}${refundable ? btn('refund', confirm ? `Confirm refund ${usd(o.amount - (o.refunded || 0))}` : 'Refund', confirm ? 'mt-btn--primary' : '', `data-id="${esc(o.id)}"`) : ''}</td></tr>`;
  });
  return head('Orders', `Last ${range()} days · USD · Dubai time`, btn('reload', 'Refresh') + btn('xlsx-orders', 'Export to Excel', 'mt-btn--primary'))
    + `<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">${kpi('Revenue (net)', rev(cur), rev(prev), usd)}${kpi('Paid orders', cnt(cur), cnt(prev))}${kpi('Average order', cnt(cur) ? rev(cur) / cnt(cur) : 0, cnt(prev) ? rev(prev) / cnt(prev) : 0, usd)}${kpi('Refunds', refunds(cur), refunds(prev), usd)}</div>`
    + (tests ? `<p class="text-xs text-industrialSage">${fmt(tests)} test payment${tests === 1 ? '' : 's'} not counted in the numbers above. Switch to live payments in Settings when you're ready.</p>` : '')
    + plate('All orders', 'Newest first. Refunds go back to the buyer\'s card through Ziina.', `<div class="flex flex-wrap items-center gap-2 mb-3">
        <input id="ops-oq" data-input="oq" type="search" value="${esc(S.ui.oq)}" placeholder="Search order, email or product" class="mt-input !py-2 !text-sm max-w-[260px]" />
        ${seg('orders', S.ui.orders, [['all', 'All'], ['paid', 'Paid'], ['pending', 'Pending'], ['refunded', 'Refunded'], ['failed', 'Failed'], ['canceled', 'Cancelled'], ['unfinished', 'Not finished']])}
        ${seg('kind', S.ui.kind, [['all', 'All'], ['store', 'Store'], ['service', 'Services']])}</div>`
      + (S.ui.orders === 'unfinished' ? '<p class="text-xs text-industrialSage mb-3">These people pressed Pay and left the payment page without paying. If a payment still arrives, the order moves to Paid by itself.</p>'
        : S.ui.orders === 'all' && left && !q ? `<p class="text-xs text-industrialSage mb-3">${fmt(left)} more pressed Pay but did not finish. See Not finished.</p>` : '')
      + table(['Date', 'Order', 'Customer', 'Items', 'Amount', 'Status', ''], rows, all.length ? 'No orders match.' : 'No orders yet. They appear here the moment someone checks out.'));
}

// ---------------------------------------------------------------- Enquiries
// One ticket per enquiry. The guided flow (src/enquiry-flow.js) saves structured fields (path, need, budget, timeline,
// reply_via, reply_time, phone, source, details); older leads only have topic / need / timeline / message.
// firestore.rules let staff change only status, notes and updatedAt, and status must be one of
// new · replied · call · quoted · paid · won · lost · archived. 'paid' is set by the payments server after a deposit.
const isEnquiry = l => ['enquiry', 'contact'].includes(l.kind) || !!(l.message && String(l.message).trim());
const PIPELINE = [['new', 'New'], ['replied', 'Replied'], ['call', 'Call booked'], ['quoted', 'Proposal sent'], ['won', 'Won'], ['lost', 'Lost'], ['archived', 'Archive']];
const STATUS_LABEL = { new: 'New', replied: 'Replied', call: 'Call booked', quoted: 'Proposal sent', paid: 'Paid', won: 'Won', lost: 'Lost', archived: 'Archived' };
const OPEN = ['new', 'replied', 'call', 'quoted'];
const leadStatus = l => l.status || 'new';
// Website revamp / new website / app / other, from the flow's `path` + `need`, or the old topic / need text.
function leadPath(l) {
  const need = String(l.need || ''), path = String(l.path || ''), text = `${need} ${path} ${l.topic || ''}`.toLowerCase();
  if (path) return /^website/i.test(need) ? (/revamp/i.test(path) ? 'revamp' : 'website') : /app|platform/i.test(need) ? 'app' : 'other';
  if (/revamp|redesign/.test(text)) return 'revamp';
  if (/^website/i.test(need) || (!need && /web ?site/.test(text))) return 'website';
  if (/\bapp\b|platform/.test(text)) return 'app';
  return 'other';
}
const PATHS = [['all', 'All'], ['revamp', 'Website revamp'], ['website', 'New website'], ['app', 'App'], ['other', 'Other']];
// Same email within 10 minutes of the newest submit = one ticket ("×N duplicate submits"). Display only.
function leadGroups(list) {
  const groups = [], byEmail = new Map();
  for (const l of list) { // newest first
    const key = String(l.email || l.id).toLowerCase(), g = byEmail.get(key), t = toD(l.createdAt)?.getTime() || 0;
    if (g && g.at - t <= 10 * 60e3) { g.dupes.push(l); continue; }
    const ng = { lead: l, dupes: [], at: t }; groups.push(ng); byEmail.set(key, ng);
  }
  return groups;
}
const telHref = p => 'tel:' + String(p).replace(/[^\d+]/g, '');
function enquiriesView() {
  const all = (S.data.leads || []).filter(isEnquiry);
  const groups = leadGroups(all);
  const f = S.ui.leads, q = S.ui.lq.trim().toLowerCase();
  const list = groups.filter(({ lead: l }) => {
    const s = leadStatus(l);
    const okS = f === 'all' || (f === 'open' ? OPEN.includes(s) : f === 'won' ? ['won', 'paid'].includes(s) : s === f);
    return okS && (S.ui.lpath === 'all' || leadPath(l) === S.ui.lpath)
      && (!q || [l.name, l.email, l.need, l.path, l.topic].join(' ').toLowerCase().includes(q));
  });
  const edit = can('manager', 'sales');
  const cards = list.slice(0, 200).map(({ lead: l, dupes }) => {
    const s = leadStatus(l), pay = S.ui.payFor === l.id;
    const subject = `Re: ${l.topic || l.need || 'your enquiry'} — GRIT Technologies`;
    const reply = [l.reply_via, l.reply_time].filter(Boolean).join(' · ');
    const field = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : '';
    const facts = [
      field('Path', esc(l.path || '')), field('Need', esc(l.need || (l.path ? '' : l.topic || ''))), field('Budget / package', esc(l.budget || '')),
      field('Timeline', esc(l.timeline || '')), field('Reply by', esc(reply)), field('Phone', l.phone ? `<a class="ad-link" href="${esc(telHref(l.phone))}">${esc(l.phone)}</a>` : ''),
      field('Source', esc(l.source || '')), field('Page', esc(l.page || '')),
    ].join('');
    const pipe = `<div class="mt-seg ad-pipe" role="group" aria-label="Status">${PIPELINE.map(([v, t, k]) => {
      const on = v === s || (v === 'won' && s === 'paid');
      return `<button type="button" data-act="lead-status" data-id="${esc(l.id)}" data-val="${v}" aria-selected="${on}" ${edit ? '' : 'disabled'}>${t}</button>`;
    }).join('')}</div>`;
    return `<article class="ad-card ad-ticket" data-lead="${esc(l.id)}">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div class="min-w-0"><b class="text-softWhite">${esc(l.name || l.email)}</b> ${st(s, STATUS_LABEL[s])}${l.kind === 'contact' ? ' <span class="ui-kind">Contact form</span>' : ''}
          <span class="flex flex-wrap items-center gap-2 text-xs text-industrialSage mt-1"><a class="ad-link" href="${mailto(l.email, subject)}">${esc(l.email)}</a>${btn('copy', 'Copy', 'ad-mini', `data-text="${esc(l.email)}" data-what="Email"`)}<span>Received ${when(l.createdAt)} · Dubai</span></span>
          ${l.topic && l.path ? `<span class="block text-xs text-softWhite/70 mt-1">${esc(l.topic)}</span>` : ''}</div>
        ${pipe}
      </div>
      ${facts ? `<dl class="ad-facts">${facts}</dl>` : ''}
      ${l.message ? `<div class="mt-well px-3 py-2"><span class="mt-label block mb-1">Message</span><p class="text-sm text-softWhite/85 whitespace-pre-wrap">${esc(l.message)}</p></div>` : ''}
      ${dupes.length ? `<details class="text-xs text-industrialSage"><summary class="cursor-pointer">×${dupes.length + 1} duplicate submits within 10 minutes (showing the newest)</summary><ul class="mt-2 space-y-1">${dupes.map(d => `<li>${when(d.createdAt)} · ${esc(d.topic || d.need || '')} ${st(leadStatus(d), STATUS_LABEL[leadStatus(d)])}</li>`).join('')}</ul></details>` : ''}
      <textarea class="mt-input !text-sm" rows="2" placeholder="Private notes (only staff see these)" data-notes="${esc(l.id)}">${esc(l.notes || '')}</textarea>
      <div class="flex flex-wrap gap-2">
        <a class="mt-btn mt-btn--sm mt-btn--primary" href="${mailto(l.email, subject, `Hi ${(l.name || '').split(' ')[0] || 'there'},\n\nThanks for getting in touch with GRIT.\n\n`)}" data-act="replied" data-id="${esc(l.id)}">Reply by email</a>
        ${l.phone ? `<a class="mt-btn mt-btn--sm" href="${esc(telHref(l.phone))}">Call</a>` : ''}
        ${btn('save-notes', 'Save notes', '', `data-id="${esc(l.id)}"`)}
        ${edit ? btn('pay-form', pay ? 'Close' : 'Request payment', '', `data-id="${esc(l.id)}"`) : ''}
      </div>
      ${pay ? `<form class="mt-well p-3 grid sm:grid-cols-[1fr_120px_auto] gap-2 items-end" data-payform="${esc(l.id)}">
        <label class="text-xs text-industrialSage">What is it for<input class="mt-input !text-sm mt-1" name="title" required maxlength="120" value="${esc(l.topic || l.need || 'Website project')} — deposit" /></label>
        <label class="text-xs text-industrialSage">Amount (USD)<input class="mt-input !text-sm mt-1" name="amount" type="number" min="2" step="0.01" required placeholder="500" /></label>
        <button class="mt-btn mt-btn--sm mt-btn--primary" type="submit">Create Ziina link</button>
        <div class="sm:col-span-3 text-sm" data-payresult></div></form>` : ''}
    </article>`;
  });
  const openCount = groups.filter(g => OPEN.includes(leadStatus(g.lead))).length;
  return head('Enquiries', 'Every enquiry is a ticket · newest first · Dubai time', btn('reload', 'Refresh') + btn('xlsx-leads', 'Export to Excel', 'mt-btn--primary'))
    + plate(`${fmt(openCount)} open`, 'Move each ticket along the pipeline, keep private notes, reply, and send a secure payment link for a deposit or invoice.',
      `<div class="flex flex-wrap items-center gap-2 mb-3">
        <input id="ops-lq" data-input="lq" type="search" value="${esc(S.ui.lq)}" placeholder="Search name, email or need" class="mt-input !py-2 !text-sm max-w-[260px]" />
        ${seg('leads', S.ui.leads, [['open', 'Open'], ['new', 'New'], ['replied', 'Replied'], ['call', 'Call booked'], ['quoted', 'Proposal sent'], ['won', 'Won'], ['lost', 'Lost'], ['archived', 'Archived'], ['all', 'All']])}
        ${seg('lpath', S.ui.lpath, PATHS)}</div>
       <p class="font-mono text-[11px] text-industrialSage mb-3">${fmt(list.length)} ticket${list.length === 1 ? '' : 's'} in this view</p>
       <div class="grid gap-3">${cards.join('') || empty(all.length ? 'Nothing in this view.' : 'No enquiries yet. The guided enquiry flow lands here.')}</div>`);
}

// ---------------------------------------------------------------- Beta testers
// Sign-ups from /dead-ceylon/ (src/dead-ceylon.js): waitlist leads with the topic "Dead Ceylon beta: <platform>".
// One row per email and platform; somebody with a phone and a PC is on both lists. The newest entry wins.
const BETA = 'Dead Ceylon beta: ', BETA_PLATFORMS = ['Android', 'iOS', 'macOS', 'PC'];
function testers(platform) {
  const seen = new Map();
  (S.data.leads || []).filter(l => l.topic === BETA + platform).forEach(l => { const k = String(l.email).toLowerCase(); if (!seen.has(k)) seen.set(k, l); });
  return [...seen.values()];
}
const channelOf = l => String(l.details || '').replace(/^Channel: /, '');
function betaView() {
  const cur = S.ui.beta || 'Android', q = (S.ui.bq || '').trim().toLowerCase(), all = testers(cur);
  const people = new Set(BETA_PLATFORMS.flatMap(p => testers(p).map(l => String(l.email).toLowerCase()))).size;
  const list = all.filter(l => !q || `${l.name} ${l.email} ${l.need || ''} ${l.details || ''}`.toLowerCase().includes(q));
  const rows = list.slice(0, 1000).map(l => `<tr><td>${when(l.createdAt)}</td><td>${esc(l.name || '—')}</td><td>${esc(l.email)}</td><td class="wrap">${esc(l.need || '—')}</td><td class="wrap">${esc(channelOf(l) || '—')}</td></tr>`);
  return head('Beta testers', `Dead Ceylon · ${fmt(people)} ${people === 1 ? 'person' : 'people'} registered`, btn('reload', 'Refresh') + btn('copy', `Copy ${cur} emails`, '', `data-text="${esc(all.map(l => l.email).join(', '))}" data-what="${cur} emails"`) + btn('xlsx-beta', 'Export to Excel', 'mt-btn--primary'))
    + `<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">${BETA_PLATFORMS.map(p => `<div class="mt-plate p-4 sm:p-5"><span class="mt-label block mb-2">${p}</span><b class="ad-kpi">${fmt(testers(p).length)}</b></div>`).join('')}</div>`
    + plate(`${cur} testers`, 'Newest first. The Excel file has one sheet per platform.', `<div class="flex flex-wrap items-center gap-2 mb-3">
        ${seg('beta', cur, BETA_PLATFORMS.map(p => [p, p]))}
        <input id="ops-bq" data-input="bq" type="search" value="${esc(S.ui.bq || '')}" placeholder="Search name, email or device" class="mt-input !py-2 !text-sm max-w-[260px]" /></div>`
      + table(['Date', 'Name', 'Email', 'Device', 'Channel'], rows, all.length ? 'No testers match.' : `No ${cur} testers yet. They appear here when someone registers on grittech.io/dead-ceylon.`));
}

// ---------------------------------------------------------------- Customers
function customersView() {
  const users = S.data.users || [];
  const spent = {}, count = {};
  (S.data.orders || []).filter(o => o.uid && o.status === 'paid' && !o.test).forEach(o => { spent[o.uid] = (spent[o.uid] || 0) + o.amount - (o.refunded || 0); count[o.uid] = (count[o.uid] || 0) + 1; });
  const q = S.ui.cq.toLowerCase();
  const list = users.filter(u => !q || `${u.name} ${u.email}`.toLowerCase().includes(q));
  const rows = list.slice(0, 500).map(u => `<tr data-open="${esc(u.id)}" tabindex="0"><td>${esc(u.name || '—')}</td><td>${esc(u.email)}</td><td>${(() => { const ms = (S.data.memberships || []).filter(m => m.uid === u.id); const pass = ms.some(m => m.plan === 'founders-pass' && m.status === 'active'); const noob = ms.some(m => m.plan === 'noob-to-nerd' && ['active', 'cancelled'].includes(m.status) && toD(m.paidUntil) > new Date()); return [pass && st('ok', 'Pass'), noob && st('ok', 'N2N'), u.plan === 'pro' && st('ok', 'Pro')].filter(Boolean).join(' ') || st('free', 'Free'); })()}${u.suspended ? ' ' + st('down', 'Hold') : ''}</td><td>${when(u.createdAt).split(',')[0]}</td><td class="font-mono">${fmt(count[u.id] || 0)}</td><td class="font-mono text-softWhite">${usd(spent[u.id] || 0)}</td></tr>`);
  const c = S.ui.customer && users.find(u => u.id === S.ui.customer);
  return head('Customers', `${fmt(users.length)} members`, btn('reload', 'Refresh') + btn('xlsx-customers', 'Export to Excel', 'mt-btn--primary'))
    + `<div class="grid grid-cols-1 xl:grid-cols-5 gap-3"><div class="xl:col-span-3">${plate('Members', 'Click a member to see their purchases, downloads and support requests.',
      `<input id="ops-cq" data-input="cq" type="search" value="${esc(S.ui.cq)}" placeholder="Search name or email" class="mt-input !py-2 !text-sm max-w-[260px] mb-3" />`
      + table(['Name', 'Email', 'Plan', 'Joined', 'Orders', 'Spent'], rows, 'No members yet.'))}</div>
      <div class="xl:col-span-2">${c ? customerCard(c, spent[c.id] || 0) : plate('Member details', '', empty('Pick a member on the left.'))}</div></div>`;
}
function customerCard(u, spent) {
  const d = S.data['member_' + u.id];
  const list = (arr, f) => arr?.length ? `<ul class="space-y-1.5">${arr.map(f).join('')}</ul>` : '<p class="text-sm text-softWhite/60">None.</p>';
  return plate(esc(u.name || u.email), `${esc(u.email)} · joined ${when(u.createdAt)} · spent ${usd(spent)}`, !d ? '<p class="text-sm text-industrialSage">Loading…</p>' : `
    <div class="space-y-5">
      ${can('manager') ? `<div class="flex flex-wrap items-end gap-2"><label class="text-xs text-industrialSage">Plan<select class="mt-input ad-mini mt-1" data-change="plan" data-id="${esc(u.id)}"><option value="free" ${u.plan !== 'pro' ? 'selected' : ''}>Free member</option><option value="pro" ${u.plan === 'pro' ? 'selected' : ''}>Academy Pro</option></select></label>
        <label class="text-xs text-industrialSage">Give a product<select class="mt-input ad-mini mt-1" id="ops-grant">${PLANS.map(p => `<option value="${p.id}">${esc(p.title)}${p.kind === 'monthly' ? ' (30 days)' : ''}</option>`).join('')}${PRODUCTS.map(p => `<option value="${p.id}">${esc(p.title)}</option>`).join('')}</select></label>${btn('grant', 'Give', '', `data-id="${esc(u.id)}"`)}</div>` : ''}
      <div><span class="mt-label block mb-2">Plans</span>${list(d.memberships, m => `<li class="text-sm flex flex-wrap justify-between items-center gap-2"><span>${esc(PLANS.find(p => p.id === m.plan)?.title || m.plan)} ${st(m.status === 'active' ? 'ok' : m.status, m.status)}</span>
          <span class="font-mono text-xs text-industrialSage">${m.kind === 'pass' ? `since ${when(m.purchasedAt).split(',')[0]} · ${(m.products || []).length} products` : `paid until ${when(m.paidUntil).split(',')[0]}`}</span>
          ${m.kind === 'monthly' && can('manager') ? `<span class="flex gap-1">${btn('plan-fix', '+30 days', '', `data-id="${esc(u.id)}/${m.plan}" data-val="extend"`)}${btn('plan-fix', 'End now', '', `data-id="${esc(u.id)}/${m.plan}" data-val="end"`)}</span>` : ''}</li>`)}</div>
      ${d.unlocks?.length ? `<div><span class="mt-label block mb-2">Unlocked with Noob to Nerd</span>${list(d.unlocks, x => `<li class="text-sm flex justify-between gap-3"><span>${esc(x.title)}</span><span class="font-mono text-xs text-industrialSage">${when(x.unlockedAt).split(',')[0]}</span></li>`)}</div>` : ''}
      <div><span class="mt-label block mb-2">Purchases</span>${list(d.purchases, p => `<li class="text-sm flex justify-between gap-3"><span>${esc(p.title)}</span><span class="font-mono text-xs text-industrialSage">${when(p.purchasedAt).split(',')[0]} · ${p.source === 'founders-pass' ? 'Pass' : '$' + esc(p.price)}</span></li>`)}</div>
      <div><span class="mt-label block mb-2">Downloads</span>${list(d.downloads?.slice(0, 15), x => `<li class="text-sm flex justify-between gap-3"><span>${esc(x.file)}</span><span class="font-mono text-xs text-industrialSage">${when(x.downloadedAt)}</span></li>`)}</div>
      <div><span class="mt-label block mb-2">Support requests</span>${list(d.tickets, t => `<li class="text-sm flex justify-between gap-3"><span>${esc(t.subject)}</span>${st(t.status)}</li>`)}</div>
      ${can('manager') ? `<label class="block text-xs text-industrialSage">Private note<textarea class="mt-input !text-sm mt-1" rows="2" data-unote="${esc(u.id)}">${esc(u.note || '')}</textarea></label>${btn('save-unote', 'Save note', '', `data-id="${esc(u.id)}"`)}` : ''}
      ${can('manager') ? `<div class="flex items-center gap-3">${u.suspended ? st('down', 'On hold') : ''}${btn('suspend', u.suspended ? 'Release account' : 'Put account on hold', '', `data-id="${esc(u.id)}/${u.suspended ? 'off' : 'on'}"`)}<span class="text-xs text-industrialSage">On hold: no checkout, downloads or unlocks.</span></div>` : ''}
      <a class="ad-link text-sm" href="${mailto(u.email, 'GRIT Technologies')}">Email ${esc(u.email)}</a>
    </div>`, btn('close-customer', 'Close'));
}
async function openCustomer(uid) {
  S.ui.customer = uid; render();
  if (S.data['member_' + uid]) return;
  const sub = async n => S.demo ? DEMO.member(n) : (await getDocs(collection(db, 'users', uid, n)).catch(() => ({ docs: [] }))).docs.map(d => ({ id: d.id, ...d.data() }));
  const [purchases, downloads, tickets, unlocks] = await Promise.all([sub('purchases'), sub('downloads'), sub('tickets'), S.demo ? [] : sub('unlocks')]);
  downloads.sort((a, b) => (toD(b.downloadedAt) || 0) - (toD(a.downloadedAt) || 0));
  const memberships = (S.data.memberships || []).filter(m => m.uid === uid);
  S.data['member_' + uid] = { purchases, downloads, tickets, unlocks, memberships };
  render();
}

// ---------------------------------------------------------------- Support
function supportView() {
  const users = Object.fromEntries((S.data.users || []).map(u => [u.id, u]));
  const all = S.data.tickets || [];
  const list = all.filter(t => S.ui.tickets === 'all' || t.status === S.ui.tickets);
  const cards = list.slice(0, 200).map(t => {
    const u = users[t.uid] || {};
    return `<article class="ad-card">
      <div class="flex flex-wrap items-start justify-between gap-3"><div><b class="text-softWhite">${esc(t.subject)}</b> <span class="text-xs text-industrialSage">${esc(u.name || '')} ${esc(u.email || t.uid)} · ${when(t.createdAt)}</span></div>${st(t.status)}</div>
      <p class="text-sm text-softWhite/85 whitespace-pre-wrap">${esc(t.message || '')}</p>
      ${(t.replies || []).map(r => `<div class="mt-well px-3 py-2 text-sm text-softWhite/80"><span class="block font-mono text-[10px] uppercase tracking-wider text-industrialLime mb-1">${esc(r.by || 'GRIT')} · ${when(r.at)}</span>${esc(r.text)}</div>`).join('')}
      ${can('manager', 'support') ? `<textarea class="mt-input !text-sm" rows="3" placeholder="Write a reply. The member sees it in Support in their account." data-reply="${esc(t.uid)}/${esc(t.id)}"></textarea>
      <div class="flex flex-wrap gap-2">${btn('reply', 'Send reply', 'mt-btn--primary', `data-id="${esc(t.uid)}/${esc(t.id)}"`)}
        ${u.email ? `<a class="mt-btn mt-btn--sm" href="${mailto(u.email, `Re: ${t.subject} — GRIT support`)}">Email instead</a>` : ''}
        ${btn('ticket-status', t.status === 'Closed' ? 'Reopen' : 'Close', '', `data-id="${esc(t.uid)}/${esc(t.id)}" data-val="${t.status === 'Closed' ? 'Open' : 'Closed'}"`)}</div>` : ''}
    </article>`;
  });
  return head('Support', 'Requests from the member area', btn('reload', 'Refresh'))
    + plate(`${fmt(all.filter(t => t.status === 'Open').length)} open`, 'Replies show up in the member\'s account. Use "Email instead" to also send it to their inbox.',
      `<div class="mb-3">${seg('tickets', S.ui.tickets, [['Open', 'Open'], ['Answered', 'Answered'], ['Closed', 'Closed'], ['all', 'All']])}</div><div class="grid gap-3">${cards.join('') || empty(all.length ? 'Nothing in this view.' : 'No support requests yet.')}</div>`);
}

// ---------------------------------------------------------------- Reviews
// Buyers' reviews (written in their account, firestore.rules: reviews). Approved ones are public: the site build puts them
// on the product page, with the star rating in its structured data, at the next deploy.
const stars = n => `<span class="text-industrialLime tracking-wider" aria-label="${n} out of 5 stars">${'★'.repeat(n)}<span class="text-softWhite/25">${'★'.repeat(5 - n)}</span></span>`;
function reviewsView() {
  const users = Object.fromEntries((S.data.users || []).map(u => [u.id, u]));
  const all = S.data.reviews || [];
  const list = all.filter(r => S.ui.reviews === 'all' || r.status === S.ui.reviews);
  const cards = list.slice(0, 200).map(r => {
    const u = users[r.uid] || {}, p = prod(r.productId);
    return `<article class="ad-card">
      <div class="flex flex-wrap items-start justify-between gap-3"><div>${stars(r.rating)} <b class="text-softWhite">${esc(r.title)}</b>
        <span class="block text-xs text-industrialSage">${esc(p?.title || r.productId)} · shown as "${esc(r.name)}" · ${esc(u.email || r.uid)} · ${when(r.updatedAt || r.createdAt)}</span></div>${st(r.status, { pending: 'Waiting', approved: 'Live', rejected: 'Not published' }[r.status])}</div>
      <p class="text-sm text-softWhite/85 whitespace-pre-wrap">${esc(r.text)}</p>
      ${can('manager', 'support') ? `<textarea class="mt-input !text-sm" rows="2" maxlength="1000" placeholder="Optional public reply from GRIT, shown under the review." data-rreply="${esc(r.id)}">${esc(r.reply || '')}</textarea>
      <div class="flex flex-wrap gap-2">${r.status !== 'approved' ? btn('review-status', 'Approve', 'mt-btn--primary', `data-id="${esc(r.id)}" data-val="approved"`) : btn('review-status', 'Save reply', '', `data-id="${esc(r.id)}" data-val="approved"`)}
        ${r.status !== 'rejected' ? btn('review-status', r.status === 'approved' ? 'Take down' : 'Reject', '', `data-id="${esc(r.id)}" data-val="rejected"`) : ''}
        ${p && p.cat !== 'studio' ? `<a class="mt-btn mt-btn--sm" href="/market/${esc(STORE.find(c => c.cat === p.cat)?.slug || '')}/${esc(p.id)}/" target="_blank" rel="noopener">Product page</a>` : ''}</div>` : ''}
    </article>`;
  });
  return head('Reviews', 'From verified buyers', btn('reload', 'Refresh'))
    + plate(`${fmt(all.filter(r => r.status === 'pending').length)} waiting`, 'Only buyers can write a review. Approved reviews appear on the product page, with stars in Google, at the next site update.',
      `<div class="mb-3">${seg('reviews', S.ui.reviews, [['pending', 'Waiting'], ['approved', 'Live'], ['rejected', 'Not published'], ['all', 'All']])}</div><div class="grid gap-3">${cards.join('') || empty(all.length ? 'Nothing in this view.' : 'No reviews yet. Buyers can write one from My Purchases in their account.')}</div>`);
}

// ---------------------------------------------------------------- Products
function productsView() {
  const cat = S.data.catalog || {};
  const ev = eventsIn(); const views = sumMap(ev, 'views'), carts = sumMap(ev, 'carts');
  const sold = {}, earned = {};
  inRange(realOrders().filter(o => o.status === 'paid'), 'paidAt').forEach(o => (o.items || []).forEach(i => { sold[i.id] = (sold[i.id] || 0) + 1; earned[i.id] = (earned[i.id] || 0) + i.price; }));
  const edit = can('manager');
  const rows = PRODUCTS.map(p => {
    const o = cat[p.id] || {};
    const files = o.files || [];
    return `<tr data-prow="${p.id}"><td class="wrap"><b class="text-softWhite">${esc(p.title)}</b><span class="block text-industrialSage">${esc(catName(p.cat))}${p.id === 'grit-studio-complete' ? ' · goes on sale when every app has files' : p.placeholder ? ' · not built yet' : ''}</span></td>
      <td><input class="mt-input ad-mini ad-num" type="number" min="0" step="0.01" data-f="price" value="${o.price ?? p.price}" ${edit ? '' : 'disabled'} aria-label="Price" /></td>
      <td><input class="mt-input ad-mini ad-num" type="number" min="0" step="0.01" data-f="salePrice" value="${o.salePrice ?? ''}" placeholder="—" ${edit ? '' : 'disabled'} aria-label="Sale price" /></td>
      <td><label class="ad-check"><input type="checkbox" data-f="hidden" ${o.hidden ? 'checked' : ''} ${edit ? '' : 'disabled'} /> Hidden</label></td>
      <td><label class="ad-check" title="Included in new Founder's Passes and $4.99 for pass holders when released later"><input type="checkbox" data-f="pass" ${(o.pass ?? p.pass) !== false ? 'checked' : ''} ${edit ? '' : 'disabled'} /> Pass</label></td>
      <td class="wrap">${files.map(f => `<span class="flex items-center gap-2"><span class="text-softWhite/85">${esc(f.name)}</span><span class="text-industrialSage">${esc(f.size)}</span>${edit ? `<button type="button" class="text-industrialSage hover:text-softWhite" data-act="del-file" data-id="${p.id}" data-key="${esc(f.key)}" aria-label="Remove ${esc(f.name)}">✕</button>` : ''}</span>`).join('') || (p.price > 0 || p.id === 'starter-prompts' ? '<span style="color:var(--ad-down)">No file yet</span>' : '—')}
        ${edit && p.id !== 'grit-studio-complete' ? `<label class="mt-btn mt-btn--sm mt-1 cursor-pointer">Upload<input type="file" class="hidden" data-upload="${p.id}" /></label>${p.cat === 'studio' ? ` <button type="button" class="mt-btn mt-btn--sm mt-1" data-act="link-file" data-id="${p.id}" title="For installers over 95 MB: put the file in the downloads bucket at products/${p.id}/ first">Link big file</button>` : ''}` : ''}</td>
      <td class="font-mono">${fmt(views[p.id])}</td><td class="font-mono">${fmt(carts[p.id])}</td><td class="font-mono">${fmt(sold[p.id])}</td><td class="font-mono text-softWhite">${usd(earned[p.id])}</td>
      <td class="whitespace-nowrap">${btn('dl-me', 'Download', '', `data-id="${p.id}"`)} ${edit ? btn('save-product', 'Save', 'mt-btn--primary', `data-id="${p.id}"`) : ''}</td></tr>`;
  });
  return head('Products', `Store catalogue · sales for the last ${range()} days`, btn('reload', 'Refresh') + btn('xlsx-products', 'Export to Excel', 'mt-btn--primary'))
    + plate('Prices, sales and files', 'A sale price shows with the old price struck through. Hidden products can\'t be bought. Buyers download the files you upload here (private, 15-minute links). To add a brand-new product page, ask for it to be added to the catalogue.',
      table(['Product', 'Price $', 'Sale $', 'Visible', 'Pass', 'Files', 'Views', 'Carts', 'Sold', 'Revenue', ''], rows))
    + plansPlate(cat, edit);
}
// Plans: price and whether it's on sale. The Founder's Pass sells while "Selling" is on; Noob to Nerd and
// GRIT Studio stay "Opening soon" on the site until switched on here.
function plansPlate(cat, edit) {
  const mem = S.data.memberships || [];
  const rows = PLANS.map(pl => {
    const o = cat[pl.id] || {};
    const selling = pl.soon ? !!o.live : !o.hidden;
    const active = mem.filter(m => m.plan === pl.id && (pl.kind === 'pass' ? m.status === 'active' : ['active', 'cancelled'].includes(m.status) && toD(m.paidUntil) > new Date())).length;
    return `<tr data-plrow="${pl.id}"><td class="wrap"><b class="text-softWhite">${esc(pl.title)}</b><span class="block text-industrialSage">${pl.kind === 'pass' ? 'One payment' : 'Per 30 days'}</span></td>
      <td><input class="mt-input ad-mini ad-num" type="number" min="2" step="0.01" data-f="price" value="${o.price ?? pl.price}" ${edit ? '' : 'disabled'} aria-label="Price" /></td>
      <td><label class="ad-check"><input type="checkbox" data-f="selling" ${selling ? 'checked' : ''} ${edit ? '' : 'disabled'} /> Selling</label></td>
      <td class="font-mono text-softWhite">${fmt(active)}</td><td>${edit ? btn('save-plan', 'Save', 'mt-btn--primary', `data-id="${pl.id}"`) : ''}</td></tr>`;
  });
  const lrows = LICENCES.map(pl => {
    const o = cat[pl.id] || {};
    return `<tr data-plrow="${pl.id}"><td class="wrap"><b class="text-softWhite">${esc(pl.title)}</b><span class="block text-industrialSage">One payment · product key by email</span></td>
      <td><input class="mt-input ad-mini ad-num" type="number" min="2" step="0.01" data-f="price" value="${o.price ?? pl.price}" ${edit ? '' : 'disabled'} aria-label="Price" /></td>
      <td><label class="ad-check"><input type="checkbox" data-f="selling" ${o.live ? 'checked' : ''} ${edit ? '' : 'disabled'} /> Selling</label></td>
      <td><a href="#keys" data-tab="keys" class="text-industrialLime">Product keys →</a></td><td>${edit ? btn('save-plan', 'Save', 'mt-btn--primary', `data-id="${pl.id}"`) : ''}</td></tr>`;
  });
  return plate('Plans', 'Founder\'s Pass: new passes include every product ticked "Pass" and not hidden; pass holders pay $4.99 for "Pass" products released after their purchase. Monthly plans are paid 30 days at a time; members get a renewal email 3 days before the end.',
    table(['Plan', 'Price $', 'On sale', 'Active', ''], rows))
    + plate('Software licences', 'Paid once. After Ziina confirms the payment, the buyer gets a product key by email and in My Tools. Switch on "Selling" when you\'re ready to sell.',
      table(['Licence', 'Price $', 'On sale', '', ''], lrows));
}

// ---------------------------------------------------------------- Product keys (GRIT AI Office)
const KEY_ST = { unused: 'Not used yet', active: 'In use', released: 'Free to move', revoked: 'Switched off' };
function keysView() {
  const all = S.data.licences || [], edit = can('manager');
  const n = st => all.filter(k => k.status === st).length;
  const q = S.ui.kq.toLowerCase();
  const list = all.filter(k => (S.ui.kst === 'all' || k.status === S.ui.kst)
    && (!q || [k.keyId, k.key, k.email, k.name, k.note, k.orderId, k.device?.name, k.lastDevice?.name].join(' ').toLowerCase().includes(q)));
  const rows = list.slice(0, 600).map(k => {
    const d = k.device || {};
    const status = `${st(k.status === 'active' ? 'paid' : k.status === 'revoked' ? 'refunded' : 'pending', KEY_ST[k.status] || k.status)}${k.status === 'active' ? `<span class="block text-industrialSage">${esc(d.name || 'A computer')}${d.os ? ' · ' + esc(d.os) : ''}<br>Last seen ${when(d.lastSeen)}${d.app ? ' · v' + esc(d.app) : ''}</span>` : ''}`;
    const acts = edit ? [
      k.status === 'active' ? btn('lic', 'Free computer', '', `data-id="${k.keyId}" data-val="release"`) : '',
      k.status === 'revoked' ? btn('lic', 'Switch on', '', `data-id="${k.keyId}" data-val="restore"`) : btn('lic', 'Switch off', '', `data-id="${k.keyId}" data-val="revoke"`),
      btn('lic', 'Email key', '', `data-id="${k.keyId}" data-val="resend"`),
      k.edition === 'Trial' && (k.device?.id || k.lastDevice?.id) ? btn('lic', 'Allow another trial', '', `data-id="${k.keyId}" data-val="trial-reset"`) : '',
    ].join('') : '';
    return `<tr><td>${when(k.issuedAt)}</td><td><span class="font-mono text-softWhite">${esc(k.keyId)}</span>${btn('copy', 'Copy key', '', `data-text="${esc(k.key)}"`)}</td>
      <td>${esc(k.edition)}${k.expires ? `<span class="block text-industrialSage">until ${esc(k.expires)}</span>` : ''}${k.edition === 'Trial' && k.trialStart ? `<span class="block text-industrialSage">trial from ${when(k.trialStart)}</span>` : ''}</td>
      <td class="wrap">${esc(k.name || '')}<span class="block text-industrialSage">${esc(k.email || '—')}${k.orderId ? ' · ' + esc(k.orderId) : ''}</span>${k.note ? `<span class="block text-industrialSage">${esc(k.note)}</span>` : ''}</td>
      <td>${status}</td><td class="text-right whitespace-nowrap">${acts}</td></tr>`;
  });
  const made = S.ui.made ? `<div class="mt-well p-3 mt-3 space-y-2"><span class="mt-label block">${S.ui.made.length} new key${S.ui.made.length === 1 ? '' : 's'}</span>${S.ui.made.map(k => `<div class="flex flex-wrap items-center gap-2"><code class="text-xs break-all text-softWhite/85">${esc(k.key)}</code>${btn('copy', 'Copy', '', `data-text="${esc(k.key)}"`)}</div>`).join('')}${S.ui.made.length > 1 ? btn('copy', 'Copy all', 'mt-btn--primary', `data-text="${esc(S.ui.made.map(k => k.key).join('\n'))}"`) : ''}</div>` : '';
  const forms = edit ? `<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
    ${plate('Make keys', 'For beta testers, giveaways or someone who paid another way. Paid orders get their key automatically.', `<form id="lic-make" class="space-y-3">
      <div class="grid grid-cols-3 gap-2"><label class="block"><span class="mt-label block mb-1">Type</span><select name="edition" class="mt-input !py-2 !text-sm"><option value="standard">Standard</option><option value="beta">Beta</option><option value="developer">Developer</option></select></label>
        <label class="block"><span class="mt-label block mb-1">Works for (days)</span><input name="days" type="number" min="0" value="0" class="mt-input !py-2 !text-sm" title="0 = forever" /></label>
        <label class="block"><span class="mt-label block mb-1">How many</span><input name="count" type="number" min="1" max="100" value="1" class="mt-input !py-2 !text-sm" /></label></div>
      <div class="grid grid-cols-2 gap-2"><input name="name" placeholder="Name (optional)" class="mt-input !py-2 !text-sm" /><input name="email" type="email" placeholder="Email (optional)" class="mt-input !py-2 !text-sm" /></div>
      <input name="note" placeholder="Note, e.g. beta testers December" class="mt-input !py-2 !text-sm" />
      <label class="ad-check"><input type="checkbox" name="send" checked /> Email the key to them (one key with an email)</label>
      <button type="submit" class="mt-btn mt-btn--primary mt-btn--sm">Make keys</button></form>${made}`)}
    ${plate('Add keys you already made', 'Paste keys or the whole issued-keys.csv from your Desktop. Keys you send out are also added the first time someone uses them.', `<form id="lic-import" class="space-y-3">
      <textarea name="text" rows="5" class="mt-input !text-xs font-mono" placeholder="GRIT-XXXXX-XXXXX-…"></textarea>
      <input name="note" placeholder="Note, e.g. beta batch 1" class="mt-input !py-2 !text-sm" />
      <button type="submit" class="mt-btn mt-btn--sm">Add keys</button></form>`)}</div>` : '';
  return head('Product keys', 'GRIT AI Office · one key, one computer', btn('reload', 'Refresh') + btn('xlsx-keys', 'Export to Excel', 'mt-btn--primary'))
    + `<div class="grid grid-cols-2 lg:grid-cols-4 gap-3">${[['All keys', all.length], ['In use', n('active')], ['Not used yet', n('unused') + n('released')], ['Switched off', n('revoked')]].map(([l, v]) => `<div class="mt-plate p-4 sm:p-5"><span class="mt-label block mb-2">${l}</span><b class="ad-kpi">${fmt(v)}</b></div>`).join('')}</div>`
    + forms
    + plate('Every key', 'Search by name, email, order, key or computer. "Free computer" lets the key move to a new computer; "Switch off" stops it at its next check (refunds switch keys off by themselves).', `<div class="flex flex-wrap items-center gap-2 mb-3">
        <input id="ops-kq" data-input="kq" type="search" value="${esc(S.ui.kq)}" placeholder="Search keys" class="mt-input !py-2 !text-sm max-w-[260px]" />
        ${seg('kst', S.ui.kst, [['all', 'All'], ['active', 'In use'], ['unused', 'Not used'], ['released', 'Free to move'], ['revoked', 'Switched off']])}</div>`
      + table(['Made', 'Key', 'Type', 'For', 'Status', ''], rows, all.length ? 'No keys match.' : 'No keys yet. Paid orders, keys you make here and keys used for the first time appear here.'));
}

// ---------------------------------------------------------------- Marketing
function marketingView() {
  const ev = eventsIn(), pv = eventsIn(1);
  const f = sumMap(ev, 'funnel');
  const steps = [['Viewed a product', f.product_view || 0], ['Added to cart', f.add_to_cart || 0], ['Started checkout', f.begin_checkout || 0], ['Reached payment page', ev.reduce((s, e) => s + (e.payment_page || 0), 0)], ['Paid', ev.reduce((s, e) => s + (e.orders || 0), 0)]];
  const top = steps[0][1] || 1;
  const funnel = steps[0][1] ? `<ul class="ad-bars ad-funnel">${steps.map(([k, n], i) => `<li tabindex="0" data-tip="${esc(k)}|${fmt(n)} · ${i ? Math.round(n / (steps[i - 1][1] || 1) * 100) + '% of previous step' : 'start'}"><span class="ad-bars__name">${k}</span><span class="ad-bars__track"><i style="width:${Math.max(2, n / top * 100)}%"></i></span><b>${fmt(n)}${i ? ` <span class="text-industrialSage font-normal">${Math.round(n / (steps[i - 1][1] || 1) * 100)}%</span>` : ''}</b></li>`).join('')}</ul>` : empty('No shop visits in this period yet. The funnel fills as people browse the Market.');
  const views = sumMap(ev, 'views'), carts = sumMap(ev, 'carts'), sold = sumMap(ev, 'sold'), earned = sumMap(ev, 'earned');
  const ids = [...new Set([...Object.keys(views), ...Object.keys(carts), ...Object.keys(sold)])].sort((a, b) => (views[b] || 0) - (views[a] || 0));
  const searches = sorted(sumMap(ev, 'searches')), nohits = sumMap(ev, 'nohits');
  const camps = sorted(sumMap(ev, 'campaigns')), campsPrev = sumMap(pv, 'campaigns');
  const pages = ['/', '/market/website-themes/', '/market/ui-elements/', '/market/app-themes/', '/market/ai-workflows/', '/services/websites/', '/products/grit-ai-office/', ...PRODUCTS.filter(p => !p.placeholder).map(p => `/market/${STORE.find(c => c.cat === p.cat)?.slug}/${p.id}/`)];
  return head('Marketing', `Last ${range()} days`, btn('reload', 'Refresh') + btn('xlsx-marketing', 'Export to Excel', 'mt-btn--primary'))
    + plate('Shop funnel', 'From a product page to a paid order. The % is how many made it from the step before.', funnel)
    + plate('Popular products', 'Product page views, add-to-carts and sales', table(['Product', 'Views', 'Carts', 'Cart rate', 'Sold', 'Revenue'], ids.map(id => `<tr><td>${esc(prod(id)?.title || id)}</td><td class="font-mono">${fmt(views[id])}</td><td class="font-mono">${fmt(carts[id])}</td><td class="font-mono">${views[id] ? Math.round((carts[id] || 0) / views[id] * 100) + '%' : '—'}</td><td class="font-mono">${fmt(sold[id])}</td><td class="font-mono text-softWhite">${usd(earned[id])}</td></tr>`), 'No product views yet.'))
    + `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">`
    + plate('What people search for', 'Market search box. "No results" = nothing matched: ideas for new products.', table(['Search', 'Times', 'No results'], searches.slice(0, 100).map(([k, n]) => `<tr><td>${esc(keyName(k))}</td><td class="font-mono">${fmt(n)}</td><td class="font-mono">${nohits[k] ? fmt(nohits[k]) : '—'}</td></tr>`), 'No searches yet.'))
    + plate('Campaigns', 'Visits from links with utm_campaign (make them below)', table(['Campaign', 'Visits', 'Previous period'], camps.map(([k, n]) => `<tr><td>${esc(keyName(k))}</td><td class="font-mono">${fmt(n)}</td><td class="font-mono">${fmt(campsPrev[k])}</td></tr>`), 'No campaign visits yet.'))
    + `</div>`
    + plate('Campaign link builder', 'Make a trackable link for Instagram, WhatsApp, ads or email. Visits show under Overview → "Where visitors come from" and in Campaigns above.', `
      <form class="grid sm:grid-cols-2 lg:grid-cols-4 gap-3" id="utm-form">
        <label class="text-xs text-industrialSage">Page<select class="mt-input !text-sm mt-1" name="page">${pages.map(p => `<option>${esc(p)}</option>`).join('')}</select></label>
        <label class="text-xs text-industrialSage">Source<input class="mt-input !text-sm mt-1" name="source" list="utm-sources" placeholder="instagram" /></label>
        <label class="text-xs text-industrialSage">Medium<input class="mt-input !text-sm mt-1" name="medium" list="utm-media" placeholder="social" /></label>
        <label class="text-xs text-industrialSage">Campaign<input class="mt-input !text-sm mt-1" name="campaign" placeholder="december-themes" /></label>
        <datalist id="utm-sources"><option>instagram</option><option>facebook</option><option>whatsapp</option><option>youtube</option><option>tiktok</option><option>linkedin</option><option>google</option><option>newsletter</option></datalist>
        <datalist id="utm-media"><option>social</option><option>paid</option><option>email</option><option>bio</option><option>story</option><option>message</option></datalist>
      </form>
      <div class="mt-3 flex flex-wrap items-center gap-2"><code id="utm-out" class="mt-well px-3 py-2 text-sm text-softWhite break-all flex-1">https://grittech.io/</code>${btn('copy-utm', 'Copy link', 'mt-btn--primary')}</div>`);
}

// ---------------------------------------------------------------- Site health
function healthView() {
  const ev = eventsIn();
  const errors = sorted(sumMap(ev, 'errors')), slow = sorted(sumMap(ev, 'slow')), forms = sorted(sumMap(ev, 'formfail'));
  const h = S.data.health;
  const check = (ok, label, text) => `<li class="flex items-start gap-3 text-sm">${st(ok === null ? 'warn' : ok ? 'ok' : 'bad', ok === null ? 'Check' : ok ? 'OK' : 'Fix')}<span><b class="text-softWhite">${label}</b><span class="block text-xs text-industrialSage">${text}</span></span></li>`;
  const server = !h ? '<p class="text-sm text-industrialSage">Checking…</p>' : h.error ? `<ul class="space-y-3">${check(false, 'Payments server', `Not reachable at ${PAY_API}. It goes live after the Cloudflare and Ziina keys are added (see Settings).`)}</ul>`
    : `<ul class="space-y-3">${check(true, 'Payments server', PAY_API)}${check(h.ziinaKey, 'Ziina key', h.ziinaKey ? 'Set' : 'Missing: add ZIINA_API_KEY in GitHub secrets')}${check(h.database, 'Database access', h.database ? 'The server can save orders' : 'Give the service account the "Cloud Datastore User" role')}${check(h.webhookSecret ? true : null, 'Ziina webhook', h.webhookSecret ? 'Registered: instant confirmations' : 'Not registered: payments are confirmed on the success page instead')}${check(h.files, 'Private file storage', h.files ? 'Ready' : 'Missing')}${check(h.live ? true : null, 'Mode', h.live ? 'Live payments' : 'Test payments (no real money). Switch in Settings.')}</ul>`;
  const lc = S.ui.links;
  const links = !lc ? '<p class="text-sm text-softWhite/70">Crawls every page on this site and checks each internal link and file. Takes about a minute.</p>'
    : `<p class="text-sm text-softWhite/80 mb-3">${lc.running ? `Checking… ${fmt(lc.done)} of ${fmt(lc.total)}` : `Checked ${fmt(lc.pages)} pages and ${fmt(lc.total)} links: ${lc.broken.length ? `<b style="color:var(--ad-down)">${lc.broken.length} broken</b>` : '<b style="color:var(--ad-up)">no broken links</b>'}.`}</p>`
      + (lc.broken.length ? table(['Broken link', 'Status', 'Found on'], lc.broken.map(b => `<tr><td class="wrap">${esc(b.url)}</td><td class="font-mono">${esc(b.status)}</td><td class="wrap">${esc(b.from)}</td></tr>`)) : '')
      + (!lc.running && lc.slow.length ? `<span class="mt-label block mt-4 mb-2">Slowest pages to download</span>` + table(['Page', 'Time'], lc.slow.map(([u, ms]) => `<tr><td>${esc(u)}</td><td class="font-mono">${fmt(ms)} ms</td></tr>`)) : '');
  return head('Site health', `Last ${range()} days`, btn('reload', 'Refresh'))
    + `<div class="grid grid-cols-1 md:grid-cols-2 gap-3">`
    + plate('Payments setup', '', server)
    + plate('Broken links', '', links, btn('check-links', lc?.running ? 'Checking…' : 'Check all links', 'mt-btn--primary', lc?.running ? 'disabled' : ''))
    + plate('Script errors', 'Pages where a visitor\'s browser hit a JavaScript error (once per visit)', bars(errors.map(([k, n]) => [pageName(k), n]), 'visits'))
    + plate('Slow pages', 'Visits where the page took over 5 seconds to load', bars(slow.map(([k, n]) => [pageName(k), n]), 'visits'))
    + plate('Form problems', 'A form couldn\'t save to the dashboard ("enquiry", "waitlist"…) or the email to you failed ("email")', bars(forms.map(([k, n]) => [k, n]), 'times'))
    + `</div>`;
}
async function loadHealth() {
  try { const r = await fetch(PAY_API + '/health'); S.data.health = await r.json(); } catch { S.data.health = { error: true }; }
  if (S.tab === 'health' || S.tab === 'settings') render();
}
async function checkLinks() {
  const lc = S.ui.links = { running: true, done: 0, total: 0, pages: 0, broken: [], slow: [] }; render();
  const origin = location.origin, seen = new Map(), pages = ['/'], visited = new Set(), times = [];
  const norm = u => { try { const x = new URL(u, origin); x.hash = ''; return x.origin === origin ? x.pathname + x.search : null; } catch { return null; } };
  const status = async url => { try { const r = await fetch(url, { method: 'HEAD', cache: 'no-store' }); return r.status; } catch { return 'error'; } };
  while (pages.length && visited.size < 400) {
    const path = pages.shift(); if (visited.has(path)) continue; visited.add(path);
    const t0 = performance.now(); let html = '';
    try { const r = await fetch(path, { cache: 'no-store' }); html = await r.text(); if (!r.ok) lc.broken.push({ url: path, status: r.status, from: '(page)' }); } catch { continue; }
    times.push([path, Math.round(performance.now() - t0)]);
    const docu = new DOMParser().parseFromString(html, 'text/html');
    docu.querySelectorAll('a[href], img[src], video[src], source[src], link[rel=stylesheet][href]').forEach(el => {
      const raw = el.getAttribute('href') || el.getAttribute('src'); if (!raw || /^(mailto|tel|javascript|#|data:)/.test(raw)) return;
      const p = norm(raw); if (!p) return;
      if (!seen.has(p)) seen.set(p, path);
      if (el.tagName === 'A' && !/\.(zip|pdf|png|jpe?g|webp|mp4|svg)$/i.test(p) && !p.startsWith('/demo/') && !p.startsWith('/admin') && !p.startsWith('/account') && !visited.has(p)) pages.push(p.split('?')[0]);
    });
    lc.pages = visited.size; lc.total = seen.size; render();
  }
  const list = [...seen].filter(([p]) => !visited.has(p.split('?')[0]));
  lc.total = seen.size;
  for (let i = 0; i < list.length; i += 8) {
    await Promise.all(list.slice(i, i + 8).map(async ([p, from]) => { const s = await status(p); if (s !== 200 && s !== 304) lc.broken.push({ url: p, status: s, from }); lc.done++; }));
    lc.done = visited.size + i; render();
  }
  lc.slow = times.sort((a, b) => b[1] - a[1]).slice(0, 5);
  lc.running = false; render();
}

// ---------------------------------------------------------------- Settings
function settingsView() {
  const c = S.data.config || { alerts: {}, payments: {} };
  const team = S.data.team || [];
  const edit = can('manager');
  const live = !!c.payments.live;
  const tg = (key, label, text) => `<label class="flex items-start gap-3 text-sm"><input type="checkbox" class="mt-1" data-change="alert" data-key="${key}" ${c.alerts[key] !== false ? 'checked' : ''} ${edit ? '' : 'disabled'} style="accent-color:var(--ad-a)" /><span><b class="text-softWhite">${label}</b><span class="block text-xs text-industrialSage">${text}</span></span></label>`;
  const ROLES = [['manager', 'Manager: everything except the team'], ['sales', 'Sales: orders, enquiries, customers, marketing'], ['support', 'Support: support requests, customers, orders'], ['viewer', 'Viewer: insights only']];
  return head('Settings', S.role === 'owner' ? 'Owner' : `Your role: ${S.role}`, btn('reload', 'Refresh'))
    + `<div class="grid grid-cols-1 lg:grid-cols-2 gap-3">`
    + plate('Payments', 'Card payments through Ziina, in USD.', `
      <p class="text-sm text-softWhite/80 mb-3">Mode: ${st(live ? 'ok' : 'warn', live ? 'Live payments' : 'Test payments')} ${live ? 'Real cards are charged.' : 'Nothing is charged. Use Ziina\'s test card to try the whole checkout.'}</p>
      ${edit ? btn('mode', S.ui.modeConfirm ? (live ? 'Confirm: back to test mode' : 'Confirm: take real payments') : (live ? 'Switch to test mode' : 'Switch to live payments'), S.ui.modeConfirm ? 'mt-btn--primary' : '') : ''}
      <p class="text-xs text-industrialSage mt-3">Payments server: <a class="ad-link" href="${PAY_API}/health" target="_blank" rel="noopener">${PAY_API}</a>. Status is under Site health.</p>`)
    + plate('Email alerts', 'Sent to hello@grittech.io', `<div class="space-y-3">
        ${tg('newOrder', 'Every new order', 'The moment a payment goes through')}
        ${tg('daily', 'Daily summary', 'Every morning at 9:00 Dubai: visitors, orders, revenue, enquiries, open support requests')}
        ${tg('weekly', 'Weekly summary', 'Monday mornings, for the past 7 days')}
        <p class="text-xs text-industrialSage">New enquiries, sign-ups and support requests are always emailed.</p>
        ${edit ? `<div class="flex gap-2">${btn('summary', 'Send today\'s summary now', '', 'data-val="daily"')}${btn('summary', 'Send weekly summary now', '', 'data-val="weekly"')}</div>` : ''}</div>`)
    + `</div>`
    + plate('Team access', 'Give people their own sign-in with limited access. They create a GRIT account with this email and verify it, then open /admin.', `
      ${table(['Email', 'Name', 'Role', 'Added', ''], [`<tr><td>${esc(S.user?.email || 'you')}</td><td>—</td><td>${st('ok', S.role === 'owner' ? 'Owner' : S.role)}</td><td>—</td><td></td></tr>`, ...team.map(t => `<tr><td>${esc(t.id)}</td><td>${esc(t.name || '—')}</td><td>${S.role === 'owner' ? `<select class="mt-input ad-mini !w-auto" data-change="role" data-id="${esc(t.id)}">${ROLES.map(([v]) => `<option value="${v}" ${t.role === v ? 'selected' : ''}>${v}</option>`).join('')}</select>` : esc(t.role)}</td><td>${when(t.addedAt).split(',')[0]}</td><td class="text-right">${S.role === 'owner' ? btn('remove-member', S.ui.removing === t.id ? 'Confirm remove' : 'Remove', S.ui.removing === t.id ? 'mt-btn--primary' : '', `data-id="${esc(t.id)}"`) : ''}</td></tr>`)])}
      ${S.role === 'owner' ? `<form id="team-form" class="grid sm:grid-cols-[1fr_1fr_1.4fr_auto] gap-2 items-end mt-4">
        <label class="text-xs text-industrialSage">Email<input class="mt-input !text-sm mt-1" name="email" type="email" required placeholder="name@example.com" /></label>
        <label class="text-xs text-industrialSage">Name<input class="mt-input !text-sm mt-1" name="name" maxlength="80" /></label>
        <label class="text-xs text-industrialSage">Role<select class="mt-input !text-sm mt-1" name="role">${ROLES.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
        <button class="mt-btn mt-btn--sm mt-btn--primary" type="submit">Add</button></form>` : '<p class="text-xs text-industrialSage mt-3">Only the owner (@grittech.io) can change the team.</p>'}`);
}

const VIEW = { orders: ordersView, enquiries: enquiriesView, beta: betaView, customers: customersView, support: supportView, reviews: reviewsView, products: productsView, keys: keysView, marketing: marketingView, health: healthView, settings: settingsView };

// ---------------------------------------------------------------- Excel
async function excel(name, sheets) {
  try {
    const { default: writeExcelFile } = await import('write-excel-file/browser');
    const H = t => ({ value: t, fontWeight: 'bold' });
    await writeExcelFile(sheets.map(s => ({ sheet: s.sheet, stickyRowsCount: 1, columns: s.cols.map(w => ({ width: w })), data: [s.head.map(H), ...s.rows] })), { fontFamily: 'Calibri', fontSize: 11 }).toFile(`${name} ${dayKey()}.xlsx`);
    toast('Excel file downloaded.');
  } catch (e) { console.error(e); toast('Could not create the Excel file.'); }
}
const xd = t => { const d = toD(t); return d ? { value: new Date(d.getTime() + 4 * 3600e3), type: Date, format: 'dd mmm yyyy hh:mm' } : null; };
const xm = c => ({ value: (c || 0) / 100, format: '$#,##0.00' });
const EXPORT = {
  keys: () => excel('GRIT AI Office product keys', [{ sheet: 'Keys', cols: [18, 12, 10, 12, 22, 30, 18, 14, 24, 18, 30, 70], head: ['Made', 'Key ID', 'Type', 'Until', 'Name', 'Email', 'Order', 'Status', 'Computer', 'Last seen', 'Note', 'Product key'],
    rows: (S.data.licences || []).map(k => [xd(k.issuedAt), k.keyId, k.edition, k.expires || null, k.name || null, k.email || null, k.orderId || null, KEY_ST[k.status] || k.status, k.device?.name || null, xd(k.device?.lastSeen), k.note || null, k.key]) }]),
  orders: () => excel('GRIT orders', [{ sheet: 'Orders', cols: [18, 18, 22, 30, 44, 10, 10, 11, 9, 9, 16], head: ['Date', 'Order', 'Name', 'Email', 'Items', 'Amount', 'Refunded', 'Status', 'Type', 'Test', 'Paid at'],
    rows: (S.data.orders || []).map(o => [xd(o.createdAt), o.id, o.name || null, o.email || null, (o.items || []).map(i => i.title).join(', '), xm(o.amount), o.refunded ? xm(o.refunded) : null, unfinished(o) ? 'not finished' : o.status, o.kind || 'store', o.test ? 'Yes' : 'No', xd(o.paidAt)]) }]),
  leads: () => excel('GRIT enquiries', [{ sheet: 'Enquiries', cols: [18, 22, 30, 22, 22, 24, 22, 18, 16, 18, 18, 22, 22, 14, 60, 50, 40, 34], head: ['Date', 'Name', 'Email', 'Topic', 'Need', 'Path', 'Budget / package', 'Timeline', 'Reply via', 'Reply time', 'Phone', 'Source', 'Page', 'Status', 'Message', 'Details', 'Notes', 'Enquiry ID'],
    rows: (S.data.leads || []).filter(isEnquiry).map(l => [xd(l.createdAt), l.name || null, l.email, l.topic || null, l.need || null, l.path || null, l.budget || null, l.timeline || null, l.reply_via || null, l.reply_time || null, l.phone || null, l.source || null, l.page || null,
      STATUS_LABEL[l.status || 'new'] || l.status, l.message || null, l.details || null, l.notes || null, l.enquiry_id || null]) }]),
  beta: () => excel('Dead Ceylon beta testers', BETA_PLATFORMS.map(p => ({ sheet: p, cols: [18, 24, 34, 50, 44], head: ['Date', 'Name', 'Email', 'Device', 'Channel'],
    rows: testers(p).map(l => [xd(l.createdAt), l.name || null, l.email, l.need || null, channelOf(l) || null]) }))),
  customers: () => {
    const spent = {}; (S.data.orders || []).filter(o => o.uid && o.status === 'paid' && !o.test).forEach(o => { spent[o.uid] = (spent[o.uid] || 0) + o.amount - (o.refunded || 0); });
    return excel('GRIT customers', [{ sheet: 'Members', cols: [22, 32, 8, 18, 12], head: ['Name', 'Email', 'Plan', 'Joined', 'Spent'], rows: (S.data.users || []).map(u => [u.name || null, u.email, u.plan || 'free', xd(u.createdAt), xm(spent[u.id])]) }]);
  },
  products: () => {
    const cat = S.data.catalog || {}, ev = eventsIn(), views = sumMap(ev, 'views'), carts = sumMap(ev, 'carts'), sold = sumMap(ev, 'sold'), earned = sumMap(ev, 'earned');
    return excel('GRIT products', [{ sheet: 'Products', cols: [36, 18, 10, 10, 8, 8, 8, 8, 12], head: ['Product', 'Category', 'Price', 'Sale price', 'Hidden', 'Views', 'Carts', 'Sold', 'Revenue'],
      rows: PRODUCTS.map(p => [p.title, catName(p.cat), cat[p.id]?.price ?? p.price, cat[p.id]?.salePrice ?? null, cat[p.id]?.hidden ? 'Yes' : 'No', views[p.id] || 0, carts[p.id] || 0, sold[p.id] || 0, xm(earned[p.id])]) }]);
  },
  marketing: () => {
    const ev = eventsIn(), f = sumMap(ev, 'funnel');
    return excel(`GRIT marketing ${range()}d`, [
      { sheet: 'Funnel', cols: [26, 10], head: ['Step', 'Count'], rows: [['Viewed a product', f.product_view || 0], ['Added to cart', f.add_to_cart || 0], ['Started checkout', f.begin_checkout || 0], ['Reached payment page', ev.reduce((s, e) => s + (e.payment_page || 0), 0)], ['Paid', ev.reduce((s, e) => s + (e.orders || 0), 0)]] },
      { sheet: 'Searches', cols: [30, 10, 12], head: ['Search', 'Times', 'No results'], rows: sorted(sumMap(ev, 'searches')).map(([k, n]) => [keyName(k), n, sumMap(ev, 'nohits')[k] || 0]) },
      { sheet: 'Campaigns', cols: [30, 10], head: ['Campaign', 'Visits'], rows: sorted(sumMap(ev, 'campaigns')).map(([k, n]) => [keyName(k), n]) },
    ]);
  },
};

// ---------------------------------------------------------------- actions
const save = async (fn, ok) => { try { if (!S.demo) await fn(); toast(ok); return true; } catch (e) { console.error(e); toast(e.message?.includes('permission') ? 'Your role can\'t change this.' : (e.message || 'Could not save.')); return false; } };
async function act(a, el) {
  const id = el.dataset.id;
  if (a === 'reload') { const tab = S.tab; (NEEDS[tab] || []).forEach(n => delete S.data[n]); if (tab === 'health' || tab === 'settings') loadHealth(); return openTab(tab, true); }
  if (a.startsWith('xlsx-')) return EXPORT[a.slice(5)]?.();
  if (a === 'copy' || a === 'copy-utm') { const t = a === 'copy' ? el.dataset.text : $('utm-out').textContent; try { await navigator.clipboard.writeText(t); toast(`${el.dataset.what || 'Link'} copied.`); } catch { toast(t); } return; }
  if (a === 'refund') {
    if (S.ui.refund !== id) { S.ui.refund = id; return render(); }
    S.ui.refund = null; el.disabled = true;
    try { if (!S.demo) await payApi('/admin/refund', { method: 'POST', body: { order: id } }); toast('Refund sent to Ziina. It reaches the card in 5–10 days.'); delete S.data.orders; return openTab('orders', true); }
    catch (e) { toast(e.message); return render(); }
  }
  if (a === 'replied') { const l = S.data.leads.find(x => x.id === id); if (l && (l.status || 'new') === 'new') { l.status = 'replied'; save(() => updateDoc(doc(db, 'leads', id), { status: 'replied', updatedAt: serverTimestamp() }), 'Marked as replied.').then(render); } return; }
  if (a === 'lead-status') {
    const l = S.data.leads.find(x => x.id === id), v = el.dataset.val;
    if (!l || leadStatus(l) === v) return;
    if (await save(() => updateDoc(doc(db, 'leads', id), { status: v, updatedAt: serverTimestamp() }), `Status saved: ${STATUS_LABEL[v]}.`)) { l.status = v; render(); }
    return;
  }
  if (a === 'save-notes') { const notes = document.querySelector(`[data-notes="${id}"]`).value; const l = S.data.leads.find(x => x.id === id); if (l) l.notes = notes; return save(() => updateDoc(doc(db, 'leads', id), { notes, updatedAt: serverTimestamp() }), 'Notes saved.'); }
  if (a === 'pay-form') { S.ui.payFor = S.ui.payFor === id ? null : id; return render(); }
  if (a === 'close-customer') { S.ui.customer = null; return render(); }
  if (a === 'grant') {
    const pid = $('ops-grant').value, p = prod(pid); el.disabled = true;
    try { if (!S.demo) await payApi('/admin/grant', { method: 'POST', body: { uid: id, productId: pid } }); toast(`${p.title} added to their purchases.`); delete S.data['member_' + id]; return openCustomer(id); }
    catch (e) { toast(e.message); el.disabled = false; return; }
  }
  if (a === 'save-unote') { const note = document.querySelector(`[data-unote="${id}"]`).value; const u = S.data.users.find(x => x.id === id); if (u) u.note = note; return save(() => updateDoc(doc(db, 'users', id), { note }), 'Note saved.'); }
  if (a === 'reply') {
    const box = document.querySelector(`[data-reply="${id}"]`), text = box.value.trim(); if (!text) { box.focus(); return; }
    const [uid, tid] = id.split('/'), t = S.data.tickets.find(x => x.uid === uid && x.id === tid), r = { text, at: new Date(), by: S.user?.email || 'GRIT' };
    if (await save(() => updateDoc(doc(db, 'users', uid, 'tickets', tid), { replies: arrayUnion(r), status: 'Answered', updatedAt: serverTimestamp() }), 'Reply sent. The member sees it in their account.')) { t.replies = [...(t.replies || []), r]; t.status = 'Answered'; render(); }
    return;
  }
  if (a === 'ticket-status') { const [uid, tid] = id.split('/'), t = S.data.tickets.find(x => x.uid === uid && x.id === tid), v = el.dataset.val; if (await save(() => updateDoc(doc(db, 'users', uid, 'tickets', tid), { status: v, updatedAt: serverTimestamp() }), v === 'Closed' ? 'Closed.' : 'Reopened.')) { t.status = v; render(); } return; }
  if (a === 'review-status') {
    const r = S.data.reviews.find(x => x.id === id), v = el.dataset.val, reply = (document.querySelector(`[data-rreply="${id}"]`)?.value || '').trim();
    const data = { status: v, reply, reviewedAt: serverTimestamp(), reviewedBy: S.user?.email || 'GRIT' };
    if (await save(() => updateDoc(doc(db, 'reviews', id), data), v === 'approved' ? 'Approved. It shows on the product page at the next site update.' : 'Review won\'t be shown.')) { Object.assign(r, data, { reviewedAt: new Date() }); render(); }
    return;
  }
  // The site and checkout read a cached copy of the catalog from the payments server; refresh it after a save.
  const refreshSiteCatalog = () => { if (!S.demo) payApi('/admin/catalog-refresh', { method: 'POST' }).catch(() => {}); };
  if (a === 'save-product') {
    const row = document.querySelector(`[data-prow="${id}"]`), p = prod(id);
    const price = row.querySelector('[data-f=price]').value, sale = row.querySelector('[data-f=salePrice]').value, hidden = row.querySelector('[data-f=hidden]').checked;
    if (price === '' || +price < 0 || (sale !== '' && +sale < 0)) { toast('Enter a price of 0 or more.'); return; }
    if (sale !== '' && +sale >= +price) { toast('The sale price should be lower than the price.'); return; }
    if (+price > 0 && +price < 2 || sale !== '' && +sale > 0 && +sale < 2) { toast('Card payments start at $2 (or set 0 for free).'); return; }
    const data = { price: +price, salePrice: sale === '' ? null : +sale, hidden, pass: row.querySelector('[data-f=pass]').checked, updatedAt: serverTimestamp(), updatedBy: S.user?.email || '' };
    if (await save(() => setDoc(doc(db, 'catalog', id), data, { merge: true }), `${p.title} saved. The site shows it within a minute.`)) { S.data.catalog[id] = { ...(S.data.catalog[id] || {}), ...data }; refreshSiteCatalog(); }
    return;
  }
  if (a === 'save-plan') {
    const row = document.querySelector(`[data-plrow="${id}"]`), pl = PLANS.find(x => x.id === id) || LICENCES.find(x => x.id === id);
    const price = +row.querySelector('[data-f=price]').value, selling = row.querySelector('[data-f=selling]').checked;
    if (!(price >= 2)) { toast('Plans start at $2.'); return; }
    const data = { price, ...(pl.soon ? { live: selling } : { hidden: !selling }), updatedAt: serverTimestamp(), updatedBy: S.user?.email || '' };
    if (await save(() => setDoc(doc(db, 'catalog', id), data, { merge: true }), `${pl.title} saved.`)) { S.data.catalog[id] = { ...(S.data.catalog[id] || {}), ...data }; refreshSiteCatalog(); }
    return;
  }
  if (a === 'plan-fix' || a === 'suspend') {
    const [uid, x] = id.split('/'); el.disabled = true;
    try {
      if (!S.demo) await payApi(a === 'suspend' ? '/admin/suspend' : '/admin/membership', { method: 'POST', body: a === 'suspend' ? { uid, suspended: x === 'on' } : { uid, plan: x, action: el.dataset.val, days: 30 } });
      toast(a === 'suspend' ? (x === 'on' ? 'Account on hold.' : 'Account released.') : el.dataset.val === 'end' ? 'Plan ended.' : '30 days added.');
      const u = S.data.users.find(m => m.id === uid); if (u && a === 'suspend') u.suspended = x === 'on';
      delete S.data['member_' + uid]; S.data.memberships = await LOAD.memberships().catch(() => S.data.memberships); return openCustomer(uid);
    } catch (e) { toast(e.message); el.disabled = false; return; }
  }
  if (a === 'dl-me') {
    // Staff download any product for themselves, straight from the store catalogue (not for customers).
    el.disabled = true;
    try {
      if (S.demo) { toast('Demo mode: nothing to download.'); return; }
      const r = await payApi('/download', { method: 'POST', body: { productId: id } });
      if (r.apps) { toast('This is the bundle. Download each app from its own row in this list.'); return; }
      r.files.forEach((f, i) => setTimeout(() => { const l = Object.assign(document.createElement('a'), { href: f.url, download: f.name, rel: 'noopener' }); document.body.append(l); l.click(); l.remove(); }, i * 600));
      toast(r.files.length > 1 ? `Downloading ${r.files.length} files…` : `Downloading ${r.files[0].name}…`);
    } catch (e) { toast(e.message); }
    finally { el.disabled = false; }
    return;
  }
  if (a === 'link-file') {
    const name = prompt(`File name in the downloads bucket, under products/${id}/ (upload it there first with wrangler r2 object put):`);
    if (!name) return;
    try { const r = S.demo ? { files: [{ key: 'x', name, size: '—' }] } : await payApi(`/admin/file/${id}`, { method: 'POST', body: { name } }); S.data.catalog[id] = { ...(S.data.catalog[id] || {}), files: r.files }; toast(`${name} linked. Buyers can download it now.`); render(); }
    catch (e) { toast(e.message); }
    return;
  }
  if (a === 'del-file') {
    if (!confirmTwice(el, 'Confirm remove')) return;
    try { const r = S.demo ? { files: [] } : await payApi(`/admin/file/${id}?key=${encodeURIComponent(el.dataset.key)}`, { method: 'DELETE' }); S.data.catalog[id] = { ...(S.data.catalog[id] || {}), files: r.files }; toast('File removed.'); render(); }
    catch (e) { toast(e.message); }
    return;
  }
  if (a === 'lic') {
    const v = el.dataset.val, k = (S.data.licences || []).find(x => x.keyId === id);
    if ((v === 'revoke' || v === 'release' || v === 'trial-reset') && !confirmTwice(el, v === 'revoke' ? 'Confirm switch off' : v === 'trial-reset' ? 'Confirm: allow another trial' : 'Confirm free')) return;
    let email;
    if (v === 'resend') { email = prompt('Email the key to:', k?.email || ''); if (!email) return; }
    el.disabled = true;
    try {
      if (!S.demo) await payApi('/admin/licence', { method: 'POST', body: { action: v, keyId: id, email } });
      toast({ release: 'Freed. The key can be activated on another computer now.', revoke: 'Switched off. It stops working at its next check.', restore: 'Switched back on.', resend: `Key emailed to ${email}.`, 'trial-reset': 'That computer can start a free trial again with a new account\'s key.' }[v]);
      S.data.licences = await LOAD.licences().catch(() => S.data.licences); return render();
    } catch (e) { toast(e.message); el.disabled = false; return; }
  }
  if (a === 'check-links') return checkLinks();
  if (a === 'mode') {
    if (!S.ui.modeConfirm) { S.ui.modeConfirm = true; return render(); }
    S.ui.modeConfirm = false; const live = !S.data.config.payments.live;
    if (await save(() => setDoc(doc(db, 'config', 'payments'), { live, changedBy: S.user?.email || '', changedAt: serverTimestamp() }, { merge: true }), live ? 'Live payments are on. Real cards are charged from now.' : 'Back to test payments.')) S.data.config.payments.live = live;
    render(); loadHealth(); return;
  }
  if (a === 'summary') { el.disabled = true; try { if (!S.demo) await payApi('/admin/summary', { method: 'POST', body: { period: el.dataset.val } }); toast('Summary sent to hello@grittech.io.'); } catch (e) { toast(e.message); } el.disabled = false; return; }
  if (a === 'remove-member') {
    if (S.ui.removing !== id) { S.ui.removing = id; return render(); }
    S.ui.removing = null;
    if (await save(() => deleteDoc(doc(db, 'team', id)), `${id} no longer has access.`)) S.data.team = S.data.team.filter(t => t.id !== id);
    return render();
  }
}
function confirmTwice(el, label) { if (el.dataset.armed) return true; el.dataset.armed = '1'; el.textContent = label; setTimeout(() => { delete el.dataset.armed; el.textContent = '✕'; }, 4000); return false; }

async function change(el) {
  const k = el.dataset.change, id = el.dataset.id;
  if (k === 'lead-status') { const l = S.data.leads.find(x => x.id === id); if (await save(() => updateDoc(doc(db, 'leads', id), { status: el.value, updatedAt: serverTimestamp() }), 'Status saved.')) { l.status = el.value; render(); } }
  if (k === 'plan') { const u = S.data.users.find(x => x.id === id); if (await save(() => updateDoc(doc(db, 'users', id), { plan: el.value }), `Plan changed to ${el.value === 'pro' ? 'Academy Pro' : 'Free'}.`)) { u.plan = el.value; render(); } }
  if (k === 'alert') { const v = el.checked; if (await save(() => setDoc(doc(db, 'config', 'alerts'), { [el.dataset.key]: v }, { merge: true }), 'Alerts saved.')) S.data.config.alerts[el.dataset.key] = v; }
  if (k === 'role') { if (await save(() => updateDoc(doc(db, 'team', id), { role: el.value }), 'Role changed.')) S.data.team.find(t => t.id === id).role = el.value; }
}

async function upload(input) {
  const f = input.files?.[0], id = input.dataset.upload; if (!f) return;
  if (f.size > 95 * 1048576) { toast('Files up to 95 MB. Split bigger downloads into parts.'); return; }
  toast(`Uploading ${f.name}…`);
  try {
    const r = S.demo ? { files: [{ key: 'x', name: f.name, size: `${(f.size / 1048576).toFixed(1)} MB` }] }
      : await payApi(`/admin/file/${id}?name=${encodeURIComponent(f.name)}`, { method: 'PUT', raw: f, headers: { 'content-type': f.type || 'application/octet-stream' } });
    S.data.catalog[id] = { ...(S.data.catalog[id] || {}), files: r.files };
    toast(`${f.name} uploaded. Buyers can download it now.`); render();
  } catch (e) { toast(e.message); }
}

function utm() {
  const f = $('utm-form'); if (!f) return;
  const v = n => f.elements[n].value.trim().toLowerCase().replace(/\s+/g, '-');
  const u = new URL(f.elements.page.value, 'https://grittech.io');
  [['utm_source', v('source')], ['utm_medium', v('medium')], ['utm_campaign', v('campaign')]].forEach(([k, x]) => x && u.searchParams.set(k, x));
  $('utm-out').textContent = u.toString();
}

// ---------------------------------------------------------------- boot
export function initOps({ user, role, toast: _t, demo = false }) {
  Object.assign(S, { user, role, demo });
  const allowed = ACCESS[role];
  document.querySelectorAll('#ad-tabs [data-tab]').forEach(b => { b.hidden = !!allowed && !allowed.includes(b.dataset.tab); });
  const dash = $('v-dash');
  dash.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t && t.closest('#ad-tabs')) return openTab(t.dataset.tab);
    const s = e.target.closest('[data-set]'); if (s) { S.ui[s.dataset.set] = s.dataset.val; return render(); }
    const r = e.target.closest('tr[data-open]'); if (r) return openCustomer(r.dataset.open);
    const a = e.target.closest('[data-act]'); if (a) { if (a.tagName !== 'A') e.preventDefault(); act(a.dataset.act, a); }
  });
  dash.addEventListener('keydown', e => { const r = e.target.closest?.('tr[data-open]'); if (r && e.key === 'Enter') openCustomer(r.dataset.open); });
  dash.addEventListener('input', e => { const k = e.target.dataset?.input; if (k) { S.ui[k] = e.target.value; render(); } if (e.target.closest('#utm-form')) utm(); });
  dash.addEventListener('change', e => { if (e.target.dataset?.change) change(e.target); if (e.target.dataset?.upload) upload(e.target); if (e.target.closest('#utm-form')) utm(); });
  dash.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target;
    if (f.dataset.payform) {
      const l = S.data.leads.find(x => x.id === f.dataset.payform), out = f.querySelector('[data-payresult]'), b = f.querySelector('[type=submit]');
      b.disabled = true; out.textContent = 'Creating…';
      try {
        const r = S.demo ? { url: 'https://pay.ziina.com/demo', order: 'G261205-DEMO0000', test: true } : await payApi('/admin/payment-link', { method: 'POST', body: { email: l.email, name: l.name, title: f.elements.title.value, amount: f.elements.amount.value, leadId: l.id } });
        const body = `Hi ${(l.name || '').split(' ')[0] || 'there'},\n\nHere is the secure payment link for ${f.elements.title.value} ($${f.elements.amount.value} USD):\n${r.url}\n\nYou can pay by card, Apple Pay or Google Pay.\n\nThanks,\nGRIT Technologies`;
        out.innerHTML = `<span class="block mb-2 text-softWhite/85">Link ready${r.test ? ' (test mode: no real charge)' : ''} · order ${esc(r.order)}</span><div class="flex flex-wrap gap-2"><code class="mt-well px-2 py-1 text-xs break-all">${esc(r.url)}</code>${btn('copy', 'Copy link', '', `data-text="${esc(r.url)}"`)}<a class="mt-btn mt-btn--sm mt-btn--primary" href="${mailto(l.email, `Payment link — ${f.elements.title.value}`, body)}">Email it</a></div>`;
        l.status = 'quoted'; badges();
      } catch (err) { out.textContent = err.message; }
      b.disabled = false;
    }
    if (f.id === 'lic-make' || f.id === 'lic-import') {
      const b = f.querySelector('[type=submit]'); b.disabled = true;
      try {
        const body = f.id === 'lic-make'
          ? { action: 'make', edition: f.elements.edition.value, days: f.elements.days.value, count: f.elements.count.value, name: f.elements.name.value, email: f.elements.email.value, note: f.elements.note.value, send: f.elements.send.checked }
          : { action: 'import', text: f.elements.text.value, note: f.elements.note.value };
        const r = S.demo ? { keys: [] } : await payApi('/admin/licence', { method: 'POST', body });
        if (f.id === 'lic-make') { S.ui.made = r.keys; toast(`${r.keys.length} key${r.keys.length === 1 ? '' : 's'} made${body.email && body.send && r.keys.length === 1 ? ` and emailed to ${body.email}` : ''}.`); }
        else toast(`${r.added} added${r.known ? `, ${r.known} already here` : ''}${r.bad ? `, ${r.bad} not valid` : ''}.`);
        S.data.licences = await LOAD.licences().catch(() => S.data.licences); render();
      } catch (err) { toast(err.message); b.disabled = false; }
      return;
    }
    if (f.id === 'team-form') {
      const email = f.elements.email.value.trim().toLowerCase(), data = { role: f.elements.role.value, name: f.elements.name.value.trim(), addedAt: serverTimestamp(), addedBy: S.user?.email || '' };
      if (/@grittech\.io$/.test(email)) { toast('@grittech.io accounts are already owners.'); return; }
      if (await save(() => setDoc(doc(db, 'team', email), data), `${email} added as ${data.role}. Ask them to create a GRIT account with this email and verify it.`)) { S.data.team = [...S.data.team.filter(t => t.id !== email), { id: email, ...data, addedAt: new Date() }]; render(); }
    }
  });
  addEventListener('grit-range', () => { if (S.tab !== 'overview') render(); });
  loadHealth();
  // Badges for the inbox tabs.
  const pre = [...(!allowed || allowed.includes('enquiries') ? ['leads'] : []), ...(!allowed || allowed.includes('support') ? ['tickets'] : []), ...(!allowed || allowed.includes('reviews') ? ['reviews'] : [])];
  need(pre).then(badges);
  const start = location.hash.slice(1);
  if (start && VIEW[start]) openTab(start);
}

// ---------------------------------------------------------------- sample data (?demo)
const DEMO = (() => {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ago = d => new Date(Date.now() - d * 864e5);
  const names = ['Aisha Rahman', 'Omar Khalid', 'Nimal Perera', 'Sara Ahmed', 'Rohan Mehta', 'Fatima Noor', 'Kasun Silva', 'Layla Hassan'];
  const users = names.map((n, i) => ({ id: 'u' + i, name: n, email: n.toLowerCase().replace(' ', '.') + '@example.com', plan: i === 3 ? 'pro' : 'free', createdAt: ago(i * 4 + 1) }));
  const sellable = PRODUCTS.filter(p => !p.placeholder && p.price > 0);
  const orders = Array.from({ length: 26 }, (_, i) => {
    const u = users[i % users.length], p = sellable[Math.floor(rnd() * sellable.length)], status = i === 3 ? 'refunded' : i === 5 ? 'pending' : i === 8 ? 'failed' : 'paid';
    return { id: `G2612${String(5 - (i % 5)).padStart(2, '0')}-DEMO${String(i).padStart(4, '0')}`, uid: u.id, email: u.email, name: u.name, items: [{ id: p.id, title: p.title, price: Math.round(p.price * 100) }],
      amount: Math.round(p.price * 100), refunded: status === 'refunded' ? Math.round(p.price * 100) : 0, status, kind: 'store', intentId: 'pi_demo', createdAt: ago(i * 1.1), paidAt: status === 'paid' || status === 'refunded' ? ago(i * 1.1) : null };
  });
  orders.splice(2, 0, { id: 'G261203-DEMOSERV', email: 'hello@cafe-luna.ae', name: 'Cafe Luna', items: [{ id: 'service', title: 'Website project — deposit', price: 75000 }], amount: 75000, status: 'paid', kind: 'service', createdAt: ago(2), paidAt: ago(2) });
  const leads = [
    { id: 'b1', kind: 'waitlist', name: 'Ishara Silva', email: 'ishara@example.com', topic: 'Dead Ceylon beta: Android', need: 'Phone model: Galaxy S23 · Memory: 8 GB', details: 'Channel: youtube.com/@example', createdAt: ago(0.2) },
    { id: 'b2', kind: 'waitlist', name: 'Omar Khan', email: 'omar@example.com', topic: 'Dead Ceylon beta: PC', need: 'Graphics card: RTX 3060 · Memory: 16 GB', createdAt: ago(0.4) },
    { id: 'b3', kind: 'waitlist', name: 'Ishara Silva', email: 'ishara@example.com', topic: 'Dead Ceylon beta: PC', createdAt: ago(0.5) },
    { id: 'l4', kind: 'enquiry', name: 'Hana Yusuf', email: 'hana@bloomclinic.ae', topic: 'Website revamp · Growth', need: 'Website', path: 'Revamp existing website', details: "Current site / product: bloomclinic.ae · What isn't working: Slow, Not mobile-friendly · Business type: Clinic or healthcare", timeline: '1–2 months', budget: 'Growth · $499', reply_via: 'Phone or WhatsApp call', reply_time: 'Weekdays after 4pm', phone: '+971 50 123 4567', source: 'instagram · december-websites', enquiry_id: 'demo4', page: '/services/websites/',
      message: "Need: Website\nStarting point: Revamp existing website\nCurrent site / product: bloomclinic.ae\nWhat isn't working: Slow, Not mobile-friendly\nBusiness type: Clinic or healthcare\nTimeline: 1–2 months\nPackage: Growth · $499\nPhone / WhatsApp: +971 50 123 4567\nReply via: Phone or WhatsApp call (Weekdays after 4pm)\n\nMessage:\nWe want online booking for two doctors.", status: 'new', createdAt: ago(0.05) },
    { id: 'l4b', kind: 'enquiry', name: 'Hana Yusuf', email: 'hana@bloomclinic.ae', topic: 'Website revamp · Growth', need: 'Website', path: 'Revamp existing website', timeline: '1–2 months', budget: 'Growth · $499', message: 'Need: Website', status: 'new', createdAt: ago(0.05 + 3 / 1440) },
    { id: 'l5', kind: 'enquiry', name: 'Yusuf Ali', email: 'yusuf@fitloop.app', topic: 'Mobile app · New idea', need: 'Mobile app', path: 'New idea', details: 'Main pages / features: User accounts, Payments · Platforms: Both', timeline: '3+ months', budget: '$5,000+', reply_via: 'Google Meet', reply_time: 'Sunday morning', source: 'google.com', enquiry_id: 'demo5', page: '/',
      message: 'Need: Mobile app\nStarting point: New idea\nMain pages / features: User accounts, Payments\nPlatforms: Both\nTimeline: 3+ months\nBudget: $5,000+\nReply via: Google Meet (Sunday morning)', status: 'quoted', notes: 'Proposal v1 sent 14 Dec.', createdAt: ago(1.2) },
    { id: 'l6', kind: 'enquiry', name: 'Dana Kareem', email: 'dana@studio-k.com', topic: 'New website · Launch', need: 'Website', path: 'New build', timeline: 'ASAP', budget: 'Launch · $99', reply_via: 'Email', source: 'direct', enquiry_id: 'demo6', page: '/',
      message: 'Need: Website\nStarting point: New build\nBusiness type: Creative or portfolio\nTimeline: ASAP\nPackage: Launch · $99\nReply via: Email', status: 'replied', createdAt: ago(0.8) },
    { id: 'l1', kind: 'enquiry', name: 'Cafe Luna', email: 'hello@cafe-luna.ae', topic: 'Start a project', need: 'Website', timeline: 'This month', message: 'We need a new site with online ordering for our two branches.', status: 'paid', createdAt: ago(5) },
    { id: 'l2', kind: 'enquiry', name: 'Rami Haddad', email: 'rami@haddad-realty.com', topic: 'Start a project', need: 'Website + AI', timeline: '1–3 months', message: 'Real estate site with WhatsApp bot for leads.', status: 'new', createdAt: ago(0.4) },
    { id: 'l3', kind: 'contact', name: 'Priya Nair', email: 'priya@example.com', topic: 'Mobile app', message: 'How much for a booking app for a salon?', status: 'replied', notes: 'Sent the app pricing PDF.', createdAt: ago(1.5) },
  ];
  const tickets = [{ id: 't1', uid: 'u1', subject: 'A Market purchase', message: 'How do I change the colours in the Atlas theme?', status: 'Open', createdAt: ago(0.6) },
    { id: 't2', uid: 'u2', subject: 'Billing', message: 'Can I get an invoice with my company name?', status: 'Answered', replies: [{ text: 'Sure, sent to your email.', at: ago(1), by: 'hello@grittech.io' }], createdAt: ago(2) }];
  const reviews = [
    { id: 'u3__atlas-travel', uid: 'u3', productId: 'atlas-travel', rating: 5, title: 'Had our visa site live in a weekend', text: 'Clean code and the booking section was exactly what we needed. Changing the colours took ten minutes.', name: 'Sara A.', status: 'pending', createdAt: ago(0.3), updatedAt: ago(0.3) },
    { id: 'u1__grit-ui-bundle', uid: 'u1', productId: 'grit-ui-bundle', rating: 4, title: 'Saves a lot of time', text: 'Great set of components. I would love a few more dashboard charts in the next update.', name: 'Omar K.', status: 'approved', reply: 'Thanks Omar, more charts are coming in 1.2.', createdAt: ago(4), updatedAt: ago(4) }];
  const events = {};
  days(180).forEach((k, i) => {
    const v = Math.round((6 + i * 0.12) * (0.7 + rnd() * 0.6));
    const views = {}, carts = {}; sellable.forEach((p, j) => { const n = Math.round(v * (0.9 - j * 0.12) * (0.6 + rnd() * 0.8)); if (n > 0) views[p.id] = n; const c = Math.round(n * 0.12 * rnd()); if (c) carts[p.id] = c; });
    const pv = Object.values(views).reduce((s, n) => s + n, 0), ca = Object.values(carts).reduce((s, n) => s + n, 0);
    events[k] = { funnel: { product_view: pv, add_to_cart: ca, begin_checkout: Math.round(ca * 0.6) }, payment_page: Math.round(ca * 0.5), orders: Math.round(ca * 0.35), views, carts,
      sold: { 'grit-ui-bundle': Math.round(rnd() * 2) }, earned: { 'grit-ui-bundle': Math.round(rnd() * 2) * 1900 },
      searches: rnd() > 0.5 ? { 'restaurant': 1, 'dashboard': rnd() > 0.6 ? 1 : 0, 'gym_theme': rnd() > 0.7 ? 1 : 0 } : {}, nohits: rnd() > 0.7 ? { gym_theme: 1 } : {},
      campaigns: rnd() > 0.6 ? { 'december-themes': Math.round(rnd() * 5) } : {}, errors: rnd() > 0.9 ? { home: 1 } : {}, slow: rnd() > 0.85 ? { 'market~website-themes': 1 } : {} };
  });
  return {
    orders: () => orders, users: () => users, leads: () => leads, tickets: () => tickets, events: () => events, reviews: () => reviews,
    memberships: () => [
      { id: 'u1__founders-pass', uid: 'u1', plan: 'founders-pass', kind: 'monthly', status: 'active', price: 49, anchor: ago(9), paidUntil: new Date(Date.now() + 21 * 864e5) },
      { id: 'u3__noob-to-nerd', uid: 'u3', plan: 'noob-to-nerd', kind: 'monthly', status: 'active', anchor: ago(12), paidUntil: ago(-18) },
      { id: 'u5__noob-to-nerd', uid: 'u5', plan: 'noob-to-nerd', kind: 'monthly', status: 'cancelled', anchor: ago(25), paidUntil: ago(-5) },
    ],
    catalog: () => ({ 'grit-ui-bundle': { files: [{ key: 'products/grit-ui-bundle/grit-ui-bundle-v1.zip', name: 'grit-ui-bundle-v1.zip', size: '48.2 MB' }] }, 'ember-restaurant': { salePrice: 7.99, files: [{ key: 'k', name: 'ember-salt-theme.zip', size: '12.4 MB' }] } }),
    config: () => ({ alerts: { newOrder: true, daily: true, weekly: true }, payments: { live: false } }),
    team: () => [{ id: 'sales@example.com', name: 'Sales helper', role: 'sales', addedAt: ago(3) }],
    licences: () => [
      { keyId: '8872CDE7', key: 'GRIT-04102-0AR06-S8GWP-DEMO1', edition: 'Standard', status: 'active', email: 'sara@example.com', name: 'Sara Khan', orderId: 'G261210-7QX2M4KD', issuedAt: ago(1), device: { name: 'Sara’s MacBook Air', os: 'macOS 15', app: '0.9.3', lastSeen: ago(0.1) } },
      { keyId: '2DEC9982', key: 'GRIT-04102-0AR06-S2VV4-DEMO2', edition: 'Beta', expires: '2027-03-11', status: 'unused', note: 'beta testers', issuedAt: ago(2) },
      { keyId: 'F8781946', key: 'GRIT-041G2-0AR00-0FGY0-DEMO3', edition: 'Standard', status: 'revoked', email: 'refund@example.com', name: 'Omar Ali', orderId: 'G261208-AB12CD34', issuedAt: ago(4) },
    ],
    member: n => n === 'purchases' ? [{ title: 'GRIT UI Bundle', price: 19, purchasedAt: ago(3) }] : n === 'downloads' ? [{ file: 'grit-ui-bundle-v1.zip', downloadedAt: ago(2) }] : [],
  };
})();
