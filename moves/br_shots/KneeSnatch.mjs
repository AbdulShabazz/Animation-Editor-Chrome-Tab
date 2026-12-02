// Knee snatch (right). From the collar tie A pulls the head down toward his right hip, so that B has to step onto
// the lead (left) leg to catch his weight. As B posts back up A lets the collar go, bends at the waist, steps the
// right foot outside and drops the collar hand behind the loaded knee; the left hand posts under B's right arm.
// Follow-through: the knee is snatched to the chest, the left hand joins behind it, A stands up with it (B hops,
// whizzers and posts), lifts and runs forward so that B hops backward until the foot is behind him and he sits.
// A follows down the leg, climbs to the hips and covers as B turns away to his base (TOP).
// Defense: B feels the hand drop, blocks the reaching arm and kicks the leg back out of the hand, squares the hips
// with both feet level and stiff-arms the shoulders. A reaches a second time and finds nothing; both back out (NEUTRAL).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, NA, NB, OA, OB } from '../../tools/poses_base.mjs';
import { W, toW, kneeR, kneeL, whiz, post, hipL, hipR, lift, turnSide, turnFlat, COVER_A, COVER_B, RISE_A, RISE_B, TAL, TBR, AL0, AR0, BL0, BR0 } from './poses.mjs';

const ta = toW(TA), tb = toW(TB);
const AR = [-38, -38];                                               // A's right foot after the outside step
const BLin = [22, -14];                                              // B's lead foot after he is pulled onto it
const shL = O('upperarm_l', [2, 2, 6], { name: 'Right hand on the shoulder' });
const block = O('upperarm_r', [5, -2, -4], { name: 'Left forearm blocks the reaching arm' });
// During the snap both left hands leave the elbows (the arms would have to fold too far): A posts under B's right
// arm, B posts on A's right biceps and rides that arm down as it drops.
const aPost = O('upperarm_r', [-6, -2, -6], { name: 'Left hand under the right arm' }), bPost = O('upperarm_r', [6, 2, -4], { name: 'Left hand on the biceps' });

