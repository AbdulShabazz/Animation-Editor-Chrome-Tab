// Shared poses of the tilt family. Right-handed: A starts on B's left side (referee's position, TOP).
// TILT_HOLD: B is turned past 45 degrees onto the left shoulder and lies across A's lap with the chest up and
// away; A sits on the hip behind B, chest on B's back, left hand holding B's near wrist on the stomach and
// the right arm hooked through the crotch around B's top (far) thigh.
import { P, D, O, mirror } from '../../tools/dsl.mjs';

export const GRIP_WRIST = O('hand_l', [0, 2, 2], { name: 'Left hand on the near wrist' });
export const GRIP_THIGH = O('calf_r', [2, 6, 4], { name: 'Right arm hooked around the far thigh' });

export const TH_B = P({ base: [-2, 6], yaw: 0, pel: [0, 0, 35], pitch: 82, twist: -140, spine: 14, head: 12, hyaw: 20,
  hL: [26, -10, 48], hR: [31, -9, 54], eR: [0, -0.4, 1],
  fL: [-66, -18, 12], fR: [-54, -8, 40], fpL: -30, fpR: -30, fyL: -80, fyR: -90, kL: [-0.4, -1, 0.2], kR: [-0.2, -0.7, 0.7] });
export const TH_A = P({ base: [-10, 40], yaw: -78, pel: [0, 0, 18], pitch: 15, spine: 30, head: -10, hyaw: 25,
  hL: GRIP_WRIST, hR: GRIP_THIGH,
  fL: [62, 16, 12], fR: [58, -14, 12], fpL: 10, fpR: 10, fyL: 30, fyR: -30, kL: [0.3, 1, 0.1], kR: [0.3, -1, 0.1] });
export const TILT_HOLD = [TH_A, TH_B];
// the same hold with B exposed to the other side (A has rolled under to B's right): mirror image of TILT_HOLD
export const GRIP_WRIST_REV = O('hand_r', [0, -2, 2], { name: 'Right hand on the far wrist' });
export const GRIP_THIGH_REV = O('calf_l', [2, -6, 4], { name: 'Left arm hooked around the near thigh' });
export const TH_A_REV = D(mirror(TH_A), { hL: GRIP_THIGH_REV, hR: GRIP_WRIST_REV });
export const TH_B_REV = mirror(TH_B);
export const TILT_HOLD_REV = [TH_A_REV, TH_B_REV];

/** World (pair space) point -> the [f, l, u] of a wrestler whose pose has this base and yaw (for planted feet). */
export const rel = (base, yaw, w) => {
  const c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180), dx = w[0] - base[0], dy = w[1] - base[1];
  return [+(dx * c + dy * s).toFixed(1), +(-dx * s + dy * c).toFixed(1), w[2]];
};
/** P / D with feet and numeric hands given in pair space: { wfL, wfR, whL, whR } are converted with the pose's base and yaw. */
export const DW = (p, o = {}) => {
  const q = { ...p, ...o };
  for (const k of ['fL', 'fR', 'hL', 'hR']) if (q['w' + k]) { q[k] = rel(q.base, q.yaw, q['w' + k]); delete q['w' + k]; }
  return q;
};

// ---- the roll into the hold, shared by the tilts that turn B toward A (each technique varies these with D)
// A sits to the hip beside B and steps the right leg through under B's hips
export const SIT_A = DW(P({ base: [-13, 33], yaw: -38, pel: [0, 0, 32], pitch: 54, spine: 24, head: -24, hyaw: 10, hL: GRIP_WRIST, hR: GRIP_THIGH,
  fpL: -40, fpR: -20, kL: [0.5, 0.9, 0], kR: [0.6, -0.3, 0.7] }), { wfL: [-22, 56, 12], wfR: [-20, 2, 12] });
// A's lap is under B
export const LAP_A = DW(D(TH_A, { base: [-14, 39], yaw: -62, pel: [0, 0, 20], pitch: 24, spine: 28 }), { wfL: [0, 10, 12], wfR: [-14, -14, 12] });
export const LEAN_A = D(TH_A, { pel: [-4, 0, 18], pitch: 2, spine: 24 });
export const SQZ_A = D(TH_A, { pitch: 17, spine: 32 });
// B tipped onto the near knee and shoulder, far hand still on the mat
export const ROLL_B1 = DW(P({ base: [16, 2], yaw: 0, pel: [0, 0, 36], pitch: 86, twist: -40, spine: 6, head: -24, hyaw: -30,
  fpL: -80, fpR: -80, kL: [1, 0.3, -0.8], kR: [0.4, -0.3, -1], eR: [-0.6, -0.6, 0.1] }),
  { whL: [26, 8, 21], whR: [68, -24, 10], wfL: [-30, 18, 11], wfR: [-26, -18, 14] });
// B on the side across the thighs, far hand off the mat
export const ROLL_B2 = D(TH_B, { base: [6, 4], pel: [0, 0, 38], pitch: 83, twist: -92, spine: 10, head: 0, hyaw: 10, hL: [24, -16, 38], hR: [48, -22, 46],
  fL: [-58, -8, 14], fR: [-52, -2, 30] });
// B over-rotated: back fully exposed
export const ROLL_B3 = D(TH_B, { pel: [0, 0, 37], twist: -146, head: 0, hR: [44, -30, 38], fR: [-56, -16, 34] });
// B kicking back toward the stomach
export const ROLL_B4 = D(TH_B, { twist: -120, spine: 8, head: 16, hR: [34, -14, 46] });
