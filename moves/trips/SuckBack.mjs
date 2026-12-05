// Suck-back mat return (right): from the rear body lock B leans away and fights the hands; A steps the right foot
// back to open the side, sags the hips and hangs on the lock, pulling B straight back and down to the right.
// B sits to the right hip and posts, then turns to the knees; A covers the hips in the top position.
// Defense: B leans forward over a widened base and peels the hands; A is pulled back onto the hips in the rear stance.
// Calmed 2026-12-03 (no rocking of A's hips on the cover).
import { move, D, O } from '../../tools/dsl.mjs';
import { RA, RB, OA, OB } from '../../tools/poses_base.mjs';
import { W } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const LOCK = { hL: RA.hL, hR: RA.hR };                 // the body lock, held until B is on the mat
const FIGHT = { hL: RB.hL, hR: RB.hR };                // B's hands on the locking arms
const PEEL = { hL: O('hand_l', [1, 2, 3], { name: 'Left hand peels the lock' }), hR: O('hand_r', [1, -2, 3], { name: 'Right hand peels the lock' }) };
const AL = [-1.6, 30.4, 14], AR = [-41.5, -5.6, 14];   // A's feet in the rear stance (pair space)
const BL = [30, 20, 14], BR = [4, -20, 14];            // B's feet

export default liftToes(move({
  id: 'SuckBack', name: 'Suck-back', side: 'R', from: 'REAR', to: 'TOP', failTo: 'REAR', actor: 'A',
  share: { frame: 12, mode: 'mid', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, RA, RB],
    // B leans away and gets the hands on the lock; A steps the right foot back and out to open the side
    [3, null, W({ base: [15, 0], pel: [0, 0, 77], pitch: 33, spine: 20, head: -26, ...PEEL }, { fL: BL, fR: BR }), { ease: 'out' }],
    [4, W({ base: [-20, 6], yaw: -8, pel: [0, 0, 69], pitch: 33, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-48, -14, 21], fwL: 6, fwR: -16 }), null],
    [7, W({ base: [-23, 4], yaw: -10, pel: [0, 0, 65], pitch: 28, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-54, -22, 14], fwL: 6, fwR: -20 }), null],
    [8, null, W({ base: [15, -1], pel: [0, 0, 75], pitch: 36, spine: 22, head: -24, ...PEEL }, { fL: BL, fR: BR })],
    // boundary: A's hips are under and behind the lock and he starts to hang; B is straightened onto the heels
    [11, W({ base: [-27, 1], yaw: -12, pel: [0, 0, 57], pitch: 18, spine: 16, head: -22, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-54, -22, 14], fwL: 6, fwR: -20 }),
      W({ base: [11, -2], pel: [0, 0, 75], pitch: 22, spine: 18, head: -24, ...PEEL, fpL: 8, fpR: 8 }, { fL: BL, fR: BR }), { easeA: 'in' }],
  ],
  success: [
    // B back-pedals but the hips are already behind his feet
    [15, W({ base: [-37, -1], yaw: -16, pel: [0, 0, 47], pitch: 12, spine: 14, head: -20, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-54, -22, 14], fwL: 6, fwR: -20 }),
      W({ base: [2, -9], yaw: -4, pel: [0, 0, 66], pitch: -2, roll: 8, spine: 12, head: -30, fpL: 22 },
        { fL: BL, fR: [-4, -30, 22], hL: [28, 32, 98], hR: [18, -44, 92] }), { ease: 'out' }],
    [19, W({ base: [-46, 0], yaw: -18, pel: [0, 0, 41], pitch: 22, spine: 16, head: -22, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-54, -22, 14], fwL: 6, fwR: -20 }),
      W({ base: [-10, -24], yaw: -8, pel: [0, 0, 40], pitch: -18, roll: 14, spine: 28, head: -6, fpL: 20, fpR: 20 },
        { fL: [28, -4, 40], fR: [14, -40, 24], hL: [18, 12, 80], hR: [-18, -60, 42] })],
    // B sits to the right hip beside A's leg and posts the hand
    [23, W({ base: [-50, 4], yaw: -18, pel: [0, 0, 39], pitch: 34, spine: 20, head: -26, hyaw: -20, hL: O('upperarm_l', [4, 4, -6]), hR: O('upperarm_r', [4, -4, -6]) },
      { fL: AL, fR: [-54, -22, 14], fwL: 6, fwR: -20 }),
      W({ base: [-14, -28], yaw: -10, pel: [0, 0, 22], pitch: -6, roll: 20, spine: 34, head: 0 },
        { fL: [30, -8, 14], fR: [22, -46, 14], hL: [14, -12, 52], hR: [-10, -68, 9], kL: [0.4, 0.2, 0.9], kR: [0.5, -0.3, 0.8] }), { easeB: 'in' }],
    // B turns over the posted hand toward the knees; A comes up off the heels and covers the hips
    [29, W({ base: [-30, 10], yaw: -14, pel: [0, 0, 50], pitch: 58, spine: 18, head: -34, hL: O('spine_02', [0, 10, 8]), hR: O('spine_01', [6, -12, -4]), fpR: -65 },
      { fL: [-4, 38, 14], fR: [-60, -8, 12], fwL: 0, fwR: -12, kR: [0.9, -0.1, -0.6] }),
      W({ base: [-2, -18], yaw: 6, pel: [0, 0, 32], pitch: 58, roll: 18, spine: 14, head: -18, fpL: -70, fpR: -70 },
        { fL: [-32, 0, 12], fR: [-34, -36, 12], hL: [38, 2, 14], hR: [38, -38, 9], kL: [0.9, 0.3, -0.5], kR: [0.9, -0.2, -0.5] })],
    [35, D(OA, { base: [-14, 16], pel: [0, 0, 52], pitch: 61, hL: O('spine_02', [0, 10, 8]), hR: O('spine_01', [6, -12, -4]) }),
      D(OB, { base: [14, -6], yaw: 4, pel: [0, 0, 40], pitch: 86, hL: [56, 26, 8], hR: [58, -24, 8] })],
    [41, OA, OB, { ease: 'out' }],
  ],
  defense: [
    // B gets the weight forward over a wide base and pushes the lock down off the hips
    [14, W({ base: [-24, 3], yaw: -10, pel: [0, 0, 58], pitch: 26, spine: 16, head: -22, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-54, -22, 14], fwL: 6, fwR: -20 }),
      W({ base: [16, 0], pel: [0, 0, 68], pitch: 42, spine: 22, head: -26, ...PEEL },
        { fL: [36, 26, 20], fR: BR }), { easeB: 'out' }],
    [19, W({ base: [-20, 5], yaw: -8, pel: [0, 0, 62], pitch: 36, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-54, -22, 14], fwL: 6, fwR: -20 }),
      W({ base: [18, 0], pel: [0, 0, 64], pitch: 46, spine: 22, head: -26, ...PEEL },
        { fL: [40, 30, 14], fR: [2, -32, 14] })],
    // A cannot hang on a man who is leaning away: he steps back up under the hips
    [26, W({ base: [-19, 7], yaw: -6, pel: [0, 0, 68], pitch: 34, spine: 18, head: -24, hyaw: -25, ...LOCK },
      { fL: AL, fR: [-46, -12, 21], fwL: 6, fwR: -14 }),
      W({ base: [17, 0], pel: [0, 0, 70], pitch: 38, spine: 22, head: -24, ...PEEL },
        { fL: [40, 30, 14], fR: [2, -32, 14] })],
    [32, W({ base: [-18, 8], yaw: -6, pel: [0, 0, 70], pitch: 34, spine: 18, head: -24, hyaw: -25, ...LOCK }, { fL: AL, fR: AR }),
      W({ base: [15, 0], pel: [0, 0, 76], pitch: 30, spine: 20, head: -22, ...PEEL }, { fL: [34, 24, 21], fR: [3, -26, 20] })],
    [37, RA, RB, { ease: 'out' }],
  ],
  marks: { success: [[15, 'Hips sag'], [23, 'Hip on the mat']], defense: [[14, 'Base forward']] },
}));
