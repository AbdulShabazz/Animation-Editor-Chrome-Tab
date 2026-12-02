// Scramble out of the near arm bar (same setup as EscapeNearArmBar). The bar is ripped out while B lets the far
// shoulder go; A posts the freed left hand behind him and sits up.
// Scrap success: B dives across the lap to cradle the legs (near knee hooked, far knee reached for); A comes up over
// his back, locks the waist from above, shoves the far shoulder past, scoots the hips back to clear his legs from
// under B, squats onto the right foot and kneels up behind him. B is left on hands and knees and A covers the hips
// (TOP, A on top).
// Scrap fail: B stays on the near side with the arm locked round the waist; A hip-heists away to his knees but B
// follows up onto the back and covers. A is on the base underneath (TOP, A bottom).
import { move } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import Base, { A4, B0 } from './EscapeNearArmBar.mjs';
import { X, plant, mix, step, BASE_A, RIDE_B, O, HOLD_FL, HOLD_FR, RIDE_FL, RIDE_FR } from './poses.mjs';

const TOP_A = plant(OA, false), DOWN_B = plant(OB);
const SPR = { kL: [0.3, 0.6, -0.7], kR: [0.3, -0.6, -0.7] };

// A (written facing +x from here: the same body as yaw 180 on the back): the arm is ripped out and posted, then he is up on the hand
const S1 = X(A4, { yaw: 0, at: [0, 8, 19], pitch: -78, twist: 26, spine: 10, head: 18, whL: [-22, 42, 8], weL: [-0.6, 0.6, 0.5], whR: [-36, -34, 34], weR: [-0.3, -1, 0.3] });

// ---------------------------------------------------------------- scrap success: B dives across the lap, A kneels up behind him
const B5 = X(B0, { ...SPR, at: [-18, -54, 32], yaw: 78, pitch: 80, head: -20, hL: O('spine_02', [2, 0, 14], { name: 'Left forearm across the belly' }), wfL: [-60, -108, 12] });
const B6 = X(B0, { ...SPR, at: [-6, -50, 34], yaw: 62, pitch: 80, head: -16, hL: O('calf_l', [0, -4, -6], { name: 'Left hand reaching for the far knee' }), hR: O('calf_r', [6, 8, -10], { name: 'Right arm hooking the near knee' }), wfL: [-56, -90, 12] });
const S1s = X(S1, { wfR: [50, -18, 13], wkR: [0.3, -1, 0.3] });
const S2 = X(S1, { at: [-3, 10, 20], pitch: -50, twist: 14, spine: 22, head: 4, whL: [-30, 40, 9], hR: O('spine_03', [-6, 4, 12], { name: 'Right arm over the back' }),
  wfR: [64, -16, 12], wkR: [0.3, -1, 0.3], wfL: [36, 24, 14] });
const B7 = X(B0, { ...SPR, at: [2, -38, 36], yaw: 46, pitch: 82, head: -14, hL: O('calf_l', [0, -4, -6], { name: 'Left hand reaching for the far knee' }), hR: O('calf_r', [0, -4, -4], { name: 'Right arm hooking the near knee' }), wfL: [-57, -62, 12], wfR: step(HOLD_FR, [-19, -98, 12]) });
const S3 = X(S2, { at: [-6, 12, 21], pitch: -12, twist: 6, spine: 34, head: -6, hL: O('upperarm_l', [-3, 4, 6], { name: 'Left hand shoving the shoulder past' }), hR: O('spine_01', [0, -8, 13], { name: 'Right arm over the hips' }), wfR: [60, -14, 12] });
// B's hands lose the hips and reach for the mat; he is on the knees crawling through
const B8 = X(DOWN_B, { at: [8, -22, 40], yaw: 28, pitch: 86, head: -20, whL: [56, 22, 8], whR: [50, -24, 8], wfL: [-43, -31, 11], wfR: [-28, -60, 11] });
const WAIST = O('spine_01', [6, -12, -2], { name: 'Right arm round the waist' });
const S4 = X(S3, { at: [-22, 20, 29], yaw: -6, pitch: 48, twist: 0, spine: 26, head: -18, hL: O('upperarm_l', [-2, 4, 5], { name: 'Left hand shoving the shoulder past' }), hR: WAIST,
  wfL: [-2, 46, 14], wkL: [1, 0.3, 0.6], wfyL: 10, wfR: [18, 4, 12], wkR: [0.1, 1, 0.3], wfyR: 20, fpR: -20 });
