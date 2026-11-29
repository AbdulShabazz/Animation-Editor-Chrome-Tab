// "Winner Tournament Success": A has won the tournament. From CENTER the referee (not modelled, on A's left) raises
// A's left arm; A punches the right fist up beside it, tears the arm free, sinks and jumps with both arms up, turning
// in the air toward the crowd on the right. He lands, pulls the fists down, throws them up again, then drops to the
// knees with the fists raised and the head back, pumps them once and holds. B watches, applauds, then steps toward him
// and holds out the hand. Ends with A on the knees, fists raised, and B a step away with the hand out.
import { single } from '../../tools/dsl.mjs';
import { stand, walk, pair, heelUp } from '../starts/poses.mjs';
import { ctrA, ctrB, CENTER_A, CENTER_B, hw, feet, kneelOf, kneelAt, FREE, REACH_R } from './_b.mjs';

const ca = ctrA(), cb = ctrB();
const UPL = { shL: 30, eL: [0.2, 1, 0] }, UPR = { shR: 30, eR: [0.2, -1, 0] };

// ---------------------------------------------------------------- A (champion)
const land = feet([-50, -6], -70);                             // where the jump comes down, facing the crowd
const KL = kneelOf(land.L), KR = kneelOf(land.R), kn = { at: kneelAt(KL, KR, -70), yaw: -70, L: KL, R: KR, kL: [1, 0.15, -0.8], kR: [1, -0.15, -0.8] };
const air = (p, q, u, fp) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, u, (p[3] + q[3]) / 2, fp];
const fists = (f, l, u) => ({ hL: [f, l, u], hR: [f, -l, u], ...UPL, ...UPR });
const A = [
  [0, CENTER_A],
  [4, stand({ ...ca, at: [-45, 1], head: -6, hL: [10, 30, 100], eL: [-0.3, 1, -0.3] })],                    // the wrist is taken
  [8, stand({ ...ca, at: [-45, 1.5], head: -10, hL: [10, 35, 142], shL: 10, eL: [-0.2, 1, -0.4], hR: [14, -20, 104], eR: null })],
  [12, stand({ ...ca, at: [-45, 2], pitch: -1, spine: -2, head: -16, hyaw: -15, hL: [3, 30, 181], ...UPL, hR: [20, -16, 122], eR: null })],
  // the right fist goes up beside it
  [17, stand({ ...ca, at: [-45, 1], pitch: -2, spine: -4, head: -22, hyaw: -25, stw: -8, hL: [3, 30, 182], ...UPL, hR: [8, -28, 176], ...UPR, shR: 25 })],
  // tears the arm free, sinks
  [22, stand({ ...ca, h: 84, pitch: 10, spine: 8, head: -10, hL: [18, 24, 126], hR: [18, -24, 122], ...FREE })],
  [26, stand({ ...ca, at: [-51, 0], h: 71, pitch: 21, spine: 10, head: -18, hL: [-8, 28, 84], hR: [-8, -28, 84], eL: [-0.8, 0.5, 0.3], eR: [-0.8, -0.5, 0.3] })],
  [29, stand({ ...ca, at: [-47, 0], h: 91, pitch: 6, spine: 0, head: -16, L: heelUp(ca.L, 35), R: heelUp(ca.R, 35), hL: [22, 26, 150], hR: [22, -26, 150], ...FREE }), 'in'],
  [31, stand({ ...ca, at: [-46, -0.5], h: 95, pitch: 2, spine: -4, head: -18, L: heelUp(ca.L, 55), R: heelUp(ca.R, 55), ...fists(10, 27, 184) })],   // leaves the mat
  // in the air: both arms up, turning to the crowd
  [36, stand({ at: [-48, -3], yaw: -35, h: 114, pitch: -4, spine: -8, head: -24, L: air(ca.L, land.L, 44, -35), R: air(ca.R, land.R, 42, -35), ...fists(0, 26, 203) }), 'out'],
  [41, stand({ ...land, h: 94, pitch: 2, spine: -2, head: -16, L: heelUp(land.L, 45), R: heelUp(land.R, 45), ...fists(4, 28, 184) }), 'in'],        // comes down on the balls of the feet
  [45, stand({ ...land, h: 76, pitch: 16, spine: 10, head: -12, hL: [20, 18, 112], hR: [20, -18, 112], ...FREE }), 'out'],                          // gives in the knees, fists pulled down
  [51, stand({ ...land, h: 89, pitch: 0, spine: -4, head: -26, ...fists(2, 28, 181) })],                                                            // and thrown up again
  // drops to the knees
  [56, stand({ ...land, at: [land.at[0] + 5.5, land.at[1] - 15], h: 73, pitch: -2, spine: -2, head: -22, L: heelUp(land.L, 40), R: heelUp(land.R, 40),
    kL: [1, 0.15, -0.3], kR: [1, -0.15, -0.3], ...fists(0, 29, 164) })],
  [61, stand({ ...kn, h: 48, pitch: -3, spine: -3, head: -18, hL: [8, 26, 120], hR: [8, -26, 120], eL: [0.2, 1, -0.3], eR: [0.2, -1, -0.3] }), 'in'],
  [66, stand({ ...kn, h: 50, pitch: -8, spine: -8, head: -32, ...fists(-2, 28, 141) }), 'out'],                                                    // fists up, head back
  [72, stand({ ...kn, h: 48.5, pitch: 8, spine: 8, head: -8, hL: [18, 16, 96], hR: [18, -16, 96], ...FREE })],                                      // pumps them down
  [78, stand({ ...kn, h: 50, pitch: -8, spine: -8, head: -32, ...fists(-2, 30, 141) }), 'out'],
  [84, stand({ ...kn, h: 49.5, pitch: -6, spine: -6, head: -28, ...fists(0, 27, 140) })],
  [90, stand({ ...kn, h: 50, pitch: -7, spine: -7, head: -30, ...fists(-1, 29, 141) })],
];

