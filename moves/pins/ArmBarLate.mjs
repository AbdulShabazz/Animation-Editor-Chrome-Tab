// Arm bar (right-hand ride), turned late. Setup and follow-through are those of ArmBar (imported, not copied), so the Success
// clip is the same clip (but for B's legs in the setup, see below) and the pair keeps one boundary (frame 13) and the same windows. The first keys after the boundary
// (A 16: the bar lifted, first step of the walk; B 17: tipped a little over the far arm) are shared as well, so the two
// clips are identical up to frame 16.
// Fail (late turn): the walk starts too late. Before the bar has any lever B pulls the barred elbow back under him, rips
// the far wrist out, walks the knees under and comes up on the base; the bar slides off and A has to settle behind him
// in the referee's position. B does not stop there: he clears the near arm, steps up, drives back into A and stands,
// breaks A's hands at the waist, cuts away and turns to face him. Both end in the neutral stance apart (NEUTRAL). The
// stand-up is that of moves/escapes/StandupEscape.mjs with the roles exchanged (its escaper is B here, its rider A).
// Calmed 2026-12-03 (at most three steps for B: his legs stay where they lie in the setup instead of spreading 6 cm, and
// he does not stop in the referee's position: the left knee comes under while the right leg comes under and steps
// straight up, then the stand-up's left foot up and across and right foot back. So the setup differs from ArmBar's by
// B's leg spread only; A's keys and every frame are unchanged).
import { move, D, O } from '../../tools/dsl.mjs';
import { OA, OB, KB } from '../../tools/poses_base.mjs';
import Base from './ArmBar.mjs';
import Standup from '../escapes/StandupEscape.mjs';
import { swapRoles } from '../starts/poses.mjs';
import { M, KA_FR } from './poses.mjs';

const [S16, A16] = Base.success[0];                        // the first keys of the follow-through, shared by the Fail:
const [S17, , B17S] = Base.success[1];                     // A lifts the bar and steps (16), B starts to tip over the far arm (17)
const BAR = O('lowerarm_l', [0, -2, 3], { name: 'Left arm barring the near elbow' });   // the grip of ArmBar (same run)

// B clamps the elbow back to the ribs, rips the far wrist free and pushes up on the hands; the knees start to come under
const B20 = D(KB, { twist: 4, pel: [-4, 0, 34], pitch: 82, spine: 4, head: -32, hyaw: 6, hL: [46, 20, 14], eL: [-1, 0.5, 0.2], hR: [56, -26, 9], eR: [-0.4, -1, 0.1],
  fL: [-54, 22, 18], fR: [-52, -24, 18], fpL: -75, fpR: -75, kL: [1, 0.3, -0.2], kR: [1, -0.3, -0.2] });
// A's bar has no lever: the left foot swings back down beside him (one step, 2026-12-03), the right hand goes to the waist
const A20 = M(Base.setup[Base.setup.length - 1][1], { base: [2, 18], yaw: -12, pel: [0, 0, 44], pitch: 68, spine: 14, head: -34, hL: BAR,
  hR: O('spine_01', [6, -12, -4], { name: 'Right hand to the waist' }), eR: null }, { fL: [-11, 66, 21], fR: [KA_FR[0], KA_FR[1], 16] });
// B is up on the hands and the left knee, the right knee passing under him on its way to the step up; the bar slides off
const B21 = D(OB, { pel: [-4, 0, 45], pitch: 84, spine: 2, head: -24, hyaw: 4, hL: [58, 24, 9], hR: [60, -22, 9], fL: [-36, 16, 15], fR: [-32, -17, 19], fpR: -60, kR: [1, -0.3, -0.5] });
const A22 = M(OA, { base: [-4, 19], pel: [0, 0, 50], pitch: 64, head: -36, hL: [50, 6, 34] }, { fL: [-6, 56, 18], fR: [-40, 24, 15] });

// the stand-up, from the referee's position on frame 26 (Standup's frame 0) to NEUTRAL on frame 76. A settles into the
// position there; B has no key on it: his right leg comes from the mat straight into the step up (one step with the knees)
const up = swapRoles([...Standup.setup, ...Standup.success]).map(([f, a, b, o]) => [f + 26, a, b, o]);
up[0] = [up[0][0], up[0][1], null, up[0][3]];
// ArmBar's setup with B's legs left where they lie (ArmBar spreads them 6 cm; here they come under right after)
const setup = Base.setup.map(([f, a, b, o]) => [f, a, b && f > 0 ? D(b, { fL: KB.fL, fR: KB.fR }) : b, o]);

export default move({
  ...Base,
  id: 'ArmBarLate', name: 'Arm bar, turned late', failTo: 'NEUTRAL',
  setup,
  defense: [
    [S16, A16, null, Base.success[0][3]],
    [S17, null, B17S],
    [20, null, B20, { easeB: 'out' }],
    [21, A20, null],
    [23, null, B21, { easeB: 'out' }],
    [24, A22, null],
    ...up,
  ],
  marks: { success: Base.marks.success, defense: [[20, 'Elbow clamped'], [23, 'Base'], [34, 'Step up'], [47, 'On the feet'], [53, 'Grip broken'], [60, 'Cut away']] },
});
