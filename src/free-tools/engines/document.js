// Document tangerine engine: DOCX, PDF, TXT, HTML, Markdown, RTF and ODT, converted in the browser.
// Basic quality: every input is turned into a small, clean HTML (headings, paragraphs, bold/italic/underline, links,
// lists, simple tables and embedded images) and each output is written from that. Layout, columns and fonts are not kept.
// Libraries, each loaded only when needed: mammoth (BSD-2, DOCX → HTML), docx (MIT, writes DOCX), turndown (MIT,
// HTML → Markdown), marked (MIT, Markdown → HTML), pdf-lib (MIT, writes PDF) and pdf.js (Apache-2.0, reads PDF text).
// RTF and ODT are read and written by the small code below. Nothing is uploaded and nothing remote is fetched.
import { baseName, esc, zip } from '../ui.js';
import { pdfLib, openRender, pdfBlob } from '../pdf.js';

const EXT = { docx: 'docx', pdf: 'pdf', txt: 'txt', text: 'txt', html: 'html', htm: 'html', xhtml: 'html',
  md: 'md', markdown: 'md', mdown: 'md', mkd: 'md', mkdn: 'md', rtf: 'rtf', odt: 'odt' };
const TYPE = { 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx', 'application/pdf': 'pdf',
  'text/plain': 'txt', 'text/html': 'html', 'text/markdown': 'md', 'text/x-markdown': 'md', 'application/rtf': 'rtf',
  'text/rtf': 'rtf', 'application/vnd.oasis.opendocument.text': 'odt' };
const MIME = { pdf: 'application/pdf', txt: 'text/plain;charset=utf-8', html: 'text/html;charset=utf-8', md: 'text/markdown;charset=utf-8',
  rtf: 'application/rtf', odt: 'application/vnd.oasis.opendocument.text' };
const BASIC = 'Basic conversion: text and simple formatting';

export const documentEngine = {
  family: 'document',
  formats: [
    { key: 'docx', label: 'DOCX', note: 'Word' },
    { key: 'pdf', label: 'PDF', note: 'Print' },
    { key: 'txt', label: 'TXT', note: 'Plain text' },
    { key: 'html', label: 'HTML', note: 'Web page' },
    { key: 'md', label: 'MD', note: 'Markdown' },
    { key: 'rtf', label: 'RTF', note: 'Rich text' },
    { key: 'odt', label: 'ODT', note: 'OpenDocument' },
  ],
  accept: '.docx,.pdf,.txt,.text,.html,.htm,.xhtml,.md,.markdown,.mdown,.mkd,.mkdn,.rtf,.odt,' + Object.keys(TYPE).join(','),
  intro: `<p>Drag a document straight onto a format, or tap the centre to choose one. The formats it can become light up.</p>
    <p class="text-sm text-softWhite/65"><b class="text-softWhite/85">Basic conversion.</b> Text, headings, bold and italic, lists, links and simple tables carry over. Complex layouts, columns, text boxes and exact fonts may change.<br/><b class="text-softWhite/85">PDFs</b> must contain real text: scanned PDFs can't be converted to text.<br/><b class="text-softWhite/85">Opens</b> DOCX, PDF, TXT, HTML, Markdown, RTF and ODT. Old .doc files aren't supported.</p>`,

  identify(f) {
    const ext = (f.name.match(/\.([^.]+)$/) || [, ''])[1].toLowerCase();
    return EXT[ext] || TYPE[f.type] || null;
  },
  canConvert: (from, to) => from !== to,

  async convert(f, to, { progress } = {}) {
    const say = progress || (() => {});
    const from = this.identify(f);
    const notes = [];
    const html = await READ[from](f, say, notes);
    const blocks = parseBlocks(html);
    if (!blocks.some(b => b.type !== 'hr' && b.type !== 'img')) throw new Error(`No text was found in ${f.name}.`);
    say(`Writing ${this.formats.find(x => x.key === to).label}…`);
    const { blob, note } = await WRITE[to](blocks, baseName(f.name), notes);
    return { blob, name: `${baseName(f.name)}.${to}`, note: [note || BASIC, ...notes].join(' · ') };
  },
};

// ======================================================================================
// Intermediate model. parseBlocks turns any HTML into a flat list of blocks; nothing outside this model survives,
// which is also the sanitiser (no scripts, handlers, styles or remote resources).
//   { type: 'h', level: 1-3, runs } | { type: 'p', runs, quote?, pre? } | { type: 'li', ordered, depth, list, n, runs }
//   { type: 'table', rows: [[{ runs, head }]] } | { type: 'img', src (data: URI), alt } | { type: 'hr' }
//   run: { t, b?, i?, u?, s?, code?, href? } or { br: true }
// ======================================================================================
const DROP = new Set(['script', 'style', 'noscript', 'template', 'iframe', 'object', 'embed', 'head', 'title', 'meta', 'link', 'svg',
  'math', 'canvas', 'video', 'audio', 'source', 'track', 'button', 'select', 'textarea', 'input', 'map', 'frame', 'frameset', 'dialog']);
const BLOCK = new Set(['p', 'div', 'section', 'article', 'header', 'footer', 'main', 'aside', 'nav', 'figure', 'figcaption', 'address',
  'dl', 'dt', 'dd', 'center', 'details', 'summary', 'form', 'fieldset', 'legend', 'caption', 'body', 'html']);
const STYLE_KEYS = ['b', 'i', 'u', 's', 'code', 'href'];

