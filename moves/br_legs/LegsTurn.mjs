// Legs-in turn (right) from the double leg ride. Setup: A lets the near wrist go, runs the left arm under the near arm
// to the neck (power half) and shifts the hips to the near side; B pulls the elbows in, lifts the head and posts the
// far hand. A hooks the far arm with the right hand and loosens the right hook; the left hook stretches the near leg.
// Success ("Legs-In Turn Right Success", Near-Pin): the left leg holds the near leg stretched so the hips cannot
// follow, the half and the far-arm hook drive the near shoulder over: B rolls across the far (right) shoulder to the back; A kicks the legs free, walks
// round the head and comes chest to chest: NEARFALL.
// Defense ("Legs-In Turn Right Fail", Pin Series): B clamps the near elbow, rips the far arm out, kicks the laced leg
// straight and stays flat; both hooks are lost, A slides off to the near side and keeps the ordinary ride: BROKEN.
import { move, D, O } from '../../tools/dsl.mjs';
import { KA, KB, PA, PB, BRIDGE_A, BRIDGE_B } from '../../tools/poses_base.mjs';
import { M, mix, step, KA_FL, KA_FR, PA_FL, PA_FR, W_FL, W_FR, B_T25, B_T60, B_T90, B_T135 } from '../pins/poses.mjs';
import { V, LR_A, LR_B } from './poses.mjs';

// ---- grips
const HALF = O('neck_01', [0, 6, 9], { name: 'Left arm under the near arm, hand on the neck (power half)' });
const HOOK = O('upperarm_r', [0, -6, 3], { name: 'Right hand hooks the far arm' });
const HIP = O('pelvis', [4, -4, 14], { name: 'Right hand over the top hip' });
const HEAD = O('neck_01', [6, -8, -1], { name: 'Left arm round the head' });
const CROTCH = O('thigh_r', [-12, -10, 7], { name: 'Right hand in the crotch' });
const NEAR = O('lowerarm_l', [2, 0, 7], { name: 'Left hand on the near arm' }), FAR = O('upperarm_r', [-4, -6, 9], { name: 'Right hand on the far shoulder' });
const ELBOW_UP = [0.5, 0.6, -0.5];          // the half goes UNDER the near arm: the elbow stays low and outside

// ---- setup
// the left hand leaves the wrist and goes under the near arm
const A_SLIP = V(LR_A, { at: [11, 3, 37], yaw: -2, head: -32, hyaw: -10, whL: [62, 36, 20], weL: [-0.4, 0.8, 0.4] });
const B_ELBOWS = V(LR_B, { head: -26, hyaw: 6, whL: [66, 22, 9], eL: [-1, 0.3, 0.2] });
const A_HALF = V(LR_A, { at: [10, 6, 38], yaw: -4, pitch: 82, head: -34, hyaw: -6, hL: HALF, weL: ELBOW_UP });
// B posts the far hand to turn the hips away from the half
const B_POST = V(LR_B, { at: [22, 0, 16], twist: -4, head: -30, hyaw: -20, whL: [64, 21, 9], eL: [-1, 0.3, 0.2], whR: [70, -34, 9], eR: [-0.3, -1, 0.2] });
// the right hand comes off the wrist, the right hook is loosened
const A_REACH = V(LR_A, { at: [9, 8, 39], yaw: -6, pitch: 80, spine: 8, head: -32, hL: HALF, weL: ELBOW_UP, whR: [56, -26, 34], wfR: [-46, -36, 22] });
// boundary: half and far-arm hook are set, the hips are on the near side, the left hook pulls the near leg back
const A0 = V(LR_A, { at: [8, 10, 39], yaw: -8, pitch: 80, spine: 8, head: -32, hyaw: -10, hL: HALF, weL: ELBOW_UP, hR: HOOK, wfL: [-46, 37, 20], wnL: [-22, 10, 15], wfR: [-46, -36, 25] });
const B0 = V(LR_B, { twist: 8, head: -24, hyaw: 20, whL: [62, 26, 15], eL: [-0.6, 0.8, 0.5], whR: [60, -24, 8], eR: [-0.6, -1, 0.1], wfL: [-49, 29, 13], wfR: [-50, -28, 12] });

