// Far Arm Bar Hop Over (right), 2.07 s: from the far arm bar, A hops over B to the near side and keeps the bar, so the near
// arm bar's ladder plays out from there (Mr Shabazz, 2026-12-04: "The Far Arm Bar Series can have Player A hop over to the
// near-side during the hold, and then play out the near arm bar series").
//
// It starts on ARMBAR_FAR: A lies chest to chest across B from B's right side (+y), the left arm round the head, the right
// hand in the crotch; B's right arm, the one on A's side, is folded behind his back under A's chest. A hop over B's body
// takes A to B's left side and turns him half round, so the clip ends on the mirror image of ARMBAR_NEAR: A across B from
// the left, the right arm round the head, the left hand in the crotch, and B's right arm still folded behind his back,
// now on the side away from A. That is where the Left arm bar's ladder starts (Left Arm Bar Near Fall 2 Points, the mirror
// image of ArmBarNearFall2). The mirror image of this clip (_L) starts on the mirror image of ARMBAR_FAR and ends exactly on
// ARMBAR_NEAR, the start of Right Arm Bar Near Fall 2 Points. B's barred arm never moves: it lies under the small of his
// back in both holds (ABF_B and the mirror image of ABN_B hold it on the same spot).
//
// The beats: as A comes off the knees onto the toes, B turns to his free side to take the weight off the trapped arm
// ('Turn'), the right shoulder up; A's right hand leaves the crotch for B's far hip. A drives the hips up and hops ('Hop'):
// the chest stays on B's chest as the pivot, the hands post on B (the left on B's right shoulder, the right on the far hip),
// and the legs, heels tucked, swing over B's belly and knees to the near side; there A lands on the toes ('Land'), the
// right hand goes from B's far shoulder under the head and the left hand from B's hip into the crotch. A sinks the hips and
// drives the chest across the high shoulder ('Flattened'); B is flat on both shoulders for the last 0.4 s ('Settle').
// One step for A (the hop), none for B; B stays inside the near-fall criteria on every frame (one shoulder up, the chest
// turned 16 degrees at most).
//
// A continuation clip like the rungs of the ladder (moves/br_holdfall3/ArmBarNearFall2.mjs): no boundary, both response
// windows open from the first frame until A leaves the far side ('Hop', 0.43 s), and a response by B in them leads to the
// escapes of the Far Arm Bar Series, which start on ARMBAR_FAR; otherwise the clip goes on to its `next`, the first rung.
// Its near-fall criteria are not scored (scored: false): the points start with the first rung, as after the turns.
import { single, D, O, mirror } from '../../tools/dsl.mjs';
import { ARMBAR_FAR, ARMBAR_NEAR, X, plant } from '../br_esc_armbar/poses.mjs';

const [ABF_A, ABF_B] = ARMBAR_FAR;
const AE = mirror(ARMBAR_NEAR[0]), BE = mirror(ARMBAR_NEAR[1]);      // the end: the near arm bar from B's left side
const A0 = plant(ABF_A), AE0 = plant(AE);

// B's barred right hand under the small of the back, carried with the pelvis; it rises with the right side when B turns to
// his free (left) side (twist above 180), as bar() of poses.mjs does for the near bar
const barR = (pel, twist) => {
  const up = Math.max(0, (pel[2] - 16) * 0.8) + Math.max(0, (twist - 180) * 0.12);
  return { hR: [+(ABF_B.hR[0] + pel[0]).toFixed(1), +(ABF_B.hR[1] + pel[1]).toFixed(1), +(ABF_B.hR[2] + up).toFixed(1)], eR: ABF_B.eR };
};
const bOf = (base, o = {}) => { const b = D(base, o); return D(b, barR(b.pel, b.twist > 0 ? b.twist : b.twist + 360)); };

// A's hands
const FAR_HIP = O('pelvis', [0, -15, 9], { name: 'Right hand on the far hip' });
const SH_POST = O('upperarm_r', [-2, 2, 10], { name: 'Left hand posting on the near shoulder' });
const SH_POST_R = O('upperarm_l', [-2, -2, 10], { name: 'Right hand on the far shoulder' });
const HIP_L = O('pelvis', [2, 14, 10], { name: 'Left hand on the hip' });
// the end grips a hair off the hold's own offsets, so that the last key seats them afresh (a grip keeps the offset of the
// first key of its run; ArmBar.mjs does the same)
const NECK_RUN = O('neck_01', [6, 9, -1], { name: 'Right arm round the head' });
const CROTCH_RUN = O('thigh_l', [-12, 11, 7], { name: 'Left hand in the crotch' });
const AIR = { fpL: -40, fpR: -40, kL: [0.2, 0.3, -1], kR: [0.2, -0.3, -1] };   // feet in the air: toes pointed, knees down

