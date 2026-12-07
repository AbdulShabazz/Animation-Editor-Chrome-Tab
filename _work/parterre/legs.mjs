// overlap of limb segments of A and B (capsules) from a probe dump: node legs.mjs <dump.json> f0 f1
import fs from 'node:fs';
const [file, a, b] = process.argv.slice(2), d = JSON.parse(fs.readFileSync(file, 'utf8'));
const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
function segDist(p1, q1, p2, q2) {
  const d1 = sub(q1, p1), d2 = sub(q2, p2), r = sub(p1, p2), A = dot(d1, d1), E = dot(d2, d2), F = dot(d2, r), C = dot(d1, r), B = dot(d1, d2), den = A * E - B * B;
  let s = den > 1e-9 ? Math.min(1, Math.max(0, (B * F - C * E) / den)) : 0, t = (B * s + F) / E;
  if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -C / A)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (B - C) / A)); }
  const c1 = [p1[0] + d1[0] * s, p1[1] + d1[1] * s, p1[2] + d1[2] * s], c2 = [p2[0] + d2[0] * t, p2[1] + d2[1] * t, p2[2] + d2[2] * t];
  return Math.hypot(...sub(c1, c2));
}
const SEG = { thigh_l: ['thigh_l', 'calf_l', 7.5], thigh_r: ['thigh_r', 'calf_r', 7.5], shin_l: ['calf_l', 'foot_l', 5], shin_r: ['calf_r', 'foot_r', 5], foot_l: ['foot_l', 'ball_l', 4], foot_r: ['foot_r', 'ball_r', 4],
  trunk: ['pelvis', 'spine_03', 12], arm_l: ['upperarm_l', 'lowerarm_l', 4.5], arm_r: ['upperarm_r', 'lowerarm_r', 4.5], fore_l: ['lowerarm_l', 'hand_l', 4], fore_r: ['lowerarm_r', 'hand_r', 4] };
const worst = {};
for (let k = +a; k <= +b; k++) for (const [na, sa] of Object.entries(SEG)) for (const [nb, sb] of Object.entries(SEG)) {
  if (na === 'trunk' && nb === 'trunk') continue;
  const A = d.frames[k][0], B = d.frames[k][1], x = segDist(A[sa[0]], A[sa[1]], B[sb[0]], B[sb[1]]), pen = sa[2] + sb[2] - x, key = `A ${na} / B ${nb}`;
  if (pen > 0 && (!worst[key] || pen > worst[key][0])) worst[key] = [pen, k, x];
  if (pen > 2) (worst[key].frames = worst[key].frames || []).push(k);
}
for (const [k, v] of Object.entries(worst).sort((x, y) => y[1][0] - x[1][0])) console.log(`${k}: deepest ${v[0].toFixed(1)} cm (axes ${v[2].toFixed(1)} cm apart) at f${v[1]} (${(v[1] / 2).toFixed(1)})` + (v.frames ? `, over 2 cm on f${v.frames[0]}-${v.frames[v.frames.length - 1]} (${v.frames.length})` : ''));