export function safeHref(h) {
  h = String(h || '').trim();
  return /^(https?:\/\/|mailto:|tel:)/i.test(h) && h.length < 2048 && !/[\s<>"]/.test(h) ? h : null;
}
const safeImg = s => {
  const m = /^data:image\/(png|jpe?g|gif|webp|bmp);base64,([a-z0-9+/=\s]+)$/i.exec(String(s || '').trim());
  return m ? `data:image/${m[1].toLowerCase().replace('jpg', 'jpeg')};base64,${m[2].replace(/\s+/g, '')}` : null;
};

function styled(el, st) {
  const tag = el.localName, s = { ...st };
  if (tag === 'b' || tag === 'strong') s.b = true;
  if (/^(i|em|cite|var|dfn)$/.test(tag)) s.i = true;
  if (tag === 'u' || tag === 'ins') s.u = true;
  if (/^(s|strike|del)$/.test(tag)) s.s = true;
  if (/^(code|kbd|samp|tt)$/.test(tag)) s.code = true;
  if (tag === 'a') { const h = safeHref(el.getAttribute('href')); if (h) s.href = h; }
  const css = el.getAttribute('style');
  if (css) { // Inline styles from Google Docs, Word HTML and similar.
    const fw = /font-weight\s*:\s*([^;]+)/i.exec(css)?.[1];
    if (fw) s.b = /bold|[6-9]00/i.test(fw);
    const fs = /font-style\s*:\s*([^;]+)/i.exec(css)?.[1];
    if (fs) s.i = /italic|oblique/i.test(fs);
    const td = /text-decoration(?:-line)?\s*:\s*([^;]+)/i.exec(css)?.[1];
    if (td) { if (/underline/i.test(td)) s.u = true; if (/line-through/i.test(td)) s.s = true; }
  }
  return s;
}

function tidyRuns(runs, pre = false) {
  const out = [];
  const last = () => out[out.length - 1];
  for (const r of runs) {
    if (r.br) { out.push({ br: true }); continue; }
    let t = String(r.t || '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u200b\ufeff]/g, '');
    if (pre) {
      const parts = t.replace(/\r\n?/g, '\n').split('\n');
      parts.forEach((p, k) => { if (k) out.push({ br: true }); if (p) add(p); });
      continue;
    }
    t = t.replace(/[\s\u00a0]+/g, ' ');
    const prev = last();
    if ((!prev || prev.br || /\s$/.test(prev.t)) && t.startsWith(' ')) t = t.slice(1);
    if (t) add(t);
    function add(text) {
      const p = last(), o = { t: text };
      for (const k of STYLE_KEYS) if (r[k]) o[k] = r[k];
      if (p && !p.br && STYLE_KEYS.every(k => (p[k] || false) === (o[k] || false))) p.t += text; else out.push(o);
    }
  }
  if (!pre) out.forEach((r, k) => { if (!r.br && (k === out.length - 1 || out[k + 1].br)) r.t = r.t.replace(/ +$/, ''); });
  const clean = out.filter(r => r.br || r.t);
  while (clean.length && clean[0].br) clean.shift();
  while (clean.length && clean[clean.length - 1].br) clean.pop();
  return clean;
}
const hasText = runs => runs.some(r => r.t && r.t.trim());
const plain = runs => runs.map(r => (r.br ? '\n' : r.t)).join('');

export function parseBlocks(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const blocks = [];
  let cur = null, imgs = [], listId = 0;
  const flush = () => {
    if (cur) {
      if (cur.type === 'h') cur.runs.forEach(r => { delete r.b; });
      cur.runs = tidyRuns(cur.runs, cur.pre);
      if (hasText(cur.runs)) blocks.push(cur);
      cur = null;
    }
    if (imgs.length) { blocks.push(...imgs); imgs = []; }
  };
  const open = ctx => (cur ||= { type: 'p', runs: [], ...(ctx.quote ? { quote: true } : {}), ...(ctx.pre ? { pre: true } : {}) });
  const kids = (el, st, ctx) => { for (const ch of [...el.childNodes]) node(ch, st, ctx); };

  function node(ch, st, ctx) {
    if (ch.nodeType === 3) {
      if (!cur && !ctx.pre && !ch.data.trim()) return;
      open(ctx).runs.push({ ...st, t: ch.data });
      return;
    }
    if (ch.nodeType !== 1) return;
    const tag = ch.localName;
    if (DROP.has(tag) || ch.hidden) return;
    const s = styled(ch, st);
    if (tag === 'br') { if (cur) cur.runs.push({ br: true }); return; }
    if (tag === 'img') {
      const src = safeImg(ch.getAttribute('src'));
      if (src) imgs.push({ type: 'img', src, alt: (ch.getAttribute('alt') || '').slice(0, 300) });
      return;
    }
    const hm = /^h([1-6])$/.exec(tag);
    if (hm) { flush(); cur = { type: 'h', level: Math.min(3, +hm[1]), runs: [] }; kids(ch, s, { ...ctx, inHead: true }); flush(); return; }
    if (tag === 'ul' || tag === 'ol' || (tag === 'li' && ctx.depth == null)) {
      flush();
      const depth = ctx.depth == null ? 0 : ctx.depth + 1, list = depth === 0 ? ++listId : ctx.list;
      const ordered = tag === 'ol';
      let n = ordered ? parseInt(ch.getAttribute('start'), 10) || 1 : 1;
      const items = tag === 'li' ? [ch] : [...ch.childNodes];
      for (const li of items) {
        if (li.nodeType !== 1 || li.localName !== 'li') { node(li, s, { ...ctx, depth, list }); continue; }
        flush();
        cur = { type: 'li', ordered, depth: Math.min(depth, 8), list, n: n++, runs: [] };
        kids(li, styled(li, s), { ...ctx, depth, list, inLi: true });
        flush();
      }
      return;
    }
    if (tag === 'table') { flush(); const t = table(ch, s); if (t) blocks.push(...t); return; }
    if (tag === 'pre') { flush(); cur = { type: 'p', pre: true, runs: [] }; kids(ch, { ...s, code: true }, { ...ctx, pre: true }); flush(); return; }
    if (tag === 'hr') { flush(); blocks.push({ type: 'hr' }); return; }
    if (tag === 'blockquote') { flush(); kids(ch, s, { ...ctx, quote: true }); flush(); return; }
    if (BLOCK.has(tag) || tag === 'li') {
      if (cur && (cur.type === 'h' || (cur.type === 'li' && ctx.inLi))) { // a paragraph inside a list item or heading
        if (hasText(cur.runs)) cur.runs.push({ br: true });
        kids(ch, s, ctx);
        return;
      }
      flush(); kids(ch, s, ctx); flush();
      return;
    }
    kids(ch, s, ctx); // inline element
  }

  // Table cells keep text only: paragraphs inside a cell become line breaks, nested tables are flattened.
  function cellRuns(el, st, out) {
    for (const ch of el.childNodes) {
      if (ch.nodeType === 3) { out.push({ ...st, t: ch.data }); continue; }
      if (ch.nodeType !== 1 || DROP.has(ch.localName)) continue;
      const tag = ch.localName;
      if (tag === 'br') { out.push({ br: true }); continue; }
      if (tag === 'img') continue;
      const block = BLOCK.has(tag) || /^(h[1-6]|li|ul|ol|tr|table|pre|blockquote)$/.test(tag);
      if (block && out.length && !out[out.length - 1].br) out.push({ br: true });
      if (tag === 'li') out.push({ ...st, t: '• ' });
      if (tag === 'td' || tag === 'th') out.push({ ...st, t: ' ' });
      cellRuns(ch, styled(ch, st), out);
      if (block) out.push({ br: true });
    }
    return out;
  }
  function table(el, st) {
    const out = [];
    const cap = [...el.children].find(c => c.localName === 'caption');
    if (cap) { const runs = tidyRuns(cellRuns(cap, st, [])); if (hasText(runs)) out.push({ type: 'p', runs }); }
    const rows = [...el.querySelectorAll('tr')].filter(tr => tr.closest('table') === el).map(tr => {
      const head = tr.parentElement?.localName === 'thead';
      return [...tr.children].filter(c => c.localName === 'td' || c.localName === 'th')
        .map(c => ({ runs: tidyRuns(cellRuns(c, styled(c, st), [])), head: head || c.localName === 'th' }));
    }).filter(r => r.length);
    if (!rows.some(r => r.some(c => hasText(c.runs)))) return out;
    // A first row in bold all through is a header row (Word tables often have no real header).
    if (rows.length > 1 && rows[0].every(c => c.runs.filter(r => r.t && r.t.trim()).every(r => r.b))) rows[0].forEach(c => { c.head = true; });
    for (const r of rows) for (const c of r) if (c.head) c.runs = tidyRuns(c.runs.map(x => ({ ...x, b: false })));
    out.push({ type: 'table', rows });
    return out;
  }

  kids(doc.body || doc.documentElement, {}, {});
  flush();
  return blocks;
}

// Builds nested lists from flat list items. t: { open(level, item), close(level), itemOpen, itemClose, body(item) }
function nest(items, t) {
  let out = '', prev = null;
  const stack = [];
  const pop = () => { const s = stack.pop(); if (s.li) out += t.itemClose; out += t.close(s); };
  for (const it of items) {
    if (it.list !== prev) while (stack.length) pop();
    prev = it.list;
    const d = it.depth;
    while (stack.length > d + 1) pop();
    if (stack.length === d + 1 && stack[d].ordered !== it.ordered) pop();
    while (stack.length < d + 1) {
      const top = stack[stack.length - 1];
      if (top && !top.li) { out += t.itemOpen; top.li = true; }
      const s = { ordered: it.ordered, li: false, depth: stack.length };
      out += t.open(s, it);
      stack.push(s);
    }
    const top = stack[d];
    if (top.li) out += t.itemClose;
    out += t.itemOpen + t.body(it);
    top.li = true;
  }
  while (stack.length) pop();
  return out;
}
// Calls fn(group) for runs of consecutive blocks that satisfy test, and fn(block) for the others.
function groups(blocks, test, fn) {
  const out = [];
  for (let k = 0; k < blocks.length;) {
    if (test(blocks[k])) { const g = []; while (k < blocks.length && test(blocks[k])) g.push(blocks[k++]); out.push(fn(g, true)); }
    else out.push(fn(blocks[k++], false));
  }
  return out;
}

function runsHtml(runs) {
  return runs.map(r => {
    if (r.br) return '<br>';
    let h = esc(r.t);
    if (r.code) h = `<code>${h}</code>`;
    if (r.s) h = `<s>${h}</s>`;
    if (r.u) h = `<u>${h}</u>`;
    if (r.i) h = `<em>${h}</em>`;
    if (r.b) h = `<strong>${h}</strong>`;
    if (r.href) h = `<a href="${esc(r.href)}">${h}</a>`;
    return h;
  }).join('');
}

export function blocksToHtml(blocks, { images = true } = {}) {
  return groups(blocks, b => b.type === 'li' || b.quote, (g, isGroup) => {
    if (isGroup && g[0].type === 'li') {
      return nest(g, {
        open: (s, it) => (s.ordered ? `<ol${it.n !== 1 && s.depth === it.depth ? ` start="${it.n}"` : ''}>` : '<ul>'),
        close: s => (s.ordered ? '</ol>' : '</ul>'), itemOpen: '<li>', itemClose: '</li>', body: it => runsHtml(it.runs),
      });
    }
    if (isGroup) return `<blockquote>${g.map(b => `<p>${runsHtml(b.runs)}</p>`).join('\n')}</blockquote>`;
    const b = g;
    if (b.type === 'h') return `<h${b.level}>${runsHtml(b.runs)}</h${b.level}>`;
    if (b.type === 'p') return b.pre ? `<pre><code>${esc(plain(b.runs))}</code></pre>` : `<p>${runsHtml(b.runs)}</p>`;
    if (b.type === 'hr') return '<hr>';
    if (b.type === 'img') return images ? `<p><img src="${b.src}" alt="${esc(b.alt)}"></p>` : '';
    if (b.type === 'table') {
      const headRow = b.rows[0].every(c => c.head);
      const row = (r, tag) => `<tr>${r.map(c => `<${c.head ? 'th' : tag}>${runsHtml(c.runs)}</${c.head ? 'th' : tag}>`).join('')}</tr>`;
      return `<table>${headRow ? `<thead>${row(b.rows[0], 'th')}</thead>` : ''}<tbody>${b.rows.slice(headRow ? 1 : 0).map(r => row(r, 'td')).join('')}</tbody></table>`;
    }
    return '';
  }).filter(Boolean).join('\n');
}

// ======================================================================================
// Readers: each returns HTML.
// ======================================================================================
async function text(f) {
  const buf = new Uint8Array(await f.arrayBuffer());
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder('utf-16le').decode(buf);
  if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder('utf-16be').decode(buf);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { return new TextDecoder('windows-1252').decode(buf); }
}

const READ = {
  async docx(f, say) {
    say('Loading the Word reader…');
    const mod = await import('mammoth/mammoth.browser.min.js');
    const mammoth = mod.default || mod;
    say('Reading the document…');
    try {
      const { value } = await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() }, {
        styleMap: ['u => u', "p[style-name='Title'] => h1:fresh", "p[style-name='Subtitle'] => h2:fresh"],
      });
      return value;
    } catch {
      throw new Error(`${f.name} could not be read as a Word document (.docx).`);
    }
  },

  async pdf(f, say, notes) {
    say('Reading the PDF…');
    const doc = await openRender(f);
    const html = await pdfText(doc, say);
    notes.push('Text rebuilt from the PDF; layout not kept');
    return html;
  },

  async txt(f) {
    const blocks = [];
    let para = null, list = 0, lastLi = false;
    const end = () => { if (para) blocks.push(para); para = null; };
    for (const line of (await text(f)).replace(/\r\n?/g, '\n').split('\n')) {
      const m = /^(\s*)(?:([•·◦▪‣*+-])|(\d{1,4})[.)])\s+(.*)$/.exec(line);
      if (m && m[4].trim()) {
        end();
        if (!lastLi) list++;
        const indent = m[1].replace(/\t/g, '  ').length;
        blocks.push({ type: 'li', ordered: !m[2], depth: Math.min(8, indent >> 1), list, n: m[3] ? +m[3] : 1, runs: [{ t: m[4] }] });
        lastLi = true;
      } else if (!line.trim()) { end(); lastLi = false; }
      else {
        if (lastLi && /^\s{2,}/.test(line) && !para) { blocks[blocks.length - 1].runs.push({ t: ' ' + line.trim() }); continue; }
        lastLi = false;
        if (para) para.runs.push({ br: true }, { t: line }); else para = { type: 'p', runs: [{ t: line }] };
      }
    }
    end();
    return blocksToHtml(blocks);
  },

  async html(f) {
    const buf = new Uint8Array(await f.arrayBuffer());
    const head = new TextDecoder('windows-1252').decode(buf.subarray(0, 2048));
    const cs = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1];
    if (cs && !/utf-?8/i.test(cs)) { try { return new TextDecoder(cs).decode(buf); } catch { /* unknown label: fall through */ } }
    return text(f);
  },

  async md(f, say) {
    say('Loading the Markdown reader…');
    const { marked } = await import('marked');
    return marked.parse(await text(f), { gfm: true, async: false });
  },

  async rtf(f) {
    const src = new TextDecoder('windows-1252').decode(new Uint8Array(await f.arrayBuffer()));
    if (!/^\s*\{\\rtf/.test(src)) throw new Error(`${f.name} is not a valid RTF file.`);
    return blocksToHtml(rtfBlocks(src));
  },

  async odt(f, say) {
    say('Reading the document…');
    return odtHtml(await f.arrayBuffer(), f.name);
  },
};

