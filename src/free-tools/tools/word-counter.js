// Word and character counter. Counts update as you type; the text is never saved or sent anywhere.
import { mount, esc, $ } from '../ui.js';

const READ_WPM = 238, SPEAK_WPM = 150;
const LIMITS = [
  ['X (Twitter) post', 280], ['Instagram caption', 2200], ['LinkedIn post', 3000],
  ['Meta description', 160], ['SEO title', 60],
];
const STOP = new Set(`a about above after again against all also am an and any are aren't as at be because been before being below
between both but by can can't cannot could couldn't did didn't do does doesn't doing don't down during each even ever every few for
from further get gets got had hadn't has hasn't have haven't having he he'd he'll he's her here here's hers herself him himself his how
how's however i i'd i'll i'm i've if in into is isn't it it's its itself just let's like made make many may me might more most much
must mustn't my myself new no nor not now of off often on once one only or other ought our ours ourselves out over own per really
same says see she she'd she'll she's should shouldn't since so some still such than that that's the their theirs them themselves
then there there's these they they'd they'll they're they've this those though through thus to too two under until up upon us use
used using very via was wasn't way we we'd we'll we're we've well were weren't what what's when when's where where's whether which
while who who's whom why why's will with within without won't would wouldn't yet you you'd you'll you're you've your yours yourself
yourselves`.split(/\s+/));

