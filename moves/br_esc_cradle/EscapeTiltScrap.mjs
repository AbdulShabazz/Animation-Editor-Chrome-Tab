// Scramble out of the tilt (right; same setup as EscapeTilt). The wrist rips free, but B keeps the hook around the
// thigh, so A cannot turn the hips down: he sits out off the lap on the freed hand instead.
// Scrap success: B turns onto his knees after the leg with both arms; A rips the knee back, comes up on the knee over
// B's hips and spins behind him: B is left on hands and knees, A on top (TOP).
// Scrap fail: B follows the hips up to his knees as A turns over the hip to all fours and covers him, and both settle on
// the base, A underneath (TOP, A underneath).
// Calmed 2026-12-03 (Success: the ride settles in one key and holds. Fail: no arm chop, breakdown and rebuild after B has
// covered, one settle key into the base, then a hold. The mark 'Arm chop' went with its beat, 'Base' moved to the settle key.)
import { move } from '../../tools/dsl.mjs';
import Base from './EscapeTilt.mjs';
import { X, plant, O, TILT_HELD, BOT_A, RIDE_B, TOP_A, DOWN_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [, A_LOAD, B_HANG] = Base.setup[Base.setup.length - 1];
const A_END = plant(BOT_A), B_END = plant(RIDE_B), A_TOP = plant(TOP_A), B_DOWN = plant(DOWN_B);
const THIGH = TILT_HELD[1].hR;                                                     // B's hook around the thigh: one grip from frame 0

// ---- grips
const ON_ANKLE = O('foot_r', [-6, 4, 2], { name: 'Left hand on the ankle' });
const OVER_BACK = O('spine_02', [2, -6, 10], { name: 'Right arm over the back' });
const T_WAIST = O('spine_01', [8, -13, -7], { name: 'Right arm around the waist' });
const T_ARM = O('upperarm_l', [4, 2, -13], { name: 'Left hand on the arm' });
const B_HIPS = O('spine_01', [-2, -6, 13], { name: 'Right arm over the hips' });
const B_WAIST1 = O('spine_01', [-10, 13, -5], { name: 'Right arm around the waist' });
const B_WAIST2 = O('spine_01', [-8, 13, -7], { name: 'Right arm around the waist' });
const B_CHEST = O('upperarm_r', [0, -6, 4], { name: 'Left hand on the top shoulder' });
const B_ARM = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the arm' });
const B_CHOP = O('lowerarm_l', [2, -2, 4], { name: 'Left hand chopping the elbow' });

// ---- the break: the wrist is free, the thigh is not
const A_RIP = X(A_LOAD, { at: [1, 3, 33], twist: -104, pitch: 84, spine: 18, head: -6, whL: [-44, 26, 24], wfR: [60, 12, 34] });

// ---- scrap success
const B_DRAGGED = X(B_HANG, { at: [11, -37, 21], yaw: 92, pitch: 20, spine: 26, head: -10, hR: THIGH, whL: [-22, -6, 54], weL: [0, -1, 0.3], wfR: [8, 8, 12], wfL: [-24, 8, 12], wkL: [-0.9, -0.3, 0.5] });
// A sits out beyond B's feet on the freed hand; B turns onto the right knee after the leg
const A_SITOUT = X(A_RIP, { yaw: 6, pitch: -56, twist: 34, at: [3, 16, 26], spine: 30, head: -10, hyaw: -20, whL: [-36, 38, 9], whR: [14, 0, 52], wfL: [64, 32, 12], wkL: [0.2, 0.3, 1], fpL: 0, wfyL: 10, wfR: [62, 10, 24],
  wkR: [0, 0.2, 1], wfyR: 10 });
const B_TURN = X(B_DRAGGED, { at: [13, -30, 28], yaw: 36, pitch: 58, spine: 24, head: -18, hR: THIGH, hL: ON_ANKLE, eL: null, wfR: [0, -6, 12], wkR: [1, 0.3, -0.6], fpR: -50, wfyR: 40, wfL: [-28, 2, 12], wkL: [-0.5, -0.8, 0.5] });
const A_SEAT = X(A_SITOUT, { yaw: 2, pitch: -38, twist: 0, roll: -25, at: [4, 26, 20], spine: 36, head: -18, hyaw: -30, whL: [-11, 62, 9], whR: [22, 10, 50], wfR: [64, 10, 17], wfL: [60, 40, 14] });
const B_ONLEG = X(B_TURN, { at: [15, -19, 34], yaw: 30, pitch: 74, spine: 20, head: -14, hR: THIGH, hL: ON_ANKLE, wfR: [-10, -14, 11], fpR: -70, wkR: [1, -0.1, -0.8], wfyR: 20, wkL: [-0.1, -1, 0.4] });
// the knee is ripped back to the chest; B's arms slide down the shin
const A_PULL = X(A_SEAT, { yaw: 2, pitch: -40, roll: -27, at: [4, 25, 21], spine: 36, head: -22, hyaw: -20, wfR: [24, 16, 15], wkR: [0.2, -0.2, 1], fpR: -20, whL: [-11, 61, 9], whR: [20, 8, 52] });
const B_SLIP = X(B_ONLEG, { at: [17, -13, 38], yaw: 24, pitch: 80, spine: 14, head: -20, whR: [66, 4, 22], whL: [58, 20, 24], wfL: [-22, 10, 11], wkL: [0.6, -0.7, 0], fpL: -60, wfyL: 20 });
// on the right knee over B's hips, arm over the back; B is on his hands
const A_HEIST = X(A_PULL, { yaw: -8, pitch: 26, roll: 0, at: [0, 30, 38], spine: 30, head: -28, hyaw: -10, wfR: [-16, 32, 12], wkR: [1, 0, -0.75], fpR: -70, wfyR: 0, wfL: [26, 52, 14], wkL: [0.6, 0.5, 0.6],
  wfyL: 10, whL: [40, 44, 46], hR: OVER_BACK });
const B_LOST = X(B_DOWN, { at: [19, -8, 40], yaw: 18, pitch: 84, spine: 8, head: -22, whL: [70, 24, 9], whR: [78, -18, 9], wfL: [-16, 16, 11], wfR: [-14, -16, 11] });
const A_SPIN = X(A_TOP, { at: [-9, 31, 48], yaw: -14, pitch: 54, spine: 22, head: -34, wfR: [-38, 38, 12], wfL: [12, 58, 14], hR: T_WAIST, hL: [40, 22, 40] });
const B_TURTLE1 = X(B_DOWN, { at: [21, -3, 42], yaw: 8, pitch: 85, spine: 2, head: -26, whL: [80, 26, 8], whR: [84, -16, 8] });
const A_COVER = X(A_TOP, { at: [-8, 27, 51], pitch: 65, hR: T_WAIST, hL: T_ARM, wfR: [-42, 33, 11], wfL: [8, 54, 14] });
const B_TURTLE2 = X(B_DOWN, { at: [22, -1, 43], yaw: 2, pitch: 86, head: -36 });
const A_HEAVY = X(A_TOP, { at: [-5, 20, 54], pitch: 61, head: -34, hR: T_WAIST, hL: T_ARM });
const B_BUILD = X(B_DOWN, { at: [23, 0, 44], pitch: 86, head: -40 });
const A_RIDE = X(A_TOP, { at: [-7, 20, 53], pitch: 63, hR: T_WAIST, hL: T_ARM });
const B_BASE = X(B_DOWN, { at: [21, 0, 45], pitch: 85, head: -24 });

// ---- scrap fail
const B_HELD = X(B_HANG, { at: [11, -37, 21], yaw: 100, pitch: 20, spine: 26, head: -10, hR: THIGH, whL: [-22, -6, 54], weL: [0, -1, 0.3], wfR: [16, 8, 12] });
const A_SITOUT2 = X(A_SITOUT, { whR: [20, 12, 50] });
// B comes up behind the hips with the thigh still hooked
const B_FOLLOW = X(B_HELD, { at: [10, -36, 30], yaw: 120, pitch: 28, spine: 26, head: -22, hR: THIGH, hL: B_CHEST, eL: null, wfR: [30, -12, 12], wkR: [1, 0.2, -0.8], fpR: -40, wfyR: 60, wfL: [-30, -4, 12], wkL: [-1, 0, 0.3],
  wfyL: 160 });
// A turns over the left hip toward the knees
const A_HIP = X(A_SITOUT2, { yaw: 184, pitch: 52, twist: -98, roll: 0, at: [-4, 14, 28], spine: 24, head: -18, hyaw: 0, wfR: [34, 36, 13], wkR: [0.3, 1, 0.3], fpR: -40, wfyR: 100, wfL: [48, 12, 11], wkL: [0.4, 1, 0],
  fpL: -40, wfyL: 110, whL: [-42, 34, 9], whR: [-36, 28, 40] });
const B_BEHIND = X(B_FOLLOW, { at: [8, -30, 44], yaw: 138, pitch: 50, spine: 22, head: -30, hR: B_HIPS, whL: [-36, -30, 30], wfR: [46, -24, 11], fpR: -70, wkR: [-0.2, 0.2, -1], wfyR: 140, wfL: [-22, -30, 14],
  fpL: 0, wkL: [-0.8, -0.2, 0.6], wfyL: 170 });
const A_FOURS = X(A_END, { at: [-14, 6, 38], pitch: 84, twist: -8, head: -24, whL: [-72, -18, 8], whR: [-70, 26, 8], wfL: [30, -18, 11], wfR: [32, 20, 11] });
const B_DRIVE = X(B_END, { at: [5, -24, 50], yaw: 152, pitch: 63, hR: B_WAIST1, hL: B_ARM, wfL: [-10, -44, 14] });
// driven forward, the near arm is chopped: A drops to the elbow
const A_BROKEN = X(A_END, { at: [-22, 2, 41], pitch: 102, roll: -12, spine: 4, head: -14, hyaw: 20, whL: [-54, -30, 9], weL: [0.2, -1, 0.3], whR: [-82, 22, 8], wfL: [16, -23, 11], wfR: [18, 16, 11] });
const B_CHOPS = X(B_END, { at: [1, -21, 50], yaw: 162, pitch: 70, spine: 22, head: -34, hR: B_WAIST1, hL: B_CHOP });
const A_FLAT = X(A_BROKEN, { at: [-24, 1, 39], pitch: 106, roll: -14, head: -6, whL: [-58, -32, 9], whR: [-84, 24, 8], wfL: [14, -23, 11], wfR: [14, 16, 11] });
const B_HEAVY = X(B_END, { at: [0, -20, 49], yaw: 164, pitch: 72, spine: 22, head: -30, hR: B_WAIST1, hL: B_CHOP });
// the base is built again under the rider
const A_REBUILD = X(A_END, { at: [-22, 0, 41], pitch: 96, roll: -5, head: -16, whL: [-76, -24, 8], wfL: [14, -22, 11] });
const B_RIDE1 = X(B_END, { at: [3, -20, 51], pitch: 68, hR: B_WAIST1, hL: B_ARM });
const A_UP = X(A_END, { at: [-21, 0, 44], pitch: 88, head: -24 });
const B_RIDE2 = X(B_END, { at: [6, -20, 52], pitch: 64, hR: B_WAIST2, hL: B_ARM });
const A_SET = X(A_END, { at: [-23, 0, 45], pitch: 85, head: -26 });
const B_SET = X(B_END, { at: [6, -20, 55], pitch: 61, hR: B_WAIST2, hL: B_ARM });

export default liftToes(move({
  id: 'EscapeTiltScrap', name: 'Scramble out of the tilt', side: 'R', from: 'TILT_HOLD (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  // A is the held wrestler: the near-fall criteria and the flat shoulders are measured on the export (2026-12-01)
  count: { bottom: 'A', down: 'auto', criteria: 'auto' },
  setup: [...Base.setup],
  success: [
    [24, A_RIP, null, { ease: 'out' }],
    [25, null, B_DRAGGED, { ease: 'out' }],
    [28, A_SITOUT, null],
    [29, null, B_TURN],
    [33, A_SEAT, null],
    [34, null, B_ONLEG],
    [38, A_PULL, null, { ease: 'out' }],
    [39, null, B_SLIP],
    [43, A_HEIST, null],
    [45, null, B_LOST],
    [50, A_SPIN, null],
    [51, null, B_TURTLE1],
    [57, A_COVER, null],
    // both settle into the ride (the position's own grips) and hold it
    [65, TOP_A, DOWN_B, { ease: 'inout' }],
    [78, TOP_A, DOWN_B, { ease: 'out' }],
  ],
  defense: [
    [24, A_RIP, null, { ease: 'out' }],
    [25, null, B_HELD, { ease: 'out' }],
    [28, A_SITOUT2, null],
    [30, null, B_FOLLOW],
    [33, A_HIP, null],
    [35, null, B_BEHIND],
    [39, A_FOURS, null],
    [40, null, B_DRIVE],
    // both settle into the position (its own grips) and hold it
    [50, BOT_A, RIDE_B, { ease: 'inout' }],
    [76, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  marks: { success: [[24, 'Break'], [38, 'Leg free'], [50, 'Behind'], [57, 'Control']], defense: [[24, 'Break'], [39, 'Covered'], [50, 'Base']] },
}), { keep: [Base] });
