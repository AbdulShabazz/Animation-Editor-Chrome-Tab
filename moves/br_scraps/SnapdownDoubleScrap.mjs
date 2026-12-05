// Snap-down double scrap: the snap-down double of SnapdownDouble.mjs is neither finished nor stopped. B gets the left
// leg back and drives a crossface, A keeps the right leg with the head outside the hip and is driven to a knee.
// Scrap success: A gets the foot back under him and stands up with the leg; B turns his back and hops once to pull it
// free and dives for the mat; A hauls the hips back in, lets the leg go and drops on top (TOP).
// Scrap fail: A lets the leg slip; B whips it out, sprawls again and crossfaces him flat to the mat, then drags
// the near arm, turns him and spins in behind the hips (TOP with the roles exchanged, B on top).
// Calmed 2026-12-03 (B's standing foot no longer slides before the hop; one settle key into TOP and a hold, see
// settleTop in ./poses.mjs and CALM of tools/dsl.mjs).
// Calmed again 2026-12-03 (at most three steps for A: the trail foot comes back under him onto its place of TOP while
// the lead foot sets on its own place, both together; he stands up with the leg there and drops to the knee on top
// without another step).
import { move, O } from '../../tools/dsl.mjs';
import Base, { AL2, BR1, dblL } from './SnapdownDouble.mjs';
import { W, Oy, KNEES, TOES, POSTED, settleTop } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const knR = O('calf_r', [5, -4, 8], { name: 'Right hand behind the right knee' });
const knL = O('calf_r', [3, 6, 2], { name: 'Left hand locked behind the knee' });
const ankL = O('foot_r', [0, 4, 5], { name: 'Left hand on the ankle' }), ankR = O('foot_r', [0, -3, 3], { name: 'Right hand on the ankle' });
const xface = O('upperarm_l', [4, 4, 0], { name: 'Crossface to the far arm' });
const backL = O('spine_02', [-2, -8, 12], { name: 'Left hand on the back' });
const kneeR = { fpR: -72, kR: [1, -0.1, -0.8] };         // A's right knee on the mat
const A_KNEE = [-40, 10, 12], A_FOOT = [-56, 31];        // A's right ankle kneeling, and the foot posted flat where its knee drops into TOP
const A_LEAD = [7, 47.7];                                // A's lead foot on its place of TOP (OA), set as the trail foot comes under
const B_BACK = [100, -24, 13];                           // B's left foot thrown back
const held = { fpR: -50, kR: [1, 0.1, -0.6] };

const onBack = Oy('spine_01', [3, -3, 9], 325, { name: 'Right arm over the hips' });
const hipL = Oy('thigh_l', [0, 4, 8], 325, { name: 'Left hand on the near hip' });
const farHip = Oy('spine_01', [0, -11, 8], -45, { name: 'Right arm around the far hip' });
const nearArm = Oy('upperarm_l', [4, 2, -12], -90, { name: 'Left hand on the near arm' });

