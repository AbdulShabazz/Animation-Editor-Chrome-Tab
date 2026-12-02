// Side legs ride, turn away from the legs ("Right Legs-In Turn Left"; mirrored "Left Legs-In Turn Right").
// From SIDE_LEGS_RIDE: A lies across B's back with the figure-four round the right leg, right hand hooked under the
// far (left) arm, left hand on the far hip.
// Setup: A slides the hook down under the far elbow and lifts the laced leg high; B is tipped onto the far hip,
// posts the right hand and drives the lifted hip back down; A lifts again, higher.
// Success (Near-Pin): A chops the far elbow in under the chest and splits the laced leg toward the ceiling: the far
// shoulder tucks under and B goes over it onto the left side with the back to A's chest. A rides the lifted hip
// over the top, hooks the top arm at the elbow and pulls it down, lets the lace go as the back reaches the mat, and climbs
// over the shoulder chest to chest while the legs sprawl out; B bridges twice and is held (NEARFALL).
// Defense = Fail (Pin Series): B clamps the elbow, drives the knee down and kicks the laced leg straight and back;
// the lift only raises the foot, the figure-four pops open and A comes off the hip to the ordinary ride (BROKEN).
// Spec 1 (SideLegsTurnSame) turns B the other way, over the right shoulder, with a bar arm and the legs thrown over
// first; here the lace stays in and lifts until B is on his side.
import { move, D, O } from '../../tools/dsl.mjs';

// The grips of NEARFALL on the key before the last are a hair off the hold's own offsets, so that the last key starts them
// afresh and the clip ends exactly on NEARFALL (a grip keeps the offset of the first key of its run; 2026-12-01).
const ENDRUN = p => ({ ...p, ...(p.hL && p.hL.on === 'neck_01' && String(p.hL.off) === '6,-8,-2' ? { hL: { ...p.hL, off: [6, -8, -1] } } : {}),
  ...(p.hR && p.hR.on === 'thigh_r' && String(p.hR.off) === '-12,-10,6' ? { hR: { ...p.hR, off: [-12, -10, 7] } } : {}) });
import { KA, KB, PA, PB, BRIDGE_B } from '../../tools/poses_base.mjs';
import { SL_A, SL_B } from '../br_legs/poses.mjs';
import { V, M, mix, step, dir, KA_FL, KA_FR, PA_FL, PA_FR, W_FR, sideA, halfA, overA } from './poses.mjs';

const FAR_ELBOW = O('lowerarm_l', [-2, 6, 0], { name: 'Right arm hooks under the far elbow' });
const ARMPIT = O('upperarm_l', [-5, 8, 3], { name: 'Right hand slips back to the armpit' });
const TOP_SH = O('lowerarm_r', [0, 2, 3], { name: 'Right hand hooks the top arm at the elbow' });
const BACK = O('spine_02', [-4, 12, 6], { name: 'Left hand driving the back' });
const KA_L = O('lowerarm_l', [2, 0, 7], { name: 'Left hand on the near forearm' }), KA_R = O('upperarm_r', [-4, -6, 9], { name: 'Right hand on the far shoulder' });
const OUT_R = { fpR: -65, wfyR: -20, wkR: [0.8, -0.1, -0.6] };
const FR2 = [-54, 24, 13];                    // A's right toes behind B after the first step round
const TUCK = { whL: [60, 26, 9], eL: [-1, 0.3, 0.6] };          // far fist at the armpit, elbow back along the ribs

// ---- setup
const A_REACH = V(SL_A, { at: [9, -12, 38], pitch: 81, hR: FAR_ELBOW });
const B_TUCK = V(SL_B, { head: -22, hyaw: -8, ...TUCK, whR: [76, -30, 8] });
const A_LIFT = V(A_REACH, { at: [9, -13, 41], yaw: 52, pitch: 78, spine: 4, head: -30, wfL: [-22, -32, 23], wfR: [-46, -19, 27] });
const B_TIP = V(B_TUCK, { twist: -26, at: [22, 1, 16], head: -16, hyaw: -26, whR: [74, -36, 9], eR: [-0.3, -1, 0.3], wfR: [-23, -18, 54] });
const A_CHOP = V(A_LIFT, { at: [10, -12, 39], yaw: 54, pitch: 81, spine: 10, head: -34, wfL: [-22, -32, 18], wfR: [-46, -19, 24] });
const B_BACK = V(B_TIP, { twist: -8, at: [22, 0, 15], head: -26, hyaw: -10, whL: [61, 25, 9], wfR: [-27, -21, 42] });
// boundary: the far elbow is hooked in, the laced leg is split high and B is on the far hip
const A0 = V(A_LIFT, { at: [10, -11, 43], yaw: 52, pitch: 77, spine: 10, head: -36, wfL: [-21, -30, 26], wfR: [-46, -20, 25] });
const B0 = V(B_TIP, { twist: -30, at: [22, 1, 16], head: -14, hyaw: -30, whL: [59, 24, 9], eL: [-1, 0.2, 0.6], whR: [72, -36, 10], wfR: [-22, -17, 57] });

