// Referee's position start (folkstyle), A on the bottom, top wrestler set from the LEFT, with the NCAA set: the clip of
// StartTopDown_ABottom_TopFromLeft unchanged up to its "Set" frame (156), then both wrestlers hold motionless in the
// position for 32 frames (1.07 s, Rule 2.1.4) and the referee blows the whistle (frame 188). Ends on TOP (A bottom).
import { single } from '../../tools/dsl.mjs';
import Base from './StartTopDown_ABottom_TopFromLeft.mjs';
import { setKeys, WHISTLE } from './_set.mjs';

export default single({
  id: 'StartTopDown_ABottom_TopFromLeftSet', name: 'Top / down start: A bottom, B top from the left, set and whistle', to: 'TOP (A bottom)',
  keys: setKeys(Base.keys),
  marks: [...Base.marks, [WHISTLE, 'Whistle', 'event']],
});
