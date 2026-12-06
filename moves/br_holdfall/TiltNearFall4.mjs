// Tilt Near Fall 4 Points (right): the third rung of the tilt ladder, 1.0 s from TILT_PIN back to it. Tiring, B tries to roll
// back over his own shoulder: he turns away and bridges on the head and the free foot, short, lifting the hips off A's
// thighs; A sinks the chest, lifts the hooked thigh and drives him back down. The last 0.5 s B settles with both shoulders
// on the mat, spent. The left tilt is the mirror image.
// The bridge (Mr Shabazz, 2026-12-05: "Give them a short bridge, so that the bottom wrestler can escape or the top wrestler
// can continue with, once the position is established"): the swing of the free leg over the head is now an arch over the far
// shoulder with the free foot on the mat, at its top on frame 8 ('Bridge', it was 'Roll'; 'Kick' is now 'Turn away'), down
// by frame 12, inside the windows (0 to 15). The hips are 32 cm up on A's thighs already, so the arch adds 7 to 8 cm.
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
    // B turns away from A (2026-12-04: no key on frame 2), then bridges over the far shoulder, on the head and the free foot,
    // the hips off A's thighs (2026-12-05: the free leg stays on the mat, it swung over the head before)
    [3, aT(TP_A, { pel: [0, 0, 22], pitch: 24, head: -18 }, POST), null, { ease: 'out' }],
    [4, null, bT(TP_B, { pel: [0, 0, 33], pitch: 110, twist: -186, spine: 0, head: 2, hyaw: -8, hR: [54, 35, 10] }), { ease: 'out' }],
    [8, null, bT(TP_B, { pel: [0, 0, 39.5], pitch: 104, twist: -192, spine: -12, head: -14, hyaw: -14, hR: [50, 36, 10] }), { ease: 'out' }],
    // A sinks the chest and lifts the thigh: the arch gives out
    [9, aT(TP_A, { pitch: 34, head: -24, hyaw: 12, hR: THIGH([2, 6, 6]) }, POST), null],
    [12, null, bT(TP_B, { pel: [0, 0, 35], pitch: 110, twist: -190, spine: 4, head: 8, hR: [54, 34, 11] }), { ease: 'in' }],
    [13, aT(TP_A, { pitch: 33, head: -23, hR: THIGH([2, 6, 6]) }, POST), null],
    [14, null, bT(TP_B, { pel: [0, 0, 34], pitch: 110, twist: -188, spine: 4, head: 7, hR: [56, 34, 10] })],
    // the settle, spent; then both hold
    [15, null, bT(TP_B, { twist: -177, spine: 3, head: 5, hR: [57, 33, 10] })],
    [24, aT(TP_A, { pitch: 30.5, hL: WRIST_SET, hR: THIGH_SET }, POST), null],
    [30, TP_A, TP_B, { ease: 'out' }],
  ],
  calm: { keep: [4, 8, 12, 14] },   // the beats of the bridge (14: kept on both rigs alike)
  marks: [[2, 'Turn away', 'event'], [7, 'Bridge', 'event'], [12, 'Flattened', 'event'], [15, 'Settle', 'event']],
}));
