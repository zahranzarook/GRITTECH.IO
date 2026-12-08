// GRIT Academy learning app (/learn/). One engine for every course: dashboard, lesson player, review,
// glossary and course completion. Content comes from data.js; progress from store.js; rules from progress.js.
import './academy.css';
import '../idle.js';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isConfigured } from '../firebase.js';
import { COURSE_IDS, loadCourse } from './data.js';
import { UPCOMING } from './flagship.js';
import { saveLead } from '../track.js';
import { PAY_API, payApi, startCheckout } from '../pay.js';
import { LocalStore, AccountStore } from './store.js';
import * as P from './progress.js';
import { shareCard, caption } from './scorecard.js';
import { esc, icon, fmtTime, cardHTML, objectivesCard, flipHTML, questionHTML, recallHTML, activityHTML, activityEvent } from './widgets.js';

const app = document.getElementById('app');
const S = { courses: {}, p: P.emptyProgress(), store: new LocalStore(), user: null, screen: null, warned: false, lastInput: Date.now(), timeBank: 0 };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- saving: after every meaningful interaction, debounced, never blocking --------------------------
let saveTimer;
function save(now = false) {
  S.p.updatedAt = Date.now();
  clearTimeout(saveTimer);
  const run = () => S.store.save(S.p).catch(() => {
    if (S.warned) return; S.warned = true;
    toast("Your progress couldn't be saved right now. It will stay while this tab is open.");
  });
  if (now) run(); else saveTimer = setTimeout(run, 700);
}
addEventListener('pagehide', () => { clearTimeout(saveTimer); S.store.save(S.p).catch(() => {}); });

function toast(msg) {
  const t = document.getElementById('ac-toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._h); t._h = setTimeout(() => { t.hidden = true; }, 4200);
}

// ---- learning time: counted only while the tab is visible and the learner is active ----------------
['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(e => addEventListener(e, () => { S.lastInput = Date.now(); }, { passive: true }));
setInterval(() => {
  const r = S.route;
  const watching = document.querySelector('video') && !document.querySelector('video').paused;
  if (r?.view !== 'lesson' || document.visibilityState !== 'visible' || (!watching && Date.now() - S.lastInput > 90000)) return;
  const l = P.lessonOf(S.p, r.courseId, r.lessonId);
  l.seconds = (l.seconds || 0) + 15; S.p.profile.seconds = (S.p.profile.seconds || 0) + 15;
  if ((S.timeBank += 15) >= 60) { S.timeBank = 0; save(); }
}, 15000);

// ---- routing ------------------------------------------------------------------------------------
// #/                       dashboard            #/c/<course>/l/<lesson>   lesson player
// #/c/<course>/m/<module>  module page          #/c/<course>/complete      course completion
// #/review                 spaced review        #/glossary                 all key terms
function parse() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'review') return { view: 'review' };
  if (parts[0] === 'glossary') return { view: 'glossary' };
  if (parts[0] === 'p' && parts[1]) return { view: 'program', programId: parts[1] };
  if (parts[0] === 'c' && parts[1]) {
    if (parts[2] === 'l' && parts[3]) return { view: 'lesson', courseId: parts[1], lessonId: parts[3] };
    if (parts[2] === 'm' && parts[3]) return { view: 'module', courseId: parts[1], moduleId: parts[3] };
    if (parts[2] === 'complete') return { view: 'complete', courseId: parts[1] };
  }
  return { view: 'home' };
}
// What a program calls one lesson unit: 'Chapter' by default, 'Lesson' for programs that set unit.
const U = c => c?.unit || 'Chapter';
const u = c => U(c).toLowerCase();
const go = hash => { if (location.hash === hash) render(); else location.hash = hash; };
addEventListener('hashchange', () => render());

async function render() {
  S.route = parse();
  const r = S.route;
  try {
    for (const id of COURSE_IDS) S.courses[id] ??= await loadCourse(id);
    if (S.user && !owned) await enrolled('');
  } catch (e) {
    app.innerHTML = `<div class="ac-empty">${icon('i-alert')}<h1>We couldn't load the course.</h1><p>Check your connection and refresh the page.</p></div>`;
    return;
  }
  const c = r.courseId && S.courses[r.courseId];
  if (r.courseId && !c) return go('#/');
  // Kids programs use soft pastel cards and quizzes.
  app.classList.toggle('ac-kids', c?.theme === 'kids');
  window.scrollTo({ top: 0, behavior: 'instant' });
  // Lessons, review, glossary and results need a free account; signed-out visitors see the descriptions only.
  if (S.unverified && ['lesson', 'review', 'glossary', 'complete'].includes(r.view)) return verifyScreen();
  if (!S.user && ['lesson', 'review', 'glossary', 'complete'].includes(r.view)) return gateScreen(c, r);
  // Paid programs: lessons open only for members enrolled in that program (one payment, lifetime access).
  if (c?.kind === 'paid' && ['lesson', 'module', 'complete'].includes(r.view) && !(await enrolled(c.id))) return buyScreen(c);
  if (r.view === 'lesson') { if (!c.byId[r.lessonId]) return go('#/'); return lessonScreen(c, r.lessonId); }
  if (r.view === 'program') return programScreen(r.programId);
  if (r.view === 'module') return moduleScreen(c, r.moduleId);
  if (r.view === 'complete') return completeScreen(c);
  if (r.view === 'review') return reviewScreen();
  if (r.view === 'glossary') return glossaryScreen();
  return homeScreen();
}

// Screen events go to one handler per screen (S.on), through data-act attributes.
app.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || !app.contains(el) || el.disabled) return;
  S.on?.(el.dataset.act, el.dataset, el, e);
});
app.addEventListener('submit', e => { e.preventDefault(); S.onSubmit?.(e.target); });
app.addEventListener('input', e => { if (e.target.matches('[data-search]')) S.onSearch?.(e.target.value); });
document.addEventListener('keydown', e => { if (!e.target.closest('input, textarea')) S.onKey?.(e); });

// ---- sign-in gate -------------------------------------------------------------------------------
const signupHref = () => `/account/?mode=signup&next=${encodeURIComponent('/learn/' + location.hash)}`;
const signinHref = () => `/account/?next=${encodeURIComponent('/learn/' + location.hash)}`;
const gateBox = (title, text) => `<div class="ac-gate mt-plate">
  <span class="ac-badge ac-badge--lg">${icon('i-lock')}</span>
  <h2 class="ac-h2">${esc(title)}</h2>
  <p class="ac-sub">${esc(text)}</p>
  <div class="ac-gate__acts"><a class="mt-btn mt-btn--primary" href="${signupHref()}">Create a free account ${icon('i-arrow')}</a><a class="mt-btn" href="${signinHref()}">Sign in</a></div>
  <p class="ac-hint">Free forever. Your progress, XP and badges are saved to your account.</p>
</div>`;
function gateScreen(c, r) {
  S.on = null; S.onKey = null; S.onSubmit = null;
  const l = r.view === 'lesson' && c?.byId[r.lessonId];
  app.innerHTML = `${crumbs([['Dashboard', '#/'], ...(c ? [[c.title, '#/']] : []), [l ? `${U(c)} ${l.number}` : r.view === 'review' ? 'Review' : r.view === 'glossary' ? 'Glossary' : 'Results']])}
    ${l ? `<header class="ac-hero"><div><span class="ac-eyebrow">${U(c)} ${l.number} · about ${l.estMinutes} min</span><h1 class="ac-h1">${esc(l.title)}</h1></div></header>
      <div class="ac-card ac-card--obj ac-gate__preview"><h3 class="ac-card__title">In this ${u(c)} you will learn to…</h3><ul class="ac-checks">${l.objectives.map(o => `<li>${icon('i-check')}<span>${esc(o)}</span></li>`).join('')}</ul></div>` : ''}
    ${gateBox(l ? `Sign in to start this ${u(c)}` : 'Sign in to continue', 'Create a free GRIT account or sign in to open the lessons, track your progress and earn XP and badges.')}`;
}

