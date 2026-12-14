// Video tangerine engine: MP4, WEBM, MOV, MKV, AVI, animated GIF and MP3 (the sound), made in the browser with FFmpeg
// (WebAssembly, single thread). Speed first: streams that already fit the target container are copied as they are
// (changing MOV/MKV with H.264 + AAC to MP4 takes seconds); only what does not fit is re-encoded, with fast settings.
// WEBM is made with VP8 + Vorbis: VP9 is several times slower in single-thread WebAssembly. See ./ffmpeg.js.
import { baseName } from '../ui.js';
import { loadFFmpeg, probe, run, sizeWarning } from './ffmpeg.js';

const EXT = { mp4: 'mp4', m4v: 'm4v', mov: 'mov', qt: 'mov', mkv: 'mkv', webm: 'webm', avi: 'avi', '3gp': '3gp', '3g2': '3gp',
  flv: 'flv', wmv: 'wmv', asf: 'wmv', mpeg: 'mpeg', mpg: 'mpeg', mpe: 'mpeg', vob: 'mpeg', ts: 'ts', mts: 'ts', m2ts: 'ts' };
const TYPE = { 'video/mp4': 'mp4', 'video/x-m4v': 'm4v', 'video/quicktime': 'mov', 'video/x-matroska': 'mkv', 'video/webm': 'webm',
  'video/x-msvideo': 'avi', 'video/avi': 'avi', 'video/3gpp': '3gp', 'video/3gpp2': '3gp', 'video/x-flv': 'flv',
  'video/x-ms-wmv': 'wmv', 'video/x-ms-asf': 'wmv', 'video/mpeg': 'mpeg', 'video/mp2t': 'ts' };

const EVEN = ['-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p'];
const X264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', ...EVEN];
const AAC = ['-c:a', 'aac', '-b:a', '160k'];
const PCM = ['pcm_s16le', 'pcm_s16be', 'pcm_s24le', 'pcm_s24be', 'pcm_f32le'];

// Per target: which source codecs can be copied as they are (v = video, a = audio), and how to encode otherwise.
const OUT = {
  mp4: { ext: 'mp4', v: ['h264', 'hevc', 'mpeg4', 'av1'], a: ['aac', 'mp3'], venc: X264, aenc: AAC, extra: ['-movflags', '+faststart'], mime: 'video/mp4', label: 'H.264 + AAC' },
  webm: { ext: 'webm', v: ['vp8', 'vp9', 'av1'], a: ['opus', 'vorbis'],
    venc: ['-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-crf', '10', '-b:v', '2M', ...EVEN],
    aenc: ['-c:a', 'libvorbis', '-q:a', '4'], mime: 'video/webm', label: 'VP8 + Vorbis' },
  mov: { ext: 'mov', v: ['h264', 'hevc', 'mpeg4', 'prores', 'mjpeg'], a: ['aac', 'mp3', 'alac', ...PCM], venc: X264, aenc: AAC, extra: ['-movflags', '+faststart'], mime: 'video/quicktime', label: 'H.264 + AAC' },
  mkv: { ext: 'mkv', v: ['h264', 'hevc', 'mpeg4', 'vp8', 'vp9', 'av1', 'mpeg2video', 'theora'], a: ['aac', 'mp3', 'opus', 'vorbis', 'flac', 'ac3', 'eac3', 'dts', ...PCM],
    venc: X264, aenc: AAC, mime: 'video/x-matroska', label: 'H.264 + AAC' },
  avi: { ext: 'avi', v: ['mpeg4', 'h264', 'mjpeg'], a: ['mp3', 'ac3', 'pcm_s16le'],
    venc: ['-c:v', 'mpeg4', '-vtag', 'xvid', '-q:v', '4', ...EVEN], aenc: ['-c:a', 'libmp3lame', '-q:a', '2'], mime: 'video/x-msvideo', label: 'MPEG-4 (Xvid) + MP3' },
};