// ---- PDF text → HTML -------------------------------------------------------------------
async function pdfText(doc, say) {
  const lines = [];
  let chars = 0;
  for (let n = 1; n <= doc.numPages; n++) {
    say(`Reading page ${n} of ${doc.numPages}…`);
    const page = await doc.getPage(n);
    const tc = await page.getTextContent();
    const fonts = {};
    try { // Font names say which text is bold or italic. Fonts load from the file itself; nothing is fetched.
      await page.getOperatorList();
      for (const id of Object.keys(tc.styles)) {
        try { const fo = page.commonObjs.get(id), nm = fo?.name || ''; fonts[id] = { b: /bold|black|heavy|semibold|demi/i.test(nm) || !!fo?.bold, i: /italic|oblique/i.test(nm) || !!fo?.italic }; } catch { /* not loaded */ }
      }
    } catch { /* styles are optional */ }
    const items = tc.items.filter(it => typeof it.str === 'string' && it.str.trim()).map(it => ({
      s: it.str, x: it.transform[4], y: it.transform[5], w: it.width,
      size: Math.round((Math.hypot(it.transform[2], it.transform[3]) || it.height || 10) * 2) / 2, ...(fonts[it.fontName] || {}),
    }));
    page.cleanup();
    chars += items.reduce((k, it) => k + it.s.trim().length, 0);
    items.sort((a, b) => b.y - a.y || a.x - b.x);
    const pageLines = [];
    for (const it of items) {
      const ln = pageLines[pageLines.length - 1];
      if (ln && Math.abs(ln.y - it.y) <= Math.max(2, Math.min(ln.size, it.size) * 0.45)) ln.items.push(it);
      else pageLines.push({ y: it.y, size: it.size, items: [it], page: n });
    }
    for (const ln of pageLines) {
      ln.items.sort((a, b) => a.x - b.x);
      ln.runs = [];
      ln.cols = [[]];
      let end = null, big = 0;
      for (const it of ln.items) {
        if (end !== null && it.x - end > it.size * 1.5) ln.cols.push([]); // a wide gap: table columns
        ln.cols[ln.cols.length - 1].push({ t: it.s, b: it.b, i: it.i });
        if (end !== null && it.x - end > it.size * 0.18 && !/\s$/.test(ln.runs[ln.runs.length - 1].t) && !/^\s/.test(it.s)) ln.runs.push({ t: ' ' });
        ln.runs.push({ t: it.s, b: it.b, i: it.i });
        end = it.x + it.w;
        if (it.s.length > big) { big = it.s.length; ln.size = it.size; }
      }
      ln.x = ln.items[0].x; ln.right = end;
      ln.text = ln.runs.map(r => r.t).join('').trim();
    }
    // Page numbers at the top or bottom of a page are dropped.
    const pn = /^(page\s*)?\d{1,4}(\s*(\/|of)\s*\d{1,4})?$/i;
    if (pageLines.length > 1 && pn.test(pageLines[pageLines.length - 1].text)) pageLines.pop();
    if (pageLines.length > 1 && pn.test(pageLines[0].text)) pageLines.shift();
    lines.push(...pageLines);
  }
  if (!chars) throw new Error('This PDF has no text to extract (it may be a scan).');

  const count = new Map();
  for (const l of lines) count.set(l.size, (count.get(l.size) || 0) + l.text.length);
  const body = [...count].sort((a, b) => b[1] - a[1])[0][0];
  const gaps = [];
  lines.forEach((l, k) => { const p = lines[k - 1]; if (p && p.page === l.page && l.size === body && p.size === body) { const g = p.y - l.y; if (g > 0 && g < body * 3) gaps.push(g); } });
  gaps.sort((a, b) => a - b);
  const lead = gaps.length ? gaps[gaps.length >> 1] : body * 1.2;
  const maxRight = Math.max(...lines.map(l => l.right));
  const bulletX = Math.min(...lines.filter(l => /^[•·▪◦●○■–-]\s/.test(l.text) || /^\d+[.)]\s/.test(l.text)).map(l => l.x), Infinity);

  const blocks = [];
  let cur = null, list = 0;
  const level = l => { const r = l.size / body; return r >= 1.6 ? 1 : r >= 1.3 ? 2 : r >= 1.15 ? 3 : 0; };
  lines.forEach((l, k) => {
    const p = lines[k - 1];
    if (l.cols.length > 1) { // a row of a table
      const row = l.cols.map(runs => ({ runs, head: runs.every(r => r.b || !r.t.trim()) }));
      const gapT = p && p.page === l.page ? p.y - l.y : Infinity;
      if (cur?.type === 'table' && cur.rows[0].length === row.length && gapT < l.size * 4) cur.rows.push(row);
      else { if (cur) blocks.push(cur); cur = { type: 'table', rows: [row] }; }
      return;
    }
    if (cur?.type === 'table') { blocks.push(cur); cur = null; }
    const bm = /^([•·▪◦●○■–-])\s+/.exec(l.text), nm = /^(\d{1,3})[.)]\s+/.exec(l.text);
    const h = l.text.length < 200 ? level(l) : 0;
    const gap = p && p.page === l.page ? p.y - l.y : Infinity;
    const join = cur && p && !bm && !nm && gap < lead * 1.35 && gap > 0 && Math.abs(p.size - l.size) < 1
      && (cur.type === 'h' ? h === cur.level : !h)
      && !(l.x > p.x + body && cur.type === 'p') // indented first line starts a paragraph
      && !(p.right < maxRight - body * 6 && /[.!?:]$/.test(p.text) && cur.type !== 'h');
    if (join) {
      const last = cur.runs[cur.runs.length - 1];
      if (/\w-$/.test(last.t) && /^[a-z]/.test(l.text)) last.t = last.t.slice(0, -1); else cur.runs.push({ t: ' ' });
      cur.runs.push(...l.runs);
      return;
    }
    if (cur) blocks.push(cur);
    let runs = l.runs.map(r => ({ ...r }));
    if (bm || nm) {
      let cut = /^\s*\S+\s+/.exec(runs.map(r => r.t).join(''))[0].length;
      while (cut > 0 && runs.length) { if (runs[0].t.length <= cut) { cut -= runs[0].t.length; runs.shift(); } else { runs[0].t = runs[0].t.slice(cut); cut = 0; } }
      if (blocks[blocks.length - 1]?.type !== 'li') list++;
      const depth = Math.max(0, Math.min(8, Math.round((l.x - bulletX) / (body * 1.5))));
      cur = { type: 'li', ordered: !!nm, depth, list, n: nm ? +nm[1] : 1, runs };
    } else cur = h ? { type: 'h', level: h, runs: runs.map(r => ({ ...r, b: false })) } : { type: 'p', runs };
  });
  if (cur) blocks.push(cur);
  return blocksToHtml(blocks);
}

// ---- RTF → blocks -------------------------------------------------------------------------
const RTF_SKIP = new Set(('fonttbl colortbl stylesheet info pict object header headerl headerr headerf footer footerl footerr footerf '
  + 'footnote annotation themedata colorschememapping datastore latentstyles listtable listoverridetable rsidtbl xmlnstbl generator '
  + 'mmathPr shp shpinst shprslt nonshppict revtbl userprops docvar xe tc filetbl pgdsctbl atnid atnauthor upr').split(' '));
const RTF_CHAR = { emdash: '\u2014', endash: '\u2013', bullet: '\u2022', lquote: '\u2018', rquote: '\u2019', ldblquote: '\u201c',
  rdblquote: '\u201d', emspace: ' ', enspace: ' ', qmspace: ' ', tab: '\t' };
const CPG = { 932: 'shift_jis', 936: 'gbk', 949: 'euc-kr', 950: 'big5', 65001: 'utf-8', 10000: 'macintosh' };

