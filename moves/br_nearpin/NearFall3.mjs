// Near Fall 3 Points (no side): the second rung of the near-fall ladder, 1.0 s from NEARFALL back to NEARFALL. It adds
// one second of criteria to the 2.5 s of Near Fall 2 Points. B frames on A's neck and hip, walks the heels in and bridges
// into the frame, turned in toward A, and as the arch comes down he shrimps the hips away; A rides the bridge on the toes,
// follows the hips, re-grips the near thigh and drives the chest across to pull them back.
// The last 0.5 s B settles flat with both shoulders down and the pair is back on NEARFALL.
// The bridge (Mr Shabazz, 2026-12-05: "Give them a short bridge, so that the bottom wrestler can escape or the top wrestler
// can continue with, once the position is established"): one short arch, up from frame 5, at its top on frame 8 ('Bridge',
// the hips 14 cm up as in Near Fall 4 Points) and down again by frame 11, inside the windows (0 to 15). It is the first
// half of the hip escape, so the rung still shows one effort: bridge and shrimp.
import { single, D, O } from '../../tools/dsl.mjs';
import { PA, PB, M, step, PA_FL, PA_FR, B_HEELS } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const NECK_FRAME = O('neck_01', [2, -5, -5], { name: 'Left forearm framing under the chin', blendOut: 1 });
const HIP_FRAME = O('pelvis', [4, -12, -5], { name: 'Right hand framing on the hip' });
const THIGH_DEEP = O('thigh_r', [-9, -12, 8], { name: 'Right hand deep on the near thigh' });
const A = (o, mat = {}) => M(PA, o, { fL: PA_FL, fR: PA_FR, ...mat });
const REST = [0.42, 0, 0.75, 0.75];                                            // from rest, arriving at speed: the motion runs on through the key
const FR_OUT = [0, 126, 12];                                                    // A's right toe walked out wide as he follows the hips

export default liftToes(single({
  id: 'NearFall3', name: 'Near Fall 3 Points', from: 'NEARFALL', to: 'NEARFALL',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },    // down, measured on the export: the first frame (NEARFALL) and the settle, 15 to 30
  keys: [
    [0, PA, PB],
    // B turns in and the arms start for the frame: the far hand lifts over his own shoulder, the elbow toward the hip, the near
    // hand toward A's hip (2026-12-04: the frame was set by frame 2, the forearm 45 cm in 4 frames at 60 fps; it closes on 5)
    [3, A({ pel: [2, 0, 31], pitch: 78, head: -22 }), null],
    [3, null, D(PB, { pel: [0, -3, 18], twist: 168, spine: -4, head: -2, hL: [49, -27, 45], eL: [-1, 0, 0.2], hR: [46, 42, 28] }), { ease: REST }],
    // the frame closes: forearm under the chin, hand on the hip; the heels walk in under the knees and the hips start up
    [5, null, D(PB, { pel: [0, -4, 20], pitch: 86.6, twist: 164, spine: -10, head: -12, hL: NECK_FRAME, hR: HIP_FRAME, ...B_HEELS })],
    // the bridge into the frame, on the heels and the head, turned in toward A: A goes up with it on the toes
    [7, A({ pel: [-2, 0, 35], pitch: 72, head: -28 }), null, { ease: 'out' }],
    [8, null, D(PB, { pel: [0, -5, 30], pitch: 87, twist: 160, spine: -22, head: -28, hL: NECK_FRAME, hR: HIP_FRAME, ...B_HEELS }), { ease: 'out' }],
    // the shrimp: as the arch comes down the near foot pushes and the hips slide away from A, who follows them
    [10, A({ pel: [4, -3, 31], pitch: 75, head: -24, hyaw: -6 }, { fR: step(PA_FR, FR_OUT, 6) }), null],
    [11, null, D(PB, { pel: [0, -12, 19], twist: 158, roll: -5, spine: -8, head: -10, hyaw: 8, hL: NECK_FRAME, hR: HIP_FRAME, fL: [-42, -30, 14], fR: [-38, 22, 14] }), { ease: 'in' }],
    // A re-grips deep on the thigh and drives the chest across: the hips come back under him
    [12, A({ pel: [7, -4, 28], pitch: 74, head: -25, hyaw: -8, hR: THIGH_DEEP }, { fR: FR_OUT }), null],
    [13, null, D(PB, { pel: [0, -10, 17.5], twist: 167, roll: -2, spine: -4, head: -4, hyaw: 4, hL: [50, -36, 24], hR: HIP_FRAME, fL: [-42, -29, 14], fR: [-40, 22, 14] })],
    [14, A({ pel: [8, -3, 26], pitch: 74, head: -27, hR: THIGH_DEEP }, { fR: FR_OUT }), null],
    // the settle: shoulders flat, the hips pulled back under A, B breathes
    [15, null, D(PB, { pel: [0, -6, 15], twist: 178, spine: -2, head: 4, hL: [46, -46, 14], hR: [42, 34, 16], fL: [-43, -26, 14], fR: [-42, 22, 14] }), { ease: 'in' }],
    [18, A({ pel: [5, -1, 27], pitch: 76, head: -27, hR: THIGH_DEEP }, { fR: step(FR_OUT, PA_FR, 5) }), null],
    [22, null, D(PB, { pel: [0, -2, 15], spine: -6, head: 2, hL: [52, -44, 20], hR: [48, 35, 24], fL: [-44, -22, 14] })],
    [24, A({ pel: [2, 0, 29], pitch: 78, spine: 11, head: -27, hR: O('thigh_r', [-12, -10, 7]) }), null],
    [30, PA, PB, { ease: 'out' }],
  ],
  calm: { keep: [5, 7, 8, 11, 13] },   // the beats of the bridge and the shrimp (B 5, 8, 11, 13; A rides the bridge on 7)
  marks: [[2, 'Frame', 'event'], [8, 'Bridge', 'event'], [11, 'Shrimp', 'event'], [12, 'Regrip', 'event'], [15, 'Settle', 'event']],
}));
