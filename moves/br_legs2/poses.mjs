// Shared helpers and stage poses of the leg-riding turns and escapes, family br_legs2.
// The positions LEGS_RIDE and SIDE_LEGS_RIDE belong to moves/br_legs/poses.mjs and are used unchanged; no new
// position is defined here.  Conventions of tools/poses_base.mjs: pair space x forward, y = A's left, z up.
import { D, O, rot180, util, loadRig } from '../../tools/dsl.mjs';
import { KA, PA, BRIDGE_A } from '../../tools/poses_base.mjs';
import { M, mix, step, KA_FL, KA_FR, PA_FL, PA_FR, W_FL, W_FR, B_T25 } from '../pins/poses.mjs';
import { V } from '../br_legs/poses.mjs';
export { W, V, toW, toBody, toWorld, dir, swap } from '../br_legs/poses.mjs';
export { M, mix, step, KA_FL, KA_FR, PA_FL, PA_FR, W_FL, W_FR };

/**
 * Keys written as [frame, rider, wrestler underneath, { ease, easeTop, easeBot }] -> keys of a clip in which the
 * wrestler underneath is A (the roles are exchanged, the pair is turned half a circle).  The escapes are written in
 * the frame of the ride (rider on the opponent at (22, 0), head toward +x) and turned with this.
 */
export const under = keys => keys.map(([f, top, bot, o = {}]) => {
  const { easeTop, easeBot, ...opt } = o;
  if (easeTop) opt.easeB = easeTop;
  if (easeBot) opt.easeA = easeBot;
  return [f, bot ? rot180(bot) : null, top ? rot180(top) : null, opt];
});

// ---------------------------------------------------------------- knees on the mat
const RIG = loadRig('Male'), THIGH = RIG.leg[0], SHIN = RIG.leg[1];
const RAD = Math.PI / 180, r1 = v => +v.toFixed(1);
/** Hip joint of a pose in pair space [x, y, u]. */
export const hipOf = (p, S) => { const j = util.body(RIG, 0, p).j['thigh_' + S.toLowerCase()]; return [j[2], j[0], j[1]]; };
/**
 * Leg fields (pair space, for V) of a leg whose knee rests on the mat: the knee lies where the thigh reaches the mat
 * in the direction `phi` from the hip, the ankle lies one shin away from the knee in the direction `psi`
 * (degrees in pair space: 0 = +x, 90 = +y).  The hip is read from the pose, so give the finished body.
 */
export function kneel(p, S, phi, psi = 180, { kneeU = 6, ankleU = 11.5, fp = -75 } = {}) {
  const hip = hipOf(p, S), dz = hip[2] - kneeU, r = dz < THIGH ? Math.sqrt(THIGH * THIGH - dz * dz) : 0;
  const knee = [hip[0] + r * Math.cos(phi * RAD), hip[1] + r * Math.sin(phi * RAD), dz < THIGH ? kneeU : hip[2] - THIGH];
  const rr = Math.sqrt(SHIN * SHIN - (ankleU - knee[2]) ** 2), ankle = [knee[0] + rr * Math.cos(psi * RAD), knee[1] + rr * Math.sin(psi * RAD), ankleU];
  const mid = [0, 1, 2].map(i => (hip[i] + ankle[i]) / 2), pole = [0, 1, 2].map(i => +((knee[i] - mid[i]) / 10).toFixed(2));
  return { ['wf' + S]: ankle.map(r1), ['wk' + S]: pole, ['fp' + S]: fp, ['wfy' + S]: r1(psi + 180 - 360 * Math.round((psi + 180) / 360)) };
}
/** V(pose, o) with kneeling legs: K(pose, o, { L: [phi, psi], R: [phi, psi] }). The body fields of `o` are applied first. */
export const K = (pose, o, legs) => { const b = V(pose, o); return V(b, { ...(legs.L ? kneel(b, 'L', ...legs.L) : {}), ...(legs.R ? kneel(b, 'R', ...legs.R) : {}) }); };

// ---------------------------------------------------------------- turning the opponent over the right shoulder (twist +)
// The rider has come out to the opponent's left side (the pins family's place) and walks round the head to the hold:
// sideA = up on the toes beside the left hip, halfA = half way round, overA = sprawled across the chest (the bridge).
// The right toes are planted beside the opponent's left leg, far enough back to keep the knee off his thigh.
export const SIDE_FR = [-54, 36, 12];
/** Rider's body beside the left hip with the given grips; the feet are mat points. */
export const sideA = (o = {}, mat = {}) => M(KA, { base: [7, 17], yaw: -10, pel: [0, 0, 41], pitch: 72, spine: 12, head: -36, ...o }, { fL: KA_FL, fR: SIDE_FR, ...mat });
export const halfA = (a0, o = {}) => D(a0, { base: [20, 34], yaw: -46, pel: [0, 0, 47], pitch: 68, spine: 10, head: -30, ...o });
export const overA = (o = {}) => D(BRIDGE_A, { hL: PA.hL, ...o });
export const HIP = O('pelvis', [4, -4, 14], { name: 'Right hand over the top hip' });
/** The opponent a quarter of the way over (the pins family's B_T25) with the right leg long enough to keep the knee on the mat. */
export const T25 = (o = {}) => D(B_T25, { fR: [-73, -27, 12], ...o });

// ---------------------------------------------------------------- the pair turning on the mat
/**
 * A pose turned about the vertical through `pivot` ([x, y] in pair space) by `ang` degrees: base and yaw change, the
 * body-frame fields turn with the body. Hands on the opponent are left as written, so a grip that runs through several
 * turned keys stays one grip (the editor carries it with the bone). Used for the reversals: the last keys are the end
 * position turned back by the angle the pair still has to spin.
 */
export const spin = (p, ang, pivot = [0, 0]) => {
  const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD), dx = p.base[0] - pivot[0], dy = p.base[1] - pivot[1];
  return { ...p, base: [r1(pivot[0] + dx * c - dy * s), r1(pivot[1] + dx * s + dy * c)], yaw: p.yaw + ang };
};
/** A pair-space offset [x, y, u] turned by `ang` degrees (for the offset of a grip that starts while the pair is turned). */
export const turned = (off, ang) => { const c = Math.cos(ang * RAD), s = Math.sin(ang * RAD); return [r1(off[0] * c - off[1] * s), r1(off[0] * s + off[1] * c), off[2]]; };
