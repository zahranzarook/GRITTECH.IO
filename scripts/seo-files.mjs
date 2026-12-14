// Google indexing: runs after `vite build`, on the finished pages in dist/.
// - Gives every indexable page a canonical URL and Open Graph / Twitter tags (only the tags it lacks).
// - Adds Organization + WebSite structured data to the homepage.
// - Writes dist/sitemap.xml (every indexable page) and dist/robots.txt (points crawlers at the sitemap).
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

const urls = [];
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
  if (add.length) {
    html = html.replace('</head>', `  ${add.join('\n  ')}\n</head>`);
    writeFileSync(file, html);
  }
  // A page whose canonical points elsewhere is a duplicate: keep it out of the sitemap.
  const canon = (html.match(/rel="canonical" href="([^"]+)"/) || [])[1];
  if (canon === url) urls.push(url);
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

console.log(`seo-files: ${urls.length} pages in sitemap.xml, robots.txt written.`);
