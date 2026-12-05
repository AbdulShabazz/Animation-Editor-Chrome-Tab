// Build to the base from the arm bar's hold (right): the automatic transition from ARMBAR_NEAR to TOP after the near
// fall. The hold is NEARFALL with B's far (left) arm folded behind his back, held there by both weights. A eases the
// chest off and lets the head and the thigh go: the weight is off the arm, B slides the hand out from under the small of
// the back ('ArmOut') and sweeps the arm along the mat, out and up past the head, while he turns away from A over that
// shoulder onto the stomach; then the knees come under and he builds to hands and knees in one rise. A follows with the
// chest on the back, round behind the hips into the ride (TOP). The bodies are those of BuildToBase (_base.mjs).
import { single } from '../../tools/dsl.mjs';
import { ARMBAR_NEAR } from '../br_esc_armbar/poses.mjs';
import { fromNearfall } from './_base.mjs';

// B's left arm on the five keys of his turn (body frame): out from under the back beside the waist, then swept out and
// up along the mat
export const SWEEP = {
  0: { pel: [0, 0, 18], spine: -7, hL: [16, -29, 8], eL: [-0.3, -1, 0.3] },
  1: { hL: [35, -46, 9], eL: [-0.5, -1, 0.5] },
  2: { hL: [64, -39, 9], eL: [0, -0.6, 0.8] },
  3: { hL: [74, -21, 9], eL: [0, -0.4, 1] },
  4: { hL: [81, -1, 9], eL: [0, 0.2, 1] },
};
const { keys, keep, marks } = fromNearfall(ARMBAR_NEAR, SWEEP);

export default single({
  id: 'BuildToBaseArmBar', name: 'Build to the base (after a near fall in the arm bar)', side: 'R', from: 'ARMBAR_NEAR', to: 'TOP',
  count: { bottom: 'B', criteria: 'auto', down: 'auto', scored: false },
  calm: { keep },
  keys,
  marks: [[marks.release, 'Release', 'event'], [5, 'ArmOut', 'event'], [marks.base, 'Base', 'event'], [marks.control, 'Control', 'event']],
});
