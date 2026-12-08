// GRIT Academy data access. The UI only talks to this module, so courses can later move to a CMS or API.
// Two content shapes are accepted and normalised into one:
//   1. GRIT course modules (src/academy/courses/*.js): cards[], activities[], videos{}
//   2. Flagship course.json style: explanation[], steps[], commonMistake, video{url,posterUrl,transcript}
const SOURCES = {
  'understanding-ai': () => import('./courses/understanding-ai.js'),
  'the-new-way-of-building': () => import('./courses/the-new-way-of-building.js'),
  'running-business-with-ai': () => import('./courses/running-business-with-ai.js'),
  'the-ai-generation': () => import('./courses/the-ai-generation.js'),
};

export const COURSE_IDS = Object.keys(SOURCES);
const cache = {};

export async function loadCourse(id) {
  if (!SOURCES[id]) throw new Error(`Unknown course: ${id}`);
  if (!cache[id]) cache[id] = SOURCES[id]().then(m => normalise(m.default));
  return cache[id];
}

const splitIdeas = paras => paras.map((p, i) => ({ title: i === 0 ? 'The idea' : '', body: [p] }));

export function normalise(raw) {
  const videos = { ...(raw.videos || {}) };
  const lessons = raw.lessons.map(l => {
    let video = l.video || null;
    // course.json style: video object on the lesson
    if (video && typeof video === 'object') {
      const key = `${l.id}-video`;
      videos[key] = { title: l.title, src: video.url || null, poster: video.posterUrl || null, transcript: video.transcript || [] };
      video = key;
    }
    let cards = l.cards;
    if (!cards) {
      cards = splitIdeas(l.explanation || []);
      if (l.steps?.length) cards.push({ title: 'Step by step', body: [], list: l.steps, ordered: true });
      if (l.commonMistake) cards.push({ title: 'Common mistake', tone: 'warning', body: [l.commonMistake] });
    }
    return {
      id: l.id, number: l.number, moduleId: l.moduleId, title: l.title, estMinutes: l.estMinutes || 5,
      objectives: l.objectives || [], video, cards,
      activities: l.activities || [], keyTerms: l.keyTerms || [],
      quiz: (l.quiz || []).map((q, i) => ({ id: `${l.id}-q${i + 1}`, q: q.q || q.question, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation || '' })),
      recall: (l.recall || []).map((r, i) => ({ id: `${l.id}-r${i + 1}`, prompt: cap(r.prompt), answer: r.answer, accept: r.accept || [] })),
      projectPrompt: l.projectPrompt || '',
      practiceLabel: l.practiceLabel || ''
    };
  });
  const course = { ...raw, videos, lessons, modules: raw.modules };
  course.byId = Object.fromEntries(lessons.map(l => [l.id, l]));
  course.order = raw.modules.flatMap(m => m.lessonIds);
  course.terms = lessons.flatMap(l => l.keyTerms.map(t => ({ ...t, lessonId: l.id, moduleId: l.moduleId })));
  return course;
}

const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

// Throws with a list of every problem, so a malformed course fails loudly (used by tools/check-courses.mjs).
export function validate(raw) {
  const errs = [];
  const need = (c, m) => { if (!c) errs.push(m); };
  need(raw.id && raw.title, 'course needs id and title');
  need(Array.isArray(raw.modules) && raw.modules.length, 'course needs modules[]');
  need(Array.isArray(raw.lessons) && raw.lessons.length, 'course needs lessons[]');
  const ids = new Set((raw.lessons || []).map(l => l.id));
  for (const m of raw.modules || []) for (const id of m.lessonIds || []) need(ids.has(id), `module ${m.id}: unknown lesson ${id}`);
  for (const l of raw.lessons || []) {
    const at = `lesson ${l.id}`;
    need(l.title, `${at}: missing title`);
    need((l.cards && l.cards.length) || (l.explanation && l.explanation.length), `${at}: needs cards[] or explanation[]`);
    if (typeof l.video === 'string') need(raw.videos?.[l.video], `${at}: video "${l.video}" not in videos{}`);
    for (const [i, q] of (l.quiz || []).entries()) {
      need(Array.isArray(q.options) && q.options.length >= 2, `${at} quiz ${i + 1}: needs 2+ options`);
      need(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex < (q.options || []).length, `${at} quiz ${i + 1}: bad correctIndex`);
    }
    for (const [i, r] of (l.recall || []).entries()) need(r.prompt && r.answer, `${at} recall ${i + 1}: needs prompt and answer`);
    for (const a of l.activities || []) {
      need(['sort', 'multi', 'tokens', 'compare', 'order', 'scenarios', 'write', 'pick'].includes(a.type), `${at}: unknown activity type ${a.type}`);
      need(a.id, `${at}: activity needs an id`);
      if (a.type === 'sort') need(a.items?.every(it => it.bucket >= 0 && it.bucket < a.buckets.length), `${at} ${a.id}: item bucket out of range`);
      if (a.type === 'multi' && !a.open) need(a.options?.some(o => o.correct), `${at} ${a.id}: needs at least one correct option`);
      if (a.type === 'scenarios') need(a.scenarios?.every(s => s.answer.every(x => a.choices.includes(x))), `${at} ${a.id}: scenario answer not in choices`);
      if (a.type === 'pick') need(a.options?.every(o => o.summary && o.steps?.length), `${at} ${a.id}: each option needs summary and steps`);
      if (a.type === 'write') need(a.example, `${at} ${a.id}: needs an example answer`);
      if (a.type === 'compare') need(a.correctIndex >= 0 && a.correctIndex < a.options.length, `${at} ${a.id}: bad correctIndex`);
    }
  }
  if (errs.length) throw new Error(`Course "${raw.id}" has ${errs.length} problem(s):\n- ${errs.join('\n- ')}`);
  return true;
}
