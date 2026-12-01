// Side legs ride, turn toward the side the legs are on ("Right Legs-In Turn Right"; mirrored "Left Legs-In Turn Left").
// From SIDE_LEGS_RIDE: A lies across B's back with the figure-four round the right leg, right hand hooked under the
// far (left) arm, left hand on the far hip.
// Setup: A arches and lifts the laced leg, B is tipped onto the left hip and posts the far hand; A moves the hook
// down to the far elbow and peels it off the mat while B drives the lifted hip back down toward the right.
// Success (Near-Pin): A goes with that push. He drags the far arm through to the small of the back, throws both
// legs over to the left side and bars the arm with the left arm; B has no post on the left and no knee to stop him
// on the right: he is walked over the right shoulder onto the back, bridges twice, and A settles chest to chest
// (NEARFALL).
// Defense = Fail (Pin Series): B posts the far hand wide with the arm straight, so it cannot be pulled through, and
// kicks the laced leg straight; the figure-four pops open, A comes off the hip to the ordinary ride, rides out one
// push-up and flattens him (BROKEN).
import { move, D, O } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { KA, KB, PA, PB, BRIDGE_B } from '../../tools/poses_base.mjs';
import { B_T60, B_T90, B_T135 } from '../pins/poses.mjs';
import { SL_A, SL_B } from '../br_legs/poses.mjs';
import { V, M, mix, step, KA_FL, KA_FR, PA_FL, PA_FR, W_FL, W_FR, sideA, halfA, overA, HIP, T25 } from './poses.mjs';

const FAR_ELBOW = O('lowerarm_l', [-3, 5, 2], { name: 'Right hand hooks the far elbow' });
const ARMPIT = O('upperarm_l', [-5, 8, 3], { name: 'Right hand slips back to the armpit' });
const BAR = O('lowerarm_l', [0, -2, 3], { name: 'Left arm barring the arm behind the back' });
const KA_L = O('lowerarm_l', [2, 0, 7], { name: 'Left hand on the near forearm' }), KA_R = O('upperarm_r', [-4, -6, 9], { name: 'Right hand on the far shoulder' });
const ELBOW_OUT = [-0.3, 1, 0.3];
const FR1 = [-54, 36, 12];                    // A's right toes beside B's left leg after the legs are thrown over
const OUT_R = { fpR: -65, wfyR: -20, wkR: [0.8, -0.1, -0.6] };

// ---- setup
const A_ARCH = V(SL_A, { at: [8, -13, 41], pitch: 78, spine: 4, head: -28, wfL: [-21, -32, 24], wfR: [-46, -19, 28] });
const B_TIP = V(SL_B, { twist: -28, at: [22, 1, 16], head: -18, hyaw: -30, whL: [76, 36, 8], eL: [-0.5, 1, 0.3], whR: [78, -30, 9], wfR: [-22, -18, 56] });
const A_HOOK = V(A_ARCH, { at: [10, -10, 39], yaw: 52, pitch: 82, spine: 8, head: -32, hR: FAR_ELBOW, wfL: [-22, -33, 20], wfR: [-47, -19, 25] });
const B_FIGHT = V(B_TIP, { twist: -6, at: [22, 0, 15], head: -26, hyaw: -10, whL: [64, 27, 10], eL: [-1, 0.3, 0.5], whR: [78, -36, 9], wfR: [-27, -21, 42] });
const A_PEEL = V(A_HOOK, { at: [9, -9, 41], yaw: 48, pitch: 79, spine: 12, head: -34, wfL: [-23, -33, 17] });
const B_PRY = V(B_FIGHT, { twist: 2, head: -28, hyaw: 4, whL: [62, 27, 13], eL: [-0.7, 0.8, 0.6] });
// boundary: the far elbow is off the mat, B is pushing the hips back to the right, the lace is giving
const A0 = V(A_HOOK, { at: [8, -7, 42], yaw: 44, pitch: 77, spine: 12, head: -36, wfL: [-25, -33, 15], wfR: [-48, -19, 22] });
const B0 = V(B_FIGHT, { twist: 6, at: [22, -1, 16], head: -26, hyaw: 12, whL: [60, 28, 16], eL: [-0.6, 0.8, 0.6], whR: [76, -34, 9], wfR: [-33, -22, 37] });

