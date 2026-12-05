// Slide-by (right): from the collar tie A drives into B; when B drives back, A lets the pressure go, pulls B's
// left elbow across with the left hand and the head past with the collar, and slides outside B's left arm.
// Follow-through: B is carried past, A steps behind the left hip and locks the waist (REAR).
// Defense: B drops the elbow to the ribs, steps the lead leg back to square the hips and pivots to face; TIE.
// Calmed 2026-12-03 (A's rear heel stays down at the boundary: no extra half step, at most three steps per wrestler).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, RA, RB } from '../../tools/poses_base.mjs';
import { G, TIE_A, TIE_B, REAR_A, REAR_B, NECK_A, BICEPS_A, BICEPS_B, LOCK_L, LOCK_R, GRAB_L, GRAB_R } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

const AL = TIE_A.L, AR = TIE_A.R, BL = TIE_B.L, BR = TIE_B.R;
const NECK = NECK_A, ELBOW = O('lowerarm_l', [-2, 1, 0], { name: 'Left hand cups the left elbow' });
const BLADE = O('spine_03', [-3, -12, 10], { name: 'Right hand on the left shoulder blade' });
const AR2 = [-46, -42, 14];                       // A's right foot stepped outside B's lead foot

export default liftToes(move({
  id: 'SlideBy', name: 'Slide-by', side: 'R', from: 'TIE', to: 'REAR', failTo: 'TIE', actor: 'A',
  share: { frame: 13, mode: 'avg', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: tieStart([
    [0, TA, TB],
    // A drives into the collar; B is stood up and gives ground (both re-pummel to the biceps as they move)
    [4, D(TA, { pel: [5, 0, 77], pitch: 33, spine: 19, head: -30, hL: BICEPS_A }), null, { ease: 'out' }],
    [5, null, D(TB, { pel: [-5, 0, 78], pitch: 30, spine: 18, head: -30, hL: BICEPS_B })],
    // B answers by driving back in, weight over the lead foot, rear heel off the mat
    [8, D(TA, { pel: [-3, 0, 75], pitch: 40, spine: 24, head: -30, hL: BICEPS_A }), null],
    [9, null, D(TB, { pel: [3, 0, 74], pitch: 42, spine: 26, head: -30, fpR: -18, hL: BICEPS_B }), { ease: 'out' }],
    // boundary: A stops resisting and gives the angle; the left hand has crossed to B's left elbow, B is falling in
    [12, G({ base: [-55, -17], yaw: 3, pel: [0, 0, 71], pitch: 44, spine: 24, stw: -8, head: -28, hyaw: -6, hL: ELBOW, hR: NECK, FL: AL, FR: AR }, TA),
         D(TB, { pel: [3, 0, 74], pitch: 43, spine: 26, head: -30, fpR: -25, hL: O('upperarm_r', [5, 2, -8]), eL: [0.3, 0.2, -1] })],
  ]),
  success: [
    // the elbow is popped up and across; A's head slips outside the arm, which falls over A's neck and back
    [14, G({ base: [-48, -25], yaw: 4, pel: [0, 0, 67], pitch: 47, spine: 24, stw: -10, head: -26, hyaw: 4, hL: ELBOW, hR: BLADE, FL: AL, FR: [-66, -30, 20], fpR: -20 }, TA),
         G({ base: [45, 6], yaw: 172, pel: [4, 0, 74], pitch: 41, spine: 26, stw: -8, head: -26, hyaw: 10, HL: [4, -8, 115], eL: [0.3, 0.5, 0.8], HR: [-8, 6, 102], FL: BL, FR: BR, fpR: -30 }, TB)],
    [16, G({ base: [-42, -27], yaw: 6, pel: [0, 0, 66], pitch: 46, spine: 24, stw: -10, head: -24, hyaw: 12, hL: O('thigh_l', [-8, -2, 4]), hR: BLADE, FL: AL, FR: [-58, -40, 22], fpR: -20 }, TA),
         G({ base: [42, 4], yaw: 162, pel: [4, 0, 73], pitch: 45, spine: 26, stw: -16, head: -20, hyaw: 22, HL: [-26, 0, 104], eL: [0.3, 0.5, 0.8], HR: [0, 20, 100], FL: BL, FR: BR, fpR: -35 }, TB), { ease: 'out' }],
    // B falls past: the lead foot has to step across to catch the weight; A's collar hand slides down the back
    [20, G({ base: [-34, -22], yaw: 10, pel: [0, 0, 66], pitch: 42, spine: 22, stw: -6, head: -22, hyaw: 16, hL: O('thigh_l', [-8, -2, 4]), hR: O('spine_02', [7, -10, 6]), FL: AL, FR: AR2 }, TA),
         G({ base: [35, -2], yaw: 125, pel: [2, 0, 73], pitch: 46, spine: 24, stw: -12, head: -18, hyaw: 26, HL: [6, 40, 72], HR: [46, 60, 90], FL: [27, 4, 22], YL: 110, FR: BR, fpR: -45 }, TB)],
    // A's chest is on the left hip, right hand to the far hip; B swings the trailing leg round to stay on the feet
    [25, G({ base: [-27, -14], yaw: 6, pel: [0, 0, 66], pitch: 40, spine: 22, head: -22, hyaw: 10, hL: O('spine_01', [4, 16, -2]), hR: O('thigh_r', [2, -6, 6]), FL: [-16, 22, 22], FR: AR2 }, TA),
         G({ base: [28, -5], yaw: 75, pel: [0, 0, 75], pitch: 40, spine: 22, stw: -6, head: -20, hyaw: 20, HL: [34, 40, 78], HR: [66, 22, 88], FL: REAR_B.L, YL: 40, FR: [56, -14, 24], YR: 60 }, TB)],
    [30, G({ base: [-22, -4], yaw: 0, pel: [0, 0, 68], pitch: 38, spine: 20, head: -24, hyaw: -10, hL: O('spine_01', [14, 9, -2]), hR: O('spine_01', [12, -12, -2]), FL: REAR_A.L, FR: AR2, fpR: -20 }, RA),
         G({ base: [20, -3], yaw: 30, pel: [0, 0, 77], pitch: 33, spine: 20, head: -20, hyaw: 10, HL: [40, 30, 86], HR: [44, -8, 88], FL: REAR_B.L, YL: 12, FR: REAR_B.R, YR: 10 }, TB)],
    // B straightens and fights the hands; A closes the lock and settles behind
    [36, G({ base: [-22, 10], yaw: -8, pel: [0, 0, 69], pitch: 33, spine: 16, hL: LOCK_L, hR: LOCK_R, FL: REAR_A.L, FR: [-44, -14, 20] }, RA),
         D(RB, { base: [15, -1], yaw: 8, pel: [0, 0, 78], pitch: 28, spine: 20, head: -22, hL: GRAB_L, hR: GRAB_R })],
    [42, RA, RB, { ease: 'out' }],
  ],
  defense: [
    // B rips the elbow down to the ribs and sits the hips back as the lead foot comes off the mat; A's pull finds nothing
    [15, G({ base: [-44, -20], yaw: 8, pel: [0, 0, 69], pitch: 44, spine: 24, stw: -8, head: -26, hyaw: 6, HL: [6, -16, 86], hR: NECK, FL: AL, FR: [-60, -40, 20], fpR: -20 }, TA),
         G({ base: [47, 8], yaw: 184, pel: [-7, 0, 71], pitch: 45, spine: 24, head: -32, hyaw: -8, HL: [13, -15, 80], eL: [-0.8, 0.2, -0.5], hR: O('neck_01', [-9, -2, 5]), FL: [38, -16, 20], FR: BR }, TB), { easeB: 'out' }],
    // B has stepped the lead leg back, hips square to the new angle, forearm posted in A's shoulder; A is stood up
    [20, G({ base: [-46, -26], yaw: 12, pel: [0, 0, 73], pitch: 36, spine: 22, head: -30, hL: BICEPS_A, hR: NECK, FL: AL, FR: [-57, -45, 14] }, TA),
         G({ base: [47, 8], yaw: 192, pel: [-4, 0, 73], pitch: 37, spine: 22, head: -32, hyaw: -6, hL: O('upperarm_r', [8, 2, -4]), hR: O('neck_01', [-9, -4, 5]), FL: [45, -19, 14], YL: 206, FR: BR, YR: 180 }, TB)],
    // A gives the angle up and both circle back to the tie
    [27, G({ base: [-52, -13], yaw: 3, pel: [0, 0, 75], pitch: 38, hL: BICEPS_A, hR: NECK, FL: AL, FR: [-66, -36, 20] }, TA),
         G({ base: [52, 9], yaw: 183, pel: [0, 0, 75], pitch: 38, hL: BICEPS_B, FL: [37, -16, 20], YL: 198, FR: BR }, TB)],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [31, TA_TIED, null, { easeA: 'out' }],
    [34, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }],
  ],
  marks: { success: [[14, 'Elbow across'], [25, 'Behind']], defense: [[15, 'Elbow down']] },
}));
