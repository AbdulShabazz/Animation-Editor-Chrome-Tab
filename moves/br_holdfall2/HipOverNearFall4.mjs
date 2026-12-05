// Hip Over Near Fall 4 Points (right): the third rung of the hip over hold's near-fall ladder, 1.0 s from HIPOVER_HOLD
// back to HIPOVER_HOLD. It adds one second of criteria. Tiring, B tries the other way: he rolls away from A toward his
// left shoulder, pushing off the mat with the free hand and dragging the whizzered arm with him; A, on planted feet,
// pulls the far hip back with the blocking hand and drives his chest across, and B is turned flat again. The last 0.5 s
// ('Settle') B lies flat on both shoulders, spent, and the pair is back on the hold.
// Calmed 2026-12-03 (A's left foot walked up toward B's head and back, with its mark 'Step', A's extra key of the pull,
// the wobble of B's roll and B's breathing key are taken out).
import { single } from '../../tools/dsl.mjs';
import { W, O, HH_A, HH_B } from './poses.mjs';

const PULL = O('pelvis', [1, -15, 6], { name: 'Right hand pulls the far hip back' });
const REST = O('head', [1, -9, 1], { name: 'Left hand on the head' });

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
    [4, null, W(HH_B, { at: [-22, -16, 17], twist: 194, spine: 0, head: 6, hyaw: -32, whL: [12, -54, 16], weL: [0.2, -1, 0], whR: [24, -10, 42] }), { ease: 'out' }],
    [6, null, W(HH_B, { at: [-22, -19, 19], twist: 203, spine: 2, head: 4, hyaw: -36, whL: [14, -56, 15], weL: [0.2, -1, 0], whR: [22, -14, 36] })],
    // A pulls the far hip back and drives across
    [9, W(HH_A, { at: [14, 28, 26], pitch: 66, head: -30, hyaw: 10, hR: PULL }), null, { ease: 'out' }],
    [11, null, W(HH_B, { at: [-22, -16, 18], twist: 196, spine: 0, head: 5, hyaw: -24, whL: [14, -54, 17], weL: [0.2, -1, 0], whR: [24, -8, 44] }), { ease: 'in' }],
    [12, W(HH_A, { at: [14, 29, 25], pitch: 66, head: -30, hyaw: 14, hR: PULL }), null],
    [13, null, W(HH_B, { at: [-22, -15, 17], twist: 192, spine: 0, head: 5, hyaw: -20, whL: [14, -50, 24], weL: [0.2, -0.8, -0.2], whR: [25, -6, 46] })],
    // the settle: flat on both shoulders, spent; then both hold
    [15, null, W(HH_B, { at: [-22, -14, 15], twist: 180, spine: -2, head: 4, hyaw: -16, hL: REST, whR: [26, -4, 48] }), { ease: 'in' }],
    [24, W(HH_A, { at: [14, 30, 25], pitch: 64, head: -30, hyaw: 20, hL: O('upperarm_r', [4, 8, -4.2]), hR: O('pelvis', [0, -14, 4.2]) }), null],
    [30, HH_A, HH_B, { ease: 'out' }],
  ],
  marks: [[2, 'Roll away', 'event'], [11, 'Flattened', 'event'], [15, 'Settle', 'event']],
});
