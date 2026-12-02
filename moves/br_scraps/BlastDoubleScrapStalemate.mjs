// Blast double scrap, stalemate: the same half sprawl and scramble on the mat as BlastDoubleScrap.mjs, but neither
// wrestler gets control. A comes up with the leg, B gets the back leg under him, kicks the caught leg free and shoves
// the shoulders away; both fight back to their feet, separate and square up again (NEUTRAL).
import { single, D, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import Base, { SETUP, BOUNDARY } from './BlastDoubleScrap.mjs';
import { W, TOES } from './poses.mjs';

const AL = [-12, 36];                                    // A's lead foot (planted since the penetration step)
const last = SETUP[SETUP.length - 1];
const dblL = last[1].hL, knR = last[1].hR, whizR = last[2].hR, backL = last[2].hL;   // the grips of the scramble, carried on
const shoveL = O('upperarm_r', [-2, -4, 4], { name: 'Left hand shoves the shoulder', blendOut: 2 }), shoveR = O('upperarm_l', [-2, 4, 4], { name: 'Right hand shoves the shoulder', blendOut: 2 });

export default single({
  id: 'BlastDoubleScrapStalemate', name: 'Blast double scrap, stalemate', from: 'NEUTRAL', to: 'NEUTRAL', actor: 'A',
  branchOf: Base,   // shares the frames up to the boundary with the move's Success and Fail (tools/dsl.mjs, 2026-12-01)
  keys: [
    ...SETUP,
    // A drives into the leg on his knee; B gives a hop of ground with the back foot and sits his hips back on the shoulder
    [29, W({ at: [-9, 25, 46], yaw: -10, pitch: 70, spine: 10, head: -34, hyaw: 6, wfL: AL, wfR: [-50, 6, 12], fpR: -72, kR: [1, -0.1, -0.8], hL: dblL, hR: knR }),
         W({ at: [53, -8, 55], yaw: 180, pitch: 54, roll: 6, spine: 16, head: -26, wfL: [100, -34, 15], ...TOES, wfR: [70, 10, 13], fpR: -50, kR: [1, 0.1, -0.6], hR: whizR, hL: backL })],
    // both build up: A's trail foot comes under him, B walks the back leg in under his hips
    [34, W({ at: [-14, 25, 54], yaw: -7, pitch: 60, spine: 12, head: -30, wfL: AL, wfR: [-44, 2, 14], fpR: -30, hL: dblL, hR: knR }),
         W({ at: [50, -6, 65], yaw: 178, pitch: 44, spine: 16, head: -30, wfL: [80, -26, 14], fpL: -20, wfR: [64, 10, 20], fpR: -40, kR: [1, 0.1, -0.4], hR: whizR, hL: backL })],
    // B kicks the leg down and back out of the arms and shoves the shoulders away
    [40, W({ at: [-26, 22, 62], yaw: -5, pitch: 48, spine: 18, head: -30, wfL: AL, wfR: [-52, -4], hL: [42, 12, 52], hR: [42, -14, 48] }),
         W({ at: [50, -5, 68], yaw: 180, pitch: 42, spine: 18, head: -30, wfL: [70, -24], wfR: [74, 12, 20], fpR: -30, hL: shoveL, hR: shoveR }), { easeB: 'out' }],
    // they come apart: A is pushed back onto his heels, B's leg lands behind him
    [46, W({ at: [-44, 13, 68], yaw: -2, pitch: 34, spine: 22, head: -32, wfL: [-26, 28, 20], wfR: [-62, -8], hL: [42, 16, 84], hR: [42, -16, 82] }),
         W({ at: [60, -3, 72], yaw: 180, pitch: 32, spine: 22, head: -32, wfL: [66, -22], wfR: [84, 17], hL: [46, 14, 88], hR: [46, -14, 86] })],
    [52, W({ at: [-54, 6, 70], pitch: 34, spine: 24, head: -34, wfL: [-42, 22], wfR: [-74, -14, 20], hL: [42, 16, 90], hR: [40, -16, 86] }),
         W({ at: [63, -1, 72], yaw: 180, pitch: 32, spine: 24, head: -34, wfL: [60, -20, 20], wfR: [84, 17], hL: [42, 16, 92], hR: [42, -16, 88] })],
    [58, W({ at: [-64, 2, 71], pitch: 31, wfL: [-50, 19, 19], wfR: [-84, -17], hL: [43, 15, 96], hR: [40, -17, 88] }),
         W({ at: [68, 0, 72], yaw: 180, pitch: 30, wfL: [54, -17], wfR: [84, 17], hL: [40, 17, 88], hR: [43, -15, 96] })],
    // squared up again: both circle the hands and settle into the stance
    [64, D(NA, { pel: [2, 0, 70], pitch: 32, hL: [44, 14, 98], hR: [40, -18, 86] }), D(NB, { pel: [-1, 0, 73], pitch: 28, hL: [40, 18, 86], hR: [44, -14, 96] })],
    [70, NA, NB, { ease: 'out' }],
  ],
  marks: [[BOUNDARY, 'Scrap', 'branch'], [15, 'Half sprawl', 'event'], [20, 'Mat', 'event'], [40, 'Break', 'event'], [58, 'Stalemate', 'event']],
});
