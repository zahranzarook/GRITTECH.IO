// Shared FFmpeg (WebAssembly) loader for the audio and video engines.
// FFmpeg runs in a web worker inside the visitor's browser: files are never uploaded.
// @ffmpeg/ffmpeg (MIT) drives @ffmpeg/core (single-thread build, GPL-2.0-or-later). Both core files are served
// from our own infrastructure: the small JS file from the site (dist/assets), and the 32 MB wasm from our Cloudflare R2
// media bucket when MEDIA_BASE is set at build time (no bandwidth charges), falling back to the copy on the site.
// No third-party CDN. The wasm is downloaded only on the first conversion (engine.prepare), with progress, and kept for the page.
import { FFmpeg } from '@ffmpeg/ffmpeg';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';

const WASM_SIZE = 32.2e6; // used for the progress bar when the server does not say how big the (compressed) download is
let ff = null, loading = null, wasmBlobURL = null, queue = Promise.resolve();
let listener = null; // log/progress sink of the command that is running

const pct = x => `${Math.max(0, Math.min(99, Math.round(x * 100)))}%`;

// Download the wasm once with progress and keep it as an object URL (a reload after a crash then costs nothing).
// R2 copy of the wasm (set by vite.config.js from MEDIA_BASE); empty = use the copy on the site.
// eslint-disable-next-line no-undef
const WASM_CDN = typeof __FFMPEG_WASM_CDN__ === 'string' ? __FFMPEG_WASM_CDN__ : '';

async function fetchWasm(progress) {
  if (wasmBlobURL) return wasmBlobURL;
  if (WASM_CDN) {
    try { return (wasmBlobURL = await download(WASM_CDN, progress)); } catch (e) { console.warn('ffmpeg: media CDN failed, using the site copy', e); }
  }
  return (wasmBlobURL = await download(wasmURL, progress));
}

async function download(url, progress) {
  let res;
  try { res = await fetch(url, { mode: 'cors', credentials: 'omit' }); } catch { res = null; }
  if (!res || !res.ok || !res.body) throw new Error('The converter could not be downloaded. Check your connection and try again.');
  const len = +res.headers.get('content-length') || 0;
  const total = !res.headers.get('content-encoding') && len ? len : WASM_SIZE;
  const reader = res.body.getReader(), parts = [];
  let got = 0, last = -1;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value); got += value.length;
    const p = Math.min(99, Math.floor((got / total) * 100));
    if (p !== last) { last = p; progress?.(`Loading the converter… ${p}%`); }
  }
  // A WebAssembly file starts with \0asm: anything else (an error page, a truncated file) is rejected.
  const head = parts[0] || new Uint8Array();
  if (got < 1e6 || head[0] !== 0 || head[1] !== 0x61 || head[2] !== 0x73 || head[3] !== 0x6d) throw new Error('The converter download was incomplete. Please try again.');
  return URL.createObjectURL(new Blob(parts, { type: 'application/wasm' }));
}

/** Load FFmpeg once per page. Safe to call before every conversion. */
export function loadFFmpeg(progress) {
  if (ff?.loaded) return Promise.resolve(ff);
  if (!loading) {
    loading = (async () => {
      progress?.('Loading the converter… 0%');
      const wasm = await fetchWasm(progress);
      progress?.('Starting the converter…');
      const f = new FFmpeg();
      f.on('log', ({ message }) => listener?.log(message));
      f.on('progress', ({ progress: p }) => listener?.progress(p));
      try { await f.load({ coreURL: new URL(coreURL, location.href).href, wasmURL: wasm }); }
      catch (e) { f.terminate(); throw new Error('The converter could not start in this browser. Try an up-to-date Chrome, Edge, Firefox or Safari.'); }
      ff = f;
      return f;
    })().finally(() => { loading = null; });
  }
  return loading;
}

// After a crash (out of memory, abort) the wasm instance is unusable: drop it, the next run starts a fresh one.
function reset() { try { ff?.terminate(); } catch {} ff = null; }