// ---- success: A leaves the legs and walks round (the body on the way is that of the pins family)
const A_SIDE = M(KA, { base: [6, 18], pel: [0, 0, 41], pitch: 72, spine: 12, head: -36 }, {});
const A_HEAD = D(A_SIDE, { base: [20, 34], yaw: -46, pel: [0, 0, 47], pitch: 68, spine: 10, head: -30 });
const A_OVER = D(BRIDGE_A, {});
// the left hook holds the near leg stretched while the right foot comes out and across
const A_LIFT = V(LR_A, { at: [8, 14, 41], yaw: -12, pitch: 76, spine: 10, head: -34, hL: HALF, weL: ELBOW_UP, hR: HOOK, wfL: [-48, 38, 21], wnL: [-22, 13, 17], wfR: [-52, -14, 36], fpR: -10, wfyR: -20, wnR: [-20, -2, 18] });
const A_STEP = V(LR_A, { at: [7, 16, 41], yaw: -12, pitch: 74, spine: 12, head: -36, hL: HALF, weL: ELBOW_UP, hR: HOOK, wfL: [-49, 42, 24], wnL: [-20, 20, 18], wfR: [-57, 6, 13], fpR: -60, wfyR: -12, wnR: [-22, 6, 14] });
const IN_FR = [-58, 8, 12], OUT_FR = [-46, 48, 12];   // A's right foot: planted between B's legs, then outside the near leg
const hooked = (p, o, f) => M(p, { hL: HALF, eL: [0.4, 0.7, -0.4], hR: HOOK, fpL: -50, fyL: 40, ...o }, f);

// B's legs through the turn, in pair space: the near (left) leg is held down by the hook, then swings over the top
const T25 = V(B_T25, { head: -20, hyaw: 24, whL: [86, 40, 36], eL: [-0.25, 0.4, 0.9], whR: [56, -12, 8], eR: [-1, -0.4, 0.2], wfL: [-51, 29, 13], fpL: -80, wfyL: 10, wnL: [-14, 25, 9], wfR: [-52, -26, 12], wnR: [-16, -22, 10] });
const T60 = V(B_T60, { head: -14, hyaw: 20, whL: [84, 34, 36], eL: [0.2, 0.3, 0.9], whR: [50, -8, 8], eR: [-1, 0, 0.4], wfL: [-52, 31, 14], fpL: -70, wfyL: 40, wnL: [-14, 20, 13], wfR: [-52, -22, 12], wfyR: 30, wnR: [-18, -16, 15] });
const T90 = V(B_T90, { head: -10, hyaw: -10, whL: [86, 4, 40], eL: [0.2, 0.3, 0.9], whR: [48, 8, 8], eR: [-1, 0.5, 0.5], wfL: [-46, -8, 40], fpL: -30, wfyL: 90, wnL: [-18, -4, 42], wfR: [-46, -12, 13], fpR: -40, wfyR: 90, wnR: [-18, 14, 9] });
const T135 = V(B_T135, { head: -6, hyaw: -20, whL: [44, -30, 16], eL: [-0.3, -1, 0], whR: [46, 26, 18], eR: [-1, 0.4, 0], wfL: [-42, -20, 20], wfyL: 150, wnL: [-18, -18, 40], wfR: [-40, 8, 14], wfyR: 140, wnR: [-12, 22, 34] });

// ---- defense
// the elbow is clamped, the far arm ripped out and posted, the laced leg kicked straight
const B_CLAMP = V(LR_B, { twist: 4, at: [22, 0, 15], head: -30, hyaw: 8, whL: [60, 20, 9], eL: [-1, 0.3, 0], whR: [64, -36, 9], eR: [-0.3, -1, 0.2], wfL: [-52, 24, 13], wnL: [-14, 22, 7], wfR: [-50, -26, 12] });
const B_SCISSOR = V(LR_B, { at: [22, 0, 15], head: -26, hyaw: -24, whL: [62, 22, 9], eL: [-1, 0.4, 0], whR: [66, -34, 9], eR: [-0.3, -1, 0.2], wfL: [-52, 14, 12], wkL: [0.1, 0.3, -1], wfR: [-52, -16, 12], wkR: [0.1, -0.3, -1] });
const B_PUSH = D(KB, { pel: [0, 0, 20], pitch: 86, spine: -10, head: -28, hyaw: -10, hL: [46, 22, 9], hR: [48, -24, 9], eL: [-0.8, 0.7, 0.1], eR: [-0.8, -0.7, 0.1], fL: [-72, 24, 12], fR: [-72, -22, 12] });
const B_DOWN = D(KB, { pel: [0, 0, 16], head: -20, hyaw: 16, hL: [58, 26, 9], hR: [58, -30, 9], fL: [-74, 22, 12], fR: [-74, -24, 12] });
const B_SETTLE = D(KB, { head: -10, hyaw: 24, hL: [60, 28, 9], hR: [62, -30, 9] });

