// Near Cradle Near Fall 2 Points (no side): the first rung of the near-cradle ladder, 2.5 s from the end of Near Cradle
// Success (CRADLE_HOLD) to the near-cradle pin (CRADLE_PIN). B fights inside the near-fall criteria: he turns in driving A's
// shoulder away and bridges on the free (right) foot, kicks the hooked leg straight and posts the left elbow, turns in
// again and bucks; A rides each effort and rocks him back. The last 0.5 s ('Settle') B lies with both shoulders held to
// the mat and the pair arrives on the pin.
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md); the keys are in _cradle.mjs.
// Calmed 2026-12-03 (the weaker turn after the buck, B's breathing key and A's right toe walked out and back are taken
// out; the feet stay planted; see thin() in poses.mjs and CALM of tools/dsl.mjs. The turn-in before the buck stays: without
// it A's arm passes through B's head).
import { single } from '../../tools/dsl.mjs';
import { rung2, SIDES } from './_cradle.mjs';
import { thin } from './poses.mjs';

const s = SIDES.near, FR = { fR: s.pin[0].fR }, F0 = { [s.free]: s.pin[1][s.free] };
const r = rung2('near');
const keys = thin(r.keys, {
  A: { drop: [20, 32, 54], set: { 25: FR, 40: FR, 47: FR } },
  B: { drop: [50, 67], set: { 11: F0, 43: F0 } },
}), marks = r.marks;

export default single({
  id: 'NearCradleNearFall2', name: 'Near Cradle Near Fall 2 Points', from: 'CRADLE_HOLD', to: 'CRADLE_PIN',
  window: { A: [0, 60], B: [0, 60] },
  count: { criteria: [[0, 75]], down: 'auto' },
  keys, marks,
});
