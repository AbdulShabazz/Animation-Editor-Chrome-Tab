// Referee's position start (folkstyle), A on the bottom, top wrestler set from the LEFT: the left-corner wrestler (A)
// walks to the centre, turns, kneels and settles on hands and knees. The right-corner wrestler (B) walks in to A's
// left side and kneels: chest on the back first (A holds the base still), then the right arm around the waist with the
// palm on the navel, finally the left hand on A's left elbow. The same sequence as the B-bottom start with the roles exchanged.
// Calmed 2026-12-03 through the keys of StartTopDown_BBottom_TopFromLeft (see there).
import { single } from '../../tools/dsl.mjs';
import { state } from '../../tools/poses_base.mjs';
import { pair, swapRoles } from './poses.mjs';
import { bottomApproach, bottomReact, topKeys, marks, FRAMES } from './StartTopDown_BBottom_TopFromLeft.mjs';

const END = state('TOP', true);                                           // [A on hands and knees, B on top at A's left side]
const keys = swapRoles(pair(topKeys, [...bottomApproach, ...bottomReact]))
  .map(([f, a, b, o]) => (f >= FRAMES.set ? [f, END[0], END[1], o] : [f, a, b, o]));

export default single({
  id: 'StartTopDown_ABottom_TopFromLeft', name: 'Top / down start: A bottom, B top from the left',
  keys,
  marks,
});
