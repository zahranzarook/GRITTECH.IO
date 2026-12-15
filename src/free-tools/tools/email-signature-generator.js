// Email signature generator: a form, three table-based layouts with inline styles (what email clients understand),
// a live preview, and copy as rich HTML (ClipboardItem text/html) or as HTML source. The form is remembered on this
// device only.
import { mount, store, copyText, flash, esc, $, $$ } from '../ui.js';

const KEY = 'email-signature';
const IMG_MAX = 150 * 1024;
const LAYOUTS = [['classic', 'Classic'], ['stacked', 'Stacked'], ['compact', 'Compact']];
const FONTS = [['Arial, Helvetica, sans-serif', 'Arial'], ['Helvetica, Arial, sans-serif', 'Helvetica'], ['Verdana, Geneva, sans-serif', 'Verdana'],
  ['Tahoma, Geneva, sans-serif', 'Tahoma'], ["'Trebuchet MS', Helvetica, sans-serif", 'Trebuchet MS'], ['Georgia, serif', 'Georgia'], ["'Times New Roman', Times, serif", 'Times New Roman']];
const SOCIAL = [['linkedin', 'LinkedIn', 'linkedin.com/in/yourname'], ['x', 'X', 'x.com/yourname'], ['instagram', 'Instagram', 'instagram.com/yourname'],
  ['facebook', 'Facebook', 'facebook.com/yourpage'], ['youtube', 'YouTube', 'youtube.com/@yourchannel'], ['tiktok', 'TikTok', 'tiktok.com/@yourname']];

const defaults = () => ({ name: '', title: '', company: '', phone: '', mobile: '', email: '', website: '', address: '', image: '', imageShape: 'round',
  linkedin: '', x: '', instagram: '', facebook: '', youtube: '', tiktok: '', layout: 'classic', accent: '#3E7B27', font: FONTS[0][0], disclaimer: '' });
let state = { ...defaults(), ...store.get(KEY, {}) };

