// AI Ads & Content page (/services/ads-video/): before/after sliders, shoot tabs, video players, offer prefill
// and the request form (saved through window.saveLead, the same backend as the homepage and websites forms).
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Scroll reveal (same as the websites page) ------------------------------
if (!calm && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-rv]').forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('ws-rv'); io.observe(el); } });
}

// ---- Before / after sliders ---------------------------------------------------
$$('[data-ba]').forEach(ba => {
  const range = $('[data-ba-range]', ba);
  const set = v => ba.style.setProperty('--pos', v + '%');
  range.addEventListener('input', () => { set(range.value); ba.dataset.touched = '1'; });
  // A gentle hint the first time it comes into view: sweep once, then rest in the middle.
  if (!calm && 'IntersectionObserver' in window) {
    const hint = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      hint.disconnect();
      const t0 = performance.now();
      const step = t => {
        if (ba.dataset.touched) return;
        const k = Math.min(1, (t - t0) / 1800);
        const v = 50 + Math.sin(k * Math.PI * 2) * 22;
        set(v.toFixed(1)); range.value = Math.round(v);
        if (k < 1) requestAnimationFrame(step);
      };
      setTimeout(() => requestAnimationFrame(step), 400);
    }, { threshold: 0.6 });
    hint.observe(ba);
  }
});

// Thumbnails under a shoot: show that image on the "after" side.
$$('[data-ba-show]').forEach(b => b.addEventListener('click', () => {
  const panel = b.closest('[data-shoot]');
  const after = $('.ad-ba__after img', panel);
  if (!after) return;
  after.src = b.dataset.baShow;
  $$('[data-ba-show]', panel).forEach(x => x.toggleAttribute('aria-current', x === b));
}));

// ---- Shoot tabs (arrow keys move between them) ----------------------------------
const shoot = $('[data-ad-shoot]');
if (shoot) {
  const tabs = $$('[data-shoot-tab]', shoot);
  const pick = (k, focus) => {
    tabs.forEach(t => { const on = t.dataset.shootTab === k; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    $$('[data-shoot]', shoot).forEach(p => { p.hidden = p.dataset.shoot !== k; });
  };
  tabs.forEach((t, n) => {
    t.addEventListener('click', () => pick(t.dataset.shootTab));
    t.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault(); pick(tabs[(n + d + tabs.length) % tabs.length].dataset.shootTab, true);
    });
  });
}

// ---- Videos: only one plays at a time -------------------------------------------
const vids = $$('.ad-vid video');
vids.forEach(v => v.addEventListener('play', () => vids.forEach(o => { if (o !== v) o.pause(); })));

// ---- Guide & FAQ: topic tabs follow the scroll, search filters the questions ----
const guide = $('[data-ws-guide]');
if (guide) {
  const tabs = $$('[data-guide-tab]', guide), groups = $$('[data-guide-group]', guide);
  const mark = id => tabs.forEach(t => t.classList.toggle('is-on', t.dataset.guideTab === id));
  const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) mark(e.target.id.slice(4)); }), { rootMargin: '-35% 0px -55% 0px' });
  groups.forEach(g => spy.observe(g));
  const q = $('[data-guide-q]', guide), none = $('[data-guide-none]', guide);
  q.addEventListener('input', () => {
    const s = q.value.trim().toLowerCase();
    let shown = 0;
    groups.forEach(g => {
      let n = 0;
      $$('[data-q]', g).forEach(d => { const hit = !s || d.textContent.toLowerCase().includes(s); d.hidden = !hit; if (hit) n++; if (s && hit) d.open = true; });
      g.hidden = !n; shown += n;
      const tab = tabs.find(t => t.dataset.guideTab === g.id.slice(4)); if (tab) { tab.hidden = !n; tab.querySelector('small').textContent = n; }
    });
    none.hidden = shown > 0;
  });
}

// ---- Prefill: "Order" buttons pick the offer in the form ----------------------------
const form = $('#ad-form');
const flash = el => { el.classList.remove('ws-flash'); void el.offsetWidth; el.classList.add('ws-flash'); };
const goForm = fromLink => {
  const target = $('#enquire');
  if (window.__lenis) { if (!fromLink) window.__lenis.scrollTo(target, { offset: -84 }); }
  else target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  setTimeout(() => $('#a-name')?.focus({ preventScroll: true }), calm ? 0 : 900);
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-pick-offer]');
  if (!a || !form) return;
  e.preventDefault();
  const sel = $('#a-offer'); sel.value = a.dataset.pickOffer; flash(sel);
  goForm(true);
});
// Links in from elsewhere: /services/ads-video/?offer=shoot
const offerParam = new URLSearchParams(location.search).get('offer');
if (form && offerParam && $(`#a-offer option[value="${CSS.escape(offerParam)}"]`)) {
  $('#a-offer').value = offerParam;
  addEventListener('load', () => setTimeout(() => goForm(false), 300));
}

// ---- Request form ---------------------------------------------------------------
if (form) {
  const err = $('[data-form-err]', form);
  const done = $('[data-form-done]');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    err.hidden = true;
    const d = Object.fromEntries(new FormData(form));
    const bad = !d.name.trim() ? 'a-name' : !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email.trim()) ? 'a-email' : '';
    if (bad) {
      err.textContent = bad === 'a-name' ? 'Please add your name.' : 'Please add a valid email address so we can reply.';
      err.hidden = false; $('#' + bad).focus(); return;
    }
    const sel = form.elements.offer;
    const offer = d.offer ? sel.options[sel.selectedIndex].text.split(' · ')[0] : 'Not sure yet';
    const meet = { email: 'Email reply', whatsapp: 'WhatsApp', meeting: 'Zoom or online meeting' }[d.meet] || 'Email reply';
    const message = [
      d.business && `Brand: ${d.business}`,
      d.phone && `Phone / WhatsApp: ${d.phone}`,
      d.type && `Sells: ${d.type}`,
      `Needs: ${offer}${d.qty ? ` × ${d.qty}` : ''}`,
      d.link && `Product photos: ${d.link}`,
      `Reply by: ${meet}`,
      d.message && `\n${d.message}`,
    ].filter(Boolean).join('\n');
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      if (!window.saveLead) throw new Error('not ready');
      await window.saveLead({
        kind: 'enquiry', name: d.name.trim(), email: d.email.trim(), message,
        need: `${offer}${d.qty ? ` × ${d.qty}` : ''}`.slice(0, 200),
        timeline: meet.slice(0, 200),
        topic: `AI ads & content · ${offer}`.slice(0, 200),
      });
      form.hidden = true;
      $('[data-done-name]', done).textContent = ', ' + d.name.trim().split(' ')[0];
      done.hidden = false; done.focus();
      form.reset();
    } catch {
      err.textContent = 'Could not send. Please try again, or message us on WhatsApp at +971 54 560 5512.';
      err.hidden = false;
    } finally { btn.disabled = false; btn.textContent = 'Send Request →'; }
  });
  $('[data-form-again]')?.addEventListener('click', () => { done.hidden = true; form.hidden = false; $('#a-name').focus(); });
}
