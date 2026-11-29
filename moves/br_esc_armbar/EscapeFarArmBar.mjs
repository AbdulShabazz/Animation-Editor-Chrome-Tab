// Escape of the far arm bar. A is held on the back (head toward -x) with the right arm, the one on B's side, folded
// behind the back under B's chest. A pushes B's face away with the free left hand, bridges into him and slides the
// hips out, straightens the barred arm down along the side, pulls the elbow to the ribs and turns in toward the bar,
// under B's chest, to the stomach; he draws the knees up and builds the base while B is carried up on the shoulder,
// drops on the back and swings round to the hips.
// Defense: B slips his head off the hand, drags the elbow back under with the right hand, walks the feet toward the
// head and rides the second bridge; A is flat on the back again in the hold.
import { move } from '../../tools/dsl.mjs';
import { ARMBAR_FAR, held, X, plant, mix, step, BASE_A, RIDE_B, O, HOLD_FL, HOLD_FR, WALK_L, WALK_R, RIDE_FL, RIDE_FR } from './poses.mjs';

const [a0, b0] = held(ARMBAR_FAR);
export const A0 = plant(a0), B0 = plant(b0, false);
const PUSH = O('head', [0, 7, -5], { name: 'Left hand pushing the face away', blendOut: 1 });
const CATCH = O('lowerarm_r', [0, -3, 3], { name: 'Right hand catching the elbow' });
const SPR = { kL: [0.3, 0.6, -0.7], kR: [0.3, -0.6, -0.7] };

// ---------------------------------------------------------------- setup: hand on the face, bridge into B, the arm slides down
const A1 = X(A0, { spine: -4, head: 12, wfL: [38, 22, 14], wfR: [38, -22, 14], hL: PUSH, weL: [-0.4, 0.8, -0.4] });
const A2 = X(A1, { at: [-2, -2, 31], pitch: 99, twist: 168, spine: -14, head: -14, whR: [-20, -12, 13] });
const A3 = X(A1, { at: [2, 6, 18], pitch: 86, twist: 170, spine: -8, head: 4, whR: [-10, -20, 8], weR: [0.2, -1, -0.2] });
export const A4 = X(A3, { at: [2, 7, 19], twist: 152, spine: -6, head: 0, whR: [-2, -20, 10], weR: [0, -1, 0.3], wfL: [36, 26, 14] });
const B1 = X(B0, { at: [-36, -62, 32], pitch: 78, head: -24, hyaw: 24 });
const B2 = X(B0, { at: [-36, -65, 35.5], pitch: 76, head: -38, hyaw: 16 });
const B3 = X(B0, { at: [-36, -61, 31], pitch: 79, head: -34, hyaw: 16, hR: CATCH });
export const B4 = X(B0, { at: [-35, -60, 32], pitch: 79, head: -40, hyaw: 20, hR: CATCH });

// ---------------------------------------------------------------- follow-through: elbow to the ribs, turn in under B, base
// the elbow is tucked and the left knee drives across toward B
const A5 = X(A4, { at: [1, 5, 21], pitch: 84, twist: 122, spine: -2, head: -4, whR: [-40, -24, 12], weR: [1, -0.3, 0], hL: O('upperarm_l', [4, 6, -6], { name: 'Left hand pushing the shoulder up' }),
  wfL: [34, -2, 24], wkL: [0, -1, 0.5], wfyL: -50, fpL: -20, wfR: [42, -22, 12], wkR: [0.1, -1, 0.2], wfyR: -50, fpR: -20 });
// on the right side, belly toward B: right forearm under the chest, left hand swims through to the mat
const A6 = X(A5, { at: [-1, 2, 22], pitch: 83, twist: 88, spine: 4, head: -10, whR: [-58, -16, 8], weR: [0.7, -0.6, -0.2], whL: [-50, -26, 14], weL: [0.5, -0.2, 0.8],
  wfL: [26, -28, 13], wkL: [-0.5, -1, -0.2], wfyL: -100, fpL: -40, wfR: [40, -12, 12], wkR: [-0.2, -1, -0.2], wfyR: -90, fpR: -40 });
// belly nearly down on the elbows under B's chest: the bottom leg straightens back, the top knee stays drawn up
const A7 = X(A6, { at: [-3, 1, 20], pitch: 86, twist: 40, spine: 0, head: -16, whR: [-62, 5, 8], weR: [0.8, 0.3, 0.3], whL: [-62, -29, 8], weL: [0.8, -0.5, 0.2],
  wfR: [64, 2, 12], wkR: [0, 1, -0.2], wfyR: -150, fpR: -70, wfL: [20, -36, 12], wkL: [-0.4, -1, -0.2], wfyL: -140, fpL: -60 });
