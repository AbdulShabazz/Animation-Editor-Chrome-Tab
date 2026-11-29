// Shared helpers and poses of the trips family (trips, back-step throws, counters, mat returns from standing).
// W() writes a pose with feet, hands, knees and elbows given in PAIR space (x forward, y A's left, z up), which
// keeps a planted foot planted while the body turns: the same pair-space point is given on every key.
import { P, O } from '../../tools/dsl.mjs';

const RAD = Math.PI / 180;
const r1 = v => +v.toFixed(1);
/** Pair-space point -> [f, l, u] relative to `base` in the frame of a body that faces `yaw`. */
export const toBody = (base, yaw, v) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), dx = v[0] - base[0], dy = v[1] - base[1];
  return [r1(dx * c + dy * s), r1(-dx * s + dy * c), v[2]];
};
/** Pair-space direction -> body-frame direction. */
export const dirBody = (yaw, v) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [r1(v[0] * c + v[1] * s), r1(-v[0] * s + v[1] * c), v[2]];
};
/**
 * Pose with limbs in pair space.
 *   o  ordinary pose fields (base, yaw, pel, pitch, ...)
 *   w  fL, fR, hL, hR: [x, y, z] in pair space, or O(...);  kL, kR, eL, eR: directions in pair space;
 *      fwL, fwR: foot yaw in pair space (0 points to +x)
 */
export const W = (o, w = {}) => {
  const p = P(o);
  for (const k of ['fL', 'fR', 'hL', 'hR']) if (w[k]) p[k] = w[k].on ? w[k] : toBody(p.base, p.yaw, w[k]);
  for (const k of ['kL', 'kR', 'eL', 'eR']) if (w[k]) p[k] = typeof w[k] === 'number' ? w[k] : dirBody(p.yaw, w[k]);
  if (w.fwL != null) p.fyL = w.fwL - p.yaw;
  if (w.fwR != null) p.fyR = w.fwR - p.yaw;
  return p;
};
export { O };
