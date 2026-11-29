// Idle / closing: after a break in the action the two are two metres apart and half upright (NEUTRAL_WIDE). They
// circle a step to their own left while they come in, A paws at B's hands and B shows his own, and with two more
// steps each they are back on the line and sink into the working stance (NEUTRAL).
import { single } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { stand, walk, pair } from '../starts/poses.mjs';
import { stance, FEET, NWA, NWB } from './_a.mjs';

/** The loose, taller stance of NEUTRAL_WIDE with the feet in pair space. */
const wide = o => stand({ h: 79, pitch: 20, spine: 18, head: -24, hL: [34, 18, 98], hR: [34, -18, 98], eL: null, eR: null, ...o });
// a step that closes the distance: h, pitch, spine, head and the hands go from the loose stance toward the working one
const step = (foot, to, footYaw, yaw, n, h, pitch, o = {}, extra = {}) => {
  const t = (79 - h) / 7, lv = { pitch, spine: 18 + 7 * t, head: -24 - 11 * t, hL: [34 + 8 * t, 18 - 2 * t, 98 - 6 * t], hR: [34 + 8 * t, -18 + 2 * t, 98 - 6 * t], eL: null, eR: null, stw: 0 };
  return { foot, to, footYaw, yaw, n, h, lift: 6, pose: { ...lv, ...o }, midPose: { ...lv, h: h + 1.5, ...o }, ...extra };
};

// ---------------------------------------------------------------- A
const a = { at: [-100, 0], yaw: 0, ...FEET.WA, f: 9 };
const A = [
  [0, NWA],
  [5, wide({ ...a, at: [-100, 1.5], h: 79.6, hL: [33, 19, 97], hR: [35, -17, 99] })],
  [9, wide({ ...a, at: [-99.5, 2], h: 78.6, hL: [35, 17, 98], hR: [34, -18, 97] })],
  // circles left and in
  ...walk(a, [
    step('L', [-72, 32], 1, -7, 11, 77.5, 22),
    step('R', [-99, 2], -23, -11, 10, 76.5, 23.5, { hL: [38, 16, 97], hR: [36, -18, 95] }),
  ]),                                                                                            // 30, body over [-85.5, 17]
  // paws at the hands
  [35, wide({ at: [-83.5, 17], yaw: -11, L: a.L, R: a.R, h: 75.5, pitch: 26, spine: 22, head: -30, hL: [50, 9, 103], hR: [38, -17, 92] }), 'out'],
  [39, wide({ at: [-85.5, 17], yaw: -11, L: a.L, R: a.R, h: 76, pitch: 24, spine: 21, head: -29, hL: [38, 17, 96], hR: [40, -15, 96] })],
  // steps in onto the line
  ...walk({ ...a, at: [-85.5, 17], f: 39 }, [
    step('L', [-54, 17], 12, -5, 11, 74, 27),
    step('R', [-84, -17], -12, 0, 10, 72.6, 29, {}, { at: [-70, 0] }),
  ]),                                                                                            // 60
  // sinks into the stance
  [66, stance({ at: [-70, 0], yaw: 0, ...FEET.NA, h: 70.8, pitch: 31, hL: [43, 15, 91], hR: [41, -17, 92] }), 'out'],
  [72, stance({ at: [-69.5, 0.5], yaw: 0, ...FEET.NA, h: 72.4, hL: [41, 17, 93], hR: [43, -15, 91] })],
  [78, NA],
];

// ---------------------------------------------------------------- B
const b = { at: [100, 0], yaw: 180, ...FEET.WB, f: 13 };
const B = [
  [0, NWB],
  [7, wide({ ...b, at: [100.5, -1.5], h: 79.5, hL: [35, 17, 99], hR: [33, -19, 97] })],
  [13, wide({ ...b, at: [100, -2.5], h: 78.3, hL: [34, 18, 97], hR: [35, -17, 98] })],
  ...walk(b, [
    step('L', [72, -32], 181, 173, 11, 77.5, 22),
    step('R', [99, -2], 157, 169, 10, 76.5, 23.5, { hL: [36, 18, 95], hR: [38, -16, 97] }),
  ]),                                                                                            // 34, body over [85.5, -17]
  // A's hand comes in: B answers with both hands up and a short bounce
  [39, wide({ at: [86.5, -17.5], yaw: 169, L: b.L, R: b.R, h: 77.5, pitch: 21, spine: 19, head: -26, hL: [42, 13, 102], hR: [46, -9, 105] }), 'out'],
  [44, wide({ at: [85.5, -17], yaw: 169, L: b.L, R: b.R, h: 76, pitch: 24, spine: 21, head: -29, hL: [39, 16, 96], hR: [38, -17, 96] })],
  ...walk({ ...b, at: [85.5, -17], f: 44 }, [
    step('L', [54, -17], 192, 175, 11, 74, 27),
    step('R', [84, 17], 168, 180, 10, 72.8, 29, {}, { at: [70, 0] }),
  ]),                                                                                            // 65
  [71, stance({ at: [70, 0], yaw: 180, ...FEET.NB, h: 71.2, pitch: 31, hL: [41, 17, 92], hR: [43, -15, 91] }), 'out'],
  [78, NB],
];

export default single({
  id: 'IdleClosing', name: 'Idle / closing: from the wide neutral both circle in and settle into the stance',
  from: 'NEUTRAL_WIDE', to: 'NEUTRAL',
  keys: pair(A, B),
  marks: [[9, 'Circle', 'event'], [39, 'Close', 'event'], [65, 'Stance', 'event']],
});
