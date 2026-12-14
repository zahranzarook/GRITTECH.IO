// Invoice generator: a form with live totals, saved on this device only (localStorage), and an A4 PDF made with
// pdf-lib, which is loaded only when the visitor presses Download PDF.
import { mount, download, store, flash, busy, esc, icon, $, $$ } from '../ui.js';

const KEY = 'invoice';
const LOGO_MAX = 200 * 1024; // logos up to ~200 KB (as a data URL) are remembered with the form
const disabledCls = 'disabled:opacity-40 disabled:cursor-not-allowed';

// [ISO code, symbol, name]. Symbols outside the PDF's standard font (WinAnsi) fall back to the ISO code in the PDF.
const CURRENCIES = [
  ['USD', '$', 'US dollar'], ['EUR', '€', 'Euro'], ['GBP', '£', 'British pound'], ['AED', 'د.إ', 'UAE dirham'],
  ['SAR', '﷼', 'Saudi riyal'], ['QAR', 'ر.ق', 'Qatari riyal'], ['KWD', 'د.ك', 'Kuwaiti dinar'], ['BHD', '.د.ب', 'Bahraini dinar'],
  ['OMR', 'ر.ع.', 'Omani rial'], ['EGP', 'E£', 'Egyptian pound'], ['INR', '₹', 'Indian rupee'], ['PKR', 'Rs', 'Pakistani rupee'],
  ['NGN', '₦', 'Nigerian naira'], ['KES', 'KSh', 'Kenyan shilling'], ['ZAR', 'R', 'South African rand'], ['PHP', '₱', 'Philippine peso'],
  ['JPY', '¥', 'Japanese yen'], ['CNY', '¥', 'Chinese yuan'], ['SGD', 'S$', 'Singapore dollar'], ['AUD', 'A$', 'Australian dollar'],
  ['CAD', 'C$', 'Canadian dollar'], ['CHF', 'CHF', 'Swiss franc'], ['BRL', 'R$', 'Brazilian real'], ['MXN', 'MX$', 'Mexican peso'],
  ['TRY', '₺', 'Turkish lira'],
];