// flat on the stomach, hands under the shoulders
const A8 = X(A7, { at: [-6, 0, 17], pitch: 88, twist: 4, spine: -8, head: -22, whR: [-64, 22, 8], weR: [0.7, 0.7, 0.3], whL: [-64, -22, 8], weL: [0.7, -0.7, 0.3],
  wfR: [66, 14, 12], wkR: [0, 1, -0.4], wfyR: -190, fpR: -80, wfL: [19, -30, 12], wkL: [-0.3, -1, -0.25], wfyL: -160, fpL: -70 });
// the right knee is drawn up as well, the hips come off the mat; then the knees close under the hips
const A9 = X(BASE_A, { at: [-10, -1, 26], pitch: 90, spine: 6, head: -22, whL: [-70, -26, 8], whR: [-70, 26, 8], wfL: [11, -25, 11], wkL: [-0.4, -1, -0.5], wfR: [11, 24, 11], wkR: [-0.3, 1, -0.4] });
const A10 = X(BASE_A, { at: [-17, 0, 38], pitch: 88, spine: 2, head: -26, whL: [-80, -22, 8], whR: [-80, 22, 8], wfL: [12, -19, 11], wkL: [-0.6, -0.8, -0.6], wfR: [12, 19, 11], wkR: [-0.6, 0.8, -0.6] });
const A11 = X(BASE_A, { at: [-23, 0, 46], pitch: 87, spine: -4, head: -34 });
const A12 = X(BASE_A, { at: [-21, 1, 45], pitch: 85, spine: 0, head: -26 });
const A13 = X(BASE_A, { at: [-22, 0, 46], pitch: 86, spine: -3, head: -32 });

// B is lifted by the shoulder coming up under his chest, drops on the back, then walks the feet round to the hips
const C1 = X(B0, { ...SPR, at: [-35, -63, 37], pitch: 73, head: -40, hyaw: 10, hL: O('spine_03', [-6, 8, 12], { name: 'Left hand over the far shoulder' }), hR: O('pelvis', [4, -2, 15], { name: 'Right hand over the top hip' }) });
const C2 = X(B0, { ...SPR, at: [-34, -66, 41], yaw: 92, pitch: 70, head: -38, hL: O('spine_03', [-4, 6, 14], { name: 'Left hand over the far shoulder' }), hR: O('pelvis', [2, -6, 15], { name: 'Right hand over the top hip' }) });
const C3 = mix(B0, RIDE_B, 0.15, { ...SPR, at: [-29, -62, 42], yaw: 100, pitch: 68, head: -36, hL: O('spine_03', [-2, -4, 13], { name: 'Left hand on the back' }), hR: O('pelvis', [0, 4, 14], { name: 'Right arm over the hips' }), wfR: step(HOLD_FR, WALK_R[0]) });
const C4 = mix(B0, RIDE_B, 0.3, { ...SPR, at: [-22, -56, 43], yaw: 110, pitch: 68, head: -36, hL: O('spine_03', [-4, -5, 13], { name: 'Left hand on the back' }), hR: O('spine_01', [-2, 12, 8], { name: 'Right arm around the waist' }), wfR: WALK_R[0], wfL: step(HOLD_FL, WALK_L[0]) });
const C5 = mix(B0, RIDE_B, 0.5, { ...SPR, at: [-13, -47, 45], yaw: 124, pitch: 67, head: -36, hL: O('spine_03', [-6, -6, 12], { name: 'Left hand on the back' }), hR: O('spine_01', [-4, 13, 4], { name: 'Right arm around the waist' }), wfL: WALK_L[0], wfR: step(WALK_R[0], WALK_R[1]) });
const C6 = mix(B0, RIDE_B, 0.68, { ...SPR, at: [-5, -37, 48], yaw: 140, pitch: 65, head: -36, hL: O('upperarm_l', [-2, -8, 2], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-6, 14, 0], { name: 'Right arm around the waist' }), wfR: WALK_R[1], wfL: step(WALK_L[0], WALK_L[1]) });
const C7 = mix(B0, RIDE_B, 0.84, { kL: [0.3, 0.6, -0.7], kR: [1, 0, -0.8], at: [1, -27, 52], yaw: 154, pitch: 63, head: -38, hL: O('upperarm_l', [-3, -6, -6], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-7, 13, -4], { name: 'Right arm around the waist' }), wfL: WALK_L[1], wfR: step(WALK_R[1], RIDE_FR, 10) });
const C8 = X(RIDE_B, { at: [4, -22, 56], yaw: 162, pitch: 60, hL: O('upperarm_l', [-4, -4, -11], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-8, 13, -6], { name: 'Right arm around the waist' }), wfL: step(WALK_L[1], RIDE_FL, 10) });
const C9 = X(RIDE_B, { at: [7, -20, 53], pitch: 63, hL: O('upperarm_l', [-4, -3, -13], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-8, 13, -9], { name: 'Right arm around the waist' }) });

