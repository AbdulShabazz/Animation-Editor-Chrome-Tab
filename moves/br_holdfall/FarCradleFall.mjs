// Far Cradle Fall (no side): the fall from the far-side cradle. From the pin B makes a last push at A's face and a weak
// bridge; A sinks and the arch collapses: both shoulders are held ('Fall') for the 1 s count while B's legs scrape and his
// arms run out of answers ('Whistle', 1 s later). A unlocks head and knee ('Release'), pushes up and kneels at B's side;
// B's leg drops and he lies flat, spent (CRADLE_FALL_END).
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md); the keys are in _cradle.mjs.
import { single } from '../../tools/dsl.mjs';
import { fall } from './_cradle.mjs';

const { keys, marks } = fall('far');

export default single({
  id: 'FarCradleFall', name: 'Far Cradle Fall', from: 'CRADLE_PIN_FAR', to: 'CRADLE_FALL_END',
  count: { criteria: [[0, 78]], down: 'auto' },
  keys, marks,
});
