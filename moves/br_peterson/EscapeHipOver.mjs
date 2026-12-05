// Escape from the hip over hold (right). A is on the back: B lies chest down across him from his right side with the
// whizzer over A's right arm and the hips low. A walks the feet in, pushes B's head away with the free hand, bridges and
// works the trapped elbow down to his ribs. Follow-through: the arm slides out of the whizzer, A turns away from B onto
// the left side and the stomach and pulls himself forward to hands and knees; B stays on top, swings his hips in
// behind and takes the waist (TOP, A underneath). Defense: B sprawls through the bridge, cranks the whizzer back in
// and settles chest on chest again; A's stalled bridge is ridden down flat (HIPOVER_HOLD, A held).
// Calmed 2026-12-03 (Success: one settle onto the base and the ride, no shuffle. Fail: no drop to the mat and second
// bridge, which bounced the hips: A holds the stalled bridge, it sinks, and he is ridden down once; his shoulders are flat
// from frame 55 (53 before), never for 1 s. The setup and the count stay; see CALM of tools/dsl.mjs).
import { move } from '../../tools/dsl.mjs';
import { W, O, A0, B0, BOT_A, RIDE_B, HIPOVER_HELD, HHELD_A, HHELD_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [HELD_A, HELD_B] = HIPOVER_HELD;
const WAIST2 = O('spine_01', [-8, 13, -9], { name: 'Right arm around the waist' }), ELBOW2 = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the elbow' });

// ---- setup: feet in, head pushed away, bridge, elbow to the ribs
export const A_FEET = W(HHELD_A, { at: [22, 14, 16], head: 14, legL: [[44, 36, 46], [58, 36, 14]], legR: [[44, -6, 46], [58, -6, 14]] });
export const B_SINK = W(HHELD_B, { at: [-14, -32, 26], pitch: 64, head: -20 });
export const A_BRIDGE = W(A_FEET, { at: [22, 14, 28], twist: 188, spine: -10, head: 0, whR: [-24, 4, 46] });
export const B_FLOAT = W(B_SINK, { at: [-14, -30, 29], pitch: 58, spine: 8, head: -16 });
// boundary: top of the bridge, the trapped elbow is down at the ribs, B's head is pushed up
export const A_TOP = W(A_BRIDGE, { at: [22, 14, 31], twist: 198, spine: -14, head: -6, whR: [-22, 6, 42] });
export const B_UP = W(B_FLOAT, { at: [-13, -30, 30], pitch: 58, spine: 4, head: -10, hyaw: 20 });

// ---- follow-through: arm out, turn to the stomach, crawl to the base
const A_FREE = W(A_TOP, { at: [17, 14, 24], twist: 236, spine: 0, head: 8, whR: [-26, 14, 26], whL: [-40, 34, 12], legL: [[40, 40, 30], [66, 34, 14]], legR: [[40, 8, 40], [60, -4, 14]] });
const B_LOSE = W(B_UP, { at: [-10, -30, 28], yaw: 100, pitch: 66, spine: 8, head: -20, hyaw: 0, whL: [-34, 0, 30], hR: O('pelvis', [-4, 4, 12], { name: 'Right hand on the hip' }) });
const A_SIDE = W(A_FREE, { at: [10, 12, 21], pitch: 80, twist: 272, spine: 8, head: 0, whR: [-36, 30, 10], whL: [-44, 30, 8], fpL: -40, fpR: -40, wfyL: 330, wfyR: 330, legL: [[36, 38, 9], [64, 26, 10]], legR: [[38, 26, 24], [64, 10, 16]] });
const B_HIPS = W(B_LOSE, { at: [-4, -30, 34], yaw: 116, pitch: 66, spine: 12, head: -24, whL: [-36, -16, 30], fpL: -60, fpR: -60, wfyL: 116, wfyR: 116, legL: [[-20, -60, 10], [-32, -94, 12]], legR: [[14, -62, 10], [22, -96, 12]] });
const A_PRONE = W(A_SIDE, { at: [0, 8, 18], pitch: 88, twist: 346, spine: -6, head: -22, whL: [-56, -16, 8], whR: [-56, 32, 8], fpL: -80, fpR: -80, wfyL: 180, wfyR: 180, legL: [[38, 0, 8], [72, -4, 13], 0.99], legR: [[38, 18, 8], [72, 22, 13], 0.99] });
const B_COVER = W(B_HIPS, { at: [4, -27, 42], yaw: 140, pitch: 68, spine: 18, head: -30, hR: O('spine_01', [-4, 6, 12], { name: 'Right hand on the back' }), whL: [-46, -24, 16],
  fpL: -10, wfyL: 170, legL: [[-22, -46, 38], [-10, -62, 14]], fpR: -75, wfyR: 130, legR: [[22, -34, 8], [46, -58, 11]] });
const A_KNEES = W(A_PRONE, { at: [-12, 4, 36], pitch: 86, twist: 0, spine: 0, head: -24, whL: [-72, -20, 8], whR: [-72, 26, 8], fpL: -75, fpR: -75, wfyL: 192, wfyR: 168, legL: [[-6, -22, 7], [28, -15, 11]], legR: [[-6, 30, 7], [28, 22, 11]] });
const B_SETTLE = W(B_COVER, { at: [6, -22, 48], yaw: 160, pitch: 64, spine: 20, head: -36, hR: WAIST2, hL: ELBOW2, fpL: 0, wfyL: 191, legL: [[-28, -34, 38], [-7, -49, 14]], fpR: -75, wfyR: 154, legR: [[22, -20, 8], [54, -30, 11]] });

// ---- defense: the whizzer is cranked back in and the bridge is ridden out
const B_CRANK = W(B_UP, { at: [-14, -31, 29], pitch: 60, spine: 8, head: -22, hyaw: 0 });
const A_STALL = W(A_TOP, { at: [22, 14, 22], twist: 184, spine: -2, head: 8, whR: [-25, 4, 48] });
const A_SINK = W(A_STALL, { at: [22, 14, 20], spine: 0, head: 10 });   // the stalled bridge sinks under B's weight
const B_HEAVY = W(HHELD_B, { at: [-14, -32, 26], pitch: 64, head: -26 });
const A_SPENT = W(HHELD_A, { at: [22, 14, 16], spine: 4, head: 14, legR: [[46, -8, 44], [66, -6, 20]] });

export default liftToes(move({
  id: 'EscapeHipOver', name: 'Escape from the hip over hold', side: 'R', from: 'HIPOVER_HOLD (A held)', to: 'TOP (A bottom)', failTo: 'HIPOVER_HOLD (A held)', actor: 'A',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  // A is the held wrestler on his back: criteria until he turns out of them (Success) or to the end (Fail); shoulders down measured
  calm: { keep: [44] },   // A's key on frame 44 stays: the stall sinks slowly, so the shoulders are flat only from frame 55 (53 before)
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 22.5]] }, F: { criteria: [[0, 62]] } },
  setup: [
    [0, HELD_A, HELD_B],
    [5, A_FEET, null, { ease: 'out' }],
    [7, null, B_SINK],
    [12, A_BRIDGE, null, { easeA: 'out' }],
    [14, null, B_FLOAT],
    [20, A_TOP, B_UP],
  ],
  success: [
    [24, A_FREE, null, { easeA: 'out' }],
    [25, null, B_LOSE],
    [28, A_SIDE, null],
    [30, null, B_HIPS],
    [33, A_PRONE, null],
    [36, null, B_COVER],
    [40, A_KNEES, null],
    [44, null, B_SETTLE],
    // one settle onto the base and the ride, then both hold
    [48, BOT_A, null, { ease: 'inout' }],
    [52, null, RIDE_B, { ease: 'inout' }],
    [64, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    [24, null, B_CRANK, { easeB: 'out' }],
    [25, A_STALL, null],
    // B sinks his weight through the stalled bridge and rides A down to the mat once
    [31, null, B_HEAVY],
    [44, A_SINK, null],
    [55, A_SPENT, null, { easeA: 'inout' }],
    [62, HELD_A, HELD_B, { ease: 'out' }],
  ],
  marks: { setup: [[12, 'Bridge', 'event']], success: [[24, 'Break'], [33, 'Escape'], [48, 'Base']], defense: [[24, 'Grip'], [31, 'Control'], [55, 'Mat']] },
}), { except: ['B.R'] });
