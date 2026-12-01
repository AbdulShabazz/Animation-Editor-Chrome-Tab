// Hip Over Near Fall 2 Points (right): the first rung of the hip over hold's near-fall ladder, 2.5 s. It starts where
// the whizzer hip over (HipOver.mjs, success) leaves the pair (HIPOVER_ENTRY: the hold with B's left hand where its grip
// carried it) and ends on HIPOVER_HOLD, where the next rungs, the fall and the escapes start.
// B fights the hold without leaving the near-fall criteria: he shoves A's head away and turns in toward him; he walks
// the heels in and bridges, pulling the whizzered arm down toward his ribs, and A rides up on the toes and cranks the
// whizzer again; he frames the forearm across A's neck and shrimps the hips away, and A follows and blocks the far hip
// again; a last buck into A, weaker. The last 0.5 s ('Settle', frames 60 to 75) B lies flat on both shoulders,
// breathing, and the pair is back on the hold.
import { single } from '../../tools/dsl.mjs';
import { W, O, HH_A, HH_B, HIPOVER_ENTRY } from './poses.mjs';

const [, HE_B] = HIPOVER_ENTRY;
const WHIZ2 = O('upperarm_r', [5, 9, -3], { name: 'Left arm cranks the whizzer' });
const BLOCK2 = O('pelvis', [2, -14, 6], { name: 'Right hand blocks the far hip again' });
const FRAME = O('neck_01', [-4, -6, -8], { name: 'Left forearm framing across the neck' });
const PUSH = O('head', [1, -7, 1], { name: 'Left hand pushing the head' });
const REST = O('head', [1, -9, 1], { name: 'Left hand on the head' });
const HEELS = { wfL: [-56, -30, 14], wfR: [-57, 5, 14] };                    // B's heels walked in under the knees

