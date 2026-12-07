// GRIT Academy progress logic. Pure functions only (no DOM, no storage), so it can be unit-tested.
// One progress object holds every course plus the learner profile:
//   { v, profile: { xp, streakDays, lastActiveDate, graceWeek, badges[], review{}, seconds }, courses: { [id]: course } }

export const XP = { card: 2, deck: 10, correct: 5, activity: 10, lesson: 30, course: 100 };
export const BOX_DAYS = [1, 2, 4, 7, 14];
export const BADGES = {
  'first-lesson': 'First lesson',
  'first-module': 'First module',
  'streak-7': '7-day streak',
  'perfect-lesson': 'Perfect lesson',
  'course-complete': 'Program complete',
};
const DAY = 86400000;

export const emptyProgress = () => ({ v: 1, profile: { xp: 0, streakDays: 0, lastActiveDate: null, graceWeek: null, badges: [], review: {}, seconds: 0 }, courses: {}, updatedAt: 0 });
export const emptyCourse = () => ({ lessons: {}, lastLessonId: null, completedAt: null, startedAt: null, badge: null });
export const emptyLesson = () => ({ status: 'not_started', step: 0, cardIndex: 0, quiz: {}, recall: {}, activities: {}, terms: {}, bestScore: null, attempts: 0, projectDone: false, seconds: 0, lastVisitedAt: null, completedAt: null });

export function courseOf(p, courseId) {
  if (!p.courses[courseId]) p.courses[courseId] = emptyCourse();
  return p.courses[courseId];
}
export function lessonOf(p, courseId, lessonId) {
  const c = courseOf(p, courseId);
  if (!c.lessons[lessonId]) c.lessons[lessonId] = emptyLesson();
  return c.lessons[lessonId];
}

// Opening a lesson marks it in progress and makes it the resume point.
export function visit(p, courseId, lessonId, now = Date.now()) {
  const c = courseOf(p, courseId), l = lessonOf(p, courseId, lessonId);
  if (l.status === 'not_started') l.status = 'in_progress';
  l.lastVisitedAt = now;
  c.lastLessonId = lessonId;
  c.startedAt ??= now;
  return l;
}

export function addXP(p, n) { p.profile.xp += n; return n; }
export function award(p, id) {
  if (p.profile.badges.includes(id)) return false;
  p.profile.badges.push(id); return true;
}

// ---- dates and streak -------------------------------------------------------------------------
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const weekOf = key => { const d = new Date(Date.parse(key)); const day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day); return d.toISOString().slice(0, 10); };

// Counts a learning day. One missed day per week is forgiven.
export function markActiveDay(p, today = dayKey()) {
  const pr = p.profile;
  if (pr.lastActiveDate === today) return pr.streakDays;
  const gap = pr.lastActiveDate ? daysBetween(pr.lastActiveDate, today) : null;
  if (gap === 1) pr.streakDays += 1;
  else if (gap === 2 && pr.graceWeek !== weekOf(today)) { pr.streakDays += 1; pr.graceWeek = weekOf(today); }
  else pr.streakDays = 1;
  pr.lastActiveDate = today;
  if (pr.streakDays >= 7) award(p, 'streak-7');
  return pr.streakDays;
}

// ---- spaced repetition (Leitner boxes: 1, 2, 4, 7, 14 days) -------------------------------------
export function review(p, item, correct, now = Date.now()) {
  const r = p.profile.review;
  const cur = r[item.id] || { box: 1, ...item };
  const box = correct ? Math.min(5, (r[item.id] ? cur.box + 1 : 2)) : 1;
  r[item.id] = { ...cur, ...item, box, dueAt: now + BOX_DAYS[box - 1] * DAY };
  return r[item.id];
}
// Wrong answers and "practise again" cards are due tomorrow; never-seen items are not queued.
export const queueWrong = (p, item, now = Date.now()) => review(p, item, false, now);
export function dueItems(p, now = Date.now(), limit = 10) {
  return Object.values(p.profile.review).filter(it => it.dueAt <= now).sort((a, b) => a.dueAt - b.dueAt).slice(0, limit);
}
export const dueCount = (p, now = Date.now()) => Object.values(p.profile.review).filter(it => it.dueAt <= now).length;

// ---- typed answers ------------------------------------------------------------------------------
export const normAnswer = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[-_]/g, ' ').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();
function lev(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}
export function matchAnswer(input, answer, accept = []) {
  const got = normAnswer(input);
  if (!got) return false;
  return [answer, ...accept].map(normAnswer).some(ok => ok === got || (ok.length > 6 && lev(ok, got) <= 1));
}

// ---- lessons and courses ------------------------------------------------------------------------
// A lesson is complete once every practice item has been attempted, whatever the score.
export function practiceAttempted(lesson, l) {
  return lesson.quiz.every(q => l.quiz?.[q.id] !== undefined) && lesson.recall.every(r => l.recall?.[r.id] !== undefined);
}
export function scoreOf(lesson, l) {
  const total = lesson.quiz.length + lesson.recall.length;
  if (!total) return null;
  const right = lesson.quiz.filter(q => l.quiz?.[q.id]?.correct).length + lesson.recall.filter(r => l.recall?.[r.id]?.correct).length;
  return Math.round((right / total) * 100);
}