function rtfBlocks(src) {
  const blocks = [];
  let st = { b: false, i: false, u: false, s: false, v: false, fs: 24, skip: false, dest: null, href: null, field: null, uc: 1 };
  const stack = [];
  const para = { runs: [], marker: '', outline: null, list: null, ilvl: 0, intbl: false, li: 0 };
  let table = null, row = [], cell = [], rowHead = false;
  let cpg = 1252, bytes = [], ucSkip = 0, star = false, listId = 0;

  const add = s => {
    if (st.skip || st.v || !s) return;
    if (st.dest === 'fldinst') { st.field.inst += s; return; }
    if (st.dest === 'listtext') { para.marker += s; return; }
    para.runs.push({ t: s, b: st.b, i: st.i, u: st.u, s: st.s, href: st.href, fs: st.fs });
  };
  const decode = () => {
    if (!bytes.length) return;
    let s;
    try { s = new TextDecoder(CPG[cpg] || `windows-${cpg}`).decode(new Uint8Array(bytes)); } catch { s = new TextDecoder('windows-1252').decode(new Uint8Array(bytes)); }
    bytes = [];
    add(s);
  };
  const closeTable = () => { if (table && table.rows.length) blocks.push(table); table = null; };
  const endCell = () => {
    decode();
    if (cell.length && para.runs.length) cell.push({ br: true });
    cell.push(...para.runs); para.runs = []; para.marker = '';
    row.push({ runs: cell, head: rowHead });
    cell = [];
    table ||= { type: 'table', rows: [] };
  };
  const endRow = () => {
    if (row.length) {
      if (!table.rows.length && row.every(c => c.runs.filter(r => r.t && r.t.trim()).every(r => r.b))) row.forEach(c => { c.head = true; });
      table.rows.push(row);
    }
    row = []; rowHead = false;
  };
  const endPara = () => {
    decode();
    const runs = para.runs, marker = para.marker.trim();
    para.runs = []; para.marker = '';
    if (para.intbl) { if (cell.length) cell.push({ br: true }); cell.push(...runs); return; }
    if (!runs.some(r => r.t && r.t.trim())) return;
    closeTable();
    const all = runs.map(r => r.t).join('');
    const prevLi = blocks[blocks.length - 1]?.type === 'li';
    let m;
    if (para.outline != null && para.outline < 9) blocks.push({ type: 'h', level: Math.min(3, para.outline + 1), runs });
    else if (para.list != null || marker) {
      if (!prevLi) listId++;
      blocks.push({ type: 'li', ordered: /\d/.test(marker), depth: Math.min(8, para.ilvl), list: listId, n: parseInt(marker, 10) || 1, runs });
    } else if ((m = /^\s*(?:([•·◦▪‣–*-])|(\d{1,4})[.)])\t/.exec(all))) {
      if (!prevLi) listId++;
      let cut = m[0].length;
      while (cut > 0 && runs.length) { if (runs[0].t.length <= cut) { cut -= runs[0].t.length; runs.shift(); } else { runs[0].t = runs[0].t.slice(cut); cut = 0; } }
      blocks.push({ type: 'li', ordered: !m[1], depth: Math.max(0, Math.min(8, Math.round(para.li / 360) - 1)), list: listId, n: m[2] ? +m[2] : 1, runs });
    } else blocks.push({ type: 'p', runs });
  };

  const word = (w, p) => {
    if (star) { star = false; if (w !== 'fldinst' && w !== 'ud') { st.skip = true; return; } }
    if (w === 'ud') { st.skip = false; return; }
    if (st.skip) return;
    if (RTF_SKIP.has(w)) { st.skip = true; return; }
    const on = p !== 0;
    switch (w) {
      case 'par': case 'sect': case 'page': endPara(); break;
      case 'line': add('\n'); if (!st.skip && !st.dest && !st.v) para.runs.push({ br: true }); break;
      case 'pard': Object.assign(para, { outline: null, list: null, ilvl: 0, intbl: false, li: 0 }); break;
      case 'plain': Object.assign(st, { b: false, i: false, u: false, s: false, v: false, fs: 24 }); break;
      case 'b': st.b = on; break;
      case 'i': st.i = on; break;
      case 'v': st.v = on; break;
      case 'ulnone': st.u = false; break;
      case 'strike': case 'striked': st.s = on; break;
      case 'fs': st.fs = p ?? 24; break;
      case 'outlinelevel': para.outline = p; break;
      case 'ls': para.list = p; break;
      case 'ilvl': para.ilvl = p || 0; break;
      case 'li': para.li = p || 0; break;
      case 'intbl': para.intbl = true; break;
      case 'itap': para.intbl = p > 0; break;
      case 'cell': case 'nestcell': endCell(); break;
      case 'row': case 'nestrow': table ||= { type: 'table', rows: [] }; endRow(); break;
      case 'trowd': if (!table) { const keep = para.intbl; para.intbl = false; endPara(); para.intbl = keep; table = { type: 'table', rows: [] }; } break;
      case 'trhdr': rowHead = true; break;
      case 'uc': st.uc = p ?? 1; break;
      case 'u': add(String.fromCharCode(p < 0 ? p + 65536 : p)); ucSkip = st.uc; break;
      case 'ansicpg': cpg = p; break;
      case 'field': st.field = { inst: '' }; break;
      case 'fldinst': st.field ||= { inst: '' }; st.dest = 'fldinst'; break;
      case 'fldrslt': {
        st.dest = null;
        const m = st.field && /HYPERLINK\s+"([^"]+)"/i.exec(st.field.inst);
        if (m && !/\\l\s/.test(st.field.inst)) st.href = safeHref(m[1]);
        break;
      }
      case 'listtext': case 'pntext': st.dest = 'listtext'; break;
      default:
        if (/^ul/.test(w)) st.u = on;
        else if (RTF_CHAR[w]) add(RTF_CHAR[w]);
    }
  };

  const RE = /\\([a-zA-Z]{1,32})(-?\d{1,10})? ?/y;
  for (let i = 0; i < src.length;) {
    const c = src[i];
    if (c === '{') { decode(); stack.push(st); st = { ...st }; i++; continue; }
    if (c === '}') { decode(); st = stack.pop() || st; star = false; i++; continue; }
    if (c === '\\') {
      const n = src[i + 1];
      if (n === "'") {
        const h = parseInt(src.substr(i + 2, 2), 16); i += 4;
        if (ucSkip) { ucSkip--; continue; }
        if (!st.skip && !Number.isNaN(h)) bytes.push(h);
        continue;
      }
      RE.lastIndex = i;
      const m = RE.exec(src);
      if (m) {
        i += m[0].length;
        decode();
        const p = m[2] == null ? null : +m[2];
        if (m[1] === 'bin') { i += Math.max(0, p || 0); continue; }
        if (ucSkip && m[1] !== 'u') ucSkip = 0;
        word(m[1], p);
        continue;
      }
      i += 2;
      decode();
      if (n === '*') star = true;
      else if (n === '\\' || n === '{' || n === '}') add(n);
      else if (n === '~') add('\u00a0');
      else if (n === '_') add('-');
      else if (n === '\n' || n === '\r') endPara();
      continue;
    }
    if (c === '\r' || c === '\n') { i++; continue; }
    let j = i;
    while (j < src.length && !'\\{}\r\n'.includes(src[j])) j++;
    let s = src.slice(i, j);
    i = j;
    if (ucSkip) { const k = Math.min(ucSkip, s.length); s = s.slice(k); ucSkip -= k; }
    decode();
    add(s);
  }
  endPara();
  if (row.length) endRow();
  closeTable();

  // Headings by size when the RTF has no outline levels: much larger than the body text and short.
  const count = new Map();
  for (const b of blocks) if (b.type === 'p') for (const r of b.runs) if (r.t) count.set(r.fs, (count.get(r.fs) || 0) + r.t.length);
  const body = [...count].sort((a, b) => b[1] - a[1])[0]?.[0] || 24;
  for (const b of blocks) {
    if (b.type !== 'p') continue;
    const tr = b.runs.filter(r => r.t && r.t.trim());
    const fs = Math.min(...tr.map(r => r.fs)), r = fs / body;
    if (plain(b.runs).length < 200 && r >= 1.15 && (r >= 1.3 || tr.every(x => x.b))) Object.assign(b, { type: 'h', level: r >= 1.6 ? 1 : r >= 1.3 ? 2 : 3 });
  }
  return blocks;
}

// ---- ODT (OpenDocument text) → HTML ---------------------------------------------------------
const NS = {
  text: 'urn:oasis:names:tc:opendocument:xmlns:text:1.0', table: 'urn:oasis:names:tc:opendocument:xmlns:table:1.0',
  style: 'urn:oasis:names:tc:opendocument:xmlns:style:1.0', fo: 'urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0',
  draw: 'urn:oasis:names:tc:opendocument:xmlns:drawing:1.0', office: 'urn:oasis:names:tc:opendocument:xmlns:office:1.0',
  xlink: 'http://www.w3.org/1999/xlink',
};

// Minimal ZIP reader: stored and deflated entries (DecompressionStream, in all current browsers).
async function readZip(buf) {
  const u8 = new Uint8Array(buf), v = new DataView(buf);
  let e = u8.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip');
  const files = new Map();
  let p = v.getUint32(e + 16, true);
  for (let k = v.getUint16(e + 10, true); k > 0 && v.getUint32(p, true) === 0x02014b50; k--) {
    const nlen = v.getUint16(p + 28, true);
    files.set(new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nlen)), { method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), off: v.getUint32(p + 42, true) });
    p += 46 + nlen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return async name => {
    const f = files.get(name);
    if (!f) return null;
    const start = f.off + 30 + v.getUint16(f.off + 26, true) + v.getUint16(f.off + 28, true);
    const data = u8.slice(start, start + f.size);
    if (f.method === 0) return data;
    if (f.method !== 8) throw new Error('unsupported zip method');
    return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  };
}

