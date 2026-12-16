// Animated icon engine for the GRIT icon packs.
// Each icon is a 24×24 stroke SVG. Its motion is pure CSS (no JS), so every exported SVG animates
// anywhere an SVG does, and stops for people who ask for reduced motion.
//
// Motions (one per icon, set in the pack file):
//   whole-icon : bob, sway, swing, spin, bounce
//   parts      : parts marked class="m" move as one: steam, pulse, fly, tick, flicker, wave, pop
//   drawn      : parts marked class="d" draw themselves on (pathLength=1)

export const MOTIONS = {
  bob: `.mo-bob{transform-box:view-box;transform-origin:12px 12px;animation:gi-bob 2.2s ease-in-out infinite}
@keyframes gi-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2.6px)}}`,
  sway: `.mo-sway{transform-box:view-box;transform-origin:12px 22px;animation:gi-sway 3s ease-in-out infinite}
@keyframes gi-sway{0%,100%{transform:rotate(0)}30%{transform:rotate(-9deg)}70%{transform:rotate(7deg)}}`,
  swing: `.mo-swing{transform-box:view-box;transform-origin:12px 2px;animation:gi-swing 2.4s ease-in-out infinite}
@keyframes gi-swing{0%,100%{transform:rotate(0)}15%{transform:rotate(15deg)}30%{transform:rotate(-12deg)}45%{transform:rotate(7deg)}60%{transform:rotate(0)}}`,
  spin: `.mo-spin{transform-box:view-box;transform-origin:12px 12px;animation:gi-spin 9s linear infinite}
@keyframes gi-spin{to{transform:rotate(360deg)}}`,
  bounce: `.mo-bounce{transform-box:view-box;animation:gi-bounce 1.8s cubic-bezier(.4,0,.6,1) infinite}
@keyframes gi-bounce{0%,100%{transform:translateY(0)}40%{transform:translateY(-3.6px)}55%{transform:translateY(0)}70%{transform:translateY(-.8px)}80%{transform:translateY(0)}}`,
  steam: `.mo-steam .m{transform-box:fill-box;transform-origin:center;animation:gi-steam 2.2s ease-out infinite}
.mo-steam .m:nth-of-type(2){animation-delay:.7s}.mo-steam .m:nth-of-type(3){animation-delay:1.4s}
@keyframes gi-steam{0%{transform:translateY(2px);opacity:0}30%{opacity:1}100%{transform:translateY(-6px);opacity:0}}`,
  pulse: `.mo-pulse .m{transform-box:fill-box;transform-origin:center;animation:gi-pulse 1.8s ease-in-out infinite}
@keyframes gi-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.24)}}`,
  fly: `.mo-fly .m{animation:gi-fly 2.6s ease-in-out infinite}
@keyframes gi-fly{0%,100%{transform:translate(0,0)}50%{transform:translate(2.4px,-2.4px)}}`,
  tick: `.mo-tick .m{transform-box:fill-box;transform-origin:center;animation:gi-tick 2.4s ease-in-out infinite}
@keyframes gi-tick{0%,100%{transform:rotate(-40deg)}50%{transform:rotate(40deg)}}`,
  flicker: `.mo-flicker .m{animation:gi-flicker 1.8s linear infinite}
@keyframes gi-flicker{0%,100%{opacity:1}10%{opacity:.25}16%{opacity:1}30%{opacity:.5}36%{opacity:1}}`,
  wave: `.mo-wave .m{transform-box:fill-box;transform-origin:50% 100%;animation:gi-wave 2s ease-in-out infinite}
@keyframes gi-wave{0%,100%{transform:rotate(0)}25%{transform:rotate(-16deg)}75%{transform:rotate(16deg)}}`,
  pop: `.mo-pop .m{transform-box:fill-box;transform-origin:center;animation:gi-pop 2s ease-out infinite both}
.mo-pop .m:nth-of-type(2){animation-delay:.25s}.mo-pop .m:nth-of-type(3){animation-delay:.5s}
@keyframes gi-pop{0%{transform:scale(0);opacity:0}25%{transform:scale(1.15);opacity:1}40%,100%{transform:scale(1);opacity:1}}`,
  draw: `.mo-draw .d{stroke-dasharray:1;animation:gi-draw 3.4s ease-in-out infinite}
.mo-draw .d:nth-of-type(2){animation-delay:.3s}.mo-draw .d:nth-of-type(3){animation-delay:.6s}.mo-draw .d:nth-of-type(4){animation-delay:.9s}
@keyframes gi-draw{0%{stroke-dashoffset:1}45%,75%{stroke-dashoffset:0}100%{stroke-dashoffset:-1}}`,
};

