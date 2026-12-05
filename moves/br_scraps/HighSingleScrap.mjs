// High single scrap (right): the high single of moves/legs/HighSingle.mjs up to the leg at the chest; B whizzers the
// right arm, posts on the neck and hops. From there it is a scramble.
// Scrap success: A changes off: the left hand leaves the knee for the far leg and he drives through both; B goes
// down on his seat, turns away to his base and A climbs the hips and covers (TOP).
// Scrap fail: B lands the hop and hips in on the whizzer, bending A over the trapped arm; he limp-legs the leg out
// of the hands, drives A down and around onto hands and knees and spins in behind the hips (TOP, B on top).
// Calmed 2026-12-03 (the setup follows HighSingle.mjs, which no longer jabs; one settle key into TOP and a hold, see
// settleTop in ./poses.mjs and CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { CLIMB_A, FALL_B2 } from '../../tools/poses_base.mjs';
import Base from '../legs/HighSingle.mjs';
import { kneeR, kneeL, whiz, post } from '../legs/poses.mjs';
import { W, toW, Oy, KNEES, TOES, POSTED, settleTop } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const AL = [2, 2], AR = [-36, -36];                      // A's feet under the lifted leg (HighSingle)
const OA_L = [7.08, 47.66, 14], OA_R = [-41.9, 24.83, 11];   // A's feet in TOP (OA)
const farKnee = O('calf_r', [6, 5, 4], { name: 'Left arm around the far knee' });
const nearKnee = O('calf_l', [0, 10, 0], { name: 'Right arm around the near knee' });
const lifted = { fpL: -30, kL: [1, 0, 0.6] };
const waistL = O('spine_01', [0, 8, 4.5], { name: 'Left hand on the waist' }), waistR = O('spine_01', [0, -8, 4.5], { name: 'Right hand on the waist' });
const onHips = Oy('spine_01', [-2, -2, 10], 120, { name: 'Right hand on the hips' });
const onBack = Oy('spine_03', [-4, -6, 10], 46, { name: 'Left hand on the back' });

