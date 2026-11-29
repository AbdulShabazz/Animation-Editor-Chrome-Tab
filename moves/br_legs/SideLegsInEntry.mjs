// Side legs-in entry (right) from the sit-out. A kneels behind the seated opponent with the arms around the waist and
// chest. Setup: B plants the feet and lifts the seat to stand; A hangs on the back, chops him back down onto the left
// hip and posts the right foot beside the right hip.
// Success ("Right Legs-In Success", Right Legs Series): B bellies out over the left hip; A drives over the back to the
// right side, throws the right leg over the right thigh, slides the left knee between the thighs, laces the left shin
// under the right shin and locks the figure-four, then lies across the back to the far arm: SIDE_LEGS_RIDE.
// Defense ("Right Legs-In Fail", Reversal Series): B kicks the right leg straight out from under the thrown leg, pulls
// the knees under and builds the base; A is carried on the hips, steps back to the near side and takes the waist: TOP.
import { move, O } from '../../tools/dsl.mjs';
import { OA, OB } from '../../tools/poses_base.mjs';
import { W, V, SR_A, SR_B, SL_A, SL_B } from './poses.mjs';

// ---- grips
const onWristR = SR_B.hR;
const relock = O('spine_02', [8, -12, -5], { name: 'Right hand re-locks under the ribs' });
const farHip = O('pelvis', [-2, 15, 7], { name: 'Left hand on the far hip' });
const onBack = O('spine_03', [-2, -6, 13], { name: 'Right hand on the back' });
const farArm = O('upperarm_l', [-4, 9, 2], { name: 'Right hand reaches the far arm' });
const armL = O('upperarm_l', [0, 4, 6], { name: 'Left hand on the left arm' }), hipR = O('pelvis', [-4, -14, 6], { name: 'Right hand on the hip' });
const waist = O('spine_01', [8, -12, -6], { name: 'Right arm around the waist' }), elbow = O('upperarm_l', [4, 3, -13], { name: 'Left hand on the near arm' });
// the figure-four of SIDE_LEGS_RIDE (pair space)
const FIG4 = { wfL: [-24, -34, 13], wfR: [-48, -19, 22], fpL: -30, fpR: -50, wfyL: -60, wfyR: 0, wkL: [-0.6, 0.3, -0.8], wkR: [-0.2, -0.7, -0.7] };

// ---- setup
const EB = { eL: [0.5, 1, -0.2], eR: [0.5, -1, -0.2] };
// B pulls the heels in and lifts the seat to stand up out of the sit-out
const B_LIFT = V(SR_B, { at: [45, -10, 26], pitch: 14, spine: 28, head: -16, ...EB, wfL: [86, 10, 14], wfR: [88, -28, 14], fpL: 0, fpR: 0 });
const A_HANG = V(SR_A, { at: [5, 12, 41], pitch: 46, spine: 18, head: -40 });
// A chops him back and to the left: the seat drops onto the left hip
const A_CHOP = V(SR_A, { at: [-3, 16, 37], yaw: -6, pitch: 40, spine: 18, head: -40, hR: relock, wfL: [-14, 30, 11], wfR: [-12, 0, 11] });
const B_DROP = V(SR_B, { at: [40, -9, 19], pitch: -6, roll: -4, spine: 32, head: -2, hyaw: -14, ...EB, wfL: [88, 10, 15], wfR: [90, -30, 22], fpL: 10, fpR: 20 });
// A's right foot comes up beside the hip
const A_STEP = V(A_CHOP, { at: [-6, 17, 37], wfR: [0, -24, 22], fpR: -30, wnR: [14, -12, 40] });
// boundary: B tilted on the left hip, the right leg light; A's right foot is posted beside the right hip
const A_READY = V(A_CHOP, { at: [-10, 18, 38], yaw: -10, pitch: 38, wfL: [-20, 32, 11], wfR: [14, -36, 14], fpR: 0, wfyR: -20, wnR: [12, -22, 52] });
const B_TILT = V(SR_B, { at: [36, -7, 19], pitch: -11, roll: -5, spine: 34, stw: -10, head: 4, hyaw: -12, ...EB, wfL: [80, 14, 16], wfR: [84, -24, 28], fpL: 10, fpR: 20 });

