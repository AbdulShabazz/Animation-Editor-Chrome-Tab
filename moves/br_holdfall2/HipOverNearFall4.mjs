// Hip Over Near Fall 4 Points (right): the third rung of the hip over hold's near-fall ladder, 1.0 s from HIPOVER_HOLD
// back to HIPOVER_HOLD. It adds one second of criteria. Tiring, B tries the other way: he rolls away from A toward his
// left shoulder, pushing off the mat with the free hand and dragging the whizzered arm with him; A walks his left foot
// up toward B's head, pulls the far hip back with the blocking hand and drives his chest across, and B is turned flat
// again. The last 0.5 s ('Settle') B lies flat on both shoulders, spent, and the pair is back on the hold.
import { single } from '../../tools/dsl.mjs';
import { W, O, HH_A, HH_B } from './poses.mjs';

const PULL = O('pelvis', [1, -15, 6], { name: 'Right hand pulls the far hip back' });
const REST = O('head', [1, -9, 1], { name: 'Left hand on the head' });
const A_FL = [44, 101, 12], A_FL2 = [58, 94, 12];                               // A's left toe, walked up toward B's head
const step = (a, b, up = 8) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2] + up];

export default single({
  id: 'HipOverNearFall4', name: 'Hip Over Near Fall 4 Points', side: 'R', from: 'HIPOVER_HOLD', to: 'HIPOVER_HOLD',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, HH_A, HH_B],
    // the roll away: the free hand pushes off the mat, the whizzered arm is dragged along
    [2, null, W(HH_B, { at: [-22, -16, 17], twist: 194, spine: 0, head: 6, hyaw: -32, whL: [12, -54, 16], weL: [0.2, -1, 0], whR: [24, -10, 42] }), { ease: 'out' }],
    [3, W(HH_A, { at: [14, 28, 26], pitch: 62, head: -26, hyaw: 10 }), null],
    [5, null, W(HH_B, { at: [-22, -19, 19], twist: 203, spine: 2, head: 4, hyaw: -36, whL: [14, -56, 15], weL: [0.2, -1, 0], whR: [22, -14, 36] })],
    // A walks the left foot up, pulls the far hip back and drives across
    [6, W(HH_A, { at: [14, 27, 27], pitch: 63, head: -28, hyaw: 4, hR: PULL, wfL: step(A_FL, A_FL2) }), null, { ease: 'out' }],
    [8, null, W(HH_B, { at: [-22, -18, 19], twist: 200, spine: 2, head: 4, hyaw: -30, whL: [14, -56, 15], weL: [0.2, -1, 0], whR: [22, -12, 38] })],
    [9, W(HH_A, { at: [14, 28, 26], pitch: 66, head: -30, hyaw: 10, hR: PULL, wfL: A_FL2 }), null],
    [11, null, W(HH_B, { at: [-22, -16, 18], twist: 196, spine: 0, head: 5, hyaw: -24, whL: [14, -54, 17], weL: [0.2, -1, 0], whR: [24, -8, 44] }), { ease: 'in' }],
    [12, W(HH_A, { at: [14, 29, 25], pitch: 66, head: -30, hyaw: 14, hR: PULL, wfL: A_FL2 }), null],
    [13, null, W(HH_B, { at: [-22, -15, 17], twist: 192, spine: 0, head: 5, hyaw: -20, whL: [14, -50, 24], weL: [0.2, -0.8, -0.2], whR: [25, -6, 46] })],
    // the settle: flat on both shoulders, spent; A walks the foot back
    [15, null, W(HH_B, { at: [-22, -14, 15], twist: 180, spine: -2, head: 4, hyaw: -16, hL: REST, whR: [26, -4, 48] }), { ease: 'in' }],
    [18, W(HH_A, { at: [14, 30, 24], pitch: 65, head: -30, hyaw: 18, hR: PULL, wfL: step(A_FL2, A_FL) }), null],
    [21, null, W(HH_B, { at: [-22, -14, 15], twist: 180, spine: 0, head: 6, hyaw: -20, hL: REST, whR: [26, -4, 49] })],
    [22, W(HH_A, { at: [14, 30, 24], pitch: 65, head: -30, hyaw: 20, hR: PULL, wfL: A_FL }), null],
    [24, W(HH_A, { at: [14, 30, 25], pitch: 64, head: -30, hyaw: 20, hL: O('upperarm_r', [4, 8, -4.2]), hR: O('pelvis', [0, -14, 4.2]) }), null],
    [30, HH_A, HH_B, { ease: 'out' }],
  ],
  marks: [[2, 'Roll away', 'event'], [6, 'Step', 'event'], [11, 'Flattened', 'event'], [15, 'Settle', 'event']],
});
