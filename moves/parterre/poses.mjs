// Par terre family: the four positions of freestyle par terre and the shared poses of the turns.
// Right-handed: A works from B's right side and every turn rolls toward A's right (-y in pair space).
// Same conventions as tools/poses_base.mjs (B flat with the head toward +x, pelvis near x = 22).
import { P, D, O, util, loadRig } from '../../tools/dsl.mjs';
import { KB, OB } from '../../tools/poses_base.mjs';

// ---------------------------------------------------------------- PARTERRE
// B flat in the defensive posture: legs spread, elbows in, hands forward, head up.
export const PT_B = D(KB, { pel: [0, 0, 15], pitch: 88, spine: -12, head: -30,
  hL: [78, 17, 8], hR: [78, -17, 8], eL: [-0.2, 0.9, -0.6], eR: [-0.2, -0.9, -0.6],
  fL: [-70, 28, 12], fR: [-70, -28, 12], fpL: -85, fpR: -85, fyL: 16, fyR: -16, kL: [0.1, 1, -1], kR: [0.1, -1, -1] });
// A on top covering the hips: chest on B's lower back, arms around the hips, knees wide outside B's legs.
export const PT_A = P({ base: [-16, 4], yaw: -3, pel: [0, 0, 31], pitch: 74, spine: 20, head: -26, hyaw: 24,
  hL: O('thigh_l', [3, 9, -7], { name: 'Left arm around the hips' }), hR: O('thigh_r', [3, -9, -7], { name: 'Right arm around the hips' }),
  eL: [0, 1, -0.2], eR: [0, -1, -0.2],
  fL: [-40, 44, 12], fR: [-40, -44, 12], fpL: -70, fpR: -70, fyL: 8, fyR: -8, kL: [1, 1, -1], kR: [1, -1, -1] });

// ---------------------------------------------------------------- GUT
// B flat and bracing: hands posted wide, right leg under him, left leg spread.
export const GUT_B = D(PT_B, { spine: -8, head: -22, hyaw: -14,
  hL: [66, 32, 8], hR: [64, -34, 8], eL: [-0.4, 1, 0.1], eR: [-0.4, -1, 0.1],
  fL: [-70, 34, 12], fR: [-70, -20, 12] });
// The lock around the waist, hands joined under the belly (the hands ride on B's pelvis through the turn).
export const LOCK_L = O('spine_01', [-2, 3, -11], { name: 'Gut lock, left hand' });
export const LOCK_R = O('spine_01', [-2, -4, -11], { name: 'Gut lock, right hand' });
// Low lock at the hips and high lock under the arms at the chest.
export const LOW_L = O('pelvis', [-3, 3, -12], { name: 'Low gut lock, left hand' });
export const LOW_R = O('pelvis', [-3, -4, -12], { name: 'Low gut lock, right hand' });
export const HIGH_L = O('spine_03', [-8, 3, -13], { name: 'High gut lock, left hand' });
export const HIGH_R = O('spine_03', [-8, -4, -13], { name: 'High gut lock, right hand' });
// A on B's right side: chest tight on B's back, hips low beside B's right hip, legs back and driving.
export const GUT_A = P({ base: [-4, -32], yaw: 35, pel: [0, 0, 24], pitch: 62, twist: 0, spine: 20, head: -18, hyaw: 30,
  hL: LOCK_L, hR: LOCK_R, eL: [0.3, 1, -0.2], eR: [0.2, -0.4, -1],
  fL: [-70, 6, 12], fR: [-64, -34, 12], fpL: -70, fpR: -70, fyL: 6, fyR: -14, kL: [0.3, 0.5, -1], kR: [0.3, -0.7, -1] });

// ---------------------------------------------------------------- LACE
// B flat, pushing up on the hands, ankles crossed in A's arms, trying to pull the knees in.
export const LACE_B = P({ base: [50, 0], yaw: 0, pel: [0, 0, 16], pitch: 82, spine: -22, head: -28,
  hL: [50, 24, 8], hR: [50, -24, 8], eL: [-0.5, 0.8, 0.4], eR: [-0.5, -0.8, 0.4],
  fL: [-66, -4, 18], fR: [-68, 5, 13], fpL: -60, fpR: -60, fyL: 0, fyR: 0, kL: [0, 1, -0.6], kR: [0, -1, -0.6] });
