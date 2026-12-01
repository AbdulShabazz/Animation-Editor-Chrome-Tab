// Near Fall 2 Points (no side): the first rung of the near-fall ladder, 2.5 s from NEARFALL back to NEARFALL.
// B fights the hold without leaving the near-fall criteria (his chest stays within 34 degrees of the ceiling): he turns
// into A pushing A's head, walks the heels in and bridges prying at the head arm, posts on the elbows, bucks the hips and
// turns in once more off the far hand, each effort weaker; A rides every one (hips sunk, chest across, up on the toes
// for the bridge, both toes walked wide, the head re-gripped). The last 0.5 s ('Settle', frames 60 to 75) B lies flat
// with both shoulders down, breathing, and the pair is back on NEARFALL. Windows and count states: see `window` and
// `count` (frames of this file, 30 per second; tools/BRANCH_AUTHORING.md).
import { single, D, O } from '../../tools/dsl.mjs';
import { PA, PB, M, step, PA_FL, PA_FR, B_HEELS } from './poses.mjs';

const PUSH_HEAD = O('head', [3, -3, -5], { name: 'Left hand pushing the head' });
const HIP_PUSH = O('pelvis', [4, -12, -5], { name: 'Right hand pushing the hip' });
const PRY = O('lowerarm_l', [2, -3, 3], { name: 'Left hand prying at the head arm' });
const HEAD2 = O('neck_01', [6, -8, -3], { name: 'Left arm around the head, re-gripped' });
const WIDE_FR = [4, 124, 12], WIDE_FL = [70, 118, 12];                         // A's toes walked wider
const A = (o, mat = {}) => M(PA, o, { fL: PA_FL, fR: PA_FR, ...mat });

