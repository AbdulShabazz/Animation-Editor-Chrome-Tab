// Shared poses of the cradle family. Same conventions as tools/poses_base.mjs (pair space, cm at 178 cm, right-handed).
import { P, D, O, loadRig, util } from '../../tools/dsl.mjs';

const RAD = Math.PI / 180;
/** A point given in pair space [x, y, z] -> the [f, l, u] of a pose with this base and yaw. */
export const loc = (o, w) => {
  const y = (o.yaw || 0) * RAD, c = Math.cos(y), s = Math.sin(y), dx = w[0] - o.base[0], dy = w[1] - o.base[1];
  return [+(dx * c + dy * s).toFixed(1), +(-dx * s + dy * c).toFixed(1), w[2]];
};
/** P() whose hand / foot targets listed in `w` are written in pair space, so a planted foot keeps its place when base or yaw change. */
export const PW = (o, w = {}) => { const p = P(o); for (const k in w) p[k] = loc(p, w[k]); return p; };
/** D() with pair-space targets in `w`. */
export const DW = (p, o = {}, w = {}) => { const q = D(p, o); for (const k in w) q[k] = loc(q, w[k]); return q; };

const RIG = loadRig('Male'), REF = { chest: 'spine_03', neck: 'neck_01' };
/** Estimated joint of a pose in pair space [x, y, z] (male proportions). Body joints only: spine, neck, head, shoulders, hips, knees, ankles. */
export const jointOf = (pose, bone, ci = 1) => { const j = util.body(RIG, ci, pose).j[REF[bone] || bone]; return [j[2], j[0], j[1]]; };
/** O() on a bone of the opponent, who is posed as `pose` on that key, that puts the hand at the pair-space point `at`. */
export const onAt = (pose, bone, at, opt = {}, ci = 1) => { const j = jointOf(pose, bone, ci); return O(bone, [0, 1, 2].map(i => Math.round(at[i] - j[i])), opt); };
export const mid = (a, b, t = 0.5) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t);
export const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ---------------------------------------------------------------- CRADLE (the hold every cradle of this family ends on)
// B is on the back with the head toward +x, rocked onto the shoulders and turned a little toward A; the left knee is
// folded up beside the face, the right foot is on the mat. A lies chest down across B from B's right side: the left arm
// is around the head, the right arm is hooked behind the left knee, the hands are locked between chin and knee.
export const CRADLE_HOLD_A = P({ base: [20, 60], yaw: -55, pel: [0, 0, 40], pitch: 66, spine: 20, head: -30, hyaw: -10,
  hL: O('neck_01', [-4, -8, 0], { name: 'Left arm around the head' }), hR: O('calf_l', [4, -2, -6], { name: 'Right arm behind the knee' }),
  eL: [0.6, 0.5, -0.6], eR: [-0.6, -0.4, 0.6],
  fL: [-52, 26, 12], fR: [-30, -22, 12], fpL: -65, fpR: -65, kL: [0.3, 0.6, -0.7], kR: [1, -0.3, -0.7] });
export const CRADLE_HOLD_B = P({ base: [16, -4], yaw: 10, pel: [0, 0, 26], pitch: 118, twist: 166, spine: 62, head: 28, hyaw: 10,
  hL: [50, -36, 14], hR: O('upperarm_l', [-4, -6, 0], { name: 'Free hand pushing the shoulder' }), eL: [0, -1, 0.2],
  fL: [26, 6, 72], kL: [0.9, 0.35, 0.3], fyL: 180, fpL: -20, fR: [-40, 22, 14], fyR: 180, kR: [-0.2, 0.3, 1] });
export const CRADLE_HOLD = [CRADLE_HOLD_A, CRADLE_HOLD_B];

// The same hold after a far-side cradle: the bodies are placed exactly as in CRADLE_HOLD, but the knee in A's right arm is
// B's right knee (the far knee of the top position) and B's left foot is the free one, planted on the far side.
export const CRADLE_HOLD_FAR_A = D(CRADLE_HOLD_A, { hR: O('calf_r', [4, 0, -6], { name: 'Right arm behind the far knee' }) });
export const CRADLE_HOLD_FAR_B = D(CRADLE_HOLD_B, { fR: [27, 2, 72], kR: [0.9, -0.15, 0.3], fpR: -20, fL: [-40, -18, 14], kL: [-0.2, -0.1, 1], fpL: 0 });
export const CRADLE_HOLD_FAR = [CRADLE_HOLD_FAR_A, CRADLE_HOLD_FAR_B];

// ---------------------------------------------------------------- SPLADLE (the hold of the spladle)
// B is on the upper back with the head toward +x and the hips rolled up into A's lap, legs split: the left leg is hugged
// to A's chest, the right leg is laced by A's left leg and stretched out along the mat. A sits behind B's hips, leaning back.
export const SPLADLE_HOLD_B = PW({ base: [-28, 2], yaw: 180, pel: [0, 0, 44], pitch: 205, spine: 50, head: 30, fyL: 0, fyR: 0, kL: [0.2, 0.6, 0.6], kR: [0, -1, 0.3], fpL: -30, fpR: -30 },
  { hL: [24, -34, 9], hR: [22, 36, 9], fL: [-86, -38, 72], fR: [-60, 68, 14] });
/** A's two arms around B's left leg (B posed as `b`): the right arm hooked under the knee, the left hand on the thigh. */
export const legHug = (b, dR = [0, 0, 0], dL = [0, 0, 0]) => {
  const k = jointOf(b, 'calf_l'), h = jointOf(b, 'thigh_l');
  return { hR: onAt(b, 'calf_l', plus(plus(k, [-2, -7, -3]), dR), { name: 'Right arm under the far knee' }),
    hL: onAt(b, 'thigh_l', plus(plus(mid(k, h, 0.15), [-2, 8, 3]), dL), { name: 'Left hand on the far thigh' }) };
};
export const SPLADLE_HOLD_A = PW({ base: [-60, 0], yaw: 0, pel: [0, 0, 22], pitch: -14, spine: 30, head: -4, ...legHug(SPLADLE_HOLD_B),
  kL: [0.3, 0.4, 1], kR: [0.6, -0.5, 1], fpL: -20 }, { fL: [-36, 50, 28], fR: [-26, -36, 14] });
export const SPLADLE_HOLD = [SPLADLE_HOLD_A, SPLADLE_HOLD_B];

/** Locked hands of a cradle: both wrists at one point between B's neck and the cradled knee (B posed as `b` on that key),
 *  moved by `d`; the elbows are turned out so that the arms wrap the head and the knee. */
export const cradleLock = (b, knee = 'calf_l', d = [0, 0, 0], elbows = {}) => {
  const at = plus(mid(jointOf(b, 'neck_01'), jointOf(b, knee)), d);
  return { hL: onAt(b, 'neck_01', plus(at, [3, 0, 0]), { name: 'Left arm around the head, hands locked' }),
    hR: onAt(b, knee, plus(at, [-3, 0, 0]), { name: 'Right arm behind the knee, hands locked' }), eL: [0.5, 0.8, -0.3], eR: [-0.5, -0.5, 0.7], ...elbows };
};
