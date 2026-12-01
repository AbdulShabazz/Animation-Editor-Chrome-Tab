// Warm-up before the match: each wrestler loosens up on his own end of the starting line (STAND_OUT to STAND_OUT).
// Both stay on their marks. They shift from foot to foot and now and then bob the head from side to side, shake out
// the arms, and lift and shake out each leg in turn; the chest rises and falls with the breath throughout.
// To look alive the motion is never regular: the shifts and bobs come at uneven intervals and with uneven size, a
// shake starts big and dies down, a leg is lifted knee first and set down toes first, and the weight settles after.
// The two wrestlers do the same things in a different order and at different times, so they never move in unison:
// A shifts and bobs first, shakes out the arms, then the right leg and the left; B starts with the left leg and the
// right, shakes out the arms while A does his legs, and ends shifting and bobbing.
import { single } from '../../tools/dsl.mjs';
import { stand, pair, heelUp } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { FEET } from './_a.mjs';

const loose = { eL: [-0.8, 0.5, -0.2], eR: [-0.8, -0.5, -0.2] };
const r1 = v => +v.toFixed(1);

/**
 * Keys [[frame, pose, ease], ...] of one wrestler warming up on his mark.
 *   mark, yaw, feet   where he stands (feet: ankles in pair space, as FEET gives them)
 *   plan              the parts in time order:
 *                       { shift: [[frame, side, bob, amount], ...] }  weight over a foot (1 = his left, 0 = centred),
 *                                                                       with a bob of the head to a side (0 = none)
 *                       { arms: frame, n }                              shake out the arms from that frame
 *                       { leg: side, at: frame }                        lift and shake out a leg (1 = left)
 */
function athlete({ mark, yaw, feet, plan, start, end, last = 90 }) {
  const fwd = Math.cos(yaw * Math.PI / 180), keys = [[0, start]];
  // breathing: the chest lifts and the shoulders rise a little with each breath (about 1.4 s)
  const breath = f => { const s = (1 - Math.cos(2 * Math.PI * f / 42)) / 2; return { spine: r1(4 - 2.5 * s), sh: r1(2.5 * s) }; };
  const add = (f, o, ease) => {
    const b = breath(f), { shL = 0, shR = 0, ...rest } = o;
    keys.push([f, stand({ at: mark, yaw, L: feet.L, R: feet.R, h: 89.5, spine: b.spine, ...loose, ...rest, shL: r1(shL + b.sh), shR: r1(shR + b.sh) }), ease]);
  };
  /** weight over one foot (1 = left): the pelvis moves over it, that hip rises, the shoulders turn against it, the other heel peels */
  const over = (side, amt = 1) => {
    if (!side) return {};
    const f = side > 0 ? feet.L : feet.R, other = side > 0 ? 'R' : 'L';
    return { at: [mark[0], r1(0.36 * amt * f[1])], roll: r1(2.5 * side * amt), stw: r1(-2 * side * amt), h: 89, [other]: heelUp(feet[other], r1(11 * amt)) };
  };
  /** a bob of the head toward one shoulder (1 = left), turned a little the same way */
  const bob = (side, amt = 1) => (side ? { htilt: r1(20 * side * amt), hyaw: r1(7 * side * amt), head: -6 } : {});

  for (const part of plan) {
    if (part.shift) for (const [f, side, b, amt = 1] of part.shift) add(f, { ...over(side, amt), ...bob(b, amt) }, 'inout');
    if (part.arms !== undefined) {
      const f0 = part.arms, n = part.n || 7;
      add(f0 - 3, { shL: 9, shR: 9, hL: [6, 29, 92], hR: [6, -29, 92], head: -10 }, 'out');           // a shrug, the arms come loose
      for (let k = 0; k < n; k++) {                                                                   // the hands flap, the shake dies down
        const ph = k % 2 ? -1 : 1, a = 1 - 0.55 * k / (n - 1);
        add(f0 + 2 * k, { h: r1(88.8 + 0.6 * (k % 2)), pitch: 3, head: -10, hL: [5, 28, r1(89.5 + 6 * a * ph)], hR: [4, -28, r1(89.5 - 6 * a * ph)],
          wL: [r1(34 * a * ph), 0, 0], wR: [r1(-34 * a * ph), 0, 0], shL: ph > 0 ? r1(8 * a) : 1, shR: ph > 0 ? 1 : r1(8 * a) });
      }
    }
    if (part.leg) {
      const side = part.leg, f0 = part.at, key = side > 0 ? 'L' : 'R', ft = feet[key], on = feet[side > 0 ? 'R' : 'L'];
      const up = (dz, pitch, dx) => ({ [key]: [r1(ft[0] + dx * fwd), ft[1], r1(ft[2] + dz), ft[3], pitch] });
      const oneLeg = { at: [mark[0], r1(0.72 * on[1])], roll: r1(-3 * side), h: 88.5, head: -14, hL: [6, 31, 92], hR: [6, -31, 92] };
      add(f0, { ...over(-side), head: -12, hL: [6, 30, 92], hR: [6, -30, 92] }, 'inout');               // weight onto the other foot
      add(f0 + 3, { ...oneLeg, ...up(16, -12, 8) }, 'out');                                            // the knee comes up first
      [1, -1, 1, -1].forEach((ph, k) => {                                                              // shaken out from the ankle, dying down
        const a = 1 - 0.18 * k;
        add(f0 + 5 + 2 * k, { ...oneLeg, ...up(r1(12 + 3 * a * ph), r1(-26 * a * ph), 6) });
      });
      add(f0 + 14, { ...over(-side, 0.5), head: -8 }, 'in');                                           // set down toes first, where it was
    }
  }
  keys.push([last, end, 'inout']);
  keys.sort((x, y) => x[0] - y[0]);
  keys.forEach((k, i) => { if (i && k[0] === keys[i - 1][0]) throw new Error(`Warmup: two keys on frame ${k[0]}`); });
  return keys;
}

const A = athlete({
  mark: [-128, 0], yaw: 0, feet: FEET.SA, start: STAND_OUT_A, end: STAND_OUT_A,
  plan: [
    { shift: [[5, 1, 1], [11, -1, -1, 0.9], [16, 1, 1, 0.7], [21, 0, 0]] },
    { arms: 25, n: 7 },                                   // 22 to 37
    { shift: [[40, 0, -1, 0.8]] },
    { leg: -1, at: 43 },                                  // the right leg, 43 to 57
    { shift: [[60, 0, 1, 0.6]] },
    { leg: 1, at: 62 },                                   // the left leg, 62 to 76
    { shift: [[79, 1, -1, 0.7], [84, -1, 1, 0.5]] },
  ],
});
const B = athlete({
  mark: [128, 0], yaw: 180, feet: FEET.SB, start: STAND_OUT_B, end: STAND_OUT_B,
  plan: [
    { leg: 1, at: 3 },                                    // the left leg, 3 to 17
    { leg: -1, at: 20 },                                  // the right leg, 20 to 34
    { arms: 40, n: 7 },                                   // 37 to 52, while A shakes out his legs
    { shift: [[56, 1, 1], [62, -1, -1, 0.8], [68, 1, 1, 0.6], [74, -1, 0, 0.7], [80, 0, -1, 0.6], [85, 1, 1, 0.4]] },
  ],
});

export default single({
  id: 'Warmup', name: 'Warm-up on the two ends of the line',
  from: 'STAND_OUT', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[3, 'Shake out legs', 'event'], [25, 'Shake out arms', 'event'], [40, 'Shake out arms', 'event'], [43, 'Shake out legs', 'event']],
});
