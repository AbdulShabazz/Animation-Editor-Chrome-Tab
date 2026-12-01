// Ported from NCWChampionships/Tools/blender/poses.py (lines 237-364), the pose library of the existing clips.
// The eight positions of the game and the mid poses of the 29 existing techniques, unchanged. (From 2026-11-26 to
// 2026-12-01 RA stood 8 cm further to A's left, y 16 instead of 8, to keep the head beside B's back; it is the game's
// again so that clips start and end exactly on the game's REAR idle.) FB0 below is FB as the game's FRONTHEAD idle has it.
// Pair space: x forward, y left, z up; cm at 178 cm height; A at x = -R, B at x = +R.
import { P, D, O, R, rot180 } from './dsl.mjs';

export const STANCE = P();
export const NA = D(STANCE, { base: [-R, 0] });
export const NB = D(STANCE, { base: [R, 0], yaw: 180 });
// TA as the game's TIE idle has it (2026-12-01): the left hand on B's elbow sits near the arm's shortest fold, where the
// default elbow of tools/dsl.mjs (its estimate of B's forearm is a pass behind) pointed in and down, 22.9 cm (female 16.9)
// from the idle's, which points out and up. eL gives that elbow while the hand holds B's elbow (the grip tagged onElbow);
// keys that move the hand elsewhere keep the default. The female hand is a little further out (her arm folds less), and
// the male collar grip 0.3 cm off [9, 2, 5]; both measured on the idles, which [TA, TB] now match within 0.3 cm.
export const TA = P({ base: [-49, -8], pel: [0, 0, 76], pitch: 38, spine: 22, head: -30, hR: O('neck_01', [8.8, 1.8, 5], { bySex: { Female: [9, 2, 5] } }),
  hL: O('lowerarm_r', [0, 0, 1], { bySex: { Female: [1.27, -0.74, 1.48] }, onElbow: true }), fL: [20, 20, 14], fR: [-22, -18, 14],
  eL: { swivel: -57.3, bySex: { Female: -94 }, with: 'onElbow' }, eR: [0.2, -0.9, -0.5] });
