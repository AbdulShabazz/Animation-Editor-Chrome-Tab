// Escape legs: A is underneath in the double leg ride (flat on the stomach, both legs grapevined, wrists held).
// Setup: A drags the elbows in under the shoulders, arches and drives both legs straight and together against the
// hooks; the rider sprawls the weight forward and hangs on with the insteps.
// Success ("Escape Legs Success", Reversal Series): the legs snap straight and both hooks pop; A pulls the left knee
// under, then the right, posts the hands and builds the base; the rider comes off the legs, kneels at the near side
// and takes the waist: TOP with A underneath, on the base.
// Defense ("Escape Legs Fail"): the rider follows the kick with the insteps on the ankles, sinks the hooks again as
// the first knee starts to come and boots the legs out; A is stretched flat on the stomach again: LEGS_RIDE (A bottom).
//
// The poses are written in the frame of LEGS_RIDE (rider R at (10, 0), wrestler underneath U at (22, 0), heads toward
// +x) and turned half a circle for the clip, where U is A and R is B.
import { move, O, rot180 } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { V, LR_A, LR_B } from './poses.mjs';

const keys = list => list.map(([f, u, r, opt]) => [f, u ? rot180(u) : null, r ? rot180(r) : null, ...(opt ? [opt] : [])]);

// ---- grips of the rider
const waist = O('spine_01', [8, -12, -6], { name: 'Right arm around the waist' }), elbow = O('upperarm_l', [4, 3, -13], { name: 'Left hand on the near arm' });
const wristL = O('hand_l', [-3, 0, 4], { name: 'Left hand back on the wrist' }), wristR = O('hand_r', [-3, 0, 4], { name: 'Right hand back on the wrist' });
const armL = O('upperarm_l', [0, 4, 6], { name: 'Left hand on the left arm' }), armR = O('upperarm_r', [0, -4, 6], { name: 'Right hand on the right arm' });
const IN = { eL: [-0.8, 0.6, 0.5], eR: [-0.8, -0.6, 0.5] };          // elbows pulled in under the shoulders

// ---- setup
const U_ELBOWS = V(LR_B, { head: -24, hyaw: 0, whL: [70, 22, 9], whR: [70, -22, 9], ...IN });
const R_HEAVY = V(LR_A, { at: [12, 0, 37], pitch: 84, head: -36, hyaw: -30 });
// arch, knees squeezed in, the legs start to straighten against the hooks
const U_ARCH = V(LR_B, { at: [22, 0, 15], spine: -11, head: -30, hyaw: 20, whL: [68, 22, 9], whR: [68, -22, 9], ...IN, wfL: [-50, 27, 12], wfR: [-50, -27, 12], wnL: [-13, 24, 7], wnR: [-13, -24, 7] });
const R_HANG = V(LR_A, { at: [11, 0, 39], pitch: 82, head: -36, hyaw: -30, wfL: [-47, 33, 19], wfR: [-47, -33, 19] });
// boundary: the legs drive straight and together, the hooks are strained
const U_DRIVE = V(LR_B, { at: [22, 0, 15], spine: -10, head: -32, hyaw: -10, whL: [66, 22, 9], whR: [66, -22, 9], ...IN, wfL: [-52, 22, 12], wfR: [-52, -22, 12], wnL: [-14, 18, 7], wnR: [-14, -18, 7] });
const R_STRAIN = V(LR_A, { at: [11, 0, 38], pitch: 84, head: -36, hyaw: -24, wfL: [-49, 30, 19], wfR: [-49, -30, 19] });

// ---- success
const U_POP = V(LR_B, { at: [22, 0, 15], spine: -8, head: -30, hyaw: 0, whL: [66, 22, 9], whR: [66, -22, 9], ...IN, wfL: [-54, 11, 12], wfR: [-54, -11, 12], wkL: [0.1, 0.2, -1], wkR: [0.1, -0.2, -1] });
// the hooks fly off: the rider's knees are squeezed out onto the hamstrings, the feet are in the air
const R_POPPED = V(LR_A, { at: [10, 0, 41], pitch: 82, head: -30, hyaw: 0, wfL: [-46, 40, 30], wfR: [-46, -36, 32], fpL: -30, fpR: -30, wnL: [-20, 22, 22], wnR: [-20, -10, 27] });
// left knee under (frog), hips coming up; hands posted
const U_KNEE_L = V(OB, { at: [22, 1, 26], pitch: 86, roll: 6, spine: -4, head: -28, whL: [80, 24, 8], whR: [78, -22, 8], wfL: [10, 26, 11], wnL: [44, 30, 8], wfR: [-52, -14, 12], wnR: [-14, -14, 9] });
// the rider comes off to the near side: right knee between the legs, left knee outside the hip
const R_KNEES = V(LR_A, { at: [4, 14, 45], yaw: -8, pitch: 74, spine: 10, head: -34, hyaw: 0, hL: armL, whR: [40, -22, 34], wfL: [-28, 46, 11], fpL: -75, fyL: 0, wnL: [6, 42, 8], wfR: [-38, 2, 11], fpR: -75, fyR: 0, wnR: [-4, 6, 8] });
const U_KNEE_R = V(OB, { at: [22, 0, 36], pitch: 86, spine: -2, head: -30, whL: [84, 23, 8], whR: [84, -22, 8], wfL: [-2, 20, 11], wnL: [34, 24, 11], wfR: [-30, -18, 11], wnR: [6, -18, 12] });
const R_COVER = V(OA, { at: [-1, 16, 50], yaw: -10, pitch: 66, spine: 16, head: -36, hL: elbow, hR: waist, wfL: [0, 46, 20], wfyL: 6, wfR: [-42, 10, 11], wnR: [-6, 4, 9] });
const U_UP = V(OB, { at: [22, 0, 43], pitch: 84, spine: 0, head: -30, wfL: [-12, 17, 11], wfR: [-18, -17, 11] });
const R_SIDE = V(OA, { at: [-4, 18, 52], yaw: -12, pitch: 64, spine: 18, head: -36, hL: elbow, hR: waist, wfR: [-42, 12, 11], wnR: [-6, 5, 9] });
const U_BASE = V(OB, { at: [21, 0, 46], pitch: 83, spine: 2, head: -36, hyaw: 12, whL: [83, 22, 8], whR: [83, -22, 8] });
const R_RIDE = V(OA, { at: [-7, 21, 53], pitch: 60, spine: 22, head: -34, hL: elbow, hR: waist, wfR: [-42, 14, 11], wnR: [-6, 6, 10] });
const U_WORK = V(OB, { at: [23, 0, 45], pitch: 85, spine: -4, head: -26, hyaw: -12, whL: [85, 24, 8], whR: [84, -23, 8] });

