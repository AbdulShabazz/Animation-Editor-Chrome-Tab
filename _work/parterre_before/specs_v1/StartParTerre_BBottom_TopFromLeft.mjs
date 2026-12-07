// Par terre start (freestyle and Greco-Roman), B on the bottom, top wrestler set from the LEFT: the ordered par terre
// position of UWW Article 44. Both stand on the line. A clears the centre to B's left side and waits standing. B walks
// past the centre, turns about, kneels and lies down on his stomach, arms stretched out to the front, legs to the back,
// hands and feet on the mat. A kneels at his left side on both knees and places both hands on his back. Both are
// motionless for the set (34 frames, 1.13 s), the whistle; then A covers the hips and B takes the defensive posture.
// Ends on PARTERRE (PT_A, PT_B). The keys, the poses and the frames are in _parterre.mjs.
import { single } from '../../tools/dsl.mjs';
import { pair } from './poses.mjs';
import { topKeys, bottomKeys, marks, FRAMES } from './_parterre.mjs';

export { topKeys, bottomKeys, marks, FRAMES };
/** The clip keys [[frame, poseA, poseB, options], ...]; the grips of the last key start afresh (it is PARTERRE itself). */
export const keys = pair(topKeys, bottomKeys);
keys[keys.length - 1][3].reseat = true;

export default single({
  id: 'StartParTerre_BBottom_TopFromLeft', name: 'Par terre start: B bottom, A top from the left, set and whistle', to: 'PARTERRE',
  calm: false,      // every key is a beat of the sequence: the turns keep keys of their own, the still spans stay still
  keys,
  marks,
});
