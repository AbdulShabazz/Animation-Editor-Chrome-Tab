// Arm Bar Near Fall 2 Points (right): the first rung of the arm bar's near-fall ladder, 2.5 s from ARMBAR_NEAR back to it.
// Arm Bar Success (moves/pins/ArmBar.mjs, played by ArmBarLate) ends exactly on the hold, B on his back with the near arm
// still folded behind him. B fights the hold without leaving the near-fall criteria and without getting the arm out: he
// turns in toward A with the free hand on A's hip and walks the heels in, bridges into A to take the weight off the trapped
// arm, and turns in on the near shoulder, pushing A's hip away; A rides the bridge on the toes, drives his chest across and flattens him. The last
// 0.5 s ('Settle', frames 60 to 75) B lies flat on both shoulders and on the arm, and the pair is back on the hold.
// Lengths, windows, count and settle as moves/br_holdfall2/PetersonNearFall2.mjs; the keys are in _armbar.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung2 } from './_armbar.mjs';

const { keys, marks, keep } = rung2('near');

export default single({
  id: 'ArmBarNearFall2', name: 'Arm Bar Near Fall 2 Points', side: 'R', from: 'ARMBAR_NEAR', to: 'ARMBAR_NEAR',
  window: { A: [0, 60], B: [0, 60] },
  count: { criteria: [[0, 75]], down: 'auto' },
  calm: { keep },   // B's beats (see _armbar.mjs)
  keys, marks,
});
