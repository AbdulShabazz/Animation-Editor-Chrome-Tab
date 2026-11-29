// "Winner Success": A has won. From CENTER the referee (not modelled; he stands beside the two at the centre, on A's
// left) takes A's left wrist and raises the arm. A stands tall and looks out to the crowd on the right; B stands with
// the hands on the hips and the head down. The arm comes down, they shake hands, and both turn away to the right:
// A toward the crowd with the head up, B the other way with the head down. Ends upright, walking off.
import { single, O } from '../../tools/dsl.mjs';
import { stand, walk, pair } from '../starts/poses.mjs';
import { ctrA, ctrB, CENTER_A, CENTER_B, hw, hips, REACH_R } from './_b.mjs';

const HB = z => [8, 2, z];                                    // B's wrist in the handshake (pair space)
const GRIP = O('hand_r', [-16, -4, 0], { name: 'Handshake' });
const ca = ctrA(), cb = ctrB(), caIn = { ...ca, at: [-44, 0] }, cbIn = { ...cb, at: [44, 0] };
const lean = { pitch: 8, spine: 8, stw: 12, ...REACH_R };
const UP = { shL: 30, eL: [0.2, 1, 0] };                       // the raised left arm

// ---------------------------------------------------------------- A (winner)
const a = { ...ca, f: 66 };
const A = [
  [0, CENTER_A],
  [5, stand({ ...ca, at: [-45, 1], head: -4, hyaw: 8, hL: [10, 30, 100], eL: [-0.3, 1, -0.3] })],           // the wrist is taken
  [11, stand({ ...ca, at: [-45, 1.5], pitch: 1, head: -8, hL: [10, 35, 142], shL: 10, eL: [-0.2, 1, -0.4] })],
  [17, stand({ ...ca, at: [-45, 2], pitch: 0, spine: 0, head: -12, hyaw: -18, stw: -6, hL: [3, 30, 181], ...UP, hR: [6, -25, 92] })],
  // stands tall, looks out to the crowd
  [24, stand({ ...ca, at: [-45, 2], pitch: 0, spine: -2, head: -14, hyaw: -38, stw: -14, hL: [2, 30, 182], ...UP, shL: 32, hR: [10, -24, 96] })],
  [31, stand({ ...ca, at: [-45, 1.5], pitch: 0, spine: 0, head: -12, hyaw: -22, stw: -8, hL: [3, 31, 180], ...UP, shL: 28 })],
  // the arm is let go and comes down; turns back to B
  [37, stand({ ...ca, at: [-45, 1], pitch: 2, head: -6, hyaw: -4, hL: [10, 35, 148], shL: 12, eL: [-0.2, 1, -0.4] })],
  [43, stand({ ...ca, pitch: 5, spine: 6, stw: 6, head: -5, hL: [5, 26, 96], hR: [20, -18, 98], ...REACH_R })],
  [49, stand({ ...caIn, ...lean, head: -6, hR: GRIP })],
  [55, stand({ ...caIn, ...lean, head: -1, hR: GRIP })],
  [61, stand({ ...caIn, ...lean, pitch: 7, head: -5, hR: GRIP })],
  [66, stand({ ...ca, pitch: 4, spine: 4, stw: 4, head: -6, hR: [20, -20, 98], ...REACH_R })],
  // turns away to the right, toward the crowd
  ...walk(a, [
    { foot: 'R', to: [-58, -21], footYaw: -112, yaw: -60, n: 12, lift: 6, pose: { head: -8, hyaw: -10 } },
    { foot: 'L', to: [-59, -55], footYaw: -110, yaw: -120, via: [-46, -22], n: 12, heel: 12, pose: { head: -8 } },
  ]),                                                                                           // a.f = 90
];

// ---------------------------------------------------------------- B (loser)
const b = { ...cb, f: 68 };
const B = [
  [0, CENTER_B],
  [7, stand({ ...cb, at: [45, -1.5], pitch: 3, spine: 9, head: 18, ...hips() })],              // hands to the hips, head drops
  [16, stand({ ...cb, at: [45.5, 1], h: 89.5, pitch: 3, spine: 10, head: 26, hyaw: 6, ...hips(89.5) })],
  [26, stand({ ...cb, at: [45, 1.5], pitch: 2, spine: 8, head: 22, hyaw: -8, ...hips() })],
  [35, stand({ ...cb, pitch: 3, spine: 8, head: 10, ...hips() })],                             // looks up as A turns back
  [43, stand({ ...cb, pitch: 5, spine: 6, stw: 6, head: 0, hL: [3, 25, 91], hR: hw(cb, [16, 6, 98]), ...REACH_R })],
  [49, stand({ ...cbIn, ...lean, head: -2, hR: hw(cbIn, HB(104)) })],
  [52, stand({ ...cbIn, ...lean, head: -2, hR: hw(cbIn, HB(99)) })],
  [55, stand({ ...cbIn, ...lean, head: 0, hR: hw(cbIn, HB(106)) })],
  [58, stand({ ...cbIn, ...lean, head: -2, hR: hw(cbIn, HB(100)) })],
  [61, stand({ ...cbIn, ...lean, head: -2, hR: hw(cbIn, HB(103)) })],
  [68, stand({ ...cb, pitch: 4, spine: 6, head: 8, hR: [16, -22, 96], ...REACH_R })],
  // turns away to the right (his back to the crowd), head down
  ...walk(b, [
    { foot: 'R', to: [58, 21], footYaw: 68, yaw: 120, n: 11, lift: 6, pose: { head: 16, spine: 8 } },
    { foot: 'L', to: [59, 55], footYaw: 70, yaw: 60, via: [46, 22], n: 11, heel: 10, pose: { head: 20, spine: 9 } },
  ]),                                                                                           // b.f = 90
];

export default single({
  id: 'WinnerSuccess', name: 'Winner: A has won', from: 'CENTER', to: 'upright, turned away',
  keys: pair(A, B),
  marks: [[5, 'Wrist taken', 'event'], [17, 'Hand raised', 'event'], [49, 'Handshake', 'event'], [66, 'Turn away', 'event']],
});
