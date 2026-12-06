// Spladle Near Fall 3 Points (right): the second rung of the spladle's near-fall ladder, 1.0 s from SPLADLE back to it.
// It adds one second of criteria. B turns toward the laced (right) leg, kicks it straight to free it and bridges off its
// heel, short ('Bridge', 2026-12-05); A's left leg goes with it, he rides the bridge, re-tightens the lace and pulls the leg
// back in. The last 0.5 s ('Settle') B lies flat on both shoulders.
// Lengths, windows, count and settle as moves/br_holdfall2/PetersonNearFall3.mjs; the keys are in _spladle.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung3 } from './_spladle.mjs';

const { keys, marks, keep } = rung3();

export default single({
  id: 'SpladleNearFall3', name: 'Spladle Near Fall 3 Points', side: 'R', from: 'SPLADLE', to: 'SPLADLE',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  calm: { keep },   // B's beats (see _spladle.mjs)
  keys, marks,
});
