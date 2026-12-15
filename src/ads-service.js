// AI Ads & Content page (/services/ads-video/).
// Hero before/after, the switchable feed, the "old way" list crossed out on scroll, the pinned transformation story,
// the order builder (with a floating total) and the request form (saved through window.saveLead, like the other forms).
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const usd = n => '$' + n.toLocaleString('en-US');
const scrollToY = y => (window.__lenis ? window.__lenis.scrollTo(y) : scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }));

// ---- Scroll reveal ---------------------------------------------------------------
if (!calm && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-in');
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-rv]').forEach(el => { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('ws-rv'); io.observe(el); } });
}
const onceInView = (el, fn, threshold = 0.5) => {
  if (!el || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { threshold });
  io.observe(el);
};

// ---- Before / after sliders ------------------------------------------------------
$$('[data-ba]').forEach(ba => {
  const range = $('[data-ba-range]', ba);
  const set = v => ba.style.setProperty('--pos', v + '%');
  range.addEventListener('input', () => { set(range.value); ba.dataset.touched = '1'; });
  if (calm) return;
  // A hint the first time it is seen: sweep once, then rest in the middle.
  onceInView(ba, () => {
    const t0 = performance.now();
    const step = t => {
      if (ba.dataset.touched) return;
      const k = Math.min(1, (t - t0) / 2200);
      const v = 50 + Math.sin(k * Math.PI * 2) * 30 * (1 - k * .3);
      set(v.toFixed(1)); range.value = Math.round(v);
      if (k < 1) requestAnimationFrame(step); else { set(50); range.value = 50; }
    };
    setTimeout(() => requestAnimationFrame(step), 500);
  }, 0.6);
});

// ---- 01 The feed: today vs with GRIT -------------------------------------------------
const feed = $('[data-ad-feed]');
if (feed) {
  const btns = $$('[data-feed]');
  const show = k => {
    feed.dataset.state = k;
    btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.feed === k));
    $$('[data-feed-pains]').forEach(u => { u.hidden = u.dataset.feedPains !== k; });
    $('[data-feed-sub]', feed).textContent = k === 'grit' ? 'A new shoot every post' : 'The same photo, again';
  };
  btns.forEach(b => b.addEventListener('click', () => { feed.dataset.touched = '1'; show(b.dataset.feed); }));
  // Flip it once by itself, so the visitor sees what the switch does.
  if (!calm) onceInView(feed, () => setTimeout(() => { if (!feed.dataset.touched) show('grit'); }, 1600), 0.55);
}

// ---- Pinned sections: progress 0…1 while the sticky part is on screen --------------------
const progress = el => {
  const r = el.getBoundingClientRect();
  const run = r.height - innerHeight;
  return run > 0 ? clamp(-r.top / run) : (r.top < innerHeight / 2 ? 1 : 0);
};

// 02 The old way: cross out one line at a time, then the reveal.
const old = $('[data-ad-pin="old"]');
const oldItems = old ? $$('[data-old]', old) : [];
const oldReveal = old && $('[data-old-reveal]', old);
const tickOld = () => {
  if (!old) return;
  const p = calm ? 1 : progress(old);
  oldItems.forEach((li, i) => li.classList.toggle('is-x', p > 0.06 + i * 0.09));
  oldReveal.classList.toggle('is-on', p > 0.06 + oldItems.length * 0.09 + 0.02);
};