const today = () => new Date().toISOString().slice(0, 10);
const addDays = (iso, d) => { const t = new Date(`${iso}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
const blankItem = () => ({ desc: '', qty: '1', price: '' });
const defaults = () => ({
  from: { name: '', address: '', email: '' }, to: { name: '', address: '', email: '' },
  number: 'INV-0001', date: today(), due: addDays(today(), 14),
  currency: 'USD', customSymbol: '', customCode: '',
  items: [blankItem()], taxLabel: 'Tax', taxRate: '', discount: '', discountType: 'percent', notes: '', logo: null,
});

let state = { ...defaults(), ...store.get(KEY, {}) };
if (!Array.isArray(state.items) || !state.items.length) state.items = [blankItem()];
let logo = state.logo || null; // data URL; kept in memory even when too big to save

// ---- money --------------------------------------------------------------------------------------------
function currency() {
  if (state.currency === 'custom') return { code: (state.customCode || '').trim().toUpperCase(), symbol: (state.customSymbol || '').trim(), dp: 2 };
  const c = CURRENCIES.find(x => x[0] === state.currency) || CURRENCIES[0];
  let dp = 2;
  try { dp = new Intl.NumberFormat('en', { style: 'currency', currency: c[0] }).resolvedOptions().maximumFractionDigits; } catch { /* keep 2 */ }
  return { code: c[0], symbol: c[1], dp };
}
const num = v => { const n = parseFloat(String(v).replace(/,/g, '')); return Number.isFinite(n) ? n : 0; };
const round = (n, dp) => { const f = 10 ** dp; return Math.round((n + Number.EPSILON) * f) / f; };
const fmtNum = (n, dp) => n.toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp });
// "$1,000.00", "د.إ 1,000.00", "-$5.00"
function money(n, sym, dp) {
  const s = fmtNum(Math.abs(n), dp);
  const sign = n < 0 ? '-' : '';
  if (!sym) return sign + s;
  return sym.length === 1 || /\$$/.test(sym) || sym === '£' || sym === '€' ? `${sign}${sym}${s}` : `${sign}${sym} ${s}`;
}

function totals() {
  const { dp } = currency();
  const lines = state.items.map(it => round(num(it.qty) * num(it.price), dp));
  const subtotal = round(lines.reduce((a, b) => a + b, 0), dp);
  let discount = state.discountType === 'percent'
    ? round(subtotal * Math.min(Math.max(num(state.discount), 0), 100) / 100, dp)
    : round(Math.min(Math.max(num(state.discount), 0), Math.max(subtotal, 0)), dp);
  if (!discount) discount = 0;
  const pct = Math.min(Math.max(num(state.discount), 0), 100);
  const rate = Math.max(num(state.taxRate), 0);
  const tax = round((subtotal - discount) * rate / 100, dp);
  const discountLabel = `Discount${state.discountType === 'percent' ? ` (${pct}%)` : ''}`;
  return { lines, subtotal, discount, discountLabel, rate, tax, total: round(subtotal - discount + tax, dp), dp };
}

// ---- PDF text safety: the standard fonts only cover WinAnsi (Windows-1252) ------------------------------
const WIN_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const winOk = ch => { const c = ch.codePointAt(0); return c === 10 || (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WIN_EXTRA.includes(ch); };
function pdfSafe(s) {
  let out = '';
  for (const ch of String(s ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ')) {
    if (winOk(ch)) { out += ch; continue; }
    const base = ch.normalize('NFKD').replace(/[\u0300-\u036f]/g, ''); // ő → o, ł stays unsupported
    out += base && [...base].every(winOk) ? base : '?';
  }
  return out;
}
const qCount = s => (String(s ?? '').match(/\?/g) || []).length;
const hasUnsupported = s => qCount(pdfSafe(s)) > qCount(s);
function pdfSymbol() {
  const c = currency();
  if (c.symbol && [...c.symbol].every(winOk)) return c.symbol;
  return c.code || pdfSafe(c.symbol);
}

// ---- markup ---------------------------------------------------------------------------------------------
const field = (label, k, attrs = '', tag = 'input') => tag === 'textarea'
  ? `<label class="ft-field"><span>${label}</span><textarea class="mt-input" rows="3" data-k="${k}" ${attrs}></textarea></label>`
  : `<label class="ft-field"><span>${label}</span><input class="mt-input" data-k="${k}" ${attrs} /></label>`;

const root = mount(`
  <div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
      <fieldset class="mt-well p-4 space-y-3">
        <legend class="mt-label px-1">From</legend>
        ${field('Your name or business', 'from.name', 'type="text" autocomplete="organization"')}
        ${field('Address', 'from.address', 'autocomplete="street-address"', 'textarea')}
        ${field('Email', 'from.email', 'type="email" autocomplete="email"')}
      </fieldset>
      <fieldset class="mt-well p-4 space-y-3">
        <legend class="mt-label px-1">Bill to</legend>
        ${field('Client name', 'to.name', 'type="text" autocomplete="off"')}
        ${field('Address', 'to.address', 'autocomplete="off"', 'textarea')}
        ${field('Email', 'to.email', 'type="email" autocomplete="off"')}
      </fieldset>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      ${field('Invoice number', 'number', 'type="text" autocomplete="off"')}
      ${field('Invoice date', 'date', 'type="date"')}
      ${field('Due date', 'due', 'type="date"')}
      <label class="ft-field"><span>Currency</span>
        <select class="mt-input" data-k="currency">
          ${CURRENCIES.map(([c, s, n]) => `<option value="${c}">${c} (${esc(s)}) ${esc(n)}</option>`).join('')}
          <option value="custom">Custom symbol…</option>
        </select>
      </label>
    </div>
    <div class="grid grid-cols-2 gap-3 max-w-md" data-custom hidden>
      ${field('Currency symbol', 'customSymbol', 'type="text" maxlength="6" placeholder="e.g. ₵"')}
      ${field('Currency code (optional)', 'customCode', 'type="text" maxlength="4" placeholder="e.g. GHS"')}
    </div>
    <p class="text-xs text-softWhite/60" data-cur-note hidden></p>

    <div class="flex flex-wrap items-center gap-4">
      <div class="w-36 h-16 mt-well flex items-center justify-center overflow-hidden" data-logo-box></div>
      <div class="space-y-2">
        <div class="flex flex-wrap gap-2">
          <label class="mt-btn mt-btn--sm cursor-pointer">Add logo<input type="file" accept="image/png,image/jpeg" class="sr-only" data-logo-in /></label>
          <button type="button" class="mt-btn mt-btn--sm" data-logo-del hidden>Remove logo</button>
        </div>
        <p class="text-xs text-softWhite/60" data-logo-note>PNG or JPG. Shown at the top left of the invoice.</p>
      </div>
    </div>

    <div class="space-y-2">
      <div class="hidden sm:grid grid-cols-12 gap-2 px-1 mt-label">
        <span class="col-span-6">Description</span><span class="col-span-2 text-right">Qty</span><span class="col-span-2 text-right">Unit price</span><span class="col-span-2 text-right pr-10">Amount</span>
      </div>
      <ul class="space-y-2" data-items></ul>
      <button type="button" class="mt-btn mt-btn--sm" data-add>+ Add line item</button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          ${field('Tax label', 'taxLabel', 'type="text" placeholder="VAT, GST…"')}
          ${field('Tax rate (%)', 'taxRate', 'type="number" inputmode="decimal" min="0" step="any" placeholder="0"')}
        </div>
        <div class="grid grid-cols-2 gap-3">
          ${field('Discount', 'discount', 'type="number" inputmode="decimal" min="0" step="any" placeholder="0"')}
          <label class="ft-field"><span>Discount type</span>
            <select class="mt-input" data-k="discountType"><option value="percent">Percent (%)</option><option value="amount">Fixed amount</option></select>
          </label>
        </div>
        ${field('Notes / payment terms', 'notes', 'placeholder="Bank details, payment terms, thank-you note…"', 'textarea')}
      </div>
      <div class="mt-well p-5 self-start">
        <table class="ft-table ft-out" aria-label="Invoice totals"><tbody data-totals></tbody></table>
      </div>
    </div>

    <p class="text-xs text-amber-300" data-charset hidden>Some characters (for example Arabic, Chinese or Cyrillic letters) are not in the PDF's standard font and will show as "?" in the PDF.</p>
    <div class="flex flex-wrap items-center gap-2" data-actions>
      <button type="button" class="mt-btn mt-btn--primary ${disabledCls}" data-pdf>${icon('i-down')} Download PDF</button>
      <button type="button" class="mt-btn" data-clear>Clear</button>
      <span class="text-xs text-softWhite/60">Saved on this device only.</span>
    </div>
  </div>`);

// ---- form <-> state -------------------------------------------------------------------------------------
const getPath = k => k.split('.').reduce((o, p) => o?.[p], state);
const setPath = (k, v) => { const ps = k.split('.'); const last = ps.pop(); ps.reduce((o, p) => o[p], state)[last] = v; };

function fillForm() {
  $$('[data-k]', root).forEach(el => { el.value = getPath(el.dataset.k) ?? ''; });
  renderItems();
  renderLogo();
  update();
}

function renderItems() {
  const c = currency();
  $('[data-items]', root).innerHTML = state.items.map((it, i) => `
    <li class="grid grid-cols-12 gap-2 items-start" data-i="${i}">
      <label class="col-span-12 sm:col-span-6"><span class="mt-label block mb-1 sm:sr-only">Description<span class="sr-only">, line ${i + 1}</span></span>
        <textarea class="mt-input !py-2.5 !text-sm resize-y min-h-[44px]" rows="1" data-f="desc" placeholder="Item or service">${esc(it.desc)}</textarea></label>
      <label class="col-span-3 sm:col-span-2"><span class="mt-label block mb-1 sm:sr-only">Qty<span class="sr-only">, line ${i + 1}</span></span>
        <input class="mt-input !py-2.5 !text-sm text-right" type="number" inputmode="decimal" step="any" min="0" data-f="qty" value="${esc(it.qty)}" placeholder="1" /></label>
      <label class="col-span-4 sm:col-span-2"><span class="mt-label block mb-1 sm:sr-only">Price<span class="sr-only">, line ${i + 1}</span></span>
        <input class="mt-input !py-2.5 !text-sm text-right" type="number" inputmode="decimal" step="any" data-f="price" value="${esc(it.price)}" placeholder="0.00" /></label>
      <div class="col-span-5 sm:col-span-2 flex items-center gap-2 justify-end pt-[26px] sm:pt-2.5">
        <span class="ft-out text-sm text-softWhite text-right flex-1 truncate" data-amt>${esc(fmtNum(0, c.dp))}</span>
        <button type="button" class="mt-btn mt-btn--sm !px-2 ${disabledCls}" data-del="${i}" aria-label="Remove line ${i + 1}" ${state.items.length < 2 ? 'disabled' : ''}>${icon('i-close')}</button>
      </div>
    </li>`).join('');
}

function renderLogo() {
  const box = $('[data-logo-box]', root);
  box.innerHTML = logo ? `<img src="${logo}" alt="Your logo" class="max-w-full max-h-full object-contain" />` : '<span class="text-xs text-softWhite/50">No logo</span>';
  $('[data-logo-del]', root).hidden = !logo;
}

let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => store.set(KEY, { ...state, logo: logo && logo.length <= LOGO_MAX ? logo : null }), 300);
}

function update() {
  const c = currency(), t = totals();
  $('[data-custom]', root).hidden = state.currency !== 'custom';
  const pdfSym = pdfSymbol();
  const note = $('[data-cur-note]', root);
  note.hidden = !c.symbol || pdfSym === c.symbol;
  note.textContent = `The PDF shows amounts as "${pdfSym ? `${pdfSym} ` : ''}${fmtNum(1000, c.dp)}" because the ${c.symbol} sign is not in the PDF's standard font.`;

  $$('[data-items] li', root).forEach((li, i) => { $('[data-amt]', li).textContent = fmtNum(t.lines[i] ?? 0, t.dp); });
  const sym = c.symbol || c.code;
  const row = (l, v, cls = '') => `<tr class="${cls}"><td>${esc(l)}</td><td>${esc(money(v, sym, t.dp))}</td></tr>`;
  $('[data-totals]', root).innerHTML = row('Subtotal', t.subtotal)
    + (t.discount ? row(t.discountLabel, -t.discount) : '')
    + (t.rate ? row(`${state.taxLabel || 'Tax'} (${t.rate}%)`, t.tax) : '')
    + `<tr><td class="!pt-3 font-display font-bold text-softWhite text-base">Total</td><td class="!pt-3 font-bold text-industrialLime text-lg">${esc(money(t.total, sym, t.dp))}</td></tr>`;

  const texts = [state.from.name, state.from.address, state.from.email, state.to.name, state.to.address, state.to.email,
    state.number, state.taxLabel, state.notes, ...state.items.map(i => i.desc)];
  $('[data-charset]', root).hidden = !texts.some(hasUnsupported);
}

root.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.k) {
    setPath(el.dataset.k, el.value);
    if (el.dataset.k === 'currency') renderItems();
  } else if (el.dataset.f) {
    const i = +el.closest('li').dataset.i;
    state.items[i][el.dataset.f] = el.value;
  } else return;
  update();
  save();
});

