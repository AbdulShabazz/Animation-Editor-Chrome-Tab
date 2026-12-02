// Snatch single leg to a finish (right): A steps in and drags B's lead wrist down; when B yanks the hand back and
// stands taller, A steps outside and snatches the left leg to the chest, makes B hop in, then runs the pipe (back
// step, chest on the thigh, the leg pulled back and down in a circle) so B sits, and covers the hips for TOP.
// Defense: B sinks a deep whizzer, hops back on one foot, shoves the head away and kicks the leg down and free.
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB, OA, OB } from '../../tools/poses_base.mjs';
import { W, kneeR, kneeL, whiz, post } from './poses.mjs';

const AL0 = [-54, 17], AR0 = [-84, -17], BL0 = [54, -17], BR0 = [84, 17];        // stance feet
const AL = [-24, 9], AR = [-12, -46];                                             // A after the step in and the outside step
const wrist = O('hand_l', [-2, -2, 2], { name: 'Right hand on the wrist', blendOut: 1 }), shove = O('head', [-3, 7, 5], { name: 'Right hand shoving the head' });
const lift = { fpL: -30, kL: [1, 0, 0.6], eL: [0, 1, 0.8] };

export default move({
  id: 'SnatchSingleLeg', name: 'Snatch single leg, run the pipe', side: 'R', from: 'NEUTRAL', to: 'TOP', failTo: 'NEUTRAL', actor: 'A',
  share: { frame: 15, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, NA, NB],
    // step in reaching for the lead wrist; B comes forward to hand-fight
    [4, W({ at: [-62, -2, 72], pitch: 30, spine: 25, head: -35, wfL: [-40, 13, 21], wfR: AR0, hR: [46, -12, 96], hL: [40, 16, 94] }), null],
    [5, null, W({ at: [67, 0, 72], yaw: 180, pitch: 30, spine: 25, head: -34, wfL: [49, -17, 20], wfR: BR0, hL: [48, 14, 96], hR: [40, -16, 98] })],
    // wrist caught and dragged down across the body; B grabs the forearm to peel it off
    [7, W({ at: [-50, -4, 70], pitch: 34, spine: 24, head: -34, wfL: AL, wfR: AR0, fpR: -15, hR: wrist, hL: [42, 14, 90] }), null, { ease: 'out' }],
    [8, null, W({ at: [62, 0, 72], yaw: 180, pitch: 33, spine: 25, stw: 8, head: -32, wfL: [44, -17], wfR: BR0, hL: [50, 6, 76], hR: [44, -2, 84] })],
    // B rips the hand back up; A lets go, drops at the waist and the right foot leaves for the outside step
    [10, W({ at: [-40, -12, 62], yaw: 8, pitch: 46, spine: 16, head: -42, wfL: AL, wfR: [-52, -38, 22], hR: [38, -12, 56], hL: [36, 14, 62] }), null],
    [11, null, W({ at: [63, 0, 76], yaw: 180, pitch: 24, spine: 22, head: -30, wfL: [44, -17], wfR: BR0, hL: [26, 22, 104], hR: [40, -14, 90] })],
    // boundary: outside foot down, head inside, hands arriving behind the knee of the light lead leg
    [14, W({ at: [-24, -28, 60], yaw: 18, pitch: 60, spine: 8, head: -48, hyaw: 6, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [63, 0, 75], yaw: 180, pitch: 28, spine: 24, head: -26, wfL: [44, -17], wfR: BR0, hL: O('upperarm_r', [2, -2, 6]), hR: [42, -14, 84] }), { easeA: 'in' }],
  ],
  success: [
    // snatch: the knee is scooped to the chest; B overhooks and posts
    [17, W({ at: [-20, -24, 68], yaw: 14, pitch: 46, spine: 16, head: -38, hyaw: 10, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }), null, { ease: 'out' }],
    [18, null, W({ at: [61, 2, 82], yaw: 182, pitch: 22, roll: 4, spine: 20, head: -16, wfL: [26, -16, 30], fpL: -30, kL: [1, 0, 0.4], wfR: BR0, fpR: -10, hL: whiz, hR: post })],
    // A stands tall with the leg and B has to hop in twice
    [21, W({ at: [-20, -20, 78], yaw: 10, pitch: 28, spine: 20, head: -22, hyaw: 14, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [54, 5, 91], yaw: 183, pitch: 12, roll: 6, spine: 16, head: -8, wfL: [8, -14, 48], ...lift, wfR: [72, 18, 24], fpR: -25, hL: whiz, hR: post })],
    [24, null, W({ at: [47, 6, 84], yaw: 184, pitch: 8, roll: 6, spine: 14, head: -6, hyaw: 10, wfL: [-2, -14, 48], ...lift, wfR: [60, 18], hL: whiz, hR: post })],
    [25, W({ at: [-22, -16, 81], yaw: 8, pitch: 22, spine: 22, head: -18, hyaw: 14, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }), null],
    [27, null, W({ at: [40, 7, 91], yaw: 184, pitch: 6, roll: 6, spine: 12, head: -4, hyaw: 10, wfL: [-10, -14, 48], ...lift, wfR: [48, 17, 24], fpR: -25, hL: whiz, hR: post })],
    [30, W({ at: [-24, -14, 80], yaw: 4, pitch: 22, spine: 22, head: -18, hyaw: 14, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [32, 8, 85], yaw: 184, pitch: 3, roll: 6, spine: 12, stw: 8, head: -4, hyaw: 10, wfL: [-18, -14, 47], ...lift, wfR: [36, 16], hL: whiz, hR: post })],
    // run the pipe: chest onto the thigh, right foot back-steps in a circle, the leg is pulled back and down
    [34, W({ at: [-32, -10, 66], yaw: -8, pitch: 44, spine: 20, head: -24, hyaw: 12, wfL: AL, wfR: [-44, -40, 22], hR: kneeR, hL: kneeL }),
         W({ at: [39, 6, 68], yaw: 182, pitch: 6, roll: 8, spine: 26, head: -8, wfL: [-24, -16, 38], fpL: -20, kL: [1, 0, 0.5], wfR: [36, 16], whL: [26, -32, 76], hR: [20, -30, 64] }), { easeA: 'in' }],
    [38, W({ at: [-38, -6, 54], yaw: -16, pitch: 60, spine: 16, head: -26, hyaw: 14, wfL: AL, wfR: [-70, -22], fyR: -20, hR: kneeR, hL: kneeL }),
         W({ at: [44, 6, 38], yaw: 180, pitch: -10, roll: 4, spine: 30, head: 4, wfL: [-30, -14, 28], fpL: -10, kL: [1, 0, 0.6], wfR: [36, 16], kR: [0.5, -0.2, 1], whL: [46, -32, 46], whR: [62, 34, 40] })],
    // B sits, right hand posted behind; A lets the knee go and comes up the leg for the hips
    [42, W({ at: [-30, -2, 52], yaw: -14, pitch: 60, spine: 16, head: -30, hyaw: 10, wfL: AL, wfR: [-70, -22], fyR: -20, fpR: -30, hR: kneeR, hL: kneeL }),
         W({ at: [46, 6, 19], yaw: 180, pitch: -46, spine: 32, head: 18, wfL: [-18, -10, 22], fpL: 10, kL: [1, 0, 0.5], wfR: [36, 16], kR: [0.5, -0.2, 1], whL: [58, -28, 14], whR: [60, 26, 18] }), { easeB: 'out' }],
    // B turns away onto the left hip to get to the base; A covers
    [47, W({ at: [-18, 12, 48], yaw: -10, pitch: 66, spine: 14, head: -36, wfL: [-22, 40, 13], wfR: [-58, 6, 12], fpL: -50, fpR: -70, hL: O('spine_01', [0, 8, 4]), hR: O('spine_01', [0, -8, 4]) }),
         W({ at: [34, 2, 24], yaw: 0, pitch: 72, twist: -78, spine: 10, head: -4, wfL: [-2, -4, 12], wfR: [6, -26, 14], fpL: -60, fpR: -40, whL: [74, -4, 9], whR: [66, -22, 28] })],
    [52, D(OA, { pel: [0, 0, 50], pitch: 66 }), D(OB, { pel: [0, 0, 36], pitch: 88, hL: [56, 26, 8], hR: [58, -24, 8] })],
    [57, OA, OB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // the knee still comes off the mat, but B's whizzer is in to the armpit and the hips are back
    [17, W({ at: [-20, -24, 68], yaw: 14, pitch: 46, spine: 16, head: -38, hyaw: 10, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }), null, { ease: 'out' }],
    [18, null, W({ at: [63, 3, 80], yaw: 186, pitch: 28, roll: 4, spine: 22, head: -22, wfL: [30, -16, 28], fpL: -30, kL: [1, 0, 0.4], wfR: BR0, fpR: -10, hL: whiz, hR: shove })],
    // B hops back on the right foot cranking the whizzer; A's shoulder is driven down and the head shoved away
    [21, W({ at: [-17, -22, 72], yaw: 12, pitch: 40, roll: 6, spine: 22, stw: -8, head: -14, hyaw: -22, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [64, 5, 90], yaw: 186, pitch: 22, roll: 4, spine: 20, head: -18, wfL: [28, -18, 42], fpL: -30, kL: [1, 0, 0.5], wfR: [90, 18, 24], fpR: -25, hL: whiz, hR: shove })],
    [25, W({ at: [-14, -22, 72], yaw: 12, pitch: 42, roll: 8, spine: 22, stw: -10, head: -8, hyaw: -30, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [67, 5, 83], yaw: 186, pitch: 22, roll: 2, spine: 20, head: -20, wfL: [32, -19, 40], fpL: -45, kL: [1, 0, 0.3], wfR: [94, 18], hL: whiz, hR: shove })],
    // the leg is straightened and kicked down and back through the hands
    [29, W({ at: [-14, -20, 68], yaw: 10, pitch: 48, spine: 20, head: -20, hyaw: -10, wfL: AL, wfR: AR, fyR: -14, hR: [48, -8, 48], hL: [46, 12, 54] }),
         W({ at: [73, 3, 76], yaw: 183, pitch: 32, spine: 22, head: -28, wfL: [58, -20, 22], fpL: -40, wfR: [94, 18], hL: [44, 16, 78], hR: [46, -10, 86] }), { easeB: 'in' }],
    [33, W({ at: [-32, -14, 70], yaw: 6, pitch: 38, spine: 24, head: -34, wfL: AL, wfR: [-30, -42, 20], hR: [42, -16, 82], hL: [42, 16, 84] }),
         W({ at: [75, 0, 71], yaw: 180, pitch: 33, spine: 24, head: -34, wfL: [64, -20], wfR: [94, 18], hL: [42, 16, 86], hR: [42, -16, 88] })],
    // both back out to their stances
    [37, W({ at: [-38, -8, 71], yaw: 3, pitch: 33, wfL: [-30, 11, 19], wfR: [-54, -32] }),
         W({ at: [74, 0, 72], yaw: 180, pitch: 31, wfL: [64, -20], wfR: [88, 17, 19] })],
    [41, W({ at: [-52, -4, 71], pitch: 32, wfL: [-44, 15], wfR: [-70, -24, 19] }),
         W({ at: [72, 0, 72], yaw: 180, pitch: 30, wfL: [58, -18, 19], wfR: BR0 })],
    [45, W({ at: [-64, -1, 72], pitch: 31, wfL: [-50, 16, 19], wfR: AR0 }), W({ at: [70, 0, 72], yaw: 180, wfL: BL0, wfR: BR0 })],
    [49, NA, NB, { ease: 'out' }],
  ],
  marks: { setup: [[7, 'Wrist drag']], success: [[17, 'Snatch'], [34, 'Run the pipe'], [42, 'Mat']], defense: [[18, 'Whizzer'], [29, 'Kicks free']] },
});
