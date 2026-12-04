// Far Cradle Near Fall 4 Points (no side): the third rung of the far-cradle ladder, 1.0 s from CRADLE_PIN_FAR back to it.
// Tiring, B tries the other way: he drives off the planted free foot and arches over the far (left) shoulder to roll away
// from A; A goes up with it, squeezes head and knee and drives his weight across, and the arch gives out. The last 0.5 s
// B settles flat on both shoulders, spent.
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md); the keys are in _cradle.mjs.
// Calmed 2026-12-03 (the free foot's half step in and back, A's extra key in the settle and B's breathing key are taken
// out; see thin() in poses.mjs).
import { single } from '../../tools/dsl.mjs';
import { rung4, SIDES } from './_cradle.mjs';
import { thin } from './poses.mjs';

const s = SIDES.far, F0 = { [s.free]: s.pin[1][s.free] };
const r = rung4('far');
const keys = thin(r.keys, { A: { drop: [18] }, B: { drop: [21], set: { 2: F0, 6: F0 } } }), marks = r.marks;

export default single({
  id: 'FarCradleNearFall4', name: 'Far Cradle Near Fall 4 Points', from: 'CRADLE_PIN_FAR', to: 'CRADLE_PIN_FAR',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  keys, marks,
});
