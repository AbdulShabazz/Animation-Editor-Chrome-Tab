// Tilt Near Fall 3 Points (right): the second rung of the tilt ladder, 1.0 s from TILT_PIN back to it. B gets the free hand
// under A's chin and turns the shoulders toward his stomach, then bucks the hips up off A's thighs; A turns the head from
// the push, sits back to keep the thigh and drives the chest across again ('Regrip'), the wrist held all along. The last
// 0.5 s B settles with both shoulders on the mat. The left tilt is the mirror image.
// Calmed 2026-12-03 (B's free foot no longer shuffles under the buck; the extra re-grip of the wrist, B's breathing key
// and A's extra settle key are taken out).
import { single } from '../../tools/dsl.mjs';
import { TP_A, TP_B, bT, aT, TA_FL_POST, CHIN, WRIST_SET, THIGH_SET } from './_tilt.mjs';

const POST = { fL: TA_FL_POST };

export default single({
  id: 'TiltNearFall3', name: 'Tilt Near Fall 3 Points', side: 'R', from: 'TILT_PIN', to: 'TILT_PIN',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, TP_A, TP_B],
    // the hand under the chin, the shoulders turned toward the stomach
    [3, aT(TP_A, { pitch: 26, head: -14, hyaw: 36 }, POST), bT(TP_B, { pel: [0, 0, 33], pitch: 104, twist: -152, spine: 8, head: 10, hyaw: 14, hR: CHIN, eR: null }), { ease: 'out' }],
    // the hips buck up off the thighs; A sits back with them
    [7, aT(TP_A, { pel: [0, 0, 22], pitch: 20, head: -16, hyaw: 28 }, POST), bT(TP_B, { pel: [0, 0, 38], pitch: 98, twist: -148, spine: 6, head: 8, hR: CHIN, eR: null }), { easeB: 'out' }],
    // A drives the chest across: B comes back down
    [11, aT(TP_A, { pitch: 33, head: -22 }, POST), bT(TP_B, { pel: [0, 0, 33], pitch: 106, twist: -160, spine: 6, head: 8, hR: [50, 32, 16], eR: [0, 1, 0.2] }), { easeA: 'in' }],
    [14, null, bT(TP_B, { pel: [0, 0, 33], pitch: 107, twist: -163, spine: 5, head: 7, hR: [54, 33, 12], eR: [0, 1, 0.2] })],
    // the settle, then both hold
    [15, null, bT(TP_B, { twist: -175, spine: 3, head: 5, hR: [57, 33, 10] })],
    [24, aT(TP_A, { pitch: 30.5, hL: WRIST_SET, hR: THIGH_SET }, POST), null],
    [30, TP_A, TP_B, { ease: 'out' }],
  ],
  marks: [[3, 'Frame', 'event'], [7, 'Hips', 'event'], [11, 'Regrip', 'event'], [15, 'Settle', 'event']],
});
