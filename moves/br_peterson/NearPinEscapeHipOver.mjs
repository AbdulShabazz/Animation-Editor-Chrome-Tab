// Near-pin escape from the hip over hold (right), the entries of the Near-Pin series. The first frames are those of
// EscapeHipOver: A, held on the back under the whizzer, walks the feet in, pushes the head away and bridges.
// Success (Top / Down, A on top): B is sloppy. The whizzer slides off A's arm and B rides too high, chest up over A
// with nothing holding him there. A's freed arm goes under B's arm and around his back, and A sits up into him, turning
// in: the underhook throws B past A's hip onto elbows and knees while A heists the leg under and comes up on the knee
// behind him, then takes the waist and the elbow (TOP, A on top). A clean reversal: the underhook never leaves B's back.
// Fail (Top / Down, B on top): the keys of the escape's own follow-through. A gets off the back, turns to the stomach
// and crawls to the base, but B swings his hips in behind and covers (TOP, A underneath).
// Calmed 2026-12-03 (Success: no drive and hand fight once A has the waist, one settle into TOP; Fail follows the
// calmed EscapeHipOver; see CALM of tools/dsl.mjs).
import { move } from '../../tools/dsl.mjs';
import Base, { A_TOP, B_UP } from './EscapeHipOver.mjs';
import { W, O, onAt, joints, TOP_A, TOP_B, state } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [OA, OB] = state('TOP');
const A_WAIST = O('spine_01', [8, -13, -9], { name: 'Right arm around the waist' }), A_ELBOW = O('upperarm_l', [4, 2, -13], { name: 'Left hand on the elbow' });

// B's mistake: the whizzer is off the arm and he floats high over A's chest, hands only resting on him
const B_HIGH = W(B_UP, { at: [-12, -27, 38], yaw: 88, pitch: 60, spine: 4, head: -18, hyaw: 0, whL: [-48, 10, 52], whR: [14, 18, 40],
  legL: [[-28, -60, 12], [-40, -94, 12]], legR: [[6, -62, 12], [12, -96, 12]] });
const chest = joints(B_HIGH).spine_03;
const UNDER = onAt(B_HIGH, 'spine_03', [chest[0] - 10, chest[1] - 2, chest[2] + 4], { name: 'Right arm under the arm, around the back' });
// A turns in toward B with the underhook and starts to sit up
const A_UNDER = W(A_TOP, { at: [20, 15, 22], yaw: 0, pitch: -78, twist: -22, spine: 18, head: -2, hR: UNDER, whL: [-10, 40, 26],
  wfyL: 20, wfyR: 20, legL: [[22, 44, 44], [38, 52, 14]], legR: [[24, 28, 42], [40, 34, 14]] });
// thrown by: B's upper body is carried past A's hip
const B_DRAGGED = W(B_HIGH, { at: [2, -28, 38], yaw: 50, pitch: 74, spine: 6, head: -26, whL: [32, 12, 14], whR: [44, -18, 14], fpL: -70, fpR: -70, wfyL: 60, wfyR: 60,
  legL: [[-26, -48, 9], [-48, -74, 11]], legR: [[-4, -58, 9], [-22, -88, 11]] });
const A_HEIST = W(A_UNDER, { at: [12, 19, 32], yaw: -30, pitch: 30, twist: 0, roll: 16, spine: 24, head: -24, whL: [28, 34, 44],
  fpR: -70, wfyR: -20, legR: [[-20, 2, 7], [-52, 10, 11]], wfyL: 10, legL: [[30, 38, 40], [14, 50, 14]] });
// planted on elbows and knees in front of A
const B_PLANT = W(B_DRAGGED, { at: [6, -20, 40], yaw: 30, pitch: 92, spine: 4, head: -28, whL: [40, 22, 8], whR: [60, -12, 8], fpL: -75, fpR: -75, wfyL: 36, wfyR: 26,
  legL: [[-17, -23, 7], [-47, -40, 11]], legR: [[-8, -39, 7], [-38, -56, 11]] });
const A_UP = W(A_HEIST, { at: [4, 21, 42], yaw: -16, pitch: 26, twist: 0, spine: 24, head: -22, whL: [38, 28, 50], legR: [[-17, 7, 7], [-48, 16, 11]], legL: [[30, 40, 42], [14, 50, 14]] });
const B_TURNED = W(B_PLANT, { at: [14, -10, 45], yaw: 14, pitch: 88, spine: 2, head: -30, whL: [62, 20, 8], whR: [68, -22, 8], wfyL: 20, wfyR: 10, legL: [[12, 6, 7], [-22, -2, 11]], legR: [[16, -26, 7], [-16, -34, 11]] });
const A_COVER = W(TOP_A, { at: [-3, 19, 50], yaw: -8, pitch: 54, head: -30, hR: A_WAIST, whL: [62, 24, 46], legR: [[-8, 8, 8], [-42, 20, 11]] });
const B_SQUARE = W(B_TURNED, { at: [21, -2, 45], yaw: 4, pitch: 86, spine: 0, head: -28, whL: [82, 22, 8], whR: [84, -20, 8], wfyL: 12, wfyR: -12, legL: [[21, 17, 7], [-15, 15, 11]], legR: [[21, -19, 7], [-15, -17, 11]] });

export default liftToes(move({
  id: 'NearPinEscapeHipOver', name: 'Near-pin escape from the hip over hold', side: 'R', from: 'HIPOVER_HOLD (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  setup: Base.setup,
  success: [
    [23, null, B_HIGH, { easeB: 'out' }],
    [24, A_UNDER, null, { easeA: 'out' }],
    [26, null, B_DRAGGED],
    [29, A_HEIST, null],
    [30, null, B_PLANT, { easeB: 'out' }],
    [33, A_UP, null],
    [34, null, B_TURNED],
    [37, A_COVER, null],
    [38, null, B_SQUARE],
    // one settle into TOP, then both hold
    [46, OA, OB, { ease: 'inout' }],
    [62, OA, OB, { ease: 'out' }],
  ],
  defense: Base.success,
  marks: { setup: Base.marks.setup, success: [[23, 'Slip'], [29, 'Turn in'], [37, 'Control']], defense: Base.marks.success },
}), { keep: [Base] });
