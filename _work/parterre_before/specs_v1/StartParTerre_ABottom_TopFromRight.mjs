// Par terre start (freestyle and Greco-Roman), A on the bottom, top wrestler set from the RIGHT: the mirror image of
// StartParTerre_ABottom_TopFromLeft, i.e. StartParTerre_BBottom_TopFromRight with the roles exchanged. B clears the centre
// to A's right side and waits standing; A walks past the centre, turns about, kneels and lies down on his stomach; B
// kneels at his right side and places both hands on his back. The set, the whistle; then B covers the hips.
// Ends on PARTERRE with the roles exchanged, mirror image: [rot180(mirror(PT_B)), rot180(mirror(PT_A))].
import { single } from '../../tools/dsl.mjs';
import { swapRoles } from './poses.mjs';
import { keys as base, marks, FRAMES } from './StartParTerre_BBottom_TopFromRight.mjs';

export { marks, FRAMES };
export const keys = swapRoles(base);
keys[keys.length - 1][3].reseat = true;      // the grips of the last key start afresh (it is the position itself)

export default single({
  id: 'StartParTerre_ABottom_TopFromRight', name: 'Par terre start: A bottom, B top from the right, set and whistle', to: 'PARTERRE (A bottom) (mirror image)',
  calm: false,
  keys,
  marks,
});
