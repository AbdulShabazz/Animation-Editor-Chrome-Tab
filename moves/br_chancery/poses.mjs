// Positions and helpers of the front headlock / head chancery family (branch clips).
// Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm at
// 178 cm. Right-handed: A's RIGHT arm is the arm around the head; the left-hand positions come from mirroring.
// Every position grows out of FRONTHEAD (FA over FB): B kneels facing -x with the knees near x = 50 and the head near
// x = -25, A is in front of the head. In the chancery A has moved to B's right shoulder (pair +y, A's left).
// Positions: CHANCERY, CHANCERY_SCRAP, CHANCERY_LOCK, CHANCERY_NOLOCK (each a pair [A, B]).
import { P, D, O } from '../../tools/dsl.mjs';
import { GO_A, OA, OB } from '../../tools/poses_base.mjs';

const rad = d => d * Math.PI / 180, r1 = v => Math.round(v * 10) / 10;
/** Pair-space point [x, y, z] -> the [f, l, u] triple of a body with this base and yaw. */
export const at = (base, yaw, pt) => {
  const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), dx = pt[0] - base[0], dy = pt[1] - base[1];
  return [r1(dx * c + dy * s), r1(-dx * s + dy * c), pt[2] ?? 14];
};
/** Body-frame triple [f, l, u] of a body with this base and yaw -> pair-space point. */
export const out = (base, yaw, v) => {
  const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw));
  return [r1(base[0] + v[0] * c - v[1] * s), r1(base[1] + v[0] * s + v[1] * c), v[2]];
};
const LIMBS = ['hL', 'hR', 'fL', 'fR'];
/**
 * Pose from a DESCRIPTION: the fields of P(), but every numeric hL / hR / fL / fR is a point in PAIR SPACE
 * [x, y, z], so a planted foot or a posted hand keeps the same numbers while base and yaw change. O(...) grips pass
 * through. Descriptions are plain objects: vary one with a spread, Q({ ...d, base: [...], yaw: ... }).
 */
export const Q = d => {
  const { eLw, eRw, ...rest } = d, p = P(rest);
  for (const k of LIMBS) if (Array.isArray(d[k])) p[k] = at(p.base, p.yaw, d[k]);
  // eLw / eRw: the direction the elbow points, written in pair space [x, y, z]
  if (eLw) p.eL = dir(p.yaw, eLw);
  if (eRw) p.eR = dir(p.yaw, eRw);
  return p;
};
const dir = (yaw, v) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)); return [r1(v[0] * c + v[1] * s), r1(-v[0] * s + v[1] * c), v[2]]; };
/** Description of a library pose (the inverse of Q); the pelvis offset is folded into the base. */
export const toQ = p => {
  const b = out(p.base, p.yaw, [p.pel[0], p.pel[1], 0]), d = { ...p, base: [b[0], b[1]], pel: [0, 0, p.pel[2]] };
  for (const k of LIMBS) if (Array.isArray(p[k])) d[k] = out(p.base, p.yaw, p[k]);
  return d;
};
/** The variant used on almost every key: description + place, facing, pelvis height and pitch + other fields. */
export const V = (d, x, y, yaw, z, pitch, o = {}) => Q({ ...d, base: [x, y], yaw, pel: [0, 0, z], pitch, ...o });

/** O() with the offset written in the opponent's own frame (forward, left, up of a body with yaw `oyaw`). */
export const Oy = (bone, off, oyaw, opt) => {
  const c = Math.cos(rad(oyaw)), s = Math.sin(rad(oyaw));
  return O(bone, [r1(off[0] * c - off[1] * s), r1(off[0] * s + off[1] * c), off[2]], opt);
};
/** A stepping foot half way between two mat marks, lifted. */
export const up = (p, q, h = 20) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h];

// Leg shapes
export const KNEEL = { fpL: -75, fpR: -75, fyL: 12, fyR: -12, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] };      // knees on the mat, shins back
export const TOES = { fpL: -40, fpR: -40, fyL: 12, fyR: -12, kL: [0.4, 0.5, -0.6], kR: [0.4, -0.5, -0.6] };   // sprawled on the toes (FA's legs)
export const FEET = { fpL: 0, fpR: 0, fyL: 12, fyR: -12, kL: null, kR: null };                                // standing on the feet