export const MOTION_NAMES = Object.keys(MOTIONS);

// Standard SVG markup for one icon. `inline` = inside a page (shared CSS), otherwise the file carries its own CSS.
export function iconSvg(icon, { inline = true, size = 24 } = {}) {
  const css = inline ? '' : `<style>${MOTIONS[icon.motion]}\n@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>\n`;
  const body = icon.body.trim().replace(/class="d"/g, 'class="d" pathLength="1"').split('\n').map(l => '  ' + l.trim()).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" class="ic mo-${icon.motion}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${icon.label}">\n${css}${body}\n</svg>\n`;
}

// Cover image for the product card: the first 12 icons on a grid, as one SVG file.
export function coverSvg(icons, title) {
  const cols = 6, cell = 96, pad = 40, rows = Math.ceil(Math.min(icons.length, 12) / cols);
  const W = cols * cell + pad * 2, H = rows * cell + pad * 2 + 70;
  const items = icons.slice(0, 12).map((ic, i) => {
    const x = pad + (i % cols) * cell + (cell - 48) / 2, y = pad + Math.floor(i / cols) * cell + (cell - 48) / 2 - 10;
    const body = ic.body.trim();
    return `<g transform="translate(${x} ${y}) scale(2)" stroke="#83A94B" stroke-width="1.75" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
  }).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="#101211"/>
${items}
<text x="${W / 2}" y="${H - 28}" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#E9ECE7">${title}</text>
</svg>
`;
}

// The showcase page: one large table of every icon, moving. Preview only: buying unlocks the files.
export function showcaseHtml({ pack, icons, buyHref, siteName = 'GRIT Technologies' }) {
  const motionCss = MOTION_NAMES.map(n => MOTIONS[n]).join('\n');
  const cells = icons.map(ic => `<button class="cell" data-n="${ic.name}" data-l="${ic.label.toLowerCase()}" aria-label="${ic.label}">
  <span class="ico">${iconSvg(ic, { size: 48 }).replace(/<style>[\s\S]*?<\/style>\n?/, '')}</span>
  <span class="nm">${ic.label}</span></button>`).join('\n');
  const data = JSON.stringify(icons.map(ic => ({ n: ic.name, l: ic.label, m: ic.motion, b: ic.body.trim() })));
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${pack.title} — animated icon preview · ${siteName}</title>
<style>
:root{--bg:#101211;--card:#171C18;--line:#252A26;--txt:#E9ECE7;--mut:#788078;--ic:#83A94B;--sw:1.75}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--txt);font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}
header{display:flex;flex-wrap:wrap;gap:14px;align-items:center;padding:20px 24px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--bg);z-index:3}
header h1{font-size:18px;margin:0 auto 0 0;font-weight:600}header a{color:var(--ic);text-decoration:none;font-size:14px}
input[type=search]{background:var(--card);border:1px solid var(--line);color:var(--txt);border-radius:8px;padding:9px 12px;width:240px;font:inherit}
label{font-size:12px;color:var(--mut);display:flex;gap:8px;align-items:center}
input[type=color]{width:34px;height:30px;border:0;background:none;padding:0}
input[type=range]{width:110px}
button.tg{background:var(--card);border:1px solid var(--line);color:var(--txt);border-radius:8px;padding:8px 12px;font:inherit;cursor:pointer}
main{padding:24px}
.count{color:var(--mut);font-size:13px;margin:0 0 14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:12px;overflow:hidden}
.cell{background:var(--card);border:0;color:var(--txt);padding:18px 8px 12px;display:flex;flex-direction:column;align-items:center;gap:10px;cursor:pointer;font:inherit}
.cell:hover,.cell:focus-visible{background:#1d231f;outline:none}
.ico{color:var(--ic);display:grid;place-items:center;height:48px}
.nm{font-size:12px;color:var(--mut);text-align:center}
.cell:hover .nm{color:var(--txt)}
.hide{display:none!important}
svg.ic{display:block;stroke:currentColor;stroke-width:var(--sw);overflow:visible}
.ico svg.ic{width:40px;height:40px}
.paused *{animation-play-state:paused!important}
body.hover-mode svg.ic{animation-play-state:paused}
body.hover-mode .cell:hover svg.ic{animation-play-state:running}
${motionCss}
.dlg{position:fixed;inset:0;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;padding:20px;z-index:9}
.dlg.on{display:flex}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;width:min(560px,100%);padding:26px;position:relative;text-align:center}
.big{height:200px;display:grid;place-items:center;color:var(--ic)}
.big svg.ic{width:168px;height:168px}
.card h2{font-size:18px;margin:14px 0 4px}.card p{color:var(--mut);margin:0 0 18px;font-size:14px}
.buy{display:inline-block;background:var(--ic);color:#101211;font-weight:600;border-radius:999px;padding:11px 20px;text-decoration:none}
.x{position:absolute;right:12px;top:10px;background:none;border:0;color:var(--mut);font-size:22px;cursor:pointer}
footer{color:var(--mut);font-size:12px;padding:0 24px 40px}
</style></head>
<body>
<header>
  <h1>${pack.title}</h1>
  <input type="search" id="q" placeholder="Search icons" aria-label="Search icons">
  <label>Colour <input type="color" id="col" value="#83a94b" aria-label="Icon colour"></label>
  <label>Line <input type="range" id="sw" min="1" max="3" step=".25" value="1.75" aria-label="Line weight"></label>
  <button class="tg" id="play" aria-pressed="true">Pause all</button>
  <button class="tg" id="mode" aria-pressed="false">On a loop</button>
  <a href="${buyHref}">Get the pack, $9.99 →</a>
</header>
<main>
  <p class="count" id="count">${icons.length} icons · hover or tap one to see it up close. Buy the pack to download the SVG files.</p>
  <div class="grid" id="grid">
${cells}
  </div>
</main>
<div class="dlg" id="dlg" role="dialog" aria-modal="true" aria-labelledby="dn">
  <div class="card">
    <button class="x" id="dx" aria-label="Close">×</button>
    <div class="big" id="big"></div>
    <h2 id="dn"></h2>
    <p id="dk"></p>
    <button class="tg" id="dl" style="margin-bottom:14px">Download SVG in these settings</button>
    <a class="buy" href="${buyHref}">Get all ${icons.length}+ icons · $9.99</a>
  </div>
</div>
<footer>Preview only. Icons are original GRIT designs. Purchase includes the SVG files and a commercial licence.</footer>
<script>
const ICONS=${data};
const MOT=${JSON.stringify(MOTIONS)};
const $=id=>document.getElementById(id);
const grid=$('grid');
$('q').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase();let n=0;
  grid.querySelectorAll('.cell').forEach(c=>{const on=!q||c.dataset.l.includes(q)||c.dataset.n.includes(q);c.classList.toggle('hide',!on);if(on)n++});
  $('count').textContent=n+' of ${icons.length} icons'});
$('col').addEventListener('input',e=>document.documentElement.style.setProperty('--ic',e.target.value));
$('sw').addEventListener('input',e=>document.documentElement.style.setProperty('--sw',e.target.value));
$('mode').addEventListener('click',()=>{const h=document.body.classList.toggle('hover-mode');$('mode').textContent=h?'On hover':'On a loop';$('mode').setAttribute('aria-pressed',String(h))});
$('play').addEventListener('click',()=>{const p=document.body.classList.toggle('paused');$('play').textContent=p?'Play all':'Pause all';$('play').setAttribute('aria-pressed',String(!p))});
grid.addEventListener('click',e=>{const c=e.target.closest('.cell');if(!c)return;const ic=ICONS.find(i=>i.n===c.dataset.n);
  $('big').innerHTML='<svg class="ic mo-'+ic.m+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+ic.b+'</svg>';
  $('dn').textContent=ic.l;$('dk').textContent='Animation: '+ic.m;$('dlg').classList.add('on')});
$('dx').addEventListener('click',()=>$('dlg').classList.remove('on'));
let current=null;
grid.addEventListener('click',e=>{const c=e.target.closest('.cell');if(c)current=ICONS.find(i=>i.n===c.dataset.n)});
$('dl').addEventListener('click',()=>{if(!current)return;const col=$('col').value,sw=$('sw').value;
  const cls=/class="d"/.test(current.b)?'':'';const pl=current.b.replace(/class="d"/g,'class="d" pathLength="1"').replace(/class="m"/g,'class="m"');const svg='<svg xmlns="http://www.w3.org/2000/svg" class="ic mo-'+current.m+'" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="'+col+'" stroke-width="'+sw+'" stroke-linecap="round" stroke-linejoin="round">\n<style>'+MOT[current.m]+'\n@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>\n'+pl+'\n</svg>\n';
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));a.download=current.n+'.svg';a.click();});
$('dlg').addEventListener('click',e=>{if(e.target.id==='dlg')$('dlg').classList.remove('on')});
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('dlg').classList.remove('on')});
</script>
</body></html>
`;
}
