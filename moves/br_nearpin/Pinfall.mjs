// Pinfall (F), no side. From the near fall A sinks the hips and drives the chest across; B gets the heels in and
// throws a last bridge, A rides it and the arch collapses. Both shoulders are flat ('Fall') and stay flat for a second
// while B's legs and arms run out of answers ('Whistle'). A lets go of the head and the leg, pushes up and kneels
// at B's side; B lies back, spent (FALL_END).
// Calmed 2026-12-03 (A's head turns, the toe walks out and back and the extra keys of the hold and of the kneel up; B's
// buck, head bobs and heel scrapes in the hold, and the extra keys of the end).
import { single, D, O } from '../../tools/dsl.mjs';
import { PA, PB, M, PA_FL, PA_FR, B_HEELS, PRESS_A, FLAT_B, FALL_END } from './poses.mjs';

const [FE_A, FE_B] = FALL_END;
const PUSH_HEAD = O('head', [2, -6, -4], { name: 'Left hand pushing the head', blendOut: 2 });   // let go by frame 26 (L10 2026-12-04: the hand is free on 27)
const HIP_PUSH = O('pelvis', [4, -12, -5], { name: 'Right hand pushing the hip' });
const TOES = { fL: PA_FL, fR: PA_FR };                                          // A's toes stay where the hold has them
const REST = [0.42, 0, 0.75, 0.75];                                            // from rest, arriving at speed: the motion runs on through the key
// B's last bridge: on the neck and the heels, turned a little toward A
const B_LAST = D(PB, { pel: [0, 0, 30], pitch: 87, twist: 170, spine: -22, head: -28, ...B_HEELS, hL: PUSH_HEAD, hR: HIP_PUSH });
// B pinned: the hand has let the hip go, the heels stay where the arch gave out
const B_SPENT = D(FLAT_B, { fL: [-41, -21, 14], fR: [-42, 22, 14] });

export default single({
  id: 'Pinfall', name: 'Pinfall', from: 'NEARFALL', to: 'FALL_END',
  // near-fall criteria from the start to the release. Shoulders flat (measured on the export): the first frame, a few frames
  // while the heels come in, and from 'Fall' to the end, so the 1 s count first completes on 'Whistle'
  count: { criteria: [[0, 63]], down: 'auto' },
  // 2026-12-04: B's hands reach A on key 6, not 3 (see below). Keys 6 and 9 carry the trunk as it passed those frames before
  // (CALM used to drop them) and 13 stays, so the body and the measured count states are what they were
  calm: { keep: [9, 13] },
  keys: [
    [0, PA, PB],
    // A sinks the weight: hips down beside B, chest across; B turns into him at once (a shoulder off the mat) and the hands
    // start for A, the far one lifted over his own shoulder; they are on the head and the hip on 6 while the heels walk in
    [3, null, D(PB, { twist: 170, head: 2, hL: [50, -28, 42], hR: [46, 42, 28] }), { ease: REST }],
    [5, D(PA, { pel: [4, 0, 27], pitch: 76, head: -26 }), null, { ease: 'out' }],
    [6, null, D(PB, { pel: [0, 0, 16.1], pitch: 86.2, twist: 170.5, spine: -5.4, head: -3.9, hL: PUSH_HEAD, hR: HIP_PUSH, fL: [-39, -21, 20] })],
    [9, null, D(PB, { pel: [0, 0, 16.7], pitch: 86.8, twist: 171.3, spine: -8.4, head: -11.1, hL: PUSH_HEAD, hR: HIP_PUSH, fL: B_HEELS.fL, fR: [-41, 22, 20] })],
    [13, null, D(PB, { pel: [0, 0, 19], pitch: 87, twist: 172, spine: -14, head: -20, hL: PUSH_HEAD, hR: HIP_PUSH, ...B_HEELS })],
    // the last bridge; A goes up with it on the toes
    [17, D(PA, { pel: [-2, 0, 37], pitch: 72, head: -28 }), B_LAST, { ease: 'out' }],
    // A drives across the high shoulder and the arch starts to shake
    [21, null, D(B_LAST, { pel: [0, 0, 28], twist: 164, roll: -4, spine: -20, head: -28 })],
    [24, D(PA, { pel: [6, 0, 31], pitch: 74, head: -24 }), D(PB, { pel: [0, 0, 20], pitch: 87, twist: 162, spine: -12, head: -16, hL: PUSH_HEAD, hR: HIP_PUSH, fL: [-38, -22, 14], fR: [-40, 22, 14] })],
    // both shoulders flat: B holds the turn until the arch gives out at once, so the shoulders touch on 'Fall'
    [27, PRESS_A, D(FLAT_B, { hL: [52, -46, 20], hR: HIP_PUSH, fL: [-41, -21, 14], fR: [-42, 22, 14] }), { ease: 'in', easeB: [0.9, 0, 1, 1] }],
    // the hold: A stays heavy; B's hand lets the hip go
    [39, null, B_SPENT, { ease: 'inout' }],
    // the call: A looks up
    [57, M(PRESS_A, { pel: [7, 0, 25], pitch: 73, head: -38 }, TOES), B_SPENT],
    // A lets go: the arm comes out round the crown of the head, both hands go to the mat and the chest lifts
    [60, M(PRESS_A, { pel: [6, 0, 27], pitch: 72, head: -34 }, { ...TOES, hL: [79, 2, 10], hR: [0, 22, 14] }), null],
    [63, M(PA, { pel: [4, 0, 30], pitch: 70, head: -32 }, { ...TOES, hL: [66, 30, 8], hR: [4, 34, 8] }), null],
    [63, null, D(FE_B, { spine: 0, head: 6, hL: [46, -54, 10], hR: FLAT_B.hR, eR: FLAT_B.eR, fL: [-41, -21, 14], fR: [-42, 22, 14], fpR: 15, fyR: 178, kR: [-0.1, 0.4, 1] })],
    // A kneels up at B's side; B's legs run out, the right one long. Then both hold
    [68, M(PA, { base: [36, 70], pel: [0, 0, 39], pitch: 50, spine: 14, head: -30, hL: [32, 18, 36], hR: [30, -18, 32] }, TOES), null],
    [78, FE_A, FE_B, { ease: 'inout' }],
    [86, FE_A, FE_B, { ease: 'inout' }],
  ],
  marks: [[17, 'Bridge', 'event'], [27, 'Fall', 'event'], [57, 'Whistle', 'event'], [63, 'Release', 'event']],
});
