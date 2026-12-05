// Build to the base from the far-cradle pin (no side): the automatic transition from CRADLE_PIN_FAR to TOP after the near
// fall. The pin is the near cradle's with the other knee in A's right arm: B's right knee is pulled to the head and his
// left foot is on the mat, on the far side. A opens the lock ('Release') and eases the chest off; B's leg comes down, his
// back unrolls and he turns away from A over the far shoulder onto the stomach in one motion, then builds to hands and
// knees in one rise; A follows with the chest on the back, round behind the hips into the ride (TOP).
// The keys are fromCradle() of BuildToBaseNearCradle.mjs.
import { single } from '../../tools/dsl.mjs';
import { fromCradle } from './BuildToBaseNearCradle.mjs';

const { keys, keep, marks } = fromCradle('far');

export default single({
  id: 'BuildToBaseFarCradle', name: 'Build to the base (after a near fall in the far cradle)', from: 'CRADLE_PIN_FAR', to: 'TOP',
  count: { bottom: 'B', criteria: 'auto', down: 'auto', scored: false },
  calm: { keep },    // B's shoulder off the mat at once; his knees stay on the mat while they come under
  keys, marks,
});
