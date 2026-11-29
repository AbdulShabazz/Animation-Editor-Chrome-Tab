// Shared poses and helpers of the family br_esc_cradle: escapes of the Far Cradle, Near Cradle and Tilt series.
// Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm at 178 cm.
// In every clip of this family the wrestler who is HELD performs the escape, so he is A: the holds are used with the
// roles exchanged (A takes the place and pose of the hold's B, the holder is B).
import { D, O, rot180 } from '../../tools/dsl.mjs';
import { state, OA, OB } from '../../tools/poses_base.mjs';
import { CRADLE_HOLD_FAR, CRADLE_HOLD } from '../cradles/poses.mjs';
import { TILT_HOLD } from '../tilts/poses.mjs';

const RAD = Math.PI / 180;
/** Body-frame [f, l, u] of a pair-space point [x, y, u] for a wrestler with this base and yaw. */
export const toBody = (base, yaw, [x, y, u]) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), dx = x - base[0], dy = y - base[1];
  return [+(dx * c + dy * s).toFixed(1), +(-dx * s + dy * c).toFixed(1), u];
};
/** Pair-space [x, y, u] of a body-frame point. */
export const toWorld = (base, yaw, [f, l, u]) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [+(base[0] + f * c - l * s).toFixed(1), +(base[1] + f * s + l * c).toFixed(1), u];
};
const dirBody = (yaw, [x, y, z]) => { const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD); return [+(x * c + y * s).toFixed(3), +(-x * s + y * c).toFixed(3), z]; };
const dirWorld = (yaw, [f, l, u]) => { const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD); return [+(f * c - l * s).toFixed(3), +(f * s + l * c).toFixed(3), u]; };

const POS = { wfL: 'fL', wfR: 'fR', whL: 'hL', whR: 'hR' }, YAW = { wfyL: 'fyL', wfyR: 'fyR' }, DIR = { wkL: 'kL', wkR: 'kR', weL: 'eL', weR: 'eR' };
const isPair = k => k in POS || k in YAW || k in DIR;
/**
 * Variant of a pose written in PAIR SPACE, so that nothing moves by itself when base or yaw change (a wrestler who
 * rolls from the back to the stomach changes yaw by 180 degrees on the way):
 *   at: [x, y, h]            pelvis: base [x, y] and height h
 *   wfL / wfR / whL / whR    ankle and wrist targets [x, y, up]
 *   wfyL / wfyR              foot yaw (0 = toes toward +x)
 *   wkL / wkR / weL / weR    knee and elbow directions [x, y, up]
 * The pair-space values are remembered and carried into the next variant. A body-frame field (fL, hL, kL, eL, fyL ...)
 * or an O(...) grip given in `o` replaces the pair-space one.
 */
export function X(p, o = {}) {
  const w = { ...(p._w || {}) }, q = { ...p };
  for (const k in o) {
    if (k === 'at') { q.base = [o.at[0], o.at[1]]; q.pel = [0, 0, o.at[2]]; }
    else if (isPair(k)) w[k] = o[k];
    else { q[k] = o[k]; if (isPair('w' + k)) delete w['w' + k]; }
  }
  for (const k in w) {
    if (k in POS) q[POS[k]] = toBody(q.base, q.yaw, w[k]);
    else if (k in YAW) q[YAW[k]] = +(w[k] - q.yaw).toFixed(1);
    else q[DIR[k]] = dirBody(q.yaw, w[k]);
  }
  q._w = w;
  return q;
}
/** The pose itself, with its feet, numeric hands, foot yaws and knee / elbow directions remembered in pair space (start of an X() chain). */
export function plant(p) {
  const w = {};
  for (const k in POS) if (Array.isArray(p[POS[k]])) w[k] = toWorld(p.base, p.yaw, p[POS[k]]);
  for (const k in YAW) w[k] = p.yaw + p[YAW[k]];
  for (const k in DIR) if (Array.isArray(p[DIR[k]])) w[k] = dirWorld(p.yaw, p[DIR[k]]);
  return { ...p, _w: w };
}
/** A pose pair with the roles exchanged: A takes the pose and place of the pair's B. */
export const swap = ([a, b]) => [rot180(b), rot180(a)];

// ---------------------------------------------------------------- start positions (A held)
// Far cradle, A held: A is on the back with the head toward -x, rocked onto the shoulders; the right knee is folded up
// beside the face, the left foot is on the mat. B lies chest down across A from A's right side (pair-space -y), left arm
// around the head, right arm behind the right knee, hands locked.
export const FAR_HELD = swap(CRADLE_HOLD_FAR);
// Near cradle, A held: the same bodies; the knee in B's right arm is A's left knee, A's right foot is on the mat.
export const NEAR_HELD = swap(CRADLE_HOLD);
// Tilt, A held: A lies across B's lap on the left shoulder with the head toward -x and the chest up and away (+y);
// B sits behind him (-y), left hand on A's left wrist on the stomach, right arm hooked around A's top (right) thigh.
export const TILT_HELD = swap(TILT_HOLD);

// ---------------------------------------------------------------- end positions
// Referee's position with A underneath: A on hands and knees at (-22, 0) facing -x, B kneeling at A's left hip (-y side).
export const [BOT_A, RIDE_B] = state('TOP', true);
// Referee's position with A on top: B on hands and knees at (22, 0) facing +x, A kneeling at B's left hip (+y side).
export const TOP_A = OA, DOWN_B = OB;

export { D, O, rot180 };
