// Shareable score card for a finished program: drawn on a canvas (1080×1350, the 4:5 size that fills a
// feed on Instagram, LinkedIn, Facebook and X), downloadable as a PNG, with share shortcuts per network.
const SITE = 'https://www.grittech.io/learn/';
const W = 1080, H = 1350;

export function caption(c) {
  const tags = (c.hashtags || ['#LearningAI', '#GritTechIO']).join(' ');
  return `I had fun learning and completing the "${c.title}" ${c.noun || 'program'} from www.grittech.io. You can try it for FREE too!\n\n${tags}`;
}

const pathOf = id => [...document.querySelectorAll(`symbol#${id} path`)].map(p => p.getAttribute('d')).join(' ');
const loadImg = src => new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
function rrect(x, ctx, l, t, w, h, r) { ctx.beginPath(); ctx.roundRect(l, t, w, h, r); return x; }

export function shareCard(canvas, { course: c, stats, xp, badges, name }) {
  const ctx = canvas.getContext('2d');
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const ready = (async () => {
    await Promise.all(['800 80px Manrope', '600 30px Manrope', '500 24px "JetBrains Mono"'].map(f => document.fonts?.load(f).catch(() => {})));
    const cover = await loadImg(c.cover || '');
    draw(cover);
  })();

  function draw(cover) {
    const lime = '#9BC45A', ink = '#EEF1EA', sub = '#A9B3A6';
    // background: matte graphite to olive, fine grid
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#171C18'); g.addColorStop(0.6, '#1F2820'); g.addColorStop(1, '#33452A');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(233,236,231,0.035)'; ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 54) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y <= H; y += 54) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const glow = ctx.createRadialGradient(W * 0.75, H * 0.62, 20, W * 0.75, H * 0.62, 520);
    glow.addColorStop(0, 'rgba(155,196,90,0.16)'); glow.addColorStop(1, 'rgba(155,196,90,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);

    // cover
    const M = 60, cw = W - M * 2, ch = Math.round(cw * 9 / 16);
    ctx.save(); rrect(0, ctx, M, M, cw, ch, 30); ctx.clip();
    if (cover) ctx.drawImage(cover, M, M, cw, ch); else { ctx.fillStyle = '#252A26'; ctx.fillRect(M, M, cw, ch); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(233,236,231,0.10)'; ctx.lineWidth = 2; rrect(0, ctx, M, M, cw, ch, 30); ctx.stroke();

    // headline
    let y = M + ch + 78;
    ctx.fillStyle = lime; ctx.font = '600 24px "JetBrains Mono", monospace';
    ctx.fillText('PROGRAM COMPLETED', M, y);
    y += 74;
    ctx.fillStyle = ink; ctx.font = '800 72px Manrope, sans-serif';
    ctx.fillText(c.title, M, y);
    y += 46;
    ctx.fillStyle = sub; ctx.font = '500 30px Manrope, sans-serif';
    ctx.fillText(name ? `Completed by ${name}` : c.subtitle || '', M, y);

    // stats
    y += 46;
    const boxes = [['SCORE', `${stats.score ?? 0}%`], ['XP EARNED', String(xp)], ['CHAPTERS', `${stats.done}/${stats.total}`]];
    const gap = 20, bw = (cw - gap * 2) / 3, bh = 132;
    boxes.forEach(([k, v], i) => {
      const x = M + i * (bw + gap);
      ctx.fillStyle = 'rgba(233,236,231,0.055)'; rrect(0, ctx, x, y, bw, bh, 22); ctx.fill();
      ctx.strokeStyle = 'rgba(233,236,231,0.08)'; ctx.stroke();
      ctx.fillStyle = sub; ctx.font = '600 20px "JetBrains Mono", monospace'; ctx.fillText(k, x + 26, y + 42);
      ctx.fillStyle = i === 0 ? lime : ink; ctx.font = '800 54px Manrope, sans-serif'; ctx.fillText(v, x + 26, y + 104);
    });

    // badges
    y += bh + 40;
    const shown = badges.slice(0, 6), bs = 76, step = cw / Math.max(shown.length, 1);
    shown.forEach((b, i) => {
      const cx = M + step * i + Math.min(step, 170) / 2, cy = y + bs / 2;
      ctx.fillStyle = lime; ctx.beginPath(); ctx.arc(cx, cy, bs / 2, 0, Math.PI * 2); ctx.fill();
      const d = pathOf(b.icon);
      if (d) {
        ctx.save(); ctx.translate(cx - 21, cy - 21); ctx.scale(42 / 24, 42 / 24);
        ctx.strokeStyle = '#141914'; ctx.lineWidth = 1.9; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(new Path2D(d));
        ctx.restore();
      }
      ctx.fillStyle = ink; ctx.font = '600 19px Manrope, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(b.name, cx, cy + bs / 2 + 30); ctx.textAlign = 'left';
    });

    // footer
    const logo = pathOf('grit-logo');
    if (logo) { ctx.save(); ctx.translate(M, H - 92); ctx.scale(150 / 1483, 150 / 1483); ctx.fillStyle = ink; ctx.fill(new Path2D(logo), 'evenodd'); ctx.restore(); }
    ctx.fillStyle = sub; ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText('ACADEMY', M + 166, H - 62);
    ctx.textAlign = 'right'; ctx.fillStyle = ink; ctx.font = '700 26px Manrope, sans-serif';
    ctx.fillText('Try it free · grittech.io', W - M, H - 62); ctx.textAlign = 'left';
  }

  const blob = () => ready.then(() => new Promise(r => canvas.toBlob(r, 'image/png')));
  const fileName = `GRIT-Academy-${c.title.replace(/[^A-Za-z0-9]+/g, '-')}-score-card.png`;
  async function download() {
    const b = await blob();
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = fileName;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const copy = t => navigator.clipboard?.writeText(t).then(() => true, () => false) ?? Promise.resolve(false);

  // Networks can't receive an image from a website link, so: open the network (synchronously, so the
  // popup isn't blocked), download the card and copy the caption for the learner to paste.
  async function to(net, text, toast) {
    const enc = encodeURIComponent;
    const urls = {
      linkedin: `https://www.linkedin.com/feed/?shareActive=true&text=${enc(text)}`,
      x: `https://twitter.com/intent/tweet?text=${enc(text)}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${enc(SITE)}`,
    };
    if (net === 'instagram') {
      // Phones: the system share sheet can hand the image straight to Instagram.
      const b = await blob(), file = new File([b], fileName, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        await copy(text);
        try { await navigator.share({ files: [file], text }); } catch { /* cancelled */ }
        return;
      }
      await download(); const ok = await copy(text);
      toast(`Card downloaded${ok ? ' and caption copied' : ''}. Post it from the Instagram app.`);
      return;
    }
    const win = window.open(urls[net], '_blank', 'noopener,width=680,height=720');
    await download(); const ok = await copy(text);
    toast(`Card downloaded${ok ? ' and caption copied' : ''}. Attach the image${net === 'facebook' ? ' and paste the caption' : ''} in the ${net === 'x' ? 'X' : net === 'linkedin' ? 'LinkedIn' : 'Facebook'} window.`);
    if (!win) toast('Allow pop-ups for grittech.io to open the share window.');
  }
  return { download, to, ready };
}
