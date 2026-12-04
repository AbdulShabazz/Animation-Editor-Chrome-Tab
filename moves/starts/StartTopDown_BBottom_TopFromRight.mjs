// Referee's position start (folkstyle), B on the bottom, top wrestler set from the RIGHT: B walks to the centre, turns,
// kneels and sets on hands and knees exactly as in the left-side start, then holds the base still. A walks in to B's
// right side and kneels on the left knee: chest on the back first, then the LEFT arm around the waist with the palm on
// the navel, finally the RIGHT hand on B's right elbow (the mirror image of the left-side set). Ends on TOP_RIGHT_SIDE.
// Calmed 2026-12-03 through the keys of StartTopDown_BBottom_TopFromLeft (see there).
import { single, mirror } from '../../tools/dsl.mjs';
import { OB } from '../../tools/poses_base.mjs';
import { pair, TOP_RIGHT_SIDE } from './poses.mjs';
import { bottomApproach, bottomReact, topKeys, marks, FRAMES } from './StartTopDown_BBottom_TopFromLeft.mjs';

const mirrored = list => list.map(([f, p, ease]) => [f, mirror(p), ease]);
// the last two keys (set, end) are the position itself
const endOn = (list, pose) => list.map(k => (k[0] >= FRAMES.set ? [k[0], pose, k[2]] : k));

/** A: the left-side top wrestler's keys mirrored to B's right side. */
export const topKeysRight = endOn(mirrored(topKeys), TOP_RIGHT_SIDE[0]);
/** B: the same approach and the same still hold under the top wrestler (mirrored, then the position itself). */
export const bottomKeysRight = [...bottomApproach, ...endOn(mirrored(bottomReact), OB)];
export { marks };

export default single({
  id: 'StartTopDown_BBottom_TopFromRight', name: 'Top / down start: B bottom, A top from the right',
  keys: pair(topKeysRight, bottomKeysRight),
  marks,
});
