// Double Arm Bar Near Fall 3 Points (right): the second rung of the double arm bar's near-fall ladder, 1.0 s from
// ARMBAR_DOUBLE back to it. It adds one second of criteria. Without a hand to frame with, B turns in, walks the heels in and
// bridges into A, short ('Bridge', 2026-12-05), and shrimps the hips away from A on the feet as the arch comes down, to make
// room under the back for the arms; A rides the bridge, follows the hips, hooks the near thigh deeper and drives the chest across. The last 0.5 s ('Settle') B lies flat on both shoulders with both arms still behind him.
// Lengths, windows, count and settle as moves/br_holdfall2/PetersonNearFall3.mjs; the keys are in _armbar.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung3 } from './_armbar.mjs';
import { firstKey } from './poses.mjs';

// Start (2026-12-04, the starts of clips): B's first key leaves the hold slowly ('in' instead of 'out'), so that A's arm
// round the head, which follows B's neck, does not start with a step (the elbow moved 2.2 cm from frame 0 to 1 at 60 fps).
const { keys, marks, keep } = firstKey(rung3('double'), 'B', { ease: 'in' });

export default single({
  id: 'DoubleArmBarNearFall3', name: 'Double Arm Bar Near Fall 3 Points', side: 'R', from: 'ARMBAR_DOUBLE', to: 'ARMBAR_DOUBLE',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  calm: { keep },   // B's beats (see _armbar.mjs)
  keys, marks,
});