// Signed in but the email isn't verified yet: nothing opens until it is.
function verifyScreen() {
  S.on = null; S.onKey = null; S.onSubmit = null;
  app.innerHTML = `<div class="ac-gate mt-plate">
    <span class="ac-badge ac-badge--lg">${icon('i-lock')}</span>
    <h2 class="ac-h2">Verify your email to start learning</h2>
    <p class="ac-sub">We sent a link to ${esc(S.unverified)}. Open it to confirm your account, then come back to this lesson.</p>
    <div class="ac-gate__acts"><a class="mt-btn mt-btn--primary" href="${signinHref()}">I've verified · continue ${icon('i-arrow')}</a></div>
  </div>`;
}

// ---- paid programs ------------------------------------------------------------------------------
// Paid programs the member owns, fetched once per page load (null until known).
let owned = null;
async function enrolled(id) {
  if (!S.user) return false;
  if (!owned) { try { owned = new Set((await payApi('/me/access')).courses || []); } catch { return false; } }
  return owned.has(id);
}
const isLocked = c => c.kind === 'paid' && !owned?.has(c.id);
function buyScreen(c) {
  S.on = (act, ds, el) => {
    if (act !== 'buy') return;
    // Add this program to the cart, keeping anything already in it, then go to checkout.
    try {
      const cart = JSON.parse(localStorage.getItem('grit-cart')) || [];
      if (!cart.some(x => x.id === c.id)) cart.push({ id: c.id, title: c.title, price: c.price, categoryLabel: 'Paid program · lifetime' });
      localStorage.setItem('grit-cart', JSON.stringify(cart));
    } catch { /* storage blocked: checkout will show an empty cart */ }
    startCheckout(toast, el);
  };
  S.onKey = null; S.onSubmit = null;
  const price = `$${c.price.toFixed(2)}`;
  app.innerHTML = `${crumbs([['Dashboard', '#/'], [c.title]])}
  <section class="ac-program">
    ${c.cover ? `<img class="ac-program__cover" src="${esc(c.cover)}" alt="${esc(c.title)} cover" />` : ''}
    <div class="ac-program__body">
      <span class="ac-eyebrow">${esc(c.label || 'Paid program')}</span>
      <h1 class="ac-h1">${esc(c.title)}</h1>
      <p class="ac-next__hook">${esc(c.subtitle || '')}</p>
      ${(c.intro || []).map(t => `<p class="ac-sub">${esc(t)}</p>`).join('')}
      <ul class="ac-checks">${c.modules.map(m => `<li>${icon('i-check')}<span>${esc(m.title.replace(/^Chapter \d+ · /, ''))}</span></li>`).join('')}</ul>
      <p class="ac-price"><strong>${price}</strong><span>one-time · lifetime access · ${c.order.length} lessons · ${esc(c.estMinutes)} minutes</span></p>
      <div class="ac-gate__acts"><button class="mt-btn mt-btn--primary" type="button" data-act="buy">Get the program · ${price} ${icon('i-arrow')}</button></div>
      <p class="ac-hint">Secure checkout. Earn the ${esc(c.badge?.name || 'program')} badge when you finish.</p>
    </div>
  </section>`;
}

// ---- pieces -------------------------------------------------------------------------------------
const ring = (pct, size = 76) => `<svg class="ac-ring" viewBox="0 0 36 36" width="${size}" height="${size}" role="img" aria-label="${pct}% complete">
  <circle cx="18" cy="18" r="15.5" class="ac-ring__track"/><circle cx="18" cy="18" r="15.5" class="ac-ring__bar" style="stroke-dasharray:${(pct * 97.4) / 100} 97.4"/>
  <text x="18" y="20.5" text-anchor="middle">${pct}%</text></svg>`;
const bar = pct => `<span class="ac-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></span>`;
const BADGE_ICONS = { 'first-lesson': 'b-flag', 'first-module': 'b-layers', 'streak-7': 'b-flame', 'perfect-lesson': 'b-target', 'course-complete': 'b-trophy' };
const badgeIcon = (id, c) => BADGE_ICONS[id] || c?.badge?.icon || 'i-star';
const badgeName = id => P.BADGES[id] || Object.values(S.courses).find(c => c.badge?.id === id)?.badge.name || id;
const statusIcon = st => st === 'completed' ? `<span class="ac-st is-done" title="Completed">${icon('i-check')}<span class="sr-only">Completed</span></span>`
  : st === 'in_progress' ? '<span class="ac-st is-now" title="In progress"><i></i><span class="sr-only">In progress</span></span>' : '<span class="ac-st" title="Not started"><span class="sr-only">Not started</span></span>';
const crumbs = items => `<nav class="ac-crumbs" aria-label="Breadcrumb">${items.map(([t, h]) => h ? `<a href="${h}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`).join('<span aria-hidden="true">/</span>')}</nav>`;

function stepsOf(lesson) {
  const s = [];
  if (lesson.video) s.push({ id: 'watch', label: 'Watch' });
  s.push({ id: 'learn', label: 'Learn' });
  if (lesson.activities.length) s.push({ id: 'activity', label: 'Try it' });
  if (lesson.keyTerms.length) s.push({ id: 'terms', label: 'Key terms' });
  if (lesson.quiz.length || lesson.recall.length) s.push({ id: 'practise', label: lesson.practiceLabel || 'Practise' });
  if (lesson.projectPrompt) s.push({ id: 'project', label: 'Your project' });
  s.push({ id: 'finish', label: 'Finish' });
  return s;
}
const minutesLeft = (lesson, l) => { const st = stepsOf(lesson); return Math.max(1, Math.round(lesson.estMinutes * (1 - (l?.step || 0) / st.length))); };

// ---- home / dashboard ---------------------------------------------------------------------------
function homeScreen() {
  S.on = homeAct; S.onKey = null; S.onSubmit = null;
  const courses = Object.values(S.courses);
  // Continue: the course touched most recently.
  const recent = courses.map(c => ({ c, t: Math.max(0, ...Object.values(S.p.courses[c.id]?.lessons || {}).map(l => l.lastVisitedAt || 0)) })).sort((a, b) => b.t - a.t)[0].c;
  const target = P.continueTarget(S.p, recent);
  const tl = target && recent.byId[target], tp = target && S.p.courses[recent.id]?.lessons[target];
  const stats = P.courseStats(S.p, recent);
  const due = P.dueCount(S.p);
  const started = tp && tp.status === 'in_progress';
  if (!S.user) {
    app.innerHTML = `<header class="ac-hero"><div><span class="ac-eyebrow">GRIT Academy</span><h1 class="ac-h1">Learn to build. Start free.</h1></div></header>
      ${gateBox('Create a free account to start learning', 'Watch, swipe, practise and earn badges. Sign in to open every chapter and save your progress across devices.')}
      ${courses.map(courseBlock).join('')}
      ${Object.values(UPCOMING).map(upcomingBlock).join('')}`;
    S.onSearch = null;
    return;
  }
  app.innerHTML = `
  <header class="ac-hero">
    <div><span class="ac-eyebrow">GRIT Academy</span><h1 class="ac-h1">${S.user?.displayName ? `Welcome back, ${esc(S.user.displayName.split(' ')[0])}.` : 'Your learning dashboard'}</h1></div>
    <label class="ac-search">${icon('i-search')}<span class="sr-only">Search lessons and key terms</span><input data-search type="search" class="mt-input" placeholder="Search lessons and key terms" /></label>
  </header>
  <div id="ac-results" class="ac-results" hidden></div>
    <section class="ac-grid">
    ${target ? `<a class="ac-continue mt-plate" href="#/c/${recent.id}/l/${target}">
      <span class="ac-eyebrow">${started ? 'Continue where you stopped' : stats.done ? 'Up next' : 'Start here'} · ${esc(recent.title)}</span>
      <strong class="ac-continue__title">${U(recent)} ${tl.number}: ${esc(tl.title)}</strong>
      <span class="ac-continue__meta">${started ? `${stepsOf(tl)[tp.step]?.label || 'Learn'} step · ` : ''}about ${minutesLeft(tl, tp)} min left</span>
      <span class="mt-btn mt-btn--primary ac-continue__btn">${started ? 'Continue' : 'Start'} ${icon('i-arrow')}</span>
    </a>` : `<a class="ac-continue mt-plate" href="#/c/${recent.id}/complete"><span class="ac-eyebrow">Program complete</span><strong class="ac-continue__title">${esc(recent.title)}</strong><span class="ac-continue__meta">You finished every chapter. See your score card.</span><span class="mt-btn mt-btn--primary ac-continue__btn">View results ${icon('i-arrow')}</span></a>`}
    <div class="ac-stats mt-plate">
      ${ring(stats.pct)}
      <dl>
        <div><dt>${U(recent)}s</dt><dd>${stats.done}/${stats.total}</dd></div>
        <div><dt>XP</dt><dd>${S.p.profile.xp}</dd></div>
        <div><dt>Day streak</dt><dd>${S.p.profile.streakDays || 0}</dd></div>
      </dl>
    </div>
    <a class="ac-review mt-plate" href="#/review"><span class="ac-eyebrow">Review</span><strong>${due ? `${due} item${due === 1 ? '' : 's'} due today` : 'Nothing due today'}</strong><span class="ac-sub">${due ? 'A quick 5-minute review keeps it fresh.' : 'Wrong answers and “practise again” cards come back here.'}</span></a>
    <a class="ac-review mt-plate" href="#/glossary"><span class="ac-eyebrow">Glossary</span><strong>${courses.filter(c => !isLocked(c)).reduce((n, c) => n + c.terms.length, 0)} key terms</strong><span class="ac-sub">Flip through every term in one deck.</span></a>
  </section>
  ${courses.map(courseBlock).join('')}
  ${Object.values(UPCOMING).map(upcomingBlock).join('')}
  ${badgesBlock()}`;
  S.onSearch = q => search(q);
}

