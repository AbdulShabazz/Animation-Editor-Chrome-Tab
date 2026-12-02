// Legs-in bar arm (right-hand ride: the bar goes on the opponent's left arm with A's left arm).
// From LEGS_RIDE (both legs in, a wrist in each hand). Setup: A stretches him with the hooks, lets the left wrist go
// and threads the left arm under the near elbow and over the back; B pulls the elbows in and lifts the head.
// Success ("Legs-in Bar Arm Success", Near-Pin): A lifts the bar, the near shoulder comes off the mat; A steps the
// left hook out, brings the right leg over both of his legs and walks round the head on the toes: B rolls across the
// far shoulder with the arm trapped behind him, bridges, lifts once more and is held chest to chest (NEARFALL).
// Defense ("Legs-in Bar Arm Fail"): B clamps the elbow to the ribs, rips the far wrist out, posts it wide, drags the
// elbow forward out of the bar and pushes up; A sinks the hooks again, takes the wrists back and stretches him
// (LEGS_RIDE).
import { move, D, O } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { PA, PB, BRIDGE_B } from '../../tools/poses_base.mjs';
import { B_T60, B_T90, B_T135 } from '../pins/poses.mjs';
import { LR_A, LR_B } from '../br_legs/poses.mjs';
import { V, M, mix, step, KA_FL, PA_FL, PA_FR, W_FL, W_FR, sideA, halfA, overA, HIP, T25 } from './poses.mjs';

const BAR = O('lowerarm_l', [0, -2, 3], { name: 'Left arm barring the near elbow' });
const ELBOW = O('lowerarm_l', [3, 4, 1], { name: 'Left hand outside the near elbow' });
const UPPER = O('upperarm_l', [-3, 6, 7], { name: 'Left hand slips to the upper arm' });
const FAR_SH = O('upperarm_r', [-3, -6, 8], { name: 'Right hand on the far shoulder' });
const wristL = O('hand_l', [-3, 0, 4], { name: 'Left hand back on the left wrist' }), wristR = O('hand_r', [-3, 0, 4], { name: 'Right hand back on the right wrist' });
const ELBOW_OUT = [-0.3, 1, 0.1];

// ---- setup
const A_STRETCH = V(LR_A, { at: [12, 0, 34], pitch: 88, spine: -2, head: -18, hyaw: -14, wfL: [-45, 39, 24], wfR: [-45, -39, 24] });
const B_ARCH = V(LR_B, { at: [22, 0, 14], spine: -14, head: -30, hyaw: 6, whL: [72, 27, 9], whR: [73, -27, 9], wfL: [-46, 33, 17], wfR: [-46, -33, 17] });
const A_REACH = V(LR_A, { at: [11, 4, 37], yaw: -2, head: -32, hyaw: 12, hL: ELBOW });
const B_TIGHT = V(LR_B, { head: -28, hyaw: 14, whL: [61, 24, 10], eL: [-1, 0.3, 0.6], whR: [61, -24, 10], eR: [-1, -0.3, 0.6] });
const A_THREAD = V(LR_A, { at: [10, 6, 39], yaw: -4, pitch: 80, spine: 10, head: -34, hyaw: 14, hL: BAR });
const B_PRY = V(LR_B, { twist: 4, head: -30, hyaw: 16, whL: [62, 26, 12], eL: [-0.9, 0.5, 0.6], whR: [61, -24, 10], eR: [-1, -0.3, 0.6] });
// boundary: the bar is in and the elbow is pried off the mat; both hooks are still in
const A0 = V(LR_A, { at: [10, 8, 41], yaw: -5, pitch: 75, spine: 12, head: -36, hyaw: 16, hL: BAR });
const B0 = V(LR_B, { twist: 10, head: -24, hyaw: 20, whL: [62, 27, 15], eL: [-0.6, 0.8, 0.6], whR: [60, -25, 10], eR: [-0.8, -0.6, 0.6] });

