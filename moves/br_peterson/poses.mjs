// Poses and helpers of the br_peterson family: the Peterson roll and the whizzer hip over from the bottom of the
// referee's position, and the escapes of the two holds they end in.
// Conventions of tools/poses_base.mjs: pair space x forward (A's corner toward B's), y = A's left, z up, cm at 178 cm.
// Every technique of the family starts from TOP with A underneath: A on hands and knees at (-22, 0) facing -x,
// B kneeling on A's left side (pair-space -y) with the right arm around the waist. Written right-handed.
import { P, D, O, rot180, loadRig, util } from '../../tools/dsl.mjs';
import { state } from '../../tools/poses_base.mjs';

const RAD = Math.PI / 180, r1 = v => +v.toFixed(1);
/** Pair-space point [x, y, z] -> [f, l, u] relative to `base` in the frame of a body that faces `yaw`. */
export const toBody = (base, yaw, v) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD), dx = v[0] - base[0], dy = v[1] - base[1];
  return [r1(dx * c + dy * s), r1(-dx * s + dy * c), v[2] ?? 14];
};
/** Body-frame point [f, l, u] -> pair space. */
export const toWorld = (base, yaw, v) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [r1(base[0] + v[0] * c - v[1] * s), r1(base[1] + v[0] * s + v[1] * c), v[2]];
};
const dirBody = (yaw, v) => {
  const c = Math.cos(yaw * RAD), s = Math.sin(yaw * RAD);
  return [r1(v[0] * c + v[1] * s), r1(-v[0] * s + v[1] * c), v[2]];
};

const WPOS = { wfL: 'fL', wfR: 'fR', whL: 'hL', whR: 'hR' }, WYAW = { wfyL: 'fyL', wfyR: 'fyR' }, WDIR = { wkL: 'kL', wkR: 'kR', weL: 'eL', weR: 'eR' };
const WVIA = { wnL: ['kL', 'thigh_l'], wnR: ['kR', 'thigh_r'], wbL: ['eL', 'upperarm_l'], wbR: ['eR', 'upperarm_r'] };
const RIG = loadRig('Male');
/**
 * Variant of a pose with limbs held in PAIR SPACE, so that a planted foot or hand stays where it is while the body
 * moves and turns. The pair-space fields are remembered: a pose derived from the result keeps them until they are
 * replaced.
 *   at: [x, y, pelvis height]          wfL / wfR: ankle [x, y, u = 14]        whL / whR: wrist [x, y, z]
 *   wfyL / wfyR: foot yaw (0 = +x)     wkL / wkR, weL / weR: knee and elbow directions [x, y, z]
 *   wnL / wnR: the place the knee is to be at [x, y, z]      wbL / wbR: the place the elbow is to be at
 *   legL / legR: [knee, ankle] as rough places; the knee is put at thigh length from the hip in that direction and
 *                the ankle at shin length from the knee, and both are then held like wnL and wfL; an optional third
 *                entry is the longest the leg may be, as a part of its length (0.97)
 * A body-frame field of the same limb (fL, hL, fyL, kL, eL ...; hL / hR also take O(...)) replaces the pair-space one.
 */
