// Neutral start (folkstyle / freestyle): both wrestlers walk in from the two ends of the starting line, upright and
// relaxed; the last step puts the lead foot on the line, and each drops straight into the stance and holds it.
// A is the offensive wrestler and holds the head and shoulders a little lower than B's until the whistle.
// Ends on NEUTRAL_START (B exactly on NEUTRAL; A on NEUTRAL with the level 5 cm lower).
// Calmed 2026-12-03 (no weight shifts before the walk or head bobs in it, no half step from a stance short of the
// line onto it, no extra sink into the set or fidgets in the hold: one drop into the set stance, then hold).
import { single } from '../../tools/dsl.mjs';
import { NB } from '../../tools/poses_base.mjs';
import { NEUTRAL_START, stand, walk, pair } from './poses.mjs';

const NSA = NEUTRAL_START[0];
// a stance written with pair-space feet (the numbers of NA / NB when the body is at +-70 and the lead foot at +-54)
const stance = o => stand({ h: 72, pitch: 30, spine: 25, head: -35, hL: [42, 16, 92], hR: [42, -16, 92], eL: null, eR: null, ...o });

// ---------------------------------------------------------------- A: three steps, the last onto the line, set
const a = { at: [-128, 0], yaw: 0, L: [-128, 11, 14, 8], R: [-128, -11, 14, -8], f: 10 };
const A0 = stand({ ...a });
const A = [
  [0, A0],
  [10, A0],
  ...walk(a, [
    { foot: 'L', to: [-98, 12], n: 13, heel: 14 },
    { foot: 'R', to: [-84, -17], footYaw: -12, n: 13, heel: 10 },
    { foot: 'L', to: [-54, 17], footYaw: 12, n: 12, at: [-70, 0] },
  ]),                                                                                           // a.f = 48
  // drops into the stance: knees bend, hands come up; the offensive wrestler sets a little lower and stays there
  [54, stance({ at: [-70, 0], L: a.L, R: a.R, h: 80, pitch: 18, spine: 16, head: -20, hL: [30, 20, 94], hR: [30, -20, 94] })],
  [60, NSA, 'out'],
  [120, NSA],
];

// ---------------------------------------------------------------- B: two longer steps, the last onto the line, set
const b = { at: [128, 0], yaw: 180, L: [128, -11, 14, 188], R: [128, 11, 14, 172], f: 14 };
const B0 = stand({ ...b });
const B = [
  [0, B0],
  [14, B0],
  ...walk(b, [
    { foot: 'R', to: [84, 17], footYaw: 168, n: 14, heel: 16 },
    { foot: 'L', to: [54, -17], footYaw: 192, n: 13, at: [70, 0] },
  ]),                                                                                           // b.f = 41
  [48, stance({ at: [70, 0], yaw: 180, L: b.L, R: b.R, h: 82, pitch: 16, spine: 16, head: -18, hL: [28, 20, 95], hR: [28, -20, 95] })],
  [56, NB, 'out'],
  [120, NB],
];

export default single({
  id: 'StartNeutral', name: 'Neutral starting position',
  keys: pair(A, B),
  marks: [[10, 'Walk in', 'event'], [48, 'Foot on the line', 'event'], [60, 'Stance', 'event'], [60, 'Set', 'event']],
});
