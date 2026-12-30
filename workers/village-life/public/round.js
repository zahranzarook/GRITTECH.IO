// Over or round the wicket: which side of the stumps the bowler runs in from. Every bowler here is right-handed, so
// "over" is the left side as the bowler sees it (the bowling arm next to the stumps) and "round" is the right side.
// The flight itself needs nothing special: physics.js starts the ball where the hand really is, a metre and a half
// further across, so the angle, the drift past the bat, the swing on top of it and leg before all follow from that.
export const OVER = 0, ROUND = 1;
export const runX = r => r ? -.82 : .62;           // where the bowler runs. + is the batter's off side
export const handX = r => r ? -.72 : .72;          // where the ball leaves the hand in a match between two phones
// Over the wicket the seam holds the ball in line after it lands, as it always has in this game. Round the wicket it keeps
// going with its angle, across a right-handed batter and past the off stump
export const seamHold = r => r ? 0 : -1.45;

// how used the batter is to the ball coming from one side: -1 always over, 1 always round. A change of angle is a little
// harder to time, and changing every ball soon stops helping
export function usedTo() {
  let e = -1; return { reset() { e = -1; }, get v() { return e; }, see(r) { const side = r ? 1 : -1, d = Math.abs(side - e) / 2; e += (side - e) * .22; return d; } };
}
// the computer's bowler tries the other side for a whole over, more often once the batter is set
export const tries = (r, level, set = .4) => Math.random() < (r ? .5 : level < 3 ? 0 : .12 + .22 * set) ? 1 - r : r;

const pic = x => `<svg viewBox="0 0 34 24" aria-hidden="true"><path d="M13 5v16M17 5v16M21 5v16" stroke="#1b1a2b" stroke-width="2.400" stroke-linecap="round"/><path d="M12 4h10" stroke="#1b1a2b" stroke-width="2"/><circle cx="${x}" cy="9" r="4" fill="#ee4630" stroke="#1b1a2b" stroke-width="2"/></svg>`;
export function sideButton(choose) {
  document.head.insertAdjacentHTML('beforeend', `<style>#rwB{position:absolute;right:calc(12px + var(--sr));bottom:calc(18px + clamp(196px,54vmin,250px) + var(--sb));zoom:.9;display:none;border:2.5px solid var(--ink);border-radius:13px;background:var(--cream);overflow:hidden;pointer-events:auto}#rwB.on{display:flex}
#rwB button{width:66px;height:50px;border:0;background:none;color:var(--ink);font:800 14px/1 Baloo;padding:3px 0 0;display:grid;justify-items:center;align-content:center;gap:1px;opacity:.62}#rwB button+button{border-left:2.5px solid var(--ink)}#rwB button[aria-pressed=true]{background:var(--y);opacity:1}#rwB svg{width:34px;height:24px}
@media(max-height:480px){#rwB{zoom:.84;bottom:calc(198px + var(--sb))}}
@media (min-width:900px) and (min-height:540px) and (min-aspect-ratio:1/1){#rwB{zoom:var(--g);right:calc(var(--gap) + var(--sr));bottom:calc(var(--gap) + 212px + var(--sb))}}
#hint.show~#rwB,.film #rwB{display:none}</style>`);
  document.getElementById('pad').insertAdjacentHTML('afterend', `<div id="rwB" class="game" role="group" aria-label="Side of the wicket"><button value="0" aria-label="Over the wicket, from the left">${pic(6)}Over</button><button value="1" aria-label="Round the wicket, from the right">${pic(28)}Round</button></div>`);
  const e = document.getElementById('rwB'); e.addEventListener('click', q => { const b = q.target.closest('button'); if (b) choose(+b.value); });
  return (on, r) => { e.classList.toggle('on', on); for (const b of e.children) b.setAttribute('aria-pressed', String(+b.value === r)); };
}
