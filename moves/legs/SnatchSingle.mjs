// Snatch single (right): from the collar tie A rips the collar hand free of B's wrist control while the other hand
// keeps B's elbow lifted, steps outside with the right foot and, bending at the waist with no knee down, snatches
// B's left leg up to the chest with both hands behind the knee; B hops after it. Ends in standing single-leg control.
// Defense: B downblocks the reaching arm, kicks the leg back out of the hands and circles away; both reset.
import { move, O } from '../../tools/dsl.mjs';
import { TA, TB, NA, NB } from '../../tools/poses_base.mjs';
import { W, toW, HSA, HSB, kneeR, kneeL, whiz, post } from './poses.mjs';

const ta = toW(TA), tb = toW(TB);
const AL = [-29, 12], AR0 = [-71, -26], AR = [-36, -36], BL = [29, -12], BR = [71, 26];      // tie feet; AR = after the outside step
const shL = O('upperarm_l', [2, 2, 6], { name: 'Right hand on the shoulder' }), block = O('upperarm_r', [5, -2, -4], { name: 'Downblock on the right arm' });

export default move({
  id: 'SnatchSingle', name: 'Snatch single', side: 'R', from: 'TIE', to: 'HIGH_SINGLE', failTo: 'NEUTRAL', actor: 'A',
  setup: [
    [0, TA, TB],
    // the collar hand is ripped down and back out of B's grip; the left hand keeps B's elbow up
    [3, W({ ...ta, at: [-51, -9, 75], pitch: 35, spine: 24, head: -28, hR: [28, -17, 96] }), null, { ease: 'out' }],
    [5, null, W({ ...tb, at: [50, 8, 78], pitch: 33, spine: 20, head: -26, hL: [38, 20, 84] })],
    // level change at the waist, right foot leaving for the outside step; B posts on the shoulder
    [6, W({ at: [-44, -16, 67], yaw: 8, pitch: 46, spine: 16, head: -40, wfL: AL, wfR: [-56, -34, 22], hL: TA.hL, hR: [36, -12, 58] }), null],
    [8, null, W({ ...tb, at: [50, 8, 77], pitch: 34, spine: 22, head: -24, hR: shL, hL: [36, 14, 72] })],
    // boundary: outside foot down, head inside under the chest, both hands arriving behind the knee
    [10, W({ at: [-28, -26, 60], yaw: 16, pitch: 60, spine: 8, head: -48, hyaw: 6, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ ...tb, at: [50, 8, 76], pitch: 36, spine: 22, head: -24, hR: shL, hL: O('upperarm_r', [2, -2, 6]) }), { easeA: 'in' }],
  ],
  success: [
    // the knee is scooped off the mat before B can sprawl; B overhooks and posts
    [14, W({ at: [-28, -22, 68], yaw: 12, pitch: 46, spine: 16, head: -38, hyaw: 10, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }), null, { ease: 'out' }],
    [15, null, W({ at: [48, 8, 82], yaw: 182, pitch: 24, roll: 4, spine: 20, head: -16, wfL: [12, -14, 30], fpL: -30, kL: [1, 0, 0.4], wfR: BR, fpR: -10, hL: whiz, hR: post })],
    // A straightens with the leg at the chest; B hops in on the right foot
    [18, W({ at: [-27, -18, 78], yaw: 8, pitch: 28, spine: 20, head: -22, hyaw: 14, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [44, 8, 91], yaw: 183, pitch: 12, roll: 6, spine: 16, head: -8, wfL: [-4, -14, 48], fpL: -30, kL: [1, 0, 0.6], wfR: [60, 22, 24], fpR: -25, hL: whiz, hR: post, eL: [0, 1, 0.4] })],
    [22, W({ at: [-26, -16, 81], yaw: 6, pitch: 24, spine: 22, head: -18, hyaw: 14, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [38, 8, 84], yaw: 184, pitch: 8, roll: 6, spine: 14, head: -6, hyaw: 10, wfL: [-14, -14, 48], fpL: -30, kL: [1, 0, 0.6], wfR: [48, 19], hL: whiz, hR: post, eL: [0, 1, 0.4] })],
    // the knee is pulled in to the hip, inside foot steps under; second hop
    [26, W({ at: [-26, -15, 82], yaw: 4, pitch: 22, spine: 22, stw: 4, head: -16, hyaw: 14, wfL: [-18, 10, 20], wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [32, 8, 91], yaw: 184, pitch: 4, roll: 6, spine: 12, stw: 8, head: -4, hyaw: 10, wfL: [-22, -14, 48], fpL: -30, kL: [1, 0, 0.6], wfR: [38, 17, 24], fpR: -25, hL: whiz, hR: post, eL: [0, 1, 0.4] })],
    [30, W({ at: [-26, -14, 82], yaw: 4, pitch: 22, spine: 22, stw: 4, head: -16, hyaw: 14, wfL: [-8, 8], wfR: AR, fyL: 14, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [29, 8, 84], yaw: 184, pitch: 4, roll: 6, spine: 12, stw: 8, head: -4, hyaw: 10, wfL: [-27, -14, 47], fpL: -30, kL: [1, 0, 0.6], wfR: [30, 16], hL: whiz, hR: post, eL: [0, 1, 0.4] })],
    [35, HSA, HSB, { ease: 'out' }],
  ],
  defense: [
    // B drops the left forearm onto the reaching arm and kicks the leg back; the hands close on nothing
    [12, null, W({ at: [55, 10, 70], yaw: 184, pitch: 44, spine: 18, head: -28, wfL: [50, -22, 22], fpL: -30, wfR: BR, hL: block, hR: shL }), { ease: 'out' }],
    [13, W({ at: [-26, -26, 57], yaw: 16, pitch: 64, spine: 10, head: -36, wfL: AL, wfR: AR, fyR: -14, hR: [48, -6, 38], hL: [46, 14, 44] }), null],
    // leg planted far back, hips square; B shoves the shoulders away and starts to circle to his right
    [16, null, W({ at: [60, 16, 66], yaw: 192, pitch: 42, spine: 18, head: -30, wfL: [72, -28], fpL: -25, wfR: BR, hL: block, hR: shL })],
    [17, W({ at: [-32, -22, 64], yaw: 12, pitch: 48, spine: 18, head: -34, wfL: AL, wfR: AR, fyR: -14, hR: [42, -14, 66], hL: [42, 14, 70] }), null],
    [22, W({ at: [-44, -16, 68], yaw: 6, pitch: 40, spine: 22, head: -34, wfL: AL, wfR: [-52, -34, 20], hR: [42, -16, 82], hL: [42, 16, 84] }),
         W({ at: [66, 16, 70], yaw: 192, pitch: 36, spine: 22, head: -34, wfL: [72, -28], wfR: [80, 26, 20], hL: [42, 16, 86], hR: [42, -16, 88] })],
    [27, W({ at: [-54, -8, 70], yaw: 2, pitch: 34, spine: 24, head: -34, wfL: [-40, 15, 19], wfR: [-70, -26] }),
         W({ at: [69, 8, 71], yaw: 186, pitch: 32, spine: 24, head: -35, wfL: [62, -22, 19], wfR: [84, 17] })],
    [32, W({ at: [-64, -2, 71], pitch: 31, wfL: [-54, 17], wfR: [-78, -22, 19] }),
         W({ at: [70, 2, 72], yaw: 182, pitch: 30, wfL: [54, -17], wfR: [84, 17] })],
    [37, NA, NB, { ease: 'out' }],
  ],
  marks: { setup: [[3, 'Tie cleared']], success: [[14, 'Snatch'], [18, 'Leg lifted']], defense: [[12, 'Downblock'], [16, 'Leg free']] },
});