// ---- success: B goes over the far shoulder (twist -), A rides the hip over the top
const A_DRIVE = V(A0, { at: [11, -6, 46], yaw: 44, pitch: 76, spine: 12, hL: BACK, wfL: [-19, -26, 32], wkL: [0, 0.1, -1], wfR: [-50, -14, 14], ...OUT_R, wfyR: 20 });
const B_T50 = V(B0, { at: [20, 0, 17], pitch: 86, twist: -50, spine: 0, head: -18, hyaw: -24, whL: [57, 15, 8], eL: [-1, 0.3, 0.6], whR: [70, -30, 22], eR: [-0.4, -1, 0.4],
  wfL: [-52, 12, 12], fpL: -70, wfyL: -30, wkL: [0.3, -1, -0.2], wfR: [-23, -12, 58], fpR: -40, wfyR: -40, wkR: [-0.2, -0.5, 1] });
const A_OVER = V(A_DRIVE, { at: [9, 2, 50], yaw: 30, pitch: 72, spine: 14, head: -32, hR: TOP_SH, wfL: [-17, -16, 40], wfR: [-58, 2, 24] });
const B_T90 = V(B_T50, { at: [14, 0, 20], pitch: 82, twist: -90, spine: 4, head: -6, hyaw: -10, whL: [84, -6, 8], eL: [-0.6, -1, 0.3], whR: [54, -30, 40], eR: [-0.6, -0.6, 0.6],
  wfL: [-48, 6, 12], fpL: -40, wfyL: -90, wkL: [0.4, -1, 0], wfR: [-34, -6, 58], fpR: -30, wfyR: -90, wkR: [0.2, -0.6, 1] });
const A_BEHIND = V(A_OVER, { at: [9, 14, 48], yaw: 8, pitch: 70, wfL: [-15, -7, 46], wfR: FR2, wfyR: -10 });
const A_ROUND = V(A_BEHIND, { at: [13, 25, 47], yaw: -16, pitch: 69, hL: PA.hL, wfL: [-16, 2, 45], wfR: step(FR2, W_FR), wfyR: -40 });
const S1 = halfA(sideA({ hL: PA.hL, hR: TOP_SH }), { base: [20, 40], pel: [0, 0, 46] });
const S2 = overA({ hR: PA.hR });
const LACE = { fpL: -30, fyL: -60, kL: dir(-45, [0, 0, -1]) };
const B_T135 = V(B_T90, { at: [8, 0, 18], pitch: 84, twist: -135, spine: 2, head: 2, hyaw: 10, whL: [58, -30, 10], eL: [-0.6, -1, 0.2], whR: [44, 30, 10], eR: [-0.5, 1, 0.3],
  wfL: [-46, -10, 14], fpL: -20, wfyL: -150, wkL: [0, -0.3, 1], wfR: [-36, 16, 42], fpR: -20, wfyR: -140, wkR: [0, 0.4, 1] });

// ---- defense
const A_STALL = V(A0, { at: [10, -9, 43], yaw: 50, wfL: [-24, -32, 19] });
const B_KICK = V(B0, { twist: -8, at: [22, 0, 15], head: -30, hyaw: -4, whL: [61, 25, 9], eL: [-1, 0.3, 0.6], whR: [80, -38, 9], wfR: [-48, -24, 23], fpR: -70 });
const B_FLAT = V(B_KICK, { twist: 0, at: [22, 0, 14], head: -32, hyaw: 0, wfL: [-53, 27, 12], wfR: [-53, -25, 13], fpR: -85, wkR: [0.1, -0.3, -1] });
const A_POP = V(A0, { at: [8, -7, 41], yaw: 44, hR: ARMPIT, wfL: [-43, -10, 14], fpL: -50, wfyL: -20, wkL: [0.3, 0.3, -0.9], wfR: [-54, -23, 17] });
const B_WIDE = V(B_FLAT, { spine: -9, head: -26, hyaw: 10, whL: [78, 30, 9], eL: [-0.5, 1, 0.3], whR: [80, -34, 9] });
const A_COME = V(A_POP, { at: [5, 3, 43], yaw: 26, pitch: 76, hL: KA_L, hR: KA_R, wfL: [-45, 26, 28], wfyL: 10, wkL: [0.4, 0.6, -0.7], wfR: [-61, -4, 14], ...OUT_R });
const B_CRAWL = V(B_WIDE, { at: [23, 0, 18], spine: -12, head: -32, hyaw: -6, whL: [86, 28, 9], whR: [82, -32, 9], wfL: [-51, 26, 12], wfR: [-51, -24, 12] });
const A_SIDE = M(KA, { base: [1, 14], yaw: -4, pel: [0, 0, 42], pitch: 73, hL: KA_L, hR: KA_R }, { fL: KA_FL, fR: [-61, 10, 21] });
const B_HIPS = D(KB, { base: [24, 0], pel: [0, 0, 22], pitch: 85, spine: -12, head: -28, hL: [58, 26, 9], hR: [60, -30, 9], eL: [-0.5, 1, 0.3], eR: [-0.5, -1, 0.3], fL: [-72, 24, 12], fR: [-72, -24, 12] });
const B_DOWN = D(KB, { pel: [0, 0, 14], spine: -2, head: -8, hyaw: 22, hL: [62, 36, 9], hR: [64, -34, 9] });

