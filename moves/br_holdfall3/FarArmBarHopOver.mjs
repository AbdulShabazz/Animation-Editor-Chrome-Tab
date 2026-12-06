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
// ARMBAR_NEAR, the start of Right Arm Bar Near Fall 2 Points. B's barred arm stays where it is: it lies under the small of
// his back in both holds (ABF_B and the mirror image of ABN_B hold the hand on the same spot), rising a little with the side
// that turns up.
//
// The beats: as A comes off the knees onto the toes, B turns to his free side to take the weight off the trapped arm
// ('Turn'), walks the heels in and bridges over the free shoulder, short ('Bridge', 0.27 s; Mr Shabazz, 2026-12-05: "Give
// them a short bridge, so that the bottom wrestler can escape or the top wrestler can continue with, once the position is
// established"): the hips are 11 cm up on frame 8 and down again by frame 12, before the windows close on 'Hop'. As the arch
// comes down the right shoulder stays up and the knees fall to that side with the hips, the feet back where they were. A
// rides the bridge on the toes; his right hand leaves the crotch for B's far hip. A drives the hips up and hops ('Hop',
// 0.43 s): the chest stays on B's chest as
// the pivot and the hands post on B (the left on B's right shoulder, the right on the far hip) while the legs, knees out
// and down, straddle B's fallen knees and swing over to the near side; there A comes down on the toes ('Land', 1.10 s), the
// right hand goes from B's far shoulder under the head and the left from B's hip into the crotch, and he sinks onto the
// knees as B's knees come back up. A drives the chest across B's high shoulder ('Flattened') and settles; B is flat on both
// shoulders for the last 0.4 s ('Settle'). One step for A (the hop, both feet together), none for B; no bounce. B stays
// inside the near-fall criteria on every frame (one shoulder up, the chest turned 16 degrees at most).
//
// A continuation clip like the rungs of the ladder (moves/br_holdfall3/ArmBarNearFall2.mjs): no boundary, both response
// windows open from the first frame until A leaves the far side ('Hop', 0.43 s), and a response by B in them leads to the
// escapes of the Far Arm Bar Series, which start on ARMBAR_FAR; otherwise the clip goes on to its `next`, the first rung.
// Its near-fall criteria are not scored (scored: false): the points start with the first rung, as after the turns.
import { single, D, O, mirror } from '../../tools/dsl.mjs';
import { ARMBAR_FAR, ARMBAR_NEAR, X, plant } from '../br_esc_armbar/poses.mjs';
import { B_HEELS } from '../br_nearpin/poses.mjs';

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
const AIR = { fpL: -40, fpR: -40 };                // feet in the air: toes pointed

// ---------------------------------------------------------------- A
// off the knees onto the toes, the hips up; the right hand leaves the crotch for B's far hip
const A1 = X(A0, { at: [34, 62, 44], pitch: 73, spine: 8, head: -27, hR: FAR_HIP });      // (2026-12-05: 4 cm higher, riding B's bridge)
// the take-off: the hips drive up and in toward B
const A2 = X(A0, { at: [34, 62, 48], yaw: -80, pitch: 92, spine: 4, head: -32, hR: FAR_HIP });
// the toes leave the mat
const A2b = X(A0, { at: [31, 52, 56], yaw: -68, pitch: 98, spine: 5, head: -33, hR: FAR_HIP, fpL: -55, fpR: -55,
  wfL: [60, 112, 22], wfR: [10, 110, 22] });
// over: the chest on B's chest, the hands posted on B; the right leg is drawn up over B's right knee, the left trails
const A3 = X(A0, { ...AIR, at: [24, 30, 66], yaw: -45, pitch: 100, spine: 10, head: -28, hyaw: -20, hR: FAR_HIP,
  fL: [-44, 28, 74], kL: [0, 0.7, -0.7], fR: [-40, -10, 88], kR: [0.2, -0.4, -0.9], fyL: 12, fyR: -12 });
// the top of the hop: A lengthwise over B, the legs straddling B's knees, the hands posted on B's near shoulder and far hip
const A4 = X(A0, { ...AIR, at: [14, 2, 70], yaw: 0, pitch: 102, spine: 14, head: -12, hyaw: -45, hL: SH_POST, hR: FAR_HIP,
  fL: [-50, 36, 76], kL: [0, 0.7, -0.7], fR: [-50, -36, 76], kR: [0, -0.7, -0.7], fyL: 12, fyR: -12 });
