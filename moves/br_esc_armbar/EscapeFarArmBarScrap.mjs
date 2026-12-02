// Scramble out of the far arm bar (same setup as EscapeFarArmBar). A shoves B's head down the body with the left hand,
// the barred right arm is ripped out as B's weight slides toward the hips, and A sits up.
// Scrap success: the freed right arm goes over the back of B's neck (front headlock from the seat), the left hand posts
// behind; B is snapped down flat across A's lap, A scoots the hips back to clear his legs, lets the head go for the
// waist and kneels up behind (TOP, A on top).
// Scrap fail: A turns in over the posted right hand to come up to his knees, but B pops his head out, sprawls on the
// shoulders and spins behind; A is on the base underneath (TOP, A bottom).
import { move } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import Base, { A4, B0 } from './EscapeFarArmBar.mjs';
import { X, plant, mix, step, BASE_A, RIDE_B, O, HOLD_FL, HOLD_FR, RIDE_FL, RIDE_FR } from './poses.mjs';

const TOP_A = plant(OA, false), DOWN_B = plant(OB);
const SPR = { kL: [0.3, 0.6, -0.7], kR: [0.3, -0.6, -0.7] };
const SHOVE = O('head', [-3, 6, 2], { name: 'Left hand shoving the head down the body' });
const HEADLOCK = off => O('neck_01', off, { name: 'Right arm over the back of the neck' });

// A (written facing +x from here: the same body as yaw 180 on the back): shove, the arm comes out
const S1 = X(A4, { yaw: 0, at: [1, 7, 19], pitch: -80, twist: -20, spine: 8, head: 16, hL: SHOVE, whR: [-14, -28, 12], weR: [-0.3, -1, 0.2] });

// ---------------------------------------------------------------- scrap success: front headlock from the seat, legs out, kneel up behind
const T1 = X(B0, { ...SPR, at: [-27, -60, 36], yaw: 83, pitch: 72, head: -34, hyaw: 0, hL: O('spine_02', [2, 0, 14], { name: 'Left forearm across the belly' }), hR: O('thigh_r', [6, -8, 8], { name: 'Right hand on the near hip' }) });
const T2 = X(B0, { ...SPR, at: [-14, -60, 34], yaw: 72, pitch: 82, head: -10, hyaw: 0, hL: O('spine_02', [-13, -4, 2], { name: 'Left arm round the back' }), hR: O('thigh_r', [8, -8, 6], { name: 'Right hand on the near hip' }), wfL: [-58, -100, 12] });
const S2 = X(S1, { at: [-3, 9, 20], pitch: -52, twist: 8, spine: 22, head: 4, whL: [-31, 37, 9], weL: [-0.6, 0.6, 0.5], hR: HEADLOCK([0, 0, 10]),
  wfR: [64, -16, 12], wkR: [0.3, -1, 0.3], wfL: [36, 24, 14] });
const T3 = X(B0, { ...SPR, at: [-8, -52, 36], yaw: 60, pitch: 86, head: -4, whL: [-14, -22, 20], whR: [26, -34, 8], wfL: [-58, -78, 12], wfR: step(HOLD_FR, [-19, -108, 12]) });
const S3 = X(S2, { at: [-6, 12, 21], pitch: -8, twist: -4, spine: 36, head: -6, hL: O('upperarm_l', [-3, 5, 6], { name: 'Left hand on the near arm' }), hR: HEADLOCK([2, 0, 9]), wfR: [60, -14, 12] });
// B is snapped down: chest on the mat across where the lap was, hands flat in front
const T4 = X(DOWN_B, { at: [4, -30, 37], yaw: 36, pitch: 93, spine: 4, head: -6, whL: [48, 20, 8], whR: [44, -26, 8], weL: [-0.4, 1, 0.2], weR: [-0.4, -1, 0.2], wfL: [-45, -44, 11], wfR: [-26, -70, 11] });
const WAIST = O('spine_01', [6, -12, -2], { name: 'Right arm round the waist' });
const S4 = X(S3, { at: [-22, 20, 29], yaw: -6, pitch: 48, twist: 0, spine: 26, head: -18, hL: O('upperarm_l', [-3, 5, 5], { name: 'Left hand on the near arm' }), hR: HEADLOCK([3, -2, 8]),
  wfL: [-2, 46, 14], wkL: [1, 0.3, 0.6], wfyL: 10, wfR: [18, 4, 12], wkR: [0.1, 1, 0.3], wfyR: 20, fpR: -20 });
