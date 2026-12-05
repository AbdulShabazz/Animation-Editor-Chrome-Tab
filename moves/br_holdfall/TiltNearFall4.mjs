// Tilt Near Fall 4 Points (right): the third rung of the tilt ladder, 1.0 s from TILT_PIN back to it. Tiring, B tries to roll
// back over his own shoulder: he swings the free leg up and over his head and lifts the hips off A's thighs; A sinks the
// chest, lifts the hooked thigh and drives him back down, and the legs come down. The last 0.5 s B settles with both
// shoulders on the mat, spent. The left tilt is the mirror image.
// Calmed 2026-12-03 (the second re-grip of the thigh in the settle and B's breathing key are taken out).
import { single } from '../../tools/dsl.mjs';
import { TP_A, TP_B, bT, aT, TA_FL_POST, THIGH, WRIST_SET, THIGH_SET } from './_tilt.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const POST = { fL: TA_FL_POST };

export default liftToes(single({
  id: 'TiltNearFall4', name: 'Tilt Near Fall 4 Points', side: 'R', from: 'TILT_PIN', to: 'TILT_PIN',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, TP_A, TP_B],
    // the free leg swings up and over in one swing from rest, the hips over the left shoulder (2026-12-04: the key on frame 2
    // that had the foot 33 cm up after 4 frames at 60 fps is taken out)
    [3, aT(TP_A, { pel: [0, 0, 22], pitch: 24, head: -18 }, POST), null, { ease: 'out' }],
    [6, null, bT(TP_B, { pel: [0, 0, 40], pitch: 114, twist: -196, spine: -2, head: 4, hyaw: -14, fL: [-36, -20, 58], kL: [0, -0.5, 1], hR: [50, 36, 10] }), { ease: 'out' }],
    // A sinks the chest and lifts the thigh: the roll stops
    [7, aT(TP_A, { pitch: 34, head: -24, hyaw: 12, hR: THIGH([2, 6, 6]) }, POST), null],
    [10, null, bT(TP_B, { pel: [0, 0, 35], pitch: 110, twist: -194, spine: 4, head: 8, fL: [-56, -22, 24], kL: [-0.2, -0.6, 0.8], hR: [54, 34, 11] }), { ease: 'in' }],
    [11, aT(TP_A, { pitch: 33, head: -23, hR: THIGH([2, 6, 6]) }, POST), null],
    [14, null, bT(TP_B, { pel: [0, 0, 36], pitch: 108, twist: -202, spine: 4, head: 7, fL: [-62, -20, 14], hR: [56, 34, 10] })],
    // the settle, spent; then both hold
    [15, null, bT(TP_B, { twist: -177, spine: 3, head: 5, hR: [57, 33, 10] })],
    [24, aT(TP_A, { pitch: 30.5, hL: WRIST_SET, hR: THIGH_SET }, POST), null],
    [30, TP_A, TP_B, { ease: 'out' }],
  ],
  marks: [[2, 'Kick', 'event'], [6, 'Roll', 'event'], [10, 'Flattened', 'event'], [15, 'Settle', 'event']],
}));
