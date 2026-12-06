// Fails loudly if any Academy course is malformed. Run: node tools/check-courses.mjs (also runs in npm run build).
import { readdirSync } from 'node:fs';
import { validate } from '../src/academy/data.js';

let bad = 0;
for (const f of readdirSync('src/academy/courses').filter(f => f.endsWith('.js'))) {
  const { default: course } = await import(`../src/academy/courses/${f}`);
  try { validate(course); console.log(`check-courses: ${course.id} OK (${course.lessons.length} lessons)`); }
  catch (e) { bad++; console.error(e.message); }
}
if (bad) process.exit(1);
