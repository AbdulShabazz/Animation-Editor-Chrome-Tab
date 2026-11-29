// Neutral, idle movement (loop): both stay in the stance and work without committing. They circle a good step to
// their own left, A feints at the head with the lead hand and B pulls back, parries and paws back, B fakes a level
// change and A drops the hips and the hands to block, then both circle back. The last pose is the first (NEUTRAL),
// so the clip loops.
import { single } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { walk, pair, heelUp } from '../starts/poses.mjs';
import { stance, FEET } from './_a.mjs';

// a step taken in the stance: the level stays down, the hands stay up
const low = (o = {}) => ({ pitch: 30, spine: 25, head: -35, hL: [42, 16, 92], hR: [42, -16, 92], eL: null, eR: null, stw: 0, ...o });
const step = (foot, to, footYaw, yaw, n, o = {}, m = {}) => ({ foot, to, footYaw, yaw, n, h: 72, lift: 6, pose: low(o), midPose: low({ h: 72.5, ...m }) });

// ---------------------------------------------------------------- A
const a = { at: [-70, 0], yaw: 0, ...FEET.NA, f: 7 };
const A = [
  [0, NA],
  [4, stance({ ...a, at: [-69.5, 1.5], h: 71.3, hL: [44, 15, 95], hR: [40, -17, 90] })],
  [7, stance({ ...a, at: [-69.5, 2], h: 72.2, hL: [43, 16, 93], hR: [41, -16, 91] })],
  // circles a good step to the left: lead foot, then the rear foot, turning in to keep B in front
  ...walk(a, [
    step('L', [-50, 35], -2, -8, 10, { hL: [44, 14, 95], hR: [40, -18, 89] }, { hL: [45, 13, 96] }),
    step('R', [-79, 2], -26, -14, 9, { hL: [41, 17, 92], hR: [43, -15, 93] }),
  ]),                                                                                            // 26, body over [-64.5, 18.5]
  [29, stance({ at: [-65.5, 18.5], yaw: -14, L: a.L, R: a.R, h: 72.5, pitch: 28, hL: [36, 15, 99], hR: [41, -17, 90] })],
  // feint: the lead hand shoots at the head, the shoulder follows, the rear heel comes up
  [32, stance({ at: [-61.5, 17.5], yaw: -14, L: a.L, R: heelUp(a.R, 16), h: 70, pitch: 33, stw: -12, head: -38, hL: [68, 3, 112], hR: [34, -19, 86] }), 'out'],
  [36, stance({ at: [-64.5, 18.5], yaw: -14, L: a.L, R: a.R, h: 72, hL: [44, 15, 97], hR: [42, -16, 91] })],
  // B paws back at the hand: A takes it away and resets
  [41, stance({ at: [-65.5, 19], yaw: -14, L: a.L, R: a.R, h: 73, pitch: 28, hL: [36, 20, 88], hR: [43, -13, 96] })],
  // B's level fake: the hips go back and down, both hands drop to block
  [48, stance({ at: [-71, 20], yaw: -14, L: a.L, R: a.R, h: 62, pitch: 41, spine: 20, head: -44, hL: [42, 14, 66], hR: [41, -14, 64] }), 'out'],
  [54, stance({ at: [-66, 19], yaw: -14, L: a.L, R: a.R, h: 70.5, pitch: 32, hL: [42, 16, 86], hR: [42, -16, 84] })],
  [57, stance({ at: [-64.5, 18.5], yaw: -14, L: a.L, R: a.R, h: 72, hL: [42, 16, 92], hR: [43, -15, 91] })],
  // circles back: rear foot, then the lead foot onto the line
  ...walk({ ...a, at: [-64.5, 18.5], f: 57 }, [
    step('R', [-84, -17], -12, -7, 10, { hL: [43, 15, 93], hR: [41, -17, 91] }),
    step('L', [-54, 17], 12, 0, 10, { hL: [41, 17, 92], hR: [43, -15, 92] }, { hL: [40, 17, 93] }),
  ]),                                                                                            // 77
  [84, stance({ at: [-70.5, -0.5], yaw: 0, ...FEET.NA, h: 72.6, hL: [41, 17, 93], hR: [43, -15, 91] })],
  [90, NA],
];

// ---------------------------------------------------------------- B
const b = { at: [70, 0], yaw: 180, ...FEET.NB, f: 9 };
const B = [
  [0, NB],
  [5, stance({ ...b, at: [70.5, -1], h: 72.6, hL: [41, 17, 93], hR: [43, -15, 90] })],
  [9, stance({ ...b, at: [70, -2], h: 71.8, hL: [42, 16, 92], hR: [42, -16, 92] })],
  ...walk(b, [
    step('L', [50, -35], 178, 172, 11, { hL: [41, 17, 93], hR: [43, -15, 91] }),
    step('R', [79, -2], 154, 166, 10, { hL: [43, 15, 92], hR: [41, -17, 93] }, { hR: [43, -15, 94] }),
  ]),                                                                                            // 30, body over [64.5, -18.5]
  // A's feint: the head and the hips pull back, the right hand comes up inside to parry
  [36, stance({ at: [68, -19.5], yaw: 166, L: b.L, R: b.R, h: 75, pitch: 22, spine: 20, head: -28, hL: [36, 20, 94], hR: [40, -3, 112] }), 'out'],
  // and paws at A's lead hand on the way back in
  [40, stance({ at: [63.5, -18.5], yaw: 166, L: b.L, R: b.R, h: 71.5, pitch: 32, hL: [56, 8, 100], hR: [40, -16, 92] })],
  // level fake: the hips drop and drive in, the rear heel peels, the hands go for the legs, and back up
  [45, stance({ at: [57.5, -17.5], yaw: 166, L: b.L, R: heelUp(b.R, 32), h: 55, pitch: 42, spine: 17, head: -48, hL: [46, 12, 57], hR: [45, -12, 55], kR: [1, -0.1, -0.5] }), 'in'],
  [50, stance({ at: [63.5, -18.5], yaw: 166, L: b.L, R: b.R, h: 70, pitch: 32, hL: [42, 16, 84], hR: [42, -16, 83] }), 'out'],
  [55, stance({ at: [65, -18.5], yaw: 166, L: b.L, R: b.R, h: 72.6, pitch: 29, hL: [41, 17, 93], hR: [43, -15, 91] })],
  [59, stance({ at: [64.5, -18.5], yaw: 166, L: b.L, R: b.R, h: 72, hL: [42, 16, 92], hR: [42, -16, 92] })],
  ...walk({ ...b, at: [64.5, -18.5], f: 59 }, [
    step('R', [84, 17], 168, 173, 10, { hL: [41, 17, 93], hR: [43, -15, 91] }),
    step('L', [54, -17], 192, 180, 10, { hL: [43, 15, 92], hR: [41, -17, 93] }),
  ]),                                                                                            // 79
  [85, stance({ at: [70.5, 0.5], yaw: 180, ...FEET.NB, h: 72.4, hL: [43, 15, 91], hR: [41, -17, 93] })],
  [90, NB],
];

export default single({
  id: 'NeutralIdleMovement', name: 'Neutral, idle movement (loop): circling, a hand feint, a level fake',
  from: 'NEUTRAL', to: 'NEUTRAL',
  keys: pair(A, B),
  marks: [[7, 'Circle', 'event'], [32, 'Feint', 'event'], [45, 'Level change', 'event'], [57, 'Circle back', 'event']],
});
