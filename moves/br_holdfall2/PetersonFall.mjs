// Peterson Fall (right), 2.6 s: the fall from the Peterson hold. B rips at the trapped wrist and throws a last bridge
// into A off the free foot; A, dragged and lifted, traps the wrist again and drops his weight back across the chest, and
// the arch collapses. Both shoulders are flat ('Fall') and stay flat for a second while A lifts the thigh and B's free
// hand and foot run out of answers ('Whistle'). A lets go of the wrist and the thigh ('Release') and sits up at B's
// shoulder; B lies flat, spent (PETERSON_FALL_END).
import { single } from '../../tools/dsl.mjs';
import { W, O, PH_A, PH_B, PETERSON_FALL_END } from './poses.mjs';

const [FE_A, FE_B] = PETERSON_FALL_END;
const PUSH = O('upperarm_l', [5, 7, -5], { name: 'Left hand pushing the shoulder' });
const REST = O('upperarm_l', [2, 4, -10], { name: 'Left hand on the shoulder' });
const SQUEEZE = O('hand_r', [0.3, 0.1, 3.3], { name: 'Right hand traps the wrist again' });
const LIFT = O('thigh_l', [-6, 9, 22], { name: 'Left arm lifts the thigh' });
const B_FR = [-12, -54, 14];                                                    // B's free foot dug in closer to the hips

