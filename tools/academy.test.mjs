// Unit tests for the Academy progress logic. Run: npm run test:academy
import test from 'node:test';
import assert from 'node:assert/strict';
import raw from '../src/academy/courses/understanding-ai.js';
import { normalise, validate } from '../src/academy/data.js';
import * as P from '../src/academy/progress.js';

const course = normalise(raw);
const DAY = 86400000;
const answerAll = (p, lessonId, correct = true) => {
  const l = P.lessonOf(p, course.id, lessonId), lesson = course.byId[lessonId];
  for (const q of lesson.quiz) l.quiz[q.id] = { choice: 'x', correct };
  for (const r of lesson.recall) l.recall[r.id] = { text: 'x', correct };
};

test('course data is valid', () => { assert.equal(validate(raw), true); assert.equal(course.order.length, 5); });

test('validation fails loudly on bad data', () => {
  const bad = structuredClone(raw); bad.lessons[0].quiz[0].correctIndex = 9; bad.modules[0].lessonIds.push('nope');
  assert.throws(() => validate(bad), /2 problem/);
});

test('resume: continue points at the last unfinished lesson, then the next one', () => {
  const p = P.emptyProgress();
  assert.equal(P.continueTarget(p, course), 'c01');
  P.visit(p, course.id, 'c02');
  const l = P.lessonOf(p, course.id, 'c02'); l.step = 3; l.cardIndex = 2;
  assert.equal(P.continueTarget(p, course), 'c02');
  answerAll(p, 'c02'); P.completeLesson(p, course, 'c02');
  assert.equal(P.continueTarget(p, course), 'c03');
  const again = JSON.parse(JSON.stringify(p));
  assert.equal(again.courses[course.id].lessons.c02.status, 'completed');
});

test('completion: all lessons done awards XP, badges and the course badge once', () => {
  const p = P.emptyProgress();
  let last;
  for (const id of course.order) { P.visit(p, course.id, id); answerAll(p, id); last = P.completeLesson(p, course, id); }
  assert.equal(last.courseDone, true);
  assert.ok(p.profile.badges.includes('course-complete') && p.profile.badges.includes('ai-explorer') && p.profile.badges.includes('perfect-lesson') && p.profile.badges.includes('first-module'));
  const xp = p.profile.xp;
  assert.deepEqual(P.completeLesson(p, course, 'c05').xp, 0);
  assert.equal(p.profile.xp, xp);
  assert.equal(P.courseStats(p, course).pct, 100);
  assert.equal(P.courseStats(p, course).score, 100);
});

test('wrong answers still complete the lesson', () => {
  const p = P.emptyProgress(); P.visit(p, course.id, 'c01'); answerAll(p, 'c01', false);
  assert.equal(P.practiceAttempted(course.byId.c01, P.lessonOf(p, course.id, 'c01')), true);
  P.completeLesson(p, course, 'c01');
  assert.equal(P.lessonOf(p, course.id, 'c01').status, 'completed');
  assert.equal(P.lessonOf(p, course.id, 'c01').bestScore, 0);
});

test('streak: consecutive days, one forgiven gap per week, reset after that', () => {
  const p = P.emptyProgress();
  assert.equal(P.markActiveDay(p, '2026-12-07'), 1);
  assert.equal(P.markActiveDay(p, '2026-12-07'), 1);
  assert.equal(P.markActiveDay(p, '2026-12-08'), 2);
  assert.equal(P.markActiveDay(p, '2026-12-10'), 3); // missed the 9th: forgiven
  assert.equal(P.markActiveDay(p, '2026-12-12'), 1); // second miss in the same week: reset
  for (const d of ['13', '14', '15', '16', '17', '18']) P.markActiveDay(p, `2026-12-${d}`);
  assert.equal(p.profile.streakDays, 7);
  assert.ok(p.profile.badges.includes('streak-7'));
});

test('Leitner: correct moves up a box, wrong goes back to box 1, intervals 1/2/4/7/14 days', () => {
  const p = P.emptyProgress(), now = 1_000_000, it = { id: 'c01-q1', kind: 'quiz' };
  assert.equal(P.queueWrong(p, it, now).box, 1);
  assert.equal(p.profile.review[it.id].dueAt, now + DAY);
  assert.equal(P.dueCount(p, now), 0);
  assert.equal(P.dueCount(p, now + DAY), 1);
  assert.equal(P.review(p, it, true, now).box, 2);
  assert.equal(p.profile.review[it.id].dueAt, now + 2 * DAY);
  P.review(p, it, true, now); P.review(p, it, true, now); P.review(p, it, true, now); P.review(p, it, true, now);
  assert.equal(p.profile.review[it.id].box, 5);
  assert.equal(p.profile.review[it.id].dueAt, now + 14 * DAY);
  assert.equal(P.review(p, it, false, now).box, 1);
  assert.equal(P.dueItems(p, now + 20 * DAY, 10).length, 1);
});

test('typed answers: case, spaces, punctuation, hyphens, accept list and one typo on long words', () => {
  assert.ok(P.matchAnswer('  GENERATIVE ', 'Generative'));
  assert.ok(P.matchAnswer('generative AI', 'Generative', ['generative ai']));
  assert.ok(P.matchAnswer('multi-step', 'Multi', ['multi step']));
  assert.ok(P.matchAnswer('halucination', 'Hallucination'));
  assert.ok(!P.matchAnswer('halucinaton', 'Hallucination'));
  assert.ok(!P.matchAnswer('lang', 'Language'));
  assert.ok(!P.matchAnswer('mult', 'Multi'));
  assert.ok(!P.matchAnswer('', 'Multi'));
});

test('merge: keeps the furthest status, union of answers and badges, highest XP', () => {
  const a = P.emptyProgress(), b = P.emptyProgress();
  P.visit(a, course.id, 'c01', 10); answerAll(a, 'c01'); P.completeLesson(a, course, 'c01', 11);
  P.visit(b, course.id, 'c02', 20); P.lessonOf(b, course.id, 'c02').step = 2; b.profile.xp = 5;
  const m = P.merge(a, b);
  assert.equal(m.courses[course.id].lessons.c01.status, 'completed');
  assert.equal(m.courses[course.id].lessons.c02.step, 2);
  assert.equal(m.courses[course.id].lastLessonId, 'c02');
  assert.equal(m.profile.xp, a.profile.xp);
  assert.ok(m.profile.badges.includes('first-lesson'));
});
