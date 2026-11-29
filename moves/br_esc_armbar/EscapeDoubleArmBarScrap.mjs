// Scramble out of the double arm bar (same setup as EscapeDoubleArmBar). The high bridge throws B back off the chest
// onto his knees and both arms come out from under the back; A drops the hips and sits straight up on both hands.
// Scrap success: B shoots back in across the lap for the near leg; A meets him with both arms over the back, locks
// the waist from above, scoots the hips back to clear his legs and kneels up behind. B is left on hands and knees
// (TOP, A on top).
// Scrap fail: A turns away to his knees and starts to stand, hips high on hands and feet; B dives on the hips from
// behind, locks the waist and drags him back down. A is on the base underneath (TOP, A bottom).
import { move } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import Base, { A5, B0 } from './EscapeDoubleArmBar.mjs';
import { X, plant, mix, step, BASE_A, RIDE_B, O, HOLD_FL, HOLD_FR, RIDE_FL, RIDE_FR } from './poses.mjs';

const TOP_A = plant(OA, false), DOWN_B = plant(OB);
const SPR = { kL: [0.3, 0.6, -0.7], kR: [0.3, -0.6, -0.7] };

// ---------------------------------------------------------------- shared start of both outcomes
// B is bucked back off the chest onto his knees, hands thrown up
const V1 = X(B0, { ...SPR, at: [-34, -80, 44], pitch: 44, spine: 18, head: -16, whL: [-52, -48, 52], whR: [-16, -48, 48] });
// A (written facing +x from here: the same body as yaw 180 on the back): the bridge comes down, both hands slap the mat; then up on the hands
const S1 = X(A5, { yaw: 0, at: [-2, 6, 24], pitch: -88, twist: 14, stw: 0, spine: 0, head: 10, whL: [-24, 36, 10], weL: [-0.6, 0.6, 0.5], whR: [-28, -30, 12], weR: [-0.6, -0.6, 0.5],
  wfR: [36, -18, 14], wkR: [0.2, -0.3, 1], wfL: [36, 24, 14] });
const S2 = X(S1, { at: [-3, 8, 20], pitch: -56, twist: 4, spine: 22, head: 4, whL: [-32, 33, 10], whR: [-34, -14, 11] });

// ---------------------------------------------------------------- scrap success: B shoots back in, A locks over the back and kneels up behind
const V2 = X(B0, { ...SPR, at: [-22, -62, 36], yaw: 76, pitch: 72, head: -20, whL: [0, -12, 40], hR: O('calf_r', [6, 8, -10], { name: 'Right arm hooking the near knee' }), wfL: [-60, -104, 12] });
const V3 = X(B0, { ...SPR, at: [-2, -50, 35], yaw: 58, pitch: 84, head: -14, hL: O('calf_r', [-4, 8, 4], { name: 'Left hand behind the near knee' }), hR: O('calf_r', [0, -4, -4], { name: 'Right arm hooking the near knee' }), wfL: [-57, -76, 12], wfR: step(HOLD_FR, [-19, -104, 12]) });
const S3 = X(S2, { at: [-6, 12, 21], pitch: -8, twist: 4, spine: 36, head: -6, hL: O('upperarm_l', [-3, 5, 6], { name: 'Left arm over the near shoulder' }), hR: O('spine_01', [2, -2, 13], { name: 'Right arm over the hips' }), wfR: [60, -14, 12], wkR: [0.3, -1, 0.3] });
// B's hands lose the leg and reach for the mat; he is on the knees crawling through
const V4 = X(DOWN_B, { at: [8, -22, 40], yaw: 28, pitch: 86, head: -20, whL: [56, 22, 8], whR: [50, -24, 8], wfL: [-43, -31, 11], wfR: [-28, -60, 11] });
const S4 = X(S3, { at: [-22, 20, 29], yaw: -6, pitch: 48, twist: 0, spine: 26, head: -18, hL: O('spine_02', [-2, 12, 4], { name: 'Left hand on the near ribs' }), hR: O('spine_01', [6, -12, -2], { name: 'Right arm round the waist' }),
  wfL: [-2, 46, 14], wkL: [1, 0.3, 0.6], wfyL: 10, wfR: [18, 4, 12], wkR: [0.1, 1, 0.3], wfyR: 20, fpR: -20 });
