// Pinfall (F), no side. From the near fall A sinks the hips and drives the chest across; B gets the heels in and
// throws a last bridge, A rides it and the arch collapses. Both shoulders are flat ('Fall') and stay flat for a second
// while B's legs and arms run out of answers ('Whistle'). A lets go of the head and the leg, pushes up and kneels
// at B's side; B lies back, spent (FALL_END).
import { single, D, O } from '../../tools/dsl.mjs';
import { PA, PB, M, step, PA_FL, PA_FR, B_HEELS, PRESS_A, FLAT_B, FALL_END } from './poses.mjs';

const [FE_A, FE_B] = FALL_END;
const PUSH_HEAD = O('head', [2, -6, -4], { name: 'Left hand pushing the head' });
const HIP_PUSH = O('pelvis', [4, -12, -5], { name: 'Right hand pushing the hip' });
const WIDE_FR = [4, 122, 12], WIDE_FL = [66, 122, 12];                          // A's toes walked wider during the hold
// B's last bridge: on the neck and the heels, turned a little toward A
const B_LAST = D(PB, { pel: [0, 0, 30], pitch: 87, twist: 170, spine: -22, head: -28, ...B_HEELS, hL: PUSH_HEAD, hR: HIP_PUSH });

export default single({
  id: 'Pinfall', name: 'Pinfall', from: 'NEARFALL', to: 'FALL_END',
  // near-fall criteria from the start to the release. Shoulders flat (measured on the export): the first frame, a few frames
  // while the heels come in, and from 'Fall' to the end, so the 1 s count first completes on 'Whistle'
  count: { criteria: [[0, 63]], down: 'auto' },
  keys: [
    [0, PA, PB],
    // A sinks the weight: hips down beside B, chest across; B turns into him at once (a shoulder off the mat), gets a hand on
    // the head and walks the heels in
    [3, null, D(PB, { twist: 170, head: 2, hL: PUSH_HEAD, hR: HIP_PUSH }), { ease: 'out' }],
    [5, D(PA, { pel: [4, 0, 27], pitch: 76, head: -26 }), null, { ease: 'out' }],
    [6, null, D(PB, { twist: 168, head: 0, hL: PUSH_HEAD, hR: HIP_PUSH, fL: [-39, -21, 20] })],
    [9, null, D(PB, { pel: [0, 0, 15], twist: 170, spine: -2, head: 8, hL: PUSH_HEAD, hR: HIP_PUSH, fL: B_HEELS.fL, fR: [-41, 22, 20] })],
    [10, D(PA, { pel: [5, 0, 26], pitch: 74, head: -26, hyaw: -12 }), null],
    [13, D(PA, { pel: [4, 0, 29], pitch: 75, head: -26, hyaw: -10 }), D(PB, { pel: [0, 0, 19], pitch: 87, twist: 172, spine: -14, head: -20, hL: PUSH_HEAD, hR: HIP_PUSH, ...B_HEELS })],
    // the last bridge; A goes up with it on the toes
    [17, D(PA, { pel: [-2, 0, 37], pitch: 72, head: -28 }), B_LAST, { ease: 'out' }],
    // A drives across the high shoulder and the arch starts to shake
    [21, D(PA, { pel: [2, 0, 36], pitch: 72, head: -26 }), D(B_LAST, { pel: [0, 0, 28], twist: 164, roll: -4, spine: -20, head: -28 })],
    [24, D(PA, { pel: [6, 0, 31], pitch: 74, head: -24 }), D(PB, { pel: [0, 0, 20], pitch: 87, twist: 162, spine: -12, head: -16, hL: PUSH_HEAD, hR: HIP_PUSH, fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    // both shoulders flat: B holds the turn until the arch gives out at once, so the shoulders touch on 'Fall'
    [27, PRESS_A, D(FLAT_B, { hL: [52, -46, 20], hR: HIP_PUSH, fL: [-41, -21, 14], fR: [-42, 22, 14] }), { ease: 'in', easeB: [0.9, 0, 1, 1] }],
    // the hold: B's hips buck and the heels scrape, A widens the toes and stays heavy
    [33, M(PRESS_A, { pel: [9, 0, 24], pitch: 72, head: -24 }, { fL: PA_FL, fR: step(PA_FR, WIDE_FR, 6) }),
         D(FLAT_B, { pel: [0, 0, 15], spine: -6, head: -8, hL: [54, -40, 24], hR: HIP_PUSH, fL: [-41, -21, 14], fR: [-42, 22, 14] })],
    [39, M(PRESS_A, { pel: [9, 0, 25], head: -26 }, { fL: PA_FL, fR: WIDE_FR }),
         D(FLAT_B, { pel: [0, 0, 13], spine: 0, head: 0, hL: [52, -50, 14], hR: [42, 40, 15], fL: [-48, -22, 14], fR: [-42, 22, 14] })],
    [45, M(PRESS_A, { pel: [8, 0, 24], head: -30 }, { fL: step(PA_FL, WIDE_FL, 6), fR: WIDE_FR }),
         D(FLAT_B, { pel: [0, 0, 14], spine: -4, head: -4, hL: [50, -56, 11], hR: [42, 40, 13], fL: [-48, -22, 14], fR: [-48, 23, 14] })],
    [51, M(PRESS_A, { pel: [8, 0, 25], head: -34 }, { fL: WIDE_FL, fR: WIDE_FR }),
         D(FLAT_B, { spine: 0, head: 2, fL: [-52, -22, 13], fR: [-48, 23, 14] })],
    // the call
    [57, M(PRESS_A, { pel: [7, 0, 25], pitch: 73, head: -38 }, { fL: WIDE_FL, fR: WIDE_FR }), D(FLAT_B, { spine: 1, head: 4, fL: [-52, -22, 13], fR: [-52, 23, 13] })],
    // A lets go: the arm comes out round the crown of the head, both hands go to the mat and the chest lifts
    [60, M(PRESS_A, { pel: [6, 0, 27], pitch: 72, head: -34 }, { fL: WIDE_FL, fR: WIDE_FR, hL: [79, 2, 10], hR: [0, 22, 14] }), null],
    [63, M(PA, { pel: [4, 0, 30], pitch: 70, head: -32 }, { fL: WIDE_FL, fR: WIDE_FR, hL: [66, 30, 8], hR: [4, 34, 8] }), null],
    [63, null, D(FE_B, { spine: 0, head: 6, hL: [46, -54, 10], hR: FLAT_B.hR, eR: FLAT_B.eR, fL: [-54, -22, 13], fR: [-56, 22, 12], fpR: 15, fyR: 178, kR: [-0.1, 0.4, 1] })],
    [67, M(PA, { base: [36, 68], pel: [0, 0, 38], pitch: 54, spine: 14, head: -30, hL: [34, 18, 34], hR: [32, -18, 30] }, { fL: WIDE_FL, fR: WIDE_FR }), null],
    [71, null, D(FE_B, { spine: 4, head: 2, hL: [40, -52, 9], hR: [36, 44, 10], eR: FLAT_B.eR, fR: [-66, 21, 10], fpR: 35, fyR: 174 })],
    [73, M(FE_A, { base: [36, 78], pel: [0, 0, 44], pitch: 30, spine: 16, head: -26, hL: [24, 17, 44], hR: [24, -17, 44] }, { fL: WIDE_FL, fR: step(WIDE_FR, PA_FR, 5) }), null],
    [79, M(FE_A, { base: [36, 84], pel: [0, 0, 46], pitch: 14, head: -22, hL: [14, 16, 50], hR: [14, -16, 50] }, { fL: step(WIDE_FL, PA_FL, 5), fR: PA_FR }),
         D(FE_B, { spine: 0, head: 6, hR: [30, 48, 9] })],
    [86, FE_A, FE_B, { ease: 'out' }],
  ],
  marks: [[17, 'Bridge', 'event'], [27, 'Fall', 'event'], [57, 'Whistle', 'event'], [63, 'Release', 'event']],
});