export default single({
  id: 'HipOverNearFall2', name: 'Hip Over Near Fall 2 Points', side: 'R', from: 'HIPOVER_HOLD (as the hip over ends)', to: 'HIPOVER_HOLD',
  window: { A: [0, 60], B: [0, 60] },
  count: { criteria: [[0, 75]], down: 'auto' },
  keys: [
    [0, HH_A, HE_B],
    // B shoves A's head away and turns in toward him; A sinks the hips and drives the chest across
    [2, null, W(HE_B, { at: [-22, -13, 17], twist: 168, spine: -2, head: 4, hyaw: -10 }), { ease: 'out' }],
    [3, W(HH_A, { at: [14, 30, 26], pitch: 62, head: -20, hyaw: 34 }), null],
    [6, null, W(HE_B, { at: [-21, -12, 18], twist: 165, spine: 0, head: 2, hyaw: 0 })],
    [7, W(HH_A, { at: [13, 29, 24], pitch: 65, head: -26, hyaw: 26 }), null, { ease: 'in' }],
    [10, null, W(HE_B, { at: [-21, -13, 17], twist: 166, spine: -2, head: 4, hyaw: -6 })],
    [11, W(HH_A, { at: [14, 30, 23], pitch: 66, head: -32, hyaw: 16 }), null],
    [13, null, W(HE_B, { at: [-22, -13, 17], twist: 168, spine: -2, head: 6, hyaw: -10 })],
    // the heels walk in and B bridges, pulling the whizzered arm down; A rides up on the toes and cranks the whizzer
    [15, null, W(HH_B, { at: [-22, -14, 19], twist: 168, spine: -6, head: -2, hyaw: -10, whL: [0, -52, 14], weL: [-0.2, -0.8, -0.4], ...HEELS }), { ease: 'out' }],
    [17, null, W(HH_B, { at: [-22, -14, 30], twist: 168, spine: -20, head: -24, hyaw: -4, whL: [-2, -54, 12], weL: [-0.2, -0.8, -0.4], whR: [30, 6, 34], ...HEELS }), { ease: 'out' }],
    [18, W(HH_A, { at: [14, 31, 28], pitch: 61, head: -26, hyaw: 20 }), null],
    [21, null, W(HH_B, { at: [-22, -14, 30], twist: 165, spine: -22, head: -26, hyaw: 0, whL: [-2, -54, 12], weL: [-0.2, -0.8, -0.4], whR: [30, 8, 30], ...HEELS })],
    [22, W(HH_A, { at: [14, 31, 29], pitch: 62, head: -28, hyaw: 18, hL: WHIZ2 }), null],
    [25, null, W(HH_B, { at: [-22, -14, 21], twist: 168, spine: -8, head: -4, hyaw: -6, whL: [2, -52, 14], weL: [-0.2, -0.8, -0.4], whR: [28, 4, 38], ...HEELS }), { ease: 'in' }],
    [26, W(HH_A, { at: [14, 30, 24], pitch: 66, head: -28, hyaw: 20, hL: WHIZ2 }), null],
    [28, null, W(HH_B, { at: [-22, -14, 18], twist: 166, spine: -4, head: 2, hyaw: -10, whL: [6, -50, 18], weL: [-0.2, -0.8, -0.4], whR: [22, 0, 42], ...HEELS })],
    // the frame and the shrimp: the forearm across A's neck, the hips slide away; A follows and blocks the far hip again
    [31, null, W(HH_B, { at: [-22, -15, 18], twist: 166, spine: 0, head: 4, hyaw: -14, hL: FRAME, whR: [22, 0, 42], ...HEELS }), { ease: 'out' }],
    [33, null, W(HH_B, { at: [-24, -22, 20], twist: 163, spine: 4, head: 2, hyaw: -20, hL: FRAME, whR: [20, -4, 40], wfL: [-58, -36, 14], wfR: [-60, 0, 18] })],
    [34, W(HH_A, { at: [13, 28, 26], pitch: 65, head: -26, hyaw: 10, hL: WHIZ2, hR: BLOCK2 }), null, { ease: 'out' }],
    [37, null, W(HH_B, { at: [-24, -22, 19], twist: 165, spine: 2, head: 4, hyaw: -16, hL: FRAME, whR: [20, -4, 40], wfL: [-58, -36, 14], wfR: [-60, 0, 14] })],
    [38, W(HH_A, { at: [13, 27, 25], pitch: 67, head: -30, hyaw: 14, hL: WHIZ2, hR: BLOCK2 }), null],
    [41, null, W(HH_B, { at: [-23, -17, 18], twist: 166, spine: 0, head: 4, hyaw: -12, whL: [10, -50, 26], weL: [-0.2, -0.8, -0.2], whR: [22, -2, 44], wfL: [-60, -34, 14], wfR: [-62, 4, 14] })],
    [42, W(HH_A, { at: [13, 28, 25], pitch: 66, head: -28, hyaw: 18, hL: WHIZ2, hR: BLOCK2 }), null],
    // a last buck into A, weaker
    [46, null, W(HH_B, { at: [-22, -14, 26], twist: 165, spine: -14, head: -10, hyaw: -6, hL: PUSH, whR: [22, 0, 40], ...HEELS }), { ease: 'out' }],
    [47, W(HH_A, { at: [14, 30, 28], pitch: 62, head: -22, hyaw: 30, hL: WHIZ2, hR: BLOCK2 }), null],
    [50, null, W(HH_B, { at: [-22, -14, 19], twist: 167, spine: -4, head: 2, hyaw: -10, hL: PUSH, whR: [24, -2, 44], ...HEELS })],
    [51, W(HH_A, { at: [14, 30, 24], pitch: 66, head: -28, hyaw: 22, hL: WHIZ2, hR: BLOCK2 }), null],
    [53, null, W(HH_B, { at: [-22, -14, 19], twist: 165, spine: -4, head: 2, hyaw: -8, hL: PUSH, whR: [24, -2, 44], ...HEELS })],
    [55, W(HH_A, { at: [14, 30, 23], pitch: 66, head: -30, hyaw: 18, hL: WHIZ2, hR: BLOCK2 }), null],
    [57, null, W(HH_B, { at: [-22, -14, 18], twist: 165, spine: -4, head: 3, hyaw: -12, hL: PUSH, whR: [25, -3, 46], wfL: [-62, -32, 14], wfR: [-62, 7, 14] })],
    [58, null, W(HH_B, { at: [-22, -14, 18], twist: 166, spine: -3, head: 3, hyaw: -13, hL: PUSH, whR: [25, -3, 46], wfL: [-64, -33, 14], wfR: [-64, 8, 14] })],
    // the settle: flat on both shoulders, breathing
    [60, null, W(HH_B, { at: [-22, -14, 15], twist: 180, spine: -2, head: 4, hyaw: -16, hL: REST, whR: [26, -4, 48] }), { ease: 'in' }],
    [64, W(HH_A, { at: [14, 30, 24], pitch: 65, head: -30, hyaw: 20, hL: WHIZ2, hR: BLOCK2 }), null],
    [67, null, W(HH_B, { at: [-22, -14, 15], twist: 180, spine: 0, head: 6, hyaw: -18, hL: REST, whR: [26, -4, 49] })],
    [69, W(HH_A, { at: [14, 30, 25], pitch: 64, head: -30, hyaw: 20, hL: O('upperarm_r', [4, 8, -4.2]), hR: O('pelvis', [0, -14, 4.2]) }), null],
    [75, HH_A, HH_B, { ease: 'out' }],
  ],
  marks: [[2, 'Push', 'event'], [17, 'Bridge', 'event'], [22, 'Regrip', 'event'], [33, 'Shrimp', 'event'], [46, 'Buck', 'event'], [60, 'Settle', 'event']],
});
