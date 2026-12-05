// Poses and keys of the family br_fararmbar: the far arm bar turn, from the referee's position (folkstyle Top / Down,
// FarArmBar) and from par terre (FarArmBarParTerre), with their late versions. Mr Shabazz, 2026-12-04, on the Far Arm Bar
// Series (TODO.md, option 1 of the open question): "Create a new far-side arm bar turn from both Folkstyle Top / Down and
// Par Terre".
//
// A rides on B's left side (+y). His right arm reaches over B's back and the far shoulder and hooks B's far (right) elbow,
// the arm DoubleArmBar bars second; the left hand stays on the near arm. A pries the far arm up behind B's back and drives
// across the shoulders: B, without the far post, rolls over the far shoulder (toward the bar) onto his back, onto his own
// barred arm, and A walks round to the head and settles chest to chest from B's right side. The arm stays folded behind
// B's back under A's chest: ARMBAR_FAR (moves/br_esc_armbar/poses.mjs), where the Far Arm Bar Series starts.
// Pair space: x forward (A's corner toward B's), y = A's left, z up; cm at 178 cm height. Written right-handed.
import { D, O } from '../../tools/dsl.mjs';
import { OA, OB, KB, PA, BRIDGE_A } from '../../tools/poses_base.mjs';
import { M, mix, step, PA_FL, PA_FR, W_FL, W_FR, B_T25, B_T60, B_T90, B_T135 } from '../pins/poses.mjs';
import { ARMBAR_FAR } from '../br_esc_armbar/poses.mjs';
import Standup from '../escapes/StandupEscape.mjs';
import { swapRoles } from '../starts/poses.mjs';

export { M, mix, step };
export const [ABF_A, ABF_B] = ARMBAR_FAR;   // NEARFALL with B's right (barred) arm folded behind the back, under A's chest

// ---------------------------------------------------------------- grips
/** A's right arm over the far shoulder, the hand hooked on the far elbow (DoubleArmBar's grip on that elbow). */
export const BAR_R = O('lowerarm_r', [0, 2, 3], { name: 'Right arm barring the far elbow' });
/** The ride's grips: the left hand on the near upper arm, the right arm round the waist (TOP). */
export const NEAR = OA.hL, WAIST = OA.hR;
export const TOP_HIP = O('pelvis', [4, -4, 14], { name: 'Right hand over the top hip' });
// the grips of the hold while B is still turning: a hair off the hold's own offsets, so that the last key starts the
// hold's grips afresh and the clip ends exactly on ARMBAR_FAR (a grip keeps the offset of the first key of its run)
export const HL_RUN = O('neck_01', [6, -8, -1], { name: 'Left arm round the head' });
export const HR_RUN = O('thigh_r', [-12, -10, 7], { name: 'Right hand in the crotch' });

// ---------------------------------------------------------------- mat points (pair space)
// A's plants in the referee's position: the left foot flat beside B's waist, the right knee down behind it. Both setups
// bring A there (the par terre setup in one move off the knees), so the follow-through walks from the same plants.
export const A_FL = [7, 48, 14], A_FR = [-42, 25, 11];
// the plants of the walk round to the head (one step of each foot, then both together into PA's sprawl)
export const TW_FL = [12, 94, 12], TW_FR = W_FR;
export { PA_FL, PA_FR };

// ---------------------------------------------------------------- the follow-through (both setups)
const OUT_R = [-0.3, -1, 0.3];
/** A on the way round: off the boundary pose A0 (which has the bar), as DoubleArmBar walks it. */
export function walk(A0) {
  const AD = M(D(A0, { base: [A0.base[0] + 3, A0.base[1] - 2], pel: [0, 0, A0.pel[2] - 3], pitch: A0.pitch + 4, head: -30 }), {}, { fL: A_FL, fR: A_FR });
  const A1 = D(A0, { base: [20, 34], yaw: -46, pel: [0, 0, 47], pitch: 68, spine: 10, head: -30, hR: TOP_HIP });
  const A2 = D(BRIDGE_A, { hL: PA.hL, hR: TOP_HIP });
  return { AD, A1, A2 };
}
/** The Success after the boundary (frame 16): A's keys from the boundary pose A0, B's from `bFirst` (B's first key, frame 20);
 *  `t25` changes B's key tipped 25 degrees (frame 24). */
