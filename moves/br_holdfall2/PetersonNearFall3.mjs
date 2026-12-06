// Peterson Near Fall 3 Points (right): the second rung of the Peterson hold's near-fall ladder, 1.0 s from PETERSON_HOLD
// back to PETERSON_HOLD. It adds one second of criteria. B digs the free foot in and bridges, short, kicking the hooked leg
// long and turning away from A onto his left shoulder to pull the thigh out of the hook; A is pulled with the leg and
// lifted, then leans back heavier and hooks the thigh again higher up, folding B back onto both shoulders. The last 0.5 s
// ('Settle') B lies flat, his free hand still on A's shoulder, and A lifts the thigh back into the hold.
// The bridge (Mr Shabazz, 2026-12-05: "Give them a short bridge, so that the bottom wrestler can escape or the top wrestler
// can continue with, once the position is established"): up from frame 2, at its top on frame 6 ('Bridge'), down by frame 11, inside
// the windows (0 to 15). It is the drive of the kick and the turn away, so the rung still shows one effort.
// Calmed 2026-12-03 (the wobbles at the top of the kick and on the way back, the re-grip of the wrist that never moved,
// B's breathing key and A's extra settle key are taken out).
import { single } from '../../tools/dsl.mjs';
import { W, O, PH_A, PH_B } from './poses.mjs';

const PUSH = O('upperarm_l', [4, 8, -6], { name: 'Left hand pushing the shoulder' });
const REST = O('upperarm_l', [2, 5, -9], { name: 'Left hand on the shoulder' });
const HOOK2 = O('thigh_l', [-6, 9, 21], { name: 'Left arm hooks the thigh again' });
const B_FR = [-12, -54, 14];                                                    // B's free foot dug in closer to the hips (as Peterson Near Fall 4 Points)

export default single({
  id: 'PetersonNearFall3', name: 'Peterson Near Fall 3 Points', side: 'R', from: 'PETERSON_HOLD', to: 'PETERSON_HOLD',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys: [
    [0, PH_A, PH_B],
    // the free foot digs in, the hooked leg starts to drive long and B starts to turn away
    [2, null, W(PH_B, { at: [0, -16, 20], twist: 188, spine: 0, head: 4, hyaw: 14, hL: PUSH, wfR: B_FR, legL: [[11, -8, 48], [13, -40, 34]], whR: [-34, 41, 34] }), { ease: 'out' }],
    [3, W(PH_A, { at: [-40, 30, 23], pitch: -57, twist: 28, head: -20, hyaw: 24 }), null],
    // the bridge: up on the free foot and the left shoulder, turned away, the hooked leg kicked long; A is pulled and lifted with it
    [6, W(PH_A, { at: [-39, 28, 27], pitch: -48, twist: 36, spine: 26, head: -12, hyaw: 38 }), W(PH_B, { at: [4, -20, 29], twist: 203, spine: -14, head: -10, hyaw: 2, hL: PUSH, wfR: B_FR, legL: [[16, -26, 40], [20, -66, 22]], whR: [-30, 37, 34] }), { easeB: 'out' }],
    // A hooks the thigh again, higher, and leans back heavier: the arch gives out and B is folded back onto his shoulders
    [9, W(PH_A, { at: [-40, 30, 24], pitch: -54, twist: 30, spine: 22, head: -20, hyaw: 30, hL: HOOK2 }), null, { ease: 'out' }],
    [11, null, W(PH_B, { at: [0, -17, 19], twist: 188, spine: 4, head: 6, hyaw: 12, hL: PUSH, wfR: B_FR, legL: [[10, 4, 52], [11, -28, 40]], whR: [-35, 42, 36] }), { ease: 'in' }],
    [12, W(PH_A, { at: [-41, 31, 23], pitch: -61, twist: 26, spine: 20, head: -24, hyaw: 28, hL: HOOK2 }), null],
    // the settle: flat on both shoulders; A lifts the thigh back into the hold, then both hold
    [15, null, W(PH_B, { at: [-2, -15, 15], twist: 180, spine: -3, head: 3, hyaw: 12, hL: REST, legL: [[9, -4, 48], [11, -34, 32]] }), { ease: 'in' }],
    [24, W(PH_A, { pitch: -61, head: -21, hL: O('thigh_l', [-5, 10, 20.4]) }), null],
    [30, PH_A, PH_B, { ease: 'out' }],
  ],
  calm: { keep: [2, 6, 11] },   // the beats of the bridge (B 2, 6, 11; A is lifted with it on 6)
  marks: [[2, 'Kick', 'event'], [5, 'Turn away', 'event'], [6, 'Bridge', 'event'], [9, 'Regrip', 'event'], [15, 'Settle', 'event']],
});
