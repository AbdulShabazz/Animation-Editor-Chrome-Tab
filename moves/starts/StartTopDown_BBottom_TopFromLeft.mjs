// Referee's position start (folkstyle), B on the bottom, top wrestler set from the LEFT: B walks to the centre, turns
// to face the starting line, kneels and settles on hands and knees. A then walks in to B's left side, kneels on the
// right knee, FIRST lays the chest on B's back (B sags under the weight and braces back up), THEN puts the right arm
// around the waist with the palm on the navel, and FINALLY the left hand on B's left elbow. Ends on TOP (OA, OB).
import { single, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { stand, walk, pair, footOf, flatOf, heelUp } from './poses.mjs';

export const FRAMES = { bottomSet: 101, topWalks: 66, chest: 126, waist: 141, elbow: 150, set: 156, end: 160 };

// ---------------------------------------------------------------- bottom wrestler (B)
// kneeling ankles of OB and the standing ankles that kneel onto them
const BL = footOf(OB, 'L'), BR = footOf(OB, 'R'), BL0 = flatOf(BL), BR0 = flatOf(BR);
const b = { at: [128, -16], yaw: 180, L: [128, -27, 14, 188], R: [128, -5, 14, 172], f: 6 };
/** B's approach: walks in beside the centre line, turns about to the right, kneels, hands to the mat, sets. */
export const bottomApproach = [
  [0, stand({ ...b })],
  [6, stand({ ...b, at: [127, -18], head: -2 })],
  ...walk(b, [
    { foot: 'R', to: [92, -5], n: 13, heel: 14 },
    { foot: 'L', to: [50, -27], n: 13, heel: 14 },
    // turn: right foot toed out, left foot swung around the outside, right foot brought beside it
    { foot: 'R', to: [10, -8], footYaw: 130, yaw: 165, n: 13, heel: 10, pose: { head: 0 } },
    { foot: 'L', to: [BL0[0], BL0[1]], footYaw: BL0[3], yaw: 80, via: [-6, -24], n: 14, lift: 7, pose: { head: 2, hyaw: -12 } },
    { foot: 'R', to: [BR0[0], BR0[1]], footYaw: -12, yaw: 0, n: 13, lift: 6, pose: { head: 6, pitch: 6 } },
  ]),                                                                                          // b.f = 72
  // squats, hands to the knees, heels peel
  [79, stand({ at: [-22, 0], h: 60, pitch: 36, spine: 14, head: -12, L: heelUp(BL0, 35), R: heelUp(BR0, 35),
    hL: [30, 20, 41], hR: [30, -20, 41], eL: null, eR: null })],
  // knees to the mat behind the line, torso still up
  [86, D(OB, { pel: [-12, 0, 47], pitch: 38, spine: 10, head: -20, hL: [30, 22, 38], hR: [30, -22, 38] })],
  // hands to the mat in front of the line; the weight settles onto them
  [92, D(OB, { pel: [-2, 0, 45], pitch: 78, spine: 6, head: -22 })],
  [97, D(OB, { pel: [2, 0, 45.5], pitch: 86, spine: -5, head: -26 }), 'out'],
  [FRAMES.bottomSet, OB],
];
/** B under the top wrestler: glances at the man coming in, sags under the chest, braces back, looks forward. */
export const bottomReact = [
  [112, D(OB, { pel: [-1, 0, 46.4], spine: -1, head: -32, hyaw: 14 })],
  [121, D(OB, { pel: [0.5, 0, 46], head: -31, hyaw: 4 })],
  [FRAMES.chest + 2, D(OB, { pel: [1.5, 0, 42.6], pitch: 86, spine: -10, head: -20 }), 'out'],
  [FRAMES.chest + 8, D(OB, { pel: [-0.5, 0, 46.8], pitch: 83, spine: 1, head: -34 })],
  [FRAMES.waist, D(OB, { pel: [0, 0, 46.3], spine: 0, head: -32 })],
  [FRAMES.elbow, D(OB, { pel: [0, 0, 46.1], head: -31 })],
  [FRAMES.set, OB],
  [FRAMES.end, OB],
];

// ---------------------------------------------------------------- top wrestler (A), on B's left side
const AL = footOf(OA, 'L'), AR = footOf(OA, 'R'), AR0 = flatOf(AR);       // left foot planted, right foot kneeling
const a = { at: [-128, 38], yaw: 0, L: [-128, 49, 14, 8], R: [-128, 27, 14, -8], f: FRAMES.topWalks };
const KNEE = [30, 21, 46];                                                  // left hand resting on the left knee (OA's frame)
const BACK = O('pelvis', [-4, -6, 15], { name: 'Right hand on the lower back' });
const FLANK = O('spine_01', [3, -24, 1], { name: 'Right hand around the far side' });
export const topKeys = [
  [0, stand({ ...a })],
  [22, stand({ ...a, at: [-128, 36], head: -3, hyaw: -6, hL: [4, 25, 91], hR: [2, -25, 91] })],
  [46, stand({ ...a, at: [-128, 39], head: -1, hyaw: -10, hL: [2, 25, 91], hR: [5, -25, 91] })],
  [66, stand({ ...a, at: [-127, 36], head: 0, hyaw: -8 })],
  ...walk(a, [
    { foot: 'L', to: [-96, 50], n: 13, heel: 14, pose: { head: 2, hyaw: -8 } },
    { foot: 'R', to: [AR0[0], AR0[1]], footYaw: AR0[3], yaw: -4, n: 13, heel: 14, pose: { head: 4, hyaw: -8 } },
    // long last step to B's hip; the rear knee is already on its way down
    { foot: 'L', to: [AL[0], AL[1]], footYaw: AL[3], yaw: -8, n: 14, h: 77, lift: 9, heel: 28, pose: { pitch: 14, spine: 10, head: 6 } },
  ]),                                                                                          // a.f = 106
  [112, stand({ at: [-15, 31], yaw: -12, h: 63, pitch: 20, spine: 12, head: 2, L: AL, R: heelUp(AR0, 50), kR: [1, 0, -0.6],
    hL: [22, 22, 60], hR: [22, -18, 62], eL: null, eR: null })],
  // kneeling tall beside B, right knee down, right hand over the back
  [118, stand({ at: [-8, 23], yaw: -14, h: 57, pitch: 24, spine: 12, head: -4, L: AL, R: AR, kR: [1, 0, -0.8],
    hL: [30, 21, 47], hR: [26, -14, 66], eL: null, eR: null })],
  // 1. chest onto the back: the weight goes through the chest, then eases to riding pressure
  [FRAMES.chest, D(OA, { pel: [2, 0, 52.5], pitch: 66, spine: 23, head: -32, hR: BACK, hL: KNEE }), 'in'],
  [FRAMES.chest + 6, D(OA, { hR: BACK, hL: KNEE })],
  // 2. right arm around the waist, palm on the navel
  [FRAMES.waist - 5, D(OA, { hR: FLANK, hL: KNEE })],
  [FRAMES.waist, D(OA, { hL: KNEE })],
  // 3. left hand to the left elbow
  [FRAMES.elbow - 5, D(OA, { hL: [54, 24, 50] })],
  [FRAMES.elbow, OA],
  [FRAMES.set, OA],
  [FRAMES.end, OA],
];

export const marks = [
  [6, 'Bottom walks in', 'event'], [FRAMES.topWalks, 'Top walks in', 'event'], [FRAMES.bottomSet, 'Bottom set', 'event'], [FRAMES.chest, 'Chest on back', 'event'],
  [FRAMES.waist, 'Arm around waist', 'event'], [FRAMES.elbow, 'Hand on elbow', 'event'], [FRAMES.set, 'Set', 'event'],
];

export default single({
  id: 'StartTopDown_BBottom_TopFromLeft', name: 'Top / down start: B bottom, A top from the left',
  keys: pair(topKeys, [...bottomApproach, ...bottomReact]),
  marks,
});