function courseBlock(c) {
  // A paid program the member doesn't own yet shows as a product, linking to its program page.
  if (isLocked(c)) return `<section class="ac-course">
    <div class="ac-course__head"><div><span class="ac-eyebrow">${esc(c.label || 'Paid program')}</span><h2 class="ac-h2">${esc(c.title)}</h2><p class="ac-sub">${esc(c.subtitle || '')}</p></div>
    <ul class="ac-facts"><li>${esc(c.estMinutes)} minutes</li><li>${esc(c.level)}</li><li>${c.order.length} lessons</li><li>${c.modules.length} chapters</li></ul></div>
    <a class="mt-plate ac-soon" href="#/c/${c.id}/m/${c.modules[0].id}">${c.cover ? `<img src="${esc(c.cover)}" alt="" loading="lazy" />` : ''}<span><strong>$${c.price.toFixed(2)}</strong> one-time · lifetime access</span><span class="mt-btn mt-btn--primary">See the program ${icon('i-arrow')}</span></a>
  </section>`;
  const cp = S.p.courses[c.id] || P.emptyCourse(), st = P.courseStats(S.p, c), next = P.continueTarget(S.p, c);
  const lessonRow = id => {
    const l = c.byId[id], lp = cp.lessons[id];
    return `<li><a class="ac-lrow ${id === next ? 'is-next' : ''}" href="#/c/${c.id}/l/${id}">${statusIcon(lp?.status)}<span class="ac-lrow__n">${String(l.number).padStart(2, '0')}</span><span class="ac-lrow__t">${esc(l.title)}${id === next ? '<span class="ac-pill">Recommended next</span>' : ''}</span><span class="ac-lrow__m">${l.estMinutes} min</span></a></li>`;
  };
  const video = Object.values(c.videos).length;
  return `<section class="ac-course">
    <div class="ac-course__head">
      <div><span class="ac-eyebrow">${esc(c.label || '')}</span><h2 class="ac-h2">${esc(c.title)}</h2><p class="ac-sub">${esc(c.subtitle || '')}</p></div>
      <ul class="ac-facts"><li>${esc(c.estMinutes)} minutes</li><li>${esc(c.level)}</li><li>${c.order.length} ${u(c)}s</li>${video ? `<li>${video} explainer video</li>` : ''}</ul>
    </div>
    ${st.done === 0 ? `<div class="ac-intro">${c.intro.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
    ${c.modules.length === 1
      ? `<div class="mt-plate ac-module"><div class="ac-module__head"><strong>${esc(c.modules[0].title)}</strong>${bar(st.pct)}</div><ol class="ac-lessons">${c.order.map(lessonRow).join('')}</ol></div>`
      : `<div class="ac-modmap">${c.modules.map((m, i) => { const d = m.lessonIds.filter(id => cp.lessons[id]?.status === 'completed').length;
          return `<a class="mt-plate ac-modcard" href="#/c/${c.id}/m/${m.id}"><span class="ac-eyebrow">Module ${i + 1}</span><strong>${esc(m.title)}</strong>${bar(Math.round((d / m.lessonIds.length) * 100))}<span class="ac-sub">${d}/${m.lessonIds.length} lessons</span></a>`; }).join('')}</div>`}
    ${st.completed ? `<a class="mt-btn" href="#/c/${c.id}/complete">See your results ${icon('i-arrow')}</a>` : ''}
  </section>`;
}

function badgesBlock() {
  const all = { ...P.BADGES, ...Object.fromEntries(Object.values(S.courses).filter(c => c.badge).map(c => [c.badge.id, c.badge.name])) };
  return `<section class="ac-course"><h2 class="ac-h3">Badges</h2><ul class="ac-badges">${Object.entries(all).map(([id, name]) => {
    const has = S.p.profile.badges.includes(id);
    return `<li class="${has ? 'is-on' : ''}"><span class="ac-badge">${icon(badgeIcon(id, Object.values(S.courses).find(c => c.badge?.id === id)))}</span><span>${esc(name)}</span><span class="sr-only">${has ? 'earned' : 'not earned yet'}</span></li>`; }).join('')}</ul></section>`;
}

function search(q) {
  const box = document.getElementById('ac-results');
  q = q.trim().toLowerCase();
  if (q.length < 2) { box.hidden = true; return; }
  const hits = [];
  for (const c of Object.values(S.courses)) {
    for (const l of c.lessons) if (l.title.toLowerCase().includes(q)) hits.push(`<li><a href="#/c/${c.id}/l/${l.id}"><span class="ac-eyebrow">${U(c)} ${l.number}</span>${esc(l.title)}</a></li>`);
    for (const t of c.terms) if (t.term.toLowerCase().includes(q) || t.definition.toLowerCase().includes(q)) hits.push(`<li><a href="#/c/${c.id}/l/${t.lessonId}"><span class="ac-eyebrow">Key term · ${U(c)} ${c.byId[t.lessonId].number}</span>${esc(t.term)}<span class="ac-sub">${esc(t.definition)}</span></a></li>`);
  }
  box.hidden = false;
  box.innerHTML = hits.length ? `<ul>${hits.slice(0, 8).join('')}</ul>` : '<p class="ac-sub">No lessons or terms match that.</p>';
}
function homeAct() {}

// ---- module page --------------------------------------------------------------------------------
function moduleScreen(c, moduleId) {
  S.on = null; S.onKey = null;
  const m = c.modules.find(x => x.id === moduleId);
  if (!m) return go('#/');
  const cp = S.p.courses[c.id] || P.emptyCourse();
  const done = m.lessonIds.filter(id => cp.lessons[id]?.status === 'completed').length;
  app.innerHTML = `${crumbs([['Dashboard', '#/'], [c.title, '#/'], [m.title]])}
    <header class="ac-hero"><div><span class="ac-eyebrow">Module ${c.modules.indexOf(m) + 1} · ${done}/${m.lessonIds.length} lessons</span><h1 class="ac-h1">${esc(m.title)}</h1></div>${ring(Math.round((done / m.lessonIds.length) * 100), 64)}</header>
    <ol class="ac-lessons mt-plate ac-module">${m.lessonIds.map(id => { const l = c.byId[id];
      return `<li><a class="ac-lrow" href="#/c/${c.id}/l/${id}">${statusIcon(cp.lessons[id]?.status)}<span class="ac-lrow__n">${String(l.number).padStart(2, '0')}</span><span class="ac-lrow__t">${esc(l.title)}</span><span class="ac-lrow__m">${l.estMinutes} min</span></a></li>`; }).join('')}</ol>`;
}

// ---- lesson player ------------------------------------------------------------------------------
function lessonScreen(c, lessonId) {
  const lesson = c.byId[lessonId];
  const l = P.visit(S.p, c.id, lessonId);
  P.markActiveDay(S.p);
  save();
  const steps = stepsOf(lesson);
  // A finished chapter opens from the start again; an unfinished one resumes at its saved step and card.
  if (l.step >= steps.length || (l.status === 'completed' && l.step >= steps.length - 1)) l.step = 0;
  const ui = { qi: 0, ri: 0, ti: 0, earned: null };
  // Resume inside the practise step at the first unanswered item.
  ui.qi = Math.max(0, lesson.quiz.findIndex(q => !l.quiz[q.id])); if (lesson.quiz.every(q => l.quiz[q.id])) ui.qi = lesson.quiz.length;
  ui.ri = Math.max(0, lesson.recall.findIndex(r => !(l.recall[r.id]?.correct || l.recall[r.id]?.shown)));

  const draw = () => {
    const step = steps[l.step];
    const idx = c.order.indexOf(lessonId), nextId = c.order[idx + 1];
    app.innerHTML = `
    <div class="ac-player">
      <header class="ac-player__head">
        ${crumbs([['Dashboard', '#/'], [c.title, '#/'], [`${U(c)} ${lesson.number}`]])}
        <h1 class="ac-h2">${esc(lesson.title)}</h1>
        <ol class="ac-steps" aria-label="Lesson steps">${steps.map((s, i) => `<li><button type="button" data-act="goto" data-i="${i}" class="${i === l.step ? 'is-on' : i < l.step || l.status === 'completed' ? 'is-done' : ''}" ${i === l.step ? 'aria-current="step"' : ''}><span>${i + 1}</span>${esc(s.label)}</button></li>`).join('')}</ol>
      </header>
      <section class="ac-stage" id="ac-stage" aria-live="polite">${stepHTML(step)}</section>
      <nav class="ac-actionbar" aria-label="Lesson navigation">
        <button type="button" class="mt-btn" data-act="back" ${l.step === 0 ? 'disabled' : ''}>${icon('i-arrow', 'is-back')} Back</button>
        <span class="ac-actionbar__pos">${l.step + 1} / ${steps.length}</span>
        ${step.id === 'finish'
          ? (nextId ? `<a class="mt-btn mt-btn--primary" href="#/c/${c.id}/l/${nextId}">Next ${u(c)} ${icon('i-arrow')}</a>` : `<a class="mt-btn mt-btn--primary" href="#/c/${c.id}/complete">See your results ${icon('i-arrow')}</a>`)
          : `<button type="button" class="mt-btn mt-btn--primary" data-act="next" ${nextBlocked(step) ? 'disabled' : ''}>${nextLabel(step)} ${icon('i-arrow')}</button>`}
      </nav>
    </div>`;
    app.querySelector('.ac-steps .is-on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' });
    if (step.id === 'watch') wireVideo();
    if (step.id === 'learn') wireSwipe('[data-deck]', d => moveCard(d));
    if (step.id === 'terms') wireSwipe('[data-flipdeck]', d => moveTerm(d));
    if (step.id === 'finish' && !reduced) requestAnimationFrame(() => document.querySelector('.ac-done')?.classList.add('is-in'));
    const focus = app.querySelector('.ac-input:not([readonly])');
    if (focus && step.id === 'practise' && ui.qi >= lesson.quiz.length) focus.focus({ preventScroll: true });
  };

  // "Next" is only held back on the practise step until the current item is answered (never by score).
  const nextBlocked = step => step.id === 'practise' && !P.practiceAttempted(lesson, l) && !(ui.qi < lesson.quiz.length ? l.quiz[lesson.quiz[ui.qi].id] : (l.recall[lesson.recall[ui.ri]?.id]?.correct || l.recall[lesson.recall[ui.ri]?.id]?.shown));
  const nextLabel = step => {
    if (step.id === 'learn' && l.cardIndex < cardsOf().length - 1) return 'Next card';
    if (step.id === 'practise' && !P.practiceAttempted(lesson, l)) return 'Next question';
    if (steps[l.step + 1]?.id === 'finish') return `Finish ${u(c)}`;
    return 'Next';
  };
  const cardsOf = () => [{ obj: true }, ...lesson.cards];

  function stepHTML(step) {
    if (step.id === 'watch') {
      const v = c.videos[lesson.video];
      const speeds = [0.75, 1, 1.25, 1.5, 2];
      return `<div class="ac-watch">
        ${v.src ? `<div class="ac-video"><video id="ac-video" controls preload="none" playsinline poster="${esc(v.poster || '')}" controlslist="nodownload noremoteplayback" disablepictureinpicture disableremoteplayback oncontextmenu="return false" aria-label="${esc(v.title)}"><source src="${esc(v.src)}" type="video/mp4"></video></div>
          <div class="ac-speed" role="group" aria-label="Playback speed"><span class="ac-eyebrow">Speed</span>${speeds.map(s => `<button type="button" data-act="speed" data-s="${s}" aria-pressed="${s === 1}">${s}×</button>`).join('')}</div>
          <p class="ac-legal">© ${new Date().getFullYear()} GRIT Technologies FZE LLC. All rights reserved. This video and all program materials are licensed to you for personal, non-commercial viewing on GRIT Academy only. Downloading, recording, copying, reproducing, repurposing, redistributing, publicly displaying or sharing any part of them outside GRIT Academy without our prior written permission is prohibited and may result in removal of access and legal action. See our <a href="/terms/">Terms &amp; Conditions</a>.</p>`
        : `<div class="ac-video ac-video--soon">${icon('i-play')}<strong>Video coming soon</strong><span class="ac-sub">Read the transcript below in the meantime.</span></div>`}
        <h2 class="ac-h3">${esc(v.title)}</h2>
        ${v.transcript?.length ? `<details class="ac-transcript" ${v.src ? '' : 'open'}><summary>Transcript</summary><div>${v.transcript.map(t => `<p>${esc(t)}</p>`).join('')}</div></details>` : ''}
      </div>`;
    }
    if (step.id === 'learn') {
      const cards = cardsOf(), i = Math.min(l.cardIndex, cards.length - 1);
      return `<div class="ac-deck" data-deck tabindex="-1" aria-roledescription="carousel" aria-label="Learning cards">
        <div class="ac-deck__track" style="--i:${i}">${cards.map((cd, k) => `<div class="ac-deck__slide" aria-hidden="${k !== i}" ${k !== i ? 'inert' : ''}>${cd.obj ? objectivesCard(lesson.objectives, lesson.estMinutes, u(c)) : cardHTML(cd)}</div>`).join('')}</div>
        <div class="ac-deck__nav"><button type="button" class="ac-round" data-act="card" data-d="-1" aria-label="Previous card" ${i === 0 ? 'disabled' : ''}>${icon('i-arrow', 'is-back')}</button>
          <span class="ac-dots" aria-label="Card ${i + 1} of ${cards.length}">${cards.map((_, k) => `<i class="${k === i ? 'is-on' : k < i ? 'is-done' : ''}"></i>`).join('')}</span>
          <button type="button" class="ac-round" data-act="card" data-d="1" aria-label="Next card" ${i === cards.length - 1 ? 'disabled' : ''}>${icon('i-arrow')}</button></div>
        <p class="ac-hint ac-center">Swipe, or use the arrow keys</p>
      </div>`;
    }
    if (step.id === 'activity') return lesson.activities.map(a => activityHTML(a, l.activities[a.id])).join('');
    if (step.id === 'terms') {
      const t = lesson.keyTerms[Math.min(ui.ti, lesson.keyTerms.length - 1)], tst = l.terms[t.term];
      return `<div class="ac-terms" data-flipdeck>
        <span class="ac-eyebrow">Key terms · ${Math.min(ui.ti, lesson.keyTerms.length - 1) + 1} of ${lesson.keyTerms.length}</span>
        ${flipHTML(t, ui.flipped, `<div class="ac-flipacts"><button type="button" class="mt-btn" data-act="again" aria-pressed="${tst === 'again'}">${icon('i-repeat')} Practise again</button><button type="button" class="mt-btn mt-btn--primary" data-act="gotit" aria-pressed="${tst === 'got'}">${icon('i-check')} Got it</button></div>`)}
        <div class="ac-deck__nav"><button type="button" class="ac-round" data-act="term" data-d="-1" aria-label="Previous term" ${ui.ti === 0 ? 'disabled' : ''}>${icon('i-arrow', 'is-back')}</button>
          <span class="ac-dots">${lesson.keyTerms.map((x, k) => `<i class="${k === ui.ti ? 'is-on' : l.terms[x.term] ? 'is-done' : ''}"></i>`).join('')}</span>
          <button type="button" class="ac-round" data-act="term" data-d="1" aria-label="Next term" ${ui.ti >= lesson.keyTerms.length - 1 ? 'disabled' : ''}>${icon('i-arrow')}</button></div>
      </div>`;
    }
    if (step.id === 'practise') {
      if (ui.qi < lesson.quiz.length) { const q = lesson.quiz[ui.qi]; return questionHTML(q, l.quiz[q.id], { n: ui.qi + 1, of: lesson.quiz.length + lesson.recall.length }); }
      if (!lesson.recall.length) return '';
      const r = lesson.recall[Math.min(ui.ri, lesson.recall.length - 1)];
      return recallHTML(r, l.recall[r.id], { n: lesson.quiz.length + Math.min(ui.ri, lesson.recall.length - 1) + 1, of: lesson.quiz.length + lesson.recall.length });
    }
    if (step.id === 'project') {
      return `<article class="ac-card ac-card--project"><span class="ac-eyebrow">Optional</span><h3 class="ac-card__title">Try it on your own project</h3><pre class="ac-prompt">${esc(lesson.projectPrompt)}</pre>
        <div class="ac-flipacts"><button type="button" class="mt-btn" data-act="copy">${icon('i-copy')} Copy prompt</button><button type="button" class="mt-btn ${l.projectDone ? 'mt-btn--primary' : ''}" data-act="project" aria-pressed="${l.projectDone}">${icon('i-check')} ${l.projectDone ? 'Done' : 'Mark as done'}</button></div>
        <p class="ac-hint">You can skip this. It never blocks your progress.</p></article>`;
    }
    if (step.id === 'finish' && !P.practiceAttempted(lesson, l)) {
      const pi = steps.findIndex(s => s.id === 'practise');
      return `<div class="ac-empty">${icon('i-learn')}<h2 class="ac-h2">One step left</h2><p class="ac-sub">Answer the practice questions to complete this ${u(c)}. Right or wrong, every answer counts.</p><button type="button" class="mt-btn mt-btn--primary" data-act="goto" data-i="${pi}">Go to Practise ${icon('i-arrow')}</button></div>`;
    }
    if (step.id === 'finish') {
      const score = P.scoreOf(lesson, l), e = ui.earned;
      return `<div class="ac-done ${reduced ? 'is-in' : ''}">
        <div class="ac-done__burst" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36}deg"></i>`).join('')}</div>
        <span class="ac-badge ac-badge--lg">${icon(e?.badges?.length ? badgeIcon(e.badges[e.badges.length - 1], c) : 'i-star')}</span>
        <h2 class="ac-h2">${U(c)} ${lesson.number} complete</h2>
        <dl class="ac-done__stats">${score !== null ? `<div><dt>Score</dt><dd>${score}%</dd></div>` : ''}<div><dt>XP earned</dt><dd>+${e ? e.xp : 0}</dd></div><div><dt>Total XP</dt><dd>${S.p.profile.xp}</dd></div></dl>
        ${e?.badges?.length ? `<p class="ac-sub">New badge${e.badges.length > 1 ? 's' : ''}: ${e.badges.map(b => esc(badgeName(b))).join(', ')}</p>` : ''}
        ${lesson.quiz.some(q => l.quiz[q.id] && !l.quiz[q.id].correct) || lesson.recall.some(r => l.recall[r.id] && !l.recall[r.id].correct) ? '<p class="ac-sub">The questions you missed are in your Review.</p>' : ''}
      </div>`;
    }
    return '';
  }

  function enterFinish() {
    if (!P.practiceAttempted(lesson, l)) { ui.earned = null; return; }
    const before = S.p.profile.xp;
    const out = P.completeLesson(S.p, c, lessonId);
    // completeLesson resets the step for re-visits; keep the learner on the finish screen now.
    l.step = steps.length - 1;
    ui.earned = { xp: S.p.profile.xp - before + (ui.sessionXP || 0), badges: out.badges };
    save(true);
    if (out.courseDone) toast(`Program complete! You earned the ${c.badge?.name || 'program'} badge.`);
  }
  const setStep = i => {
    i = Math.max(0, Math.min(steps.length - 1, i));
    l.step = i; ui.flipped = false;
    if (steps[i].id === 'finish') enterFinish();
    save(); draw();
    document.getElementById('ac-stage')?.focus?.({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' });
  };
  const gain = n => { P.addXP(S.p, n); ui.sessionXP = (ui.sessionXP || 0) + n; };
  function moveCard(d) {
    const n = cardsOf().length, i = Math.max(0, Math.min(n - 1, l.cardIndex + d));
    if (i === l.cardIndex) return;
    l.cardIndex = i;
    if (i === n - 1 && !l.deckDone) { l.deckDone = true; gain(P.XP.deck); }
    save(); draw();
  }
  function moveTerm(d) { ui.ti = Math.max(0, Math.min(lesson.keyTerms.length - 1, ui.ti + d)); ui.flipped = false; draw(); }
  function wireVideo() {
    const v = document.getElementById('ac-video');
    if (!v) return;
    v.addEventListener('ended', () => { if (!l.videoDone) { l.videoDone = true; gain(P.XP.activity); save(); toast(`+${P.XP.activity} XP for watching`); } });
  }

  S.on = (act, ds, el) => {
    const step = steps[l.step];
    if (act === 'next') {
      if (step.id === 'learn' && l.cardIndex < cardsOf().length - 1) return moveCard(1);
      if (step.id === 'practise' && !P.practiceAttempted(lesson, l)) {
        if (ui.qi < lesson.quiz.length) ui.qi++; else ui.ri++;
        return draw();
      }
      return setStep(l.step + 1);
    }
    if (act === 'back') {
      if (step.id === 'learn' && l.cardIndex > 0) return moveCard(-1);
      return setStep(l.step - 1);
    }
    if (act === 'goto') return setStep(Number(ds.i));
    if (act === 'card') return moveCard(Number(ds.d));
    if (act === 'term') return moveTerm(Number(ds.d));
    if (act === 'speed') { const v = document.getElementById('ac-video'); v.playbackRate = Number(ds.s); app.querySelectorAll('[data-act="speed"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === ds.s)); return; }
    if (act === 'flip') { ui.flipped = !ui.flipped; return draw(); }
    if (act === 'gotit' || act === 'again') {
      const t = lesson.keyTerms[ui.ti], first = !l.terms[t.term];
      l.terms[t.term] = act === 'gotit' ? 'got' : 'again';
      const item = { id: `${c.id}:term:${t.term}`, kind: 'term', courseId: c.id, lessonId };
      if (act === 'again') P.queueWrong(S.p, item); else if (S.p.profile.review[item.id]) P.review(S.p, item, true);
      if (first) gain(P.XP.card);
      if (lesson.keyTerms.every(x => l.terms[x.term]) && !l.termsDone) { l.termsDone = true; gain(P.XP.deck); }
      save();
      if (ui.ti < lesson.keyTerms.length - 1) return moveTerm(1);
      return draw();
    }
    if (act === 'answer') {
      const q = lesson.quiz[ui.qi];
      if (l.quiz[q.id]) return;
      const correct = ds.value === q.options[q.correctIndex];
      l.quiz[q.id] = { choice: ds.value, correct };
      const item = { id: `${c.id}:${q.id}`, kind: 'quiz', courseId: c.id, lessonId, ref: q.id };
      if (correct) gain(P.XP.correct); else P.queueWrong(S.p, item);
      save(); return draw();
    }
    if (act === 'retry') { const r = lesson.recall[ui.ri]; l.recall[r.id] = { ...l.recall[r.id], retry: true }; delete l.recall[r.id].correct; l.recall[r.id] = { text: '', correct: false, retry: true }; draw(); app.querySelector('.ac-input')?.focus(); return; }
    if (act === 'show') { const r = lesson.recall[ui.ri]; l.recall[r.id] = { ...l.recall[r.id], shown: true, correct: false }; save(); return draw(); }
    if (act === 'copy') { navigator.clipboard?.writeText(lesson.projectPrompt).then(() => toast('Prompt copied.'), () => toast('Select the prompt and copy it.')); return; }
    if (act === 'project') { l.projectDone = !l.projectDone; save(); return draw(); }
    // activities
    const host = el.closest('[data-activity]');
    const a = host && lesson.activities.find(x => x.id === host.dataset.activity);
    if (a) {
      const prev = l.activities[a.id];
      const input = host.querySelector('[data-write]');
      const { st } = activityEvent(a, prev, act, input ? { ...ds, text: input.value } : ds);
      if (st.done && !prev?.done) gain(P.XP.activity + (st.correct ? P.XP.correct : 0));
      l.activities[a.id] = st;
      save(); draw();
      app.querySelector(`[data-activity="${a.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    }
  };
  S.onSubmit = form => {
    const r = lesson.recall.find(x => x.id === form.dataset.recall);
    if (!r) return;
    const text = form.answer.value;
    if (!text.trim()) return form.answer.focus();
    const correct = P.matchAnswer(text, r.answer, r.accept);
    const prev = l.recall[r.id];
    l.recall[r.id] = { text, correct };
    const item = { id: `${c.id}:${r.id}`, kind: 'recall', courseId: c.id, lessonId, ref: r.id };
    if (correct && !prev?.retry) gain(P.XP.correct);
    if (!correct && !prev) P.queueWrong(S.p, item);
    save(); draw();
  };
  S.onKey = e => {
    const step = steps[l.step];
    if (step.id === 'learn' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); moveCard(e.key === 'ArrowRight' ? 1 : -1); }
    else if (step.id === 'terms' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); moveTerm(e.key === 'ArrowRight' ? 1 : -1); }
    else if (step.id === 'practise' && ui.qi < lesson.quiz.length && /^[1-9]$/.test(e.key)) {
      const b = app.querySelectorAll('.ac-opt')[Number(e.key) - 1]; if (b && !b.disabled) { e.preventDefault(); b.click(); }
    }
  };
  draw();
}

