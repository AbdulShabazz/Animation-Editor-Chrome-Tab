// Blast double scrap: the blast double of moves/legs/BlastDouble.mjs is neither finished nor stopped. B gets one leg
// back (half sprawl) and whizzers; A keeps the right leg with the head outside the hip and is driven to a knee, B's
// back knee comes down and his hips hang on A's shoulder: both are on the mat and scramble.
// Scrap success: A sucks the knee in, steps up outside it and comes up behind the leg; B has to turn away to his base
// and A covers the hips (TOP).
// Scrap fail: B limp-legs the leg free, sprawls all the way and cranks the whizzer; A is flattened and spun to hands
// and knees and B drops in behind the hips (TOP with the roles exchanged, B on top).
// Calmed 2026-12-03 (B's back foot no longer hops out and back; A follows the turning hips without rocking; one
// settle key into TOP and a hold, see settleTop in ./poses.mjs and CALM of tools/dsl.mjs).
import { move, O } from '../../tools/dsl.mjs';
import Base from '../legs/BlastDouble.mjs';
import { W, Oy, KNEES, TOES, POSTED, settleTop } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const AL = [-12, 36], BR = [54, 7];                      // BlastDouble: A's lead foot after the penetration step, B's right foot
const dblL = Base.setup[Base.setup.length - 1][1].hL;    // 'Left arm around the right thigh' (the same grip is carried on)
const knR = O('calf_r', [5, -4, 8], { name: 'Right hand behind the right knee' });
const whizR = O('upperarm_l', [4, -6, -10], { name: 'Whizzer over the left arm' });
const backL = O('spine_02', [-2, -8, 12], { name: 'Left hand on the back' });
const kneeR = { fpR: -72, kR: [1, -0.1, -0.8] };         // A's right knee on the mat
const A_KNEE = [-50, 6, 12];                             // ankle of A's kneeling leg
const B_BACK = [92, -30, 13], B_HELD = [64, 10, 13];     // B's left foot thrown back; the caught right leg
const held = { wfR: B_HELD, fpR: -50, kR: [1, 0.1, -0.6] };
const OA_L = [7.08, 47.66, 14], OA_R = [-41.9, 24.83, 11];   // A's feet in TOP (OA), where they land on the step up

/** Shared keys: BlastDouble's setup, then the half sprawl and both wrestlers going to the mat. Boundary on frame 25. */
export const BOUNDARY = 25;
export const SETUP = [
  ...Base.setup,
  // B kicks the left leg back and hooks the whizzer; A's right arm loses that thigh and joins the left on the right leg
  [15, null, W({ at: [38, -9, 65], yaw: 178, pitch: 48, spine: 18, head: -28, wfL: [58, -34, 24], fpL: -40, wfR: [57, 8], hR: whizR, whL: [-4, 2, 74] }), { ease: 'out' }],
  [16, W({ at: [-26, 25, 49], yaw: -6, pitch: 68, spine: 6, head: -44, wfL: AL, wfR: [-60, -2, 20], fpR: -40, hL: dblL, hR: knR }), null],
  // the leg lands far back and the hips drop on the shoulder; A's trail knee is driven to the mat
  [19, null, W({ at: [44, -7, 58], yaw: 176, pitch: 54, spine: 16, head: -32, wfL: B_BACK, ...TOES, wfR: [61, 9], fpR: -15, hR: whizR, hL: backL })],
  [20, W({ at: [-21, 25, 44], yaw: -7, pitch: 74, spine: 8, head: -36, wfL: AL, wfR: A_KNEE, ...kneeR, hL: dblL, hR: knR }), null],
  [22, null, W({ at: [46, -6, 54], yaw: 176, pitch: 56, roll: 5, spine: 14, head: -32, wfL: B_BACK, ...TOES, ...held, hR: whizR, hL: backL })],
  // boundary: A on a knee with the leg hugged to his chest, B's back knee down and his hips on the shoulder; nobody has it yet
  [BOUNDARY, W({ at: [-16, 25, 42], yaw: -8, pitch: 78, spine: 8, head: -30, hyaw: 8, wfL: AL, wfR: A_KNEE, ...kneeR, hL: dblL, hR: knR }),
             W({ at: [47, -6, 53], yaw: 176, pitch: 56, roll: 6, spine: 14, head: -30, wfL: B_BACK, ...TOES, ...held, hR: whizR, hL: backL })],
];

