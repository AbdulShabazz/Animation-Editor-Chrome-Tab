// Double-leg shot (controlled, knee down). A brings the hands up as if to tie and walks B's hands and weight up,
// then drops the level straight down under them and takes a penetration step outside B's right foot: head outside
// the right hip, the trail knee touches down and both arms close behind the knees. A steps the trail foot up under
// him, turns the corner and drives across; B's knees are pinched together and he is put on his left hip. A climbs
// the legs and covers the hips as B turns away to his base (TOP). Nobody leaves the mat: this is not the blast double.
// Defense: B drops both hands on the shoulders (down-block), throws both legs back and lands the hips on A's back
// (sprawl). A is driven back flat onto both knees, sits the hips back, pulls the head out and stands; both reset (NEUTRAL).
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB, OA, OB } from '../../tools/poses_base.mjs';
import { W, hipL, hipR, turnSide, turnFlat, COVER_A, COVER_B, RISE_A, RISE_B, AL0, AR0, BL0, BR0 } from './poses.mjs';

const AL = [12, 30];                                                  // A's lead foot after the penetration step
const BL = [40, -17], BR = [66, 17];                                  // B's feet after he has walked in
const dblL = O('calf_r', [5, 7, 6], { name: 'Left arm behind the right knee' }), dblR = O('calf_l', [6, -4, 2], { name: 'Right arm behind the left knee' });
const backL = O('spine_03', [-2, -14, 12], { name: 'Left hand on the back' }), backR = O('spine_03', [-2, 12, 12], { name: 'Right hand on the back' });
const blockR = O('upperarm_l', [5, -3, 4], { name: 'Right hand blocks the left shoulder' }), blockL = O('upperarm_r', [5, 3, 4], { name: 'Left hand blocks the right shoulder' });
const kneesA = { wfL: [-70, 34, 11], fpL: -75, kL: [1, 0.2, -0.8], wfR: [-72, 8, 11], fpR: -75, kR: [1, -0.2, -0.8] };    // flattened: both knees on the mat
const sprawl = { wfL: [106, -24, 13], fpL: -45, kL: [0.3, 0.4, -0.7], wfR: [110, 28, 13], fpR: -45, kR: [0.3, -0.4, -0.7] };

