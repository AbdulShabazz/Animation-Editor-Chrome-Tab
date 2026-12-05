// Escape from the near-side cradle. A is held on the back (head toward -x) with the LEFT knee pulled across to the head;
// the right foot is free on the mat. B lies across him from A's right side.
// Setup: A bridges, gets the left hand on the lock, scoots the hips away from B and bridges again.
// Follow-through: A kicks the trapped leg straight, the lock breaks; he plants the foot, bridges high and turns over the
// left shoulder away from B, landing on elbows and knees, and builds the base with B on top (TOP, A underneath).
// Defense: B hangs on through the kick, drives knee and head back together and rocks A onto the shoulders (the hold).
// Calmed 2026-12-03 (Success: one settle key into the base, then a hold; no head and hip bobbing on the base.
// The setup and the Fail stay as written: br_holdfall's Escape*Pin wrappers reuse them, and their near-fall timing rests on the bridges.)
import { move } from '../../tools/dsl.mjs';
import { X, plant, O, NEAR_HELD, BOT_A, RIDE_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const A0 = plant(NEAR_HELD[0]), B0 = plant(NEAR_HELD[1]);
const A_END = plant(BOT_A), B_END = plant(RIDE_B);
const FREE_R = [27.2, -10.7, 14], TRAP_L = [-40.6, -6.4, 72];                      // A's feet in the hold

// ---- grips
const ON_LOCK = O('hand_r', [-3, 5, 4], { name: 'Left hand on the locked wrist' });
const ON_HOOK = O('lowerarm_r', [0, 3, 5], { name: 'Right hand on the hooking arm' });
const WAIST = O('spine_01', [0, -12, 6], { name: 'Right arm around the waist' });
const WAIST1 = O('spine_01', [-10, 13, -5], { name: 'Right arm around the waist' });
const WAIST2 = O('spine_01', [-8, 13, -7], { name: 'Right arm around the waist' });
const ARM = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the arm' });
const SHOULDER = O('upperarm_r', [2, -5, 5], { name: 'Left hand on the near shoulder' });

// ---- setup
const A_BRIDGE = X(A0, { at: [-15, 5, 33], pitch: 124, twist: 170, spine: 58, head: 22, hyaw: 0, wfL: [-37, -7, 76] });
const B_LIFTED = X(B0, { at: [-21, -59, 42], pitch: 63, spine: 18, head: -28 });
const A_COIL = X(A0, { at: [-17, 4, 25], pitch: 120, twist: 166, spine: 65, head: 30, hyaw: 16, hL: ON_LOCK, wfL: [-44, -6, 70] });
const B_SQUEEZE = X(B0, { at: [-19, -59, 41], pitch: 64, spine: 24, head: -36 });
// the hips scoot away from B, the free foot walks with them; B walks his knees in after him
const A_SCOOT = X(A_COIL, { at: [-15, 9, 28], pitch: 119, twist: 172, spine: 60, head: 24, hyaw: 6, wfR: [30, -3, 14], wfL: [-42, -3, 71] });
const B_WALK = X(B0, { at: [-19, -55, 41], pitch: 65, spine: 23, head: -32, wfR: [18, -67, 12], wfL: [-10, -113, 12] });
// boundary: second bridge, the knee starts to open against the lock
const A_LOAD = X(A_SCOOT, { at: [-13, 10, 34], pitch: 124, twist: 176, spine: 54, head: 18, hyaw: 0, wfL: [-33, -5, 80] });
const B_HANG = X(B_WALK, { at: [-20, -55, 43], pitch: 62, spine: 18, head: -26, hyaw: -20 });

// ---- follow-through
// the kick: the leg goes straight up and out, B's hook is thrown off the knee
const A_KICK = X(A_LOAD, { at: [-13, 9, 30], pitch: 106, twist: 182, spine: 40, head: 8, wfL: [26, 16, 84], wkL: [0.4, 0.1, 1], fpL: 20, whL: [-66, 38, 12] });
const B_THROWN = X(B_HANG, { at: [-21, -56, 42], pitch: 61, spine: 18, head: -18, whR: [-28, 6, 62], eR: null });
// the foot is planted: a high bridge on both feet and the left shoulder, the hips already turning away
const A_ARCH = X(A_KICK, { at: [-12, 12, 40], pitch: 109, twist: 212, spine: 14, head: -14, hyaw: -20, wfL: [36, 32, 14], wkL: [0.2, 0.3, 1], fpL: 0, whL: [-62, 40, 10], whR: [-48, -22, 44] });
const B_REACH = X(B_THROWN, { at: [-17, -53, 43], yaw: 128, pitch: 62, spine: 20, head: -26, hR: WAIST, hL: SHOULDER });
// over the left shoulder, the right leg steps across
const A_OVER = X(A_ARCH, { at: [-13, 15, 40], yaw: 186, pitch: 101, twist: 268, spine: 12, head: -10, hyaw: 0, wfR: [24, 42, 13], wkR: [0.2, 1, 0.4], fpR: -30, wfyR: 100, wfL: [40, 16, 12], wkL: [0.4, 1, -0.2],
  fpL: -50, wfyL: 110, whL: [-68, 32, 9], weL: [0.2, 1, 0.2], whR: [-56, 30, 30] });
const B_FOLLOW = X(B_REACH, { at: [-11, -44, 44], yaw: 136, pitch: 62, spine: 20, head: -30, hR: WAIST, hL: SHOULDER, eL: null, wfR: [26, -52, 12] });
// down on elbows and knees, hips high
const A_KNEES = X(A_OVER, { at: [-16, 8, 39], yaw: 182, pitch: 98, twist: 328, spine: 6, head: -16, wfR: [32, 24, 11], wkR: [-0.3, 0.2, -1], fpR: -75, wfyR: 170, wfL: [30, -10, 11], wkL: [-0.3, -0.2, -1],
  fpL: -75, wfyL: 180, whL: [-76, -14, 9], weL: [0.3, -1, 0.2], whR: [-70, 32, 9], weR: [0.3, 1, 0.2] });
const B_CHEST = X(B_FOLLOW, { at: [-4, -37, 47], yaw: 148, pitch: 64, spine: 20, head: -34, hR: WAIST, whL: [-52, -32, 16], wfL: [-10, -84, 14], fpL: -30, wkR: [-0.5, -0.2, -1] });
const A_ELBOWS = X(A_END, { at: [-19, 3, 43], pitch: 93, twist: -6, head: -22, whL: [-80, -20, 8], whR: [-78, 24, 8], wfL: [20, -15, 11], wfR: [20, 18, 11] });
const B_RIDE1 = X(B_CHEST, { at: [2, -29, 50], yaw: 158, pitch: 64, hR: WAIST1, hL: ARM, wfR: [40, -32, 11], fpR: -75, wfL: [-9, -62, 14], fpL: -10, wkR: [-0.6, -0.3, -1] });
const A_UP = X(A_END, { at: [-21, 1, 45], pitch: 87, head: -26 });
const B_RIDE2 = X(B_END, { at: [5, -22, 53], yaw: 164, pitch: 63, hR: WAIST1, hL: ARM });
const A_BACK = X(A_END, { at: [-18, 0, 45], pitch: 86, spine: -4, head: -40 });
const B_RIDE3 = X(B_END, { at: [7, -21, 55], pitch: 60, hR: WAIST2, hL: ARM });
const A_SET = X(A_END, { at: [-23, 0, 45], pitch: 85, head: -26 });
const B_SET = X(B_END, { at: [6, -20, 53], pitch: 63, hR: WAIST2, hL: ARM });
const A_READY = X(A_END, { at: [-22, 0, 44], pitch: 86, head: -22 });
const B_READY = X(B_END, { at: [6, -20, 55], pitch: 61, hR: WAIST2, hL: ARM });

// ---- defense
const A_TRY = X(A_LOAD, { at: [-13, 9, 31], pitch: 114, twist: 178, spine: 48, head: 12, wfL: [-8, -4, 90], wkL: [-0.3, -0.2, 1] });
const B_STRETCH = X(B_HANG, { at: [-18, -54, 43], yaw: 123, pitch: 62, spine: 18, head: -24, hyaw: -20 });
// knee and head are driven back together, the free foot comes off the mat
const A_FOLDED = X(A_LOAD, { at: [-17, 6, 27], pitch: 123, twist: 166, spine: 67, head: 32, hyaw: 20, wfL: [-44, -5, 69], wfR: [26, -8, 30], whL: [-70, 34, 12], hR: ON_HOOK });
const B_CLAMP = X(B_HANG, { at: [-22, -58, 41], pitch: 67, spine: 26, head: -36, hyaw: -10, wfR: [12, -68, 12] });
// rocked onto the shoulders, the free leg kicks in the air
const A_ROCKED = X(A_FOLDED, { at: [-19, 4, 30], pitch: 129, twist: 164, spine: 68, head: 34, wfL: [-47, -5, 70], wfR: [10, -6, 48], wkR: [-0.3, -0.2, 1], whL: [-74, 30, 12] });
const B_ROCK = X(B_CLAMP, { at: [-24, -59, 41], pitch: 68, spine: 26, head: -30, wfL: [-16, -116, 12] });
const A_SETTLE = X(A_FOLDED, { at: [-17, 4, 26], pitch: 119, twist: 167, spine: 62, head: 28, hyaw: 10, wfL: TRAP_L, wfR: [30, -8, 14], whL: [-72, 31, 14] });
const B_KEEP = X(B_ROCK, { at: [-22, -60, 41], pitch: 65, spine: 21, head: -32 });
const A_AGAIN = X(A_SETTLE, { at: [-15, 5, 32], pitch: 124, twist: 171, spine: 58, head: 22, hyaw: 0, wfL: [-37, -7, 75] });
const B_ABSORB = X(B0, { at: [-21, -59, 42], pitch: 63, spine: 19, head: -30, wfR: [14, -70, 12], wfL: [-14, -117, 12] });
const A_SPENT = X(A0, { at: [-16, 4, 26], pitch: 118, twist: 166, spine: 63, head: 30, hyaw: 14, hR: ON_HOOK, wfR: [28, -10, 14] });
const B_HOLD = X(B0, { spine: 21, head: -34 });

export default liftToes(move({
  id: 'EscapeNearCradle', name: 'Escape from the near-side cradle', from: 'CRADLE_HOLD (A held)', to: 'TOP (A bottom)', failTo: 'CRADLE_HOLD (A held)', actor: 'A',
  share: { frame: 24, mode: 'avg' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, NEAR_HELD[0], NEAR_HELD[1]],
    [4, A_BRIDGE, null, { ease: 'out' }],
    [5, null, B_LIFTED, { ease: 'out' }],
    [10, A_COIL, null],
    [12, null, B_SQUEEZE],
    [16, A_SCOOT, null],
    [18, null, B_WALK],
    [22, A_LOAD, B_HANG, { easeA: 'in' }],
  ],
  success: [
    [26, A_KICK, null, { ease: 'out' }],
    [27, null, B_THROWN, { ease: 'out' }],
    [31, A_ARCH, null],
    [33, null, B_REACH],
    [36, A_OVER, null],
    [38, null, B_FOLLOW],
    [42, A_KNEES, null],
    [44, null, B_CHEST],
    [48, A_ELBOWS, null],
    [49, null, B_RIDE1],
    [54, A_UP, null],
    [55, null, B_RIDE2],
    // both settle into the position (its own grips) and hold it
    [61, BOT_A, RIDE_B, { ease: 'inout' }],
    [80, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    [25, A_TRY, null, { ease: 'out' }],
    [26, null, B_STRETCH, { ease: 'out' }],
    [31, A_FOLDED, null],
    [32, null, B_CLAMP],
    [38, A_ROCKED, null],
    [40, null, B_ROCK],
    [46, A_SETTLE, null],
    [48, null, B_KEEP],
    [54, A_AGAIN, null],
    [55, null, B_ABSORB],
    [62, A_SPENT, null],
    [64, null, B_HOLD],
    [70, NEAR_HELD[0], NEAR_HELD[1], { ease: 'out' }],
  ],
  marks: { success: [[26, 'Break'], [36, 'Hips turned'], [54, 'Base'], [61, 'Escape']], defense: [[25, 'Kick'], [31, 'Clamp'], [38, 'Exposure']] },
}));