// A at B's lower legs: both ankles wrapped and crossed in the arms, chest over the calves, knees wide.
export const LACE_L = O('foot_l', [2, -6, 2], { name: 'Left arm laced around the ankles' });
export const LACE_R = O('foot_r', [2, 6, 2], { name: 'Right arm laced around the ankles' });
export const LACE_A = P({ base: [-50, 0], yaw: 0, pel: [0, 0, 28], pitch: 74, spine: 18, head: -34,
  hR: LACE_R, hL: LACE_L, eL: [0, 0.6, -1], eR: [0, -0.6, -1],
  fL: [-22, 34, 12], fR: [-22, -34, 12], fpL: -70, fpR: -70, kL: [1, 1, -0.8], kR: [1, -1, -0.8] });

// ---------------------------------------------------------------- TD_STAND
// Standing takedown criteria: B on hands and knees, A on the feet bent over behind B's hips, hands on the waist.
export const TD_B = D(OB, { head: -34, hL: [60, 24, 8], hR: [60, -24, 8] });
export const TD_A = P({ base: [-30, 2], yaw: 0, pel: [0, 0, 66], pitch: 66, spine: 20, head: -30,
  hL: O('spine_01', [-2, 15, 4], { name: 'Left hand on the waist' }), hR: O('spine_01', [-2, -15, 4], { name: 'Right hand on the waist' }),
  fL: [8, 28, 14], fR: [-8, -28, 14], fyL: 14, fyR: -14 });

export const PARTERRE = [PT_A, PT_B];
export const GUT = [GUT_A, GUT_B];
export const LACE = [LACE_A, LACE_B];
export const TD_STAND = [TD_A, TD_B];
export const POSITIONS = { PARTERRE, GUT, LACE, TD_STAND };

// ---------------------------------------------------------------- riding helper
// In a turn the top wrestler is carried by the bottom wrestler's body, so the turning poses of A are written
// relative to B: where A's neck sits on B (in B's pelvis frame) and how A's body is angled to B's.
const RIG = loadRig('Male'), RAD = Math.PI / 180, DEG = 180 / Math.PI;
const { add, sub, qrot, qY, body } = util;
const qmul = (r, e) => [r[3] * e[0] + r[0] * e[3] + r[1] * e[2] - r[2] * e[1], r[3] * e[1] - r[0] * e[2] + r[1] * e[3] + r[2] * e[0],
  r[3] * e[2] + r[0] * e[1] - r[1] * e[0] + r[2] * e[3], r[3] * e[3] - r[0] * e[0] - r[1] * e[1] - r[2] * e[2]];
const qconj = q => [-q[0], -q[1], -q[2], q[3]];
const qX = d => [Math.sin(d * RAD / 2), 0, 0, Math.cos(d * RAD / 2)];
const qslerp = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], c = b;
  if (d < 0) { d = -d; c = b.map(v => -v); }
  if (d > .9995) { const q = [0, 1, 2, 3].map(i => a[i] + (c[i] - a[i]) * t), l = Math.hypot(...q); return q.map(v => v / l); }
  const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
  return [0, 1, 2, 3].map(i => a[i] * wa + c[i] * wb);
};
const r1 = v => Math.round(v * 10) / 10;
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const perp3 = (v, n) => { const d = dot3(v, n); return norm3([v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d]); };
const E3 = v => [v[1], v[2], v[0]];                                     // pair (fwd, left, up) -> editor (left, up, fwd)
// Where a hand held on B's trunk really is when B has rolled: the grip is fixed to the bone as it was taken on flat B.
const FLAT = () => body(RIG, 1, GUT_B);
function gripPoint(h, b) {
  const chest = /spine_0[23]/.test(h.on), f = FLAT(), bone = chest ? 'spine_03' : 'pelvis';
  if (!/^(pelvis|spine_0[123])$/.test(h.on)) return add(b.j[h.on], E3(h.off));
  const local = qrot(qconj(chest ? f.Dchest : f.Qpel), sub(add(f.j[h.on], E3(h.off)), f.j[bone]));
  return add(b.j[bone], qrot(chest ? b.Dchest : b.Qpel, local));
}

