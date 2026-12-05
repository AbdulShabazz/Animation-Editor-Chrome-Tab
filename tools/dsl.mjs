// Authoring library: paired wrestling poses -> Motion Editor clips.
//
// Conventions (identical to NCWChampionships/Tools/blender/poses.py, which produced the
// existing clips, so new clips chain with the current eight positions):
//   pair space   x = forward (from A's corner toward B's), y = A's left, z = up; cm at 178 cm height
//   actor roots  static: A at x = -R facing +x (yaw 0), B at x = +R facing -x (yaw 180); R = 70
//   travel       carried by the pelvis; the root bone never moves (no root motion)
//   time         frames at 30 fps
//
// A pose is a plain object made with P({...}); D(pose, {...}) derives a variant.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UWW_STATES } from './uww_states.mjs';
import { TIE_STATES } from './tie_states.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const R = 70;
export const FPS = 30;
export const SEX = { Male: { k: 1.0, rig: 'rig_male.json' }, Female: { k: 168 / 178, rig: 'rig_female.json' } };

// ------------------------------------------------------------------ math (editor axes: x left, y up, z forward)
const RAD = Math.PI / 180, DEG = 180 / Math.PI;
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = (a, f = [0, 1, 0]) => { const l = len(a); return l > 1e-9 ? mul(a, 1 / l) : f.slice(); };
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const perp = (v, n, alt) => {                      // component of v perpendicular to unit n, normalised
  const d = dot(v, n), p = [v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d];
  if (len(p) < 1e-6) return alt ? perp(alt, n) : perp(Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], n);
  return norm(p);
};
const qmul = (r, e) => [r[3] * e[0] + r[0] * e[3] + r[1] * e[2] - r[2] * e[1], r[3] * e[1] - r[0] * e[2] + r[1] * e[3] + r[2] * e[0],
  r[3] * e[2] + r[0] * e[1] - r[1] * e[0] + r[2] * e[3], r[3] * e[3] - r[0] * e[0] - r[1] * e[1] - r[2] * e[2]];
const qconj = q => [-q[0], -q[1], -q[2], q[3]];
const qrot = (q, v) => {
  const [x, y, z, w] = q, c = w * v[0] + y * v[2] - z * v[1], h = w * v[1] + z * v[0] - x * v[2], u = w * v[2] + x * v[1] - y * v[0], f = -x * v[0] - y * v[1] - z * v[2];
  return [c * w + f * -x + h * -z - u * -y, h * w + f * -y + u * -x - c * -z, u * w + f * -z + c * -y - h * -x];
};
const qX = d => [Math.sin(d * RAD / 2), 0, 0, Math.cos(d * RAD / 2)];
const qY = d => [0, Math.sin(d * RAD / 2), 0, Math.cos(d * RAD / 2)];
const qZ = d => [0, 0, Math.sin(d * RAD / 2), Math.cos(d * RAD / 2)];
const qAxis = (a, rad) => { const s = Math.sin(rad / 2); return [a[0] * s, a[1] * s, a[2] * s, Math.cos(rad / 2)]; };
const qEuler = e => qmul(qmul(qY(e[1]), qX(e[0])), qZ(e[2]));           // editor order: turn(Y) * lean(X) * tilt(Z)
const qAngle = (a, b) => 2 * Math.acos(clamp(Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]), 0, 1)) * DEG;
const qslerp = (a, b, t) => {
  let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], c = b;
  if (d < 0) { d = -d; c = [-b[0], -b[1], -b[2], -b[3]]; }
  if (d > .9995) { const q = [0, 1, 2, 3].map(i => a[i] + (c[i] - a[i]) * t), l = Math.hypot(...q); return q.map(v => v / l); }
  const th = Math.acos(d), s = Math.sin(th), wa = Math.sin((1 - t) * th) / s, wb = Math.sin(t * th) / s;
  return [0, 1, 2, 3].map(i => a[i] * wa + c[i] * wb);
};
const eulerOf = q => {                                                  // inverse of qEuler, degrees [lean, turn, tilt]
  const [e, t, n, i] = q, s = 1 - 2 * (t * t + n * n), a = 2 * (e * n + t * i), l = 2 * (e * t + n * i), c = 1 - 2 * (e * e + n * n),
    h = 2 * (t * n - e * i), u = 2 * (e * n - t * i), d = 1 - 2 * (e * e + t * t), p = Math.asin(-clamp(h, -1, 1));
  let x, m;
  if (Math.abs(h) < .9999999) { x = Math.atan2(a, d); m = Math.atan2(l, c); } else { x = Math.atan2(-u, s); m = 0; }
  return [p * DEG, x * DEG, m * DEG];
};
const near = (v, ref) => v - 360 * Math.round((v - ref) / 360);
// Euler triple equivalent to e that is closest to prev (keeps curves continuous through turns and rolls).
const eulerNear = (e, prev) => {
  if (!prev) return e;
  const a = e.map((v, i) => near(v, prev[i])), b = [180 - e[0], e[1] + 180, e[2] + 180].map((v, i) => near(v, prev[i]));
  const cost = x => Math.abs(x[0] - prev[0]) + Math.abs(x[1] - prev[1]) + Math.abs(x[2] - prev[2]);
  return cost(a) <= cost(b) ? a : b;
};
const E = v => [v[1], v[2], v[0]];                                      // pair (fwd,left,up) -> editor (left,up,fwd)
const r3 = v => v.map(x => +x.toFixed(3));

// ------------------------------------------------------------------ poses
const DEFAULTS = {
  base: [0, 0], yaw: 0, pel: [0, 0, 72], pitch: 30, twist: 0, roll: 0, spine: 25, stw: 0, sbend: 0, head: -35, hyaw: 0, htilt: 0,
  hL: [42, 16, 92], hR: [42, -16, 92], fL: [16, 17, 14], fR: [-14, -17, 14], fpL: 0, fpR: 0, fyL: 12, fyR: -12,
  kL: null, kR: null, eL: null, eR: null, kpL: null, kpR: null, shL: 0, shR: 0, wL: [0, 0, 0], wR: [0, 0, 0],
};
/** New pose. Unspecified fields take the neutral stance values. */
export const P = (o = {}) => ({ ...DEFAULTS, ...o });
/** Variant of a pose. */
export const D = (p, o = {}) => ({ ...p, ...o });
/**
 * Hand target on the opponent: bone name and an offset in pair space (fwd, left, up), cm. Held as a grip.
 * opt.bySex: { Female: [fwd, left, up] } gives one character set its own offset (in the same 178 cm units); the grip
 * key and every other character set use `off` (2026-12-01, for FB0: the female arm is proportionally shorter).
 * opt.keyed: the keyed hand target of the key, a place in the wrestler's body frame, written instead of the estimate of
 * the grip's place (see arms; 2026-12-04, moves/_start.mjs). opt.blendIn, opt.blendOut, opt.extend, opt.name: see the grips
 * in buildClip.
 */