export function success(A0, bFirst, t25 = {}) {
  const { AD, A1, A2 } = walk(A0);
  return [
    // A drives the chest across the shoulders and pries the far arm up behind B's back
    [19, AD, null, { ease: 'out' }],
    [20, null, bFirst],
    // first step: the left foot toward B's head
    [22, M(mix(AD, A1, 0.3), { hR: BAR_R }, { fL: step(A_FL, TW_FL), fR: A_FR }), null],
    [24, null, D(B_T25, { pel: [0, 0, 19], head: -8, hyaw: 24, hL: [64, 20, 14], eL: [-0.4, 0.8, 0.2], hR: [22, -8, 26], eR: OUT_R, fL: [-72, 14, 14], fR: [-75, -26, 12], ...t25 })],
    // B tips over the far shoulder onto the barred arm, which is trapped under him: A lets the elbow go to his weight and
    // puts the right hand over the top hip; the right foot follows
    [25, M(mix(AD, A1, 0.5), { pel: [0, 0, 44], hR: TOP_HIP }, { fL: TW_FL, fR: step(A_FR, W_FR) }), null],
    [28, M(mix(AD, A1, 0.8), { hR: TOP_HIP }, { fL: TW_FL, fR: W_FR }),
         D(B_T60, { head: -10, hyaw: 20, hL: [62, 12, 30], eL: [-0.4, 0.5, 0.7], hR: [10, -12, 16], eR: [-0.4, -1, -0.1] })],
    [31, M(A1, {}, { fL: TW_FL, fR: W_FR }), null],
    // B on the side, the free near hand by his face, the arm going over with the roll
    [33, null, D(B_T90, { head: -10, hyaw: -10, hL: [62, 0, 40], eL: [-0.4, 0, 1], hR: [-2, -6, 12], eR: [-0.4, -0.6, -0.6] })],
    // both feet swing round together into the sprawl beside the head; the left arm goes round the head
    [34, M(mix(A1, A2, 0.4), {}, { fL: step(TW_FL, PA_FL), fR: step(W_FR, PA_FR) }), null],
    [37, M(mix(A1, A2, 0.7), { hL: HL_RUN }, { fL: PA_FL, fR: PA_FR }), null],
    [38, null, D(B_T135, { head: -6, hyaw: -20, hL: [60, -22, 34], eL: [-0.3, -1, 0.5], hR: [2, 2, 8], eR: [-0.2, 1, 0] })],
    // the last step: A settles chest to chest while B comes down flat on the back onto the barred arm, which folds back
    // up behind him under his own weight (the elbow out along the mat on A's side); then the hold (ARMBAR_FAR)
    [43, D(PA, { pel: [-2, 0, 34], pitch: 76, hL: HL_RUN, hR: HR_RUN }), null],
    [47, null, mix(ABF_B, B_T135, 0.3, { head: 0, hyaw: -8, hL: [54, -40, 26], hR: [14, 6, 8], eR: [-0.2, 1, 0] }), { easeB: 'in' }],
    [52, null, ABF_B, { easeB: 'out' }],
    [56, ABF_A, ABF_B, { ease: 'inout', reseat: true }],
  ];
}
export const SUCCESS_MARKS = [[20, 'Bar lifted'], [43, 'Back']];
/** The count of the Success: B on the back from the roll on, measured on the export; the points start with the ladder
 *  that the hop-over leads to (scored: false, as for the turns that lead into a ladder). */
export const COUNT = { bottom: 'B', S: { criteria: 'auto', down: 'auto', scored: false } };

// ---------------------------------------------------------------- the defence: the arm comes free, B builds to the base
/** A's ride with the arm back round the waist, and its settle key. */
export const A_BACK = (A0, t) => M(mix(A0, OA, t), { hL: NEAR, hR: WAIST }, { fL: A_FL, fR: A_FR });
export const A_SETTLE = M(OA, { pel: [0, 0, 56], pitch: 60 }, { fL: A_FL, fR: A_FR });
/** B with the far arm ripped out of the hook and the hand reaching to post again. */
export const B_RIP = (B0, o = {}) => D(B0, { head: -32, hyaw: 4, hR: [50, -30, 13], eR: [-0.6, -1, 0.3], ...o });
/** B back on the base, the hips sitting back into A. */
export const B_UP = D(OB, { pel: [-4, 0, 45], pitch: 84, spine: 2, head: -26, hyaw: 4, hL: [58, 24, 9], hR: [60, -22, 9] });
export { OA, OB, KB };

// ---------------------------------------------------------------- the late Fail: B goes on into the stand-up
// The stand-up of moves/escapes/StandupEscape.mjs with the roles exchanged (its escaper is B here, its rider A), from the
// referee's position on frame `at` (Standup's frame 0) to NEUTRAL 50 frames later, as in ArmBarLate. A settles into the
// position there; B has no key on it, so he goes from his base straight into the stand-up.
export function lateUp(at) {
  const up = swapRoles([...Standup.setup, ...Standup.success]).map(([f, a, b, o]) => [f + at, a, b, o]);
  up[0] = [up[0][0], up[0][1], null, up[0][3]];
  return up;
}
export const LATE_MARKS = at => [[20, 'Arm free'], [23, 'Base'], ...Standup.marks.success.map(([f, n]) => [f + at, n]).filter(([, n]) => n !== 'Cut away'),
  [at + 8, 'Step up'], [at + 34, 'Cut away']].sort((a, b) => a[0] - b[0]);
