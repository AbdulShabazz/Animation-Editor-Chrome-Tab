// Legs-in to double bar arm. From LEGS_RIDE (both legs in, a wrist in each hand).
// Setup: A crawls up over the shoulders with the hooks still in, slides both hands from the wrists to the elbows,
// bars the near (left) arm behind the back and pries the far elbow up as well; B pulls the elbows in and lifts the head.
// Success ("Legs-in to Double Bar Arm Success", Near-Pin): the second bar closes and A's chest drives over the
// shoulders; he steps the left hook out, brings the right leg over and walks round the head on the toes: B rolls
// across the far shoulder onto his own arms, bridges to drag them out and is held chest to chest (NEARFALL).
// Defense ("Legs-in to Double Bar Arm Fail", Legs Series): B rips the far arm out before the second bar closes,
// posts it wide, drags the near elbow down and pushes up; A keeps the hooks the whole time, slides back down, takes
// the wrists and stretches him (LEGS_RIDE).
import { move, D, O } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { PA, PB, BRIDGE_B } from '../../tools/poses_base.mjs';
import { B_T60, B_T90, B_T135 } from '../pins/poses.mjs';
import { LR_A, LR_B } from '../br_legs/poses.mjs';
import { V, M, mix, step, PA_FL, PA_FR, W_FL, W_FR, sideA, halfA, overA, HIP, T25 } from './poses.mjs';

const BAR_L = O('lowerarm_l', [0, -2, 3], { name: 'Left arm barring the near elbow' });
const BAR_R = O('lowerarm_r', [0, 2, 3], { name: 'Right arm barring the far elbow' });
const ELBOW_L = O('lowerarm_l', [3, 4, 1], { name: 'Left hand outside the near elbow' });
const ELBOW_R = O('lowerarm_r', [3, -4, 1], { name: 'Right hand outside the far elbow' });
const FAR_SH = O('upperarm_r', [-3, -6, 8], { name: 'Right hand on the far shoulder' });
const UPPER_L = O('upperarm_l', [-3, 6, 7], { name: 'Left hand slips to the upper arm' });
const wristL = O('hand_l', [-3, 0, 4], { name: 'Left hand back on the left wrist' }), wristR = O('hand_r', [-3, 0, 4], { name: 'Right hand back on the right wrist' });
const EL_L = [-0.3, 1, 0.3], EL_R = [-0.3, -1, 0.3];
// A's toes after the hooks are out (he is high over the shoulders)
const C_FL = [-38, 58, 12], C_FR = [-50, 36, 12];
const OUT_L = { fpL: -65, wfyL: 2, wkL: [0.3, 0.8, -0.6] };

// ---- setup: the crawl up the back with the hooks in
const A_CRAWL = V(LR_A, { at: [13, 2, 38], pitch: 82, spine: 8, head: -32, hyaw: 0, hL: ELBOW_L, hR: ELBOW_R });
const B_TIGHT = V(LR_B, { head: -26, hyaw: 6, whL: [61, 24, 10], eL: [-1, 0.3, 0.6], whR: [61, -24, 10], eR: [-1, -0.3, 0.6] });
const A_NEAR = V(LR_A, { at: [15, 5, 39], yaw: -2, pitch: 80, spine: 10, head: -34, hyaw: 14, hL: BAR_L, hR: ELBOW_R });
const B_PRY = V(LR_B, { head: -30, hyaw: 15, whL: [58, 26, 18], eL: [-0.6, 0.8, 0.6], whR: [61, -24, 10], eR: [-1, -0.3, 0.6] });
const A_BOTH = V(LR_A, { at: [16, 6, 40], yaw: -2, pitch: 78, spine: 12, head: -36, hyaw: 16, hL: BAR_L, hR: BAR_R });
const B_BACK = V(LR_B, { head: -26, hyaw: 16, hL: [22, 12, 30], eL: EL_L, whR: [60, -24, 11], eR: [-0.8, -0.6, 0.4] });
// boundary: near arm barred behind the back, far elbow off the mat but the hand still at the ribs
const A0 = V(LR_A, { at: [16, 7, 41], yaw: -3, pitch: 76, spine: 12, head: -36, hyaw: 16, hL: BAR_L, hR: BAR_R });
const B0 = V(LR_B, { head: -22, hyaw: 14, hL: [22, 12, 31], eL: EL_L, whR: [58, -25, 14], eR: [-0.6, -0.8, 0.6] });