export default single({
  id: 'PetersonFall', name: 'Peterson Fall', side: 'R', from: 'PETERSON_HOLD', to: 'PETERSON_FALL_END',
  // near-fall criteria from the start to the release; both shoulders held down from 'Fall' to the release ('Whistle' 1 s after 'Fall')
  count: { criteria: [[0, 48]], down: 'auto' },
  keys: [
    [0, PH_A, PH_B],
    // the wrist is ripped down off the waist and the free foot digs in
    [2, null, W(PH_B, { at: [-2, -14, 21], twist: 171, spine: -8, head: 2, hyaw: 10, hL: PUSH, whR: [-36, 48, 30], wfR: B_FR }), { ease: 'out' }],
    [3, W(PH_A, { at: [-40, 31, 23], pitch: -56, twist: 24, spine: 23, head: -16, hyaw: 6 }), null],
    // the last bridge into A; A goes up with it and traps the wrist again
    [6, null, W(PH_B, { at: [-3, -13, 30], twist: 164, spine: -20, head: -18, hyaw: 4, hL: PUSH, whR: [-35, 50, 28], wfR: B_FR, legL: [[9, 6, 58], [10, -24, 47]] }), { ease: 'out' }],
    [7, W(PH_A, { at: [-40, 30, 27], pitch: -48, twist: 30, spine: 24, head: -16, hyaw: 26 }), null],
    [9, W(PH_A, { at: [-40, 30, 26], pitch: -52, twist: 28, spine: 23, head: -18, hyaw: 24, hR: SQUEEZE }), null],
    [10, null, W(PH_B, { at: [-3, -13, 28], twist: 166, spine: -18, head: -16, hyaw: 6, hL: PUSH, whR: [-35, 46, 32], wfR: B_FR, legL: [[9, 6, 57], [10, -24, 46]] })],
    // A drops his weight back across the chest: the arch collapses
    [12, W(PH_A, { at: [-41, 31, 24], pitch: -62, twist: 26, spine: 21, head: -24, hyaw: 20, hR: SQUEEZE }), null, { ease: 'in' }],
    [13, null, W(PH_B, { at: [-2, -14, 22], twist: 167, spine: -8, head: -2, hyaw: 10, hL: PUSH, whR: [-36, 43, 37], wfR: B_FR, legL: [[9, 4, 55], [10, -27, 42]] }), { ease: 'in' }],
    [15, W(PH_A, { at: [-41, 31, 22], pitch: -68, twist: 24, spine: 19, head: -26, hyaw: 24, hR: SQUEEZE, hL: LIFT }),
         W(PH_B, { at: [-2, -15, 14], twist: 180, spine: -4, head: 2, hyaw: 14, hL: REST, wfR: B_FR, legL: [[9, 2, 52], [10, -30, 38]] }), { ease: 'in' }],
    // the count: B's hips and free foot work, the shoulders stay flat; A stays heavy and looks for the referee
    [21, null, W(PH_B, { at: [-2, -15, 16], twist: 179, spine: -7, head: 0, hyaw: 10, hL: REST, wfR: [-13, -58, 14], legL: [[9, 4, 54], [10, -28, 40]] })],
    [22, W(PH_A, { at: [-41, 31, 22], pitch: -69, twist: 24, spine: 19, head: -24, hyaw: 32, hR: SQUEEZE, hL: LIFT }), null],
    [28, null, W(PH_B, { at: [-2, -15, 14], twist: 181, spine: -3, head: 4, hyaw: 18, hL: REST, wfR: [-16, -64, 14], legL: [[9, 3, 53], [10, -29, 39]] })],
    [33, W(PH_A, { at: [-41, 31, 22], pitch: -68, twist: 25, spine: 19, head: -22, hyaw: 40, hR: SQUEEZE, hL: LIFT }), null],
    [37, null, W(PH_B, { at: [-2, -15, 14], twist: 180, spine: -2, head: 6, hyaw: 22, hL: REST, wfR: [-17, -66, 14], legL: [[9, 2, 52], [10, -30, 38]] })],
    // the call; then A lets go of the wrist and the thigh and sits up
    [45, W(PH_A, { at: [-41, 31, 22], pitch: -67, twist: 25, spine: 20, head: -20, hyaw: 44, hR: SQUEEZE, hL: LIFT }),
         W(PH_B, { at: [-2, -15, 14], twist: 180, spine: -2, head: 5, hyaw: 22, hL: REST, wfR: [-17, -68, 14], legL: [[9, 2, 52], [10, -30, 38]] })],
    [47, null, W(PH_B, { at: [-2, -15, 14], twist: 180, spine: -2, head: 5, hyaw: 22, whL: [10, 24, 30], weL: [0.6, -0.2, 0.5], wfR: [-17, -68, 14], legL: [[9, 2, 52], [10, -30, 38]] })],
    [48, W(PH_A, { at: [-41, 31, 23], pitch: -62, twist: 24, spine: 22, head: -18, hyaw: 30, whR: [-37, 47, 32], weR: [-0.2, 0.6, -0.6], whL: [0, -2, 40], weL: [0.6, -0.2, 0.5] }), null, { ease: 'out' }],
    [49, null, W(PH_B, { at: [-2, -15, 14], twist: 180, spine: -3, head: 4, hyaw: 22, whL: [30, 34, 18], weL: [0.6, -0.4, 0.2], whR: [-30, 56, 24], weR: [0, 1, 0.2],
         wfR: [-17, -68, 14], legL: [[14, -22, 44], [16, -50, 24]] }), { ease: 'out' }],
    [51, W(PH_A, { at: [-41, 31, 23], pitch: -54, twist: 24, spine: 23, head: -18, hyaw: 28, whR: [-44, 50, 28], weR: [-0.2, 0.6, -0.6], whL: [-14, 2, 32], weL: [0.6, -0.2, 0.5] }), null],
    [53, null, W(PH_B, { at: [-2, -15, 14], twist: 180, spine: -3, head: 4, hyaw: 22, whL: [44, 36, 12], weL: [0.6, -0.4, 0.2], whR: [-30, 64, 11], weR: [0, 1, 0.2],
         wfR: [-17, -68, 14], legL: [[16, -30, 41], [18, -56, 18]] })],
    [55, W(PH_A, { at: [-43, 32, 21], pitch: -30, twist: 18, spine: 26, head: -16, hyaw: 24, whR: [-54, 48, 30], weR: [-0.2, 0.6, -0.6], whL: [-34, 8, 30], weL: [0.3, -0.4, -0.7] }), null],
    [58, null, W(FE_B, { legL: [[16, -32, 40], [18, -58, 18]] })],
    [62, W(FE_A, { at: [-45, 33, 20], pitch: -6, spine: 26, head: -16, whL: [-56, 12, 40] }), null],
    [68, null, W(FE_B, { head: 2, hyaw: 20 })],
    [70, W(FE_A, { head: -12, hyaw: 22 }), null],
    [78, FE_A, FE_B, { ease: 'out' }],
  ],
  marks: [[2, 'Wrist', 'event'], [6, 'Bridge', 'event'], [15, 'Fall', 'event'], [45, 'Whistle', 'event'], [48, 'Release', 'event']],
});