// ---- B bellies out over the left hip
const B_HIP = W({ at: [33, -4, 19], yaw: 0, pitch: 22, twist: -32, spine: 26, head: -6, hyaw: -14, whL: [63, 15, 10], eL: [-0.6, 0.7, 0.3], hR: onWristR, eR: [0.3, -1, 0],
  wfL: [74, -6, 13], wfR: [68, -36, 16], fpL: -10, fpR: -10, wfyL: -30, wfyR: -50, wkL: [0.6, -0.6, 0.5], wkR: [0.5, -0.8, 0.4] });
const B_SIDE = W({ at: [30, -4, 18], yaw: 0, pitch: 52, twist: -52, spine: 16, head: -14, hyaw: -10, whL: [74, 18, 8], eL: [-0.7, 0.7, 0.2], whR: [64, -24, 14], eR: [-0.5, -0.7, 0.5],
  wfL: [40, -18, 12], wfR: [14, -60, 14], fpL: -40, fpR: -40, wfyL: -70, wfyR: -100, wnL: [70, -6, 10], wkR: [0.3, -1, 0.1] });
const B_MID = W({ at: [27, -3, 18], yaw: 0, pitch: 68, twist: -36, spine: 10, head: -18, whL: [78, 22, 8], whR: [72, -26, 8], eL: [-0.6, 0.9, 0.1], eR: [-0.5, -0.9, 0.3],
  wfL: [12, 24, 12], wfR: [-10, -56, 13], fpL: -60, fpR: -60, wfyL: 10, wfyR: -60, wnL: [46, 34, 10], wnR: [22, -44, 10] });

// ---- success
const B_BELLY = W({ at: [24, -1, 17], yaw: 0, pitch: 82, twist: -18, spine: 2, head: -22, hyaw: 10, whL: [80, 26, 8], whR: [78, -26, 8], eL: [-0.5, 1, 0.1], eR: [-0.5, -1, 0.2],
  wfL: [-40, 28, 12], wfR: [-34, -42, 13], fpL: -75, fpR: -70, wfyL: 10, wfyR: -30, wnL: [-8, 34, 6], wnR: [2, -38, 6] });
const B_FLAT = V(SL_B, { at: [22, 0, 15], twist: -6, head: -22, hyaw: 0, whL: [76, 26, 9], whR: [76, -28, 9], wfL: [-50, 24, 12], wfR: [-46, -30, 12], fpR: -80, wnL: [-14, 26, 7], wnR: [-14, -30, 7] });
// the lace lifts the right shin
const B_LIFTED = V(SL_B, { head: -24, hyaw: 10, whL: [74, 28, 9], whR: [72, -30, 9], wfR: [-33, -23, 36], fpR: -40, wnR: [-15, -28, 10] });
const B_LOCKED = V(SL_B, { head: -20, hyaw: 26, whL: [72, 30, 9], whR: [74, -30, 9] });
// he posts the far hand and tries to turn the hips up
const B_FIGHT = V(SL_B, { at: [22, 0, 17], twist: -16, spine: -10, head: -6, hyaw: -10, whL: [70, 34, 9], whR: [82, -30, 9] });

