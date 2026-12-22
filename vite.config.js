import { copyFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

// Every index.html in the project is a page (homepage, /account, generated /services/* and /store/*).
const SKIP = new Set(['node_modules', 'dist', 'public', '.git', 'src', 'scripts', 'demo-src', 'apps']);
function findPages(dir, out = {}) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) { if (!SKIP.has(name)) findPages(path, out); }
    else if (name === 'index.html') out[dir === '.' ? 'main' : dir.replace(/[\\/]/g, '-')] = resolve(path);
  }
  return out;
}

// OpenAI business-profile verification file (repo root). Copied into the build as a .htm file and served at
// /openai-business-profile-b8375dd3735b2edf4a4906503151f9d941002e7dd0abed0ed29fc0a1b156e019.html by a rewrite in firebase.json:
// a real .html file there would be redirected to the extension-less URL by cleanUrls, which the verifier rejects.
const ROOT_FILES = [['openai-business-profile-b8375dd3735b2edf4a4906503151f9d941002e7dd0abed0ed29fc0a1b156e019.html', 'openai-verification.htm']];

// Free tools: the 32 MB FFmpeg wasm is served from the R2 media bucket when MEDIA_BASE is set (tools/sync-media.mjs
// uploads it to the same versioned path). Empty = the audio/video converters use the copy Vite puts in dist/assets.
const FFMPEG_VERSION = JSON.parse(readFileSync('node_modules/@ffmpeg/core/package.json', 'utf8')).version;
const MEDIA_BASE = (process.env.MEDIA_BASE || '').replace(/\/$/, '');
const FFMPEG_WASM_KEY = `media/ffmpeg/${FFMPEG_VERSION}/ffmpeg-core.wasm`;

export default defineConfig({
  define: { __FFMPEG_WASM_CDN__: JSON.stringify(MEDIA_BASE ? `${MEDIA_BASE}/${FFMPEG_WASM_KEY}` : '') },
  build: { target: 'es2022', rollupOptions: { input: findPages('.') } },
  // @ffmpeg/ffmpeg starts its web worker from a file next to it; pre-bundling would move it and break `npm run dev`.
  optimizeDeps: { exclude: ['@ffmpeg/ffmpeg'] },
  plugins: [{
    name: 'copy-root-files',
    closeBundle() { for (const [from, to] of ROOT_FILES) copyFileSync(from, join('dist', to)); },
  }],
});