// Pointer swipe on decks (touch and mouse). Ignores small movements and vertical scrolls.
function wireSwipe(sel, move) {
  const el = app.querySelector(sel);
  if (!el) return;
  let x0 = null, y0 = null;
  el.addEventListener('pointerdown', e => { if (e.target.closest('button, a, input')) return; x0 = e.clientX; y0 = e.clientY; });
  el.addEventListener('pointerup', e => {
    if (x0 === null) return;
    const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) move(dx < 0 ? 1 : -1);
  });
  el.addEventListener('pointercancel', () => { x0 = null; });
}

// ---- course completion --------------------------------------------------------------------------
function completeScreen(c) {
  S.on = null; S.onKey = null;
  const st = P.courseStats(S.p, c), done = st.completed, n = c.completion.next;
  if (!done) {
    const t = P.continueTarget(S.p, c);
    app.innerHTML = `${crumbs([['Dashboard', '#/'], [c.title, '#/'], ['Results']])}<div class="ac-empty">${icon('i-learn')}<h1 class="ac-h2">Almost there</h1><p class="ac-sub">You've finished ${st.done} of ${st.total} ${u(c)}s. Complete them all to earn the ${esc(c.badge?.name || '')} badge.</p>${t ? `<a class="mt-btn mt-btn--primary" href="#/c/${c.id}/l/${t}">Continue ${icon('i-arrow')}</a>` : ''}</div>`;
    return;
  }
  app.innerHTML = `${crumbs([['Dashboard', '#/'], [c.title, '#/'], ['Program completed']])}
  <section class="ac-complete">
    <div class="ac-done is-in"><div class="ac-done__burst" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg"></i>`).join('')}</div>
      <span class="ac-eyebrow">Program completed</span>
      <span class="ac-badge ac-badge--xl">${icon(c.badge?.icon || 'i-star')}</span>
      <strong class="ac-badge__name">${esc(c.badge?.name || '')}</strong>
      <h1 class="ac-h1">${esc(c.completion.title)}</h1>
      <p class="ac-sub">${esc(c.completion.lead)}</p>
      <dl class="ac-done__stats">
        <div><dt>${U(c)}s</dt><dd>${st.done}/${st.total}</dd></div>
        <div><dt>Learning time</dt><dd>${fmtTime(st.seconds)}</dd></div>
        <div><dt>Knowledge check</dt><dd>${st.score ?? 0}%</dd></div>
        <div><dt>XP</dt><dd>${S.p.profile.xp}</dd></div>
      </dl>
    </div>
    <section class="ac-share mt-plate" aria-labelledby="ac-share-h">
      <div class="ac-share__card"><canvas id="ac-card" width="1080" height="1350" aria-hidden="true"></canvas><img id="ac-card-img" alt="Your score card for ${esc(c.title)}" hidden /></div>
      <div class="ac-share__side">
        <span class="ac-eyebrow">Your score card</span>
        <h2 class="ac-h2" id="ac-share-h">Share what you learned</h2>
        ${c.nameField ? `<label class="ac-eyebrow" for="ac-kidname">Program completed by</label>
        <div class="ac-recall"><input id="ac-kidname" class="mt-input ac-input" maxlength="40" autocomplete="off" placeholder="Enter kid's name here" /><button type="button" class="mt-btn" data-act="setname">Add to card</button></div>` : ''}
        <p class="ac-sub">Post your score card and invite friends to ${c.kind === 'paid' ? 'take the program too' : 'try it free'}.</p>
        <label class="ac-eyebrow" for="ac-caption">Caption</label>
        <textarea id="ac-caption" class="mt-input ac-caption" rows="5">${esc(caption(c))}</textarea>
        <button type="button" class="mt-btn mt-btn--primary ac-share__native" data-act="native" hidden>${icon('i-arrow')} Share my score card</button>
        <button type="button" class="ac-sbtn ac-sbtn--wa" data-act="share" data-to="whatsapp">${icon('s-whatsapp')}Share on WhatsApp</button>
        <div class="ac-share__btns">
          <button type="button" class="ac-sbtn" data-act="share" data-to="linkedin">${icon('s-linkedin')}LinkedIn</button>
          <button type="button" class="ac-sbtn" data-act="share" data-to="x">${icon('s-x')}X</button>
          <button type="button" class="ac-sbtn" data-act="share" data-to="facebook">${icon('s-facebook')}Facebook</button>
          <button type="button" class="ac-sbtn" data-act="share" data-to="instagram">${icon('s-instagram')}Instagram</button>
        </div>
        <div class="ac-share__btns"><button type="button" class="mt-btn mt-btn--primary" data-act="download">${icon('i-down')} Download card</button><button type="button" class="mt-btn" data-act="copycap">${icon('i-copy')} Copy caption</button></div>
        <p class="ac-share__hint" id="ac-share-hint" role="status" hidden></p>
        <p class="ac-hint" id="ac-share-tip">WhatsApp, LinkedIn, Facebook and X show your score card as the post preview. Instagram takes the image itself: on a phone it opens straight in the app; on a computer we download it for you.</p>
      </div>
    </section>
    ${c.completion.explored ? `<div class="ac-intro"><h2 class="ac-h3">What you've explored</h2><ul class="ac-checks">${c.completion.explored.map(x => `<li>${icon('i-check')}<span>${esc(x)}</span></li>`).join('')}</ul></div>` : ''}
    <div class="ac-intro">${c.completion.message.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    ${(n || []).map((x, i) => nextCard(x, i)).join('')}
    <a class="mt-btn" href="#/">Back to dashboard</a>
  </section>`;
  const badges = S.p.profile.badges.filter(b => b === c.badge?.id || P.BADGES[b]).map(b => ({ id: b, name: badgeName(b), icon: badgeIcon(b, c) }));
  // Kids programs: the card shows the name typed in "Program completed by" (redrawn when it changes).
  const kidName = () => { try { return localStorage.getItem(`grit-kidname-${c.id}`) || ''; } catch { return ''; } };
  const nameBox = document.getElementById('ac-kidname');
  if (nameBox) nameBox.value = kidName();
  let share = makeCard(c.nameField ? kidName() : S.user?.displayName || '');
  function makeCard(name) {
    const cv = document.getElementById('ac-card'), img = document.getElementById('ac-card-img');
    cv.hidden = false; if (img) img.hidden = true;
    const h = shareCard(cv, {
    course: c, stats: st, xp: S.p.profile.xp, badges, name,
    beforeUpload: () => S.store.save(S.p),
    // Show the finished card as an image, so phones can also long-press to save it.
    onReady: s => {
      if (share !== h) return; // a newer card (new name) replaced this one
      const img = document.getElementById('ac-card-img'), cv = document.getElementById('ac-card');
      if (s.href && img) { img.src = s.href; img.hidden = false; cv.hidden = true; }
      if (h.canShareFile()) document.querySelector('.ac-share__native')?.removeAttribute('hidden');
    },
    });
    return h;
  }
  const setName = () => {
    const v = (nameBox?.value || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    try { localStorage.setItem(`grit-kidname-${c.id}`, v); } catch { /* */ }
    share = makeCard(v);
    toast(v ? `Card updated for ${v}.` : 'Name removed from the card.');
  };
  nameBox?.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); setName(); } });
  S.on = (act, ds) => {
    if (act === 'setname') return setName();
    const text = () => document.getElementById('ac-caption').value;
    if (act === 'download') return toast(share.download() ? 'Score card downloaded.' : 'Your card is still being prepared. Try again in a moment.');
    if (act === 'copycap') return toast(share.copy(text()) ? 'Caption copied.' : 'Select the caption and copy it.');
    if (act === 'native') return share.nativeShare(text());
    if (act === 'share') return share.to(ds.to, text(), toast, html => {
      const h = document.getElementById('ac-share-hint'); h.innerHTML = `${icon('i-check')}<span>${html}</span>`; h.hidden = false;
    });
  };
}

// A "what's next" card after a program: another free program, or an upcoming paid one.
function nextCard(n, i = 0) {
  const free = S.courses[n.program], up = UPCOMING[n.program];
  if (free) {
    const st = P.courseStats(S.p, free), started = st.done > 0;
    const href = st.completed ? `#/c/${free.id}/complete` : `#/c/${free.id}/l/${P.continueTarget(S.p, free) || free.order[0]}`;
    return `<article class="mt-plate ac-upsell ac-next ${i === 0 ? 'is-first' : ''}">
      ${free.cover ? `<a href="${href}" class="ac-next__img"><img src="${esc(free.cover.replace('/cover.webp', '/cover-800.webp'))}" alt="" loading="lazy" /></a>` : ''}
      <div class="ac-next__body"><span class="ac-eyebrow">${esc(n.eyebrow)}</span>
      <p class="ac-next__hook">${esc(n.hook || n.text || '')}</p>
      <h2 class="ac-h2">${esc(free.title)}</h2><p class="ac-sub">${esc(free.subtitle || '')}</p>
      <p class="ac-facts-line">${free.order.length} ${u(free)}s · ${esc(free.estMinutes)} minutes · ${free.kind === 'paid' ? `$${free.price.toFixed(2)} one-time` : 'Free'}</p>
      <a class="mt-btn mt-btn--primary" href="${href}">${esc(st.completed ? 'See your results' : started ? 'Continue' : n.cta)} ${icon('i-arrow')}</a></div>
    </article>`;
  }
  if (up) return `<article class="mt-plate ac-upsell ac-next">
      <a href="#/p/${up.id}" class="ac-next__img"><img src="${esc(up.cover)}" alt="" loading="lazy" /></a>
      <div class="ac-next__body"><span class="ac-eyebrow">${esc(n.eyebrow)}</span>
      <p class="ac-next__hook">${esc(n.hook || n.text || '')}</p>
      <h2 class="ac-h2">${esc(up.title)}</h2><p>${esc(up.tagline)}</p>
      <p class="ac-facts-line">${up.facts.slice(0, 4).map(esc).join(' · ')}</p>
      <p class="ac-price"><strong>${esc(up.price)}</strong><span>${esc(up.priceNote)}</span></p>
      <a class="mt-btn ${i === 0 ? 'mt-btn--primary' : ''}" href="#/p/${up.id}">${esc(n.cta)} ${icon('i-arrow')}</a></div>
    </article>`;
  return '';
}