$('[data-add]', root).addEventListener('click', () => {
  state.items.push(blankItem());
  renderItems(); update(); save();
  $('[data-items] li:last-child textarea', root).focus();
});
$('[data-items]', root).addEventListener('click', e => {
  const b = e.target.closest('[data-del]');
  if (!b || state.items.length < 2) return;
  state.items.splice(+b.dataset.del, 1);
  renderItems(); update(); save();
});

$('[data-logo-in]', root).addEventListener('change', e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  if (!/^image\/(png|jpeg)$/.test(file.type)) { flash($('[data-logo-note]', root).parentElement, 'Choose a PNG or JPG image.'); return; }
  const r = new FileReader();
  r.onload = () => {
    logo = r.result;
    renderLogo(); save();
    if (logo.length > LOGO_MAX) flash($('[data-logo-note]', root).parentElement, 'This logo is over 200 KB, so it is used now but not remembered for next time.', 'info');
  };
  r.readAsDataURL(file);
});
$('[data-logo-del]', root).addEventListener('click', () => { logo = null; renderLogo(); save(); });

$('[data-clear]', root).addEventListener('click', () => {
  if (!confirm('Clear the invoice form and remove the saved details from this device?')) return;
  clearTimeout(saveTimer);
  store.del(KEY);
  state = defaults();
  logo = null;
  fillForm();
});