// ---- success: the arm is dragged through, the legs are thrown over, then the walk round the head
const A_DRAG = V(A0, { at: [7, -4, 43], yaw: 38, pitch: 76, wfL: [-36, -17, 18], fpL: -45, wfyL: -30, wkL: [0.2, 0.2, -1], wfR: [-56, -21, 28], fpR: -55, wfyR: -10 });
const B_PULLED = V(B0, { twist: 10, at: [22, 0, 16], head: -8, hyaw: 20, hL: [28, 22, 22], eL: [-0.5, 0.9, 0.5], whR: [74, -32, 9], wfR: [-49, -24, 22], fpR: -60 });
const A_THROW = V(A_DRAG, { at: [5, 3, 44], yaw: 24, pitch: 74, hL: BAR, hR: HIP, wfL: [-46, 24, 30], wfyL: 10, wkL: [0.3, 0.6, -0.7], wfR: [-62, 4, 30], wkR: [0.6, -0.2, -0.8] });
const B_T14 = V(B_PULLED, { twist: 14, head: -12, hyaw: 24, hL: [22, 12, 31], eL: ELBOW_OUT, whR: [60, -24, 8], eR: [-0.6, -1, 0.3], wfL: [-54, 21, 12], wfR: [-53, -26, 12], fpR: -80, wkR: [0.2, -0.4, -1] });
const S0 = sideA({ hL: BAR, hR: HIP }, { fR: FR1 });
const S1 = halfA(S0);
const S2 = overA({ hR: HIP });

// ---- defense
const A_SLIP = V(A0, { at: [7, -5, 43], yaw: 40, hR: ARMPIT });
const B_POST = V(B0, { twist: 2, at: [22, 0, 16], head: -30, hyaw: 16, whL: [86, 40, 9], eL: [-0.3, 1, 0.3], whR: [78, -34, 9], wfR: [-50, -25, 19], fpR: -70 });
const A_LOST = V(A_SLIP, { at: [6, -2, 42], yaw: 34, wfL: [-42, -12, 14], fpL: -50, wfyL: -20, wkL: [0.3, 0.3, -0.9], wfR: [-56, -22, 17] });
const B_HEAVY = V(B_POST, { twist: 0, at: [22, 0, 14], spine: -8, head: -22, hyaw: 4, wfL: [-53, 27, 12], wfR: [-53, -27, 12], fpR: -85, wkR: [0.1, -0.3, -1] });
const A_COME = V(A_LOST, { at: [3, 7, 43], yaw: 14, pitch: 76, hL: KA_L, hR: KA_R, wfL: [-45, 28, 28], wfyL: 10, wkL: [0.4, 0.6, -0.7], wfR: [-61, -2, 14], ...OUT_R });
const B_PUSHUP = V(B_HEAVY, { at: [22, 0, 19], spine: -14, head: -32, whL: [80, 34, 9], eL: [-0.5, 1, 0.3], whR: [76, -30, 8], eR: [-0.5, -1, 0.3] });
const A_SIDE = M(KA, { base: [0, 16], yaw: -8, pel: [0, 0, 42], pitch: 73, hL: KA_L, hR: KA_R }, { fL: KA_FL, fR: [-61, 11, 21] });
const B_UP2 = D(KB, { pel: [0, 0, 21], pitch: 86, spine: -14, head: -30, hL: [56, 26, 9], hR: [58, -30, 9], eL: [-0.5, 1, 0.3], eR: [-0.5, -1, 0.3] });
const B_DOWN = D(KB, { pel: [0, 0, 14], spine: -2, head: -6, hyaw: -24, hL: [64, 36, 9], hR: [62, -36, 9] });

