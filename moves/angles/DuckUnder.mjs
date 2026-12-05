// Duck-under (right): from the collar tie A snaps the head; as B pulls the posture back up A's right hand leaves
// the neck and lifts B's left elbow, A changes level and ducks the head under that arm.
// Follow-through: A comes up behind the left hip while B, late on the elbow, hops away and is turned; REAR.
// Defense: B drops the elbow and whizzers with the hips back, A is stuck under the arm and has to back out; TIE.
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, RA, RB } from '../../tools/poses_base.mjs';
import { G, TIE_A, TIE_B, REAR_A, REAR_B, BICEPS_A, BICEPS_B, COLLAR_A, COLLAR_B, LOCK_L, LOCK_R, GRAB_L, GRAB_R } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { TA_TIED, TA_SEAT } from '../_tietail.mjs';   // the settle into TIE (2026-12-04)
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

const AL = TIE_A.L, AR = TIE_A.R, BL = TIE_B.L, BR = TIE_B.R;
const LIFT = O('lowerarm_l', [-1, 0, -4], { name: 'Right hand lifts the left elbow' });
const HIP = O('thigh_l', [-8, -2, 4], { name: 'Left hand on the near hip' });
const WHIZ = O('spine_03', [8, -11, -4], { name: 'Whizzer: left arm over the right shoulder' });
const AR2 = [-42, -42, 14];                       // A's right foot stepped up outside B's lead foot

