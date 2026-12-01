// "Stalemate" on the mat. From FRONTHEAD: A holds the front headlock, B is on hands and knees with the hands on A's
// legs; A sinks the weight, B circles under it, nothing moves. The whistle: both stop, A lets go of the head and of the
// arm, hinges up off B and backs away two steps. B lets go of the legs, pushes off the mat to a kneel, steps the left
// foot up, stands and backs away. Ends on STAND_OUT (frame 0 of StartNeutral).
import { single, D } from '../../tools/dsl.mjs';
import { FA, FB, FB0 } from '../../tools/poses_base.mjs';
import { stand, walk, pair, footOf, flatOf, heelUp } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { outA, outB, back, hips, hw, FREE } from './_b.mjs';

// ---------------------------------------------------------------- A (top)
// sprawled feet of FA (heels up 40 degrees) and the flat ankles they come down to (the balls stay where they are)
const AL = footOf(FA, 'L'), AR = footOf(FA, 'R');
const AL0 = [-106.45, 24.2, 14, 12], AR0 = [-112.45, -24.2, 14, -12];
const a = { at: [-109, 0], yaw: 0, L: AL0, R: AR0, f: 45 };
const A = [
  [0, FA],
  [5, D(FA, { pel: [1, 0, 56.5], pitch: 68, spine: 24, head: -36 })],                           // sinks the weight
  [10, D(FA, { pel: [-1, 1.5, 58.5], pitch: 65, stw: -4 })],
  [13, D(FA, { head: -34 })],                                                                   // whistle (12)
  [17, D(FA, { pel: [-2, 0, 59.5], pitch: 63, spine: 18, head: -26 })],                         // stops, head up
  // lets go of the head and the arm: the hands come out beside B's head
  [22, D(FA, { pel: [-8, 0, 62], pitch: 56, spine: 16, head: -22, hL: [24, 27, 56], hR: [22, -27, 52], ...FREE })],
  // hinges back off B: hips back over the feet, heels coming down
  [29, stand({ at: [-92, 0], h: 72, pitch: 46, spine: 14, head: -16, L: heelUp(AL0, 18), R: heelUp(AR0, 18), kL: [1, 0.5, 0], kR: [1, -0.5, 0],
    hL: [20, 25, 66], hR: [18, -25, 62], ...FREE })],
  [37, stand({ at: [-104, 0], h: 83, pitch: 22, spine: 10, head: -10, L: AL0, R: AR0, hL: [14, 26, 84], hR: [12, -26, 82], ...FREE })],
  [45, stand({ ...a, h: 88, pitch: 5, spine: 6, head: 2, hL: [6, 27, 92], hR: [5, -27, 91] })],  // up, looks down at B
  ...walk(a, back([
    { foot: 'R', to: [-128, -11], footYaw: -8, n: 12, pose: { head: 2 } },
    { foot: 'L', to: [-128, 11], footYaw: 8, n: 12, at: [-128, 0], pose: { head: 0, ...hips(88) }, midPose: { hL: [2, 23, 95], hR: [2, -23, 95] } },
  ])),                                                                                          // a.f = 69
  // waits with the hands on the hips, breathing, while B gets up
  [76, stand({ ...outA(), at: [-128, 1], spine: 7, head: 0, ...hips() })],
  [83, stand({ ...outA(), at: [-128, 0.5], spine: 3, head: -5, hL: [1, 23, 97], hR: [1, -23, 97] })],
  [88, STAND_OUT_A],
];

// ---------------------------------------------------------------- B (bottom)
// B starts on the game's FRONTHEAD (FB0: at x = 52, reaching for A's knees; 2026-12-01) and stays there through the stalemate:
// the hands keep FB0's grips on A's legs until the release. Kneeling ankles of FB and the flat ankles they stand up onto.
const BLk = footOf(FB, 'L'), BRk = footOf(FB, 'R'), BR0 = flatOf(BRk);
const KN = { kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] }, fb = { at: [52, 0], yaw: 180 };
const BLup = [60, -19, 14, 195];                                                                 // left foot stepped up
const b = { at: [83, -3], yaw: 180, L: BLup, R: BR0, f: 57 };
const B = [
  [0, FB0],
  [5, D(FB0, { pel: [0, 3, 46], roll: 4, head: -4 })],                                          // circles under the weight
  [10, D(FB0, { pel: [0, -2, 48], roll: -3, spine: 17 })],
  [14, D(FB0, { head: -10 })],
  [18, D(FB0, { spine: 10, head: -18 })],                                                       // stops
  // lets go of the legs: hands to the mat under the shoulders
  [23, D(FB, { pel: [0, 0, 45], pitch: 84, spine: 4, head: -16, hL: hw(fb, [10, -18, 8]), hR: hw(fb, [10, 18, 8]), ...FREE })],
  // pushes off the mat and back over the knees
  [30, stand({ at: [56, 0], yaw: 180, h: 44, pitch: 52, spine: 12, head: -14, L: BLk, R: BRk, ...KN, hL: hw(fb, [12, -19, 22]), hR: hw(fb, [12, 19, 22]), ...FREE })],
  [37, stand({ at: [66, 0], yaw: 180, h: 44, pitch: 14, spine: 10, head: -8, L: BLk, R: BRk, ...KN, hL: [12, 20, 46], hR: [12, -20, 46], ...FREE })],
  // left foot steps up beside the right knee
  [41, stand({ at: [67, 2], yaw: 180, h: 45, pitch: 18, spine: 11, head: -7, L: [75, -18, 21, 194, -35], R: BRk, kL: [1, 0.25, 0.1], kR: [1, -0.2, -0.8],
    hL: [18, 20, 50], hR: [11, -21, 48], ...FREE })],
  [44, stand({ at: [68, 3], yaw: 180, h: 46, pitch: 24, spine: 12, head: -6, L: BLup, R: BRk, kL: [1, 0.25, 0.3], kR: [1, -0.2, -0.8],
    hL: [26, 19, 52], hR: [10, -22, 50], ...FREE })],
  // pushes up over the left foot, the right foot rolls onto its toes
  [51, stand({ at: [67, -3], yaw: 180, h: 66, pitch: 34, spine: 14, head: -8, L: BLup, R: heelUp(BR0, 55), kL: [1, 0.25, 0.2],
    hL: [26, 20, 62], hR: [12, -24, 66], ...FREE })],
  [57, stand({ ...b, h: 84, pitch: 8, spine: 6, head: -6, hL: [8, 26, 90], hR: [6, -26, 88] })],
  ...walk(b, back([
    { foot: 'L', to: [128, -11], footYaw: 188, n: 13, pose: { head: -8 } },
    { foot: 'R', to: [128, 11], footYaw: 172, n: 11, at: [128, 0] },
  ])),                                                                                          // b.f = 81
  [88, STAND_OUT_B],
];

export default single({
  id: 'StalemateMat', name: 'Stalemate on the mat', from: 'FRONTHEAD', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[5, 'Stalemate', 'event'], [12, 'Whistle', 'event'], [20, 'Break', 'event'], [57, 'Both up', 'event']],
});
