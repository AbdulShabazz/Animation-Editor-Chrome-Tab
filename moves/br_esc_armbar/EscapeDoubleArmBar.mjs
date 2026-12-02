// Escape of the double arm bar. A is held on the back (head toward -x) with both arms folded behind the back: he has
// no hand to post or to push with. He walks the heels in tight, tests the bridge, drops, then explodes into a high
// bridge on the head and the feet; under the arched back the arms loosen. The hips turn first: the right leg kicks
// over and the hips go belly down away from B while the shoulders follow, the arms are dragged out to the ribs, the
// knees come under with the hips high and the chest still on the mat, then the hands post and the base is built.
// Defense: B sprawls the hips back and drives the chest down through the bridge, cinches the near elbow, walks the
// feet and rides the second bridge; A is flat on both arms again in the hold.
import { move } from '../../tools/dsl.mjs';
import { ARMBAR_DOUBLE, held, X, plant, mix, step, BASE_A, RIDE_B, O, HOLD_FL, HOLD_FR, WALK_L, WALK_R, RIDE_FL, RIDE_FR } from './poses.mjs';

const [a0, b0] = held(ARMBAR_DOUBLE);
export const A0 = plant(a0), B0 = plant(b0, false);
const SPR = { kL: [0.3, 0.6, -0.7], kR: [0.3, -0.6, -0.7] };
const FAR_SH = O('upperarm_l', [0, -6, 8], { name: 'Left hand on the far shoulder' });

// ---------------------------------------------------------------- setup: heels in, test bridge, drop, high bridge, the hips start to turn
const A1 = X(A0, { spine: -3, head: 16, wfL: [32, 22, 14], wfR: [32, -22, 14] });
const A2 = X(A1, { at: [-1, 0, 26], pitch: 95, spine: -10, head: -8, whL: [-22, 8, 12], whR: [-22, -8, 12] });
const A3 = X(A1, { at: [0, 0, 16], pitch: 86, spine: -4, head: 8 });
const A4 = X(A1, { at: [-6, 0, 42], pitch: 104, spine: -20, head: -30, whL: [-26, 18, 22], weL: [0.2, 1, 0], whR: [-26, -18, 22], weR: [0.2, -1, 0] });
export const A5 = X(A4, { at: [-6, 4, 41], pitch: 103, twist: 206, stw: -12, spine: -18, head: -28, wfR: [30, -10, 24], wkR: [0.2, 0.2, 1], whL: [-26, 22, 16], whR: [-30, -12, 28] });
const B1 = X(B0, { at: [-36, -62, 31.5], pitch: 78.5, head: -26 });
const B2 = X(B0, { at: [-36, -63, 35], pitch: 77, head: -28 });
const B3 = X(B0, { at: [-36, -62, 31], pitch: 79, head: -30 });
const B4 = X(B0, { at: [-36, -66, 40.5], pitch: 72, head: -36, hL: FAR_SH });
export const B5 = X(B0, { at: [-35, -64, 40], pitch: 72, head: -30, hL: FAR_SH });

// ---------------------------------------------------------------- follow-through: kick over, hips belly down, arms out, hips-first base
// the right leg is over and planted, the hips are past the side, the chest still lags; the top arm is out
const A6 = X(A5, { at: [-6, 10, 37], pitch: 100, twist: 262, stw: -30, spine: -10, head: -20, whR: [-44, 22, 40], weR: [1, 0.2, 0.2], whL: [-30, 26, 14], weL: [0.6, 1, 0],
  wfR: [26, 32, 16], wkR: [-0.2, 1, 0.3], wfyR: 60, fpR: -20, wfL: [34, 24, 14], wkL: [0.2, 1, 0.3], wfyL: 40 });
// hips belly down, knees on the mat; the bottom arm is dragged out from under the chest
const A7 = X(A6, { at: [-8, 10, 30], pitch: 95, twist: 305, stw: -15, spine: 0, head: -10, whR: [-56, 34, 8], weR: [0.8, 0.5, 0.3], whL: [-64, 14, 8], weL: [0.6, 1, 0.3],
  wfL: [6, -12, 11], wkL: [-0.6, -0.7, -0.4], wfyL: 170, fpL: -70, wfR: [12, 28, 11], wkR: [-0.5, 0.5, -0.8], wfyR: 160, fpR: -70 });
