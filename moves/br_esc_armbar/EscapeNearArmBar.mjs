// Escape of the near arm bar. A is held on the back (head toward -x) with the left arm folded behind the back; B lies
// chest to chest across him from A's right side. A frames the right hand on B's hip and bridges
// to make room, slides the barred hand down to the hip (the arm straight along the side), pulls the elbow to the ribs
// and turns toward that arm, away from B, to the stomach; he draws the knees up and builds the base while B follows
// across the hips onto the back.
// Defense: B drives the chest across the far shoulder, catches the elbow and jams it back under; A stays turned toward the
// arm against the pressure until B's weight flattens him at the end, flat on the back again in the hold (2026-12-04: the
// Fail leads back to the arm bar's ladder, so it ends with at most 0.35 s flat, see README.md, "The arm-bar holds and their ladders").
// Calmed 2026-12-03: no settle of B before the bridge, no foot walk, second bridge or second frame on the hip in the
// defense, one settle into the base, the ride and the hold, without the head bobbing (see CALM of tools/dsl.mjs).
// Footwork: the top foot plants once over the side and the straight bottom leg stays put until both knees come
// straight to their base spots; the feet stay where the hold has them for the bridge and the defense (no heel walk-in,
// no shuffle).
import { move } from '../../tools/dsl.mjs';
import { ARMBAR_NEAR, held, X, plant, mix, step, BASE_A, RIDE_B, O, HOLD_FL, HOLD_FR, WALK_L, WALK_R, RIDE_FL, RIDE_FR } from './poses.mjs';

const [a0, b0] = held(ARMBAR_NEAR);
export const A0 = plant(a0), B0 = plant(b0, false);
// (blendIn 1: the hand comes to the hip on its keys and the grip closes on arrival; the starts of clips, 2026-12-04)
const HIP = O('thigh_l', [-3, 6, -8], { name: 'Right hand pushing the hip away', blendIn: 1 });
const FAR_SH = O('upperarm_l', [0, -2, 9], { name: 'Left hand pinning the far shoulder' });

// ---------------------------------------------------------------- setup: frame on the hip, bridge, the arm slides down
const A1 = X(A0, { spine: -2, head: 14, hR: HIP, weR: [0.5, -0.5, -0.7] });
const A2 = X(A1, { at: [-2, 2, 31], pitch: 99, twist: 192, spine: -14, head: -14, whL: [-20, 12, 13] });
const A3 = X(A1, { at: [2, 6, 18], pitch: 86, twist: 200, spine: -8, head: 4, whL: [-10, 20, 8], weL: [0.2, 1, -0.2] });
export const A4 = X(A3, { at: [2, 7, 18], twist: 212, spine: -6, head: 0, whL: [-2, 28, 9], weL: [0, 1, 0.3] });
const B2 = X(B0, { at: [-36, -64, 35.5], pitch: 76, head: -30 });
const B3 = X(B0, { at: [-36, -61, 31], pitch: 79, head: -28, whL: [-56, 16, 34] });
export const B4 = X(B0, { at: [-34, -58, 31], yaw: 92, pitch: 80, head: -26, hL: FAR_SH, eL: [0, 0.2, 1] });

// ---------------------------------------------------------------- follow-through: elbow to the ribs, turn away to the stomach, base
// the elbow is tucked and the right knee drives across
const A5 = X(A4, { at: [0, 8, 20], pitch: 84, twist: 240, spine: -2, head: -4, whL: [-40, 34, 12], weL: [1, 0.3, 0], whR: [-46, 16, 33], weR: [0.5, 0.5, -0.5],
  wfR: [34, 4, 24], wkR: [0, 1, 0.5], wfyR: 50, fpR: -20, wfL: [42, 24, 12], wkL: [0.1, 1, 0.2], wfyL: 50, fpL: -20 });
// on the left side, back to B: left forearm under the chest, right hand reaching for the mat
const A6 = X(A5, { at: [-2, 8, 21], pitch: 83, twist: 275, spine: 4, head: -10, whL: [-58, 22, 8], weL: [0.7, 0.6, -0.2], whR: [-50, 34, 12], weR: [0.5, 0.2, 0.8],
  wfR: [22, 32, 12], wkR: [-0.5, 1, -0.2], wfyR: 100, fpR: -40, wfL: [40, 14, 12], wkL: [-0.2, 1, -0.2], wfyL: 90, fpL: -40 });
