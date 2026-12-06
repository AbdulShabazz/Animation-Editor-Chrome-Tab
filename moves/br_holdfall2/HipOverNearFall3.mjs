// Hip Over Near Fall 3 Points (right): the second rung of the hip over hold's near-fall ladder, 1.0 s from HIPOVER_HOLD
// back to HIPOVER_HOLD. It adds one second of criteria. B gets both elbows under him, the whizzered one driving down
// against A's arm, walks the heels in and bridges up into A on the elbows and the heels, short; A is lifted, then cranks
// the whizzer and drives his chest back down, and the arch gives out and the elbows slide out. The last 0.5 s ('Settle')
// B lies flat on both shoulders and the pair is back on the hold.
// The bridge (Mr Shabazz, 2026-12-05: "Give them a short bridge, so that the bottom wrestler can escape or the top wrestler
// can continue with, once the position is established"): up from frame 4, at its top on frame 7 ('Bridge'), down by frame 11, inside
// the windows (0 to 15). It takes the place of the sit-up on the elbows (the mark 'Sit up' is gone), so the rung still
// shows one effort.
// Calmed 2026-12-03 (the wobble at the top of the sit-up, B's breathing key and A's extra re-grip of the whizzer in the
// settle are taken out).
import { single } from '../../tools/dsl.mjs';
import { W, O, HH_A, HH_B } from './poses.mjs';

const CRANK = O('upperarm_r', [5, 9, -3], { name: 'Left arm cranks the whizzer' });
const REST = O('head', [1, -9, 1], { name: 'Left hand on the head' });
const ELBOWS = { weL: [-0.2, -0.8, -0.4], weR: [-0.6, 0.4, -0.4] };
const HEELS = { wfL: [-56, -30, 14], wfR: [-57, 5, 14] };                    // B's heels walked in under the knees (as Hip Over Near Fall 2 Points)
// The starts of clips (2026-12-04). B's first key, both elbows under him, is played on frame 4 instead of 2 and leaves the
// hold slowly ('in'; the curve through the keys rounds the arrival off): the right hand has 37 cm to go and moved 18 cm
// in one 60 fps frame, the elbows 12 to 22 cm. His left hand lets go of A's head at once (the hold's grip ends on frame 0
// and blends out in 2 frames), so that it goes down with its elbow instead of staying on the head and catching up. The
// sit-up followed on frame 6 (it was 5); since 2026-12-05 the bridge follows on frame 7. Frame 0 is the hold, unchanged.
const START_B = { ...HH_B, hL: { ...HH_B.hL, extend: false, blendOut: 2 } };

export default single({
  id: 'HipOverNearFall3', name: 'Hip Over Near Fall 3 Points', side: 'R', from: 'HIPOVER_HOLD', to: 'HIPOVER_HOLD',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, HH_A, START_B],
    // both elbows under him, the whizzered one driving down; the heels walk in
    [3, W(HH_A, { at: [14, 30, 28], pitch: 61, head: -28, hyaw: 22 }), null],
    [4, null, W(HH_B, { at: [-22, -14, 17], pitch: 84, twist: 174, spine: 2, head: 2, hyaw: -10, whL: [6, -46, 16], whR: [42, 14, 22], ...ELBOWS, ...HEELS }), { ease: 'in' }],
    // the bridge into A, up on the elbows and the heels; A is lifted with it
    [7, W(HH_A, { at: [14, 31, 29], pitch: 60, head: -26, hyaw: 24 }), W(HH_B, { at: [-22, -14, 29], twist: 170, spine: -18, head: -22, hyaw: -6, whL: [4, -48, 14], whR: [40, 12, 26], ...ELBOWS, ...HEELS }), { easeB: 'out' }],
    // A cranks the whizzer and drives the chest back down; the arch gives out and the elbows slide out
    [10, W(HH_A, { at: [14, 30, 28], pitch: 62, head: -30, hyaw: 18, hL: CRANK }), null, { ease: 'in' }],
    [11, null, W(HH_B, { at: [-22, -14, 19], pitch: 84, twist: 172, spine: -4, head: 0, hyaw: -8, whL: [10, -52, 15], whR: [44, 16, 22], ...ELBOWS, ...HEELS }), { ease: 'in' }],
    [12, W(HH_A, { at: [14, 30, 25], pitch: 65, head: -31, hyaw: 16, hL: CRANK }), null],
    [13, null, W(HH_B, { at: [-22, -14, 16], pitch: 85, twist: 172, spine: 2, head: 4, hyaw: -12, whL: [14, -54, 16], whR: [36, 6, 34], ...ELBOWS })],
    // the settle: flat on both shoulders; then both hold
    [15, null, W(HH_B, { at: [-22, -14, 15], twist: 180, spine: -2, head: 4, hyaw: -16, hL: REST, whR: [26, -4, 48] }), { ease: 'in' }],
    [24, W(HH_A, { at: [14, 30, 25], pitch: 64, head: -30, hyaw: 20, hL: O('upperarm_r', [4, 8, -4.2]), hR: O('pelvis', [0, -14, 4.2]) }), null],
    [30, HH_A, HH_B, { ease: 'out' }],
  ],
  calm: { keep: [4, 7, 11, 12] },   // the beats of the bridge (B 4, 7, 11; A is lifted with it on 7 and drives back down on 12)
  marks: [[2, 'Elbows', 'event'], [7, 'Bridge', 'event'], [10, 'Crank', 'event'], [15, 'Settle', 'event']],
});
