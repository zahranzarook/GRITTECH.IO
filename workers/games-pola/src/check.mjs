// Opens a maker's ZIP and decides if it may go on to a person. Works in the worker and in Node (tests, publish).
// Nothing in the ZIP is ever run here: files are only unpacked in memory, measured and read.
export const MAX_ZIP = 25 * 1024 * 1024, MAX_OPEN = 60 * 1024 * 1024, MAX_ONE = 24 * 1024 * 1024, MAX_FILES = 400;
export const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', txt: 'text/plain; charset=utf-8', xml: 'text/xml', csv: 'text/csv', atlas: 'text/plain; charset=utf-8', fnt: 'text/plain; charset=utf-8', glsl: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf', otf: 'font/otf', glb: 'model/gltf-binary', gltf: 'model/gltf+json', bin: 'application/octet-stream', wasm: 'application/wasm' };
const TEXT = /^(html|js|mjs|css|json|txt|xml|csv|atlas|fnt|glsl|svg|gltf)$/;
const DROP = /(^|\/)(__MACOSX\/|\.DS_Store$|Thumbs\.db$|desktop\.ini$|LICEN[CS]E$)|\.(map|md)$/i;
export const ext = n => (n.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase();
class Stop extends Error {}
const stop = m => { throw new Stop(m); };
let table; const crc = b => { table ??= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }); let c = ~0; for (let i = 0; i < b.length; i++) c = table[(c ^ b[i]) & 255] ^ c >>> 8; return ~c >>> 0; };

async function inflate(data, size) {
  const r = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = new Uint8Array(size); let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; if (n + value.length > size) { r.cancel().catch(() => {}); stop('The ZIP is damaged: a file is bigger than it says.'); } out.set(value, n); n += value.length; }
  if (n !== size) stop('The ZIP is damaged: a file is shorter than it says.'); return out;
}

