// Referee's position start (folkstyle), B on the bottom, top wrestler set from the LEFT, with the NCAA set: the clip of
// StartTopDown_BBottom_TopFromLeft unchanged up to its "Set" frame (156), then both wrestlers hold motionless in the
// position for 32 frames (1.07 s, Rule 2.1.4) and the referee blows the whistle (frame 188). Ends on TOP (OA, OB).
import { single } from '../../tools/dsl.mjs';
import Base, { marks } from './StartTopDown_BBottom_TopFromLeft.mjs';
import { setKeys, WHISTLE } from './_set.mjs';

export default single({
  id: 'StartTopDown_BBottom_TopFromLeftSet', name: 'Top / down start: B bottom, A top from the left, set and whistle', to: 'TOP',
  keys: setKeys(Base.keys),
  marks: [...marks, [WHISTLE, 'Whistle', 'event']],
});
