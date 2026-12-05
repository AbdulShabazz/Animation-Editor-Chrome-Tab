// Shared helpers of the family br_sweep (foot sweeps from the open stance, NEUTRAL). Same conventions as
// tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up; cm at 178 cm height;
// right-handed (A's right foot sweeps B's lead, left, foot). This family defines no position of its own: every clip
// starts on NEUTRAL and ends on one of the game's positions.
import { O } from '../../tools/dsl.mjs';
import { W } from '../trips/poses.mjs';

// W(o, w) writes a pose with the limbs of `w` in pair space (fL, fR ankles; hL, hR wrists or O(...); kL, kR, eL, eR
// directions; fwL, fwR foot yaw on the mat, 0 points to +x), so a planted foot keeps the same numbers on every key.
export { W, O };

// Mat marks of the ankles (pair space) in NEUTRAL, and of A's ankles in TOP (OA).
export const AL0 = [-54, 17, 14], AR0 = [-84, -17, 14], BL0 = [54, -17, 14], BR0 = [84, 17, 14];
export const OAL = [7.08, 47.66, 14], OAR = [-41.9, 24.83, 11];
// The yaw of those feet on the mat (pair space): NEUTRAL has the feet 12 degrees out, OA the left foot 25 degrees out.
export const FW = { AL: 12, AR: -12, BL: 192, BR: 168, OAL: 11, OAR: -26 };

const RAD = Math.PI / 180, BALL = [9.416, 11.137];   // the ball of the foot below and ahead of the ankle (rig, cm)
/**
 * The ankle of a foot that stays on its mark with the heel raised: `mark` is the ankle of the flat foot (pair space),
 * `fw` the yaw of the foot on the mat and `fp` the foot pitch of the pose (negative lifts the heel). The ball of the foot
 * stays where the flat foot has it, so the foot does not slide and counts as planted (tools/steps.mjs measures the ball).
 * Give the same `fp` to the pose (fpL / fpR).
 */
export const heel = (mark, fw, fp) => {
  const t = -fp * RAD, f = BALL[1] * (1 - Math.cos(t)) + BALL[0] * Math.sin(t), u = -BALL[0] * (1 - Math.cos(t)) + BALL[1] * Math.sin(t);
  return [+(mark[0] + f * Math.cos(fw * RAD)).toFixed(2), +(mark[1] + f * Math.sin(fw * RAD)).toFixed(2), +(mark[2] + u).toFixed(2)];
};
