// Arm bar (right-hand ride): A threads the left arm under B's near elbow and over the back while the right hand
// ties up the far wrist; B pulls the elbows in and spreads the legs. A lifts the bar and walks the feet toward the
// head: B rolls across the far shoulder with the arm trapped behind him onto the back and is held chest to chest. The
// barred arm stays folded behind his back, under his own weight, as he lands (ARMBAR_NEAR, where the arm bar's ladder
// and the Near Arm Bar Series start; 2026-12-04, before he landed with the arm out from under him in NEARFALL).
// Defense: B clamps the elbow to the ribs, rips the far wrist out, steps the far knee up as a kickstand and turns back down.
// Calmed 2026-12-03: no bridge on the back and no second settle key in the Success, no creep forward and back of A and one
// settle key into the ride in the Fail, no head bob of B in the setup (see CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { KA, KB, PA, BRIDGE_A } from '../../tools/poses_base.mjs';
import { M, mix, step, KA_FL, KA_FR, PA_FL, PA_FR, W_FL, W_FR, LEGS, B_T25, B_T60, B_T90, B_T135 } from './poses.mjs';
import { ARMBAR_NEAR } from '../br_esc_armbar/poses.mjs';

const BAR = O('lowerarm_l', [0, -2, 3], { name: 'Left arm barring the near elbow' });
const WRIST = O('hand_r', [0, -2, 3], { name: 'Right hand on the far wrist' });
const HIP = O('pelvis', [4, -4, 14], { name: 'Right hand over the top hip' });
const ELBOW_OUT = [-0.3, 1, 0.3];
const WD_FL = [-22, 80, 12];                 // where A's left foot lands when the walk is stopped
// The grips of NEARFALL while B is still turning: a hair off the hold's own offsets, so that the last key starts the hold's
// grips afresh and the clip ends exactly on the hold (a grip keeps the offset of the first key of its run).
const HL_RUN = O('neck_01', [6, -8, -1]), HR_RUN = O('thigh_r', [-12, -10, 7]);
const [ABN_A, ABN_B] = ARMBAR_NEAR;   // NEARFALL with B's left (barred) arm folded behind the back, the hand under the small of the back

// A: the bar is in, hips up on the toes, ready to walk; and the body on the way round
const A0 = M(KA, { base: [6, 18], pel: [0, 0, 40], pitch: 72, spine: 12, head: -36, hL: BAR, hR: WRIST, eR: [0.3, -1, -0.1] }, { fL: KA_FL, fR: KA_FR });
const A1 = D(A0, { base: [20, 34], yaw: -46, pel: [0, 0, 47], pitch: 68, spine: 10, head: -30, hR: HIP, eR: null });
const A2 = D(BRIDGE_A, { hL: PA.hL, hR: HIP });
// B at the boundary: near elbow pried off the mat, far wrist pulled in to the ribs, legs spread, head up
const B0 = D(KB, { twist: 8, pel: [0, 0, 15], head: -24, hyaw: 20, hL: [40, 27, 15], eL: [-0.6, 0.8, 0.5], hR: [38, -24, 8], eR: [-0.6, -1, 0.1], ...LEGS.prone, fL: [-72, 30, 12], fR: [-72, -30, 12] });