// ---- success: the left hook steps out first, then the right leg comes over both of his legs; then the walk round the head
const OUT_L = { fpL: -65, wfyL: 2, wkL: [0.3, 0.8, -0.6] };
const FR1 = [-54, 36, 12];                    // the right toes beside his left leg
const A_LIFT = V(A0, { at: [10, 10, 42], yaw: -6, pitch: 74, wfL: [-46, 49, 23], fpL: -50, wfyL: 40, wkL: [0.3, 0.6, -0.7] });
const A_STEP = V(A_LIFT, { at: [9, 13, 42], yaw: -8, pitch: 73, wfL: KA_FL, ...OUT_L, wfR: [-48, -36, 26], fpR: -50, wfyR: -40 });
const A_CROSS = V(A_STEP, { at: [8, 15, 42], yaw: -9, pitch: 72, wfR: [-61, 8, 29], wfyR: -20, wkR: [0.6, -0.2, -0.8] });
const S0 = sideA({ base: [6, 19], pel: [0, 0, 45], pitch: 67, hL: BAR, hR: LR_A.hR, eR: [0.3, -1, -0.1] }, { fR: FR1 });
const S1 = halfA(S0, { hR: HIP, eR: null });
const S2 = overA({ hR: HIP });
const B_UP = V(B0, { twist: 15, at: [22, 0, 16], head: -20, hyaw: 24, hL: [22, 12, 31], eL: ELBOW_OUT, whR: [54, -23, 8], wfL: [-49, 23, 13] });

// ---- defense
const A_TRY = V(A0, { at: [10, 10, 44], pitch: 71, head: -32 });
const B_CLAMP = V(B0, { twist: 16, at: [22, 0, 16], head: -18, hyaw: 10, whL: [61, 24, 10], eL: [-1, 0.3, 0.6], whR: [60, -25, 13], eR: [-1, -0.3, 0.6] });
const A_TRY2 = V(A0, { at: [12, 10, 45], pitch: 69, spine: 14, head: -30, hR: FAR_SH });
const B_POST = V(B0, { twist: 6, at: [22, 0, 17], head: -30, hyaw: -8, whL: [80, 36, 8], eL: [-0.7, 0.6, -0.3], whR: [80, -38, 9], eR: [-0.3, -1, 0.2] });
const A_SLIP = V(A0, { at: [11, 6, 44], yaw: -3, pitch: 76, head: -34, hL: UPPER, hR: FAR_SH });
const B_PUSH = V(LR_B, { at: [23, 0, 21], pitch: 84, spine: -14, head: -30, hyaw: 0, whL: [76, 25, 8], whR: [76, -26, 8] });
const A_SINK = V(LR_A, { at: [11, 2, 37], pitch: 86, head: -34, hyaw: -10, hL: wristL, hR: wristR, wfL: [-45, 39, 23], wfR: [-45, -39, 23] });
const B_FLAT = V(LR_B, { head: -18, hyaw: -16, whL: [78, 30, 9], whR: [74, -26, 9] });
const A_STRETCH2 = V(A_STRETCH, { head: -24, hyaw: -30, hL: wristL, hR: wristR });
const B_STRETCH = V(LR_B, { at: [22, 0, 14], spine: -14, head: -26, hyaw: 26, whL: [74, 30, 9], whR: [78, -27, 9], wfL: [-46, 33, 17], wfR: [-46, -33, 17] });
const A_EASE = V(LR_A, { at: [10, 0, 38], head: -32, hL: wristL, hR: wristR });

