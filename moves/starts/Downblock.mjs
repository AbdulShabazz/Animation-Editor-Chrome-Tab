// Down-block (right): B changes level and takes a penetration step, reaching for A's lead leg. A drops the right
// hand and forearm onto B's shoulder and reaching arm, covers the head with the left hand and slides the lead leg
// back out of reach with the hips kept under the shoulders. B's hands close on air; B is stopped, backs out, and
// both square up in neutral again. (A defends, B attacks; one second.)
import { single, D, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { pair } from './poses.mjs';

const BLOCK = O('upperarm_l', [-5, 3, 4], { name: 'Right forearm blocks the shoulder' });
const HEAD = O('head', [-4, 5, 7], { name: 'Left hand covers the head' });

// A: reads the level change, drops the right forearm, pulls the lead (left) leg back, then steps up again
const A = [
  [0, NA],
  [4, D(NA, { pel: [-1, 0, 70], pitch: 32, head: -38, hR: [42, -14, 82], hL: [42, 15, 88] })],
  [7, D(NA, { pel: [-3, 0, 67], pitch: 36, spine: 23, head: -40, hR: [46, -10, 72], hL: [44, 12, 84], fL: [3, 18, 16] })],
  [10, D(NA, { pel: [-6, 0, 63], pitch: 41, spine: 22, head: -30, hR: BLOCK, hL: HEAD, fL: [-12, 19, 14], eR: [0.1, -0.9, -0.4] }), 'in'],
  [13, D(NA, { pel: [-8, 0, 62], pitch: 43, spine: 24, head: -28, hR: BLOCK, hL: HEAD, fL: [-12, 19, 14], eR: [0.1, -0.9, -0.4] }), 'out'],
  [17, D(NA, { pel: [-6, 0, 65], pitch: 38, spine: 22, head: -32, hR: BLOCK, hL: HEAD, fL: [-12, 19, 14], eR: [0.1, -0.9, -0.4] })],
  [21, D(NA, { pel: [-4, 0, 68], pitch: 34, head: -36, hR: [50, -14, 80], hL: [46, 14, 86], fL: [-12, 19, 14] })],
  [24, D(NA, { pel: [-2, 0, 70], pitch: 32, hR: [46, -15, 86], hL: [44, 15, 90], fL: [3, 18, 20] })],
  [27, D(NA, { pel: [0, 0, 71], pitch: 31, hR: [43, -16, 90], fL: [16, 17, 14] })],
  [30, NA, 'out'],
];
// B: level change, penetration step with the lead (left) foot, reach for the leg, stopped, backs out
const B = [
  [0, NB],
  [3, D(NB, { pel: [3, 0, 63], pitch: 38, spine: 22, head: -40, hL: [44, 12, 74], hR: [44, -12, 74] })],
  [7, D(NB, { pel: [20, -3, 57], pitch: 46, spine: 18, head: -44, hL: [72, 4, 60], hR: [74, -16, 58], fL: [36, 17, 20], fpL: -8 }), 'in'],
  [10, D(NB, { pel: [36, -6, 50], pitch: 54, spine: 14, head: -48, hL: [100, -4, 44], hR: [106, -20, 46], fL: [56, 17, 14], fpR: -25 })],
  [13, D(NB, { pel: [38, -6, 49], pitch: 54, spine: 16, head: -54, hL: [98, -6, 38], hR: [102, -16, 38], fL: [56, 17, 14], fpR: -25 }), 'out'],
  [17, D(NB, { pel: [29, -3, 56], pitch: 47, spine: 18, head: -44, hL: [82, 10, 62], hR: [84, -12, 60], fL: [56, 17, 14], fpR: -10 })],
  [21, D(NB, { pel: [16, 0, 64], pitch: 38, spine: 22, head: -38, hL: [58, 14, 78], hR: [58, -14, 76], fL: [38, 17, 20] })],
  [25, D(NB, { pel: [3, 0, 70], pitch: 32, spine: 24, hL: [45, 16, 88], hR: [45, -16, 86], fL: [16, 17, 14] })],
  [30, NB, 'out'],
];

export default single({
  id: 'Downblock', name: 'Down-block', side: 'R',
  keys: pair(A, B),
  marks: [[10, 'Block', 'event']],
});
