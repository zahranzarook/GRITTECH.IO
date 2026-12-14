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
  const segs = $$('[data-seg]', root), side = $('[data-side]', root), box = $('[data-file]', root), res = $('[data-result]', root);
  const core = $('[data-core]', root);
  let files = [], from = [], pending = null, working = false;
  // Finished conversions of the current file(s), newest first. Converting to the same format again replaces its entry.
  let results = [];

  const label = k => F.find(x => x.key === k)?.label || k.toUpperCase();
  const ok = i => files.length > 0 && from.some(k => engine.canConvert(k, F[i].key));

  function paintWheel() {
    segs.forEach((s, i) => {
      const on = !files.length || ok(i);
      s.classList.toggle('is-off', !on);
      s.setAttribute('aria-disabled', String(!on));
      s.classList.toggle('is-done', results.some(r => r.key === F[i].key));
    });
    $('[data-core-main]', root).textContent = !files.length ? 'Drop a file' : files.length > 1 ? `${files.length} files` : label(from[0]);
    $('[data-core-sub]', root).textContent = !files.length ? 'or tap to choose' : 'drag to a format';
    core.classList.toggle('is-loaded', files.length > 0);
    core.setAttribute('aria-label', files.length ? 'Your file: drag it onto a format, or press to choose other files' : 'Choose files');
  }

  function paintFile() {
    box.hidden = !files.length;
    if (!files.length) { box.innerHTML = ''; return; }
    const total = files.reduce((n, f) => n + f.size, 0);
    const kinds = [...new Set(from)];
    box.innerHTML = `
      <div class="flex items-center justify-between gap-3"><span class="mt-label block">${files.length > 1 ? 'Your files' : 'Your file'}</span>
        <span class="flex gap-2"><button type="button" class="mt-btn mt-btn--sm" data-change>Change</button><button type="button" class="mt-btn mt-btn--sm" data-remove aria-label="Remove ${files.length > 1 ? 'files' : 'file'}">Remove</button></span></div>
      <div class="ft-chip" data-chip title="Drag onto a format to convert">
        <span class="ft-chip__grip" aria-hidden="true">⠿</span>
        <span class="min-w-0 flex-1"><span class="block text-softWhite truncate">${files.length > 1 ? `${files.length} files · ${kinds.map(label).join(', ')}` : esc(files[0].name)}</span>
        <span class="block font-mono text-[11px] text-softWhite/50">${fmtBytes(total)} · drag me to any lit format, or tap one</span></span>
      </div>`;
    $('[data-change]', box).addEventListener('click', choose);
    $('[data-remove]', box).addEventListener('click', reset);
    $('[data-chip]', box).addEventListener('pointerdown', e => startDrag(e, $('[data-chip]', box)));
  }

  function paintResults(busyMsg = '') {
    res.hidden = !results.length && !busyMsg;
    const rows = results.map((r, n) => `
      <li class="mt-row !py-2.5 gap-3${n === 0 ? ' ft-fresh' : ''}">
        <span class="mt-key !w-11 shrink-0 font-mono text-[10px] font-bold text-industrialLime">${esc(r.label)}</span>
        <span class="min-w-0 flex-1"><span class="block text-sm text-softWhite truncate">${esc(r.name)}</span>
        <span class="block font-mono text-[11px] text-softWhite/50">${fmtBytes(r.blob.size)}${r.note ? ` · ${esc(r.note)}` : ''}</span></span>
        <button type="button" class="mt-btn ${n === 0 ? 'mt-btn--primary ' : ''}mt-btn--sm shrink-0" data-get="${n}">Download</button>
      </li>`).join('');
    res.innerHTML = `
      ${busyMsg ? `<p class="text-softWhite/75" data-busy>${esc(busyMsg)}</p>` : ''}
      ${results.length ? `<div class="flex items-center justify-between gap-3"><span class="mt-label text-industrialLime block">Your conversions</span>
        ${results.length > 1 ? '<button type="button" class="mt-btn mt-btn--sm" data-all>Download all</button>' : ''}</div>
      <ul class="space-y-2">${rows}</ul>
      <p class="text-xs text-softWhite/50">Drag your file to another format to convert it again. Earlier results stay here.</p>` : ''}`;
    $$('[data-get]', res).forEach(b => b.addEventListener('click', () => { const r = results[+b.dataset.get]; download(r.blob, r.name); }));
    $('[data-all]', res)?.addEventListener('click', async () => {
      download(await zip(results.map(r => ({ name: r.name, data: r.blob }))), 'conversions.zip');
    });
  }

  function setFiles(list) {
    const picked = [...list].map(f => [f, engine.identify(f)]);
    const good = picked.filter(([, k]) => k);
    if (!good.length) { flash(side, `${picked.length > 1 ? 'These files are' : `${picked[0][0].name} is`} not ${engine.family === 'audio' ? 'an audio' : `a${/^[aeiou]/.test(engine.family) ? 'n' : ''} ${engine.family}`} file this converter can read.`); return false; }
    if (good.length < picked.length) flash(side, `${picked.length - good.length} file${picked.length - good.length > 1 ? 's were' : ' was'} skipped: not ${engine.family} files.`);
    files = good.map(([f]) => f); from = good.map(([, k]) => k);
    results = []; // a new file replaces the old one and its results
    segs.forEach(s => s.classList.remove('is-active'));
    paintWheel(); paintFile(); paintResults();
    return true;
  }

  function reset() {
    files = []; from = []; results = []; pending = null;
    segs.forEach(s => s.classList.remove('is-active'));
    paintWheel(); paintFile(); paintResults();
  }

  async function convert(i) {
    if (working) return;
    if (!files.length) { pending = i; input.click(); return; }
    const to = F[i];
    if (!ok(i)) { flash(side, `${files.length > 1 ? 'These files' : 'This file'} can't become ${to.label} here. Pick a format that's lit up.`); return; }
    working = true;
    segs.forEach(s => s.classList.remove('is-active'));
    segs[i].classList.add('is-active', 'is-busy');
    const say = msg => { paintResults(msg); };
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
      if (skipped.length) result.note = `${result.note ? `${result.note} · ` : ''}skipped ${skipped.length} already ${to.label}`;
      results = [{ ...result, key: to.key, label: to.label }, ...results.filter(r => r.key !== to.key)];
      paintResults(); paintWheel();
    } catch (err) {
      console.warn(err);
      paintResults();
      flash(res.hidden ? side : res, err?.message || 'This file could not be converted.');
      res.hidden = false;
    } finally { segs[i].classList.remove('is-busy'); working = false; }
  }

  // ---- Picking your file back up: drag the "Your file" card or the centre onto a format (mouse, pen or touch) ----
  let ghost = null, dragged = false;
  function startDrag(e, el) {
    dragged = false;
    if (!files.length || working || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const x0 = e.clientX, y0 = e.clientY;
    const move = ev => {
      if (!dragged && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
      if (!dragged) {
        dragged = true;
        ghost = document.createElement('div');
        ghost.className = 'ft-ghost';
        ghost.textContent = files.length > 1 ? `${files.length} files` : files[0].name;
        document.body.append(ghost);
        el.classList.add('is-lifted'); wheel.classList.add('is-drag');
      }
      ev.preventDefault();
      ghost.style.transform = `translate(${ev.clientX + 14}px, ${ev.clientY + 14}px)`;
      setHover(segAt(ev));
    };
    const end = ev => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      if (!dragged) return;
      ghost?.remove(); ghost = null;
      el.classList.remove('is-lifted'); wheel.classList.remove('is-drag');
      const i = ev.type === 'pointerup' ? segAt(ev) : null;
      setHover(null);
      if (i !== null) convert(i);
    };
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  input.addEventListener('change', () => {
    const list = [...input.files]; input.value = '';
    if (list.length && setFiles(list) && pending !== null) { const p = pending; pending = null; convert(p); }
  });
  function choose() { pending = null; input.click(); }
  core.addEventListener('pointerdown', e => startDrag(e, core));
  // A press without dragging on the centre chooses files (new files replace the current ones).
  core.addEventListener('click', () => { if (dragged) { dragged = false; return; } choose(); });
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
    if (d < r || d > R + 6) return null;
    const a = ((Math.atan2(y, x) - START) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    return Math.floor(a / STEP);
  }
  let hover = null;
  const setHover = i => { if (hover === i) return; hover = i; segs.forEach((s, j) => s.classList.toggle('is-hover', j === i)); };

  // Files dragged in from the computer: a new file replaces the current one.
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