// knees under, hips climbing, chest and elbows still on the mat
const A8 = X(A7, { at: [-12, 4, 36], pitch: 100, twist: 345, stw: -5, spine: 10, head: -6, whL: [-62, -24, 8], weL: [0.8, -0.8, 0.4], whR: [-56, 24, 8], weR: [0.8, 0.6, 0.2],
  wfL: [5, -18, 11], wkL: [-0.6, -0.5, -0.6], wfyL: 190, fpL: -75, wfR: [5, 24, 11], wkR: [-0.6, 0.5, -0.6], wfyR: 170, fpR: -75 });
const A9 = X(BASE_A, { at: [-18, 1, 44], pitch: 100, spine: 14, head: -4, whL: [-62, -20, 8], whR: [-62, 22, 8], wfL: [10, -17, 11], wfR: [10, 18, 11] });
// the hands post and the chest comes up
const A10 = X(BASE_A, { at: [-21, 0, 46], pitch: 92, spine: 4, head: -20, whL: [-78, -22, 8], whR: [-78, 22, 8] });
const A11 = X(BASE_A, { at: [-23, 0, 46], pitch: 87, spine: -4, head: -34 });
const A12 = X(BASE_A, { at: [-21, -1, 45], pitch: 85, spine: 0, head: -26 });
const A13 = X(BASE_A, { at: [-22, 0, 46], pitch: 86, spine: -3, head: -32 });

// B is carried high on the bridge, comes down on the turning hips and walks the feet round
const C1 = X(B0, { ...SPR, at: [-33, -62, 45], pitch: 66, head: -36, hL: O('spine_03', [-2, -8, 10], { name: 'Left hand on the back' }), hR: O('pelvis', [2, 2, 14], { name: 'Right hand over the top hip' }) });
const C2 = mix(B0, RIDE_B, 0.15, { ...SPR, at: [-28, -58, 46], yaw: 96, pitch: 68, head: -36, hL: O('spine_03', [-2, -6, 13], { name: 'Left hand on the back' }), hR: O('pelvis', [0, 6, 14], { name: 'Right arm over the hips' }), wfR: step(HOLD_FR, WALK_R[0]) });
const C3 = mix(B0, RIDE_B, 0.3, { ...SPR, at: [-21, -52, 50], yaw: 108, pitch: 68, head: -36, hL: O('spine_03', [-4, -5, 13], { name: 'Left hand on the back' }), hR: O('spine_01', [-2, 12, 8], { name: 'Right arm around the waist' }), wfR: WALK_R[0], wfL: step(HOLD_FL, WALK_L[0]) });
const C4 = mix(B0, RIDE_B, 0.5, { ...SPR, at: [-13, -45, 53], yaw: 124, pitch: 68, head: -36, hL: O('spine_03', [-6, -6, 12], { name: 'Left hand on the back' }), hR: O('spine_01', [-4, 13, 4], { name: 'Right arm around the waist' }), wfL: WALK_L[0], wfR: step(WALK_R[0], WALK_R[1]) });
const C5 = mix(B0, RIDE_B, 0.68, { ...SPR, at: [-3, -37, 52], yaw: 142, pitch: 65, head: -36, hL: O('upperarm_l', [-2, -8, 2], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-6, 14, 0], { name: 'Right arm around the waist' }), wfR: WALK_R[1], wfL: step(WALK_L[0], WALK_L[1]) });
const C6 = mix(B0, RIDE_B, 0.86, { kL: [0.3, 0.6, -0.7], kR: [1, 0, -0.8], at: [2, -25, 54], yaw: 156, pitch: 63, head: -38, hL: O('upperarm_l', [-3, -6, -6], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-7, 13, -4], { name: 'Right arm around the waist' }), wfL: WALK_L[1], wfR: step(WALK_R[1], RIDE_FR, 10) });
const C7 = X(RIDE_B, { at: [5, -21, 56], yaw: 164, pitch: 60, hL: O('upperarm_l', [-4, -4, -11], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-8, 13, -6], { name: 'Right arm around the waist' }), wfL: step(WALK_L[1], RIDE_FL, 10) });
const C8 = X(RIDE_B, { at: [7, -20, 53], pitch: 63, hL: O('upperarm_l', [-4, -3, -13], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-8, 13, -9], { name: 'Right arm around the waist' }) });

