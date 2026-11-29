// Positions and helpers of the leg-riding family ("legs in"), family br_legs.
// Conventions of tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm at 178 cm.
//
// THREE POSITIONS ARE DEFINED HERE.  THEIR NUMBERS ARE FROZEN: other clips start and end on them.
//   SITOUT_REAR     = [SR_A, SR_B]   [top wrestler, bottom wrestler]
//   LEGS_RIDE       = [LR_A, LR_B]   [rider, opponent]
//   SIDE_LEGS_RIDE  = [SL_A, SL_B]   [rider, opponent]   (right side; the left side comes from mirroring)
// With the roles exchanged (the performer is the bottom wrestler / the wrestler underneath) use swap(POSITION).
import { P, O, rot180, util, loadRig } from '../../tools/dsl.mjs';
import { KB } from '../../tools/poses_base.mjs';

const RAD = Math.PI / 180, RIG = loadRig('Male');
const r1 = v => +v.toFixed(1);
/** Pair-space point [x, y, u] -> body frame [f, l, u] of a wrestler with this base and yaw. */
export const toBody = (base, yaw, w) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), dx = w[0] - base[0], dy = w[1] - base[1];
  return [r1(dx * c + dy * s), r1(-dx * s + dy * c), w[2]];
};
/** Body-frame point [f, l, u] -> pair space [x, y, u]. */
export const toWorld = (base, yaw, v) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [r1(base[0] + v[0] * c - v[1] * s), r1(base[1] + v[0] * s + v[1] * c), v[2]];
};
/** Direction given in pair space -> body frame of a wrestler with this yaw (knee and elbow poles). */
export const dir = (yaw, w) => { const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD); return [+(w[0] * c + w[1] * s).toFixed(2), +(-w[0] * s + w[1] * c).toFixed(2), +(+w[2]).toFixed(2)]; };

const WPOS = { wfL: 'fL', wfR: 'fR', whL: 'hL', whR: 'hR' }, WDIR = { wkL: 'kL', wkR: 'kR', weL: 'eL', weR: 'eR' }, WYAW = { wfyL: 'fyL', wfyR: 'fyR' };
const WKNEE = { wnL: 'kL', wnR: 'kR' };
// fields that describe the same thing: giving one in V() removes the others
const SAME = [['fL', 'wfL'], ['fR', 'wfR'], ['hL', 'whL'], ['hR', 'whR'], ['kL', 'wkL', 'wnL'], ['kR', 'wkR', 'wnR'], ['eL', 'weL'], ['eR', 'weR'], ['fyL', 'wfyL'], ['fyR', 'wfyR']];
/**
 * A pose written in PAIR SPACE, so a planted foot, a knee on the mat or a hooked leg keeps the same numbers from key
 * to key while the body above it moves and turns:
 *   at: [x, y, pelvis height]     wfL, wfR: ankle [x, y, u]      whL, whR: wrist [x, y, u] (free hands only)
 *   wkL, wkR / weL, weR: knee / elbow direction [x, y, u]        wfyL, wfyR: foot yaw on the mat
 *   wnL, wnR: the place where the knee should be [x, y, u] (the knee direction is worked out from the hip joint)
 * Every other field is the same as in P().  V(pose, {...}) derives a variant: a pair-space field stays where it is
 * until it is given again; a body-frame field (fL, hL, kL, fyL ...) replaces the pair-space one.
 */
export function W(o) {
  const { at, ...rest } = o, q = {}, yaw = o.yaw ?? 0, base = [at[0], at[1]];
  for (const k in rest) if (!(k in WPOS) && !(k in WDIR) && !(k in WYAW) && !(k in WKNEE)) q[k] = rest[k];
  q.base = base; q.pel = [0, 0, at[2]];
  for (const k in WPOS) if (o[k]) q[WPOS[k]] = toBody(base, yaw, o[k]);
  for (const k in WDIR) if (o[k]) q[WDIR[k]] = dir(yaw, o[k]);
  for (const k in WYAW) if (o[k] !== undefined) q[WYAW[k]] = r1(o[k] - yaw);
  const p = P(q);
  for (const k in WKNEE) if (o[k]) {
    const h = util.body(RIG, 0, p).j['thigh_' + k[2].toLowerCase()];            // editor axes: left, up, forward
    p[WKNEE[k]] = dir(yaw, [o[k][0] - h[2], o[k][1] - h[0], o[k][2] - h[1]]);
  }
  Object.defineProperty(p, '_o', { value: o, enumerable: false });
  return p;
}
/** Variant of a pose made with W() (or of any pose: it is converted first). */
export function V(p, o = {}) {
  const src = { ...(p._o || toW(p)) };
  for (const k in o) for (const g of SAME) if (g.includes(k)) for (const x of g) if (x !== k) delete src[x];
  return W({ ...src, ...o });
}
/** Pair-space description of a library pose (the inverse of W). */
export function toW(p) {
  const { base, pel, fL, fR, fyL, fyR, kL, kR, ...rest } = p, c = toWorld(base, p.yaw, pel);
  const o = { ...rest, at: [c[0], c[1], pel[2]], wfL: toWorld(base, p.yaw, fL), wfR: toWorld(base, p.yaw, fR), wfyL: p.yaw + fyL, wfyR: p.yaw + fyR };
  if (kL) o.wkL = dir(-p.yaw, kL); else o.kL = null;
  if (kR) o.wkR = dir(-p.yaw, kR); else o.kR = null;
  for (const k of ['hL', 'hR']) if (Array.isArray(p[k])) { o['w' + k] = toWorld(base, p.yaw, p[k]); delete o[k]; }
  return o;
}
/** A pose pair with the roles exchanged: A takes B's pose and place (the pair is turned half a circle). */
export const swap = ([a, b]) => [rot180(b), rot180(a)];

