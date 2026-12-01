// Peterson Near Fall 4 Points (right): the third rung of the Peterson hold's near-fall ladder, 1.0 s from PETERSON_HOLD
// back to PETERSON_HOLD. It adds one second of criteria. Tiring, B tries the other way: he digs the free foot in and
// bridges up into A, turning in toward him with the hand on his shoulder, to lift him off the chest; A rides up with the
// bridge, then drops his weight back across the chest and squeezes the wrist, and the arch gives out. The last 0.5 s
// ('Settle') B lies flat on both shoulders, spent, and A lifts the thigh back into the hold.
import { single } from '../../tools/dsl.mjs';
import { W, O, PH_A, PH_B } from './poses.mjs';

const PUSH = O('upperarm_l', [5, 7, -5], { name: 'Left hand pushing the shoulder' });
const REST = O('upperarm_l', [2, 4, -10], { name: 'Left hand on the shoulder' });
const SQUEEZE = O('hand_r', [0.4, 0.2, 2.8], { name: 'Right hand squeezes the wrist to the waist' });
const B_FR = [-12, -54, 14];                                                    // B's free foot dug in closer to the hips

export default single({
  id: 'PetersonNearFall4', name: 'Peterson Near Fall 4 Points', side: 'R', from: 'PETERSON_HOLD', to: 'PETERSON_HOLD',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, PH_A, PH_B],
    // the free foot digs in and the hips come up, the hand pushes on A's shoulder
    [2, null, W(PH_B, { at: [-2, -14, 21], twist: 174, spine: -6, head: 0, hyaw: 14, hL: PUSH, wfR: B_FR, legL: [[9, 0, 52], [11, -30, 38]] }), { ease: 'out' }],
    [3, W(PH_A, { at: [-40, 30, 23], pitch: -58, twist: 28, spine: 22, head: -20, hyaw: 24 }), null],
    // the bridge into A: up on the head and the foot, turned in
    [5, null, W(PH_B, { at: [-4, -13, 29], twist: 166, spine: -16, head: -14, hyaw: 6, hL: PUSH, wfR: B_FR, legL: [[8, 6, 58], [10, -24, 46]] }), { ease: 'out' }],
    [6, W(PH_A, { at: [-40, 30, 27], pitch: -48, twist: 32, spine: 24, head: -16, hyaw: 30 }), null],
    [8, null, W(PH_B, { at: [-4, -13, 30], twist: 164, spine: -18, head: -18, hyaw: 2, hL: PUSH, wfR: B_FR, legL: [[8, 6, 59], [10, -24, 47]] })],
    // A drops his weight back across the chest and squeezes the wrist; the arch gives out
    [9, W(PH_A, { at: [-41, 31, 24], pitch: -58, twist: 26, spine: 20, head: -24, hyaw: 22, hR: SQUEEZE }), null, { ease: 'in' }],
    [11, null, W(PH_B, { at: [-3, -14, 25], twist: 166, spine: -12, head: -10, hyaw: 8, hL: PUSH, wfR: B_FR, legL: [[9, 4, 56], [10, -26, 44]] }), { ease: 'in' }],
    [12, W(PH_A, { at: [-41, 31, 22], pitch: -64, twist: 25, spine: 20, head: -24, hyaw: 26, hR: SQUEEZE }), null],
    [13, null, W(PH_B, { at: [-2, -14, 21], twist: 167, spine: -7, head: -2, hyaw: 12, hL: PUSH, wfR: B_FR, legL: [[9, 1, 52], [11, -30, 39]] }), { ease: 'in' }],
    // the settle: flat on both shoulders, spent; A lifts the thigh back into the hold
    [15, null, W(PH_B, { at: [-2, -15, 15], twist: 180, spine: -4, head: 2, hyaw: 18, hL: REST, legL: [[9, -4, 48], [11, -34, 32]] }), { ease: 'in' }],
    [18, W(PH_A, { at: [-41, 30, 22], pitch: -64, twist: 27, spine: 21, head: -22, hyaw: 30, hR: SQUEEZE }), null],
    [21, null, W(PH_B, { at: [-2, -15, 15], twist: 180, spine: -2, head: 4, hyaw: 20, hL: REST, legL: [[9, -2, 49], [11, -33, 33]] })],
    [24, W(PH_A, { pitch: -61, head: -21, hR: O('hand_r', [0.1, 0, 3.1]), hL: O('thigh_l', [-5, 10, 20.4]) }), null],
    [30, PH_A, PH_B, { ease: 'out' }],
  ],
  marks: [[2, 'Heels', 'event'], [5, 'Bridge', 'event'], [11, 'Flattened', 'event'], [15, 'Settle', 'event']],
});
