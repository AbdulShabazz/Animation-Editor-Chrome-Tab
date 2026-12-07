// pair-space joints ([x, y, height], cm) of A's legs in PT_A and of B's feet in PT_B
import { util, loadRig } from '../../tools/dsl.mjs';
import { PT_A, PT_B } from '../../moves/parterre/poses.mjs';
const RIG = loadRig('Male'), pairOf = v => [v[2], v[0], v[1]].map(x => +x.toFixed(1));
const a = util.body(RIG, 0, PT_A).j, b = util.body(RIG, 1, PT_B).j;
for (const n of ['pelvis', 'thigh_r', 'calf_r', 'foot_r', 'thigh_l', 'calf_l', 'foot_l']) console.log('A', n, pairOf(a[n]));
for (const n of ['pelvis', 'thigh_r', 'calf_r', 'foot_r', 'calf_l', 'foot_l']) console.log('B', n, pairOf(b[n]));