export function W(p, o = {}) {
  const w = { ...(p._w || {}) }, q = { ...p };
  const drop = k => { for (const n in WDIR) if (WDIR[n] === k) delete w[n]; for (const n in WVIA) if (WVIA[n][0] === k) delete w[n]; };
  for (const k in o) {
    if (k === 'legL' || k === 'legR') continue;
    if (k === 'at') { q.base = [o.at[0], o.at[1]]; q.pel = [0, 0, o.at[2]]; }
    else if (k in WPOS || k in WYAW) w[k] = o[k];
    else if (k in WDIR) { drop(WDIR[k]); w[k] = o[k]; }
    else if (k in WVIA) { drop(WVIA[k][0]); w[k] = o[k]; }
    else { q[k] = o[k]; if (('w' + k) in WPOS || ('w' + k) in WYAW) delete w['w' + k]; if (/^[ke][LR]$/.test(k)) drop(k); }
  }
  let j = null;
  for (const S of ['L', 'R']) if (o['leg' + S]) {
    j = j || util.body(RIG, 1, q).j;
    const h = j['thigh_' + S.toLowerCase()], hip = [h[2], h[0], h[1]], [kn, an] = o['leg' + S], ext = (a, b, l) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(d[0], d[1], d[2]) || 1; return a.map((v, i) => r1(v + d[i] * l / n)); };
    const K = ext(hip, kn, RIG.leg[0]), far = (RIG.leg[0] + RIG.leg[1]) * (o['leg' + S][2] ?? 0.97);
    let F = ext(K, an, RIG.leg[1]);
    if (Math.hypot(F[0] - hip[0], F[1] - hip[1], F[2] - hip[2]) > far) F = ext(hip, F, far);   // never quite straight: the ankle stays in reach between keys
    drop('k' + S); w['wn' + S] = K; w['wf' + S] = F;
  }
  for (const k in w) {
    if (k in WPOS) q[WPOS[k]] = toBody(q.base, q.yaw, w[k]);
    else if (k in WYAW) q[WYAW[k]] = r1(w[k] - q.yaw);
    else if (k in WDIR) q[WDIR[k]] = dirBody(q.yaw, w[k]);
    else { j = j || util.body(RIG, 1, q).j; const s = j[WVIA[k][1]]; q[WVIA[k][0]] = dirBody(q.yaw, [w[k][0] - s[2], w[k][1] - s[0], w[k][2] - s[1]]); }
  }
  q._w = w;
  return q;
}
/** A new pose written in pair space (W on the neutral stance). */
export const G = o => W(P(), o);
/** Pins the feet (and numeric hands) of a library pose in pair space, so W() can derive from it. */
export function plant(p) {
  const w = { wfL: toWorld(p.base, p.yaw, p.fL), wfR: toWorld(p.base, p.yaw, p.fR), wfyL: p.yaw + p.fyL, wfyR: p.yaw + p.fyR };
  for (const k of ['hL', 'hR']) if (Array.isArray(p[k])) w['w' + k] = toWorld(p.base, p.yaw, p[k]);
  return { ...p, _w: w };
}

const REF = { chest: 'spine_03', neck: 'neck_01' };
/** Estimated body joints of a pose in pair space (male): spine, neck, head, shoulders, hips, knees, ankles. */
export const joints = (pose, ci = 1) => { const j = util.body(RIG, ci, pose).j, o = {}; for (const n in j) o[n] = [r1(j[n][2]), r1(j[n][0]), r1(j[n][1])]; return o; };
/** O() on a bone of the opponent (posed as `pose` on that key) that puts the hand at the pair-space point `at`. */
export const onAt = (pose, bone, at, opt = {}, ci = 1) => { const j = joints(pose, ci)[REF[bone] || bone]; return O(bone, [0, 1, 2].map(i => Math.round(at[i] - j[i])), opt); };
/** Point on the line between two joints of a pose, moved by `d`. */
export const along = (pose, a, b, t = 0.5, d = [0, 0, 0], ci = 1) => { const j = joints(pose, ci); return [0, 1, 2].map(i => r1(j[a][i] + (j[b][i] - j[a][i]) * t + d[i])); };

const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
/** A point on the trunk of a pose in pair space: [l, f, u] cm to the body's own left, front and up (along the spine) from the waist (spine_01). */
export const bodyPt = (pose, [l, f, u], ci = 0) => {
  const j = joints(pose, ci), left = v3.unit(v3.sub(j.thigh_l, j.thigh_r)), up = v3.unit(v3.sub(j.spine_01, j.pelvis)), front = v3.cross(left, up);
  return [0, 1, 2].map(i => r1(j.spine_01[i] + l * left[i] + f * front[i] + u * up[i]));
};
/** A point on a thigh of a pose: `t` of the way from the hip to the knee, `inside` cm toward the other leg, moved by `d`. */
export const thighPt = (pose, side, t = 0.6, inside = 7, d = [0, 0, 0], ci = 1) => {
  const j = joints(pose, ci), o = side === 'l' ? 'r' : 'l', hip = j['thigh_' + side], knee = j['calf_' + side], axis = v3.unit(v3.sub(knee, hip));
  let inn = v3.sub(j['thigh_' + o], hip); const dd = inn[0] * axis[0] + inn[1] * axis[1] + inn[2] * axis[2]; inn = v3.unit([0, 1, 2].map(i => inn[i] - dd * axis[i]));
  return [0, 1, 2].map(i => r1(hip[i] + (knee[i] - hip[i]) * t + inn[i] * inside + d[i]));
};

// ---------------------------------------------------------------- the start: referee's position, A underneath
const [tA, tB] = state('TOP', true);
/** TOP with the roles exchanged, feet (and A's hands) pinned in pair space. Frame 0 uses BOT_A / RIDE_B themselves. */
export const BOT_A = tA, RIDE_B = tB, A0 = plant(tA), B0 = plant(tB);
/** B's two grips of the referee's position on A: right arm around the waist, left hand on the near elbow. */
export const WAIST = tB.hR, ELBOW = tB.hL;