export default move({
  id: 'SideLegsTurnSame', name: 'Side legs ride: turn toward the legs', side: 'R', from: 'SIDE_LEGS_RIDE', to: 'NEARFALL', failTo: 'BROKEN', actor: 'A',
  setup: [
    [0, SL_A, SL_B],
    // A arches: the laced leg is lifted and B is tipped onto the far hip
    [5, A_ARCH, null, { ease: 'out' }],
    [7, null, B_TIP],
    // the hook moves down to the far elbow; B drives the hip back down and pulls the elbow in
    [11, A_HOOK, null],
    [13, null, B_FIGHT],
    [17, A_PEEL, null],
    [19, null, B_PRY],
    [22, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the far arm is dragged back along the ribs; the figure-four opens
    [25, A_DRAG, null],
    [26, null, B_PULLED, { ease: 'out' }],
    // both legs are thrown over to the left side; the left arm takes the bar
    [29, A_THROW, null],
    [30, null, B_T14],
    [33, M(S0, {}, { fL: KA_FL, fR: FR1 }), null],
    [37, M(mix(S0, S1, 0.35), {}, { fL: step(KA_FL, W_FL), fR: FR1 }),
         T25({ head: -20, hyaw: 24, hL: [22, 12, 31], eL: ELBOW_OUT, hR: [30, -22, 8], eR: [-0.6, -1, 0.3] })],
    [40, M(mix(S0, S1, 0.6), {}, { fL: W_FL, fR: FR1 }), null],
    // the near shoulder comes over; B reaches back with the top leg for the mat
    [43, M(mix(S0, S1, 0.82), {}, { fL: W_FL, fR: step(FR1, W_FR) }),
         D(B_T60, { head: -14, hyaw: 20, hL: [22, -10, 33], eL: [-0.3, -0.2, 1], hR: [34, -8, 7], eR: [-1, 0, 0.4] })],
    [46, M(S1, {}, { fL: W_FL, fR: W_FR }), null],
    [49, M(mix(S1, S2, 0.33), { hL: BAR }, { fL: step(W_FL, PA_FL), fR: W_FR }),
         D(B_T90, { head: -10, hyaw: -10, hL: [22, -16, 24], eL: [-0.3, -0.4, 1], hR: [36, 8, 8], eR: [-1, 0.5, 0.5] })],
    // past the top: his own weight traps the arm, the left arm goes around the head
    [52, M(mix(S1, S2, 0.66), { hL: PA.hL }, { fL: PA_FL, fR: W_FR }), null],
    [55, M(mix(S1, S2, 0.85), { hL: PA.hL }, { fL: PA_FL, fR: step(W_FR, PA_FR) }),
         D(B_T135, { head: -6, hyaw: -20, hL: [22, -22, 12], eL: [-0.3, -1, 0], hR: [40, 26, 16], eR: [-1, 0.4, 0] })],
    // on the back: B bridges at once, A sprawls the hips back and rides it
    [59, D(S2, { hR: PA.hR }), D(BRIDGE_B, { hL: [30, -34, 14], hR: [44, 32, 24] }), { easeB: 'out' }],
    // the bridge collapses under the chest; he lifts and turns the hips toward A once more and is ridden out
    [66, D(PA, { pel: [-2, 0, 34], pitch: 76 }), D(PB, { pel: [0, 0, 20], spine: -12, head: -8, hL: [50, -40, 24] })],
    [73, ENDRUN(D(PA, { pel: [-2, 0, 35], pitch: 75 })), D(PB, { pel: [0, 0, 22], twist: 170, spine: -14, head: -8, hL: [50, -40, 22], hR: [48, 38, 28] })],
    [80, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B posts the far hand wide with the arm straight and kicks the laced leg straight
    [25, A_SLIP, null],
    [26, null, B_POST, { ease: 'out' }],
    // the figure-four pops open
    [30, A_LOST, null],
    [31, null, B_HEAVY],
    // A comes off the hip across the back to the left side; B pushes up under him
    [35, A_COME, null],
    [37, null, B_PUSHUP],
    [41, A_SIDE, null],
    [43, null, B_UP2],
    [47, M(KA, { pel: [0, 0, 42], pitch: 72, hL: KA_L, hR: KA_R }, { fL: KA_FL, fR: KA_FR }), null],
    // A drops the weight on the hips and the arms are knocked out wide
    [50, null, B_DOWN, { ease: 'out' }],
    [52, D(KA, { base: [0, 18], pel: [0, 0, 36], pitch: 79, hL: KA_L, hR: KA_R }), null],
    [57, D(KA, { pel: [0, 0, 37], hL: KA_L, hR: KA_R }), D(KB, { pel: [0, 0, 16], spine: -8, head: -20, hyaw: 10, hL: [58, 30, 9] })],
    [64, KA, KB, { ease: 'out' }],
  ],
  marks: { success: [[26, 'Arm through'], [33, 'Legs out'], [49, 'Exposure'], [59, 'Mat']], defense: [[26, 'Post'], [30, 'Break'], [41, 'Control'], [50, 'Mat']] },
});
