// Turk (right), hooked late. Setup and follow-through are those of Turk (imported, not copied), so the Success clip is the
// same clip and the pair keeps one boundary (frame 14) and the same windows. The first key after the boundary (18: the far
// leg lifted on the shin) is shared as well, so the two clips are identical up to frame 18.
// Fail (late hook): the lift comes too late to turn him, and B uses it. With the far hip already off the mat he clamps A's
// right arm, which is reaching over his far shoulder, pushes up and swings the hips out from under him onto his right hip
// (the laced leg slides off the shin), then rolls onto his right side and out to the far side with the arm held, staying
// low (Granby-like). A, caught by the arm, is dragged down across his back and over him. He does not stay on his back: he
// turns straight on to the belly and pushes up to the base, and B comes up behind him out of the roll and takes the ride
// from his left side: TOP with the roles exchanged (no chest-to-chest moment, unlike the late cradles).
import { move, O } from '../../tools/dsl.mjs';
import Base from './Turk.mjs';
import { M } from './poses.mjs';
import { mat } from '../throws/poses.mjs';
import { sitRollB, tailKeysBehind, tailMarksBehind } from '../cradles/_late.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [S18, A18, B18] = Base.success[0];                   // the first key of the follow-through, shared by the Fail
const TRAP = O('lowerarm_r', [0, 2, 4], { name: 'Right hand clamps the arm at the shoulder' });
const CLAMP = O('lowerarm_r', [-4, 6, 4], { name: 'Left hand clamps the arm' });
const B_ = sitRollB(TRAP, CLAMP);
const T0 = 30;

// B clamps the arm reaching over his far shoulder and pushes up on the left hand, the lifted hip turning under
const B21 = mat({ base: [22, -4], yaw: -6, pel: [0, 0, 32], pitch: 80, twist: 34, spine: 10, head: -20, hyaw: -20, hR: TRAP, eR: [-0.3, -0.9, 0.2],
  fpL: -70, fpR: -40, kL: [1, 0.3, -0.4], kR: [0.4, -0.6, 0.4], eL: [-0.6, 0.8, 0.1] }, { hL: [64, 22, 9], fL: [-40, 14, 16, 0], fR: [-26, -34, 22, -40] });
// A drives the lift a beat too late, chest over the hips; the laced leg starts to come out
const A22 = M(A18, { base: [11, 15], pel: [0, 0, 50], pitch: 72, spine: 14, head: -30, kL: [0.6, 0.4, -0.6], fpL: -60 }, { fL: [-36, 56, 16], fR: [-44, 8, 24] });
// B swings the hips out onto his right hip: A, held by the arm, is dragged down across his back, the knees leaving the mat
const A24 = mat({ base: [14, 20], yaw: -80, pel: [0, 0, 62], pitch: 96, twist: 10, spine: 28, head: 14, eL: [0.5, 0.8, 0.2], eR: [0.2, -0.8, 0.3],
  fpL: -30, fpR: -30, kL: [0.5, 0.5, -0.5], kR: [0.6, -0.2, -0.6] }, { hL: [30, 24, 26], hR: [16, 2, 38], fL: [18, 60, 26, -80], fR: [2, 50, 30, -80] });
// B rolls across onto the right side: A goes over his hips, hips high, the free hand reaching for the mat beyond
const A27 = mat({ base: [-6, 8], yaw: -120, pel: [0, 0, 74], pitch: 100, twist: 50, spine: 24, head: 20, eL: [0.4, -0.4, 0.8], eR: [0, -0.8, 0.5],
  hL: O('pelvis', [0, 0, 16], { name: 'Left hand pushes off the hip' }), fpL: -20, fpR: -20, kL: [0, 0.6, 0.8], kR: [0, 0.2, 1] },
  { hR: [6, 6, 40], fL: [8, 40, 58, -120], fR: [-6, 30, 62, -120] });

export default liftToes(move({
  ...Base,
  id: 'TurkLate', name: 'Turk, hooked late', failTo: 'TOP (A bottom)',
  defense: [
    [S18, A18, B18, Base.success[0][3]],
    [21, null, B21, { easeB: 'out' }],
    [22, A22, null],
    [23, null, B_.HIP, { easeB: 'out' }],
    [24, A24, null],
    [26, null, B_.SIDE],
    [27, A27, null, { easeA: 'in' }],
    ...tailKeysBehind(T0),
  ],
  marks: { success: Base.marks.success, defense: [[18, 'Turk late'], [21, 'Arm trapped'], [23, 'Sit-through'], [25, 'Roll'], ...tailMarksBehind(T0)] },
}), { keep: [Base] });
