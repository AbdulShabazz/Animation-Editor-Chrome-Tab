// Near Fall 2 Points (no side): the first rung of the near-fall ladder, 2.5 s from NEARFALL back to NEARFALL.
// B fights the hold without leaving the near-fall criteria (his chest stays within 34 degrees of the ceiling): he turns
// into A pushing A's head, walks the heels in and bridges prying at the head arm, posts on the elbows, bucks the hips and
// stays turned in on the hip push until the arch is spent; A rides every one (hips sunk, chest across, up on the toes
// for the bridge) with the toes planted and one grip on the head. The last 0.5 s ('Settle', frames 60 to 75) B lies flat
// with both shoulders down and the pair is back on NEARFALL. Windows and count states: see `window` and `count` (frames
// of this file, 30 per second; tools/BRANCH_AUTHORING.md).
// Calmed 2026-12-03 (A's head re-grip, head turns and toe walks out and back; B's second turn in, head bobs on the
// elbows and the breathing key of the settle).
import { single, D, O } from '../../tools/dsl.mjs';
import { PA, PB, M, PA_FL, PA_FR, B_HEELS } from './poses.mjs';

const PUSH_HEAD = O('head', [3, -3, -5], { name: 'Left hand pushing the head' });
const HIP_PUSH = O('pelvis', [4, -12, -5], { name: 'Right hand pushing the hip' });
const PRY = O('lowerarm_l', [2, -3, 3], { name: 'Left hand prying at the head arm' });
const A = (o, mat = {}) => M(PA, o, { fL: PA_FL, fR: PA_FR, ...mat });
const REST = [0.42, 0, 0.75, 0.75];                                            // from rest, arriving at speed: the motion runs on through the key

export default single({
  id: 'NearFall2', name: 'Near Fall 2 Points', from: 'NEARFALL', to: 'NEARFALL',
  window: { A: [0, 60], B: [0, 60] },
  count: { criteria: [[0, 75]], down: 'auto' },    // down, measured on the export: the first frame (NEARFALL) and the settle, 60 to 75
  keys: [
    [0, PA, PB],
    // B turns into A at once and both hands start for A: the far hand lifts over his own shoulder, the near one toward the hip
    // (2026-12-04: both were on A by frame 3, the far hand 40 cm through the shoulder with the elbow flipping; they arrive on 7)
    [3, null, D(PB, { twist: 166, spine: -2, head: -2, hL: [50, -27, 42], hR: [46, 42, 28] }), { ease: REST }],
    [4, A({ pel: [3, 0, 28], pitch: 75, head: -25 }), null, { ease: 'out' }],
    // the far hand finds the head, the near one the hip, the heels walk in (the trunk as it passed this frame before)
    [7, null, D(PB, { pel: [0, 0, 16.2], pitch: 86.6, twist: 166.5, spine: -4, head: -8.7, hL: PUSH_HEAD, hR: HIP_PUSH, fL: [-39, -21, 20] })],
    [11, null, D(PB, { pel: [0, 0, 17], twist: 166, spine: -6, head: -6, hL: PUSH_HEAD, hR: HIP_PUSH, fL: B_HEELS.fL, fR: [-41, 22, 20] })],
    [14, null, D(PB, { pel: [0, 0, 20], pitch: 87, twist: 168, spine: -14, head: -18, hL: PUSH_HEAD, hR: HIP_PUSH, ...B_HEELS })],
    // the bridge, the far hand pries at the head arm: A goes up with it on the toes
    [15, A({ pel: [-2, 0, 35], pitch: 72, head: -28 }), null, { ease: 'out' }],
    [18, null, D(PB, { pel: [0, 0, 32], pitch: 87, twist: 160, spine: -22, head: -28, hL: PRY, hR: HIP_PUSH, ...B_HEELS }), { ease: 'out' }],
    [22, null, D(PB, { pel: [0, 0, 31], pitch: 87, twist: 154, roll: -4, spine: -20, head: -26, hL: PRY, hR: HIP_PUSH, ...B_HEELS })],
    // A drives across the high shoulder; the arch comes down
    [24, A({ pel: [3, 0, 33], pitch: 73, head: -25 }), null],
    [26, null, D(PB, { pel: [0, 0, 22], twist: 162, spine: -12, head: -14, hL: [50, -38, 28], hR: HIP_PUSH, fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    [28, A({ pel: [6, 0, 28], pitch: 74, head: -24 }), null],
    // B posts the far elbow, then both, and lifts the shoulders under A's chest; A is lifted with them
    [32, null, D(PB, { pel: [0, 0, 18], pitch: 82, twist: 167, spine: 6, head: 2, hL: [22, -34, 12], eL: [0, -0.8, -0.6], hR: HIP_PUSH, fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    [33, A({ pel: [5, 0, 33], pitch: 73, head: -22 }), null],
    [36, null, D(PB, { pel: [0, 0, 20], pitch: 81, twist: 171, spine: 8, head: 2, hL: [22, -34, 12], eL: [0, -0.8, -0.6], hR: [26, 32, 14], eR: [0, 0.8, -0.6], fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    // A drives him back down, the elbows slide out
    [41, A({ pel: [7, 0, 27], pitch: 74, head: -26 }), null, { ease: 'in' }],
    [42, null,
         D(PB, { pel: [0, 0, 16], pitch: 86, twist: 172, spine: 0, head: 4, hL: [44, -46, 14], hR: HIP_PUSH, fL: B_HEELS.fL, fR: [-40, 22, 14] })],
    // the buck: hips up off the heels; A rides it
    [44, A({ pel: [3, 0, 34], pitch: 72, head: -26 }),
         D(PB, { pel: [0, 0, 27], twist: 168, spine: -12, head: -10, hL: [34, -50, 9], eL: [-0.2, -1, 0.2], hR: HIP_PUSH, ...B_HEELS }), { ease: 'out' }],
    [48, A({ pel: [7, 0, 26], pitch: 74, head: -26 }),
         D(PB, { pel: [0, 0, 17], twist: 170, spine: -4, head: -2, hL: [40, -48, 12], hR: HIP_PUSH, ...B_HEELS })],
    // B stays turned in on the hip push, the legs slide out; A stays heavy
    [55, null, D(PB, { pel: [0, 0, 17], twist: 166, spine: -4, head: -2, hL: [40, -48, 12], hR: HIP_PUSH, fL: [-40, -21, 14], fR: [-42, 22, 14] })],
    [58, A({ pel: [8, 0, 25], pitch: 74, head: -28 }), null],
    // the settle: both shoulders flat; A settles the hold, then both hold still
    [60, null, D(PB, { pel: [0, 0, 15], twist: 178, spine: -2, head: 4, hL: [50, -46, 14], hR: [44, 36, 18], fL: [-42, -21, 14], fR: [-43, 22, 14] }), { ease: 'in' }],
    [66, PA, null, { ease: 'inout' }],
    [75, PA, PB, { ease: 'inout' }],
  ],
  marks: [[3, 'Turn', 'event'], [18, 'Bridge', 'event'], [36, 'Elbows', 'event'], [44, 'Buck', 'event'], [60, 'Settle', 'event']],
});
