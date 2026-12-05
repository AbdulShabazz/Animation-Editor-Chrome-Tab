// Build to the base (after a near fall), no side: the automatic transition from NEARFALL to TOP (TODO.md 2.3 step 4:
// "After a near fall. The bottom wrestler builds to the base automatically."). Nobody fights, and there is no Success
// and no Fail. A eases the chest off and lets the head and the thigh go; B lifts the near shoulder at once (his
// shoulders are flat for the first frame only), turns away from A over the far shoulder onto the stomach in one motion,
// gets the elbows and the knees under him and builds to hands and knees in one rise. A's chest slides onto B's back, the
// right hand rides over the hip and round the waist, and he follows round behind the hips into the ride with the left
// hand on the near arm (TOP). One settle, then both hold.
// The turn and the going behind are those of TurnOut.mjs Success (moves/br_nearpin) with the roles exchanged, without the
// post on the hip, the hips walked away and the bucking; the keys are in _base.mjs (fromNearfall), shared with the arm bars.
import { single } from '../../tools/dsl.mjs';
import { PA, PB } from './poses.mjs';
import { fromNearfall } from './_base.mjs';

const { keys, keep, marks } = fromNearfall([PA, PB]);

export default single({
  id: 'BuildToBase', name: 'Build to the base (after a near fall)', from: 'NEARFALL', to: 'TOP',
  // B is the wrestler on the back; measured on the export. Not scored: the near fall is over
  count: { bottom: 'B', criteria: 'auto', down: 'auto', scored: false },
  calm: { keep },    // B's shoulder off the mat at once; his knees stay on the mat while they come under
  keys,              // frame 0 is [PA, PB], the last key [OA, OB] with its grips seated afresh (reseat)
  marks: [[marks.release, 'Release', 'event'], [marks.turn, 'Turn', 'event'], [marks.base, 'Base', 'event'], [marks.control, 'Control', 'event']],
});
