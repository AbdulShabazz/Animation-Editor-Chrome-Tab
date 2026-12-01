// Double arm bar: A crawls up over the shoulders, bars the near arm behind B's back and pries the far elbow up as
// well; B pulls the elbows in, lifts the head and spreads the legs. A drives the chest over the shoulders and walks
// toward the head: B rolls across the far shoulder onto his own arms, bridges to drag them out and is held.
// Defense: B rips the far arm out before the second bar closes, posts the hand wide and flattens back out.
import { move, D, O } from '../../tools/dsl.mjs';
import { KA, KB, PA, PB, BRIDGE_A, BRIDGE_B } from '../../tools/poses_base.mjs';
import { M, mix, step, KA_FL, KA_FR, PA_FL, PA_FR, W_FL, W_FR, LEGS, B_T25, B_T60, B_T90, B_T135 } from './poses.mjs';

const BAR_L = O('lowerarm_l', [0, -2, 3], { name: 'Left arm barring the near elbow' });
const BAR_R = O('lowerarm_r', [0, 2, 3], { name: 'Right arm barring the far elbow' });
const TOP_HIP = O('pelvis', [4, -4, 14], { name: 'Right hand over the top hip' });
const TIGHT = { hL: [40, 22, 9], eL: [-1, 0.3, 0.2], hR: [40, -22, 9], eR: [-1, -0.3, 0.2] };
const WIDE = { ...LEGS.prone, fL: [-72, 30, 12], fR: [-72, -30, 12] };
const OUT_L = [-0.3, 1, 0.3], OUT_R = [-0.3, -1, 0.3];
// A's toes after crawling up over the shoulders, and where the left foot lands when the walk is stopped
const C_FL = [-36, 58, 12], C_FR = [-50, 22, 12], WD_FL = [-16, 78, 12];

// A: chest on the shoulder blades, both elbows hooked; then the body on the way round
const A0 = M(KA, { base: [10, 14], yaw: -10, pel: [0, 0, 40], pitch: 72, spine: 12, head: -36, hL: BAR_L, hR: BAR_R }, { fL: C_FL, fR: C_FR });
const AD = D(A0, { base: [14, 14], pel: [0, 0, 42], pitch: 74, head: -32 });
const A1 = D(A0, { base: [20, 34], yaw: -46, pel: [0, 0, 47], pitch: 68, spine: 10, head: -30, hR: TOP_HIP });
const A2 = D(BRIDGE_A, { hL: PA.hL, hR: TOP_HIP });
// B at the boundary: near hand already on the back, far elbow lifted but the hand still at the ribs
const B0 = D(KB, { head: -22, hyaw: 14, hL: [22, 12, 31], eL: OUT_L, hR: [36, -25, 14], eR: [-0.6, -0.8, 0.6], ...WIDE });