export default move({
  id: 'DoubleLegShot', name: 'Double-leg shot', from: 'NEUTRAL', to: 'TOP', failTo: 'NEUTRAL', actor: 'A',
  setup: [
    [0, NA, NB],
    // A's hands come up for a tie; B's hands come up to meet them
    [5, W({ at: [-67, 0, 73], pitch: 28, spine: 24, head: -32, wfL: AL0, wfR: AR0, hL: [44, 14, 104], hR: [46, -12, 106] }), null],
    [7, null, W({ at: [70, 0, 74], yaw: 180, pitch: 27, spine: 23, head: -31, wfL: BL0, wfR: BR0, hL: [44, 14, 104], hR: [44, -14, 106] })],
    // A walks in behind the hands, one foot and then the other; B pushes back into them and walks in too
    [10, W({ at: [-61, 0, 72], pitch: 30, spine: 24, head: -33, wfL: [-44, 17, 20], wfR: AR0, hL: [46, 12, 106], hR: [46, -12, 104] }), null],
    [12, null, W({ at: [65, 0, 73], yaw: 180, pitch: 30, spine: 24, head: -32, wfL: [47, -17, 20], wfR: BR0, hL: [46, 12, 102], hR: [46, -12, 104] })],
    [14, W({ at: [-55, 0, 70], pitch: 33, spine: 24, head: -34, wfL: [-36, 17], wfR: [-76, -17, 20], hL: [44, 14, 100], hR: [44, -14, 100] }), null],
    [16, null, W({ at: [60, 0, 73], yaw: 180, pitch: 32, spine: 24, head: -32, wfL: BL, wfR: [78, 17, 20], hL: [46, 12, 100], hR: [46, -12, 102] })],
    // level change: the hands drop away and the hips sink straight down under B's push
    [18, W({ at: [-48, 4, 56], pitch: 44, spine: 10, head: -44, wfL: [-36, 17], wfR: [-66, -15], fpR: -20, hL: [34, 16, 58], hR: [34, -16, 58] }), null, { ease: 'in' }],
    [20, W({ at: [-34, 15, 50], yaw: -2, pitch: 52, spine: 8, head: -48, wfL: [-10, 24, 19], wfR: [-66, -15], fpR: -35, whL: [8, 34, 52], whR: [10, -4, 54] }),
         W({ at: [57, 0, 73], yaw: 180, pitch: 32, spine: 24, head: -28, wfL: BL, wfR: BR, hL: [44, 14, 92], hR: [44, -14, 92] })],
    // boundary: the step has landed outside the right foot, head outside the hip, arms a hand's width from the knees
    [22, W({ at: [-20, 26, 47], yaw: -2, pitch: 58, spine: 6, head: -48, hyaw: 8, wfL: AL, wfR: [-60, 6, 17], fpR: -45, whL: [36, 28, 44], whR: [30, -12, 52] }),
         W({ at: [56, 0, 72], yaw: 180, pitch: 34, spine: 24, head: -24, wfL: BL, wfR: BR, hL: [42, 14, 80], hR: [38, -30, 84] }), { easeA: 'in' }],
  ],
  success: [
    // the hit: the trail knee touches down, the shoulder is in the hip crease and both arms close behind the knees
    [25, W({ at: [-14, 26, 45], yaw: -4, pitch: 56, spine: 8, head: -44, hyaw: 8, wfL: AL, wfR: [-50, 10, 12], fpR: -68, kR: [1, 0, -0.8], hL: dblL, hR: dblR }), null, { ease: 'out' }],
    [26, null, W({ at: [54, -2, 74], yaw: 180, pitch: 46, spine: 26, head: -14, wfL: BL, wfR: BR, fpR: -15, hL: backL, hR: backR })],
    // the trail foot steps up under the hips; B's knees are pulled together and his hips are pushed off line
    [30, W({ at: [-10, 24, 50], yaw: -8, pitch: 52, spine: 10, head: -40, hyaw: 8, wfL: AL, wfR: [-26, 6, 21], fpR: -25, hL: dblL, hR: dblR }), null],
    [31, null, W({ at: [56, -6, 72], yaw: 177, pitch: 40, roll: -6, spine: 26, head: -12, wfL: BL, wfR: [60, 8, 18], fpR: -20, hL: backL, hR: backR })],
    // A turns the corner and drives across off the outside foot; B tips over his left side and reaches for the mat
    [35, W({ at: [-2, 18, 54], yaw: -18, pitch: 50, spine: 10, head: -38, hyaw: 6, wfL: AL, fpL: -25, wfR: [0, 2], hL: dblL, hR: dblR }), null],
    [36, null, W({ at: [58, -12, 66], yaw: 174, pitch: 22, roll: -18, spine: 28, head: -6, wfL: [40, -19, 15], fpL: 10, wfR: [58, 2, 22], whL: [60, -48, 66], hR: backR })],
    // A goes after him, the lead foot leaving the mat; B is past his left foot and falling
    [39, W({ at: [0, 15, 50], yaw: -20, pitch: 55, spine: 10, head: -37, hyaw: 4, wfL: [2, 36, 19], fpL: -40, wfR: [0, 2], fpR: -20, hL: dblL, hR: dblR }),
         W({ at: [58, -15, 46], yaw: 172, pitch: -2, roll: -26, spine: 29, head: 0, wfL: [36, -26, 14], fpL: 10, wfR: [50, -2, 24], whL: [66, -46, 42], whR: [44, -4, 62] }), { ease: 'in' }],
    // B lands on the left hip and the posted hand; A lands chest on the thighs
    [43, W({ at: [2, 12, 46], yaw: -22, pitch: 60, spine: 10, head: -36, wfL: [-10, 38, 12], fpL: -60, kL: [1, 0.3, -0.7], wfR: [-14, 4, 18], fpR: -45, hL: dblL, hR: dblR }),
         W({ at: [58, -18, 23], yaw: 170, pitch: -26, roll: -32, spine: 30, head: 4, wfL: [30, -34, 13], kL: [0.9, 0.4, 0.3], wfR: [38, -8, 18], kR: [0.6, 0, 1], whL: [66, -53, 14], whR: [44, -2, 60] }), { easeB: 'out' }],
    // B turns away onto the side to get to his knees; A climbs the legs to the hips
    [49, W({ at: [0, 14, 46], yaw: -14, pitch: 66, spine: 14, head: -36, wfL: [-8, 44, 13], fpL: -40, wfR: [-36, 10, 12], fpR: -70, kR: [1, 0, -0.8], hL: hipL, hR: hipR }),
         turnSide(46, -12)],
    // flat on the stomach under A's chest, then the knees come up under the hips
    [55, W({ at: [-6, 16, 48], yaw: -10, pitch: 68, spine: 14, head: -36, wfL: [-2, 46, 13], fpL: -30, wfR: [-42, 20, 12], fpR: -70, kR: [1, 0, -0.8], hL: hipL, hR: hipR }),
         turnFlat(36, -5)],
    [62, D(OA, COVER_A), D(OB, COVER_B)],
    // B bases up and pushes back into him; A rides it and settles
    [68, D(OA, RISE_A), D(OB, RISE_B)],
    [74, OA, OB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // down-block: both hands drop on the shoulders and both feet are already leaving the mat
    [24, null, W({ at: [60, 0, 67], yaw: 180, pitch: 46, spine: 22, head: -30, wfL: [48, -18, 17], fpL: -15, wfR: [72, 18, 17], fpR: -15, hR: blockR, hL: blockL }), { ease: 'out' }],
    [25, W({ at: [-21, 25, 46], yaw: -2, pitch: 62, spine: 8, head: -36, hyaw: 8, wfL: AL, wfR: [-60, 6], fpR: -45, whL: [40, 30, 40], whR: [36, -8, 44] }), null],
    [28, null, W({ at: [66, 2, 58], yaw: 180, pitch: 58, spine: 16, head: -32, wfL: [88, -24, 19], fpL: -35, wfR: [96, 24, 19], fpR: -35, hR: blockR, hL: blockL })],
    [29, W({ at: [-27, 24, 45], yaw: -2, pitch: 68, spine: 10, head: -22, wfL: [4, 32, 16], fpL: -30, wfR: [-64, 8, 12], fpR: -60, kR: [1, 0, -0.8], whL: [34, 36, 24], whR: [30, -2, 26] }), null],
    // sprawl: the feet land far back, the hips drop on the shoulders; A is driven back flat onto both knees and the hands
    [32, null, W({ at: [74, 4, 51], yaw: 180, pitch: 63, spine: 12, head: -34, ...sprawl, hR: blockR, hL: blockL })],
    [33, W({ at: [-34, 22, 44], pitch: 76, spine: 10, head: -10, ...kneesA, whL: [18, 42, 8], whR: [16, 2, 8] }), null, { ease: 'out' }],
    // B keeps the weight on and shifts the hips; A can only hold his base
    [38, W({ at: [-36, 22, 45], pitch: 74, spine: 12, head: -14, ...kneesA, whL: [18, 42, 8], whR: [16, 2, 8] }),
         W({ at: [75, 6, 50], yaw: 183, pitch: 64, spine: 12, head: -36, ...sprawl, hR: blockR, hL: blockL })],
    // A sits the hips back and pulls the head out; B pushes off the shoulders and hops the feet in
    [44, W({ at: [-48, 18, 44], pitch: 60, spine: 18, head: -22, ...kneesA, whL: [2, 36, 20], whR: [0, 0, 20] }),
         W({ at: [78, 2, 58], yaw: 180, pitch: 50, spine: 18, head: -32, wfL: [100, -22, 18], fpL: -30, wfR: [110, 28], fpR: -30, hL: [46, 14, 60], hR: [46, -12, 62] })],
    [47, W({ at: [-51, 15, 48], pitch: 56, spine: 19, head: -25, wfL: [-54, 32, 20], fpL: -40, wfR: [-72, 8, 11], fpR: -75, kR: [1, -0.2, -0.8], hL: [36, 14, 40], hR: [36, -16, 38] }), null],
    [50, W({ at: [-54, 12, 52], pitch: 50, spine: 20, head: -28, wfL: [-40, 30], wfR: [-72, 8, 11], fpR: -75, kR: [1, -0.2, -0.8], hL: [38, 14, 56], hR: [38, -16, 54] }),
         W({ at: [77, 1, 64], yaw: 180, pitch: 42, spine: 20, head: -32, wfL: [92, -20], wfR: [104, 24, 19], hL: [44, 16, 74], hR: [44, -14, 76] })],
    [56, W({ at: [-62, 6, 62], pitch: 42, spine: 22, head: -32, wfL: [-40, 30], wfR: [-80, -8, 19], hL: [40, 16, 74], hR: [40, -16, 74] }),
         W({ at: [75, 0, 68], yaw: 180, pitch: 36, spine: 22, head: -34, wfL: [78, -18, 19], wfR: [98, 20], hL: [42, 16, 84], hR: [42, -16, 86] })],
    [62, W({ at: [-66, 3, 67], pitch: 36, spine: 24, head: -34, wfL: [-48, 24, 19], wfR: [-84, -14], hL: [42, 16, 84], hR: [42, -16, 84] }),
         W({ at: [73, 0, 70], yaw: 180, pitch: 33, spine: 24, head: -34, wfL: [64, -17], wfR: [90, 18, 19] })],
    [68, W({ at: [-69, 1, 70], pitch: 32, wfL: AL0, wfR: [-84, -16, 17] }),
         W({ at: [71, 0, 71], yaw: 180, pitch: 31, wfL: [58, -17, 18], wfR: BR0 })],
    [72, W({ at: [-70, 0, 71], pitch: 31, wfL: AL0, wfR: AR0, hL: [42, 16, 90], hR: [42, -16, 90] }),
         W({ at: [70, 0, 71], yaw: 180, pitch: 31, wfL: BL0, wfR: BR0, hL: [42, 16, 90], hR: [42, -16, 90] })],
    [76, NA, NB, { ease: 'out' }],
  ],
  marks: {
    setup: [[18, 'Level change', 'event']],
    success: [[25, 'Impact'], [43, 'Mat'], [62, 'Control']],
    defense: [[24, 'Downblock'], [32, 'Sprawl'], [44, 'Break']],
  },
});