export const O = (bone, off = [0, 0, 0], opt = {}) => ({ on: bone, off, ...opt });
const mapSex = (by, f) => Object.fromEntries(Object.entries(by).map(([s, o]) => [s, f(o)]));
/** The same pose seen from the other side of the pair (used to give B a pose written for A). */
export function rot180(p) {
  const q = { ...p, base: [-p.base[0], -p.base[1]], yaw: p.yaw + 180 }, r = o => [-o[0], -o[1], o[2]];
  for (const k of ['hL', 'hR']) if (q[k] && q[k].on) q[k] = { ...q[k], off: r(q[k].off), ...(q[k].bySex ? { bySex: mapSex(q[k].bySex, r) } : {}) };
  return q;
}

const flipSide = n => n.replace(/_(l|r)$/, (m, s) => "_" + (s === "l" ? "r" : "l"));
/** Left-right mirror image of a pose (same wrestler, same place along x; everything across y is reflected). */
export function mirror(p) {
  const v = a => (a ? [a[0], -a[1], ...a.slice(2)] : a);
  const hand = h => (h && h.on ? { ...h, on: flipSide(h.on), off: v(h.off), ...(h.bySex ? { bySex: mapSex(h.bySex, v) } : {}),
    ...(h.keyed ? { keyed: Array.isArray(h.keyed) ? v(h.keyed) : mapSex(h.keyed, v) } : {}) } : v(h));
  const pole = e => (typeof e === "number" || (e && typeof e === "object" && !Array.isArray(e)) ? e : v(e));
  return {
    ...p, base: v(p.base), yaw: -p.yaw, pel: v(p.pel), twist: -p.twist, roll: -p.roll, stw: -p.stw, sbend: -p.sbend, hyaw: -p.hyaw, htilt: -p.htilt,
    hL: hand(p.hR), hR: hand(p.hL), fL: v(p.fR), fR: v(p.fL), fpL: p.fpR, fpR: p.fpL, fyL: -p.fyR, fyR: -p.fyL,
    kL: v(p.kR), kR: v(p.kL), eL: pole(p.eR), eR: pole(p.eL), kpL: v(p.kpR), kpR: v(p.kpL), shL: p.shR, shR: p.shL, wL: p.wR, wR: p.wL,
  };
}
const ATTACH = {
  pelvis: 'pelvis', spine_01: 'pelvis', spine_02: 'chest', spine_03: 'chest', chest: 'chest', neck_01: 'neck', neck: 'neck', head: 'head',
  upperarm_l: 'upperarm_l', upperarm_r: 'upperarm_r', lowerarm_l: 'lowerarm_l', lowerarm_r: 'lowerarm_r', hand_l: 'hand_l', hand_r: 'hand_r',
  thigh_l: 'thigh_l', thigh_r: 'thigh_r', calf_l: 'calf_l', calf_r: 'calf_r', foot_l: 'foot_l', foot_r: 'foot_r',
};
const REF = { chest: 'spine_03', neck: 'neck_01' };
const EASE = { linear: null, in: [.42, 0, 1, 1], out: [0, 0, .58, 1], inout: [.42, 0, .58, 1], snap: [.1, .9, .2, 1], anticipate: [.5, -.35, .7, 1], hold: 'step' };

const rigCache = {};
export function loadRig(sex) {
  if (!rigCache[sex]) {
    const rig = JSON.parse(fs.readFileSync(path.join(HERE, 'rigs', SEX[sex].rig), 'utf8'));
    rig.k = SEX[sex].k; rig.sex = sex;
    rigCache[sex] = rig;
  }
  return rigCache[sex];
}

// two-bone IK, same construction as the editor's solver
function ik2(S, T, L1, L2, pole, swivel = 0) {
  const o = sub(T, S), a = len(o), l = a > 1e-6 ? mul(o, 1 / a) : [0, -1, 0], u = clamp(a, Math.abs(L1 - L2) + .01, (L1 + L2) * .9999);
  let f = perp(pole, l);
  if (swivel) f = qrot(qAxis(l, swivel), f);
  const d = clamp((L1 * L1 + u * u - L2 * L2) / (2 * L1 * u), -1, 1), p = Math.sqrt(1 - d * d);
  return { mid: add(S, add(mul(l, L1 * d), mul(f, L1 * p))), end: add(S, mul(l, u)), short: Math.max(0, a - (L1 + L2)) };
}
const swivelBetween = (S, T, pole0, pole1) => {
  const l = norm(sub(T, S)), f0 = perp(pole0, l), f1 = perp(pole1, l);
  return Math.atan2(dot(cross(f0, f1), l), dot(f0, f1));
};

// Resolves one keyed pose of one wrestler to world-space targets and estimated joints.
function body(rig, ci, p) {
  const k = rig.k, rest = rig.rest, off = (c, par) => sub(rest[c], rest[par]);
  const rootPos = [0, 0, ci === 0 ? -R : R], rootYaw = ci === 0 ? 0 : 180, Rroot = qY(rootYaw), Ryaw = qY(p.yaw);
  const basePos = [p.base[1] * k, 0, p.base[0] * k];
  const W = v => add(basePos, qrot(Ryaw, mul(E(v), k)));               // body-frame (fwd,left,up) -> world
  const Qpel = qmul(qmul(qmul(Ryaw, qZ(p.roll)), qX(p.pitch)), qY(p.twist));
  const torso = [p.spine, p.stw, p.sbend], head = [p.head, p.hyaw, p.htilt];
  const D1 = qmul(Qpel, qEuler(mul(torso, 1 / 3))), D2 = qmul(Qpel, qEuler(mul(torso, 2 / 3))), D3 = qmul(Qpel, qEuler(torso));
  const j = { pelvis: W(p.pel) };
  j.spine_01 = add(j.pelvis, qrot(Qpel, off('spine_01', 'pelvis')));
  j.spine_02 = add(j.spine_01, qrot(D1, off('spine_02', 'spine_01')));
  j.spine_03 = add(j.spine_02, qrot(D2, off('spine_03', 'spine_02')));
  j.neck_01 = add(j.spine_03, qrot(D3, off('neck_01', 'spine_03')));
  j.head = add(j.neck_01, qrot(qmul(D3, qEuler(mul(head, .4))), off('head', 'neck_01')));
  const s = { p, ci, rig, k, rootPos, rootYaw, Rroot, Ryaw, W, Qpel, Dchest: D3, torso, head, j, hand: {}, foot: {}, sw: {} };
  for (const [sd, sign] of [['l', 1], ['r', -1]]) {
    const S = sd.toUpperCase();
    j['clavicle_' + sd] = add(j.spine_03, qrot(D3, off('clavicle_' + sd, 'spine_03')));
    j['upperarm_' + sd] = add(j['clavicle_' + sd], qrot(qmul(D3, qZ(sign * p['sh' + S])), off('upperarm_' + sd, 'clavicle_' + sd)));
    j['thigh_' + sd] = add(j.pelvis, qrot(Qpel, off('thigh_' + sd, 'pelvis')));
    // leg
    const ankle = W(p['f' + S]), fyaw = p.yaw + p['fy' + S], roll = -p['fp' + S];
    const Rf0 = qY(fyaw), Rf = qmul(Rf0, qX(roll)), bo = rig.ballOff;
    const T = add(sub(ankle, qrot(Rf0, bo)), qrot(Rf, bo));            // editor foot target that puts the ankle at `ankle`
    const pole0 = norm(add(add(add(mul(qrot(Qpel, [0, 0, 1]), .5), qrot(Rf0, [0, 0, 1])), qrot(Rroot, [sign * .2, 0, 0])), [0, .15, 0]));
    const want = p['k' + S] ? qrot(Ryaw, E(p['k' + S])) : qrot(Qpel, [sign * .45, .25, 1]);
    const hip = j['thigh_' + sd], kneePin = p['kp' + S] ? W([p['kp' + S][0], p['kp' + S][1], p['kp' + S][2] ?? 6]) : null;
    const poleDes = kneePin ? sub(kneePin, hip) : want;
    const swRad = swivelBetween(hip, ankle, pole0, poleDes);
    j['calf_' + sd] = ik2(hip, ankle, rig.leg[0], rig.leg[1], pole0, swRad).mid;
    j['foot_' + sd] = ankle;
    s.foot[sd] = { T, fyaw, roll, swivel: -swRad / sign * DEG, kneePin };
  }
  return s;
}

