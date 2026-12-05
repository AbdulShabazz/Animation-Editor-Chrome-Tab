// Shared poses of the cradle family. Same conventions as tools/poses_base.mjs (pair space, cm at 178 cm, right-handed).
import { P, D, O, loadRig, util } from '../../tools/dsl.mjs';
import { SL_A, SL_B } from '../br_legs/poses.mjs';
import { W, onAt as onAtP, thighPt, joints } from '../br_peterson/poses.mjs';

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

// ---------------------------------------------------------------- SPLADLE (the hold of the spladle; redefined 2026-12-04)
// Mr Shabazz's photo of the end. The spladle starts on SIDE_LEGS_RIDE (moves/br_legs/poses.mjs): A rides across B's back
// from B's right side with the left leg laced in B's right leg; B comes up on the hands and the free foot, A takes the far
// leg and B rolls forward over the head. Written in pair space with W() of moves/br_peterson/poses.mjs.
// B is on the upper back with the head toward -x (where his hands were), both shoulders on the mat (15.0 cm, the chest
// 23 degrees from the ceiling: inside the near-fall criteria) and the hips up against A's belly; the far (left) knee is
// pulled up toward his left shoulder, the near (right) leg is laced by A's left leg and stretched out along the mat.
// A lies on his right side, curled round B's hips in front of them (twisted 60 degrees: the chest half toward the mat, so
// his own shoulders are not exposed): the head under the raised knee, the right arm under the far thigh, the left arm over
// the knee, the left leg laced over B's right leg, the right leg along the mat.
const SB_JOINTS = (p) => joints(p, 1);
export const SPLADLE_HOLD_B = W(SL_B, { at: [80, 0, 32], pitch: 248, twist: 0, roll: 0, spine: 4, head: 14, hyaw: 0,
  whL: [40, 46, 9], weL: [-0.2, 1, 0.3], whR: [36, -46, 9], weR: [-0.2, -1, 0.3],
  legL: [[70, 32, 56], [92, 44, 78]], fpL: 0, legR: [[104, -30, 26], [126, -50, 16]], fpR: 20, wfyR: 0 });
const SH_KNEE = SB_JOINTS(SPLADLE_HOLD_B).calf_l;
/** A's left arm over the far knee, as the hold has it. */
export const SPLADLE_KNEE = onAtP(SPLADLE_HOLD_B, 'calf_l', [SH_KNEE[0] + 3, SH_KNEE[1] + 2, SH_KNEE[2] + 7], { name: 'Left arm over the far knee' });
/** A's right arm under the far thigh, as the hold has it. */
export const SPLADLE_THIGH = onAtP(SPLADLE_HOLD_B, 'thigh_l', thighPt(SPLADLE_HOLD_B, 'l', 0.65, 0, [2, 0, -8]), { name: 'Right arm under the far thigh' });
export const SPLADLE_HOLD_A = W(SL_A, { at: [115, -20, 24], yaw: 112, pitch: 78, twist: 60, spine: 22, head: -14, hyaw: 10,
  hL: SPLADLE_KNEE, hR: SPLADLE_THIGH,
  legR: [[126, -52, 14], [110, -86, 17]], fpR: -30, legL: [[102, -48, 36], [121, -47, 19]], fpL: -20 });
export const SPLADLE_HOLD = [SPLADLE_HOLD_A, SPLADLE_HOLD_B];

/** Locked hands of a cradle: both wrists at one point between B's neck and the cradled knee (B posed as `b` on that key),
 *  moved by `d`; the elbows are turned out so that the arms wrap the head and the knee. */
export const cradleLock = (b, knee = 'calf_l', d = [0, 0, 0], elbows = {}) => {
  const at = plus(mid(jointOf(b, 'neck_01'), jointOf(b, knee)), d);
  return { hL: onAt(b, 'neck_01', plus(at, [3, 0, 0]), { name: 'Left arm around the head, hands locked' }),
    hR: onAt(b, knee, plus(at, [-3, 0, 0]), { name: 'Right arm behind the knee, hands locked' }), eL: [0.5, 0.8, -0.3], eR: [-0.5, -0.5, 0.7], ...elbows };
};

// ---------------------------------------------------------------- calm (2026-12-03)
/** The pair-space [x, y, z] of a pose's numeric hand or foot target (the inverse of loc). */
export const world = (o, v) => { const y = (o.yaw || 0) * RAD, c = Math.cos(y), s = Math.sin(y);
  return [+(o.base[0] + v[0] * c - v[1] * s).toFixed(1), +(o.base[1] + v[0] * s + v[1] * c).toFixed(1), v[2]]; };
/** `to` standing on the feet of `from`: the same places on the mat, foot yaw and pitch, so the feet stay planted between them. */
export const sameFeet = (to, from) => {
  const q = { ...to };
  for (const sd of ['L', 'R']) {
    q['f' + sd] = loc(to, world(from, from['f' + sd]));
    const fy = (from.yaw || 0) + (from['fy' + sd] ?? (sd === 'L' ? 12 : -12)) - (to.yaw || 0);
    q['fy' + sd] = Math.round(((fy % 360) + 540) % 360 - 180);
    if (from['fp' + sd] !== undefined) q['fp' + sd] = from['fp' + sd];
  }
  return q;
};
/** The tail of the late cradles (tailKeys() of ./_late.mjs, passed in), calmed: B comes out of the roll on the knees at the
 *  height of the exposure instead of rising high on the elbow and dropping again (a bounce), and every foot moves once
 *  between its plants: A's feet stay where they land on the back through the bridge and go straight to the base; B's knees
 *  stay where he takes the exposure through the bridge, go once to the near side and once into the ride. */
export function calmTail(tk) {
  const [[f0, aOver, bUnder], [f1, aBack, bElbow, o1], [f2, aNfx, bTop0, o2], [f3, aBridge, bRide, o3], [f4, aTurn, bFollow, o4], [f5, aPush, bHip, o5], [f6, aBase, bRide2, o6], [f7, aEnd, bEnd, o7]] = tk;
  const bTop = D(bTop0, { pel: [0, 0, 34] });
  // the feet are still coming down on f1 (8 cm above the plants), so that they do not slide on past them
  const up = p => ({ ...p, fL: [p.fL[0], p.fL[1], p.fL[2] + 8], fR: [p.fR[0], p.fR[1], p.fR[2] + 8] });
  return [
    [f0, aOver, { ...bUnder, fR: [bUnder.fR[0], bUnder.fR[1], 22] }],   // B's right foot clear of the mat as he rolls out
    [f1, up(sameFeet(aBack, aNfx)), up(sameFeet(D(bElbow, { pel: [0, 0, 36] }), bTop)), o1],
    [f2, aNfx, bTop, o2],
    [f3, sameFeet(aBridge, aNfx), sameFeet(bRide, bTop), o3],
    [f4, aTurn, sameFeet(bFollow, bHip), o4],
    [f5, sameFeet(aPush, aBase), bHip, o5],
    [f6, aBase, sameFeet(bRide2, bEnd), o6],
    [f7, aEnd, bEnd, o7],
  ].map(k => (k[3] ? k : k.slice(0, 3)));
}