export default move({
  id: 'DoubleArmBar', name: 'Double arm bar', from: 'BROKEN', to: 'NEARFALL', failTo: 'BROKEN', actor: 'A',
  setup: [
    [0, KA, KB],
    // A crawls up; the left hand slips under the near elbow
    [4, M(KA, { base: [3, 18], pel: [0, 0, 37], hL: O('lowerarm_l', [3, 4, 1]) }, { fL: KA_FL, fR: step(KA_FR, C_FR, 7) }), null, { ease: 'out' }],
    // B pulls both elbows in tight and lifts the head
    [6, null, D(KB, { head: -26, ...TIGHT, fL: [-74, 26, 12], fR: [-74, -26, 12] })],
    // the near bar goes in; the right arm comes over the far shoulder and hooks the far elbow
    [9, M(KA, { base: [8, 16], yaw: -11, pel: [0, 0, 38], pitch: 74, hL: BAR_L, hR: BAR_R }, { fL: step(KA_FL, C_FL, 7), fR: C_FR }), null],
    [11, null, D(KB, { head: -30, hyaw: 15, hL: [36, 26, 18], eL: [-0.6, 0.8, 0.5], hR: [40, -22, 9], eR: [-1, -0.4, 0.2], ...WIDE })],
    // boundary: near arm barred, far elbow off the mat, A up on the toes over the shoulders
    [14, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the second bar closes; A's chest drives over the shoulders and B's face goes to the mat
    [17, AD, null, { ease: 'out' }],
    [18, null, D(KB, { pel: [0, 0, 17], spine: 2, head: 2, hyaw: 20, hL: [22, 10, 31], eL: OUT_L, hR: [22, -10, 31], eR: OUT_R, ...WIDE })],
    [20, M(mix(AD, A1, 0.3), { hR: BAR_R }, { fL: step(C_FL, W_FL), fR: C_FR }), null],
    [22, null, D(B_T25, { head: -6, hyaw: 24, hL: [22, 10, 32], eL: OUT_L, hR: [22, -8, 26], eR: OUT_R })],
    // B rolls onto the far arm, which is trapped under him; A's right hand goes over the top hip
    [23, M(mix(AD, A1, 0.6), { hR: TOP_HIP }, { fL: W_FL, fR: C_FR }), null],
    [26, M(mix(AD, A1, 0.8), { hR: TOP_HIP }, { fL: W_FL, fR: step(C_FR, W_FR) }),
         D(B_T60, { head: -10, hyaw: 20, hL: [22, -10, 33], eL: [-0.3, -0.2, 1], hR: [22, -17, 20], eR: [-0.4, -1, -0.1] })],
    [29, M(A1, {}, { fL: W_FL, fR: W_FR }), null],
    [31, null, D(B_T90, { head: -10, hyaw: -10, hL: [22, -16, 24], eL: [-0.3, -0.4, 1], hR: [22, -16, 14], eR: [-0.5, -1, 0] })],
    [32, M(mix(A1, A2, 0.33), { hL: BAR_L }, { fL: step(W_FL, PA_FL), fR: W_FR }), null],
    // past the top both arms are under B's own back; A's left arm goes around the head
    [35, M(mix(A1, A2, 0.66), { hL: PA.hL }, { fL: PA_FL, fR: W_FR }), null],
    [36, null, D(B_T135, { head: -6, hyaw: -20, hL: [22, -22, 12], eL: [-0.3, -1, 0], hR: [24, -6, 8], eR: [-0.6, -1, 0.2] })],
    [38, M(mix(A1, A2, 0.85), { hL: PA.hL }, { fL: PA_FL, fR: step(W_FR, PA_FR) }), null],
    // on the back with the arms trapped: B bridges high to pull them out, A sprawls and rides it
    [41, D(A2, { hR: PA.hR }), D(BRIDGE_B, { hL: [18, -16, 22], eL: [-0.4, -1, -0.2], hR: [20, 10, 18], eR: [-0.4, 1, -0.2] }), { easeB: 'out' }],
    [47, D(PA, { pel: [-2, 0, 34], pitch: 76 }), D(PB, { pel: [0, 0, 21], spine: -12, head: -8, hL: [38, -38, 14], hR: [38, 34, 16] })],
    [54, PA, PB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B rips the far arm out before the bar closes and reaches for the mat
    [17, AD, null, { ease: 'out' }],
    [18, null, D(B0, { head: -30, hyaw: 4, hR: [50, -32, 10], eR: [-0.6, -1, 0.4] })],
    [20, M(mix(AD, A1, 0.2), { hR: KA.hR }, { fL: step(C_FL, WD_FL), fR: C_FR }), null],
    // the far hand is posted wide with the arm straight: the turn has nothing to roll over
    [22, null, D(B0, { twist: 14, pel: [0, 0, 17], head: -32, hyaw: -8, hL: [22, 11, 31], hR: [58, -42, 9], eR: [-0.3, -1, 0.3], fR: [-70, -36, 12] })],
    [23, M(mix(AD, A1, 0.3), { hR: KA.hR }, { fL: WD_FL, fR: C_FR }), null],
    // B pushes back off the post and drags the near elbow down out of the bar
    [27, M(mix(AD, A1, 0.3), { pel: [0, 0, 45], pitch: 70, hR: KA.hR }, { fL: WD_FL, fR: C_FR }),
         D(B0, { twist: 4, pel: [0, 0, 20], head: -34, hyaw: 0, hL: [34, 25, 16], eL: [-0.7, 0.8, 0.4], hR: [60, -38, 9], eR: [-0.3, -1, 0.3], fR: [-70, -34, 12] })],
    // A slides back down to the ride
    [32, M(mix(A0, KA, 0.5), { hL: KA.hL, hR: KA.hR }, { fL: WD_FL, fR: step(C_FR, KA_FR, 7) }),
         D(KB, { pel: [0, 0, 18], head: -24, hL: [50, 28, 9], eL: [-0.6, 0.9, 0.2], hR: [60, -34, 9], fL: [-73, 26, 12], fR: [-72, -30, 12] })],
    [35, M(mix(A0, KA, 0.8), { hL: KA.hL, hR: KA.hR }, { fL: step(WD_FL, KA_FL), fR: KA_FR }), null],
    [38, M(KA, { pel: [0, 0, 37] }, { fL: KA_FL, fR: KA_FR }), D(KB, { pel: [0, 0, 16], head: -18 })],
    [43, KA, KB, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[18, 'Both arms barred'], [41, 'Back']], defense: [[18, 'Arm free'], [22, 'Post']] },
});