const b64enc = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const b64dec = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function odtHtml(buf, name) {
  let get, xml;
  try {
    get = await readZip(buf);
    xml = await get('content.xml');
  } catch { /* handled below */ }
  if (!xml) throw new Error(`${name} could not be read as an OpenDocument text file (.odt).`);
  const parse = u8 => new DOMParser().parseFromString(new TextDecoder().decode(u8), 'application/xml');
  const content = parse(xml);
  if (content.getElementsByTagName('parsererror').length) throw new Error(`${name} could not be read: its content is damaged.`);
  const stylesXml = await get('styles.xml').catch(() => null);
  const styleDocs = [content, ...(stylesXml ? [parse(stylesXml)] : [])];

  // Styles: name → { parent, b, i, u, s, heading }; list styles: name → [ordered per level].
  const styles = new Map(), lists = new Map();
  for (const d of styleDocs) {
    for (const el of d.getElementsByTagNameNS(NS.style, 'style')) {
      const tp = el.getElementsByTagNameNS(NS.style, 'text-properties')[0];
      const o = { parent: el.getAttributeNS(NS.style, 'parent-style-name'), display: el.getAttributeNS(NS.style, 'display-name') || el.getAttributeNS(NS.style, 'name') };
      if (tp) {
        const fw = tp.getAttributeNS(NS.fo, 'font-weight'), fs = tp.getAttributeNS(NS.fo, 'font-style');
        const ul = tp.getAttributeNS(NS.style, 'text-underline-style'), lt = tp.getAttributeNS(NS.style, 'text-line-through-style');
        if (fw) o.b = /bold|[6-9]00/.test(fw);
        if (fs) o.i = /italic|oblique/.test(fs);
        if (ul) o.u = ul !== 'none';
        if (lt) o.s = lt !== 'none';
      }
      styles.set(el.getAttributeNS(NS.style, 'name'), o);
    }
    for (const el of d.getElementsByTagNameNS(NS.text, 'list-style')) {
      const lv = [];
      for (const c of el.children) lv[(+c.getAttributeNS(NS.text, 'level') || 1) - 1] = c.localName === 'list-level-style-number';
      lists.set(el.getAttributeNS(NS.style, 'name'), lv);
    }
  }
  const look = (name, key) => { for (let k = 0, s = styles.get(name); s && k < 20; k++, s = styles.get(s.parent)) if (key in s) return s[key]; return undefined; };
  const headingOf = name => {
    for (let k = 0, n = name; n && k < 20; k++, n = styles.get(n)?.parent) {
      const d = styles.get(n)?.display || n;
      const m = /^Heading[ _]?(?:_20_)?(\d)$/i.exec(d.replace(/_20_/g, ' ').replace(/\s+/g, ' ').replace('Heading ', 'Heading'));
      if (m) return Math.min(3, +m[1]);
      if (/^Title$/i.test(d)) return 1;
      if (/^Subtitle$/i.test(d)) return 2;
    }
    return 0;
  };
  const textStyle = (name, st) => {
    const o = { ...st };
    for (const k of ['b', 'i', 'u', 's']) { const v = look(name, k); if (v !== undefined) o[k] = v; }
    return o;
  };

  const blocks = [];
  let listId = 0;
  const images = [];
  async function image(el) {
    const href = el.getAttributeNS(NS.xlink, 'href') || '';
    const ext = (/\.(png|jpe?g|gif|webp|bmp)$/i.exec(href) || [])[1];
    if (!ext || /^[a-z]+:/i.test(href)) return null;
    const data = await get(href.replace(/^\.\//, '')).catch(() => null);
    return data ? `data:image/${ext.toLowerCase().replace('jpg', 'jpeg')};base64,${b64enc(data)}` : null;
  }
  function runs(el, st, out, imgs) {
    for (const ch of el.childNodes) {
      if (ch.nodeType === 3) { out.push({ ...st, t: ch.data }); continue; }
      if (ch.nodeType !== 1) continue;
      const ln = ch.localName, ns = ch.namespaceURI;
      if (ns === NS.text && ln === 's') out.push({ ...st, t: ' '.repeat(Math.min(100, +ch.getAttributeNS(NS.text, 'c') || 1)) });
      else if (ns === NS.text && ln === 'tab') out.push({ ...st, t: '\t' });
      else if (ns === NS.text && ln === 'line-break') out.push({ br: true });
      else if (ns === NS.text && /^(note|bookmark|bookmark-start|bookmark-end|soft-page-break|reference-mark.*)$/.test(ln)) continue;
      else if (ns === NS.office && ln === 'annotation') continue;
      else if (ns === NS.text && ln === 'span') runs(ch, textStyle(ch.getAttributeNS(NS.text, 'style-name'), st), out, imgs);
      else if (ns === NS.text && ln === 'a') runs(ch, { ...st, href: safeHref(ch.getAttributeNS(NS.xlink, 'href')) || st.href }, out, imgs);
      else if (ns === NS.draw && ln === 'frame') { const im = ch.getElementsByTagNameNS(NS.draw, 'image')[0]; if (im) imgs.push(im); }
      else runs(ch, st, out, imgs);
    }
    return out;
  }
  const paraRuns = (el, imgs) => runs(el, textStyle(el.getAttributeNS(NS.text, 'style-name'), {}), [], imgs);

  function walk(parent) {
    for (const el of parent.children) {
      const ln = el.localName, ns = el.namespaceURI;
      if (ns === NS.text && (ln === 'h' || ln === 'p')) {
        const imgs = [], r = paraRuns(el, imgs);
        const level = ln === 'h' ? Math.min(3, +el.getAttributeNS(NS.text, 'outline-level') || 1) : headingOf(el.getAttributeNS(NS.text, 'style-name'));
        blocks.push(level ? { type: 'h', level, runs: r } : { type: 'p', runs: r });
        for (const im of imgs) { const b = { type: 'img', im }; blocks.push(b); images.push(b); }
      } else if (ns === NS.text && ln === 'list') list(el, 0, el.getAttributeNS(NS.text, 'style-name'), ++listId);
      else if (ns === NS.table && ln === 'table') table(el);
      else if ((ns === NS.text && /^(section|index-body|table-of-content|alphabetical-index|illustration-index)$/.test(ln))) walk(el);
    }
  }
  function list(el, depth, styleName, id) {
    styleName = el.getAttributeNS(NS.text, 'style-name') || styleName;
    const ordered = !!lists.get(styleName)?.[Math.min(depth, 9)];
    let n = 1;
    for (const item of el.children) {
      if (item.localName !== 'list-item' && item.localName !== 'list-header') continue;
      let li = null;
      for (const c of item.children) {
        if (c.localName === 'list') { li = null; list(c, depth + 1, styleName, id); continue; }
        if (c.localName !== 'p' && c.localName !== 'h') { if (c.localName === 'table') table(c); continue; }
        const imgs = [], r = paraRuns(c, imgs);
        if (li) li.runs.push({ br: true }, ...r);
        else if (item.localName === 'list-header') blocks.push({ type: 'p', runs: r });
        else { li = { type: 'li', ordered, depth: Math.min(8, depth), list: id, n: n++, runs: r }; blocks.push(li); }
      }
    }
  }
  function table(el) {
    const rows = [];
    for (const tr of el.getElementsByTagNameNS(NS.table, 'table-row')) {
      let owner = tr.parentNode; while (owner && !(owner.localName === 'table' && owner.namespaceURI === NS.table)) owner = owner.parentNode;
      if (owner !== el) continue;
      const head = tr.parentNode.localName === 'table-header-rows';
      const cells = [];
      for (const td of tr.children) {
        if (td.localName !== 'table-cell') continue;
        const r = [];
        for (const p of td.getElementsByTagNameNS(NS.text, '*')) {
          if (p.localName !== 'p' && p.localName !== 'h') continue;
          if (r.length) r.push({ br: true });
          r.push(...paraRuns(p, []));
        }
        const rep = Math.min(50, +td.getAttributeNS(NS.table, 'number-columns-repeated') || 1);
        for (let k = 0; k < rep; k++) cells.push({ runs: r, head });
      }
      rows.push(cells);
    }
    const width = Math.max(0, ...rows.map(r => { let w = r.length; while (w && !hasText(tidyRuns(r[w - 1].runs))) w--; return w; }));
    const kept = rows.map(r => r.slice(0, width)).filter(r => r.length);
    if (kept.length) blocks.push({ type: 'table', rows: kept });
  }

  const body = content.getElementsByTagNameNS(NS.office, 'text')[0];
  if (!body) throw new Error(`${name} has no text document inside (is it a spreadsheet or presentation?).`);
  walk(body);
  for (const b of images) { b.src = await image(b.im); delete b.im; }
  return blocksToHtml(blocks.filter(b => b.type !== 'img' || b.src));
}

// ======================================================================================
// Writers: each gets the blocks and returns { blob, note? }.
// ======================================================================================
const toBlob = (s, to) => new Blob([s], { type: MIME[to] });
const dropsImages = (blocks, notes) => { if (blocks.some(b => b.type === 'img')) notes.push('images left out'); };

// Image data for the DOCX, PDF and ODT writers. Formats the target can't hold are redrawn as PNG.
async function imageOf(src, allowed) {
  try {
    const m = /^data:(image\/[a-z]+);base64,(.*)$/.exec(src);
    let bytes = b64dec(m[2]), mime = m[1];
    const bmp = await createImageBitmap(new Blob([bytes], { type: mime }));
    const w = bmp.width, h = bmp.height;
    let type = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/bmp': 'bmp', 'image/webp': 'webp' }[mime];
    if (!allowed.includes(type)) {
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      c.getContext('2d').drawImage(bmp, 0, 0);
      bytes = new Uint8Array(await (await new Promise(res => c.toBlob(res, 'image/png'))).arrayBuffer());
      type = 'png'; mime = 'image/png';
    }
    bmp.close?.();
    return { bytes, type, mime, w, h };
  } catch { return null; }
}

const WRITE = {
  async html(blocks, title) {
    const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
body{font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1f2328;background:#fff;max-width:46rem;margin:2.5rem auto;padding:0 1.25rem}
h1,h2,h3{line-height:1.25;margin:1.6em 0 .5em}h1{font-size:2em}h2{font-size:1.5em}h3{font-size:1.2em}
a{color:#0b57d0}img{max-width:100%;height:auto}
table{border-collapse:collapse;margin:1em 0;width:100%}th,td{border:1px solid #d0d7de;padding:.4em .6em;text-align:left;vertical-align:top}th{background:#f6f8fa}
pre{background:#f6f8fa;padding:1em;overflow:auto}code{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.9em}
blockquote{margin:1em 0;padding-left:1em;border-left:4px solid #d0d7de;color:#57606a}hr{border:0;border-top:1px solid #d0d7de;margin:2em 0}
</style>
</head>
<body>
${blocksToHtml(blocks)}
</body>
</html>
`;
    return { blob: toBlob(doc, 'html') };
  },

  async md(blocks, title, notes) {
    const { default: TurndownService } = await import('turndown');
    const td = new TurndownService({ headingStyle: 'atx', bulletListMarker: '-', codeBlockStyle: 'fenced', emDelimiter: '*', hr: '---' });
    td.addRule('strike', { filter: ['s', 'del', 'strike'], replacement: c => `~~${c}~~` });
    td.addRule('section', { filter: ['thead', 'tbody', 'tfoot'], replacement: c => c });
    td.addRule('cell', { filter: ['th', 'td'], replacement: c => ` ${c.replace(/\n+/g, '<br>').replace(/\|/g, '\\|').trim()} |` });
    td.addRule('row', {
      filter: 'tr',
      replacement(c, node) {
        const tableEl = node.closest('table');
        let out = `|${c}\n`;
        if (tableEl.querySelector('tr') === node) out += `|${' --- |'.repeat(node.children.length)}\n`;
        return out;
      },
    });
    td.addRule('table', { filter: 'table', replacement: c => `\n\n${c.trim()}\n\n` });
    dropsImages(blocks, notes);
    // Tables in Markdown need a header row and the same number of cells in every row.
    const fixed = blocks.map(b => {
      if (b.type !== 'table') return b;
      const n = Math.max(...b.rows.map(r => r.length));
      return { ...b, rows: b.rows.map(r => [...r, ...Array(n - r.length).fill({ runs: [] })]) };
    });
    return { blob: toBlob(`${td.turndown(blocksToHtml(fixed, { images: false })).trim()}\n`, 'md') };
  },

  async txt(blocks, title, notes) {
    const line = runs => runs.map(r => (r.br ? '\n' : r.href && r.href !== r.t && `mailto:${r.t}` !== r.href ? `${r.t} (${r.href})` : r.t)).join('');
    const out = groups(blocks, b => b.type === 'li', (g, isList) => {
      if (isList) return g.map((b, k) => `${k && b.list !== g[k - 1].list ? '\n' : ''}${'  '.repeat(b.depth)}${b.ordered ? `${b.n}. ` : '• '}${line(b.runs).replace(/\n/g, `\n${'  '.repeat(b.depth + 1)}`)}`).join('\n');
      const b = g;
      if (b.type === 'h' || b.type === 'p') return line(b.runs);
      if (b.type === 'hr') return '----------';
      if (b.type === 'table') return b.rows.map(r => r.map(c => line(c.runs).replace(/\n/g, ' ')).join(' | ')).join('\n');
      return '';
    }).filter(Boolean).join('\n\n');
    dropsImages(blocks, notes);
    return { blob: toBlob(`${out}\n`, 'txt'), note: 'Plain text: formatting removed' };
  },

  async rtf(blocks, title, notes) {
    const escR = s => {
      let o = '';
      for (const ch of s) {
        const c = ch.charCodeAt(0);
        if (ch === '\\' || ch === '{' || ch === '}') o += `\\${ch}`;
        else if (ch === '\t') o += '\\tab ';
        else if (ch === '\n') o += '\\line ';
        else if (c < 32) continue;
        else if (c < 128) o += ch;
        else for (const u of [...ch].flatMap(x => (x.length > 1 ? [x.charCodeAt(0), x.charCodeAt(1)] : [x.charCodeAt(0)]))) o += `\\u${u > 32767 ? u - 65536 : u}?`;
      }
      return o;
    };
    const runsR = (runs, mono) => runs.map(r => {
      if (r.br) return '\\line ';
      const fmt = `${r.b ? '\\b' : ''}${r.i ? '\\i' : ''}${r.u || r.href ? '\\ul' : ''}${r.s ? '\\strike' : ''}${r.code || mono ? '\\f1' : ''}${r.href ? '\\cf1' : ''}`;
      const body = `{${fmt}${fmt ? ' ' : ''}${escR(r.t)}}`;
      return r.href ? `{\\field{\\*\\fldinst{HYPERLINK "${r.href.replace(/[\\{}"]/g, '')}"}}{\\fldrslt${body}}}` : body;
    }).join('');
    const SZ = { 1: 40, 2: 32, 3: 27 };
    const body = blocks.map(b => {
      if (b.type === 'h') return `\\pard\\plain\\s${b.level}\\f0\\outlinelevel${b.level - 1}\\keepn\\sb240\\sa120\\b\\fs${SZ[b.level]} ${runsR(b.runs)}\\par`;
      if (b.type === 'p') {
        if (b.pre) return `\\pard\\plain\\f1\\fs18\\sa160 ${runsR(b.runs, true)}\\par`;
        return `\\pard\\plain\\f0\\fs22\\sa160${b.quote ? '\\li720' : ''} ${runsR(b.runs)}\\par`;
      }
      if (b.type === 'li') {
        const ind = 360 * (b.depth + 1);
        return `\\pard\\plain\\f0\\fs22\\fi-360\\li${ind}\\tx${ind}\\sa60 ${b.ordered ? `${b.n}.` : '\\u8226?'}\\tab ${runsR(b.runs)}\\par`;
      }
      if (b.type === 'hr') return '\\pard\\plain\\brdrb\\brdrs\\brdrw10\\brsp20\\fs8 \\par';
      if (b.type === 'table') {
        const n = Math.max(...b.rows.map(r => r.length)), w = Math.floor(9638 / n);
        const brd = '\\clbrdrt\\brdrs\\brdrw10\\clbrdrl\\brdrs\\brdrw10\\clbrdrb\\brdrs\\brdrw10\\clbrdrr\\brdrs\\brdrw10';
        return b.rows.map(r => {
          const def = `\\trowd\\trgaph108\\trleft0${r.every(c => c.head) ? '\\trhdr' : ''}${Array.from({ length: n }, (_, k) => `${brd}\\cellx${w * (k + 1)}`).join('')}`;
          const cells = Array.from({ length: n }, (_, k) => r[k] || { runs: [] })
            .map(c => `\\pard\\intbl\\plain\\f0\\fs20 ${runsR(c.runs.map(x => (c.head && !x.br ? { ...x, b: true } : x)))}\\cell`).join('');
          return `${def}\n${cells}\\row`;
        }).join('\n') + '\n\\pard';
      }
      return '';
    }).filter(Boolean).join('\n');
    dropsImages(blocks, notes);
    const doc = `{\\rtf1\\ansi\\ansicpg1252\\deff0\\uc1
{\\fonttbl{\\f0\\fswiss\\fcharset0 Arial;}{\\f1\\fmodern\\fcharset0 Courier New;}}
{\\colortbl;\\red11\\green87\\blue208;}
{\\stylesheet{\\s0\\f0\\fs22 Normal;}${[1, 2, 3].map(l => `{\\s${l}\\outlinelevel${l - 1}\\keepn\\sb240\\sa120\\b\\f0\\fs${SZ[l]}\\sbasedon0\\snext0 heading ${l};}`).join('')}}
{\\info{\\title ${escR(title)}}}
\\paperw11906\\paperh16838\\margl1134\\margr1134\\margt1134\\margb1134\\viewkind4
${body}
}
`;
    return { blob: toBlob(doc, 'rtf') };
  },

  async docx(blocks, title) {
    const D = await import('docx');
    const { Document, Packer, Paragraph, TextRun, ExternalHyperlink, HeadingLevel, Table, TableRow, TableCell, WidthType, ImageRun,
      LevelFormat, AlignmentType, BorderStyle, ShadingType } = D;
    const runs = (rs, extra = {}) => {
      const out = [];
      let link = null;
      for (const r of rs) {
        if (r.br) { link = null; out.push(new TextRun({ break: 1 })); continue; }
        const o = { text: r.t, bold: r.b || extra.bold || undefined, italics: r.i || undefined, underline: r.u ? {} : undefined,
          strike: r.s || undefined, font: r.code || extra.mono ? 'Courier New' : undefined };
        if (r.href) {
          const run = new TextRun({ ...o, style: 'Hyperlink' });
          if (link && link.href === r.href) link.children.push(run);
          else { link = { href: r.href, children: [run] }; out.push(link); }
        } else { link = null; out.push(new TextRun(o)); }
      }
      return out.map(x => (x instanceof TextRun ? x : new ExternalHyperlink({ link: x.href, children: x.children })));
    };
    const lv = (format, text) => Array.from({ length: 9 }, (_, l) => ({ level: l, format, text: text(l), alignment: AlignmentType.LEFT,
      style: { paragraph: { indent: { left: 720 * (l + 1), hanging: 360 } } } }));
    const HL = { 1: HeadingLevel.HEADING_1, 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 };
    const FULL = 9026; // A4 width minus 1-inch margins, in twips
    const children = [];
    for (const b of blocks) {
      if (b.type === 'h') children.push(new Paragraph({ heading: HL[b.level], children: runs(b.runs) }));
      else if (b.type === 'p') {
        children.push(new Paragraph({ children: runs(b.runs, { mono: b.pre }), ...(b.quote ? { indent: { left: 720 } } : {}) }));
      } else if (b.type === 'li') {
        children.push(new Paragraph({ numbering: { reference: b.ordered ? 'numbers' : 'bullets', level: b.depth, instance: b.list }, children: runs(b.runs) }));
      } else if (b.type === 'hr') {
        children.push(new Paragraph({ border: { bottom: { color: 'auto', space: 1, style: BorderStyle.SINGLE, size: 6 } }, children: [] }));
      } else if (b.type === 'img') {
        const im = await imageOf(b.src, ['png', 'jpg', 'gif', 'bmp']);
        if (!im) continue;
        const k = Math.min(1, 600 / im.w);
        children.push(new Paragraph({ children: [new ImageRun({ type: im.type, data: im.bytes, transformation: { width: Math.round(im.w * k), height: Math.round(im.h * k) }, altText: { name: (b.alt || 'Image').slice(0, 60), description: b.alt || '', title: (b.alt || '').slice(0, 60) } })] }));
      } else if (b.type === 'table') {
        const n = Math.max(...b.rows.map(r => r.length)), cw = Math.floor(FULL / n);
        children.push(new Table({
          width: { size: cw * n, type: WidthType.DXA },
          columnWidths: Array(n).fill(cw),
          rows: b.rows.map(r => {
            const head = r.every(c => c.head);
            return new TableRow({
              tableHeader: head || undefined,
              children: Array.from({ length: n }, (_, k) => r[k] || { runs: [] }).map(c => new TableCell({
                width: { size: cw, type: WidthType.DXA },
                shading: c.head ? { fill: 'F2F2F2', type: ShadingType.CLEAR, color: 'auto' } : undefined,
                children: [new Paragraph({ children: runs(c.runs, { bold: c.head }) })],
              })),
            });
          }),
        }));
        children.push(new Paragraph({ children: [] }));
      }
    }
    const doc = new Document({
      creator: 'GRIT free document converter', title,
      styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
      numbering: { config: [
        { reference: 'bullets', levels: lv(LevelFormat.BULLET, l => ['\u2022', '\u25e6', '\u25aa'][l % 3]) },
        { reference: 'numbers', levels: lv(LevelFormat.DECIMAL, l => `%${l + 1}.`) },
      ] },
      sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } }, children }],
    });
    return { blob: await Packer.toBlob(doc) };
  },

  async odt(blocks, title) {
    const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '');
    const used = new Map();
    const tname = r => {
      const key = `${r.b ? 'B' : ''}${r.i ? 'I' : ''}${r.u || r.href ? 'U' : ''}${r.s ? 'S' : ''}${r.code ? 'M' : ''}`;
      if (key) used.set(key, true);
      return key ? `T${key}` : '';
    };
    const textX = t => x(t).replace(/\t/g, '<text:tab/>').replace(/ {2,}/g, m => ` <text:s text:c="${m.length - 1}"/>`);
    const runsX = rs => rs.map(r => {
      if (r.br) return '<text:line-break/>';
      const n = tname(r), inner = n ? `<text:span text:style-name="${n}">${textX(r.t)}</text:span>` : textX(r.t);
      return r.href ? `<text:a xlink:type="simple" xlink:href="${x(r.href)}">${inner}</text:a>` : inner;
    }).join('');
    const files = [];
    let pic = 0, tbl = 0;
    const parts = [];
    for (const [g, isList] of groups(blocks, b => b.type === 'li', (g, l) => [g, l])) {
      if (isList) {
        parts.push(nest(g, {
          open: s => `<text:list text:style-name="${s.ordered ? 'LN' : 'LB'}">`, close: () => '</text:list>',
          itemOpen: '<text:list-item>', itemClose: '</text:list-item>', body: it => `<text:p text:style-name="Text_20_body">${runsX(it.runs)}</text:p>`,
        }));
        continue;
      }
      const b = g;
      if (b.type === 'h') parts.push(`<text:h text:style-name="Heading_20_${b.level}" text:outline-level="${b.level}">${runsX(b.runs)}</text:h>`);
      else if (b.type === 'p') parts.push(`<text:p text:style-name="${b.pre ? 'Preformatted_20_Text' : b.quote ? 'Quotations' : 'Text_20_body'}">${runsX(b.runs)}</text:p>`);
      else if (b.type === 'hr') parts.push('<text:p text:style-name="Horizontal_20_Line"/>');
      else if (b.type === 'img') {
        const im = await imageOf(b.src, ['png', 'jpg', 'gif']);
        if (!im) continue;
        const path = `Pictures/image${++pic}.${im.type}`;
        files.push({ name: path, data: im.bytes, mime: im.mime });
        const k = Math.min(1, 16 / (im.w * 0.02646)), wcm = (im.w * 0.02646 * k).toFixed(3), hcm = (im.h * 0.02646 * k).toFixed(3);
        parts.push(`<text:p text:style-name="Text_20_body"><draw:frame draw:name="Image${pic}" text:anchor-type="as-char" svg:width="${wcm}cm" svg:height="${hcm}cm" draw:z-index="0"><draw:image xlink:href="${path}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/>${b.alt ? `<svg:desc>${x(b.alt)}</svg:desc>` : ''}</draw:frame></text:p>`);
      } else if (b.type === 'table') {
        const n = Math.max(...b.rows.map(r => r.length));
        const row = r => `<table:table-row>${Array.from({ length: n }, (_, k) => r[k] || { runs: [] }).map(c => `<table:table-cell table:style-name="TC" office:value-type="string"><text:p text:style-name="${c.head ? 'Table_20_Heading' : 'Table_20_Contents'}">${runsX(c.runs)}</text:p></table:table-cell>`).join('')}</table:table-row>`;
        const headRow = b.rows[0].every(c => c.head);
        parts.push(`<table:table table:name="Table${++tbl}" table:style-name="TBL"><table:table-column table:number-columns-repeated="${n}"/>${headRow ? `<table:table-header-rows>${row(b.rows[0])}</table:table-header-rows>` : ''}${b.rows.slice(headRow ? 1 : 0).map(row).join('')}</table:table>`);
      }
    }
    const ns = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:meta="urn:oasis:names:tc:opendocument:xmlns:meta:1.0" xmlns:dc="http://purl.org/dc/elements/1.1/"';
    const tstyles = [...used.keys()].map(k => `<style:style style:name="T${k}" style:family="text"><style:text-properties${k.includes('B') ? ' fo:font-weight="bold" style:font-weight-asian="bold" style:font-weight-complex="bold"' : ''}${k.includes('I') ? ' fo:font-style="italic" style:font-style-asian="italic" style:font-style-complex="italic"' : ''}${k.includes('U') ? ' style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"' : ''}${k.includes('S') ? ' style:text-line-through-style="solid"' : ''}${k.includes('M') ? ' style:font-name="Liberation Mono"' : ''}/></style:style>`).join('');
    const levels = ordered => Array.from({ length: 10 }, (_, l) => {
      const pos = `<style:list-level-properties text:list-level-position-and-space-mode="label-alignment"><style:list-level-label-alignment text:label-followed-by="listtab" text:list-tab-stop-position="${(0.635 * (l + 1)).toFixed(3)}cm" fo:text-indent="-0.635cm" fo:margin-left="${(0.635 * (l + 1)).toFixed(3)}cm"/></style:list-level-properties>`;
      return ordered
        ? `<text:list-level-style-number text:level="${l + 1}" style:num-suffix="." style:num-format="1">${pos}</text:list-level-style-number>`
        : `<text:list-level-style-bullet text:level="${l + 1}" text:bullet-char="${['\u2022', '\u25e6', '\u25aa'][l % 3]}">${pos}</text:list-level-style-bullet>`;
    }).join('');
    const content = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content ${ns} office:version="1.3"><office:font-face-decls><style:font-face style:name="Liberation Sans" svg:font-family="'Liberation Sans'" style:font-family-generic="swiss"/><style:font-face style:name="Liberation Mono" svg:font-family="'Liberation Mono'" style:font-family-generic="modern" style:font-pitch="fixed"/></office:font-face-decls><office:automatic-styles>${tstyles}<text:list-style style:name="LB">${levels(false)}</text:list-style><text:list-style style:name="LN">${levels(true)}</text:list-style><style:style style:name="TBL" style:family="table"><style:table-properties style:width="17cm" table:align="margins"/></style:style><style:style style:name="TC" style:family="table-cell"><style:table-cell-properties fo:padding="0.1cm" fo:border="0.5pt solid #999999"/></style:style></office:automatic-styles><office:body><office:text>${parts.join('')}</office:text></office:body></office:document-content>`;
    const heading = (n, size) => `<style:style style:name="Heading_20_${n}" style:display-name="Heading ${n}" style:family="paragraph" style:parent-style-name="Heading" style:next-style-name="Text_20_body" style:default-outline-level="${n}" style:class="text"><style:text-properties fo:font-size="${size}pt" fo:font-weight="bold" style:font-weight-asian="bold" style:font-weight-complex="bold"/></style:style>`;
    const stylesXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles ${ns} office:version="1.3"><office:font-face-decls><style:font-face style:name="Liberation Sans" svg:font-family="'Liberation Sans'" style:font-family-generic="swiss"/><style:font-face style:name="Liberation Mono" svg:font-family="'Liberation Mono'" style:font-family-generic="modern" style:font-pitch="fixed"/></office:font-face-decls><office:styles><style:default-style style:family="paragraph"><style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0.25cm"/><style:text-properties style:font-name="Liberation Sans" fo:font-size="11pt" fo:language="en" fo:country="GB"/></style:default-style><style:style style:name="Standard" style:family="paragraph" style:class="text"/><style:style style:name="Text_20_body" style:display-name="Text body" style:family="paragraph" style:parent-style-name="Standard" style:class="text"><style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0.25cm" fo:line-height="130%"/></style:style><style:style style:name="Heading" style:family="paragraph" style:parent-style-name="Standard" style:next-style-name="Text_20_body" style:class="text"><style:paragraph-properties fo:margin-top="0.42cm" fo:margin-bottom="0.21cm" fo:keep-with-next="always"/></style:style>${heading(1, 20)}${heading(2, 16)}${heading(3, 13.5)}<style:style style:name="Quotations" style:family="paragraph" style:parent-style-name="Standard" style:class="html"><style:paragraph-properties fo:margin-left="1cm" fo:margin-right="1cm" fo:margin-bottom="0.25cm"/><style:text-properties fo:font-style="italic"/></style:style><style:style style:name="Preformatted_20_Text" style:display-name="Preformatted Text" style:family="paragraph" style:parent-style-name="Standard" style:class="html"><style:text-properties style:font-name="Liberation Mono" fo:font-size="9.5pt"/></style:style><style:style style:name="Table_20_Contents" style:display-name="Table Contents" style:family="paragraph" style:parent-style-name="Standard" style:class="extra"><style:paragraph-properties fo:margin-bottom="0cm"/></style:style><style:style style:name="Table_20_Heading" style:display-name="Table Heading" style:family="paragraph" style:parent-style-name="Table_20_Contents" style:class="extra"><style:text-properties fo:font-weight="bold" style:font-weight-asian="bold" style:font-weight-complex="bold"/></style:style><style:style style:name="Horizontal_20_Line" style:display-name="Horizontal Line" style:family="paragraph" style:parent-style-name="Standard" style:class="html"><style:paragraph-properties fo:margin-bottom="0.5cm" fo:border-bottom="0.5pt solid #999999" fo:padding="0cm"/><style:text-properties fo:font-size="6pt"/></style:style></office:styles><office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" style:print-orientation="portrait" fo:margin-top="2cm" fo:margin-bottom="2cm" fo:margin-left="2cm" fo:margin-right="2cm"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles></office:document-styles>`;
    const meta = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-meta ${ns} office:version="1.3"><office:meta><meta:generator>GRIT free document converter</meta:generator><dc:title>${x(title)}</dc:title></office:meta></office:document-meta>`;
    const manifest = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="${MIME.odt}"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="meta.xml" manifest:media-type="text/xml"/>${files.map(f => `<manifest:file-entry manifest:full-path="${f.name}" manifest:media-type="${f.mime}"/>`).join('')}</manifest:manifest>`;
    const enc = new TextEncoder();
    const z = await zip([
      { name: 'mimetype', data: enc.encode(MIME.odt) }, // first and stored: the zip() writer never compresses
      { name: 'META-INF/manifest.xml', data: enc.encode(manifest) },
      { name: 'content.xml', data: enc.encode(content) },
      { name: 'styles.xml', data: enc.encode(stylesXml) },
      { name: 'meta.xml', data: enc.encode(meta) },
      ...files.map(f => ({ name: f.name, data: f.data })),
    ]);
    return { blob: new Blob([z], { type: MIME.odt }) };
  },

  pdf: writePdf,
};

