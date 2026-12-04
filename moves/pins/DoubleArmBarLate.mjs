// Double arm bar, turned late (2026-12-04). Setup and follow-through are those of DoubleArmBar (imported, not copied), so
// the Success ends in ARMBAR_DOUBLE as that clip does, both arms folded behind B's back, and leads to the double arm bar's
// ladder. The pair keeps one boundary (frame 14) and the same windows; A's first key after it (17: A drives his chest over
// the shoulders) is shared as well.
// Fail (late turn), as ArmBarLate's: A drives over the shoulders too late. Before the second bar closes B clamps both
// elbows back to his ribs, rips the arms out of the bars and pushes up on the hands, walks the knees under and comes up on
// the base; the bars slide off and A has to settle behind him in the referee's position. B does not stop there: he clears
// the near arm, steps up, drives back into A and stands, breaks A's hands at the waist, cuts away and turns to face him.
// Both end in the neutral stance apart (NEUTRAL). The stand-up is that of moves/escapes/StandupEscape.mjs with the roles
// exchanged (its escaper is B here, its rider A), as in ArmBarLate.
// At most three steps each: B's legs stay where they lie in the setup instead of spreading (as in ArmBarLate), A's toes
// stay on their plants until he steps round to the ride.
import { move, D, O } from '../../tools/dsl.mjs';
import { OA, OB, KB } from '../../tools/poses_base.mjs';
import Base from './DoubleArmBar.mjs';
import Standup from '../escapes/StandupEscape.mjs';
import { swapRoles } from '../starts/poses.mjs';
import { M, KA_FL, KA_FR } from './poses.mjs';

const [S17, A17, , O17] = Base.success[0];                // A drives the chest over the shoulders (17): shared by the Fail
const BAR_L = O('lowerarm_l', [0, -2, 3], { name: 'Left arm barring the near elbow' });   // the grip of DoubleArmBar (same run)
const A_B = Base.setup[Base.setup.length - 1][1];

// B clamps both elbows back to the ribs, rips the arms out of the bars and pushes up on the hands; the knees start to come under
const B21 = D(KB, { twist: 2, pel: [-4, 0, 34], pitch: 82, spine: 4, head: -32, hyaw: 4, hL: [48, 22, 12], eL: [-1, 0.5, 0.2], hR: [52, -24, 11], eR: [-1, -0.5, 0.2],
  fL: [-54, 22, 18], fR: [-52, -24, 18], fpL: -75, fpR: -75, kL: [1, 0.3, -0.2], kR: [1, -0.3, -0.2] });
// the bars have no lever: A's right hand goes to the waist, the left arm still on the near elbow; the toes stay planted
const A22 = M(A_B, { base: [4, 17], yaw: -12, pel: [0, 0, 44], pitch: 68, spine: 14, head: -34, hL: BAR_L,
  hR: O('spine_01', [6, -12, -4], { name: 'Right hand to the waist' }), eR: null }, { fL: KA_FL, fR: KA_FR });
// B is up on the hands and the left knee, the right knee passing under him on its way to the step up; the bar slides off
const B24 = D(OB, { pel: [-4, 0, 45], pitch: 84, spine: 2, head: -24, hyaw: 4, hL: [58, 24, 9], hR: [60, -22, 9], fL: [-36, 16, 15], fR: [-32, -17, 19], fpR: -60, kR: [1, -0.3, -0.5] });
const A25 = M(OA, { base: [-4, 19], pel: [0, 0, 50], pitch: 64, head: -36, hL: [50, 6, 34] }, { fL: [-6, 56, 18], fR: [-40, 24, 15] });

// the stand-up, from the referee's position on frame 27 (Standup's frame 0) to NEUTRAL on frame 77. A settles into the
// position there; B has no key on it: his right leg comes from the mat straight into the step up (one step with the knees)
const up = swapRoles([...Standup.setup, ...Standup.success]).map(([f, a, b, o]) => [f + 27, a, b, o]);
up[0] = [up[0][0], up[0][1], null, up[0][3]];
// DoubleArmBar's setup with B's legs left where they lie (DoubleArmBar spreads them; here they come under right after)
const setup = Base.setup.map(([f, a, b, o]) => [f, a, b && f > 0 ? D(b, { fL: KB.fL, fR: KB.fR }) : b, o]);

export default move({
  ...Base,
  id: 'DoubleArmBarLate', name: 'Double arm bar, turned late', failTo: 'NEUTRAL',
  setup,
  defense: [
    [S17, A17, null, O17],
    [21, null, B21, { easeB: 'out' }],
    [22, A22, null],
    [24, null, B24, { easeB: 'out' }],
    [25, A25, null],
    ...up,
  ],
  marks: { success: Base.marks.success, defense: [[21, 'Elbows clamped'], [24, 'Base'], [35, 'Step up'], [48, 'On the feet'], [54, 'Grip broken'], [61, 'Cut away']] },
});
