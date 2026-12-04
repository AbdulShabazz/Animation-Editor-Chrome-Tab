// Clock expires on the mat (pin series and top / down): the period ends in the referee's position (TOP). Both are
// spent. A lets go, kneels up beside B with the hands on his hips and rests there before he pushes up off his knee and
// backs away to his end of the line with the hands on the hips. B sags between his shoulders, sits back on his heels
// with the hands on the thighs, then gets a foot up into a half kneel, stands up through one long stride onto his
// end with the hands on the hips, and turns about on that foot to face A. Both finish on STAND_OUT; the hands drop on the mark. A walks backward for the same
// reason as in OutOfBoundsTopDown.
// Calmed 2026-12-03 (no pre-whistle fidgets, no breathing in and out on the knees and the heels, no look over the
// shoulder, no settle key on the mark; level pitch, spine and head through the walks; B gets up into a half kneel,
// stands up through one long stride onto the mark and turns about on that foot: three steps).
import { single, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { stand, walk, pair, heelUp } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { hips, during, TOPFEET, toHand } from './_a.mjs';

const { AL, AR, AR0, BL } = TOPFEET;
const bent = { eL: null, eR: null };
const calm = (o = {}) => ({ pitch: 5, spine: 7, head: -4, ...o });

// ---------------------------------------------------------------- A: lets go, rests on the knee, backs to his end
const FLANK = O('spine_01', [3, -24, 1], { name: 'Right hand around the far side' });
const BACK = O('pelvis', [-4, -6, 15], { name: 'Right hand on the lower back' });
const kneel = { yaw: -14, L: AL, R: AR, kR: [1, 0, -0.8] };
const a = { at: [-24, 38], yaw: -10, L: AL, R: AR0, f: 37 };
const REST = stand({ ...kneel, at: [-10, 24], h: 56.5, pitch: 8, spine: 4, head: -12, hL: [2, 21, 65.5], hR: [2, -21, 65.5], eL: [-0.5, 1, 0.1], eR: [-0.5, -1, 0.1] });
const A = [
  [0, OA],
  // the whistle: the head drops on B's back, the grip opens
  [9, D(OA, { pel: [-1, 0, 54], pitch: 60, spine: 24, head: -8, hR: FLANK, hL: toHand([-6, 20], -14, [60, 32, 50]) }), 'inout'],
  // kneels up, right hand on B's back, left on his own thigh
  [14, stand({ ...kneel, at: [-9, 23.5], h: 56, pitch: 18, spine: 10, head: -14, hL: [16, 19, 58], hR: BACK, ...bent })],
  // hands to the hips, and rests there
  [20, REST],
  [25, REST],
  // leans on the knee and pushes up
  [31, stand({ at: [-15, 31], yaw: -12, h: 63.5, pitch: 34, spine: 16, head: -6, L: AL, R: heelUp(AR0, 50), kR: [1, 0, -0.6], hL: [31, 22, 55], hR: [22, -16, 58], ...bent })],
  [37, stand({ at: [-24, 38], yaw: -10, h: 79, pitch: 14, spine: 10, head: -4, L: AL, R: AR0, hL: [14, 24, 84], hR: [12, -24, 84] })],
  // three slow steps back with the hands on the hips
  ...during(walk(a, [
    { foot: 'L', to: [-92, 12], footYaw: 6, yaw: -6, n: 14, via: [-48, 57], pose: calm(), midPose: calm({ pitch: 7, hL: [8, 24, 92], hR: [8, -24, 92] }) },
    { foot: 'R', to: [-128, -11], footYaw: -8, yaw: -2, n: 14, via: [-93, -13], pose: calm(), midPose: calm() },
    { foot: 'L', to: [-128, 11], footYaw: 8, yaw: 0, n: 12, lift: 6, swing: 0, pose: calm({ pitch: 4, spine: 6 }), midPose: calm() },
  ]), 51, 71, p => hips(p)),                                                                     // on the mark at 77
  [90, STAND_OUT_A],
];

// ---------------------------------------------------------------- B: sags, sits back on the heels, gets up and walks off
const RUP = [58, -13, 14, -6];                                                 // the right foot stepped up in front: a half kneel
const b = { at: [24, -4], yaw: 0, L: BL, R: RUP, f: 36 };
/** walk() in which the planted foot turns with the body: a pivot on the spot (the ankle stays where it is, so it is no
 *  step) that keeps the angle to the body it had when the step began. */
const pivotWalk = (st, list) => list.flatMap(s => {
  const pl = s.foot === 'L' ? 'R' : 'L', P = st[pl], rel = P[3] - st.yaw, y1 = s.yaw ?? st.yaw, yM = (st.yaw + y1) / 2;
  st[pl] = [P[0], P[1], 14, y1 + rel];
  return walk(st, [{ ...s, midPose: { ...(s.midPose || {}), [pl]: [P[0], P[1], 14, yM + rel] } }]);
});
const B = [
  [0, OB],
  // the whistle: sags between the shoulders, head hanging
  [9, D(OB, { pel: [1, 0, 43.5], pitch: 86, spine: -9, head: -4 }), 'inout'],
  [13, D(OB, { pel: [-8, 0, 43], pitch: 70, spine: 8, head: -6, hL: [48, 22, 12], hR: [48, -22, 12], ...bent })],
  // sits back on the heels, a little to his right and clear of A's knee, hands on the thighs, and rests there
  [19, D(OB, { pel: [-26, -6, 35], pitch: 26, spine: 15, sbend: -4, head: -14, hL: [-15, 13, 33], hR: [-15, -23, 33], ...bent })],
  // up onto the knees, right foot up in front of him: a half kneel
  [28, D(OB, { pel: [-11, 0, 48], pitch: 40, spine: 13, head: -8, hL: [24, 21, 40], hR: [20, -20, 42], ...bent })],
  [32, stand({ at: [18, -2], yaw: 0, h: 49.5, pitch: 38, spine: 12, head: -10, L: BL, R: [26, -16, 23, -8, -35], kL: [1, 0.2, -0.8], kR: [1, -0.2, 0.3], hL: [26, 20, 40], hR: [24, -19, 46], ...bent })],
  [36, stand({ at: [24, -4], yaw: 0, h: 50, pitch: 38, spine: 14, head: -8, L: BL, R: RUP, kL: [1, 0.2, -0.8], hL: [27, 19, 40], hR: [36, -16, 52], ...bent })],
  ...during(pivotWalk(b, [
    // pushes up off the knee through one long stride: the left foot comes through onto its mark
    { foot: 'L', to: [128, -11], footYaw: -20, yaw: -30, n: 24, via: [58, 8], pose: calm(), midPose: { h: 72, pitch: 28, spine: 14, head: -4, hL: [16, 22, 72], hR: [28, -17, 66], ...bent } },
    // turns about to the right on the left foot; the right foot comes round onto its mark
    { foot: 'R', to: [128, 11], footYaw: -188, yaw: -180, n: 25, via: [106, -8], at: [128, 0], pose: calm({ hL: [3, 25, 92], hR: [3, -25, 92] }),
      midPose: calm({ hyaw: -12 }) },
  ]), 50, 78, p => hips(p)),                                                                     // on the mark at 85
  [90, STAND_OUT_B],
];

export default single({
  id: 'ClockExpiresTopDown', name: 'Clock expires on the mat: A lets go, both rest, get up and go to the ends of the line',
  from: 'TOP', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[5, 'Whistle', 'event'], [9, 'Break', 'event'], [36, 'Up', 'event'], [85, 'On the mark', 'event']],
});
