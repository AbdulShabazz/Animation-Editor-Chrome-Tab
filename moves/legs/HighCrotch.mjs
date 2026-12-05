// High crotch (right): from the collar tie A drops the collar hand to B's left elbow and pops it up, ducks under it
// with the head outside B's left hip, the right arm hooked behind the thigh deep in the crotch and the left hand
// across to the far hip; he lifts the hip, back-steps to turn the corner and B is spun down to his hands (TOP).
// Defense: B drops a whizzer on the right arm, sprawls the leg back and squares his hips; A has to back out, and both
// step back to neutral.
// Calmed 2026-12-03 (one settle key into TOP and a hold, no dip of the hips; one step per foot back to neutral; see
// CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, NA, NB, OA, OB } from '../../tools/poses_base.mjs';
import { W, toW } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

const ta = toW(TA), tb = toW(TB), oa = toW(OA), ob = toW(OB);
const AL0 = [-29, 12], AR0 = [-71, -26], BL0 = [29, -12], BR0 = [71, 26];        // tie feet
const AL = [6, -8], AR = [16, -54];                                               // A after the penetration step and the outside step
const pop = O('lowerarm_l', [0, 0, -3], { name: 'Right hand under the elbow', blendOut: 2 });
const crotch = O('thigh_l', [6, 2, -10], { name: 'Right arm behind the thigh, deep in the crotch' }), farHip = O('thigh_r', [-6, 10, 0], { name: 'Left hand on the far hip' });
const whiz = O('upperarm_r', [-8, 6, -4], { name: 'Whizzer over the right arm' }), nearSh = O('upperarm_l', [-2, 2, 8], { name: 'Right hand on the near shoulder' });
const hipL = O('thigh_l', [-8, -2, 8], { name: 'Left hand on the near hip' });
const onBack = O('spine_03', [-4, -8, 14], { name: 'Left arm over the back' });

