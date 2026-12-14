// Website development page (/services/websites/): category showcase, upgrade steps, example dashboard,
// package / care-plan prefill and the enquiry form (saved through window.saveLead, the same backend as the homepage form).
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Scroll reveal ---------------------------------------------------------
const rv = $$('[data-rv]');
if (!calm && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  rv.forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('ws-rv'); io.observe(el); } });
}

// Hero cards drift apart a little as you scroll past.
const stack = $('.ws-hero__stack');
if (stack && !calm) {
  let raf = 0;
  const move = () => { raf = 0; const y = Math.min(scrollY, 700); stack.style.setProperty('--sy', (y / 700).toFixed(3)); };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(move); }, { passive: true });
}

// ---- What we build: tabs with arrow keys, auto-advance until the visitor picks one ----
const show = $('[data-ws-show]');
if (show) {
  const tabs = $$('[role=tab]', show);
  const pick = (k, focus) => {
    tabs.forEach(t => { const on = t.dataset.cat === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    $$('[data-frame]', show).forEach(f => f.classList.toggle('is-on', f.dataset.frame === k));
    $$('[data-info]', show).forEach(f => { const on = f.dataset.info === k; f.hidden = !on; f.classList.toggle('is-on', on); });
    $('#ws-panel').setAttribute('aria-labelledby', 'ws-tab-' + k);
  };
  let timer = 0, i = 0;
  const stop = () => { clearInterval(timer); timer = 0; };
  tabs.forEach((t, n) => {
    t.addEventListener('click', () => { stop(); i = n; pick(t.dataset.cat); });
    t.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); stop(); i = e.key === 'Home' ? 0 : tabs.length - 1; pick(tabs[i].dataset.cat, true); return; }
      if (!d) return;
      e.preventDefault(); stop(); i = (n + d + tabs.length) % tabs.length; pick(tabs[i].dataset.cat, true);
    });
  });
  if (!calm) {
    const seen = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !timer && !show.dataset.touched) timer = setInterval(() => { i = (i + 1) % tabs.length; pick(tabs[i].dataset.cat); }, 4200);
      else if (!e.isIntersecting) stop();
    }, { threshold: 0.4 });
    seen.observe(show);
    ['pointerdown', 'focusin'].forEach(ev => show.addEventListener(ev, () => { show.dataset.touched = '1'; stop(); }));
  }
}

// ---- Compare: upgrade steps ------------------------------------------------
const up = $('[data-ws-up]');
if (up) $$('[data-up]', up).forEach(b => b.addEventListener('click', () => {
  $$('[data-up]', up).forEach(x => x.setAttribute('aria-selected', x === b));
  $$('[data-up-panel]').forEach(p => { p.hidden = p.dataset.upPanel !== b.dataset.up; });
}));

// ---- Example dashboard -----------------------------------------------------
const app = $('[data-ws-app]');
if (app) $$('[data-app]', app).forEach(b => b.addEventListener('click', () => {
  $$('[data-app]', app).forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('[data-app-view]', app).forEach(v => { v.hidden = v.dataset.appView !== b.dataset.app; });
}));

// ---- Prefill: packages, care plans, call -----------------------------------
const form = $('#ws-form');
const flash = el => { el.classList.remove('ws-flash'); void el.offsetWidth; el.classList.add('ws-flash'); };
const goForm = (focusEl, fromLink) => {
  // Links: smooth scrolling (src/smooth.js) already follows #anchors; scrolling twice makes it stop short.
  // Wait for the scroll to land before moving focus (focus would jump the page).
  const target = $('#enquire');
  if (window.__lenis) { if (!fromLink) window.__lenis.scrollTo(target, { offset: -84 }); }
  else target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  setTimeout(() => focusEl?.focus({ preventScroll: true }), calm ? 0 : 900);
};
const setMeet = v => {
  const r = form.querySelector(`input[name=meet][value="${v}"]`);
  if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); }
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-pick-package], [data-pick-care], [data-pick-meet], [data-focus-form]');
  if (!a || !form) return;
  e.preventDefault();
  if (a.dataset.pickPackage !== undefined) {
    const sel = $('#w-pkg');
    if (a.dataset.pickPackage) { sel.value = a.dataset.pickPackage; flash(sel); }
    if (a.dataset.pickPackage === 'enterprise') setMeet('meeting');
    goForm($('#w-name'), true);
  } else if (a.dataset.pickCare) {
    const sel = $('#w-care'); sel.value = a.dataset.pickCare; flash(sel); goForm($('#w-name'), true);
  } else if (a.dataset.pickMeet) {
    setMeet(a.dataset.pickMeet); flash($('.ws-meet__opts')); goForm($('#w-name'), true);
  } else goForm($('#w-name'), true);
});