// Dashboard block for an upcoming paid program.
const upcomingBlock = up => `<section class="ac-course">
  <div class="ac-course__head"><div><span class="ac-eyebrow">${esc(up.label)} · Coming soon</span><h2 class="ac-h2">${esc(up.title)}</h2><p class="ac-sub">${esc(up.tagline)}</p></div>
  <ul class="ac-facts">${up.facts.slice(0, 4).map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>
  <a class="mt-plate ac-soon" href="#/p/${up.id}"><img src="${esc(up.cover)}" alt="" loading="lazy" /><span><strong>${esc(up.price)}</strong> ${esc(up.priceNote)}</span><span class="mt-btn">See the program ${icon('i-arrow')}</span></a>
</section>`;

// Public page for an upcoming program: what it is, price, and a notify form.
function programScreen(id) {
  const up = UPCOMING[id];
  if (!up) return go('#/');
  S.on = null; S.onKey = null;
  app.innerHTML = `${crumbs([['Dashboard', '#/'], [up.title]])}
  <section class="ac-program">
    <img class="ac-program__cover" src="${esc(up.cover)}" alt="${esc(up.title)} cover" />
    <div class="ac-program__body">
      <span class="ac-eyebrow">${esc(up.label)} · Coming soon</span>
      <h1 class="ac-h1">${esc(up.title)}</h1>
      <p class="ac-next__hook">${esc(up.tagline)}</p>
      ${up.text.map(t => `<p class="ac-sub">${esc(t)}</p>`).join('')}
      <ul class="ac-checks">${up.facts.map(f => `<li>${icon('i-check')}<span>${esc(f)}</span></li>`).join('')}</ul>
      <p class="ac-price"><strong>${esc(up.price)}</strong><span>${esc(up.priceNote)}</span></p>
      <form class="ac-notify mt-plate" data-notify="${esc(up.id)}" autocomplete="on">
        <label class="ac-eyebrow" for="n-email">Get notified when it opens</label>
        <div class="ac-recall"><input id="n-email" name="email" type="email" required class="mt-input ac-input" placeholder="you@email.com" value="${esc(S.user?.email || '')}" /><button class="mt-btn mt-btn--primary" type="submit">Notify me</button></div>
        <p class="ac-hint">One email when it opens. No spam.</p>
      </form>
    </div>
  </section>`;
  S.onSubmit = async form => {
    const email = form.email.value.trim(), btn = form.querySelector('button');
    if (!email) return;
    btn.disabled = true;
    const lead = saveLead({ kind: 'waitlist', topic: up.tag, email, name: S.user?.displayName || '', page: '/learn/#/p/' + up.id });
    const brevo = fetch(`${PAY_API}/waitlist`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, name: S.user?.displayName || '', tag: up.tag }) })
      .then(r => (r.ok ? r : Promise.reject(new Error('waitlist'))));
    const [a, b] = await Promise.allSettled([lead, brevo]);
    if (a.status === 'rejected' && b.status === 'rejected') { btn.disabled = false; toast("We couldn't save that. Please try again."); return; }
    form.innerHTML = `<div class="ac-fb is-right" role="status">${icon('i-check')}<div><strong>You're on the list.</strong> We'll email ${esc(email)} when ${esc(up.title)} opens.</div></div>`;
  };
}

