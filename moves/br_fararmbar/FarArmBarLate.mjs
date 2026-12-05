// Far arm bar (right-hand ride) from the referee's position, turned late: the version the Pin Series plays, as ArmBarLate
// and DoubleArmBarLate are for the near and the double arm bar. Setup and Success are those of FarArmBar (imported, not
// copied), so the Success ends on ARMBAR_FAR as that clip does, and the pair keeps one boundary (frame 16) and the same
// windows. The Fail shares FarArmBar's first keys after the boundary (B rips the far arm out of the hook, posts the hand
// again and pushes back up to the base while A's right arm goes back round the waist) and does not stop there: from the
// referee's position (frame 28, the stand-up's frame 0) B clears the near arm, steps up, drives back into A and stands,
// breaks A's hands at the waist, cuts away and turns to face him. Both end in the neutral stance apart (NEUTRAL). The
// stand-up is that of moves/escapes/StandupEscape.mjs with the roles exchanged (its escaper is B here, its rider A), as
// in ArmBarLate. B's knees stay under him through the defence, so his three steps are the stand-up's.
import { move } from '../../tools/dsl.mjs';
import Base, { EARLY_FAIL } from './FarArmBar.mjs';
import { lateUp, LATE_MARKS } from './poses.mjs';

export default move({
  ...Base,
  id: 'FarArmBarLate', name: 'Far arm bar, turned late', failTo: 'NEUTRAL',
  defense: [...EARLY_FAIL, ...lateUp(28)],
  marks: { success: Base.marks.success, defense: LATE_MARKS(28) },
});