function arms(s, other) {
  const { p, rig, k, j } = s;
  s.clamped = [];
  for (const [sd, sign] of [['l', 1], ['r', -1]]) {
    const S = sd.toUpperCase(), h = p['h' + S], sh = j['upperarm_' + sd];
    let T, grip = null;
    if (h && h.on) {
      const ref = REF[h.on] || h.on, wOff = mul(E((h.bySex && h.bySex[rig.sex]) || h.off), k);
      const anchor = other && other[ref] ? other[ref] : add(sh, qrot(s.Dchest, [0, -10, 30]));
      T = add(anchor, wOff);
      grip = { bone: ATTACH[h.on], ref, wOff, key: `${h.on}|${h.off.join(',')}`, name: h.name, blendIn: h.blendIn, blendOut: h.blendOut, extend: h.extend };
      if (!grip.bone) throw new Error(`O('${h.on}'): unknown bone. Use one of ${Object.keys(ATTACH).join(', ')}`);
      // h.keyed (2026-12-04): the keyed hand target written for this key instead of the estimate above, a place in the
      // wrestler's body frame like a free hand (per character set: { Male: [...], Female: [...] }). The grip itself is
      // unchanged; the keyed target shows only while the grip blends in or out. This pass places A's hands before it knows
      // B's arms, so the estimate of a grip of A on B's forearm or hand lies 9 to 46 cm off; a grip that lets go of such a
      // bone on the first frames of a clip pulls the hand toward that place (moves/_start.mjs).
      if (h.keyed) T = s.W(Array.isArray(h.keyed) ? h.keyed : (h.keyed[rig.sex] || h.keyed.Male));
    } else {
      T = s.W(h);
      // p.reach: the fraction of the arm's length at which a free hand target is stopped (default 0.985), a number or per
      // character set ({ Female: 0.995 }), used on the keys of the start and the end of a clip only (s.atEnd: in between,
      // nearly straight arms on two keys would be out of reach on the frames between them). OB of tools/poses_base.mjs sets it so that a
      // clip that starts or ends on TOP is the game's idle on the female rig too (2026-12-01).
      // Between the start and the end a free hand stops at 0.97 of the arm (2026-12-03): the curves between two nearly
      // straight arms otherwise pass a centimetre beyond reach on the frames between the keys (the export validates every frame).
      // p.keepReach: a key in between that keeps the start and end reach (the breath of a position idle, which must not
      // pull a straight arm in)
      const rf = !s.atEnd && !p.keepReach ? .97 : p.reach == null ? .985 : typeof p.reach === 'number' ? p.reach : (p.reach[rig.sex] ?? .985);
      const reach = (rig.arm[0] + rig.arm[1]) * rf, dist = len(sub(T, sh));
      if (dist > reach) { s.clamped = (s.clamped || []).concat(`${sd === "l" ? "left" : "right"} hand ${(dist - reach).toFixed(0)} cm`); T = add(sh, mul(sub(T, sh), reach / dist)); }
    }
    const pole0 = qrot(s.Dchest, norm([sign * .35, -1, -.45]));
    let e = p['e' + S];
    // e as { swivel, bySex, with }: an elbow swivel (degrees, per character set if bySex has one) that holds only while this
    // hand keeps a grip tagged with the property named in `with`; with any other hand target the elbow takes the default
    // direction. TA of tools/poses_base.mjs uses it for the hand on the opponent's elbow (2026-12-01).
    if (e && typeof e === 'object' && !Array.isArray(e)) e = (!e.with || (h && h[e.with])) ? ((e.bySex && e.bySex[rig.sex] != null) ? e.bySex[rig.sex] : e.swivel) : null;
    let swivel;
    if (typeof e === 'number') swivel = e;
    else {
      const want = e ? qrot(s.Ryaw, E(e)) : qrot(s.Dchest, [sign * .8, -.75, -.35]);
      swivel = swivelBetween(sh, T, pole0, want) / sign * DEG;
    }
    const r = ik2(sh, T, rig.arm[0], rig.arm[1], pole0, sign * swivel * RAD);
    j['lowerarm_' + sd] = r.mid; j['hand_' + sd] = r.end;
    s.hand[sd] = { T, grip, swivel, short: r.short };
  }
}

const lerpJoints = (a, b, t) => { const o = {}; for (const n in a) o[n] = b[n] ? lerp3(a[n], b[n], t) : a[n]; return o; };
function jointsAt(keys, f) {
  if (!keys.length) return null;
  if (f <= keys[0].f) return keys[0].s.j;
  if (f >= keys[keys.length - 1].f) return keys[keys.length - 1].s.j;
  let i = 0;
  while (keys[i + 1].f < f) i++;
  return lerpJoints(keys[i].s.j, keys[i + 1].s.j, (f - keys[i].f) / (keys[i + 1].f - keys[i].f));
}