// ---------------------------------------------------------------- CHANCERY (right): the head chancery on the mat
// A has left the front of the head and is at an angle beside B's right shoulder, on the toes with the hips low and
// close. The right arm is wrapped over the neck with the hand under the chin, the left arm is hooked under B's right
// arm, the hands meet under B's right armpit and the chest lies on the shoulder: ready to drive B over to the back.
// B is on the knees with the head pulled down, the left hand posted on the mat, the right hand blocking A's hip.
export const CH_HEAD = O('neck_01', [6, 5, -12], { name: 'Right arm round the head, hand under the chin' });
export const CH_ARM = O('upperarm_r', [2, -5, -11], { name: 'Left arm hooked under the right arm' });
export const CH_HIP = O('thigh_l', [8, -6, 0], { name: 'Right hand blocks the hip' });
export const cha = { base: [-34, 42], yaw: -42, pel: [0, 0, 48], pitch: 52, spine: 26, stw: -6, head: -24, hyaw: 20,
  hR: CH_HEAD, hL: CH_ARM, eR: [0.2, -0.8, -0.5], eL: [-0.2, 0.9, -0.3], ...TOES, fL: [-48, 87, 13], fR: [-81, 55, 13] };
export const chb = { base: [40, 0], yaw: 180, pel: [0, 0, 44], pitch: 76, spine: 16, head: -6, hyaw: -15,
  hR: CH_HIP, hL: [-12, -30, 8], ...KNEEL, fL: [86, -17, 11], fR: [86, 17, 11] };
export const CH_A = Q(cha), CH_B = Q(chb);
export const CHANCERY = [CH_A, CH_B];

// ---------------------------------------------------------------- CHANCERY_SCRAP
// B has fought the chancery half off: the right arm has come out of the hook and is inside with the hand on A's
// belly, the hips are back under him and the left foot is up; A, pulled up onto the feet, still holds the head under
// the right arm and has the left hand outside on B's elbow. Both are on the knees or coming up.
export const CS_HEAD = O('neck_01', [5, 4, -11], { name: 'Right arm round the head' });
export const CS_ELBOW = O('lowerarm_r', [0, 6, 2], { name: 'Left hand outside on the elbow' });
export const CS_BELLY = O('spine_01', [9, -4, -4], { name: 'Right arm inside, hand on the belly' });
export const CS_WRIST = O('hand_r', [0, -4, 2], { name: 'Left hand on the wrist under the chin' });
export const csa = { base: [-30, 36], yaw: -24, pel: [0, 0, 64], pitch: 45, spine: 24, stw: -6, head: -28, hyaw: 15,
  hR: CS_HEAD, hL: CS_ELBOW, eR: [0.2, -0.8, -0.5], eL: [0, 0.9, -0.3], ...FEET, fpR: -30, fL: [-17, 56, 14], fR: [-68, 33, 14] };
export const csb = { base: [46, 2], yaw: 176, pel: [0, 0, 47], pitch: 57, spine: 20, head: -4, hyaw: -15,
  hR: CS_BELLY, hL: CS_WRIST, ...KNEEL, fpL: 0, kL: [1, 0.3, 0.2], fL: [24, -30, 14], fR: [86, 17, 11] };
export const CS_A = Q(csa), CS_B = Q(csb);
export const CHANCERY_SCRAP = [CS_A, CS_B];

// ---------------------------------------------------------------- CHANCERY_LOCK
// Out of the scrap A has let go of the arm and closed a body lock around B's trunk: the right arm over the back of the
// neck and down the far side, the left arm under B's right armpit, hands locked under the chest; B's head is shut
// under the right armpit and the chest weighs on the shoulders. B is bent over the knees again, the right hand on A's
// hip, the left hand on the locking wrist under his chest.
export const CL_R = O('spine_03', [0, -6, -13], { name: 'Right arm over the neck, hand locked under the chest' });
export const CL_L = O('spine_03', [-2, 8, -12], { name: 'Left arm under the armpit, hand locked under the chest' });
export const CL_ARM = O('hand_r', [2, -4, 0], { name: 'Left hand on the locking wrist' });
export const CL_HIP = O('thigh_l', [8, -4, 2], { name: 'Right hand on the hip' });
export const cla = { base: [-30, 30], yaw: -14, pel: [0, 0, 54], pitch: 56, spine: 26, head: -26, hyaw: 15,
  hR: CL_R, hL: CL_L, eRw: [-0.6, -0.8, 0], eL: [0, 1, -0.2], ...TOES, fL: [-57, 63, 13], fR: [-74, 18, 13] };