// 03 The transformation: each step of the scroll shows the next shot.
const story = $('[data-ad-pin="story"]');
let storySet = story ? ($('[data-story-set][aria-pressed="true"]', story)?.dataset.storySet || $('[data-story]', story)?.dataset.story) : '';
let storyIdx = -1;
const showStory = (i, force) => {
  if (!story || (i === storyIdx && !force)) return;
  storyIdx = i;
  const set = $(`[data-story="${storySet}"]`, story), steps = $(`[data-story-steps="${storySet}"]`, story);
  const n = $$('[data-frame]', set).length;
  $$('[data-frame]', set).forEach(f => f.classList.toggle('is-on', +f.dataset.frame === i));
  $$('[data-step]', steps).forEach(s => { s.classList.toggle('is-on', +s.dataset.step === i); s.classList.toggle('is-done', +s.dataset.step < i); });
  // Phones: the steps are one scrolling row; keep the current one in view.
  const cur = $(`[data-step="${i}"]`, steps);
  if (cur && steps.scrollWidth > steps.clientWidth) steps.scrollTo({ left: Math.max(0, cur.offsetLeft - steps.offsetLeft - 8), behavior: calm ? 'auto' : 'smooth' });
  $('[data-story-badge]', story).textContent = i ? `AI shoot · ${i} of ${n - 1}` : 'Before · phone photo';
  $('[data-story-badge]', story).classList.toggle('is-after', i > 0);
  $('[data-story-end]', story).classList.toggle('is-on', i === n - 1);
  $('[data-story-fill]', story).style.transform = `scaleX(${n > 1 ? i / (n - 1) : 1})`;
};
const tickStory = () => {
  if (!story) return;
  const n = $$(`[data-story="${storySet}"] [data-frame]`, story).length;
  showStory(Math.min(n - 1, Math.floor(progress(story) * n * 0.999)));
};
if (story) {
  $$('[data-story-set]', story).forEach(b => b.addEventListener('click', () => {
    storySet = b.dataset.storySet;
    $$('[data-story-set]', story).forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('[data-story]', story).forEach(s => { s.hidden = s.dataset.story !== storySet; });
    $$('[data-story-steps]', story).forEach(s => { s.hidden = s.dataset.storySteps !== storySet; });
    showStory(Math.max(0, storyIdx), true);
  }));
  // Click a step to jump the scroll to it.
  $$('[data-step]', story).forEach(li => {
    li.tabIndex = 0;
    const go = () => {
      const n = $$(`[data-story="${storySet}"] [data-frame]`, story).length;
      const top = story.getBoundingClientRect().top + scrollY;
      scrollToY(top + (story.offsetHeight - innerHeight) * ((+li.dataset.step + 0.5) / n));
    };
    li.addEventListener('click', go);
    li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
}

// 07 Content engine: the cycle lights up step by step as it passes.
const cycle = $('[data-ad-cycle]');
const tickCycle = () => {
  if (!cycle) return;
  const r = cycle.getBoundingClientRect();
  const p = clamp((innerHeight * 0.8 - r.top) / (r.height + innerHeight * 0.2));
  const items = cycle.children;
  [...items].forEach((li, i) => li.classList.toggle('is-on', calm || p > i / items.length));
};

// ---- Order builder -----------------------------------------------------------------
const order = $('[data-ad-order]');
const state = { shoot: 0, video: 0, motion: 0, engine: false };
const NAMES = { shoot: ['AI product shoot', 'AI product shoots', ' (5 images each)'], video: ['AI video ad', 'AI video ads', ''], motion: ['motion graphics video', 'motion graphics videos', ''] };
const PRICE = { shoot: 29, video: 29, motion: 29, engine: 199 };
const lines = () => [
  ...['shoot', 'video', 'motion'].filter(k => state[k]).map(k => [`${state[k]} × ${state[k] > 1 ? NAMES[k][1] : NAMES[k][0]}${NAMES[k][2]}`, state[k] * PRICE[k]]),
  ...(state.engine ? [['Monthly Content Engine', 199, '/month']] : []),
];
const oneOff = () => state.shoot * 29 + state.video * 29 + state.motion * 29;
const render = () => {
  if (!order) return;
  for (const k of ['shoot', 'video', 'motion']) {
    const row = $(`[data-row="${k}"]`, order);
    $('[data-qty]', row).textContent = state[k];
    $('[data-sub]', row).textContent = usd(state[k] * PRICE[k]);
    $('[data-dec]', row).disabled = !state[k];
    row.classList.toggle('is-on', state[k] > 0);
  }
  const er = $('[data-row="engine"]', order);
  $('[data-engine]', er).checked = state.engine;
  $('[data-sub]', er).textContent = state.engine ? '$199/mo' : '$0';
  er.classList.toggle('is-on', state.engine);
  const L = lines(), once = oneOff();
  $('[data-total]', order).textContent = usd(once + (state.engine ? 199 : 0));
  $('[data-total-note]', order).textContent = !L.length ? 'Add something to start' : state.engine ? (once ? `${usd(once)} once + $199 a month` : 'per month') : 'one-time';
  $('[data-lines]', order).innerHTML = L.map(([t, v, per = '']) => `<li><span>${t}</span><b>${usd(v)}${per}</b></li>`).join('');
  const nudge = $('[data-nudge]', order);
  nudge.hidden = state.engine || once < 116;  // from 4 pieces, show what the engine would do instead
  $('[data-nudge-amt]', order).textContent = usd(once);
  const send = $('[data-send-order]', order);
  send.setAttribute('aria-disabled', String(!L.length));
  // Floating pill
  const pill = $('[data-ad-pill]');
  if (pill) {
    $('[data-pill-label]', pill).textContent = L.length ? 'Your order' : 'Build your order';
    $('[data-pill-total]', pill).textContent = L.length ? $('[data-total]', order).textContent + (state.engine && !once ? '/mo' : '') : 'from $29';
  }
};
const bump = (k, d) => { state[k] = clamp(state[k] + d, 0, 50); render(); };
if (order) {
  $$('[data-row]', order).forEach(row => {
    const k = row.dataset.row;
    $('[data-inc]', row)?.addEventListener('click', () => bump(k, 1));
    $('[data-dec]', row)?.addEventListener('click', () => bump(k, -1));
  });
  $('[data-engine]', order).addEventListener('change', e => { state.engine = e.target.checked; render(); });
  $('[data-nudge-go]', order).addEventListener('click', () => { state.engine = true; state.shoot = state.video = state.motion = 0; render(); });
  render();
}
// "Add to my order" buttons anywhere on the page: add one, then the link scrolls to the builder.
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]');
  if (!a || !order) return;
  const k = a.dataset.add;
  if (k === 'engine') state.engine = true; else state[k] += 1;
  render();
  const row = $(`[data-row="${k}"]`, order);
  row.classList.remove('ws-flash'); void row.offsetWidth; row.classList.add('ws-flash');
});

