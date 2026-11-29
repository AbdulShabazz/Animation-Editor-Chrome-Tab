// Clock expires on the mat (pin series and top / down): the period ends in the referee's position (TOP). Both are
// spent. A lets go, kneels up beside B with the hands on his hips and takes a breath at the ceiling before he pushes up
// off his knee and backs away to his end of the line with the hands on the hips, with a look over the shoulder at his
// corner. B sags between his shoulders, sits back on his heels with the hands on the thighs and breathes, then gets a
// foot under him, stands and walks to his end with the hands on the hips, where he turns about to face A. Both finish
// on STAND_OUT; the hands drop on the mark. A walks backward for the same reason as in OutOfBoundsTopDown.
import { single, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { stand, walk, pair, heelUp } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { hips, during, TOPFEET, toHand } from './_a.mjs';

const { AL, AR, AR0, BL } = TOPFEET;
const bent = { eL: null, eR: null };

// ---------------------------------------------------------------- A: lets go, a breath on the knee, backs to his end
const FLANK = O('spine_01', [3, -24, 1], { name: 'Right hand around the far side' });
const BACK = O('pelvis', [-4, -6, 15], { name: 'Right hand on the lower back' });
const kneel = { yaw: -14, L: AL, R: AR, kR: [1, 0, -0.8] };
const a = { at: [-24, 38], yaw: -10, L: AL, R: AR0, f: 37 };
const A = [
  [0, OA],
  [4, D(OA, { pel: [0.5, 0, 54.4], head: -36 })],
  // the whistle: the head drops on B's back, the grip opens
  [9, D(OA, { pel: [-1, 0, 54], pitch: 60, spine: 24, head: -8, hR: FLANK, hL: toHand([-6, 20], -14, [60, 32, 50]) })],
  // kneels up, right hand on B's back, left on his own thigh
  [14, stand({ ...kneel, at: [-9, 23.5], h: 56, pitch: 18, spine: 10, head: -14, hL: [16, 19, 58], hR: BACK, ...bent })],
  // hands to the hips, chest open, looks up: breathes in
  [20, stand({ ...kneel, at: [-10, 24], h: 56.5, pitch: 5, spine: -1, head: -26, shL: 8, shR: 8, hL: [2, 21, 65.5], hR: [2, -21, 65.5], eL: [-0.5, 1, 0.1], eR: [-0.5, -1, 0.1] })],
  [26, stand({ ...kneel, at: [-9, 23.5], h: 56, pitch: 22, spine: 16, head: -2, hL: [22, 20, 56], hR: [3, -21, 65], eL: null, eR: [-0.5, -1, 0.1] })],   // and out
  // leans on the knee and pushes up
  [31, stand({ at: [-15, 31], yaw: -12, h: 63.5, pitch: 34, spine: 16, head: -6, L: AL, R: heelUp(AR0, 50), kR: [1, 0, -0.6], hL: [31, 22, 55], hR: [22, -16, 58], ...bent })],
  [37, stand({ at: [-24, 38], yaw: -10, h: 79, pitch: 14, spine: 10, head: 0, L: AL, R: AR0, hL: [14, 24, 84], hR: [12, -24, 84] })],
  // three slow steps back with the hands on the hips
  ...during(walk(a, [
    { foot: 'L', to: [-92, 12], footYaw: 6, yaw: -6, n: 14, via: [-48, 57], pose: { pitch: 6, spine: 9, head: 2 }, midPose: { pitch: 8, spine: 8, head: -2, hL: [8, 24, 92], hR: [8, -24, 92] } },
    { foot: 'R', to: [-128, -11], footYaw: -8, yaw: -2, n: 14, via: [-93, -13], pose: { pitch: 3, spine: 4, stw: 16, head: -8, hyaw: 58 }, midPose: { pitch: 5, spine: 7, stw: 8, head: -4, hyaw: 30 } },
    { foot: 'L', to: [-128, 11], footYaw: 8, yaw: 0, n: 12, lift: 6, swing: 0, pose: { pitch: 4, spine: 7, head: -2 }, midPose: { pitch: 4, spine: 6, stw: 6, head: -6, hyaw: 24 } },
  ]), 51, 71, p => hips(p)),                                                                     // on the mark at 77
  [84, stand({ at: [-128, 1], yaw: 0, L: [-128, 11, 14, 8], R: [-128, -11, 14, -8], h: 89.6, pitch: 1, spine: 2, head: -8, shL: 5, shR: 5, hL: [3, 26, 92], hR: [3, -26, 92] })],
  [90, STAND_OUT_A],
];

// ---------------------------------------------------------------- B: sags, sits back on the heels, gets up and walks off
const RUP = [32, -15, 14, -6];
const b = { at: [15, -4], yaw: 0, L: BL, R: RUP, f: 36 };
const B = [
  [0, OB],
  [5, D(OB, { pel: [0.5, 0, 45.7], head: -28 })],
  // the whistle: sags between the shoulders, head hanging
  [9, D(OB, { pel: [1, 0, 43.5], pitch: 86, spine: -9, head: -4 })],
  [13, D(OB, { pel: [-8, 0, 43], pitch: 70, spine: 8, head: -6, hL: [48, 22, 12], hR: [48, -22, 12], ...bent })],
  // sits back on the heels, a little to his right and clear of A's knee, hands on the thighs
  [19, D(OB, { pel: [-26, -6, 35], pitch: 28, spine: 18, sbend: -5, head: -8, hL: [-13, 14, 31], hR: [-13, -23, 31], ...bent })],
  [24, D(OB, { pel: [-26, -7, 35.5], pitch: 22, spine: 9, sbend: -3, head: -28, shL: 8, shR: 8, hL: [-18, 11, 37], hR: [-18, -22, 37], ...bent })],          // a breath at the ceiling
  // up onto the knees, right foot up beside the hands
  [29, D(OB, { pel: [-11, 0, 48], pitch: 40, spine: 13, head: -8, hL: [24, 21, 40], hR: [20, -20, 42], ...bent })],
  [32, stand({ at: [13, -2], yaw: 0, h: 49.5, pitch: 38, spine: 12, head: -10, L: BL, R: [8, -18, 22, -8, -35], kL: [1, 0.2, -0.8], kR: [1, -0.2, 0.3], hL: [26, 20, 40], hR: [24, -19, 46], ...bent })],
  [36, stand({ at: [15, -4], yaw: 0, h: 50, pitch: 44, spine: 16, head: -8, L: BL, R: RUP, kL: [1, 0.2, -0.8], hL: [27, 19, 40], hR: [32, -16, 50], ...bent })],
  ...during(walk(b, [
    // pushes up off the knee through the first step
    { foot: 'L', to: [74, 14], footYaw: 28, yaw: 12, n: 14, pose: { pitch: 7, spine: 10, head: 4 }, midPose: { h: 70, pitch: 30, spine: 14, head: -4, hL: [16, 22, 70], hR: [27, -17, 61], ...bent } },
    { foot: 'R', to: [126, 14], footYaw: 85, yaw: 45, n: 13, heel: 10, pose: { pitch: 2, spine: 2, head: -16, shL: 6, shR: 6 }, midPose: { pitch: 5, spine: 7, head: -2 } },
    { foot: 'L', to: [128, -11], footYaw: 188, yaw: 140, n: 13, via: [101, -11], pose: { pitch: 5, spine: 8, head: 2, hyaw: 22 }, midPose: { pitch: 4, spine: 6, head: -6, hyaw: 26 } },
    { foot: 'R', to: [128, 11], footYaw: 172, yaw: 180, n: 9, lift: 6, swing: 0, pose: { pitch: 3, spine: 5, head: -3 }, midPose: { hL: [2, 24, 96], hR: [2, -24, 96] } },
  ]), 50, 78, p => hips(p)),                                                                     // on the mark at 85
  [90, STAND_OUT_B],
];

export default single({
  id: 'ClockExpiresTopDown', name: 'Clock expires on the mat: A lets go, both rest, get up and go to the ends of the line',
  from: 'TOP', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[5, 'Whistle', 'event'], [9, 'Break', 'event'], [36, 'Up', 'event'], [85, 'On the mark', 'event']],
});