// Links in from elsewhere: /services/websites/?package=growth or ?care=creative
const q = new URLSearchParams(location.search);
if (form && (q.get('package') || q.get('care'))) {
  if (q.get('package')) $('#w-pkg').value = q.get('package');
  if (q.get('care')) $('#w-care').value = q.get('care');
  addEventListener('load', () => setTimeout(() => goForm($('#w-name')), 300));
}

// ---- Enquiry form ----------------------------------------------------------
if (form) {
  const when = $('[data-meet-when]', form);
  form.addEventListener('change', e => { if (e.target.name === 'meet') when.hidden = e.target.value === 'email'; });

  const err = $('[data-form-err]', form);
  const done = $('[data-form-done]');
  const text = sel => { const s = form.elements[sel]; return s.value ? s.options[s.selectedIndex].text : ''; };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    err.hidden = true;
    const d = Object.fromEntries(new FormData(form));
    const bad = !d.name.trim() ? 'w-name' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email.trim()) ? 'w-email' : '';
    if (bad) {
      err.textContent = bad === 'w-name' ? 'Please add your name.' : 'Please add a valid email address so we can reply.';
      err.hidden = false; $('#' + bad).focus(); return;
    }
    const pkg = d.package ? text('package').split(' · ')[0] : 'Not sure yet';
    const care = d.care ? text('care').split(' · ')[0] : '';
    const meet = { email: 'Email reply', call: 'Phone / WhatsApp call', meeting: 'Zoom or online meeting' }[d.meet] || 'Email reply';
    const message = [
      d.business && `Business: ${d.business}`,
      d.phone && `Phone / WhatsApp: ${d.phone}`,
      d.type && `Business type: ${d.type}`,
      `Needs: ${d.need}`,
      `Package: ${pkg}`,
      `Care plan: ${care || 'None / later'}`,
      `Reply by: ${meet}${d.when && d.meet !== 'email' ? ` (${d.when})` : ''}`,
      d.message && `\n${d.message}`,
    ].filter(Boolean).join('\n');
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      if (!window.saveLead) throw new Error('not ready');
      await window.saveLead({
        kind: 'enquiry', name: d.name.trim(), email: d.email.trim(), message,
        need: `${pkg} package${care ? ` + ${care} care plan` : ''}`.slice(0, 200),
        timeline: (meet + (d.when && d.meet !== 'email' ? ` · ${d.when}` : '')).slice(0, 200),
        topic: `Website project · ${pkg}`.slice(0, 200),
      });
      form.hidden = true;
      $('[data-done-name]', done).textContent = ', ' + d.name.trim().split(' ')[0];
      $('[data-done-line]', done).textContent = d.meet === 'email'
        ? 'We have your enquiry and will reply by email within 24 hours.'
        : 'We have your enquiry and will be in touch within 24 hours to arrange a time.';
      done.hidden = false; done.focus();
      form.reset(); when.hidden = true;
    } catch {
      err.textContent = 'Could not send. Please try again, or message us on WhatsApp at +971 54 560 5512.';
      err.hidden = false;
    } finally { btn.disabled = false; btn.textContent = 'Send Enquiry →'; }
  });
  $('[data-form-again]')?.addEventListener('click', () => { done.hidden = true; form.hidden = false; $('#w-name').focus(); });
}