// ------------------------------------------------------------------ calm (2026-12-03)
// Mr Shabazz: "Make the movements fluid, with no unnecessary movement, to properly demonstrate the technique being
// performed." Every wrestler's keys are thinned before the clip is built: a key goes when the straight motion between
// its neighbours passes every key it replaces within a tolerance for each part of the body (CALM, cm): the trunk
// (pelvis, spine, neck, shoulders, hips) `trunk`, the head `head`, the elbows and the hands `arm`, the knees `knee`, a
// planted foot `foot`. That removes the head bobs, the rocking of the hips and the trunk, the elbows and free hands
// that wave, and the half steps that come back. A foot that travels between the two remaining keys (more than
// `travel`) may leave the straight line by `step`; it then takes one step (see calmSteps), so a shuffle of several
// small steps becomes one. Never dropped: the first and the last two keys and the held keys next to them, the boundary
// (and the frames of spec.calm.keep), a key that starts or ends a grip or a knee pin, a { reseat } key and the keys
// around a 'hold', and a key whose removal would bring a hand that holds the opponent beyond `reach` of its arm's
// length on the straight motion (2026-12-03: the export validates every frame). spec.calm: false keeps every key as written; { trunk, head, arm, ... } tunes it for one spec.
// CALM_DEBUG=1 in the environment prints every wrestler's keys: * never dropped, x dropped, then the worst joint.
export const CALM = { trunk: 7, head: 12, arm: 12, knee: 10, foot: 3.5, step: 15, travel: 3, plant: 1.5, reach: 0.93 };
const gripOf = (k, sd) => { const g = k.s.hand[sd].grip; return g ? g.ref : null; };
const pinOf = (k, sd) => (k.s.foot[sd].kneePin ? 1 : 0);
const partOf = id => (/^(lowerarm|hand)_/.test(id) ? 'arm' : id === 'head' || id === 'neck_01' ? 'head' : /^calf_/.test(id) ? 'knee' : /^foot_/.test(id) ? 'foot' : 'trunk');
function calmTrack(tr, keep, o) {
  const n = tr.length;
  if (n < 3) return tr;
  const edge = (i, f) => ['l', 'r'].some(sd => (i > 0 && f(tr[i], sd) !== f(tr[i - 1], sd)) || (i < n - 1 && f(tr[i], sd) !== f(tr[i + 1], sd)));
  // the key before the last too: the grips of the last key seat on its offsets (a grip keeps those of the first key of
  // its run), so the run that ends there must be the one written (2026-12-03, the ends checked on all joints)
  const fixed = tr.map((k, i) => i === 0 || i >= n - 2 || k.s.atEnd || keep.has(k.f) || k.reseat || k.ease === 'hold' || (i < n - 1 && tr[i + 1].ease === 'hold')
    || edge(i, gripOf) || edge(i, pinOf));
  const alive = tr.map(() => true);
  // the worst joint of every key between L and R against the straight motion from L to R, as a share of its tolerance
  const err = (L, R) => {
    const a = tr[L].s, b = tr[R].s, k = a.k || 1;
    const travel = { l: len(sub(a.j.foot_l, b.j.foot_l)) / k > o.travel, r: len(sub(a.j.foot_r, b.j.foot_r)) / k > o.travel };
    let worst = 0;
    for (let j = L + 1; j < R; j++) {
      const t = (tr[j].f - tr[L].f) / (tr[R].f - tr[L].f), m = tr[j].s.j;
      // a hand (one that holds the opponent, or a free one) must stay within reach of the shoulder on the straight motion as well
      // (the export validates every frame at 60 fps), with a margin for the curves between the remaining keys
      for (const sd of ['l', 'r']) {
        const h = tr[j].s.hand[sd];
        if (!h || !a.j['upperarm_' + sd] || !b.j['upperarm_' + sd]) continue;
        const arm = tr[j].s.rig.arm[0] + tr[j].s.rig.arm[1], sh = lerp3(a.j['upperarm_' + sd], b.j['upperarm_' + sd], t);
        const d0 = len(sub(h.T, m['upperarm_' + sd])), lim = Math.min(Math.max(o.reach * arm, d0 + 0.5), 0.985 * arm);
        if (len(sub(h.T, sh)) > lim) { err.who = 'reach ' + sd; return Infinity; }
      }
      for (const id in m) {
        if (!b.j[id] || !a.j[id]) continue;
        const part = partOf(id), sd = id.slice(-1), tol = part === 'foot' && travel[sd] ? o.step : part === 'knee' && travel[sd] ? o.step : o[part];
        const e = len(sub(m[id], lerp3(a.j[id], b.j[id], t))) / k / tol;
        if (e > worst) { worst = e; err.who = id; }
      }
    }
    return worst;
  };
  for (;;) {
    let best = -1, bestE = Infinity;
    for (let i = 1; i < n - 1; i++) {
      if (!alive[i] || fixed[i]) continue;
      let L = i - 1, R = i + 1;
      while (!alive[L]) L--;
      while (!alive[R]) R++;
      const e = err(L, R);
      if (e < bestE) { bestE = e; best = i; }
    }
    if (best < 0 || bestE > 1) break;
    alive[best] = false;
  }
  if (process.env.CALM_DEBUG) console.log(tr.map((k, i) => `${k.f}${fixed[i] ? '*' : ''}${alive[i] ? '' : 'x'}:${i > 0 && i < n - 1 ? err(i - 1, i + 1).toFixed(1) + err.who : '-'}`).join(' '));
  return tr.filter((_, i) => alive[i]);
}
// One step for a foot that travels between two remaining keys L and R: the foot stays planted where it was until the
// last replaced key that still had it there, swings through the highest point the replaced keys gave it, and is
// planted at the place of R from the first replaced key that had it there (foot_?.pos keys only; 'step' timing holds
// the planted spans still).
function calmSteps(ch, full, kept, local, o) {
  for (let i = 0; i + 1 < kept.length; i++) {
    const L = kept[i], R = kept[i + 1], mid = full.filter(k => k.f > L.f && k.f < R.f);
    if (!mid.length) continue;
    for (const sd of ['l', 'r']) {
      const id = `foot_${sd}.pos`, keys = ch[id].keys, pL = local(L.s, L.s.foot[sd].T), pR = local(R.s, R.s.foot[sd].T), k = L.s.k || 1;
      if (len(sub(pL, pR)) / k <= o.travel) continue;
      const q = mid.map(m => ({ f: m.f, v: local(m.s, m.s.foot[sd].T) }));
      let S = L.f, E = R.f;
      for (const x of q) { if (len(sub(x.v, pL)) / k < o.plant) S = x.f; else break; }
      for (const x of [...q].reverse()) { if (len(sub(x.v, pR)) / k < o.plant) E = x.f; else break; }
      if (S >= E) continue;
      const add = [];
      if (S > L.f) add.push({ f: S, v: pL.slice() });
      const swing = q.filter(x => x.f > S && x.f < E);
      if (swing.length) {
        const hi = swing.reduce((p, x) => (x.v[1] - lerp3(pL, pR, (x.f - S) / (E - S))[1] > p.v[1] - lerp3(pL, pR, (p.f - S) / (E - S))[1] ? x : p));
        const base = lerp3(pL, pR, (hi.f - S) / (E - S)), lift = hi.v[1] - base[1];
        if (lift > 1 * k) add.push({ f: hi.f, v: r3([base[0], hi.v[1], base[2]]) });
      }
      if (E < R.f) add.push({ f: E, v: pR.slice(), e: 'step' });
      if (!add.length) continue;
      const kL = keys.find(x => x.f === L.f);
      if (kL && S > L.f) { const e = kL.e; kL.e = 'step'; add[0].e = e; if (add[0].e == null) delete add[0].e; }
      for (const x of add) { if (x.e == null) delete x.e; keys.splice(keys.findIndex(y => y.f > x.f), 0, x); }
    }
  }
}

