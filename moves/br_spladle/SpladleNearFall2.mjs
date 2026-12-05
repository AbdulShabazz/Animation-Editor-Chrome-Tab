// Spladle Near Fall 2 Points (right): the first rung of the spladle's near-fall ladder, 2.5 s from SPLADLE back to it.
// Spladle Success (moves/cradles/Spladle.mjs) ends exactly on the hold: B on the upper back with the far (left) knee in
// A's arms and the near (right) leg laced by A's left leg. B fights the hold without leaving the near-fall criteria and
// without getting the leg out: he curls up toward the held leg and drives it straight to tear the knee
// out of A's arms, bridging on the shoulders; A rides it, pulls the knee back toward the shoulder and sinks his hips in.
// The last 0.5 s ('Settle', frames 60 to 75) B lies flat on both shoulders, and the pair is back on the hold.
// Lengths, windows, count and settle as moves/br_holdfall2/PetersonNearFall2.mjs; the keys are in _spladle.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung2 } from './_spladle.mjs';

const { keys, marks, keep } = rung2();

export default single({
  id: 'SpladleNearFall2', name: 'Spladle Near Fall 2 Points', side: 'R', from: 'SPLADLE', to: 'SPLADLE',
  window: { A: [0, 60], B: [0, 60] },
  count: { criteria: [[0, 75]], down: 'auto' },
  calm: { keep },   // B's beats (see _spladle.mjs)
  keys, marks,
});
