import { util, loadRig, P, D, O } from '../../tools/dsl.mjs';
import { PT_A, PT_B, place } from '../../moves/parterre/poses.mjs';
import { stand, footOf, flatOf, heelUp, toBody } from '../../moves/starts/poses.mjs';
const sex = process.argv[2] || 'Male';
const RIG = loadRig(sex);
const jp = (p, ci) => { const b = util.body(RIG, ci, p); const o = {}; for (const n in b.j) o[n] = [b.j[n][2] / RIG.k, b.j[n][0] / RIG.k, b.j[n][1] / RIG.k].map(v => +v.toFixed(1)); return o; };
const RAD = Math.PI / 180;
const dir = t => [Math.cos(t * RAD), Math.sin(t * RAD)];
const TH = +(process.argv[3] || -35), KR = [+(process.argv[4] || 9.5), +(process.argv[5] || 34)], SEP = 28;
const d = dir(TH), l = dir(TH + 90);
const KL = [KR[0] + SEP * l[0], KR[1] + SEP * l[1]];
const AKR = [KR[0] - 35.8 * d[0], KR[1] - 35.8 * d[1]], AKL = [KL[0] - 35.8 * d[0], KL[1] - 35.8 * d[1]];
const AFR = flatOf([...AKR, 12, TH]), AFL = flatOf([...AKL, 12, TH]);
console.log('theta', TH, 'knees R', KR, 'L', KL.map(v => v.toFixed(1)), 'kneel ankles R', AKR.map(v => v.toFixed(1)), 'L', AKL.map(v => v.toFixed(1)), 'flat R', AFR, 'L', AFL);
const mid = [(AFR[0] + AFL[0]) / 2, (AFR[1] + AFL[1]) / 2];
console.log('standing mid', mid, 'from start', [mid[0] + 70, mid[1]], Math.hypot(mid[0] + 70, mid[1]).toFixed(1), 'dir', (Math.atan2(mid[1], mid[0] + 70) / RAD).toFixed(1));
// kneeling pose
const kmid = [(KR[0] + KL[0]) / 2, (KR[1] + KL[1]) / 2];
for (const [back, h, pitch, spine] of [[20, 42, 50, 18], [24, 40, 55, 20], [16, 44, 48, 18], [12, 46, 46, 20]]) {
  const at = [kmid[0] - back * d[0], kmid[1] - back * d[1]];
  const p = stand({ at, yaw: TH, h, pitch, spine, head: -20, L: [...AKL, 17.5, TH, -75], R: [...AKR, 17.5, TH, -75], kL: [1, 0.15, -0.8], kR: [1, -0.15, -0.8] });
  const j = jp(p, 0), jb = jp(PT_B, 1);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]).toFixed(1);
  const gR = [jb.pelvis[0] + 4, 2, jb.pelvis[2] + 14], gL = [jb.spine_02[0] + 2, 5, jb.spine_02[2] + 13];
  console.log(`back ${back} h ${h} pitch ${pitch}: pelvis ${j.pelvis} shL ${j.upperarm_l} shR ${j.upperarm_r} calfL ${j.calf_l} calfR ${j.calf_r} head ${j.head}  reach R->lowback ${dist(j.upperarm_r, gR)} L->midback ${dist(j.upperarm_l, gL)}  L->lowback ${dist(j.upperarm_l, [jb.spine_01[0], 6, 27])}`);
}
