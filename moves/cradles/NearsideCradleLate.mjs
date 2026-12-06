// Near-side cradle (right), locked late. Setup and follow-through are those of NearsideCradle (imported, not copied), so the
// Success clip is the same clip and the pair keeps one boundary (frame 12) and the same windows. The first key after the
// boundary (16: head driven down to the knee) is also shared, so the two clips are identical up to frame 16.
// Fail (late lock): A drives the head to the knee but steps in for the lock too late. B traps the arm that is over his neck
// at his right shoulder with both hands, swings the hips out onto his right hip (the near leg leaves the hook) and rolls onto
// his right side, staying low. A is dragged down across his back and over him and lands on his back (a sit-roll); B comes
// out from under on the knees and swings across chest to chest (exposure). A bridges, turns
// away onto the belly and pushes up to the base; B follows round to his left side and rides: TOP with the roles exchanged.
// Calmed 2026-12-03 (B no longer rises high on the elbow and drops onto A again; each foot moves once between plants:
// calmTail() of ./poses.mjs).
import { move, D, O } from '../../tools/dsl.mjs';
import Base from './NearsideCradle.mjs';
import { mat } from '../throws/poses.mjs';
import { sitRollB, tailKeys, tailMarks } from './_late.mjs';
import { calmTail } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [S16, A16, B16] = Base.success[0];                   // the first key of the follow-through, shared by the Fail
const NECK = O('neck_01', [-2, 2, 6], { name: 'Left arm over the neck' });           // the grip of NearsideCradle (same run)
const TRAP = O('lowerarm_l', [0, -2, 4], { name: 'Right hand traps the arm at the shoulder' });
const CLAMP = O('lowerarm_l', [-4, -6, 4], { name: 'Left hand clamps the arm' });
const B_ = sitRollB(TRAP, CLAMP);
const T0 = 29;

// B traps the arm over his neck at the right shoulder and turns the head in
const B19 = D(B16, { pel: [-4, 2, 42], pitch: 76, twist: 12, spine: 42, sbend: -6, head: 10, hyaw: 4, hR: TRAP, eR: [-0.5, -0.9, -0.1],
  kL: [1, 0.3, -0.3], kR: [1, -0.3, -0.3] });
// A steps the hips in to bring the hands together under the chest: the hands are still apart
const A20 = mat({ base: [14, 54], yaw: -64, pel: [0, 0, 52], pitch: 56, spine: 22, head: -20, hyaw: 26, hL: NECK, hR: [48, -6, 30], eL: [0.5, 0.8, -0.3], eR: [-0.5, -0.5, 0.7],
  fpL: -55, fpR: -70, kL: [0.6, 0.3, -0.7], kR: [1, -0.1, -0.6] }, { fL: [12, 96, 16, -54], fR: [-14, 62, 16, -64] });
// B sits out low: A, with the arm caught over the neck, is dragged down across his round back, the knees leaving the mat
const A23 = mat({ base: [14, 22], yaw: -84, pel: [0, 0, 62], pitch: 96, twist: 10, spine: 28, head: 14, eL: [0.5, 0.8, 0.2], eR: [0.2, -0.8, 0.3],
  fpL: -30, fpR: -30, kL: [0.5, 0.5, -0.5], kR: [0.6, -0.2, -0.6] }, { hL: [40, 4, 32], hR: [28, 20, 26], fL: [18, 62, 26, -84], fR: [2, 52, 30, -84] });
// B rolls onto the right side: A goes over his hips, hips high, the free hand reaching for the mat beyond
const A26 = mat({ base: [-6, 8], yaw: -120, pel: [0, 0, 74], pitch: 100, twist: 50, spine: 24, head: 20, eL: [0.4, -0.4, 0.8], eR: [0, -0.8, 0.5],
  hR: O('pelvis', [0, 0, 16], { name: 'Right hand pushes off the hip' }), fpL: -20, fpR: -20, kL: [0, 0.6, 0.8], kR: [0, 0.2, 1] },
  { hL: [2, -10, 44], fL: [8, 40, 58, -120], fR: [-6, 30, 62, -120] });

export default liftToes(move({
  ...Base,
  id: 'NearsideCradleLate', name: 'Near-side cradle, locked late', failTo: 'TOP (A bottom)',
  // Count (2026-12-05): the criteria are written, not measured. B's back is flat to the mat (the chest 30 or less on both rigs from frame 68; 18 male, 22 female at the end degrees from the
  // ceiling) with the lower shoulder joint 24.4 cm up on both rigs from frame 68 (60 fps) to the end; the measure scales its
  // heights with the rig (25.2 cm male, 23.8 cm female), so the female clip had criteria on frames 68 to 70 only (the male measure began on 67).
  count: { S: { criteria: [[34, 45]], down: 'auto', scored: false } },   // a lead-in: the points start with the first rung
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
  marks: { success: Base.marks.success, defense: [[16, 'Head to knee'], [20, 'Lock late'], [22, 'Sit-out'], [24, 'Roll'], ...tailMarks(T0)] },
}), { keep: [Base] });
