// Tilt Near Fall 3 Points (right): the second rung of the tilt ladder, 1.0 s from TILT_PIN back to it. B gets the free hand
// under A's chin and turns the shoulders toward his stomach, then bridges on the head, short, driving the hips up off A's
// thighs; A turns the head from the push, sits back to keep the thigh and drives the chest across again ('Regrip'), the
// wrist held all along. The last 0.5 s B settles with both shoulders on the mat. The left tilt is the mirror image.
// The bridge (Mr Shabazz, 2026-12-05: "Give them a short bridge, so that the bottom wrestler can escape or the top wrestler
// can continue with, once the position is established"): the buck of the hips is now an arch on the head, at its top on frame 7
// ('Bridge', it was 'Hips'), down by frame 11, inside the windows (0 to 15). B lies across A's thighs with the hips 32 cm
// up already, so the arch adds 6 to 7 cm, as the bridges of Tilt Near Fall 2 Points and the Tilt Fall do.
// Calmed 2026-12-03 (B's free foot no longer shuffles under the buck; the extra re-grip of the wrist, B's breathing key
// and A's extra settle key are taken out).
import { single } from '../../tools/dsl.mjs';
import { TP_A, TP_B, bT, aT, TA_FL_POST, CHIN, WRIST_SET, THIGH_SET } from './_tilt.mjs';

const POST = { fL: TA_FL_POST };
const REST = [0.42, 0, 0.75, 0.75];                                            // from rest, arriving at speed: the motion runs on through the key
const CHIN_IN = { ...CHIN, blendIn: 1 };                                             // closes late: the hand travels on its keys

export default single({
  id: 'TiltNearFall3', name: 'Tilt Near Fall 3 Points', side: 'R', from: 'TILT_PIN', to: 'TILT_PIN',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, TP_A, TP_B],
    // the shoulders turn toward the stomach and the free hand comes up in front of the shoulder (2026-12-04: it was under the
    // chin by frame 3, 80 cm straight through its own shoulder; it gets there on 7, as the hips buck)
    [3, aT(TP_A, { pitch: 26, head: -14, hyaw: 36 }, POST), null, { ease: 'out' }],
    [4, null, bT(TP_B, { pel: [0, 0, 33], pitch: 104, twist: -152, spine: 8, head: 10, hyaw: 14, hR: [55, 27, 52], eR: null }), { ease: REST }],
    // the bridge on the head: the hips drive up off the thighs; A sits back with them
    [7, aT(TP_A, { pel: [0, 0, 22], pitch: 20, head: -16, hyaw: 28 }, POST), bT(TP_B, { pel: [0, 0, 39], pitch: 100, twist: -160, spine: -12, head: -16, hR: CHIN_IN, eR: null }), { easeB: 'out' }],
    // A drives the chest across: B comes back down
    [11, aT(TP_A, { pitch: 33, head: -22 }, POST), bT(TP_B, { pel: [0, 0, 33], pitch: 106, twist: -160, spine: 6, head: 8, hR: [50, 32, 16], eR: [0, 1, 0.2] }), { easeA: 'in' }],
    [14, null, bT(TP_B, { pel: [0, 0, 33], pitch: 107, twist: -163, spine: 5, head: 7, hR: [54, 33, 12], eR: [0, 1, 0.2] })],
    // the settle, then both hold
    [15, null, bT(TP_B, { twist: -175, spine: 3, head: 5, hR: [57, 33, 10] })],
    [24, aT(TP_A, { pitch: 30.5, hL: WRIST_SET, hR: THIGH_SET }, POST), null],
    [30, TP_A, TP_B, { ease: 'out' }],
  ],
  calm: { keep: [4, 7, 11] },   // the beats of the bridge
  marks: [[3, 'Frame', 'event'], [7, 'Bridge', 'event'], [11, 'Regrip', 'event'], [15, 'Settle', 'event']],
});