// the list of files in the ZIP, or a reason in plain words. Files are opened one at a time, so a big game never fills the memory
function list(zip) {
  if (zip.length > MAX_ZIP) stop('The ZIP is bigger than 25 MB. Make the pictures and sounds smaller.');
  const v = new DataView(zip.buffer, zip.byteOffset, zip.byteLength); let e = -1;
  if (zip.length < 22 || v.getUint32(0, true) !== 0x04034b50) stop('This is not a ZIP file.');
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) stop('The ZIP is not complete. Make it again and send it once more.');
  const count = v.getUint16(e + 10, true), start = v.getUint32(e + 16, true); let p = start, total = 0, kept = 0; const files = [], seen = new Set(), spans = [];
  if (count > 4000) stop('There are too many files in the ZIP.');
  for (let i = 0; i < count; i++) {
    if (p + 46 > e || v.getUint32(p, true) !== 0x02014b50) stop('The ZIP is damaged.');
    const made = v.getUint16(p + 4, true) >> 8, flag = v.getUint16(p + 8, true), how = v.getUint16(p + 10, true), sum = v.getUint32(p + 16, true), packed = v.getUint32(p + 20, true), size = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), mode = v.getUint32(p + 38, true) >>> 16, at = v.getUint32(p + 42, true);
    if (p + 46 + nl > e) stop('The ZIP is damaged.');
    const name = new TextDecoder().decode(zip.subarray(p + 46, p + 46 + nl)).replace(/\\/g, '/'); p += 46 + nl + xl + cl;
    if (name.endsWith('/')) continue;
    if (/^\/|^[a-z]:|(^|\/)\.\.?(\/|$)|[\0-\x1f\x7f]|\/\//i.test(name) || name.length > 200) stop('A file in the ZIP has a name that is not allowed.');
    if (made === 3 && (mode & 0xf000) === 0xa000) stop('The ZIP has a shortcut instead of a real file: ' + name);
    if (DROP.test(name)) continue;
    if (/(^|\/)node_modules\//.test(name)) stop('This is the project folder, not the finished game. Ask your AI to "build it as a static web page with index.html" and send that folder.');
    if (/(^|\/)\./.test(name)) stop('There is a hidden file in the ZIP: ' + name + '. Take it out.');
    if (flag & 1) stop('The ZIP has a password. Send it without one.');
    if (how !== 0 && how !== 8 || size === 0xffffffff || packed === 0xffffffff) stop('This kind of ZIP does not work here. Make a normal ZIP.');
    if (/\.(tsx?|jsx|vue|svelte)$/i.test(name)) stop('This is the source code, not the finished game (' + name + '). Ask your AI to "build it as a static web page with index.html" and send that folder.');
    if (!TYPES[ext(name)]) stop('This file is not allowed: ' + name + '. Only web pages, scripts, pictures, sounds, fonts and 3D models.');
    if (seen.has(name.toLowerCase())) stop('Two files have the same name: ' + name); seen.add(name.toLowerCase());
    if (++kept > MAX_FILES) stop('There are more than ' + MAX_FILES + ' files in the ZIP.');
    if ((total += size) > MAX_OPEN) stop('Unpacked, the game is bigger than 60 MB.');
    if (at + 30 > start || v.getUint32(at, true) !== 0x04034b50) stop('The ZIP is damaged.');
    const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true); if (from + packed > start) stop('The ZIP is damaged.');
    spans.push([at, from + packed]);
    const raw = zip.subarray(from, from + packed); if (how === 0 && packed !== size) stop('The ZIP is damaged.');
    if (size > MAX_ONE) stop('One file is bigger than 24 MB: ' + name); files.push({ name, raw, how, size, sum });
  }
  spans.sort((a, b) => a[0] - b[0]); for (let i = 1; i < spans.length; i++) if (spans[i][0] < spans[i - 1][1]) stop('The ZIP is damaged: files lie on top of each other.');
  return files;
}
async function read({ name, raw, how, size, sum }) { let d; try { d = how ? await inflate(raw, size) : raw; } catch (x) { if (x instanceof Stop) throw x; stop('The ZIP is damaged: ' + name); } if (crc(d) !== sum) stop('The ZIP is damaged: ' + name); return d; }
// many ZIPs hold one folder with everything in it; one page with another name becomes index.html
function tidy(files) {
  if (!files.length) stop('The ZIP is empty.'); const has = n => files.some(f => f.name === n);
  for (;;) { const top = new Set(files.map(f => f.name.split('/')[0])), t = [...top][0]; if (top.size !== 1 || has(t)) break; for (const f of files) f.name = f.name.slice(t.length + 1); }
  if (!has('index.html')) { const h = files.filter(f => ext(f.name) === 'html'); if (h.length === 1 && !h[0].name.includes('/')) h[0].name = 'index.html'; else stop(has('package.json') ? 'This is the project folder, not the finished game. Ask your AI to "build it as a static web page with index.html" and send that folder.' : 'There is no index.html at the start of the ZIP. That page is how the game opens.'); }
  return files;
}
// one file, or all of them one after the other, of a ZIP that passed the check
export async function one(zip, name) { const f = tidy(list(zip)).find(f => f.name === name); return f ? read(f) : null; }
export async function* each(zip) { for (const f of tidy(list(zip))) yield [f.name, await read(f)]; }

