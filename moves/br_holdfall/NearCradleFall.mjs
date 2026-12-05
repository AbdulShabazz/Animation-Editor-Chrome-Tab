// Near Cradle Fall (no side): the fall from the near-side cradle. From the pin B makes a last push at A's face and a weak
// bridge on the planted free foot; A sinks and the arch collapses: both shoulders are held ('Fall') for the 1 s count
// ('Whistle', 1 s later), both still. A unlocks head and knee ('Release'), pushes up and kneels at B's side in one step;
// B's leg drops and he lies flat, spent (CRADLE_FALL_END).
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md); the keys are in _cradle.mjs.
// Calmed 2026-12-03 (B's leg kicks and slides during the count, A's feet walked out wide and the extra settle keys are
// taken out: the count is held still, each of A's feet takes one step to kneel up; see thin() in poses.mjs).
import { single } from '../../tools/dsl.mjs';
import { fall, SIDES } from './_cradle.mjs';
import { thin, W, CA_FL, CA_FR, CRADLE_FALL_END } from './poses.mjs';

const s = SIDES.near, [FE_A, FE_B] = CRADLE_FALL_END, F0 = { [s.free]: s.pin[1][s.free] }, FEET = { fL: s.pin[0].fL, fR: s.pin[0].fR };
const REST = [0.42, 0, 0.75, 0.75];                                            // B's first key (2026-12-04): from rest, running on into the bridge
const r = fall('near'), at15 = r.keys.find(k => k[0] === 15);
// A pushes up off the mat with the feet still where the cradle had them, then kneels up at B's side (both feet at once)
const PUSH = W(FE_A, { pel: [0, 0, 38], pitch: 50, spine: 18, head: -30, hL: [40, 18, 30], hR: [40, -18, 30] }, { fR: CA_FR, fL: CA_FL });
const KNEES = W(FE_A, { pel: [0, 0, 44], pitch: 24, spine: 16, head: -24, hL: [24, 17, 44], hR: [24, -17, 44] }, { fR: [-2, 106, 12], fL: [24, 112, 12] });
const keys = thin(r.keys, {
  A: { drop: [22, 30, 39], set: { 45: () => at15[1], 49: FEET, 56: () => PUSH, 62: () => KNEES, 69: () => FE_A } },
  B: { drop: [22, 30, 38, 62], set: { 8: F0, 45: () => at15[2] } },
  add: [[66, null, FE_B]],
}).map(k => (k[0] === 3 ? [k[0], k[1], k[2], { ...k[3], ease: REST }] : k)), marks = r.marks;

export default single({
  id: 'NearCradleFall', name: 'Near Cradle Fall', from: 'CRADLE_PIN', to: 'CRADLE_FALL_END',
  count: { criteria: [[0, 78]], down: 'auto' },
  keys, marks,
});
