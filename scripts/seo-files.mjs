// Google indexing: runs after `vite build`, on the finished pages in dist/.
// - Gives every indexable page a canonical URL and Open Graph / Twitter tags (only the tags it lacks).
// - Adds Organization + WebSite structured data to the homepage.
// - Writes dist/sitemap.xml (every indexable page) and dist/robots.txt (points crawlers at the sitemap).
// - Writes dist/llms.txt: a plain-text map of the same pages, grouped by section, for AI assistants (llmstxt.org).
// Pages marked noindex (account, admin, checkout, demos) are left out of the sitemap.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const SITE = 'https://grittech.io';
const DIST = 'dist';
const OG_IMAGE = `${SITE}/media/hero/hero-wall-1200.webp`;
const NO_CRAWL = ['/account/', '/admin/', '/checkout/', '/demo/'];

const pages = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (name === 'index.html') pages.push(path);
  }
})(DIST);

const attr = s => String(s).replace(/&(?!amp;|lt;|gt;|quot;|#\d+;)/g, '&amp;').replace(/"/g, '&quot;');
const has = (html, re) => re.test(html);

const ORG = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'GRIT Technologies',
      legalName: 'GRIT Technologies FZE LLC',
      founder: { '@id': `${SITE}/about/#founder` },
      knowsAbout: ['AI development', 'Web development', 'Software development', 'Game development', 'Digital content', 'Multimedia production', 'Management consulting'],
      url: `${SITE}/`,
      logo: `${SITE}/favicon.svg`,
      email: 'hello@grittech.io',
      address: { '@type': 'PostalAddress', addressCountry: 'AE' },
      sameAs: [
        'https://www.facebook.com/grittechio',
        'https://www.instagram.com/grittechio',
        'https://www.tiktok.com/@grittechio',
        'https://www.youtube.com/@grittechio',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      name: 'GRIT Technologies',
      url: `${SITE}/`,
      publisher: { '@id': `${SITE}/#organization` },
      inLanguage: 'en',
    },
  ],
};

// Reads the visible breadcrumb (<nav aria-label="Breadcrumb">): each link is a step, the final plain-text item is
// the current page. Returns null when the page has no breadcrumb.
const decode = s => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
function breadcrumbLd(html, url) {
  const nav = (html.match(/<nav[^>]*aria-label="Breadcrumb"[^>]*>([\s\S]*?)<\/nav>/) || [])[1];
  if (!nav) return null;
  const steps = [...nav.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>|<span\b(?![^>]*class="mx-2")[^>]*>([\s\S]*?)<\/span>/g)]
    .map(m => m[1] ? [decode(m[2]), new URL(m[1], SITE).href] : [decode(m[3]), url])
    .filter(([name]) => name && name !== '/');
  if (steps.length < 2) return null;
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: steps.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) };
}

const urls = [];
const llms = [];
for (const file of pages) {
  let html = readFileSync(file, 'utf8');
  const dir = relative(DIST, file).split(sep).slice(0, -1).join('/');
  const path = dir ? `/${dir}/` : '/';
  const url = SITE + path;
  const noindex = has(html, /<meta[^>]+name="robots"[^>]+noindex/i) || NO_CRAWL.some(p => path.startsWith(p));
  if (noindex) continue;

  const title = (html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || 'GRIT Technologies';
  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const add = [];
  if (!has(html, /rel="canonical"/)) add.push(`<link rel="canonical" href="${url}" />`);
  const og = [['og:site_name', 'GRIT Technologies'], ['og:type', 'website'], ['og:url', url], ['og:title', title], ['og:description', desc], ['og:image', OG_IMAGE]];
  for (const [p, v] of og) if (v && !has(html, new RegExp(`property="${p}"`))) add.push(`<meta property="${p}" content="${attr(v)}" />`);
  if (!has(html, /name="twitter:card"/)) add.push('<meta name="twitter:card" content="summary_large_image" />');
  if (path === '/' && !has(html, /"@type":"Organization"/)) add.push(`<script type="application/ld+json">${JSON.stringify(ORG)}</script>`);
  // BreadcrumbList that matches the visible breadcrumb trail, for pages whose generator didn't add one.
  if (!has(html, /"@type":"BreadcrumbList"/)) {
    const ld = breadcrumbLd(html, url);
    if (ld) add.push(`<script type="application/ld+json">${JSON.stringify(ld)}</script>`);
  }
  if (add.length) {
    html = html.replace('</head>', `  ${add.join('\n  ')}\n</head>`);
    writeFileSync(file, html);
  }
  // A page whose canonical points elsewhere is a duplicate: keep it out of the sitemap.
  const canon = (html.match(/rel="canonical" href="([^"]+)"/) || [])[1];
  if (canon === url) { urls.push(url); llms.push({ url, path, title: decode(title), desc: decode(desc) }); }
}

urls.sort((a, b) => a.split('/').length - b.split('/').length || a.localeCompare(b));
writeFileSync(join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n')}
</urlset>
`);

// Only the private member/admin areas are blocked; demos and checkout stay crawlable so Google sees their noindex.
writeFileSync(join(DIST, 'robots.txt'), `# grittech.io: search engines and AI assistants are welcome.
User-agent: *
Disallow: /account/
Disallow: /admin/

Sitemap: ${SITE}/sitemap.xml
`);

// llms.txt: the site summary, then every sitemap page as a link with its description, grouped by section.
// Copy rules apply here too: "100+" AI skills, never an exact count; "Figma-ready", never .fig files.
const LLMS_SECTIONS = [
  ['Services', ['/services/', '/uae/', '/work/']],
  ['Products', ['/our-apps/', '/products/', '/prompter/', '/dead-ceylon/']],
  ['Market (themes, UI elements, icons, AI workflows, AI skills)', ['/market/']],
  ['Free tools', ['/free-tools/']],
  ['Alternatives', ['/alternatives/']],
  ['Academy', ['/learn/']],
  ['Journal', ['/journal/']],
  ['Company', ['/about/', '/pricing/', '/faq/', '/licence/', '/privacy/', '/terms/']],
];
const line = p => `- [${p.title.replace(/\s*[|—]\s*GRIT[^|—]*$/, '')}](${p.url})${p.desc ? `: ${p.desc}` : ''}`;
const used = new Set(['/']);
const groups = LLMS_SECTIONS.map(([name, prefixes]) => {
  const list = llms.filter(p => !used.has(p.path) && prefixes.some(x => p.path.startsWith(x)))
    .sort((a, b) => a.path.split('/').length - b.path.split('/').length || a.path.localeCompare(b.path));
  list.forEach(p => used.add(p.path));
  return [name, list];
});
const rest = llms.filter(p => !used.has(p.path));
if (rest.length) groups.push(['Other', rest]);
writeFileSync(join(DIST, 'llms.txt'), `# GRIT Technologies

> GRIT Technologies (GRIT Technologies FZE LLC, registered in the UAE) builds websites, iOS and Android apps, games, AI agents and automation, and AI-made ads for businesses worldwide, and makes its own digital products: website and app themes, Figma-ready UI elements and icons (SVG + PNG), AI workflows, 100+ AI skills, desktop apps such as GRIT AI Office, and free online tools.

- Website: ${SITE}/
- Contact: hello@grittech.io
- Every project starts with a written quote; prices on the site are in US dollars.

${groups.filter(([, l]) => l.length).map(([name, l]) => `## ${name}\n\n${l.map(line).join('\n')}`).join('\n\n')}
`);

console.log(`seo-files: ${urls.length} pages in sitemap.xml and llms.txt, robots.txt written.`);
