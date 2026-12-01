// Far Cradle Near Fall 3 Points (no side): the second rung of the far-cradle ladder, 1.0 s from CRADLE_PIN_FAR back to it. B
// frames the right forearm across A's neck, turns in and shrimps the hips away from A on the free foot; A follows the hips,
// walks the left toe in and hooks the knee deeper. The last 0.5 s B settles flat on both shoulders.
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md); the keys are in _cradle.mjs.
import { single } from '../../tools/dsl.mjs';
import { rung3 } from './_cradle.mjs';

const { keys, marks } = rung3('far');

export default single({
  id: 'FarCradleNearFall3', name: 'Far Cradle Near Fall 3 Points', from: 'CRADLE_PIN_FAR', to: 'CRADLE_PIN_FAR',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys, marks,
});
