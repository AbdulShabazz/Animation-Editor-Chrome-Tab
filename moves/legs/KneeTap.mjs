// Knee tap (right): from the collar tie, A snaps the head, steps the lead foot outside with his head under B's
// right arm and blocks behind B's far (left) knee with the collar hand while driving across with the underhook side;
// B is run off the blocked leg onto the hip and turns to his base, A covers (TOP).
// Defense: B feels the level change, kicks the tapped leg back and drops his chest on A's shoulder; A's hand finds no
// knee, and both step back to neutral.
// Calmed 2026-12-03 (the defense steps back once per foot and holds the stance; see CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, FALL_B2, CLIMB_A, OA, OB, NA, NB } from '../../tools/poses_base.mjs';
import { W, toW } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

const ta = toW(TA), tb = toW(TB);
const AL0 = [-29, 12], AR0 = [-71, -26], BL0 = [29, -12], BR0 = [71, 26];       // tie feet
const AL = [-2, 38];                                                             // A's lead foot after the outside step
const under = O('upperarm_r', [4, 6, -4], { name: 'Left arm under the right arm', blendOut: 2 }), tap = O('calf_l', [0, -4, 10], { name: 'Right hand behind the knee' });
const over = O('upperarm_l', [0, 6, -6], { name: 'Right arm over the left arm' });
const onShoulder = O('upperarm_l', [0, 4, 8], { name: 'Right hand on the shoulder' }), pushR = O('upperarm_r', [0, -2, 8], { name: 'Left hand on the right shoulder' });

export default liftToes(move({
  id: 'KneeTap', name: 'Knee tap', side: 'R', from: 'TIE', to: 'TOP', failTo: 'NEUTRAL', actor: 'A',
  setup: tieStart([
    [0, TA, TB],
    // snap on the collar: B's head is jerked down and he answers by posting back up into the tie
    [4, W({ ...ta, at: [-50, -6, 76], pitch: 37, spine: 23, head: -28, whL: [-2, 8, 112] }), null, { ease: 'out' }],
    [5, null, W({ ...tb, at: [49, 8, 76], pitch: 40, spine: 24, head: -14, whL: [4, -8, 110] })],
    [7, W({ ...ta, at: [-42, 6, 66], yaw: -3, pitch: 48, spine: 16, head: -36, wfL: [-14, 28, 21], fpR: -15, hL: under, hR: [40, -16, 76] }), null],
    [8, null, W({ ...tb, at: [50, 7, 78], pitch: 32, spine: 18, head: -26, hL: [34, 16, 84] })],
    // boundary: level change, lead foot stepped outside, head under the right arm, collar hand dropped to the knee line
    [10, W({ at: [-26, 28, 58], yaw: -6, pitch: 54, spine: 10, head: -40, hyaw: -8, wfL: AL, wfR: AR0, fpR: -30, hL: under, whR: [16, -20, 50] }),
         W({ ...tb, at: [50, 6, 77], pitch: 33, spine: 19, head: -22, hL: [36, 14, 76] }), { easeA: 'in' }],
  ]),
  success: [
    // the knee is blocked; B's weight is tipped over the trapped leg and the free foot leaves the mat
    [14, W({ at: [-18, 26, 60], yaw: -10, pitch: 46, spine: 12, stw: -10, head: -30, wfL: AL, wfR: [-66, -22, 18], fpR: -50, hL: under, hR: tap }),
         W({ at: [52, 2, 72], yaw: 186, pitch: 4, roll: -10, spine: 28, head: -4, wfL: BL0, wfR: [72, 22, 20], hL: [26, 34, 90], hR: onShoulder }), { ease: 'out' }],
    [18, W({ at: [-10, 24, 58], yaw: -12, pitch: 48, spine: 12, stw: -10, head: -30, wfL: AL, wfR: [-48, -8, 21], hL: under, hR: tap }),
         W({ at: [56, -2, 66], yaw: 190, pitch: -14, roll: -16, spine: 30, head: 0, wfL: BL0, wfR: [80, 8, 26], hL: [26, 34, 90], hR: onShoulder })],
    // run through: B reaches for the mat as the hips drop
    [26, W({ at: [4, 22, 50], yaw: -14, pitch: 56, spine: 10, head: -36, wfL: [8, 46, 14], wfR: [-42, 25, 13], fpR: -40, hL: O('spine_01', [0, 12, 6]), hR: tap }),
         W({ at: [62, -8, 40], yaw: 192, pitch: -46, spine: 34, head: 20, wfL: [28, -14, 20], fpL: 20, wfR: [26, 2, 22], fpR: 20, kR: [1, 0, 0.3], hL: O('head', [3, -5, 5], { name: 'Left hand pushing the head' }), whR: [82, 28, 34] }), { easeB: 'in' }],
    [34, W({ ...toW(CLIMB_A), wfL: [7.08, 47.66, 14], fpL: 0, fyL: 19, wfR: [-41.9, 24.83, 11], fpR: -75, kR: [1, 0, -0.8] }), FALL_B2, { ease: 'out' }],
    // B turns to the base; A covers the hips in the top position
    [41, D(OA, { pel: [0, 0, 50], pitch: 66 }), D(OB, { pel: [0, 0, 36], pitch: 88, hL: [56, 26, 8], hR: [58, -24, 8] })],
    [48, OA, OB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B kicks the leg back out of reach, turns the hip away and drops his chest on the shoulder; the tap closes on air
    [13, null, W({ ...tb, at: [53, 5, 72], yaw: 177, pitch: 42, spine: 18, head: -26, wfL: [42, -16, 20], hL: pushR, hR: over })],
    [15, W({ at: [-22, 30, 55], yaw: -8, pitch: 58, spine: 10, head: -32, wfL: AL, wfR: [-64, -20, 16], fpR: -45, whL: [36, 40, 66], whR: [24, -14, 40] }),
         W({ ...tb, at: [56, 0, 68], yaw: 172, pitch: 46, spine: 16, head: -30, wfL: [54, -20], hL: pushR, hR: over }), { easeB: 'out' }],
    // B's weight on A's neck and shoulder; A is extended and has to pull back
    [22, W({ at: [-30, 28, 53], yaw: -6, pitch: 62, spine: 16, head: -14, wfL: AL, wfR: [-64, -20], fpR: -20, whR: [18, -10, 38], hL: [44, 18, 70] }),
         W({ ...tb, at: [58, -2, 64], yaw: 170, pitch: 50, spine: 18, head: -32, wfL: [54, -20], hL: pushR, hR: over })],
    // both step back to neutral, one step per foot
    [27, W({ at: [-52, 14, 64], yaw: -2, pitch: 44, spine: 22, head: -28, wfL: [-28, 28, 20], wfR: [-64, -20] }),
         W({ at: [62, 2, 68], yaw: 177, pitch: 40, spine: 22, head: -32, wfL: [54, -20], wfR: BR0, hL: [44, 14, 80], hR: [46, -14, 80] })],
    [31, W({ at: [-62, 4, 69], pitch: 34, wfL: [-54, 17], wfR: [-78, -22, 20] }),
         W({ at: [66, 2, 70], yaw: 180, pitch: 32, wfL: [54, -17], wfR: [78, 22, 20], hL: [44, 15, 90], hR: [44, -15, 90] })],
    [35, NA, NB, { ease: 'out' }],
    [38, NA, NB, { ease: 'out' }],
  ],
  marks: { success: [[14, 'Knee blocked'], [34, 'Mat']], defense: [[15, 'Sprawl']] },
}));
