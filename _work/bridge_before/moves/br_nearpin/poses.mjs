// Shared poses, positions and helpers of the Near-Pin series (br_nearpin).
//
// Specs 1 to 3 (NeckBridge, TurnIn, TurnOut): the wrestler on the back performs the technique, so he is A.
// NEARFALL with the roles exchanged: A lies on the back at the origin with the head toward -x and the feet toward +x;
// B lies chest to chest across him from A's right side (pair-space -y), toes at y = -120.
// A turned onto the stomach has his left side toward B, so B stays on the -y side and finishes in the TOP ride there.
// Specs 4 and 5 (Pinfall, TechFall): the game's NEARFALL as it is, A on top across B from +y.
import { D, O, rot180 } from '../../tools/dsl.mjs';
import { state, PA, PB, BRIDGE_A, BRIDGE_B, TURN_B2 } from '../../tools/poses_base.mjs';
import { toBody, M, mix, step, LEGS, PA_FL, PA_FR } from '../pins/poses.mjs';
export { toBody, M, mix, step, LEGS, PA_FL, PA_FR };

const RAD = Math.PI / 180;
/** Pair-space [x, y, u] of a body-frame point [f, l, u] of a wrestler with this base and yaw. */
export const toWorld = (base, yaw, [f, l, u]) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [+(base[0] + f * c - l * s).toFixed(1), +(base[1] + f * s + l * c).toFixed(1), u];
};

// ---------------------------------------------------------------- positions with the roles exchanged
/** NEARFALL, A on the back: A at (0, 0) head toward -x, B across the chest from -y. */
export const [NF_A, NF_B] = state('NEARFALL', true);
/** TOP, A underneath: A on hands and knees at (-22, 0) facing -x, B kneels at A's left hip (-y) with the right arm round the waist. */
export const [DOWN_A, RIDE_B] = state('TOP', true);
/**
 * The game's bridge and turn for A on the back. BR_B (B riding the bridge) and TURN_A are used as they are. BR_A lifts the
 * whole trunk with the head about 30 cm above the mat, so the clips bridge on their own pose with the crown on the mat
 * (A_ARCH in NeckBridge.mjs, B_LAST in Pinfall.mjs).
 */
export const BR_A = rot180(BRIDGE_B), BR_B = rot180(BRIDGE_A), TURN_A = rot180(TURN_B2);

// ---------------------------------------------------------------- B going behind: from across the chest to the ride
// toes of B on the mat (pair space): nearfall, half way round, the TOP ride
export const B_FL0 = toWorld(NF_B.base, NF_B.yaw, NF_B.fL), B_FR0 = toWorld(NF_B.base, NF_B.yaw, NF_B.fR);
export const B_FL1 = [-30, -84, 12], B_FR1 = [22, -78, 12];
export const B_FL2 = toWorld(RIDE_B.base, RIDE_B.yaw, RIDE_B.fL), B_FR2 = toWorld(RIDE_B.base, RIDE_B.yaw, RIDE_B.fR);
/**
 * B's body on the way from the nearfall hold (t = 0) to the ride (t = 1): base, yaw, lean and pelvis are blended,
 * the feet are given as mat points in pair space. Before t = 0.75 the legs are the sprawled legs of the hold,
 * after it the kneeling legs of the ride.
 */
export const ride = (t, o = {}, mat = {}) => M(t < 0.75 ? mix(NF_B, RIDE_B, t) : mix(RIDE_B, NF_B, 1 - t), o, mat);

// ---------------------------------------------------------------- A's legs while he lies on the back
export const A_HEELS = { fL: [-34, -22, 14], fR: [-34, 22, 14] };             // heels pulled in under the knees for the bridge
/** Left-right mirror image of a set of leg fields (for the turn away from B). */
export const legsMirror = l => {
  const v = a => (a ? [a[0], -a[1], a[2]] : a);
  return { fL: v(l.fR), fR: v(l.fL), fpL: l.fpR, fpR: l.fpL, fyL: -l.fyR, fyR: -l.fyL, kL: v(l.kR), kR: v(l.kL) };
};
// building the base from the stomach: knees pulled under, toes dragging (body frame of A, base [-22, 0])
export const KNEES = [
  { fL: [-72, 22, 12], fR: [-72, -22, 12], fpL: -82, fpR: -82, fyL: 12, fyR: -12, kL: [0.1, 0.3, -1], kR: [0.1, -0.3, -1] },
  { fL: [-62, 18, 11], fR: [-59, -18, 11], fpL: -80, fpR: -80, fyL: 12, fyR: -12, kL: [1, 0.3, -0.8], kR: [1, -0.3, -0.8] },
  { fL: [-50, 17, 11], fR: [-48, -17, 11], fpL: -78, fpR: -78, fyL: 12, fyR: -12, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] },
  { fL: [-38, 16, 11], fR: [-37, -16, 11], fpL: -75, fpR: -75, fyL: 12, fyR: -12, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] },
];

