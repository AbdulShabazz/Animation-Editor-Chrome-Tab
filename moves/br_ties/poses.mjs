// Poses and helpers of the tie hold clips (family br_ties: Pummeling Series and Wrist Tie Series).
// Same conventions as tools/poses_base.mjs and moves/ties/poses.mjs: pair space x forward (A's corner toward B's),
// y = A's left, z up; cm at 178 cm.
import { O, rot180, mirror } from '../../tools/dsl.mjs';
import { OU_A } from '../ties/poses.mjs';

const swapLR = s => s.replace(/\b(Left|Right|left|right)\b/g, m => ({ Left: 'Right', Right: 'Left', left: 'right', right: 'left' })[m]);
/** Left-right mirror image of a pose, with the names of its grips mirrored too. */
export const mirrorN = p => {
  const q = mirror(p);
  for (const k of ['hL', 'hR']) if (q[k] && q[k].on && q[k].name) q[k] = { ...q[k], name: swapLR(q[k].name) };
  q.yaw = q.yaw === 0 ? 0 : q.yaw;                       // no negative zero
  return q;
};
/** The opponent's pose from a pose written for the A place (B stands in the same position seen from the other side). */
export const asB = p => { const q = rot180(p); q.yaw = ((q.yaw % 360) + 360) % 360; return q; };

// ---------------------------------------------------------------- OVER-UNDER, LEFT (the over-under after one exchange)
// The mirror image of OVER_UNDER (moves/ties/poses.mjs): chest to chest, each wrestler has the LEFT arm under the
// opponent's right arm (hand on the shoulder blade) and the RIGHT arm over the opponent's left arm (hand on the elbow).
// The heads are on the other side (each on its own left) and the stance is switched: right foot leading, left foot back.
export const OUL_A = mirrorN(OU_A);
export const OUL_B = asB(OUL_A);
export const OVER_UNDER_LEFT = [OUL_A, OUL_B];

// Grips of the pummel while the arms change places (written for the A place). The exact grips of OVER_UNDER and
// OVER_UNDER_LEFT are taken again on the last key of each half: a different offset starts a new grip, so the hand is
// placed afresh on the position's own spot.
export const PUMMEL_GRIPS = {
  overL: OU_A.hL,
  // the underhook slid down to the lat while the chests come apart
  shallowR: O('spine_03', [-7, -23, 0], { name: 'Right underhook, shallow on the lat' }),
  shallowL: O('spine_03', [-7, 23, 0], { name: 'Left underhook, shallow on the lat' }),
  // after the swim: the new underhook and the new overhook
  underL1: O('spine_03', [8, 18, -1], { name: 'Left underhook' }),
  overR1: O('lowerarm_l', [0, 0, 2], { name: 'Right overhook, hand on the elbow' }),
};
