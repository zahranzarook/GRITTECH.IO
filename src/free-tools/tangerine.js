// The "tangerine": a round converter whose segments are the formats of one family (image, audio, video, documents).
// Drop files on a segment to convert them to that format, or drop them in the centre and tap a segment that lights up.
// Each converter page passes in an engine (src/free-tools/engines/*.js) with this shape:
//
//   {
//     family: 'image',                       // used in messages
//     formats: [{ key, label, note }],       // the segments, clockwise from the top
//     accept: 'image/*,.heic',               // <input accept>
//     intro: '<p>…</p>',                     // side-panel HTML shown before a file is chosen
//     identify(file) -> key | null,          // the file's own format key; null = not this family
//     canConvert(fromKey, toKey) -> bool,    // which segments light up for a file
//     prepare?(progress) -> Promise,         // optional: load a heavy engine (FFmpeg) before the first conversion
//     convert(file, toKey, { progress }) -> Promise<{ blob, name, note? }>,
//   }
//
// Everything runs in the browser. Several files at once are converted one by one and downloaded as a ZIP.
import { mount, download, flash, fmtBytes, zip, esc, $, $$ } from './ui.js';

const R = 190, r = 66;

export function tangerine(engine) {
  const F = engine.formats, N = F.length, STEP = (Math.PI * 2) / N, START = -Math.PI / 2 - STEP / 2;
  const pt = (rad, a) => [rad * Math.cos(a), rad * Math.sin(a)].map(v => v.toFixed(2)).join(' ');
  const wedge = i => {
    const a0 = START + i * STEP, a1 = a0 + STEP;
    return `M ${pt(r, a0)} L ${pt(R, a0)} A ${R} ${R} 0 0 1 ${pt(R, a1)} L ${pt(r, a1)} A ${r} ${r} 0 0 0 ${pt(r, a0)} Z`;
  };
  const mid = (rad, i) => { const a = START + (i + 0.5) * STEP; return [rad * Math.cos(a), rad * Math.sin(a)]; };
  const small = N > 7;

  const root = mount(`
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      <div class="lg:col-span-7 flex justify-center">
        <div class="ft-wheel" data-wheel>
          <svg viewBox="-200 -200 400 400" role="group" aria-label="${esc(engine.family)} formats: drop files on a format, or choose files and pick one">
            <circle r="${R + 6}" class="ft-peel" />
            ${F.map((f, i) => {
              const [x, y] = mid(130, i);
              return `<g class="ft-seg" data-seg="${i}" role="button" tabindex="0" aria-label="Convert to ${esc(f.label)}">
                <path d="${wedge(i)}" />
                <text x="${x.toFixed(1)}" y="${(y - 3).toFixed(1)}" class="ft-seg__label${small ? ' ft-seg__label--sm' : ''}">${esc(f.label)}</text>
                <text x="${x.toFixed(1)}" y="${(y + 15).toFixed(1)}" class="ft-seg__note">${esc(f.note || '')}</text>
              </g>`;
            }).join('')}
            <g class="ft-core" data-core role="button" tabindex="0" aria-label="Choose files">
              <circle r="${r - 8}" />
              <text y="-6" class="ft-core__main" data-core-main>Drop a file</text>
              <text y="14" class="ft-core__sub" data-core-sub>or tap to choose</text>
            </g>
          </svg>
          <input type="file" class="sr-only" accept="${esc(engine.accept)}" multiple data-input />
        </div>
      </div>
      <div class="lg:col-span-5 space-y-4" data-side>
        <div class="space-y-2 text-softWhite/80" data-intro>${engine.intro}</div>
        <div class="mt-well p-5 space-y-2" data-file hidden></div>
        <div class="mt-well p-5 space-y-3" data-result hidden></div>
      </div>
    </div>`);

  const wheel = $('[data-wheel]', root), svg = $('svg', wheel), input = $('[data-input]', root);
  const segs = $$('[data-seg]', root), side = $('[data-side]', root), res = $('[data-result]', root);
  let files = [], from = [], pending = null, working = false;

  const ok = i => files.length > 0 && from.some(k => engine.canConvert(k, F[i].key));

  function setFiles(list) {
    const picked = [...list].map(f => [f, engine.identify(f)]);
    const good = picked.filter(([, k]) => k);
    if (!good.length) { flash(side, `${picked.length > 1 ? 'These files are' : `${picked[0][0].name} is`} not ${engine.family === 'audio' ? 'an audio' : `a${/^[aeiou]/.test(engine.family) ? 'n' : ''} ${engine.family}`} file this converter can read.`); return false; }
    if (good.length < picked.length) flash(side, `${picked.length - good.length} file${picked.length - good.length > 1 ? 's were' : ' was'} skipped: not ${engine.family} files.`);
    files = good.map(([f]) => f); from = good.map(([, k]) => k);
    const kinds = [...new Set(from)];
    $('[data-core-main]', root).textContent = files.length > 1 ? `${files.length} files` : (F.find(x => x.key === from[0])?.label || from[0].toUpperCase());
    $('[data-core-sub]', root).textContent = 'tap a format';
    segs.forEach((s, i) => { const on = ok(i); s.classList.toggle('is-off', !on); s.setAttribute('aria-disabled', String(!on)); });
    const box = $('[data-file]', root);
    box.hidden = false;
    const total = files.reduce((n, f) => n + f.size, 0);
    box.innerHTML = `<span class="mt-label block">${files.length > 1 ? 'Your files' : 'Your file'}</span>
      <p class="text-softWhite truncate">${files.length > 1 ? `${files.length} files · ${kinds.map(k => F.find(x => x.key === k)?.label || k.toUpperCase()).join(', ')}` : esc(files[0].name)}</p>
      <p class="font-mono text-[11px] text-softWhite/50">${fmtBytes(total)}</p>`;
    res.hidden = true;
    segs.forEach(s => s.classList.remove('is-active'));
    return true;
  }

  async function convert(i) {
    if (working) return;
    if (!files.length) { pending = i; input.click(); return; }
    const to = F[i];
    if (!ok(i)) { flash(side, `${files.length > 1 ? 'These files' : 'This file'} can't become ${to.label} here. Pick a format that's lit up.`); return; }
    working = true;
    segs.forEach(s => s.classList.remove('is-active'));
    segs[i].classList.add('is-active', 'is-busy');
    res.hidden = false;
    const say = msg => { res.innerHTML = `<p class="text-softWhite/75">${esc(msg)}</p>`; };
    try {
      if (engine.prepare) await engine.prepare(say);
      const out = [], skipped = [];
      for (let n = 0; n < files.length; n++) {
        if (!engine.canConvert(from[n], to.key)) { skipped.push(files[n].name); continue; }
        const pre = files.length > 1 ? `File ${n + 1} of ${files.length}: ` : '';
        say(`${pre}converting to ${to.label}…`);
        out.push(await engine.convert(files[n], to.key, { progress: m => say(pre + m) }));
      }
      // Unique names inside the ZIP.
      const seen = new Map();
      for (const o of out) {
        const c = seen.get(o.name) || 0; seen.set(o.name, c + 1);
        if (c) o.name = o.name.replace(/(\.[^.]+)?$/, ` (${c + 1})$1`);
      }
      const result = out.length === 1 ? out[0]
        : { blob: await zip(out.map(o => ({ name: o.name, data: o.blob }))), name: `converted-${to.key}.zip`, note: `${out.length} files in a ZIP` };
      res.innerHTML = `
        <span class="mt-label text-industrialLime block">Ready</span>
        <p class="text-softWhite">${files.length === 1 ? `<span class="text-softWhite/60">${esc(files[0].name)}</span> → ` : ''}<b>${esc(result.name)}</b></p>
        <p class="font-mono text-[11px] text-softWhite/50">${fmtBytes(result.blob.size)}${result.note ? ` · ${esc(result.note)}` : ''}</p>
        ${skipped.length ? `<p class="text-sm text-softWhite/60">Skipped (already ${esc(to.label)} or not convertible): ${esc(skipped.join(', '))}</p>` : ''}
        <div class="flex flex-wrap gap-3 pt-1"><button type="button" class="mt-btn mt-btn--primary" data-dl>Download ${out.length > 1 ? 'ZIP' : esc(to.label)}</button><button type="button" class="mt-btn" data-again>Convert other files</button></div>`;
      $('[data-dl]', res).addEventListener('click', () => download(result.blob, result.name));
      $('[data-again]', res).addEventListener('click', () => { pending = null; input.click(); });
    } catch (err) {
      console.warn(err);
      res.innerHTML = `<p class="text-red-300 text-sm">${esc(err?.message || 'This file could not be converted.')}</p>`;
    } finally { segs[i].classList.remove('is-busy'); working = false; }
  }

  input.addEventListener('change', () => {
    const list = [...input.files]; input.value = '';
    if (list.length && setFiles(list) && pending !== null) { const p = pending; pending = null; convert(p); }
  });
  const core = $('[data-core]', root);
  const choose = () => { pending = null; input.click(); };
  core.addEventListener('click', choose);
  core.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
  segs.forEach((s, i) => {
    s.addEventListener('click', () => convert(i));
    s.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); convert(i); } });
  });

  // Which segment is under the pointer while dragging (null = centre or outside).
  function segAt(e) {
    const b = svg.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * 400 - 200, y = ((e.clientY - b.top) / b.height) * 400 - 200;
    const d = Math.hypot(x, y);
    if (d < r || d > R) return null;
    const a = ((Math.atan2(y, x) - START) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(a / STEP);
  }
  let hover = null;
  const setHover = i => { if (hover === i) return; hover = i; segs.forEach((s, j) => s.classList.toggle('is-hover', j === i)); };
  wheel.addEventListener('dragover', e => { e.preventDefault(); wheel.classList.add('is-drag'); setHover(segAt(e)); });
  wheel.addEventListener('dragleave', e => { if (!wheel.contains(e.relatedTarget)) { wheel.classList.remove('is-drag'); setHover(null); } });
  wheel.addEventListener('drop', e => {
    e.preventDefault(); wheel.classList.remove('is-drag');
    const i = segAt(e); setHover(null);
    if (e.dataTransfer.files.length && setFiles(e.dataTransfer.files) && i !== null) convert(i);
  });
  // A file dropped elsewhere on the page shouldn't open in the tab.
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('drop', e => e.preventDefault());
}