export const TB = rot180(TA);
export const SA = P({ base: [-40, -4], pel: [0, 0, 50], pitch: 38, spine: 20, head: -32, hyaw: -10, hL: O('calf_l', [3, 8, 8]), hR: O('calf_l', [4, -6, 2]), fL: [26, 18, 14], fR: [-34, -16, 12], fpR: -70, fyR: 0, kR: [1, -0.1, -0.8] });
export const SB = P({ base: [34, 4], yaw: 180, pel: [-6, 0, 78], pitch: 42, spine: 25, head: -25, hL: O('spine_03', [-4, -14, 12]), hR: O('spine_03', [-4, 14, 12]), fL: [22, 16, 14], fR: [-34, -22, 14] });
export const FA = P({ base: [-64, 0], pel: [0, 0, 58], pitch: 66, spine: 22, head: -40, hL: O('upperarm_r', [4, 6, -8]), hR: O('neck_01', [6, -8, -8]), fL: [-34, 26, 13], fR: [-40, -26, 13], fpL: -40, fpR: -40, kL: [0.4, 0.5, -0.6], kR: [0.4, -0.5, -0.6] });
export const FB = P({ base: [52, 0], yaw: 180, pel: [0, 0, 47], pitch: 80, spine: 14, head: -8, hL: O('calf_r', [8, -4, 6]), hR: O('calf_l', [8, 4, 6]), fL: [-34, 15, 11], fR: [-34, -15, 11], fpL: -75, fpR: -75, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] });
// OB's hands reach 99.6 % of the female arm in the game's idle; reach lets them go that far on the female rig on the first
// and the last key of a clip (the default stop is 98.5 %, which bent her elbows 1.5 cm off the idle; tools/dsl.mjs). The
// male hands are at 97.5 % and unaffected (2026-12-01).
export const OB = P({ base: [22, 0], yaw: 0, pel: [0, 0, 46], pitch: 84, spine: -2, head: -30, hL: [62, 22, 8], hR: [62, -22, 8], fL: [-36, 16, 11], fR: [-36, -16, 11], fpL: -75, fpR: -75, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8], eL: [-0.6, 0.6, 0.1], eR: [-0.6, -0.6, 0.1], reach: { Female: 0.995 } });
export const OA = P({ base: [-6, 20], yaw: -14, pel: [0, 0, 54], pitch: 62, spine: 20, head: -38, hL: O('upperarm_l', [4, 2, -14]), hR: O('spine_01', [8, -13, -8]), fL: [6, 30, 14], fR: [-36, -4, 11], fpR: -75, fyL: 25, kR: [1, 0, -0.8] });
export const KB = P({ base: [22, 0], yaw: 0, pel: [0, 0, 15], pitch: 88, spine: -6, head: -14, hL: [60, 30, 9], hR: [60, -30, 9], fL: [-74, 20, 12], fR: [-74, -20, 12], fpL: -85, fpR: -85, kL: [0.1, 0.3, -1], kR: [0.1, -0.3, -1], eL: [-0.4, 1, 0.1], eR: [-0.4, -1, 0.1] });
export const KA = P({ base: [-2, 18], yaw: -12, pel: [0, 0, 36], pitch: 76, spine: 10, head: -40, hL: O('lowerarm_l', [2, 0, 6]), hR: O('upperarm_r', [-4, -6, 8]), fL: [-52, 34, 12], fR: [-58, -6, 12], fpL: -65, fpR: -65, kL: [0.4, 0.8, -0.6], kR: [0.8, -0.1, -0.8] });
// near fall: B on the back, head toward +X; A across the chest
export const PB = P({ base: [0, 0], yaw: 0, pel: [0, 0, 16], pitch: 86, twist: 180, spine: -4, head: 6, hL: [56, -42, 26], hR: [52, 34, 30], fL: [-44, -20, 14], fR: [-44, 22, 14], fyL: 180, fyR: 180, kL: [-0.2, -0.3, 1], kR: [-0.2, 0.3, 1] });
export const PA = P({ base: [36, 62], yaw: -90, pel: [0, 0, 30], pitch: 80, spine: 10, head: -28, hL: O('neck_01', [6, -8, -2]), hR: O('thigh_r', [-12, -10, 6]), fL: [-58, 26, 12], fR: [-58, -26, 12], fpL: -65, fpR: -65, kL: [0.3, 0.6, -0.7], kR: [0.3, -0.6, -0.7] });
// standing rear control
export const RB = P({ base: [14, 0], yaw: 0, pel: [0, 0, 80], pitch: 24, spine: 18, head: -22, hL: O('lowerarm_l', [2, 4, 2]), hR: O('lowerarm_r', [2, -4, 2]), fL: [16, 20, 14], fR: [-10, -20, 14] });
export const RA = P({ base: [-18, 8], yaw: -6, pel: [0, 0, 70], pitch: 34, spine: 18, head: -24, hyaw: -25, hL: O('spine_01', [17, 3, -2]), hR: O('spine_01', [17, -4, -4]), fL: [14, 24, 14], fR: [-22, -16, 14] });
// FB0: the bottom of FRONTHEAD as the game's idle has it. FB's hands hold A's knees, which are beyond the reach of its
// arms; the editor's grips then pull B's pelvis about 22 cm (female 23 cm) toward A, while the game's idle has B where FB
// is written, with the arms stretched toward the knees. FB0 holds the hands where the idle has them (measured on both
// idles; the female arm is proportionally shorter, so her offsets differ), and solves to the idle within 0.3 cm.
export const FB0 = D(FB, { hL: O('calf_r', [29.3, 0.3, 12.6], { bySex: { Female: [30.94, 0.53, 12.82] } }), hR: O('calf_l', [24, 0.3, 11.3], { bySex: { Female: [25.64, -0.11, 11.55] } }) });
export const STATES = { NEUTRAL: [NA, NB], TIE: [TA, TB], SINGLE: [SA, SB], FRONTHEAD: [FA, FB0], TOP: [OA, OB], BROKEN: [KA, KB], NEARFALL: [PA, PB], REAR: [RA, RB] };
/** Pose pair of a position; swap = roles exchanged (A takes B's pose and place). */
export const state = (n, swap = false) => (swap ? [rot180(STATES[n][1]), rot180(STATES[n][0])] : STATES[n]);