const secs = t => { const m = /(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(t); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null; };

/** Parse what ffmpeg prints about an input (`-i file`): duration and the first video and audio codec. */
export function parseInfo(log) {
  const dur = /Duration:\s*(\d+:\d+:\d+(?:\.\d+)?)/.exec(log);
  const v = /Stream #\d+:\d+[^:]*: Video: (\w+)(?![^\n]*attached pic)/.exec(log);
  const a = /Stream #\d+:\d+[^:]*: Audio: (\w+)/.exec(log);
  const size = v && /, (\d{2,5})x(\d{2,5})/.exec(log.slice(v.index).split('\n')[0]);
  return { duration: dur ? secs(dur[1]) : null, video: v?.[1] || null, audio: a?.[1] || null,
    width: size ? +size[1] : null, height: size ? +size[2] : null };
}

// Commands run one at a time (one worker, one virtual file system).
function serial(fn) { const p = queue.then(fn, fn); queue = p.catch(() => {}); return p; }

const safeExt = name => ((name.match(/\.([a-z0-9]{1,5})$/i) || [, 'bin'])[1]).toLowerCase();

/**
 * Run one ffmpeg command on one input file.
 * args(inPath, outPath) -> string[]: the arguments, given the paths in the virtual file system.
 * The input is mounted read-only (WORKERFS: it is read from disk as needed, not copied into memory); the output is read
 * back and deleted, and the input unmounted, so nothing stays in memory. Reports "Converting… 37%".
 * Resolves to { data: Uint8Array, log } or throws an Error with a readable message (err.log holds ffmpeg's output).
 * With outName = null nothing is written or read (used to inspect a file): resolves to { data: null, log, code }.
 */
export function run(args, file, outName, onProgress) {
  return serial(async () => {
    const f = await loadFFmpeg(onProgress);
    const dir = `/job${Date.now().toString(36)}`, input = `${dir}/input.${safeExt(file.name)}`, out = outName ? `/${outName}` : null;
    let log = '', duration = null, last = -1, fromLog = false;
    const show = x => { const p = pct(x); if (p !== last) { last = p; onProgress?.(`Converting… ${p}`); } };
    listener = {
      log(m) {
        log += m + '\n';
        if (duration == null) { const d = /Duration:\s*(\d+:\d+:\d+(?:\.\d+)?)/.exec(m); if (d) duration = secs(d[1]) || null; }
        const t = /time=\s*(-?\d+:\d+:\d+(?:\.\d+)?)/.exec(m);
        if (t && duration && out) { fromLog = true; show(secs(t[1]) / duration); }
      },
      progress(p) { if (out && !fromLog && p >= 0 && p <= 1) show(p); },
    };
    let mounted = false, wrote = false;
    try {
      await f.createDir(dir);
      const named = new File([file], input.slice(dir.length + 1)); // same bytes, safe name; no copy
      try { mounted = await f.mount('WORKERFS', { files: [named] }, dir); } catch { mounted = false; }
      if (!mounted) { await f.writeFile(input, new Uint8Array(await file.arrayBuffer())); wrote = true; }
      if (out) show(0);
      let code;
      try { code = await f.exec(['-hide_banner', ...args(input, out)]); }
      catch (e) { reset(); throw failure(String(e), log, true); }
      if (!out) return { data: null, log, code };
      if (code !== 0) throw failure('', log);
      let data;
      try { data = await f.readFile(out); } catch { throw failure('', log); }
      if (!data?.length) throw failure('', log);
      onProgress?.('Converting… 100%');
      return { data, log };
    } finally {
      listener = null;
      if (ff === f) {
        if (out) await f.deleteFile(out).catch(() => {});
        if (mounted) await f.unmount(dir).catch(() => {});
        if (wrote) await f.deleteFile(input).catch(() => {});
        await f.deleteDir(dir).catch(() => {});
      }
    }
  });
}

/** Inspect a file: { duration, video, audio, width, height } (codec names as ffmpeg prints them). */
export async function probe(file, onProgress) {
  const { log } = await run(i => ['-i', i], file, null, onProgress);
  return parseInfo(log);
}

// Turn ffmpeg's log into a message a visitor can act on.
function failure(raw, log, crashed = false) {
  const t = `${raw}\n${log}`;
  let msg, fatal = false;
  if ((fatal = crashed || /out of memory|Cannot enlarge memory|memory access out of bounds|Aborted\(/i.test(t)))
    msg = 'This file is too big to convert in this browser tab (it ran out of memory). Try a shorter or smaller file, or a desktop browser.';
  else if (/Invalid data found when processing input|moov atom not found|could not find codec parameters|EBML header parsing failed/i.test(t))
    msg = 'This file could not be read. It may be damaged, incomplete or not the format its name says.';
  else if (/does not contain any stream|matches no streams|Output file .* does not contain/i.test(t))
    msg = 'This file has no track that can go into that format (for example, a video with no sound).';
  else if (/Decoder .* not found|Unknown decoder|no decoder|Unsupported codec/i.test(t))
    msg = 'This file uses a codec the converter cannot read.';
  else msg = 'The conversion failed. The file may use a feature the in-browser converter does not support.';
  const err = new Error(msg); err.log = log; err.fatal = fatal; // fatal: retrying with other settings will not help
  return err;
}

/** Progress text for very large files: they may be slow or not fit in browser memory, but we still try. */
export function sizeWarning(file) {
  return file.size > 500 * 1024 * 1024
    ? `This is a large file (${Math.round(file.size / 1048576)} MB): it may take a long time or not fit in the browser's memory. `
    : '';
}