export default liftToes(move({
  id: 'HighSingleScrap', name: 'High single scrap', side: 'R', from: 'NEUTRAL', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  // HighSingle's setup and its first follow-through keys: the frames 0 to 24 are those of the high single itself
  setup: [...Base.setup, ...Base.success.slice(0, 5)],
  success: [
    // B lands the hop with the whizzer deep; A lets the knee slide down to the hip
    [27, W({ at: [-19, -14, 74], yaw: 5, pitch: 32, spine: 20, head: -24, hyaw: 12, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [44, 8, 84], yaw: 184, pitch: 8, roll: 6, spine: 14, head: -6, hyaw: 10, wfL: [-2, -14, 48], ...lifted, wfR: [58, 17], hL: whiz, hR: post, eL: [0, 1, 0.4] })],
    // change off: level drops, the left hand shoots across behind the far knee
    [30, W({ at: [-10, -10, 62], yaw: 2, pitch: 48, spine: 12, head: -38, wfL: AL, wfR: [-30, -24, 20], hR: kneeR, whL: [26, 16, 56] }), null, { ease: 'in' }],
    [31, null, W({ at: [46, 9, 82], yaw: 182, pitch: 14, roll: 4, spine: 18, head: -10, wfL: [-4, -38, 50], fpL: -30, kL: [1, 0.5, -0.8], wfR: [58, 17], whL: [18, -16, 86], hR: post })],
    // the drive through both legs: B is knocked off the hopping foot
    [34, W({ at: [0, -8, 54], yaw: -6, pitch: 58, spine: 8, head: -40, wfL: AL, fpL: -10, wfR: [-24, -18, 20], fpR: -30, hR: kneeR, hL: farKnee }),
         W({ at: [56, 10, 70], yaw: 180, pitch: -8, spine: 26, head: 4, wfL: [6, -40, 40], fpL: -20, kL: [1, 0.5, -0.6], wfR: [44, 20, 24], fpR: -10, hL: [14, 30, 76], hR: [12, -32, 78] }), { ease: 'out' }],
    // B lands on his seat with the hands behind him; A is in on the legs, on the right knee
    [38, W({ at: [6, -4, 45], yaw: -5, pitch: 70, spine: 8, head: -30, wfL: AL, wfR: [-30, -14, 12], fpR: -70, kR: [1, -0.15, -0.8], hR: nearKnee, hL: farKnee }),
         W({ at: [64, 4, 26], yaw: 178, pitch: -42, spine: 32, head: 18, wfL: [28, -36, 26], wfR: [28, 26, 24], kL: [0.5, 1, 0.6], kR: [0.6, -0.8, 0.8], fpL: 20, fpR: 20, hL: [-12, 24, 28], hR: [-12, -24, 28] }), { easeB: 'in' }],
    // B turns away onto the hip to get to his knees; A lets the legs go and climbs to the waist
    [42, W({ at: [-5, 10, 49], yaw: -6, pitch: 54, spine: 12, head: -22, wfL: [4, 22, 22], wfR: [-38, 2, 12], fpR: -70, kR: [1, -0.1, -0.8], hL: [30, 22, 58], hR: [34, -10, 54] }),
         W({ at: [64, 3, 25], yaw: 164, pitch: -38, spine: 34, head: 10, wfL: [30, -34, 22], wfR: [32, 22, 18], kL: [0.5, 1, 0.6], kR: [0.6, -0.8, 0.8], fpL: 20, fpR: 20, hL: [6, 30, 40], hR: [-10, -24, 26] })],
    [46, W({ ...toW(D(CLIMB_A, { base: [0, 16], pel: [0, 0, 50] })), wfL: OA_L, fpL: 0, fyL: 19, wfR: OA_R, fpR: -75, kR: [1, 0, -0.8], hL: waistL, hR: waistR }), D(FALL_B2, { base: [46, 0] }), { ease: 'out' }],
    // covered: both settle into the ride and hold it
    ...settleTop(67, false, true),
  ],
  defense: [
    // B lands the hop and turns the left hip in behind the whizzer; A's right shoulder is cranked down
    [27, W({ at: [-20, -14, 75], yaw: 10, pitch: 34, roll: 6, spine: 22, head: -18, hyaw: 10, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [44, 9, 85], yaw: 174, pitch: 14, roll: 4, spine: 18, head: -10, wfL: [0, -14, 46], ...lifted, wfR: [56, 18], hL: whiz, hR: post, eL: [0, 1, 0.4] })],
    [31, W({ at: [-20, -13, 69], yaw: 8, pitch: 50, roll: 6, spine: 24, head: -10, wfL: AL, wfR: AR, fyR: -14, hR: kneeR, hL: kneeL }),
         W({ at: [44, 7, 80], yaw: 168, pitch: 36, spine: 22, sbend: -12, head: -16, wfL: [2, -16, 40], fpL: -40, kL: [1, 0, 0.4], wfR: [54, 24, 22], fpR: -20, hL: whiz, hR: post })],
    // limp leg: the foot is pointed and whipped down and back through the hands
    [35, null, W({ at: [52, 8, 70], yaw: 168, pitch: 54, spine: 20, sbend: -10, head: -26, wfL: [36, -22, 24], fpL: -60, wfR: [54, 26], hL: whiz, hR: post }), { ease: 'out' }],
    [36, W({ at: [-19, -11, 56], yaw: 14, pitch: 74, roll: 8, spine: 20, head: -8, wfL: AL, wfR: AR, fyR: -14, hR: [36, -18, 40], hL: [42, 8, 44] }), null],
    // the leg is back on the mat and all of B's weight is on the whizzer; A is driven down to a knee and a hand
    [40, W({ at: [-19, -8, 50], yaw: 46, pitch: 78, roll: 6, spine: 18, head: -10, wfL: [-22, -22, 18], fpL: -40, wfR: [-22, -44, 12], fpR: -70, kR: [1, -0.2, -0.8], hL: [40, 20, 16], hR: [40, -20, 34] }),
         W({ at: [50, 6, 61], yaw: 166, pitch: 58, spine: 18, head: -30, wfL: [86, -20, 13], wfR: [78, 30, 13], ...TOES, hL: onBack, hR: post })],
    // hands and knees; B lets the arm go, keeps his chest on the back and runs round behind the hips
    [44, W({ at: [-20, -6, 45], yaw: 75, pitch: 84, spine: 2, head: -18, ...KNEES, ...POSTED }),
         W({ at: [39, 4, 60], yaw: 166, pitch: 56, spine: 18, head: -34, wfL: [84, -21, 13], wfR: [70, 24, 13], ...TOES, hL: onBack, hR: post })],
    [50, W({ at: [-21, -3, 45], yaw: 120, pitch: 84, spine: 0, head: -24, ...KNEES, ...POSTED }),
         W({ at: [25, -6, 58], yaw: 168, pitch: 58, spine: 20, head: -36, wfL: [42, -40, 21], wfR: [58, -4, 13], ...TOES, hL: onBack, hR: onHips })],
    [56, W({ at: [-22, -1, 46], yaw: 160, pitch: 84, spine: -2, head: -30, ...KNEES, ...POSTED }),
         W({ at: [13, -17, 56], yaw: 168, pitch: 60, spine: 20, head: -38, wfL: [-4, -49, 14], wfR: [46, -24, 13], fpR: -45, kR: [0.5, -0.2, -0.8], hL: onBack, hR: onHips })],
    ...settleTop(75, true),
  ],
  marks: {
    setup: [[16, 'Grip']],
    success: [[30, 'Change off'], [38, 'Mat'], [54, 'Control']],
    defense: [[27, 'Whizzer'], [35, 'Limp leg'], [44, 'Mat'], [62, 'Control']],
  },
}), { keep: [Base] });