const A_UP = V(SR_A, { at: [0, 8, 46], yaw: 2, pitch: 56, spine: 14, head: -36, hR: relock, wfL: [-30, 32, 13], fpL: -50, wkL: [1, 0.3, -0.5], wfR: [-4, -42, 34], fpR: -20, wfyR: -20, wnR: [12, -22, 46] });
const A_OVER = V(A_UP, { at: [5, 2, 48], yaw: 10, pitch: 70, spine: 10, head: -32, hyaw: -10, whL: [46, 34, 36], wfL: [-36, 10, 13], wfR: [-24, -46, 40], wnR: [2, -36, 36] });
// the right leg comes down over the right thigh; the left hand takes the far hip
const A_DROP = V(A_UP, { at: [7, -5, 44], yaw: 20, pitch: 78, spine: 8, head: -30, hyaw: -10, hL: farHip, whR: [40, -34, 26], weR: [0.2, -0.7, 0.7], wfL: [-44, 2, 13], wkL: [0.8, 0.1, -0.6], wfR: [-40, -44, 28], fpR: -40, wfyR: -10, wnR: [-6, -44, 18] });
// clamped: the right knee is outside the thigh, the left knee slides between the thighs
const A_CLAMP = W({ at: [8, -10, 40], yaw: 32, pitch: 80, spine: 8, head: -30, hyaw: -10, hL: farHip, hR: onBack, weR: [0.3, -0.6, 0.7],
  wfL: [-54, 2, 12], fpL: -70, wfyL: 10, wnL: [-20, 4, 9], wfR: [-50, -40, 22], fpR: -50, wfyR: 0, wnR: [-16, -37, 15] });
// the left shin sweeps under the right shin
const A_LACE = V(A_CLAMP, { at: [8, -11, 39], yaw: 36, wfL: [-38, -20, 12], fpL: -40, wfyL: -40, wnL: [-24, 2, 7], wfR: [-50, -34, 22] });
const A_LOCK = V(SL_A, { at: [8, -12, 38], yaw: 42, pitch: 80, head: -32, hyaw: -10, hL: farHip, whR: [56, 18, 38], weR: [0.4, -0.5, 0.8] });
const A_ACROSS = V(SL_A, { at: [8, -12, 37], yaw: 50, pitch: 82, head: -26, hyaw: -30, hL: farHip, hR: farArm, weR: [0.5, -0.5, 0.7] });
const A_PULL = V(SL_A, { at: [9, -11, 38], yaw: 52, pitch: 80, spine: 12, head: -34, hyaw: -10, hL: farHip, hR: farArm });

// ---- defense
const B_MID_D = W({ at: [28, -3, 22], yaw: 0, pitch: 68, twist: -34, spine: 10, head: -20, whL: [80, 22, 8], whR: [74, -26, 8], eL: [-0.6, 0.9, 0.1], eR: [-0.5, -0.9, 0.3],
  wfL: [12, 24, 12], wfR: [-8, -54, 13], fpL: -60, fpR: -60, wfyL: 10, wfyR: -60, wnL: [46, 34, 12], wnR: [22, -44, 10] });
// the right leg kicks straight out and back from under the thrown leg, the hips come up
const B_KICK = W({ at: [26, -2, 32], yaw: 0, pitch: 80, twist: -14, spine: 4, head: -26, hyaw: 8, whL: [85, 23, 8], whR: [83, -23, 8], eL: [-0.6, 0.7, 0.1], eR: [-0.6, -0.7, 0.1],
  wfL: [6, 12, 11], wfR: [-46, -32, 16], fpL: -75, fpR: -60, wfyL: -8, wfyR: -20, wnL: [40, 26, 17], wnR: [-10, -22, 16] });
const B_KNEES = V(OB, { at: [24, -1, 41], pitch: 84, twist: -6, spine: 2, head: -30, whL: [85, 23, 8], whR: [84, -22, 8], wfL: [-6, 15, 11], wfR: [-26, -22, 11], wnL: [30, 22, 10], wnR: [10, -18, 7] });
const B_BASE = V(OB, { at: [23, 0, 45], pitch: 82, spine: 0, head: -34, wfL: [-14, 16, 11], wfR: [-15, -18, 11] });
const B_BACK = V(OB, { at: [21, 0, 46], pitch: 83, spine: 2, head: -36, hyaw: -14, whL: [83, 22, 8], whR: [83, -22, 8] });
const B_WIDE = V(OB, { at: [22, 0, 45], pitch: 85, spine: -4, head: -26, hyaw: 12, whL: [85, 24, 8], whR: [84, -23, 8] });

