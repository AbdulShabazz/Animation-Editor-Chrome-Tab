// Down-block and sprawl (right): B shoots deep, the lead foot between A's feet and the trail knee on the mat. A first
// drops the right forearm onto B's shoulder (down-block), then throws both legs back and drops the hips, the chest
// landing on B's head and shoulders (sprawl). B is flattened, pulls the lead leg back under and bases on hands and
// knees; A walks the feet in and wraps the head: front headlock. (A defends, B attacks; one second.)
// Calmed 2026-12-03 (no twitch before A reacts, no rocking of the sprawl, one step per foot and one settle key into
// FRONTHEAD; B pulls the lead leg back in one move and reaches for the knees once).
import { single, D, O } from '../../tools/dsl.mjs';
import { NA, NB, FA, FB } from '../../tools/poses_base.mjs';
import { pair } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const BLOCK = O('upperarm_l', [-5, 3, 4], { name: 'Right forearm blocks the shoulder' });
const OVER = O('upperarm_r', [0, -4, 4], { name: 'Left hand on the far shoulder' });
// A's sprawl: legs thrown back and wide, hips low, weight through the chest
const SPRAWL = D(FA, { pel: [-4, 0, 44], pitch: 70, spine: 10, head: -30, hR: BLOCK, hL: OVER, fL: [-50, 28, 13], fR: [-52, -28, 13],
  fpL: -45, fpR: -45, kL: [0.2, 0.4, -0.8], kR: [0.2, -0.4, -0.8] });

const A = [
  [0, NA],
  // block: the right forearm meets the shoulder, the lead leg is already leaving
  [8, D(NA, { pel: [-4, 0, 64], pitch: 42, spine: 22, head: -32, hR: BLOCK, hL: [46, 12, 78], fL: [4, 18, 15], eR: [0.1, -0.9, -0.4] }), 'in'],
  // both feet leave the mat
  [11, D(NA, { pel: [-2, 0, 56], pitch: 56, spine: 16, head: -32, hR: BLOCK, hL: OVER, fL: [-22, 24, 20], fR: [-36, -24, 20], fpL: -30, fpR: -30 })],
  [15, SPRAWL, 'in'],
  // the hands take the front headlock
  [19, D(SPRAWL, { hR: FA.hR, hL: FA.hL }), 'out'],
  // walks the feet in under the hips, one at a time
  [22, D(SPRAWL, { pel: [-1, 0, 46], spine: 14, head: -34, hR: FA.hR, hL: FA.hL, fL: [-42, 27, 17] })],
  [24, D(SPRAWL, { pel: [0, 0, 50], pitch: 68, spine: 18, head: -38, hR: FA.hR, hL: FA.hL, fL: [-34, 26, 13], fpL: -40, kL: FA.kL })],
  [26, D(FA, { pel: [0, 0, 53], pitch: 67, spine: 20, fR: [-46, -27, 17] })],
  [28, FA, 'out'],
  [30, FA],
];

const KNEE_R = { fR: [-34, -15, 11], fpR: -75, kR: [1, -0.2, -0.8] };      // trail knee on the mat (FB's place), base 52
const MAT = { hL: [82, 20, 8], hR: [82, -20, 8] };                          // hands posted on the mat under A's chest
const B = [
  [0, NB],
  [3, D(NB, { pel: [3, 0, 62], pitch: 38, spine: 22, head: -40, hL: [44, 12, 72], hR: [44, -12, 72] })],
  [6, D(NB, { pel: [16, -1, 54], pitch: 50, spine: 16, head: -40, hL: [70, 8, 54], hR: [72, -12, 54], fL: [34, 17, 20], fpL: -8 }), 'in'],
  // penetration step lands, the trail knee is dropping
  [9, D(NB, { pel: [27, -2, 48], pitch: 58, spine: 14, head: -34, hL: [90, 12, 40], hR: [92, -12, 40], fL: [48, 17, 14], fR: [-15, -16, 13], fpR: -40 })],
  // deepest point, low under the block: the hands close on air as A's legs leave
  [12, D(NB, { pel: [33, -2, 43], pitch: 68, spine: 14, head: -24, hL: [100, 13, 34], hR: [102, -13, 34], fL: [48, 17, 14], fR: [-16, -15, 11], fpR: -75, kR: [1, -0.2, -0.8] })],
  // flattened by the sprawl: hands to the mat, the lead leg is driven back
  [16, D(FB, { pel: [20, 0, 39], pitch: 84, spine: 10, head: -10, ...MAT, fL: [6, 17, 13], fpL: -40, ...KNEE_R }), 'out'],
  // the lead leg comes back under and B bases on hands and knees
  [24, D(FB, { pel: [21, 0, 40], pitch: 82, spine: 12, ...MAT })],
  // reaches for A's knees (FB's grips); the pelvis is written where the solved FRONTHEAD pose puts it
  [27, D(FB, { pel: [21, 0, 40], pitch: 80 })],
  [30, FB],
];

export default liftToes(single({
  id: 'DownblockSprawl', name: 'Down-block and sprawl', side: 'R',
  keys: pair(A, B),
  marks: [[8, 'Block', 'event'], [15, 'Sprawl', 'event']],
}));
