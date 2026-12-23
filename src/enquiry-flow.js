// Guided enquiry flow ("Start a project"), shared by every page: one question per screen, big tap-friendly cards,
// Back, a progress bar, a summary to check, and an optional message box at the end. Replaces the old plain forms.
//
// Inline:  <div data-enquiry-flow data-need="website"></div>  (mounted automatically when this module loads;
//          the controller is on the element as el.enquiry: el.enquiry.set({ budget: 'growth' }))
// Dialog:  window.gritEnquiry.open({ need: 'app' })  (homepage "Start a Project", nav, footer, /?start=… links)
//
// Saved with window.saveLead (src/track.js) as kind 'enquiry' with structured fields (need, path, details, timeline,
// budget, reply_via, reply_time, phone, source, enquiry_id) plus a readable `message` and a short `topic`.
// Website package names and prices mirror PACKAGES / CARE in scripts/websites-page.mjs: change them together.

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ico = (id, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${id}"/></svg>`;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2)).replace(/-/g, '');

// ---- Questions ---------------------------------------------------------------------------------------------------
const NEEDS = [
  ['website', 'Website', 'i-web', 'A new website, or a revamp of the one you have.'],
  ['webapp', 'Web app / platform', 'i-file', 'Client portals, dashboards, booking, SaaS.'],
  ['app', 'Mobile app', 'i-app', 'iOS, Android or both.'],
  ['game', 'Game', 'i-game', 'Arcade, racing, brand or 3D.'],
  ['ai', 'AI automation', 'i-auto', 'Agents, assistants and workflows that do the work.'],
  ['creative', 'Creative / video', 'i-play', 'AI product shoots, video ads, avatars.'],
  ['unsure', 'Not sure yet', 'i-search', "Tell us the goal, we'll suggest the build."],
];
const needOf = k => NEEDS.find(n => n[0] === k);

// Step 2 per need: [key, card text, label saved as `path`]
const STARTS = {
  website: [['revamp', 'I already have a website and need a revamp', 'Revamp existing website'], ['new', "I'm starting from scratch", 'New build']],
  creative: [['existing', 'I have a brand and products to promote', 'Existing brand'], ['new', "I'm launching something new", 'New launch']],
  game: [['new', 'I have a game idea', 'New game idea'], ['existing', 'I have a brand or campaign to promote', 'Brand or campaign'], ['improve', 'I have a game that needs work', 'Existing game']],
  unsure: [['existing', 'I already have a website or app', 'Existing website or app'], ['new', "I don't have one, I'm starting from the beginning", 'Starting from scratch']],
  other: [['existing', 'I have an existing product', 'Existing product'], ['new', 'New idea', 'New idea']],
};
const startsFor = need => STARTS[need] || STARTS.other;

const ISSUES = ['Slow', 'Outdated design', 'Not mobile-friendly', 'No bookings or payments', 'Hard to update', 'Other'];
const BIZ = ['Restaurant or café', 'Retail or online shop', 'Clinic or healthcare', 'Beauty or wellness', 'Real estate', 'Professional services', 'Education or training', 'Hospitality or travel', 'Creative or portfolio', 'Startup or tech', 'Other'];
const WEB_FEATURES = ['Booking', 'Shop', 'Blog', 'Contact form', 'Client portal', 'Gallery', 'Multilingual'];
const APP_FEATURES = ['User accounts', 'Client portal', 'Dashboards & reports', 'Booking', 'Payments', 'Integrations / APIs', 'Admin panel'];
const PLATFORMS = ['iOS', 'Android', 'Both', 'Not sure'];
const GAME_TYPES = ['Arcade', 'Racing', 'Promotional', '3D action', 'Open world', 'Sports or multiplayer'];
const GAME_WHERE = ['In the browser', 'iPhone and Android', 'Both', 'Not sure'];
const CREATIVE = [['shoot', 'Ad visuals / product shoot'], ['video', 'Video ad'], ['motion', 'Motion graphics'], ['avatar', 'AI avatar'], ['engine', 'Monthly content engine']];

const TIMELINES = ['ASAP', '1–2 months', '3+ months', 'Just exploring'];
const BUDGETS = [['u500', 'Under $500'], ['500', '$500 – $1,500'], ['1500', '$1,500 – $5,000'], ['5000', '$5,000+'], ['unsure', 'Not sure yet']];
const PACKAGES = [['launch', 'Launch', '$99'], ['growth', 'Growth', '$499'], ['professional', 'Professional', '$1,499'], ['enterprise', 'Enterprise', 'from $4,999'], ['unsure', 'Not sure yet', '']];
const CARE = [['', 'No care plan / later', ''], ['essential', 'Essential', '$19/month'], ['business', 'Business', '$49/month'], ['creative', 'Creative', '$99/month'], ['partner', 'Growth Partner', '$199/month']];
const REPLY = [['email', 'Email', 'i-mail'], ['meet', 'Google Meet', 'i-globe'], ['zoom', 'Zoom', 'i-globe'], ['call', 'Phone or WhatsApp call', 'i-phone']];

const TOTAL = 6;
const TITLES = ['What do you need?', 'Where are you starting?', 'A few details', 'Timeline and budget', 'How should we reach you?', 'Anything else?'];

// Old links: /?start=web|app|game|saas|nyra|ai|creative|other
const START_KEYS = { web: 'website', website: 'website', app: 'app', saas: 'webapp', webapp: 'webapp', game: 'game', nyra: 'ai', ai: 'ai', creative: 'creative', other: 'unsure', unsure: 'unsure' };

// Where the visitor came from: utm_source (+ campaign) or the referring site, remembered for this visit.
function source() {
  const q = new URLSearchParams(location.search);
  let s = '';
  if (q.get('utm_source')) s = q.get('utm_source').toLowerCase() + (q.get('utm_campaign') ? ` · ${q.get('utm_campaign')}` : '');
  else {
    try { const h = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, '') : ''; if (h && !/grittech/.test(h)) s = h; } catch { /* bad referrer */ }
  }
  try {
    if (s) sessionStorage.setItem('grit-src', s);
    else s = sessionStorage.getItem('grit-src') || '';
  } catch { /* storage blocked */ }
  return (s || 'direct').slice(0, 200);
}
source(); // remember the landing source before the visitor clicks around