const starts = (b, ...s) => s.some(t => t.every((c, i) => c === null || b[i] === c)), a = s => [...s].map(c => c.charCodeAt(0));
const REAL = { png: b => starts(b, [0x89, ...a('PNG')]), jpg: b => starts(b, [0xff, 0xd8, 0xff]), jpeg: b => starts(b, [0xff, 0xd8, 0xff]), gif: b => starts(b, a('GIF8')), webp: b => starts(b, [...a('RIFF'), null, null, null, null, ...a('WEBP')]), wav: b => starts(b, [...a('RIFF'), null, null, null, null, ...a('WAVE')]), ogg: b => starts(b, a('OggS')), woff: b => starts(b, a('wOFF')), woff2: b => starts(b, a('wOF2')), glb: b => starts(b, a('glTF')), wasm: b => starts(b, [0, ...a('asm')]), webm: b => starts(b, [0x1a, 0x45, 0xdf, 0xa3]), mp4: b => starts(b, [null, null, null, null, ...a('ftyp')]), m4a: b => starts(b, [null, null, null, null, ...a('ftyp')]) };
const PROGRAM = b => starts(b, [0x7f, ...a('ELF')], [0xcf, 0xfa, 0xed, 0xfe], [0xce, 0xfa, 0xed, 0xfe], [0xca, 0xfe, 0xba, 0xbe], a('PK\x03\x04'), a('#!'), a('%PDF'), a('Rar!'), a('dex\n')) || starts(b, a('MZ')) && b.length > 64 && (o => o + 4 <= b.length && b[o] === 80 && b[o + 1] === 69 && !b[o + 2] && !b[o + 3])(b[60] | b[61] << 8 | b[62] << 16 | b[63] << 24);
const FINE = /^(www\.)?(w3\.org|threejs\.org|github\.com|opensource\.org|mozilla\.org|developer\.mozilla\.org|creativecommons\.org|khronos\.org|schema\.org|jcgt\.org|en\.wikipedia\.org|stackoverflow\.com|phaser\.io|pixijs\.com|npms\.io|openfontlicense\.org|scripts\.sil\.org)$/;
// what a person should look at. [words for the reviewer, pattern]
const LOOK = [
  ['Talks to a server', /\bWebSocket\b|\bEventSource\b|\bsendBeacon\b|\bRTCPeerConnection\b|\bXMLHttpRequest\b/], ['Shows ads', /googlesyndication|adsbygoogle|admob|unityads|applovin|ironsource|doubleclick/i], ['Counts or tracks players', /google-analytics|googletagmanager|gtag\(|mixpanel|facebook\.net|hotjar|posthog|sentry\.io/i],
  ['Asks for money', /stripe\.com|paypal|checkout|razorpay|payhere|buymeacoffee|ko-fi|patreon/i], ['Asks for a camera, microphone, place or message right', /getUserMedia|geolocation|Notification\.requestPermission/], ['Has a password or email field', /type=["']?(password|email)/i], ['Mines coins', /coinhive|cryptonight|coin-?imp|webminer/i],
  ['Hides its code', /eval\s*\(\s*(atob|unescape|String\.fromCharCode)|Function\s*\(\s*atob|(\\x[0-9a-f]{2}){60}|\b_0x[0-9a-f]{4,}\b/i], ['Uses AI while playing', /api\.openai\.com|api\.anthropic\.com|generativelanguage\.googleapis/i], ['Has a secret key inside', /\bsk-(ant-|proj-)?[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{35}|\bghp_[A-Za-z0-9]{30,}/],
  ['Gambling words', /\b(casino|jackpot|slot machine|roulette|poker|betting|wager)\b/i], ['Adult words', /\b(porn|nude|nsfw|sexy|hentai)\b/i], ['Maybe a famous character or brand', /\b(mario|luigi|pok[eé]mon|pikachu|sonic|minecraft|fortnite|spider-?man|batman|mickey|disney|naruto|angry birds|flappy bird|pac-?man|tetris|barbie|roblox|among us|hello kitty)\b/i],
];
const FAR = /<script[^>]+src\s*=\s*["']?\s*(https?:)?\/\/|\bimport\s*(?:[\w*{}\s,$]+from\s*)?["']https?:\/\/|\bimport\s*\(\s*["'`]https?:\/\/|\bfrom\s*["']https?:\/\/|importScripts\s*\(\s*["']https?:\/\//i;

// { ok, why } or { ok, names, look, sizes }: look = things for the person who decides
export async function check(zip) {
  try {
    const files = tidy(list(zip));
    const look = [], hosts = new Set(), add = (t, n) => { const o = look.find(l => l.t === t); if (o) { if (o.in.length < 5 && !o.in.includes(n)) o.in.push(n); } else look.push({ t, in: [n] }); }; let total = 0, touch = false, view = false;
    for (const f of files) {
      const n = f.name, b = await read(f); total += b.length; const x = ext(n); if (b.length && PROGRAM(b)) stop('This file is a program or another archive with a changed name: ' + n);
      if (REAL[x] && !REAL[x](b)) stop('This file is not what its name says: ' + n);
      if (!TEXT.test(x)) { if (x === 'wasm') add('Has ready-made machine code (WebAssembly)', n); continue; }
      const s = new TextDecoder().decode(b); if (s.slice(0, 4000).includes('\0')) stop('This file is not what its name says: ' + n);
      if (/^(html|js|mjs|svg)$/.test(x)) { const f = s.match(FAR); if (f) { const u = s.slice(f.index, f.index + 300).match(/(https?:)?\/\/[^"'`\s>]+/)?.[0] || ''; stop(`The game loads a script from another website (${u.slice(0, 90)} in ${n}). Games here run without internet. Ask your AI to "put every library inside the folder, no CDN links".`); } }
      for (const m of s.matchAll(/(?:https?|wss?):\/\/([a-z0-9.-]+\.[a-z]{2,})/gi)) if (!FINE.test(m[1].toLowerCase())) hosts.add(m[1].toLowerCase());
      if (/^(html|js|mjs)$/.test(x) && /touch|pointer|click|mousedown/i.test(s)) touch = true; if (n === 'index.html') view = /name\s*=\s*["']?viewport/i.test(s);
      for (const [t, r] of LOOK) if (r.test(s)) add(t, n);
    }
    if (!view) look.push({ t: 'No phone setting (viewport) in the page, so it may look tiny on a phone', in: ['index.html'] });
    if (!touch) look.push({ t: 'No touch control found, so it may not work on a phone', in: ['index.html'] });
    if (hosts.size) look.push({ t: 'Names other websites', in: [...hosts].slice(0, 12) });
    return { ok: true, names: files.map(f => f.name), look, sizes: { zip: zip.length, open: total, files: files.length } };
  } catch (x) { if (x instanceof Stop) return { ok: false, why: x.message }; throw x; }
}

// The locked box. Every game file gets these headers: no other website, no camera, no way to the page around it.
// "sandbox" gives each game an origin of its own, so it cannot read anything of Village Life or of another game.
export const BOX = {
  'Content-Security-Policy': "sandbox allow-scripts allow-pointer-lock; default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; style-src 'self' 'unsafe-inline' data: blob:; connect-src 'self' data: blob:; form-action 'none'; base-uri 'self'; object-src 'none'; frame-src 'none'; webrtc 'block'",
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=(), serial=(), midi=(), display-capture=(), clipboard-read=()',
  'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex', 'Cross-Origin-Resource-Policy': 'cross-origin',
};
// In the box a page has no localStorage. This gives it one that the pola keeps for it (see the player in Village Life).
const SHELF = `<script>(()=>{const first=(()=>{try{return JSON.parse(name||'{}')}catch{return{}}})();const shelf=(d,keep)=>{const m=new Map(Object.entries(d)),s=()=>keep&&parent.postMessage({pola:'save',d:Object.fromEntries(m)},'*'),f={getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>{m.set(String(k),String(v));s()},removeItem:k=>{m.delete(String(k));s()},clear:()=>{m.clear();s()},key:i=>[...m.keys()][i]??null};return new Proxy({},{get:(_,k)=>k==='length'?m.size:k in f?f[k]:typeof k==='string'&&m.has(k)?m.get(k):undefined,set:(_,k,v)=>(f.setItem(k,v),true),deleteProperty:(_,k)=>(f.removeItem(k),true),has:(_,k)=>m.has(k),ownKeys:()=>[...m.keys()],getOwnPropertyDescriptor:(_,k)=>m.has(k)?{value:m.get(k),enumerable:true,configurable:true,writable:true}:undefined})};for(const[n,k]of[['localStorage',1],['sessionStorage',0]])Object.defineProperty(window,n,{value:shelf(k?first:{},k),configurable:true});addEventListener('error',e=>parent.postMessage({pola:'error',m:String(e.message||'A file is missing').slice(0,200)},'*'),true);addEventListener('load',()=>parent.postMessage({pola:'ready'},'*'))})()</script>`;
export function boxed(name, bytes) { if (ext(name) !== 'html') return bytes; const s = new TextDecoder().decode(bytes), m = s.match(/<head(\s[^>]*)?>/i) || s.match(/<html(\s[^>]*)?>/i) || s.match(/<!doctype[^>]*>/i), i = m ? m.index + m[0].length : 0; return new TextEncoder().encode(s.slice(0, i) + SHELF + s.slice(i)); }