// ------------------------------------------------------------------ start from rest (2026-12-04)
// A clip starts where the clip before it ended, and that one ends settled (README, "Settles at the ends of clips"). The
// editor's first segment has no key before it, so with the default timing it leaves frame 0 at the average speed of the
// segment ('out' at 1.72 times, 'snap' at 9 times): the game measured 216 of 1,735 male sequences with a joint 5 cm or
// more apart between frames 0 and 1. The builder gives each wrestler's first segment (frame 0 to his first key that calm
// kept) a timing that leaves frame 0 at rest and arrives at that key as the written timing does, whenever the written one
// would start faster than START.speed (cm per spec frame, any joint, the chord of the segment times the start slope of
// its timing). Linear becomes [.42, 0, .75, .75] (it arrives at the linear speed), 'out' becomes 'inout', and a bezier
// keeps its second control point with the first one moved onto the time axis. Keys that only repeat the pose of frame 0
// (a held start) are held still ('hold') and the first segment that moves is the one eased. The timing changes only; the
// path, the keys and every other segment stay. spec.start: false keeps the written timing; { speed } tunes the trigger;
// { A: false } or { B: false } keeps one wrestler's timing.
export const START = { speed: 1.5 };
const START_LIN = [0.42, 0, 0.75, 0.75];
const startSlope = e => (e == null || e === 'linear' ? 1 : e === 'hold' || e === 'step' ? 0
  : (b => (b[0] > 1e-6 ? Math.abs(b[1] / b[0]) : b[1] > 1e-6 ? 0 : b[2] > 1e-6 ? Math.abs(b[3] / b[2]) : 1))(Array.isArray(e) ? e : EASE[e]));
const restStart = e => (e == null || e === 'linear' ? START_LIN : e === 'out' ? 'inout'
  : (b => [Math.max(b[0], 0.42), 0, b[2], b[3]])(Array.isArray(e) ? e : EASE[e]));
function startFromRest(tr, o) {
  if (tr.length < 2) return null;
  // keys that repeat the pose of frame 0 (a held start) stay still ('hold'); the first segment that moves starts from rest
  const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
  let i = 1;
  while (i < tr.length && same(tr[i].p, tr[0].p)) i++;
  if (i >= tr.length) return null;
  const k0 = tr[i - 1], k1 = tr[i], h = k1.f - k0.f, k = k0.s.k || 1, slope = startSlope(k1.ease);
  if (!(h > 0) || slope === 0) return null;
  let v = 0, who = '';
  for (const id in k0.s.j) { const d = k1.s.j[id] ? len(sub(k1.s.j[id], k0.s.j[id])) / k / h * slope : 0; if (d > v) { v = d; who = id; } }
  if (v <= o.speed) return null;
  const was = k1.ease;
  for (let j = 1; j < i; j++) tr[j].ease = 'hold';
  k1.ease = restStart(k1.ease);
  return { f: k1.f, held: i > 1 ? tr[i - 1].f : 0, was, now: k1.ease, speed: +v.toFixed(2), joint: who };
}

// ------------------------------------------------------------------ clip builder
/**
 * Builds one editor clip.
 *   keys   [[frame, poseA | null, poseB | null, { ease, easeA, easeB, reseat }?], ...]   ascending frames
 *          reseat: true starts the grips of that key afresh (see the grips below)
 *   marks  [[frame, name, kind?], ...]   kind: 'marker' | 'branch' | 'event'
 * `ease` names the timing of the motion that ARRIVES at the key: linear (default), in, out, inout, snap, anticipate, hold.
 */