// ---- success
const A_DRIVE = V(A0, { at: [18, 8, 43], pitch: 74, head: -32 });
const B_FACE = V(B0, { at: [22, 0, 17], spine: 2, head: 2, hyaw: 20, hL: [22, 10, 31], hR: [22, -10, 31], eR: EL_R });
const A_STEP = V(A_DRIVE, { at: [17, 9, 43], yaw: -5, wfL: C_FL, ...OUT_L, wfR: [-48, -36, 26], fpR: -50, wfyR: -40 });
const B_TIP = V(B_FACE, { twist: 12, head: -2, hyaw: 22, wfL: [-49, 22, 13] });
const A_CROSS = V(A_STEP, { at: [16, 11, 43], yaw: -7, pitch: 73, wfR: [-54, 7, 30], wfyR: -20, wkR: [0.6, -0.2, -0.8] });
const S0 = sideA({ base: [14, 16], pel: [0, 0, 46], pitch: 68, hL: BAR_L, hR: BAR_R }, { fL: C_FL, fR: C_FR });
const S1 = halfA(S0, { hR: HIP });
const S2 = overA({ hR: HIP });

// ---- defense
const B_RIP = V(B0, { head: -30, hyaw: 4, whR: [72, -32, 10], eR: [-0.6, -1, 0.4] });
const A_CHASE = V(A0, { at: [17, 7, 43], pitch: 74, head: -34, hR: FAR_SH });
const B_POST = V(B0, { twist: 12, at: [22, 0, 17], head: -32, hyaw: -8, hL: [22, 11, 31], whR: [80, -42, 9], eR: [-0.3, -1, 0.3] });
const A_HANG = V(A0, { at: [16, 7, 45], pitch: 72, head: -30, hR: FAR_SH });
const B_DRAG = V(B0, { twist: 4, at: [22, 0, 21], spine: -12, head: -34, hyaw: 0, whL: [58, 25, 15], eL: [-0.7, 0.8, 0.4], whR: [82, -38, 9], eR: [-0.3, -1, 0.3] });
const A_BACK = V(LR_A, { at: [13, 1, 43], yaw: -1, pitch: 78, spine: 8, head: -28, hyaw: -22, hL: UPPER_L, hR: FAR_SH });
const B_FREE = V(LR_B, { at: [23, 0, 20], pitch: 84, spine: -10, head: -30, hyaw: 14, whL: [76, 27, 8], eL: [-0.6, 0.9, 0.3], whR: [80, -30, 8] });
const A_SINK = V(LR_A, { at: [11, 0, 37], pitch: 86, head: -34, hyaw: -12, hL: wristL, hR: wristR, wfL: [-45, 39, 23], wfR: [-45, -39, 23] });
const B_FLAT = V(LR_B, { head: -18, hyaw: -14, whL: [78, 30, 9], whR: [74, -27, 9] });
const A_STRETCH = V(LR_A, { at: [12, 0, 34], pitch: 88, spine: -2, head: -18, hyaw: -30, hL: wristL, hR: wristR, wfL: [-45, 39, 24], wfR: [-45, -39, 24] });
const B_STRETCH = V(LR_B, { at: [22, 0, 14], spine: -14, head: -26, hyaw: 26, whL: [74, 30, 9], whR: [78, -27, 9], wfL: [-46, 33, 17], wfR: [-46, -33, 17] });

