// Par terre start (freestyle and Greco-Roman), B on the bottom, top wrestler set from the RIGHT: the mirror image of
// StartParTerre_BBottom_TopFromLeft (UWW Article 44, "Ordering of parterre position"). A clears the centre to B's right
// side and waits standing; B walks past the centre, turns about, kneels and lies down on his stomach, arms stretched
// out to the front; A kneels at his right side on both knees and places both hands on his back. The set, the whistle;
// then A covers the hips and B takes the defensive posture. Ends on PARTERRE (mirror image): [mirror(PT_A), mirror(PT_B)],
// the first frame of S_PARTERRE_Mirror.
import { single, mirror } from '../../tools/dsl.mjs';
import { pair } from './poses.mjs';
import { topKeys, bottomKeys, marks, FRAMES } from './_parterre.mjs';

const mirrored = list => list.map(([f, p, ease]) => [f, mirror(p), ease]);
/** A: the left-side top wrestler's keys mirrored to B's right side. */
export const topKeysRight = mirrored(topKeys);
/** B: the same approach, mirrored, so that he lies on the mirror image of the position. */
export const bottomKeysRight = mirrored(bottomKeys);
export { marks, FRAMES };
/** The clip keys; the grips of the last key start afresh (it is the mirror image of PARTERRE itself). */
export const keys = pair(topKeysRight, bottomKeysRight);
keys[keys.length - 1][3].reseat = true;

export default single({
  id: 'StartParTerre_BBottom_TopFromRight', name: 'Par terre start: B bottom, A top from the right, set and whistle', to: 'PARTERRE (mirror image)',
  calm: false,      // as the left-side start: every key is a beat of the sequence
  keys,
  marks,
});
