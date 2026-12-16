// Website development page (/services/websites/): category showcase, upgrade steps, example dashboard,
// and the package / care-plan prefill for the guided enquiry flow (src/enquiry-flow.js, saved through window.saveLead).
import './enquiry-flow.js';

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

// ---- Compare on phones: pick which package column to show ----
const cmp = $('[data-ws-cmp]');
if (cmp) $$('[data-cmp-pick]', cmp).forEach(b => b.addEventListener('click', () => {
  cmp.dataset.show = b.dataset.cmpPick;
  $$('[data-cmp-pick]', cmp).forEach(x => x.setAttribute('aria-pressed', x === b));
}));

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

// ---- 3D scroll: tilt-in reveals, parallax images, the hero device scene follows the pointer ----
if (!calm) {
  const par = $$('.ws-pkg__art, .ws-band, .ws-show__frames, .ws-dash__shot, .ws-shot, .ws-hero__shot');
  const steps = $('[data-ws-steps]');
  let ticking = false;
  const frame = () => {
    ticking = false;
    const vh = innerHeight;
    for (const el of par) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const p = (r.top + r.height / 2 - vh / 2) / vh;  // -1 (above) … 0 (centre) … 1 (below)
      el.style.setProperty('--p', Math.max(-1, Math.min(1, p)).toFixed(3));
    }
    if (steps) { const r = steps.getBoundingClientRect(); steps.style.setProperty('--fill', Math.max(0, Math.min(1, (vh * .85 - r.top) / (r.height + vh * .3))).toFixed(3)); }
  };
  const kick = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  window.__lenis?.on?.('scroll', kick);
  frame();

  // Pointer tilt on large visuals (mouse only).
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('[data-tilt], .ws-hero__shot, .ws-pkg').forEach(el => {
      const max = el.classList.contains('ws-pkg') ? 3 : 6;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * max).toFixed(2) + 'deg');
        el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * max).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }
}

// ---- Prefill the guided enquiry flow: packages, care plans, call -----------------------------
// The flow itself (questions, sending) is src/enquiry-flow.js, mounted on #ws-flow.
const flowEl = $('#ws-flow');
const flow = () => flowEl?.enquiry;
// The same page script runs the apps page: there the flow's need is 'app' and a package goes into the enquiry as a note.
const NEED = flowEl?.dataset.need || 'website';
const goForm = fromLink => {
  // Links: smooth scrolling (src/smooth.js) already follows #anchors; scrolling twice makes it stop short.
  // Wait for the scroll to land before moving focus (focus would jump the page).
  const target = $('#enquire');
  if (window.__lenis) { if (!fromLink) window.__lenis.scrollTo(target, { offset: -84 }); }
  else target.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
  setTimeout(() => flow()?.focus(), calm ? 0 : 900);
};
document.addEventListener('click', e => {
  const a = e.target.closest('[data-pick-package], [data-pick-care], [data-pick-meet], [data-focus-form]');
  if (!a || !flow()) return;
  e.preventDefault();
  if (a.dataset.pickPackage !== undefined) {
    if (NEED !== 'website') flow().set({ need: NEED, ...(a.dataset.pickName ? { extra: a.dataset.pickName } : {}) }, { focus: false });
    else flow().set({ need: 'website', ...(a.dataset.pickPackage ? { package: a.dataset.pickPackage } : {}), ...(a.dataset.pickPackage === 'enterprise' ? { reply: 'meet' } : {}) }, { focus: false });
  } else if (a.dataset.pickCare) {
    flow().set({ need: 'website', care: a.dataset.pickCare }, { focus: false });
  } else if (a.dataset.pickMeet) {
    flow().set({ need: NEED, reply: a.dataset.pickMeet }, { focus: false });
  }
  goForm(true);
});

// Links in from elsewhere: /services/websites/?package=growth or ?care=creative
const q = new URLSearchParams(location.search);
if (flow() && (q.get('package') || q.get('care'))) {
  flow().set({ need: 'website', ...(q.get('package') ? { package: q.get('package') } : {}), ...(q.get('care') ? { care: q.get('care') } : {}) }, { focus: false });
  addEventListener('load', () => setTimeout(() => goForm(false), 300));
}
