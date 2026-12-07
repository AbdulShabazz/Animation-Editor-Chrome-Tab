// prints joints of poses in pair space [fwd, left, up]
import { util, loadRig } from '../../tools/dsl.mjs';
import { PT_A, PT_B } from '../../moves/parterre/poses.mjs';
import { footOf, flatOf } from '../../moves/starts/poses.mjs';
const RIG = loadRig(process.argv[2] || 'Male');
export const jp = (p, ci) => { const b = util.body(RIG, ci, p); const o = {}; for (const n in b.j) o[n] = [b.j[n][2], b.j[n][0], b.j[n][1]].map(v => +v.toFixed(1)); return o; };
const show = (name, p, ci) => { const j = jp(p, ci); console.log(name); for (const n of ['pelvis','spine_01','spine_02','spine_03','neck_01','head','upperarm_l','upperarm_r','thigh_l','thigh_r','calf_l','calf_r','foot_l','foot_r']) console.log('  ', n.padEnd(11), j[n].join(', ')); };
show('PT_B', PT_B, 1); show('PT_A', PT_A, 0);
console.log('PT_B feet', footOf(PT_B, 'L'), footOf(PT_B, 'R'), 'flat', flatOf(footOf(PT_B, 'L')), flatOf(footOf(PT_B, 'R')));
console.log('PT_A feet', footOf(PT_A, 'L'), footOf(PT_A, 'R'));
console.log('rig arm', RIG.arm, 'leg', RIG.leg, 'k', RIG.k, 'scale', RIG.scale, 'restPelvis', RIG.restPelvis, 'ballOff', RIG.ballOff, 'ankleH', RIG.ankleH);
