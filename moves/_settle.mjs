// Settle keys for the ends of clips (2026-12-04). Not a spec (the export skips files that start with "_").
//
// between(p, q, t) is a pose a fraction t of the way from p to q: every number and every list of numbers of the same length
// is interpolated (base, yaw, pel, the angles, free hand and foot targets, knee and elbow directions, numeric swivels); a
// field that cannot be interpolated (a grip, an elbow swivel given as an object, a knee pin that only one pose has) is
// taken from q when t >= 0.5 and from p before. `over` replaces fields of the result. Used to put a key into the last
// segment of a clip, so that the end is reached a few frames early and the last frames only settle.
import { D } from '../tools/dsl.mjs';

const num = v => typeof v === 'number' && Number.isFinite(v);
const lerp = (a, b, t) => (num(a) && num(b) ? +(a + (b - a) * t).toFixed(3)
  : Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every(num) && b.every(num) ? a.map((x, i) => +(x + (b[i] - x) * t).toFixed(3))
  : t >= 0.5 ? b : a);

/** A pose a fraction t of the way from p to q (see above); `over` replaces fields. */
export function between(p, q, t, over = {}) {
  const out = {};
  for (const k of new Set([...Object.keys(p), ...Object.keys(q)])) {
    if (k.startsWith('_')) continue;                  // metadata of a family's helpers (for example W()'s world targets)
    out[k] = k in p && k in q ? lerp(p[k], q[k], t) : (k in q ? q[k] : p[k]);
  }
  return D(out, over);
}
