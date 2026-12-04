// Double Arm Bar Near Fall 3 Points (right): the second rung of the double arm bar's near-fall ladder, 1.0 s from
// ARMBAR_DOUBLE back to it. It adds one second of criteria. Without a hand to frame with, B turns in and shrimps the hips
// away from A on the feet to make room under the back for the arms; A follows the hips, hooks the near thigh deeper and
// drives the chest across. The last 0.5 s ('Settle') B lies flat on both shoulders with both arms still behind him.
// Lengths, windows, count and settle as moves/br_holdfall2/PetersonNearFall3.mjs; the keys are in _armbar.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung3 } from './_armbar.mjs';

const { keys, marks, keep } = rung3('double');

export default single({
  id: 'DoubleArmBarNearFall3', name: 'Double Arm Bar Near Fall 3 Points', side: 'R', from: 'ARMBAR_DOUBLE', to: 'ARMBAR_DOUBLE',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  calm: { keep },   // B's beats (see _armbar.mjs)
  keys, marks,
});
