// Double arm bar: A crawls up over the shoulders, bars the near arm behind B's back and pries the far elbow up as
// well; B pulls the elbows in, lifts the head and spreads the legs. A drives the chest over the shoulders and walks
// toward the head: B rolls across the far shoulder onto his own arms, comes down flat on the back and is held with
// both arms still folded behind his back, under his own weight (ARMBAR_DOUBLE, where the double arm bar's ladder and the
// Double Arm Bar Series start; 2026-12-04, before the arms came out from under him as he landed, in NEARFALL).
// Defense: B rips the far arm out before the second bar closes, posts the hand wide and flattens back out.
// Calmed 2026-12-03: no bridge on the back and no second settle key in the Success, no head bob of B in the setup, one
// key less for A's stopped walk and one settle key into the ride in the Fail; A's toes stay planted while he crawls up
// and his last two steps are one sprawl of both feet (see CALM of tools/dsl.mjs; at most three steps per clip).
import { move, D, O } from '../../tools/dsl.mjs';
import { KA, KB, PA, BRIDGE_A } from '../../tools/poses_base.mjs';
import { M, mix, step, KA_FL, KA_FR, PA_FL, PA_FR, W_FL, W_FR, LEGS, B_T25, B_T60, B_T90, B_T135 } from './poses.mjs';
import { ARMBAR_DOUBLE } from '../br_esc_armbar/poses.mjs';

const BAR_L = O('lowerarm_l', [0, -2, 3], { name: 'Left arm barring the near elbow' });
const BAR_R = O('lowerarm_r', [0, 2, 3], { name: 'Right arm barring the far elbow' });
const TOP_HIP = O('pelvis', [4, -4, 14], { name: 'Right hand over the top hip' });
const TIGHT = { hL: [40, 22, 9], eL: [-1, 0.3, 0.2], hR: [40, -22, 9], eR: [-1, -0.3, 0.2] };
const WIDE = { ...LEGS.prone, fL: [-72, 30, 12], fR: [-72, -30, 12] };
const OUT_L = [-0.3, 1, 0.3], OUT_R = [-0.3, -1, 0.3];
// A's toes after crawling up over the shoulders, and where the left foot lands when the walk is stopped
// (calm, 2026-12-03: the toes stay on the ride's plants while A crawls up; at most three steps per clip)
const C_FL = KA_FL, C_FR = KA_FR, WD_FL = [-16, 78, 12];
const [ABD_A, ABD_B] = ARMBAR_DOUBLE;   // NEARFALL with both of B's arms folded behind the back, the hands under the small of the back

// A: chest on the shoulder blades, both elbows hooked; then the body on the way round
const A0 = M(KA, { base: [10, 14], yaw: -10, pel: [0, 0, 40], pitch: 72, spine: 12, head: -36, hL: BAR_L, hR: BAR_R }, { fL: C_FL, fR: C_FR });
const AD = M(D(A0, { base: [11, 14], pel: [0, 0, 42], pitch: 74, head: -32 }), {}, { fL: C_FL, fR: C_FR });
const A1 = D(A0, { base: [20, 34], yaw: -46, pel: [0, 0, 47], pitch: 68, spine: 10, head: -30, hR: TOP_HIP });
const A2 = D(BRIDGE_A, { hL: PA.hL, hR: TOP_HIP });
// B at the boundary: near hand already on the back, far elbow lifted but the hand still at the ribs
const B0 = D(KB, { head: -22, hyaw: 14, hL: [22, 12, 31], eL: OUT_L, hR: [36, -25, 14], eR: [-0.6, -0.8, 0.6], ...WIDE });

