// Single-leg shot (right). A paws at the head so that B parries and steps in after the hand, changes level under the
// reach and takes a penetration step with the head inside on B's chest: the trail knee touches down and both hands
// lock behind B's left knee. B folds over the back, whizzers and hops; A steps the trail foot up outside the leg,
// stands the knee up to the hip, steps through behind it and runs B off his one foot onto the seat, then climbs the
// legs and covers the hips as B turns to his base (TOP).
// Defense: B drops the right forearm on the shoulder and the left hand on the neck (down-block), throws the legs
// back and lands the hips on A's shoulders (sprawl). A is stuffed onto the trail knee, backs out from under the
// weight, and both step back to their stances (NEUTRAL).
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB, OA, OB } from '../../tools/poses_base.mjs';
import { W, kneeR, kneeL, whiz, post, backL, backR, hipL, hipR, lift, turnSide, turnFlat, COVER_A, COVER_B, RISE_A, RISE_B, AL0, AR0, BL0, BR0 } from './poses.mjs';

const AL = [2, 2];                                                   // A's lead foot after the penetration step
const kneeDown = { wfR: [-70, -22, 12], fpR: -70, kR: [1, -0.1, -0.8] };   // trail knee on the mat
const BLOCK = O('upperarm_l', [5, -3, 4], { name: 'Right forearm blocks the shoulder' });
const NECK = O('neck_01', [-2, -6, 8], { name: 'Left hand on the back of the neck' });
const sprawl = { wfL: [108, -26, 13], fpL: -42, kL: [0.3, 0.4, -0.7], wfR: [112, 24, 13], fpR: -42, kR: [0.3, -0.4, -0.7] };

