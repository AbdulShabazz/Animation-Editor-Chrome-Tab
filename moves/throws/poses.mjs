// Shared poses and helpers of the throws family (hip lock, hip toss, head and arm, arm spin, lateral drop,
// fireman's carry). Same conventions as tools/poses_base.mjs: pair space, right-handed, cm at 178 cm.
import { P, D, O, util, loadRig } from '../../tools/dsl.mjs';
import { TA, TB, PA, PB } from '../../tools/poses_base.mjs';

const RAD = Math.PI / 180, DEG = 180 / Math.PI;

// A vector given in the PELVIS frame [front, left, toward the head] turned into the base frame of the pose
// (the frame `fL`, `fR`, `hL`, `hR` are written in). Same rotation order as the library: roll * pitch * twist.
export function turned(p, v) {
  let x = v[1], y = v[2], z = v[0];
  const t = (p.twist || 0) * RAD, a = (p.pitch ?? 30) * RAD, r = (p.roll || 0) * RAD;
  [x, z] = [x * Math.cos(t) + z * Math.sin(t), -x * Math.sin(t) + z * Math.cos(t)];
  [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
  [x, y] = [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
  return [z, x, y];
}
const at = (p, v) => { const w = turned(p, v); return [p.pel[0] + w[0], p.pel[1] + w[1], p.pel[2] + w[2]].map(n => +n.toFixed(1)); };

// Foot pitch and yaw that keep the sole square to the leg when the wrestler is off the mat: the sole faces away
// from the hip, the toes point to the wrestler's front.
function footAngles(p, ankle, sign) {
  const hip = at(p, [0, sign * 9, -3]);
  let d = [ankle[0] - hip[0], ankle[1] - hip[1], ankle[2] - hip[2]];
  const l = Math.hypot(...d) || 1; d = d.map(n => n / l);
  let f = turned(p, [1, 0, 0.25]);
  const k = f[0] * d[0] + f[1] * d[1] + f[2] * d[2];
  let t = [f[0] - d[0] * k, f[1] - d[1] * k, f[2] - d[2] * k];
  const tl = Math.hypot(...t) || 1; t = t.map(n => n / tl);
  const cs = (d[2] <= 0 ? 1 : -1) * Math.sqrt(Math.max(0, 1 - t[2] * t[2])), rho = Math.atan2(-t[2], cs) * DEG;
  const psi = Math.hypot(t[0], t[1]) < 1e-3 ? 0 : Math.atan2(cs >= 0 ? t[1] : -t[1], cs >= 0 ? t[0] : -t[0]) * DEG;
  return { fp: +(-rho).toFixed(0), fy: +psi.toFixed(0) };
}

/**
 * A pose of a wrestler who is off the mat or turning over. `limbs` gives feet and free hands in the PELVIS frame
 * ([front, left, toward the head]; the ankle of a straight hanging leg is [0, +-10, -76], a hand straight out in
 * front of the shoulder is [48, +-20, 46]); they are turned with pitch, twist and roll. Hands given as O(...) and
 * every other field pass through unchanged. Foot pitch and yaw follow the leg unless they are given.
 */
export function air(o, limbs = {}) {
  const p = P(o), out = { ...o };
  for (const k of ['fL', 'fR', 'hL', 'hR']) {
    const v = limbs[k];
    if (!v) continue;
    if (v.on) { out[k] = v; continue; }
    out[k] = at(p, v);
    if (k[0] === 'f') {
      const a = footAngles(p, out[k], k === 'fL' ? 1 : -1);
      if (o['fp' + k[1]] === undefined) out['fp' + k[1]] = a.fp;
      if (o['fy' + k[1]] === undefined) out['fy' + k[1]] = a.fy;
    }
  }
  return P(out);
}

/**
 * Feet and free hands given in PAIR space ([x, y, up], the mat), written into the base frame of the pose, so a
 * planted foot can be repeated unchanged while the body above it turns. A fourth number on a foot is its yaw
 * on the mat (pair space, degrees). `kpL` / `kpR` take a knee held on the mat as [x, y].
 */
export function mat(o, limbs = {}) {
  const p = P(o), out = { ...o }, c = Math.cos(p.yaw * RAD), s = Math.sin(p.yaw * RAD);
  for (const k of ['fL', 'fR', 'hL', 'hR', 'kpL', 'kpR']) {
    const v = limbs[k];
    if (!v) continue;
    if (v.on) { out[k] = v; continue; }
    const dx = v[0] - p.base[0], dy = v[1] - p.base[1];
    out[k] = [+(dx * c + dy * s).toFixed(1), +(-dx * s + dy * c).toFixed(1), v[2] ?? (k[0] === 'k' ? 6 : 14)];
    if (k[0] === 'f' && v[3] !== undefined) out['fy' + k[1]] = +(((v[3] - p.yaw) % 360 + 540) % 360 - 180).toFixed(0);
  }
  return P(out);
}

/**
 * A hand on the opponent, placed relative to the OPPONENT'S body instead of pair space:
 * `grip(pose of the opponent, 0 for A or 1 for B, bone, [toward his front, toward his left, toward his head])`.
 * The offset is turned with his chest (spine_02, spine_03, neck, head, shoulders) or hips (pelvis, spine_01, legs)
 * as they are in that pose and returned as an ordinary O(...). A different pose gives a different offset, so the
 * hand regrips on that key; reuse one grip object to hold on.
 */
const RIG = loadRig('Male');
const HIPS = new Set(['pelvis', 'spine_01', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r']);
export function grip(pose, ci, bone, v, opt = {}) {
  const s = util.body(RIG, ci, P(pose)), w = util.qrot(HIPS.has(bone) ? s.Qpel : s.Dchest, util.E(v));
  return O(bone, [w[2], w[0], w[1]].map(n => +n.toFixed(1)), opt);
}

// ------------------------------------------------------------------ landings shared by the hip throws
// B coming off the hip in front of A: on the right side in the air, back toward the mat, head toward +x.
export const ROLL_B = air({ base: [2, 16], yaw: 0, pel: [0, 0, 58], pitch: 88, twist: 104, spine: 14, head: 16 },
  { fL: [26, 14, -60], fR: [4, -12, -72], hL: [26, 30, 58], hR: [34, -28, 40] });
// B flat on the back the instant after the slam, knees still coming down, arms thrown out to break the fall.
export const SLAM_B = D(PB, { pel: [0, 0, 15], spine: 2, head: 14, hL: [44, -52, 14], hR: [40, 52, 14], fL: [-40, -22, 30], fR: [-46, 20, 22] });
// B bridging off the head and heels, turning toward A to get a shoulder up.
export const ARCH_B = D(PB, { pel: [0, 0, 32], pitch: 74, twist: 158, roll: -6, spine: -28, head: -22, hL: [50, -30, 36], hR: [46, 36, 40], fL: [-36, -22, 14], fR: [-36, 22, 14] });
// A covering across the chest with the hips high and the legs sprawled wide while B bridges.
export const COVER_A = D(PA, { pel: [-4, 0, 42], pitch: 68, head: -20 });
// B landed on the back, the throw's turn not quite finished (one shoulder still up toward A): he lands and stays down,
// and the same turn carries on until A has him flat (PB) on the settle key. No arch and no rebound (calm, 2026-12-03).
export const LAND_B = D(SLAM_B, { twist: 160 });

export { TA, TB, PA, PB };