export default move({
  id: 'LegsInDoubleBarArm', name: 'Legs-in to double bar arm', from: 'LEGS_RIDE', to: 'NEARFALL', failTo: 'LEGS_RIDE', actor: 'A',
  share: { frame: 25, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, LR_A, LR_B],
    // A crawls up; both hands slide from the wrists to the elbows
    [5, A_CRAWL, null, { ease: 'out' }],
    [7, null, B_TIGHT],
    // the near bar goes in
    [11, A_NEAR, null],
    [13, null, B_PRY],
    // the right arm hooks the far elbow
    [17, A_BOTH, null],
    [19, null, B_BACK],
    [24, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the second bar closes; A's chest drives over the shoulders and B's face goes to the mat
    [27, A_DRIVE, null, { ease: 'out' }],
    [28, null, B_FACE],
    // the left hook steps out, the right one lifts
    [31, A_STEP, B_TIP],
    // the right leg comes over both of his legs
    [34, A_CROSS, null],
    [37, M(mix(S0, S1, 0.15), { hR: BAR_R }, { fL: C_FL, fR: C_FR }),
         T25({ head: -6, hyaw: 24, hL: [22, 10, 32], eL: EL_L, hR: [22, -8, 26], eR: EL_R })],
    // B rolls onto the far arm, which is trapped under him; A's right hand goes over the top hip
    [40, M(mix(S0, S1, 0.4), { hR: HIP }, { fL: step(C_FL, W_FL), fR: C_FR }), null],
    [43, M(mix(S0, S1, 0.65), { hR: HIP }, { fL: W_FL, fR: C_FR }), null],
    [46, M(mix(S0, S1, 0.85), { hR: HIP }, { fL: W_FL, fR: step(C_FR, W_FR) }),
         D(B_T60, { head: -10, hyaw: 20, hL: [22, -10, 33], eL: [-0.3, -0.2, 1], hR: [22, -17, 20], eR: [-0.4, -1, -0.1] })],
    [49, M(S1, {}, { fL: W_FL, fR: W_FR }), null],
    [52, M(mix(S1, S2, 0.33), { hL: BAR_L }, { fL: step(W_FL, PA_FL), fR: W_FR }),
         D(B_T90, { head: -10, hyaw: -10, hL: [22, -16, 24], eL: [-0.3, -0.4, 1], hR: [22, -16, 14], eR: [-0.5, -1, 0] })],
    // past the top both arms are under his own back; A's left arm goes around the head
    [55, M(mix(S1, S2, 0.66), { hL: PA.hL }, { fL: PA_FL, fR: W_FR }), null],
    [58, M(mix(S1, S2, 0.85), { hL: PA.hL }, { fL: PA_FL, fR: step(W_FR, PA_FR) }),
         D(B_T135, { head: -6, hyaw: -20, hL: [22, -22, 12], eL: [-0.3, -1, 0], hR: [24, -6, 8], eR: [-0.6, -1, 0.2] })],
    // on the back with the arms trapped: B bridges high to pull them out, A sprawls and rides it
    [62, D(S2, { hR: PA.hR }), D(BRIDGE_B, { hL: [18, -16, 22], eL: [-0.4, -1, -0.2], hR: [20, 10, 18], eR: [-0.4, 1, -0.2] }), { easeB: 'out' }],
    // the bridge collapses with the arms still under him; a second lift drags them out, the chest stays on
    [69, D(PA, { pel: [-2, 0, 34], pitch: 76 }), D(PB, { pel: [0, 0, 21], spine: -12, head: -8, hL: [38, -38, 14], eL: [-1, -0.3, 0], hR: [38, 34, 16], eR: [-1, 0.3, 0] })],
    [76, ENDRUN(D(PA, { pel: [-2, 0, 35], pitch: 75 })), D(PB, { pel: [0, 0, 22], twist: 190, spine: -14, head: -8, hL: [46, -40, 24], hR: [46, 36, 22] })],
    [84, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B rips the far arm out before the bar closes and reaches for the mat
    [27, A_DRIVE, null, { ease: 'out' }],
    [28, null, B_RIP],
    [31, A_CHASE, null],
    // the far hand is posted wide with the arm straight: the turn has nothing to roll over
    [33, null, B_POST],
    [36, A_HANG, null],
    // B pushes back off the post and drags the near elbow down out of the bar
    [38, null, B_DRAG],
    [42, A_BACK, null],
    [44, null, B_FREE],
    // A slides back down, sinks the hooks and takes the wrists
    [48, A_SINK, null],
    [50, null, B_FLAT, { ease: 'out' }],
    [56, A_STRETCH, null],
    [58, null, B_STRETCH],
    [68, LR_A, LR_B, { ease: 'out' }],
  ],
  marks: { success: [[28, 'Both arms barred'], [37, 'Legs out'], [52, 'Exposure'], [62, 'Mat']], defense: [[28, 'Arm free'], [33, 'Post'], [42, 'Break'], [50, 'Control']] },
});