export default move({
  id: 'DoubleArmBar', name: 'Double arm bar', from: 'BROKEN', to: 'ARMBAR_DOUBLE', failTo: 'BROKEN', actor: 'A',
  start: { B: false },   // (start, 2026-12-04) B keeps the written start: eased, the heels' 5 cm spread on frames 1-3 counts as a step on the female rig
  calm: { keep: [29, 45] },   // A's right foot is planted beside the head before the sprawl (one step each, 2026-12-03); B's far arm out to the side (45)
  setup: [
    [0, KA, KB],
    // A crawls up; the left hand slips under the near elbow
    [4, M(KA, { base: [3, 18], pel: [0, 0, 37], hL: O('lowerarm_l', [3, 4, 1]) }, { fL: KA_FL, fR: KA_FR }), null, { ease: 'out' }],
    // B pulls both elbows in tight and lifts the head
    [6, null, D(KB, { head: -26, ...TIGHT, fL: [-74, 26, 12], fR: [-74, -26, 12] })],
    // the near bar goes in; the right arm comes over the far shoulder and hooks the far elbow
    [9, M(KA, { base: [8, 16], yaw: -11, pel: [0, 0, 38], pitch: 74, hL: BAR_L, hR: BAR_R }, { fL: KA_FL, fR: KA_FR }), null],
    [11, null, D(KB, { head: -24, hyaw: 15, hL: [36, 26, 18], eL: [-0.6, 0.8, 0.5], hR: [40, -22, 9], eR: [-1, -0.4, 0.2], ...WIDE })],
    // boundary: near arm barred, far elbow off the mat, A up on the toes over the shoulders
    [14, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the second bar closes; A's chest drives over the shoulders and B's face goes to the mat
    [17, AD, null, { ease: 'out' }],
    [18, null, D(KB, { pel: [0, 0, 17], spine: 2, head: 2, hyaw: 20, hL: [22, 10, 31], eL: OUT_L, hR: [22, -10, 31], eR: OUT_R, ...WIDE })],
    [20, M(mix(AD, A1, 0.3), { hR: BAR_R }, { fL: step(C_FL, W_FL), fR: C_FR }), null],
    [22, null, D(B_T25, { head: -6, hyaw: 24, hL: [22, 10, 32], eL: OUT_L, hR: [22, -8, 26], eR: OUT_R })],
    // B rolls onto the far arm, which is trapped under him and dragged straight down his back; A's right hand goes over the top hip
    [23, M(mix(AD, A1, 0.5), { pel: [0, 0, 42], hR: TOP_HIP }, { fL: W_FL, fR: C_FR }), null],
    [26, M(mix(AD, A1, 0.8), { hR: TOP_HIP }, { fL: W_FL, fR: step(C_FR, W_FR) }),
         D(B_T60, { head: -10, hyaw: 20, hL: [22, -10, 33], eL: [-0.3, -0.2, 1], hR: [10, -12, 16], eR: [-0.4, -1, -0.1] })],
    [29, M(A1, {}, { fL: W_FL, fR: W_FR }), null],
    [31, null, D(B_T90, { head: -10, hyaw: -10, hL: [22, -16, 24], eL: [-0.3, -0.4, 1], hR: [-2, -6, 12], eR: [-0.4, -0.6, -0.6] })],
    // both feet swing round together into the sprawl beside the head
    [32, M(mix(A1, A2, 0.4), { hL: BAR_L }, { fL: step(W_FL, PA_FL), fR: step(W_FR, PA_FR) }), null],
    // past the top both arms are under B's own back; A's left arm goes around the head
    [35, M(mix(A1, A2, 0.7), { hL: PA.hL }, { fL: PA_FL, fR: PA_FR }), null],
    [36, null, D(B_T135, { head: -6, hyaw: -20, hL: [22, -22, 12], eL: [-0.3, -1, 0], hR: [2, 2, 8], eR: [-0.2, 1, 0] })],
    // the last step: A settles chest to chest while B comes down flat on the back onto both arms, which stay folded
    // behind him under his own weight; then the hold (ARMBAR_DOUBLE)
    [41, D(PA, { pel: [-2, 0, 34], pitch: 76 }), null],
    // the far arm, straight under him through the roll, folds back up behind the back with the elbow out along the mat
    [45, null, mix(ABD_B, B_T135, 0.3, { head: 0, hyaw: -8, hL: [21, -13, 8], eL: [-0.3, -1, -0.1], hR: [16, 5, 8], eR: [-0.2, 1, 0] }), { easeB: 'in' }],
    [50, null, ABD_B, { easeB: 'out' }],
    [54, ABD_A, ABD_B, { ease: 'inout', reseat: true }],
  ],
  defense: [
    // B rips the far arm out before the bar closes and reaches for the mat
    [17, AD, null, { ease: 'out' }],
    [18, null, D(B0, { head: -30, hyaw: 4, hR: [50, -32, 10], eR: [-0.6, -1, 0.4] })],
    [20, M(mix(AD, A1, 0.2), { hR: KA.hR }, { fL: step(C_FL, WD_FL), fR: C_FR }), null],
    // the far hand is posted wide with the arm straight: the turn has nothing to roll over
    [22, null, D(B0, { twist: 14, pel: [0, 0, 17], head: -32, hyaw: -8, hL: [22, 11, 31], hR: [58, -42, 9], eR: [-0.3, -1, 0.3], fR: [-70, -36, 12] })],
    // B pushes back off the post and drags the near elbow down out of the bar; A, planted, is pushed up
    [25, M(mix(AD, A1, 0.3), { pel: [0, 0, 44], pitch: 70, hR: KA.hR }, { fL: WD_FL, fR: C_FR }), null],
    [27, null,
         D(B0, { twist: 4, pel: [0, 0, 20], head: -34, hyaw: 0, hL: [34, 25, 16], eL: [-0.7, 0.8, 0.4], hR: [60, -38, 9], eR: [-0.3, -1, 0.3], fR: [-70, -34, 12] })],
    // A slides back down to the ride and B settles flat; then the hold
    [31, M(mix(A0, KA, 0.5), { hL: KA.hL, hR: KA.hR }, { fL: WD_FL, fR: KA_FR }), null],
    [33, null, D(KB, { pel: [0, 0, 17], head: -20, hL: [56, 29, 9], eL: [-0.5, 1, 0.1], hR: [60, -32, 9] }), { easeB: 'inout' }],
    [34, M(mix(A0, KA, 0.8), { hL: KA.hL, hR: KA.hR }, { fL: step(WD_FL, KA_FL), fR: KA_FR }), null],
    [37, M(KA, { pel: [0, 0, 37] }, { fL: KA_FL, fR: KA_FR }), null],
    [43, KA, KB, { ease: 'inout', reseat: true }],
  ],
  marks: { success: [[18, 'Both arms barred'], [41, 'Back']], defense: [[18, 'Arm free'], [22, 'Post']] },
});