// belly nearly down on the elbows: the bottom leg straightens back, the top knee stays drawn up
const A7 = X(A6, { at: [-4, 6, 19], pitch: 86, twist: 320, spine: 0, head: -16, whL: [-62, 2, 8], weL: [0.8, -0.3, 0.3], whR: [-62, 36, 8], weR: [0.8, 0.5, 0.2],
  wfL: [66, -8, 12], wkL: [0, -1, -0.2], wfyL: 150, fpL: -70, wfR: [22, 32, 12], wkR: [-0.4, 1, -0.2], wfyR: 140, fpR: -60 });
// flat on the stomach, hands under the shoulders
const A8 = X(A7, { at: [-6, 2, 17], pitch: 88, twist: 356, spine: -8, head: -22, whL: [-64, -20, 8], weL: [0.7, -0.7, 0.3], whR: [-64, 24, 8], weR: [0.7, 0.7, 0.3],
  wfL: [66, -8, 12], wkL: [0, -1, -0.4], wfyL: 190, fpL: -80, wfR: [22, 32, 12], wkR: [-0.3, 1, -0.25], wfyR: 160, fpR: -70 });
// the left knee is drawn up as well, the hips come off the mat; then the knees close under the hips
const A9 = X(BASE_A, { at: [-10, 1, 26], pitch: 90, spine: 6, head: -22, whL: [-70, -26, 8], whR: [-70, 26, 8], wkL: [-0.3, -1, -0.4], wkR: [-0.4, 1, -0.5] });
const A10 = X(BASE_A, { at: [-17, 0, 38], pitch: 88, spine: 2, head: -26, whL: [-80, -22, 8], whR: [-80, 22, 8], wkL: [-0.6, -0.8, -0.6], wkR: [-0.6, 0.8, -0.6] });

// B stays across the waist while A turns, then swings the feet round to the hips and takes the ride
const SPR = { kL: [0.3, 0.6, -0.7], kR: [0.3, -0.6, -0.7] };
const C1 = mix(B0, RIDE_B, 0.05, { ...SPR, at: [-32, -57, 34], yaw: 90, pitch: 77, head: -34, hL: O('spine_03', [-4, -8, 10], { name: 'Left hand on the back' }), hR: O('pelvis', [4, 4, 14], { name: 'Right hand over the top hip' }), wfR: step(HOLD_FR, WALK_R[0]) });
const C2 = mix(B0, RIDE_B, 0.15, { ...SPR, at: [-26, -55, 38], yaw: 90, pitch: 74, head: -38, hL: O('spine_03', [-2, -9, 12], { name: 'Left hand on the back' }), hR: O('pelvis', [2, 8, 15], { name: 'Right hand over the top hip' }), wfR: WALK_R[0], wfL: step(HOLD_FL, WALK_L[0]) });
const C3 = mix(B0, RIDE_B, 0.3, { ...SPR, at: [-21, -53, 40], yaw: 96, pitch: 72, head: -38, hL: O('spine_03', [-2, -6, 13], { name: 'Left hand on the back' }), hR: O('pelvis', [0, 10, 14], { name: 'Right arm over the hips' }), wfL: WALK_L[0], wfR: step(WALK_R[0], WALK_R[1]) });
const C4 = mix(B0, RIDE_B, 0.45, { ...SPR, at: [-14, -48, 43], yaw: 110, pitch: 69, head: -36, hL: O('spine_03', [-4, -5, 13], { name: 'Left hand on the back' }), hR: O('spine_01', [-2, 12, 8], { name: 'Right arm around the waist' }), wfR: WALK_R[1], wfL: step(WALK_L[0], WALK_L[1]) });
const C5 = mix(B0, RIDE_B, 0.62, { ...SPR, at: [-7, -40, 47], yaw: 128, pitch: 66, head: -36, hL: O('upperarm_l', [-2, -8, 2], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-5, 14, 2], { name: 'Right arm around the waist' }), wfL: WALK_L[1], wfR: step(WALK_R[1], RIDE_FR, 10) });
const C6 = mix(B0, RIDE_B, 0.82, { kL: [0.3, 0.6, -0.7], kR: [1, 0, -0.8], at: [1, -27, 52], yaw: 150, pitch: 63, head: -38, hL: O('upperarm_l', [-3, -6, -6], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-7, 13, -4], { name: 'Right arm around the waist' }), wfR: RIDE_FR, wfL: step(WALK_L[1], RIDE_FL, 10) });
const C7 = X(RIDE_B, { at: [4, -21, 56], pitch: 60, hL: O('upperarm_l', [-4, -4, -12], { name: 'Left hand on the near arm' }), hR: O('spine_01', [-8, 13, -7], { name: 'Right arm around the waist' }) });

