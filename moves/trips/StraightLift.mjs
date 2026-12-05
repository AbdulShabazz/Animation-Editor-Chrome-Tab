// Straight lift, mat return (right): from the rear body lock B sinks and fights the hands; A steps the right foot up,
// drives the hips under B and stands him straight up off the mat, B kicking and reaching. A turns to the right, tips
// B onto his side and returns him to the mat, then drives him flat and rides (broken down).
// Defense: B hooks A's right leg with the foot from the inside and drops the weight; A cannot stand him up and steps
// back to the rear stance.
// Calmed 2026-12-03 (no rebound of B's hips after the landing: one settle key into BROKEN, then hold; in the Fail A
// heaves once and no longer sinks and rises again).
import { move, D, O } from '../../tools/dsl.mjs';
import { RA, RB, KA, KB } from '../../tools/poses_base.mjs';
import { W } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const LOCK = { hL: RA.hL, hR: RA.hR };                 // the body lock, held until B is back on the mat
const PEEL = { hL: O('hand_l', [1, 2, 3], { name: 'Left hand peels the lock' }), hR: O('hand_r', [1, -2, 3], { name: 'Right hand peels the lock' }) };
const AL = [-1.6, 30.4, 14], AR = [-41.5, -5.6, 14];   // A's feet in the rear stance (pair space)
const AIN = [-10, -2, 14];                             // A's right foot stepped up between B's feet, under his hips
const BL = [30, 20, 14], BR = [4, -20, 14];            // B's feet

