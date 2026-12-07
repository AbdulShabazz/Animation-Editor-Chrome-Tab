// Shared poses and helpers of the "starts" family: the one-second down-block clips and the walk-in
// sequences that take the neutral and the referee's (top / down) starting positions.
// Same conventions as tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm.
import { P, D, rot180, mirror } from '../../tools/dsl.mjs';
import { NA, NB, OA, OB } from '../../tools/poses_base.mjs';

// ---------------------------------------------------------------- end positions of this family
/** Neutral start: A is the offensive wrestler and keeps the head and shoulders slightly lower than B's.
 *  The hands come down with the shoulders (8 cm lower and 2 forward of NA's): at NA's own height they stood in A's
 *  shoulders, elbows folded 159 degrees (170 on the MetaHuman, the fists at the collarbones; 2026-12-06). */
export const NEUTRAL_START = [D(NA, { pel: [0, 0, 67], pitch: 34, hL: [44, 16, 84], hR: [44, -16, 84] }), NB];
/** Referee's position with the top wrestler on the bottom wrestler's RIGHT side: left arm around the waist
 *  (palm on the navel), right hand on the right elbow. */
export const TOP_RIGHT_SIDE = [mirror(OA), OB];
/** The same with the roles exchanged: A is the bottom wrestler, B rides on A's right side. */
export const TOP_RIGHT_SIDE_SWAP = [rot180(TOP_RIGHT_SIDE[1]), rot180(TOP_RIGHT_SIDE[0])];

// ---------------------------------------------------------------- poses written in pair space
const RAD = Math.PI / 180, r1 = v => +v.toFixed(2);
/** Pair-space point [x, y] -> [forward, left] of a body standing at `at` and facing `yaw`. */
export const toBody = (at, yaw, w) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), dx = w[0] - at[0], dy = w[1] - at[1];
  return [r1(dx * c + dy * s), r1(-dx * s + dy * c)];
};
/**
 * A pose whose feet are given in pair space, so that a planted foot keeps the same numbers while the body
 * travels and turns. `at` is the point of the mat under the pelvis, `yaw` the facing, `h` the pelvis height.
 * L / R are ankles [x, y, up = 14, footYaw = yaw +- 10, footPitch = 0] in pair space. Everything else is a
 * P() field; the defaults are the upright, relaxed 'Ready' posture with the arms hanging.
 */
export function stand({ at, yaw = 0, h = 90, L, R, f, ...rest }) {      // `f` (a walker's frame counter) is ignored
  const foot = (w, sign) => ({ pos: [...toBody(at, yaw, w), w[2] ?? 14], fy: r1((w[3] ?? yaw + sign * 10) - yaw), fp: w[4] ?? 0 });
  const l = foot(L, 1), r = foot(R, -1);
  return P({
    base: [r1(at[0]), r1(at[1])], yaw, pel: [0, 0, h], pitch: 2, spine: 4, head: -4, hL: [3, 25, h + 1], hR: [3, -25, h + 1],
    eL: [-0.8, 0.5, -0.2], eR: [-0.8, -0.5, -0.2], fL: l.pos, fR: r.pos, fyL: l.fy, fyR: r.fy, fpL: l.fp, fpR: r.fp, ...rest,
  });
}
/** Ankle of a pose in pair space, in the form stand() takes: [x, y, up, footYaw, footPitch]. */
export function footOf(p, side) {
  const c = Math.cos(p.yaw * RAD), s = Math.sin(p.yaw * RAD), a = p['f' + side];
  return [r1(p.base[0] + a[0] * c - a[1] * s), r1(p.base[1] + a[0] * s + a[1] * c), a[2], r1(p.yaw + p['fy' + side]), p['fp' + side]];
}
/** Flat standing ankle that kneels onto the given kneeling ankle (foot pitch -75) by rolling over the toes. */
export function flatOf(kneeling) {
  const fy = kneeling[3] * RAD;
  return [r1(kneeling[0] - 17.3 * Math.cos(fy)), r1(kneeling[1] - 17.3 * Math.sin(fy)), 14, kneeling[3]];
}
/** Ankle of a planted foot whose heel is raised `deg` while the ball stays where it is: [x, y, up, yaw, pitch]. */
export function heelUp(foot, deg, yawDefault = 0) {
  const t = deg * RAD, fy = foot[3] ?? yawDefault, d = 11.1 - 11.1 * Math.cos(t) + 9.4 * Math.sin(t), up = 9.4 * Math.cos(t) + 11.1 * Math.sin(t) - 9.4;
  return [r1(foot[0] + d * Math.cos(fy * RAD)), r1(foot[1] + d * Math.sin(fy * RAD)), r1((foot[2] ?? 14) + up), fy, -deg];
}

