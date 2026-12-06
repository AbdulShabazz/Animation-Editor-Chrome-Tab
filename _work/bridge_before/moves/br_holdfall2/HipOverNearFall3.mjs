// Hip Over Near Fall 3 Points (right): the second rung of the hip over hold's near-fall ladder, 1.0 s from HIPOVER_HOLD
// back to HIPOVER_HOLD. It adds one second of criteria. B gets both elbows under him, the whizzered one driving down
// against A's arm, and lifts his shoulders up under A's chest to sit into him; A is lifted, then cranks the whizzer and
// drives his chest back down, and the elbows slide out. The last 0.5 s ('Settle') B lies flat on both shoulders and the
// pair is back on the hold.
// Calmed 2026-12-03 (the wobble at the top of the sit-up, B's breathing key and A's extra re-grip of the whizzer in the
// settle are taken out).
import { single } from '../../tools/dsl.mjs';
import { W, O, HH_A, HH_B } from './poses.mjs';

const CRANK = O('upperarm_r', [5, 9, -3], { name: 'Left arm cranks the whizzer' });
const REST = O('head', [1, -9, 1], { name: 'Left hand on the head' });
const ELBOWS = { weL: [-0.2, -0.8, -0.4], weR: [-0.6, 0.4, -0.4] };
// The starts of clips (2026-12-04). B's first key, both elbows under him, is played on frame 4 instead of 2 and leaves the
// hold slowly ('in'; the curve through the keys rounds the arrival off): the right hand has 37 cm to go and moved 18 cm
// in one 60 fps frame, the elbows 12 to 22 cm. His left hand lets go of A's head at once (the hold's grip ends on frame 0
// and blends out in 2 frames), so that it goes down with its elbow instead of staying on the head and catching up. The
// sit-up follows on frame 6 (it was 5). The marks stay on their frames; frame 0 is the hold, unchanged.
const START_B = { ...HH_B, hL: { ...HH_B.hL, extend: false, blendOut: 2 } };

export default single({
  id: 'HipOverNearFall3', name: 'Hip Over Near Fall 3 Points', side: 'R', from: 'HIPOVER_HOLD', to: 'HIPOVER_HOLD',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, HH_A, START_B],
    // both elbows under him, the whizzered one driving down
    [3, W(HH_A, { at: [14, 30, 28], pitch: 61, head: -28, hyaw: 22 }), null],
    [4, null, W(HH_B, { at: [-22, -14, 16], pitch: 84, twist: 176, spine: 6, head: 4, hyaw: -10, whL: [6, -46, 16], whR: [42, 14, 22], ...ELBOWS }), { ease: 'in' }],
    // up on the elbows, the shoulders lift under A's chest
    [6, W(HH_A, { at: [14, 30, 29], pitch: 59, head: -26, hyaw: 26 }), W(HH_B, { at: [-22, -14, 17], pitch: 80, twist: 178, spine: 12, head: 4, hyaw: -4, whL: [4, -46, 15], whR: [42, 14, 22], ...ELBOWS })],
    // A cranks the whizzer and drives the chest back down; the elbows slide out
    [9, W(HH_A, { at: [14, 30, 29], pitch: 61, head: -30, hyaw: 18, hL: CRANK }), null, { ease: 'in' }],
    [11, null, W(HH_B, { at: [-22, -14, 16], pitch: 83, twist: 174, spine: 8, head: 4, hyaw: -8, whL: [10, -52, 15], whR: [44, 16, 22], ...ELBOWS })],
    [12, W(HH_A, { at: [14, 30, 25], pitch: 65, head: -31, hyaw: 16, hL: CRANK }), null],
    [13, null, W(HH_B, { at: [-22, -14, 16], pitch: 85, twist: 172, spine: 4, head: 4, hyaw: -12, whL: [14, -54, 16], whR: [36, 6, 34], ...ELBOWS })],
    // the settle: flat on both shoulders; then both hold
    [15, null, W(HH_B, { at: [-22, -14, 15], twist: 180, spine: -2, head: 4, hyaw: -16, hL: REST, whR: [26, -4, 48] }), { ease: 'in' }],
    [24, W(HH_A, { at: [14, 30, 25], pitch: 64, head: -30, hyaw: 20, hL: O('upperarm_r', [4, 8, -4.2]), hR: O('pelvis', [0, -14, 4.2]) }), null],
    [30, HH_A, HH_B, { ease: 'out' }],
  ],
  marks: [[2, 'Elbows', 'event'], [5, 'Sit up', 'event'], [9, 'Crank', 'event'], [15, 'Settle', 'event']],
});
