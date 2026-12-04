// Neutral, idle movement (loop): both stay in the stance and work without committing. Each circles to his own left
// with a step of the lead foot, pivoting on the rear foot to keep the other in front; A feints at the head with the lead
// hand and B pulls back and parries, B fakes a level change and A drops the hips and the hands to block, then the lead
// foot steps back onto its mark. The last pose is the first (NEUTRAL), so the clip loops.
// Calmed 2026-12-03 (no fidgets before and after the circles, no wind-up before the feint, no paw back at the hand,
// one recovery key after the level fake, the hands stay on the guard through the steps; two steps per wrestler instead
// of four: the rear foot pivots on its mark instead of stepping).
import { single } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { walk, pair, heelUp } from '../starts/poses.mjs';
import { stance, FEET } from './_a.mjs';

// a step taken in the stance: the level stays down, the hands stay up
const low = (o = {}) => ({ pitch: 30, spine: 25, head: -35, hL: [42, 16, 92], hR: [42, -16, 92], eL: null, eR: null, stw: 0, ...o });
const step = (foot, to, footYaw, yaw, n, o = {}, m = {}) => ({ foot, to, footYaw, yaw, n, h: 72, lift: 6, pose: low(o), midPose: low({ h: 72.5, ...m }) });
/** walk() in which the planted foot turns with the body: a pivot on the spot (the ankle stays where it is, so it is no
 *  step) that keeps the angle to the body it had when the step began. */
const pivotWalk = (st, list) => list.flatMap(s => {
  const pl = s.foot === 'L' ? 'R' : 'L', P = st[pl], rel = P[3] - st.yaw, y1 = s.yaw ?? st.yaw, yM = (st.yaw + y1) / 2;
  st[pl] = [P[0], P[1], 14, y1 + rel];
  return walk(st, [{ ...s, midPose: { ...(s.midPose || {}), [pl]: [P[0], P[1], 14, yM + rel] } }]);
});

// ---------------------------------------------------------------- A
const a = { at: [-70, 0], yaw: 0, ...FEET.NA, f: 7 };
const AL1 = [-55, 36, 14, 0], AR1 = [-84, -17, 14, -20];                        // the lead foot out to the left, the rear foot pivoted
const GUARD_A = stance({ at: [-69.5, 9.5], yaw: -8, L: AL1, R: AR1, h: 72, hL: [42, 16, 92], hR: [42, -16, 92] });
const A = [
  [0, NA],
  [7, NA],
  // circles to the left: the lead foot steps out, the body turns on the rear foot to keep B in front
  ...pivotWalk(a, [step('L', AL1, AL1[3], -8, 19)]),                                            // 26, body over [-69.5, 9.5]
  // feint: the lead hand shoots at the head, the shoulder follows, the rear heel comes up
  [32, stance({ at: [-66.5, 8.5], yaw: -8, L: AL1, R: heelUp(AR1, 16), h: 70, pitch: 33, stw: -12, head: -38, hL: [68, 3, 112], hR: [34, -19, 86] }), 'out'],
  [38, GUARD_A],
  // B's level fake: the hips go back and down, both hands drop to block
  [48, stance({ at: [-76, 11], yaw: -8, L: AL1, R: AR1, h: 62, pitch: 41, spine: 20, head: -44, hL: [42, 14, 66], hR: [41, -14, 64] }), 'out'],
  [57, GUARD_A],
  // circles back: the lead foot steps back onto its mark
  ...pivotWalk({ ...a, at: [-69.5, 9.5], f: 57 }, [step('L', FEET.NA.L, 12, 0, 20, {}, {})].map(s => ({ ...s, at: [-70, 0] }))),   // 77
  [84, NA],
  [90, NA],
];

// ---------------------------------------------------------------- B
const b = { at: [70, 0], yaw: 180, ...FEET.NB, f: 9 };
const BL1 = [55, -36, 14, 180], BR1 = [84, 17, 14, 160];
const GUARD_B = stance({ at: [69.5, -9.5], yaw: 172, L: BL1, R: BR1, h: 72, hL: [42, 16, 92], hR: [42, -16, 92] });
const B = [
  [0, NB],
  [9, NB],
  ...pivotWalk(b, [step('L', BL1, BL1[3], 172, 21)]),                                           // 30, body over [69.5, -9.5]
  // A's feint: the head and the hips pull back, the right hand comes up inside to parry
  [36, stance({ at: [73, -10.5], yaw: 172, L: BL1, R: BR1, h: 75, pitch: 22, spine: 20, head: -28, hL: [36, 20, 94], hR: [40, -3, 112] }), 'out'],
  [40, GUARD_B],
  // level fake: the hips drop and drive in, the rear heel peels, the hands go for the legs, and back up
  [45, stance({ at: [62.5, -8.5], yaw: 172, L: BL1, R: heelUp(BR1, 32), h: 55, pitch: 42, spine: 17, head: -48, hL: [46, 12, 57], hR: [45, -12, 55], kR: [1, -0.1, -0.5] }), 'in'],
  [53, GUARD_B, 'out'],
  [59, GUARD_B],
  ...pivotWalk({ ...b, at: [69.5, -9.5], f: 59 }, [step('L', FEET.NB.L, 192, 180, 20)].map(s => ({ ...s, at: [70, 0] }))),          // 79
  [85, NB],
  [90, NB],
];

export default single({
  id: 'NeutralIdleMovement', name: 'Neutral, idle movement (loop): circling, a hand feint, a level fake',
  from: 'NEUTRAL', to: 'NEUTRAL',
  keys: pair(A, B),
  marks: [[7, 'Circle', 'event'], [32, 'Feint', 'event'], [45, 'Level change', 'event'], [57, 'Circle back', 'event']],
});