export function buildClip({ name, keys, marks = [], sex = 'Male', length, calm, protect = [], start }) {
  const rig = loadRig(sex), track = [[], []];
  let last = -1;
  for (const [f, a, b, opt = {}] of keys) {
    if (!Number.isInteger(f) || f < last) throw new Error(`${name}: key frames must be ascending integers (got ${f} after ${last})`);
    last = f;
    [a, b].forEach((p, ci) => {
      if (!p) return;
      if (track[ci].length && track[ci][track[ci].length - 1].f === f) throw new Error(`${name}: two keys for ${'AB'[ci]} on frame ${f}`);
      const ease = opt['ease' + 'AB'[ci]] ?? opt.ease ?? 'linear';
      if (!(ease in EASE) && !Array.isArray(ease)) throw new Error(`${name}: unknown ease "${ease}"`);
      track[ci].push({ f, p, ease, s: body(rig, ci, p), reseat: !!opt.reseat });
    });
  }
  for (const ci of [0, 1]) if (!track[ci].length || track[ci][0].f !== 0) throw new Error(`${name}: both wrestlers need a key on frame 0`);
  // the keys of the start and of the end of a clip: the first and the last key, and the keys next to them that repeat the
  // very same pose (a held position); p.reach applies on these only (see arms)
  for (const ci of [0, 1]) {
    const tr = track[ci], n = tr.length;
    tr.forEach(key => { key.s.atEnd = false; });
    for (let i = 0; i < n && tr[i].p === tr[0].p; i++) tr[i].s.atEnd = true;
    for (let i = n - 1; i >= 0 && tr[i].p === tr[n - 1].p; i--) tr[i].s.atEnd = true;
  }
  // arms: two passes, so that hands placed on the opponent see the opponent's estimated joints
  for (let pass = 0; pass < 2; pass++) for (const ci of [0, 1]) for (const key of track[ci]) arms(key.s, pass ? jointsAt(track[1 - ci], key.f) : null);
  // calm (2026-12-03): the keys that only add small motion are dropped (see calmTrack), then the arms are placed again
  // on the opponent's remaining keys
  const full = [null, null];
  let calmOpt = null;
  if (calm !== false) {
    const o = { ...CALM, ...(calm || {}) }, keep = new Set([...protect, ...marks.filter(m => m[2] === 'branch').map(m => m[0])]);
    for (const ci of [0, 1]) { full[ci] = track[ci].slice(); track[ci] = calmTrack(track[ci], keep, o); }
    calmOpt = o;
    for (let pass = 0; pass < 2; pass++) for (const ci of [0, 1]) for (const key of track[ci]) arms(key.s, pass ? jointsAt(track[1 - ci], key.f) : null);
  }
  // start from rest (2026-12-04, see START): the timing of each wrestler's first segment
  const started = [null, null];
  if (start !== false) { const so = { ...START, ...(start || {}) }; for (const ci of [0, 1]) if (so['AB'[ci]] !== false) started[ci] = startFromRest(track[ci], so); }

  const total = length ?? Math.max(track[0][track[0].length - 1].f, track[1][track[1].length - 1].f);
  const chars = [], contacts = [], warnings = [];
  for (const ci of [0, 1]) {
    const ch = {}, tr = track[ci], put = (id, f, v, e) => { (ch[id] = ch[id] || { keys: [] }).keys.push(e == null ? { f, v } : { f, v, e }); };
    const s0 = tr[0].s, local = (s, w) => r3(qrot(qconj(s.Rroot), sub(w, s.rootPos)));
    let prevE = null;
    const prevFy = { l: null, r: null }, prevSw = { hl: null, hr: null, fl: null, fr: null };
    // swivels are angles: take the turn nearest to the previous key so an elbow or knee never swings the long way round
    const turn = (id, v) => (prevSw[id] = prevSw[id] == null ? near(v, 0) : near(v, prevSw[id]));
    tr.forEach((key, i) => {
      const { f, s } = key, p = s.p, nx = tr[i + 1];
      const e = nx ? (Array.isArray(nx.ease) ? nx.ease : EASE[nx.ease]) : null;      // the editor stores timing on the earlier key
      const rest = s.rig.restPelvis;
      put('pelvis.pos', f, r3(sub(qrot(qconj(s.Rroot), sub(s.j.pelvis, s.rootPos)), rest)), e);
      put('torso.rot', f, r3(s.torso), e); put('head.rot', f, r3(s.head), e);
      if (s.clamped && s.clamped.some(c => parseFloat(c.split(' ')[2]) >= 8)) warnings.push(`${'AB'[ci]} f${f}: target pulled in to arm's length (${s.clamped.join(', ')})`);
      for (const sd of ['l', 'r']) {
        const S = sd.toUpperCase(), h = s.hand[sd], ft = s.foot[sd];
        put(`hand_${sd}.pos`, f, local(s, h.T), e);
        put(`hand_${sd}.swivel`, f, +turn('h' + sd, h.swivel).toFixed(2), e);
        put(`hand_${sd}.shrug`, f, p['sh' + S], e);
        put(`hand_${sd}.wrist`, f, p['w' + S].slice(), e);
        put(`foot_${sd}.pos`, f, local(s, ft.T), e);
        const fy = prevFy[sd] == null ? near(ft.fyaw - s.rootYaw, 0) : near(ft.fyaw - s.rootYaw, prevFy[sd]);
        prevFy[sd] = fy;
        put(`foot_${sd}.yaw`, f, +fy.toFixed(2), e);
        put(`foot_${sd}.roll`, f, +ft.roll.toFixed(2), e);
        put(`foot_${sd}.swivel`, f, +turn('f' + sd, ft.swivel).toFixed(2), e);
      }
    });
    if (calmOpt && full[ci].length > tr.length) calmSteps(ch, full[ci], tr, local, calmOpt);
    // pelvis rotation: Euler keys, with slerped sub-keys across large turns and rolls so the body follows the shortest arc
    tr.forEach((key, i) => {
      const nx = tr[i + 1], ez = nx ? (Array.isArray(nx.ease) ? nx.ease : EASE[nx.ease]) : null;
      const qa = qmul(qconj(key.s.Rroot), key.s.Qpel);
      prevE = eulerNear(eulerOf(qa), prevE);
      const big = nx && qAngle(key.s.Qpel, nx.s.Qpel) > 28 && nx.f - key.f >= 3;
      put('pelvis.rot', key.f, r3(prevE), big ? null : ez);
      if (!big) return;
      const qb = qmul(qconj(nx.s.Rroot), nx.s.Qpel);
      for (let f = key.f + 1; f < nx.f; f++) {
        prevE = eulerNear(eulerOf(qslerp(qa, qb, easeValue(ez, (f - key.f) / (nx.f - key.f)))), prevE);
        put('pelvis.rot', f, r3(prevE));
      }
    });
    // grips: one contact for every run of keys that keep a hand on the same place of the opponent
    for (const sd of ['l', 'r']) {
      let run = null;
      const close = () => { if (run) contacts.push(run.c); run = null; };
      tr.forEach((key, i) => {
        const g = key.s.hand[sd].grip;
        if (!g) return close();
        // a key with { reseat: true } starts every grip afresh, so it is placed with this key's own offsets (a grip keeps
        // the offset of the first key of its run); used on the last key of a clip that ends on a position (2026-12-01)
        if (run && run.key === g.key && !key.reseat) { run.c.end = key.f; return; }
        close();
        const gap = i ? key.f - tr[i - 1].f : 0;
        run = { key: g.key, c: { type: 'grip', name: g.name || `${sd === 'l' ? 'Left' : 'Right'} hand on ${g.ref.replace(/_/g, ' ')}`, char: ci, eff: `hand_${sd}`, tChar: 1 - ci, tBone: g.bone, ref: g.ref,
          wOff: r3(g.wOff), off: [0, 0, 0], rot: [0, 0, 0, 1], start: key.f, end: key.f, blendIn: g.blendIn ?? Math.min(5, Math.max(0, gap - 1)), blendOut: g.blendOut ?? 4, enabled: true, orient: false, auto: true, _noExtend: g.extend === false } };
      });
      close();
      // knees held on the mat
      let pin = null;
      const shut = () => { if (pin) contacts.push(pin.c); pin = null; };
      tr.forEach((key, i) => {
        const kp = key.s.foot[sd].kneePin;
        if (!kp) return shut();
        const id = kp.map(v => v.toFixed(0)).join(',');
        if (pin && pin.id === id) { pin.c.end = key.f; return; }
        shut();
        pin = { id, c: { type: 'pin', name: `${sd === 'l' ? 'Left' : 'Right'} knee on the mat`, char: ci, eff: `knee_${sd}`, pos: r3(kp), start: key.f, end: key.f, blendIn: i ? Math.min(4, key.f - tr[i - 1].f - 1) : 0, blendOut: 3, enabled: true, orient: false } };
      });
      shut();
    }
    const base = { 'root.pos': s0.rootPos.slice(), 'root.yaw': s0.rootYaw, 'follow.body': 0, 'follow.torso': 0, 'follow.smooth': 0, 'follow.lag': 0 };
    for (const id in ch) base[id] = Array.isArray(ch[id].keys[0].v) ? ch[id].keys[0].v.slice() : ch[id].keys[0].v;
    chars.push({ channels: ch, base, follow: { driver: 'none', allowH: true, allowV: true, allowR: true } });
  }
  contacts.sort((a, b) => a.start - b.start);
  // a grip keyed on a single frame is held one frame longer, unless it was written with { extend: false }
  contacts.forEach((c, i) => { c.id = `c${i}`; if (c.start === c.end && c.end < total && !c._noExtend) c.end = Math.min(total, c.end + 1); delete c._noExtend; });
  const clip = {
    name, fps: FPS, length: total, scale: rig.scale, indexContacts: true, chars, contacts,
    markers: marks.map(([f, n, kind = 'marker']) => ({ f, name: n, kind })), warnings,
  };
  Object.defineProperty(clip, 'started', { value: started, enumerable: false });   // what startFromRest changed, per wrestler
  return clip;
}

function easeValue(e, t) {
  if (!e) return t;
  if (e === 'step') return 0;
  const [x1, y1, x2, y2] = e, cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  let u = t;
  for (let i = 0; i < 8; i++) { const x = ((ax * u + bx) * u + cx) * u - t, d = (3 * ax * u + 2 * bx) * u + cx; if (Math.abs(x) < 1e-6 || Math.abs(d) < 1e-6) break; u -= x / d; }
  u = clamp(u, 0, 1);
  return ((ay * u + by) * u + cy) * u;
}

// ------------------------------------------------------------------ moves
/**
 * A technique with a shared setup and two branches.
 *   setup    keys from frame 0 to the boundary; the last key must pose BOTH wrestlers (the boundary keyframe)
 *   success  keys after the boundary: the follow-through (the technique scores)
 *   defense  keys after the boundary: the opponent stops the technique
 * Frames are absolute in all three lists. Returns the spec; build with buildMove().
 */