// Turns limb fields written in pair space (suffix W: positions, directions, foot yaw) or as offsets from the wrestler's
// own pelvis along the pair axes (suffix P) into the fields of the pose, which are relative to base and body yaw.
function limbs(out, ex) {
  const yaw = out.yaw, base = out.base, c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  const dir = w => [r1(w[0] * c + w[1] * s), r1(-w[0] * s + w[1] * c), w[2]];
  for (const k of Object.keys(ex)) {
    const m = /^([fhke][LR]|fy[LR])([WPB])$/.exec(k);
    if (!m) continue;
    delete out[k];
    const w = ex[k];
    if (m[2] === 'B') continue;
    if (m[1].startsWith('fy')) out[m[1]] = r1(w - yaw);
    else if (m[1][0] === 'k' || m[1][0] === 'e') out[m[1]] = dir(w);
    else if (m[2] === 'W') out[m[1]] = dir([w[0] - base[0], w[1] - base[1], w[2]]);
    else out[m[1]] = dir(w);
  }
  return out;
}
/**
 * A pose placed so that one of its joints is at a point of pair space: `at` = [fwd, left, up] of `bone` (default the neck).
 * The pose gives the body angles; base and pelvis height are worked out. Limb fields may use the W / P suffixes of ride().
 */
export function place(pose, at, bone = 'neck_01') {
  const shape = P({ ...pose, base: [0, 0], pel: [0, 0, 0] });
  const a = body(RIG, 0, shape), j = a.j[bone];                                       // editor axes: left, up, forward
  const out = { ...shape, base: [r1(at[0] - j[2]), r1(at[1] - j[0])], pel: [0, 0, r1(at[2] - j[1])] };
  return limbs(out, pose);
}
/** A direction [fwd, left, up] rolled about the forward axis by `deg` in the sense of a roll to the right (the top goes toward -y). */
export const rollDir = (v, deg) => { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD); return [v[0], r1(v[1] * c - v[2] * s), r1(v[1] * s + v[2] * c)]; };
/** How A sits on B in a pose pair: rotation of A's pelvis in B's pelvis frame and the place of A's `bone` there ([left, along the spine, toward the belly], cm). */
export function relOf(Ap, Bp, bone = 'neck_01') {
  const a = body(RIG, 0, Ap), b = body(RIG, 1, Bp);
  return { q: qmul(qconj(b.Qpel), a.Qpel), at: qrot(qconj(b.Qpel), sub(a.j[bone], b.j.pelvis)), bone };
}
/** Blend of two riding relations. */
export const relMix = (a, b, s) => ({ q: qslerp(a.q, b.q, s), at: a.at.map((v, i) => v + (b.at[i] - v) * s), bone: a.bone });
/**
 * A pose for the rider: B's pose, the riding relation, and the rest of A's pose.
 *   lead   turns A further about A's own long axis (degrees)       nudge  moves A in pair space [fwd, left, up]
 * Limb fields may be given in pair space: fLW / fRW / hLW / hRW (positions), kLW / kRW / eLW / eRW (directions), fyLW / fyRW (foot yaw),
 * or as offsets from A's own pelvis along the pair axes: fLP / fRP / hLP / hRP (the third number is the height above the mat).
 * eLB / eRB: elbow direction in B's pelvis frame [left, toward the head, toward the belly] for a hand locked on B's trunk.
 */
export function ride(Bp, rel, extra = {}) {
  const { lead = 0, nudge = [0, 0, 0], ...ex } = extra;
  const b = body(RIG, 1, Bp), Q = qmul(qmul(b.Qpel, rel.q), qY(lead));
  const v = qrot(Q, [0, 1, 0]), pitch = Math.acos(Math.max(-1, Math.min(1, v[1]))) * DEG, yaw = Math.atan2(v[0], v[2]) * DEG;
  const qc = qmul(qmul(qconj(qX(pitch)), qconj(qY(yaw))), Q), twist = 2 * Math.atan2(qc[1], qc[3]) * DEG;
  const shape = P({ ...ex, base: [0, 0], pel: [0, 0, 0], yaw, pitch, twist, roll: 0 });
  const a = body(RIG, 0, shape);
  const pel = sub(add(b.j.pelvis, qrot(b.Qpel, rel.at)), a.j[rel.bone || 'neck_01']);      // editor axes: left, up, forward
  const base = [r1(pel[2] + nudge[0]), r1(pel[0] + nudge[1])];
  const out = { ...shape, base, pel: [0, 0, r1(pel[1] + nudge[2])], yaw: r1(yaw), pitch: r1(pitch), twist: r1(twist) };
  limbs(out, ex);
  // eLB / eRB: elbow direction given in B's pelvis frame, for a hand held on B's trunk. The library estimates such a
  // hand without B's roll, so the elbow swivel is worked out here from where the grip really is and passed as a number.
  for (const [S, sign] of [['L', 1], ['R', -1]]) {
    const want = ex['e' + S + 'B'], h = out['h' + S];
    if (!want || !h || !h.on) continue;
    const me = body(RIG, 0, out), sh = me.j['upperarm_' + S.toLowerCase()], T = gripPoint(h, b);
    const pole0 = qrot(me.Dchest, norm3([sign * .35, -1, -.45])), l = norm3(sub(T, sh)), f0 = perp3(pole0, l), f1 = perp3(qrot(b.Qpel, want), l);
    out['e' + S] = r1(Math.atan2(dot3(cross3(f0, f1), l), dot3(f0, f1)) / sign * DEG);
  }
  return out;
}

