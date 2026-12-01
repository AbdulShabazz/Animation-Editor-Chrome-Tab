// Peterson Near Fall 2 Points (right): the first rung of the Peterson hold's near-fall ladder, 2.5 s. It starts where the
// Peterson roll (Peterson.mjs, success) leaves the pair (PETERSON_ENTRY: the hold with A's right hand and B's left hand
// where the roll's grips carried them) and ends on PETERSON_HOLD, where the next rungs, the fall and the escapes start.
// B fights the hold without leaving the near-fall criteria (one shoulder down and the other at 45 degrees or less, or up
// on the elbow): he rips the trapped wrist down and back off A's waist and A, dragged after it, has to trap it again;
// he posts the free elbow and comes up into A, who is lifted and then drives him back down; he digs the free foot in,
// bridges into A and kicks the hooked leg long, and A rides the bridge and hooks the thigh again higher; a last buck into
// A, weaker. The last 0.5 s ('Settle', frames 60 to 75) B lies flat on both shoulders, breathing, and A lifts the thigh
// back into the hold.
import { single } from '../../tools/dsl.mjs';
import { W, O, PH_A, PH_B, PETERSON_ENTRY } from './poses.mjs';

const [PE_A, PE_B] = PETERSON_ENTRY;
const PUSH = O('upperarm_l', [4, 7, -6], { name: 'Left hand pushing the shoulder' });
const REST = O('upperarm_l', [2, 5, -9], { name: 'Left hand on the shoulder' });
const TRAP2 = O('hand_r', [0.3, 0, 3.3], { name: 'Right hand traps the wrist again' });
const SQUEEZE = O('hand_r', [0.2, 0, 3.2], { name: 'Right hand squeezes the wrist to the waist' });
const HOOK2 = O('thigh_l', [-6, 9, 22], { name: 'Left arm hooks the thigh again' });
const B_FR = [-12, -54, 14];                                                    // B's free foot dug in closer to the hips
const POST = { whL: [32, 12, 12], weL: [0.5, -0.3, -0.8] };                     // B's free elbow posted on the mat

