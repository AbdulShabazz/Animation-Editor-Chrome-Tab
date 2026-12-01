// Hip Over Near Fall 3 Points (right): the second rung of the hip over hold's near-fall ladder, 1.0 s from HIPOVER_HOLD
// back to HIPOVER_HOLD. It adds one second of criteria. B gets both elbows under him, the whizzered one driving down
// against A's arm, and lifts his shoulders up under A's chest to sit into him; A is lifted, then cranks the whizzer and
// drives his chest back down, and the elbows slide out. The last 0.5 s ('Settle') B lies flat on both shoulders,
// breathing, and the pair is back on the hold.
import { single } from '../../tools/dsl.mjs';
import { W, O, HH_A, HH_B } from './poses.mjs';

const CRANK = O('upperarm_r', [5, 9, -3], { name: 'Left arm cranks the whizzer' });
const REST = O('head', [1, -9, 1], { name: 'Left hand on the head' });
const ELBOWS = { weL: [-0.2, -0.8, -0.4], weR: [-0.6, 0.4, -0.4] };

export default single({
  id: 'HipOverNearFall3', name: 'Hip Over Near Fall 3 Points', side: 'R', from: 'HIPOVER_HOLD', to: 'HIPOVER_HOLD',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, HH_A, HH_B],
    // both elbows under him, the whizzered one driving down
    [2, null, W(HH_B, { at: [-22, -14, 16], pitch: 84, twist: 176, spine: 6, head: 4, hyaw: -10, whL: [6, -46, 16], whR: [42, 14, 22], ...ELBOWS }), { ease: 'out' }],
    [3, W(HH_A, { at: [14, 30, 28], pitch: 61, head: -28, hyaw: 22 }), null],
    // up on the elbows, the shoulders lift under A's chest
    [5, null, W(HH_B, { at: [-22, -14, 17], pitch: 80, twist: 178, spine: 12, head: 4, hyaw: -4, whL: [4, -46, 15], whR: [42, 14, 22], ...ELBOWS })],
    [6, W(HH_A, { at: [14, 30, 29], pitch: 59, head: -26, hyaw: 26 }), null],
    [8, null, W(HH_B, { at: [-22, -14, 17], pitch: 79, twist: 176, spine: 13, head: 6, hyaw: 0, whL: [4, -47, 15], whR: [42, 14, 22], ...ELBOWS })],
    // A cranks the whizzer and drives the chest back down; the elbows slide out
    [9, W(HH_A, { at: [14, 30, 29], pitch: 61, head: -30, hyaw: 18, hL: CRANK }), null, { ease: 'in' }],
    [11, null, W(HH_B, { at: [-22, -14, 16], pitch: 83, twist: 174, spine: 8, head: 4, hyaw: -8, whL: [10, -52, 15], whR: [44, 16, 22], ...ELBOWS })],
    [12, W(HH_A, { at: [14, 30, 25], pitch: 65, head: -31, hyaw: 16, hL: CRANK }), null],
    [13, null, W(HH_B, { at: [-22, -14, 16], pitch: 85, twist: 172, spine: 4, head: 4, hyaw: -12, whL: [14, -54, 16], whR: [36, 6, 34], ...ELBOWS })],
    [14, W(HH_A, { at: [14, 30, 24], pitch: 67, head: -31, hyaw: 16, hL: CRANK }), null],
    // the settle: flat on both shoulders, breathing
    [15, null, W(HH_B, { at: [-22, -14, 15], twist: 180, spine: -2, head: 4, hyaw: -16, hL: REST, whR: [26, -4, 48] }), { ease: 'in' }],
    [18, W(HH_A, { at: [14, 30, 24], pitch: 65, head: -30, hyaw: 20, hL: O('upperarm_r', [4.5, 8.5, -3.5], { name: 'Left arm whizzers the right arm' }) }), null],
    [21, null, W(HH_B, { at: [-22, -14, 15], twist: 180, spine: 0, head: 6, hyaw: -18, hL: REST, whR: [26, -4, 49] })],
    [24, W(HH_A, { at: [14, 30, 25], pitch: 64, head: -30, hyaw: 20, hL: O('upperarm_r', [4, 8, -4.2]), hR: O('pelvis', [0, -14, 4.2]) }), null],
    [30, HH_A, HH_B, { ease: 'out' }],
  ],
  marks: [[2, 'Elbows', 'event'], [5, 'Sit up', 'event'], [9, 'Crank', 'event'], [15, 'Settle', 'event']],
});
