// GRIT AI Office downloads (/get/office/...): GitHub's API refusing (rate limit) must not stop a download.
// node --import ./workers/pay/test/loader.mjs --test workers/pay/test/office.test.mjs
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import worker, { _test } from '../src/index.js';

const store = new Map();
const env = { SITE: 'https://grittech.io', FIREBASE_PROJECT_ID: 'p', FILES: {
  get: async k => store.has(k) ? { text: async () => store.get(k) } : null,
  put: async (k, v) => { store.set(k, typeof v === 'string' ? v : String(v)); },
} };
const REPO = 'zahranzarook/grit-ai-office-releases';
let gh; // what the fake GitHub does
const calls = [];
globalThis.fetch = async (url, init = {}) => {
  url = String(url); calls.push(url);
  if (url.startsWith('https://api.github.com/')) {
    if (gh.api === 'limited') return new Response('{"message":"API rate limit exceeded"}', { status: 403, headers: { 'x-ratelimit-remaining': '0' } });
    return new Response(JSON.stringify({ tag_name: gh.tag, assets: gh.files.map(n => ({ name: n, size: 123, browser_download_url: `https://github.com/${REPO}/releases/download/${gh.tag}/${n}` })) }), { status: 200 });
  }
  if (url === `https://github.com/${REPO}/releases/latest`) {
    if (gh.page === 'down') return new Response('', { status: 503 });
    return new Response(null, { status: 302, headers: { location: `https://github.com/${REPO}/releases/tag/${gh.tag}` } });
  }
  if (url.startsWith(`https://github.com/${REPO}/releases/expanded_assets/`)) {
    const links = gh.files.map(n => `<a href="/${REPO}/releases/download/${gh.tag}/${n}" rel="nofollow">${n}</a>`).join('\n');
    return new Response(`<ul>${links}<a href="/${REPO}/archive/refs/tags/${gh.tag}.zip">Source</a></ul>`, { status: 200 });
  }
  if (url.includes('/releases/download/')) {
    if (!url.includes(`/${gh.tag}/`)) return new Response('gone', { status: 404 });
    return new Response('INSTALLER', { status: 200, headers: { 'content-length': '9' } });
  }
  return new Response('?', { status: 404 });
};
const get = p => worker.fetch(new Request('https://pay.grittech.io/get/office/' + p), env);
const apiCalls = () => calls.filter(u => u.startsWith('https://api.github.com/')).length;

beforeEach(() => {
  store.clear(); calls.length = 0; _test.resetRelease();
  gh = { api: 'ok', page: 'ok', tag: 'v0.9.6', files: ['GRIT-AI-Office-0.9.6-mac-arm64.dmg', 'GRIT-AI-Office-0.9.6-mac-x86_64.dmg', 'GRIT-AI-Office-0.9.6-windows-setup.exe'] };
});

test('serves the installer and saves the release list', async () => {
  const r = await get('windows');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-disposition'), /GRIT-AI-Office-0\.9\.6-windows-setup\.exe/);
  assert.equal(await r.text(), 'INSTALLER');
  assert.equal(JSON.parse(store.get('_office/latest-release.json')).tag, 'v0.9.6');
});

test('many downloads ask GitHub\'s API once, not once each', async () => {
  for (const p of ['windows', 'mac-arm64', 'mac-x86_64', 'windows']) assert.equal((await get(p)).status, 200);
  _test.resetRelease(); // a new server instance still reads the shared saved copy
  assert.equal((await get('windows')).status, 200);
  assert.equal(apiCalls(), 1);
});

test('API rate-limited: falls back to the release page', async () => {
  gh.api = 'limited';
  const r = await get('mac-arm64');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-disposition'), /mac-arm64\.dmg/);
});

test('API and page both down: uses the last saved list, even if old', async () => {
  await get('windows');
  const saved = JSON.parse(store.get('_office/latest-release.json'));
  store.set('_office/latest-release.json', JSON.stringify({ ...saved, fetchedAt: 0 }));
  _test.resetRelease(); gh.api = 'limited'; gh.page = 'down';
  assert.equal((await get('windows')).status, 200);
});

test('nothing saved and GitHub unreachable: the busy message', async () => {
  gh.api = 'limited'; gh.page = 'down';
  const r = await get('windows');
  assert.equal(r.status, 503);
  assert.equal(r.headers.get('retry-after'), '60');
});

test('saved list points at a replaced release: looks again and serves the new file', async () => {
  await get('windows');
  gh.tag = 'v0.9.7'; gh.files = gh.files.map(n => n.replace('0.9.6', '0.9.7'));
  const r = await get('windows');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-disposition'), /0\.9\.7/);
});

test('uses GITHUB_TOKEN when set', async () => {
  let auth;
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => { if (String(url).startsWith('https://api.github.com/')) auth = init.headers?.authorization; return orig(url, init); };
  try { await worker.fetch(new Request('https://pay.grittech.io/get/office/windows'), { ...env, GITHUB_TOKEN: 't0k' }); }
  finally { globalThis.fetch = orig; }
  assert.equal(auth, 'Bearer t0k');
});

test('unknown platform', async () => assert.equal((await get('linux')).status, 404));