const S4b = X(S4, { at: [-19, 22, 40], yaw: -10, pitch: 42, spine: 24, head: -26, wfR: [-32, 22, 14], wkR: [1, -0.3, 0.2], wfyR: -20, fpR: -10 });
const B9 = X(DOWN_B, { at: [14, -10, 43], yaw: 14, pitch: 86, head: -24, whL: [72, 18, 8], whR: [68, -26, 8], wfL: [-33, -5, 11], wfR: [-25, -37, 11] });
const S5 = X(TOP_A, { at: [-8, 19, 46], yaw: -10, pitch: 44, spine: 22, head: -30, hL: O('upperarm_l', [2, 6, -8], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -5], { name: 'Right arm round the waist' }) });
const B10 = X(DOWN_B, { at: [19, -3, 45], yaw: 5, pitch: 85, head: -28, whL: [79, 20, 8], whR: [78, -24, 8], wfL: [-18, 12, 11], wfR: [-17, -20, 11] });
const S6 = X(TOP_A, { at: [-7, 20, 51], yaw: -13, pitch: 56, hL: O('upperarm_l', [3, 2, -12], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -7], { name: 'Right arm round the waist' }) });
const S7 = X(TOP_A, { at: [-5, 20, 56], pitch: 59, head: -42, hL: O('upperarm_l', [4, 2, -13], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -9], { name: 'Right arm round the waist' }) });
const B11 = X(DOWN_B, { at: [24, 0, 47], pitch: 82, spine: 2, head: -36, whL: [86, 22, 8], whR: [86, -22, 8] });
const S8 = X(TOP_A, { at: [-7, 20, 53], pitch: 64, head: -36, hL: O('upperarm_l', [4, 2, -13.5], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -8.5], { name: 'Right arm round the waist' }) });
const B12 = X(DOWN_B, { at: [21, 0, 45], pitch: 85, spine: -4, head: -26 });

// ---------------------------------------------------------------- scrap fail: A turns away to the knees, B keeps the waist and covers
const LOCK = off => O('spine_01', off, { name: 'Right arm locked round the waist' });
const PUSH = O('head', [0, 2, 7], { name: 'Right hand pushing the head away' });
// B pulls back to keep his head on the near side and locks the waist from behind
const G5 = X(B0, { ...SPR, at: [-24, -62, 32], yaw: 86, pitch: 78, head: -24, hL: O('spine_02', [-2, -12, 6], { name: 'Left hand on the ribs' }), hR: LOCK([-12, -7, 4]) });
const G6 = X(B0, { ...SPR, at: [-14, -62, 35], yaw: 88, pitch: 74, head: -30, hL: O('spine_02', [-10, -10, 4], { name: 'Left hand on the ribs' }), hR: LOCK([-12, -7, 5]), wfR: step(HOLD_FR, [8, -116, 12], 6) });
const F2 = X(S1, { at: [-3, 10, 20], pitch: -50, twist: 14, roll: -10, spine: 22, head: 4, whL: [-30, 38, 9], hR: PUSH, wfR: [38, -18, 14], wfL: [36, 24, 14] });
// over the left hip, leaning on the posted hand
const F2c = X(F2, { at: [-5, 11, 21], yaw: 20, pitch: -20, twist: 0, roll: -40, spine: 20, head: -8, whL: [-30, 38, 9], whR: [-6, 10, 48], weR: [0.4, -0.8, -0.2] });
// on the left hand and the right foot, the left knee threading back under
const G7 = X(B0, { ...SPR, at: [-12, -60, 38], yaw: 92, pitch: 74, head: -30, hL: O('pelvis', [0, -10, 6], { name: 'Left hand on the near hip' }), hR: LOCK([11, -6, 5]), wfR: [8, -116, 12], wfL: step(HOLD_FL, [-34, -102, 12]) });
const F3 = X(F2, { at: [-8, 10, 26], yaw: 60, pitch: 55, twist: 0, roll: -10, spine: 16, head: -12, whL: [-14, 48, 8], whR: [10, 40, 30], weR: [0.5, -0.5, 0.5],
  wfL: [-8, 6, 11], wkL: [-0.6, -0.6, -0.5], wfyL: 150, fpL: -60, wfR: [30, -6, 14], wkR: [0.3, -0.6, 0.8], wfyR: 40, fpR: 0 });