// ---- PDF ------------------------------------------------------------------------------------------------
function dataUrlBytes(url) {
  const bin = atob(url.slice(url.indexOf(',') + 1));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function logoAsPng(url) { // fallback for PNG variants pdf-lib cannot read: redraw through a canvas
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight });
  c.getContext('2d').drawImage(img, 0, 0);
  return dataUrlBytes(c.toDataURL('image/png'));
}
function fmtDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return '';
  return `${+m[3]} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1]} ${m[1]}`;
}

// Split text into lines that fit maxWidth; long words are broken by character.
function wrap(text, font, size, maxWidth) {
  const out = [];
  for (const para of pdfSafe(text).split('\n')) {
    let line = '';
    for (const word of para.split(/ +/)) {
      const tryLine = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(tryLine, size) <= maxWidth) { line = tryLine; continue; }
      if (line) out.push(line);
      line = '';
      let w = word;
      while (font.widthOfTextAtSize(w, size) > maxWidth) {
        let k = w.length - 1;
        while (k > 1 && font.widthOfTextAtSize(w.slice(0, k), size) > maxWidth) k--;
        out.push(w.slice(0, k));
        w = w.slice(k);
      }
      line = w;
    }
    out.push(line);
  }
  return out;
}

async function buildPdf() {
  const { PDFDocument, StandardFonts, rgb } = await import('pdf-lib');
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 50, R = W - M, CW = R - M, BOTTOM = 64;
  const ink = rgb(0.11, 0.11, 0.12), sub = rgb(0.42, 0.42, 0.45), rule = rgb(0.86, 0.86, 0.88), band = rgb(0.95, 0.95, 0.96);
  const c = currency(), t = totals(), sym = pdfSymbol();
  const S = s => pdfSafe(s);

  let page = doc.addPage([W, H]);
  let y = H - M;
  const text = (s, x, yy, { f = font, size = 10, color = ink, align = 'left' } = {}) => {
    s = S(s);
    const w = f.widthOfTextAtSize(s, size);
    page.drawText(s, { x: align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, y: yy, size, font: f, color });
  };
  const newPage = () => { page = doc.addPage([W, H]); y = H - M; };

  // Header: logo (left), INVOICE + meta (right)
  let leftY = y;
  if (logo) {
    let img;
    const bytes = dataUrlBytes(logo);
    try { img = logo.startsWith('data:image/png') ? await doc.embedPng(bytes) : await doc.embedJpg(bytes); }
    catch { img = await doc.embedPng(await logoAsPng(logo)); }
    const sc = Math.min(160 / img.width, 64 / img.height, 1);
    const w = img.width * sc, h = img.height * sc;
    page.drawImage(img, { x: M, y: leftY - h, width: w, height: h });
    leftY -= h + 18;
  }
  text('INVOICE', R, y - 22, { f: bold, size: 26, align: 'right' });
  let metaY = y - 48;
  const meta = [['Invoice no.', state.number], ['Date', fmtDate(state.date)], ['Due date', fmtDate(state.due)]].filter(m => m[1]);
  for (const [l, v] of meta) {
    text(v, R, metaY, { f: bold, size: 10, align: 'right' });
    text(l, R - 140, metaY, { size: 9, color: sub });
    metaY -= 15;
  }

  // From block (left, under the logo)
  const fromW = CW - 200;
  const block = (title, p, yy, x, w) => {
    if (title) { text(title, x, yy, { f: bold, size: 8, color: sub }); yy -= 14; }
    if (p.name) { for (const l of wrap(p.name, bold, 11, w)) { text(l, x, yy, { f: bold, size: 11 }); yy -= 14; } }
    for (const l of p.address ? wrap(p.address, font, 9.5, w) : []) { text(l, x, yy, { size: 9.5, color: sub }); yy -= 12.5; }
    if (p.email) { for (const l of wrap(p.email, font, 9.5, w)) { text(l, x, yy, { size: 9.5, color: sub }); yy -= 12.5; } }
    return yy;
  };
  leftY = block('', state.from, leftY, M, fromW);
  y = Math.min(leftY, metaY) - 16;
  page.drawLine({ start: { x: M, y }, end: { x: R, y }, thickness: 0.75, color: rule });
  y -= 22;
  if (state.to.name || state.to.address || state.to.email) y = block('BILL TO', state.to, y, M, CW / 2) - 14;

  // Line items table
  const col = { desc: M + 8, qty: M + CW - 200, price: M + CW - 100, amt: R - 8 };
  const descW = col.qty - 50 - col.desc;
  const head = () => {
    page.drawRectangle({ x: M, y: y - 8, width: CW, height: 24, color: band });
    text('DESCRIPTION', col.desc, y, { f: bold, size: 8, color: sub });
    text('QTY', col.qty, y, { f: bold, size: 8, color: sub, align: 'right' });
    text('UNIT PRICE', col.price, y, { f: bold, size: 8, color: sub, align: 'right' });
    text(`AMOUNT${c.code ? ` (${c.code})` : ''}`, col.amt, y, { f: bold, size: 8, color: sub, align: 'right' });
    y -= 30;
  };
  head();
  const LH = 13;
  state.items.forEach((it, i) => {
    if (!it.desc.trim() && !num(it.price) && !t.lines[i]) return;
    let lines = wrap(it.desc || '', font, 10, descW);
    let first = true;
    while (lines.length) {
      const room = Math.floor((y - BOTTOM) / LH);
      if (room < Math.min(lines.length, 2)) { newPage(); head(); continue; }
      const chunk = lines.slice(0, room);
      lines = lines.slice(room);
      chunk.forEach((l, k) => text(l, col.desc, y - k * LH, { size: 10 }));
      if (first) {
        text(num(it.qty).toLocaleString('en-US', { maximumFractionDigits: 3 }), col.qty, y, { size: 10, align: 'right' });
        text(fmtNum(num(it.price), c.dp), col.price, y, { size: 10, align: 'right' });
        text(fmtNum(t.lines[i], c.dp), col.amt, y, { size: 10, align: 'right' });
        first = false;
      }
      y -= chunk.length * LH;
      if (!lines.length) {
        y -= 6;
        page.drawLine({ start: { x: M, y: y + 4 }, end: { x: R, y: y + 4 }, thickness: 0.5, color: rule });
        y -= 12;
      }
    }
  });

  // Totals
  const rows = [['Subtotal', t.subtotal]];
  if (t.discount) rows.push([t.discountLabel, -t.discount]);
  if (t.rate) rows.push([`${state.taxLabel || 'Tax'} (${t.rate}%)`, t.tax]);
  if (y - (rows.length * 17 + 40) < BOTTOM) newPage();
  y -= 4;
  const tl = R - 220;
  for (const [l, v] of rows) {
    text(l, tl, y, { size: 10, color: sub });
    text(money(v, sym, t.dp), R - 8, y, { size: 10, align: 'right' });
    y -= 17;
  }
  page.drawRectangle({ x: tl - 10, y: y - 12, width: R - tl + 10, height: 28, color: band });
  text('Total', tl, y - 2, { f: bold, size: 12 });
  text(money(t.total, sym, t.dp), R - 8, y - 2, { f: bold, size: 12, align: 'right' });
  y -= 46;

  // Notes / payment terms
  if (state.notes.trim()) {
    const lines = wrap(state.notes.trim(), font, 9.5, CW);
    if (y - 14 - Math.min(lines.length, 3) * 12.5 < BOTTOM) newPage();
    text('NOTES', M, y, { f: bold, size: 8, color: sub });
    y -= 15;
    for (const l of lines) {
      if (y < BOTTOM) newPage();
      text(l, M, y, { size: 9.5, color: sub });
      y -= 12.5;
    }
  }

  // Footer on every page
  const pages = doc.getPages();
  pages.forEach((p, i) => {
    page = p;
    const label = [state.number && `Invoice ${state.number}`, pages.length > 1 && `Page ${i + 1} of ${pages.length}`].filter(Boolean).join('  ·  ');
    if (label) text(label, W / 2, 32, { size: 8, color: sub, align: 'center' });
  });

  doc.setTitle(S(`Invoice ${state.number || ''}`.trim()));
  if (state.from.name) doc.setAuthor(S(state.from.name));
  doc.setCreator('GRIT free invoice generator');
  return doc.save();
}

$('[data-pdf]', root).addEventListener('click', e => {
  const hasItem = state.items.some((it, i) => it.desc.trim() || totals().lines[i]);
  if (!hasItem) { flash($('[data-actions]', root), 'Add at least one line item first.'); return; }
  busy(e.currentTarget, 'Making PDF…', async () => {
    try {
      const bytes = await buildPdf();
      const name = (state.number || 'draft').trim().replace(/[^\w.-]+/g, '-').replace(/^-+|-+$/g, '') || 'draft';
      download(new Blob([bytes], { type: 'application/pdf' }), `invoice-${name}.pdf`);
    } catch (err) {
      console.error(err);
      flash($('[data-actions]', root), 'Sorry, the PDF could not be made. Try a different logo, or remove it.');
    }
  });
});

fillForm();