export default liftToes(move({
  id: 'DuckUnder', name: 'Duck-under', side: 'R', from: 'TIE', to: 'REAR', failTo: 'TIE', actor: 'A',
  setup: tieStart([
    [0, TA, TB],
    // A snaps down on the collar; B braces and pulls the head and chest back up, elbows riding high
    [3, D(TA, { pel: [-5, 0, 75], pitch: 41, spine: 26, head: -28, hL: BICEPS_A }), null, { ease: 'inout' }],
    [5, null, D(TB, { pel: [0, 0, 74], pitch: 42, spine: 28, head: -24, hL: BICEPS_B })],
    [8, null, D(TB, { pel: [-3, 0, 79], pitch: 30, spine: 18, head: -40, hL: O('upperarm_r', [6, 4, 6]), eL: [0.3, 0.6, 0.7] }), { ease: 'out' }],
    // boundary: the right hand is under the elbow and driving it up, the level has dropped, the right foot is coming up outside
    [10, G({ base: [-44, -17], yaw: 4, pel: [0, 0, 63], pitch: 48, spine: 22, head: -34, hyaw: 6, hL: BICEPS_A, hR: LIFT, FL: AL, FR: [-60, -36, 20], fpR: -20 }, TA),
         D(TB, { pel: [-3, 0, 79], pitch: 31, spine: 18, head: -36, hyaw: 10, hL: O('upperarm_r', [6, 4, 10]), eL: [0.3, 0.6, 0.8], hR: O('upperarm_l', [0, 2, 8]) })],
  ]),
  success: [
    // the head goes under the armpit and out the back; B stamps the elbow down too late and it lands on A's back
    [13, G({ base: [-32, -25], yaw: 8, pel: [0, 0, 58], pitch: 52, spine: 20, head: -24, hyaw: 14, hL: HIP, hR: O('upperarm_l', [10, -4, -8], { name: 'Right hand behind the left shoulder' }), FL: AL, FR: AR2 }, TA),
         G({ base: [48, 7], yaw: 172, pel: [-2, 0, 77], pitch: 34, spine: 22, stw: -8, head: -26, hyaw: 26, HL: [0, -14, 96], eL: [0.2, 0.7, 0.4], HR: [-12, 10, 96], FL: BL, FR: BR }, TB), { easeA: 'in' }],
    // A stands up into the left hip with the right arm round the waist; B hops the lead foot away and looks back for the head
    [17, G({ base: [-27, -23], yaw: 10, pel: [0, 0, 65], pitch: 44, spine: 20, head: -24, hyaw: 14, hL: HIP, hR: O('spine_02', [7, -10, 6]), FL: AL, FR: AR2 }, TA),
         G({ base: [40, 2], yaw: 140, pel: [0, 0, 76], pitch: 38, spine: 22, stw: -10, head: -18, hyaw: 34, HL: [8, 22, 86], HR: [36, 54, 96], FL: [27, 2, 22], YL: 124, FR: BR, fpR: -40 }, TB), { easeA: 'out' }],
    [22, G({ base: [-24, -14], yaw: 5, pel: [0, 0, 66], pitch: 40, spine: 20, head: -22, hyaw: 8, hL: O('spine_01', [4, 16, -2]), hR: O('thigh_r', [2, -6, 6]), FL: [-12, 24, 22], FR: AR2 }, TA),
         G({ base: [31, -4], yaw: 88, pel: [0, 0, 76], pitch: 38, spine: 22, stw: -6, head: -20, hyaw: 30, HL: [30, 34, 80], HR: [62, 20, 92], FL: REAR_B.L, YL: 44, FR: [58, -12, 24], YR: 70 }, TB)],
    // B gets the trailing foot down and tries to square the hips away; A follows the hips and closes the lock
    [27, G({ base: [-22, -4], yaw: 0, pel: [0, 0, 68], pitch: 38, spine: 20, head: -24, hyaw: -10, hL: O('spine_01', [14, 9, -2]), hR: O('spine_01', [12, -12, -2]), FL: REAR_A.L, FR: AR2, fpR: -20 }, RA),
         G({ base: [22, -3], yaw: 38, pel: [0, 0, 77], pitch: 32, spine: 20, head: -20, hyaw: 20, HL: [42, 30, 84], HR: [46, -6, 86], FL: REAR_B.L, YL: 12, FR: REAR_B.R, YR: 14 }, TB)],
    [32, G({ base: [-22, 10], yaw: -8, pel: [0, 0, 69], pitch: 33, spine: 16, hL: LOCK_L, hR: LOCK_R, FL: REAR_A.L, FR: [-44, -14, 20] }, RA),
         D(RB, { base: [16, -1], yaw: 10, pel: [0, 0, 77], pitch: 30, spine: 20, head: -24, hL: GRAB_L, hR: GRAB_R })],
    [38, RA, RB, { ease: 'out' }],
  ],
  defense: [
    // B stamps the elbow down over A's shoulder (whizzer) and throws the hips back; the head is caught under the arm
    [13, G({ base: [-34, -23], yaw: 8, pel: [0, 0, 58], pitch: 52, spine: 22, head: -20, hyaw: 10, hL: HIP, HR: [26, -8, 82], FL: AL, FR: AR2 }, TA),
         G({ base: [50, 7], yaw: 174, pel: [-6, 0, 71], pitch: 46, spine: 26, stw: -6, head: -24, hyaw: 24, hL: WHIZ, eL: [0, 1, 0.3], hR: O('upperarm_l', [2, 2, 6]), FL: [40, -14, 20], FR: BR }, TB), { easeB: 'out' }],
    // B's weight comes down through the whizzer, lead leg back; A is bent double and cannot come up
    [18, G({ base: [-37, -21], yaw: 6, pel: [0, 0, 56], pitch: 60, spine: 26, head: -8, hyaw: 6, HL: [36, -8, 60], HR: [24, -18, 66], FL: AL, FR: AR2 }, TA),
         G({ base: [52, 6], yaw: 172, pel: [-10, 0, 65], pitch: 54, spine: 26, stw: -6, head: -20, hyaw: 20, hL: WHIZ, eL: [0, 1, 0.3], hR: O('upperarm_l', [2, 2, 6]), FL: [48, -18, 14], YL: 196, FR: BR }, TB)],
    // A posts on the hip, pulls the head out backwards and steps away; B lets the whizzer go and squares up
    [25, G({ base: [-46, -15], yaw: 4, pel: [0, 0, 65], pitch: 48, spine: 24, head: -22, HL: [8, 6, 80], HR: [10, -22, 84], FL: AL, FR: [-62, -36, 20] }, TA),
         G({ base: [52, 7], yaw: 178, pel: [-5, 0, 71], pitch: 44, spine: 24, head: -28, hyaw: 8, HL: [20, -20, 84], HR: [16, 16, 90], FL: [48, -18, 14], YL: 196, FR: BR }, TB)],
    [32, G({ base: [-52, -9], yaw: 1, pel: [0, 0, 75], pitch: 38, hL: BICEPS_A, hR: COLLAR_A, FL: AL, FR: AR }, TA),
         G({ base: [52, 8], yaw: 180, pel: [0, 0, 75], pitch: 38, hL: BICEPS_B, hR: COLLAR_B, FL: [38, -15, 20], YL: 192, FR: BR }, TB)],
    // A is in the tie a few frames early, the left hand on the place of the elbow grip; the last key closes the grips in
    // place while A holds still and B settles (moves/_tietail.mjs, 2026-12-04)
    [36, TA_TIED, null, { easeA: 'out' }],
    [39, TA_SEAT, TB, { ease: 'out', easeA: 'hold', reseat: true }],
  ],
  marks: { success: [[13, 'Head under'], [22, 'Behind']], defense: [[13, 'Whizzer']] },
}));
