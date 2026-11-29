// Out of bounds on the feet: both are working in the stance when the whistle goes. They stop, straighten up, turn
// away and walk back to the two ends of the starting line, where they turn to face each other again (STAND_OUT, the
// first frame of the walk to the line). The mark is only 58 cm behind the stance, so each walk is a small loop:
// A drops the lead foot back and turns to the left, B opens the rear foot and turns to the right, a few frames later.
import { single } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { stand, walk, pair } from '../starts/poses.mjs';
import { STAND_OUT_A, STAND_OUT_B } from './_stand.mjs';
import { stance, FEET, LOOP_LEFT, LOOP_RIGHT, flipSteps, steps } from './_a.mjs';

// ---------------------------------------------------------------- A: reaching for a tie, stops, turns left
const a = { at: [-70, 0], yaw: 0, ...FEET.NA, f: 16 };
const A = [
  [0, NA],
  [4, stance({ ...a, at: [-68.5, 0], h: 71.5, hL: [46, 13, 96], hR: [41, -17, 90] })],                       // still wrestling: the lead hand goes out
  // whistle: freezes, looks at the referee, lets the hands sink
  [8, stance({ ...a, at: [-69.5, 0], h: 73, pitch: 27, head: -30, hyaw: -20, hL: [39, 17, 91], hR: [38, -17, 89] }), 'out'],
  [12, stance({ ...a, at: [-71, -0.5], h: 79, pitch: 18, spine: 17, head: -18, hyaw: -24, hL: [27, 21, 88], hR: [26, -21, 87] })],
  [16, stance({ ...a, at: [-72, -1], h: 85, pitch: 9, spine: 9, head: -8, hyaw: -8, hL: [13, 24, 89], hR: [11, -24, 88], eL: [-0.8, 0.5, -0.2], eR: [-0.8, -0.5, -0.2] })],
  ...walk({ ...a, at: [-72, -1] }, steps(LOOP_LEFT, {
    n: [12, 13, 11, 12, 11],
    pose: [{ head: -5, hyaw: 22 }, { head: -2, hyaw: 14 }, { head: 0, hyaw: 20, pitch: 5 }, { head: -4, hyaw: 26 }, { head: -4, hyaw: 6 }],
    mid: [{ pitch: 6, head: -6, hyaw: 14 }, { hyaw: 20 }, { hyaw: 12 }, { hyaw: 24 }, { hyaw: 14 }],
  })),                                                                                                       // on the mark at 75
  // settles on the mark: rolls the shoulders, looks across
  [81, stand({ at: [-128, 1.5], yaw: 0, ...FEET.SA, h: 89.5, head: -2, shL: 6, shR: 6, hL: [4, 26, 93], hR: [2, -26, 93] })],
  [88, STAND_OUT_A],
];

// ---------------------------------------------------------------- B: circling, stops with the hands open, turns right
const b = { at: [70, 0], yaw: 180, ...FEET.NB, f: 19 };
const B = [
  [0, NB],
  [5, stance({ ...b, at: [70.5, 1], h: 72.5, hL: [40, 18, 94], hR: [44, -14, 90] })],                        // weight to the rear foot
  // whistle: comes up out of the stance, opens the hands in front of the chest, then drops them
  [10, stance({ ...b, at: [71, 0.5], h: 76, pitch: 22, spine: 20, head: -26, hL: [36, 20, 100], hR: [37, -19, 99] }), 'out'],
  [14, stance({ ...b, at: [72, 0.5], h: 82, pitch: 12, spine: 12, head: -12, hyaw: 16, hL: [28, 25, 108], hR: [28, -25, 107], wL: [-25, 0, 0], wR: [-25, 0, 0] })],
  [19, stance({ ...b, at: [73, 1], h: 86, pitch: 7, spine: 7, head: -6, hyaw: 10, hL: [12, 26, 92], hR: [12, -25, 91], eL: [-0.8, 0.5, -0.2], eR: [-0.8, -0.5, -0.2] })],
  ...walk({ ...b, at: [73, 1] }, steps(flipSteps(LOOP_RIGHT), {
    n: [10, 13, 11, 12, 11, 10],
    pose: [{ head: -4, hyaw: -18 }, { head: -2, hyaw: -16 }, { head: 2, hyaw: -8, pitch: 6 }, { head: 0, hyaw: -22 }, { head: -4, hyaw: -24 }, { head: -4, hyaw: -4 }],
    mid: [{ pitch: 6, hyaw: -10 }, { hyaw: -20 }, { hyaw: -10 }, { hyaw: -16 }, { hyaw: -26 }, { hyaw: -12 }],
  })),                                                                                                       // on the mark at 86
  [88, STAND_OUT_B],
];

export default single({
  id: 'OutOfBounds', name: 'Out of bounds on the feet: whistle, both walk back to the ends of the line',
  from: 'NEUTRAL', to: 'STAND_OUT',
  keys: pair(A, B),
  marks: [[5, 'Whistle', 'event'], [16, 'Turn away', 'event'], [52, 'Turn back', 'event'], [86, 'On the mark', 'event']],
});
