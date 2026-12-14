// QR code generator: URL, Wi-Fi, text, email and phone. Static codes made in the browser with qrcode-generator;
// PNG is drawn on a canvas at the chosen size and SVG is built from the module matrix, both with a 4-module quiet zone.
import qrcode from 'qrcode-generator';
import { mount, download, canvasBlob, flash, busy, esc, $, $$ } from '../ui.js';

qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; // so accents, Arabic, emoji etc. encode correctly

const QUIET = 4; // modules of empty border required by the QR spec
const TYPES = [['url', 'URL'], ['wifi', 'Wi-Fi'], ['text', 'Text'], ['email', 'Email'], ['phone', 'Phone']];
const disabledCls = 'disabled:opacity-40 disabled:cursor-not-allowed';

const root = mount(`
  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
    <div class="lg:col-span-7 space-y-5">
      <div class="mt-seg w-full" role="tablist" aria-label="QR code type">
        ${TYPES.map(([k, n], i) => `<button type="button" role="tab" id="qr-tab-${k}" aria-controls="qr-panel-${k}" aria-selected="${i === 0}" data-type="${k}">${n}</button>`).join('')}
      </div>

      <div id="qr-panel-url" role="tabpanel" aria-labelledby="qr-tab-url" data-panel="url" class="space-y-3">
        <label class="ft-field"><span>Website address</span><input class="mt-input" type="url" inputmode="url" autocomplete="url" data-k="url" placeholder="https://example.com" /></label>
        <p class="text-xs text-softWhite/60">If you leave out https://, it is added for you so phones open the link.</p>
      </div>

      <div id="qr-panel-wifi" role="tabpanel" aria-labelledby="qr-tab-wifi" data-panel="wifi" class="space-y-3" hidden>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="ft-field"><span>Network name (SSID)</span><input class="mt-input" type="text" autocomplete="off" spellcheck="false" data-k="ssid" placeholder="MyWiFi" /></label>
          <label class="ft-field"><span>Password</span><input class="mt-input" type="text" autocomplete="off" spellcheck="false" data-k="pass" placeholder="Wi-Fi password" /></label>
          <label class="ft-field"><span>Security</span>
            <select class="mt-input" data-k="sec">
              <option value="WPA">WPA / WPA2 / WPA3</option>
              <option value="WEP">WEP</option>
              <option value="nopass">None (open network)</option>
            </select>
          </label>
          <label class="flex items-center gap-2 text-sm text-softWhite/80 sm:pt-6"><input type="checkbox" data-k="hidden" class="accent-industrialLime w-4 h-4" /> Hidden network</label>
        </div>
        <p class="text-xs text-softWhite/60">Phones join the network when they scan the code. The password stays in your browser.</p>
      </div>

      <div id="qr-panel-text" role="tabpanel" aria-labelledby="qr-tab-text" data-panel="text" class="space-y-3" hidden>
        <label class="ft-field"><span>Text</span><textarea class="mt-input" rows="4" data-k="text" placeholder="Any text you want to share"></textarea></label>
      </div>

      <div id="qr-panel-email" role="tabpanel" aria-labelledby="qr-tab-email" data-panel="email" class="space-y-3" hidden>
        <label class="ft-field"><span>Email address</span><input class="mt-input" type="email" autocomplete="off" data-k="to" placeholder="hello@example.com" /></label>
        <label class="ft-field"><span>Subject (optional)</span><input class="mt-input" type="text" data-k="subject" /></label>
        <label class="ft-field"><span>Message (optional)</span><textarea class="mt-input" rows="3" data-k="body"></textarea></label>
      </div>

      <div id="qr-panel-phone" role="tabpanel" aria-labelledby="qr-tab-phone" data-panel="phone" class="space-y-3" hidden>
        <label class="ft-field"><span>Phone number</span><input class="mt-input" type="tel" autocomplete="off" data-k="phone" placeholder="+971 50 123 4567" /></label>
        <p class="text-xs text-softWhite/60">Include the country code (for example +971) so it works from abroad.</p>
      </div>

      <div class="mt-well p-4 space-y-4">
        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <label class="ft-field"><span>Foreground</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" data-k="fg" value="#000000" /></label>
          <label class="ft-field"><span>Background</span><input class="mt-input !p-1 h-11 cursor-pointer" type="color" data-k="bg" value="#ffffff" /></label>
          <label class="ft-field col-span-2 sm:col-span-1"><span>Error correction</span>
            <select class="mt-input" data-k="ecc">
              <option value="L">Low (7%)</option>
              <option value="M" selected>Medium (15%)</option>
              <option value="Q">Quartile (25%)</option>
              <option value="H">High (30%)</option>
            </select>
          </label>
        </div>
        <label class="ft-field"><span>PNG size: <b class="ft-out text-softWhite" data-size-out>1024 px</b></span>
          <input class="ft-range" type="range" min="128" max="2048" step="32" value="1024" data-k="size" />
        </label>
        <p class="text-xs text-softWhite/60">Higher error correction keeps the code readable if it gets scuffed or partly covered, but makes it denser.</p>
        <p class="text-sm text-amber-300" data-warn hidden></p>
      </div>
    </div>

    <div class="lg:col-span-5 space-y-4">
      <div class="mt-well p-4 flex items-center justify-center aspect-square" data-preview aria-live="polite"></div>
      <p class="font-mono text-[11px] text-softWhite/60 text-center ft-out" data-meta></p>
      <div class="flex flex-wrap gap-2 justify-center" data-actions>
        <button type="button" class="mt-btn mt-btn--primary ${disabledCls}" data-png>Download PNG</button>
        <button type="button" class="mt-btn ${disabledCls}" data-svg>Download SVG</button>
      </div>
    </div>
  </div>`);