export const clb = { base: [46, 2], yaw: 178, pel: [0, 0, 45], pitch: 70, spine: 18, head: 0, hyaw: -10,
  hL: CL_ARM, hR: CL_HIP, ...KNEEL, fL: [86, -19, 11], fR: [86, 17, 11] };
export const CL_A = Q(cla), CL_B = Q(clb);
export const CHANCERY_LOCK = [CL_A, CL_B];

// ---------------------------------------------------------------- CHANCERY_NOLOCK
// The body lock missed. B has pummelled the right arm out and holds A's hips (right hand on the left hip, left hand
// behind the right thigh), the knees under him and the head up against A's ribs; A, upright on the feet, has only the
// head and posts the left hand on B's shoulder.
export const CN_HEAD = O('neck_01', [5, 3, -11], { name: 'Right arm round the head' });
export const CN_POST = O('upperarm_r', [-2, 6, 6], { name: 'Left hand posted on the shoulder' });
export const CN_HIP_L = O('thigh_r', [10, -8, -5], { name: 'Left hand behind the thigh' });
export const CN_HIP_R = O('thigh_l', [5, 6, 0], { name: 'Right hand on the hip' });
// Descriptions (pair-space limbs, see Q) are exported in lower case next to the poses: cna -> CN_A, and so on.
export const cna = { base: [-34, 22], yaw: -12, pel: [0, 0, 62], pitch: 34, spine: 28, head: -24, hyaw: 10,
  hR: CN_HEAD, hL: CN_POST, eR: [-0.3, -0.8, -0.4], eL: [0, 0.8, 0.3], ...FEET, fpR: -25, fL: [-23, 44, 14], fR: [-67, 11, 14] };
export const cnb = { base: [46, 2], yaw: 178, pel: [0, 0, 47], pitch: 52, spine: 18, head: -6, hyaw: -10,
  hL: CN_HIP_L, hR: CN_HIP_R, eL: [0.2, 0.6, -1], ...KNEEL, fL: [86, -19, 11], fR: [86, 17, 11] };
export const CN_A = Q(cna), CN_B = Q(cnb);
export const CHANCERY_NOLOCK = [CN_A, CN_B];

// ---------------------------------------------------------------- going behind (shared by the clips that end in TOP)
// TOP has B on hands and knees facing +x with A on his left hip, so a wrestler who is taken down from the knees
// facing -x has to be turned through 180 degrees. He is turned AWAY from A (the yaw grows from 180 to 360, the head
// swings through -y): A, who is at B's right shoulder, runs round the right side with the chest on the back, covers
// the hips from behind, steps over the near leg and settles on the left hip.
const goa = toQ(GO_A), oa = toQ(OA);
/** B on the knees and forearms while he is turned (body frame: the limbs turn with him). */
export const flat = (x, y, yaw, z, o = {}) => D(OB, { base: [x, y], yaw, pel: [0, 0, z], pitch: 88, spine: 2, head: -6, hL: [46, 24, 8], hR: [46, -24, 8],
  fL: [-53, 17, 11], fR: [-53, -17, 11], eL: [-0.2, 1, 0.1], eR: [-0.2, -1, 0.1], ...o });
/** A running on the toes with the legs trailing (GO_A's posture). */
export const run = (x, y, yaw, z, pitch, o = {}) => Q({ ...goa, ...TOES, base: [x, y], yaw, pel: [0, 0, z], pitch, ...o });
/** Ankles from body-frame offsets [forward, left, up = 13] of a body at (x, y) facing yaw. */
export const legs = (x, y, yaw, l, r) => ({ fL: out([x, y], yaw, [l[0], l[1], l[2] ?? 13]), fR: out([x, y], yaw, [r[0], r[1], r[2] ?? 13]) });
export const WAIST = yaw => Oy('spine_01', [8, -13, -7.5], yaw, { name: 'Right arm around the waist' });
export const ELBOW = yaw => Oy('upperarm_l', [4, 2, -13.5], yaw, { name: 'Left hand on the elbow' });
/**
 * Key rows [frame, poseA, poseB, options] from "A round the arm with the chest on B's back" (frame f, B at yaw 215)
 * to TOP on frame f + 46: the run round the hips, the step over, and the settle in which B tries to rise.
 */
