// Escape from the far-side cradle. A is held on the back (head toward -x) with the right knee locked to the head; B lies
// across him from A's right side. Setup: A bridges on the free foot, pushes the shoulder away and gets a hand on the lock.
// Follow-through: A kicks the trapped leg straight, the lock at the hands breaks, he turns the hips down away from B
// and builds the base with B riding on top (TOP, A underneath: the reversal series).
// Defense: B hangs on through the kick, drives knee and head back together, steps up and rocks A onto the shoulders (the hold).
// Calmed 2026-12-03 (Success: one settle key into the base, then a hold; no head and hip bobbing on the base.
// The setup and the Fail stay as written: br_holdfall's Escape*Pin wrappers reuse them, and their near-fall timing rests on the bridges.)
import { move } from '../../tools/dsl.mjs';
import { X, plant, O, FAR_HELD, BOT_A, RIDE_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const A0 = plant(FAR_HELD[0]), B0 = plant(FAR_HELD[1]);
const A_END = plant(BOT_A), B_END = plant(RIDE_B);

// ---- grips
const ON_LOCK = O('hand_r', [-3, 5, 4], { name: 'Left hand on the locked wrist' });
const ON_HOOK = O('lowerarm_r', [0, 3, 5], { name: 'Right hand on the hooking arm' });
const WAIST = O('spine_01', [0, -12, 6], { name: 'Right arm around the waist' });
const WAIST2 = O('spine_01', [-8, 13, -7], { name: 'Right arm around the waist' });
const ARM = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the arm' });
const SHOULDER = O('upperarm_r', [2, -5, 5], { name: 'Left hand on the near shoulder' });

// ---- setup: bridge, push, hand on the lock, bridge again
const A_BRIDGE = X(A0, { at: [-15, 5, 33], pitch: 124, twist: 170, spine: 58, head: 22, hyaw: 0, wfR: [-39, -4, 76] });
const B_LIFTED = X(B0, { at: [-21, -59, 42], pitch: 63, spine: 18, head: -28 });
const A_COIL = X(A0, { at: [-17, 4, 25], pitch: 120, twist: 166, spine: 65, head: 30, hyaw: 16, hL: ON_LOCK, wfR: [-45, -3, 70] });
const B_SQUEEZE = X(B0, { at: [-19, -59, 41], pitch: 64, spine: 24, head: -36 });
const A_LOAD = X(A_COIL, { at: [-14, 6, 34], pitch: 124, twist: 174, spine: 54, head: 18, hyaw: 0, wfR: [-36, -5, 80] });
const B_HANG = X(B0, { at: [-21, -59, 43], pitch: 62, spine: 18, head: -26, hyaw: -20 });

// ---- follow-through
// the kick: the leg goes straight up and out, B's hook is thrown off the knee
const A_KICK = X(A_LOAD, { at: [-14, 5, 29], pitch: 103, twist: 180, spine: 42, head: 8, wfR: [24, -12, 84], wkR: [0.4, 0, 1], fpR: 20, whL: [-66, 34, 12] });
const B_THROWN = X(B0, { at: [-23, -61, 42], pitch: 61, spine: 18, head: -18, whR: [-30, 2, 62], eR: null });
// the leg comes down long, the hips start to turn away; B grabs for the waist
const A_DOWN = X(A_KICK, { at: [-14, 7, 22], pitch: 92, twist: 200, spine: 28, head: 0, hyaw: -20, wfR: [56, -8, 16], wkR: [0, 0.3, 1], whL: [-60, 38, 10], whR: [-46, -27, 40],
  wfL: [22, 30, 14] });
const B_REACH = X(B_THROWN, { at: [-17, -55, 41], yaw: 128, pitch: 65, spine: 20, head: -26, hR: WAIST, hL: SHOULDER });
// on the left side, back to B: the top leg steps over, the right hand reaches for the mat
const A_SIDE = X(A_DOWN, { at: [-15, 11, 22], yaw: 186, pitch: 90, twist: 262, spine: 18, head: -8, hyaw: 0, wfR: [26, 40, 13], wkR: [0.2, 1, 0.3], fpR: -30, wfyR: 100,
  wfL: [44, 12, 11], wkL: [0.3, 1, 0], fpL: -40, wfyL: 110, whL: [-70, 30, 9], weL: [0.2, 1, 0.2], whR: [-50, 36, 9] });
const B_FOLLOW = X(B_REACH, { at: [-11, -45, 42], yaw: 136, pitch: 66, spine: 20, head: -30, hR: WAIST, hL: SHOULDER, eL: null, wfR: [26, -52, 12] });
// chest down on the elbows; B's chest is on the back
const A_PRONE = X(A_SIDE, { at: [-17, 6, 19], yaw: 182, pitch: 88, twist: 322, spine: 6, head: -16, wfR: [56, 26, 12], wkR: [0, 0.3, -1], fpR: -80, wfyR: 170,
  wfL: [58, -6, 12], wkL: [0, -0.3, -1], fpL: -80, wfyL: 180, whL: [-84, -16, 9], weL: [0.3, -1, 0], whR: [-72, 34, 9], weR: [0.3, 1, 0] });
const B_CHEST = X(B_FOLLOW, { at: [-4, -38, 40], yaw: 148, pitch: 74, spine: 20, head: -34, hR: WAIST, whL: [-56, -32, 9], wfL: [-10, -84, 14], fpL: -30, wkR: [-0.5, -0.2, -1] });
// the knees come under
const A_KNEES = X(A_PRONE, { at: [-19, 2, 30], yaw: 180, pitch: 89, twist: 352, spine: 0, head: -22, wfR: [50, 18, 11], wfL: [50, -16, 11], wkR: [0, 0.1, -1], wkL: [0, -0.1, -1], wfyR: 180, whL: [-78, -20, 8], whR: [-78, 24, 8],
  weL: [0.6, -0.6, 0.1], weR: [0.6, 0.6, 0.1] });
const B_RIDE1 = X(B_CHEST, { at: [2, -31, 46], yaw: 158, pitch: 68, hR: WAIST, hL: ARM, wfR: [40, -34, 11], fpR: -75, wfL: [-9, -62, 14], fpL: -10, wkR: [-0.6, -0.3, -1] });
const A_UP = X(A_END, { at: [-20, 0, 40], pitch: 87, head: -24, wfL: [32, -16, 11], wfR: [32, 16, 11] });
const B_RIDE2 = X(B_END, { at: [5, -22, 53], yaw: 164, pitch: 63, hR: WAIST, hL: ARM });
const A_BACK = X(A_END, { at: [-18, 0, 45], pitch: 86, spine: -4, head: -40 });
const B_RIDE3 = X(B_END, { at: [7, -21, 55], pitch: 60, hR: WAIST2, hL: ARM });
const A_SET = X(A_END, { at: [-23, 0, 45], pitch: 85, head: -26 });
const B_SET = X(B_END, { at: [6, -20, 53], pitch: 63, hR: WAIST2, hL: ARM });

// ---- defense
// the kick opens the knee; B is stretched but the hook stays behind the knee
const A_TRY = X(A_LOAD, { at: [-14, 5, 31], pitch: 114, twist: 177, spine: 48, head: 12, wfR: [-10, -8, 90], wkR: [-0.3, 0, 1] });
const B_STRETCH = X(B0, { at: [-19, -57, 43], yaw: 123, pitch: 62, spine: 18, head: -24, hyaw: -20 });
// knee and head are driven back together; B steps up toward the head
const A_FOLDED = X(A0, { at: [-18, 3, 27], pitch: 123, twist: 166, spine: 67, head: 32, hyaw: 20, wfR: [-45, -2, 69], wfL: [16, 30, 30], whL: [-70, 32, 12], hR: ON_HOOK });
const B_CLAMP = X(B0, { at: [-23, -60, 41], pitch: 67, spine: 26, head: -36, wfR: [9, -68, 12] });
// rocked onto the shoulders, the free leg kicks in the air
const A_ROCKED = X(A_FOLDED, { at: [-20, 2, 30], pitch: 129, twist: 164, spine: 68, head: 34, wfR: [-48, -2, 70], wfL: [4, 34, 48], wkL: [-0.3, 0.2, 1], whL: [-74, 28, 12] });
const B_ROCK = X(B_CLAMP, { at: [-25, -60, 41], pitch: 68, spine: 26, head: -30, wfL: [-17, -116, 12] });
// the hips come down again, the foot finds the mat
const A_SETTLE = X(A_FOLDED, { at: [-17, 4, 26], pitch: 119, twist: 167, spine: 62, head: 28, hyaw: 10, wfR: [-42.2, -2.7, 72], wfL: [24, 30, 14], whL: [-72, 31, 14] });
const B_KEEP = X(B_ROCK, { at: [-22, -60, 41], pitch: 65, spine: 21, head: -32 });
// a second, weaker bridge; B rides it
const A_AGAIN = X(A_SETTLE, { at: [-15, 5, 32], pitch: 124, twist: 171, spine: 58, head: 22, hyaw: 0, wfR: [-39, -4, 75] });
const B_ABSORB = X(B0, { at: [-21, -59, 42], pitch: 63, spine: 19, head: -30, wfR: [11, -68, 12], wfL: [-15, -115, 12] });
const A_SPENT = X(A0, { at: [-16, 4, 26], pitch: 118, twist: 166, spine: 63, head: 30, hyaw: 14, hR: ON_HOOK });
const B_HOLD = X(B0, { at: [-20, -60, 41], pitch: 65, spine: 21, head: -34 });

export default liftToes(move({
  id: 'EscapeFarCradle', name: 'Escape from the far-side cradle', from: 'CRADLE_HOLD_FAR (A held)', to: 'TOP (A bottom)', failTo: 'CRADLE_HOLD_FAR (A held)', actor: 'A',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, FAR_HELD[0], FAR_HELD[1]],
    // bridge on the free foot and push the shoulder; B is lifted and rides it
    [5, A_BRIDGE, null, { ease: 'out' }],
    [6, null, B_LIFTED, { ease: 'out' }],
    // the hips drop back, the left hand comes to the lock; B sinks the chest and squeezes
    [11, A_COIL, null],
    [13, null, B_SQUEEZE],
    // boundary: second bridge, the knee starts to open against the lock
    [20, A_LOAD, B_HANG, { easeA: 'in' }],
  ],
  success: [
    [24, A_KICK, null, { ease: 'out' }],
    [25, null, B_THROWN, { ease: 'out' }],
    [29, A_DOWN, null],
    [31, null, B_REACH],
    [35, A_SIDE, null],
    [37, null, B_FOLLOW],
    [42, A_PRONE, null],
    [44, null, B_CHEST],
    [50, A_KNEES, null],
    [51, null, B_RIDE1],
    [57, A_UP, B_RIDE2],
    // both settle into the position (its own grips) and hold it
    [64, BOT_A, RIDE_B, { ease: 'inout' }],
    [76, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    [23, A_TRY, null, { ease: 'out' }],
    [24, null, B_STRETCH, { ease: 'out' }],
    [29, A_FOLDED, null],
    [30, null, B_CLAMP],
    [36, A_ROCKED, null],
    [38, null, B_ROCK],
    [44, A_SETTLE, null],
    [46, null, B_KEEP],
    [52, A_AGAIN, null],
    [53, null, B_ABSORB],
    [60, A_SPENT, null],
    [62, null, B_HOLD],
    [68, FAR_HELD[0], FAR_HELD[1], { ease: 'out' }],
  ],
  marks: { success: [[24, 'Break'], [35, 'Hips turned'], [57, 'Base'], [64, 'Escape']], defense: [[23, 'Kick'], [29, 'Clamp'], [36, 'Exposure']] },
}));