export { P, D, O, rot180, state };

// ---------------------------------------------------------------- PETERSON_HOLD (the finish of a Peterson roll)
// B is on the back with the head toward +y. A sits on B's right side (-x of B) and lies back across B's chest, facing
// B's legs: B's right wrist is still trapped at A's waist with the right hand (B's arm is wrapped around the waist from
// behind) and A's left arm is hooked inside B's left thigh and lifts it, so B is folded and held on the shoulders.
export const TRAP = O('hand_r', [0, 0, 3], { name: 'Right hand traps the wrist at the waist' });
export const HOOK = O('thigh_l', [-5, 10, 20], { name: 'Left arm lifts inside the thigh' });
export const PH_B = G({ at: [-2, -15, 16], yaw: 90, pitch: 86, twist: 180, spine: 8, head: 12, hyaw: 20,
  whR: [-36, 43, 37], weR: [-0.5, 0.8, -0.3], hL: O('upperarm_l', [3, 6, -8], { name: 'Left hand pushing the shoulder' }), weL: [1, 0.3, 0.2],
  wfL: [11, -32, 34], wfyL: -90, wkL: [0.1, 0.35, 1], fpL: -30,
  wfR: [-15, -60, 14], wfyR: -90, wkR: [-0.1, 0.2, 1] });
export const PH_A = G({ at: [-40, 30, 22], yaw: 180, pitch: -60, twist: 28, spine: 22, head: -20, hyaw: 30,
  hR: TRAP, hL: HOOK, wbL: [-10, -4, 60],
  wfL: [-80, 14, 14], wfR: [-78, 46, 14], wfyL: 180, wfyR: 175, wkL: [-0.3, -0.1, 1], wkR: [-0.3, 0.2, 1] });
export const PETERSON_HOLD = [PH_A, PH_B];

// ---------------------------------------------------------------- HIPOVER_HOLD (the finish of a whizzer hip over)
// B is on the back with the head toward +x. A lies chest down across B's chest from B's right side with the hips low
// and the legs sprawled wide; A's left arm is still over B's right arm (the whizzer) and the right hand blocks the far hip.
export const WHIZ = O('upperarm_r', [4, 8, -4], { name: 'Left arm whizzers the right arm' });
export const HH_B = G({ at: [-22, -14, 16], yaw: 0, pitch: 86, twist: 180, spine: -4, head: 8, hyaw: -20,
  whR: [26, -4, 50], weR: [0.5, 0.8, 0.3], hL: O('head', [0, -8, 0], { name: 'Left hand pushing the head' }),
  wfL: [-66, -34, 14], wfR: [-66, 8, 14], wfyL: 180, wfyR: 180, wkL: [-0.2, -0.3, 1], wkR: [-0.2, 0.3, 1] });
export const HH_A = G({ at: [14, 30, 25], yaw: -90, pitch: 64, spine: 8, head: -30, hyaw: 20,
  hL: WHIZ, weL: [0.3, 0.8, 0.6], hR: O('pelvis', [0, -14, 4], { name: 'Right hand blocks the far hip' }),
  wfL: [44, 101, 12], wfR: [-15, 100, 12], fpL: -65, fpR: -65, wfyL: -80, wfyR: -100, wnL: [36, 66, 8], wnR: [-8, 66, 8] });
export const HIPOVER_HOLD = [HH_A, HH_B];

// ---------------------------------------------------------------- the holds with the roles exchanged (escape clips: A is held)
/** PETERSON_HOLD, A held: A on the back with the head toward -y, B sitting on A's right side (+x) and lying back across the chest. */
export const PETERSON_HELD = [rot180(PH_B), rot180(PH_A)];
/** HIPOVER_HOLD, A held: A on the back with the head toward -x, B chest down across A from A's right side (-y), whizzer on A's right arm. */
export const HIPOVER_HELD = [rot180(HH_B), rot180(HH_A)];
/** The same four poses with feet and numeric hands pinned in pair space: derive mid poses from these with W(). */
export const PHELD_A = plant(PETERSON_HELD[0]), PHELD_B = plant(PETERSON_HELD[1]), HHELD_A = plant(HIPOVER_HELD[0]), HHELD_B = plant(HIPOVER_HELD[1]);
/** TOP as the game has it (A on top), feet and B's hands pinned in pair space. */
export const TOP_A = plant(state('TOP')[0]), TOP_B = plant(state('TOP')[1]);