export default single({
  id: 'PetersonNearFall2', name: 'Peterson Near Fall 2 Points', side: 'R', from: 'PETERSON_HOLD (as the Peterson roll ends)', to: 'PETERSON_HOLD',
  window: { A: [0, 60], B: [0, 60] },
  count: { criteria: [[0, 75]], down: 'auto' },
  keys: [
    [0, PE_A, PE_B],
    // the wrist: B rips the trapped arm down and back off A's waist, turning in; A's hand is dragged with it
    [2, null, W(PE_B, { at: [-2, -15, 18], twist: 171, spine: 6, head: 10, hyaw: 10, whR: [-36, 48, 31] }), { ease: 'out' }],
    [3, W(PE_A, { at: [-40, 30, 23], pitch: -57, twist: 28, head: -18, hyaw: 16 }), null],
    [6, null, W(PE_B, { at: [-2, -15, 19], twist: 167, spine: 8, head: 12, hyaw: 6, whR: [-35, 53, 24] })],
    [7, W(PE_A, { at: [-40, 31, 23], pitch: -55, twist: 22, spine: 24, head: -14, hyaw: 2 }), null],
    // A traps it again and pulls it back up to his waist, sitting back
    [9, W(PE_A, { at: [-40, 30, 23], pitch: -58, twist: 27, spine: 22, head: -18, hyaw: 14, hR: TRAP2 }), null, { ease: 'out' }],
    [10, null, W(PE_B, { at: [-2, -15, 18], twist: 171, spine: 6, head: 10, hyaw: 10, whR: [-35, 47, 32] })],
    [12, W(PE_A, { at: [-41, 31, 22], pitch: -63, twist: 27, spine: 21, head: -22, hyaw: 26, hR: TRAP2 }), null],
    [13, null, W(PE_B, { at: [-2, -15, 18], twist: 173, spine: 6, head: 10, hyaw: 14, whR: [-36, 43, 37] })],
    // the elbow: the free hand goes to the mat, B props on the elbow and sits up into A, who is lifted and drives him down
    [15, null, W(PH_B, { at: [-2, -15, 18], twist: 173, spine: 8, head: 12, hyaw: 14, whL: [30, 20, 16], weL: [1, 0.2, -0.4] }), { ease: 'out' }],
    [18, null, W(PH_B, { at: [-1, -15, 18], pitch: 80, twist: 172, spine: 14, head: 14, hyaw: 10, ...POST })],
    [19, W(PH_A, { at: [-40, 30, 26], pitch: -50, twist: 31, spine: 23, head: -16, hyaw: 30, hR: TRAP2 }), null],
    [21, null, W(PH_B, { at: [-1, -15, 19], pitch: 78, twist: 170, spine: 16, head: 16, hyaw: 8, ...POST, whL: [32, 10, 12] })],
    [22, W(PH_A, { at: [-40, 30, 25], pitch: -54, twist: 29, spine: 22, head: -20, hyaw: 28, hR: TRAP2 }), null],
    [23, null, W(PH_B, { at: [-1, -15, 18], pitch: 81, twist: 171, spine: 13, head: 13, hyaw: 10, whL: [36, 18, 13], weL: [0.7, 0, -0.5] }), { ease: 'in' }],
    [24, W(PH_A, { at: [-40, 30, 23], pitch: -61, twist: 27, spine: 21, head: -22, hyaw: 28, hR: TRAP2 }), null, { ease: 'in' }],
    [25, null, W(PH_B, { at: [-2, -15, 17], pitch: 84, twist: 173, spine: 10, head: 10, hyaw: 12, whL: [40, 24, 14], weL: [0.7, 0, -0.5] })],
    [26, W(PH_A, { at: [-41, 31, 22], pitch: -65, twist: 25, spine: 20, head: -24, hyaw: 28, hR: TRAP2 }), null],
    [28, null, W(PH_B, { at: [-2, -15, 17], twist: 173, spine: 6, head: 8, hyaw: 14, hL: PUSH })],
    // the bridge and the kick: the free foot digs in, B bridges into A and drives the hooked leg long
    [31, null, W(PH_B, { at: [-2, -14, 21], twist: 172, spine: -4, head: 2, hyaw: 12, hL: PUSH, wfR: B_FR }), { ease: 'out' }],
    [32, W(PH_A, { at: [-41, 31, 23], pitch: -62, twist: 26, spine: 21, head: -22, hyaw: 24, hR: TRAP2 }), null],
    [34, null, W(PH_B, { at: [-3, -13, 29], twist: 168, spine: -18, head: -16, hyaw: 4, hL: PUSH, wfR: B_FR, legL: [[13, -16, 46], [17, -54, 32]] }), { ease: 'out' }],
    [35, W(PH_A, { at: [-40, 30, 27], pitch: -50, twist: 32, spine: 24, head: -16, hyaw: 32, hR: TRAP2 }), null],
    [38, null, W(PH_B, { at: [-2, -13, 27], twist: 170, spine: -14, head: -12, hyaw: 2, hL: PUSH, wfR: B_FR, legL: [[15, -24, 40], [20, -64, 22]] })],
    [39, W(PH_A, { at: [-40, 30, 25], pitch: -55, twist: 30, spine: 22, head: -20, hyaw: 30, hR: TRAP2, hL: HOOK2 }), null, { ease: 'out' }],
    [42, null, W(PH_B, { at: [-2, -14, 22], twist: 172, spine: -6, head: 0, hyaw: 10, hL: PUSH, wfR: B_FR, legL: [[10, 4, 54], [11, -28, 42]] })],
    [43, W(PH_A, { at: [-41, 31, 22], pitch: -64, twist: 26, spine: 20, head: -23, hyaw: 26, hR: TRAP2, hL: HOOK2 }), null],
    // a last buck into A, weaker
    [47, null, W(PH_B, { at: [-3, -14, 26], twist: 167, spine: -12, head: -8, hyaw: 8, hL: PUSH, wfR: B_FR, legL: [[9, 4, 56], [10, -26, 44]] }), { ease: 'out' }],
    [48, W(PH_A, { at: [-40, 30, 25], pitch: -56, twist: 29, spine: 22, head: -20, hyaw: 22, hR: TRAP2, hL: HOOK2 }), null],
    [51, null, W(PH_B, { at: [-2, -14, 21], twist: 171, spine: -6, head: 0, hyaw: 12, hL: PUSH, wfR: B_FR, legL: [[9, 2, 53], [11, -29, 40]] })],
    [52, W(PH_A, { at: [-41, 31, 22], pitch: -64, twist: 25, spine: 20, head: -24, hyaw: 28, hR: SQUEEZE, hL: HOOK2 }), null],
    [54, null, W(PH_B, { at: [-2, -14, 21], twist: 168, spine: -5, head: 2, hyaw: 10, hL: PUSH, wfR: B_FR, legL: [[9, 1, 52], [11, -30, 39]] })],
    [56, W(PH_A, { at: [-41, 31, 22], pitch: -66, twist: 25, spine: 20, head: -24, hyaw: 28, hR: SQUEEZE, hL: HOOK2 }), null],
    [58, null, W(PH_B, { at: [-2, -15, 19], twist: 167, spine: -3, head: 2, hyaw: 12, hL: PUSH, wfR: B_FR, legL: [[9, 0, 50], [11, -31, 37]] })],
    // the settle: flat on both shoulders, breathing; A lifts the thigh back into the hold
    [60, null, W(PH_B, { at: [-2, -15, 15], twist: 180, spine: -3, head: 3, hyaw: 14, hL: REST, legL: [[9, -4, 48], [11, -34, 32]] }), { ease: 'in' }],
    [64, W(PH_A, { at: [-41, 30, 22], pitch: -64, twist: 27, spine: 21, head: -22, hyaw: 30, hR: SQUEEZE, hL: HOOK2 }), null],
    [67, null, W(PH_B, { at: [-2, -15, 15], twist: 180, spine: -1, head: 5, hyaw: 16, hL: REST, legL: [[9, -2, 49], [11, -33, 33]] })],
    [69, W(PH_A, { pitch: -61, head: -21, hR: O('hand_r', [0.1, 0, 3.1]), hL: O('thigh_l', [-5, 10, 20.4]) }), null],
    [75, PH_A, PH_B, { ease: 'out' }],
  ],
  marks: [[2, 'Wrist', 'event'], [9, 'Regrip', 'event'], [18, 'Elbow', 'event'], [34, 'Bridge', 'event'], [38, 'Kick', 'event'], [47, 'Buck', 'event'], [60, 'Settle', 'event']],
});
