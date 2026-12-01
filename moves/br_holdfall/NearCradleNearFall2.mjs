// Near Cradle Near Fall 2 Points (no side): the first rung of the near-cradle ladder, 2.5 s from the end of Near Cradle
// Success (CRADLE_HOLD) to the near-cradle pin (CRADLE_PIN). B fights inside the near-fall criteria: he turns in driving A's
// shoulder away, bridges on the free (right) foot, kicks the hooked leg straight and posts the left elbow, pushes A's face and
// bucks, each effort weaker; A rides each one and rocks him back. The last 0.5 s ('Settle') B lies with both shoulders held
// to the mat and the pair arrives on the pin.
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md); the keys are in _cradle.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung2 } from './_cradle.mjs';

const { keys, marks } = rung2('near');

export default single({
  id: 'NearCradleNearFall2', name: 'Near Cradle Near Fall 2 Points', from: 'CRADLE_HOLD', to: 'CRADLE_PIN',
  window: { A: [0, 60], B: [0, 60] },
  count: { criteria: [[0, 75]], down: 'auto' },
  keys, marks,
});