// ---------------------------------------------------------------- mid poses
export const SHOT_A = P({ base: [-30, 0], pel: [0, 0, 46], pitch: 44, spine: 14, head: -40, hL: O('thigh_r', [-2, 8, -18]), hR: O('thigh_l', [-2, -8, -18]), fL: [24, 18, 14], fR: [-46, -14, 12], fpR: -70, kR: [1, -0.1, -0.8] });
export const SHOT_B = P({ base: [40, 0], yaw: 180, pel: [-4, 0, 80], pitch: 34, spine: 20, head: -20, hL: O('spine_03', [0, -14, 14]), hR: O('spine_03', [0, 14, 14]) });
export const DRIVE_A = P({ base: [6, 4], pel: [0, 0, 50], pitch: 56, spine: 10, head: -36, hL: O('thigh_r', [0, 8, -14]), hR: O('thigh_l', [0, -8, -14]), fL: [14, 20, 14], fR: [-46, -14, 13], fpR: -35 });
export const FALL_B = P({ base: [52, 0], yaw: 180, pel: [-8, 0, 40], pitch: -46, spine: 34, head: 20, hL: [10, 40, 40], hR: [10, -40, 40], fL: [44, 22, 26], fR: [44, -22, 26], fpL: 20, fpR: 20 });
export const FALL_B2 = P({ base: [40, 0], yaw: 90, pel: [0, 0, 24], pitch: 64, twist: -70, spine: 12, head: 0, hL: [44, 20, 12], hR: [50, -20, 22], fL: [-48, 18, 14], fR: [-40, -18, 14], fpL: -50, fpR: -50 });
export const CLIMB_A = P({ base: [-6, 16], yaw: -8, pel: [0, 0, 46], pitch: 68, spine: 14, head: -36, hL: O('spine_01', [0, 8, 4]), hR: O('spine_01', [0, -8, 4]), fL: [-20, 26, 13], fR: [-44, -8, 12], fpL: -50, fpR: -70 });
export const SPRAWL_B = P({ base: [66, 0], yaw: 180, pel: [-4, 0, 46], pitch: 66, spine: 10, head: -30, hL: O('upperarm_r', [0, 4, 4]), hR: O('upperarm_l', [0, -4, 4]), fL: [-52, 28, 13], fR: [-52, -28, 13], fpL: -45, fpR: -45, kL: [0.2, 0.4, -0.8], kR: [0.2, -0.4, -0.8] });
export const SPRAWLED_A = P({ base: [-46, 0], pel: [0, 0, 44], pitch: 74, spine: 12, head: -12, hL: O('thigh_r', [-4, 6, -8]), hR: O('thigh_l', [-4, -6, -8]), fL: [-32, 15, 11], fR: [-38, -15, 11], fpL: -75, fpR: -75, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] });
export const SNAP_A = P({ base: [-58, 0], pel: [0, 0, 68], pitch: 50, spine: 24, head: -30, hL: O('upperarm_r', [2, 4, 4]), hR: O('neck_01', [6, 0, 8]), fL: [-10, 22, 14], fR: [-34, -20, 14] });
export const SNAP_B = P({ base: [46, 0], yaw: 180, pel: [0, 0, 60], pitch: 68, spine: 26, head: 4, hL: [50, 18, 30], hR: [50, -18, 30], fL: [18, 18, 14], fR: [-26, -18, 14], fpR: -30 });
export const DUCK_A = P({ base: [-18, 16], yaw: -22, pel: [0, 0, 56], pitch: 40, spine: 22, head: -16, hyaw: -20, hL: O('spine_02', [4, 14, 2]), hR: O('upperarm_l', [0, -2, 6]), fL: [26, 18, 14], fR: [-24, -16, 14] });
export const DUCK_B = P({ base: [40, 0], yaw: 150, pel: [0, 0, 78], pitch: 40, spine: 20, head: -20, hL: [40, 26, 100], hR: [34, -18, 96] });
export const TURN_B = P({ base: [24, 0], yaw: 60, pel: [0, 0, 78], pitch: 28, spine: 20, head: -20, hL: [36, 24, 96], hR: [36, -20, 90] });
export const TAP_A = P({ base: [-20, 6], yaw: -8, pel: [0, 0, 60], pitch: 44, spine: 12, head: -30, hL: O('upperarm_r', [4, 6, -4]), hR: O('calf_l', [0, -4, 10]), fL: [26, 18, 14], fR: [-34, -16, 14] });
export const TAP_B = P({ base: [46, 0], yaw: 190, pel: [-4, 0, 68], pitch: -14, roll: -16, spine: 30, head: 0, hL: [26, 34, 90], hR: O('upperarm_l', [0, 4, 8]), fL: [30, 16, 26], fR: [-18, -20, 14] });
export const LOCK_A = P({ base: [-26, 0], pel: [0, 0, 72], pitch: 14, spine: 20, head: -10, hL: O('spine_02', [14, 5, 0]), hR: O('spine_01', [14, -4, 4]), fL: [22, 20, 14], fR: [-24, -18, 14] });
export const LOCK_B = P({ base: [20, 0], yaw: 180, pel: [0, 0, 80], pitch: 2, spine: 14, head: -6, hL: O('spine_03', [-10, -12, 12]), hR: O('spine_03', [-10, 12, 12]) });
export const LIFT_B = P({ base: [30, 4], yaw: 200, pel: [0, 0, 96], pitch: -30, roll: 24, spine: 24, head: 10, hL: O('spine_03', [-6, -12, 14]), hR: [20, -40, 110], fL: [34, 16, 40], fR: [26, -20, 30], fpL: -20, fpR: -20 });
export const LIFT_A = P({ base: [-18, 0], pel: [0, 0, 84], pitch: -4, spine: 6, stw: -20, head: -4, hL: O('spine_02', [12, 5, 0]), hR: O('spine_01', [12, -4, 4]), fL: [18, 22, 14], fR: [-22, -20, 14] });
export const ARM_A = P({ base: [-6, -8], yaw: 110, pel: [0, 0, 62], pitch: 52, spine: 24, stw: 20, head: 0, hL: O('upperarm_r', [0, 0, -6]), hR: O('lowerarm_r', [0, 0, 0]), fL: [14, 18, 14], fR: [-14, -18, 14] });
export const ARM_B = P({ base: [14, 6], yaw: 180, pel: [0, 0, 92], pitch: 70, spine: 24, head: 10, hL: [30, 30, 80], hR: O('spine_03', [0, 0, 6]), fL: [-38, 18, 70], fR: [-34, -18, 60], fpL: -60, fpR: -60 });
export const PIPE_A = P({ base: [-48, 14], yaw: -34, pel: [0, 0, 54], pitch: 42, spine: 20, head: -24, hL: O('calf_l', [3, 8, 6]), hR: O('calf_l', [3, -6, 0]), fL: [-14, 24, 14], fR: [-30, -22, 14] });
export const PIPE_B = P({ base: [20, 6], yaw: 170, pel: [0, 0, 52], pitch: 20, roll: 16, spine: 26, head: -10, hL: O('spine_03', [0, -10, 12]), hR: [20, -36, 30], fL: [40, 14, 36], fR: [-6, -24, 14] });
export const GO_A = P({ base: [6, 58], yaw: -62, pel: [0, 0, 52], pitch: 62, spine: 20, head: -34, hL: O('spine_02', [0, 6, 10]), hR: O('neck_01', [0, 8, 4]), fL: [-14, 26, 13], fR: [-34, -16, 12], fpL: -30, fpR: -65 });
export const GO_B = D(FB, { yaw: 150, base: [44, 0] });
export const GO_A2 = P({ base: [40, 46], yaw: -120, pel: [0, 0, 52], pitch: 62, spine: 18, head: -34, hL: O('spine_01', [0, 6, 8]), hR: O('spine_02', [0, 10, 8]), fL: [-12, 26, 13], fR: [-36, -14, 12], fpL: -30, fpR: -65 });
export const GO_B2 = D(OB, { base: [30, 0], yaw: 90 });
export const CRADLE_A = P({ base: [8, 48], yaw: -60, pel: [0, 0, 44], pitch: 72, spine: 24, head: -18, hL: O('neck_01', [4, -4, -4]), hR: O('calf_l', [-4, 4, -4]), fL: [-28, 26, 12], fR: [-44, -18, 12], fpL: -60, fpR: -65 });
export const CRADLE_B = P({ base: [16, 0], yaw: 20, pel: [0, 0, 30], pitch: 80, twist: 80, spine: 70, head: 24, hL: [50, 24, 22], hR: [50, -10, 30], fL: [4, -14, 30], fR: [-34, 16, 14] });
export const BREAK_A = P({ base: [-12, 16], yaw: -10, pel: [0, 0, 48], pitch: 70, spine: 12, head: -34, hL: O('lowerarm_l', [2, 0, 4]), hR: O('spine_01', [4, -12, -6]), fL: [-20, 30, 13], fR: [-46, -4, 12], fpL: -40, fpR: -70 });
export const BREAK_B = P({ base: [22, 0], pel: [0, 0, 30], pitch: 90, roll: 10, spine: -2, head: -20, hL: [44, 18, 12], hR: [62, -26, 8], fL: [-52, 18, 11], fR: [-48, -18, 11], fpL: -80, fpR: -80, kL: [1, 0.3, -0.8], kR: [1, -0.3, -0.8] });
export const TILT_A = P({ base: [0, 40], yaw: -50, pel: [0, 0, 34], pitch: 66, twist: 30, spine: 16, head: -20, hL: O('lowerarm_l', [0, 0, 4]), hR: O('spine_01', [0, 6, 6]), fL: [-40, 26, 12], fR: [-46, -16, 12], fpL: -60, fpR: -60 });
export const TILT_B = P({ base: [12, 0], yaw: 8, pel: [0, 0, 28], pitch: 86, twist: 100, spine: 10, head: 8, hL: [54, 24, 34], hR: [50, -20, 26], fL: [-44, -8, 20], fR: [-40, 18, 14] });
export const HALF_A = P({ base: [20, 44], yaw: -50, pel: [0, 0, 36], pitch: 74, spine: 14, head: -30, hL: O('neck_01', [4, 2, 6]), hR: O('upperarm_r', [-2, 4, 2]), fL: [-52, 28, 12], fR: [-52, -20, 12], fpL: -60, fpR: -60 });
export const HALF_B = P({ base: [12, 0], pel: [0, 0, 20], pitch: 86, twist: 86, spine: 6, head: 8, hL: [60, 26, 30], hR: [54, -26, 22], fL: [-60, -4, 18], fR: [-56, 16, 14] });
export const PIN_A = D(PA, { pel: [8, 0, 26], pitch: 86, head: -18 });
export const PIN_B = D(PB, { pel: [0, 0, 13], spine: 0, hL: [50, -60, 12], hR: [50, 60, 12] });
export const BRIDGE_B = P({ base: [0, 0], pel: [0, 0, 34], pitch: 72, twist: 150, roll: -10, spine: -30, head: -20, hL: [50, -34, 34], hR: [50, 30, 34], fL: [-34, -22, 14], fR: [-34, 22, 14], fyL: 180, fyR: 180, kL: [-0.2, -0.3, 1], kR: [-0.2, 0.3, 1] });
export const BRIDGE_A = D(PA, { pel: [-4, 0, 38], pitch: 70 });
export const TURN_B2 = P({ base: [12, 0], pel: [0, 0, 20], pitch: 86, twist: 90, spine: 6, head: 0, hL: [60, 10, 24], hR: [52, -24, 16], fL: [-60, -6, 18], fR: [-56, 16, 14] });
export const UP_B1 = P({ base: [22, 0], pel: [0, 0, 58], pitch: 40, spine: 14, head: -30, hL: O('lowerarm_l', [2, 2, 2]), hR: [34, -20, 60], fL: [24, 18, 14], fR: [-30, -16, 12], fpR: -70, kR: [1, -0.1, -0.8] });
export const UP_A1 = P({ base: [-12, 12], yaw: -8, pel: [0, 0, 58], pitch: 44, spine: 20, head: -26, hL: O('spine_01', [15, 4, 0]), hR: O('spine_01', [15, -6, -2]), fL: [16, 26, 14], fR: [-30, -10, 12], fpR: -60 });
export const SIT_B = P({ base: [40, -14], yaw: 20, pel: [0, 0, 18], pitch: -6, spine: 34, head: -6, hL: O('lowerarm_l', [0, 0, 2]), hR: [-20, -34, 10], fL: [58, 16, 14], fR: [50, -22, 14] });
export const SIT_A = P({ base: [-6, 14], yaw: -10, pel: [0, 0, 48], pitch: 64, spine: 18, head: -30, hL: O('spine_02', [6, 10, 0]), hR: O('spine_01', [10, -6, 0]), fL: [-10, 28, 13], fR: [-40, -8, 12], fpR: -70 });
export const SW_B = P({ base: [6, -34], yaw: 50, pel: [0, 0, 30], pitch: 40, spine: 30, head: -20, hL: O('thigh_r', [0, -4, 6]), hR: O('spine_02', [0, -4, 10]), fL: [30, 20, 14], fR: [-34, -16, 12], fpR: -60 });
export const SW_A = P({ base: [16, 4], yaw: -4, pel: [0, 0, 40], pitch: 80, spine: 6, head: -10, hL: [54, 22, 9], hR: [50, -22, 9], fL: [-40, 18, 11], fR: [-44, -14, 11], fpL: -75, fpR: -75, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] });
export const GRAN_B = P({ base: [40, -40], yaw: -60, pel: [0, 0, 48], pitch: 150, spine: 70, head: 40, hL: [44, 24, 14], hR: [44, -20, 14], fL: [-10, 20, 80], fR: [-20, -20, 86], fpL: -30, fpR: -30 });
export const GRAN_A = P({ base: [-16, 10], yaw: -10, pel: [0, 0, 52], pitch: 58, spine: 18, head: -30, hL: [46, 12, 30], hR: [46, -20, 26], fL: [8, 26, 14], fR: [-34, -8, 12], fpR: -70 });
export const BASE_B = D(BREAK_B, { pel: [0, 0, 36], roll: -6 });
export const BASE_A = D(BREAK_A, { pel: [0, 0, 50] });
export const RET_A = P({ base: [-14, 10], yaw: -8, pel: [0, 0, 80], pitch: 6, spine: 6, head: -10, hL: O('spine_01', [15, 4, 0]), hR: O('spine_01', [15, -4, -2]), fL: [14, 24, 14], fR: [-20, -18, 14] });
export const RET_B = P({ base: [22, -6], yaw: 0, pel: [0, 0, 100], pitch: 56, roll: 22, spine: 14, head: -10, hL: [46, 24, 70], hR: [46, -20, 60], fL: [-16, 18, 44], fR: [-24, -18, 36], fpL: -40, fpR: -40 });
export const HF_B = P({ base: [44, -4], yaw: 70, pel: [0, 0, 78], pitch: 26, spine: 18, head: -20, hL: O('hand_l', [0, 0, 0]), hR: [30, -20, 96] });
export const HF_A = P({ base: [-28, 6], yaw: -4, pel: [0, 0, 70], pitch: 36, spine: 20, head: -26, hL: [44, 10, 84], hR: [44, -12, 84] });
export const POST_B = P({ base: [56, 0], yaw: 180, pel: [0, 0, 62], pitch: 44, spine: 12, head: -40, hL: O('upperarm_r', [0, -4, -4]), hR: O('upperarm_l', [0, 4, -4]), fL: [20, 18, 14], fR: [-26, -16, 12], fpR: -65 });
export const POST_A = P({ base: [-60, 0], pel: [0, 0, 66], pitch: 44, spine: 20, head: -34, hL: O('upperarm_r', [0, 4, 4]), hR: O('upperarm_l', [0, -4, 4]), fL: [10, 20, 14], fR: [-28, -20, 14] });
export const REACH_A = D(STANCE, { base: [-46, -4], pel: [2, 0, 74], hR: O('neck_01', [6, 0, 4]), hL: O('lowerarm_r', [0, 0, 1]) });
export const REACH_B = D(STANCE, { base: [46, 4], yaw: 180, pel: [0, 0, 76], hR: [40, -18, 96], hL: [38, 18, 92] });