const S4b = X(S4, { at: [-19, 22, 40], yaw: -10, pitch: 42, spine: 24, head: -26, hL: O('upperarm_l', [-2, 5, 4], { name: 'Left hand on the near arm' }), hR: WAIST, wfR: [-32, 22, 14], wkR: [1, -0.3, 0.2], wfyR: -20, fpR: -10 });
const T5 = X(DOWN_B, { at: [14, -10, 42], yaw: 14, pitch: 88, head: -20, whL: [72, 18, 8], whR: [68, -26, 8], wfL: [-33, -5, 11], wfR: [-25, -37, 11] });
const S5 = X(TOP_A, { at: [-8, 19, 46], yaw: -10, pitch: 44, spine: 22, head: -30, hL: O('upperarm_l', [2, 6, -8], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -5], { name: 'Right arm round the waist' }) });
const T6 = X(DOWN_B, { at: [19, -3, 45], yaw: 5, pitch: 85, head: -28, whL: [79, 20, 8], whR: [78, -24, 8], wfL: [-18, 12, 11], wfR: [-17, -20, 11] });
const S6 = X(TOP_A, { at: [-7, 20, 51], yaw: -13, pitch: 56, hL: O('upperarm_l', [3, 2, -12], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -7], { name: 'Right arm round the waist' }) });
const S7 = X(TOP_A, { at: [-8, 21, 53], pitch: 65, head: -32, hL: O('upperarm_l', [4, 2, -13], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -9], { name: 'Right arm round the waist' }) });
const T7 = X(DOWN_B, { at: [20, 1, 44], pitch: 86, spine: -4, head: -24 });
const S8 = X(TOP_A, { at: [-5, 20, 55], pitch: 60, head: -40, hL: O('upperarm_l', [4, 2, -13.5], { name: 'Left hand on the near arm' }), hR: O('spine_01', [8, -13, -8.5], { name: 'Right arm round the waist' }) });
const T8 = X(DOWN_B, { at: [23, 0, 47], pitch: 82, spine: 2, head: -34, whL: [85, 22, 8], whR: [85, -22, 8] });

// ---------------------------------------------------------------- scrap fail: A turns in to his knees, B sprawls on the shoulders and spins behind
const U1 = X(B0, { ...SPR, at: [-27, -60, 36], yaw: 83, pitch: 72, head: -34, hyaw: 0, hL: O('upperarm_l', [0, 0, 10], { name: 'Left arm over the far shoulder' }), hR: O('thigh_r', [4, -8, 8], { name: 'Right hand on the near hip' }) });
const F2 = X(S1, { at: [-3, 9, 20], pitch: -66, twist: -14, roll: 8, spine: 20, head: 8, whR: [-30, -22, 9], weR: [-0.6, -0.6, 0.5], hL: O('head', [-2, 6, 4], { name: 'Left hand shoving the head down the body' }),
  wfL: [34, 22, 14] });
// B pops the head out and sprawls: hips back and up, chest coming over the top
const U2 = X(B0, { ...SPR, at: [-24, -76, 46], yaw: 84, pitch: 62, head: -34, hL: O('neck_01', [0, -4, 10], { name: 'Left hand on the back of the neck' }), hR: O('upperarm_r', [0, -4, 8], { name: 'Right hand on the near shoulder' }) });
// over the posted right hand, the right knee threading back under; the head is under B's chest
const F3 = X(F2, { at: [-6, 8, 25], yaw: -60, pitch: 60, twist: 0, roll: 10, spine: 18, head: -4, whR: [-30, -22, 9], whL: [10, -30, 30], weL: [0.5, 0.5, 0.5],
  wfR: [-12, 10, 11], wkR: [-0.8, 0.4, -0.5], wfyR: -150, fpR: -60, wfL: [32, 20, 14], wkL: [0.3, 0.5, 0.8], wfyL: -30, fpL: 0 });
