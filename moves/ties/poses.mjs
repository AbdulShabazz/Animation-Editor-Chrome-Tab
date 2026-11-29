// Shared poses of the ties family (standing tie-ups and hand fighting). Same conventions as tools/poses_base.mjs:
// pair space x forward, y = A's left, z up; cm at 178 cm; right-handed (A's right arm works on B's left arm).
// Each control position is exported as a pair [A, B]; `swap(pair)` gives the pair with the roles exchanged.
import { P, D, O, rot180 } from '../../tools/dsl.mjs';

const RAD = Math.PI / 180;
/** Pair-space point [x, y, (z)] -> body-frame target for a pose with this base and yaw (planted feet, free hands). */
export const loc = (base, yaw, v) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), dx = v[0] - base[0], dy = v[1] - base[1];
  return [Math.round((dx * c + dy * s) * 10) / 10, Math.round((-dx * s + dy * c) * 10) / 10, v.length > 2 ? v[2] : 14];
};
/** New pose with some targets written in pair space: X({ fields }, { fL: [x, y], fR: [x, y, u], hL: [x, y, z] }). */
export const X = (o, w = {}) => { const p = P(o); for (const k in w) p[k] = loc(p.base, p.yaw, w[k]); return p; };
/** Variant of a pose with some targets written in pair space (feet stay on their mat marks when base or yaw change). */
export const DX = (p0, o = {}, w = {}) => { const p = D(p0, o); for (const k in w) p[k] = loc(p.base, p.yaw, w[k]); return p; };
/** The pair with the roles exchanged: A takes B's pose and place. */
export const swap = ([a, b]) => [rot180(b), rot180(a)];

// Mat marks of the feet in the collar tie (TA / TB), pair space.
export const TIE_FEET = { AL: [-29, 12], AR: [-71, -26], BL: [29, -12], BR: [71, 26] };

// ---------------------------------------------------------------- UNDERHOOK (right)
// A's right arm is under B's left arm with the hand on the back of the shoulder, left hand on B's right elbow,
// hips in and the head on the underhook side; B's left shoulder is lifted, the posture raised and turned.
export const UH_A = X({ base: [-28, -14], yaw: 10, pel: [0, 0, 75], pitch: 24, spine: 16, stw: 10, head: -22, hyaw: -15, shR: 20,
  hR: O('upperarm_l', [7, -2, 3], { name: 'Right underhook, hand on the back of the shoulder' }), hL: O('lowerarm_r', [-2, 0, -2], { name: 'Left hand on the elbow' }),
  eR: [0.2, -0.6, -0.8] }, { fL: [-14, 8], fR: [-44, -34] });
export const UH_B = X({ base: [40, 4], yaw: 174, pel: [0, 0, 82], pitch: 14, roll: 8, spine: 12, stw: -6, head: -14, hyaw: 10, shL: 25,
  hL: O('upperarm_r', [-8, -2, 2], { name: 'Left arm over the underhook' }), hR: O('upperarm_l', [-2, 6, 4], { name: 'Right hand posted on the shoulder' }),
  eL: [0, 0.8, 0.5] }, { fL: [29, -12], fR: [60, 24] });
export const UNDERHOOK = [UH_A, UH_B];
export const UNDERHOOKED = swap(UNDERHOOK);     // roles exchanged: B has the underhook, A is lifted and turned

// ---------------------------------------------------------------- DOUBLE UNDERHOOK
// Both of A's arms are under B's arms with the hands high on the back, hips in, head on the left of B's jaw;
// B's elbows are flared over the top and the weight is back on the heels.
export const DU_A = X({ base: [-12, -8], pel: [0, 0, 75], pitch: 16, spine: 18, head: -14, hyaw: 20,
  hR: O('spine_03', [13, -9, 2], { name: 'Right underhook, hand on the back' }), hL: O('spine_03', [13, 9, 2], { name: 'Left underhook, hand on the back' }),
  eR: [0.1, -0.8, -0.6], eL: [0.1, 0.8, -0.6] }, { fL: [0, 12], fR: [-28, -26] });
