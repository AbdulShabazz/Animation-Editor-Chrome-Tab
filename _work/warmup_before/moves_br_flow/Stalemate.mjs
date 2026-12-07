// "Stalemate" on the feet. From OVER_UNDER: both wrestlers are locked chest to chest and neither can move the other.
// The whistle: both stop, the heads come up, the arms let go (A first, B a moment later), and both back away to their
// ends of the starting line, facing each other, in three steps; B walks back with the hands on the hips. Ends on STAND_OUT (frame 0 of
// StartNeutral).
// Calmed 2026-12-03 (no drive in and drive back before the whistle, no look to the referee, no shaking out of the arms,
// no head going back and forth on B's walk, no settle keys on the mark; three steps back per wrestler instead of four).
import { single, D } from '../../tools/dsl.mjs';
import { OU_A, OU_B } from '../ties/poses.mjs';
import { stand, walk, pair, footOf } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { back, hips, FREE } from './_b.mjs';

const foot = (p, s) => footOf(p, s).slice(0, 4);            // mat marks of the feet in the over-under tie
const AL = foot(OU_A, 'L'), AR = foot(OU_A, 'R'), BL = foot(OU_B, 'L'), BR = foot(OU_B, 'R');

// ---------------------------------------------------------------- A
const a = { at: [-38, -8], yaw: 0, L: AL, R: AR, f: 26 };
const A = [
  [0, OU_A],
  [12, OU_A],                                                                                  // locked; the whistle at 16
  [20, D(OU_A, { pel: [-2, 0, 77.5], pitch: 19, spine: 13, head: -8 })],                       // stops, head up
  // lets go: the right arm comes out from under B's arm, the left hand leaves the elbow
  [26, stand({ ...a, h: 82, pitch: 12, spine: 10, head: -6, hL: [30, 24, 112], hR: [28, -24, 106], ...FREE })],
  ...walk(a, back([
    { foot: 'L', to: [-85, 11], footYaw: 8, n: 16, h: 87,
      midPose: { pitch: 9, spine: 8, head: -6, hL: [22, 26, 106], hR: [18, -26, 100], ...FREE },
      pose: { pitch: 6, spine: 6, head: -5, hL: [12, 27, 100], hR: [9, -27, 96], ...FREE } },
    { foot: 'R', to: [-128, -11], footYaw: -8, n: 17, midPose: { head: -5 }, pose: { head: -5 } },
    { foot: 'L', to: [-128, 11], footYaw: 8, n: 16, at: [-128, 0] },
  ])),                                                                                          // a.f = 75
  [88, STAND_OUT_A],
];

// ---------------------------------------------------------------- B
const b = { at: [38, 8], yaw: 180, L: BL, R: BR, f: 29 };
const B = [
  [0, OU_B],
  [13, OU_B],
  [23, D(OU_B, { pel: [-2, 0, 77], pitch: 20, spine: 14, head: -10 })],
  [29, stand({ ...b, h: 82, pitch: 12, spine: 10, head: -8, hL: [28, 24, 106], hR: [30, -24, 112], ...FREE })],
  ...walk(b, back([
    { foot: 'L', to: [85, -11], footYaw: 188, n: 17, h: 87,
      midPose: { pitch: 9, spine: 8, head: -8, hL: [16, 24, 104], hR: [16, -24, 104], ...FREE },
      pose: { pitch: 5, head: -8, ...hips(86) } },
    // hands on the hips
    { foot: 'R', to: [128, 11], footYaw: 172, n: 17, midPose: { ...hips(88), head: -8, spine: 4 }, pose: { ...hips(87), head: -6, spine: 4 } },
    { foot: 'L', to: [128, -11], footYaw: 188, n: 16, at: [128, 0], midPose: { hL: [2, 24, 97], hR: [2, -24, 97] } },
  ])),                                                                                          // b.f = 79
  [88, STAND_OUT_B],
];

export default single({
  id: 'Stalemate', name: 'Stalemate on the feet', from: 'OVER_UNDER', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[8, 'Stalemate', 'event'], [16, 'Whistle', 'event'], [24, 'Break', 'event'], [75, 'Back on the line', 'event']],
});
