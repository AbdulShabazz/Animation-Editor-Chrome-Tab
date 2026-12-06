// Helpers of the tilt ladder (files that start with "_" are not specs). Right-handed, as Tilt.mjs: A sits on the hip at
// B's back (+y), the left hand on B's left wrist on the stomach, the right arm hooked around B's right (far) thigh; B lies
// across A's legs with the head toward +x. B's body frame is pair space moved to his base (yaw 0): his left side is -y,
// his right side (toward A) +y.
import { O } from '../../tools/dsl.mjs';
import { D, W, step, onBelly, TILT_END, TILT_PIN, TA_FL, TA_FR, TA_FL_POST } from './poses.mjs';

export const [TE_A, TE_B] = TILT_END;
export const [TP_A, TP_B] = TILT_PIN;
/** A as the turn leaves him, with the elbows free again (TILT_END fixes them to the swivels of that frame). */
export const TE_AX = D(TE_A, { eL: null, eR: null });
export { D, W, step, TA_FL, TA_FR, TA_FL_POST };

// A's grips: the wrist and the thigh as the turn leaves them (TILT_END), as the pin takes them (TILT_PIN), and in between
export const WRIST = off => O('hand_l', off, { name: 'Left hand on the near wrist' });
export const THIGH = off => O('calf_r', off, { name: 'Right arm hooked around the far thigh' });
export const WRIST_END = TE_A.hL, THIGH_END = TE_A.hR;
export const WRIST_SET = WRIST([0, 2, 3]), THIGH_SET = THIGH([2, 6, 5]);
// B's free (right) hand
export const FACE = O('head', [4, -8, -6], { name: 'Right hand pushing the face', blendOut: 1 });
export const CHIN = O('head', [6, -6, -8], { name: 'Right hand under the chin' });
export const SHOULDER = O('upperarm_l', [2, -6, 4], { name: 'Right hand on the shoulder' });

/** B from a pose of the tilt with `o`, the trapped left wrist placed on his stomach (it follows the torso): the offset from
 *  spine_02 turns with him from the hold (chest up and away, twist -140) to the pin (chest up, twist -176). */
export const bT = (from, o = {}, belly) => {
  const b = D(from, o), t = Math.max(0, Math.min(1, (b.twist + 140) / -36));
  b.hL = onBelly(b, belly || [6 - 8 * t, -8 + 15 * t, 8 + 6 * t].map(v => +v.toFixed(1)));
  return b;
};
/** A from the pin with the feet in pair space (the right foot stays where the step-through put it). */
export const aT = (from, o = {}, feet = {}) => W(from, o, { fR: TA_FR, ...feet });
