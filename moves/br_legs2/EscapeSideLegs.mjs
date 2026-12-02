// Escape from the side legs ride (right side; A is the wrestler underneath).
// Start: SIDE_LEGS_RIDE with the roles exchanged. A lies flat with the head toward -x, the right leg laced in the
// rider's figure-four; B lies across his back toward the far (left) side.
// Setup: A pulls the hands under the shoulders, presses the chest up and bucks; the laced shin starts to come down
// against the lock while B drops the weight and pulls the far arm.
// Success ("Escape Left / Right Legs Success", Reversal Series): A kicks the laced leg straight and back, the ankle
// pops out of the figure-four; he slides the right knee up beside the hip, then the left, lifts the hips over them
// and builds the base. B stays on top, comes off the hip to the ordinary ride at A's left side: TOP with A
// underneath, on the base and ready to move.
// Defense ("Escape Left / Right Legs Fail"): B sinks the lock again before the leg is straight, drives the hips in
// and pulls the far arm out from under him; A is flattened on the start position.
//
// The keys are written in the frame of the ride ([rider, wrestler underneath], the wrestler underneath at (22, 0)
// with the head toward +x) and turned by under(); in the clip A is the wrestler underneath.
import { move, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { SL_A, SL_B } from '../br_legs/poses.mjs';
import { V, K, under } from './poses.mjs';

// ---- rider's grips on the way to the ordinary ride
const BACK = O('spine_02', [0, -5, 9], { name: 'Right hand on the back' });
const WAIST = O('spine_01', [7, -12, -5], { name: 'Right arm around the waist' });
const NEAR_ARM = O('upperarm_l', [3, 4, -10], { name: 'Left hand on the near arm' });
// rider's legs once the figure-four is open: on the toes
const TOE_L = { fpL: -65, wfyL: 10, wkL: [0.8, 0.2, -0.6] }, TOE_R = { fpR: -65, wfyR: 10, wkR: [0.8, -0.3, -0.6] };
const UP = { eL: [-0.6, 0.6, 0.5], eR: [-0.6, -0.6, 0.5] };          // elbows of the posted arms

// ---- setup
const D_POST = V(SL_B, { head: -26, hyaw: -6, whL: [74, 30, 8], whR: [75, -31, 8], ...UP });
const T_HEAVY = V(SL_A, { at: [9, -11, 36], pitch: 84, head: -26, hyaw: -24 });
// the chest is pressed up off the mat
const D_PRESS = V(D_POST, { at: [22, 0, 19], twist: -4, spine: -18, head: -32, wfR: [-31, -21, 40] });
const T_PULL = V(SL_A, { at: [8, -12, 40], pitch: 80, spine: 10, wfL: [-25, -34, 14], wfR: [-50, -20, 19] });
// the buck: the hips jump and turn toward the laced side, the shin starts down
const D_BUCK = V(D_POST, { at: [22, -1, 26], pitch: 85, twist: 7, spine: -12, head: -22, hyaw: 4, wfR: [-37, -21, 36], fpR: -40 });
const T_RIDE = V(SL_A, { at: [7, -12, 46], pitch: 76, spine: 12, head: -34, wfL: [-26, -34, 14], wfR: [-52, -21, 16] });
// boundary: B has driven him half way back down; the shin is half way down against the lock
const D0 = V(D_POST, { at: [22, 0, 21], twist: 2, spine: -10, head: -28, hyaw: 8, wfR: [-41, -21, 31], fpR: -50 });
const T0 = V(SL_A, { at: [8, -11, 41], pitch: 80, head: -30, wfL: [-28, -34, 13], wfR: [-53, -22, 14] });

// ---- success
const D_KICK = V(D0, { at: [22, 0, 17], twist: 5, spine: -8, head: -24, wfR: [-53, -24, 13], fpR: -80, wkR: [0.1, -0.3, -1] });
const T_POP = V(T0, { at: [8, -10, 39], yaw: 48, wfL: [-45, -8, 14], fpL: -50, wfyL: -20, wkL: [0.3, 0.3, -0.9], wfR: [-52, -39, 14] });
// right knee slides up beside the hip, the left leg is still long
const D_KNEE1 = K(D_KICK, { at: [22, 0, 28], pitch: 86, twist: -6, spine: -4, head: -28, hyaw: 4, whL: [80, 24, 8], whR: [82, -24, 8] }, { R: [-125, 172], L: [168, 170] });
const T_UP = V(T_POP, { at: [6, -6, 45], yaw: 40, pitch: 74, spine: 12, head: -34, hR: BACK, wfL: [-46, -4, 12], ...TOE_L, wfR: [-51, -36, 12], ...TOE_R });
// left knee up as well: the hips are over the knees
const D_KNEE2 = K(D_KNEE1, { at: [22, 0, 39], twist: 0, pitch: 85, spine: -2, head: -32, hyaw: -6, whL: [84, 22, 8], whR: [84, -22, 8] }, { R: [-150, 176], L: [125, 188] });
const T_CROSS = V(T_UP, { at: [1, 5, 51], yaw: 18, pitch: 68, spine: 16, head: -36, hyaw: -10, hL: NEAR_ARM, wfL: [-34, 34, 26], fpL: -20, wfyL: 20, wkL: [0.9, 0.4, 0.2], wfR: [-54, -16, 12] });
const D_BASE = K(D_KNEE2, { at: [22, 0, 44], pitch: 84, head: -34, hyaw: 10 }, { R: [180, 190], L: [150, 172] });
const T_SIDE = V(OA, { at: [-3, 15, 53], yaw: -6, pitch: 64, hR: WAIST, hL: NEAR_ARM, wfR: [-50, 6, 19] });
const D_SIT = V(OB, { at: [20, 0, 47], pitch: 80, spine: 2, head: -36, hyaw: 14 });
const T_RIDE2 = V(OA, { at: [-5, 19, 54], yaw: -12, hR: WAIST, hL: NEAR_ARM });
const D_WIDE = V(OB, { at: [23, 0, 45], pitch: 85, spine: -4, head: -26, hyaw: -10, whL: [85, 24, 8], whR: [84, -23, 8] });
const T_LEAN = V(OA, { at: [-7, 21, 53], pitch: 60, spine: 22, head: -34, hR: WAIST, hL: NEAR_ARM });

// ---- defense
const T_LOCK = V(SL_A, { at: [10, -12, 35], pitch: 86, spine: 6, head: -24, hyaw: -26, wfL: [-24, -34, 15] });
const D_JAM = V(D0, { at: [22, 0, 17], twist: -12, spine: -8, head: -18, hyaw: -14, wfR: [-31, -22, 40], fpR: -30 });
const T_DRAG = V(T_LOCK, { at: [10, -11, 36], yaw: 52, pitch: 85, head: -28 });
const D_FOLD = V(D_JAM, { at: [22, 0, 16], twist: -14, spine: -4, head: -10, hyaw: -24, whL: [66, 36, 9], eL: [-0.4, 1, 0.3], whR: [76, -28, 8], wkL: [0.1, 1, -0.3] });
// second effort: the free knee slides out and the hips come up on it
const D_KNEE = K(D_FOLD, { at: [22, 2, 24], twist: 8, pitch: 86, spine: -10, head: -26, hyaw: 10, whL: [74, 26, 8], eL: UP.eL, whR: [76, -28, 8], wfR: [-30, -22, 38] }, { L: [115, 195] });
const T_HIGH = V(SL_A, { at: [7, -13, 42], yaw: 48, pitch: 79, spine: 10, head: -32 });
const D_RISE = K(D_KNEE, { at: [23, 3, 29], twist: 11, spine: -12, head: -30, whL: [80, 24, 8], whR: [80, -25, 8] }, { L: [102, 190] });
// B lifts the lace and drives the chest over the far shoulder: the knee is knocked back out
const T_CRUSH = V(SL_A, { at: [11, -11, 39], yaw: 52, pitch: 85, spine: 6, head: -24, hyaw: -26, wfL: [-22, -32, 20], wfR: [-46, -19, 25] });
const D_FLAT = V(SL_B, { at: [22, 0, 16], twist: -14, head: -6, hyaw: -28, whL: [74, 36, 9], whR: [82, -34, 9], wfR: [-25, -19, 48], wkL: [0.1, 1, -0.3] });
const T_SETTLE = V(SL_A, { at: [9, -12, 36], pitch: 84, head: -26 });
const D_BREATHE = V(SL_B, { at: [22, 0, 16], spine: -9, head: -18, hyaw: -10, whL: [77, 28, 9], whR: [78, -30, 9] });
const T_EASE = V(SL_A, { at: [8, -12, 38], pitch: 81, head: -32, hyaw: -16 });

const setup = [
  [0, SL_A, SL_B],
  // A gets the hands under the shoulders
  [4, null, D_POST, { ease: 'out' }],
  [6, T_HEAVY, null],
  // the chest comes up and the laced leg starts to straighten
  [9, null, D_PRESS],
  [11, T_PULL, null],
  [14, null, D_BUCK],
  [16, T_RIDE, null],
  [20, T0, D0],
];
const success = [
  // the kick: the leg goes straight and back, the ankle pops out from behind the knee
  [23, null, D_KICK, { ease: 'out' }],
  [24, T_POP, null],
  // right knee up beside the hip
  [28, null, D_KNEE1],
  [30, T_UP, null],
  // left knee up: the hips are over the knees
  [33, null, D_KNEE2],
  [36, T_CROSS, null],
  [39, null, D_BASE, { ease: 'out' }],
  // B comes off the hip to the left side and takes the waist
  [42, T_SIDE, null],
  [46, null, D_SIT],
  [48, T_RIDE2, null],
  [54, null, D_WIDE],
  [56, T_LEAN, null],
  [64, OA, OB, { ease: 'out' }],
];
const defense = [
  // the lock is sunk again and the hips drive in
  [23, T_LOCK, null, { ease: 'out' }],
  [24, null, D_JAM],
  // the far arm is pulled out from under him
  [28, T_DRAG, null],
  [29, null, D_FOLD],
  // second effort: the free knee comes out and the hips rise
  [34, null, D_KNEE],
  [36, T_HIGH, null],
  [39, null, D_RISE],
  // the lace is lifted and the chest driven forward: flat again
  [42, T_CRUSH, null, { ease: 'out' }],
  [46, null, D_FLAT, { ease: 'out' }],
  [49, T_SETTLE, null],
  [55, null, D_BREATHE],
  [57, T_EASE, null],
  [66, SL_A, SL_B, { ease: 'out' }],
];

export default move({
  id: 'EscapeSideLegs', name: 'Escape the side legs ride', side: 'R', from: 'SIDE_LEGS_RIDE (A bottom)', to: 'TOP (A bottom)', failTo: 'SIDE_LEGS_RIDE (A bottom)', actor: 'A',
  share: { frame: 21, mode: 'hold', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: under(setup), success: under(success), defense: under(defense),
  marks: { success: [[23, 'Break'], [33, 'Knees under'], [39, 'Base']], defense: [[23, 'Lock'], [29, 'Arm pulled'], [39, 'Second effort'], [46, 'Mat']] },
});