export const move = spec => branchStates({ kind: 'move', ...spec });
/** A single clip without branches (positional clips, starting positions). */
export const single = spec => branchStates({ kind: 'single', ...spec });

// ------------------------------------------------------------------ states per branch (2026-12-04)
// spec.states: notify states named like gameplay tags (tools/BRANCH_AUTHORING.md, "States for the game"), either a list
// [[first, last, name, payload?, wrestler?], ...] for every clip of the spec, or per branch: { all: [...], S: [...],
// F: [...], C: [...] } (S the Success clip of a move, F its Fail clip, C a single). Two generated tables add to them by
// spec id: the measured UWW scoring facts of tools/uww_states.mjs (Throw.* and Landing.*, written by tools/uww_facts.mjs)
// and the tie cues of tools/tie_states.mjs (Cue.Tie.*, Cue.Level.*, Cue.Stance.*, written by tools/tie_cues.mjs).
// tools/branch.mjs reads the states of each clip with statesOf(spec, tag).
/** The states of one clip of a spec: tag 'S', 'F' or 'C'; sex 'Male' or 'Female' (the generated tables are measured per rig). */
export function statesOf(spec, tag, sex = 'Male') {
  const st = spec.states;
  const out = !st ? [] : Array.isArray(st) ? [...st] : [...(st.all || []), ...(st[tag] || [])];
  for (const g of spec.genStates || []) out.push(...((sex === 'Female' && g.Female && g.Female[tag]) || g[tag] || []));
  return out;
}
function branchStates(spec) {
  const gen = [UWW_STATES[spec.id], TIE_STATES[spec.id]].filter(Boolean);
  return gen.length ? { ...spec, genStates: gen } : spec;
}

export function clipNames(spec, mirrored = false) {
  const side = spec.side ? (mirrored ? (spec.side === 'L' ? 'R' : 'L') : spec.side) : (mirrored ? 'Mirror' : '');
  const stem = `${spec.prefix || 'T'}_${spec.id}${side ? '_' + side : ''}`;
  return spec.kind === 'single' ? { C: stem } : { S: `${stem}_S`, F: `${stem}_F` };
}

export function buildMove(spec, sex = 'Male') {
  const names = clipNames(spec);
  if (spec.kind === 'single') {
    // a scramble keeps the boundary of the move it branches off, so that its frames up to there stay the move's
    const protect = [...((spec.calm && spec.calm.keep) || []), ...(spec.branchOf ? [spec.branchOf.setup[spec.branchOf.setup.length - 1][0]] : [])];
    const out = { C: buildClip({ name: names.C, keys: spec.keys, marks: spec.marks || [], sex, length: spec.length, calm: spec.calm, protect, start: spec.start }) };
    Object.defineProperty(out, 'shared', { value: spec.branchOf && spec.share !== false ? shareWithBase(out.C, spec.branchOf, sex) : null, enumerable: false });
    return out;
  }
  const { setup, success, defense } = spec;
  if (!setup || !success || !defense) throw new Error(`${spec.id}: a move needs setup, success and defense key lists`);
  const lastKey = setup[setup.length - 1], b = lastKey[0];
  if (!lastKey[1] || !lastKey[2]) throw new Error(`${spec.id}: the last setup key (the boundary, frame ${b}) must pose both wrestlers`);
  for (const [n, list] of [['success', success], ['defense', defense]]) if (list[0][0] <= b) throw new Error(`${spec.id}: ${n} keys must come after the boundary frame ${b}`);
  const m = spec.marks || {};
  const mk = (branch, label) => buildClip({
    name: names[branch === success ? 'S' : 'F'], sex, keys: [...setup, ...branch], calm: spec.calm, protect: (spec.calm && spec.calm.keep) || [], start: spec.start,
    marks: [[b, label, 'branch'], ...(m.setup || []), ...((branch === success ? m.success : m.defense) || []).map(x => [x[0], x[1], x[2] || 'event'])],
  });
  const out = { S: mk(success, 'Follow-through'), F: mk(defense, 'Defense') };
  Object.defineProperty(out, 'shared', { value: shareBranches(out.S, out.F, b, spec.share), enumerable: false });
  return out;
}

