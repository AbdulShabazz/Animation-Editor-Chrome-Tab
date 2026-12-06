// Far-side cradle (right), locked late. Setup and follow-through are those of FarsideCradle (imported, not copied), so the
// Success clip is the same clip and the pair keeps one boundary (frame 12) and the same windows. The first key after the
// boundary (16: the far knee hooked, B folded back) is also shared, so the two clips are identical up to frame 16.
// Fail (late lock): A has the knee but his hands are slow to meet. B grabs the crossfacing arm with both hands and traps it
// at his right shoulder, swings the hips out onto his right hip (the knee comes out of the hook) and rolls onto his right
// side, staying low. A, held by the arm, is dragged down across his back and over him, and lands on his back (a sit-roll);
// B comes out from under on the knees and swings across chest to chest (exposure). A bridges, turns away onto the
// belly and pushes up to the base; B follows round to his left side and rides: TOP with the roles exchanged.
// Calmed 2026-12-03 (B no longer rises high on the elbow and drops onto A again; each foot moves once between plants:
// calmTail() of ./poses.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import Base from './FarsideCradle.mjs';
import { mat } from '../throws/poses.mjs';
import { sitRollB, tailKeys, tailMarks } from './_late.mjs';
import { calmTail } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [S16, A16, B16] = Base.success[0];                   // the first key of the follow-through, shared by the Fail
const HOOK = O('calf_r', [-4, -4, 6], { name: 'Right arm behind the far knee' });   // the grip of FarsideCradle (same run)
const AROUND = O('neck_01', [-2, -4, 6], { name: 'Left arm round the head, hands not locked' });
const TRAP = O('lowerarm_l', [0, -2, 4], { name: 'Right hand traps the crossfacing arm' });
const CLAMP = O('lowerarm_l', [-4, -6, 4], { name: 'Left hand clamps the arm' });
const B_ = sitRollB(TRAP, CLAMP);
const T0 = 29;

// B grabs the crossfacing arm at his face and tucks the chin
const B19 = D(B16, { pel: [-21, -3, 36], pitch: 70, twist: 14, spine: 44, sbend: 12, head: 14, hyaw: -26, hR: TRAP, eR: [-0.5, -0.9, -0.1],
  kL: [1, 0.3, -0.3], kR: [1, -0.3, -0.3] });
// A: the left arm slides round the head and the hands go looking for each other
const A20 = mat({ base: [23, 40], yaw: -56, pel: [0, 0, 48], pitch: 66, roll: 8, spine: 26, head: -22, hL: AROUND, hR: O('spine_01', [0, -14, 4], { name: 'Right hand slides off the knee to the hip' }), eL: [0.5, 0.8, -0.3], eR: [0.5, -0.7, 0.5],
  fpL: -50, fpR: -55, kL: [0.7, 0.3, -0.5], kR: [0.6, -0.1, -0.8] }, { fL: [24, 78, 16, -46], fR: [-8, 66, 16, -56] });
// B drops onto his right hip with the arm trapped: A is dragged down across his back, the hook gone, the knees leaving the mat
const A23 = mat({ base: [14, 20], yaw: -80, pel: [0, 0, 62], pitch: 96, twist: 10, spine: 28, head: 14, eL: [0.5, 0.8, 0.2], eR: [0.2, -0.8, 0.3],
  fpL: -30, fpR: -30, kL: [0.5, 0.5, -0.5], kR: [0.6, -0.2, -0.6] }, { hL: [40, 8, 34], hR: [26, 22, 24], fL: [18, 60, 26, -80], fR: [2, 50, 30, -80] });
// B rolls onto the right side: A goes over his hips, hips high, the free hand pushing off B's hip
const A26 = mat({ base: [-6, 8], yaw: -120, pel: [0, 0, 74], pitch: 100, twist: 50, spine: 24, head: 20, eL: [0.4, -0.4, 0.8], eR: [0, -0.8, 0.5],
  hR: O('pelvis', [0, 0, 16], { name: 'Right hand pushes off the hip' }), fpL: -20, fpR: -20, kL: [0, 0.6, 0.8], kR: [0, 0.2, 1] },
  { hL: [2, -10, 44], fL: [8, 40, 58, -120], fR: [-6, 30, 62, -120] });

export default liftToes(move({
  ...Base,
  id: 'FarsideCradleLate', name: 'Far-side cradle, locked late', failTo: 'TOP (A bottom)',
  // Count (2026-12-05): the criteria are written, not measured. B's back is flat to the mat (the chest 18 male, 22 female degrees from the
  // ceiling) with the lower shoulder joint 24.4 cm up on both rigs from frame 73 (60 fps) to the end; the measure scales its
  // heights with the rig (25.2 cm male, 23.8 cm female), so the female clip had no criteria.
  count: { S: { criteria: [[36.5, 45]], down: 'auto', scored: false } },   // a lead-in: the points start with the first rung
  defense: [
    [S16, A16, B16, Base.success[0][3]],
    [19, null, B19, { easeB: 'out' }],
    [20, A20, null],
    [22, null, B_.HIP, { easeB: 'out' }],
    [23, A23, null],
    [25, null, B_.SIDE],
    [27, A26, null, { easeA: 'in' }],
    ...calmTail(tailKeys(T0)),
  ],
  marks: { success: Base.marks.success, defense: [[16, 'Knee hooked'], [20, 'Lock late'], [22, 'Arm trapped'], [25, 'Roll'], ...tailMarks(T0)] },
}), { keep: [Base] });
