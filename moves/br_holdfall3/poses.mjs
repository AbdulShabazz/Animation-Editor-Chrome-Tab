// Shared poses and helpers of the near-fall ladders of the arm-bar holds (br_holdfall3, 2026-12-04).
//
// The holds are those of moves/br_esc_armbar/poses.mjs, where the turns now end (moves/pins/ArmBar.mjs, DoubleArmBar.mjs):
//   ARMBAR_NEAR    NEARFALL with B's left arm, the one barred in the ride, folded behind his back, the hand under the small
//                  of the back and held there by both weights; B's right hand is free.
//   ARMBAR_DOUBLE  NEARFALL with both of B's arms folded behind his back, elbows out; B has no hand to post or push with.
// A is the wrestler who turned B and now scores (the library convention, as in moves/br_holdfall2/): he lies chest to
// chest across B from B's right side (+y), the left arm around the head, the right hand in the crotch, the toes planted;
// B is on his back with the head toward +x (bottom: 'B'). The rungs, the falls and the escapes of the Near / Double Arm
// Bar Series start and end on the hold, so they chain exactly.
//
// B never gets a barred arm out in a rung: every effort (a bridge to unweight it, a turn in, a shrimp, a bridge over the
// barred shoulder) is ridden out and the arm stays folded behind him. bar() carries the barred hand with the small of the
// back: it rises with the hips in a bridge and with the side of the back that turns up, and it moves with the pelvis.
import { D, O } from '../../tools/dsl.mjs';
import { PA, PB } from '../../tools/poses_base.mjs';
import { M, step, PA_FL, PA_FR, B_HEELS, FALL_END, PRESS_A, FLAT_B } from '../br_nearpin/poses.mjs';
import { ARMBAR_NEAR, ARMBAR_DOUBLE, ABN_A, ABN_B, ABD_A, ABD_B } from '../br_esc_armbar/poses.mjs';
export { D, O, M, step, PA, PB, PA_FL, PA_FR, B_HEELS, FALL_END, PRESS_A, FLAT_B, ARMBAR_NEAR, ARMBAR_DOUBLE, ABN_A, ABN_B, ABD_A, ABD_B };

/**
 * The barred hand(s) for a body of B with this pelvis offset [f, l, h] and twist (180 flat on the back; less is turned in
 * toward A, the left side up). `side` 'L' (the near bar) or 'LR' (both). The hand stays under the small of the back:
 * it moves with the pelvis, rises 0.8 cm for every cm the hips come up (a bridge), and the hand of the side that turns
 * up rises with it (0.12 cm per degree). On the side that turns down the hand keeps its height and the elbow points
 * straight out along the mat instead of out and down, so the elbow is not pressed into the mat.
 */
export function bar(side, pel = [0, 0, 16], twist = 180, slide = [0, 0]) {
  const [f, l, h] = pel, up = Math.max(0, (h - 16) * 0.8), turn = (180 - twist) * 0.12;
  const at = (x, y, z, s) => [+(x + f + slide[0]).toFixed(1), +(y + l + slide[1] * s).toFixed(1), +(z + up + Math.max(0, s * turn)).toFixed(1)];
  const pole = (e, s) => (s * turn < 0 ? [e[0], e[1], Math.max(0, e[2])] : e);
  if (side === 'L') return { hL: at(ABN_B.hL[0], ABN_B.hL[1], ABN_B.hL[2], 1), eL: pole(ABN_B.eL, 1) };
  return { hL: at(ABD_B.hL[0], ABD_B.hL[1], ABD_B.hL[2], 1), eL: pole(ABD_B.eL, 1), hR: at(ABD_B.hR[0], ABD_B.hR[1], ABD_B.hR[2], -1), eR: pole(ABD_B.eR, -1) };
}

/** The two holds as the ladder builder (_armbar.mjs) uses them: the pose pair, the barred side and B's free hand. */
export const HOLDS = {
  near: { hold: ARMBAR_NEAR, side: 'L', free: true },
  double: { hold: ARMBAR_DOUBLE, side: 'LR', free: false },
};
