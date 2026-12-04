// Arm Bar Near Fall 4 Points (right): the third rung of the arm bar's near-fall ladder, 1.0 s from ARMBAR_NEAR back to it.
// It adds one second of criteria. Tiring, B tries the other way: heels in and a bridge over the barred shoulder, away from
// A, to roll toward the trapped arm, the free hand pushing A's hip; A walks the left toe out against the roll, squeezes the
// head and drives his weight across, and the arch gives out. The last 0.5 s ('Settle') B lies flat on both shoulders, spent.
// Lengths, windows, count and settle as moves/br_holdfall2/PetersonNearFall4.mjs; the keys are in _armbar.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung4 } from './_armbar.mjs';

const { keys, marks, keep } = rung4('near');

export default single({
  id: 'ArmBarNearFall4', name: 'Arm Bar Near Fall 4 Points', side: 'R', from: 'ARMBAR_NEAR', to: 'ARMBAR_NEAR',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  calm: { keep },   // B's beats (see _armbar.mjs)
  keys, marks,
});