// ---------------------------------------------------------------- grips used by more than one clip
export const NECK = (off, name = 'Left arm around the head') => O('neck_01', off, { name });
export const HIP = (off, name = 'Right hand over the hip') => O('pelvis', off, { name });
export const WAIST = (off, name = 'Right arm round the waist') => O('spine_01', off, { name });
export const NEAR_ARM = (off, name = 'Left hand on the near arm') => O('upperarm_l', off, { name });
export { D, O, rot180, PA, PB };

// ---------------------------------------------------------------- the fall and the technical fall (A on top, the game's NEARFALL)
/** Direction given in pair space -> the body frame of a pose with this yaw (knee and elbow poles). */
export const dir = (yaw, w) => toBody([0, 0], yaw, w);
export const B_HEELS = { fL: [-34, -22, 14], fR: [-38, 22, 14] };              // B's heels pulled in under the knees (same body frame as A_HEELS)
/** The fall: A's hips sunk beside B with the chest across both shoulders; B flat, the arms spent. */
export const PRESS_A = D(PA, { pel: [8, 0, 25], pitch: 73, head: -22 });
export const FLAT_B = D(PB, { pel: [0, 0, 13], spine: 0, head: 4, hL: [50, -56, 11], hR: [40, 40, 11], eR: [-0.6, 0.8, -0.2] });

// FALL_END: after the fall. A has let go and kneels up at B's right side (knees where they were in the hold, toes on
// the mat, hands on the thighs); B lies flat on the back, arms out, the left knee half bent and the right leg long.
const FE_A = M(PA, { base: [36, 86], pel: [0, 0, 47], pitch: 8, spine: 14, head: -18, hL: [10, 16, 52], hR: [10, -16, 52],
  kL: [1, 0.25, -0.7], kR: [1, -0.25, -0.7], fpL: -78, fpR: -78 }, { fL: PA_FL, fR: PA_FR });
const FE_B = D(PB, { pel: [0, 0, 13], spine: 2, head: 4, hL: [34, -50, 9], eL: [-0.3, -1, -0.2], hR: [28, 48, 9], eR: [-0.3, 1, -0.2],
  fL: [-56, -22, 13], kL: [-0.1, -0.5, 1], fR: [-72, 20, 9], fpR: 55, fyR: 172, kR: [0, 0.4, 1] });
export const FALL_END = [FE_A, FE_B];

// TECH_END: after the technical fall. A sits back on the heels at B's right side with the hands on the thighs; B has
// rolled to the right hip and sits up facing down the mat, the left knee raised with the forearm on it, the right leg folded.
const TE_A = M(PA, { base: [36, 106], pel: [0, 0, 35], pitch: 14, spine: 20, head: -14, hL: [4, 15, 37], hR: [4, -15, 37],
  kL: [1, 0.3, -0.5], kR: [1, -0.3, -0.5], fpL: -80, fpR: -80 }, { fL: PA_FL, fR: PA_FR });
const TE_B = M(D(PB, { base: [2, 2], yaw: 160, pel: [0, 0, 19], pitch: 0, twist: 0, roll: 10, spine: 34, head: -6, fpL: 0, fpR: -15, fyL: 18, fyR: -20,
  kL: dir(160, [-0.5, -0.25, 1]), kR: dir(160, [-0.3, 0.9, -0.15]), eL: null, eR: null }), {}, { fL: [-44, -14, 14], fR: [-36, 22, 10], hL: [-24, -14, 50], hR: [-8, 36, 18] });
export const TECH_END = [TE_A, TE_B];
