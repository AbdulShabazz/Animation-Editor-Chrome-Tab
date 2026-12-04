// Fireman's series (animation branch): the loaded fireman's carry and its scrap.
// Right-handed: A's left hand controls B's right arm, A's right arm goes through the crotch around B's right thigh.
// Same conventions as tools/poses_base.mjs (pair space x forward, y = A's left, z up, cm at 178 cm).
import { P, D, O, util, loadRig } from '../../tools/dsl.mjs';
import { PA, PB } from '../../tools/poses_base.mjs';
import { air, mat, grip, LAND_B } from '../throws/poses.mjs';

export { air, mat, grip };
const RAD = Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
const turn = (v, deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
const plus = (p, d) => [r1(p[0] + d[0]), r1(p[1] + d[1]), r1(p[2] + d[2])];
export const kneel = { kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8], fpL: -75, fpR: -75 };
/** Pair-space ankles of a wrestler kneeling on both knees at `base`, facing `yaw`: feet `back` cm behind the hips, `half` cm either side. */
export const knees = (base, yaw = 0, back = 32, half = 17) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return { fL: [r1(base[0] - c * back - s * half), r1(base[1] - s * back + c * half), 11, yaw], fR: [r1(base[0] - c * back + s * half), r1(base[1] - s * back - c * half), 11, yaw] };
};
/** A pose on both knees; `limbs` (pair space, see mat()) replace the kneeling feet or add free hands. */
export const kn = (o, limbs = {}, back, half) => mat({ ...kneel, ...o }, { ...knees(o.base, o.yaw || 0, back, half), ...limbs });
/** A pose of a wrestler carried off the mat: legs in the pelvis frame (see air()), free hands (or posted feet) in pair space. */
export const up = (o, legs = {}, hands = {}) => mat(air(o, legs), hands);
// Estimated joint of a pose in pair space [x, y, z] (ci: 0 = A, 1 = B).
const RIG = loadRig('Male');
export const joint = (pose, ci, bone) => { const j = util.body(RIG, ci, P(pose)).j[bone]; return [j[2], j[0], j[1]]; };
/**
 * B lying across A's shoulders: the angles of `o` are kept, base and pelvis height are worked out so that B's belly
 * (spine_02) is `off` from A's neck in pose `a`; `off` = [toward A's front, toward A's left, up], cm. The default is FIREMANS.
 */
export function across(a, o, off = [-7.8, -0.8, 12.6]) {
  const n = joint(a, 0, 'neck_01'), s = joint({ ...o, base: [0, 0], pel: [0, 0, 0] }, 1, 'spine_02'), d = turn(off, a.yaw || 0);
  return { ...o, base: [r1(n[0] + d[0] - s[0]), r1(n[1] + d[1] - s[1])], pel: [0, 0, r1(n[2] + d[2] - s[2])] };
}

// The two holds of the carry, placed on B's body as it is in pose `b` (see grip() in moves/throws/poses.mjs):
// the right arm through the crotch with the hand on the back of the right thigh, the left hand on the right arm.
export const crotch = b => grip(b, 1, 'thigh_r', [-6, 6, -8], { name: 'Right arm through the crotch' });
export const tri = b => grip(b, 1, 'upperarm_r', [6, 0, -10], { name: 'Left hand on the triceps' });

// ---------------------------------------------------------------- FIREMANS
// The fireman's carry is loaded. A kneels on both knees facing +y; B lies face down across A's shoulders with the head
// on A's left (-x) and the legs on A's right (+x). A's right arm is through the crotch around B's right thigh, the left
// hand pulls B's right arm down across A's chest. B's free (left) hand reaches down for the mat.
export const fmB = { base: [42, 14], yaw: 188, pel: [0, 0, 112], pitch: 88, spine: 18, head: 2, hyaw: 20 };
export const FM_HANG = { fL: [32, 14, -56], fR: [22, -13, -60] };
export const FM_B = up(fmB, FM_HANG, { hL: [-16, -10, 68], hR: [13, 26, 73] });
export const FM_ARM = O('lowerarm_r', [1, -3, 0], { name: 'Left hand pulls the arm down' });
export const FM_LEG = crotch(fmB);
export const fmA = { base: [22, -12], yaw: 92, pel: [0, 0, 50], pitch: 28, spine: 12, head: -20, hyaw: -12, hL: FM_ARM, hR: FM_LEG, eL: [-0.6, -0.2, -0.8], eR: [0.3, -0.9, 0.2] };
export const FM_A = kn(fmA);
export const FIREMANS = [FM_A, FM_B];
/**
 * B carried on A's shoulders while A is in pose `a` (the fields of a pose, not a finished pose): the angles of fmB
 * with `o` over them. `legs` hang in the pelvis frame (see air()). `h` places the hands and posted feet:
 *   hL / hR  an O(...) grip or a pair-space point; fL / fR  a foot posted on the mat (pair space)
 *   hLd      the free left hand as an offset from his own left shoulder (default: reaching down for the mat)
 *   hRd      the held right hand as an offset from A's neck (default: pulled down across A's chest)
 * Both offsets are written for the FIREMANS position and turn with the wrestlers.
 */
