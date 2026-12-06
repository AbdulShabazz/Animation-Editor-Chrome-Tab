// Double Arm Bar Near Fall 2 Points (right): the first rung of the double arm bar's near-fall ladder, 2.5 s from
// ARMBAR_DOUBLE back to it. Double Arm Bar Success (moves/pins/DoubleArmBar.mjs, played by DoubleArmBarLate) ends exactly on
// the hold, B on his back with both arms still folded behind him: he has no hand to post or push with. He turns in toward
// A and walks the heels in, bridges into him to take the weight off the arms, and drives the near shoulder up into A's
// chest; A rides the bridge on the toes, drives his chest across and flattens him. The last 0.5 s ('Settle', frames 60 to
// 75) B lies flat on both shoulders and on both arms, and the pair is back on the hold.
// Lengths, windows, count and settle as moves/br_holdfall2/PetersonNearFall2.mjs; the keys are in _armbar.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung2 } from './_armbar.mjs';

const { keys, marks, keep } = rung2('double');

export default single({
  id: 'DoubleArmBarNearFall2', name: 'Double Arm Bar Near Fall 2 Points', side: 'R', from: 'ARMBAR_DOUBLE', to: 'ARMBAR_DOUBLE',
  window: { A: [0, 60], B: [0, 60] },
  count: { criteria: [[0, 75]], down: 'auto' },
  calm: { keep },   // B's beats (see _armbar.mjs)
  keys, marks,
});
