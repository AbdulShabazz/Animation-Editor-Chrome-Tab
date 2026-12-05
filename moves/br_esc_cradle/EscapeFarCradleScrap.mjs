// Scramble out of the far-side cradle (same setup as EscapeFarCradle). A kicks the trapped leg straight and the lock at
// the hands breaks, but B keeps the hook behind the knee and goes with the leg; A sits up on the free hand.
// Scrap success: B dives on the leg with both arms; A rips the knee back to the chest, comes up on the knee over B's
// hips and spins behind him: B is left on hands and knees, A on top (TOP).
// Scrap fail: B lets the leg go, rises and comes around the hip to the back as A turns over the hip to his knees, and
// both settle on the base, A underneath (TOP, A underneath).
// Calmed 2026-12-03 (Success: the ride settles in one key and holds. Fail: no stand-up and pull back down after B is on
// the back, one settle key into the base, then a hold. The marks 'Stand' and 'Mat' went with their beats.)
import { move } from '../../tools/dsl.mjs';
import Base from './EscapeFarCradle.mjs';
import { X, plant, O, FAR_HELD, BOT_A, RIDE_B, TOP_A, DOWN_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [, A_LOAD, B_HANG] = Base.setup[Base.setup.length - 1];
const A_END = plant(BOT_A), B_END = plant(RIDE_B), A_TOP = plant(TOP_A), B_DOWN = plant(DOWN_B);
const HOOK = FAR_HELD[1].hR;                                                       // B's arm behind the knee: one grip from frame 0

// ---- grips
const PUSH = FAR_HELD[0].hR;                                                       // A's hand on B's left shoulder: one grip from frame 0
const ON_THIGH = O('calf_r', [0, 8, -8], { name: 'Left arm around the knee' });
const OVER_BACK = O('spine_02', [2, -6, 10], { name: 'Right arm over the back' });
const T_WAIST = O('spine_01', [8, -13, -7], { name: 'Right arm around the waist' });
const T_ARM = O('upperarm_l', [4, 2, -13], { name: 'Left hand on the arm' });
const B_WAIST1 = O('spine_01', [4, -10, 8], { name: 'Right arm around the waist' });
const B_WAIST2 = O('spine_01', [-6, 12, 2], { name: 'Right arm around the waist' });
const B_WAIST3 = O('spine_01', [-8, 13, -7], { name: 'Right arm around the waist' });
const B_SHOULDER = O('upperarm_r', [-6, -4, -6], { name: 'Left hand on the shoulder' });
const B_BELT = O('spine_01', [-12, 13, -5], { name: 'Right arm around the waist' });
const B_LAT = O('spine_03', [0, -10, 8], { name: 'Left hand on the back' });
const STIFF = O('lowerarm_r', [0, 4, 4], { name: 'Right arm over the hooking arm' });
const B_ARM = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the arm' });

// ---- the break, shared by both outcomes: the leg shoots out, B is dragged along by his own hook, A sits up
const A_KICK = X(A_LOAD, { at: [-14, 5, 27], pitch: 100, twist: 180, spine: 44, head: 6, wfR: [36, -12, 64], wkR: [0.4, 0, 1], fpR: 20, whL: [-62, 36, 11] });
const B_DRAG = X(B_HANG, { at: [-9, -53, 43], yaw: 100, pitch: 60, spine: 18, head: -22, hR: HOOK, whL: [-40, -16, 40], eL: null, eR: null });
const A_SIT1 = X(A_KICK, { yaw: 8, pitch: -70, twist: 0, at: [-14, 6, 22], spine: 34, head: -2, hyaw: -20, wfR: [58, -12, 26], wkR: [0, 0, 1], whL: [-51, 29, 9], whR: [-47, -27, 9] });
const B_HUG = X(B_DRAG, { at: [-2, -52, 40], yaw: 50, pitch: 70, spine: 22, head: -26, hR: HOOK, hL: ON_THIGH, wfR: [-10, -100, 12], wfL: [-44, -84, 12] });
const A_SIT2 = X(A_SIT1, { yaw: 4, pitch: -38, roll: -25, at: [-16, 8, 20], spine: 36, head: -16, hyaw: -30, wfR: [60, -13, 17], whL: [-31, 44, 9], whR: [8, -6, 50] });

// ---- scrap success
const B_ONLEG = X(B_HUG, { at: [4, -46, 38], yaw: 44, pitch: 76, spine: 22, head: -16, hR: HOOK, hL: ON_THIGH, wfR: [-14, -92, 12], wfL: [-46, -74, 12] });
// the knee is ripped back to the chest, the hips come off the mat over the posted hand; B's arms slide down the shin
const A_PULL = X(A_SIT2, { yaw: 2, pitch: -40, roll: -27, at: [-15, 10, 21], spine: 36, head: -22, hyaw: -20, wfR: [4, -2, 15], wkR: [0.2, -0.2, 1], fpR: -20, wfL: [20, 34, 14], whL: [-31, 44, 9], whR: [0, -8, 54] });
const B_SLIP = X(B_ONLEG, { at: [8, -36, 39], yaw: 42, pitch: 80, spine: 14, head: -20, whR: [44, -14, 22], whL: [34, 0, 24], wfL: [-44, -62, 11] });
// kneeling on the right knee over B's hips, arm over the back; B is on his hands
const A_HEIST = X(A_PULL, { yaw: -6, pitch: 26, roll: 0, at: [-14, 14, 38], spine: 30, head: -28, hyaw: -10, wfR: [-30, 10, 12], wkR: [1, 0, -0.75], fpR: -70, wfyR: 0, wfL: [20, 38, 14], wkL: [0.6, 0.5, 0.6],
  wfyL: 10, whL: [26, 32, 46], hR: OVER_BACK });
const B_LOST = X(B_DOWN, { at: [13, -22, 40], yaw: 36, pitch: 83, spine: 8, head: -22, whL: [56, 10, 9], whR: [66, -26, 9], wfL: [-34, -36, 11], wfR: [-16, -66, 11], wkL: [0.6, 0.7, -0.8], wkR: [0.8, 0.5, -0.8] });
// right arm around the waist; B turns away to all fours
const A_SPIN = X(A_TOP, { at: [-11, 18, 48], yaw: -14, pitch: 54, spine: 22, head: -34, wfR: [-36, 20, 12], wfL: [10, 46, 14], hR: T_WAIST, hL: [40, 22, 40] });
const B_TURTLE1 = X(B_DOWN, { at: [18, -9, 42], yaw: 16, pitch: 85, spine: 2, head: -26, whL: [76, 30, 8], whR: [84, -10, 8], wfL: [-26, -6, 11], wfR: [-12, -36, 11] });
const A_COVER = X(A_TOP, { at: [-8, 21, 51], pitch: 65, hR: T_WAIST, hL: T_ARM });
const B_TURTLE2 = X(B_DOWN, { at: [21, -2, 43], yaw: 5, pitch: 86, head: -36, whL: [82, 26, 8], whR: [86, -18, 8], wfL: [-18, 10, 11], wfR: [-12, -22, 11] });
const A_HEAVY = X(A_TOP, { at: [-5, 20, 54], pitch: 61, head: -34, hR: T_WAIST, hL: T_ARM });
const B_BUILD = X(B_DOWN, { at: [23, 0, 44], pitch: 86, head: -40 });
const A_RIDE = X(A_TOP, { at: [-7, 20, 53], pitch: 63, hR: T_WAIST, hL: T_ARM });
const B_BASE = X(B_DOWN, { at: [21, 0, 45], pitch: 85, head: -24 });

// ---- scrap fail
// B gives up the leg, rises off it and comes around the hip to the back
const B_RISE = X(B_HUG, { at: [-4, -53, 44], yaw: 92, pitch: 38, spine: 18, head: -20, whR: [8, -26, 52], whL: [-18, -30, 56], eL: null, wfR: [0, -98, 12], wfL: [-30, -92, 12] });
const B_JUMP = X(B_RISE, { at: [-10, -48, 42], yaw: 131, pitch: 72, spine: 20, head: -20, hR: B_WAIST1, hL: B_SHOULDER, wfR: [16, -66, 12], wfL: [-14, -100, 12] });
// A turns over the left hip toward the knees, B's chest lands on his back
const A_HIP = X(A_SIT2, { yaw: 184, pitch: 46, twist: -108, roll: 0, at: [-16, 12, 27], spine: 26, head: -20, hyaw: 0, wfR: [12, 38, 13], wkR: [0.3, 1, 0.3], fpR: -40, wfyR: 100, wfL: [32, 14, 11], wkL: [0.4, 1, 0],
  fpL: -40, wfyL: 110, whL: [-54, 32, 9], whR: [-46, 26, 44] });
const B_BACK = X(B_JUMP, { at: [-3, -38, 48], yaw: 140, pitch: 56, spine: 20, head: -34, hR: B_WAIST2, whL: [-50, -30, 30], wfR: [30, -52, 12], wfL: [-10, -84, 14], fpL: -30 });
const A_FOURS = X(A_END, { at: [-20, 3, 40], pitch: 84, twist: -6, head: -24, whL: [-78, -20, 8], whR: [-66, 26, 8], wfL: [26, -16, 11], wfR: [24, 20, 11] });
const B_ON = X(B_END, { at: [3, -27, 51], yaw: 160, pitch: 61, hR: B_BELT, hL: B_ARM, wfL: [-9, -60, 14] });
// A posts the outside foot and tries to stand; B hangs on the waist
const A_RISE = X(A_END, { at: [-26, 3, 60], pitch: 100, spine: 6, head: -44, wfR: [-38, 27, 14], fpR: 0, wkR: [-1, 0.5, 0.3], wfL: [8, -16, 11] });
const B_HANGS = X(B_END, { at: [0, -23, 62], pitch: 62, spine: 22, head: -34, hR: B_BELT, hL: B_LAT });
// pulled back down onto the knees
const A_DOWN = X(A_END, { at: [-20, 0, 43], pitch: 86, head: -18, wfR: [16, 16, 11] });
const B_PULL = X(B_END, { at: [7, -20, 52], pitch: 65, hR: B_WAIST3, hL: B_ARM });
const A_HOLD = X(A_END, { at: [-21, 0, 45], pitch: 85, head: -26 });
const B_HEAVY = X(B_END, { at: [6, -20, 55], pitch: 60, hR: B_WAIST3, hL: B_ARM });

export default liftToes(move({
  id: 'EscapeFarCradleScrap', name: 'Scramble out of the far-side cradle', from: 'CRADLE_HOLD_FAR (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  setup: [...Base.setup],
  success: [
    [24, A_KICK, null, { ease: 'out' }],
    [25, null, B_DRAG, { ease: 'out' }],
    [28, A_SIT1, null],
    [29, null, B_HUG],
    [33, A_SIT2, null],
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
    [24, A_KICK, null, { ease: 'out' }],
    [25, null, B_DRAG, { ease: 'out' }],
    [28, A_SIT1, null],
    [29, null, B_HUG],
    [32, null, B_RISE],
    [33, X(A_SIT2, { whR: [-8, -2, 50] }), null],
    [36, X(A_SIT2, { at: [-16, 9, 20], pitch: -36, roll: -27, head: -20, hyaw: -10, hR: STIFF }), B_JUMP],
    [39, A_HIP, null],
    [41, null, B_BACK],
    [45, A_FOURS, null],
    [46, null, B_ON],
    // both settle into the position (its own grips) and hold it
    [56, BOT_A, RIDE_B, { ease: 'inout' }],
    [78, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  marks: { success: [[24, 'Break'], [38, 'Leg free'], [50, 'Behind'], [57, 'Control']], defense: [[24, 'Break'], [39, 'Hips turned']] },
}), { keep: [Base], except: ['B.L'] });
