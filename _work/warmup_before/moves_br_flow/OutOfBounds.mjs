// Out of bounds on the feet: both are working in the stance when the whistle goes. They stop, straighten up, turn
// away and come round onto the two ends of the starting line, where they face each other again (STAND_OUT, the first
// frame of the walk to the line). The mark is only 58 cm behind the stance, so each walk is a small turn-about of three
// steps to the left: the lead foot drops back round behind the rear foot as the body turns away, the right foot steps
// onto its mark, and the left foot comes round onto its mark as the body turns back. B goes a few frames later.
// Calmed 2026-12-03 (no reach before the whistle, no look at the referee, no hands opened and raised by B, no settle
// on the mark; the head leads each turn once instead of glancing from key to key; three steps per wrestler instead of
// five and six: a local turn-about, LOOP3).
import { single } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { stance, FEET } from './_a.mjs';
import { walk, pair } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';

/** Three-step turn-about from the NEUTRAL stance back to the STAND_OUT mark 58 cm behind, turning to the left (written
 *  for A; flip() gives B's). */
const LOOP3 = [
  { foot: 'L', to: [-105, -24.5], yaw: 110, via: [-104, -2] },
  { foot: 'R', to: [-128, -11], yaw: 226 },
  { foot: 'L', to: [-128, 11], footYaw: 368, yaw: 356, via: [-106, -2], at: [-128, 0], lift: 7 },
];
const flip = list => list.map(s => ({ ...s, to: [-s.to[0], -s.to[1]], yaw: s.yaw + 180, ...(s.via ? { via: [-s.via[0], -s.via[1]] } : {}),
  ...(s.at ? { at: [-s.at[0], -s.at[1]] } : {}), ...(s.footYaw !== undefined ? { footYaw: s.footYaw + 180 } : {}) }));
/** walk() in which the planted foot turns with the body: a pivot on the spot (the ankle stays where it is, so it is no
 *  step) that keeps the angle to the body it had when the step began. n, pose and mid add frames and overrides. */
const pivotWalk = (st, list, { n = [], pose = [], mid = [] } = {}) => list.flatMap((s0, i) => {
  const s = { ...s0, n: n[i] ?? s0.n, pose: { ...(s0.pose || {}), ...(pose[i] || {}) } };
  const pl = s.foot === 'L' ? 'R' : 'L', P = st[pl], rel = P[3] - st.yaw, y1 = s.yaw ?? st.yaw, yM = (st.yaw + y1) / 2;
  st[pl] = [P[0], P[1], 14, y1 + rel];
  return walk(st, [{ ...s, midPose: { ...(s0.midPose || {}), ...(mid[i] || {}), [pl]: [P[0], P[1], 14, yM + rel] } }]);
});

const look = (hyaw = 0, o = {}) => ({ head: -4, hyaw, ...o });

// ---------------------------------------------------------------- A: stops, straightens up, turns about to the left
const a = { at: [-70, 0], yaw: 0, ...FEET.NA, f: 16 };
const A = [
  [0, NA],
  // whistle: the hands sink and he straightens up
  [8, stance({ ...a, at: [-69.5, 0], h: 73, pitch: 27, head: -30, hL: [39, 17, 91], hR: [38, -17, 89] }), 'inout'],
  [16, stance({ ...a, at: [-72, -1], h: 85, pitch: 9, spine: 9, head: -8, hL: [13, 24, 89], hR: [11, -24, 88], eL: [-0.8, 0.5, -0.2], eR: [-0.8, -0.5, -0.2] })],
  ...pivotWalk({ ...a, at: [-72, -1] }, LOOP3, {
    n: [18, 18, 20],
    pose: [look(10), look(10), look()],
    mid: [look(6, { pitch: 6 }), look(10), look(8)],
  }),                                                                                            // turns back on 52, on the mark at 72
  [88, STAND_OUT_A],
];

// ---------------------------------------------------------------- B: stops, straightens up, turns about to the left
const b = { at: [70, 0], yaw: 180, ...FEET.NB, f: 19 };
const B = [
  [0, NB],
  // whistle: comes up out of the stance, the hands sink
  [10, stance({ ...b, at: [71, 0.5], h: 76, pitch: 22, spine: 20, head: -26, hL: [36, 19, 92], hR: [36, -19, 92] }), 'inout'],
  [19, stance({ ...b, at: [73, 1], h: 86, pitch: 7, spine: 7, head: -6, hL: [12, 26, 92], hR: [12, -25, 91], eL: [-0.8, 0.5, -0.2], eR: [-0.8, -0.5, -0.2] })],
  ...pivotWalk({ ...b, at: [73, 1] }, flip(LOOP3), {
    n: [20, 22, 25],
    pose: [look(10), look(10), look()],
    mid: [look(6, { pitch: 6 }), look(10), look(8)],
  }),                                                                                            // on the mark at 86
  [88, STAND_OUT_B],
];
// B's last step lands in the end pose itself (2026-12-04: from the step's own pose the hands came round 8.5 cm and the
// body turned 4 degrees in the last 2 frames)
B[B.length - 2] = [B[B.length - 2][0], STAND_OUT_B, ...B[B.length - 2].slice(2)];

export default single({
  id: 'OutOfBounds', name: 'Out of bounds on the feet: whistle, both walk back to the ends of the line',
  from: 'NEUTRAL', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[5, 'Whistle', 'event'], [16, 'Turn away', 'event'], [52, 'Turn back', 'event'], [86, 'On the mark', 'event']],
});
