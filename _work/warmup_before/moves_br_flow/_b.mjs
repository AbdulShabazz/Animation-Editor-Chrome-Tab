// Positions and helpers of the match-flow clips Stalemate, StalemateMat, ToTheStartingLineDone, WinnerSuccess,
// WinnerFail and WinnerTournamentSuccess (family br_flow). Files that start with "_" are not specs.
// Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm.
import { stand, toBody } from '../starts/poses.mjs';

const RAD = Math.PI / 180, r1 = v => +v.toFixed(2);

// ---------------------------------------------------------------- walker states (see walk() in moves/starts/poses.mjs)
/** The two ends of the starting line (STAND_OUT of _stand.mjs) and the centre (CENTER below), as fresh walker states. */
export const outA = () => ({ at: [-128, 0], yaw: 0, L: [-128, 11, 14, 8], R: [-128, -11, 14, -8] });
export const outB = () => ({ at: [128, 0], yaw: 180, L: [128, -11, 14, 188], R: [128, 11, 14, 172] });
export const ctrA = () => ({ at: [-45, 0], yaw: 0, L: [-45, 11, 14, 8], R: [-45, -11, 14, -8] });
export const ctrB = () => ({ at: [45, 0], yaw: 180, L: [45, -11, 14, 188], R: [45, 11, 14, 172] });

// ---------------------------------------------------------------- positions
/** CENTER: the match is over. Both wrestlers upright and relaxed at the centre of the mat, facing each other 90 cm
 *  apart (pelvis to pelvis), arms hanging, hands released. End of ToTheStartingLineDone, start of the Winner clips. */
export const CENTER_A = stand(ctrA());
export const CENTER_B = stand(ctrB());
export const CENTER = [CENTER_A, CENTER_B];

// ---------------------------------------------------------------- helpers
/** Pair-space point [x, y, z] -> hand target [f, l, u] of a body standing at st.at and facing st.yaw. */
export const hw = (st, w) => [...toBody(st.at, st.yaw, w), w[2]];
/** Hands on the hips (wrists on the hip bones, elbows out) for a pelvis `h` high. */
export const hipL = (h = 90) => ({ hL: [0, 19, h + 11], eL: [-0.5, 1, 0.1] });
export const hipR = (h = 90) => ({ hR: [0, -19, h + 11], eR: [-0.5, -1, 0.1] });
export const hips = (h = 90) => ({ ...hipL(h), ...hipR(h) });
/** Elbow of an arm that reaches forward for a handshake: down and a little out. */
export const REACH_R = { eR: [-0.3, -0.4, -0.85] };
/** Elbows of free, bent arms: the library's own default (out and down) instead of stand()'s hanging arms. */
export const FREE = { eL: null, eR: null };
/** Steps of walk() taken backwards: the arms swing the other way and the foot is lifted less. */
export const back = steps => steps.map(s => {
  const sign = s.foot === 'L' ? 1 : -1;
  return { swing: -5, lift: 6, ...s, pose: { stw: sign * 3, ...(s.pose || {}) } };
});
/** Walker state of a body standing at `at` and facing `yaw`, feet `w` cm apart and toed out `out` degrees. */
export const feet = (at, yaw, w = 22, out = 8) => {
  const s = Math.sin(yaw * RAD), c = Math.cos(yaw * RAD), h = w / 2;
  return { at, yaw, L: [r1(at[0] - s * h), r1(at[1] + c * h), 14, yaw + out], R: [r1(at[0] + s * h), r1(at[1] - c * h), 14, yaw - out] };
};
/** Kneeling ankle (the toes stay where they are, foot pitch -75, ankle 11 high) of a flat standing ankle [x, y, 14, yaw]:
 *  the inverse of flatOf() in moves/starts/poses.mjs. */
export const kneelOf = f => [r1(f[0] + 17.3 * Math.cos(f[3] * RAD)), r1(f[1] + 17.3 * Math.sin(f[3] * RAD)), 11, f[3], -75];
/** Point of the mat under the pelvis of a body kneeling on the kneeling ankles L and R: `d` cm in front of them. */
export const kneelAt = (L, R, yaw, d = 36) => [r1((L[0] + R[0]) / 2 + d * Math.cos(yaw * RAD)), r1((L[1] + R[1]) / 2 + d * Math.sin(yaw * RAD))];