const S4b = X(S4, { at: [-19, 22, 40], yaw: -10, pitch: 42, spine: 24, head: -26, hL: O('spine_02', [0, 12, 2], { name: 'Left hand on the near ribs' }), wfR: [-32, 22, 14], wkR: [1, -0.3, 0.2], wfyR: -20, fpR: -10 });
const V5 = X(DOWN_B, { at: [14, -10, 43], yaw: 14, pitch: 86, head: -24, whL: [72, 18, 8], whR: [68, -26, 8], wfL: [-33, -5, 11], wfR: [-25, -37, 11] });
const S5 = X(TOP_A, { at: [-8, 19, 46], yaw: -10, pitch: 44, spine: 22, head: -30, hL: O('upperarm_l', [2, 6, -8], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -5], { name: 'Right arm round the waist' }) });
const V6 = X(DOWN_B, { at: [19, -3, 45], yaw: 5, pitch: 85, head: -28, whL: [79, 20, 8], whR: [78, -24, 8], wfL: [-18, 12, 11], wfR: [-17, -20, 11] });
const S6 = X(TOP_A, { at: [-7, 20, 51], yaw: -13, pitch: 56, hL: O('upperarm_l', [3, 2, -12], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -7], { name: 'Right arm round the waist' }) });
const S7 = X(TOP_A, { at: [-4, 20, 55], pitch: 60, head: -42, hL: O('upperarm_l', [3, 3, -12], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -9], { name: 'Right arm round the waist' }) });
const V7 = X(DOWN_B, { at: [23, 0, 46], pitch: 84, spine: 4, head: -20 });
const S8 = X(TOP_A, { at: [-7, 21, 53], pitch: 64, head: -34, hL: O('upperarm_l', [4, 2, -13.5], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -8.5], { name: 'Right arm round the waist' }) });
const V8 = X(DOWN_B, { at: [21, 0, 46], pitch: 85, spine: -4, head: -32 });

// ---------------------------------------------------------------- scrap fail: A turns away and starts to stand, B dives on the hips and drags him down
const LOCK = off => O('spine_01', off, { name: 'Right arm locked round the waist' });
// B gathers on the knees and the toes
const W2 = X(B0, { ...SPR, at: [-30, -76, 46], yaw: 92, pitch: 52, spine: 22, head: -26, whL: [-48, -44, 44], whR: [-12, -42, 40], wfR: step(HOLD_FR, [0, -118, 12], 6) });
// A: on the left hand and the right foot, the left knee threading back under
const F3 = X(S2, { at: [-8, 10, 26], yaw: 60, pitch: 55, twist: 0, roll: -10, spine: 16, head: -12, whL: [-14, 48, 8], whR: [10, 40, 30], weR: [0.5, -0.5, 0.5],
  wfL: [-8, 6, 11], wkL: [-0.6, -0.6, -0.5], wfyL: 150, fpL: -60, wfR: [30, -6, 14], wkR: [0.3, -0.6, 0.8], wfyR: 40, fpR: 0 });