// ---- defense
// the rider's insteps slide down to the ankles and hang on
const R_FOLLOW = V(LR_A, { at: [8, 0, 40], pitch: 82, head: -36, hyaw: -24, wfL: [-56, 25, 21], wfR: [-56, -25, 21], wnL: [-26, 7, 14], wnR: [-26, -7, 14] });
// A lifts the hips and starts to bring the left knee out
const U_TRY = V(LR_B, { at: [22, 1, 24], pitch: 85, roll: 6, spine: -6, head: -26, hyaw: 10, whL: [72, 24, 9], whR: [70, -22, 9], ...IN, wfL: [-30, 28, 12], wnL: [4, 34, 9], wfR: [-54, -12, 12], wkR: [0.1, -0.2, -1] });
// the left heel hooks deep behind the knee again, the right hook is back on the shin
const R_SINK = V(LR_A, { at: [10, 0, 44], pitch: 79, roll: 6, head: -36, hyaw: -24, wfL: [-30, 42, 22], wnL: [-14, 12, 20], wfR: [-48, -30, 20] });
// booted out: the hips drive down, the hooks spread the legs wide
const R_BOOT = V(LR_A, { at: [11, 0, 36], pitch: 86, spine: 4, head: -24, hyaw: -30, wfL: [-46, 38, 20], wfR: [-46, -38, 20] });
const U_STRETCHED = V(LR_B, { at: [22, 0, 14], spine: -10, head: -4, hyaw: 26, whL: [82, 30, 9], whR: [82, -30, 9], wfL: [-47, 33, 13], wfR: [-47, -33, 13] });
const R_SETTLE = V(LR_A, { at: [10, 0, 36], pitch: 85, head: -26, hyaw: -20, hL: wristL, hR: wristR });
const U_FLAT = V(LR_B, { head: -6, hyaw: 24, whL: [78, 29, 9], whR: [77, -28, 9] });
const U_TEST = V(LR_B, { at: [22, 0, 16], spine: -10, head: -20, hyaw: 6, whL: [72, 26, 9], whR: [74, -27, 9], wfL: [-49, 29, 12], wfR: [-48, -30, 12] });
const R_SQUEEZE = V(LR_A, { at: [10, 0, 38], pitch: 83, head: -32, hyaw: -16, hL: wristL, hR: wristR });

export default move({
  id: 'EscapeLegs', name: 'Escape legs', from: 'LEGS_RIDE (A bottom)', to: 'TOP (A bottom)', failTo: 'LEGS_RIDE (A bottom)', actor: 'A',
  share: { frame: 19, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: keys([
    [0, LR_B, LR_A],
    [4, U_ELBOWS, null, { ease: 'out' }],
    [6, null, R_HEAVY],
    [10, U_ARCH, null],
    [12, null, R_HANG],
    [18, U_DRIVE, R_STRAIN, { easeA: 'in' }],
  ]),
  success: keys([
    [22, U_POP, null, { ease: 'out' }],
    [23, null, R_POPPED, { ease: 'out' }],
    [28, U_KNEE_L, null],
    [30, null, R_KNEES],
    [34, U_KNEE_R, null],
    [37, null, R_COVER],
    [41, U_UP, null, { ease: 'out' }],
    [44, null, R_SIDE],
    [50, U_BASE, null],
    [52, null, R_RIDE],
    [59, U_WORK, null],
    [68, OB, OA, { ease: 'out' }],
  ]),
  defense: keys([
    [22, U_POP, null, { ease: 'out' }],
    [23, null, R_FOLLOW],
    [28, U_TRY, null],
    [30, null, R_SINK],
    [36, U_STRETCHED, R_BOOT, { easeB: 'in' }],
    [43, U_FLAT, R_SETTLE],
    [51, U_TEST, null],
    [53, null, R_SQUEEZE],
    [62, LR_B, LR_A, { ease: 'out' }],
  ]),
  marks: { success: [[22, 'Break'], [34, 'Knees under'], [41, 'Base']], defense: [[23, 'Hooks follow'], [30, 'Hooks sunk'], [36, 'Flattened']] },
});