export default move({
  id: 'SingleLegShot', name: 'Single-leg shot', side: 'R', from: 'NEUTRAL', to: 'TOP', failTo: 'NEUTRAL', actor: 'A',
  setup: [
    [0, NA, NB],
    // A paws at the forehead with the lead hand; B slaps it away
    [4, W({ at: [-66, 0, 73], pitch: 28, spine: 24, head: -32, wfL: AL0, wfR: AR0, whL: [-6, 10, 122], hR: [36, -18, 86] }), null, { ease: 'out' }],
    [6, null, W({ at: [68, 0, 74], yaw: 180, pitch: 26, spine: 22, head: -30, wfL: BL0, wfR: BR0, whR: [2, 8, 120], hL: [38, 18, 96] })],
    // the hand comes back and A creeps in behind it; B follows the hand, steps in and reaches for the head
    [8, W({ at: [-62, -1, 71], pitch: 32, spine: 24, head: -34, wfL: [-46, 15, 20], wfR: AR0, whL: [-26, 14, 104], hR: [38, -16, 84] }), null],
    [10, null, W({ at: [63, 0, 73], yaw: 180, pitch: 29, spine: 24, head: -32, wfL: [46, -17, 21], wfR: BR0, hR: [44, -14, 100], hL: [40, 16, 92] })],
    [11, W({ at: [-57, -2, 67], pitch: 38, spine: 22, head: -38, wfL: [-38, 13], wfR: AR0, fpR: -10, hL: [38, 14, 76], hR: [38, -14, 72] }), null],
    [13, null, W({ at: [59, 0, 73], yaw: 180, pitch: 30, spine: 25, head: -30, wfL: [40, -17], wfR: BR0, hL: [46, 12, 96], hR: [48, -12, 98] })],
    // level change under the reaching hands; the lead foot leaves the mat for the penetration step
    [14, W({ at: [-50, -4, 57], pitch: 46, spine: 16, head: -46, wfL: [-24, 8, 22], wfR: AR0, fpR: -25, hL: [34, 14, 56], hR: [36, -14, 52] }), null, { ease: 'in' }],
    [17, W({ at: [-41, -7, 52], yaw: 3, pitch: 54, spine: 10, head: -50, wfL: [0, 2, 16], wfR: [-80, -19], fpR: -40, whR: [12, -22, 52], whL: [8, -2, 56] }),
         W({ at: [59, 0, 72], yaw: 180, pitch: 32, spine: 24, head: -28, wfL: [40, -17], wfR: BR0, hL: [44, 14, 84], hR: [44, -14, 86] })],
    // boundary: the step has landed, head inside under the chest, hands a hand's width from the knee
    [20, W({ at: [-34, -9, 50], yaw: 4, pitch: 58, spine: 8, head: -50, hyaw: 8, wfL: AL, wfR: [-74, -20], fpR: -45, whR: [24, -27, 46], whL: [22, -4, 50] }),
         W({ at: [59, 0, 71], yaw: 180, pitch: 33, spine: 24, head: -24, wfL: [40, -17], wfR: BR0, hL: [42, 14, 74], hR: [42, -14, 78] }), { easeA: 'in' }],
  ],
  success: [
    // hands lock behind the knee as the trail knee touches down; B folds over the back but the leg is stuck
    [23, W({ at: [-30, -9, 48], yaw: 4, pitch: 50, spine: 12, head: -42, hyaw: 8, wfL: AL, ...kneeDown, hR: kneeR, hL: kneeL }), null, { ease: 'out' }],
    [24, null, W({ at: [58, 2, 73], yaw: 182, pitch: 42, spine: 22, head: -22, wfL: [40, -17], wfR: BR0, hL: backL, hR: backR })],
    // A hugs the knee in and gets the head up; B hops the free foot back, whizzers and posts on the neck
    [28, W({ at: [-26, -10, 50], yaw: 5, pitch: 42, spine: 14, head: -36, hyaw: 10, wfL: AL, ...kneeDown, hR: kneeR, hL: kneeL }), null],
    [29, null, W({ at: [58, 4, 74], yaw: 183, pitch: 42, roll: 4, spine: 22, head: -20, wfL: [38, -17], fpL: -15, wfR: [90, 19, 19], hL: whiz, hR: post })],
    // the trail foot steps up outside the leg
    [34, W({ at: [-24, -12, 56], yaw: 6, pitch: 44, spine: 14, head: -38, hyaw: 10, wfL: AL, wfR: [-50, -34, 23], fpR: -20, hR: kneeR, hL: kneeL }), null],
    [35, null, W({ at: [58, 5, 77], yaw: 183, pitch: 32, roll: 5, spine: 22, head: -18, wfL: [36, -17, 18], fpL: -25, wfR: [92, 20], fpR: -10, hL: whiz, hR: post })],
    // foot planted, A drives up through the hips: the knee comes off the mat to the hip and B has to hop
    [39, W({ at: [-22, -15, 68], yaw: 6, pitch: 36, spine: 18, head: -28, hyaw: 12, wfL: AL, wfR: [-34, -36], fyR: -14, hR: kneeR, hL: kneeL }), null],
    [40, null, W({ at: [56, 6, 85], yaw: 183, pitch: 18, roll: 6, spine: 18, head: -12, wfL: [24, -16, 34], ...lift, wfR: [86, 19, 22], fpR: -25, hL: whiz, hR: post })],
    [44, W({ at: [-20, -14, 77], yaw: 5, pitch: 28, spine: 20, head: -22, hyaw: 14, wfL: AL, wfR: [-34, -36], fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [50, 7, 86], yaw: 183, pitch: 10, roll: 6, spine: 16, head: -8, wfL: [10, -14, 48], ...lift, wfR: [72, 18], hL: whiz, hR: post })],
    // A steps through behind the knee and runs the leg forward: B is behind his heel, the hands come off
    [48, W({ at: [-10, -11, 72], yaw: 0, pitch: 34, spine: 18, head: -24, hyaw: 10, wfL: [12, 14, 20], wfR: [-34, -36], fpR: -20, hR: kneeR, hL: kneeL }),
         W({ at: [55, 6, 75], yaw: 183, pitch: -10, roll: 4, spine: 22, head: -2, wfL: [18, -12, 50], ...lift, wfR: [72, 18], fpR: 15, whL: [36, -34, 96], whR: [44, 40, 100] })],
    // the foot leaves the mat and B drops; A goes down the leg with him
    [52, W({ at: [-8, -8, 65], yaw: -2, pitch: 42, spine: 17, head: -27, hyaw: 9, wfL: [14, 16], wfR: [-34, -36], fpR: -30, hR: kneeR, hL: kneeL }),
         W({ at: [58, 4, 48], yaw: 182, pitch: -30, spine: 30, head: 10, wfL: [20, -12, 40], fpL: -10, kL: [1, 0, 0.6], wfR: [56, 18, 22], fpR: 10, kR: [0.6, -0.2, 1], whL: [72, -30, 46], whR: [76, 32, 42] }), { easeB: 'in' }],
    // B lands on the seat with the hands behind him
    [56, W({ at: [-6, -5, 56], yaw: -4, pitch: 52, spine: 16, head: -30, hyaw: 8, wfL: [14, 16], wfR: [-28, -22, 21], fpR: -30, hR: kneeR, hL: kneeL }),
         W({ at: [60, 2, 21], yaw: 180, pitch: -44, spine: 32, head: 16, wfL: [22, -12, 24], fpL: 10, kL: [1, 0, 0.5], wfR: [38, 18], kR: [0.5, -0.2, 1], whL: [74, -28, 14], whR: [72, 26, 22] }), { easeB: 'out' }],
    // B turns away onto the left hip to get to his knees; A drops to the trail knee and climbs to the hips
    [62, W({ at: [-8, 10, 47], yaw: -8, pitch: 66, spine: 14, head: -36, wfL: [12, 30, 19], wfR: [-44, 18, 12], fpL: -20, fpR: -70, kR: [1, 0, -0.8], hL: hipL, hR: hipR }),
         turnSide(44, 0)],
    // flat on the stomach under A's chest, then the knees come up under the hips
    [66, null, turnFlat(36, 0)],
    [70, D(OA, COVER_A), D(OB, COVER_B)],
    // B bases up and pushes back into him; A rides it and settles
    [75, D(OA, RISE_A), D(OB, RISE_B)],
    [80, OA, OB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // down-block: the right forearm meets the shoulder, the left hand covers the neck, the lead leg is already leaving
    [22, null, W({ at: [63, 0, 66], yaw: 180, pitch: 44, spine: 22, head: -30, wfL: [50, -18, 17], fpL: -15, wfR: BR0, hR: BLOCK, hL: NECK, eR: [0.1, -0.9, -0.4] }), { ease: 'out' }],
    [23, W({ at: [-35, -9, 49], yaw: 4, pitch: 60, spine: 10, head: -30, wfL: AL, wfR: [-74, -20], fpR: -45, whR: [30, -20, 40], whL: [24, 2, 44] }), null],
    // both legs go back
    [26, null, W({ at: [70, 0, 60], yaw: 180, pitch: 54, spine: 16, head: -32, wfL: [90, -24, 19], fpL: -35, wfR: [100, 22, 19], fpR: -30, hR: BLOCK, hL: NECK })],
    // sprawl: the feet land far back and the hips come down on the shoulders; A is flattened onto the trail knee
    [30, null, W({ at: [76, 0, 55], yaw: 180, pitch: 60, spine: 14, head: -34, ...sprawl, hR: BLOCK, hL: NECK })],
    [31, W({ at: [-39, -8, 44], yaw: 4, pitch: 70, spine: 14, head: -8, wfL: AL, wfR: [-74, -20, 12], fpR: -65, kR: [1, -0.1, -0.8], whR: [24, -18, 22], whL: [10, 22, 8], wL: [-60, 0, 0] }), null, { ease: 'out' }],
    // A drives once more against the weight and gets nowhere
    [36, W({ at: [-37, -8, 45], yaw: 4, pitch: 67, spine: 12, head: -14, wfL: AL, wfR: [-74, -20, 12], fpR: -65, kR: [1, -0.1, -0.8], whR: [28, -16, 28], whL: [12, 22, 8], wL: [-60, 0, 0] }),
         W({ at: [78, 0, 54], yaw: 180, pitch: 62, spine: 14, head: -36, ...sprawl, hR: BLOCK, hL: NECK })],
    // A pulls the head out and backs away; B pushes off the shoulders and squares the hips
    [42, W({ at: [-45, -5, 52], yaw: 2, pitch: 56, spine: 18, head: -22, wfL: [-14, 10, 19], wfR: [-74, -20, 13], fpR: -40, hR: [40, -16, 52], hL: [38, 16, 50] }), null],
    [43, null, W({ at: [78, 0, 58], yaw: 180, pitch: 50, spine: 18, head: -32, wfL: [108, -26], fpL: -30, wfR: [112, 24], fpR: -30, hL: [46, 14, 62], hR: [46, -12, 64] })],
    [49, W({ at: [-54, -2, 60], pitch: 46, spine: 20, head: -30, wfL: [-34, 14], wfR: [-78, -19, 19], hR: [40, -16, 70], hL: [40, 16, 70] }),
         W({ at: [77, 0, 64], yaw: 180, pitch: 42, spine: 20, head: -32, wfL: [92, -22, 19], wfR: [112, 24], fpR: -20, hL: [44, 16, 76], hR: [44, -14, 78] })],
    [55, W({ at: [-62, -1, 66], pitch: 38, spine: 22, head: -32, wfL: [-46, 16, 19], wfR: [-82, -18], hR: [40, -16, 82], hL: [40, 16, 82] }),
         W({ at: [74, 0, 68], yaw: 180, pitch: 36, spine: 22, head: -34, wfL: [76, -20], wfR: [98, 20, 19], hL: [42, 16, 84], hR: [42, -16, 86] })],
    [61, W({ at: [-67, 0, 70], pitch: 33, spine: 24, head: -34, wfL: AL0, wfR: [-83, -17, 18] }),
         W({ at: [72, 0, 70], yaw: 180, pitch: 33, spine: 24, head: -34, wfL: [62, -18, 18], wfR: BR0 })],
    [66, W({ at: [-70, 0, 71], pitch: 31, wfL: AL0, wfR: AR0, hL: [42, 16, 90], hR: [42, -16, 90] }),
         W({ at: [70, 0, 71], yaw: 180, pitch: 31, wfL: BL0, wfR: BR0, hL: [42, 16, 90], hR: [42, -16, 90] })],
    [70, NA, NB, { ease: 'out' }],
  ],
  marks: {
    setup: [[14, 'Level change', 'event']],
    success: [[23, 'Grip'], [56, 'Mat'], [70, 'Control']],
    defense: [[22, 'Downblock'], [30, 'Sprawl'], [42, 'Break']],
  },
});
