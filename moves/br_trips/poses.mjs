// Shared helpers and poses of the family br_trips (inside and outside trips from the upper-body clinch, Greco series).
// Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm at 178 cm.
// Right-handed: A's right leg trips B's left leg (the leg on A's right).
import { P } from '../../tools/dsl.mjs';
import { PA, PB, state } from '../../tools/poses_base.mjs';
import { OU_A, OU_B, OVER_UNDER } from '../ties/poses.mjs';

const RAD = Math.PI / 180;
const r1 = v => +v.toFixed(1);
const into = (at, yaw, v, u) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), dx = v[0] - at[0], dy = v[1] - at[1];
  return [r1(dx * c + dy * s), r1(-dx * s + dy * c), v[2] ?? u];
};
const dirInto = (yaw, v) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [r1(v[0] * c + v[1] * s), r1(-v[0] * s + v[1] * c), v[2]];
};
/**
 * A pose written in pair space, so that a planted foot keeps the same numbers while the body above it travels and turns.
 *   at: [x, y, pelvis height]
 *   fL, fR: ankle [x, y, u = 14, yaw of the foot on the mat (0 points to +x)]
 *   hL, hR: O(...) or wrist [x, y, z]
 *   wkL, wkR: direction of the knee in pair space (kL, kR stay in the body frame, as in P())
 * Every other field is the one of P(): yaw, pitch, twist, roll, spine, stw, head, hyaw, eL, eR, fpL, fpR, shL, shR ...
 */
export function S(o) {
  const { at, fL, fR, hL, hR, wkL, wkR, ...rest } = o, yaw = o.yaw ?? 0, q = { ...rest, base: [at[0], at[1]], pel: [0, 0, at[2]] };
  for (const [k, v] of [['L', fL], ['R', fR]]) {
    if (!v) continue;
    q['f' + k] = into(at, yaw, v, 14);
    if (v[3] !== undefined) q['fy' + k] = v[3] - yaw;
  }
  if (hL) q.hL = hL.on ? hL : into(at, yaw, hL, 0);
  if (hR) q.hR = hR.on ? hR : into(at, yaw, hR, 0);
  if (wkL) q.kL = dirInto(yaw, wkL);
  if (wkR) q.kR = dirInto(yaw, wkR);
  return P(q);
}

// ---------------------------------------------------------------- the over-under clinch (start and stalemate)
export { OU_A, OU_B, OVER_UNDER };
// Mat marks of the feet in OVER_UNDER.
export const OU_FEET = { AL: [-29, 12], AR: [-50, -28], BL: [29, -12], BR: [50, 28] };
// The four holds of the clinch. They are the objects of the position itself, so a clip that keeps them from frame 0
// holds one grip all the way (and ends exactly on the position when it returns to it).
export const LOCK_A = { hR: OU_A.hR, hL: OU_A.hL, eR: OU_A.eR, eL: OU_A.eL };     // right underhook, left overhook on the elbow
export const LOCK_B = { hR: OU_B.hR, hL: OU_B.hL, eR: OU_B.eR, eL: OU_B.eL };

// ---------------------------------------------------------------- end positions
// NEARFALL with the roles as written (A on top) and TOP with the roles exchanged (A on hands and knees, B on top).
export const [TOPX_A, TOPX_B] = state('TOP', true);
export { PA, PB };

// ---------------------------------------------------------------- bodies of the clinch
// A and B standing in the over-under with the four holds kept: clA([x, y, pelvis height], { fields, fL, fR ... }).
// B's shoulders are bladed a little more than in the position (stw 16): closer than the position, the left shoulders
// would otherwise sink into the opponent's chest.
export const clA = (at, o = {}) => S({ at, pitch: 24, spine: 18, stw: 8, head: -18, hyaw: 8, ...LOCK_A, ...o });
export const clB = (at, o = {}) => S({ at, yaw: 180, pitch: 24, spine: 18, stw: 16, head: -18, hyaw: 4, ...LOCK_B, ...o });
