// Idle / closing: after a break in the action the two are two metres apart and half upright (NEUTRAL_WIDE). They
// circle in to their own left in three steps: the lead foot steps out to the left, the rear foot comes up beside it, and
// the lead foot steps in onto the line as they sink into the working stance (NEUTRAL).
// Calmed 2026-12-03 (no fidgets before the first step, no pawing at the hands and no bounce in answer, one settle into
// the stance; three steps per wrestler instead of four).
import { single } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { walk, pair } from '../starts/poses.mjs';
import { stance, FEET, NWA, NWB } from './_a.mjs';

// a step that closes the distance: h, pitch, spine, head and the hands go from the loose stance toward the working one
const step = (foot, to, footYaw, yaw, n, h, pitch, o = {}, extra = {}) => {
  const t = (79 - h) / 7, lv = { pitch, spine: 18 + 7 * t, head: -24 - 11 * t, hL: [34 + 8 * t, 18 - 2 * t, 98 - 6 * t], hR: [34 + 8 * t, -18 + 2 * t, 98 - 6 * t], eL: null, eR: null, stw: 0 };
  return { foot, to, footYaw, yaw, n, h, lift: 6, pose: { ...lv, ...o }, midPose: { ...lv, h: h + 1.5, ...o }, ...extra };
};

// ---------------------------------------------------------------- A
const a = { at: [-100, 0], yaw: 0, ...FEET.WA, f: 9 };
const circleA = walk(a, [
  step('L', [-72, 30], 1, -7, 13, 77.5, 22),
  step('R', [-84, -17], -12, -4, 14, 75.5, 25),
]);                                                                                              // 36, body over [-78, 6.5]
const A = [
  [0, NWA],
  [9, NWA],
  // circles left and in: the lead foot out, the rear foot up beside it, and stands there a moment
  ...circleA,
  [39, circleA[circleA.length - 1][1]],
  // the lead foot steps in onto the line
  ...walk({ ...a, f: 39 }, [
    step('L', [-54, 17], 12, 0, 16, 72.6, 29, {}, { at: [-70, 0] }),
  ]),                                                                                            // 55
  // sinks into the stance
  [66, stance({ at: [-70, 0], yaw: 0, ...FEET.NA, h: 71.5, pitch: 30.5, hL: [42, 16, 92], hR: [42, -16, 92] }), 'out'],
  [78, NA],
];

// ---------------------------------------------------------------- B
const b = { at: [100, 0], yaw: 180, ...FEET.WB, f: 13 };
const circleB = walk(b, [
  step('L', [72, -30], 181, 173, 13, 77.5, 22),
  step('R', [84, 17], 168, 176, 14, 75.5, 25),
]);                                                                                              // 40, body over [78, -6.5]
const B = [
  [0, NWB],
  [13, NWB],
  ...circleB,
  [44, circleB[circleB.length - 1][1]],
  ...walk({ ...b, f: 44 }, [
    step('L', [54, -17], 192, 180, 16, 72.8, 29, {}, { at: [70, 0] }),
  ]),                                                                                            // 60
  [71, stance({ at: [70, 0], yaw: 180, ...FEET.NB, h: 71.5, pitch: 30.5, hL: [42, 16, 92], hR: [42, -16, 92] }), 'out'],
  [78, NB],
];

export default single({
  id: 'IdleClosing', name: 'Idle / closing: from the wide neutral both circle in and settle into the stance',
  from: 'NEUTRAL_WIDE', to: 'NEUTRAL',
  keys: pair(A, B),
  marks: [[9, 'Circle', 'event'], [39, 'Close', 'event'], [65, 'Stance', 'event']],
});
