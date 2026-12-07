import { buildMove, util } from '../tools/dsl.mjs';
import spec from '../moves/starts/StartTopDown_BBottom_TopFromLeftSet.mjs';
const { chanAt } = util;
const b = buildMove(spec, 'Male');
const C = b.C;
console.log(Object.keys(b), C.length, C.scale, Object.keys(C.chars[1].channels).slice(0,40).join(' '));
for (const sd of ['l','r']) {
  const keys = C.chars[1].channels[`foot_${sd}.pos`].keys;
  console.log(sd, keys.map(k => `${k.f}:${k.v.map(x=>x.toFixed(0)).join(',')}`).join('  '));
}
console.log('root', JSON.stringify(C.chars[1].base['root.pos']), JSON.stringify(Object.keys(C.chars[1].base)));
