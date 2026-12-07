// "Winner Success": A has won. From CENTER the referee (not modelled; he stands beside the two at the centre, on A's
// left) takes A's left wrist and raises the arm. A stands tall and looks out to the crowd on the right; B stands with
// the hands on the hips and the head down. The arm comes down, they shake hands, and both turn away to the right:
// A toward the crowd with the head up, B the other way with the head down. Ends upright, walking off.
// Calmed 2026-12-03 (the raised arm and the look to the crowd are held instead of swaying, no head going up and down
// and side to side on B, no pumping of the handshake and no nod).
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
const RAISED = stand({ ...ca, at: [-45, 2], pitch: 0, spine: -1, head: -12, hyaw: -30, stw: -10, hL: [3, 30, 181], ...UP, hR: [8, -25, 94] });
const A = [
  [0, CENTER_A],
  [5, stand({ ...ca, at: [-45, 1], head: -4, hL: [10, 30, 100], eL: [-0.3, 1, -0.3] })],           // the wrist is taken
  [11, stand({ ...ca, at: [-45, 1.5], pitch: 1, head: -8, hyaw: -10, hL: [10, 35, 142], shL: 10, eL: [-0.2, 1, -0.4] })],
  // stands tall with the arm raised, looks out to the crowd
  [17, RAISED],
  [31, RAISED],
  // the arm is let go and comes down; turns back to B
  [37, stand({ ...ca, at: [-45, 1], pitch: 2, head: -6, hyaw: -4, hL: [10, 35, 148], shL: 12, eL: [-0.2, 1, -0.4] })],
  [43, stand({ ...ca, pitch: 5, spine: 6, stw: 6, head: -5, hL: [5, 26, 96], hR: [20, -18, 98], ...REACH_R })],
  [49, stand({ ...caIn, ...lean, head: -6, hR: GRIP })],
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
const DOWN = stand({ ...cb, at: [45, -1], pitch: 3, spine: 9, head: 20, ...hips() });
const B = [
  [0, CENTER_B],
  [7, DOWN],                                                                                   // hands to the hips, head drops
  [27, DOWN],
  [35, stand({ ...cb, pitch: 3, spine: 8, head: 10, ...hips() })],                             // looks up as A turns back
  [43, stand({ ...cb, pitch: 5, spine: 6, stw: 6, head: 0, hL: [3, 25, 91], hR: hw(cb, [16, 6, 98]), ...REACH_R })],
  [49, stand({ ...cbIn, ...lean, head: -2, hR: hw(cbIn, HB(104)) })],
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