export default liftToes(move({
  id: 'StraightLift', name: 'Straight lift, mat return', side: 'R', from: 'REAR', to: 'BROKEN', failTo: 'REAR', actor: 'A',
  share: { frame: 13, mode: 'mid', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, RA, RB],
    // B sinks the hips and gets the hands on the lock; A steps the right foot up under him
    // (start, 2026-12-04: B starts slower from rest; written 'out', his head left frame 0 at up to 5 cm a frame)
    [3, null, W({ base: [14, 0], pel: [0, 0, 75], pitch: 32, spine: 20, head: -26, ...PEEL }, { fL: BL, fR: BR }), { ease: [0.5, 0, 0.6, 1] }],
    [4, W({ base: [-16, 6], yaw: -6, pel: [0, 0, 69], pitch: 32, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-28, -5, 22], fwL: 6, fwR: -10 }), null],
    [8, W({ base: [-10, 4], yaw: -4, pel: [0, 0, 62], pitch: 24, spine: 16, head: -22, hyaw: -25, ...LOCK },
      { fL: AL, fR: AIN, fwL: 6, fwR: -8 }),
      W({ base: [14, 0], pel: [0, 0, 72], pitch: 35, spine: 22, head: -24, ...PEEL }, { fL: BL, fR: BR })],
    // boundary: the hips are under B's and the back is straight; B is light on the heels
    [12, W({ base: [-6, 4], yaw: -4, pel: [0, 0, 58], pitch: 12, spine: 12, head: -18, hyaw: -25, ...LOCK },
      { fL: AL, fR: AIN, fwL: 6, fwR: -8 }),
      W({ base: [14, 0], pel: [0, 0, 75], pitch: 30, spine: 20, head: -24, ...PEEL, fpL: -12, fpR: -12 }, { fL: [30, 20, 15], fR: [4, -20, 15] }), { easeA: 'in' }],
  ],
  success: [
    // A stands up through the hips: B's feet leave the mat
    [16, W({ base: [-7, 4], yaw: -4, pel: [0, 0, 84], pitch: -2, spine: 4, head: -10, hyaw: -25, ...LOCK },
      { fL: AL, fR: AIN, fwL: 6, fwR: -8 }),
      W({ base: [12, 0], pel: [0, 0, 103], pitch: 14, spine: 14, head: -20, fpL: -30, fpR: -30 },
        { fL: [26, 18, 38], fR: [2, -18, 44], hL: [42, 32, 112], hR: [40, -36, 106] }), { ease: 'out' }],
    // top of the lift: B kicks and reaches for anything
    [20, W({ base: [-8, 4], yaw: -6, pel: [0, 0, 88], pitch: -6, spine: 2, head: -8, hyaw: -25, ...LOCK },
      { fL: AL, fR: AIN, fwL: 6, fwR: -8 }),
      W({ base: [10, 0], pel: [0, 0, 112], pitch: 8, roll: 6, spine: 12, head: -16, fpL: -30, fpR: -30 },
        { fL: [38, 16, 64], fR: [-2, -20, 48], hL: [44, 34, 128], hR: [36, -48, 120], kL: [1, 0.2, 0.2] })],
    // A turns to the right and tips him: head and shoulders go down, the legs swing out
    [24, W({ base: [-10, 2], yaw: -30, pel: [0, 0, 82], pitch: 8, spine: 8, head: -12, hyaw: -20, hL: O('spine_01', [10, 8, -4], { name: 'Left arm around the waist' }), hR: O('spine_01', [10, -10, -6], { name: 'Right arm around the waist' }) },
      { fL: [2, 30, 14], fR: AIN, fwL: -20, fwR: -40, eR: [-0.5, -0.85, 0.1] }),
      W({ base: [11, -2], yaw: -24, pel: [0, 0, 104], pitch: 34, roll: 36, spine: 14, head: -10, fpL: -30, fpR: -30 },
        { fL: [-10, 38, 74], fR: [-22, 16, 62], hL: [64, -12, 104], hR: [48, -68, 80] })],
    // B comes down on the right hip and forearm; A goes down with him
    [28, W({ base: [-14, 6], yaw: -24, pel: [0, 0, 54], pitch: 50, spine: 18, head: -28, hyaw: -15, hL: O('thigh_l', [-2, 6, 8]), hR: O('spine_02', [-8, 8, 10]), fpR: -65 },
      { fL: [2, 30, 14], fR: [-44, -30, 12], fwL: -10, fwR: -24, kR: [0.9, -0.1, -0.5] }),
      W({ base: [14, -14], yaw: -26, pel: [0, 0, 28], pitch: 76, twist: 46, spine: 12, head: -6 },
        { fL: [-30, 12, 30], fR: [-36, -8, 14], hL: [56, -10, 14], hR: [50, -44, 10] }), { easeB: 'in' }],
    // flat: one settle key into the ride, then hold
    [34, KA, KB, { ease: 'out' }],
    [40, KA, KB, { ease: 'out' }],
  ],
  defense: [
    // B threads the right foot back between A's legs and hooks the calf, sinking all his weight
    [15, W({ base: [-7, 4], yaw: -4, pel: [0, 0, 60], pitch: 18, spine: 12, head: -18, hyaw: -25, ...LOCK },
      { fL: AL, fR: AIN, fwL: 6, fwR: -8 }),
      W({ base: [12, 0], pel: [0, 0, 67], pitch: 40, spine: 22, head: -26, ...PEEL },
        { fL: BL, fR: [-15, -9, 25], fwR: -30, kR: [1, -0.2, -0.3] }), { easeB: 'out' }],
    // A heaves but B stays hooked to the leg: nothing leaves the mat
    [20, W({ base: [-8, 4], yaw: -4, pel: [0, 0, 69], pitch: 26, spine: 14, head: -18, hyaw: -25, ...LOCK },
      { fL: AL, fR: AIN, fwL: 6, fwR: -8 }),
      W({ base: [13, 0], pel: [0, 0, 70], pitch: 44, spine: 24, head: -22, ...PEEL, fpL: -20 },
        { fL: [30, 20, 16], fR: [-15, -9, 27], fwR: -30, kR: [1, -0.2, -0.3] })],
    // A steps back out to the rear stance; B gets the foot back under him
    [32, W({ base: [-16, 7], yaw: -6, pel: [0, 0, 69], pitch: 33, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-30, -10, 21], fwL: 6, fwR: -10 }),
      W({ base: [14, 0], pel: [0, 0, 75], pitch: 30, spine: 20, head: -22, ...PEEL }, { fL: BL, fR: [0, -22, 20] })],
    [38, RA, RB, { ease: 'out' }],
  ],
  marks: { success: [[16, 'Lift'], [28, 'Mat']], defense: [[15, 'Leg hooked']] },
}));
