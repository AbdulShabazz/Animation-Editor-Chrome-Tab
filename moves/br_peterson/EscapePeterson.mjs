// Escape from the Peterson hold (right). A is on the back: B sits on A's right side and lies back across the chest with
// A's right wrist trapped at his waist and the left arm lifting inside A's left thigh. A plants the free foot, bridges
// and works the trapped wrist toward his ribs while he kicks the hooked leg long. Follow-through: the wrist comes out,
// A turns away from B onto the left side and the stomach, the leg slips out of the hook, and A pulls the knees under
// and builds the base; B has to turn over and follow, and covers with the arm around the waist (TOP, A underneath).
// Defense: B clamps the wrist back to the waist, sinks his weight through the bridge and lifts the thigh again; A is
// flattened, tries once more and is held (PETERSON_HOLD, A held).
// Calmed 2026-12-03 (Success: one settle onto the base and the ride, no shuffle; Fail: the extra settle key is gone. The
// setup, the exposure and the second bridge of the Fail stay: they set the count, see count; see CALM of tools/dsl.mjs).
import { move, rot180 } from '../../tools/dsl.mjs';
import { PETERSON_ENTRY } from '../br_holdfall2/poses.mjs';
import { W, O, onAt, bodyPt, A0, B0, BOT_A, RIDE_B, PETERSON_HELD, PHELD_A, PHELD_B } from './poses.mjs';

const [HELD_A, HELD_B] = PETERSON_HELD;
const WAIST2 = O('spine_01', [-8, 13, -9], { name: 'Right arm around the waist' }), ELBOW2 = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the elbow' });

// ---- setup: plant the foot, bridge, work the wrist
export const A_BRACE = W(PHELD_A, { at: [2, 15, 18], spine: 14, head: 20, wbR: [40, -52, 14], legR: [[20, 40, 46], [18, 54, 14]] });
export const B_SQUEEZE = W(PHELD_B, { at: [42, -30, 22], pitch: -63, spine: 20, head: -24 });
export const A_BRIDGE = W(A_BRACE, { at: [1, 14, 26], twist: 184, spine: -8, head: 4, whR: [31, -40, 38] });
export const B_RIDE1 = W(B_SQUEEZE, { at: [40, -29, 24], pitch: -56, spine: 24, head: -16 });
// boundary: the hips are at the top of the bridge, the wrist is turned against the thumb, the hooked leg is kicked long
export const A_PEEL = W(A_BRIDGE, { at: [0, 14, 27], twist: 188, spine: -12, head: -4, whR: [27, -38, 39], fpL: -40, legL: [[-12, 4, 52], [-18, 38, 44]] });
export const B_HANG = W(B_RIDE1, { at: [42, -30, 23], pitch: -58, twist: 30, spine: 22, head: -20 });

// ---- follow-through: wrist out, turn to the stomach, build the base
const A_FREE = W(A_PEEL, { at: [-2, 13, 23], yaw: 268, twist: 222, spine: 0, head: 10, whR: [18, -22, 16], wbR: [26, -38, 14], whL: [-22, -24, 10], legL: [[-22, 26, 30], [-24, 60, 22]], legR: [[14, 44, 40], [20, 62, 14]] });
const B_LOSE = W(B_HANG, { at: [42, -30, 26], yaw: 180, pitch: 46, twist: 234, spine: 20, head: -10, whR: [14, -50, 44], whL: [6, 0, 36] });
const A_SIDE = W(A_FREE, { at: [-6, 10, 21], yaw: 262, pitch: 80, twist: 274, spine: 10, head: 0, wbR: [-16, -44, 30], whR: [-36, -32, 8], whL: [-28, -52, 8], fpL: -40, fpR: -40, wfyL: 60, wfyR: 60, legL: [[-30, 28, 9], [-10, 56, 10]], legR: [[-22, 38, 24], [4, 60, 16]] });
const B_TURN = W(B_LOSE, { at: [29, -27, 32], yaw: 178, pitch: 62, twist: 292, spine: 16, head: -22, hR: O('spine_01', [4, 4, 14], { name: 'Right hand on the hip' }), whL: [-6, -34, 30],
  fpL: -50, fpR: -50, wfyL: 200, wfyR: 190, legL: [[52, -18, 10], [84, -8, 12]], legR: [[48, -42, 24], [80, -46, 13]] });
const A_PRONE = W(A_SIDE, { at: [-12, 6, 18], yaw: 235, pitch: 88, twist: 346, spine: -6, head: -22, whL: [-32, -58, 8], whR: [-66, -34, 8], fpL: -80, fpR: -80, wfyL: 235, wfyR: 235, legL: [[17, 33, 8], [38, 62, 13], 0.99], legR: [[3, 43, 8], [24, 72, 13], 0.99] });
const B_COVER = W(B_TURN, { at: [20, -24, 42], yaw: 174, pitch: 68, twist: 336, spine: 18, head: -30, hR: O('spine_01', [-4, 6, 12], { name: 'Right hand on the back' }), whL: [-36, -44, 12],
  fpL: -10, wfyL: 195, legL: [[-8, -46, 38], [16, -54, 14]], fpR: -75, wfyR: 160, legR: [[34, -18, 8], [68, -26, 11]] });
