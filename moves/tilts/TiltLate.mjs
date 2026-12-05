// Two-on-one tilt (right), started late. Setup and follow-through are those of Tilt (imported, not copied), so the Success
// clip is the same clip and the pair keeps one boundary (frame 13) and the same windows. The first keys after the boundary
// (A 17: the right leg stepped through and the hips sat to the mat; B 18: tipped toward him) are shared as well, so the two
// clips are identical up to frame 17.
// Fail (late start): the tilt comes too late. As A sits, B is tipped only a little; he rips the near wrist out of the
// two-on-one and switches: he slides the right leg through, sits to the right hip away from A, reaches the right arm back over
// A's arm to the inside of A's right thigh and pins A's wrist at his waist. A is sitting on his hip with nothing under him:
// the kick of B's hips levers his right shoulder to the mat, B swings behind, covers the hips and rides him while the pair
// is still turning: TOP with the roles exchanged. The switch is that of moves/escapes/Reversal.mjs (Reversal's escaper is
// B here, its rider A), so its poses and grips are the checked ones.
import { move, D, O } from '../../tools/dsl.mjs';
import Base from './Tilt.mjs';
import Switch from '../escapes/Reversal.mjs';
import { swapRoles } from '../starts/poses.mjs';
import { DW } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [S17, A17] = Base.success[0];                        // the first keys of the follow-through, shared by the Fail:
const [S18, , B18] = Base.success[1];                      // A steps through and sits (17), B is tipped toward him (18)
// the switch with the roles exchanged: [frame, A (the former rider), B (the switcher), options]
const sw = swapRoles([...Switch.setup, ...Switch.success]);
const at = f => sw.find(k => k[0] === f);
const WAIST = at(19)[1].hR;                                // A's right arm round B's waist in the switch (the same grip)

// A has lost the wrist: still sitting on the hip with the right leg through, he grabs round the waist, left hand on the hip
const HIP = O('pelvis', [-2, 12, 12], { name: 'Left hand on the hip' });
const A21 = DW(D(A17, { base: [-10, 30], yaw: -30, pel: [0, 0, 34], pitch: 58, spine: 22, head: -28, hyaw: 0, hR: WAIST, eR: [0.2, -1, -0.2], hL: HIP, eL: null }),
  { wfL: [-22, 56, 16], wfR: [-20, 4, 16] });
// the switch arm comes over: A is pulled forward over B's back
const A25 = DW(D(A17, { base: [-6, 24], yaw: -20, pel: [0, 0, 40], pitch: 70, spine: 20, head: -26, hyaw: 10, hR: WAIST, eR: [0.2, -1, -0.2], hL: HIP, eL: [-0.4, 0.8, -0.2],
  kL: [0.8, 0.5, -0.2], kR: [0.8, -0.3, 0], fpL: -50, fpR: -50 }), { wfL: [-24, 54, 16], wfR: [-26, 6, 18] });

// the switch from the moment B is seated on the hip, retimed to end on frame 62
const map = f => Math.round(30 + (f - 19) * 32 / 27);
const tail = sw.filter(k => k[0] >= 19).map(([f, a, b, o]) => [map(f), a, b, o]);

export default liftToes(move({
  ...Base,
  id: 'TiltLate', name: 'Two-on-one tilt, started late', failTo: 'TOP (A bottom)',
  defense: [
    [S17, A17, null, Base.success[0][3]],
    [S18, null, B18],
    [21, A21, at(8)[2], { easeB: 'out' }],                 // B rips the wrist free and slides the right leg through
    [25, A25, at(13)[2], { easeB: 'out' }],                // seated on the right hip, arm over A's arm into the thigh
    ...tail,
  ],
  marks: { success: Base.marks.success, defense: [[17, 'Step through'], [21, 'Switch'], [25, 'Arm over'], [30, 'Hips kicked away'], [38, 'Behind'], [47, 'Reversal']] },
}), { keep: [Base, Switch] });