// ---------------------------------------------------------------- defense: the bar is sunk again
const WD_R = [-24, -116, 12], WD_L = [-78, -108, 12];
const CROTCH = z => O('thigh_r', [12, 10, z], { name: 'Right hand back in the crotch' });
const LEG = { wkR: [0.2, -0.7, 0.8] };
const D1b = X(B0, { at: [-34, -59, 32], yaw: 88, pitch: 79, head: -28, hyaw: 36, hR: CATCH, wfL: step(HOLD_FL, WD_L) });
const D0a = X(A4, { at: [2, 7, 19], twist: 154, whL: [-30, 18, 46], weL: [-0.4, 1, -0.2] });
const D1a = X(A4, { ...LEG, at: [2, 6, 18], twist: 160, head: -10, whR: [-10, -18, 8], weR: [0.2, -1, -0.2], whL: [-40, 44, 30], weL: [-0.4, 1, -0.2] });
const D2b = X(B0, { at: [-39, -58, 32], yaw: 80, pitch: 79, head: -28, hyaw: 30, hR: CATCH, wfL: WD_L, wfR: step(HOLD_FR, WD_R) });
const D2a = X(A4, { ...LEG, at: [1, 3, 17], twist: 174, spine: -4, head: 2, whR: [-18, -10, 7], weR: [0.3, -1, -0.2], whL: [-56, 40, 20], weL: [-0.4, 1, -0.2], wfL: [42, 24, 14], wfR: [42, -26, 14] });
const D3a = X(A4, { ...LEG, at: [-2, 1, 30], pitch: 98, twist: 176, spine: -14, head: -14, whR: [-20, -10, 12], weR: [0.3, -1, -0.2], whL: [-52, 44, 12], weL: [-0.4, 1, -0.2], wfL: [42, 24, 14], wfR: [42, -26, 14] });
const D3b = X(B0, { at: [-42, -59, 38], yaw: 78, pitch: 73, head: -30, hyaw: 10, hR: CROTCH(4), wfL: WD_L, wfR: WD_R });
const D4a = X(A0, { ...LEG, at: [0, 1, 17], twist: 178, spine: -6, head: 10, wfL: [40, 22, 14], wfR: [42, -26, 14], whL: [-54, 40, 22] });
const D4b = X(B0, { at: [-40, -60, 30.5], yaw: 83, pitch: 79.5, head: -26, hR: CROTCH(5), wfR: step(WD_R, HOLD_FR, 6), wfL: WD_L });
const D5a = X(A0, { ...LEG, at: [0, 0, 19], pitch: 88, spine: -10, head: -6, wfL: [42, 20, 14], wfR: [43, -24, 14], whL: [-56, 44, 28] });
const D5b = X(B0, { at: [-37, -62, 31], yaw: 88, pitch: 79, head: -24, hR: CROTCH(5.5), wfL: step(WD_L, HOLD_FL, 6) });

export default move({
  id: 'EscapeFarArmBar', name: 'Escape far arm bar', from: 'ARMBAR_FAR (A held)', to: 'TOP (A bottom)', failTo: 'ARMBAR_FAR (A held)', actor: 'A',
  setup: [
    [0, a0, b0],
    // heels walk in, the free hand comes across to B's face; B turns the head and settles
    [4, A1, null, { ease: 'out' }],
    [6, null, B1],
    // bridge into B: his head is pushed up
    [10, A2, null, { ease: 'out' }],
    [11, null, B2, { ease: 'out' }],
    // the hips come down away from B and the barred hand starts down toward the hip; B's right hand goes for the elbow
    [15, A3, null],
    [16, null, B3],
    // boundary: the arm is nearly straight along the side, A is turned toward B
    [22, A4, B4],
  ],
  success: [
    [26, A5, null, { ease: 'out' }],
    [27, null, C1],
    [31, A6, null],
    [32, null, C2],
    [36, A7, null],
    [37, null, C3],
    [42, A8, null, { ease: 'out' }],
    [43, null, C4],
    [49, A9, null],
    [50, null, C5],
    [56, A10, null],
    [57, null, C6],
    [63, A11, null, { ease: 'out' }],
    [64, null, C7],
    [70, A12, C8],
    [76, A13, C9],
    [82, BASE_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    [24, D0a, null],
    [25, null, D1b, { ease: 'out' }],
    [27, D1a, null],
    [31, null, D2b],
    [33, D2a, null],
    [39, D3a, null, { ease: 'out' }],
    [40, null, D3b],
    [46, D4a, null],
    [47, null, D4b],
    [54, D5a, null],
    [55, null, D5b],
    [64, a0, b0, { ease: 'out' }],
  ],
  marks: {
    success: [[26, 'Break'], [42, 'Mat'], [63, 'Escape']],
    defense: [[25, 'Bar sunk'], [39, 'Bridge'], [46, 'Mat']],
  },
});
