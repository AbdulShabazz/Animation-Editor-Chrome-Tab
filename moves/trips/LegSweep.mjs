// Foot sweep (right): from the collar tie A circles to his left and pulls, B side-steps to follow; as B's trailing
// left foot comes off the mat A sweeps it across with the right foot and wheels the upper body the opposite way.
// B drops to the left hip, posts and turns to the base; A covers the hips in the top position.
// Defense: B lifts the foot over the sweep, replants wide and squares up; A's leg swings through and he re-ties.
// Calmed 2026-12-03 (A's left foot steps once, straight to its place in TOP; no dip of A's hips on the cover). The setup
// and the first branch keys are unchanged: br_greco/LegSweepScrap uses them.
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, OA, OB } from '../../tools/poses_base.mjs';
import { W } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const GRIPS = { hR: TA.hR, hL: TA.hL }, BGRIPS = { hR: TB.hR, hL: TB.hL };     // the tie is kept until B is on the way down

export default liftToes(move({
  id: 'LegSweep', name: 'Foot sweep', side: 'R', from: 'TIE', to: 'TOP', failTo: 'TIE', actor: 'A',
  share: { frame: 13, mode: 'hold', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, TA, TB],
    // A circles to his left with the lead foot and draws the collar; B pulls back, then has to step in to follow
    [4, W({ base: [-50, -2], yaw: -6, pel: [0, 0, 76], pitch: 37, spine: 22, head: -30, ...GRIPS },
      { fL: [-34, 24, 22], fR: [-71, -26, 14], fwL: 6, fwR: -16 }), null],
    [6, null, W({ base: [50, 9], yaw: 180, pel: [0, 0, 77], pitch: 36, spine: 22, head: -32, ...BGRIPS },
      { fL: [29, -12, 14], fR: [71, 26, 14] })],
    [8, W({ base: [-50, 4], yaw: -10, pel: [0, 0, 75], pitch: 36, spine: 22, head: -30, ...GRIPS, fpR: -25 },
      { fL: [-36, 32, 14], fR: [-71, -26, 15], fwL: 2, fwR: -20 }), null],
    [10, null, W({ base: [47, 10], yaw: 178, pel: [0, 0, 76], pitch: 39, spine: 22, head: -30, ...BGRIPS },
      { fL: [23, -7, 21], fR: [71, 26, 14] })],
    // boundary: B's lead foot is about to land; A's right foot is already on its way to the ankle
    [12, W({ base: [-42, 8], yaw: -12, pel: [0, 0, 72], pitch: 24, spine: 20, head: -26, ...GRIPS },
      { fL: [-36, 32, 14], fR: [-20, -16, 18], fwL: 0, fwR: 30 }),
      W({ base: [46, 10], yaw: 178, pel: [0, 0, 77], pitch: 33, spine: 20, head: -28, ...BGRIPS, fpL: 10 },
        { fL: [17, -3, 18], fR: [71, 26, 14] }), { easeA: 'in' }],
  ],
  success: [
    // the sole catches the ankle just before it takes weight and carries it across; the hands wheel B the other way
    [15, W({ base: [-33, 8], yaw: -10, pel: [0, 0, 69], pitch: 9, spine: 18, stw: -10, head: -24, ...GRIPS },
      { fL: [-36, 32, 14], fR: [10, -7, 16], fwL: 0, fwR: 60, eR: [0, -1, 0.3] }),
      W({ base: [46, 10], yaw: 180, pel: [0, 0, 77], pitch: 26, roll: -5, spine: 18, head: -22, ...BGRIPS },
        { fL: [13, 2, 19], fR: [71, 26, 14] }), { ease: 'out' }],
    [18, W({ base: [-32, 8], yaw: -8, pel: [0, 0, 70], pitch: 16, spine: 20, stw: -24, head: -26, ...GRIPS },
      { fL: [-36, 32, 14], fR: [4, 28, 34], fwL: 0, fwR: 70, eR: [0, -1, 0.3] }),
      W({ base: [48, 0], yaw: 186, pel: [0, 0, 62], pitch: 28, roll: -42, spine: 24, head: -14, hR: TB.hR, fpR: -30 },
        { fL: [8, 36, 52], fR: [70, 28, 18], hL: [42, -46, 44] })],
    // B lands on the left hip and the posted hand; A puts the foot down and closes in
    [22, W({ base: [-12, 8], yaw: -12, pel: [0, 0, 62], pitch: 46, spine: 22, head: -32, hR: O('spine_03', [-8, 4, 10]), hL: O('upperarm_r', [-8, 6, 6]) },
      { fL: [-30, 30, 14], fR: [2, -4, 14], fwL: -6, fwR: -10 }),
      W({ base: [50, -14], yaw: 204, pel: [0, 0, 23], pitch: 2, roll: -40, spine: 30, head: -8 },
        { fL: [14, 22, 13], fR: [36, 34, 14], hL: [60, -58, 9], hR: [20, -4, 62], kL: [-0.7, 0.4, 0.6], kR: [-0.4, 0.6, 0.7] }), { easeB: 'in' }],
    // B turns over the posted hand toward the knees; A drops in behind the hips
    [29, W({ base: [0, 22], yaw: -20, pel: [0, 0, 56], pitch: 56, spine: 20, head: -34, hR: O('spine_01', [6, -10, -2]), hL: O('spine_01', [0, 8, 8]), fpR: -60 },
      { fL: [7.1, 47.7, 14], fR: [-34, 12, 12], fwL: 11, fwR: -20, kR: [0.9, -0.1, -0.5] }),
      W({ base: [38, -8], yaw: 275, pel: [0, 0, 36], pitch: 62, roll: -10, spine: 16, head: -20, fpL: -70, fpR: -70 },
        { fL: [8, 2, 11], fR: [14, 22, 11], hL: [44, -52, 9], hR: [50, -46, 9], kL: [0, -0.3, -0.9], kR: [0.1, -0.2, -0.9] })],
    [36, D(OA, { pel: [0, 0, 55], pitch: 60, hL: O('spine_02', [0, 10, 8]), hR: O('spine_01', [6, -12, -4]) }), D(OB, { base: [25, -2], yaw: -12, pel: [0, 0, 40], pitch: 86, hL: [56, 26, 8], hR: [58, -24, 8] })],
    [42, OA, OB, { ease: 'out' }],
  ],
  defense: [
    // B picks the foot up and the sweep passes underneath
    [15, W({ base: [-34, 8], yaw: -10, pel: [0, 0, 69], pitch: 14, spine: 18, stw: -10, head: -24, ...GRIPS },
      { fL: [-36, 32, 14], fR: [12, -6, 16], fwL: 0, fwR: 60 }),
      W({ base: [49, 10], yaw: 180, pel: [0, 0, 76], pitch: 32, spine: 20, head: -30, ...BGRIPS },
        { fL: [22, -4, 42], fR: [71, 26, 14], kL: [-0.9, -0.2, 0.4] }), { easeB: 'out' }],
    // the leg swings through; B replants wide and squares, A has to hop back onto both feet
    [19, W({ base: [-43, 6], yaw: -4, pel: [0, 0, 74], pitch: 24, spine: 20, stw: -8, head: -28, ...GRIPS },
      { fL: [-36, 32, 14], fR: [0, 26, 28], fwL: 0, fwR: 70 }),
      W({ base: [54, 8], yaw: 180, pel: [0, 0, 71], pitch: 34, spine: 20, head: -32, ...BGRIPS },
        { fL: [30, -20, 14], fR: [71, 26, 14] })],
    [25, W({ base: [-50, 0], yaw: -2, pel: [0, 0, 75], pitch: 34, spine: 22, head: -30, ...GRIPS },
      { fL: [-36, 32, 14], fR: [-52, -12, 14], fwL: 0, fwR: -12 }),
      W({ base: [52, 8], yaw: 180, pel: [0, 0, 74], pitch: 35, spine: 22, head: -30, ...BGRIPS },
        { fL: [30, -20, 14], fR: [71, 26, 14] })],
    [31, W({ base: [-48, -4], yaw: 0, pel: [0, 0, 76], pitch: 38, spine: 22, head: -30, ...GRIPS },
      { fL: [-31, 20, 21], fR: [-66, -22, 14] }),
      W({ base: [49, 8], yaw: 180, pel: [0, 0, 76], pitch: 38, spine: 22, head: -30, ...BGRIPS },
        { fL: [29, -15, 20], fR: [71, 26, 14] })],
    [36, TA, TB, { ease: 'out' }],
  ],
  marks: { success: [[15, 'Sweep'], [22, 'Hip on the mat']], defense: [[15, 'Foot lifted']] },
}));