let type = 'url';
let current = null; // { qr, n } for the latest valid code

const val = k => {
  const el = $(`[data-k="${k}"]`, root);
  return el.type === 'checkbox' ? el.checked : el.value;
};

// WIFI: payload escaping (ZXing / Wi-Fi Alliance format): backslash, ; , : and " are escaped with a backslash.
const wifiEsc = s => s.replace(/([\\;,:"])/g, '\\$1');

function payload() {
  switch (type) {
    case 'url': {
      const u = val('url').trim();
      if (!u) return '';
      return /^[a-z][a-z0-9+.-]*:/i.test(u) ? u : `https://${u}`;
    }
    case 'wifi': {
      const ssid = val('ssid');
      if (!ssid) return '';
      const sec = val('sec');
      let s = `WIFI:T:${sec};S:${wifiEsc(ssid)};`;
      if (sec !== 'nopass') s += `P:${wifiEsc(val('pass'))};`;
      if (val('hidden')) s += 'H:true;';
      return `${s};`;
    }
    case 'text': return val('text');
    case 'email': {
      const to = val('to').trim();
      if (!to) return '';
      const q = [];
      if (val('subject')) q.push(`subject=${encodeURIComponent(val('subject'))}`);
      if (val('body')) q.push(`body=${encodeURIComponent(val('body'))}`);
      return `mailto:${to.replace(/[\s?&]/g, '')}${q.length ? `?${q.join('&')}` : ''}`;
    }
    case 'phone': {
      const p = val('phone').trim().replace(/[^\d+*#]/g, '');
      return p ? `tel:${p}` : '';
    }
  }
  return '';
}

// ---- colour contrast (WCAG relative luminance) ----------------------------------------------------
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => {
  const [r, g, b] = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// ---- rendering --------------------------------------------------------------------------------------
function svgString(qr, fg, bg, size) {
  const n = qr.getModuleCount(), total = n + QUIET * 2;
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c)) continue;
      let run = 1;
      while (c + run < n && qr.isDark(r, c + run)) run++;
      d += `M${c + QUIET} ${r + QUIET}h${run}v1h-${run}z`;
      c += run - 1;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${size}" height="${size}" shape-rendering="crispEdges">`
    + `<rect width="${total}" height="${total}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
}

function drawCanvas(qr, fg, bg, size) {
  const n = qr.getModuleCount(), total = n + QUIET * 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = fg;
  // Module edges are rounded to whole pixels so the PNG stays sharp at any size.
  const edge = i => Math.round((i * size) / total);
  for (let r = 0; r < n; r++) {
    const y0 = edge(r + QUIET), y1 = edge(r + QUIET + 1);
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c)) continue;
      let run = 1;
      while (c + run < n && qr.isDark(r, c + run)) run++;
      const x0 = edge(c + QUIET), x1 = edge(c + QUIET + run);
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      c += run - 1;
    }
  }
  return canvas;
}

function render() {
  const fg = val('fg'), bg = val('bg'), size = +val('size');
  $('[data-size-out]', root).textContent = `${size} × ${size} px`;
  const preview = $('[data-preview]', root), meta = $('[data-meta]', root), warn = $('[data-warn]', root);

  const ratio = contrast(fg, bg);
  const msgs = [];
  if (ratio < 4) msgs.push(`Low contrast (${ratio.toFixed(1)}:1). Many phones will struggle to scan this; use a darker foreground or a lighter background.`);
  if (lum(fg) > lum(bg)) msgs.push('The foreground is lighter than the background. Some scanner apps cannot read light-on-dark codes.');
  warn.hidden = !msgs.length;
  warn.textContent = msgs.join(' ');

  const data = payload();
  current = null;
  $$('[data-actions] button', root).forEach(b => { b.disabled = true; });
  if (!data) {
    preview.innerHTML = '<p class="text-sm text-softWhite/60 text-center px-6">Fill in the details to make your QR code.</p>';
    meta.textContent = '';
    return;
  }
  let qr;
  try {
    qr = qrcode(0, val('ecc'));
    qr.addData(data, 'Byte');
    qr.make();
  } catch {
    preview.innerHTML = '<p class="text-sm text-red-300 text-center px-6">That is too much for one QR code. Shorten the text or choose a lower error correction level.</p>';
    meta.textContent = '';
    return;
  }
  current = { qr };
  preview.innerHTML = svgString(qr, fg, bg, '100%').replace('<svg ', `<svg role="img" aria-label="${esc(`QR code for ${data}`)}" class="w-full h-full max-w-[340px] rounded-md" `);
  const n = qr.getModuleCount();
  meta.textContent = `Version ${(n - 17) / 4} · ${n}×${n} modules · ${new TextEncoder().encode(data).length} bytes`;
  $$('[data-actions] button', root).forEach(b => { b.disabled = false; });
}

// ---- events -----------------------------------------------------------------------------------------
$('[role="tablist"]', root).addEventListener('click', e => {
  const b = e.target.closest('[data-type]');
  if (!b) return;
  type = b.dataset.type;
  $$('[data-type]', root).forEach(x => x.setAttribute('aria-selected', String(x === b)));
  $$('[data-panel]', root).forEach(p => { p.hidden = p.dataset.panel !== type; });
  render();
});
// Arrow keys move between the type tabs.
$('[role="tablist"]', root).addEventListener('keydown', e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  const tabs = $$('[data-type]', root), i = tabs.findIndex(t => t.dataset.type === type);
  const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
  next.focus(); next.click();
});
root.addEventListener('input', render);
root.addEventListener('change', render);

$('[data-k="sec"]', root).addEventListener('change', () => { $('[data-k="pass"]', root).disabled = val('sec') === 'nopass'; });

$('[data-png]', root).addEventListener('click', e => busy(e.currentTarget, 'Saving…', async () => {
  if (!current) return;
  try {
    const blob = await canvasBlob(drawCanvas(current.qr, val('fg'), val('bg'), +val('size')), 'image/png');
    download(blob, `qr-code-${type}.png`);
  } catch (err) { flash($('[data-actions]', root).parentElement, err.message); }
}));
$('[data-svg]', root).addEventListener('click', () => {
  if (!current) return;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n${svgString(current.qr, val('fg'), val('bg'), +val('size'))}\n`;
  download(new Blob([svg], { type: 'image/svg+xml' }), `qr-code-${type}.svg`);
});

render();