// Scripts written without spaces between words: each character counts as one word (as word processors do).
const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;
const WORD = /[\p{L}\p{N}\p{M}]+(?:['’.\-][\p{L}\p{N}\p{M}]+)*/gu;
const graphemes = (() => {
  if (typeof Intl !== 'undefined' && Intl.Segmenter) {
    const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return s => { let n = 0; for (const _ of seg.segment(s)) n++; return n; }; // eslint-disable-line no-unused-vars
  }
  return s => [...s].length;
})();

function analyse(text) {
  const cjk = (text.match(CJK) || []).length;
  const words = (text.replace(CJK, ' ').match(WORD) || []);
  const wordCount = words.length + cjk;
  const chars = graphemes(text);
  const charsNoSpace = graphemes(text.replace(/\s+/g, ''));
  const lines = text.split(/\r?\n/).filter(l => /[\p{L}\p{N}]/u.test(l));
  const sentences = lines.reduce((n, l) => n + l.split(/[。！？]+|[.!?…]+(?=\s|$|["'”’)\]])/u).filter(s => /[\p{L}\p{N}]/u.test(s)).length, 0);

  const freq = new Map();
  for (const w of words) {
    const k = w.toLowerCase().replace(/[’]/g, "'").replace(/'s$/, '');
    if (k.length < 3 || STOP.has(k) || /^[\d.\-']+$/.test(k)) continue;
    freq.set(k, (freq.get(k) || 0) + 1);
  }
  const keywords = [...freq].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 10);
  return { wordCount, chars, charsNoSpace, sentences, paragraphs: lines.length, keywords };
}

function duration(words, wpm) {
  const secs = Math.round((words / wpm) * 60);
  if (secs < 60) return `${secs} sec`;
  const m = Math.floor(secs / 60), s = secs % 60;
  if (m < 60) return s ? `${m} min ${s} sec` : `${m} min`;
  return `${Math.floor(m / 60)} hr ${m % 60} min`;
}

const stat = (label, key) => `
  <div class="mt-well p-4">
    <p class="mt-label">${label}</p>
    <p class="ft-out text-2xl sm:text-3xl text-softWhite mt-1" data-s="${key}">0</p>
  </div>`;

const root = mount(`
  <div class="space-y-5">
    <label class="ft-field">
      <span>Your text</span>
      <textarea class="mt-input min-h-[240px] resize-y leading-relaxed" rows="10" placeholder="Paste or type your text here…" data-text></textarea>
    </label>
    <div class="flex flex-wrap items-center gap-2">
      <button type="button" class="mt-btn mt-btn--sm" data-clear>Clear</button>
      <span class="text-xs text-softWhite/60">Your text is not saved and never leaves this page.</span>
    </div>

    <div class="grid grid-cols-2 md:grid-cols-4 gap-3" aria-live="polite">
      ${stat('Words', 'words')}${stat('Characters', 'chars')}${stat('Without spaces', 'nospace')}${stat('Sentences', 'sentences')}
      ${stat('Paragraphs', 'paragraphs')}${stat('Reading time', 'read')}${stat('Speaking time', 'speak')}${stat('Avg. word length', 'avg')}
    </div>
    <p class="text-xs text-softWhite/60">Reading time at ${READ_WPM} words per minute, speaking time at ${SPEAK_WPM} words per minute.</p>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
      <div class="mt-well p-4 space-y-3">
        <h2 class="mt-label">Platform limits</h2>
        <ul class="space-y-3" data-limits>
          ${LIMITS.map(([name, max], i) => `
            <li>
              <div class="flex items-baseline justify-between gap-3 text-sm">
                <span class="text-softWhite/85" id="lim-${i}">${name}</span>
                <span class="ft-out text-softWhite/70" data-lim-text></span>
              </div>
              <div class="mt-meter mt-1.5" role="progressbar" aria-labelledby="lim-${i}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="0" data-max="${max}"><span style="--v:0%"></span></div>
            </li>`).join('')}
        </ul>
        <p class="text-xs text-softWhite/60">Counted in characters, including spaces. Some platforms count links and emoji differently.</p>
      </div>
      <div class="mt-well p-4 space-y-3">
        <h2 class="mt-label">Top keywords</h2>
        <div data-keywords></div>
      </div>
    </div>
  </div>`);

const ta = $('[data-text]', root);
const set = (k, v) => { $(`[data-s="${k}"]`, root).textContent = v; };

function update() {
  const text = ta.value;
  const a = analyse(text);
  set('words', a.wordCount.toLocaleString());
  set('chars', a.chars.toLocaleString());
  set('nospace', a.charsNoSpace.toLocaleString());
  set('sentences', a.sentences.toLocaleString());
  set('paragraphs', a.paragraphs.toLocaleString());
  set('read', duration(a.wordCount, READ_WPM));
  set('speak', duration(a.wordCount, SPEAK_WPM));
  const letters = (text.replace(CJK, '').match(WORD) || []).join('').replace(/['’.\-]/g, '');
  const latinWords = a.wordCount - (text.match(CJK) || []).length;
  set('avg', latinWords ? `${(graphemes(letters) / latinWords).toFixed(1)}` : '0');

  $('[data-limits]', root).querySelectorAll('li').forEach(li => {
    const meter = $('.mt-meter', li), max = +meter.dataset.max, n = a.chars, over = n > max;
    const bar = $('span', meter);
    bar.style.setProperty('--v', `${Math.min(100, (n / max) * 100)}%`);
    bar.style.background = over ? 'rgb(248 113 113)' : n > max * 0.9 ? 'rgb(251 191 36)' : '';
    meter.setAttribute('aria-valuenow', String(Math.min(n, max)));
    meter.setAttribute('aria-valuetext', over ? `${n - max} characters over the limit` : `${max - n} characters left`);
    const t = $('[data-lim-text]', li);
    t.textContent = `${n.toLocaleString()} / ${max.toLocaleString()}${over ? ` · ${(n - max).toLocaleString()} over` : ''}`;
    t.className = `ft-out ${over ? 'text-red-300' : 'text-softWhite/70'}`;
  });

  const totalWords = a.wordCount || 1;
  $('[data-keywords]', root).innerHTML = a.keywords.length
    ? `<table class="ft-table"><thead><tr><th scope="col">Keyword</th><th scope="col">Count</th><th scope="col">Density</th></tr></thead><tbody>
        ${a.keywords.map(([k, n]) => `<tr><td class="text-softWhite break-all">${esc(k)}</td><td class="ft-out">${n}</td><td class="ft-out text-softWhite/70">${((n / totalWords) * 100).toFixed(1)}%</td></tr>`).join('')}
      </tbody></table>`
    : '<p class="text-sm text-softWhite/60">The most used words appear here, leaving out common words like "the" and "and".</p>';
}

let frame;
ta.addEventListener('input', () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); });
$('[data-clear]', root).addEventListener('click', () => { ta.value = ''; update(); ta.focus(); });

update();
