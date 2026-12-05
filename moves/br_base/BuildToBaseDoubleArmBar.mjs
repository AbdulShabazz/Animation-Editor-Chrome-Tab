// Build to the base from the double arm bar's hold (right): the automatic transition from ARMBAR_DOUBLE to TOP after the
// near fall. The hold is NEARFALL with both of B's arms folded behind his back. A eases the chest off and lets the head
// and the thigh go: the weight is off the arms and B slides both hands out from under the back ('ArmsOut'). The far (left)
// arm sweeps along the mat, out and up past the head, and he turns away from A over that shoulder; the near (right) arm
// comes round the hip and across the chest to the mat. On the stomach the knees come under and he builds to hands and
// knees in one rise. A follows with the chest on the back, round behind the hips into the ride (TOP). The bodies are
// those of BuildToBase (_base.mjs).
import { single } from '../../tools/dsl.mjs';
import { ARMBAR_DOUBLE } from '../br_esc_armbar/poses.mjs';
import { fromNearfall } from './_base.mjs';
import { SWEEP } from './BuildToBaseArmBar.mjs';

// B's right arm on the first three keys of his turn (body frame): out from under the back beside the waist, round the hip, across the belly
const ROUND_HIP = {
  0: { hR: [18, 26, 12], eR: [-0.3, 1, 0.2] },
  1: { hR: [14, 8, 36], eR: [-0.3, 1, 0.5] },
  2: { hR: [28, -9, 31], eR: [-1, 0.5, 0.6] },
};
const arms = Object.fromEntries(Object.keys(SWEEP).map(f => [f, { ...SWEEP[f], ...ROUND_HIP[f] }]));
// (the first key of the turn on frame 4, not 3: the barred hands have 21 and 18 cm to go on it; the starts of clips, 2026-12-04)
const { keys, keep, marks } = fromNearfall(ARMBAR_DOUBLE, arms, 4);

export default single({
  id: 'BuildToBaseDoubleArmBar', name: 'Build to the base (after a near fall in the double arm bar)', side: 'R', from: 'ARMBAR_DOUBLE', to: 'TOP',
  count: { bottom: 'B', criteria: 'auto', down: 'auto', scored: false },
  calm: { keep },
  keys,
  marks: [[marks.release, 'Release', 'event'], [5, 'ArmsOut', 'event'], [marks.base, 'Base', 'event'], [marks.control, 'Control', 'event']],
});
