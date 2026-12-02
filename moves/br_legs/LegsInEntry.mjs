// Legs-in entry (both legs) from the sit-out. A kneels behind the seated opponent with the arms around the waist and
// chest. Setup: B peels at the hands, scoots and lifts the seat to heist the hips; A re-locks under the ribs, sits back on the
// heels and drags him back and down into the lap, heels off the mat.
// Success ("Legs-in Success", Legs Series): B bellies out over the left hip; A comes up on the toes, drives the chest
// over the back and flattens him, hooks the right leg in, throws the left leg over and sinks both hooks: LEGS_RIDE.
// Defense ("Legs-in Fail"): B turns in fast, posts both hands and pulls the knees under before the weight lands; the
// leg A throws meets hips that are already up and is kicked off, A drops to the side with the waist: TOP.
import { move, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { W, V, SR_A, SR_B, LR_A, LR_B } from './poses.mjs';

// ---- grips
const onWristR = SR_B.hR;
const armL = O('upperarm_l', [0, 4, 6], { name: 'Left hand on the left arm' }), armR = O('upperarm_r', [0, -4, 6], { name: 'Right hand on the right arm' });
const wristL = O('hand_l', [-3, 0, 4], { name: 'Left hand slides to the wrist' }), wristR = O('hand_r', [-3, 0, 4], { name: 'Right hand slides to the wrist' });
const hipR = O('pelvis', [-4, -14, 6], { name: 'Right hand on the hip' });
const relock = O('spine_02', [8, -12, -5], { name: 'Right hand re-locks under the ribs' });
const waist = O('spine_01', [8, -12, -6], { name: 'Right arm around the waist' }), elbow = O('upperarm_l', [4, 3, -13], { name: 'Left hand on the near arm' });

// ---- setup
const EB = { eL: [0.5, 1, -0.2], eR: [0.5, -1, -0.2] };          // B's elbows flared forward, clear of A's chest
// B peels at the hands and scoots the hips away; A stays glued to the back
const B_SCOOT = V(SR_B, { at: [45, -11, 20], pitch: 8, spine: 34, head: 0, ...EB });
const A_FOLLOW = V(SR_A, { at: [5, 12, 39], pitch: 44, spine: 18, head: -40 });
// B lets the chest hand go, pulls on his own knee, looks over the left shoulder and lifts the seat to heist
const B_TWIST = V(SR_B, { at: [47, -13, 25], pitch: 8, roll: -8, spine: 28, stw: -4, head: -10, hyaw: 30, ...EB, whL: [78, 15, 45], wfL: [90, 10, 14], wfR: [93, -28, 14], fpL: 0, fpR: 0 });
const A_SAG = V(SR_A, { at: [4, 16, 40], pitch: 44, spine: 20, head: -40, hyaw: -4 });
// A re-locks under the ribs, sits back on the heels and pulls: the hips are dragged back, the heels come light
const B_DRAGGED = V(SR_B, { at: [39, -9, 19], pitch: -9, spine: 32, stw: -8, head: 0, hyaw: 14, whL: [70, 17, 40], wfL: [88, 10, 17], wfR: [92, -28, 16], fpL: 16, fpR: 16, ...EB });
const A_PULL = V(SR_A, { at: [-7, 17, 36], pitch: 40, spine: 18, head: -40, hR: relock, wfL: [-17, 30, 11], wfR: [-15, 0, 11] });
// boundary: B dragged back onto the tailbone in A's lap, heels off the mat
const A_LAP = V(SR_A, { at: [-13, 17, 36], yaw: -6, pitch: 38, spine: 18, head: -38, hR: relock, wfL: [-23, 31, 11], wfR: [-21, 1, 11] });
const B_ROCKED = V(SR_B, { at: [34, -7, 19], pitch: -13, spine: 34, stw: -6, head: 6, whL: [60, 22, 34], wfL: [80, 12, 26], wfR: [84, -26, 24], fpL: 20, fpR: 20, ...EB });

// ---- B bellies out over the left hip (both branches)
const B_HIP = W({ at: [32, -5, 19], yaw: 0, pitch: 22, twist: -32, spine: 26, head: -6, hyaw: -14, whL: [62, 14, 10], eL: [-0.6, 0.7, 0.3], hR: onWristR, eR: [0.3, -1, 0],
  wfL: [74, -6, 13], wfR: [68, -36, 14], fpL: -10, fpR: -10, wfyL: -30, wfyR: -50, wkL: [0.6, -0.6, 0.5], wkR: [0.5, -0.8, 0.4] });
// on the left hip, the left leg folded in front, the right leg swinging round
const B_SIDE = W({ at: [30, -4, 18], yaw: 0, pitch: 52, twist: -52, spine: 16, head: -14, hyaw: -10, whL: [74, 18, 8], eL: [-0.7, 0.7, 0.2], whR: [64, -24, 14], eR: [-0.5, -0.7, 0.5],
  wfL: [40, -18, 12], wfR: [14, -60, 14], fpL: -40, fpR: -40, wfyL: -70, wfyR: -100, wnL: [70, -6, 10], wkR: [0.3, -1, 0.1] });

// ---- success: flattened
// chest to the mat: the left heel tucks under the hips, the left knee is out to the side
const B_MID = W({ at: [27, -3, 18], yaw: 0, pitch: 68, twist: -36, spine: 10, head: -18, whL: [78, 22, 8], whR: [72, -26, 8], eL: [-0.6, 0.9, 0.1], eR: [-0.5, -0.9, 0.3],
  wfL: [8, 6, 12], wfR: [-10, -58, 13], fpL: -60, fpR: -60, wfyL: -20, wfyR: -60, wnL: [42, 32, 12], wnR: [22, -46, 10] });
const B_BELLY = W({ at: [25, -2, 17], yaw: 0, pitch: 80, twist: -22, spine: 4, head: -22, hyaw: 10, whL: [80, 24, 8], whR: [76, -24, 8], eL: [-0.5, 1, 0.1], eR: [-0.5, -1, 0.2],
  wfL: [-30, 4, 12], wfR: [-30, -50, 13], fpL: -70, fpR: -70, wfyL: 10, wfyR: -40, wnL: [-7, 31, 6], wnR: [5, -43, 6] });
// he gets the elbows under and tries to lift the hips; the weight and the first hook put him back down
const B_PUSH = V(LR_B, { at: [23, -1, 20], pitch: 84, spine: -8, head: -26, hyaw: 0, whL: [72, 24, 8], whR: [72, -24, 8], wfL: [-44, 14, 12], wfR: [-46, -34, 12], wnL: [-12, 26, 7], wnR: [-12, -34, 8] });
const B_FLAT = V(LR_B, { at: [22, 0, 15], head: -18, hyaw: -16, whL: [78, 30, 9], whR: [74, -26, 9], wfL: [-50, 20, 12], wfR: [-48, -30, 12] });
const B_REACH = V(LR_B, { head: -22, hyaw: 24, whL: [80, 26, 9], whR: [70, -30, 9], wfL: [-49, 26, 12], wfR: [-48, -30, 12] });
const B_STRETCH = V(LR_B, { at: [22, 0, 14], spine: -10, head: -4, hyaw: 26, whL: [74, 30, 9], whR: [78, -27, 9], wfL: [-47, 32, 13], wfR: [-47, -32, 13] });

// A comes up on the toes and drives over the back
const A_UP = V(SR_A, { at: [0, 9, 46], yaw: -2, pitch: 56, spine: 14, head: -36, hR: relock, wfL: [-30, 36, 13], wfR: [-32, -14, 13], fpL: -50, fpR: -50, wkL: [1, 0.3, -0.5], wkR: [1, -0.2, -0.5] });
const A_OVER = V(A_UP, { at: [6, 5, 48], yaw: 0, pitch: 70, spine: 10, head: -32, hyaw: -20, whL: [50, 34, 34], wfL: [-36, 42, 13], wfR: [-38, -18, 13] });
const A_SPRAWL = V(A_UP, { at: [8, 2, 44], yaw: 0, pitch: 78, spine: 8, head: -30, hyaw: -20, hL: armL, whR: [38, -30, 24], wfL: [-42, 44, 13], wfR: [-44, -20, 13], wkL: [0.6, 0.6, -0.5], wkR: [0.8, -0.2, -0.6] });
// right leg in: the knee drops between the thighs, the foot comes over the calf
const A_HOOK_R = V(A_SPRAWL, { at: [9, 1, 42], roll: -8, pitch: 80, hR: armR, wfR: [-42, -30, 36], fpR: -30, wfyR: -60, wnR: [-22, -6, 15] });
// the left leg is thrown: knee up and back, over the thigh, down between the legs
const A_THROW_L = V(A_HOOK_R, { at: [9, 0, 41], roll: 10, pitch: 82, wfR: [-45, -36, 18], fpR: -40, wfyR: -70, wkR: [-0.1, 0.75, -0.65], wfL: [-40, 46, 40], fpL: -20, wfyL: 40, wnL: [-8, 40, 26] });
const A_OVER_L = V(A_THROW_L, { at: [9.5, 0, 41], roll: 8, wfL: [-56, 36, 40], wfyL: 50, wnL: [-26, 26, 24] });
const A_IN_L = V(A_THROW_L, { at: [10, 0, 40], roll: 4, wfL: [-48, 26, 30], fpL: -30, wfyL: 60, wnL: [-24, 8, 14], hL: wristL });
const A_HOOKS = V(LR_A, { at: [10, 0, 39], pitch: 82, head: -34, hyaw: -10, hL: wristL, hR: wristR });
const A_STRETCH = V(LR_A, { at: [11, 0, 36], pitch: 86, spine: 4, head: -24, hyaw: -30, hL: wristL, hR: wristR, wfL: [-46, 38, 20], wfR: [-46, -38, 20] });

// ---- defense: the knees come under before the weight lands
const B_MID_D = W({ at: [28, -3, 22], yaw: 0, pitch: 68, twist: -34, spine: 10, head: -20, whL: [80, 22, 8], whR: [74, -26, 8], eL: [-0.6, 0.9, 0.1], eR: [-0.5, -0.9, 0.3],
  wfL: [10, 10, 12], wfR: [-8, -54, 13], fpL: -60, fpR: -60, wfyL: -20, wfyR: -60, wnL: [44, 30, 13], wnR: [22, -44, 10] });
const B_UP_D = W({ at: [26, -2, 34], yaw: 0, pitch: 80, twist: -14, spine: 4, head: -26, hyaw: 8, whL: [85, 23, 8], whR: [83, -23, 8], eL: [-0.6, 0.7, 0.1], eR: [-0.6, -0.7, 0.1],
  wfL: [6, 12, 11], wfR: [-34, -28, 12], fpL: -75, fpR: -70, wfyL: -8, wfyR: -24, wnL: [40, 26, 12], wnR: [-2, -16, 9] });
const B_KNEES = V(OB, { at: [24, -1, 41], pitch: 84, twist: -6, spine: 2, head: -30, whL: [85, 23, 8], whR: [84, -22, 8], wfL: [-6, 15, 11], wfR: [-26, -22, 11], wnL: [30, 22, 10], wnR: [10, -18, 7] });
const B_BASE = V(OB, { at: [23, 0, 45], pitch: 82, spine: 0, head: -34, wfL: [-14, 16, 11], wfR: [-15, -18, 11] });
const B_BACK = V(OB, { at: [21, 0, 46], pitch: 83, spine: 2, head: -36, hyaw: 14, whL: [83, 22, 8], whR: [83, -22, 8] });
const B_WIDE = V(OB, { at: [22, 0, 45], pitch: 85, spine: -4, head: -26, hyaw: -10, whL: [85, 24, 8], whR: [84, -23, 8] });

const A_LEAN = V(A_UP, { at: [5, 6, 50], yaw: -2, pitch: 68, spine: 12, head: -32, whL: [50, 36, 36], wfL: [-34, 42, 13], wfR: [-36, -4, 13] });
// the right leg swings over for the hook and meets a rising hip
const A_SWING = V(A_UP, { at: [6, 5, 54], yaw: -4, roll: -10, pitch: 70, spine: 10, head: -30, hL: armL, hR: hipR, wfL: [-36, 44, 13], wfR: [-32, -38, 30], fpR: -30, wfyR: -50, wnR: [-2, -34, 42] });
const A_OFF = V(A_UP, { at: [-4, 15, 55], yaw: -10, roll: -4, pitch: 62, spine: 16, head: -34, hL: armL, hR: hipR, wfL: [-30, 46, 13], wfR: [-42, 2, 20], fpR: -50, wkR: [0.8, -0.3, -0.5] });
const A_SIDE = V(OA, { at: [-4, 18, 52], yaw: -12, pitch: 64, spine: 18, head: -36, hL: elbow, hR: waist, wfL: [-8, 50, 22], wfyL: 6, wfR: [-40, 36, 11], wnR: [-8, 30, 9] });
const A_RIDE = V(OA, { at: [-7, 21, 53], pitch: 60, spine: 22, head: -34, hL: elbow, hR: waist, wfR: [-41, 32, 11], wnR: [-8, 26, 9] });

export default move({
  id: 'LegsInEntry', name: 'Legs-in entry', from: 'SITOUT_REAR', to: 'LEGS_RIDE', failTo: 'TOP', actor: 'A',
  share: { frame: 24, mode: 'avg', ease: 'inout' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, SR_A, SR_B],
    [4, null, B_SCOOT, { ease: 'out' }],
    [5, A_FOLLOW, null],
    [10, null, B_TWIST],
    [12, A_SAG, null],
    [17, A_PULL, B_DRAGGED, { easeA: 'in' }],
    [22, A_LAP, B_ROCKED, { ease: 'out' }],
  ],
  success: [
    [27, null, B_HIP],
    [28, A_UP, null, { ease: 'in' }],
    [33, null, B_SIDE],
    [34, A_OVER, null],
    [37, null, B_MID],
    [40, A_SPRAWL, B_BELLY, { easeB: 'out' }],
    [46, A_HOOK_R, B_PUSH],
    [52, A_THROW_L, B_FLAT],
    [55, A_OVER_L, null],
    [58, A_IN_L, null],
    [60, null, B_REACH],
    [64, A_HOOKS, null, { ease: 'out' }],
    [72, A_STRETCH, B_STRETCH],
    [80, LR_A, LR_B, { ease: 'out' }],
  ],
  defense: [
    [26, null, B_HIP, { ease: 'out' }],
    [28, A_UP, null, { ease: 'in' }],
    [30, null, B_SIDE],
    [33, null, B_MID_D],
    [34, A_LEAN, null],
    [37, null, B_UP_D],
    [40, A_SWING, null],
    [41, null, B_KNEES],
    [45, A_OFF, B_BASE, { easeB: 'out' }],
    [52, null, B_BACK],
    [54, A_SIDE, null],
    [60, A_RIDE, B_WIDE],
    [70, OA, OB, { ease: 'out' }],
  ],
  marks: { success: [[40, 'Mat'], [46, 'Right leg in'], [58, 'Left leg in'], [64, 'Control']], defense: [[30, 'Turn in'], [40, 'Leg thrown'], [45, 'Base'], [60, 'Control']] },
});