// the right leg lands on a thigh that is already moving
const A_DROP_D = V(A_UP, { at: [6, -2, 50], yaw: 12, pitch: 72, spine: 10, head: -30, hL: armL, hR: hipR, wfL: [-38, 22, 13], wfR: [-34, -46, 30], fpR: -40, wfyR: -10, wnR: [-2, -42, 26] });
const A_SLIP = V(A_UP, { at: [2, 0, 55], yaw: 4, pitch: 68, spine: 12, head: -32, hL: armL, hR: hipR, wfL: [-36, 26, 13], wfR: [-46, -40, 16], fpR: -50, wfyR: -10, wkR: [0.8, -0.3, -0.5] });
const A_BACK = V(A_UP, { at: [-3, 12, 56], yaw: -8, pitch: 62, spine: 16, head: -34, hL: armL, hR: hipR, wfL: [-30, 44, 13], wfR: [-44, -10, 22], fpR: -50, wkR: [0.8, -0.3, -0.5] });
const A_SIDE = V(OA, { at: [-4, 18, 52], yaw: -12, pitch: 64, spine: 18, head: -36, hL: elbow, hR: waist, wfL: [-8, 50, 22], wfyL: 6, wfR: [-40, 36, 11], wnR: [-8, 30, 9] });
const A_RIDE = V(OA, { at: [-7, 21, 53], pitch: 60, spine: 22, head: -34, hL: elbow, hR: waist, wfR: [-41, 32, 11], wnR: [-8, 26, 9] });

export default move({
  id: 'SideLegsInEntry', name: 'Side legs-in entry', side: 'R', from: 'SITOUT_REAR', to: 'SIDE_LEGS_RIDE', failTo: 'TOP', actor: 'A',
  setup: [
    [0, SR_A, SR_B],
    [4, null, B_LIFT, { ease: 'out' }],
    [6, A_HANG, null],
    [11, A_CHOP, null, { ease: 'in' }],
    [12, null, B_DROP],
    [16, A_STEP, null],
    [20, A_READY, B_TILT, { ease: 'out' }],
  ],
  success: [
    [25, null, B_HIP],
    [26, A_UP, null, { ease: 'in' }],
    [30, null, B_SIDE],
    [31, A_OVER, null],
    [34, null, B_MID],
    [38, A_DROP, B_BELLY, { easeB: 'out' }],
    [44, A_CLAMP, B_FLAT],
    [50, A_LACE, B_LIFTED],
    [56, A_LOCK, B_LOCKED],
    [63, A_ACROSS, null, { ease: 'out' }],
    [70, A_PULL, B_FIGHT],
    [78, SL_A, SL_B, { ease: 'out' }],
  ],
  defense: [
    [24, null, B_HIP, { ease: 'out' }],
    [26, A_UP, null, { ease: 'in' }],
    [28, null, B_SIDE],
    [31, A_OVER, null],
    [32, null, B_MID_D],
    [36, A_DROP_D, null],
    [37, null, B_KICK, { ease: 'out' }],
    [41, A_SLIP, null],
    [42, null, B_KNEES],
    [47, A_BACK, B_BASE, { easeB: 'out' }],
    [54, A_SIDE, B_BACK],
    [60, A_RIDE, B_WIDE],
    [68, OA, OB, { ease: 'out' }],
  ],
  marks: { success: [[38, 'Mat'], [44, 'Right leg in'], [56, 'Figure-four'], [63, 'Control']], defense: [[28, 'Turn in'], [37, 'Leg cleared'], [47, 'Base'], [60, 'Control']] },
});
