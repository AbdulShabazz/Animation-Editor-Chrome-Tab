// Knee-drop single (right): A switches his lead with a hop so the right foot is forward, and when B steps in to
// tie up he drives off the back foot and drops the right knee to the mat on the penetration step, head inside,
// both hands behind B's left knee; he posts the trail foot and settles on the knee with the leg (SINGLE).
// Defense: B throws both legs back, drives a crossface over the head and flattens A under a front headlock.
// Calmed 2026-12-03 (no hand flash on the switch; A stays on the knee instead of coming up off it and back down;
// one settle key into each end position, then a hold; see CALM of tools/dsl.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB, SA, SB, state } from '../../tools/poses_base.mjs';
import { W, UNDER_POST, UNDER_REACH, nearGrip } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [FHA, FHB] = state('FRONTHEAD', true);
const BR0 = [84, 17];
const AL = [-78, 16], AR = [-60, -19, 13];                     // A after the switch: left foot back, right foot forward (then the right ankle with the knee down)
const whiz = O('upperarm_r', [-4, 2, -12], { name: 'Whizzer over the right arm' });
const xface = O('head', [0, -9, -2], { name: 'Crossface' }), backL = O('spine_03', [-2, -10, 12], { name: 'Left hand on the back' });
const kneeDown = { wfR: AR, fpR: -55, kR: [1, -0.05, -0.8] };

export default liftToes(move({
  id: 'KneeDropSingle', name: 'Knee-drop single', side: 'R', from: 'NEUTRAL', to: 'SINGLE', failTo: 'FRONTHEAD (A bottom)', actor: 'A',
  setup: [
    [0, NA, NB],
    // hop switch: the right foot comes forward, the left goes back; B steps in
    [4, W({ at: [-70, 0, 74], pitch: 28, spine: 24, head: -34, wfL: [-66, 17, 19], wfR: [-72, -18, 19], hL: [42, 16, 88], hR: [42, -16, 88] }), null],
    [5, null, W({ at: [66, 0, 73], yaw: 180, pitch: 29, spine: 25, head: -34, wfL: [48, -17, 19], wfR: BR0, hL: [42, 16, 94], hR: [42, -16, 96] })],
    [7, W({ at: [-68, -2, 65], pitch: 40, spine: 20, head: -40, wfL: [-80, 17], wfR: [-62, -19], hL: [40, 16, 72], hR: [40, -14, 68] }), null, { ease: 'out' }],
    [9, null, W({ at: [57, 0, 72], yaw: 180, pitch: 31, spine: 25, head: -32, wfL: [34, -17], wfR: BR0, fpR: -15, hL: [46, 12, 96], hR: [48, -10, 98] })],
    // drive off the back foot under the reaching hands, the lead knee going down
    [10, W({ at: [-50, -6, 54], pitch: 48, spine: 12, head: -46, wfL: [-80, 17], fpL: -25, wfR: [-60, -19, 13], fpR: -30, kR: [1, 0, -0.3], hL: [38, 14, 54], hR: [40, -12, 50] }), null, { ease: 'in' }],
    // boundary: right knee on the mat, head inside under the chest, hands arriving behind the knee
    [12, W({ at: [-34, -8, 47], yaw: 2, pitch: 54, spine: 8, head: -48, hyaw: 6, wfL: AL, fpL: -40, ...kneeDown, hR: SA.hR, hL: SA.hL }),
         W({ at: [56, 0, 71], yaw: 180, pitch: 33, spine: 24, head: -24, wfL: [34, -17], wfR: BR0, fpR: -15, hL: O('upperarm_r', [2, -2, 6]), hR: O('upperarm_l', [2, 2, 6]) })],
  ],
  success: [
    // hands locked behind the knee, chest on the thigh; B overhooks and leans on the back but the leg is gone
    [15, W({ at: [-34, -8, 46], yaw: 2, pitch: 54, spine: 10, head: -44, hyaw: 8, wfL: AL, fpL: -40, ...kneeDown, hR: SA.hR, hL: SA.hL }), null, { ease: 'out' }],
    [16, null, W({ at: [56, 2, 68], yaw: 182, pitch: 44, spine: 18, head: -26, wfL: [34, -17], wfR: BR0, fpR: -20, hL: whiz, hR: SB.hR })],
    // trail foot steps up; the knee is pulled in and B's foot starts to slide
    [20, W({ at: [-34, -6, 53], yaw: 0, pitch: 46, spine: 16, head: -38, wfL: [-46, 16, 22], ...kneeDown, fpR: -60, hR: SA.hR, hL: SA.hL }), null],
    [21, null, W({ at: [52, 3, 75], yaw: 182, pitch: 36, spine: 22, head: -24, wfL: [26, -15, 17], wfR: BR0, fpR: -25, hL: SB.hL, hR: SB.hR })],
    // the trail foot is planted; the knee is pulled in to the chest and B has to hop the back foot in
    [25, W({ at: [-38, -5, 51], pitch: 39, spine: 19, head: -33, hyaw: -8, wfL: [-14, 14], wfR: [-68, -20, 15], fpR: -62, kR: [1, -0.1, -0.7], hR: SA.hR, hL: SA.hL }),
         W({ at: [47, 3, 81], yaw: 181, pitch: 34, spine: 24, head: -24, wfL: [18, -13, 15], wfR: [76, 22, 22], fpR: -25, hL: SB.hL, hR: SB.hR })],
    [30, SA, SB, { ease: 'inout' }],
    [36, SA, SB, { ease: 'out', reseat: true }],
  ],
  defense: [
    // B's legs go back before the hands lock and the right forearm is driven across A's face
    [14, null, W({ at: [60, 0, 64], yaw: 182, pitch: 50, spine: 14, head: -30, wfL: [62, -22, 22], fpL: -40, kL: [1, -0.2, 0.2], wfR: BR0, fpR: -25, hR: xface, hL: backL }), { ease: 'out' }],
    [15, W({ at: [-36, -8, 45], yaw: 2, pitch: 60, spine: 12, head: -30, hyaw: -30, htilt: -10, wfL: AL, fpL: -40, ...kneeDown, hR: [46, -16, 40], hL: [44, 10, 44] }), null],
    // sprawl: hips heavy on the shoulders, A is driven back and down to both knees
    [18, null, W({ at: [62, 0, 56], yaw: 182, pitch: 62, spine: 16, head: -36, wfL: [96, -26, 13], fpL: -40, kL: [0.4, 0.5, -0.6], wfR: [98, 24, 22], fpR: -40, hR: xface, hL: backL })],
    [21, W({ at: [-44, -4, 43], pitch: 76, spine: 12, head: -14, hyaw: -20, wfL: [-84, 15, 12], fpL: -70, kL: [1, 0.2, -0.8], wfR: [-72, -18, 12], fpR: -70, kR: [1, -0.2, -0.8], ...UNDER_POST }), null],
    // (A's hands are free until the last key and B's grips a hair off FA's, so the clip ends exactly on the game's
    // FRONTHEAD with the roles exchanged: see UNDER_REACH in poses.mjs; 2026-12-01)
    [28, D(FHA, UNDER_REACH), nearGrip(FHB), { ease: 'inout' }],
    [34, FHA, FHB, { ease: 'out' }],
  ],
  marks: { setup: [[4, 'Stance switch']], success: [[15, 'Leg captured']], defense: [[14, 'Sprawl'], [18, 'Crossface']] },
}));