// ---- helpers --------------------------------------------------------------------------------------------
const withHttp = u => { u = u.trim(); if (!u) return ''; return /^https?:\/\//i.test(u) ? u : `https://${u.replace(/^\/+/, '')}`; };
const safeUrl = u => { try { const x = new URL(withHttp(u)); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; } };
const prettyUrl = u => u.trim().replace(/^https?:\/\//i, '').replace(/\/$/, '');
const safeImg = u => { u = (u || '').trim(); if (/^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/=]+$/i.test(u)) return u; return safeUrl(u); };
const telHref = p => `tel:${p.replace(/[^\d+]/g, '')}`;
const attr = s => esc(s); // esc also escapes double quotes

// ---- signature HTML -------------------------------------------------------------------------------------
function build(s) {
  const font = s.font, accent = /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : '#3E7B27';
  const text = '#333333', muted = '#777777';
  const base = `font-family:${font};font-size:13px;line-height:1.45;color:${text};`;
  const a = (href, label, color = text) => `<a href="${attr(href)}" style="color:${color};text-decoration:none;">${esc(label)}</a>`;

  const contacts = [];
  if (s.phone.trim()) contacts.push(['Phone', a(telHref(s.phone), s.phone.trim())]);
  if (s.mobile.trim()) contacts.push(['Mobile', a(telHref(s.mobile), s.mobile.trim())]);
  if (s.email.trim()) contacts.push(['Email', a(`mailto:${s.email.trim()}`, s.email.trim())]);
  const web = safeUrl(s.website);
  if (web) contacts.push(['Web', a(web, prettyUrl(s.website))]);
  if (s.address.trim()) contacts.push(['Address', esc(s.address.trim()).replace(/\n/g, ', ')]);

  const socials = SOCIAL.map(([k, label]) => [label, safeUrl(s[k] || '')]).filter(([, u]) => u)
    .map(([label, u]) => a(u, label, accent)).join(`<span style="color:#cccccc;">&nbsp;&nbsp;|&nbsp;&nbsp;</span>`);

  const img = safeImg(s.image);
  const radius = s.imageShape === 'round' ? '50%' : s.imageShape === 'rounded' ? '8px' : '0';
  const imgTag = size => (img ? `<img src="${attr(img)}" alt="${attr(s.name || s.company || 'Logo')}" width="${size}" style="display:block;width:${size}px;max-width:${size}px;height:auto;border:0;border-radius:${radius};" />` : '');

  const nameLine = s.name.trim() ? `<div style="font-size:16px;font-weight:bold;color:${text};">${esc(s.name.trim())}</div>` : '';
  const role = [s.title.trim(), s.company.trim()].filter(Boolean);
  const roleLine = role.length ? `<div style="color:${muted};">${role.map((r, i) => (i === 1 ? `<span style="color:${accent};font-weight:bold;">${esc(r)}</span>` : esc(r))).join(' · ')}</div>` : '';
  const contactLines = contacts.map(([k, v]) => `<div><span style="color:${accent};font-weight:bold;">${k.slice(0, 1)}</span>&nbsp;&nbsp;${v}</div>`).join('');
  const socialLine = socials ? `<div style="padding-top:6px;">${socials}</div>` : '';
  const disclaimer = s.disclaimer.trim() ? `<tr><td colspan="2" style="padding-top:10px;font-size:10px;line-height:1.4;color:#999999;">${esc(s.disclaimer.trim()).replace(/\n/g, '<br />')}</td></tr>` : '';

  let body;
  if (s.layout === 'stacked') {
    body = `${img ? `<tr><td style="padding-bottom:10px;">${imgTag(80)}</td></tr>` : ''}
<tr><td style="${base}">${nameLine}${roleLine}<div style="width:40px;height:3px;background:${accent};margin:8px 0;font-size:0;line-height:0;">&nbsp;</div>${contactLines}${socialLine}</td></tr>`;
    if (disclaimer) body += disclaimer.replace(' colspan="2"', '');
  } else if (s.layout === 'compact') {
    const inline = contacts.filter(([k]) => k !== 'Address').map(([, v]) => v).join(`<span style="color:#cccccc;">&nbsp;|&nbsp;</span>`);
    body = `<tr>${img ? `<td style="padding-right:10px;vertical-align:middle;">${imgTag(44)}</td>` : ''}<td style="${base}vertical-align:middle;">
<div><b style="color:${text};">${esc(s.name.trim())}</b>${role.length ? `<span style="color:${muted};">&nbsp;·&nbsp;${esc(role.join(', '))}</span>` : ''}</div>
${inline ? `<div>${inline}</div>` : ''}${socialLine}</td></tr>`;
    if (disclaimer) body += disclaimer.replace(' colspan="2"', img ? ' colspan="2"' : '');
  } else {
    body = `<tr>${img ? `<td style="padding-right:14px;vertical-align:top;">${imgTag(90)}</td>` : ''}<td style="${base}vertical-align:top;border-left:3px solid ${accent};padding-left:14px;">
${nameLine}${roleLine}<div style="height:6px;line-height:6px;font-size:0;">&nbsp;</div>${contactLines}${socialLine}</td></tr>`;
    if (disclaimer) body += img ? disclaimer : disclaimer.replace(' colspan="2"', '');
  }
  return `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;${base}">\n${body}\n</table>`;
}

const plain = s => [s.name, [s.title, s.company].filter(Boolean).join(', '), s.phone && `Phone: ${s.phone}`, s.mobile && `Mobile: ${s.mobile}`,
  s.email && `Email: ${s.email}`, s.website && prettyUrl(s.website), s.address.replace(/\n/g, ', '), s.disclaimer]
  .map(x => (x || '').trim()).filter(Boolean).join('\n');

// ---- markup ---------------------------------------------------------------------------------------------
const field = (label, k, attrs = '') => `<label class="ft-field"><span>${label}</span><input class="mt-input" data-k="${k}" ${attrs} /></label>`;

const root = mount(`
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <div class="lg:col-span-6 space-y-5">
      <fieldset class="mt-well p-4 space-y-3">
        <legend class="mt-label px-1">You</legend>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${field('Full name', 'name', 'type="text" autocomplete="name" placeholder="Sara Ahmed"')}
          ${field('Job title', 'title', 'type="text" autocomplete="organization-title" placeholder="Sales Manager"')}
          ${field('Company', 'company', 'type="text" autocomplete="organization" placeholder="Acme Trading LLC"')}
          ${field('Website', 'website', 'type="url" inputmode="url" placeholder="acme.com"')}
          ${field('Email', 'email', 'type="email" autocomplete="email" placeholder="sara@acme.com"')}
          ${field('Phone', 'phone', 'type="tel" autocomplete="tel" placeholder="+971 4 123 4567"')}
          ${field('Mobile (optional)', 'mobile', 'type="tel" placeholder="+971 50 123 4567"')}
        </div>
        <label class="ft-field"><span>Address (optional)</span><textarea class="mt-input" rows="2" data-k="address" autocomplete="street-address"></textarea></label>
      </fieldset>

      <fieldset class="mt-well p-4 space-y-3">
        <legend class="mt-label px-1">Photo or logo</legend>
        ${field('Image link (recommended)', 'image', 'type="url" inputmode="url" placeholder="https://yoursite.com/logo.png"')}
        <div class="flex flex-wrap items-center gap-2">
          <label class="mt-btn mt-btn--sm cursor-pointer">Or upload an image<input type="file" accept="image/png,image/jpeg,image/gif,image/webp" class="sr-only" data-img-in /></label>
          <button type="button" class="mt-btn mt-btn--sm" data-img-del>Remove image</button>
          <select class="mt-input !py-2 !text-sm w-auto" data-k="imageShape" aria-label="Image shape"><option value="round">Round</option><option value="rounded">Rounded corners</option><option value="square">Square</option></select>
        </div>
        <p class="text-xs text-softWhite/60">Gmail and some versions of Outlook do not show uploaded (embedded) images in signatures. For the best results, link to an image already online, for example the logo on your website.</p>
      </fieldset>

      <fieldset class="mt-well p-4 space-y-3">
        <legend class="mt-label px-1">Social links (optional)</legend>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${SOCIAL.map(([k, n, ph]) => field(n, k, `type="url" inputmode="url" placeholder="${ph}"`)).join('')}
        </div>
      </fieldset>

      <label class="ft-field"><span>Disclaimer or note (optional)</span><textarea class="mt-input" rows="2" data-k="disclaimer" placeholder="This email and any attachments are confidential…"></textarea></label>
    </div>

    <div class="lg:col-span-6 space-y-4">
      <div class="mt-seg w-full" role="tablist" aria-label="Layout">
        ${LAYOUTS.map(([k, n]) => `<button type="button" role="tab" data-layout="${k}">${n}</button>`).join('')}
      </div>
      <div class="grid grid-cols-2 gap-3">
        <label class="ft-field"><span>Accent colour</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" data-k="accent" /></label>
        <label class="ft-field"><span>Font</span><select class="mt-input" data-k="font">${FONTS.map(([v, n]) => `<option value="${attr(v)}">${n}</option>`).join('')}</select></label>
      </div>
      <div class="rounded-xl p-5 overflow-x-auto" style="background:#ffffff;color:#333333" data-preview aria-label="Signature preview"></div>
      <div class="flex flex-wrap gap-2" data-actions>
        <button type="button" class="mt-btn mt-btn--primary" data-copy-rich>Copy signature</button>
        <button type="button" class="mt-btn" data-copy-html>Copy HTML</button>
        <button type="button" class="mt-btn" data-clear>Clear</button>
      </div>
      <p class="text-xs text-softWhite/60">Copy signature, then paste it into your email app's signature settings. Saved on this device only.</p>
      <details class="mt-well p-4">
        <summary class="mt-label cursor-pointer">HTML source</summary>
        <textarea class="mt-input ft-code mt-3 min-h-[180px]" rows="8" readonly spellcheck="false" data-src></textarea>
      </details>
    </div>
  </div>`);

const preview = $('[data-preview]', root);
let html = '';

function fill() {
  $$('[data-k]', root).forEach(el => { el.value = state[el.dataset.k] ?? ''; });
  if (state.image.startsWith('data:')) $('[data-k="image"]', root).value = '';
  render();
}

function render() {
  $$('[data-layout]', root).forEach(b => b.setAttribute('aria-selected', String(b.dataset.layout === state.layout)));
  const empty = !['name', 'company', 'email', 'phone'].some(k => state[k].trim());
  html = build(state);
  preview.innerHTML = empty ? '<p style="font:13px Arial,sans-serif;color:#777777">Type your name and details to see your signature here.</p>' : html;
  $('[data-src]', root).value = html;
}

function save() {
  const toSave = { ...state };
  if (toSave.image.length > IMG_MAX) toSave.image = '';
  store.set(KEY, toSave);
}

root.addEventListener('input', e => {
  const el = e.target.closest('[data-k]'); if (!el) return;
  state[el.dataset.k] = el.value;
  save(); render();
});
$('[role="tablist"]', root).addEventListener('click', e => {
  const b = e.target.closest('[data-layout]'); if (!b) return;
  state.layout = b.dataset.layout; save(); render();
});

$('[data-img-in]', root).addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  const box = $('[data-img-in]', root).closest('fieldset');
  if (f.size > 400 * 1024) { flash(box, 'Please use an image under 400 KB. A small logo or photo (about 200 × 200 px) works best.'); return; }
  // Scale down to 180 px wide so the signature stays light.
  const url = URL.createObjectURL(f);
  const img = new Image();
  img.onload = () => {
    const w = Math.min(180, img.naturalWidth), h = Math.round((img.naturalHeight / img.naturalWidth) * w);
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    c.getContext('2d').drawImage(img, 0, 0, w, h);
    state.image = c.toDataURL(f.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.9);
    URL.revokeObjectURL(url);
    $('[data-k="image"]', root).value = '';
    save(); render();
    flash(box, 'Image added. Remember: Gmail does not show uploaded images in signatures; use an image link for Gmail.', 'info');
  };
  img.onerror = () => { URL.revokeObjectURL(url); flash(box, 'That image could not be opened.'); };
  img.src = url;
});
$('[data-img-del]', root).addEventListener('click', () => { state.image = ''; $('[data-k="image"]', root).value = ''; save(); render(); });

$('[data-copy-rich]', root).addEventListener('click', async e => {
  const btn = e.currentTarget, old = btn.textContent;
  const done = () => { btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = old; }, 1400); };
  try {
    if (!window.ClipboardItem || !navigator.clipboard?.write) throw new Error('no ClipboardItem');
    await navigator.clipboard.write([new ClipboardItem({
      'text/html': new Blob([html], { type: 'text/html' }),
      'text/plain': new Blob([plain(state)], { type: 'text/plain' }),
    })]);
    done();
  } catch {
    // Fallback: select the rendered preview and copy it as the browser would.
    const range = document.createRange();
    range.selectNodeContents(preview);
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    sel.removeAllRanges();
    if (ok) done(); else flash($('[data-actions]', root), 'Copying is blocked in this browser. Select the preview and copy it by hand.');
  }
});
$('[data-copy-html]', root).addEventListener('click', e => copyText(html, e.currentTarget));
$('[data-clear]', root).addEventListener('click', () => {
  const { layout, accent, font } = state;
  state = { ...defaults(), layout, accent, font };
  store.del(KEY); fill();
});

fill();
