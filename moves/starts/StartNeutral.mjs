// Neutral start (folkstyle / freestyle): both wrestlers walk in from the two ends of the starting line, upright and
// relaxed, stop a step short, drop into a staggered stance and then put the lead foot on the line.
// A is the offensive wrestler: A sets first and holds the head and shoulders a little lower than B's until the whistle.
// Ends on NEUTRAL_START (B exactly on NEUTRAL; A on NEUTRAL with the level 5 cm lower).
import { single, D } from '../../tools/dsl.mjs';
import { NB } from '../../tools/poses_base.mjs';
import { NEUTRAL_START, stand, walk, pair } from './poses.mjs';

const NSA = NEUTRAL_START[0];
// a stance written with pair-space feet (the numbers of NA / NB when the body is at +-70 and the lead foot at +-54)
const stance = o => stand({ h: 72, pitch: 30, spine: 25, head: -35, hL: [42, 16, 92], hR: [42, -16, 92], eL: null, eR: null, ...o });

// ---------------------------------------------------------------- A: three steps, stance, lead foot to the line
const a = { at: [-128, 0], yaw: 0, L: [-128, 11, 14, 8], R: [-128, -11, 14, -8], f: 10 };
const A = [
  [0, stand({ ...a })],
  [6, stand({ ...a, at: [-128, -2], head: -6, hL: [4, 25, 91], hR: [2, -25, 91] })],          // weight onto the right foot
  [10, stand({ ...a, at: [-127, -3], head: -6 })],
  ...walk(a, [
    { foot: 'L', to: [-98, 12], n: 13, heel: 14 },
    { foot: 'R', to: [-84, -17], footYaw: -12, n: 13, heel: 10 },
    { foot: 'L', to: [-66, 16], footYaw: 12, n: 12, at: [-76, 0], pose: { pitch: 6, head: -8 } },
  ]),                                                                                           // a.f = 48
  // drops into the stance: knees bend, hands come up
  [54, stance({ at: [-76, 0], L: a.L, R: a.R, h: 81, pitch: 18, spine: 16, head: -20, hL: [30, 20, 94], hR: [30, -20, 94] })],
  [60, stance({ at: [-76, 0], L: a.L, R: a.R, h: 71, pitch: 31 }), 'out'],
  [65, stance({ at: [-75, -1], L: a.L, R: a.R, h: 71, pitch: 31, hL: [43, 16, 91], hR: [41, -16, 92] })],
  // lead foot onto the starting line
  [70, stance({ at: [-73, -1], L: [-60, 16.5, 21, 12, -8], R: a.R, h: 71, pitch: 31 })],
  [75, stance({ at: [-70, 0], L: [-54, 17, 14, 12], R: a.R, h: 70, pitch: 32 })],
  // set: the offensive wrestler sinks a little lower and stays there
  [83, NSA, 'out'],
  [96, D(NSA, { pel: [0, 0, 66.5], hL: [43, 15, 91], hR: [41, -17, 93], head: -36 })],
  [108, D(NSA, { pel: [0.5, 0, 67.5], hL: [41, 17, 93], hR: [43, -15, 91], head: -34 })],
  [120, NSA],
];

// ---------------------------------------------------------------- B: two longer steps, stance, waits, foot to the line
const b = { at: [128, 0], yaw: 180, L: [128, -11, 14, 188], R: [128, 11, 14, 172], f: 14 };
const B = [
  [0, stand({ ...b })],
  [8, stand({ ...b, at: [128, -2], h: 89.5, head: -2, hL: [2, 25, 91], hR: [5, -25, 91] })],  // weight onto the left foot
  [14, stand({ ...b, at: [127, -3] })],
  ...walk(b, [
    { foot: 'R', to: [84, 17], footYaw: 168, n: 14, heel: 16 },
    { foot: 'L', to: [64, -17], footYaw: 192, n: 13, at: [74, 0], pose: { pitch: 6, head: -8 } },
  ]),                                                                                           // b.f = 41
  [48, stance({ at: [74, 0], yaw: 180, L: b.L, R: b.R, h: 82, pitch: 16, spine: 16, head: -18, hL: [28, 20, 95], hR: [28, -20, 95] })],
  [56, stance({ at: [74, 0], yaw: 180, L: b.L, R: b.R, h: 73, pitch: 29 }), 'out'],
  [68, stance({ at: [75, 0], yaw: 180, L: b.L, R: b.R, h: 72, pitch: 30, hL: [41, 17, 93], hR: [43, -15, 91] })],
  [78, stance({ at: [74, 1], yaw: 180, L: b.L, R: b.R, h: 72.5, pitch: 30 })],
  [83, stance({ at: [72, 1], yaw: 180, L: [59, -17, 21, 192, -8], R: b.R, h: 73, pitch: 30 })],
  [88, stance({ at: [70, 0], yaw: 180, L: [54, -17, 14, 192], R: b.R, h: 72, pitch: 30 })],
  [94, NB, 'out'],
  [107, D(NB, { pel: [0, 0, 72.6], hL: [41, 17, 93], hR: [43, -15, 91], head: -34 })],
  [120, NB],
];

export default single({
  id: 'StartNeutral', name: 'Neutral starting position',
  keys: pair(A, B),
  marks: [[10, 'Walk in', 'event'], [60, 'Stance', 'event'], [75, 'Foot on the line', 'event'], [94, 'Set', 'event']],
});