// ---- One flow ----------------------------------------------------------------------------------------------------
export function mountEnquiryFlow(root, opts = {}) {
  const blank = () => ({ need: '', path: '', url: '', issues: [], biz: '', features: [], platforms: '', process: '', creative: [], link: '',
    timeline: '', budget: '', care: '', name: '', email: '', phone: '', reply: 'email', when: '', note: '', order: '', ref: '', extra: '' });
  let a = blank(), step = 1, sending = false, id = newId();
  const label = opts.label || 'Start a project';
  const uid = 'eq' + Math.random().toString(36).slice(2, 8);

  root.classList.add('eq');
  root.innerHTML = `
    <form class="eq__form" novalidate aria-label="${esc(label)}">
      <div class="eq__top">
        <button type="button" class="eq__back" data-eq-back><span aria-hidden="true">←</span> Back</button>
        <span class="eq__count" data-eq-count></span>
      </div>
      <div class="eq__bar mt-meter" role="progressbar" aria-label="Progress" aria-valuemin="1" aria-valuemax="${TOTAL}" data-eq-bar><span></span></div>
      <div class="eq__step" data-eq-step></div>
      <input type="text" name="company_website" class="eq__hp" tabindex="-1" autocomplete="off" aria-hidden="true" />
      <p class="eq__err" data-eq-err role="alert" hidden></p>
      <div class="eq__nav" data-eq-nav>
        <button type="button" class="eq__skip" data-eq-skip>Skip this step</button>
        <button type="submit" class="mt-btn mt-btn--primary eq__next" data-eq-next>Continue →</button>
      </div>
    </form>
    <div class="eq__done" data-eq-done hidden tabindex="-1">
      <span class="mt-key !w-14 text-industrialLime">${ico('i-check', '')}</span>
      <h3 class="eq__title">Thank you<span data-eq-done-name></span>.</h3>
      <p class="text-softWhite/75" data-eq-done-line>We have your enquiry and will reply by email within 24 hours.</p>
      <button type="button" class="mt-btn mt-btn--sm" data-eq-again>Start another enquiry</button>
    </div>`;
  const $ = s => root.querySelector(s);
  const form = $('form'), body = $('[data-eq-step]'), err = $('[data-eq-err]'), next = $('[data-eq-next]'), skip = $('[data-eq-skip]'), back = $('[data-eq-back]');

  // -- building blocks
  const card = (group, key, text, sub = '', icon = '') => `<button type="button" class="eq-card" data-pick="${group}" data-val="${esc(key)}" aria-pressed="${a[group] === key}">
      ${icon ? `<span class="mt-key !w-11 shrink-0 eq-card__ico">${ico(icon, '')}</span>` : ''}<span class="eq-card__txt"><b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="eq-card__go" aria-hidden="true">→</span></button>`;
  const chips = (group, items, title, multi) => {
    const hid = `${uid}-${group}`;
    return `<div class="eq-field"><span class="mt-label block mb-2" id="${hid}">${esc(title)}${multi ? ' <i>(pick any)</i>' : ''}</span>
      <div class="eq-chips" role="group" aria-labelledby="${hid}">${items.map(it => {
        const [k, t] = Array.isArray(it) ? it : [it, it];
        const on = multi ? a[group].includes(k) : a[group] === k;
        return `<button type="button" class="eq-chip" data-chip="${group}" data-val="${esc(k)}" data-multi="${multi ? 1 : 0}" aria-pressed="${on}">${esc(t)}</button>`;
      }).join('')}</div></div>`;
  };
  const input = (key, title, attrs = '', ph = '') => `<div class="eq-field"><label for="${uid}-${key}" class="mt-label block mb-2">${title}</label>
      <input id="${uid}-${key}" data-in="${key}" class="mt-input" value="${esc(a[key])}" placeholder="${esc(ph)}" ${attrs} /></div>`;

  // -- labels
  const pathLabel = () => (startsFor(a.need).find(s => s[0] === a.path) || [])[2] || '';
  const pkg = () => PACKAGES.find(p => p[0] === a.budget);
  const budgetLabel = () => {
    if (!a.budget) return '';
    if (a.need === 'website') { const p = pkg(); return p ? (p[2] ? `${p[1]} · ${p[2]}` : p[1]) : ''; }
    return (BUDGETS.find(b => b[0] === a.budget) || [])[1] || '';
  };
  const careLabel = () => { const c = CARE.find(x => x[0] === a.care && x[0]); return c ? `${c[1]} (${c[2]})` : ''; };
  const replyLabel = () => (REPLY.find(r => r[0] === a.reply) || REPLY[0])[1];
  const creativeLabel = () => CREATIVE.filter(c => a.creative.includes(c[0])).map(c => c[1]).join(', ');
  const details = () => {
    const d = [];
    const n = a.need;
    if (a.url && (a.path === 'revamp' || a.path === 'existing')) d.push(['Current site / product', a.url]);
    if (n === 'website' && a.path === 'revamp' && a.issues.length) d.push(["What isn't working", a.issues.join(', ')]);
    if (a.biz) d.push(['Business type', a.biz]);
    if (a.features.length) d.push([n === 'game' ? 'Kind of game' : 'Main pages / features', a.features.join(', ')]);
    if ((n === 'app' || n === 'game') && a.platforms) d.push(['Platforms', a.platforms]);
    if (n === 'ai' && a.process) d.push(['Process to automate', a.process]);
    if (n === 'creative' && a.creative.length) d.push(['Creative type', creativeLabel()]);
    if (n === 'creative' && a.link) d.push(['Product photos / link', a.link]);
    if (a.order) d.push(['Order', a.order]);
    if (n === 'website' && careLabel()) d.push(['Care plan', careLabel()]);
    if (a.ref) d.push(['Style reference', a.ref]);
    if (a.extra) d.push(['Interested in', a.extra]);
    return d;
  };
  const topic = () => {
    const n = a.need;
    let t = n === 'website' ? (a.path === 'revamp' ? 'Website revamp' : a.path === 'new' ? 'New website' : 'Website')
      : (needOf(n)?.[1] || 'Enquiry') + (a.path ? ` · ${pathLabel()}` : '');
    if (n === 'website' && pkg() && a.budget !== 'unsure') t += ` · ${pkg()[1]}`;
    if (n === 'creative' && a.order) t += ' · Order builder';
    if (a.extra) t += ` · ${a.extra}`;
    return t.slice(0, 200);
  };
  const summary = () => [
    ['Need', needOf(a.need)?.[1], 1], ['Starting point', pathLabel(), 2],
    ...details().map(([k, v]) => [k, v, 3]),
    ['Timeline', a.timeline, 4], [a.need === 'website' ? 'Package' : 'Budget', budgetLabel(), 4],
    ['Name', a.name, 5], ['Email', a.email, 5], ['Phone / WhatsApp', a.phone, 5],
    ['Reply via', replyLabel() + (a.when ? ` (${a.when})` : ''), 5],
  ].filter(r => r[1]);
  const plain = () => {
    const lines = summary().filter(([k]) => !['Name', 'Email'].includes(k)).map(([k, v]) => `${k}: ${v}`);
    if (a.note.trim()) lines.push('', 'Message:', a.note.trim());
    return lines.join('\n').slice(0, 4000);
  };

  // -- screens
  const screens = {
    1: () => `<div class="eq-cards eq-cards--grid">${NEEDS.map(([k, t, i, s]) => card('need', k, t, s, i)).join('')}</div>`,
    2: () => `<div class="eq-cards">${startsFor(a.need).map(([k, t]) => card('path', k, t)).join('')}</div>`,
    3: () => {
      const n = a.need, have = a.path === 'revamp' || a.path === 'existing';
      if (n === 'website' && a.path === 'revamp') return input('url', 'Your current website <i>(optional)</i>', 'type="text" inputmode="url" autocomplete="url" maxlength="300"', 'yourbusiness.com') + chips('issues', ISSUES, "What isn't working?", true);
      if (n === 'website') return chips('biz', BIZ, 'Type of business') + chips('features', WEB_FEATURES, 'Main pages or features', true);
      if (n === 'webapp') return (have ? input('url', 'Link to it <i>(optional)</i>', 'type="text" inputmode="url" maxlength="300"', 'app.yourbusiness.com') : '') + chips('features', APP_FEATURES, 'What should it do?', true);
      if (n === 'app') return chips('platforms', PLATFORMS, 'Which platforms?') + (have ? input('url', 'Link to the app or website <i>(optional)</i>', 'type="text" inputmode="url" maxlength="300"') : '');
      if (n === 'game') return chips('features', GAME_TYPES, 'What kind of game?', true) + chips('platforms', GAME_WHERE, 'Where should people play it?') + (have ? input('url', 'Your website or brand page <i>(optional)</i>', 'type="text" inputmode="url" maxlength="300"') : '');
      if (n === 'ai') return input('process', 'What process should we automate?', 'type="text" maxlength="300"', 'e.g. answering WhatsApp enquiries, sorting invoices');
      if (n === 'creative') return chips('creative', CREATIVE, 'What do you need?', true) + input('link', 'Link to your product or photos <i>(optional)</i>', 'type="text" inputmode="url" maxlength="300"', 'Google Drive, Instagram or your website');
      return chips('biz', BIZ, 'Type of business') + (have ? input('url', 'Your website or app <i>(optional)</i>', 'type="text" inputmode="url" maxlength="300"') : '');
    },
    4: () => chips('timeline', TIMELINES, 'When do you want to start?') + (a.need === 'website'
      ? chips('budget', PACKAGES.map(([k, t, p]) => [k, p ? `${t} · ${p}` : t]), 'Package') + `<p class="eq-hint">One-time prices. <a href="/services/websites/#packages">See what each package includes</a>.</p>` + chips('care', CARE.map(([k, t, p]) => [k, p ? `${t} · ${p}` : t]), 'Monthly care plan')
      : chips('budget', BUDGETS, 'Budget range')),
    5: () => `<div class="eq-grid">${input('name', 'Name *', 'type="text" required autocomplete="name" maxlength="120"', 'Your name')}
        ${input('email', 'Email *', 'type="email" required autocomplete="email" maxlength="200"', 'you@business.com')}</div>
        ${input('phone', 'WhatsApp / phone <i>(optional)</i>', 'type="tel" autocomplete="tel" maxlength="40"', '+971 …')}
        <div class="eq-field"><span class="mt-label block mb-2" id="${uid}-reply">How should we reply?</span>
          <div class="eq-chips eq-chips--reply" role="group" aria-labelledby="${uid}-reply">${REPLY.map(([k, t, i]) => `<button type="button" class="eq-chip" data-chip="reply" data-val="${k}" data-multi="0" aria-pressed="${a.reply === k}">${ico(i)}${esc(t)}</button>`).join('')}</div></div>
        ${input('when', 'Best time to reach you <i>(optional)</i>', 'type="text" maxlength="120"', 'e.g. weekdays after 4pm, Dubai time')}`,
    6: () => `<dl class="eq-sum">${summary().map(([k, v, s]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd><button type="button" class="eq-sum__edit" data-eq-goto="${s}" aria-label="Edit ${esc(k)}">Edit</button></div>`).join('')}</dl>
        <div class="eq-field"><label for="${uid}-note" class="mt-label block mb-2">Anything else? <i>(optional)</i></label>
          <textarea id="${uid}-note" data-in="note" rows="4" maxlength="3000" class="mt-input" placeholder="Links you like, goals, questions, anything that helps.">${esc(a.note)}</textarea></div>`,
  };

  function show(n, focus = true) {
    step = n;
    err.hidden = true;
    body.innerHTML = `<h3 class="eq__title" tabindex="-1" data-eq-title>${esc(TITLES[n - 1])}</h3>${n === 2 && a.need ? `<p class="eq-sub">${esc(needOf(a.need)[1])}</p>` : ''}${screens[n]()}`;
    $('[data-eq-count]').textContent = `Step ${n} of ${TOTAL}`;
    const bar = $('[data-eq-bar]');
    bar.setAttribute('aria-valuenow', n); bar.setAttribute('aria-valuetext', `Step ${n} of ${TOTAL}: ${TITLES[n - 1]}`);
    bar.style.setProperty('--v', `${Math.round((n / TOTAL) * 100)}%`);
    back.hidden = n === 1;
    skip.hidden = !(n === 3 || n === 4);
    next.hidden = n <= 2 && !(n === 1 ? a.need : a.path);
    next.textContent = n === TOTAL ? 'Send Enquiry →' : 'Continue →';
    if (focus) {
      $('[data-eq-title]').focus({ preventScroll: true });
      // Inline on a long page: bring the new question into view when its top has scrolled away.
      if (!root.closest('.eq-modal') && root.getBoundingClientRect().top < 0) {
        if (window.__lenis) window.__lenis.scrollTo(root, { offset: -100 }); else root.scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' });
      }
    }
  }
  const fail = (msg, el) => { err.textContent = msg; err.hidden = false; if (el) { el.setAttribute('aria-invalid', 'true'); el.focus(); } };
  const go = n => show(Math.max(1, Math.min(TOTAL, n)));

  // -- events
  root.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t || !root.contains(t)) return;
    if (t.dataset.pick) {
      const g = t.dataset.pick, v = t.dataset.val;
      if (g === 'need' && a.need !== v) { a = { ...blank(), name: a.name, email: a.email, phone: a.phone, reply: a.reply, when: a.when, note: a.note }; }
      if (g === 'path' && a.path !== v) { a.url = ''; a.issues = []; }
      a[g] = v;
      go(step + 1);
    } else if (t.dataset.chip) {
      const g = t.dataset.chip, v = t.dataset.val;
      if (t.dataset.multi === '1') {
        a[g] = a[g].includes(v) ? a[g].filter(x => x !== v) : [...a[g], v];
        t.setAttribute('aria-pressed', a[g].includes(v));
      } else {
        a[g] = a[g] === v && g !== 'reply' ? '' : v;
        t.parentElement.querySelectorAll('[data-chip]').forEach(b => b.setAttribute('aria-pressed', a[g] === b.dataset.val));
      }
    } else if (t.hasAttribute('data-eq-back')) go(step - 1);
    else if (t.hasAttribute('data-eq-skip')) go(step + 1);
    else if (t.dataset.eqGoto) go(+t.dataset.eqGoto);
    else if (t.hasAttribute('data-eq-again')) { reset(); $('[data-eq-title]').focus(); }
  });
  root.addEventListener('input', e => {
    const k = e.target.dataset?.in;
    if (k) { a[k] = e.target.value; e.target.removeAttribute('aria-invalid'); }
  });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (step === 5) {
      a.name = a.name.trim(); a.email = a.email.trim();
      if (!a.name) return fail('Please add your name.', $(`#${uid}-name`));
      if (!EMAIL.test(a.email)) return fail('Please add a valid email address so we can reply.', $(`#${uid}-email`));
    }
    if (step < TOTAL) return go(step + 1);
    send();
  });

  async function send() {
    if (sending) return;                       // one request per click, however fast the clicks come
    sending = true;
    next.disabled = true; next.textContent = 'Sending…'; back.disabled = true;
    err.hidden = true;
    const done = () => {
      form.hidden = true;
      const d = $('[data-eq-done]');
      $('[data-eq-done-name]').textContent = a.name ? ', ' + a.name.split(' ')[0] : '';
      $('[data-eq-done-line]').textContent = a.reply === 'email'
        ? 'We have your enquiry and will reply by email within 24 hours.'
        : 'We have your enquiry and will be in touch within 24 hours to arrange a time.';
      d.hidden = false; d.focus();
      root.dispatchEvent(new CustomEvent('enquiry:sent', { bubbles: true }));
    };
    try {
      if (form.elements.company_website.value) return done();  // bot filled the hidden field
      if (!window.saveLead) throw new Error('not ready');
      await window.saveLead({
        kind: 'enquiry',
        name: a.name.slice(0, 120), email: a.email.slice(0, 200),
        topic: topic(), message: plain(),
        need: (needOf(a.need)?.[1] || '').slice(0, 200), path: pathLabel(),
        details: details().map(([k, v]) => `${k}: ${v}`).join(' · ').slice(0, 1000),
        timeline: a.timeline, budget: budgetLabel(),
        reply_via: replyLabel(), reply_time: a.when.trim().slice(0, 200), phone: a.phone.trim().slice(0, 40),
        source: source(), enquiry_id: id,
      });
      done();
    } catch {
      fail('Could not send. Please try again, or message us on WhatsApp at +971 54 560 5512.');
      next.disabled = false; next.textContent = 'Send Enquiry →';
    } finally { sending = false; back.disabled = false; }
  }

  function reset() {
    a = blank(); id = newId(); sending = false;
    next.disabled = false; form.reset();
    $('[data-eq-done]').hidden = true; form.hidden = false;
    apply(opts, false);
  }

  // Preselect answers: { need|start, path, budget|package, care, order, creative: [...], note, ref, reply, extra }.
  function apply(p = {}, focus = true) {
    const need = START_KEYS[p.need || p.start] || (NEEDS.some(n => n[0] === p.need) ? p.need : '');
    if (need && need !== a.need) a = { ...blank(), name: a.name, email: a.email, phone: a.phone, reply: a.reply, when: a.when, note: a.note };
    if (need) a.need = need;
    if ((p.start || p.need) === 'nyra') a.extra = 'NYRA AI receptionist';
    if (p.path && startsFor(a.need).some(s => s[0] === p.path)) a.path = p.path;
    const budget = p.budget ?? p.package;
    if (budget !== undefined && a.need === 'website') a.budget = PACKAGES.some(x => x[0] === budget) ? budget : '';
    if (p.care !== undefined && CARE.some(x => x[0] === p.care)) a.care = p.care;
    if (p.order !== undefined) a.order = String(p.order).slice(0, 600);
    if (Array.isArray(p.creative)) a.creative = p.creative.filter(k => CREATIVE.some(c => c[0] === k));
    if (p.reply && REPLY.some(r => r[0] === p.reply)) a.reply = p.reply;
    if (p.ref) a.ref = String(p.ref).slice(0, 300);
    if (p.extra) a.extra = String(p.extra).slice(0, 200);
    if (p.note && !a.note) a.note = String(p.note).slice(0, 3000);
    const priced = budget !== undefined || p.care !== undefined;
    show(!a.need ? 1 : !a.path ? 2 : priced ? 4 : 3, focus);
  }

  const ctl = {
    root,
    set: (p, { focus = true } = {}) => { if (!form.hidden) apply({ ...p }, focus); else { reset(); apply(p, focus); } },
    reset,
    focus: () => $('[data-eq-title]')?.focus({ preventScroll: true }),
    get answers() { return { ...a, step, enquiry_id: id }; },
  };
  root.enquiry = ctl;
  apply(opts, false);
  return ctl;
}