const A_KNEES = W(A_PRONE, { at: [-18, 3, 36], yaw: 204, pitch: 86, twist: 0, spine: 0, head: -24, whL: [-62, -46, 8], whR: [-80, -6, 8], fpL: -75, fpR: -75, wfyL: 215, wfyR: 190, legL: [[-6, -28, 7], [28, -18, 11]], legR: [[-14, 36, 7], [22, 34, 11]] });
const B_SETTLE = W(B_COVER, { at: [12, -22, 48], yaw: 170, pitch: 64, twist: 0, spine: 20, head: -36, hR: WAIST2, hL: ELBOW2, fpL: 0, wfyL: 191, legL: [[-26, -33, 38], [-5, -49, 14]], fpR: -75, wfyR: 154, legR: [[10, -15, 9], [45, -25, 11]] });

// ---- defense: the wrist is clamped again and the bridge is ridden out
const B_CLAMP = W(B_HANG, { at: [43, -31, 22], pitch: -63, twist: 26, spine: 18, head: -26 });
const A_STALL = W(A_PEEL, { at: [1, 14, 22], twist: 180, spine: 2, head: 10, whR: [34, -42, 37], fpL: -30, legL: [[-10, 2, 52], [-12, 34, 36]] });
const A_FLAT = W(PHELD_A, { at: [2, 15, 16], spine: 6, head: 14, wbR: [40, -52, 14], legR: [[18, 42, 44], [22, 62, 20]] });
const B_HEAVY = W(PHELD_B, { at: [41, -30, 22], pitch: -62, twist: 32, spine: 20, head: -22 });
const A_AGAIN = W(PHELD_A, { at: [4, 15, 27], wbR: [40, -52, 14], twist: 168, spine: -10, head: -4, legR: [[22, 40, 46], [30, 64, 26]] });
const B_RIDE2 = W(PHELD_B, { at: [42, -28, 25], pitch: -50, twist: 22, spine: 26, head: -12 });
const A_SPENT = W(PHELD_A, { at: [2, 15, 16], spine: 10, head: 16, wbR: [40, -52, 14], legR: [[16, 42, 44], [14, 62, 22]] });
const B_LIFT = W(PHELD_B, { at: [41, -31, 22], pitch: -62, twist: 30, spine: 20, head: -22 });

export default move({
  id: 'EscapePeterson', name: 'Escape from the Peterson hold', side: 'R', from: 'PETERSON_HOLD (A held)', to: 'TOP (A bottom)', failTo: 'PETERSON_HOLD (A held)', actor: 'A',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  // A is the held wrestler on his back: criteria until he turns out of them (Success) or to the end (Fail); shoulders down measured
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 24.5]] }, F: { criteria: [[0, 62]] } },
  setup: [
    [0, HELD_A, HELD_B],
    [5, A_BRACE, null, { ease: 'out' }],
    [7, null, B_SQUEEZE],
    [12, A_BRIDGE, null, { easeA: 'out' }],
    [14, null, B_RIDE1],
    [20, A_PEEL, B_HANG],
  ],
  success: [
    [24, A_FREE, null, { easeA: 'out' }],
    [25, null, B_LOSE],
    [28, A_SIDE, null],
    [30, null, B_TURN],
    [33, A_PRONE, null],
    [36, null, B_COVER],
    [40, A_KNEES, null],
    [44, null, B_SETTLE],
    // one settle onto the base and the ride, then both hold
    [48, BOT_A, null, { ease: 'inout' }],
    [52, null, RIDE_B, { ease: 'inout' }],
    [66, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    [24, null, B_CLAMP, { easeB: 'out' }],
    [25, A_STALL, null],
    [31, A_FLAT, B_HEAVY],
    [38, A_AGAIN, null, { easeA: 'out' }],
    [40, null, B_RIDE2],
    [47, A_SPENT, B_LIFT],
    // the hold as the first rung of its ladder takes it (PETERSON_ENTRY with the roles exchanged), the grips seated afresh
    // (G1, 2026-12-04: the Fail ended 5.6 cm from PetersonNearFall2 at the holder's trapping hand)
    [62, rot180(PETERSON_ENTRY[1]), rot180(PETERSON_ENTRY[0]), { ease: 'out', reseat: true }],
  ],
  marks: { setup: [[12, 'Bridge', 'event']], success: [[24, 'Break'], [33, 'Escape'], [48, 'Base']], defense: [[24, 'Grip'], [31, 'Mat'], [47, 'Control']] },
});