export default move({
  id: 'ArmBar', name: 'Arm bar', side: 'R', from: 'BROKEN', to: 'ARMBAR_NEAR', failTo: 'BROKEN', actor: 'A',
  start: { B: false },   // (start, 2026-12-04) B keeps the written start: eased, the heels' 5 cm spread on frames 1-3 counts as a step on the female rig
  setup: [
    [0, KA, KB],
    // A's left hand slips outside and under the near elbow; the weight moves up over the shoulders
    [4, M(KA, { base: [2, 18], pel: [0, 0, 37], hL: O('lowerarm_l', [3, 4, 1]) }, { fL: KA_FL, fR: KA_FR }), null, { ease: 'out' }],
    // B pulls both elbows in tight and lifts the head
    [6, null, D(KB, { head: -26, hL: [40, 22, 9], eL: [-1, 0.3, 0.2], hR: [40, -22, 9], eR: [-1, -0.3, 0.2], fL: [-74, 26, 12], fR: [-74, -26, 12] })],
    // the right hand comes off the shoulder and reaches down the far side for the wrist
    [9, M(KA, { base: [5, 18], pel: [0, 0, 38], pitch: 74, hL: BAR, hR: WRIST, eR: [0.3, -1, -0.1] }, { fL: KA_FL, fR: KA_FR }), null],
    // boundary: the elbow is pried off the mat, the wrist is tied up at the ribs, A is up on the toes
    [13, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the bar is lifted behind the back; first step of the left foot
    [16, M(mix(A0, A1, 0.25), { hR: WRIST, eR: [0.3, -1, -0.1] }, { fL: step(KA_FL, W_FL), fR: KA_FR }), null],
    [17, null, D(B_T25, { head: -20, hyaw: 24, hL: [22, 12, 31], eL: ELBOW_OUT, hR: [30, -22, 8], eR: [-0.6, -1, 0.1] })],
    // B rolls over the far arm, which is trapped under him; A's right hand moves to the top hip
    [19, M(mix(A0, A1, 0.5), { hR: HIP, eR: null }, { fL: W_FL, fR: KA_FR }), null],
    // the near shoulder comes over; B reaches back with the top leg for the mat
    [22, M(mix(A0, A1, 0.75), { hR: HIP, eR: null }, { fL: W_FL, fR: step(KA_FR, W_FR) }),
         D(B_T60, { head: -14, hyaw: 20, hL: [22, -10, 33], eL: [-0.3, -0.2, 1], hR: [34, -8, 7], eR: [-1, 0, 0.4] })],
    [25, M(A1, {}, { fL: W_FL, fR: W_FR }), null],
    [27, null, D(B_T90, { head: -10, hyaw: -10, hL: [22, -16, 24], eL: [-0.3, -0.4, 1], hR: [36, 8, 8], eR: [-1, 0.5, 0.5] })],
    [28, M(mix(A1, A2, 0.33), { hL: BAR }, { fL: step(W_FL, PA_FL), fR: W_FR }), null],
    // past the top: B's own weight traps the arm, A's left arm goes around the head
    [31, M(mix(A1, A2, 0.66), { hL: HL_RUN }, { fL: PA_FL, fR: W_FR }), null],
    [32, null, D(B_T135, { head: -6, hyaw: -20, hL: [22, -22, 12], eL: [-0.3, -1, 0], hR: [40, 26, 16], eR: [-1, 0.4, 0] })],
    [34, M(mix(A1, A2, 0.85), { hL: HL_RUN }, { fL: PA_FL, fR: step(W_FR, PA_FR) }), null],
    // the last step: A settles chest to chest while B comes down flat on the back onto the barred arm, which stays
    // folded behind him under his own weight; then the hold (ARMBAR_NEAR)
    [37, D(PA, { pel: [-2, 0, 34], pitch: 76, hL: HL_RUN, hR: HR_RUN }), null],
    [46, null, ABN_B, { easeB: 'inout' }],
    [50, ABN_A, ABN_B, { ease: 'inout' }],
  ],
  defense: [
    // A starts to walk, but B's elbow is clamped to the ribs: the bar has no lever
    [16, M(mix(A0, A1, 0.25), { hR: WRIST, eR: [0.3, -1, -0.1] }, { fL: step(KA_FL, WD_FL), fR: KA_FR }), null],
    [17, null, D(B0, { twist: 22, pel: [0, 0, 17], head: -18, hyaw: 10, hL: [52, 17, 12], eL: [-1, 0.4, 0], hR: [42, -24, 8], fR: [-62, -36, 12], kR: [0.5, -1, -0.5], fpR: -75 })],
    [19, M(mix(A0, A1, 0.35), { hR: WRIST, eR: [0.3, -1, -0.1] }, { fL: WD_FL, fR: KA_FR }), null],
    // B rips the far wrist out, posts the hand and steps the far knee up and out as a kickstand
    [22, null,
         D(B0, { twist: 34, pel: [0, 0, 21], pitch: 86, head: -30, hyaw: -10, hL: [54, 16, 12], eL: [-1, 0.4, 0], hR: [58, -34, 9], eR: [-0.4, -1, 0.1],
                 fR: [-38, -46, 12], kR: [0.8, -1, -0.2], fpR: -60, fyR: -50 })],
    // the wrist is gone and the bar slides off the elbow: A's hands go back to the ride
    [24, M(mix(A0, A1, 0.3), { pel: [0, 0, 44], pitch: 69, hL: KA.hL, hR: KA.hR, eR: null }, { fL: WD_FL, fR: KA_FR }), null],
    // off the knee and the hand B turns the hips back down
    [27, null,
         D(B0, { twist: 10, pel: [0, 0, 25], pitch: 84, head: -34, hyaw: 0, hL: [56, 20, 9], eL: [-0.9, 0.6, 0], hR: [60, -32, 9], eR: [-0.4, -1, 0.1],
                 fR: [-40, -44, 12], kR: [0.9, -0.8, -0.3], fpR: -65, fyR: -40 })],
    // A steps back onto the hips and B is flattened again, still broken down; then the hold
    [30, M(mix(A0, KA, 0.6), { hL: KA.hL, hR: KA.hR, eR: null }, { fL: step(WD_FL, KA_FL), fR: KA_FR }), null],
    [33, null, D(KB, { twist: 2, pel: [0, 0, 17], head: -20, hL: [59, 27, 9], fR: [-70, -26, 12] }), { easeB: 'inout' }],
    [34, M(KA, { pel: [0, 0, 37] }, { fL: KA_FL, fR: KA_FR }), null],
    [42, KA, KB, { ease: 'inout', reseat: true }],
  ],
  marks: { success: [[17, 'Bar lifted'], [37, 'Back']], defense: [[17, 'Elbow clamped'], [22, 'Knee up']] },
});
