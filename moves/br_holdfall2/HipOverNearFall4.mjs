// Hip Over Near Fall 4 Points (right): the third rung of the hip over hold's near-fall ladder, 1.0 s from HIPOVER_HOLD
// back to HIPOVER_HOLD. It adds one second of criteria. Tiring, B tries the other way: he walks the heels in and bridges,
// short, over his left shoulder to roll away from A, pushing off the mat with the free hand and dragging the whizzered arm
// with him; A, on planted feet, rides it, pulls the far hip back with the blocking hand and drives his chest across, and B
// is turned flat again. The last 0.5 s ('Settle') B lies flat on both shoulders, spent, and the pair is back on the hold.
// The bridge (Mr Shabazz, 2026-12-05: "Give them a short bridge, so that the bottom wrestler can escape or the top wrestler
// can continue with, once the position is established"): up from frame 4, at its top on frame 7 ('Bridge'), down by frame 11, inside
// the windows (0 to 15). It is the drive of the roll away, so the rung still shows one effort.
// Calmed 2026-12-03 (A's left foot walked up toward B's head and back, with its mark 'Step', A's extra key of the pull,
// the wobble of B's roll and B's breathing key are taken out).
import { single } from '../../tools/dsl.mjs';
import { W, O, HH_A, HH_B } from './poses.mjs';

const PULL = O('pelvis', [1, -15, 6], { name: 'Right hand pulls the far hip back' });
const REST = O('head', [1, -9, 1], { name: 'Left hand on the head' });
const HEELS = { wfL: [-56, -30, 14], wfR: [-57, 5, 14] };                    // B's heels walked in under the knees (as Hip Over Near Fall 2 Points)

export default single({
  id: 'HipOverNearFall4', name: 'Hip Over Near Fall 4 Points', side: 'R', from: 'HIPOVER_HOLD', to: 'HIPOVER_HOLD',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, HH_A, HH_B],
    // the roll away: the free hand pushes off the mat, the whizzered arm is dragged along (the starts of clips, 2026-12-04:
    // on frames 4 and 6, they were 2 and 5; the left elbow swung 14 cm in one 60 fps frame while the hand was still on A's
    // head. The mark 'Roll away' stays on frame 2)
    [3, W(HH_A, { at: [14, 28, 26], pitch: 62, head: -26, hyaw: 10 }), null],
    [4, null, W(HH_B, { at: [-22, -15, 18], twist: 192, spine: -4, head: 2, hyaw: -30, whL: [12, -54, 16], weL: [0.2, -1, 0], whR: [24, -10, 42], ...HEELS }), { ease: 'out' }],
    // the bridge over the left shoulder, away from A, on the heels and the head; A goes up with it
    [7, W(HH_A, { at: [14, 29, 29], pitch: 60, head: -27, hyaw: 10 }), W(HH_B, { at: [-22, -18, 28], twist: 201, roll: 4, spine: -18, head: -20, hyaw: -34, whL: [14, -56, 15], weL: [0.2, -1, 0], whR: [22, -14, 38], ...HEELS }), { easeB: 'out' }],
    // A pulls the far hip back and drives across; the arch gives out
    [9, W(HH_A, { at: [14, 28, 27], pitch: 65, head: -30, hyaw: 10, hR: PULL }), null, { ease: 'out' }],
    [11, null, W(HH_B, { at: [-22, -16, 19], twist: 196, spine: -4, head: 3, hyaw: -24, whL: [14, -54, 17], weL: [0.2, -1, 0], whR: [24, -8, 44], ...HEELS }), { ease: 'in' }],
    [12, W(HH_A, { at: [14, 29, 25], pitch: 66, head: -30, hyaw: 14, hR: PULL }), null],
    [13, null, W(HH_B, { at: [-22, -15, 17], twist: 192, spine: 0, head: 5, hyaw: -20, whL: [14, -50, 24], weL: [0.2, -0.8, -0.2], whR: [25, -6, 46] })],
    // the settle: flat on both shoulders, spent; then both hold
    [15, null, W(HH_B, { at: [-22, -14, 15], twist: 180, spine: -2, head: 4, hyaw: -16, hL: REST, whR: [26, -4, 48] }), { ease: 'in' }],
    [24, W(HH_A, { at: [14, 30, 25], pitch: 64, head: -30, hyaw: 20, hL: O('upperarm_r', [4, 8, -4.2]), hR: O('pelvis', [0, -14, 4.2]) }), null],
    [30, HH_A, HH_B, { ease: 'out' }],
  ],
  calm: { keep: [4, 7, 11, 12] },   // the beats of the bridge (B 4, 7, 11; A rides it on 7 and drives across on 12)
  marks: [[2, 'Roll away', 'event'], [7, 'Bridge', 'event'], [11, 'Flattened', 'event'], [15, 'Settle', 'event']],
});
