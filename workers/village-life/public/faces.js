// Pictures for the leaderboard: eight drawn faces, or a photo made small on this phone before it is sent.
const SKIN = ['#8a5230', '#c98552', '#6f4027', '#e8b48a', '#a9683d', '#f1c9a5', '#5b3421', '#d79a66'], SHIRT = ['#14978f', '#ee4630', '#ffc61e', '#3f7fe0', '#ff9ad5', '#35a04b', '#ff8a2b', '#8a5ad6'];
const HAIR = [
  '<path d="M17 25Q16 11 32 11t15 14l-5-6q-10 3-20 0z"/>',                                                   // short
  '<path d="M16 24Q16 11 32 11t16 13H16z" class="k"/><path d="M34 23h20q0 5-8 4z" class="k"/>',             // cap
  '<path d="M16 42Q10 10 32 10t16 32l-3-18q-8 0-13-6-5 6-13 6z"/>',                                         // long
  '<circle cx="20" cy="20" r="7"/><circle cx="27" cy="14" r="7"/><circle cx="37" cy="14" r="7"/><circle cx="44" cy="20" r="7"/>',                 // curls
  '<path d="M17 25Q14 12 30 10q20-1 17 15-4-8-12-9-3 6-18 9z"/>',                                           // side parting
  '<circle cx="32" cy="8" r="6"/><path d="M17 26Q15 11 32 11t15 15q-4-8-15-8t-15 8z"/>',                    // bun
  '<path d="M14 25Q14 12 32 10t18 15q-18-6-36 0z" class="k"/><path d="M10 25q22-9 44 0-22 5-44 0z" class="k"/>',                                  // sun hat
  '<path d="M17 24Q16 11 32 11t15 13q-7-5-15-5t-15 5z"/><path d="M21 42q11 12 22 0v-5q-5 3-11 3t-11-3z"/>',      // beard
];
const face = (i) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><style>.k{fill:${SHIRT[(i + 3) % 8]}}</style><rect width="64" height="64" fill="${['#bfe9f5', '#ffe9a8', '#c9efc4', '#ffd3c4'][i % 4]}"/><g stroke="#1b1a2b" stroke-width="2.4" stroke-linejoin="round"><path d="M8 68q0-17 24-17t24 17z" fill="${SHIRT[i]}"/><path d="M27 42v11q5 4 10 0V42z" fill="${SKIN[i]}"/><path d="M18 26q0-11 14-11t14 11v5q0 15-14 15T18 31z" fill="${SKIN[i]}"/><g fill="${i === 3 ? '#8a4a1f' : i === 5 ? '#d9a43a' : '#262033'}">${HAIR[i]}</g></g><g fill="none" stroke="#1b1a2b" stroke-width="2.4" stroke-linecap="round"><path d="M23.500 31q2.500-3 5 0M35.500 31q2.500-3 5 0"/><path d="M27 37.500h10q-1 5-5 5t-5-5z" fill="#fff"/></g></svg>`;
export const FACES = SKIN.map((_, i) => 'data:image/svg+xml,' + encodeURIComponent(face(i)));
// what the server keeps ("f0" to "f7", or a small photo) as an address for an <img>
export const src = (p) => /^f[0-7]$/.test(p) ? FACES[p[1]] : /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p) ? p : '';

// The middle of the photo, 96 dots wide. Drawing it again also leaves behind where and when it was taken.
export async function shrink(file) {
  const url = URL.createObjectURL(file), im = new Image();
  try {
    im.src = url; await im.decode(); const s = Math.min(im.naturalWidth, im.naturalHeight); if (!s) throw new Error('empty');
    let c = document.createElement('canvas'), n = Math.min(768, s); c.width = c.height = n; c.getContext('2d').drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) * .4, s, s, 0, 0, n, n);
    while (n > 96) { const half = Math.max(96, n >> 1), d = document.createElement('canvas'); d.width = d.height = half; const g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, half, half); c = d; n = half; }
    const f = document.createElement('canvas'); f.width = f.height = 96; const g = f.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 96, 96); g.drawImage(c, 0, 0, 96, 96);
    for (const q of [.8, .65, .5, .35]) { const d = f.toDataURL('image/jpeg', q); if (d.startsWith('data:image/jpeg') && d.length <= 7000) return d; } throw new Error('big');
  } finally { URL.revokeObjectURL(url); }
}