export default move({
  id: 'SideLegsTurnAway', name: 'Side legs ride: turn away from the legs', side: 'R', from: 'SIDE_LEGS_RIDE', to: 'NEARFALL', failTo: 'BROKEN', actor: 'A',
  share: { frame: 22, mode: 'avg' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, SL_A, SL_B],
    // the hook slides down under the far elbow; B tucks the arm
    [4, A_REACH, null, { ease: 'out' }],
    [6, null, B_TUCK],
    // the laced leg is lifted: B is tipped onto the far hip and posts the right hand
    [9, A_LIFT, null],
    [11, null, B_TIP],
    // he drives the hip back down; A settles and lifts again
    [14, A_CHOP, null],
    [16, null, B_BACK],
    [20, A0, B0, { easeA: 'in' }],
  ],
  success: [
    // the far elbow is chopped under the chest, the leg is split toward the ceiling; A posts the right toes and drives
    [24, A_DRIVE, null, { ease: 'out' }],
    [25, null, B_T50],
    [28, A_OVER, null],
    // B is on the left side with the back to A, the top leg held up by the lace
    [32, A_BEHIND, B_T90],
    [36, A_ROUND, null],
    // the top arm is pulled down toward A; the right foot has walked round
    [40, M(S1, { ...LACE }, { fL: [-18, 10, 40], fR: W_FR }), null],
    // the lace is kicked out as the back reaches the mat; A climbs over the shoulder
    [44, M(mix(S1, S2, 0.35), { hL: PA.hL, hR: TOP_SH }, { fL: [12, 70, 34], fR: W_FR }), B_T135],
    [48, M(mix(S1, S2, 0.7), { hL: PA.hL, hR: PA.hR }, { fL: PA_FL, fR: W_FR }), null],
    [51, M(mix(S1, S2, 0.88), { hL: PA.hL, hR: PA.hR }, { fL: PA_FL, fR: step(W_FR, PA_FR) }), null],
    // on the back: B bridges, A sprawls the hips back and rides it
    [55, S2, D(BRIDGE_B, { hL: [44, -40, 20], hR: [46, 32, 26] }), { easeB: 'out' }],
    // the bridge collapses; he lifts and turns the hips away once more and is ridden out
    [62, D(PA, { pel: [-2, 0, 34], pitch: 76 }), D(PB, { pel: [0, 0, 20], spine: -12, head: -8, hL: [50, -40, 24] })],
    [69, ENDRUN(D(PA, { pel: [-2, 0, 35], pitch: 75 })), D(PB, { pel: [0, 0, 22], twist: 190, spine: -14, head: -8, hL: [46, -40, 26], hR: [48, 36, 24] })],
    [76, PA, PB, { ease: 'out' }],
  ],
  defense: [
    // B clamps the elbow, drives the knee down and locks the leg straight: the lift only raises the foot
    [24, A_STALL, null],
    [25, null, B_KICK, { ease: 'out' }],
    // the kick: the leg snaps straight and back, the figure-four pops open
    [28, null, B_FLAT],
    [29, A_POP, null],
    [33, null, B_WIDE],
    // A comes off the hip across the back to the left side; B crawls forward and lifts the hips
    [34, A_COME, null],
    [38, null, B_CRAWL],
    [39, A_SIDE, null],
    [43, null, B_HIPS],
    [45, M(KA, { base: [0, 18], pel: [0, 0, 43], pitch: 71, hL: KA_L, hR: KA_R }, { fL: KA_FL, fR: KA_FR }), null],
    // A drives him back down and flat
    [49, null, B_DOWN, { ease: 'out' }],
    [51, D(KA, { base: [0, 18], pel: [0, 0, 36], pitch: 79, hL: KA_L, hR: KA_R }), null],
    [56, D(KA, { pel: [0, 0, 37], hL: KA_L, hR: KA_R }), D(KB, { pel: [0, 0, 16], spine: -8, head: -20, hyaw: 6 })],
    [62, KA, KB, { ease: 'out' }],
  ],
  marks: { success: [[24, 'Lift'], [32, 'Exposure'], [44, 'Legs out'], [55, 'Mat']], defense: [[25, 'Leg straight'], [28, 'Break'], [39, 'Control'], [49, 'Mat']] },
});