// ---------------------------------------------------------------- defense: the bar is sunk again
// B hooks the far arm above the elbow and jams it back under, then drives the chest back across
const ELBOW = O('upperarm_l', [8, 3, 3], { name: 'Left hand jamming the far arm back under' });
const LEG = { wkR: [0.2, -0.7, 0.8] };
const D1b = X(B0, { at: [-32, -53, 33], yaw: 86, pitch: 79, head: -24, hL: ELBOW, eL: [0, 0.2, 1] });
const D1a = X(A4, { ...LEG, at: [2, 6, 18], twist: 206, head: -12, whL: [-8, 22, 9], weL: [0.2, 1, -0.2] });
const D2b = X(B0, { at: [-36, -54, 32], yaw: 84, pitch: 79, head: -24, hL: ELBOW, eL: [0, 0.2, 1] });
const D2a = X(A4, { ...LEG, at: [1, 3, 17], twist: 196, spine: -4, head: 2, whL: [-18, 12, 7], weL: [0.3, 1, -0.2] });
// still turned toward the arm under B's chest, the arm jammed back under; B's weight flattens him on the next key
const D3a = X(A4, { ...LEG, at: [1, 2, 17], twist: 191, spine: -4, head: 4, whL: [-19, 10, 7], weL: [0.3, 1, -0.2] });
// B's arm goes back round the head, a hair off the hold's own grip (the last key seats it afresh)
const D4c = X(B0, { at: [-37, -62, 31], yaw: 88, pitch: 79, head: -26, hL: O('neck_01', [-6, 8, -1], { name: 'Left arm back around the head' }) });

export default move({
  id: 'EscapeNearArmBar', name: 'Escape near arm bar', from: 'ARMBAR_NEAR (A held)', to: 'TOP (A bottom)', failTo: 'ARMBAR_NEAR (A held)', actor: 'A',
  // A is the held wrestler on his back (the arm bar's ladder, 2026-12-04): criteria and shoulders down measured on the export
  count: { bottom: 'A', down: 'auto', criteria: 'auto' },
  setup: [
    [0, a0, b0],
    // the free hand finds the hip (the feet stay where the hold has them). The timing leaves the hold more slowly than
    // 'out' did and still arrives slowly: the hand has 26 cm to go and moved 6.4 cm in one 60 fps frame by frame 3 (the
    // starts of clips, 2026-12-04)
    [4, A1, null, { ease: [0.5, 0, 0.58, 1] }],
    // bridge: hips up, B is carried
    [10, A2, null, { ease: 'out' }],
    [11, null, B2, { ease: 'out' }],
    // the hips come down away from B and the barred hand starts down toward the hip
    [15, A3, null],
    [16, null, B3],
    // boundary: the arm is nearly straight along the side; B's hand comes over for the far shoulder
    [20, A4, B4],
  ],
  success: [
    [24, A5, null, { ease: 'out' }],
    [25, null, C1],
    [29, A6, null],
    [30, null, C2],
    [34, A7, null],
    [35, null, C3],
    [40, A8, null, { ease: 'out' }],
    [41, null, C4],
    [47, A9, null],
    [48, null, C5],
    [54, A10, null],
    [55, null, C6],
    // the chest comes up onto the base and holds; B takes the ride and settles
    [61, BASE_A, null, { ease: 'out' }],
    [62, null, C7],
    [74, BASE_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    [23, null, D1b, { ease: 'out' }],
    [25, D1a, null],
    [29, null, D2b],
    // A is flat on the back; both settle once into the hold
    [31, D2a, null],
    [42, null, D4c, { ease: 'inout' }],
    [50, D3a, null, { ease: 'inout' }],
    [57, a0, null, { ease: 'in' }],
    [62, a0, b0, { ease: 'inout' }],
  ],
  marks: {
    success: [[24, 'Break'], [40, 'Mat'], [61, 'Escape']],
    defense: [[23, 'Bar sunk'], [31, 'Mat']],
  },
});