const U3 = X(B0, { ...SPR, at: [-16, -70, 52], yaw: 86, pitch: 64, head: -30, hL: O('spine_03', [-4, 4, 14], { name: 'Left arm over the shoulder' }), hR: O('upperarm_r', [-2, -2, 9], { name: 'Right hand on the near shoulder' }), wfL: step(HOLD_FL, [-40, -112, 12]) });
const F4 = X(BASE_A, { at: [-12, 6, 34], yaw: 245, pitch: 74, spine: 12, head: -10, whR: [-46, -28, 8], whL: [-14, -46, 8], wfR: [6, 18, 11], wkR: [-0.3, 0.7, -0.9], wfyR: 190, fpR: -70, wfL: [24, -4, 13], wkL: [-0.5, -0.6, 0.3], wfyL: 260, fpL: -30 });
// B runs the feet round toward the hips, chest on the back
const U4 = mix(B0, RIDE_B, 0.4, { ...SPR, at: [-6, -56, 50], yaw: 106, pitch: 66, head: -32, hL: O('spine_03', [-4, -6, 13], { name: 'Left hand on the back' }), hR: O('spine_01', [-2, 12, 8], { name: 'Right arm around the waist' }), wfL: [-40, -112, 12], wfR: step(HOLD_FR, [30, -88, 12]) });
const F5 = X(BASE_A, { at: [-19, 2, 42], yaw: 198, pitch: 80, spine: 6, head: -22, whL: [-74, -26, 8], whR: [-76, 16, 8], wfL: [12, -18, 11], wfR: [14, 18, 11] });
const U5 = mix(B0, RIDE_B, 0.66, { ...SPR, at: [1, -40, 51], yaw: 132, pitch: 64, head: -36, hL: O('upperarm_l', [-2, -8, 2], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-6, 14, 0], { name: 'Right arm around the waist' }), wfR: [30, -88, 12], wfL: step([-40, -112, 12], [-18, -84, 12]) });
const F6 = X(BASE_A, { at: [-24, 0, 46], pitch: 87, spine: -4, head: -34 });
const U6 = mix(B0, RIDE_B, 0.86, { kL: [0.3, 0.6, -0.7], kR: [1, 0, -0.8], at: [4, -27, 53], yaw: 152, pitch: 62, head: -38, hL: O('upperarm_l', [-3, -5, -8], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-7, 13, -4], { name: 'Right arm around the waist' }), wfL: [-18, -84, 12], wfR: step([30, -88, 12], RIDE_FR, 12) });
const F7 = X(BASE_A, { at: [-21, -1, 45], pitch: 85, spine: 0, head: -26 });
const U7 = X(RIDE_B, { at: [7, -21, 55], yaw: 164, pitch: 60, hL: O('upperarm_l', [-4, -3, -12], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-8, 13, -7], { name: 'Right arm around the waist' }), wfL: step([-18, -84, 12], RIDE_FL, 12) });
const U8 = X(RIDE_B, { at: [5, -20, 53], pitch: 63, hL: O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-8, 13, -9], { name: 'Right arm around the waist' }) });

export default move({
  id: 'EscapeFarArmBarScrap', name: 'Escape far arm bar, scramble', from: 'ARMBAR_FAR (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  share: false,     // Success and Fail already agree before the boundary (B's hands are held by grips there); keep them as written
  setup: Base.setup,
  success: [
    [25, S1, null, { ease: 'out' }],
    [26, null, T1],
    [30, S2, T2],
    [35, S3, T3],
    [41, S4, null],
    [42, null, T4, { ease: 'in' }],
    [45, S4b, null],
    [49, S5, T5],
    [56, S6, null],
    [57, null, T6],
    [64, S7, T7],
    [71, S8, T8],
    [80, OA, OB, { ease: 'out' }],
  ],
  defense: [
    [25, S1, null, { ease: 'out' }],
    [26, null, U1],
    [30, F2, null],
    [31, null, U2, { ease: 'out' }],
    [36, F3, null],
    [37, null, U3],
    [43, F4, U4],
    [49, F5, null],
    [50, null, U5],
    [56, F6, null, { ease: 'out' }],
    [57, null, U6],
    [64, F7, U7],
    [71, BASE_A, U8],
    [78, BASE_A, RIDE_B, { ease: 'out' }],
  ],
  marks: {
    success: [[25, 'Break'], [42, 'Snap down'], [56, 'Control']],
    defense: [[25, 'Break'], [31, 'Sprawl'], [56, 'Control']],
  },
});
