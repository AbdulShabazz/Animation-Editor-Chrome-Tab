// Spladle Near Fall 4 Points (right): the third rung of the spladle's near-fall ladder, 1.0 s from SPLADLE back to it.
// It adds one second of criteria. Tiring, B reaches up with the left hand, pulls at A's wrist under the thigh and bridges
// once more; A squeezes the knee to the shoulder and the arch gives out. The last 0.5 s ('Settle') B lies flat on both
// shoulders, spent. Lengths, windows, count and settle as moves/br_holdfall2/PetersonNearFall4.mjs; the keys are in
// _spladle.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung4 } from './_spladle.mjs';

const { keys, marks, keep } = rung4();

export default single({
  id: 'SpladleNearFall4', name: 'Spladle Near Fall 4 Points', side: 'R', from: 'SPLADLE', to: 'SPLADLE',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  calm: { keep },   // B's beats (see _spladle.mjs)
  keys, marks,
});
