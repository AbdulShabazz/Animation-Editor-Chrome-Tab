// Out of bounds in the top / down series: the whistle goes in the referee's position (TOP). A takes the hand off the
// elbow, slides the right arm back over B's hips, pushes himself up off B's back and backs away to his end of the
// starting line with four steps, watching B. B rocks back off the hands, steps the right foot up, stands and walks to
// his own end, where he turns about to the left to face A. Both finish on STAND_OUT.
// A walks the 120 cm backward on purpose: it is the one way to be on the mark, facing in, within three seconds.
import { single, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { stand, walk, pair, heelUp } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { FEET, TOPFEET, toHand } from './_a.mjs';

const { AL, AR, AR0, BL } = TOPFEET;
const bent = { eL: null, eR: null };

// ---------------------------------------------------------------- A: lets go, stands up off B's back, backs to his end
const FLANK = O('spine_01', [3, -24, 1], { name: 'Right hand around the far side' });
const BACK = O('pelvis', [-4, -6, 15], { name: 'Right hand on the lower back' });
const a = { at: [-24, 38], yaw: -10, L: AL, R: AR0, f: 22 };
const A = [
  [0, OA],
  [4, D(OA, { pel: [0.5, 0, 54.4], head: -36 })],                                               // still riding
  // whistle: the left hand leaves the elbow, the right arm comes back round the waist
  [8, D(OA, { pel: [-1, 0, 55], pitch: 58, spine: 18, head: -28, hR: FLANK, hL: toHand([-6, 20], -14, [60, 32, 52]) })],
  // kneels tall with the right hand on B's lower back, the left on his own thigh
  [13, stand({ at: [-8, 23], yaw: -14, h: 57, pitch: 30, spine: 12, head: -10, L: AL, R: AR, kR: [1, 0, -0.8], hL: [27, 20, 51], hR: BACK, ...bent })],
  // pushes off: the right knee leaves the mat, the toes are still tucked
  [18, stand({ at: [-15, 31], yaw: -12, h: 64, pitch: 22, spine: 12, head: -4, L: AL, R: heelUp(AR0, 50), kR: [1, 0, -0.6], hL: [24, 21, 62], hR: [23, -15, 64], ...bent })],
  [22, stand({ at: [-24, 38], yaw: -10, h: 79, pitch: 12, spine: 8, head: -2, L: AL, R: AR0, hL: [12, 25, 85], hR: [12, -24, 85] })],
  // four steps back, eyes on B
  ...walk(a, [
    { foot: 'L', to: [-80, 22], footYaw: 6, yaw: -6, n: 14, via: [-46, 55], swing: -5, pose: { pitch: 5, head: -4 }, midPose: { pitch: 8, head: -3 } },
    { foot: 'R', to: [-108, -4], footYaw: -8, yaw: -3, n: 14, via: [-80, 0], swing: -6, pose: { pitch: 4, head: -5, hyaw: 4 } },
    { foot: 'L', to: [-128, 11], footYaw: 8, yaw: 0, n: 13, swing: -5, pose: { pitch: 4, head: -5 } },
    { foot: 'R', to: [-128, -11], footYaw: -8, yaw: 0, n: 12, lift: 6, swing: 0, pose: { pitch: 3, head: -4 } },
  ]),                                                                                            // on the mark at 75
  [82, stand({ at: [-128, -1.5], yaw: 0, ...FEET.SA, h: 89.5, head: -2, shL: 6, shR: 6, hL: [2, 26, 93], hR: [4, -26, 93] })],
  [88, STAND_OUT_A],
];

// ---------------------------------------------------------------- B: up off the hands, walks to his end, turns about
const RUP = [32, -15, 14, -6];                                                 // the right foot stepped up beside the hands
const b = { at: [15, -4], yaw: 0, L: BL, R: RUP, f: 25 };
const B = [
  [0, OB],
  [5, D(OB, { pel: [0.5, 0, 45.7], head: -28 })],
  // the weight comes off his back: rocks back onto the knees, looks round at A
  [9, D(OB, { pel: [-2, 0, 46.5], pitch: 80, spine: 2, head: -24, hyaw: 22, hL: [57, 22, 11], hR: [57, -22, 11] })],
  [13, D(OB, { pel: [-9, 0, 47.5], pitch: 58, spine: 9, head: -16, hyaw: 10, hL: [40, 22, 26], hR: [40, -22, 26], ...bent })],
  [17, D(OB, { pel: [-10, 0, 48.5], pitch: 42, spine: 11, head: -12, hL: [26, 21, 40], hR: [22, -20, 42], ...bent })],
  // right foot up beside the hands
  [21, stand({ at: [13, -2], yaw: 0, h: 49.5, pitch: 38, spine: 12, head: -12, L: BL, R: [8, -18, 22, -8, -35], kL: [1, 0.2, -0.8], kR: [1, -0.2, 0.3], hL: [26, 20, 40], hR: [24, -19, 46], ...bent })],
  [25, stand({ at: [15, -4], yaw: 0, h: 50, pitch: 42, spine: 14, head: -14, L: BL, R: RUP, kL: [1, 0.2, -0.8], hL: [27, 19, 40], hR: [32, -16, 50], ...bent })],
  ...walk(b, [
    // stands up through the first step, a hand on the knee
    { foot: 'L', to: [74, 14], footYaw: 28, yaw: 12, n: 14, pose: { pitch: 8, head: -4 }, midPose: { h: 71, pitch: 28, spine: 12, head: -10, hL: [16, 22, 72], hR: [24, -17, 66], ...bent } },
    // plants the right foot across, toes in
    { foot: 'R', to: [126, 14], footYaw: 85, yaw: 45, n: 13, heel: 12, pose: { pitch: 5, head: -2, hyaw: 20 } },
    // the left leg swings round behind it
    { foot: 'L', to: [128, -11], footYaw: 188, yaw: 140, n: 13, via: [101, -11], pose: { pitch: 4, head: -4, hyaw: 24 }, midPose: { hyaw: 30 } },
    { foot: 'R', to: [128, 11], footYaw: 172, yaw: 180, n: 10, lift: 6, pose: { pitch: 3, head: -4, hyaw: 4 } },
  ]),                                                                                            // on the mark at 75
  [81, stand({ at: [128, 1.5], yaw: 180, ...FEET.SB, h: 89.4, head: -3, hL: [4, 25, 91], hR: [2, -26, 92] })],
  [88, STAND_OUT_B],
];

export default single({
  id: 'OutOfBoundsTopDown', name: 'Out of bounds in the top / down series: A lets go, both get up and go to the ends of the line',
  from: 'TOP', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[5, 'Whistle', 'event'], [8, 'Break', 'event'], [25, 'Up', 'event'], [75, 'On the mark', 'event']],
});
