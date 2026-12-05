// Shared poses and helpers of the spladle's completion path (br_spladle, 2026-12-04): the near-fall ladder in the spladle
// hold and the escapes from it.
//
// SPLADLE (moves/cradles/poses.mjs, SPLADLE_HOLD) is where moves/cradles/Spladle.mjs ends: B on the upper back with the
// head toward -x and the hips up against A's belly, the far (left) knee pulled up toward his left shoulder in A's arms,
// the near (right) leg laced by A's left leg; A on his right side curled round B's hips. A holds and scores (bottom: 'B'),
// as in the other ladders of the holds (moves/br_holdfall2/, moves/br_holdfall3/). Written right-handed; the left clips
// are their mirror images.
// The escapes start on the hold with the roles exchanged (SPLADLE_HELD: A on his back, B holding), like the escapes of the
// Peterson and the arm-bar holds.
import { D, O, rot180 } from '../../tools/dsl.mjs';
import { SPLADLE_HOLD, SPLADLE_HOLD_A, SPLADLE_HOLD_B, SPLADLE_KNEE, SPLADLE_THIGH } from '../cradles/poses.mjs';
import { W, onAt, thighPt, bodyPt, joints, toBody, toWorld } from '../br_peterson/poses.mjs';
export { D, O, rot180, W, onAt, thighPt, bodyPt, joints, toBody, toWorld, SPLADLE_HOLD, SPLADLE_HOLD_A, SPLADLE_HOLD_B, SPLADLE_KNEE, SPLADLE_THIGH };

/** The hold with the roles exchanged (escapes: A is held on his back, head toward +x; B holds, curled round A's hips). */
export const SPLADLE_HELD = [rot180(SPLADLE_HOLD_B), rot180(SPLADLE_HOLD_A)];
