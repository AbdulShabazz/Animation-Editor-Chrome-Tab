// Near-pin escape from the Peterson hold (right), the entries of the Near-Pin series. The first frames are those of
// EscapePeterson: A, held on the back, plants the foot, bridges and works the trapped wrist.
// Success (Top / Down, A on top): B is sloppy. The wrist slips out of his hand, the thigh comes off his arm, and he sits
// up after the wrist, so his weight leaves A's chest. A turns in under him at once, wraps the right arm around his waist
// from behind, heists the leg under and comes up on the knee with the chest on B's back, and breaks him forward off his
// seat onto elbows and knees; B has to build his base underneath (TOP, A on top). A clean reversal: A never lets go.
// Fail (Top / Down, B on top): the keys of the escape's own follow-through. A gets off the back, turns to the stomach
// and builds the base, but B turns over with him and covers (TOP, A underneath).
// Calmed 2026-12-03 (Success: no drive and hand fight once A has the waist, one settle into TOP; Fail follows the
// calmed EscapePeterson; see CALM of tools/dsl.mjs).
import { move } from '../../tools/dsl.mjs';
import Base, { A_PEEL, B_HANG } from './EscapePeterson.mjs';
import { W, O, onAt, bodyPt, TOP_A, TOP_B, state } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [OA, OB] = state('TOP');
const A_WAIST = O('spine_01', [8, -13, -9], { name: 'Right arm around the waist' }), A_ELBOW = O('upperarm_l', [4, 2, -13], { name: 'Left hand on the elbow' });

// B's mistake: the wrist is gone and he sits up tall after it, the hook on the thigh opens
const B_SLOPPY = W(B_HANG, { at: [43, -29, 24], yaw: 0, pitch: -20, twist: 12, spine: 26, head: -16, whR: [34, -46, 62], whL: [14, -2, 50] });
const LOCK = onAt(B_SLOPPY, 'spine_01', bodyPt(B_SLOPPY, [-12, 5, 2], 1), { name: 'Right arm around the waist from behind' });
// A turns in on the right side and takes the waist
const A_IN = W(A_PEEL, { at: [12, 8, 21], yaw: 272, pitch: 82, twist: 110, spine: 12, head: -6, hR: LOCK, whL: [24, -16, 52],
  fpL: -40, wfyL: 60, legL: [[26, 36, 24], [10, 62, 14]], fpR: -40, wfyR: 80, legR: [[30, 34, 9], [22, 66, 10]] });
// pulled back by the waist, B folds forward over his own legs and reaches for the mat
const B_FOLD = W(B_SLOPPY, { at: [39, -23, 30], yaw: 0, pitch: 30, twist: 0, spine: 30, head: -26, whR: [74, -40, 34], whL: [74, -8, 36], legL: [[60, -4, 42], [58, -6, 14]], legR: [[60, -38, 42], [56, -38, 14]] });
// the leg is heisted under: A is on the right knee, leaning into B's back
const A_RISE = W(A_IN, { at: [4, 14, 38], yaw: 6, pitch: 34, twist: 0, roll: 24, spine: 22, head: -20, whL: [34, 22, 60],
  fpR: -70, wfyR: -10, legR: [[-24, 0, 7], [-56, 10, 11]], fpL: 0, wfyL: 14, legL: [[26, 38, 40], [8, 48, 14]] });
const B_TUCK = W(B_FOLD, { at: [34, -14, 46], pitch: 82, spine: 14, head: -34, whR: [76, -34, 8], whL: [76, 8, 8], fpL: -50, fpR: -50, wfyL: 8, wfyR: -8, legL: [[46, 8, 22], [26, 8, 12]], legR: [[44, -28, 22], [24, -28, 12]] });
const A_BEHIND = W(A_RISE, { at: [0, 17, 46], yaw: -4, pitch: 46, roll: 6, spine: 22, head: -28, whL: [44, 26, 48], legR: [[-14, 6, 7], [-46, 16, 11]], legL: [[28, 34, 40], [8, 48, 14]] });
// broken down: B is on elbows and knees under A's chest
const B_BROKEN = W(B_TUCK, { at: [28, -6, 45], pitch: 94, spine: 6, head: -24, whL: [72, 16, 8], whR: [72, -20, 8], fpL: -75, fpR: -75, wfyL: 12, wfyR: -12, legL: [[22, 14, 7], [-14, 14, 11]], legR: [[22, -22, 7], [-14, -20, 11]] });
const A_COVER = W(TOP_A, { at: [-2, 19, 50], yaw: -8, pitch: 54, head: -30, hR: A_WAIST, whL: [62, 24, 46], legR: [[-8, 8, 8], [-42, 20, 11]] });
const B_BASE = W(TOP_B, { at: [25, -2, 45], pitch: 90, head: -20 });

export default liftToes(move({
  id: 'NearPinEscapePeterson', name: 'Near-pin escape from the Peterson hold', side: 'R', from: 'PETERSON_HOLD (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 22, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: Base.setup,
  success: [
    [23, null, B_SLOPPY, { easeB: 'out' }],
    [24, A_IN, null, { easeA: 'out' }],
    [27, null, B_FOLD],
    [29, A_RISE, null],
    [31, null, B_TUCK],
    [33, A_BEHIND, null],
    [35, null, B_BROKEN, { easeB: 'out' }],
    [38, A_COVER, null],
    [41, null, B_BASE],
    // one settle into TOP, then both hold
    [46, null, OB, { ease: 'inout' }],
    [48, OA, null, { ease: 'inout' }],
    [62, OA, OB, { ease: 'out' }],
  ],
  defense: Base.success,
  marks: { setup: Base.marks.setup, success: [[23, 'Slip'], [29, 'Turn in'], [38, 'Control']], defense: Base.marks.success },
}), { keep: [Base] });
