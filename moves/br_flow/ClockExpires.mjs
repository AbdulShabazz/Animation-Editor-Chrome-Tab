// Clock expires on the feet: the period ends while both work in the stance. Both let go of the stance, tired:
// A comes up out of the stance and stands tall with the hands on the hips; B folds forward with the hands on the
// thighs and stays there before he pushes himself up. Each turns away to his left toward his corner, looks at it, and
// comes round onto the end of the starting line in three steps with the hands on the hips; the hands only drop on the
// mark (STAND_OUT).
// Calmed 2026-12-03 (no pre-whistle fidgets, no dip before A stands up, no lean back and shrug, no breathing on B's
// thighs, no glance back at the opponent; one head turn to the corner, level pitch, spine and head through the walk;
// three steps per wrestler instead of five and six: a local turn-about, LOOP3).
import { single } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { walk, pair } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { stance, hips, during, FEET } from './_a.mjs';

/** Three-step turn-about from the NEUTRAL stance back to the STAND_OUT mark 58 cm behind, turning to the left (written
 *  for A; flip() gives B's). The lead foot drops back round behind the rear foot as the body turns away, the right
 *  foot steps onto its mark, and the left foot comes round in front onto its mark as the body turns back. */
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

const calm = (hyaw = 0, o = {}) => ({ pitch: 5, spine: 8, head: -6, hyaw, ...o });

// ---------------------------------------------------------------- A: up out of the stance, hands on the hips, turns right
const a = { at: [-70, 0], yaw: 0, ...FEET.NA, f: 17 };
const upright = { eL: [-0.8, 0.5, -0.2], eR: [-0.8, -0.5, -0.2] };
const A = [
  [0, NA],
  // the whistle: he comes up out of the stance, the hands leave the guard
  [13, stance({ ...a, at: [-71, 0], h: 79, pitch: 18, spine: 16, head: -16, hL: [15, 22, 85], hR: [15, -22, 85], ...upright }), 'inout'],
  // tall, the hands on the hips
  [17, hips(stance({ ...a, at: [-72, -0.5], h: 87.5, pitch: 3, spine: 4, head: -8 }))],
  ...during(pivotWalk({ ...a, at: [-72, -0.5] }, LOOP3, {
    n: [18, 18, 22],
    pose: [calm(-10), calm(-20), calm(0, { pitch: 4, spine: 6, head: -4, hL: [3, 25, 92], hR: [3, -25, 92] })],            // looks at his corner on 40
    mid: [calm(-4), calm(-24), calm(-6, { hL: [2, 24, 96], hR: [2, -24, 96] })],
  }), 0, 60, p => hips(p)),                                                                                  // on the mark at 75
  [90, STAND_OUT_A],
];

// ---------------------------------------------------------------- B: hands on the thighs, then up and round to the left
const b = { at: [70, 0], yaw: 180, ...FEET.NB, f: 23 };
const onThighs = { hL: [22, 22, 58], hR: [13, -17, 58] };
const FOLD = stance({ ...b, at: [70.5, 0], h: 68.5, pitch: 50, spine: 32, head: -4, ...onThighs });
const B = [
  [0, NB],
  // the whistle: folds forward, hands on the thighs, and stays there
  [11, FOLD, 'inout'],
  [23, FOLD],
  ...during(pivotWalk({ ...b, at: [70.5, 0] }, flip(LOOP3), {
    n: [18, 20, 24],
    pose: [calm(), calm(-20), calm(0, { pitch: 4, spine: 6, head: -4 })],                                       // looks at his corner on 61
    mid: [{ h: 80, pitch: 24, spine: 18, head: -6, hL: [14, 20, 80], hR: [10, -20, 78], eL: null, eR: null }, calm(-24),
      calm(-6, { hL: [2, 24, 96], hR: [2, -24, 96] })],
  }), 37, 66, p => hips(p)),                                                                                 // on the mark at 85
  [90, STAND_OUT_B],
];

export default single({
  id: 'ClockExpires', name: 'Clock expires on the feet: both relax, hands on the hips, walk back to the ends of the line',
  from: 'NEUTRAL', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[5, 'Whistle', 'event'], [17, 'Hands on hips', 'event'], [40, 'Look at corner', 'event'], [85, 'On the mark', 'event']],
});