const onBack = Oy('spine_01', [3, -3, 9], 272, { name: 'Right arm over the hips' });
const underR = Oy('thigh_r', [4, -4, -8], 198, { name: 'Right arm under the thigh' });
const hipR = Oy('thigh_r', [-2, -5, 6], 198, { name: 'Left hand on the right hip' });
const hipL = Oy('thigh_l', [0, 4, 8], 312, { name: 'Left hand on the near hip' });
const farHip = Oy('spine_01', [0, -11, 8], -45, { name: 'Right arm around the far hip' });
const nearArm = Oy('upperarm_l', [4, 2, -12], -90, { name: 'Left hand on the near arm' });

export default liftToes(move({
  id: 'BlastDoubleScrap', name: 'Blast double scrap', from: 'NEUTRAL', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  setup: SETUP,
  success: [
    // A sucks the knee in under his chest and gets the head up; B hangs on the whizzer
    [29, W({ at: [-11, 25, 47], yaw: -10, pitch: 68, spine: 10, head: -34, hyaw: 6, wfL: AL, wfR: A_KNEE, ...kneeR, hL: dblL, hR: knR }),
         W({ at: [51, -9, 54], yaw: 182, pitch: 54, roll: 6, spine: 16, head: -26, wfL: B_BACK, ...TOES, wfR: [66, 12, 13], fpR: -50, kR: [1, 0.1, -0.6], hR: whizR, hL: backL })],
    // the outside foot steps up around the leg, the right arm goes over the hips; B starts to turn away
    [33, W({ at: [-9, 23, 50], yaw: -14, pitch: 64, spine: 12, head: -26, wfL: [0, 47, 22], wfR: A_KNEE, ...kneeR, hL: hipR, hR: underR }),
         W({ at: [49, -10, 46], yaw: 198, pitch: 72, roll: 4, spine: 10, head: -30, wfL: [88, -24, 13], ...TOES, wfR: [62, 14, 12], fpR: -70, kR: [1, 0.1, -0.8], hR: [40, -22, 20], hL: [42, 22, 20] }), { easeA: 'out' }],
    // B is on hands and knees crawling out from under; A rides up the leg onto the hips
    [38, W({ at: [-3, 19, 53], yaw: -20, pitch: 62, spine: 14, head: -24, wfL: OA_L, wfR: OA_R, ...kneeR, hL: hipR, hR: underR }),
         W({ at: [46, -14, 45], yaw: 232, pitch: 80, spine: 4, head: -30, ...KNEES, ...POSTED })],
    [44, W({ at: [-3, 18, 54], yaw: -19, pitch: 62, spine: 15, head: -27, wfL: OA_L, wfR: OA_R, ...kneeR, hL: hipR, hR: onBack }),
         W({ at: [40, -15, 46], yaw: 272, pitch: 82, spine: 2, head: -34, ...KNEES, ...POSTED, hL: [60, 24, 8] })],
    // B keeps turning to face away; A follows the hips round to the left side
    [50, W({ at: [-4, 19, 54], yaw: -17, pitch: 62, spine: 16, head: -30, wfL: OA_L, wfR: OA_R, ...kneeR, hL: hipL, hR: onBack }),
         W({ at: [33, -11, 46], yaw: 312, pitch: 84, spine: 0, head: -30, ...KNEES, ...POSTED, hR: [60, -24, 8] })],
    [56, W({ at: [-5, 20, 53], yaw: -15, pitch: 62, spine: 18, head: -34, wfL: OA_L, wfR: OA_R, ...kneeR, hL: hipL, hR: onBack }),
         W({ at: [26, -4, 45], yaw: 344, pitch: 86, spine: 0, head: -26, ...KNEES, ...POSTED })],
    // covered: both settle into the ride and hold it
    ...settleTop(78),
  ],
  defense: [
    // limp leg: B points the toe and whips the caught leg back out of the arms, cranking the whizzer
    [28, null, W({ at: [48, -5, 54], yaw: 178, pitch: 58, spine: 14, head: -34, wfL: B_BACK, ...TOES, wfR: [86, 16, 22], hR: whizR, hL: backL }), { ease: 'out' }],
    [29, W({ at: [-18, 25, 42], yaw: -9, pitch: 78, spine: 8, head: -14, hyaw: -18, wfL: [-30, 38, 14], fpL: -30, wfR: A_KNEE, ...kneeR, hL: [50, 6, 30], hR: [48, -18, 26] }), null],
    // full sprawl: both legs back, the hips heavy on the shoulders; A is flattened onto hands and knees
    [32, null, W({ at: [50, -4, 52], yaw: 180, pitch: 58, spine: 14, head: -36, wfL: B_BACK, wfR: [94, 22, 13], ...TOES, hR: whizR, hL: backL })],
    [33, W({ at: [-22, 24, 38], yaw: -14, pitch: 86, spine: 4, head: -8, hyaw: -20, wfL: [-56, 38, 12], fpL: -72, kL: [1, 0.2, -0.8], wfR: A_KNEE, ...kneeR, hL: [50, 22, 8], hR: [52, -18, 8] }), null],
    // the whizzer turns A to his right; B runs his feet in behind the shoulder and reaches for the far hip
    [38, W({ at: [-20, 20, 40], yaw: -45, pitch: 86, spine: 4, head: -14, hyaw: -14, ...KNEES, ...POSTED }),
         W({ at: [42, -2, 54], yaw: 182, pitch: 56, spine: 16, head: -34, wfL: [82, -33, 13], wfR: [82, 14, 13], ...TOES, hR: farHip, hL: backL })],
    [44, W({ at: [-20, 14, 44], yaw: -90, pitch: 84, spine: 2, head: -20, ...KNEES, ...POSTED }),
         W({ at: [30, -10, 56], yaw: 178, pitch: 56, spine: 18, head: -34, wfL: [60, -40, 13], wfR: [70, 6, 13], ...TOES, hR: farHip, hL: nearArm })],
    // chest on the back, B drops behind the hips; A keeps turning to get his base under him
    [50, W({ at: [-21, 8, 45], yaw: -135, pitch: 84, spine: 0, head: -26, ...KNEES, ...POSTED }),
         W({ at: [18, -17, 56], yaw: 172, pitch: 58, spine: 20, head: -36, wfL: [24, -50, 20], wfR: [56, -22, 13], fpR: -45, kR: [0.5, -0.2, -0.8], hR: farHip, hL: nearArm })],
    [56, W({ at: [-22, 3, 46], yaw: -168, pitch: 84, spine: -2, head: -30, ...KNEES, ...POSTED }),
         W({ at: [10, -20, 54], yaw: 168, pitch: 62, spine: 20, head: -38, wfL: [-4, -49, 14], wfR: [44, -25, 12], fpR: -72, kR: [1, 0, -0.8], hR: farHip, hL: nearArm })],
    ...settleTop(76, true),
  ],
  marks: {
    setup: [[15, 'Half sprawl'], [20, 'Mat']],
    success: [[33, 'Step up'], [44, 'Go behind'], [65, 'Control']],
    defense: [[28, 'Limp leg'], [38, 'Spin'], [63, 'Control']],
  },
}), { keep: [Base] });