// ------------------------------------------------------------------ the frames that Success and Fail share
// The editor's curves are local cubics: the segment that ends on a key also depends on the key after it and on the
// timing stored with the key. Success and Fail share their keys up to the boundary, but their first keys after it differ,
// so the frames before the boundary differed as well (up to 16 cm at 60 fps, 2026-12-01). shareBranches() gives both
// clips one more key after the boundary, the same in both: every channel at the average of the two branches on that
// frame, reached with the default timing. The frames up to the boundary are then the same in both clips. The key goes,
// between boundary + 1 and boundary + 4 and before the first key of either branch, on the frame where it changes the
// acceleration of the two branches least (the channels sampled at 60 fps with and without it). A move whose branches
// already share the frames before the boundary is left alone. A single that branches off a move's setup (a scramble)
// names the move in spec.branchOf and gets the same key.
// spec.share: false keeps the branches as written; { frame, mode, ease } sets the shared key: frame (spec frames), mode
// 'avg' (the average, default), 'hold' (the average, with the elbow and knee planes held from the boundary) or 'mid'
// (halfway between the average and the setup's own motion carried on), ease the timing from the boundary into the key,
// weight the Success branch's share of the average (0.5 unless given; above it the key leans toward the Success pose).
export const SHARE = { window: 4, rotCm: 0.5, swivelCm: 0.3, minorCm: 0.2 };
const POS_CH = /^(pelvis|hand_[lr]|foot_[lr])\.pos$/, ROT_CH = /^(pelvis|torso|head)\.rot$/, SW_CH = /\.swivel$/;
const vmap = (a, b, f) => (Array.isArray(a) ? a.map((x, i) => f(x, b[i])) : f(a, b));
/** Value of a channel on frame f: a cubic through the keys (tangents from the neighbouring keys) with the stored timing. */
function chanAt(keys, f) {
  if (f <= keys[0].f) return keys[0].v;
  const n = keys.length;
  if (f >= keys[n - 1].f) return keys[n - 1].v;
  let i = 0; while (keys[i + 1].f < f) i++;
  const k0 = keys[i], k1 = keys[i + 1], km = keys[i - 1] || k0, kp = keys[i + 2] || k1, h = k1.f - k0.f;
  const ez = k0.e == null ? null : (Array.isArray(k0.e) || k0.e === 'step' ? k0.e : null);
  let u = (f - k0.f) / h;
  if (ez === 'step') return k0.v;
  if (ez) u = easeValue(ez, u);
  const t0 = km === k0 ? null : (k1.f - km.f), t1 = kp === k1 ? null : (kp.f - k0.f);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const one = (p0, p1, pm, pp) => {
    const m0 = t0 ? (p1 - pm) / t0 * h : p1 - p0, m1 = t1 ? (pp - p0) / t1 * h : p1 - p0;
    return h00 * p0 + h10 * m0 + h01 * p1 + h11 * m1;
  };
  return Array.isArray(k0.v) ? k0.v.map((p0, c) => one(p0, k1.v[c], km.v[c], kp.v[c])) : one(k0.v, k1.v, km.v, kp.v);
}
const weightOf = id => (POS_CH.test(id) ? 1 : ROT_CH.test(id) ? SHARE.rotCm : SW_CH.test(id) ? SHARE.swivelCm : SHARE.minorCm);
const sameV = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Puts the shared key into both clips (see above). Returns { frame, scores } or null when the branches already agree. */
function shareBranches(S, F, b, opt) {
  if (opt === false) return null;
  const chans = ci => Object.keys(S.chars[ci].channels);
  const firstAfter = (keys, f) => keys.find(k => k.f > f);
  const keyAt = (keys, f) => keys.find(k => k.f === f);
  // do the branches already agree on what the frames up to the boundary see (the first key after it and the timing on it)?
  let differ = false;
  for (const ci of [0, 1]) for (const id of chans(ci)) {
    const ks = S.chars[ci].channels[id].keys, kf = F.chars[ci].channels[id].keys, bs = keyAt(ks, b), bf = keyAt(kf, b), ns = firstAfter(ks, b), nf = firstAfter(kf, b);
    if (!sameV(bs && bs.e, bf && bf.e) || !sameV(ns && [ns.f, ns.v], nf && [nf.f, nf.v])) differ = true;
  }
  if (!differ) return null;
  // the window: after the boundary, before the first pose key of either wrestler in either branch
  let next = Infinity;
  for (const C of [S, F]) for (const ci of [0, 1]) { const k = firstAfter(C.chars[ci].channels['pelvis.pos'].keys, b); if (k) next = Math.min(next, k.f); }
  const last = Math.min(b + SHARE.window, next - 1);
  let frame = opt && Number.isInteger(opt.frame) ? opt.frame : null;
  const scores = [], mode = (opt && opt.mode) || SHARE.mode || 'avg', ease = opt && opt.ease ? EASE[opt.ease] : null;
  const w = opt && opt.weight != null ? opt.weight : 0.5;
  if (!(w >= 0 && w <= 1)) throw new Error(`share: weight ${w} is not between 0 and 1`);
  if (frame == null) {
    // the frame where the shared key changes the acceleration of the two branches least: every channel sampled at 60 fps
    // from the boundary to the first branch key, with and without the key (cm, rotations weighted, see weightOf)
    const accOf = (keys, t) => { const a = chanAt(keys, t - 0.5), c = chanAt(keys, t), d = chanAt(keys, t + 0.5);
      return Array.isArray(c) ? c.map((x, i) => a[i] - 2 * x + d[i]) : [a - 2 * c + d]; };
    for (let f = b + 1; f <= last; f++) {
      let s = 0;
      for (const ci of [0, 1]) for (const id of chans(ci)) {
        const ks = S.chars[ci].channels[id].keys, kf = F.chars[ci].channels[id].keys;
        const v = sharedValue(ks, kf, b, f, mode, id, w);
        for (const keys of [ks, kf]) {
          const tmp = keys.map(k => ({ ...k })); insertShared(tmp, b, f, v, ease);
          let worst = 0;
          for (let t = b - 1; t <= next + 1; t += 0.5) { const o = accOf(keys, t), n = accOf(tmp, t); worst = Math.max(worst, Math.hypot(...n.map((x, i) => x - o[i]))); }
          s += weightOf(id) * worst;
        }
      }
      scores.push([f, +s.toFixed(3)]);
    }
    if (!scores.length) return { frame: null, note: `no frame free between the boundary ${b} and the first branch key ${next}` };
    frame = scores.reduce((p, q) => (q[1] < p[1] - 1e-9 ? q : p))[0];
  }
  if (!(frame > b && frame < next)) throw new Error(`share: frame ${frame} is not between the boundary ${b} and the first branch key ${next}`);
  for (const ci of [0, 1]) for (const id of chans(ci)) {
    const ks = S.chars[ci].channels[id].keys, kf = F.chars[ci].channels[id].keys, sv = sharedValue(ks, kf, b, frame, mode, id, w);
    const v = Array.isArray(sv) ? sv.map(x => +x.toFixed(3)) : +sv.toFixed(3);
    for (const keys of [ks, kf]) insertShared(keys, b, frame, v, ease);
  }
  return { frame, scores, boundary: b, mode, ease: (opt && opt.ease) || null, weight: w };
}
/**
 * The value of the shared key. avg: the average of the two branches on that frame (w: the Success branch's share, 0.5
 * unless spec.share.weight gives it). momentum: the setup's own motion carried on from the boundary (the last setup
 * segment's speed). mid: halfway between the two.
 */
function sharedValue(ks, kf, b, frame, mode, id = '', w = 0.5) {
  const avg = vmap(chanAt(ks, frame), chanAt(kf, frame), (x, y) => w * x + (1 - w) * y);
  if (mode === 'avg') return avg;
  if (mode === 'hold') return SW_CH.test(id) ? ks.find(k => k.f === b).v : avg;      // elbow and knee planes held from the boundary
  const kb = ks.find(k => k.f === b), kp = [...ks].reverse().find(k => k.f < b);
  const mom = !kp ? kb.v : vmap(kb.v, kp.v, (x, y) => x + (x - y) * (frame - b) / (b - kp.f));
  return mode === 'momentum' ? mom : vmap(avg, mom, (x, y) => (x + y) / 2);
}
/** The shared key into one channel: the boundary reaches it with the default timing, it carries the branch's own timing on. */
function insertShared(keys, b, frame, v, ease = null) {
  const kb = keys.find(k => k.f === b), eb = kb ? kb.e : undefined;
  for (let i = keys.length - 1; i >= 0; i--) if (keys[i].f > b && keys[i].f <= frame) keys.splice(i, 1);   // (sub-keys of a turn)
  if (kb) { delete kb.e; if (ease) kb.e = ease; }
  const at = keys.findIndex(k => k.f > frame), key = eb == null ? { f: frame, v } : { f: frame, v, e: eb };
  keys.splice(at < 0 ? keys.length : at, 0, key);
}
/**
 * A single clip that branches off a move's setup (a scramble: spec.branchOf is that move) gets the move's shared key, so
 * that its frames up to the boundary are those of the move's Success and Fail as well.
 */
function shareWithBase(C, base, sex) {
  const bc = buildMove(base, sex), sh = bc.shared;
  if (!sh || sh.frame == null) return null;
  const b = sh.boundary, frame = sh.frame;
  for (const ci of [0, 1]) {
    const k = C.chars[ci].channels['pelvis.pos'].keys.find(x => x.f > b);
    if (k && k.f <= frame) throw new Error(`${C.name}: its first key after the boundary (${k.f}) comes before the shared key of ${base.id} (${frame})`);
  }
  for (const ci of [0, 1]) for (const id of Object.keys(C.chars[ci].channels)) {
    const sk = bc.S.chars[ci].channels[id].keys.find(x => x.f === frame);
    insertShared(C.chars[ci].channels[id].keys, b, frame, sk.v, sh.ease ? EASE[sh.ease] : null);
  }
  return { frame, boundary: b, base: base.id };
}

export const util = { E, add, sub, mul, qY, qrot, body, EASE, chanAt };