// Marks a lesson complete; returns { xp, badges } earned now (nothing on a repeat finish).
export function completeLesson(p, course, lessonId, now = Date.now()) {
  const c = courseOf(p, course.id), l = lessonOf(p, course.id, lessonId), lesson = course.byId[lessonId];
  const out = { xp: 0, badges: [], courseDone: false };
  const score = scoreOf(lesson, l);
  l.bestScore = score === null ? l.bestScore : Math.max(l.bestScore ?? 0, score);
  l.attempts += 1;
  if (l.status === 'completed') return out;
  l.status = 'completed'; l.completedAt = now; l.step = 0; l.cardIndex = 0;
  out.xp += addXP(p, XP.lesson);
  if (award(p, 'first-lesson')) out.badges.push('first-lesson');
  if (score === 100 && award(p, 'perfect-lesson')) out.badges.push('perfect-lesson');
  const mod = course.modules.find(m => m.lessonIds.includes(lessonId));
  if (mod && mod.lessonIds.every(id => c.lessons[id]?.status === 'completed') && award(p, 'first-module')) out.badges.push('first-module');
  if (course.order.every(id => c.lessons[id]?.status === 'completed') && !c.completedAt) {
    c.completedAt = now; out.courseDone = true;
    out.xp += addXP(p, XP.course);
    if (award(p, 'course-complete')) out.badges.push('course-complete');
    if (course.badge) { c.badge = course.badge.id; if (award(p, course.badge.id)) out.badges.push(course.badge.id); }
  }
  return out;
}

export function courseStats(p, course) {
  const c = p.courses[course.id] || emptyCourse();
  const done = course.order.filter(id => c.lessons[id]?.status === 'completed').length;
  const seconds = course.order.reduce((s, id) => s + (c.lessons[id]?.seconds || 0), 0);
  const scores = course.order.map(id => scoreOf(course.byId[id], c.lessons[id] || emptyLesson())).filter(s => s !== null);
  return { done, total: course.order.length, pct: Math.round((done / course.order.length) * 100), seconds, score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null, completed: !!c.completedAt };
}

// Where "Continue" goes: the last lesson if unfinished, else the next unfinished one in order.
export function continueTarget(p, course) {
  const c = p.courses[course.id] || emptyCourse();
  const last = c.lastLessonId;
  if (last && c.lessons[last]?.status !== 'completed') return last;
  const from = last ? course.order.indexOf(last) : -1;
  const ordered = [...course.order.slice(from + 1), ...course.order.slice(0, from + 1)];
  return ordered.find(id => c.lessons[id]?.status !== 'completed') || null;
}

// ---- merging (local progress into the account, or two devices) ----------------------------------
const rank = { not_started: 0, in_progress: 1, completed: 2 };
function mergeLesson(a, b) {
  if (!a) return b; if (!b) return a;
  const newer = (b.lastVisitedAt || 0) > (a.lastVisitedAt || 0) ? b : a;
  return {
    ...newer,
    status: rank[a.status] >= rank[b.status] ? a.status : b.status,
    completedAt: a.completedAt || b.completedAt,
    quiz: { ...a.quiz, ...b.quiz }, recall: { ...a.recall, ...b.recall }, activities: { ...a.activities, ...b.activities }, terms: { ...a.terms, ...b.terms },
    bestScore: Math.max(a.bestScore ?? -1, b.bestScore ?? -1) < 0 ? null : Math.max(a.bestScore ?? -1, b.bestScore ?? -1),
    attempts: Math.max(a.attempts, b.attempts), seconds: Math.max(a.seconds || 0, b.seconds || 0),
    projectDone: a.projectDone || b.projectDone,
  };
}
export function merge(a, b) {
  if (!a) return b; if (!b) return a;
  const out = emptyProgress();
  const pa = a.profile, pb = b.profile;
  out.profile = {
    xp: Math.max(pa.xp, pb.xp),
    streakDays: (pa.lastActiveDate || '') >= (pb.lastActiveDate || '') ? pa.streakDays : pb.streakDays,
    lastActiveDate: [pa.lastActiveDate, pb.lastActiveDate].filter(Boolean).sort().pop() || null,
    graceWeek: pa.graceWeek || pb.graceWeek,
    badges: [...new Set([...pa.badges, ...pb.badges])],
    review: { ...pb.review, ...pa.review },
    seconds: Math.max(pa.seconds || 0, pb.seconds || 0),
  };
  for (const id of new Set([...Object.keys(a.courses), ...Object.keys(b.courses)])) {
    const ca = a.courses[id], cb = b.courses[id];
    if (!ca || !cb) { out.courses[id] = ca || cb; continue; }
    const lessons = {};
    for (const lid of new Set([...Object.keys(ca.lessons), ...Object.keys(cb.lessons)])) lessons[lid] = mergeLesson(ca.lessons[lid], cb.lessons[lid]);
    const newer = (cb.lessons[cb.lastLessonId]?.lastVisitedAt || 0) > (ca.lessons[ca.lastLessonId]?.lastVisitedAt || 0) ? cb : ca;
    out.courses[id] = { ...newer, lessons, completedAt: ca.completedAt || cb.completedAt, startedAt: Math.min(ca.startedAt || Infinity, cb.startedAt || Infinity) === Infinity ? null : Math.min(ca.startedAt || Infinity, cb.startedAt || Infinity), badge: ca.badge || cb.badge };
  }
  out.updatedAt = Math.max(a.updatedAt || 0, b.updatedAt || 0);
  return out;
}
