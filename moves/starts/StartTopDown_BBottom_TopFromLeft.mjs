// Referee's position start (folkstyle), B on the bottom, top wrestler set from the LEFT: B walks to the centre in three
// long strides, turning about on the last one to face the starting line, kneels and sets on hands and knees, then holds
// the base still. A waits at the corner, walks in to B's left side, kneels on the right knee, FIRST lays the chest on
// B's back, THEN puts the right arm around the waist with the palm on the navel, and FINALLY the left hand on B's left
// elbow. Ends on TOP (OA, OB).
// Calmed 2026-12-03 (B walks in with three long strides instead of five short steps: the right foot lands turned in and
// pivots while the left foot swings round beside it; no weight shifts or glances while waiting, no head bobs in the
// walks, one settle onto the hands instead of an overshoot, no sag and brace of B under the chest, no push and ease of
// A's chest; B holds OB from the set).
import { single, D, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { stand, walk, pair, footOf, flatOf, heelUp } from './poses.mjs';

export const FRAMES = { bottomSet: 101, topWalks: 66, chest: 126, waist: 141, elbow: 150, set: 156, end: 160 };

// ---------------------------------------------------------------- bottom wrestler (B)
// kneeling ankles of OB and the standing ankles that kneel onto them
const BL = footOf(OB, 'L'), BR = footOf(OB, 'R'), BL0 = flatOf(BL), BR0 = flatOf(BR);
const b = { at: [128, -16], yaw: 180, L: [128, -27, 14, 188], R: [128, -5, 14, 172], f: 12 };
const B0 = stand({ ...b });
// walk() keeps the knees bent on strides this long (its pelvis cap); the landings of the two long strides are written
// at 79 cm, a long walking stride on nearly straight legs
const TALL = 79, tall = (keys, frames) => keys.map(([f, p]) => (frames.includes(f)
  ? [f, D(p, { pel: [0, 0, TALL], hL: [p.hL[0], p.hL[1], TALL + 2], hR: [p.hR[0], p.hR[1], TALL + 2] })] : [f, p]));
const BRx = BR0[0], BRy = BR0[1];
/** B's approach: walks in beside the centre line in three strides, turns about to the left on the right foot, kneels, hands to the mat, sets. */
export const bottomApproach = [
  [0, B0],
  [12, B0],
  ...tall(walk(b, [
    // three strides, about 80 cm between the feet: the left foot forward, the right foot past it to its place, landing
    // turned in; the left foot swings round beside it while the body turns about on the right foot, which pivots in place
    { foot: 'L', to: [49, -22], footYaw: 188, n: 20, heel: 14 },
    { foot: 'R', to: [BRx, BRy], footYaw: 235, yaw: 210, n: 20, heel: 14 },
    { foot: 'L', to: [BL0[0], BL0[1]], footYaw: 360 + BL0[3], yaw: 360, n: 20, lift: 7,
      midPose: { R: [BRx, BRy, 14, 292] }, pose: { R: [BRx, BRy, 14, 348], pitch: 6 } },
  ]), [32, 52]),                                                                               // b.f = 72
  // squats, hands to the knees, heels peel
  [79, stand({ at: [-22, 0], h: 60, pitch: 36, spine: 14, head: -12, L: heelUp(BL0, 35), R: heelUp(BR0, 35),
    hL: [30, 20, 41], hR: [30, -20, 41], eL: null, eR: null })],
  // knees to the mat behind the line, torso still up
  [86, D(OB, { pel: [-12, 0, 47], pitch: 38, spine: 10, head: -20, hL: [30, 22, 38], hR: [30, -22, 38] })],
  // hands to the mat in front of the line, then one settle onto them: set
  [92, D(OB, { pel: [-2, 0, 45], pitch: 78, spine: 6, head: -22 })],
  [FRAMES.bottomSet, OB, 'out'],
];
/** B under the top wrestler: holds the base still through the set. */
export const bottomReact = [
  [FRAMES.set, OB],
  [FRAMES.end, OB],
];

// ---------------------------------------------------------------- top wrestler (A), on B's left side
const AL = footOf(OA, 'L'), AR = footOf(OA, 'R'), AR0 = flatOf(AR);       // left foot planted, right foot kneeling
const a = { at: [-128, 38], yaw: 0, L: [-128, 49, 14, 8], R: [-128, 27, 14, -8], f: FRAMES.topWalks };
const A0 = stand({ ...a });
const KNEE = [30, 21, 46];                                                  // left hand resting on the left knee (OA's frame)
const BACK = O('pelvis', [-4, -6, 15], { name: 'Right hand on the lower back' });
const FLANK = O('spine_01', [3, -24, 1], { name: 'Right hand around the far side' });
const CHEST = D(OA, { hR: BACK, hL: KNEE });                                // the riding chest on the back, the hand on the lower back
export const topKeys = [
  [0, A0],
  [FRAMES.topWalks, A0],
  ...walk(a, [
    { foot: 'L', to: [-96, 50], n: 13, heel: 14 },
    { foot: 'R', to: [AR0[0], AR0[1]], footYaw: AR0[3], yaw: -4, n: 13, heel: 14 },
    // long last step to B's hip; the rear knee is already on its way down
    { foot: 'L', to: [AL[0], AL[1]], footYaw: AL[3], yaw: -8, n: 14, h: 77, lift: 9, heel: 28, pose: { pitch: 14, spine: 10, head: 6 } },
  ]),                                                                                          // a.f = 106
  [112, stand({ at: [-15, 31], yaw: -12, h: 63, pitch: 20, spine: 12, head: 2, L: AL, R: heelUp(AR0, 50), kR: [1, 0, -0.6],
    hL: [22, 22, 60], hR: [22, -18, 62], eL: null, eR: null })],
  // kneeling tall beside B, right knee down, right hand over the back
  [118, stand({ at: [-8, 23], yaw: -14, h: 57, pitch: 24, spine: 12, head: -4, L: AL, R: AR, kR: [1, 0, -0.8],
    hL: [30, 21, 47], hR: [26, -14, 66], eL: null, eR: null })],
  // 1. chest onto the back (one settle into the riding pressure), right hand on the lower back
  [FRAMES.chest, CHEST, 'inout'],
  [FRAMES.chest + 6, CHEST],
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
  [12, 'Bottom walks in', 'event'], [FRAMES.topWalks, 'Top walks in', 'event'], [FRAMES.bottomSet, 'Bottom set', 'event'], [FRAMES.chest, 'Chest on back', 'event'],
  [FRAMES.waist, 'Arm around waist', 'event'], [FRAMES.elbow, 'Hand on elbow', 'event'], [FRAMES.set, 'Set', 'event'],
];

export default single({
  id: 'StartTopDown_BBottom_TopFromLeft', name: 'Top / down start: B bottom, A top from the left',
  keys: pair(topKeys, [...bottomApproach, ...bottomReact]),
  marks,
});
