// Shared poses of the leg-attack family (right-handed: every attack is on B's left leg, the leg on A's right).
// W() writes a pose in pair space, so a planted foot keeps the same numbers from key to key.
import { P, O } from '../../tools/dsl.mjs';

const RAD = Math.PI / 180;
const into = (yaw, at, v, u) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), dx = v[0] - at[0], dy = v[1] - at[1];
  return [+(dx * c + dy * s).toFixed(2), +(-dx * s + dy * c).toFixed(2), v[2] ?? u];
};
const out = (yaw, at, v) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [+(at[0] + v[0] * c - v[1] * s).toFixed(2), +(at[1] + v[0] * s + v[1] * c).toFixed(2), v[2]];
};
/**
 * Pose from a description in pair space (x toward B's corner, y = A's left, z up).
 *   at: [x, y, pelvis height]     wfL, wfR: ankle [x, y, u = 14]     whL, whR: wrist [x, y, z]
 * Every other field is the same as in P(): hL / hR (body frame or O(...)), yaw, pitch, kL, eL, ...
 */
export function W(o) {
  const { at, wfL, wfR, whL, whR, ...rest } = o, yaw = o.yaw ?? 0, q = { ...rest, base: [at[0], at[1]], pel: [0, 0, at[2]] };
  if (wfL) q.fL = into(yaw, at, wfL, 14);
  if (wfR) q.fR = into(yaw, at, wfR, 14);
  if (whL) q.hL = into(yaw, at, whL, 0);
  if (whR) q.hR = into(yaw, at, whR, 0);
  return P(q);
}
/** Pair-space description of a library pose (the inverse of W), to vary it with spreads: W({ ...toW(NA), at: [...] }). */
export function toW(p) {
  const { base, pel, fL, fR, ...rest } = p, [x, y] = out(p.yaw, base, [pel[0], pel[1], 0]), at = [x, y, pel[2]];
  return { ...rest, at, wfL: out(p.yaw, base, fL), wfR: out(p.yaw, base, fR) };
}

// The end of a sprawl: FRONTHEAD with the roles exchanged (state('FRONTHEAD', true): A on hands and knees, B over him with
// the front headlock), exactly as the game's idle (2026-12-01). The idle's bottom wrestler reaches for the knees of the man
// on top with straight arms (FB0 of tools/poses_base.mjs). On the keys before the last, A's hands are free targets in his own
// frame (no grip, so nothing pulls his hips toward B's knees) that go from the mat to that reach; the last key seats FB0's
// grips. nearGrip() moves the grips of a pose 0.5 cm, for B's front headlock on the keys before the last: the last key then
// seats FA's own grips afresh (a grip keeps the offset of the first key of its run).
export const UNDER_POST = { hL: [52, 22, 9], hR: [52, -22, 9] }, UNDER_REACH1 = { hL: [72, 27, 24], hR: [72, -28, 24] }, UNDER_REACH = { hL: [84, 28, 33], hR: [84, -29, 32] };
export const nearGrip = p => {
  const q = { ...p };
  for (const k of ['hL', 'hR']) if (q[k] && q[k].on) q[k] = { ...q[k], off: [q[k].off[0], q[k].off[1], q[k].off[2] + 0.5] };
  return q;
};

// Standing single-leg control ("high single"): A stands with B's left leg lifted to the hip, the shin between A's
// thighs, both hands locked behind the knee and the head inside on B's chest; B hops on the right foot, whizzers
// A's right arm and posts on the neck. Centred like the other positions (A's hips at x = -26, B's at x = +28).
// Its four grips are exported: techniques that end in it use the same objects, so the holds carry into the last key.
export const kneeR = O('calf_l', [5, -3, 0], { name: 'Right hand behind the knee' }), kneeL = O('calf_l', [3, 5, 3], { name: 'Left hand locked behind the knee' });
export const whiz = O('upperarm_r', [-4, 2, -12], { name: 'Whizzer over the right arm' }), post = O('neck_01', [2, 10, 2], { name: 'Right hand posted on the neck' });
export const HSA = W({ at: [-26, -14, 81], yaw: 4, pitch: 22, spine: 22, stw: 4, head: -16, hyaw: 14,
  hR: kneeR, hL: kneeL,
  wfL: [-8, 8], wfR: [-36, -36], fyL: 14, fyR: -14 });
export const HSB = W({ at: [28, 8, 86], yaw: 184, pitch: 2, roll: 6, spine: 12, stw: 16, head: -4, hyaw: 4,
  hL: whiz, hR: post,
  wfL: [-28, -14, 47], fpL: -30, kL: [1, 0, 0.6], wfR: [30, 16], eL: [0, 1, 0.8] });
export const HIGH_SINGLE = [HSA, HSB];
