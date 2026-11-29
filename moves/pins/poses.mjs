// Shared helpers and poses of the pins family (breakdowns and pinning combinations from the top).
// A rides on B's left side (+y). B is turned in place about the long axis; A stays on top and walks the feet
// from behind B (the BROKEN ride) out to the side (the NEARFALL hold), toward B's head.
import { D } from '../../tools/dsl.mjs';
import { KB, PB } from '../../tools/poses_base.mjs';

const RAD = Math.PI / 180;
/** Mat point [x, y, u] in pair space -> the body-frame [f, l, u] of a pose with this base and yaw. */
export const toBody = (base, yaw, w) => {
  const dx = w[0] - base[0], dy = w[1] - base[1], c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [+(dx * c + dy * s).toFixed(1), +(-dx * s + dy * c).toFixed(1), w[2]];
};
/**
 * Variant of a pose whose feet / numeric hands are given as mat points in pair space, so a planted foot keeps
 * the same numbers while the base and the yaw of the body change.
 *   M(pose, { base, yaw, ... }, { fL: [x, y, u], fR: [x, y, u] })
 */
export const M = (pose, o = {}, mat = {}) => {
  const q = D(pose, o);
  for (const k in mat) q[k] = toBody(q.base, q.yaw, mat[k]);
  return q;
};
const NUM = ['yaw', 'pitch', 'twist', 'roll', 'spine', 'stw', 'sbend', 'head', 'hyaw', 'htilt', 'fpL', 'fpR'];
/** Body between two poses (base, pelvis, lean and head are blended; everything else comes from `p`), then overrides. */
export const mix = (p, q, t, o = {}) => {
  const r = { ...p };
  for (const k of NUM) r[k] = +(p[k] + (q[k] - p[k]) * t).toFixed(1);
  r.base = [0, 1].map(i => +(p.base[i] + (q.base[i] - p.base[i]) * t).toFixed(1));
  r.pel = [0, 1, 2].map(i => +(p.pel[i] + (q.pel[i] - p.pel[i]) * t).toFixed(1));
  return { ...r, ...o };
};
/** Mat point of a stepping foot between two plants, lifted `h` cm. */
export const step = (a, b, h = 8, t = 0.5) => [+(a[0] + (b[0] - a[0]) * t).toFixed(1), +(a[1] + (b[1] - a[1]) * t).toFixed(1), Math.max(a[2], b[2]) + h];

// ---------------------------------------------------------------- mat points of the two positions (pair space)
export const KA_FL = [-45.8, 62.1, 12], KA_FR = [-60, 24.2, 12];   // A's toes in the BROKEN ride
export const PA_FL = [62, 120, 12], PA_FR = [10, 120, 12];         // A's toes in the NEARFALL hold
// the two plants of each foot on the way round (two steps each)
export const W_FL = [8, 102, 12], W_FR = [-30, 74, 12];

// ---------------------------------------------------------------- B being turned over the far shoulder (twist +)
// legs of B through the turn: prone -> on the right side -> on the back with the knees up
export const LEGS = {
  prone: { fL: [-74, 24, 12], fR: [-74, -24, 12], fpL: -85, fpR: -85, fyL: 12, fyR: -12, kL: [0.1, 0.3, -1], kR: [0.1, -0.3, -1] },
  tilt:  { fL: [-70, 14, 14], fR: [-70, -26, 12], fpL: -70, fpR: -80, fyL: 40, fyR: 10, kL: [0.2, 0.6, -0.6], kR: [0.2, 0.5, -0.8] },
  side:  { fL: [-60, -8, 20], fR: [-56, 16, 13], fpL: -40, fpR: -40, fyL: 90, fyR: 90, kL: [0.3, 1, 0.2], kR: [0.4, 1, -0.1] },
  over:  { fL: [-52, -18, 15], fR: [-52, 20, 14], fpL: -15, fpR: -20, fyL: 150, fyR: 140, kL: [-0.1, 0.2, 1], kR: [0, 0.8, 0.7] },
  back:  { fL: PB.fL, fR: PB.fR, fpL: 0, fpR: 0, fyL: 180, fyR: 180, kL: PB.kL, kR: PB.kR },
};
// body of B at the stages of the turn (hands are given by each technique)
const body = (base, h, pitch, twist, spine, head, legs, o = {}) => D(KB, { base, pel: [0, 0, h], pitch, twist, spine, head, ...legs, ...o });
export const B_T25 = body([20, 0], 16, 88, 25, -4, -12, LEGS.tilt);
export const B_T60 = body([16, 0], 19, 84, 60, 0, -8, LEGS.tilt, { fL: [-66, 2, 18], fyL: 70, fpL: -55, kL: [0.3, 0.9, -0.1], fR: [-68, -22, 13], fyR: 50, fpR: -60, kR: [0.3, 1, -0.2] });
export const B_T90 = body([12, 0], 20, 82, 90, 6, 0, LEGS.side);
export const B_T135 = body([6, 0], 18, 84, 135, 2, 4, LEGS.over);
/** Direction given in pair space -> the body frame of a pose with this yaw (for knee and elbow poles). */
export const dir = (yaw, w) => toBody([0, 0], yaw, w);