const F2b = X(S2, { at: [-5, 11, 21], yaw: 20, pitch: -20, twist: 0, roll: -40, spine: 20, head: -8, whL: [-32, 35, 9], whR: [-6, 10, 48], weR: [0.4, -0.8, -0.2] });
// B dives: chest on the back, arms round the waist
const W3 = mix(B0, RIDE_B, 0.3, { ...SPR, at: [-12, -52, 44], yaw: 98, pitch: 68, head: -32, hL: O('pelvis', [0, -10, 6], { name: 'Left hand on the near hip' }), hR: LOCK([11, -6, 5]), wfR: [0, -118, 12], wfL: step(HOLD_FL, [-30, -96, 12]) });
const F4 = X(BASE_A, { at: [-14, 6, 38], yaw: 118, pitch: 78, roll: 0, spine: 12, head: -20, whL: [-58, 14, 8], whR: [-30, 58, 8], wfL: [4, -16, 11], wkL: [-0.3, -0.7, -0.9], wfyL: 170, fpL: -70, wfR: [24, 6, 13], wkR: [-0.5, 0.6, 0.3], wfyR: 100, fpR: -30 });
// hips high on hands and feet: he is nearly up when B's weight lands on the hips
const F5 = X(BASE_A, { at: [-18, 2, 58], yaw: 164, pitch: 104, spine: 14, head: -10, whL: [-70, -16, 8], whR: [-68, 26, 8], wfL: [14, -18, 14], wkL: [-1, -0.2, -0.2], fpL: -40, wfR: [18, 18, 14], wkR: [-1, 0.2, -0.2], fpR: -40 });
const W4 = mix(B0, RIDE_B, 0.6, { ...SPR, at: [-6, -44, 56], yaw: 122, pitch: 60, head: -34, hL: O('spine_02', [-2, -4, 14], { name: 'Left hand on the back' }), hR: LOCK([11, 6, 8]), wfL: [-30, -96, 12], wfR: step([0, -118, 12], [34, -70, 12]) });
const F6 = X(BASE_A, { at: [-20, 1, 52], pitch: 96, spine: 8, head: -18, whL: [-78, -20, 8], whR: [-78, 22, 8], wkL: [-1, -0.2, -0.5], wkR: [-1, 0.2, -0.5], fpL: -60, fpR: -60 });
const W5 = mix(B0, RIDE_B, 0.78, { ...SPR, at: [0, -32, 58], yaw: 140, pitch: 60, head: -36, hL: O('upperarm_l', [-2, -8, 2], { name: 'Left hand on the near arm' }), hR: LOCK([2, 13, 2]), wfR: [34, -70, 12], wfL: step([-30, -96, 12], [-20, -78, 12]) });
const F7 = X(BASE_A, { at: [-23, 0, 45], pitch: 88, spine: -2, head: -30 });
const W6 = mix(B0, RIDE_B, 0.9, { kL: [0.3, 0.6, -0.7], kR: [1, 0, -0.8], at: [5, -24, 54], yaw: 156, pitch: 62, head: -38, hL: O('upperarm_l', [-3, -4, -9], { name: 'Left hand on the near arm' }), hR: LOCK([-8, 13, -6]), wfL: [-20, -78, 12], wfR: step([34, -70, 12], RIDE_FR, 10) });
const F8 = X(BASE_A, { at: [-21, -1, 46], pitch: 85, spine: 0, head: -26 });
const W7 = X(RIDE_B, { at: [6, -20, 54], pitch: 62, hL: O('upperarm_l', [-4, -3, -12], { name: 'Left hand on the near arm' }), hR: LOCK([-8, 13, -7]), wfL: step([-20, -78, 12], RIDE_FL, 10) });
const W8 = X(RIDE_B, { at: [5, -20, 53], pitch: 63, hL: O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the near arm' }), hR: LOCK([-8, 13, -9]) });

export default move({
  id: 'EscapeDoubleArmBarScrap', name: 'Escape double arm bar, scramble', from: 'ARMBAR_DOUBLE (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  setup: Base.setup,
  success: [
    [27, S1, V1, { ease: 'out' }],
    [31, S2, null],
    [32, null, V2, { ease: 'in' }],
    [36, S3, null],
    [37, null, V3],
    [42, S4, null],
    [43, null, V4],
    [46, S4b, null],
    [50, S5, V5],
    [57, S6, null],
    [58, null, V6],
    [65, S7, V7],
    [72, S8, V8],
    [80, OA, OB, { ease: 'out' }],
  ],
  defense: [
    [27, S1, V1, { ease: 'out' }],
    [31, S2, null],
    [32, null, W2],
    [34, F2b, null],
    [37, F3, null],
    [38, null, W3, { ease: 'in' }],
    [43, F4, null],
    [44, null, W4],
    [49, F5, null, { ease: 'out' }],
    [50, null, W5],
    [56, F6, null],
    [57, null, W6],
    [63, F7, null, { ease: 'out' }],
    [64, null, W7],
    [71, F8, W8],
    [78, BASE_A, RIDE_B, { ease: 'out' }],
  ],
  marks: {
    success: [[27, 'Break'], [37, 'Shot'], [46, 'Hips free'], [57, 'Control']],
    defense: [[27, 'Break'], [38, 'Dive'], [49, 'Hips up'], [63, 'Control']],
  },
});
