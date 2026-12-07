// joints of every key of the B-bottom spec in pair space (estimates of tools/dsl.mjs), for design
import { util, loadRig, buildMove } from '../../tools/dsl.mjs';
import spec, { topKeys, bottomKeys } from '../../moves/starts/StartParTerre_BBottom_TopFromLeft.mjs';
const sex = process.argv[2] || 'Male', RIG = loadRig(sex), who = process.argv[3] || 'AB', f0 = +(process.argv[4] ?? 0), f1 = +(process.argv[5] ?? 999);
const jp = (p, ci) => { const b = util.body(RIG, ci, p); const o = {}; for (const n in b.j) o[n] = [b.j[n][2] / RIG.k, b.j[n][0] / RIG.k, b.j[n][1] / RIG.k].map(v => +v.toFixed(0)); return o; };
const names = (process.argv[6] || 'pelvis,neck_01,head,upperarm_l,upperarm_r,calf_l,calf_r,foot_l,foot_r').split(',');
for (const [w, list, ci] of [['A', topKeys, 0], ['B', bottomKeys, 1]]) {
  if (!who.includes(w)) continue;
  for (const [f, p, e] of list) { if (f < f0 || f > f1) continue; const j = jp(p, ci); console.log(w, String(f).padStart(3), (e ? String(e) : '').padEnd(6), `yaw ${String(p.yaw).padStart(6)}`, names.map(n => `${n.replace('upperarm', 'sh')}[${j[n].join(',')}]`).join(' ')); }
}
const c = buildMove(spec, sex).C;
console.log(c.name, 'length', c.length, 'contacts', c.contacts.map(x => `${x.name} ${x.start}-${x.end} in${x.blendIn}`).join('; '), 'warnings', c.warnings);