// ---------------------------------------------------------------- walking
const mid2 = (a, b, t = 0.5) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// highest pelvis that lets both legs reach feet `stride` cm apart (hip 2.6 below the pelvis, ankle at 14)
const pelvisFor = stride => Math.sqrt(74 * 74 - (stride / 2 + 2) ** 2) + 16.6 - 1;
/**
 * Walking helper. `st` is the walker's state { at: [x, y], yaw, L: [x, y, 14, footYaw], R: [...], f: frame } and is
 * advanced in place. Each step is { foot: 'L' | 'R', to: [x, y], footYaw, n = 13 frames, yaw (facing on landing),
 * at (pelvis point on landing; default halfway between the feet), h, lift = 8, via: [x, y] (ankle on the middle key),
 * heel (degrees the rear heel has peeled off on landing), swing (arm swing, cm), pose / midPose (overrides) }.
 * Every step gives two keys: the middle key (stepping foot lifted, pelvis over the planted foot) and the landing.
 * The planted foot keeps identical numbers, the pelvis travels with the steps, and the arms swing against the legs.
 * Returns [[frame, pose], ...].
 */
export function walk(st, steps) {
  const out = [];
  for (const s of steps) {
    const n = s.n ?? 13, fm = st.f + Math.round(n / 2), fe = st.f + n, sw = s.foot, pl = sw === 'L' ? 'R' : 'L', sign = sw === 'L' ? 1 : -1;
    const yaw1 = s.yaw ?? st.yaw, yawM = (st.yaw + yaw1) / 2, from = st[sw], planted = [st[pl][0], st[pl][1], 14, st[pl][3]];
    const to = [s.to[0], s.to[1], 14, s.footYaw ?? yaw1 + sign * 10];
    const at1 = s.at ?? mid2(to, planted), stride = Math.hypot(to[0] - planted[0], to[1] - planted[1]);
    const h1 = Math.min(s.h ?? 89, pelvisFor(stride)), swing = s.swing ?? Math.min(12, 3 + stride / 4);
    // middle key: the pelvis has moved over the planted foot (a little to its side), the stepping foot passes it
    const atM = mid2(mid2(st.at, at1), planted, 0.22), air = s.via ?? mid2(from, to, 0.55);
    const footM = [air[0], air[1], 14 + (s.lift ?? 8), (from[3] + to[3]) / 2, -10];
    const hM = Math.min((s.h ?? 89) + 1, 90.5, pelvisFor(Math.hypot(atM[0] - planted[0], atM[1] - planted[1]) * 2));
    out.push([fm, stand({ at: atM, yaw: yawM, h: hM, [sw]: footM, [pl]: planted, pitch: 3, ...(s.midPose || {}) })]);
    // landing: the opposite arm is forward, the rear heel may have peeled off the mat
    const rear = s.heel ? heelUp(planted, s.heel) : planted;
    out.push([fe, stand({
      at: at1, yaw: yaw1, h: h1, [sw]: to, [pl]: rear, pitch: 4, stw: sign * -3,
      hL: [3 - sign * swing, 25, h1 + 2], hR: [3 + sign * swing, -25, h1 + 2], ...(s.pose || {}),
    })]);
    st.at = at1; st.yaw = yaw1; st[sw] = to; st[pl] = planted; st.f = fe; st.h = h1;
  }
  return out;
}

// ---------------------------------------------------------------- key lists
/** Joins two per-wrestler lists [[frame, pose, ease?], ...] into clip keys [[frame, poseA, poseB, options], ...]. */
export function pair(a, b) {
  const rows = new Map();
  const put = (list, i) => { for (const [f, p, ease] of list) { const r = rows.get(f) || [f, null, null, {}]; r[1 + i] = p; if (ease) r[3]['ease' + 'AB'[i]] = ease; rows.set(f, r); } };
  put(a, 0); put(b, 1);
  return [...rows.values()].sort((x, y) => x[0] - y[0]);
}
/** The same clip with the roles exchanged: each wrestler takes the other's poses from the other side of the mat. */
export const swapRoles = keys => keys.map(([f, a, b, o = {}]) => {
  const opt = {};
  if (o.ease) opt.ease = o.ease;
  if (o.easeA) opt.easeB = o.easeA;
  if (o.easeB) opt.easeA = o.easeB;
  return [f, b ? rot180(b) : null, a ? rot180(a) : null, opt];
});
