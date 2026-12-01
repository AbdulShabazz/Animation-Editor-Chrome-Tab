// Near Cradle Near Fall 4 Points (no side): the third rung of the near-cradle ladder, 1.0 s from CRADLE_PIN back to it.
// Tiring, B drives off the free foot and arches over the far (left) shoulder to roll away from A; A goes up with it,
// squeezes and drives his weight across, and the arch gives out. The last 0.5 s B settles flat on both shoulders, spent.
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md); the keys are in _cradle.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung4 } from './_cradle.mjs';

const { keys, marks } = rung4('near');

export default single({
  id: 'NearCradleNearFall4', name: 'Near Cradle Near Fall 4 Points', from: 'CRADLE_PIN', to: 'CRADLE_PIN',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys, marks,
});