// coming down on the near side: the left leg drawn up over B's left knee, the right reaching out for the mat
const A5 = X(A0, { ...AIR, at: [24, -30, 64], yaw: 45, pitch: 100, spine: 10, head: -28, hyaw: -20, hL: HIP_L, hR: SH_POST_R,
  fL: [-40, 10, 88], kL: [0.2, 0.4, -0.9], fR: [-44, -28, 74], kR: [0, -0.7, -0.7], fyL: 12, fyR: -12 });
// the toes reach for the mat on the near side (the take-off in reverse)
const A5b = X(AE0, { at: [31, -52, 56], yaw: 68, pitch: 98, spine: 5, head: -33, hL: HIP_L, hR: SH_POST_R, fpL: -55, fpR: -55,
  wfL: [10, -110, 22], wfR: [60, -112, 22] });
// the toes touch down; the right hand slides under the head, the left into the crotch
const A5c = X(AE0, { at: [34, -62, 48], yaw: 80, pitch: 92, spine: 4, head: -32, hL: CROTCH_RUN, hR: NECK_RUN });
// down off the toes onto the knees
const A6 = X(AE0, { at: [35, -62, 40], pitch: 76, spine: 8, head: -26, hL: CROTCH_RUN, hR: NECK_RUN });
// the hips sink; A drives the chest across the high shoulder, then settles into the hold
const A7 = X(AE0, { at: [36, -62, 32], hL: CROTCH_RUN, hR: NECK_RUN });
const A8 = D(AE, { pel: [4, 0, 29], pitch: 77, head: -26, hL: CROTCH_RUN, hR: NECK_RUN });
const A9 = D(AE, { hL: CROTCH_RUN, hR: NECK_RUN });

// ---------------------------------------------------------------- B
// turned to the free side, the right shoulder (the barred side) up, the head turned away from A; the knees fall to that
// side with the hips (the feet stay where they are), so A's legs pass over them
const KNEES_OVER = { kL: [-0.2, -1, 0.6], kR: [-0.2, -0.8, 0.8] };
// the heels walked in under the knees, the turn begun; then the short bridge over the free (left) shoulder, on the heels and the head
const B0h = bOf(ABF_B, { pel: [0, 0, 18], twist: 187, spine: -8, head: -6, hyaw: -6, ...B_HEELS });
const B0b = bOf(ABF_B, { pel: [0, 0, 27], pitch: 87, twist: 194, spine: -18, head: -22, hyaw: -12, ...B_HEELS });
const B1 = bOf(ABF_B, { ...KNEES_OVER, twist: 194, spine: -4, head: 2, hyaw: -10 });
const B2 = bOf(ABF_B, { ...KNEES_OVER, twist: 196, spine: -4, head: 0, hyaw: -12, hL: [54, -40, 28] });
// as A lands the knees come back up, B still turned away
const B2b = bOf(BE, { twist: 195, spine: -4, head: 2, hyaw: -10, hL: [53, -37, 29] });
// A's chest drives the high shoulder down: flat on both shoulders, then still
const B3 = bOf(BE, { twist: 191, spine: -3, head: 4, hyaw: -4 });

export default single({
  id: 'FarArmBarHopOver', name: 'Far Arm Bar Hop Over', side: 'R', from: 'ARMBAR_FAR', to: 'ARMBAR_NEAR (mirror image)',
  window: { A: [0, 13], B: [0, 13] },
  count: { criteria: [[0, 62]], down: 'auto', scored: false },
  calm: { keep: [4, 7, 8, 12, 13, 15, 19, 24, 29, 31, 33, 37, 41, 44, 47, 50, 52] },
  keys: [
    [0, ABF_A, ABF_B],
    [4, null, B0h, { ease: 'out' }],
    [7, A1, null, { ease: 'inout' }],
    [8, null, B0b, { ease: 'out' }],
    [12, null, B1, { ease: 'in' }],
    [13, A2, null, { ease: 'in' }],
    [15, A2b, null],
    [19, A3, null],
    [24, A4, null],
    [29, A5, null],
    [31, A5b, null],
    [33, A5c, B2, { easeA: 'out' }],
    [37, A6, null, { ease: 'inout' }],
    [41, A7, B2b, { ease: 'inout' }],
    [44, A8, null, { ease: 'in' }],
    [47, null, B3, { ease: 'in' }],
    [50, A9, null, { ease: 'inout' }],
    [52, null, BE, { ease: 'out' }],
    [62, AE, BE, { ease: 'inout', reseat: true }],
  ],
  marks: [[4, 'Turn', 'event'], [8, 'Bridge', 'event'], [13, 'Hop', 'event'], [33, 'Land', 'event'], [47, 'Flattened', 'event'], [52, 'Settle', 'event']],
});