export const DU_B = X({ base: [30, 6], yaw: 180, pel: [-3, 0, 84], pitch: -2, spine: 12, head: -8, hyaw: 15, shL: 20, shR: 20,
  hL: O('upperarm_r', [-7, 0, 6], { name: 'Left arm over the top' }), hR: O('upperarm_l', [-7, 0, 6], { name: 'Right arm over the top' }),
  eL: [0.2, 1, 0.5], eR: [0.2, -1, 0.5] }, { fL: [29, -12], fR: [55, 22] });
export const DOUBLE_UNDERHOOK = [DU_A, DU_B];

// ---------------------------------------------------------------- OVER-UNDER (pummeling position, symmetric)
// Chest to chest, heads side by side. OU: each wrestler has the right arm under the opponent's left arm (hand on the
// shoulder blade) and the left arm over the opponent's right arm (hand on the elbow). OU2: the same after one swim
// (left arm under, right arm over). The feet stay on the same mat marks.
export const OU_A = X({ base: [-30, -8], pel: [0, 0, 75], pitch: 24, spine: 18, stw: 8, head: -18, hyaw: 8,
  hR: O('spine_03', [8, -18, -2], { name: 'Right underhook' }), hL: O('lowerarm_r', [0, 0, 1], { name: 'Left overhook, hand on the elbow' }),
  eR: [0.2, -0.6, -0.8], eL: [0, 0.9, 0.2] }, { fL: [-29, 12], fR: [-50, -28] });
export const OU_B = rot180(OU_A);
export const OVER_UNDER = [OU_A, OU_B];
export const OU2_A = DX(OU_A, { base: [-33, -5], stw: -8, hL: O('spine_03', [8, 18, -2], { name: 'Left underhook' }), hR: O('lowerarm_l', [0, 0, 1], { name: 'Right overhook, hand on the elbow' }),
  eL: [0.2, 0.6, -0.8], eR: [0, -0.9, 0.2] }, { fL: [-29, 12], fR: [-50, -28] });
export const OU2_B = rot180(OU2_A);

// ---------------------------------------------------------------- HEAD CHANCERY (right, standing)
// B is bent forward with the head held at A's right hip: A's right arm is wrapped over the neck with the forearm under the
// chin line and the hand at the far side of the jaw, the left hand holds B's right elbow, the chest weighs on the shoulders.
// B hangs on the wrist with the left hand and posts the right hand on A's thigh.
export const HC_A = X({ base: [-32, 6], yaw: -8, pel: [0, 0, 74], pitch: 40, spine: 24, stw: -8, head: -30, hyaw: -6, shR: -10,
  hR: O('head', [2, 8, -9], { name: 'Right arm around the head, hand at the far jaw' }), hL: O('lowerarm_r', [0, 3, 0], { name: 'Left hand on the elbow' }),
  eR: [0.2, -0.7, -0.7], eL: [0, 0.8, -0.4] }, { fL: [-14, 22], fR: [-50, -16] });
export const HC_B = X({ base: [44, -6], yaw: 186, pel: [0, 0, 76], pitch: 60, spine: 24, head: -4,
  hL: O('hand_r', [2, -4, 0], { name: 'Left hand on the wrist' }), hR: O('thigh_l', [6, 0, -8], { name: 'Right hand posted on the thigh' }),
  eL: [0.3, 0.6, -0.6] }, { fL: [29, -12], fR: [62, 22] });
export const HEAD_CHANCERY = [HC_A, HC_B];

// ---------------------------------------------------------------- INSIDE TIE
// Forehead to forehead. A has inside biceps ties: both hands inside B's arms in the crook of the elbows, elbows in.
// B's hands are outside on A's upper arms (triceps), the arms pushed open with the elbows flared.
// OUTSIDE_TIE is the same position with the roles exchanged (A outside, B inside).
export const IT_A = X({ base: [-60, 0], pel: [0, 0, 73], pitch: 38, spine: 24, head: -26,
  hR: O('lowerarm_l', [-2, 3, 2], { name: 'Right inside tie on the biceps' }), hL: O('lowerarm_r', [-2, -3, 2], { name: 'Left inside tie on the biceps' }),
  eR: [0.2, -0.3, -1], eL: [0.2, 0.3, -1] }, { fL: [-46, 17], fR: [-84, -17] });
