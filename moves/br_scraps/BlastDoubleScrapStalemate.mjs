// Blast double scrap, stalemate: the same half sprawl and scramble on the mat as BlastDoubleScrap.mjs, but neither
// wrestler gets control. A keeps the leg on his knee, B gets the back leg under him, kicks the caught leg free and shoves
// the shoulders away; A comes up off the knee as they separate, and both square up again (NEUTRAL).
// Calmed 2026-12-03 (no drive into the leg and hop back before both build up; A stays on the knee until the break and
// comes up and back to the stance in one step; no circling of the hands, the stance is held; see CALM of tools/dsl.mjs).
import { single, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import Base, { SETUP, BOUNDARY } from './BlastDoubleScrap.mjs';
import { W, TOES } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const AL = [-12, 36];                                    // A's lead foot (planted since the penetration step)
const A_KNEE = [-50, 6, 12], kneeR = { fpR: -72, kR: [1, -0.1, -0.8] };   // A's right knee on the mat (BlastDoubleScrap)
const last = SETUP[SETUP.length - 1];
const dblL = last[1].hL, knR = last[1].hR, whizR = last[2].hR, backL = last[2].hL;   // the grips of the scramble, carried on
const shoveL = O('upperarm_r', [-2, -4, 4], { name: 'Left hand shoves the shoulder', blendOut: 2 }), shoveR = O('upperarm_l', [-2, 4, 4], { name: 'Right hand shoves the shoulder', blendOut: 2 });

export default liftToes(single({
  id: 'BlastDoubleScrapStalemate', name: 'Blast double scrap, stalemate', from: 'NEUTRAL', to: 'NEUTRAL', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...SETUP,
    // B builds up, walking the back leg in under his hips; A stays on the knee with the leg
    [34, W({ at: [-14, 25, 50], yaw: -7, pitch: 62, spine: 12, head: -30, wfL: AL, wfR: A_KNEE, ...kneeR, hL: dblL, hR: knR }),
         W({ at: [50, -6, 65], yaw: 178, pitch: 44, spine: 16, head: -30, wfL: [80, -26, 14], fpL: -20, wfR: [66, 12, 24], fpR: -40, kR: [1, 0.1, -0.4], hR: whizR, hL: backL })],
    // B kicks the leg down and back out of the arms and shoves the shoulders away, the back foot still coming in
    [40, W({ at: [-24, 23, 52], yaw: -5, pitch: 54, spine: 18, head: -30, wfL: AL, wfR: A_KNEE, ...kneeR, hL: [42, 12, 52], hR: [42, -14, 48] }),
         W({ at: [50, -5, 68], yaw: 180, pitch: 42, spine: 18, head: -30, wfL: [64, -22, 15], wfR: [76, 14, 22], fpR: -30, hL: shoveL, hR: shoveR }), { easeB: 'out' }],
    // they come apart, one step per foot: A is pushed up and back off the knee onto his feet, B's leg lands behind him;
    // both square up
    [46, W({ at: [-44, 13, 64], yaw: -2, pitch: 36, spine: 22, head: -32, wfL: [-30, 27, 22], wfR: [-64, -6, 20], fpR: -30, hL: [42, 16, 82], hR: [42, -16, 80] }),
         W({ at: [62, -3, 72], yaw: 180, pitch: 32, spine: 22, head: -32, wfL: [58, -19, 21], wfR: [84, 17], hL: [44, 15, 88], hR: [44, -15, 88] })],
    [51, W({ at: [-60, 4, 71], pitch: 32, spine: 24, head: -34, wfL: [-54, 17], wfR: [-76, -14, 20], hL: [42, 16, 90], hR: [42, -16, 90] }),
         W({ at: [68, -1, 72], yaw: 180, pitch: 31, spine: 24, head: -34, wfL: [54, -17], wfR: [84, 17], hL: [42, 16, 92], hR: [42, -16, 92] })],
    [56, NA, NB, { ease: 'out' }],
    [70, NA, NB, { ease: 'out' }],
  ],
  marks: [[BOUNDARY, 'Scrap', 'branch'], [15, 'Half sprawl', 'event'], [20, 'Mat', 'event'], [40, 'Break', 'event'], [56, 'Stalemate', 'event']],
}), { keep: [Base] });