// ---------------------------------------------------------------- the gut wrench turn
// Riding relations: SIDE is the starting hold (A angled across B's back, hips beside B's right hip),
// SPOON is A's chest and hips tight behind B's back, both bodies in line (the middle of the turn).
export const SIDE = relOf(GUT_A, GUT_B);
export const SPOON = { q: [0, 0, 0, 1], at: [0, 20, -25], bone: 'neck_01' };
// TOPREL is A covering the hips from behind (the par terre position).
export const TOPREL = relOf(PT_A, PT_B);
// A's legs in the hold (back on the toes, wide) and when the hips are stepped in to lift.
export const LEGS_BACK = { fLP: [-64, -31, 12], fRP: [-36, -60, 12], kLW: [0.5, 0.4, -0.8], kRW: [0.7, -0.2, -0.8], fyLW: 41, fyRW: 21 };
export const LEGS_DRIVE = { fLP: [-62, -24, 12], fRP: [-48, -50, 12], kLW: [0.5, 0.4, -0.8], kRW: [0.7, -0.5, -0.7], fyLW: 36, fyRW: 10 };
/**
 * The phases of one gut wrench to A's right, as pose pairs [A, B]. `up` moves A's chest along B's back
 * (cm from the waist-lock place), `L` / `R` are the lock hands. The hands keep one grip through the whole turn.
 */