export function carry(a, o = {}, legs = FM_HANG, h = {}, off) {
  const bo = across(a, { ...fmB, ...o }, off);
  const hands = {
    hL: h.hL || plus(joint(bo, 1, 'upperarm_l'), turn(h.hLd || [-15, 2, -39], bo.yaw - 188)),
    hR: h.hR || plus(joint(a, 0, 'neck_01'), turn(h.hRd || [-8, 7, -24], (a.yaw || 0) - 92)),
  };
  for (const k of ['fL', 'fR']) if (h[k]) hands[k] = h[k];
  return up(bo, legs, hands);
}

/**
 * The end of the carry as key rows, from the frame `f` on which A, turned the corner to face -y, bows: B comes off the
 * front of the shoulders (f, f + 3) and lands on the back (f + 7) and stays down; A, who keeps the arm (`arm`: his
 * left-hand grip until the landing), drops across the chest from the knees (f + 8) and onto it (f + 14). The caller
 * settles both into NEARFALL with one key. Calmed 2026-12-03: B lands still a little turned (LAND_B of moves/throws/poses.mjs) so that
 * the turn, not a rebound, flattens him; he is no longer pressed flat on f + 14.
 */
export function dumpKeys(f, arm = FM_ARM) {
  const a0 = { base: [37, 46], yaw: 265, pel: [0, 0, 46], pitch: 60, spine: 20, stw: 16, head: -6, hL: arm, ...kneel };
  const b0 = { base: [13, -2], yaw: 355, pel: [0, 0, 88], pitch: 86, twist: 20, spine: 14, head: 8 };
  return [
    [f, mat(a0, { fL: [52, 80, 11, 265], fR: [20, 82, 11, 265], hR: [4, 10, 60] }),
        air(b0, { fL: [14, 14, -66], fR: [-4, -12, -64], hL: [30, 30, 54], hR: [36, -20, 44] })],
    [f + 3, mat({ ...a0, base: [37, 50], yaw: 272, pel: [0, 0, 48], pitch: 44, spine: 16, stw: 0, head: -8 }, { fL: [52, 82, 11, 268], fR: [20, 84, 11, 268], hR: [6, 16, 50] }),
        air({ base: [6, -2], yaw: 358, pel: [0, 0, 58], pitch: 88, twist: 104, spine: 14, head: 14 }, { fL: [18, 14, -60], fR: [2, -12, -64], hL: [28, 32, 58], hR: [34, -24, 44] })],
    [f + 7, null, D(LAND_B, { hR: [58, 34, 30] }), { ease: 'in' }],
    [f + 8, mat({ ...PA, base: [36, 56], pel: [0, 0, 42], pitch: 66, spine: 12, head: -16, hL: tri(LAND_B), fpL: -75, fpR: -75 }, { fL: [52, 90, 12], fR: [18, 94, 12] }), null],
    [f + 14, D(PA, { pel: [0, 0, 37], pitch: 73, head: -20 }), null, { ease: 'out' }],
  ];
}

// ---------------------------------------------------------------- FIREMANS_SCRAP
// B has stuffed the carry. A is on both knees facing B with the head outside B's right hip and still holds the arm and
// the leg; B's hips are sprawled back, the legs wide on the toes, the chest heavy on A's shoulders, the left arm
// whizzering A's right arm, the held right arm hanging over A's left shoulder blade with the hand on the ribs.
export const fsA = { base: [4, 21], yaw: 6, pel: [0, 0, 44], pitch: 68, spine: 12, head: -18, hyaw: 14 };
export const fsB = { base: [72, 4], yaw: 184, pel: [0, 0, 59], pitch: 50, spine: 22, head: -26, hyaw: -10, fpL: -50, fpR: -50 };
export const FS_FEET = { fL: [108, -28, 13], fR: [114, 34, 13] };
export const FS_ARM = tri(fsB);
export const FS_LEG = grip(fsB, 1, 'thigh_r', [-6, 5, -14], { name: 'Right arm through the crotch' });
export const FS_WHIZ = grip(fsA, 0, 'upperarm_r', [-2, -6, -8], { name: 'Whizzer over the right arm' });
export const FS_POST = grip(fsA, 0, 'spine_02', [-10, 14, -6], { name: 'Right hand on the ribs' });
export const FS_HOLD = { hL: FS_ARM, hR: FS_LEG, eL: [0, 0.8, -0.6], eR: [0, -0.5, -0.9] };
export const FS_STUFF = { hL: FS_WHIZ, hR: FS_POST, eL: [0, -0.8, 0.6], eR: [0.2, -0.5, 0.8] };
export const FS_A = kn({ ...fsA, ...FS_HOLD });
export const FS_B = mat({ ...fsB, ...FS_STUFF }, FS_FEET);
export const FIREMANS_SCRAP = [FS_A, FS_B];
