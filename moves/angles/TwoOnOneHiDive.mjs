// Two-on-one to high dive: A hangs on the Russian tie; when B straightens and rips the trapped arm back, A throws
// it by, drops under the shoulder and dives on the near (left) leg, right knee to the mat, head inside the hip.
// Follow-through: B hops the free leg back and loads A's back but the knee is already hugged in; SINGLE.
// Defense: B kicks the near leg back, drops the hips and whizzers the right shoulder; A is flattened and both reset; NEUTRAL.
// Calmed 2026-12-03 (one settle key into SINGLE instead of two; the rest was already only the technique).
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB, SA, SB, SPRAWL_B, SPRAWLED_A } from '../../tools/poses_base.mjs';
import { T2A, T2B } from '../../tools/poses_extra.mjs';
import { G, feet, NEU_A, NEU_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const A0 = feet(T2A), B0 = feet(T2B), A1 = feet(SA), B1 = feet(SB);
// SINGLE itself holds calf_l [3, 8, 8] and [4, -6, 2], and B's hands lie on spine_03 [-4, -14, 12] and [-4, 14, 12];
// the grips of the dive differ by a hair so that the last key seats the grips of the position afresh.
const KNEE_L = O('calf_l', [3, 8, 7.5], { name: 'Left hand behind the knee' }), KNEE_R = O('calf_l', [4, -6, 2.5], { name: 'Right hand behind the knee' });
const BACK_L = O('spine_03', [-4, -14, 12.5], { name: 'Left hand on the back' }), BACK_R = O('spine_03', [-4, 14, 12.5], { name: 'Right hand on the back' });
const WHIZ = O('spine_03', [8, -11, -4], { name: 'Whizzer: left arm over the right shoulder' });

export default liftToes(move({
  id: 'TwoOnOneHiDive', name: 'Two-on-one to high dive', from: 'TWO_ON_ONE', to: 'SINGLE', failTo: 'NEUTRAL', actor: 'A',
  setup: [
    [0, T2A, T2B],
    // A sinks the weight on the arm; B leans away, shoves A's head with the free hand and rips at the elbow
    [4, D(T2A, { pel: [-2, 0, 70], pitch: 37, spine: 26, head: -24 }), null],
    [5, null, G({ base: [38, 3], pel: [-2, 0, 71], pitch: 42, head: -24, hyaw: 20, HR: [8, 4, 109], FL: B0.L, FR: B0.R }, T2B)],
    [8, null, G({ base: [40, 4], pel: [-3, 0, 73], pitch: 38, spine: 24, head: -26, hyaw: 20, hL: [44, 24, 66], HR: [10, 2, 107], FL: B0.L, FR: B0.R }, T2B), { ease: 'in' }],
    // boundary: A lets go and throws the wrist up and across; B's posture pops up, A's level is already dropping
    [10, G({ base: [-30, -30], yaw: 14, pel: [0, 0, 63], pitch: 43, spine: 22, stw: 0, head: -32, hyaw: -6, HL: [6, -22, 64], HR: [2, -20, 96], FL: A0.L, FR: A0.R, fpR: -20 }, T2A),
         G({ base: [42, 4], yaw: 174, pel: [-5, 0, 75], pitch: 33, spine: 20, stw: 6, roll: 0, head: -30, hyaw: 12, HL: [4, 2, 112], eL: [0.4, 0.4, 0.6], HR: [2, -10, 104], FL: B0.L, FR: B0.R }, T2B)],
  ],
  success: [
    // the dive: lead foot steps in front of the leg, both hands snatch behind the knee as the right leg sweeps back
    [13, G({ base: [-35, -22], yaw: 12, pel: [0, 0, 55], pitch: 46, spine: 18, head: -36, hyaw: -8, hL: KNEE_L, hR: KNEE_R, FL: [-17, 4, 20], FR: [-52, -48, 18], fpR: -40 }, T2A),
         G({ base: [39, 3], yaw: 177, pel: [-5, 0, 76], pitch: 28, spine: 20, stw: 10, head: -32, HL: [12, 0, 116], eL: [0.4, 0.4, 0.6], HR: [0, 6, 100], FL: B0.L, FR: B0.R, fpR: -20 }, T2B), { easeA: 'in' }],
    // right knee down, head inside the hip; B has seen it too late: hands to the back, free leg hopping away
    [17, G({ base: [-38, -9], yaw: 6, pel: [0, 0, 50], pitch: 42, hL: KNEE_L, hR: KNEE_R, FL: A1.L, FR: [-70, -26, 12] }, SA),
         G({ base: [35, 3], yaw: 180, pel: [-6, 0, 77], pitch: 38, spine: 24, head: -24, hL: BACK_L, hR: BACK_R, FL: B1.L, FR: [64, 20, 21] }, SB), { easeA: 'out' }],
    // B drops the weight on A's back and pushes the head; A sits the hips under and hugs the knee to the chest
    [22, D(SA, { pel: [-1, 0, 51], pitch: 40, head: -34, hL: KNEE_L, hR: KNEE_R }),
         D(SB, { pel: [-9, 0, 78], pitch: 44, spine: 26, head: -22, hL: BACK_L, hR: BACK_R })],
    [34, SA, SB, { ease: 'out' }],
  ],
  defense: [
    // B's near leg is gone before the hands close: the hips shoot back and the left arm comes over A's right shoulder
    [13, G({ base: [-35, -24], yaw: 12, pel: [0, 0, 53], pitch: 50, spine: 18, head: -30, hyaw: -8, HL: [16, -8, 48], HR: [18, -26, 44], FL: [-17, 4, 20], FR: [-52, -48, 18], fpR: -40 }, T2A),
         G({ base: [52, 1], yaw: 180, pel: [-4, 0, 64], pitch: 52, spine: 20, stw: 0, roll: 0, head: -30, HL: [2, -34, 76], HR: [4, 10, 80], FL: [44, -18, 19], FR: B0.R, fpL: -30 }, T2B), { easeB: 'out' }],
    // sprawl: chest on the shoulders, whizzer sunk, both legs back; A is stretched out on the knees
    [18, D(SPRAWLED_A, { base: [-42, -8], yaw: 4, pel: [0, 0, 45], pitch: 70, head: -6, hL: [44, 16, 22], hR: [46, -14, 20] }),
         D(SPRAWL_B, { base: [68, 0], pel: [-4, 0, 48], pitch: 64, hL: WHIZ, eL: [0, 1, 0.3], hR: O('upperarm_l', [2, 2, 6]) })],
    [23, D(SPRAWLED_A, { base: [-44, -7], yaw: 3, pel: [0, 0, 44], pitch: 72, head: -4, hL: [40, 18, 18], hR: [42, -16, 18] }),
         D(SPRAWL_B, { base: [70, 0], pel: [-4, 0, 46], pitch: 66, hL: WHIZ, eL: [0, 1, 0.3], hR: O('upperarm_l', [2, 2, 6]) })],
    // B shoves off the shoulders and backs out; A pulls the knees under and comes up
    [29, G({ base: [-56, -4], yaw: 2, pel: [0, 0, 56], pitch: 54, spine: 20, head: -20, hL: [44, 14, 50], hR: [44, -16, 50], FL: [-34, 16, 14], FR: [-84, -20, 12], fpR: -55 }, NA),
         G({ base: [72, 0], pel: [0, 0, 62], pitch: 46, spine: 18, head: -30, hL: [46, 16, 70], hR: [46, -16, 70], FL: [60, -22, 14], FR: [100, 24, 13], fpR: -30 }, NB)],
    [35, G({ base: [-64, -1], pel: [0, 0, 68], pitch: 36, hL: [44, 16, 82], hR: [44, -16, 82], FL: [-42, 17, 20], FR: NEU_A.R }, NA),
         G({ base: [70, 0], pel: [0, 0, 69], pitch: 34, hL: [44, 16, 86], hR: [44, -16, 86], FL: NEU_B.L, FR: [90, 20, 20] }, NB)],
    [41, NA, NB, { ease: 'out' }],
  ],
  marks: { success: [[13, 'Throw-by'], [17, 'Knee down']], defense: [[13, 'Sprawl'], [18, 'Whizzer']] },
}));
