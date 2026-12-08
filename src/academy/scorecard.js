// Shareable score card for a finished program.
// - Portrait card (1080×1350): shown on the page, downloaded, and sent to apps through the phone's share sheet.
// - Wide card (1200×630): uploaded to the payments server, which gives each learner a share link whose preview
//   image is their card. Facebook, LinkedIn and X only accept links, so this is how the card appears there.
import { payApi } from '../pay.js';

const SITE = 'https://www.grittech.io/learn/';
const C = { lime: '#9BC45A', ink: '#EEF1EA', sub: '#A9B3A6' };

export function caption(c) {
  const tags = (c.hashtags || ['#LearningAI', '#GritTechIO']).join(' ');
  const invite = c.kind === 'paid'
    ? 'Worth every minute. Take it yourself at www.grittech.io.'
    : 'You can try it for FREE too!';
  return `I had fun learning and completing the "${c.title}" ${c.noun || 'program'} from www.grittech.io. ${invite}\n\n${tags}`;
}

const pathOf = id => [...document.querySelectorAll(`symbol#${id} path`)].map(p => p.getAttribute('d')).join(' ');
// Always load from this site: the media CDN doesn't allow other sites to read images, which would stop the
// browser from saving the card ("tainted" canvas).
const sameOrigin = src => { try { const u = new URL(src, location.href); return location.origin + u.pathname; } catch { return src; } };
const loadImg = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = sameOrigin(src); });
const toBlob = cv => new Promise(r => { try { cv.toBlob(r, 'image/png'); } catch { r(null); } });