// ---- Dialog -------------------------------------------------------------------------------------------------------
let dlg, dlgFlow, lastFocus;
function closeDialog() {
  if (!dlg || dlg.hidden) return;
  dlg.hidden = true;
  lastFocus?.focus?.({ preventScroll: true });
}
export function openEnquiry(prefill = {}) {
  if (!dlg) {
    dlg = document.createElement('div');
    dlg.className = 'mt-modal eq-modal';
    dlg.hidden = true;
    dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'eq-modal-h');
    dlg.innerHTML = `<div class="mt-plate eq-modal__box" data-lenis-prevent>
        <div class="eq-modal__head"><div><span class="mt-label text-industrialLime block">Free quote</span><h2 id="eq-modal-h" class="font-display font-bold text-2xl text-softWhite">Start a Project</h2></div>
        <button type="button" class="mt-key mt-key--round !w-10" data-eq-close aria-label="Close">${ico('i-close', '')}</button></div>
        <div data-eq-modal-flow></div></div>`;
    document.body.appendChild(dlg);
    dlgFlow = mountEnquiryFlow(dlg.querySelector('[data-eq-modal-flow]'), { label: 'Start a project' });
    dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-eq-close]')) closeDialog(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDialog(); }, true);
    dlg.addEventListener('keydown', e => {
      if (e.key !== 'Tab') return;   // keep Tab inside the dialog
      const f = [...dlg.querySelectorAll('button, input, textarea, a[href]')].filter(el => !el.disabled && !el.hidden && el.offsetParent !== null && el.tabIndex !== -1);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    });
  }
  lastFocus = document.activeElement;
  dlgFlow.set(prefill, { focus: false });
  dlg.hidden = false;
  dlg.classList.remove('hidden');   // the homepage's Escape handler hides every .mt-modal with this class
  dlgFlow.focus();
  return dlgFlow;
}