export const IT_B = X({ base: [64, 0], yaw: 180, pel: [0, 0, 74], pitch: 36, spine: 24, head: -28,
  hL: O('upperarm_r', [10, -7, -8], { name: 'Left hand outside on the triceps' }), hR: O('upperarm_l', [10, 7, -8], { name: 'Right hand outside on the triceps' }),
  eL: [0.1, 1, 0.1], eR: [0.1, -1, 0.1] }, { fL: [54, -17], fR: [92, 17] });
export const INSIDE_TIE = [IT_A, IT_B];
export const OUTSIDE_TIE = swap(INSIDE_TIE);

// ---------------------------------------------------------------- ELBOW TIE (right)
// A's right hand is cupped behind B's left elbow and has pulled it across and down to the right hip, the left hand holds
// the collar; B's left shoulder is dragged forward and off line, the left foot has stepped in to catch the weight.
export const ET_A = X({ base: [-52, -14], yaw: 10, pel: [0, 0, 73], pitch: 35, spine: 22, head: -28, hyaw: -6,
  hR: O('lowerarm_l', [3, -3, 1], { name: 'Right hand cupped behind the elbow' }), hL: O('neck_01', [8, -2, 5], { name: 'Left hand on the collar' }),
  eR: [-0.4, -0.7, -0.5], eL: [0, 0.6, 0.7] }, { fL: [-29, 12], fR: [-71, -26] });
export const ET_B = X({ base: [46, 4], yaw: 166, pel: [0, 0, 72], pitch: 46, roll: -8, spine: 24, stw: -6, head: -22, hyaw: 14,
  hR: O('upperarm_l', [-2, 6, 4], { name: 'Right hand posted on the shoulder' }), eL: [0.2, 0.5, -0.8] }, { fL: [16, -4], fR: [64, 26], hL: [-24, 2, 90] });
export const ELBOW_TIE = [ET_A, ET_B];

// ---------------------------------------------------------------- WRIST TIE (right, baseball-bat grip)
// A holds B's left wrist with both hands, right hand nearer the hand and left hand above it, pulled to the right hip;
// A has stepped off line to the right. B's arm is straight, the left shoulder dropped and the weight on the lead foot.
export const WT_GRIP_R = O('hand_l', [-1, 0, 1], { name: 'Right hand on the wrist' });
export const WT_GRIP_L = O('hand_l', [7, 2, 2], { name: 'Left hand above it on the forearm' });
export const WT_A = X({ base: [-50, -24], yaw: 26, pel: [0, 0, 72], pitch: 34, spine: 22, stw: -12, head: -28, hyaw: -8,
  hR: WT_GRIP_R, hL: WT_GRIP_L, eR: [-0.5, -0.7, -0.4], eL: [0.3, 0.5, -0.8] }, { fL: [-42, 6], fR: [-66, -48] });
export const WT_B = X({ base: [50, 2], yaw: 168, pel: [0, 0, 71], pitch: 46, roll: -12, spine: 24, stw: -8, head: -26, hyaw: 12,
  eL: [0, 0.4, -1], eR: [0.2, -0.5, -0.8] }, { fL: [30, -12], fR: [84, 17], hL: [-33, -34, 78], hR: [8, 12, 84] });
export const WRIST_TIE = [WT_A, WT_B];

// Every control position of the family by name ([A, B] pairs), for chaining.
export const TIES = { UNDERHOOK, UNDERHOOKED, DOUBLE_UNDERHOOK, OVER_UNDER, HEAD_CHANCERY, INSIDE_TIE, OUTSIDE_TIE, ELBOW_TIE, WRIST_TIE };
