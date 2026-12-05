// Double butcher (right-hand ride): A bars the near arm and peels the far wrist off the mat; B pulls the elbows in.
// A drags the wrist across B's back, lifts both arms toward the head and runs the feet round: B's hips pile up over
// the shoulders (the stack), he tips across the far shoulder to the back and is held in the near fall.
// Defense: B tears the wrist free, gets the hand to the mat, pulls the knees under and bases up to the referee's position.
// Calmed 2026-12-03: no bridge on the back in the Success (B's feet come down and he turns flat; the 'Bridge' mark went
// with it) and one settle key of A into the hold, no head bob of B in the setup, one key less for B's base-up in the Fail;
// A's toes stay planted while he crawls up and while B tears free (see CALM of tools/dsl.mjs; at most three steps per clip).
import { move, D, O } from '../../tools/dsl.mjs';
import { KA, KB, PA, PB, OA, OB, BRIDGE_A, BASE_A, BASE_B } from '../../tools/poses_base.mjs';
import { M, mix, step, KA_FL, KA_FR, PA_FL, PA_FR, LEGS } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const BAR = O('lowerarm_l', [0, -2, 3], { name: 'Left arm barring the near elbow' });
const WRIST = O('hand_r', [0, -2, 3], { name: 'Right hand on the far wrist' });
const TOP_HIP = O('pelvis', [4, -4, 14], { name: 'Right hand over the stacked hips' });
const WAIST = O('spine_02', [0, -13, 0], { name: 'Right arm around the waist' });
const TIGHT = { hL: [40, 22, 9], eL: [-1, 0.3, 0.2], hR: [40, -22, 9], eR: [-1, -0.3, 0.2] };
const WIDE = { ...LEGS.prone, fL: [-72, 30, 12], fR: [-72, -30, 12] };
const OUT_L = [-0.3, 1, 0.3], OUT_R = [-0.3, -1, 0.3];
// A's toes after crawling up, the plants of the run round, and the feet of the referee's position
// (calm, 2026-12-03: the toes stay on the ride's plants while A crawls up; at most three steps per clip)
const C_FL = KA_FL, C_FR = KA_FR;
const R1_FR = [-36, 46, 12], R1_FL = [-12, 86, 12], R2_FR = [-8, 82, 12], R2_FL = [26, 106, 12];
const OA_FL = [7, 48, 14], OA_FR = [-42, 25, 11];

const A0 = M(KA, { base: [10, 14], yaw: -10, pel: [0, 0, 40], pitch: 72, spine: 12, head: -36, hL: BAR, hR: WRIST, eR: [0.3, -1, 0.2] }, { fL: C_FL, fR: C_FR });
// A on the way round: high on the toes over the stacked hips, then sprawled across the chest
const AD = M(D(A0, { base: [11, 15], pel: [0, 0, 44], pitch: 70, head: -32, kR: [0.4, 0.9, -0.2] }), {}, { fL: C_FL, fR: C_FR });
const A1 = D(A0, { base: [24, 42], yaw: -52, pel: [0, 0, 48], pitch: 68, spine: 10, head: -30, hL: PA.hL, hR: TOP_HIP, eR: null });
const A2 = D(BRIDGE_A, { hL: PA.hL, hR: TOP_HIP });
// B at the boundary: near hand on the back, far wrist peeled off the mat but the elbow still fighting
const B0 = D(KB, { head: -24, hyaw: 14, hL: [22, 12, 31], eL: OUT_L, hR: [34, -26, 15], eR: [-0.7, -0.8, 0.5], ...WIDE });
// B stacked: body of the stack by pitch (hips over the shoulders) and twist
const stack = (base, h, pitch, twist, o) => D(KB, { base, pel: [0, 0, h], pitch, twist, spine: 4, head: 14, ...o });

