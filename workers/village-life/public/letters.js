// Safari and the iPhone app ignore textAlign and the width limit for Sinhala and other joined scripts on a canvas, so a sign would run off its board.
// Such text is placed and narrowed here instead. Latin text goes straight through.
const P = CanvasRenderingContext2D.prototype, JOINED = /[\u0590-\u109f\u1780-\u17ff]/;
for (const name of ['fillText', 'strokeText']) {
  const draw = P[name];
  P[name] = function (t, x, y, max) {
    if (!JOINED.test(t)) return max === undefined ? draw.call(this, t, x, y) : draw.call(this, t, x, y, max);
    const align = this.textAlign, w = this.measureText(t).width, k = max < w ? max / w : 1, part = align === 'center' ? .5 : align === 'right' || align === 'end' ? 1 : 0;
    this.save(); this.translate(x - w * k * part, y); this.scale(k, 1); this.textAlign = 'left'; draw.call(this, t, 0, 0); this.restore();
  };
}