export default single({
  id: 'NearFall2', name: 'Near Fall 2 Points', from: 'NEARFALL', to: 'NEARFALL',
  window: { A: [0, 60], B: [0, 60] },
  count: { criteria: [[0, 75]], down: 'auto' },    // down, measured on the export: the first frame (NEARFALL) and the settle, 60 to 75
  keys: [
    [0, PA, PB],
    // B turns into A at once, the near hand on A's hip; A sinks the hips to meet it
    [3, null, D(PB, { twist: 166, spine: -2, head: -2, hL: PUSH_HEAD, hR: HIP_PUSH }), { ease: 'out' }],
    [4, A({ pel: [3, 0, 28], pitch: 75, head: -25 }), null, { ease: 'out' }],
    // the far hand finds the head, the heels walk in
    [7, null, D(PB, { twist: 164, spine: -4, head: -4, hL: PUSH_HEAD, hR: HIP_PUSH, fL: [-39, -21, 20] })],
    [9, A({ pel: [5, 0, 27], pitch: 74, head: -26, hyaw: -10 }), null],
    [11, null, D(PB, { pel: [0, 0, 17], twist: 166, spine: -6, head: -6, hL: PUSH_HEAD, hR: HIP_PUSH, fL: B_HEELS.fL, fR: [-41, 22, 20] })],
    [14, null, D(PB, { pel: [0, 0, 20], pitch: 87, twist: 168, spine: -14, head: -18, hL: PUSH_HEAD, hR: HIP_PUSH, ...B_HEELS })],
    // the bridge, the far hand pries at the head arm: A goes up with it on the toes
    [15, A({ pel: [-2, 0, 35], pitch: 72, head: -28 }), null, { ease: 'out' }],
    [18, null, D(PB, { pel: [0, 0, 32], pitch: 87, twist: 160, spine: -22, head: -28, hL: PRY, hR: HIP_PUSH, ...B_HEELS }), { ease: 'out' }],
    [20, A({ pel: [-1, 0, 36], pitch: 72, head: -27, hyaw: 6 }), null],
    [22, null, D(PB, { pel: [0, 0, 31], pitch: 87, twist: 154, roll: -4, spine: -20, head: -26, hL: PRY, hR: HIP_PUSH, ...B_HEELS })],
    // A drives across the high shoulder, the right toe walks wide; the arch comes down
    [24, A({ pel: [3, 0, 33], pitch: 73, head: -25 }, { fR: step(PA_FR, WIDE_FR, 6) }), null],
    [26, null, D(PB, { pel: [0, 0, 22], twist: 162, spine: -12, head: -14, hL: [50, -38, 28], hR: HIP_PUSH, fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    [28, A({ pel: [6, 0, 28], pitch: 74, head: -24 }, { fR: WIDE_FR }), null],
    // B posts the far elbow, then both, and lifts the shoulders under A's chest; A is lifted with them and re-grips the head
    [29, null, D(PB, { pel: [0, 0, 17], pitch: 84, twist: 168, spine: 2, head: 6, hL: [40, -40, 22], hR: HIP_PUSH, fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    [32, null, D(PB, { pel: [0, 0, 18], pitch: 82, twist: 167, spine: 6, head: 0, hyaw: 10, hL: [22, -34, 12], eL: [0, -0.8, -0.6], hR: HIP_PUSH, fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    [33, A({ pel: [5, 0, 33], pitch: 73, head: -22, hL: HEAD2 }, { fR: WIDE_FR }), null],
    [36, null, D(PB, { pel: [0, 0, 18], pitch: 81, twist: 171, spine: 8, head: 0, hyaw: 12, hL: [22, -34, 12], eL: [0, -0.8, -0.6], hR: [26, 32, 14], eR: [0, 0.8, -0.6], fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    [37, A({ pel: [5, 0, 34], pitch: 73, head: -23, hL: HEAD2 }, { fR: WIDE_FR }), null],
    [39, null, D(PB, { pel: [0, 0, 17], pitch: 84, twist: 172, spine: 4, head: 6, hL: [32, -40, 18], eL: [-0.2, -1, 0.2], hR: [34, 34, 20], eR: [-0.2, 1, 0.2], fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    // A drives him back down, the elbows slide out; the left toe walks wide
    [41, A({ pel: [7, 0, 27], pitch: 74, head: -26, hL: HEAD2 }, { fL: step(PA_FL, WIDE_FL, 6), fR: WIDE_FR }), null, { ease: 'in' }],
    [42, null,
         D(PB, { pel: [0, 0, 16], pitch: 86, twist: 172, spine: 0, head: 4, hL: [44, -46, 14], hR: HIP_PUSH, fL: B_HEELS.fL, fR: [-40, 22, 14] })],
    // the buck: hips up off the heels; A rides it
    [44, A({ pel: [3, 0, 34], pitch: 72, head: -26, hL: HEAD2 }, { fL: WIDE_FL, fR: WIDE_FR }),
         D(PB, { pel: [0, 0, 27], twist: 168, spine: -12, head: -10, hL: [34, -50, 9], eL: [-0.2, -1, 0.2], hR: HIP_PUSH, ...B_HEELS }), { ease: 'out' }],
    [48, A({ pel: [7, 0, 26], pitch: 74, head: -26, hL: HEAD2 }, { fL: WIDE_FL, fR: WIDE_FR }),
         D(PB, { pel: [0, 0, 17], twist: 170, spine: -4, head: -2, hL: [40, -48, 12], hR: HIP_PUSH, ...B_HEELS })],
    // one more turn in off the far hand, weaker
    [52, null, D(PB, { pel: [0, 0, 18], twist: 162, spine: -6, head: -6, hL: [34, -46, 11], eL: [-0.2, -1, 0.3], hR: HIP_PUSH, fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    [53, A({ pel: [6, 0, 27], pitch: 74, head: -21, hyaw: 12, hL: HEAD2 }, { fL: WIDE_FL, fR: WIDE_FR }), null],
    [56, null, D(PB, { pel: [0, 0, 16], twist: 166, spine: -2, head: 0, hL: [52, -40, 24], hR: HIP_PUSH, fL: [-40, -21, 14], fR: [-42, 22, 14] })],
    [58, A({ pel: [8, 0, 25], pitch: 74, head: -28, hL: HEAD2 }, { fL: WIDE_FL, fR: WIDE_FR }), null],
    // the settle: both shoulders flat, B breathes; A walks the toes back and settles the hold
    [60, null, D(PB, { pel: [0, 0, 15], twist: 178, spine: -2, head: 4, hL: [50, -46, 14], hR: [44, 36, 18], fL: [-42, -21, 14], fR: [-43, 22, 14] }), { ease: 'in' }],
    [64, A({ pel: [5, 0, 28], pitch: 76, head: -27, hL: O('neck_01', [6, -8, -1]) }, { fL: WIDE_FL, fR: step(WIDE_FR, PA_FR, 5) }), null],
    [67, null, D(PB, { pel: [0, 0, 15], spine: -6, head: 2, hL: [54, -44, 20], hR: [48, 36, 24] })],
    [69, A({ pel: [2, 0, 30], pitch: 78, spine: 11, head: -27, hL: O('neck_01', [6, -8, -1]) }, { fL: step(WIDE_FL, PA_FL, 5) }), null],
    [75, PA, PB, { ease: 'out' }],
  ],
  marks: [[3, 'Turn', 'event'], [18, 'Bridge', 'event'], [36, 'Elbows', 'event'], [44, 'Buck', 'event'], [60, 'Settle', 'event']],
});
