// Far Cradle Near Fall 4 Points (no side): the third rung of the far-cradle ladder, 1.0 s from CRADLE_PIN_FAR back to it.
// Tiring, B tries the other way: he drives off the planted free foot and arches over the far (left) shoulder to roll away
// from A; A goes up with it, squeezes head and knee and drives his weight across, and the arch gives out. The last 0.5 s
// B settles flat on both shoulders, spent.
// Windows and count states: frames of this file (30 per second; tools/BRANCH_AUTHORING.md); the keys are in _cradle.mjs.
// Calmed 2026-12-03 (the free foot's half step in and back, A's extra key in the settle and B's breathing key are taken
// out; see thin() in poses.mjs).
import { single } from '../../tools/dsl.mjs';
import { rung4, SIDES } from './_cradle.mjs';
import { thin, D } from './poses.mjs';

const s = SIDES.far, F0 = { [s.free]: s.pin[1][s.free] };
const r = rung4('far');
// 2026-12-04, the first frames: B's first key (the heel and the turn away) comes on frame 3, not 2, the hand a little less
// far, and A's first key starts from rest.
// 2026-12-05: B's key 6, the arch, is back and kept from the thinning (calm.keep): CALM had dropped it and the key was then
// left out here, so the hips stopped at the heel drive (4 cm) while the mark 'Bridge' stayed on frame 6. The free foot stays
// planted on it (no half step in).
const REST = [0.42, 0, 0.75, 0.75];
const thinned = thin(r.keys, { A: { drop: [18] }, B: { drop: [21], set: { 2: F0, 6: F0 } } }), k2 = thinned.find(k => k[0] === 2);
const keys = thinned.flatMap(k => (k[0] === 2 ? [] : k[0] === 3 ? [[3, k[1], null, { ...k[3], ease: REST }], [3, null, D(k2[2], { hL: [41, -45, 10.5] }), k2[3]]] : [k]));
// 'Bridge' on frame 4, not 6: the far cradle's arch is lower (30 against 33), so the hips are within 1 cm of its top 4 frames
// (60 fps) before the arch key (2026-12-05: the mark is on the first frame on which they are)
const marks = r.marks.map(m => (m[1] === 'Bridge' ? [4, m[1], m[2]] : m));

export default single({
  id: 'FarCradleNearFall4', name: 'Far Cradle Near Fall 4 Points', from: 'CRADLE_PIN_FAR', to: 'CRADLE_PIN_FAR',
  window: { A: [0, 15], B: [0, 15] },
  count: { criteria: [[0, 30]], down: 'auto' },
  calm: { keep: [3, 6] },   // the heel drive and the arch ('Bridge')
  keys, marks,
});
