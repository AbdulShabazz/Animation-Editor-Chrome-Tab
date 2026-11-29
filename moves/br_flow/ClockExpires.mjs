// Clock expires on the feet: the period ends while both work in the stance. Both let go of the stance, tired:
// A stands up tall with the hands on the hips, head back, and blows out; B sags with the hands on the thighs for two
// breaths before he pushes himself up. Each turns toward his own corner, looks at it, and walks the small loop back to
// the end of the starting line with the hands on the hips; the hands only drop on the mark (STAND_OUT).
import { single } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { walk, pair } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { stance, hips, during, FEET, LOOP_LEFT, LOOP_RIGHT, flipSteps, steps } from './_a.mjs';

// ---------------------------------------------------------------- A: tall at once, hands on the hips, turns right
const a = { at: [-70, 0], yaw: 0, ...FEET.NA, f: 17 };
const upright = { eL: [-0.8, 0.5, -0.2], eR: [-0.8, -0.5, -0.2] };
const A = [
  [0, NA],
  [4, stance({ ...a, at: [-69.5, 0.5], h: 72.5, hL: [43, 15, 93], hR: [41, -17, 91] })],
  // the whistle: the air goes out of him, the hands sink
  [9, stance({ ...a, at: [-70.5, 0], h: 71, pitch: 34, spine: 30, head: -20, hL: [30, 18, 72], hR: [30, -18, 71] }), 'out'],
  [13, stance({ ...a, at: [-71, 0], h: 79, pitch: 18, spine: 16, head: -20, hL: [15, 22, 85], hR: [15, -22, 85], ...upright })],
  // tall, leaning back a little, chest up, looking at the ceiling: a deep breath in
  [17, hips(stance({ ...a, at: [-72, -0.5], h: 87.5, pitch: -3, spine: -4, head: -24, shL: 8, shR: 8 }))],
  ...during(walk({ ...a, at: [-72, -0.5] }, steps(LOOP_RIGHT, {
    n: [10, 13, 12, 12, 11, 10],
    pose: [
      { pitch: 6, spine: 10, head: 2, hyaw: -16 },                 // blows out as the rear foot opens
      { pitch: 5, spine: 7, head: -12, hyaw: -38 },                // looks across at his corner
      { pitch: 4, spine: 6, head: -12, hyaw: 12 },
      { pitch: 8, spine: 13, head: 10, hyaw: -8 },                 // head drops
      { pitch: 6, spine: 10, head: 2, hyaw: -22 },                 // a glance back at the opponent
      { pitch: 4, spine: 6, head: -4, hyaw: -4, hL: [3, 25, 92], hR: [3, -25, 92] },
    ],
    mid: [{ pitch: 1, spine: 2, head: -12, shL: 4, shR: 4 }, { pitch: 6, spine: 9, head: -6, hyaw: -30 }, { pitch: 4, spine: 6, head: -12, hyaw: -10 },
      { pitch: 6, spine: 10, head: 0 }, { pitch: 8, spine: 12, head: 8, hyaw: -16 }, { pitch: 5, spine: 8, head: -2, hyaw: -12, hL: [2, 24, 96], hR: [2, -24, 96] }],
  })), 0, 76, p => hips(p)),                                                                                 // on the mark at 85
  [90, STAND_OUT_A],
];

// ---------------------------------------------------------------- B: hands on the thighs, then up and round to the left
const b = { at: [70, 0], yaw: 180, ...FEET.NB, f: 23 };
const onThighs = { hL: [22, 22, 58], hR: [13, -17, 58] };
const B = [
  [0, NB],
  [5, stance({ ...b, at: [70.5, -0.5], h: 72.3, hL: [41, 17, 92], hR: [43, -15, 91] })],
  // the whistle: folds forward, hands on the thighs, head hanging
  [11, stance({ ...b, at: [70.5, 0], h: 68.5, pitch: 50, spine: 32, head: -4, ...onThighs }), 'out'],
  [17, stance({ ...b, at: [70.5, 0], h: 69.3, pitch: 47, spine: 29, head: -8, shL: 8, shR: 8, ...onThighs })],          // breathes in
  [23, stance({ ...b, at: [70.5, 0], h: 68, pitch: 51, spine: 33, head: -2, ...onThighs })],                            // and out
  ...during(walk({ ...b, at: [70.5, 0] }, steps(flipSteps(LOOP_LEFT), {
    n: [14, 13, 11, 12, 11],
    pose: [
      { pitch: -2, spine: -2, head: -18, shL: 6, shR: 6 },         // pushed himself up: chest open, looks up
      { pitch: 6, spine: 10, head: 0, hyaw: 14 },
      { pitch: 4, spine: 6, head: -12, hyaw: -34 },                // looks at his corner
      { pitch: 7, spine: 12, head: 8, hyaw: 12 },
      { pitch: 4, spine: 6, head: -4, hyaw: 6 },
    ],
    mid: [{ h: 80, pitch: 24, spine: 18, head: -6, hL: [14, 20, 80], hR: [10, -20, 78], eL: null, eR: null }, { pitch: 2, spine: 3, head: -10 },
      { pitch: 5, spine: 8, head: -8, hyaw: -12 }, { pitch: 6, spine: 10, head: 0, hyaw: -10 }, { pitch: 6, spine: 9, head: 2, hL: [2, 24, 96], hR: [2, -24, 96] }],
  })), 37, 78, p => hips(p)),                                                                                // on the mark at 84
  [90, STAND_OUT_B],
];

export default single({
  id: 'ClockExpires', name: 'Clock expires on the feet: both relax, hands on the hips, walk back to the ends of the line',
  from: 'NEUTRAL', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[5, 'Whistle', 'event'], [17, 'Hands on hips', 'event'], [40, 'Look at corner', 'event'], [85, 'On the mark', 'event']],
});
