// Position idles of the library (Mr Shabazz, 2026-12-04: "These require idles (1s-1.5s)"): the positions that clips end
// on and the game holds between clips, for which the game has no idle of its own. Each is a paired loop of 1.2 s on the
// position exactly as the clips end on it: one breath, nothing else (README conventions, no unnecessary movement).
//   PARTERRE         the par terre down position (moves/parterre/poses.mjs): the clips of the Par Terre and Lift Series
//   TOP_RIGHT_SIDE   the referee's position with the top wrestler on the bottom wrestler's right side (moves/starts/poses.mjs):
//                    the Top / Down starts from the right
// Named like the game's position idles (S_<POS>_A / _B). A clip that ends on the position with the roles exchanged,
// "(A bottom)", plays the same idle with the characters exchanged, as the game does with S_TOP. The automatic mirror
// images (Branch/Mirror images/) serve the Left and mirror-image clips.
import { single, D } from '../../tools/dsl.mjs';
import { PARTERRE } from '../parterre/poses.mjs';
import { TOP_RIGHT_SIDE } from '../starts/poses.mjs';

// one breath: the hips sink a centimetre and the back rounds a degree, then back; the arms keep their reach
const breath = p => D(p, { pel: [p.pel[0], p.pel[1], p.pel[2] - 1], spine: p.spine + 1, keepReach: true });
const idle = (id, name, [a, b], n = 36) => single({ id, prefix: 'S', name, calm: false, from: id, to: id, actor: 'A',
  keys: [[0, a, b], [n / 2, breath(a), breath(b), { ease: 'inout' }], [n, a, b, { ease: 'inout' }]] });

export default [
  idle('PARTERRE', 'Par terre position idle (loop)', PARTERRE),
  idle('TOP_RIGHT_SIDE', 'Top / down position idle, top wrestler on the right side (loop)', TOP_RIGHT_SIDE),
];
