// "Winner Fail": A has lost. From CENTER the referee (not modelled; he stands beside the two, on B's right) raises B's
// right arm. A puts the hands on the hips and lets the head drop. B brings the arm down and comes to A with the hand;
// A gives a short handshake without really looking up, lets go first, turns away to the left (his back to the crowd)
// and walks off with the head down and a hand on the back of the head. B turns to the crowd. Ends upright, walking off.
// Calmed 2026-12-03 (no look up at the roof and no head shake, no glance up in the handshake and no pumping, the raised
// arm is held instead of swaying, no look after A).
import { single, O } from '../../tools/dsl.mjs';
import { stand, walk, pair } from '../starts/poses.mjs';
import { ctrA, ctrB, CENTER_A, CENTER_B, hw, hips, hipL, REACH_R } from './_b.mjs';

const HA = z => [-16, -4, z];                                 // A's wrist in the handshake (pair space): he hardly reaches
const GRIP = O('hand_r', [16, 4, 0], { name: 'Handshake' });  // B takes A's hand
const ca = ctrA(), cb = ctrB(), cbIn = { ...cb, at: [41, 0] };
const UP = { shR: 30, eR: [0.2, -1, 0] };                      // B's raised right arm
const NECK = { hR: [-6, -11, 150], eR: [0.7, -0.7, -0.1] };      // right hand on the back of the head

// ---------------------------------------------------------------- A (loser)
const a = { ...ca, f: 58 };
const DOWN = stand({ ...ca, at: [-45, -1.5], h: 89.5, pitch: 5, spine: 12, head: 26, ...hips(89.5) });
const A = [
  [0, CENTER_A],
  [12, DOWN, 'inout'],                                                                          // hands to the hips, head drops
  [37, DOWN],
  // B comes with the hand: the right hand leaves the hip, the head hardly lifts
  [41, stand({ ...ca, pitch: 5, spine: 9, head: 14, ...hipL(), hR: [16, -20, 101], ...REACH_R })],
  [45, stand({ ...ca, pitch: 5, spine: 8, stw: 8, head: 10, ...hipL(), hR: hw(ca, HA(103)), ...REACH_R })],
  [54, stand({ ...ca, pitch: 5, spine: 8, stw: 7, head: 10, ...hipL(), hR: hw(ca, HA(102)), ...REACH_R })],
  [58, stand({ ...ca, pitch: 4, spine: 9, stw: 2, head: 16, hL: [2, 24, 94], hR: [8, -24, 94] })],          // lets go first
  // turns away to the left and walks off
  ...walk(a, [
    { foot: 'L', to: [-58, 21], footYaw: 112, yaw: 60, n: 11, lift: 6, pose: { head: 22, spine: 10 } },
    { foot: 'R', to: [-59, 55], footYaw: 110, yaw: 120, via: [-46, 22], n: 11, heel: 12, midPose: { head: 24, spine: 10, hR: [16, -19, 124], eR: [0.2, -0.8, -0.6] },
      pose: { head: 26, spine: 11, ...NECK } },
    { foot: 'L', to: [-93, 71], footYaw: 140, yaw: 130, n: 10, heel: 12, midPose: { head: 27, spine: 11, ...NECK }, pose: { head: 28, spine: 12, ...NECK } },
  ]),                                                                                           // a.f = 90
];

// ---------------------------------------------------------------- B (winner)
const b = { ...cb, f: 64 };
const RAISED = stand({ ...cb, at: [45, 2], pitch: 0, spine: -1, head: -12, hyaw: 28, stw: 10, hR: [3, -30, 181], ...UP });
const B = [
  [0, CENTER_B],
  [4, stand({ ...cb, at: [45, 1], head: -4, hR: [10, -30, 100], eR: [-0.3, -1, -0.3] })],          // the wrist is taken
  [9, stand({ ...cb, at: [45, 1.5], pitch: 1, head: -8, hyaw: 10, hR: [10, -35, 142], shR: 10, eR: [-0.2, -1, -0.4] })],
  [14, RAISED],
  [28, RAISED],
  [34, stand({ ...cb, at: [45, 1], pitch: 2, head: -6, hyaw: 0, hR: [10, -35, 146], shR: 12, eR: [-0.2, -1, -0.4] })],
  // comes to A with the hand
  [40, stand({ ...cb, at: [43, 0], pitch: 7, spine: 7, stw: 8, head: -2, hR: hw({ ...cb, at: [43, 0] }, [14, 5, 102]), ...REACH_R })],
  [45, stand({ ...cbIn, pitch: 12, spine: 8, stw: 12, head: 0, hR: GRIP, ...REACH_R })],
  [55, stand({ ...cbIn, pitch: 11, spine: 8, stw: 11, head: 0, hR: GRIP, ...REACH_R })],
  [59, stand({ ...cb, at: [43, 0], pitch: 6, spine: 6, stw: 4, head: -2, hR: [18, -20, 98], ...REACH_R })],
  // turns to the crowd
  ...walk(b, [
    { foot: 'L', to: [58, -21], footYaw: 248, yaw: 240, n: 13, lift: 6, pose: { head: -8 } },
    { foot: 'R', to: [59, -55], footYaw: 250, yaw: 300, via: [46, -22], n: 13, heel: 12, pose: { head: -10 } },
  ]),                                                                                           // b.f = 90
];

export default single({
  id: 'WinnerFail', name: 'Winner: A has lost', from: 'CENTER', to: 'upright, turned away',
  keys: pair(A, B),
  marks: [[12, 'Head down', 'event'], [14, 'Hand raised', 'event'], [45, 'Handshake', 'event'], [58, 'Turn away', 'event']],
});
