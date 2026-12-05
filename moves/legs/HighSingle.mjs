// High single (right): B steps in for a tie; A changes level under the hands and takes a penetration step with the
// head inside on B's chest, locks both hands behind B's left knee, steps up outside the leg and stands with it at the
// hip while B hops in once and whizzers. Ends in standing single-leg control (HIGH_SINGLE).
// Defense: B sprawls that leg back out of the lock, whizzers the right arm and shoves the head down; both step back
// to neutral.
// Calmed 2026-12-03 (no jab and parry; one hop for B and one step for A into the hold; one step per foot back to
// neutral, B's hands no longer follow; see CALM of tools/dsl.mjs).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { W, HSA, HSB, kneeR, kneeL, whiz, post } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const AL = [-54, 17], AR = [-84, -17], BL = [54, -17], BR = [84, 17];          // stance feet

export default liftToes(move({
  id: 'HighSingle', name: 'High single', side: 'R', from: 'NEUTRAL', to: 'HIGH_SINGLE', failTo: 'NEUTRAL', actor: 'A',
  setup: [
    [0, NA, NB],
    // B steps in with the lead foot, hands up for a tie
    [6, null, W({ at: [66, 0, 73], yaw: 180, pitch: 28, spine: 23, head: -31, wfL: [48, -17, 21], wfR: BR, hL: [40, 16, 92], hR: [40, -14, 94] })],
    // level change under B's hands, lead foot leaves the mat
    [8, W({ at: [-52, -3, 59], pitch: 44, spine: 16, head: -46, wfL: [-30, 10, 22], wfR: AR, fpR: -20, hL: [34, 14, 58], hR: [36, -14, 54] }), null, { ease: 'in' }],
    [10, null, W({ at: [60, 0, 72], yaw: 180, pitch: 31, spine: 24, head: -32, wfL: [40, -17], wfR: BR, hR: [40, -14, 96], hL: [40, 16, 88] })],
    // boundary: penetration step has landed, head inside under the chest, hands arriving behind the knee
    [12, W({ at: [-34, -9, 51], yaw: 4, pitch: 58, spine: 8, head: -50, hyaw: 8, wfL: [2, 2], wfR: [-74, -20], fpR: -40, hR: kneeR, hL: kneeL }),
         W({ at: [60, 0, 71], yaw: 180, pitch: 31, spine: 24, head: -24, wfL: [40, -17], wfR: BR, hL: O('upperarm_r', [2, -2, 6]), hR: O('upperarm_l', [2, 2, 6]) }), { easeA: 'in' }],
  ],
  success: [
    // hands locked, trail foot steps up outside the leg; B overhooks and posts on the neck, weight going to the right foot
    [16, W({ at: [-28, -12, 56], yaw: 6, pitch: 46, spine: 14, head: -40, hyaw: 10, wfL: [2, 2], wfR: [-56, -32, 23], fpR: -20, hR: kneeR, hL: kneeL }), null, { ease: 'out' }],
    [17, null, W({ at: [60, 4, 76], yaw: 182, pitch: 28, roll: 4, spine: 22, head: -20, wfL: [40, -17], wfR: BR, hL: whiz, hR: post })],
    // outside foot planted, A drives up through the hips; B's foot leaves the mat
    [20, W({ at: [-22, -15, 66], yaw: 6, pitch: 36, spine: 18, head: -30, hyaw: 12, wfL: [2, 2], wfR: [-36, -36], fyR: -14, hR: kneeR, hL: kneeL }), null],
    [21, null, W({ at: [58, 6, 82], yaw: 182, pitch: 20, roll: 6, spine: 20, head: -14, wfL: [30, -16, 30], fpL: -30, kL: [1, 0, 0.3], wfR: BR, fpR: -15, hL: whiz, hR: post })],
    // A stands and lifts the knee to the chest; B has to hop in after the leg (HighSingleScrap's setup ends here)
    [24, W({ at: [-20, -15, 76], yaw: 6, pitch: 28, spine: 20, head: -22, hyaw: 14, wfL: [2, 2], wfR: [-36, -36], fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [50, 7, 90], yaw: 183, pitch: 12, roll: 6, spine: 16, head: -8, wfL: [8, -14, 50], fpL: -30, kL: [1, 0, 0.6], wfR: [72, 17, 24], fpR: -25, hL: whiz, hR: post, eL: [0, 1, 0.4] })],
    // B hops in once on the right foot; A pulls the knee to the hip and steps the inside foot under him, and both hold
    [28, W({ at: [-23, -15, 79], yaw: 5, pitch: 25, spine: 21, stw: 2, head: -19, hyaw: 14, wfL: [-3, 5, 20], wfR: [-36, -36], fyR: -14, hR: kneeR, hL: kneeL }), null],
    [31, null, HSB, { ease: 'out' }],
    [32, HSA, null, { ease: 'out' }],
    [38, HSA, HSB, { ease: 'out' }],
  ],
  defense: [
    // B throws the leg back before the hands lock and drops the hips; whizzer on, right hand on the head
    [15, null, W({ at: [66, 2, 68], yaw: 184, pitch: 44, spine: 16, head: -30, wfL: [60, -24, 20], fpL: -30, wfR: BR, hL: whiz, hR: O('head', [-2, 2, 9], { name: 'Right hand on the head' }) }), { ease: 'out' }],
    [16, W({ at: [-32, -9, 49], yaw: 4, pitch: 60, spine: 12, head: -30, wfL: [2, 2], wfR: [-74, -20], fpR: -40, hR: [50, -16, 34], whL: [10, 22, 30] }), null],
    // sprawled: B's hips are heavy on the shoulder, A's head is shoved to the mat and the hands hold nothing
    [20, W({ at: [-36, -8, 43], yaw: 4, pitch: 72, spine: 14, head: -8, wfL: [2, 2], wfR: [-74, -20], fpR: -50, hR: [44, -16, 26], whL: [8, 24, 6], wL: [-60, 0, 0] }),
         W({ at: [72, 2, 57], yaw: 184, pitch: 56, spine: 14, head: -34, wfL: [94, -28], fpL: -40, wfR: [94, 20], fpR: -35, hL: whiz, hR: O('head', [-2, 2, 9], { name: 'Right hand on the head' }) })],
    // A backs out from under the weight, one step with each foot; B squares the hips and comes up to his stance
    [26, W({ at: [-46, -4, 54], pitch: 52, spine: 20, head: -24, wfL: [-26, 12, 20], wfR: [-74, -20], hR: [40, -16, 60], hL: [38, 16, 56] }),
         W({ at: [73, 2, 62], yaw: 182, pitch: 46, spine: 18, head: -32, wfL: [94, -28], fpL: -25, wfR: [94, 20], fpR: -25, hL: [42, 16, 68], hR: [42, -16, 70] })],
    [31, W({ at: [-62, -1, 66], pitch: 38, spine: 23, head: -33, wfL: [-54, 17], wfR: [-80, -18, 20], hR: [40, -16, 82], hL: [40, 16, 82] }),
         W({ at: [72, 0, 68], yaw: 180, pitch: 36, spine: 22, head: -34, wfL: [70, -22, 20], wfR: [94, 20], fpR: -15, hL: [42, 16, 84], hR: [42, -16, 86] })],
    [35, NA, W({ at: [70, 0, 71], yaw: 180, pitch: 31, wfL: BL, wfR: [88, 18, 20] })],
    [39, NA, NB, { ease: 'out' }],
  ],
  marks: { success: [[16, 'Hands locked'], [24, 'Leg lifted']], defense: [[15, 'Sprawl'], [20, 'Head down']] },
}));
