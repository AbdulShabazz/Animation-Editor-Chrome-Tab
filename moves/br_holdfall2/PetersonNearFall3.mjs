// Peterson Near Fall 3 Points (right): the second rung of the Peterson hold's near-fall ladder, 1.0 s from PETERSON_HOLD
// back to PETERSON_HOLD. It adds one second of criteria. B kicks the hooked leg long and turns away from A onto his
// left shoulder to pull the thigh out of the hook; A is pulled with the leg, then leans back heavier and hooks the thigh
// again higher up, folding B back onto both shoulders. The last 0.5 s ('Settle') B lies flat, breathing, his free hand
// still on A's shoulder, and A lifts the thigh back into the hold.
import { single } from '../../tools/dsl.mjs';
import { W, O, PH_A, PH_B } from './poses.mjs';

const PUSH = O('upperarm_l', [4, 8, -6], { name: 'Left hand pushing the shoulder' });
const REST = O('upperarm_l', [2, 5, -9], { name: 'Left hand on the shoulder' });
const HOOK2 = O('thigh_l', [-6, 9, 21], { name: 'Left arm hooks the thigh again' });
const TRAP2 = O('hand_r', [0.2, 0, 3.2], { name: 'Right hand traps the wrist at the waist' });

export default single({
  id: 'PetersonNearFall3', name: 'Peterson Near Fall 3 Points', side: 'R', from: 'PETERSON_HOLD', to: 'PETERSON_HOLD',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, PH_A, PH_B],
    // the kick: the hooked leg drives long, B turns away onto the left shoulder
    [2, null, W(PH_B, { at: [2, -18, 19], twist: 194, spine: 6, head: 8, hyaw: 14, hL: PUSH, legL: [[13, -14, 44], [16, -50, 28]], whR: [-33, 40, 34] }), { ease: 'out' }],
    [3, W(PH_A, { at: [-40, 30, 23], pitch: -57, twist: 28, head: -20, hyaw: 24 }), null],
    [5, null, W(PH_B, { at: [5, -21, 23], twist: 207, spine: 6, head: 2, hyaw: 0, hL: PUSH, legL: [[16, -26, 36], [20, -66, 18]], whR: [-29, 36, 31] })],
    [6, W(PH_A, { at: [-39, 28, 25], pitch: -48, twist: 36, spine: 26, head: -12, hyaw: 38 }), null],
    [8, null, W(PH_B, { at: [4, -20, 22], twist: 203, spine: 8, head: 4, hL: PUSH, legL: [[15, -20, 40], [18, -58, 24]], whR: [-31, 38, 32] })],
    // A hooks the thigh again, higher, and leans back heavier: B is folded back onto his shoulders
    [9, W(PH_A, { at: [-40, 30, 24], pitch: -54, twist: 30, spine: 22, head: -20, hyaw: 30, hL: HOOK2 }), null, { ease: 'out' }],
    [11, null, W(PH_B, { at: [0, -17, 19], twist: 188, spine: 6, head: 6, hyaw: 12, hL: PUSH, legL: [[10, 4, 52], [11, -28, 40]], whR: [-35, 42, 36] })],
    [12, W(PH_A, { at: [-41, 31, 23], pitch: -61, twist: 26, spine: 20, head: -24, hyaw: 28, hL: HOOK2 }), null],
    [13, null, W(PH_B, { at: [-1, -16, 19], twist: 190, spine: 6, head: 7, hyaw: 12, hL: PUSH, legL: [[10, 2, 51], [11, -30, 38]], whR: [-35, 42, 36] })],
    [14, W(PH_A, { at: [-41, 31, 22], pitch: -64, twist: 27, spine: 20, head: -22, hR: TRAP2, hL: HOOK2 }), null],
    // the settle: flat on both shoulders, breathing; A lifts the thigh back into the hold
    [15, null, W(PH_B, { at: [-2, -15, 15], twist: 180, spine: -3, head: 3, hyaw: 12, hL: REST, legL: [[9, -4, 48], [11, -34, 32]] }), { ease: 'in' }],
    [19, W(PH_A, { at: [-40, 30, 22], pitch: -63, twist: 28, spine: 21, head: -22, hyaw: 30, hR: TRAP2, hL: HOOK2 }), null],
    [22, null, W(PH_B, { at: [-2, -15, 15], twist: 180, spine: -1, head: 5, hyaw: 16, hL: REST, legL: [[9, -2, 49], [11, -33, 33]] })],
    [24, W(PH_A, { pitch: -61, head: -21, hR: TRAP2, hL: O('thigh_l', [-5, 10, 20.4]) }), null],
    [30, PH_A, PH_B, { ease: 'out' }],
  ],
  marks: [[2, 'Kick', 'event'], [5, 'Turn away', 'event'], [9, 'Regrip', 'event'], [15, 'Settle', 'event']],
});
