// Batting for the two games with their own rules: careful shots, each with its own movement. cricket.js swings the bat and flies the ball.
// a: aim, 0 is straight, + is the off side.
import { clip } from './rig.js';
import { CONTACT, drive, block, cut, pull, sweep, reverse, loft } from './moves.js';
const L = { grip: [1], loc: [0], pL: [.7, .1, .25], pR: [-.6, -.55, -.1], hip: [-.08, -.09, -.04], hipR: [.1, 0, 0], spine: [.20, -.08, 0], chest: [.14, -.28, 0], head: [.1, 1.2, 0], fL: [.21, 0, .05], fR: [-.19, 0, 0], tL: [0, .35], tR: [0, -.05], kL: [.25, 0, 1], kR: [-.15, 0, 1], bat: [-.24, 1.05, .20], dir: [-.60, .74, -.22], face: [.6, .6, 0] };
const rest = { ...L, hip: [-.02, -.10, -.05], hipR: [.12, .12, 0], spine: [.26, .10, 0], chest: [.20, .15, 0], bat: [-.05, .88, .31], dir: [-.13, -.98, .10], face: [1, 0, .1] };
const back = { fR: [-.38, 0, .05], hip: [-.17, -.03, .02], fL: [.10, .01, .08], tL: [.25, .35] };
const SHAPE = { drive, block, cut, pull, sweep, reverse, loft,
  // a push into a gap: a full stride, and the bat stops as soon as the ball is gone
  push: clip([[0, L], [.11, { bat: [-.06, .98, .36], dir: [-.55, -.78, .10], fL: [.40, .05, .16], chest: [.22, .05, 0] }],
    [CONTACT, { bat: [.17, .92, .43], dir: [-.08, -.98, .15], face: [1, 0, .1], fL: [.50, 0, .20], hip: [.15, -.16, .04], hipR: [.12, .25, 0], spine: [.30, .14, 0], chest: [.22, .32, 0] }],
    [.32, { bat: [.36, 1.00, .46], dir: [.34, -.90, .16], chest: [.16, .48, 0], tR: [.3, .1] }], [.85, { bat: [.35, .99, .45] }], [1.4, rest]]),
  // soft hands: the bat gives with the ball, so it drops dead at the feet
  drop: clip([[0, L], [.11, { bat: [-.02, .92, .38], dir: [-.40, -.88, .10], fL: [.30, .04, .12], hip: [.02, -.18, .02] }],
    [CONTACT, { bat: [.13, .84, .43], dir: [-.20, -.96, .14], face: [1, -.35, .1], fL: [.38, 0, .16], hip: [.08, -.24, .03], hipR: [.16, .15, 0], spine: [.40, .1, 0], chest: [.28, .18, 0] }],
    [.32, { bat: [-.02, .80, .36], dir: [-.10, -.98, .10], hip: [.03, -.27, .01] }], [.62, { bat: [-.02, .81, .36] }], [1.2, rest]]),
  // back and across, elbow high, for the ball that climbs
  backBlock: clip([[0, L], [.11, { ...back, bat: [-.06, 1.20, .34], dir: [-.45, -.80, .10], chest: [.10, 0, 0], spine: [.10, 0, 0] }],
    [CONTACT, { bat: [.06, 1.20, .40], dir: [-.16, -.98, .12], face: [1, -.25, .1], pL: [.9, .55, .3], chest: [.12, .20, 0], spine: [.12, .05, 0], hipR: [.04, .10, 0] }],
    [.36, { bat: [.02, 1.17, .38] }], [.85, { bat: [.02, 1.16, .38] }], [1.4, rest]]),
  // no shot at all: a stride across, the bat high out of the way, eyes on the ball
  leave: clip([[0, L], [.12, { fL: [.34, .04, .18], hip: [.06, -.13, .04], bat: [-.14, 1.32, .24], dir: [-.62, .76, -.16], chest: [.10, -.10, 0] }],
    [CONTACT, { fL: [.42, 0, .24], hip: [.11, -.16, .06], hipR: [.10, .20, 0], spine: [.20, .05, 0], chest: [.06, -.05, 0], bat: [-.10, 1.47, .24], dir: [-.50, .84, -.20], head: [.16, 1.0, 0] }],
    [.45, { bat: [-.11, 1.50, .22], dir: [-.42, .88, -.22], head: [.10, .2, 0] }], [.95, { bat: [-.11, 1.48, .22] }], [1.5, { ...rest, head: [.1, 1.2, 0] }]]),
  // the wrists turn over the ball and send it to the leg side
  flick: clip([[0, L], [.11, { bat: [-.10, 1.00, .36], dir: [-.76, -.55, .12], fL: [.32, .05, .04], chest: [.20, .05, 0] }],
    [CONTACT, { bat: [.14, .92, .42], dir: [.02, -.96, .24], face: [1, 0, -.25], fL: [.38, 0, .06], tL: [0, .7], hip: [.10, -.13, .02], hipR: [.10, .40, 0], spine: [.24, .15, 0], chest: [.18, .42, 0] }],
    [.29, { bat: [.34, 1.04, .30], dir: [.78, -.28, -.50], face: [-.1, .3, -.95], chest: [.10, .72, 0], hipR: [.06, .7, 0], tR: [.4, .4] }],
    [.44, { bat: [.30, 1.22, .10], dir: [.42, .40, -.81], face: [-.8, .3, -.5], chest: [.04, .88, 0], hipR: [.04, .85, 0], tR: [.6, .7] }], [.95, { bat: [.30, 1.20, .10] }], [1.5, { ...rest, tR: [.1, .2] }]]),
  // off the back foot, a small turn of the bat helps the ball on its way behind
  glance: clip([[0, L], [.11, { ...back, bat: [-.06, 1.04, .34], dir: [-.50, -.82, .10] }],
    [CONTACT, { bat: [.07, 1.00, .40], dir: [-.04, -.98, .16], face: [.7, 0, -.7], chest: [.18, .30, 0], hipR: [.08, .30, 0], spine: [.18, .1, 0] }],
    [.32, { bat: [.09, 1.04, .22], dir: [.12, -.84, -.52], face: [.1, .1, -1], chest: [.12, .62, 0], hipR: [.06, .55, 0] }], [.80, { bat: [.09, 1.05, .20], dir: [.14, -.80, -.58] }], [1.4, rest]]),
  // waits for it, then dabs down behind point
  late: clip([[0, { ...L, bat: [-.24, 1.24, .22], dir: [-.50, .84, -.1] }], [.12, { fR: [-.32, 0, .20], hip: [-.14, -.12, .06], bat: [-.22, 1.24, .40], dir: [-.35, .35, .80], chest: [.22, -.20, 0] }],
    [CONTACT, { bat: [-.02, 1.02, .46], dir: [.08, -.50, .86], face: [.35, .75, .4], chest: [.30, .05, 0], hip: [-.12, -.18, .08], spine: [.28, 0, 0] }],
    [.31, { bat: [-.16, .86, .50], dir: [-.52, -.52, .66], face: [-.2, .8, .5], chest: [.32, -.20, 0] }], [.52, { bat: [-.22, .84, .46], dir: [-.72, -.44, .52] }], [.9, { bat: [-.22, .85, .46] }], [1.5, rest]]),
  // a drive off the back foot: up on the toes, a short punch
  punch: clip([[0, L], [.11, { ...back, bat: [-.12, 1.16, .34], dir: [-.74, -.50, .10], chest: [.12, 0, 0], spine: [.08, 0, 0] }],
    [CONTACT, { bat: [.12, 1.12, .42], dir: [-.03, -.97, .20], face: [1, 0, .1], hip: [-.10, .01, .03], hipR: [.04, .30, 0], chest: [.10, .38, 0], tR: [.35, 0], fR: [-.36, .02, .05] }],
    [.30, { bat: [.36, 1.26, .42], dir: [.74, -.16, .16], face: [.3, -.9, 0], chest: [.04, .58, 0] }], [.44, { bat: [.38, 1.36, .38], dir: [.62, .74, .06] }], [.90, { bat: [.38, 1.34, .38] }], [1.5, { ...rest, fR: [-.19, 0, 0] }]]),
  // a drive that is stopped half way: it lifts the ball just over the near fielders
  chip: clip([[0, L], [.11, { bat: [-.12, 1.00, .36], dir: [-.80, -.42, .12], fL: [.38, .06, .06], chest: [.16, .05, 0] }],
    [CONTACT, { bat: [.16, .94, .45], dir: [.06, -.92, .36], face: [1, .35, 0], fL: [.46, 0, .08], hip: [.08, -.14, .02], hipR: [.06, .38, 0], spine: [.14, .15, 0], chest: [.10, .42, 0] }],
    [.32, { bat: [.42, 1.30, .42], dir: [.86, .38, .12], face: [.4, -.9, 0], chest: [.02, .62, 0], tR: [.4, .2] }], [.90, { bat: [.42, 1.31, .41] }], [1.5, rest]]),
};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// the same round buttons in the same places as on every other ground, and two more above them
const PADS = {
  test: [['drive', 'Drive', 'big y'], ['def', 'Defend', 'mid t'], ['push', 'Push', 'sm'], ['turn', 'Cut', 'sm2 p'], ['leave', 'Leave', 'sm3'], ['cross', 'Loft', 'sm4 p']],
  indoor: [['drive', 'Drive', 'big y'], ['drop', 'Drop', 'mid t'], ['push', 'Push', 'sm'], ['turn', 'Cut', 'sm2 p'], ['lift', 'Chip', 'sm3'], ['cross', 'Sweep', 'sm4 p']],
};
export function shots(own) {
  const hall = own === 'indoor', P = PADS[own];
  // the same button is a flick, a glance, a cut or a late cut: the aim decides
  const turn = (a) => a < -1.6 ? 'Glance' : a < 0 ? 'Flick' : a > 1.9 ? 'Late cut' : 'Cut', cross = (a) => !hall && Math.abs(a) < .5 ? 'Loft' : a < 0 ? 'Sweep' : 'Reverse';
  const real = (k, a) => k === 'cross' ? cross(a) === 'Loft' ? 'lift' : 'sweep' : k, short = (b) => b.bz < -6.3 || b.yc > .95;
  const api = {
    pad: P, keys: { smash: 0, drive: 1, tap: 2, trick: 3, cross: 5, last: 4 }, real, soft: (k) => k === 'def' || k === 'push' || k === 'drop' || k === 'leave',
    hint: [hall ? 'Drive hits hard. Push and Drop are soft, for a quick run.' : 'Defend, Push and Leave are safe. Drive scores runs.', 'Aim with the stick. The pink shots change with your aim.'],
    text(set, a) { set('turn', turn(a)); set('cross', cross(a)); },
    // how well the shot suits the ball: over 1 is easier to time
    ease: (k, a, b, they) => api.fit(k, a, b) * (hall ? they ? 1.25 : .85 : they ? 1.12 : .60),
    fit(k, a, b) {
      const x = b.xc, spin = b.sp < 15.2;
      if (k === 'def') return 1.35; if (k === 'drop') return 1.1; if (k === 'push') return (hall ? 1.1 : 1) * (short(b) ? .92 : 1); if (k === 'lift') return hall ? .9 : .80; if (k === 'sweep') return (spin ? .98 : .66) * (a > 0 ? .9 : 1) * (short(b) ? .85 : 1);
      if (k === 'turn') return a < 0 ? x < .14 ? 1.02 : x < .3 ? .84 : .62 : (x > .24 ? 1.02 : x > .08 ? .80 : .58) * (short(b) ? 1.08 : .94); return b.bz > -4.7 ? 1.04 : short(b) ? .78 : .86;
    },
    // in a Test the thin ones carry to the keeper and the slips: angle, height, speed
    nick: (b, rnd) => hall || rnd() > .62 ? null : b.sp < 15.2 ? [rnd(2.5, 3.1), rnd(.12, .40), rnd(11, 14)] : [rnd(2.45, 3.1), rnd(.07, .32), rnd(14, 19)],
    clip(k, a, b) { const s = short(b), n = turn(a); return SHAPE[k === 'def' ? s ? 'backBlock' : 'block' : k === 'turn' ? n === 'Glance' ? 'glance' : n === 'Flick' ? s ? 'pull' : 'flick' : n === 'Cut' ? 'cut' : 'late' : k === 'sweep' ? a < 0 ? 'sweep' : 'reverse' : k === 'lift' ? hall ? 'chip' : 'loft' : k === 'drive' ? s ? 'punch' : 'drive' : k]; },
    // how the ball leaves the bat: angle, height, speed. e: how well it was timed 1 to 3, pace: what the ball brings with it
    aim: (k, a) => k === 'turn' ? a < 0 ? clamp(a, -2.6, -.35) : clamp(a, .55, 2.6) : k === 'sweep' ? a < 0 ? clamp(a, -2.1, -.9) : clamp(a, .9, 2.1) : k === 'def' ? a * .4 : k === 'drive' || k === 'lift' ? clamp(a, -.95, .95) : clamp(a, -1.6, 1.6),
    // a thin edge: often when it was badly timed, now and then when the shot did not suit the ball
    edge: (k, q, a, b) => q === 1 ? k === 'def' || k === 'drop' ? .20 : k === 'push' ? .34 : .45 : q === 2 && !hall ? k === 'def' ? .02 : .045 + .20 * Math.max(0, 1.05 - api.fit(k, a, b)) : 0,
    fly(k, a, p, q, b, pace, ease, rnd) {
      const e = (x, y, z) => [0, x, y, z][q];
      if (k === 'def') return [-.35, e(2.2, 2.8, 3.2)]; if (k === 'drop') return [-.22, e(2.6, 3.2, 3.6) + 1.5 * p]; if (k === 'push') return [-.10, e(5, 7, 8) + 4.5 * p];
      if (k === 'turn') { const n = turn(a), s = n === 'Flick' && short(b), [v, w] = n === 'Glance' ? [9, 3] : n === 'Late cut' ? [9.5, 3] : s ? [17, 9] : n === 'Cut' ? [16, 10] : [14.5, 9]; return [q === 3 ? rnd(-.05, .02) : q === 2 ? rnd(-.03, .09) : rnd(.05, .34), ((v + w * p) * e(.55, .86, 1) + pace * (Math.abs(a) > 1.6 ? 1.3 : .8)) * ease]; }
      if (k === 'sweep') return [q === 3 ? rnd(-.05, .02) : q === 2 ? rnd(-.02, .14) : rnd(.25, .6), (15 + 9 * p) * e(.5, .84, 1) * ease];
      if (k === 'lift') return hall ? [q === 1 ? rnd(.8, 1.1) : rnd(.42, .52), (9.5 + 5 * p) * e(.65, .9, 1)] : null; return null;        // null: the drive and the big hit of the other grounds
    },
    name(k, a) { return k === 'def' ? 'SOLID!' : k === 'drop' ? 'SOFT HANDS!' : k === 'push' ? 'NUDGED!' : k === 'sweep' ? a < 0 ? 'SWEEP!' : 'REVERSE SWEEP!' : k === 'lift' ? hall ? 'CHIPPED!' : 'OVER THE TOP!' : k === 'turn' ? a < -1.6 ? 'LEG GLANCE!' : a < 0 ? api.pulled ? 'PULL SHOT!' : 'FLICK!' : a > 1.9 ? 'LATE CUT!' : 'SQUARE CUT!' : Math.abs(a) < .22 ? 'STRAIGHT DRIVE!' : a > 0 ? 'COVER DRIVE!' : 'ON DRIVE!'; },
    // the computer's batters think in smash, drive and tap: this turns it into the shot a careful batter would play
    think(k, a, b, four) {
      const u = Math.random(), wide = Math.abs(a) > .8, spin = b.sp < 15.2; if (four) return 'drive'; if (k === 'tap') return hall ? u < .7 ? 'push' : 'drop' : u < .4 ? 'def' : 'push';
      if (k === 'smash') return short(b) || wide ? 'turn' : hall ? u < .3 ? 'lift' : 'drive' : 'lift'; return wide ? spin && u < .3 ? 'sweep' : 'turn' : 'drive';
    },
    short,
  };
  document.head.insertAdjacentHTML('beforeend', `<style>#pad .sm3,#pad .sm4{width:33%;height:33%}#pad .sm3{right:37%;bottom:83%}#pad .sm4{right:0;bottom:95%}#pad .sm3 b,#pad .sm4 b{font-size:20px}#pad.six .mid b{font-size:clamp(21px,6.2vmin,26px)}#pad.six .long b{font-size:17px;white-space:normal}</style>`);
  return api;
}
