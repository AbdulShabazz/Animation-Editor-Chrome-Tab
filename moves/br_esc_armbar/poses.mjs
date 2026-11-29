// Poses and helpers of the family br_esc_armbar (escapes of the Near / Far / Double Arm Bar series).
// Pair space: x forward (A's corner toward B's), y = A's left, z up; cm at 178 cm height.
import { P, D, O, rot180 } from '../../tools/dsl.mjs';
import { PA, PB, state } from '../../tools/poses_base.mjs';

// ---------------------------------------------------------------- the three holds (holder in the A place, held wrestler in the B place)
// All three are NEARFALL with the arms of the held wrestler changed: he is on the back with the head toward +x,
// the holder lies chest to chest across him from his right side (+y), left arm around the head, right hand in the crotch.
const BEHIND_L = { hL: [20, -9, 7], eL: [-0.3, -1, -0.2] }, BEHIND_R = { hR: [20, 9, 7], eR: [-0.3, 1, -0.2] };
/** ARMBAR_NEAR: the end of moves/pins/ArmBar.mjs. The arm that was barred in the ride (the left, now on the side away
 *  from the holder) is folded behind the back, the hand under the small of the back, held there by both weights. */
export const ABN_A = D(PA, {}), ABN_B = D(PB, { ...BEHIND_L });
export const ARMBAR_NEAR = [ABN_A, ABN_B];
/** ARMBAR_FAR: the same hold with the bar on the other arm (the right, on the holder's side), folded behind the back
 *  under the holder's chest; the left arm is free. */
export const ABF_A = D(PA, {}), ABF_B = D(PB, { ...BEHIND_R });
export const ARMBAR_FAR = [ABF_A, ABF_B];
/** ARMBAR_DOUBLE: the end of moves/pins/DoubleArmBar.mjs. Both arms are folded behind the back, elbows out; the held
 *  wrestler has no hand to post with. */
export const ABD_A = D(PA, {}), ABD_B = D(PB, { hL: [22, -6, 8], eL: [-0.2, -1, -0.3], hR: [22, 6, 8], eR: [-0.2, 1, -0.3] });
export const ARMBAR_DOUBLE = [ABD_A, ABD_B];
/** A hold with the roles exchanged: A is the held wrestler (on the back, head toward -x), B the holder (from -y). */
export const held = hold => [rot180(hold[1]), rot180(hold[0])];

// ---------------------------------------------------------------- helpers
const RAD = Math.PI / 180;
/** Pair-space point [x, y, u] -> the body-frame [f, l, u] of a pose with this base and yaw. */
export const toBody = (base, yaw, w) => {
  const dx = w[0] - base[0], dy = w[1] - base[1], c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [+(dx * c + dy * s).toFixed(1), +(-dx * s + dy * c).toFixed(1), w[2]];
};
/** Body-frame point -> pair space. */
export const toWorld = (base, yaw, v) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [+(base[0] + v[0] * c - v[1] * s).toFixed(1), +(base[1] + v[0] * s + v[1] * c).toFixed(1), v[2]];
};
const WP = { wfL: 'fL', wfR: 'fR', whL: 'hL', whR: 'hR' }, WD = { wkL: 'kL', wkR: 'kR', weL: 'eL', weR: 'eR' }, WY = { wfyL: 'fyL', wfyR: 'fyR' };
/**
 * Variant of a pose written in PAIR SPACE, so planted feet and hands keep their numbers while base and yaw change.
 *   at: [x, y, pelvis height]      wfL / wfR / whL / whR: ankle or wrist [x, y, z]
 *   wkL / wkR / weL / weR: knee or elbow direction [x, y, z]      wfyL / wfyR: foot yaw in pair space
 * The pair-space fields are remembered (in `_w`) and applied again by every later X() of the result.
 * A body-frame field of the same limb (fL, hL, kL, eL, fyL ...) given in `o` replaces the remembered one.
 */
export function X(p, o = {}) {
  const w = { ...(p._w || {}) }, q = { ...p };
  for (const k in o) {
    if (k === 'at') { q.base = [o.at[0], o.at[1]]; q.pel = [0, 0, o.at[2]]; }
    else if (k in WP || k in WD || k in WY) w[k] = o[k];
    else { q[k] = o[k]; delete w['w' + k]; }
  }
  for (const k in w) {
    if (k in WP) q[WP[k]] = toBody(q.base, q.yaw, w[k]);
    else if (k in WD) q[WD[k]] = toBody([0, 0], q.yaw, w[k]);
    else q[WY[k]] = +(w[k] - q.yaw).toFixed(1);
  }
  q._w = w;
  return q;
}
/** The same pose with its feet and numeric hands and (unless `poles` is false) its foot yaws, knee and elbow poles
 *  remembered in pair space (see X). */
export function plant(p, poles = true) {
  const w = { wfL: toWorld(p.base, p.yaw, p.fL), wfR: toWorld(p.base, p.yaw, p.fR) };
  for (const k of ['hL', 'hR']) if (Array.isArray(p[k])) w['w' + k] = toWorld(p.base, p.yaw, p[k]);
  if (poles) {
    w.wfyL = p.yaw + p.fyL; w.wfyR = p.yaw + p.fyR;
    for (const k of ['kL', 'kR', 'eL', 'eR']) if (Array.isArray(p[k])) w['w' + k] = toWorld([0, 0], p.yaw, p[k]);
  }
  return { ...p, _w: w };
}
const NUM = ['yaw', 'pitch', 'twist', 'roll', 'spine', 'stw', 'sbend', 'head', 'hyaw', 'htilt', 'fpL', 'fpR'];
/** Body between two poses (base, pelvis, lean, head and foot pitch are blended; limbs come from `p`), then X(o). */
export function mix(p, q, t, o = {}) {
  const r = { ...p };
  for (const k of NUM) r[k] = +(p[k] + (q[k] - p[k]) * t).toFixed(1);
  r.base = [0, 1].map(i => +(p.base[i] + (q.base[i] - p.base[i]) * t).toFixed(1));
  r.pel = [0, 1, 2].map(i => +(p.pel[i] + (q.pel[i] - p.pel[i]) * t).toFixed(1));
  return X(r, o);
}
/** Mat point of a stepping foot between two plants, lifted `h` cm. */
export const step = (a, b, h = 8, t = 0.5) => [+(a[0] + (b[0] - a[0]) * t).toFixed(1), +(a[1] + (b[1] - a[1]) * t).toFixed(1), Math.max(a[2], b[2]) + h];

// ---------------------------------------------------------------- end position of the escapes: TOP with A underneath
const [tA, tB] = state('TOP', true);
/** A on hands and knees at (-22, 0) facing -x; B rides on A's left side (-y) with the right arm around the waist. */
export const BASE_A = plant(tA), RIDE_B = plant(tB, false);
// B's toes in the hold, the plants of the walk round to the hips, and his left foot and right shin in the ride
export const HOLD_FL = [-62, -120, 12], HOLD_FR = [-10, -120, 12];
export const WALK_L = [[-36, -112, 12], [-10, -88, 12]], WALK_R = [[14, -110, 12], [40, -80, 12]];
export const RIDE_FL = [-7.1, -47.7, 14], RIDE_FR = [41.9, -24.8, 11];
export { D, O, P, rot180 };