export const behind = f => [
  [f, run(-2, 40, -62, 58, 66, { hL: Oy('spine_01', [0, -6, 10], 215, { name: 'Left hand on the hip' }), hR: Oy('spine_03', [0, -8, 9], 215, { name: 'Right hand on the back' }),
    ...legs(-2, 40, -62, [-40, 26, 20], [-44, -20]) }), null],
  [f + 1, null, flat(28, 0, 215, 37, { head: -4, hyaw: 25 })],
  // A covers the hips from behind; B gets the knees under him
  [f + 7, run(0, 38, -72, 58, 66, { hL: Oy('thigh_r', [0, -6, 8], 255, { name: 'Left hand on the near hip' }), hR: Oy('spine_01', [0, 3, 11], 255, { name: 'Right hand over the back' }),
    ...legs(0, 38, -72, [-42, 22], [-42, -22, 20]) }), null],
  [f + 8, null, flat(26, 0, 255, 40, { head: -12, hyaw: 20, fL: [-48, 17, 11], fR: [-48, -17, 11] })],
  // A steps over the near leg as B comes round onto hands and knees
  [f + 14, run(-4, 30, -46, 58, 64, { hL: Oy('spine_01', [0, 10, 8], 300, { name: 'Left hand on the hip' }), hR: Oy('spine_01', [0, -10, 8], 300, { name: 'Right hand on the hip' }),
    ...legs(-4, 30, -46, [-36, 26, 20], [-44, -16]) }), null],
  [f + 15, null, D(OB, { base: [24, 0], yaw: 300, pel: [0, 0, 42], pitch: 87, head: -14, hyaw: 15, hL: [56, 22, 8], hR: [56, -22, 8], fL: [-42, 16, 11], fR: [-42, -16, 11] })],
  [f + 21, Q({ ...oa, base: [-4, 24], yaw: -26, pel: [0, 0, 57], pitch: 63, fL: up([-22, 70, 13], oa.fL, 22), hR: WAIST(335), hL: Oy('spine_02', [0, 10, 10], 335, { name: 'Left hand on the back' }) }), null],
  [f + 22, null, D(OB, { base: [23, 0], yaw: 335, pel: [0, 0, 44], pitch: 86, head: -18, fL: [-39, 16, 11], fR: [-39, -16, 11] })],
  // A wraps the waist and takes the elbow; B bases up and tries to rise, A's weight brings him back
  [f + 28, Q({ ...oa, pel: [0, 0, 52], pitch: 65, hR: WAIST(0), hL: ELBOW(0) }), D(OB, { pel: [0, 0, 45], pitch: 85, head: -24 })],
  [f + 34, Q({ ...oa, pel: [0, 0, 56], pitch: 60, hR: WAIST(0), hL: ELBOW(0) }), D(OB, { pel: [-4, 0, 48], pitch: 88, head: -38 })],
  [f + 40, Q({ ...oa, base: [-5, 20], pel: [0, 0, 53], pitch: 64, hR: WAIST(0), hL: ELBOW(0) }), D(OB, { pel: [1, 0, 44], pitch: 86, head: -26 })],
  [f + 46, OA, OB, { ease: 'out' }],
];
/**
 * behind() without the exchange at the end (calm, 2026-12-03): the run round the hips as in behind(), but the left leg
 * swings round and over in one arc (it is not set down half way), so the legs take one step together; then one settle
 * key into TOP on frame f + 28 (A wraps the waist and takes the elbow as the left foot lands, B bases up on hands and
 * knees) and the hold to TOP on f + 46. No attempt by B to rise, no rocking.
 */
export const behindCalm = f => {
  const rows = behind(f).slice(0, 8);
  // f + 7: the left foot stays off the mat on its way round
  rows[2] = [f + 7, run(0, 38, -72, 58, 66, { hL: Oy('thigh_r', [0, -6, 8], 255, { name: 'Left hand on the near hip' }), hR: Oy('spine_01', [0, 3, 11], 255, { name: 'Right hand over the back' }),
    ...legs(0, 38, -72, [-42, 22, 24], [-42, -22, 20]) }), null];
  // f + 14: and higher over the near leg
  rows[4] = [f + 14, run(-4, 30, -46, 58, 64, { hL: Oy('spine_01', [0, 10, 8], 300, { name: 'Left hand on the hip' }), hR: Oy('spine_01', [0, -10, 8], 300, { name: 'Right hand on the hip' }),
    ...legs(-4, 30, -46, [-36, 26, 28], [-44, -16]) }), null];
  return [...rows,
    [f + 28, Q({ ...oa, hR: WAIST(0), hL: ELBOW(0) }), OB, { ease: 'out' }],
    [f + 46, OA, OB, { ease: 'out' }]];
};