// /?start=app&name=…&ref=… (theme "Build it for me" links): open the dialog with those answers.
function fromQuery(q) {
  const start = q.get('start');
  if (start === null) return null;
  const p = { start };
  const name = q.get('name'), ref = q.get('ref');
  if (name) {
    const link = ref && ref.startsWith('/') ? location.origin + ref.replace(/^\/store\//, '/market/') : '';
    p.ref = `${name}${link ? ` (${link})` : ''}`;
  }
  return p;
}

// ---- Wire up the page ---------------------------------------------------------------------------------------------
function init() {
  document.querySelectorAll('[data-enquiry-flow]').forEach(el => {
    if (!el.enquiry) mountEnquiryFlow(el, { need: el.dataset.need || '', label: el.dataset.label || 'Start a project' });
  });
  // Any "Start a project" link (/?start=…) opens the flow right here instead of leaving the page.
  document.addEventListener('click', e => {
    const link = e.target.closest?.('a[href*="?start="]');
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || url.pathname !== '/') return;
    const p = fromQuery(url.searchParams);
    if (!p) return;
    e.preventDefault();
    openEnquiry(p);
  });
  if (location.pathname === '/') {
    const p = fromQuery(new URLSearchParams(location.search));
    if (p) { openEnquiry(p); history.replaceState(null, '', location.pathname + location.hash); }
  }
}

window.gritEnquiry = { open: openEnquiry, mount: mountEnquiryFlow, close: closeDialog };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
