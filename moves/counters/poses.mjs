// Shared helpers and poses of the counters family (peek out, whizzer, limp arm, hip heists).
// Same conventions as tools/poses_base.mjs: pair space, x forward, y = A's left, z up, cm at 178 cm.
import { P, D, O } from '../../tools/dsl.mjs';
import { state } from '../../tools/poses_base.mjs';

const rad = d => d * Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
const wrap = a => a - 360 * Math.round(a / 360);

/** Pair-space point [x, y, z] -> the [f, l, u] triple of a body with this base and yaw (planted feet and hands). */
export const at = (base, yaw, pt) => {
  const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), dx = pt[0] - base[0], dy = pt[1] - base[1];
  return [r1(dx * c + dy * s), r1(-dx * s + dy * c), pt[2]];
};
/** D() plus limb targets given in pair space: G(pose, { base, yaw, ... }, { fL: [x, y, z], hR: [x, y, z] }). */
export const G = (pose, over = {}, world = {}) => {
  const q = D(pose, over);
  for (const k in world) q[k] = at(q.base, q.yaw, world[k]);
  return q;
};
/** Base and yaw of a wrestler placed at (f, l) in the frame of the other wrestler, turned yawRel relative to him. */
export const beside = (ob, oyaw, f, l, yawRel) => {
  const c = Math.cos(rad(oyaw)), s = Math.sin(rad(oyaw));
  return { base: [r1(ob[0] + f * c - l * s), r1(ob[1] + f * s + l * c)], yaw: r1(wrap(oyaw + yawRel)) };
};
/** O() with the offset written in the opponent's own frame (forward, left, up of a body with yaw `oyaw`). */
export const Oy = (bone, off, oyaw, opt) => {
  const c = Math.cos(rad(oyaw)), s = Math.sin(rad(oyaw));
  return O(bone, [r1(off[0] * c - off[1] * s), r1(off[0] * s + off[1] * c), off[2]], opt);
};
/** Linear schedule { frame: { yaw, base } } -> value on any frame (to place one wrestler around a turning opponent). */
export const sched = table => f => {
  const k = Object.keys(table).map(Number).sort((a, b) => a - b);
  if (f <= k[0]) return table[k[0]];
  if (f >= k[k.length - 1]) return table[k[k.length - 1]];
  let i = 0; while (k[i + 1] < f) i++;
  const a = table[k[i]], b = table[k[i + 1]], t = (f - k[i]) / (k[i + 1] - k[i]);
  return { yaw: a.yaw + (b.yaw - a.yaw) * t, base: [a.base[0] + (b.base[0] - a.base[0]) * t, a.base[1] + (b.base[1] - a.base[1]) * t] };
};

// Positions with the roles exchanged: A holds the place that B has in the table.
export const [FHX_A, FHX_B] = state('FRONTHEAD', true);   // A underneath on hands and knees, B has the front headlock
export const [SGX_A, SGX_B] = state('SINGLE', true);      // B on a knee with A's left leg
export const [TOPX_A, TOPX_B] = state('TOP', true);       // A on hands and knees facing -x, B on A's left side
export const [BRKX_A, BRKX_B] = state('BROKEN', true);    // A flat on the stomach, B riding

// A wrestler moving on the knees (shins back, toes down): used while circling behind.
export const KNEES = P({ pel: [0, 0, 46], pitch: 72, spine: 14, head: -24, fL: [-36, 16, 11], fR: [-36, -16, 11], fpL: -75, fpR: -75, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] });