// ---- review (Leitner) ---------------------------------------------------------------------------
function findItem(it) {
  const c = S.courses[it.courseId], lesson = c?.byId[it.lessonId];
  if (!lesson) return null;
  if (it.kind === 'quiz') return { c, lesson, q: lesson.quiz.find(q => q.id === it.ref) };
  if (it.kind === 'recall') return { c, lesson, r: lesson.recall.find(r => r.id === it.ref) };
  if (it.kind === 'term') return { c, lesson, t: lesson.keyTerms.find(t => `${c.id}:term:${t.term}` === it.id) };
  return null;
}
function reviewScreen() {
  const items = P.dueItems(S.p).filter(findItem);
  const ui = { i: 0, ans: {}, right: 0, flipped: false };
  const draw = () => {
    if (!items.length || ui.i >= items.length) {
      app.innerHTML = `${crumbs([['Dashboard', '#/'], ['Review']])}<div class="ac-empty">${icon('i-check')}<h1 class="ac-h2">${items.length ? 'Review done' : 'Nothing to review today'}</h1>
        <p class="ac-sub">${items.length ? `${ui.right} of ${items.length} right. Items you got right come back later; the rest come back tomorrow.` : 'Wrong answers and “practise again” cards show up here when they are due.'}</p><a class="mt-btn mt-btn--primary" href="#/">Back to dashboard</a></div>`;
      S.on = null; return;
    }
    const it = items[ui.i], f = findItem(it), a = ui.ans[it.id];
    let body;
    if (f.q) body = questionHTML({ ...f.q, id: `rv-${f.q.id}` }, a);
    else if (f.r) body = recallHTML({ ...f.r, id: `rv-${f.r.id}` }, a);
    else body = flipHTML(f.t, ui.flipped, a ? `<p class="ac-sub ac-center">${a.correct ? 'Nice. It comes back later.' : 'It comes back tomorrow.'}</p>` : `<div class="ac-flipacts"><button type="button" class="mt-btn" data-act="again">${icon('i-repeat')} Practise again</button><button type="button" class="mt-btn mt-btn--primary" data-act="gotit">${icon('i-check')} Got it</button></div>`);
    app.innerHTML = `${crumbs([['Dashboard', '#/'], ['Review']])}
      <div class="ac-player"><header class="ac-player__head"><span class="ac-eyebrow">5-minute review · ${ui.i + 1} of ${items.length}</span><h1 class="ac-h2">Review</h1>${bar(Math.round((ui.i / items.length) * 100))}<p class="ac-sub">From chapter ${f.lesson.number}: ${esc(f.lesson.title)}</p></header>
      <section class="ac-stage">${body}</section>
      <nav class="ac-actionbar"><a class="mt-btn" href="#/">End review</a><span></span><button type="button" class="mt-btn mt-btn--primary" data-act="next" ${a ? '' : 'disabled'}>Next ${icon('i-arrow')}</button></nav></div>`;
  };
  const grade = (it, correct, extra = {}) => { ui.ans[it.id] = { correct, ...extra }; if (correct) ui.right++; P.review(S.p, it, correct); save(); draw(); };
  S.on = (act, ds) => {
    const it = items[ui.i], f = it && findItem(it);
    if (act === 'next') { ui.i++; ui.flipped = false; return draw(); }
    if (act === 'answer' && f.q && !ui.ans[it.id]) return grade(it, ds.value === f.q.options[f.q.correctIndex], { choice: ds.value });
    if (act === 'flip') { ui.flipped = !ui.flipped; return draw(); }
    if ((act === 'gotit' || act === 'again') && !ui.ans[it.id]) return grade(it, act === 'gotit');
    if (act === 'show' && f.r) { ui.ans[it.id] = { ...ui.ans[it.id], shown: true, correct: false }; P.review(S.p, it, false); save(); return draw(); }
    if (act === 'retry' && f.r) { ui.ans[it.id] = { text: '', correct: false, retry: true }; return draw(); }
  };
  S.onSubmit = form => {
    const it = items[ui.i], f = findItem(it);
    if (!f?.r || !form.answer.value.trim()) return;
    const correct = P.matchAnswer(form.answer.value, f.r.answer, f.r.accept);
    if (correct || ui.ans[it.id]?.retry) {
      ui.ans[it.id] = { text: form.answer.value, correct };
      if (correct && !ui.ans[it.id].retry) ui.right++;
      P.review(S.p, it, correct && !ui.wrongOnce?.[it.id]); save(); return draw();
    }
    ui.wrongOnce = { ...(ui.wrongOnce || {}), [it.id]: true };
    ui.ans[it.id] = { text: form.answer.value, correct: false };
    draw();
  };
  S.onKey = e => { if (/^[1-9]$/.test(e.key)) { const b = app.querySelectorAll('.ac-opt')[Number(e.key) - 1]; if (b && !b.disabled) b.click(); } };
  draw();
}