export default liftToes(move({
  id: 'SnapdownDoubleScrap', name: 'Snap-down double scrap', from: 'TIE', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  setup: [
    ...Base.setup,
    // B kicks the left leg back and drives the forearm across the face; A's right arm loses that thigh and joins the left
    [20, null, W({ at: [47, -3, 66], yaw: 178, pitch: 48, spine: 18, head: -28, wfL: [66, -24, 24], fpL: -40, wfR: BR1, hR: xface, whL: [6, 6, 76] }), { ease: 'out' }],
    [21, W({ at: [-14, 28, 49], yaw: -6, pitch: 68, spine: 6, head: -40, hyaw: 14, wfL: AL2, wfR: [-52, 2, 13], fpR: -60, hL: dblL, hR: knR }), null],
    // the leg lands far back and the hips drop on the shoulder; A's trail knee is driven to the mat
    [23, null, W({ at: [52, -1, 58], yaw: 176, pitch: 54, spine: 16, head: -32, wfL: B_BACK, ...TOES, wfR: [62, 14], fpR: -15, hR: xface, hL: backL })],
    [24, W({ at: [-10, 28, 44], yaw: -7, pitch: 74, spine: 8, head: -34, hyaw: 16, wfL: AL2, wfR: A_KNEE, ...kneeR, hL: dblL, hR: knR }), null],
    // boundary: A on a knee with the leg hugged to his chest, B's back knee down and his hips on the shoulder
    [26, W({ at: [-6, 28, 42], yaw: -8, pitch: 78, spine: 8, head: -30, hyaw: 16, wfL: AL2, wfR: A_KNEE, ...kneeR, hL: dblL, hR: knR }),
         W({ at: [56, 0, 53], yaw: 176, pitch: 56, roll: 6, spine: 14, head: -30, wfL: B_BACK, ...TOES, wfR: [72, 14, 13], ...held, hR: xface, hL: backL })],
  ],
  success: [
    // the trail foot comes back under him and he starts to lift; B has to hop the back leg in
    [30, W({ at: [-6, 27, 54], yaw: -7, pitch: 62, spine: 10, head: -32, hyaw: 10, wfL: A_LEAD, wfR: A_FOOT, fpR: -10, hL: dblL, hR: knR }),
         W({ at: [54, -2, 66], yaw: 178, pitch: 42, spine: 16, head: -30, wfL: [96, -23, 14], fpL: -30, wfR: [58, 12, 22], ...held, hR: xface, hL: backL })],
    // up with the leg at the hip; B is on one foot and pushes on the head
    [34, W({ at: [-8, 26, 68], yaw: -6, pitch: 42, spine: 16, head: -26, hyaw: 10, wfL: A_LEAD, wfR: A_FOOT, hL: knL, hR: knR }),
         W({ at: [50, -4, 80], yaw: 186, pitch: 26, spine: 18, head: -20, wfL: [84, -22], wfR: [24, 12, 50], fpR: -30, kR: [1, 0, 0.3], hR: xface, hL: [36, 22, 96] }), { easeA: 'out' }],
    // B turns his back and hops away to rip the leg out; it trails behind him in A's hands
    [38, W({ at: [-6, 23, 70], yaw: -8, pitch: 42, spine: 16, head: -24, wfL: A_LEAD, wfR: A_FOOT, hL: ankL, hR: ankR }),
         W({ at: [50, -8, 82], yaw: 228, pitch: 30, spine: 18, head: -22, wfL: [68, -18, 22], wfR: [18, 10, 62], fpR: -40, kR: [-0.6, 0, -0.8], hL: [40, 20, 90], hR: [36, -18, 80] })],
    [43, W({ at: [-4, 21, 68], yaw: -12, pitch: 44, spine: 16, head: -26, wfL: A_LEAD, wfR: A_FOOT, hL: ankL, hR: ankR }),
         W({ at: [45, -12, 74], yaw: 282, pitch: 52, spine: 16, head: -30, wfL: [54, -10], wfR: [18, 8, 60], fpR: -60, kR: [-0.6, 0, -0.8], hL: [40, 18, 58], hR: [40, -16, 54] })],
    // he dives for the mat on his hands; A hauls the hips back in and lets the leg down
    [48, W({ at: [-4, 20, 60], yaw: -16, pitch: 56, spine: 16, head: -30, wfL: A_LEAD, wfR: A_FOOT, fpR: -20, hL: hipL, hR: onBack }),
         W({ at: [34, -8, 48], yaw: 325, pitch: 80, spine: 4, head: -34, ...KNEES, fL: [-36, 16, 11], fR: [-40, -16, 16], ...POSTED, hL: [52, 22, 10], hR: [52, -22, 10] }), { easeB: 'in' }],
    [54, W({ at: [-5, 20, 54], yaw: -15, pitch: 62, spine: 18, head: -34, wfL: A_LEAD, wfR: [-42, 25, 11], ...kneeR, hL: hipL, hR: onBack }),
         W({ at: [26, -2, 46], yaw: 350, pitch: 86, spine: 0, head: -26, ...KNEES, ...POSTED })],
    // covered: both settle into the ride and hold it
    ...settleTop(73),
  ],
  defense: [
    // A posts the trail foot to come up; B whips the caught leg out of the arms and sprawls again
    [29, W({ at: [-7, 27, 42], yaw: -9, pitch: 74, spine: 9, head: -22, hyaw: 10, wfL: AL2, wfR: A_KNEE, ...kneeR, hL: [48, 6, 34], hR: [46, -18, 30] }),
         W({ at: [57, 0, 53], yaw: 178, pitch: 52, spine: 14, head: -34, wfL: B_BACK, ...TOES, wfR: [92, 18, 22], hR: xface, hL: backL }), { easeB: 'out' }],
    // both legs back, the crossface and the hips drive him down onto his elbows
    [33, W({ at: [-10, 26, 43], yaw: -12, pitch: 80, spine: 6, head: -8, hyaw: -20, wfL: [-30, 42, 12], fpL: -72, kL: [1, 0.2, -0.8], wfR: [-46, 6, 12], ...kneeR, hL: [50, 22, 10], hR: [52, -18, 10] }),
         W({ at: [60, 2, 53], yaw: 180, pitch: 56, spine: 14, head: -36, wfL: B_BACK, wfR: [102, 26, 13], ...TOES, hR: xface, hL: backL })],
    [37, W({ at: [-12, 24, 32], yaw: -16, pitch: 88, spine: 2, head: -10, hyaw: -20, wfL: [-76, 44, 12], fpL: -80, kL: [-0.3, 0.3, -1], wfR: [-80, 8, 12], fpR: -80, kR: [-0.3, -0.2, -1], hL: [48, 26, 8], hR: [50, -22, 8], eL: [-0.4, 1, 0], eR: [-0.4, -1, 0] }),
         W({ at: [56, 2, 50], yaw: 182, pitch: 60, spine: 16, head: -36, wfL: [96, -26, 13], wfR: [98, 22, 13], ...TOES, hR: xface, hL: backL })],
    // B drags the near arm and runs his feet in; A is turned to his right as he gets his knees back under him
    [42, W({ at: [-14, 20, 40], yaw: -45, pitch: 86, spine: 4, head: -14, hyaw: -14, ...KNEES, ...POSTED }),
         W({ at: [46, 0, 52], yaw: 184, pitch: 58, spine: 16, head: -34, wfL: [88, -30, 13], wfR: [86, 16, 13], ...TOES, hR: farHip, hL: backL })],
    [47, W({ at: [-18, 14, 42], yaw: -90, pitch: 84, spine: 2, head: -20, ...KNEES, ...POSTED }),
         W({ at: [33, -8, 56], yaw: 178, pitch: 56, spine: 18, head: -34, wfL: [74, -36, 13], wfR: [72, 6, 13], ...TOES, hR: farHip, hL: nearArm })],
    // chest on the back, B drops in behind the hips
    [52, W({ at: [-20, 8, 45], yaw: -135, pitch: 84, spine: 0, head: -26, ...KNEES, ...POSTED }),
         W({ at: [20, -16, 56], yaw: 172, pitch: 58, spine: 20, head: -36, wfL: [26, -50, 20], wfR: [58, -22, 13], fpR: -45, kR: [0.5, -0.2, -0.8], hR: farHip, hL: nearArm })],
    [57, W({ at: [-22, 3, 46], yaw: -168, pitch: 84, spine: -2, head: -30, ...KNEES, ...POSTED }),
         W({ at: [10, -20, 54], yaw: 168, pitch: 62, spine: 20, head: -38, wfL: [-4, -49, 14], wfR: [44, -25, 12], fpR: -72, kR: [1, 0, -0.8], hR: farHip, hL: nearArm })],
    ...settleTop(77, true),
  ],
  marks: {
    setup: [[6, 'Snap'], [20, 'Half sprawl']],
    success: [[34, 'Lift'], [48, 'Mat'], [60, 'Control']],
    defense: [[29, 'Limp leg'], [37, 'Mat'], [42, 'Spin'], [64, 'Control']],
  },
}), { keep: [Base] });