export function gutTurn({ L = LOCK_L, R = LOCK_R, up = 0 } = {}) {
  const rel = s => { const r = relMix(SIDE, SPOON, s); return { ...r, at: [r.at[0], r.at[1] + up, r.at[2]] }; };
  const lock = { hL: L, hR: R, eLB: [1, -0.2, 0.6], eRB: [-1, 0, 0.8] };
  const A = (Bp, s, o) => ride(Bp, rel(s), { spine: 20, head: -18, hyaw: 30, fpL: -70, fpR: -70, ...lock, ...o });
  const B = o => D(GUT_B, o);
  const p = {};
  // hold: the starting hold with this lock (A a little higher or lower on B's back)
  p.holdB = GUT_B;
  p.holdA = A(GUT_B, 0, { ...LEGS_BACK });
  // set: A steps the hips in and starts to lift; B is still flat and braced, near arm posted wide
  p.setB = B({ base: [22, 1], pel: [0, 0, 18], twist: 11, spine: -10, head: -26, hyaw: -24, hL: [68, 30, 8], hR: [56, -44, 8], fL: [-66, 44, 12], fR: [-70, -20, 12] });
  p.setA = A(p.setB, .25, { lead: 14, head: -12, ...LEGS_DRIVE });
  // load: B's hips come up onto A's hip, the posted arm folds
  p.loadB = B({ base: [22, -3], pel: [0, 0, 25], pitch: 86, twist: 42, spine: -4, head: -20, hyaw: -20,
    hR: [62, -34, 6], eR: [-0.5, -0.7, 0.2], hL: [72, 24, 14], eL: [-0.3, 0.8, 0.5], fR: [-70, -16, 12], fL: [-60, 36, 22], fyL: 60, fpL: -50 });
  p.loadA = A(p.loadB, .55, { lead: 22, head: -10, fRP: [-70, -8, 12], fLP: [-54, 10, 14], fpL: -40, fpR: -50, fyRW: 40, fyLW: 50, kRW: [0.3, 0.7, -0.6], kLW: [0.5, 0.2, 1] });
  // hip: B on the side on top of A's hip, A turning onto the shoulders
  p.hipB = B({ base: [22, -8], pel: [0, 0, 34], pitch: 87, twist: 95, spine: 0, head: -10, hyaw: 20,
    hR: [74, 6, 8], eR: [-0.6, -0.6, 0.2], hL: [56, 22, 60], eL: [-0.6, 0.4, 0.6], fR: [-64, -2, 20], fL: [-58, 14, 50], fyL: 90, fyR: 90, fpL: -30, fpR: -30, kL: [0.2, 1, 0.2], kR: [0.3, 1, 0] });
  p.hipA = A(p.hipB, .7, { lead: 20, spine: 8, head: -24, hyaw: 10, fRP: [-62, -4, 12], fLP: [-56, 12, 16], fpL: -30, fpR: -40, fyRW: 80, fyLW: 100, kRW: [0.3, 0.8, 0.3], kLW: [0.2, 0.6, 0.8] });
  // bridge: A on the shoulders and feet, B belly up on top, back turned to the mat (exposure)
  p.bridgeB = B({ base: [22, -12], pel: [0, 0, 44], pitch: 92, twist: 180, spine: -8, head: -14, hyaw: 30,
    hL: [52, -42, 58], eL: [-0.4, -0.8, 0.4], hR: [46, 30, 58], eR: [-0.4, 0.8, 0.4], fL: [-52, -16, 60], fR: [-55, 8, 66], fyL: 180, fyR: 180, fpL: -30, fpR: -30, kL: [-0.2, -0.2, 1], kR: [-0.2, 0.2, 1] });
  p.bridgeA = A(p.bridgeB, 1, { lead: 5, spine: -10, head: -40, hyaw: 0, fLP: [-40, -30, 14], fRP: [-42, 30, 14], fpL: 0, fpR: 0, fyLW: 180, fyRW: 180, kLW: [-0.3, -0.4, 1], kRW: [-0.3, 0.4, 1] });
  // over: B comes down on the far side, A follows on the side
  p.overB = B({ base: [22, -16], pel: [0, 0, 24], pitch: 88, twist: 262, spine: 6, head: 0, hyaw: -20,
    hL: [58, -34, 8], eL: [-0.6, 0.3, 0.5], hR: [60, -38, 22], eR: [-0.6, 0.2, 0.8], fL: [-70, -4, 13], fR: [-62, -12, 36], fyL: -90, fyR: -90, fpL: -30, fpR: -30, kL: [0.3, -0.6, -0.8], kR: [0.3, -1, 0.2] });
  p.overA = A(p.overB, 1, { lead: -8, spine: 10, head: -20, hyaw: 0, nudge: [0, 0, 6], fLP: [-70, 6, 12], fRP: [-54, -14, 24], fpL: -40, fpR: -40, fyLW: -60, fyRW: -60, kLW: [0.3, -1, 0.1], kRW: [0.4, -0.8, 0.2] });
  // land: B almost flat again, A on top
  p.landB = B({ base: [22, -8], pel: [0, 0, 17], pitch: 88, twist: 325, spine: -4, head: -16, hyaw: -10,
    hL: [66, 20, 8], hR: [64, -38, 10], fL: [-70, 22, 12], fR: [-66, -30, 16], kL: [0.1, 0.5, -0.8], kR: [0.1, -1, -0.6] });
  p.landA = A(p.landB, .9, { lead: -5, fLP: [-50, 24, 12], fRP: [-54, -28, 12], kLW: [0.6, 0.8, -1], kRW: [0.6, -0.8, -1] });
  // cover: A slides the hips back to the right side
  p.coverB = B({ base: [22, -2], pel: [0, 0, 15], twist: 356, hL: [66, 30, 8], hR: [64, -36, 8], fL: [-70, 32, 12], fR: [-70, -24, 12] });
  p.coverA = A(p.coverB, .45, { fLP: [-56, -10, 14], fRP: [-52, -36, 12], fpL: -30, kLW: [0.6, -0.2, 0.5], kRW: [0.5, -0.5, -1] });
  const pairs = {};
  for (const n of ['hold', 'set', 'load', 'hip', 'bridge', 'over', 'land', 'cover']) pairs[n] = [p[n + 'A'], p[n + 'B']];
  return { ...pairs, A, B, rel };
}
