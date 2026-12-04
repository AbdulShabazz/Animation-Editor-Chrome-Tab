// Arm Bar Near Fall 3 Points (right): the second rung of the arm bar's near-fall ladder, 1.0 s from ARMBAR_NEAR back to it.
// It adds one second of criteria. B frames the free hand on A's hip and shrimps the hips away from him to make room under
// the back for the trapped arm; A follows the hips, hooks the near thigh deeper and drives the chest across, and the hips
// come back under him. The last 0.5 s ('Settle') B lies flat on both shoulders with the arm still behind him.
// Lengths, windows, count and settle as moves/br_holdfall2/PetersonNearFall3.mjs; the keys are in _armbar.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung3 } from './_armbar.mjs';

const { keys, marks, keep } = rung3('near');

export default single({
  id: 'ArmBarNearFall3', name: 'Arm Bar Near Fall 3 Points', side: 'R', from: 'ARMBAR_NEAR', to: 'ARMBAR_NEAR',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  calm: { keep },   // B's beats (see _armbar.mjs)
  keys, marks,
});
