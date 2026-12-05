// Far arm bar (right) from par terre, turned late: the version the Par Terre Series plays (as ArmBarLate there). Setup and
// Success are those of FarArmBarParTerre (imported, not copied), so the Success ends on ARMBAR_FAR and the pair keeps one
// boundary (frame 16) and the same windows. The Fail shares FarArmBarParTerre's first keys after the boundary (B rips the
// far arm out of the hook and posts it, pushes up and brings the knees under him) and does not stop on the base: the left
// knee comes under while the right leg comes under and steps straight up into the stand-up of ArmBarLate (from frame 28,
// the stand-up's frame 0): B drives back into A and stands, breaks A's hands at the waist, cuts away and turns to face
// him. Both end in the neutral stance apart (NEUTRAL).
import { move, D } from '../../tools/dsl.mjs';
import { OB } from '../../tools/poses_base.mjs';
import Base, { EARLY_FAIL } from './FarArmBarParTerre.mjs';
import { lateUp, LATE_MARKS } from './poses.mjs';

// B up on the hands and the left knee, the right knee passing under him on its way to the step up (ArmBarLate's B21)
const B_KNEE = D(OB, { pel: [-4, 0, 45], pitch: 84, spine: 2, head: -24, hyaw: 4, hL: [58, 24, 9], hR: [60, -22, 9], fL: [-36, 16, 15], fR: [-32, -17, 19], fpR: -60, kR: [1, -0.3, -0.5] });

export default move({
  ...Base,
  id: 'FarArmBarParTerreLate', name: 'Far arm bar from par terre, turned late', failTo: 'NEUTRAL',
  defense: [...EARLY_FAIL, [26, null, B_KNEE, { easeB: 'out' }], ...lateUp(28)],
  marks: { success: Base.marks.success, defense: LATE_MARKS(28) },
});