// ---------------------------------------------------------------- B (runner-up)
const CLAP = { eL: [0, 0.5, -1], eR: [0, -0.5, -1] };          // elbows down, so the hands meet palm to palm
const TOG = { hL: [28, 5, 120], hR: [28, -5, 120], ...CLAP }, APART = { hL: [25, 14, 118], hR: [25, -14, 118], ...CLAP };
const b = { ...cb, f: 62 }, bL = [32, -19, 14, 222], bEnd = { at: [37.5, -7], yaw: 208, h: 86.5, L: bL, R: heelUp(cb.R, 22) };
const B = [
  [0, CENTER_B],
  [8, stand({ ...cb, at: [45, -1], head: -6, hyaw: 4 })],                                      // watches the arm go up
  [14, stand({ ...cb, at: [45, -0.5], head: -8, hL: [24, 13, 112], hR: [24, -13, 112], ...CLAP })],
  // applauds
  [18, stand({ ...cb, head: -8, ...TOG })],
  [22, stand({ ...cb, head: -8, ...APART })],
  [26, stand({ ...cb, at: [45, 0.5], head: -9, ...TOG })],
  [30, stand({ ...cb, at: [45, 0.5], head: -10, ...APART })],
  [34, stand({ ...cb, at: [45.5, 0.5], head: -14, hyaw: 4, ...TOG })],                         // looks up at the jump
  [38, stand({ ...cb, at: [45.5, 0], head: -14, hyaw: 8, ...APART })],
  [42, stand({ ...cb, at: [45.5, 0], head: -8, hyaw: 12, stw: 4, ...TOG })],
  [46, stand({ ...cb, at: [45, -0.5], head: -6, hyaw: 14, stw: 5, ...APART })],
  [50, stand({ ...cb, at: [45, -1], head: -6, hyaw: 16, stw: 6, ...TOG })],
  [54, stand({ ...cb, at: [45, -1], head: -5, hyaw: 18, stw: 6, ...APART })],
  [58, stand({ ...cb, at: [45, -1], head: -2, hyaw: 20, stw: 6, ...TOG })],
  [60, stand({ ...cb, at: [45, -1], head: 0, hyaw: 22, stw: 6, hL: [22, 14, 112], hR: [22, -13, 112], ...CLAP })],
  [62, stand({ ...cb, at: [45, -1], head: 2, hyaw: 22, stw: 6, hL: [12, 22, 104], hR: [16, -18, 106], ...FREE })],
  // one step toward the kneeling champion, and the hand goes out to him
  ...walk(b, [
    { foot: 'L', to: bL, footYaw: 222, yaw: 208, n: 13, at: bEnd.at, heel: 22, midPose: { head: 3, hyaw: 12, hL: [6, 24, 96], hR: [16, -19, 102], ...REACH_R },
      pose: { pitch: 7, spine: 6, stw: 5, head: 4, hyaw: 6, hL: [2, 25, 90], hR: hw(bEnd, [13, -6, 101]), ...REACH_R } },
  ]),                                                                                           // b.f = 75
  [82, stand({ ...bEnd, pitch: 10, spine: 8, stw: 8, head: 6, hyaw: 4, hL: [3, 25, 89], hR: hw(bEnd, [6, -13, 104]), ...REACH_R }), 'out'],
  [90, stand({ ...bEnd, at: [37, -7.5], pitch: 10, spine: 8, stw: 9, head: 7, hyaw: 4, hL: [2, 25, 89], hR: hw(bEnd, [5, -14, 103]), ...REACH_R })],
];

export default single({
  id: 'WinnerTournamentSuccess', name: 'Winner: A has won the tournament', from: 'CENTER', to: 'A on the knees with the fists raised, B offering the hand',
  keys: pair(A, B),
  marks: [[12, 'Hand raised', 'event'], [31, 'Jump', 'event'], [41, 'Landing', 'event'], [61, 'Knees', 'event']],
});