// Motion graphics: pick what the video is for (goes into the order note).
let motionUse = '';
$$('[data-use]').forEach(b => b.addEventListener('click', () => {
  $$('[data-use]').forEach(x => x.setAttribute('aria-pressed', x === b));
  motionUse = $('b', b).textContent;
}));

// ---- Send the order into the form ------------------------------------------------------
const form = $('#ad-form');
const fillForm = () => {
  const L = lines();
  if (!L.length || !form) return false;
  const text = L.map(([t, v, per = '']) => `${t}: ${usd(v)}${per}`).join(' · ') + (state.motion && motionUse ? ` · Motion graphics for: ${motionUse}` : '');
  $('[data-order-text]', form).textContent = text;
  $('[data-order-input]', form).value = text;
  $('[data-order-box]', form).hidden = false;
  $('[data-offer-field]', form).hidden = true;
  return true;
};
$('[data-send-order]')?.addEventListener('click', e => {
  if (!fillForm()) { e.preventDefault(); $('[data-row="shoot"] [data-inc]')?.focus(); return; }
  setTimeout(() => $('#a-name')?.focus({ preventScroll: true }), calm ? 0 : 900);
});
// Links in from elsewhere: /services/ads-video/?offer=shoot
const offerParam = new URLSearchParams(location.search).get('offer');
if (form && offerParam && offerParam in PRICE) {
  if (offerParam === 'engine') state.engine = true; else state[offerParam] = 1;
  render();
}

// ---- Floating pill: after the hero, hidden while the builder or the form is on screen ------
const pill = $('[data-ad-pill]');
const hero = $('.ad-hero');
const tickPill = () => {
  if (!pill) return;
  const vis = el => { const r = el.getBoundingClientRect(); return r.top < innerHeight * 0.85 && r.bottom > innerHeight * 0.15; };
  // Also out of the way inside the pinned sections, which have their own buttons.
  const show = hero.getBoundingClientRect().bottom < 0 && !['#order', '#enquire', '#old-way', '#transform'].some(id => vis($(id)));
  if (show === !pill.hidden) return;
  pill.hidden = !show;
};

// ---- One scroll loop for everything above ----------------------------------------------
let ticking = false;
const frame = () => { ticking = false; tickOld(); tickStory(); tickCycle(); tickPill(); };
const kick = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
addEventListener('scroll', kick, { passive: true });
addEventListener('resize', kick);
window.__lenis?.on?.('scroll', kick);
frame();

// ---- Videos: only one plays at a time ------------------------------------------------
const vids = $$('.ad-vid video');
vids.forEach(v => v.addEventListener('play', () => vids.forEach(o => { if (o !== v) o.pause(); })));

// ---- Guide & FAQ: topic tabs follow the scroll, search filters the questions ----------------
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

// ---- Request form ---------------------------------------------------------------------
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
    const need = d.order || (d.offer ? sel.options[sel.selectedIndex].text.split(' · ')[0] : 'Not sure yet');
    const meet = { email: 'Email reply', whatsapp: 'WhatsApp', meeting: 'Zoom or online meeting' }[d.meet] || 'Email reply';
    const message = [
      d.business && `Brand: ${d.business}`,
      d.phone && `Phone / WhatsApp: ${d.phone}`,
      d.type && `Sells: ${d.type}`,
      `Order: ${need}`,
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
        need: need.slice(0, 200),
        timeline: meet.slice(0, 200),
        topic: `AI ads & content · ${d.order ? 'Order builder' : need}`.slice(0, 200),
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