// ================================================================== SITOUT_REAR  [top wrestler, bottom wrestler]
// After a sit-out from the referee's position. The bottom wrestler (SR_B) sits on the hips at (42, -10) facing +x,
// knees up, heels planted in front, back to the opponent, both hands fighting the hands at his waist and chest.
// The top wrestler (SR_A) kneels on both knees close behind him and a little to his left, chest on the back,
// head beside the left shoulder, right arm around the waist, left arm around the chest.
export const SR_WAIST = O('spine_01', [8, -13, 2], { name: 'Right arm around the waist' });
export const SR_CHEST = O('spine_02', [9, 11, 2], { name: 'Left arm around the chest' });
export const SR_A = W({ at: [-2, 12, 36], yaw: -4, pitch: 40, spine: 18, head: -40, hyaw: -12,
  hR: SR_WAIST, hL: SR_CHEST,
  wfL: [-12, 27, 11], wfR: [-10, -3, 11], fpL: -75, fpR: -75, fyL: 4, fyR: -4, wkL: [1, 0.3, -0.6], wkR: [1, -0.1, -0.6] });
export const SR_B = W({ at: [42, -10, 19], yaw: 0, pitch: -6, spine: 30, head: -8,
  hR: O('hand_r', [3, -3, 2], { name: 'Right hand on the wrist at the waist' }), hL: O('hand_l', [3, 3, 2], { name: 'Left hand on the wrist at the chest' }),
  wfL: [92, 10, 14], wfR: [96, -28, 14], fpL: 10, fpR: 10, fyL: 5, fyR: -5, wkL: [0.4, 0.3, 1], wkR: [0.4, -0.3, 1] });
export const SITOUT_REAR = [SR_A, SR_B];

// ================================================================== LEGS_RIDE  [rider, opponent]
// Both legs in (double grapevine). The opponent (LR_B) is flat on the stomach exactly where KB of BROKEN lies
// (hips at (22, 0), head toward +x), the legs spread by the hooks and the wrists held. The rider (LR_A) lies on the
// opponent's back, hips on the hips and chest on the back: both knees between the opponent's thighs, the shins laced
// outward over the calves and the insteps hooked round the shins from the inside; each hand holds a wrist.
export const LR_WRIST_L = O('hand_l', [-3, 0, 3], { name: 'Left hand on the left wrist' });
export const LR_WRIST_R = O('hand_r', [-3, 0, 3], { name: 'Right hand on the right wrist' });
export const LR_B = W({ ...toW(KB), head: -10, hyaw: 20, whL: [76, 28, 9], whR: [76, -28, 9], wfL: [-48, 30, 12], wfR: [-48, -30, 12], wkL: [0.1, 0.8, -0.6], wkR: [0.1, -0.8, -0.6] });
export const LR_A = W({ at: [10, 0, 37], yaw: 0, pitch: 84, spine: 6, head: -30, hyaw: -24,
  hL: LR_WRIST_L, hR: LR_WRIST_R,
  wfL: [-45, 36, 18], wfR: [-45, -36, 18], fpL: -40, fpR: -40, fyL: 70, fyR: -70, wkL: [-0.1, -0.75, -0.65], wkR: [-0.1, 0.75, -0.65] });
export const LEGS_RIDE = [LR_A, LR_B];

// ================================================================== SIDE_LEGS_RIDE  [rider, opponent]  (right side)
// Cross-body ride with the legs in on the opponent's RIGHT leg. The opponent (SL_B) is flat where KB lies, rocked a
// little onto the left hip, the right knee bent and the shin lifted by the lace. The rider (SL_A) has the hips on the
// right hip and lies across the back toward the far (left) shoulder: the left leg is laced between the thighs and
// under the right shin, its ankle locked behind the right knee, which is on the mat outside the leg (figure-four);
// the right hand hooks the far (left) arm at the armpit, the left hand holds the far hip.
export const SL_FAR_ARM = O('upperarm_l', [-4, 9, 1], { name: 'Right hand hooks the far arm' });
export const SL_FAR_HIP = O('pelvis', [-2, 15, 6], { name: 'Left hand on the far hip' });
export const SL_B = W({ ...toW(KB), twist: -10, head: -12, hyaw: -20, whL: [78, 30, 9], whR: [80, -32, 9],
  wfL: [-52, 26, 12], wfR: [-28, -21, 42], fpR: -30, wkR: [0.2, -0.3, -1] });
export const SL_A = W({ at: [8, -12, 37], yaw: 50, pitch: 82, spine: 8, head: -30, hyaw: -20,
  hR: SL_FAR_ARM, hL: SL_FAR_HIP,
  wfL: [-24, -34, 13], wfR: [-48, -19, 22], fpL: -30, fpR: -50, wfyL: -60, wfyR: 0, wkL: [-0.6, 0.3, -0.8], wkR: [-0.2, -0.7, -0.7] });
export const SIDE_LEGS_RIDE = [SL_A, SL_B];
