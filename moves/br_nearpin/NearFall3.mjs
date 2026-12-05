// Near Fall 3 Points (no side): the second rung of the near-fall ladder, 1.0 s from NEARFALL back to NEARFALL. It adds
// one second of criteria to the 2.5 s of Near Fall 2 Points. B frames on A's neck and hip and shrimps the hips away,
// turning in toward A; A follows the hips, drives the chest across and re-grips the near thigh to pull them back.
// The last 0.5 s B settles flat with both shoulders down and the pair is back on NEARFALL.
import { single, D, O } from '../../tools/dsl.mjs';
import { PA, PB, M, step, PA_FL, PA_FR } from './poses.mjs';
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
    // the frame closes: forearm under the chin, hand on the hip; the shrimp: the near foot pushes and the hips slide away from A
    // (the trunk as it passed this frame before)
    [5, null, D(PB, { pel: [0, -9.3, 19.4], twist: 160.7, roll: -4.3, spine: -6.5, head: -7.4, hL: NECK_FRAME, hR: HIP_FRAME, fL: [-40, -27, 19], fR: [-40, 22, 14] })],
    [6, A({ pel: [4, -3, 30], pitch: 76, head: -22, hyaw: -6 }, { fR: step(PA_FR, FR_OUT, 6) }), null, { ease: 'out' }],
    [8, null, D(PB, { pel: [0, -13, 20], twist: 156, roll: -6, spine: -8, head: -12, hyaw: 8, hL: NECK_FRAME, hR: HIP_FRAME, fL: [-42, -30, 14], fR: [-38, 22, 14] })],
    // A follows the hips, re-grips deep on the thigh and drives the chest across
    [9, A({ pel: [7, -4, 28], pitch: 74, head: -24, hyaw: -8, hR: THIGH_DEEP }, { fR: FR_OUT }), null],
    [11, null, D(PB, { pel: [0, -10, 18], twist: 166, roll: -2, spine: -4, head: -4, hyaw: 4, hL: [50, -36, 24], hR: HIP_FRAME, fL: [-42, -29, 14], fR: [-40, 22, 14] })],
    [13, A({ pel: [8, -3, 26], pitch: 74, head: -27, hR: THIGH_DEEP }, { fR: FR_OUT }), null],
    // the settle: shoulders flat, the hips pulled back under A, B breathes
    [15, null, D(PB, { pel: [0, -6, 15], twist: 178, spine: -2, head: 4, hL: [46, -46, 14], hR: [42, 34, 16], fL: [-43, -26, 14], fR: [-42, 22, 14] }), { ease: 'in' }],
    [18, A({ pel: [5, -1, 27], pitch: 76, head: -27, hR: THIGH_DEEP }, { fR: step(FR_OUT, PA_FR, 5) }), null],
    [22, null, D(PB, { pel: [0, -2, 15], spine: -6, head: 2, hL: [52, -44, 20], hR: [48, 35, 24], fL: [-44, -22, 14] })],
    [24, A({ pel: [2, 0, 29], pitch: 78, spine: 11, head: -27, hR: O('thigh_r', [-12, -10, 7]) }), null],
    [30, PA, PB, { ease: 'out' }],
  ],
  marks: [[2, 'Frame', 'event'], [5, 'Shrimp', 'event'], [9, 'Regrip', 'event'], [15, 'Settle', 'event']],
}));