export default liftToes(move({
  id: 'DoubleButcher', name: 'Double butcher', side: 'R', from: 'BROKEN', to: 'NEARFALL', failTo: 'TOP', actor: 'A',
  start: { B: false },   // (start, 2026-12-04) B keeps the written start: eased, the heels' 5 cm spread on frames 1-3 counts as a step on the female rig
  share: { frame: 15, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, KA, KB],
    // A crawls up; the left hand slips under the near elbow
    [4, M(KA, { base: [3, 18], pel: [0, 0, 37], hL: O('lowerarm_l', [3, 4, 1]) }, { fL: KA_FL, fR: KA_FR }), null, { ease: 'out' }],
    [6, null, D(KB, { head: -26, ...TIGHT, fL: [-74, 26, 12], fR: [-74, -26, 12] })],
    // the bar goes in and the right hand finds the far wrist
    [9, M(KA, { base: [8, 16], yaw: -11, pel: [0, 0, 38], pitch: 74, hL: BAR, hR: WRIST, eR: [0.3, -1, 0.2] }, { fL: KA_FL, fR: KA_FR }), null],
    [11, null, D(KB, { head: -25, hyaw: 15, hL: [36, 26, 18], eL: [-0.6, 0.8, 0.5], hR: [42, -24, 9], eR: [-1, -0.5, 0.2], ...WIDE })],
    // boundary: near arm barred, far wrist off the mat and starting across the back
    [14, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the far wrist is dragged across the back; both arms are lifted toward the head
    [18, AD,
         D(KB, { pel: [0, 0, 17], spine: 4, head: 6, hyaw: 24, hL: [24, 10, 31], eL: OUT_L, hR: [24, -4, 31], eR: OUT_R, ...WIDE }), { ease: 'out' }],
    [20, M(mix(AD, A1, 0.2), { hL: BAR, hR: WRIST, eR: [0.3, -1, 0.2] }, { fL: C_FL, fR: step(C_FR, R1_FR) }), null],
    // B's hips come up to ease the shoulders: knees under, face on the mat, the weight piled on the shoulders
    [22, null, stack([21, 0], 27, 98, 14, { hL: [14, 3, 40], eL: OUT_L, hR: [14, -9, 37], eR: OUT_R, hyaw: 26,
                     fL: [-70, 28, 12], fR: [-70, -28, 12], kL: [0.1, 0.3, -1], kR: [0.1, -0.3, -1], fpL: -75, fpR: -75 })],
    [23, M(mix(AD, A1, 0.4), { hL: BAR, hR: WRIST, eR: [0.3, -1, 0.2] }, { fL: step(C_FL, R1_FL), fR: R1_FR }), null],
    [26, M(mix(AD, A1, 0.6), { hL: BAR, hR: WRIST, eR: [0.3, -1, 0.2] }, { fL: R1_FL, fR: step(R1_FR, R2_FR) }), null],
    // stacked on the far shoulder with the hips high; the top leg leaves the mat
    [27, null, stack([20, 0], 40, 112, 50, { hL: [16, -8, 45], eL: [-0.2, 1, 0], hR: [13, -14, 40], eR: [-0.4, -1, 0.3], hyaw: 20,
                     fL: [-52, 6, 30], fR: [-67, -22, 12], kL: [0.5, 0.8, -0.3], kR: [0.1, -0.2, -1], fyL: 60, fyR: 0, fpL: -50, fpR: -75 })],
    [29, M(mix(AD, A1, 0.8), { hL: BAR, hR: TOP_HIP }, { fL: step(R1_FL, R2_FL), fR: R2_FR }), null],
    // he tips over the shoulder; the hips start down on the far side
    [32, M(A1, {}, { fL: R2_FL, fR: step(R2_FR, PA_FR) }),
         stack([16, 0], 34, 104, 100, { hL: [12, -15, 33], eL: [-0.3, -1, 0.4], hR: [10, -13, 24], eR: [-0.5, -1, -0.1], hyaw: 0, head: 6,
                     fL: [-50, -14, 34], fR: [-58, 4, 14], kL: [0.4, 0.6, 0.6], kR: [0.4, 1, 0], fyL: 100, fyR: 90, fpL: -40, fpR: -50 })],
    [35, M(mix(A1, A2, 0.7), {}, { fL: step(R2_FL, PA_FL), fR: PA_FR }), null],
    // on the upper back with the hips still off the mat and the knees coming to the chest
    [37, null, stack([9, 0], 28, 98, 150, { hL: [11, -11, 17], eL: [-0.4, -1, -0.2], hR: [10, -3, 12], eR: [-0.5, 1, -0.2], hyaw: -10, head: 16,
                     fL: [-30, -22, 36], fR: [-32, 16, 30], kL: [0.6, -0.2, 0.8], kR: [0.6, 0.2, 0.8], fyL: 170, fyR: 160, fpL: -20, fpR: -20 })],
    [38, M(mix(A1, A2, 0.9), {}, { fL: PA_FL, fR: PA_FR }), null],
    // the feet come down and the arms come out from under him; A settles chest to chest and B is flat; then the hold
    [43, null, D(PB, { pel: [0, 0, 18], twist: 160, head: 4, hL: [34, -30, 16], eL: [-0.4, -1, 0], hR: [30, 18, 14], eR: [-0.5, 1, 0] })],
    [44, D(PA, { pel: [-2, 0, 34], pitch: 76 }), null],
    [50, null, PB, { easeB: 'inout' }],
    [54, PA, PB, { ease: 'inout', reseat: true }],
  ],
  defense: [
    // B tears the far wrist out of the grip and slaps the hand back on the mat
    [18, M(D(A0, { base: [11, 15], pel: [0, 0, 42], pitch: 70, head: -32, hR: WAIST, eR: null }), {}, { fL: C_FL, fR: C_FR }),
         D(B0, { head: -32, hyaw: 0, hR: [56, -30, 9], eR: [-0.5, -1, 0.3] }), { easeB: 'out' }],
    // he pushes off it and pulls the knees under; the bar slides down to the elbow
    [23, M(D(A0, { base: [2, 17], pel: [0, 0, 46], pitch: 68, head: -32, hL: O('lowerarm_l', [2, 0, 4]), hR: WAIST, eR: null }), {}, { fL: C_FL, fR: C_FR }),
         D(BASE_B, { pel: [0, 0, 27], pitch: 88, roll: 6, head: -30, hL: [34, 24, 14], eL: [-0.8, 0.8, 0.3], hR: [58, -28, 8], fL: [-70, 23, 11], fR: [-70, -23, 11] })],
    [26, M(D(A0, { base: [-2, 18], pel: [0, 0, 48], pitch: 68, hL: O('lowerarm_l', [2, 0, 4]), hR: WAIST, eR: null }), {}, { fL: step(C_FL, OA_FL, 9), fR: C_FR }), null],
    // near hand back to the mat, hips up: B is on hands and knees
    [29, M(BASE_A, { base: [-6, 19], yaw: -12, pel: [0, 0, 51], pitch: 66, hL: OA.hL, hR: OA.hR, fpL: 0, fyL: 25 }, { fL: OA_FL, fR: C_FR }), null],
    [32, null, D(OB, { pel: [-3, 0, 44], pitch: 82, head: -36, hL: [60, 23, 8], hR: [61, -23, 8], fL: [-46, 17, 11], fR: [-46, -17, 11] }), { easeB: 'inout' }],
    [33, M(OA, { base: [-7, 20], pel: [0, 0, 53], pitch: 64 }, { fL: OA_FL, fR: step(C_FR, OA_FR, 7) }), null],
    // both settle into the referee's position; then the hold
    [36, M(OA, { pel: [0, 0, 55], pitch: 60 }, { fL: OA_FL, fR: OA_FR }), null],
    [42, OA, OB, { ease: 'inout', reseat: true }],
  ],
  marks: { success: [[18, 'Wrist across'], [27, 'Stack'], [37, 'Back']], defense: [[18, 'Wrist free'], [29, 'Base']] },
}));
