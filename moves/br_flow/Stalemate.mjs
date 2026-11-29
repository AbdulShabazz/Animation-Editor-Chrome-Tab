// "Stalemate" on the feet. From OVER_UNDER: both wrestlers are locked chest to chest and neither can move the other
// (A drives in, B gives and drives back). The whistle: both stop, the heads come up, the arms let go (A first, B a
// moment later), and both back away to their ends of the starting line, facing each other. A shakes the arms out and
// looks to the referee; B walks back with the hands on the hips and the head back, catching the breath.
// Ends on STAND_OUT (frame 0 of StartNeutral).
import { single, D } from '../../tools/dsl.mjs';
import { OU_A, OU_B } from '../ties/poses.mjs';
import { stand, walk, pair, footOf } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { outA, outB, back, hips, FREE } from './_b.mjs';

const foot = (p, s) => footOf(p, s).slice(0, 4);            // mat marks of the feet in the over-under tie
const AL = foot(OU_A, 'L'), AR = foot(OU_A, 'R'), BL = foot(OU_B, 'L'), BR = foot(OU_B, 'R');

// ---------------------------------------------------------------- A
const a = { at: [-38, -8], yaw: 0, L: AL, R: AR, f: 26 };
const A = [
  [0, OU_A],
  [6, D(OU_A, { pel: [2.5, 0, 74], pitch: 26, head: -16 })],                                   // drives in
  [12, D(OU_A, { pel: [-2, 0, 76], pitch: 22, head: -20 })],                           // is driven back
  [16, D(OU_A, { pel: [0.5, 0, 75] })],                                                        // whistle
  [20, D(OU_A, { pel: [-2, 0, 77.5], pitch: 19, spine: 13, head: -8, hyaw: -14 })],            // stops, head up
  // lets go: the right arm comes out from under B's arm, the left hand leaves the elbow
  [26, stand({ ...a, h: 82, pitch: 12, spine: 10, head: -6, hyaw: -8, hL: [30, 24, 112], hR: [28, -24, 106], ...FREE })],
  ...walk(a, back([
    { foot: 'L', to: [-78, 10], footYaw: 8, n: 13, h: 87,
      midPose: { pitch: 9, spine: 8, head: -6, hyaw: -12, hL: [22, 26, 106], hR: [18, -26, 100], ...FREE },
      pose: { pitch: 6, spine: 6, head: -5, hyaw: -16, hL: [12, 27, 100], hR: [9, -27, 96], ...FREE } },
    // shakes the arms out, looks to the referee
    { foot: 'R', to: [-106, -11], footYaw: -8, n: 13,
      midPose: { hyaw: -10, hL: [8, 27, 95], hR: [13, -27, 101], ...FREE },
      pose: { hyaw: -2, hL: [11, 27, 100], hR: [7, -27, 94], ...FREE } },
    { foot: 'L', to: [-128, 11], footYaw: 8, n: 12, midPose: { hL: [6, 26, 94], hR: [9, -26, 97], ...FREE }, pose: { head: -4 } },
    { foot: 'R', to: [-128, -11], footYaw: -8, n: 11 },
  ])),                                                                                          // a.f = 75
  [82, stand({ ...outA(), at: [-128, 1], spine: 6, head: -6, hL: [4, 25, 91], hR: [2, -25, 91] })],
  [88, STAND_OUT_A],
];

// ---------------------------------------------------------------- B
const b = { at: [38, 8], yaw: 180, L: BL, R: BR, f: 29 };
const B = [
  [0, OU_B],
  [7, D(OU_B, { pel: [-2.5, 0, 75.5], pitch: 22, head: -20 })],                                // gives
  [13, D(OU_B, { pel: [2, 0, 74], pitch: 26, head: -15 })],                                   // drives back
  [18, D(OU_B, { pel: [-0.5, 0, 75] })],
  [23, D(OU_B, { pel: [-2, 0, 77], pitch: 20, spine: 14, head: -10, hyaw: 12 })],
  [29, stand({ ...b, h: 82, pitch: 12, spine: 10, head: -8, hyaw: 6, hL: [28, 24, 106], hR: [30, -24, 112], ...FREE })],
  ...walk(b, back([
    { foot: 'L', to: [80, -10], footYaw: 188, n: 14, h: 87,
      midPose: { pitch: 9, spine: 8, head: -8, hL: [16, 24, 104], hR: [16, -24, 104], ...FREE },
      pose: { pitch: 5, head: -10, ...hips(86) } },
    // hands on the hips, head back, breathing
    { foot: 'R', to: [108, 11], footYaw: 172, n: 13, midPose: { ...hips(88), head: -14, spine: 2 }, pose: { ...hips(86), head: -16, spine: 0 } },
    { foot: 'L', to: [128, -11], footYaw: 188, n: 12, midPose: { ...hips(88), head: -10 }, pose: { ...hips(87), head: -5 } },
    { foot: 'R', to: [128, 11], footYaw: 172, n: 11, midPose: { hL: [2, 24, 97], hR: [2, -24, 97] } },
  ])),                                                                                          // b.f = 79
  [84, stand({ ...outB(), at: [128, -1], hL: [2, 25, 91], hR: [4, -25, 91] })],
  [88, STAND_OUT_B],
];

export default single({
  id: 'Stalemate', name: 'Stalemate on the feet', from: 'OVER_UNDER', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[8, 'Stalemate', 'event'], [16, 'Whistle', 'event'], [24, 'Break', 'event'], [75, 'Back on the line', 'event']],
});
