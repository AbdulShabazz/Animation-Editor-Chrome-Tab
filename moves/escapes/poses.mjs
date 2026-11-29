// Shared poses and helpers of the escapes family (folkstyle escapes and reversals from the bottom).
// Every clip starts on TOP with the roles exchanged: A is the bottom wrestler on hands and knees at
// (-22, 0) facing -x, B rides on A's left side (pair-space -y) with the right arm around the waist.
import { D, O, rot180 } from '../../tools/dsl.mjs';
import { state } from '../../tools/poses_base.mjs';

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

const WPOS = { wfL: 'fL', wfR: 'fR', whL: 'hL', whR: 'hR' }, WYAW = { wfyL: 'fyL', wfyR: 'fyR' };
/**
 * Variant of a pose whose feet (and, on request, hands) are held in PAIR SPACE, so a planted foot stays
 * where it is while base and yaw change.  wfL / wfR / whL / whR = [x, y, up], wfyL / wfyR = foot yaw in
 * pair space.  A body-frame field (fL, hL, fyL ...) given in `o` replaces the pair-space one.
 */
export function W(p, o = {}) {
  const w = { ...(p._w || {}) }, q = { ...p };
  for (const k in o) {
    if (k in WPOS || k in WYAW) w[k] = o[k];
    else { q[k] = o[k]; if (('w' + k) in WPOS || ('w' + k) in WYAW) delete w['w' + k]; }
  }
  for (const k in w) {
    if (k in WPOS) q[WPOS[k]] = toBody(q.base, q.yaw, w[k]);
    else q[WYAW[k]] = +(w[k] - q.yaw).toFixed(1);
  }
  q._w = w;
  return q;
}
/** Pins both feet of a pose in pair space (the pose itself is unchanged). */
export function plant(p, hands = false) {
  const w = { wfL: toWorld(p.base, p.yaw, p.fL), wfR: toWorld(p.base, p.yaw, p.fR), wfyL: p.yaw + p.fyL, wfyR: p.yaw + p.fyR };
  if (hands) for (const k of ['hL', 'hR']) if (Array.isArray(p[k])) w['w' + k] = toWorld(p.base, p.yaw, p[k]);
  return { ...p, _w: w };
}

/**
 * A pose pair turned as one about the vertical: B goes to `baseB` with its yaw advanced by `ang`, A keeps its
 * place relative to B. Hand targets on the opponent are left as written, so a grip that continues into the
 * un-turned pair stays one grip (the editor carries it with the bone). Used to arrive on a position.
 */
export function spinPair(pA, pB, ang, baseB) {
  const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD), dx = pA.base[0] - pB.base[0], dy = pA.base[1] - pB.base[1];
  const baseA = [+(baseB[0] + dx * c - dy * s).toFixed(1), +(baseB[1] + dx * s + dy * c).toFixed(1)];
  return [{ ...pA, yaw: pA.yaw + ang, base: baseA }, { ...pB, yaw: pB.yaw + ang, base: baseB }];
}

// ---------------------------------------------------------------- positions with the roles exchanged
const [tA, tB] = state('TOP', true), [kA, kB] = state('BROKEN', true);
/** Referee's position, A underneath: A hands (-84, -+22), knees under the hips, feet (14, -+16); B kneels on the right knee at A's left hip. */
export const BOT_A = tA, RIDE_B = tB;
/** A flat on the stomach, B riding. */
export const FLAT_A = kA, RIDE_FLAT_B = kB;
/** The same poses with feet (and A's hands) held in pair space: derive mid poses from these with W(). */
export const A0 = plant(tA, true), B0 = plant(tB);

// B's hands locked around A's waist while A faces -x (belly toward -x)
export const LOCK_R = O('spine_01', [-15, 5, -3], { name: 'Right hand locked at the waist' });
export const LOCK_L = O('spine_01', [-15, -4, -1], { name: 'Left hand locked at the waist' });
export { D, O, rot180 };
