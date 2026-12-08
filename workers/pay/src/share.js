// GRIT Academy score cards, shared as links whose preview image is the learner's own card.
// Social networks only take a link, so each card gets a page with Open Graph tags pointing at the image:
//   POST /share           (member) store the card image for a completed program, returns { url, image }
//   GET  /s/:id           share page: preview tags for Facebook / LinkedIn / X, then sends people to the program
//   GET  /s/:id.png       the card image
// Cards are stored in the private files bucket under shares/. One card per member and program (re-sharing
// replaces it), and only after the program is completed in their saved progress.
import { getDoc, userFromToken } from './google.js';

const MAX = 1_500_000;
const PROGRAMS = {
  'understanding-ai': { title: 'Understanding AI', path: '/learn/' },
  'the-new-way-of-building': { title: 'The New Way of Building', path: '/learn/' },
  'the-ai-generation': { title: 'The AI Generation: AI for Kids', path: '/learn/' },
  'running-business-with-ai': { title: 'Running a Business with AI', path: '/learn/#/c/running-business-with-ai/m/ch1', paid: true },
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function shareId(uid, program) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`grit-share:${uid}:${program}`));
  return [...new Uint8Array(h)].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
}
const isPng = b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
const isJpg = b => b[0] === 0xff && b[1] === 0xd8;

export async function saveShare(req, env, { json, fail }) {
  const user = await userFromToken(env, req);
  if (!user) return fail(req, 'Please sign in.', 401);
  const program = new URL(req.url).searchParams.get('program') || '';
  const meta = PROGRAMS[program];
  if (!meta) return fail(req, 'Unknown program.', 400);
  const doc = await getDoc(env, `users/${user.uid}/learning/progress`).catch(() => null);
  let done = false;
  try { done = !!JSON.parse(doc?.json || '{}').courses?.[program]?.completedAt; } catch { /* */ }
  if (!done) return fail(req, 'Finish the program to share your score card.', 403);
  const body = new Uint8Array(await req.arrayBuffer());
  if (!body.length || body.length > MAX || !(isPng(body) || isJpg(body))) return fail(req, 'The card image is not valid.', 400);
  const id = await shareId(user.uid, program);
  await env.FILES.put(`shares/${id}`, body, {
    httpMetadata: { contentType: isPng(body) ? 'image/png' : 'image/jpeg' },
    customMetadata: { program, name: String(user.name || '').slice(0, 80) },
  });
  const origin = new URL(req.url).origin;
  return json(req, { url: `${origin}/s/${id}`, image: `${origin}/s/${id}.png` });
}

export async function serveShare(req, env, rest) {
  const m = /^([a-f0-9]{16})(\.png)?$/.exec(rest);
  if (!m) return new Response('Not found', { status: 404 });
  const obj = await env.FILES.get(`shares/${m[1]}`);
  if (!obj) return Response.redirect(`${env.SITE}/learn/`, 302);
  if (m[2]) {
    return new Response(obj.body, { headers: { 'content-type': obj.httpMetadata?.contentType || 'image/png', 'cache-control': 'public, max-age=3600', etag: obj.httpEtag } });
  }
  const meta = PROGRAMS[obj.customMetadata?.program] || { title: 'GRIT', path: '/learn/' };
  const who = obj.customMetadata?.name;
  const url = `${new URL(req.url).origin}/s/${m[1]}`, img = `${url}.png?v=${encodeURIComponent(obj.etag)}`;
  const go = `${env.SITE}${meta.path}`;
  const title = `${who ? `${who} completed` : 'I completed'} "${meta.title}" on grittech.io`;
  const desc = meta.paid
    ? 'A practical, interactive program from www.grittech.io. Take it yourself and earn the badge.'
    : 'A free, interactive program from www.grittech.io. Try it for FREE too!';
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta property="og:type" content="website"><meta property="og:site_name" content="GRIT Technologies">
<meta property="og:url" content="${esc(url)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${esc(img)}">
<meta http-equiv="refresh" content="0; url=${esc(go)}"><link rel="canonical" href="${esc(go)}">
<style>body{font:16px system-ui,sans-serif;background:#101211;color:#E9ECE7;display:grid;place-items:center;min-height:100vh;margin:0}a{color:#9BC45A}</style>
</head><body><p><a href="${esc(go)}">Open ${esc(meta.title)} on grittech.io →</a></p></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