export default move({
  id: 'KneeSnatch', name: 'Knee snatch', side: 'R', from: 'TIE', to: 'TOP', failTo: 'NEUTRAL', actor: 'A',
  share: { frame: 19, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, TA, TB],
    // the collar is pulled down and toward A's right hip; B's head comes with it and the lead foot comes off the mat
    [4, W({ ...ta, at: [-54, -10, 74], pitch: 35, spine: 24, head: -28 }), null, { ease: 'out' }],
    [6, null, W({ ...tb, at: [49, 6, 73], pitch: 45, spine: 26, head: -12, wfL: [25, -13, 18], hL: bPost, eL: [0.2, 0.6, -0.8] })],
    // B lands heavy on the lead leg and posts back up into the tie
    [9, W({ ...ta, at: [-52, -11, 73], yaw: 3, pitch: 38, spine: 24, head: -28, hL: aPost }), null],
    [10, null, W({ ...tb, at: [46, 6, 75], pitch: 39, spine: 24, head: -22, wfL: BLin, hL: bPost, eL: [0.2, 0.6, -0.8] })],
    // the collar hand lets go and drops; level change at the waist, the right foot leaves for the outside step
    [13, W({ at: [-42, -16, 66], yaw: 8, pitch: 48, spine: 14, head: -40, wfL: TAL, wfR: [-58, -34, 21], hL: aPost, whR: [10, -16, 80] }), null],
    [14, null, W({ ...tb, at: [45, 6, 77], pitch: 35, spine: 22, head: -24, wfL: BLin, hR: shL, hL: bPost, eL: [0, 1, 0.1] })],
    // boundary: outside foot down, head inside on the chest, the hand a hand's width behind the knee
    [18, W({ at: [-27, -24, 60], yaw: 14, pitch: 58, spine: 10, head: -46, hyaw: 6, wfL: TAL, wfR: AR, fyR: -14, hL: aPost, whR: [24, -24, 49] }),
         W({ ...tb, at: [46, 6, 76], pitch: 36, spine: 22, head: -24, wfL: BLin, hR: shL, hL: bPost, eL: [0, 1, 0.3] }), { easeA: 'in' }],
  ],
  success: [
    // snatch: the hand cups behind the knee and scoops it off the mat, the left hand joins; B overhooks and posts
    [21, W({ at: [-26, -20, 68], yaw: 10, pitch: 44, spine: 16, head: -36, hyaw: 10, wfL: TAL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }), null, { ease: 'out' }],
    [22, null, W({ at: [46, 7, 82], yaw: 182, pitch: 24, roll: 4, spine: 20, head: -16, wfL: [8, -14, 30], fpL: -30, kL: [1, 0, 0.4], wfR: TBR, fpR: -10, hL: whiz, hR: post })],
    // A stands up with the knee at his chest; B hops in after it
    [26, W({ at: [-25, -17, 79], yaw: 7, pitch: 26, spine: 20, head: -20, hyaw: 14, wfL: TAL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [42, 8, 91], yaw: 183, pitch: 12, roll: 6, spine: 16, head: -8, wfL: [-6, -14, 50], ...lift, wfR: [60, 22, 24], fpR: -25, hL: whiz, hR: post })],
    // the lift, and the first step of the run
    [30, W({ at: [-22, -15, 82], yaw: 5, pitch: 22, spine: 20, head: -16, hyaw: 14, wfL: [-16, 12, 20], wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [40, 8, 85], yaw: 184, pitch: 6, roll: 6, spine: 14, head: -6, hyaw: 10, wfL: [-10, -14, 52], ...lift, wfR: [52, 20], hL: whiz, hR: post })],
    // A runs: B hops backward on the one foot
    [34, W({ at: [-15, -12, 82], yaw: 2, pitch: 24, spine: 18, head: -16, hyaw: 12, wfL: [-4, 10], wfR: [-30, -34, 20], hR: kneeR, hL: kneeL }),
         W({ at: [46, 8, 90], yaw: 184, pitch: 0, roll: 4, spine: 14, head: -4, wfL: [-2, -14, 56], ...lift, wfR: [62, 20, 24], fpR: -25, hL: whiz, hR: post })],
    // the foot lands behind his weight: the hands come off and the arms go out
    [38, W({ at: [-9, -10, 80], yaw: 0, pitch: 28, spine: 18, head: -18, hyaw: 10, wfL: [-4, 10], wfR: [-18, -30], hR: kneeR, hL: kneeL }),
         W({ at: [52, 7, 80], yaw: 183, pitch: -10, spine: 18, head: 0, wfL: [6, -12, 58], ...lift, wfR: [68, 19], fpR: 15, whL: [30, -34, 100], whR: [40, 40, 102] })],
    // B sits; A goes down the leg with him
    [43, W({ at: [-6, -6, 66], yaw: -4, pitch: 44, spine: 14, head: -28, hyaw: 8, wfL: [8, 12, 19], wfR: [-18, -30], fpR: -20, hR: kneeR, hL: kneeL }),
         W({ at: [56, 5, 46], yaw: 182, pitch: -30, spine: 30, head: 12, wfL: [10, -12, 42], fpL: -10, kL: [1, 0, 0.6], wfR: [50, 18, 20], fpR: 10, kR: [0.5, -0.2, 1], whL: [72, -30, 44], whR: [76, 32, 40] }), { easeB: 'in' }],
    [48, W({ at: [-8, -2, 54], yaw: -8, pitch: 58, spine: 16, head: -30, hyaw: 8, wfL: [10, 14], wfR: [-30, -16, 20], fpR: -30, hR: kneeR, hL: kneeL }),
         W({ at: [58, 4, 20], yaw: 180, pitch: -46, spine: 32, head: 18, wfL: [16, -10, 22], fpL: 10, kL: [1, 0, 0.5], wfR: [36, 16], kR: [0.5, -0.2, 1], whL: [72, -26, 14], whR: [74, 28, 18] }), { easeB: 'out' }],
    // B turns away onto the left hip to get to his knees; A lets the knee go and climbs to the hips
    [54, W({ at: [-10, 10, 48], yaw: -10, pitch: 66, spine: 14, head: -36, wfL: [6, 32, 19], fpL: -20, wfR: [-44, 18, 12], fpR: -70, kR: [1, 0, -0.8], hL: hipL, hR: hipR }),
         turnSide(43, 1)],
    // flat on the stomach under A's chest, then the knees come up under the hips
    [58, null, turnFlat(35, 0)],
    [62, D(OA, COVER_A), D(OB, COVER_B)],
    // B bases up and pushes back into him; A rides it and settles
    [68, D(OA, RISE_A), D(OB, RISE_B)],
    [75, OA, OB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B blocks the reaching arm and kicks the leg back before the hand closes
    [20, null, W({ at: [52, 8, 72], yaw: 184, pitch: 42, spine: 18, head: -28, wfL: [44, -22, 22], fpL: -30, wfR: TBR, hL: block, hR: shL }), { ease: 'out' }],
    [21, W({ at: [-26, -24, 57], yaw: 14, pitch: 62, spine: 10, head: -36, wfL: TAL, wfR: AR, fyR: -14, whR: [28, -22, 40], hL: [44, 14, 50] }), null],
    // the leg is planted back level with the other foot: hips square and low, both arms stiff on the shoulders
    [25, null, W({ at: [58, 6, 66], yaw: 182, pitch: 42, spine: 18, head: -30, wfL: [72, -26], fpL: -20, wfR: TBR, hL: block, hR: shL })],
    [26, W({ at: [-30, -21, 62], yaw: 11, pitch: 52, spine: 16, head: -32, wfL: TAL, wfR: AR, fyR: -14, hR: [44, -10, 56], hL: [44, 14, 60] }), null],
    // A steps in and reaches a second time; B gives ground behind the stiff arms
    [31, W({ at: [-24, -18, 60], yaw: 8, pitch: 54, spine: 14, head: -34, wfL: [-16, 10, 20], wfR: AR, hR: [46, -12, 50], hL: [44, 12, 56] }),
         W({ at: [62, 6, 68], yaw: 182, pitch: 40, spine: 20, head: -30, wfL: [72, -26], wfR: [80, 26, 19], hL: block, hR: shL })],
    [36, W({ at: [-26, -16, 66], yaw: 6, pitch: 44, spine: 20, head: -32, wfL: [-10, 10], wfR: AR, hR: [42, -14, 74], hL: [42, 14, 76] }),
         W({ at: [66, 5, 70], yaw: 181, pitch: 36, spine: 22, head: -32, wfL: [72, -26], wfR: [84, 24], hL: block, hR: shL })],
    // the hands come off; both back out to their stances
    [42, W({ at: [-36, -12, 70], yaw: 4, pitch: 38, spine: 22, head: -34, wfL: [-10, 10], wfR: [-44, -36, 20], hR: [42, -16, 84], hL: [42, 16, 86] }),
         W({ at: [68, 3, 71], yaw: 180, pitch: 34, spine: 22, head: -34, wfL: [66, -22, 19], wfR: [84, 24], hL: [42, 16, 86], hR: [42, -16, 88] })],
    [48, W({ at: [-46, -8, 71], yaw: 2, pitch: 34, wfL: [-26, 13, 19], wfR: [-62, -30] }),
         W({ at: [70, 1, 72], yaw: 180, pitch: 32, wfL: BL0, wfR: [85, 20, 18] })],
    [54, W({ at: [-56, -4, 71], pitch: 32, wfL: [-42, 16], wfR: [-74, -24, 19] }),
         W({ at: [71, 0, 70], yaw: 180, pitch: 33, wfL: BL0, wfR: BR0, hL: [42, 16, 88], hR: [42, -16, 88] })],
    [60, W({ at: [-64, -1, 72], pitch: 31, wfL: [-50, 17, 18], wfR: AR0 }),
         W({ at: [70, 0, 73], yaw: 180, pitch: 29, wfL: BL0, wfR: BR0, hL: [42, 16, 94], hR: [42, -16, 94] })],
    [66, NA, NB, { ease: 'out' }],
  ],
  marks: {
    success: [[21, 'Grip'], [26, 'Lift'], [48, 'Mat'], [62, 'Control']],
    defense: [[20, 'Leg back'], [25, 'Square up'], [42, 'Break']],
  },
});