export default liftToes(move({
  id: 'HighCrotch', name: 'High crotch', side: 'R', from: 'TIE', to: 'TOP', failTo: 'NEUTRAL', actor: 'A',
  setup: tieStart([
    [0, TA, TB],
    // the collar hand drops inside to the elbow and pops it up; B's hand is knocked off the forearm and he stands taller
    [4, W({ ...ta, hR: pop, whL: [-2, 8, 112] }), null, { ease: 'out' }],   // (start, 2026-12-04: on frame 4, was 3, so that the hand reaches the elbow from rest)
    [5, null, W({ ...tb, at: [50, 8, 78], pitch: 32, spine: 20, head: -26, hL: [40, 28, 120] })],
    // level change under the lifted elbow, lead foot leaving for the step between B's feet
    [6, W({ at: [-36, -20, 64], yaw: 5, pitch: 48, spine: 14, head: -42, wfL: [-10, 0, 21], wfR: AR0, fpR: -15, hR: pop, hL: [38, 14, 66] }), null],
    [8, null, W({ ...tb, at: [51, 8, 77], pitch: 34, spine: 22, head: -24, hL: [40, 26, 110] })],
    // boundary: head outside the left hip, right arm reaching behind the thigh, left hand going across to the far hip
    [10, W({ at: [-9, -30, 52], yaw: 5, pitch: 58, spine: 8, stw: 18, head: -44, hyaw: -14, wfL: AL, wfR: [-56, -32], fpR: -40, hR: crotch, hL: farHip }),
         W({ ...tb, at: [51, 8, 76], pitch: 36, spine: 22, head: -22, hL: onBack, hR: nearSh }), { easeA: 'in' }],
  ]),
  success: [
    // locked high in the crotch, shoulder under the thigh; trail foot steps up outside. B lays an arm over the back and sits his hips back
    [13, W({ at: [-7, -29, 50], yaw: 5, pitch: 58, spine: 8, stw: 20, head: -42, hyaw: -14, wfL: AL, wfR: [-26, -52, 22], fpR: -25, hR: crotch, hL: farHip }), null, { ease: 'out' }],
    [14, null, W({ ...tb, at: [52, 8, 74], pitch: 44, spine: 22, head: -20, hL: onBack, hR: nearSh })],
    // the lift: A drives up under the hip, B's left foot leaves the mat and he hops on the right
    [17, W({ at: [-1, -30, 58], yaw: 6, pitch: 52, spine: 10, stw: 20, head: -38, hyaw: -14, wfL: AL, wfR: AR, fyR: -14, hR: crotch, hL: farHip }), null],
    [18, null, W({ at: [50, 8, 82], yaw: 182, pitch: 36, roll: 8, spine: 22, head: -16, wfL: [32, -16, 26], fpL: -35, kL: [1, 0, 0.3], wfR: BR0, fpR: -15, hL: onBack, hR: [34, -18, 84] })],
    [21, W({ at: [3, -30, 64], yaw: 6, pitch: 50, spine: 10, stw: 18, head: -34, hyaw: -14, wfL: AL, wfR: AR, fyR: -14, hR: crotch, hL: farHip }),
         W({ at: [46, 8, 88], yaw: 182, pitch: 30, roll: 12, spine: 22, head: -12, wfL: [34, -18, 52], fpL: -50, kL: [1, 0, 0.5], wfR: [58, 24, 22], fpR: -25, hL: onBack, hR: [32, -20, 88] })],
    // turning the corner: A back-steps and hauls the hip around; B is spun on one foot and reaches for the mat
    [26, W({ at: [-2, -16, 64], yaw: -8, pitch: 52, spine: 10, stw: 14, head: -32, hyaw: -6, wfL: AL, wfR: [-14, -56, 22], hR: crotch, hL: hipL }),
         W({ at: [36, 8, 78], yaw: 140, pitch: 60, roll: 8, spine: 20, head: -24, wfL: [-10, 14, 34], fpL: -40, kL: [1, 0, 0.3], wfR: [44, 14], hL: [36, 20, 56], hR: [40, -16, 52] })],
    [31, W({ at: [-12, -6, 60], yaw: -6, pitch: 56, spine: 12, stw: 6, head: -32, wfL: AL, wfR: [-40, -22], fyR: -20, hR: OA.hR, hL: hipL }),
         W({ at: [28, 6, 60], yaw: 95, pitch: 96, spine: 10, head: -30, wfL: [-12, 6, 30], fpL: -50, kL: [1, 0, -0.2], wfR: [38, -14], whL: [16, 54, 9], whR: [42, 60, 9] })],
    // B's knees come down as he turns away; A steps around the leg and covers the hips, and both hold the position
    [34, W({ at: [-14, 2, 60], yaw: -10, pitch: 58, spine: 14, head: -34, wfL: AL, wfR: [-40, -22], fyR: -20, hR: OA.hR, hL: hipL }), null],
    [37, W({ ...oa, at: [-12, 10, 58], yaw: -16, pitch: 60, wfL: [4, 18, 22], wfR: [-42, 2, 14] }),
         W({ ...ob, at: [26, 2, 48], yaw: 40, pitch: 88, spine: 4, head: -26, wfL: [-10, 10, 12], wfR: [2, -18, 12], whL: [70, 56, 8], whR: [84, 20, 8] })],
    [43, OA, OB, { ease: 'inout' }],
    [48, OA, OB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B drops the whizzer over the reaching arm and throws the leg back; the arm never gets behind the thigh
    [12, null, W({ ...tb, at: [55, 8, 68], yaw: 182, pitch: 50, spine: 18, head: -26, wfL: [50, -20, 21], fpL: -30, hL: whiz, hR: nearSh }), { ease: 'out' }],
    [13, W({ at: [-10, -30, 50], yaw: 5, pitch: 60, spine: 8, stw: 16, head: -38, hyaw: -14, wfL: AL, wfR: [-56, -32], fpR: -40, whR: [36, -22, 58], whL: [34, 2, 64] }), null],
    // sprawled and square: B's hips face A, the whizzer drives the shoulder down
    [16, null, W({ ...tb, at: [58, 2, 64], yaw: 190, pitch: 52, spine: 18, head: -30, wfL: [66, -26], fpL: -20, hL: whiz, hR: nearSh })],
    [17, W({ at: [-14, -30, 47], yaw: 5, pitch: 64, roll: 6, spine: 10, stw: 6, head: -20, wfL: AL, wfR: [-56, -32], fpR: -40, whR: [30, -26, 44], whL: [28, 4, 40] }), null],
    // A pulls the arm out and backs off, one step per foot; B lets the whizzer go and comes up square to his stance
    [22, W({ at: [-30, -24, 60], yaw: 3, pitch: 48, spine: 20, head: -30, wfL: [-22, 4, 22], wfR: [-56, -32], hR: [40, -16, 70], hL: [40, 14, 72] }),
         W({ ...tb, at: [62, 2, 67], yaw: 186, pitch: 44, spine: 20, head: -32, wfL: [66, -26], wfR: BR0, hL: [40, 26, 92], hR: [46, -12, 80] })],
    [27, W({ at: [-52, -6, 68], yaw: 1, pitch: 37, spine: 23, head: -33, wfL: [-54, 17], wfR: [-72, -24, 20], hR: [40, -16, 84], hL: [40, 16, 86] }),
         W({ at: [66, 2, 69], yaw: 183, pitch: 36, spine: 22, head: -34, wfL: [66, -26], wfR: [78, 22, 20], hL: [42, 16, 86], hR: [42, -16, 88] })],
    [31, NA, W({ at: [69, 0, 71], yaw: 180, pitch: 32, wfL: [60, -22, 20], wfR: [84, 17] })],
    [37, NA, NB, { ease: 'out' }],
  ],
  marks: { setup: [[3, 'Elbow pop']], success: [[13, 'Locked'], [21, 'Lift'], [31, 'Hands on the mat']], defense: [[12, 'Whizzer'], [16, 'Sprawl']] },
}));