// the drive finds nothing: the half slides off the neck, the left hook is kicked off
const A_STALL = V(LR_A, { at: [8, 13, 41], yaw: -10, pitch: 76, spine: 10, head: -34, hL: HALF, weL: ELBOW_UP, hR: HOOK, wfL: [-44, 36, 24], wnL: [-22, 14, 18], wfR: [-48, -32, 22] });
const A_KICKED = V(LR_A, { at: [5, 15, 41], yaw: -11, pitch: 74, spine: 12, head: -36, hL: NEAR, hR: HOOK, wfL: [-50, 48, 20], fpL: -60, wfyL: 10, wkL: [0.4, 0.8, -0.5], wfR: [-54, -4, 22], fpR: -60, wfyR: -10, wnR: [-20, 2, 16] });
const A_OFF = M(KA, { base: [2, 17], pel: [0, 0, 40], pitch: 73, spine: 12, head: -38, hL: NEAR, hR: FAR }, { fL: step([-50, 48, 12], KA_FL, 6), fR: step([-54, -4, 12], KA_FR, 8) });
const A_HEAVY = M(KA, { base: [2, 18], pel: [0, 0, 40], pitch: 72, spine: 14, head: -36, hL: NEAR, hR: FAR }, { fL: KA_FL, fR: KA_FR });
const A_PRESS = M(KA, { base: [-1, 18], pel: [0, 0, 37], pitch: 77, spine: 8, head: -42, hL: NEAR, hR: FAR }, { fL: KA_FL, fR: KA_FR });
const A_RIDE = M(KA, { pel: [0, 0, 37], hyaw: -10, hL: NEAR, hR: FAR }, { fL: KA_FL, fR: KA_FR });

export default move({
  id: 'LegsTurn', name: 'Legs-in turn', side: 'R', from: 'LEGS_RIDE', to: 'NEARFALL', failTo: 'BROKEN', actor: 'A',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, LR_A, LR_B],
    [4, A_SLIP, null, { ease: 'out' }],
    [6, null, B_ELBOWS],
    [9, A_HALF, null],
    [12, null, B_POST],
    [14, A_REACH, null],
    [20, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the near hip is elevated; the right foot comes out between the legs and across
    [24, A_LIFT, null],
    [25, null, T25, { ease: 'out' }],
    [27, A_STEP, null],
    [30, hooked(A_SIDE, {}, { fL: [-48, 52, 22], fR: IN_FR }), null],
    // on the far hip, the near leg still trailing: the hook has let go, A's right foot steps over it to the outside
    [33, null, T60],
    [34, M(mix(A_SIDE, A_HEAD, 0.3), { hL: HALF, eL: [0.4, 0.7, -0.4], hR: HOOK }, { fL: KA_FL, fR: [-58, 28, 27] }), null],
    [38, M(mix(A_SIDE, A_HEAD, 0.55), { hL: HALF, eL: [0.4, 0.7, -0.4], hR: HIP }, { fL: KA_FL, fR: OUT_FR }), null],
    [39, null, T90],
    [42, M(A_HEAD, { hL: HALF, eL: [0.4, 0.7, -0.4], hR: HIP }, { fL: step(KA_FL, W_FL, 7), fR: OUT_FR }), null],
    // past the top: the shoulders come down, A's left arm goes round the head
    [46, M(mix(A_HEAD, A_OVER, 0.4), { hL: HEAD, hR: HIP }, { fL: W_FL, fR: step(OUT_FR, W_FR, 6) }), T135],
    [50, M(mix(A_HEAD, A_OVER, 0.7), { hL: HEAD, hR: HIP }, { fL: step(W_FL, PA_FL, 6), fR: W_FR }), null],
    // on the back: B bridges at once, A sprawls the hips back and rides it
    [54, M(A_OVER, { hL: HEAD, hR: CROTCH }, { fL: PA_FL, fR: step(W_FR, PA_FR, 6) }), D(BRIDGE_B, { hL: [30, -34, 14], hR: [44, 32, 24] }), { easeB: 'out' }],
    [61, D(PA, { pel: [-2, 0, 34], pitch: 76, hL: HEAD, hR: CROTCH }), D(PB, { pel: [0, 0, 20], spine: -12, head: -8, hL: [50, -40, 24] })],
    // B kicks and turns toward A; A drops the chest and holds
    [69, D(PA, { pel: [-3, 0, 34], pitch: 76, head: -24, hL: HEAD, hR: CROTCH }), D(PB, { twist: 174, pel: [0, 0, 17], spine: -4, head: 10, hyaw: 20, hL: [54, -46, 18], fR: [-40, 26, 14] })],
    [78, PA, PB, { ease: 'out' }],
  ],
  defense: [
    [24, A_STALL, null],
    [25, null, B_CLAMP, { ease: 'out' }],
    [30, A_KICKED, null],
    [31, null, B_SCISSOR],
    [36, A_OFF, null],
    [40, A_HEAVY, null],
    [42, null, B_PUSH],
    [48, A_PRESS, null, { ease: 'in' }],
    [50, null, B_DOWN],
    [57, A_RIDE, B_SETTLE],
    [66, KA, KB, { ease: 'out' }],
  ],
  marks: { success: [[25, 'Half driven'], [39, 'Exposure'], [54, 'Back'], [61, 'Control']], defense: [[25, 'Elbow clamped'], [31, 'Break'], [48, 'Control']] },
});