const G8 = mix(B0, RIDE_B, 0.45, { ...SPR, at: [-6, -42, 43], yaw: 106, pitch: 70, head: -32, hL: O('spine_03', [-2, -8, 12], { name: 'Left hand on the back' }), hR: LOCK([11, 6, 8]), wfL: [-34, -102, 12], wfR: step([8, -116, 12], [36, -72, 12]) });
const F4 = X(BASE_A, { at: [-14, 6, 35], yaw: 118, pitch: 75, roll: 0, spine: 12, head: -20, whL: [-58, 14, 8], whR: [-30, 58, 8], wfL: [4, -16, 11], wkL: [-0.3, -0.7, -0.9], wfyL: 170, fpL: -70, wfR: [24, 6, 13], wkR: [-0.5, 0.6, 0.3], wfyR: 100, fpR: -30 });
const G9 = mix(B0, RIDE_B, 0.7, { ...SPR, at: [0, -30, 49], yaw: 134, pitch: 65, head: -36, hL: O('upperarm_l', [-2, -7, 0], { name: 'Left hand on the near arm' }), hR: LOCK([4, 13, 2]), wfR: [36, -72, 12], wfL: step([-34, -102, 12], [-20, -78, 12]) });
const F5 = X(BASE_A, { at: [-19, 2, 42], yaw: 162, pitch: 80, spine: 6, head: -24, whL: [-76, -14, 8], whR: [-74, 28, 8], wfL: [12, -18, 11], wfR: [16, 18, 11] });
const G10 = mix(B0, RIDE_B, 0.9, { kL: [0.3, 0.6, -0.7], kR: [1, 0, -0.8], at: [5, -23, 53], yaw: 156, pitch: 62, head: -38, hL: O('upperarm_l', [-3, -4, -9], { name: 'Left hand on the near arm' }), hR: LOCK([-8, 13, -6]), wfL: [-20, -78, 12], wfR: step([36, -72, 12], RIDE_FR, 10) });
const F6 = X(BASE_A, { at: [-24, 0, 46], pitch: 87, spine: -4, head: -34 });
const G11 = X(RIDE_B, { at: [7, -20, 55], pitch: 61, hL: O('upperarm_l', [-4, -3, -12], { name: 'Left hand on the near arm' }), hR: LOCK([-8, 13, -7]), wfL: step([-20, -78, 12], RIDE_FL, 10) });
const F7 = X(BASE_A, { at: [-21, -1, 45], pitch: 85, spine: 0, head: -26 });
const G12 = X(RIDE_B, { at: [5, -20, 53], pitch: 63, hL: O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the near arm' }), hR: LOCK([-8, 13, -9]) });

export default move({
  id: 'EscapeNearArmBarScrap', name: 'Escape near arm bar, scramble', from: 'ARMBAR_NEAR (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: Base.setup,
  success: [
    [23, null, B5, { ease: 'out' }],
    [25, S1s, null, { ease: 'out' }],
    [28, null, B6],
    [29, S2, null],
    [34, S3, B7],
    [40, S4, null],
    [41, null, B8],
    [44, S4b, null],
    [48, S5, B9],
    [55, S6, null],
    [56, null, B10],
    [63, S7, B11],
    [70, S8, B12],
    [78, OA, OB, { ease: 'out' }],
  ],
  defense: [
    [23, null, G5, { ease: 'out' }],
    [25, S1, null, { ease: 'out' }],
    [28, null, G6],
    [29, F2, null],
    [32, F2c, null],
    [34, null, G7],
    [35, F3, null],
    [41, F4, G8],
    [47, F5, null],
    [48, null, G9],
    [54, F6, null, { ease: 'out' }],
    [55, null, G10],
    [62, F7, G11],
    [69, BASE_A, G12],
    [76, BASE_A, RIDE_B, { ease: 'out' }],
  ],
  marks: {
    success: [[25, 'Break'], [44, 'Hips free'], [55, 'Control']],
    defense: [[25, 'Break'], [35, 'Hip heist'], [54, 'Control']],
  },
});
