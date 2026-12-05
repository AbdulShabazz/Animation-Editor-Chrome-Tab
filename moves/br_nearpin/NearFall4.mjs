// Near Fall 4 Points (no side): the third rung of the near-fall ladder, 1.0 s from NEARFALL back to NEARFALL. It adds
// one second of criteria to Near Fall 3 Points. Tiring, B tries the other way: heels in, a bridge over the far shoulder
// to roll away from A, the near hand pushing the hip; A walks the left toe out, squeezes the head and drives his weight
// across, and the arch gives out. The last 0.5 s B settles flat with both shoulders down, spent, and the pair is back
// on NEARFALL.
import { single, D, O } from '../../tools/dsl.mjs';
import { PA, PB, M, step, PA_FL, PA_FR, B_HEELS } from './poses.mjs';

const HIP_PUSH = O('pelvis', [4, -12, -5], { name: 'Right hand pushing the hip' });
const SQUEEZE = O('neck_01', [7, -9, -3], { name: 'Left arm squeezing the head' });
const A = (o, mat = {}) => M(PA, o, { fL: PA_FL, fR: PA_FR, ...mat });
const REST = [0.42, 0, 0.75, 0.75];                                            // from rest, arriving at speed: the motion runs on through the key
const FL_OUT = [78, 124, 12];                                                   // A's left toe walked out toward B's head, against the roll

export default single({
  id: 'NearFall4', name: 'Near Fall 4 Points', from: 'NEARFALL', to: 'NEARFALL',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },    // down, measured on the export: the first frame (NEARFALL) and the settle, 15 to 30
  keys: [
    [0, PA, PB],
    // the head drives back into the mat and the heels come in; the hands are on their way (2026-12-04: the near hand reaches
    // the hip on frame 4, not 2, and the far hand comes down in two even parts)
    [2, null, D(PB, { pel: [0, 0, 18], twist: 192, spine: -10, head: -12, hyaw: -8, hR: [47, 40, 28], hL: [47, -45, 20], fL: [-39, -21, 19] }), { ease: REST }],
    [2, A({ pel: [1, 0, 31], pitch: 78, head: -25 }), null],
    [4, null, D(PB, { pel: [0, 0, 22], twist: 194, spine: -14, head: -18, hyaw: -12, hR: HIP_PUSH, hL: [34, -52, 9], eL: [-0.2, -1, 0.2], fL: B_HEELS.fL, fR: [-40, 22, 19] })],
    // the bridge over the far shoulder; A goes up with it and walks the left toe out against the roll
    [6, A({ pel: [-1, 0, 34], pitch: 73, head: -27, hL: SQUEEZE }, { fL: step(PA_FL, FL_OUT, 6) }), null, { ease: 'out' }],
    [7, null, D(PB, { pel: [0, 0, 29], pitch: 87, twist: 197, roll: 4, spine: -20, head: -24, hyaw: -16, hR: HIP_PUSH, hL: [32, -54, 9], eL: [-0.2, -1, 0.2], ...B_HEELS })],
    [9, A({ pel: [3, 0, 32], pitch: 73, head: -28, hyaw: 8, hL: SQUEEZE }, { fL: FL_OUT }), null],
    // A's weight goes across and the arch gives out
    [11, null, D(PB, { pel: [0, 0, 21], pitch: 87, twist: 194, spine: -10, head: -12, hyaw: -10, hR: HIP_PUSH, hL: [36, -52, 13], ...B_HEELS }), { ease: 'in' }],
    [13, A({ pel: [7, 0, 28], pitch: 74, head: -28, hL: SQUEEZE }, { fL: FL_OUT }), null],
    // the settle: flat on both shoulders, arms spent, the chest heaving
    [15, null, D(PB, { pel: [0, 0, 14], twist: 182, spine: -1, head: 6, hyaw: -6, hL: [40, -52, 10], hR: [48, 36, 24], fL: [-38, -22, 14], fR: [-40, 22, 14] }), { ease: 'in' }],
    [18, A({ pel: [6, 0, 27], pitch: 75, head: -27, hL: SQUEEZE }, { fL: FL_OUT }), null],
    [21, null, D(PB, { pel: [0, 0, 15], spine: -7, head: 2, hyaw: -2, hL: [46, -50, 16], hR: [50, 35, 27], fL: [-42, -21, 14], fR: [-42, 22, 14] })],
    [23, A({ pel: [3, 0, 29], pitch: 78, spine: 12, head: -27, hL: O('neck_01', [6, -8, -1]) }, { fL: step(FL_OUT, PA_FL, 5) }), null],
    [30, PA, PB, { ease: 'out' }],
  ],
  marks: [[4, 'Heels', 'event'], [7, 'Bridge', 'event'], [11, 'Flattened', 'event'], [15, 'Settle', 'event']],
});
