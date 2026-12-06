// Double Arm Bar Near Fall 4 Points (right): the third rung of the double arm bar's near-fall ladder, 1.0 s from
// ARMBAR_DOUBLE back to it. It adds one second of criteria. Tiring, B walks the heels in and bridges over the far
// shoulder, away from A, to roll off the arms; A walks the left toe out against the roll, squeezes the head and drives his
// weight across, and the arch gives out. The last 0.5 s ('Settle') B lies flat on both shoulders, spent.
// Lengths, windows, count and settle as moves/br_holdfall2/PetersonNearFall4.mjs; the keys are in _armbar.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung4 } from './_armbar.mjs';

const { keys, marks, keep } = rung4('double');

export default single({
  id: 'DoubleArmBarNearFall4', name: 'Double Arm Bar Near Fall 4 Points', side: 'R', from: 'ARMBAR_DOUBLE', to: 'ARMBAR_DOUBLE',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  calm: { keep },   // B's beats (see _armbar.mjs)
  keys, marks,
});