// ---------------------------------------------------------------- defense: the bars are sunk again
const WD_R = [-24, -116, 12], WD_L = [-78, -108, 12];
const CINCH = O('lowerarm_r', [0, -3, 3], { name: 'Right hand cinching the near elbow' });
const CROTCH = z => O('thigh_r', [12, 10, z], { name: 'Right hand back in the crotch' });
const NECK = z => O('neck_01', [-6, 8, z], { name: 'Left arm back around the head' });
const D1b = X(B0, { at: [-36, -69, 36], pitch: 76, head: -24, hL: O('upperarm_l', [2, -8, 8], { name: 'Left hand on the far shoulder' }) });
const D1a = X(A5, { at: [-4, 2, 30], pitch: 98, twist: 190, stw: 0, spine: -12, head: -16, wfR: [32, -22, 14], wkR: [0.2, -0.3, 1], whL: [-24, 14, 14], whR: [-24, -14, 14] });
const D2b = X(B0, { at: [-36, -64, 32], pitch: 79, head: -26, hL: NECK(0), hR: CINCH, wfR: step(HOLD_FR, WD_R) });
const D2a = X(A0, { at: [0, 1, 17], twist: 184, spine: -4, head: 6, wfL: [34, 22, 14], wfR: [34, -22, 14] });
const D3a = X(A0, { at: [-2, -1, 30], pitch: 98, twist: 174, spine: -12, head: -14, wfL: [34, 22, 14], wfR: [34, -22, 14], whL: [-22, 8, 12], whR: [-22, -8, 12] });
const D3b = X(B0, { at: [-40, -62, 39], yaw: 82, pitch: 73, head: -30, hL: FAR_SH, hR: CINCH, wfR: WD_R, wfL: step(HOLD_FL, WD_L) });
const D4a = X(A0, { at: [0, 0, 17], spine: -2, head: 8, wfL: [40, 21, 14], wfR: [40, -22, 14] });
const D4b = X(B0, { at: [-38, -61, 30.5], yaw: 86, pitch: 79.5, head: -28, hL: NECK(-1), hR: CROTCH(5), wfL: WD_L, wfR: step(WD_R, HOLD_FR, 6) });
const D5a = X(A0, { at: [0, 0, 18], pitch: 87, spine: -8, head: -4, wfL: [43, 20, 14], wfR: [43, -22, 14] });
const D5b = X(B0, { at: [-36, -62, 31], pitch: 79, head: -24, hL: NECK(-1.5), hR: CROTCH(5.5), wfL: step(WD_L, HOLD_FL, 6) });

export default move({
  id: 'EscapeDoubleArmBar', name: 'Escape double arm bar', from: 'ARMBAR_DOUBLE (A held)', to: 'TOP (A bottom)', failTo: 'ARMBAR_DOUBLE (A held)', actor: 'A',
  share: { frame: 26, mode: 'avg' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, a0, b0],
    // heels walk in tight under the hips; B settles
    [5, A1, null, { ease: 'out' }],
    [6, null, B1],
    // a first bridge to test the weight
    [10, A2, null],
    [11, null, B2, { ease: 'out' }],
    // down again: B follows the hips down and gets heavy
    [14, A3, null],
    [15, null, B3],
    // the high bridge on the head and the feet; B is carried up
    [19, A4, null, { ease: 'out' }],
    [20, null, B4, { ease: 'out' }],
    // boundary: the hips start to turn away, the right foot leaves the mat
    [24, A5, B5],
  ],
  success: [
    [28, A6, null, { ease: 'out' }],
    [29, null, C1],
    [33, A7, null],
    [34, null, C2],
    [38, A8, null],
    [39, null, C3],
    [44, A9, null],
    [45, null, C4],
    [51, A10, null],
    [52, null, C5],
    [58, A11, null, { ease: 'out' }],
    [59, null, C6],
    [65, A12, C7],
    [72, A13, C8],
    [78, BASE_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    [27, null, D1b, { ease: 'out' }],
    [29, D1a, null],
    [33, null, D2b],
    [35, D2a, null, { ease: 'in' }],
    [41, D3a, null, { ease: 'out' }],
    [42, null, D3b],
    [48, D4a, null],
    [49, null, D4b],
    [56, D5a, null],
    [57, null, D5b],
    [66, a0, b0, { ease: 'out' }],
  ],
  marks: {
    success: [[19, 'Bridge'], [28, 'Break'], [44, 'Hips up'], [58, 'Escape']],
    defense: [[19, 'Bridge'], [27, 'Sprawl'], [35, 'Mat']],
  },
});