// ---- glossary -----------------------------------------------------------------------------------
function glossaryScreen() {
  const all = Object.values(S.courses).filter(c => !isLocked(c)).flatMap(c => c.terms.map(t => ({ ...t, course: c })));
  const mods = Object.values(S.courses).filter(c => !isLocked(c)).flatMap(c => c.modules.map(m => ({ c, m })));
  const ui = { q: '', mod: '', flipped: new Set() };
  const draw = () => {
    const list = all.filter(t => (!ui.mod || t.moduleId === ui.mod) && (!ui.q || (t.term + ' ' + t.definition).toLowerCase().includes(ui.q)));
    document.getElementById('ac-gloss').innerHTML = list.length ? list.map((t, i) => `<li data-i="${all.indexOf(t)}">${flipHTML(t, ui.flipped.has(all.indexOf(t)))}<span class="ac-hint">${U(t.course)} ${t.course.byId[t.lessonId].number}</span></li>`).join('') : '<li class="ac-sub">No terms match that.</li>';
  };
  app.innerHTML = `${crumbs([['Dashboard', '#/'], ['Glossary']])}
    <header class="ac-hero"><div><span class="ac-eyebrow">Glossary · ${all.length} terms</span><h1 class="ac-h1">Key terms</h1></div>
      <label class="ac-search">${icon('i-search')}<span class="sr-only">Search terms</span><input data-search type="search" class="mt-input" placeholder="Search terms" /></label></header>
    ${mods.length > 1 ? `<div class="ac-chips" role="group" aria-label="Filter by module"><button type="button" class="ac-chip" data-act="mod" data-m="" aria-pressed="true">All</button>${mods.map(({ m }) => `<button type="button" class="ac-chip" data-act="mod" data-m="${m.id}" aria-pressed="false">${esc(m.title)}</button>`).join('')}</div>` : ''}
    <ul class="ac-glossary" id="ac-gloss"></ul>`;
  S.onSearch = q => { ui.q = q.trim().toLowerCase(); draw(); };
  S.on = (act, ds, el) => {
    if (act === 'flip') { const i = Number(el.closest('li').dataset.i); ui.flipped.has(i) ? ui.flipped.delete(i) : ui.flipped.add(i); draw(); app.querySelector(`li[data-i="${i}"] .ac-flip`)?.focus(); }
    if (act === 'mod') { ui.mod = ds.m; app.querySelectorAll('[data-act="mod"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === ds.m)); draw(); }
  };
  S.onKey = null;
  draw();
}

// ---- start --------------------------------------------------------------------------------------
async function useStore(store, user) {
  S.store = store; S.user = user; owned = null;
  try { S.p = await store.load(); }
  catch {
    S.p = await new LocalStore().load();
    if (user) toast("We couldn't reach your account progress. Using this device's progress for now.");
  }
  render();
}
// Local preview only (localhost + ?demo): acts as a signed-in learner, saving to this browser.
const DEMO = new URLSearchParams(location.search).has('demo') && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
if (DEMO) useStore(new LocalStore(), { uid: 'demo', displayName: 'Zahran Zarook' });
else if (isConfigured && auth) {
  let first = true;
  onAuthStateChanged(auth, user => {
    try { localStorage.setItem('grit-member', user ? '1' : '0'); } catch { /* */ }
    if (!first && (user?.uid === S.user?.uid)) return;
    first = false;
    // Unverified accounts learn nothing and save nothing until the email is confirmed.
    S.unverified = user && !user.emailVerified ? (user.email || 'your email') : '';
    useStore(user && user.emailVerified ? new AccountStore(user.uid) : new LocalStore(), user && user.emailVerified ? user : null);
  });
} else useStore(new LocalStore(), null);