export default move({
  id: 'LegsInBarArm', name: 'Legs-in bar arm', side: 'R', from: 'LEGS_RIDE', to: 'NEARFALL', failTo: 'LEGS_RIDE', actor: 'A',
  share: { frame: 24, mode: 'avg', ease: 'inout' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, LR_A, LR_B],
    // the stretch: hips down, hooks lifted and spread
    [5, A_STRETCH, null, { ease: 'out' }],
    [7, null, B_ARCH],
    // the left hand lets the wrist go and slips outside the near elbow
    [11, A_REACH, null],
    [13, null, B_TIGHT],
    [17, A_THREAD, null],
    [19, null, B_PRY],
    [22, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the bar is lifted behind the back and the near shoulder comes up; the left hook steps out
    [26, A_LIFT, B_UP],
    [29, A_STEP, null],
    // the right leg comes out of the hook and over both of his legs
    [32, A_CROSS, T25({ head: -20, hyaw: 24, hL: [22, 12, 31], eL: ELBOW_OUT, hR: [30, -22, 8], eR: [-0.6, -1, 0.1] })],
    // both legs out, up on the toes beside the left hip
    [35, M(mix(S0, S1, 0.15), { hR: LR_A.hR, eR: [0.3, -1, -0.1] }, { fL: KA_FL, fR: FR1 }), null],
    [38, M(mix(S0, S1, 0.35), { hR: HIP, eR: null }, { fL: step(KA_FL, W_FL), fR: FR1 }), null],
    [41, M(mix(S0, S1, 0.6), { hR: HIP, eR: null }, { fL: W_FL, fR: FR1 }), null],
    // the near shoulder comes over; B reaches back with the top leg for the mat
    [44, M(mix(S0, S1, 0.82), { hR: HIP, eR: null }, { fL: W_FL, fR: step(FR1, W_FR) }),
         D(B_T60, { head: -14, hyaw: 20, hL: [22, -10, 33], eL: [-0.3, -0.2, 1], hR: [34, -8, 7], eR: [-1, 0, 0.4] })],
    [47, M(S1, {}, { fL: W_FL, fR: W_FR }), null],
    [50, M(mix(S1, S2, 0.33), { hL: BAR }, { fL: step(W_FL, PA_FL), fR: W_FR }),
         D(B_T90, { head: -10, hyaw: -10, hL: [22, -16, 24], eL: [-0.3, -0.4, 1], hR: [36, 8, 8], eR: [-1, 0.5, 0.5] })],
    // past the top: his own weight traps the arm, the left arm goes around the head
    [53, M(mix(S1, S2, 0.66), { hL: PA.hL }, { fL: PA_FL, fR: W_FR }), null],
    [56, M(mix(S1, S2, 0.85), { hL: PA.hL }, { fL: PA_FL, fR: step(W_FR, PA_FR) }),
         D(B_T135, { head: -6, hyaw: -20, hL: [22, -22, 12], eL: [-0.3, -1, 0], hR: [40, 26, 16], eR: [-1, 0.4, 0] })],
    // on the back: B bridges at once, A sprawls the hips back and rides it
    [60, D(S2, { hR: PA.hR }), D(BRIDGE_B, { hL: [30, -34, 14], hR: [44, 32, 24] }), { easeB: 'out' }],
    // the bridge collapses under the chest; he lifts and turns the hips toward A once more and is ridden out
    [67, D(PA, { pel: [-2, 0, 34], pitch: 76 }), D(PB, { pel: [0, 0, 20], spine: -12, head: -8, hL: [50, -40, 24] })],
    [74, ENDRUN(D(PA, { pel: [-2, 0, 35], pitch: 75 })), D(PB, { pel: [0, 0, 22], twist: 170, spine: -14, head: -8, hL: [50, -40, 22], hR: [48, 38, 28] })],
    [82, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // A lifts, but the elbow is clamped to the ribs: the bar has no lever
    [25, A_TRY, null],
    [26, null, B_CLAMP, { ease: 'out' }],
    [30, A_TRY2, null],
    // the far wrist is ripped out and posted wide; the hips press flat
    [31, null, B_POST],
    // the elbow is dragged forward out of the bar
    [36, A_SLIP, null],
    [37, null, B_PUSH],
    // A drops the weight back on the hips, lifts the hooks and takes the wrists again
    [42, A_SINK, null],
    [44, null, B_FLAT, { ease: 'out' }],
    [50, A_STRETCH2, null],
    [52, null, B_STRETCH],
    [58, A_EASE, null],
    [66, LR_A, LR_B, { ease: 'out' }],
  ],
  marks: { success: [[26, 'Lift'], [35, 'Legs out'], [50, 'Exposure'], [60, 'Mat']], defense: [[26, 'Elbow clamped'], [31, 'Post'], [36, 'Break'], [44, 'Control']] },
});
