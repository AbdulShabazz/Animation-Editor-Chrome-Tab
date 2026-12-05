// Scramble out of the near-side cradle (same setup as EscapeNearCradle). A kicks the trapped left leg straight and the
// lock at the hands breaks, but B keeps the hook behind the knee and is dragged across both of A's legs; A sits up.
// Scrap success: B lies across the knees with both arms around them; A pushes the shoulder away, snatches both knees
// back to the chest, comes up on the knee over B's hips and spins behind him: B on hands and knees, A on top (TOP).
// Scrap fail: B lets the legs go, rises and climbs around the hip to the back as A turns over the hip to all fours, and
// both settle on the base, A underneath (TOP, A underneath).
// Calmed 2026-12-03 (Success: the ride settles in one key and holds. Fail: no drive flat onto the stomach and rebuild
// after B is on the back, one settle key into the base, then a hold. The mark 'Mat' went with its beat, 'Base' moved
// to the settle key.)
import { move } from '../../tools/dsl.mjs';
import Base from './EscapeNearCradle.mjs';
import { X, plant, O, NEAR_HELD, BOT_A, RIDE_B, TOP_A, DOWN_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [, A_LOAD, B_HANG] = Base.setup[Base.setup.length - 1];
const A_END = plant(BOT_A), B_END = plant(RIDE_B), A_TOP = plant(TOP_A), B_DOWN = plant(DOWN_B);
const HOOK = NEAR_HELD[1].hR;                                                      // B's arm behind the left knee: one grip from frame 0

// ---- grips
const ON_RKNEE = O('calf_r', [2, -6, 6], { name: 'Left arm over the right knee' });
const ON_RSHIN = O('calf_r', [8, -4, 6], { name: 'Left arm over the right shin' });
const ON_LANKLE = O('foot_l', [-8, 2, 4], { name: 'Right hand on the far ankle' });
const PUSH = O('upperarm_l', [-7, 0, 6], { name: 'Right hand pushing the shoulder' });
const OVER_BACK = O('spine_02', [2, -6, 10], { name: 'Right arm over the back' });
const T_WAIST = O('spine_01', [8, -13, -7], { name: 'Right arm around the waist' });
const T_ARM = O('upperarm_l', [4, 2, -13], { name: 'Left hand on the arm' });
const STIFF = O('lowerarm_r', [0, 4, 4], { name: 'Right arm over the hooking arm' });
const B_WAIST1 = O('spine_01', [4, -10, 8], { name: 'Right arm around the waist' });
const B_WAIST2 = O('spine_01', [-6, 12, 2], { name: 'Right arm around the waist' });
const B_BELT = O('spine_01', [-12, 13, -5], { name: 'Right arm around the waist' });
const B_WAIST3 = O('spine_01', [-8, 13, -7], { name: 'Right arm around the waist' });
const B_SHOULDER = O('upperarm_r', [-6, -4, -6], { name: 'Left hand on the shoulder' });
const B_ARM = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the arm' });
const B_NECK = O('neck_01', [2, -8, 6], { name: 'Left forearm on the neck' });

// ---- the break: the left leg shoots out, B is dragged across the legs by his own hook, A sits up on both hands
const A_KICK = X(A_LOAD, { at: [-13, 9, 28], pitch: 100, twist: 180, spine: 44, head: 6, wfL: [38, 14, 62], wkL: [0.4, 0.1, 1], fpL: 20, whL: [-62, 38, 11] });
const B_DRAG = X(B_HANG, { at: [-9, -38, 44], yaw: 100, pitch: 58, spine: 18, head: -22, hR: HOOK, whL: [-40, -2, 44], eL: null, eR: null, wfL: [-8, -104, 12] });
const A_SIT1 = X(A_KICK, { yaw: 8, pitch: -70, twist: 0, at: [-13, 9, 22], spine: 34, head: -2, hyaw: -20, wfL: [58, 16, 24], wkL: [0, 0, 1], wfR: [56, -10, 16], wkR: [0, -0.2, 1], fpR: 20, whL: [-50, 32, 9],
  whR: [-46, -24, 9] });
const B_ACROSS = X(B_DRAG, { at: [14, -32, 40], yaw: 84, pitch: 68, spine: 22, head: -26, hR: HOOK, hL: ON_RKNEE, wfR: [24, -96, 12], wfL: [-4, -100, 12] });
const A_SIT2 = X(A_SIT1, { yaw: 4, pitch: -38, roll: -25, at: [-15, 10, 20], spine: 36, head: -16, hyaw: -30, wfL: [60, 16, 17], wfR: [58, -10, 16], whL: [-30, 46, 9], hR: PUSH });

// ---- scrap success
const B_ONKNEES = X(B_ACROSS, { at: [27, -28, 42], yaw: 80, pitch: 74, spine: 22, head: -16, hR: ON_LANKLE, hL: ON_RSHIN, wfR: [38, -90, 12], wfL: [10, -92, 12] });
// both knees are snatched back to the chest; B drops onto his hands
const A_PULL = X(A_SIT2, { yaw: 2, pitch: -40, roll: -27, at: [-15, 10, 21], spine: 36, head: -22, hyaw: -20, wfR: [6, -4, 15], wkR: [0.2, -0.3, 1], fpR: -20, wfL: [8, 24, 15], wkL: [0.2, 0.3, 1], fpL: -20,
  whL: [-30, 46, 9], whR: [4, -12, 52] });
const B_SLIP = X(B_ONKNEES, { at: [28, -22, 40], yaw: 60, pitch: 80, spine: 14, head: -20, whR: [58, 8, 12], whL: [36, 18, 14], wfL: [-14, -67, 11], wfR: [10, -81, 11] });
// on the right knee over B's hips, arm over the back
const A_HEIST = X(A_PULL, { yaw: -6, pitch: 26, roll: 0, at: [-14, 16, 38], spine: 30, head: -28, hyaw: -10, wfR: [-30, 12, 12], wkR: [1, 0, -0.75], fpR: -70, wfyR: 0, wfL: [20, 40, 14], wkL: [0.6, 0.5, 0.6],
  fpL: 0, wfyL: 10, whL: [26, 34, 46], hR: OVER_BACK });
const B_LOST = X(B_DOWN, { at: [21, -14, 40], yaw: 40, pitch: 83, spine: 8, head: -22, whL: [56, 18, 9], whR: [66, -20, 9], wfL: [-39, -41, 11], wfR: [-19, -65, 11], wkL: [0.6, 0.7, -0.8], wkR: [0.8, 0.5, -0.8] });
const A_SPIN = X(A_TOP, { at: [-10, 26, 48], yaw: -14, pitch: 54, spine: 22, head: -34, wfR: [-38, 32, 12], wfL: [12, 54, 14], hR: T_WAIST, hL: [40, 22, 40] });
const B_TURTLE1 = X(B_DOWN, { at: [19, -7, 42], yaw: 16, pitch: 85, spine: 2, head: -26, whL: [76, 30, 8], whR: [84, -10, 8], wfL: [-20, -2, 11], wfR: [-12, -32, 11] });
const A_COVER = X(A_TOP, { at: [-8, 25, 51], pitch: 65, hR: T_WAIST, hL: T_ARM, wfR: [-42, 31, 11], wfL: [8, 52, 14] });
const B_TURTLE2 = X(B_DOWN, { at: [21, -2, 43], yaw: 5, pitch: 86, head: -36, whL: [82, 26, 8], whR: [86, -18, 8], wfL: [-16, 10, 11], wfR: [-13, -22, 11] });
const A_HEAVY = X(A_TOP, { at: [-5, 20, 54], pitch: 61, head: -34, hR: T_WAIST, hL: T_ARM });
const B_BUILD = X(B_DOWN, { at: [23, 0, 44], pitch: 86, head: -40 });
const A_RIDE = X(A_TOP, { at: [-7, 20, 53], pitch: 63, hR: T_WAIST, hL: T_ARM });
const B_BASE = X(B_DOWN, { at: [21, 0, 45], pitch: 85, head: -24 });

// ---- scrap fail
// B gives up the legs and comes up the body to the back
const B_RISE = X(B_ACROSS, { at: [4, -44, 44], yaw: 106, pitch: 38, spine: 18, head: -20, whR: [12, -18, 50], whL: [-14, -22, 56], eL: null, wfR: [22, -86, 12], wfL: [-8, -100, 12] });
const B_CLIMB = X(B_RISE, { at: [-6, -50, 44], yaw: 128, pitch: 60, spine: 20, head: -24, hR: B_WAIST1, hL: B_SHOULDER, wfR: [16, -72, 12], wfL: [-14, -102, 12] });
// A turns over the left hip toward the knees, B's chest lands on his back
const A_HIP = X(A_SIT2, { yaw: 184, pitch: 46, twist: -108, roll: 0, at: [-16, 13, 27], spine: 26, head: -20, hyaw: 0, wfR: [12, 40, 13], wkR: [0.3, 1, 0.3], fpR: -40, wfyR: 100, wfL: [32, 16, 11], wkL: [0.4, 1, 0],
  fpL: -40, wfyL: 110, whL: [-54, 33, 9], whR: [-46, 27, 44] });
const B_BACK = X(B_CLIMB, { at: [-3, -38, 48], yaw: 140, pitch: 56, spine: 20, head: -34, hR: B_WAIST2, whL: [-50, -30, 30], wfR: [30, -52, 12], wfL: [-10, -84, 14], fpL: -30 });
const A_FOURS = X(A_END, { at: [-20, 3, 40], pitch: 84, twist: -6, head: -24, whL: [-78, -20, 8], whR: [-66, 26, 8], wfL: [28, -12, 11], wfR: [26, 20, 11] });
const B_ON = X(B_END, { at: [4, -29, 50], yaw: 160, pitch: 62, hR: B_BELT, hL: B_NECK, wfL: [-9, -62, 14], wfR: [44, -34, 11] });
// B drives forward off his toes: A's hands slide out and the hips go down
const A_DRIVEN = X(A_END, { at: [-21, 2, 27], pitch: 90, spine: 0, head: -14, whL: [-90, -22, 8], whR: [-88, 24, 8], wfL: [44, -8, 11], wfR: [46, 18, 11], wkL: [0, -0.2, -1], wkR: [0, 0.2, -1] });
const B_DRIVE = X(B_END, { at: [4, -30, 45], yaw: 160, pitch: 70, spine: 22, head: -34, hR: B_BELT, hL: B_NECK, wfL: [-8, -60, 14], wfR: [44, -36, 11], wkR: [-0.5, -0.4, -1] });
// flat on the stomach under the chest
const A_FLAT = X(A_DRIVEN, { at: [-20, 1, 17], pitch: 89, spine: -4, head: -10, hyaw: 40, whL: [-74, -34, 9], weL: [0.3, -1, 0.3], whR: [-74, 34, 9], weR: [0.3, 1, 0.3], wfL: [54, -6, 12], wfR: [56, 16, 12], fpL: -85, fpR: -85 });
const B_FLATTEN = X(B_DRIVE, { at: [5, -31, 38], yaw: 160, pitch: 77, spine: 22, head: -28, hR: B_BELT, hL: B_NECK });
// the base is built again: hands under the shoulders, knees under the hips
const A_REBUILD1 = X(A_DRIVEN, { at: [-21, 0, 30], pitch: 89, head: -18, hyaw: 0, whL: [-80, -22, 8], whR: [-80, 22, 8], wfL: [48, -10, 11], wfR: [48, 16, 11], fpL: -75, fpR: -75 });
const B_RIDE1 = X(B_END, { at: [5, -27, 44], yaw: 162, pitch: 70, hR: B_BELT, hL: B_ARM, wfL: [-8, -56, 14], wfR: [43, -32, 11], wkR: [-0.5, -0.4, -1] });
const A_REBUILD2 = X(A_END, { at: [-21, 0, 41], pitch: 87, head: -24, wfL: [30, -14, 11], wfR: [30, 16, 11] });
const B_RIDE2 = X(B_END, { at: [6, -22, 50], yaw: 165, pitch: 65, hR: B_WAIST3, hL: B_ARM, wfR: [42, -27, 11] });
const A_SET = X(A_END, { at: [-23, 0, 45], pitch: 85, head: -26 });
const B_SET = X(B_END, { at: [6, -20, 54], pitch: 62, hR: B_WAIST3, hL: B_ARM });

export default liftToes(move({
  id: 'EscapeNearCradleScrap', name: 'Scramble out of the near-side cradle', from: 'CRADLE_HOLD (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  setup: [...Base.setup],
  success: [
    [26, A_KICK, null, { ease: 'out' }],
    [27, null, B_DRAG, { ease: 'out' }],
    [30, A_SIT1, null],
    [31, null, B_ACROSS],
    [35, A_SIT2, null],
    [36, null, B_ONKNEES],
    [40, A_PULL, null, { ease: 'out' }],
    [41, null, B_SLIP],
    [45, A_HEIST, null],
    [47, null, B_LOST],
    [52, A_SPIN, null],
    [53, null, B_TURTLE1],
    [59, A_COVER, null],
    // both settle into the ride (the position's own grips) and hold it
    [67, TOP_A, DOWN_B, { ease: 'inout' }],
    [80, TOP_A, DOWN_B, { ease: 'out' }],
  ],
  defense: [
    [26, A_KICK, null, { ease: 'out' }],
    [27, null, B_DRAG, { ease: 'out' }],
    [30, A_SIT1, null],
    [31, null, B_ACROSS],
    [33, null, B_RISE],
    [35, X(A_SIT2, { whR: [-8, 0, 50] }), null],
    [37, X(A_SIT2, { at: [-15, 11, 20], pitch: -36, roll: -27, head: -20, hyaw: -10, hR: STIFF }), B_CLIMB],
    [40, A_HIP, null],
    [41, null, B_BACK],
    [45, A_FOURS, null],
    [46, null, B_ON],
    // both settle into the position (its own grips) and hold it
    [56, BOT_A, RIDE_B, { ease: 'inout' }],
    [84, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  marks: { success: [[26, 'Break'], [40, 'Legs free'], [52, 'Behind'], [59, 'Control']], defense: [[26, 'Break'], [40, 'Hips turned'], [56, 'Base']] },
}), { keep: [Base] });
