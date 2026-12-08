import { copyFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig } from 'vite';

// Every index.html in the project is a page (homepage, /account, generated /services/* and /store/*).
const SKIP = new Set(['node_modules', 'dist', 'public', '.git', 'src', 'scripts', 'demo-src']);
function findPages(dir, out = {}) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) { if (!SKIP.has(name)) findPages(path, out); }
    else if (name === 'index.html') out[dir === '.' ? 'main' : dir.replace(/[\\/]/g, '-')] = resolve(path);
  }
  return out;
}

// Root-level verification file, copied as-is to the site root.
const ROOT_FILES = ['openai-business-profile-b8375dd3735b2edf4a4906503151f9d941002e7dd0abed0ed29fc0a1b156e019.html'];

export default defineConfig({
  build: { target: 'es2022', rollupOptions: { input: findPages('.') } },
  plugins: [{
    name: 'copy-root-files',
    closeBundle() { for (const f of ROOT_FILES) copyFileSync(f, join('dist', f)); },
  }],
});
