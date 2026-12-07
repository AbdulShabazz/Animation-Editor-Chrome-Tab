// Par terre start (freestyle and Greco-Roman), A on the bottom, top wrestler set from the LEFT: the ordered par terre
// position of UWW Article 44 with the roles exchanged. B clears the centre to A's left side and waits standing. A walks
// past the centre, turns about, kneels and lies down on his stomach, arms stretched out to the front. B kneels at his
// left side on both knees and places both hands on his back. The set, the whistle; then B covers the hips and A takes
// the defensive posture. The same clip as StartParTerre_BBottom_TopFromLeft with the roles exchanged.
// Ends on PARTERRE with the roles exchanged: [rot180(PT_B), rot180(PT_A)].
import { single } from '../../tools/dsl.mjs';
import { swapRoles } from './poses.mjs';
import { keys as base, marks, FRAMES } from './StartParTerre_BBottom_TopFromLeft.mjs';

export { marks, FRAMES };
export const keys = swapRoles(base);
keys[keys.length - 1][3].reseat = true;      // the grips of the last key start afresh (it is the position itself)

export default single({
  id: 'StartParTerre_ABottom_TopFromLeft', name: 'Par terre start: A bottom, B top from the left, set and whistle', to: 'PARTERRE (A bottom)',
  calm: false,
  keys,
  marks,
});