// ---- PDF writer (pdf-lib, standard fonts) ----------------------------------------------------------
// The 14 standard PDF fonts only cover Western European text (WinAnsi). Other characters become "?" and the note says so.
const PDF_SUB = { '\u00a0': ' ', '\t': '    ', '\u2010': '-', '\u2011': '-', '\u2012': '-', '\u2212': '-', '\u2032': "'", '\u2033': '"',
  '\u2002': ' ', '\u2003': ' ', '\u2009': ' ', '\u200a': ' ', '\u202f': ' ', '\u200b': '', '\u200c': '', '\u200d': '', '\ufeff': '', '\u00ad': '',
  '\ufb01': 'fi', '\ufb02': 'fl', '\ufb00': 'ff', '\ufb03': 'ffi', '\ufb04': 'ffl', '\u2192': '->', '\u2190': '<-', '\u2264': '<=', '\u2265': '>=',
  '\u2260': '!=', '\u2248': '~', '\u25e6': '\u2022', '\u25aa': '\u2022', '\u25cf': '\u2022' };

async function writePdf(blocks, title, notes) {
  const { PDFDocument, StandardFonts, rgb, PDFString } = await pdfLib();
  const doc = await PDFDocument.create();
  doc.setTitle(title); doc.setCreator('GRIT free document converter');
  const F = {};
  for (const [k, n] of [['', 'Helvetica'], ['b', 'HelveticaBold'], ['i', 'HelveticaOblique'], ['bi', 'HelveticaBoldOblique'],
    ['m', 'Courier'], ['mb', 'CourierBold'], ['mi', 'CourierOblique'], ['mbi', 'CourierBoldOblique']]) F[k] = await doc.embedFont(StandardFonts[n]);
  const charset = new Set(F[''].getCharacterSet());
  let lost = 0;
  const clean = s => {
    let o = '';
    for (const ch of s) {
      if (charset.has(ch.codePointAt(0)) && ch !== '\t') { o += ch; continue; }
      let r = PDF_SUB[ch];
      if (r == null && ch.codePointAt(0) < 32) r = '';
      if (r == null) { const d = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); if (d && d !== ch && [...d].every(c => charset.has(c.codePointAt(0)))) r = d; }
      if (r == null) { r = '?'; lost++; }
      o += r;
    }
    return o;
  };
  const font = (r, o = {}) => F[`${r.code || o.mono ? 'm' : ''}${r.b || o.bold ? 'b' : ''}${r.i || o.italic ? 'i' : ''}`];

  const W = 595.28, H = 841.89, M = 56, CW = W - 2 * M, BOTTOM = M + 10;
  const INK = rgb(0.12, 0.12, 0.14), LINK = rgb(0.04, 0.34, 0.82), GREY = rgb(0.6, 0.6, 0.62);
  let page, y;
  const newPage = () => { page = doc.addPage([W, H]); y = H - M; };
  newPage();
  const fresh = () => y >= H - M - 0.1;

  // Word-wraps runs into lines of pieces { t, font, w, r }.
  function wrap(runs, width, size, o = {}) {
    const lines = [];
    let line = [], lw = 0, space = null;
    const push = () => { lines.push({ items: line, w: lw }); line = []; lw = 0; space = null; };
    for (const r of runs) {
      if (r.br) { push(); continue; }
      const f = font(r, o), t = clean(r.t);
      for (let tok of t.match(o.mono ? /\S+| +/g : /\S+|\s+/g) || []) {
        if (!o.mono && /^\s/.test(tok)) { if (line.length) space = { t: ' ', font: f, w: f.widthOfTextAtSize(' ', size), r }; continue; }
        let w = f.widthOfTextAtSize(tok, size);
        if (line.length && lw + (space ? space.w : 0) + w > width) push();
        if (space && line.length) { line.push(space); lw += space.w; }
        space = null;
        while (w > width - lw && tok.length > 1) { // a word longer than the line: break it
          let k = 1;
          while (k < tok.length && f.widthOfTextAtSize(tok.slice(0, k + 1), size) <= width - lw) k++;
          const part = tok.slice(0, k);
          line.push({ t: part, font: f, w: f.widthOfTextAtSize(part, size), r });
          push();
          tok = tok.slice(k); w = f.widthOfTextAtSize(tok, size);
        }
        line.push({ t: tok, font: f, w, r }); lw += w;
      }
    }
    if (line.length || !lines.length) push();
    return lines;
  }
  function link(x1, y1, x2, y2, href) {
    const a = doc.context.register(doc.context.obj({ Type: 'Annot', Subtype: 'Link', Rect: [x1, y1, x2, y2], Border: [0, 0, 0], A: { Type: 'Action', S: 'URI', URI: PDFString.of(href) } }));
    page.node.addAnnot(a);
  }
  function drawLine(ln, x, base, size) {
    let k = 0;
    while (k < ln.items.length) {
      const it = ln.items[k];
      let t = it.t, w = it.w;
      while (k + 1 < ln.items.length && ln.items[k + 1].r === it.r && ln.items[k + 1].font === it.font) { k++; t += ln.items[k].t; w += ln.items[k].w; }
      k++;
      const r = it.r, color = r.href ? LINK : INK;
      if (t.trim()) page.drawText(t, { x, y: base, size, font: it.font, color });
      if (r.u || r.href) page.drawLine({ start: { x, y: base - size * 0.15 }, end: { x: x + w, y: base - size * 0.15 }, thickness: size * 0.05, color });
      if (r.s) page.drawLine({ start: { x, y: base + size * 0.3 }, end: { x: x + w, y: base + size * 0.3 }, thickness: size * 0.05, color });
      if (r.href) link(x, base - size * 0.25, x + w, base + size * 0.85, r.href);
      x += w;
    }
  }
  function para(runs, { size = 11, x = M, width = CW, lead = 1.4, before = 0, after = 7, keep = 0, marker = '', o = {}, bar = false } = {}) {
    const lines = wrap(runs, width, size, o), lh = size * lead;
    if (before && !fresh()) y -= before;
    if (y - lh * Math.min(lines.length, 2) - keep < BOTTOM) newPage();
    lines.forEach((ln, k) => {
      if (y - lh < BOTTOM) newPage();
      y -= lh;
      const base = y + lh * 0.28;
      if (k === 0 && marker) { const m = clean(marker), f = F[''];
        page.drawText(m, { x: x - 6 - f.widthOfTextAtSize(m, size), y: base, size, font: f, color: INK }); }
      if (bar) page.drawLine({ start: { x: x - 10, y }, end: { x: x - 10, y: y + lh }, thickness: 2, color: GREY });
      drawLine(ln, x, base, size);
    });
    y -= after;
  }
  async function table(rows) {
    const n = Math.max(...rows.map(r => r.length)), size = 9.5, pad = 4, lh = size * 1.3;
    const all = rows.map(r => Array.from({ length: n }, (_, k) => r[k] || { runs: [] }));
    const nat = Array.from({ length: n }, (_, k) => Math.min(CW * 0.6, Math.max(40, ...all.map(r => {
      const c = r[k]; return F[c.head ? 'b' : ''].widthOfTextAtSize(clean(plain(c.runs).split('\n').sort((a, b) => b.length - a.length)[0] || ''), size) + pad * 2;
    }))));
    const sum = nat.reduce((a, b) => a + b, 0), widths = nat.map(v => (v / sum) * CW);
    if (!fresh()) y -= 4;
    for (const r of all) {
      const cells = r.map((c, k) => wrap(c.runs, widths[k] - pad * 2, size, { bold: c.head }));
      const maxLines = Math.floor((H - M - BOTTOM - pad * 2) / lh);
      const h = Math.min(maxLines, Math.max(...cells.map(c => c.length))) * lh + pad * 2;
      if (y - h < BOTTOM) newPage();
      let x = M;
      r.forEach((c, k) => {
        page.drawRectangle({ x, y: y - h, width: widths[k], height: h, borderColor: GREY, borderWidth: 0.5, ...(c.head ? { color: rgb(0.94, 0.94, 0.95) } : {}) });
        cells[k].slice(0, maxLines).forEach((ln, j) => drawLine(ln, x + pad, y - pad - (j + 1) * lh + lh * 0.28, size));
        x += widths[k];
      });
      y -= h;
    }
    y -= 10;
  }

  const HS = { 1: 20, 2: 16, 3: 13.5 };
  for (const [g, isList] of groups(blocks, b => b.type === 'li', (g, l) => [g, l])) {
    if (isList) {
      for (const b of g) para(b.runs, { x: M + 18 * (b.depth + 1), width: CW - 18 * (b.depth + 1), after: 3, marker: b.ordered ? `${b.n}.` : (b.depth % 2 ? '\u2013' : '\u2022') });
      y -= 5;
      continue;
    }
    const b = g;
    if (b.type === 'h') para(b.runs, { size: HS[b.level], lead: 1.25, before: HS[b.level] * 0.8, after: HS[b.level] * 0.45, keep: 30, o: { bold: true } });
    else if (b.type === 'p' && b.pre) para(b.runs, { size: 9, lead: 1.3, o: { mono: true } });
    else if (b.type === 'p') para(b.runs, b.quote ? { x: M + 18, width: CW - 18, bar: true, o: { italic: false } } : {});
    else if (b.type === 'hr') { if (y - 14 < BOTTOM) newPage(); y -= 7; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: GREY }); y -= 9; }
    else if (b.type === 'table') await table(b.rows);
    else if (b.type === 'img') {
      const im = await imageOf(b.src, ['png', 'jpg']);
      if (!im) continue;
      const emb = im.type === 'jpg' ? await doc.embedJpg(im.bytes) : await doc.embedPng(im.bytes);
      const k = Math.min(1, CW / (im.w * 0.75), ((H - 2 * M) * 0.6) / (im.h * 0.75)), w = im.w * 0.75 * k, h = im.h * 0.75 * k;
      if (y - h - 4 < BOTTOM) newPage();
      y -= h + 4;
      page.drawImage(emb, { x: M, y, width: w, height: h });
      y -= 8;
    }
  }
  const pages = doc.getPages();
  pages.forEach((p, k) => {
    const t = `${k + 1} / ${pages.length}`;
    p.drawText(t, { x: (W - F[''].widthOfTextAtSize(t, 9)) / 2, y: 30, size: 9, font: F[''], color: GREY });
  });
  if (lost) notes.push(`${lost} character${lost > 1 ? 's' : ''} the PDF fonts can't show became "?"`);
  return { blob: pdfBlob(await doc.save()), note: `${BASIC} · ${pages.length} page${pages.length > 1 ? 's' : ''}` };
}
