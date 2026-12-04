// Referee's position start (folkstyle), A on the bottom, top wrestler set from the RIGHT: the left-corner wrestler (A)
// walks to the centre, turns, kneels and settles on hands and knees. The right-corner wrestler (B) walks in to A's
// right side and kneels: chest on the back first (A holds the base still), then the LEFT arm around the waist with the
// palm on the navel, finally the RIGHT hand on A's right elbow. The B-bottom right-side start with the roles exchanged.
// Calmed 2026-12-03 through the keys of StartTopDown_BBottom_TopFromLeft (see there).
import { single } from '../../tools/dsl.mjs';
import { pair, swapRoles, TOP_RIGHT_SIDE_SWAP } from './poses.mjs';
import { FRAMES } from './StartTopDown_BBottom_TopFromLeft.mjs';
import { topKeysRight, bottomKeysRight, marks } from './StartTopDown_BBottom_TopFromRight.mjs';

const END = TOP_RIGHT_SIDE_SWAP;                                          // [A on hands and knees, B on top at A's right side]
const keys = swapRoles(pair(topKeysRight, bottomKeysRight))
  .map(([f, a, b, o]) => (f >= FRAMES.set ? [f, END[0], END[1], o] : [f, a, b, o]));

export default single({
  id: 'StartTopDown_ABottom_TopFromRight', name: 'Top / down start: A bottom, B top from the right',
  keys,
  marks,
});