function bg(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#171C18'); g.addColorStop(0.6, '#1F2820'); g.addColorStop(1, '#33452A');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(233,236,231,0.035)'; ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 54) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 54) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const glow = ctx.createRadialGradient(W * 0.75, H * 0.62, 20, W * 0.75, H * 0.62, Math.max(W, H) * 0.45);
  glow.addColorStop(0, 'rgba(155,196,90,0.16)'); glow.addColorStop(1, 'rgba(155,196,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
}
function coverImg(ctx, img, x, y, w, h, r) {
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.clip();
  if (img) ctx.drawImage(img, x, y, w, h); else { ctx.fillStyle = '#252A26'; ctx.fillRect(x, y, w, h); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(233,236,231,0.10)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.stroke();
}
function statBoxes(ctx, boxes, x, y, w, h, gap, big) {
  const bw = (w - gap * (boxes.length - 1)) / boxes.length;
  boxes.forEach(([k, v], i) => {
    const bx = x + i * (bw + gap);
    ctx.fillStyle = 'rgba(233,236,231,0.055)'; ctx.beginPath(); ctx.roundRect(bx, y, bw, h, 18); ctx.fill();
    ctx.strokeStyle = 'rgba(233,236,231,0.08)'; ctx.stroke();
    ctx.fillStyle = C.sub; ctx.font = `600 ${Math.round(big * 0.37)}px "JetBrains Mono", monospace`; ctx.fillText(k, bx + big * 0.48, y + h * 0.33);
    ctx.fillStyle = i === 0 ? C.lime : C.ink; ctx.font = `800 ${big}px Manrope, sans-serif`; ctx.fillText(v, bx + big * 0.48, y + h * 0.8);
  });
}
function badgeRow(ctx, badges, x, y, w, size, label) {
  const shown = badges.slice(0, 6), step = w / Math.max(shown.length, 1);
  shown.forEach((b, i) => {
    const cx = x + step * i + Math.min(step, size * 2.2) / 2, cy = y + size / 2;
    ctx.fillStyle = C.lime; ctx.beginPath(); ctx.arc(cx, cy, size / 2, 0, Math.PI * 2); ctx.fill();
    const d = pathOf(b.icon);
    if (d) {
      const s = size * 0.55;
      ctx.save(); ctx.translate(cx - s / 2, cy - s / 2); ctx.scale(s / 24, s / 24);
      ctx.strokeStyle = '#141914'; ctx.lineWidth = 1.9; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(new Path2D(d));
      ctx.restore();
    }
    if (label) { ctx.fillStyle = C.ink; ctx.font = `600 ${label}px Manrope, sans-serif`; ctx.textAlign = 'center'; ctx.fillText(b.name, cx, cy + size / 2 + label * 1.55); ctx.textAlign = 'left'; }
  });
}
function footer(ctx, W, H, M, scale, paid) {
  const logo = pathOf('grit-logo');
  if (logo) { ctx.save(); ctx.translate(M, H - M * 1.55); ctx.scale(scale / 1483, scale / 1483); ctx.fillStyle = C.ink; ctx.fill(new Path2D(logo), 'evenodd'); ctx.restore(); }
  const fy = H - M * 1.55 + scale * 0.2;
  ctx.fillStyle = C.sub; ctx.font = `500 ${Math.round(scale * 0.1)}px "JetBrains Mono", monospace`; ctx.fillText('GRIT TECHNOLOGIES, UAE', M + scale * 1.1, fy);
  ctx.textAlign = 'right'; ctx.fillStyle = C.ink; ctx.font = `700 ${Math.round(scale * 0.17)}px Manrope, sans-serif`;
  ctx.fillText(paid ? 'Take the program · grittech.io' : 'Try it free · grittech.io', W - M, fy); ctx.textAlign = 'left';
}

function drawPortrait(cv, d, cover) {
  const ctx = cv.getContext('2d'), W = 1080, H = 1350, M = 60; bg(ctx, W, H);
  const cw = W - M * 2, ch = Math.round(cw * 9 / 16); coverImg(ctx, cover, M, M, cw, ch, 30);
  let y = M + ch + 78;
  ctx.fillStyle = C.lime; ctx.font = '600 24px "JetBrains Mono", monospace'; ctx.fillText('PROGRAM COMPLETED', M, y);
  y += 74; ctx.fillStyle = C.ink; ctx.font = '800 72px Manrope, sans-serif'; ctx.fillText(d.course.title, M, y);
  y += 46; ctx.fillStyle = C.sub; ctx.font = '500 30px Manrope, sans-serif'; ctx.fillText(d.name ? `Completed by ${d.name}` : d.course.subtitle || '', M, y);
  y += 46; statBoxes(ctx, d.boxes, M, y, cw, 132, 20, 54);
  badgeRow(ctx, d.badges, M, y + 172, cw, 76, 19);
  footer(ctx, W, H, M, 150, d.course.kind === 'paid');
}
function drawWide(cv, d, cover) {
  const ctx = cv.getContext('2d'), W = 1200, H = 630, M = 48; bg(ctx, W, H);
  const cw = 520, ch = Math.round(cw * 9 / 16); coverImg(ctx, cover, W - M - cw, M + 10, cw, ch, 22);
  let y = M + 30;
  ctx.fillStyle = C.lime; ctx.font = '600 18px "JetBrains Mono", monospace'; ctx.fillText('PROGRAM COMPLETED', M, y);
  y += 58; ctx.fillStyle = C.ink; ctx.font = '800 50px Manrope, sans-serif'; ctx.fillText(d.course.title, M, y);
  y += 36; ctx.fillStyle = C.sub; ctx.font = '500 22px Manrope, sans-serif'; ctx.fillText(d.name ? `Completed by ${d.name}` : d.course.subtitle || '', M, y);
  y += 34; statBoxes(ctx, d.boxes, M, y, W - M * 3 - cw, 104, 12, 40);
  badgeRow(ctx, d.badges, W - M - cw, M + 10 + ch + 34, cw, 58, 14);
  footer(ctx, W, H, M, 120, d.course.kind === 'paid');
}

export function shareCard(canvas, { course: c, stats, xp, badges, name, onReady, beforeUpload }) {
  const d = { course: c, name, badges, boxes: [['SCORE', `${stats.score ?? 0}%`], ['XP EARNED', String(xp)], [`${(c.unit || 'Chapter').toUpperCase()}S`, `${stats.done}/${stats.total}`]] };
  const fileName = `GRIT-${c.title.replace(/[^A-Za-z0-9]+/g, '-')}-score-card.png`;
  const st = { blob: null, file: null, href: null, shareUrl: null };

  const ready = (async () => {
    await Promise.all(['800 80px Manrope', '600 30px Manrope', '500 24px "JetBrains Mono"'].map(f => document.fonts?.load(f).catch(() => {})));
    const cover = await loadImg(c.cover);
    drawPortrait(canvas, d, cover);
    st.blob = await toBlob(canvas);
    if (st.blob) { st.file = new File([st.blob], fileName, { type: 'image/png' }); st.href = URL.createObjectURL(st.blob); }
    onReady?.(st);
    // Upload the wide version for link previews (best effort; links fall back to the program page).
    const wide = document.createElement('canvas'); wide.width = 1200; wide.height = 630; drawWide(wide, d, cover);
    const wb = await toBlob(wide);
    if (!wb) return;
    for (let i = 0; i < 2 && !st.shareUrl; i++) {
      try {
        await beforeUpload?.();
        st.shareUrl = (await payApi(`/share?program=${encodeURIComponent(c.id)}`, { method: 'POST', raw: wb, headers: { 'content-type': 'image/png' } })).url;
      } catch (e) { if (e.status !== 403) break; await new Promise(r => setTimeout(r, 2500)); }
    }
  })();

  // Everything below runs straight from the click (no waiting first), so browsers allow the download,
  // the clipboard and the pop-up.
  const copy = text => { try { navigator.clipboard?.writeText(text); return !!navigator.clipboard; } catch { return false; } };
  function download() {
    if (!st.href) return false;
    const a = document.createElement('a'); a.href = st.href; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
    return true;
  }
  const canShareFile = () => !!(st.file && navigator.canShare?.({ files: [st.file] }));
  function nativeShare(text) {
    if (!canShareFile()) return false;
    navigator.share({ files: [st.file], text }).catch(() => {});
    return true;
  }
  // Phones and tablets only: their share menu lists Instagram. Computers have no Instagram app to share to.
  const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent) && matchMedia('(pointer: coarse)').matches);
  const paste = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘V' : 'Ctrl+V';
  function to(net, text, toast, hint = () => {}) {
    const enc = encodeURIComponent, link = st.shareUrl || SITE;
    if (net === 'instagram') {
      if (isPhone() && nativeShare(text)) { copy(text); return; }
      const ok = copy(text), dl = download();
      if (!dl) { toast('Your card is still being prepared. Try again in a moment.'); return; }
      const w = window.open('https://www.instagram.com/', '_blank');
      if (w) try { w.opener = null; } catch { /* */ }
      hint(`Card downloaded${ok ? ' and caption copied' : ''}. On Instagram, click <b>Create (+)</b>, choose the downloaded card, then paste the caption with <b>${paste}</b>.`);
      return;
    }
    if (net === 'whatsapp') {
      // WhatsApp takes the full message: caption plus the learner's link, which previews as their card.
      const msg = text.replace(/www\.grittech\.io/, 'www.grittech.io') + (st.shareUrl ? `\n\n${link}` : `\n\n${SITE}`);
      const w = window.open(`https://wa.me/?text=${enc(msg)}`, '_blank');
      if (w) try { w.opener = null; } catch { /* */ } else toast('Allow pop-ups for grittech.io to open WhatsApp.');
      return;
    }
    const ok = copy(text);
    const url = net === 'x' ? `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(link)}`
      : net === 'linkedin' ? `https://www.linkedin.com/sharing/share-offsite/?url=${enc(link)}`
        : `https://www.facebook.com/sharer/sharer.php?u=${enc(link)}&hashtag=${enc('#GritTechIO')}`;
    const win = window.open(url, '_blank', 'width=640,height=720');
    if (win) try { win.opener = null; } catch { /* */ }
    if (net === 'x') toast(st.shareUrl ? 'Your post and score card are ready in the X window.' : 'Your post is ready in the X window.');
    else hint(`${ok ? 'Caption copied.' : 'Copy the caption above.'} ${net === 'linkedin' ? 'LinkedIn' : 'Facebook'} doesn't let websites fill in your post, so click in the post box and press <b>${paste}</b> to paste it.${st.shareUrl ? ' Your score card shows as the preview.' : ''}`);
    if (!win) toast('Allow pop-ups for grittech.io to open the share window.');
  }
  return { ready, download, to, copy, nativeShare, canShareFile, state: st };
}
