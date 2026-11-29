// "To_The_Starting_Line_Done": the match is over. From STAND_OUT both wrestlers walk to the centre, stop upright
// facing each other 90 cm apart and shake hands. A walks three long steps, arrives first and holds the hand out;
// B takes four shorter steps and takes the hand. Ends on CENTER (both upright at the centre, hands released).
import { single, O } from '../../tools/dsl.mjs';
import { stand, walk, pair } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { outA, outB, ctrA, ctrB, CENTER_A, CENTER_B, hw, REACH_R } from './_b.mjs';

// B's wrist in the handshake (pair space); A's hand holds it: wrist 16 cm nearer to A, palms together
const HB = z => [8, 2, z];
const GRIP = O('hand_r', [-16, -4, 0], { name: 'Handshake' });
const ca = ctrA(), cb = ctrB(), caIn = { ...ca, at: [-44, 0] }, cbIn = { ...cb, at: [44, 0] };
const lean = { pitch: 8, spine: 8, stw: 12, head: -6, ...REACH_R };

// ---------------------------------------------------------------- A
const a = { ...outA(), f: 5 };
const A = [
  [0, STAND_OUT_A],
  [5, stand({ ...a, at: [-127, -2], head: -6 })],                                              // weight onto the right foot
  ...walk(a, [
    { foot: 'L', to: [-87, 11], n: 13, heel: 14 },
    { foot: 'R', to: [-45, -11], footYaw: -8, n: 13, heel: 14, pose: { head: -6 } },
    // closes the feet and already brings the hand up
    { foot: 'L', to: [-45, 11], footYaw: 8, n: 12, at: [-45, 0], midPose: { hR: [12, -23, 95], ...REACH_R },
      pose: { pitch: 5, spine: 6, head: -6, hL: [2, 25, 91], hR: [26, -15, 100], ...REACH_R } },
  ]),                                                                                           // a.f = 43
  [50, stand({ ...ca, pitch: 7, spine: 7, stw: 10, head: -6, hR: hw(ca, [-11, -3, 104]), ...REACH_R })],   // hand held out
  [58, stand({ ...caIn, ...lean, hR: GRIP })],
  [64, stand({ ...caIn, ...lean, head: -1, hR: GRIP })],                                       // nods
  [70, stand({ ...caIn, ...lean, pitch: 7, hR: GRIP })],
  [75, stand({ ...ca, pitch: 5, spine: 5, stw: 5, head: -5, hR: [22, -19, 99], ...REACH_R })],
  [82, stand({ ...ca, at: [-45, 0.5], head: -5, hR: [6, -25, 92] })],
  [88, CENTER_A],
];

// ---------------------------------------------------------------- B
const b = { ...outB(), f: 8 };
const B = [
  [0, STAND_OUT_B],
  [8, stand({ ...b, at: [127, -2], head: -2 })],                                               // weight onto the left foot
  ...walk(b, [
    { foot: 'R', to: [96, 11], n: 12, heel: 14 },
    { foot: 'L', to: [66, -11], n: 12, heel: 14 },
    { foot: 'R', to: [45, 11], footYaw: 172, n: 12, heel: 10, pose: { head: -6 } },
    { foot: 'L', to: [45, -11], footYaw: 188, n: 10, at: [45, 0], midPose: { hR: [14, -22, 96], ...REACH_R },
      pose: { pitch: 6, spine: 6, stw: 8, head: -6, hL: [2, 25, 91], hR: hw(cb, [15, 4, 101]), ...REACH_R } },
  ]),                                                                                           // b.f = 54
  [58, stand({ ...cbIn, ...lean, hR: hw(cbIn, HB(104)) })],                                    // takes the hand
  [61, stand({ ...cbIn, ...lean, hR: hw(cbIn, HB(98.5)) })],
  [64, stand({ ...cbIn, ...lean, head: -2, hR: hw(cbIn, HB(107)) })],
  [67, stand({ ...cbIn, ...lean, hR: hw(cbIn, HB(99.5)) })],
  [70, stand({ ...cbIn, ...lean, hR: hw(cbIn, HB(103.5)) })],
  [76, stand({ ...cb, pitch: 5, spine: 5, stw: 5, head: -5, hR: [22, -19, 99], ...REACH_R })],
  [84, stand({ ...cb, at: [45, -0.5], head: -5, hR: [5, -25, 92] })],
  [88, CENTER_B],
];

export default single({
  id: 'ToTheStartingLineDone', name: 'To the starting line, match done: handshake', from: 'STAND_OUT', to: 'CENTER',
  keys: pair(A, B),
  marks: [[5, 'Walk in', 'event'], [43, 'At the centre', 'event'], [58, 'Handshake', 'event'], [72, 'Release', 'event']],
});
