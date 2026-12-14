// Audio tangerine engine: MP3, WAV, M4A, OGG, FLAC, OPUS, AAC and AIFF, made in the browser with FFmpeg (WebAssembly).
// Also opens WMA, AMR, WEBM and video files, so the sound can be pulled out of a video. See ./ffmpeg.js.
import { baseName } from '../ui.js';
import { loadFFmpeg, probe, run, sizeWarning } from './ffmpeg.js';

const EXT = { mp3: 'mp3', wav: 'wav', wave: 'wav', m4a: 'm4a', ogg: 'ogg', oga: 'ogg', flac: 'flac', opus: 'opus', aac: 'aac',
  aif: 'aiff', aiff: 'aiff', aifc: 'aiff', wma: 'wma', amr: 'amr', weba: 'webm', webm: 'webm',
  mp4: 'mp4', m4v: 'mp4', mov: 'mov', mkv: 'mkv', avi: 'avi' };
const TYPE = { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/wav': 'wav', 'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a', 'audio/ogg': 'ogg', 'audio/flac': 'flac', 'audio/x-flac': 'flac', 'audio/opus': 'opus', 'audio/aac': 'aac',
  'audio/aiff': 'aiff', 'audio/x-aiff': 'aiff', 'audio/x-ms-wma': 'wma', 'audio/amr': 'amr', 'audio/webm': 'webm', 'video/webm': 'webm',
  'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/x-matroska': 'mkv', 'video/x-msvideo': 'avi' };

// Output settings per segment. `copy`: source audio codecs that can go into the file unchanged (instant, no quality loss).
const OUT = {
  mp3: { ext: 'mp3', codec: ['-c:a', 'libmp3lame', '-q:a', '2'], copy: ['mp3'], note: 'VBR ~190 kbps' },
  wav: { ext: 'wav', codec: ['-c:a', 'pcm_s16le'], note: '16-bit PCM' },
  m4a: { ext: 'm4a', codec: ['-c:a', 'aac', '-b:a', '192k'], extra: ['-movflags', '+faststart'], copy: ['aac', 'alac'], note: 'AAC 192 kbps' },
  ogg: { ext: 'ogg', codec: ['-c:a', 'libvorbis', '-q:a', '5'], copy: ['vorbis'], note: 'Vorbis q5' },
  flac: { ext: 'flac', codec: ['-c:a', 'flac'], copy: ['flac'], note: 'Lossless' },
  opus: { ext: 'opus', codec: ['-c:a', 'libopus', '-b:a', '128k'], copy: ['opus'], note: 'Opus 128 kbps' },
  aac: { ext: 'aac', codec: ['-c:a', 'aac', '-b:a', '192k'], extra: ['-f', 'adts'], copy: ['aac'], note: 'AAC 192 kbps' },
  aiff: { ext: 'aiff', codec: ['-c:a', 'pcm_s16be'], note: '16-bit PCM' },
};

export const audioEngine = {
  family: 'audio',
  formats: [
    { key: 'mp3', label: 'MP3', note: 'Everywhere' },
    { key: 'wav', label: 'WAV', note: 'Uncompressed' },
    { key: 'm4a', label: 'M4A', note: 'AAC · Apple' },
    { key: 'ogg', label: 'OGG', note: 'Vorbis' },
    { key: 'flac', label: 'FLAC', note: 'Lossless' },
    { key: 'opus', label: 'OPUS', note: 'Small' },
    { key: 'aac', label: 'AAC', note: 'Raw AAC' },
    { key: 'aiff', label: 'AIFF', note: 'Studio' },
  ],
  accept: 'audio/*,.mp3,.wav,.m4a,.ogg,.oga,.flac,.opus,.aac,.aif,.aiff,.wma,.amr,.weba,.webm,.mp4,.m4v,.mov,.mkv,.avi',
  intro: `<p>Drag audio straight onto a format, or tap the centre to choose it. The formats your file can become light up.</p>
    <p class="text-sm text-softWhite/65"><b class="text-softWhite/85">Opens</b> MP3, WAV, M4A, OGG, FLAC, OPUS, AAC, AIFF, WMA, AMR and WEBM.<br/>
    <b class="text-softWhite/85">Got a video?</b> Drop an MP4, MOV, MKV, WEBM or AVI to save just its sound.<br/>
    <b class="text-softWhite/85">Private:</b> the converter (FFmpeg) runs on your device. Your files are never uploaded. It downloads once (about 32 MB) on your first conversion.<br/>
    <b class="text-softWhite/85">Several files?</b> Drop them together and get one ZIP.</p>`,

  identify(f) {
    const ext = (f.name.match(/\.([^.]+)$/) || [, ''])[1].toLowerCase();
    return EXT[ext] || TYPE[f.type] || null;
  },
  canConvert: (from, to) => from !== to,
  prepare: progress => loadFFmpeg(progress),

  async convert(f, to, { progress } = {}) {
    const o = OUT[to];
    if (!o) throw new Error('Unsupported format.');
    const warn = sizeWarning(f), say = m => progress?.(warn + m);
    const info = await probe(f, say);
    if (!info.audio) throw new Error(`${f.name} has no sound track to convert.`);
    const name = `${baseName(f.name)}.${o.ext}`;
    const cmd = codec => (i, out) => ['-i', i, '-map', '0:a:0', '-vn', '-sn', '-dn', ...codec, ...(o.extra || []), out];
    let data = null, note = o.note;
    if (o.copy?.includes(info.audio)) { // same codec: rewrap the sound as it is (instant, no quality loss)
      try { ({ data } = await run(cmd(['-c:a', 'copy']), f, `out.${o.ext}`, say)); note = 'Sound kept as is'; } catch { data = null; }
    }
    if (!data) { ({ data } = await run(cmd(o.codec), f, `out.${o.ext}`, say)); note = o.note; }
    const len = info.duration ? ` · ${fmtTime(info.duration)}` : '';
    return { blob: new Blob([data], { type: MIME[to] }), name, note: `${note}${len}` };
  },
};

const MIME = { mp3: 'audio/mpeg', wav: 'audio/wav', m4a: 'audio/mp4', ogg: 'audio/ogg', flac: 'audio/flac', opus: 'audio/ogg', aac: 'audio/aac', aiff: 'audio/aiff' };
const fmtTime = t => { const s = Math.round(t); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