export const videoEngine = {
  family: 'video',
  formats: [
    { key: 'mp4', label: 'MP4', note: 'Everywhere' },
    { key: 'webm', label: 'WEBM', note: 'Web' },
    { key: 'mov', label: 'MOV', note: 'Apple' },
    { key: 'mkv', label: 'MKV', note: 'Matroska' },
    { key: 'avi', label: 'AVI', note: 'Classic' },
    { key: 'gif', label: 'GIF', note: 'Animation' },
    { key: 'mp3', label: 'MP3', note: 'Sound only' },
  ],
  accept: 'video/*,.mp4,.m4v,.mov,.qt,.mkv,.webm,.avi,.3gp,.3g2,.flv,.wmv,.asf,.mpeg,.mpg,.vob,.ts,.mts,.m2ts',
  intro: `<p>Drag a video straight onto a format, or tap the centre to choose it. The formats your video can become light up.</p>
    <p class="text-sm text-softWhite/65"><b class="text-softWhite/85">Opens</b> MP4, MOV, MKV, WEBM, AVI, M4V, 3GP, FLV, WMV, MPEG and TS.<br/>
    <b class="text-softWhite/85">Private:</b> the converter (FFmpeg) runs on your device. Your videos are never uploaded. It downloads once (about 32 MB) on your first conversion.<br/>
    <b class="text-softWhite/85">Speed:</b> when only the container changes (say, an H.264 MOV or MKV to MP4) it takes seconds. When the video has to be re-encoded, a browser is slower than a desktop app: a long video can take a few minutes.<br/>
    <b class="text-softWhite/85">Also:</b> GIF makes a short animation (up to 480 px wide, 12 fps); MP3 saves just the sound.</p>`,

  identify(f) {
    const ext = (f.name.match(/\.([^.]+)$/) || [, ''])[1].toLowerCase();
    return EXT[ext] || TYPE[f.type] || null;
  },
  canConvert: (from, to) => from !== to,
  prepare: progress => loadFFmpeg(progress),

  async convert(f, to, { progress } = {}) {
    const warn = sizeWarning(f), say = m => progress?.(warn + m);
    const info = await probe(f, say);
    const base = baseName(f.name), len = info.duration ? ` · ${fmtTime(info.duration)}` : '';

    if (to === 'mp3') {
      if (!info.audio) throw new Error(`${f.name} has no sound track.`);
      const cmd = c => (i, out) => ['-i', i, '-map', '0:a:0', '-vn', '-sn', '-dn', ...c, out];
      let data = null, note = 'VBR ~190 kbps';
      if (info.audio === 'mp3') try { ({ data } = await run(cmd(['-c:a', 'copy']), f, 'out.mp3', say)); note = 'Sound kept as is'; } catch {}
      if (!data) { ({ data } = await run(cmd(['-c:a', 'libmp3lame', '-q:a', '2']), f, 'out.mp3', say)); note = 'VBR ~190 kbps'; }
      return { blob: new Blob([data], { type: 'audio/mpeg' }), name: `${base}.mp3`, note: note + len };
    }

    if (!info.video) throw new Error(`${f.name} has no picture to convert.`);

    if (to === 'gif') {
      const vf = "fps=12,scale='min(480,iw)':-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4";
      const { data } = await run((i, out) => ['-i', i, '-map', '0:v:0', '-an', '-sn', '-vf', vf, '-loop', '0', out], f, 'out.gif', say);
      return { blob: new Blob([data], { type: 'image/gif' }), name: `${base}.gif`, note: `12 fps · up to 480 px${len}` };
    }

    const o = OUT[to];
    if (!o) throw new Error('Unsupported format.');
    const copyV = o.v.includes(info.video), copyA = !info.audio || o.a.includes(info.audio);
    const cmd = (v, a) => (i, out) => ['-i', i, '-map', '0:v:0', '-map', '0:a:0?', '-sn', '-dn', ...v, ...a,
      ...(to !== 'mkv' && v[1] === 'copy' && info.video === 'hevc' ? ['-tag:v', 'hvc1'] : []), ...(o.extra || []), out];
    const name = `${base}.${o.ext}`, out = `out.${o.ext}`;
    let data = null, note;
    if (copyV || copyA) { // copy what fits, encode the rest; if the container refuses the copy, re-encode everything
      try {
        ({ data } = await run(cmd(copyV ? ['-c:v', 'copy'] : o.venc, copyA ? ['-c:a', 'copy'] : o.aenc), f, out, say));
        note = copyV && copyA ? 'Same quality, only the container changed' : copyV ? 'Picture kept as is, sound converted' : `Re-encoded to ${o.label}`;
      } catch (e) { if (e.fatal) throw e; data = null; }
    }
    if (!data) { ({ data } = await run(cmd(o.venc, o.aenc), f, out, say)); note = `Re-encoded to ${o.label}`; }
    return { blob: new Blob([data], { type: o.mime }), name, note: note + len };
  },
};

const fmtTime = t => { const s = Math.round(t); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
