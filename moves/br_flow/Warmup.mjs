// Warm-up before the match: each wrestler loosens up on his own end of the starting line (STAND_OUT to STAND_OUT).
// Both stay on their marks. Each shakes out the arms, and lifts and shakes out each leg in turn; between the parts
// he stands still on the mark. A shake starts big and dies down; a leg is lifted knee first and set down where it was.
// The two wrestlers do the same things in a different order: A shakes out the arms, then the right leg and the left;
// B starts with the left leg and the right, and shakes out the arms while A does his legs.
// Calmed 2026-12-03 (no shifting from foot to foot, no head bobs, no breathing of the chest and the shoulders, no
// shrug before the arms; the shakes are kept from the automatic thinning with calm.keep, since they are the warm-up).
import { single } from '../../tools/dsl.mjs';
import { stand, pair, heelUp } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { FEET } from './_a.mjs';

const loose = { eL: [-0.8, 0.5, -0.2], eR: [-0.8, -0.5, -0.2] };
const r1 = v => +v.toFixed(1);

/**
 * Keys [[frame, pose, ease], ...] of one wrestler warming up on his mark, and the frames of his shakes (shake).
 *   mark, yaw, feet   where he stands (feet: ankles in pair space, as FEET gives them)
 *   plan              the parts in time order:
 *                       { arms: frame, n }                              shake out the arms from that frame
 *                       { leg: side, at: frame }                        lift and shake out a leg (1 = left)
 *   start             his pose on the mark (STAND_OUT); he stands in it before and after each part
 */
function athlete({ mark, yaw, feet, plan, start, last = 90 }) {
  const fwd = Math.cos(yaw * Math.PI / 180), keys = [[0, start]], shake = [];
  const add = (f, o, ease) => keys.push([f, stand({ at: mark, yaw, L: feet.L, R: feet.R, h: 89.5, spine: 4, ...loose, ...o }), ease]);
  const rest = (f, ease) => { if (!keys.some(k => k[0] === f)) keys.push([f, start, ease]); };
  /** weight over one foot (1 = left): the pelvis moves over it, that hip rises, the shoulders turn against it, the other heel peels */
  const over = (side, amt = 1) => {
    const f = side > 0 ? feet.L : feet.R, other = side > 0 ? 'R' : 'L';
    return { at: [mark[0], r1(0.36 * amt * f[1])], roll: r1(2.5 * side * amt), stw: r1(-2 * side * amt), h: 89, [other]: heelUp(feet[other], r1(11 * amt)) };
  };

  for (const part of plan) {
    if (part.arms !== undefined) {
      const f0 = part.arms, n = part.n || 7;
      rest(f0 - 3);
      for (let k = 0; k < n; k++) {                                                                   // the hands flap, the shake dies down
        const ph = k % 2 ? -1 : 1, a = 1 - 0.55 * k / (n - 1);
        add(f0 + 2 * k, { h: r1(88.8 + 0.6 * (k % 2)), pitch: 3, head: -10, hL: [5, 28, r1(89.5 + 6 * a * ph)], hR: [4, -28, r1(89.5 - 6 * a * ph)],
          wL: [r1(34 * a * ph), 0, 0], wR: [r1(-34 * a * ph), 0, 0], shL: ph > 0 ? r1(8 * a) : 1, shR: ph > 0 ? 1 : r1(8 * a) });
        shake.push(f0 + 2 * k);
      }
      rest(f0 + 2 * (n - 1) + 4, 'inout');                                                            // the arms hang again
    }
    if (part.leg) {
      const side = part.leg, f0 = part.at, key = side > 0 ? 'L' : 'R', ft = feet[key], on = feet[side > 0 ? 'R' : 'L'];
      const up = (dz, pitch, dx) => ({ [key]: [r1(ft[0] + dx * fwd), ft[1], r1(ft[2] + dz), ft[3], pitch] });
      const oneLeg = { at: [mark[0], r1(0.72 * on[1])], roll: r1(-3 * side), h: 88.5, head: -12, hL: [6, 31, 92], hR: [6, -31, 92] };
      add(f0, { ...over(-side), head: -12, hL: [6, 30, 92], hR: [6, -30, 92] }, 'inout');               // weight onto the other foot
      add(f0 + 3, { ...oneLeg, ...up(16, -12, 8) }, 'out');                                            // the knee comes up first
      shake.push(f0 + 3);
      [1, -1, 1, -1].forEach((ph, k) => {                                                              // shaken out from the ankle, dying down
        const a = 1 - 0.18 * k;
        add(f0 + 5 + 2 * k, { ...oneLeg, ...up(r1(12 + 3 * a * ph), r1(-26 * a * ph), 6) });
        shake.push(f0 + 5 + 2 * k);
      });
      rest(f0 + 14, 'in');                                                                             // set down where it was
    }
  }
  keys.push([last, start, 'inout']);
  keys.sort((x, y) => x[0] - y[0]);
  keys.forEach((k, i) => { if (i && k[0] === keys[i - 1][0]) throw new Error(`Warmup: two keys on frame ${k[0]}`); });
  return { keys, shake };
}

const A = athlete({
  mark: [-128, 0], yaw: 0, feet: FEET.SA, start: STAND_OUT_A,
  plan: [
    { arms: 25, n: 7 },                                   // 25 to 37
    { leg: -1, at: 43 },                                  // the right leg, 43 to 57
    { leg: 1, at: 62 },                                   // the left leg, 62 to 76
  ],
});
const B = athlete({
  mark: [128, 0], yaw: 180, feet: FEET.SB, start: STAND_OUT_B,
  plan: [
    { leg: 1, at: 3 },                                    // the left leg, 3 to 17
    { leg: -1, at: 20 },                                  // the right leg, 20 to 34
    { arms: 40, n: 7 },                                   // 40 to 52, while A shakes out his legs
  ],
});

export default single({
  id: 'Warmup', name: 'Warm-up on the two ends of the line',
  from: 'STAND_OUT', to: 'STAND_OUT',
  keys: pair(A.keys, B.keys),
  calm: { keep: [...new Set([...A.shake, ...B.shake])].sort((x, y) => x - y) },
  marks: [[3, 'Shake out legs', 'event'], [25, 'Shake out arms', 'event'], [40, 'Shake out arms', 'event'], [43, 'Shake out legs', 'event']],
});