// ---------------------------------------------------------------- A
// off the knees onto the toes, the hips up; the right hand leaves the crotch for B's far hip
const A1 = X(A0, { at: [35, 60, 42], pitch: 76, spine: 8, head: -26, hR: FAR_HIP });
// the take-off: the hips drive up and in toward B, the toes leave the mat
const A2 = X(A0, { at: [32, 52, 54], yaw: -76, pitch: 94, spine: 4, head: -32, hR: FAR_HIP });
// over: the chest on B's chest, the hands posted on B, the legs swinging over with the heels tucked
const A3 = X(A0, { ...AIR, at: [24, 30, 64], yaw: -45, pitch: 108, spine: 8, head: -36, hR: FAR_HIP,
  wfL: [28, 69, 51], wfR: [2, 52, 51], fyL: 12, fyR: -12 });
const A4 = X(A0, { ...AIR, at: [16, 2, 70], yaw: 0, pitch: 120, spine: 12, head: -40, hL: SH_POST, hR: FAR_HIP,
  wfL: [-5, 18, 90], wfR: [-5, -16, 90], fyL: 12, fyR: -12 });
const A5 = X(A0, { ...AIR, at: [24, -30, 64], yaw: 45, pitch: 108, spine: 8, head: -36, hL: HIP_L, hR: SH_POST_R,
  wfL: [2, -51, 51], wfR: [28, -68, 51], fyL: 12, fyR: -12 });
// the landing on the toes on the near side; the right hand under the head, the left in the crotch
const A6 = X(AE0, { at: [36, -58, 42], pitch: 76, spine: 8, head: -26, hL: CROTCH_RUN, hR: NECK_RUN });
// the hips sink, the knees on the mat; A drives the chest across the high shoulder, then settles into the hold
const A7 = X(AE0, { at: [36, -62, 32], hL: CROTCH_RUN, hR: NECK_RUN });
const A8 = D(AE, { pel: [7, 0, 27], pitch: 74, head: -26, hL: CROTCH_RUN, hR: NECK_RUN });
const A9 = D(AE, { hL: CROTCH_RUN, hR: NECK_RUN });

// ---------------------------------------------------------------- B
// turned to the free side, the right shoulder (the barred side) up; the head turned away from A
const B1 = bOf(ABF_B, { twist: 194, spine: -4, head: 2, hyaw: -10 });
const B2 = bOf(ABF_B, { twist: 196, spine: -4, head: 0, hyaw: -12, hL: [54, -40, 28] });
// A's chest drives the high shoulder down: flat on both shoulders, then still
const B3 = bOf(BE, { twist: 186, spine: -3, head: 4, hyaw: -4 });

export default single({
  id: 'FarArmBarHopOver', name: 'Far Arm Bar Hop Over', side: 'R', from: 'ARMBAR_FAR', to: 'ARMBAR_NEAR (mirror image)',
  window: { A: [0, 13], B: [0, 13] },
  count: { criteria: [[0, 62]], down: 'auto', scored: false },
  calm: { keep: [4, 7, 13, 18, 23, 28, 34, 40, 46, 50] },
  keys: [
    [0, ABF_A, ABF_B],
    [4, null, B1, { ease: 'out' }],
    [7, A1, null, { ease: 'inout' }],
    [13, A2, null, { ease: 'in' }],
    [18, A3, null],
    [23, A4, null],
    [28, A5, null],
    [34, A6, B2, { easeA: 'out' }],
    [40, A7, null, { ease: 'inout' }],
    [46, A8, B3, { ease: 'in' }],
    [50, null, BE, { ease: 'out' }],
    [52, A9, null, { ease: 'inout' }],
    [62, AE, BE, { ease: 'inout', reseat: true }],
  ],
  marks: [[4, 'Turn', 'event'], [13, 'Hop', 'event'], [34, 'Land', 'event'], [46, 'Flattened', 'event'], [50, 'Settle', 'event']],
});
