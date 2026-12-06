// Builds the protected live demos from their sources.
// demo-src/<name>/  (clean theme source, the version buyers get)  ->  public/demo/<name>/  (what the site serves)
// - Every JavaScript file gets the demo guard (src/demo/guard.js) and is obfuscated.
// - CSS is minified, HTML comments are stripped, READMEs are left out, pages are marked noindex.
// public/demo/<name>/ is generated: edit the theme in demo-src/, never in public/demo/.
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { transformSync } from 'esbuild';
import JavaScriptObfuscator from 'javascript-obfuscator';

const SRC = 'demo-src';
const OUT = 'public/demo';
const GUARD = readFileSync('src/demo/guard.js', 'utf8');

const OBFUSCATE = {
  compact: true,
  target: 'browser',
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,            // the theme files share a few globals (window.Haven, chrome(), …)
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 0.75,
  stringArrayRotate: true,
  stringArrayShuffle: true,
  splitStrings: false,
  controlFlowFlattening: false,    // off: keeps animations smooth
  deadCodeInjection: false,
  selfDefending: false,
  transformObjectKeys: false,
  unicodeEscapeSequence: false,
};

// Firebase cleanUrls turns /demo/x/index.html into /demo/x (no trailing slash), which breaks every
// relative link and asset on the page. Point "index.html" links at the folder ("./") instead.
const fixIndexLinks = code => code.replace(/(["'])index\.html(?=[#?"'])/g, '$1./');

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
};

if (!existsSync(SRC)) { console.log('protect-demos: no demo-src folder, nothing to do'); process.exit(0); }

let stats = { js: 0, css: 0, html: 0 };
for (const name of readdirSync(SRC)) {
  const from = join(SRC, name);
  if (!statSync(from).isDirectory()) continue;
  const to = join(OUT, name);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });

  for (const file of walk(to)) {
    if (/\.(md|py)$/i.test(file)) { rmSync(file); continue; }
    if (file.endsWith('.js')) {
      const code = `${GUARD}\n;${fixIndexLinks(readFileSync(file, 'utf8'))}`;
      writeFileSync(file, JavaScriptObfuscator.obfuscate(code, OBFUSCATE).getObfuscatedCode());
      stats.js++;
    } else if (file.endsWith('.css')) {
      writeFileSync(file, transformSync(readFileSync(file, 'utf8'), { loader: 'css', minify: true }).code);
      stats.css++;
    } else if (file.endsWith('.html')) {
      let html = fixIndexLinks(readFileSync(file, 'utf8')).replace(/<!--(?!\[if)[\s\S]*?-->/g, '');
      if (!/name="robots"/.test(html)) html = html.replace(/<head>/i, '<head>\n<meta name="robots" content="noindex, nofollow">');
      writeFileSync(file, html);
      stats.html++;
    }
  }
}
console.log(`protect-demos: ${stats.js} JS obfuscated, ${stats.css} CSS minified, ${stats.html} pages`);
