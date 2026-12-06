// Scramble out of the hip over hold (right). The first frames are those of EscapeHipOver: A, held on the back under the
// whizzer, walks the feet in, pushes the head away and bridges. Here the hold breaks into a scramble.
// Scrap success: the arm comes out as B drives forward over the bridge; A hip-escapes back out from under him and sits
// up, B's chest falls through to the mat and he turns to his base, and A comes to the knees at his side, takes the
// waist and breaks him down (TOP, A on top).
// Scrap fail: A turns in toward B to come up on the knees, but B keeps his chest on the shoulders, cross-faces and
// swings his hips around behind; A ends on hands and knees with B riding at his side (TOP, A underneath).
// Calmed 2026-12-03 (no drive and hand fight once A has the waist; one settle into TOP in both outcomes; see CALM of
// tools/dsl.mjs).
import { move } from '../../tools/dsl.mjs';
import Base, { A_TOP, B_UP } from './EscapeHipOver.mjs';
import { W, O, A0, B0, BOT_A, RIDE_B, TOP_A, TOP_B, state } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [OA, OB] = state('TOP');
const WAIST2 = O('spine_01', [-8, 13, -9], { name: 'Right arm around the waist' }), ELBOW2 = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the elbow' });
const A_WAIST = O('spine_01', [8, -13, -9], { name: 'Right arm around the waist' }), A_ELBOW = O('upperarm_l', [4, 2, -13], { name: 'Left hand on the elbow' });

// ---- scrap success: B overshoots, A hip-escapes out the back and comes up behind him
const B_DIVE = W(B_UP, { at: [-11, -28, 36], yaw: 86, pitch: 66, spine: 6, head: -24, hyaw: 0, whL: [-14, 12, 48], whR: [16, 22, 36], legL: [[-28, -62, 10], [-40, -96, 12]], legR: [[6, -64, 10], [12, -98, 12]] });
const A_SHRIMP = W(A_TOP, { at: [12, 20, 20], yaw: 0, pitch: -66, twist: 24, spine: 20, head: 0, whR: [-10, -2, 30], whL: [-14, 40, 10],
  wfyL: 20, wfyR: 20, legL: [[20, 44, 44], [36, 52, 14]], legR: [[22, 26, 46], [38, 32, 14]] });
const B_THROUGH = W(B_DIVE, { at: [2, -28, 32], yaw: 30, pitch: 84, spine: 2, head: -30, whL: [30, 12, 8], whR: [46, -26, 8], fpL: -70, fpR: -70, wfyL: 40, wfyR: 40, legL: [[-24, -44, 8], [-50, -66, 11]], legR: [[-6, -60, 8], [-28, -86, 11]] });
const A_SITUP = W(A_SHRIMP, { at: [4, 22, 40], yaw: -4, pitch: 2, twist: 0, spine: 26, head: -12, whR: [24, 2, 48], whL: [30, 44, 50], fpR: -70, wfyR: -10, legR: [[-17, 7, 7], [-48, 16, 11]], wfyL: 16, legL: [[30, 40, 42], [14, 50, 14]] });
const B_TURN = W(B_THROUGH, { at: [12, -10, 46], yaw: 16, pitch: 84, spine: 2, head: -32, whL: [60, 22, 8], whR: [66, -22, 8], fpL: -75, fpR: -75, wfyL: 20, wfyR: 10, legL: [[10, 4, 7], [-24, -4, 11]], legR: [[14, -26, 7], [-18, -36, 11]] });
const A_KNEEL = W(A_SITUP, { at: [-2, 20, 46], yaw: -6, pitch: 34, spine: 24, head: -26, whR: [34, -4, 54], whL: [34, 32, 56], legR: [[-14, 6, 7], [-46, 16, 11]], wfyL: 12, legL: [[30, 32, 38], [8, 48, 14]] });
const B_SQUARE = W(B_TURN, { at: [21, -2, 45], yaw: 4, pitch: 84, spine: 0, head: -28, whL: [82, 22, 8], whR: [84, -20, 8], wfyL: 12, wfyR: -12, legL: [[21, 17, 7], [-15, 15, 11]], legR: [[21, -19, 7], [-15, -17, 11]] });
const A_COVER = W(TOP_A, { at: [-3, 19, 50], yaw: -8, pitch: 54, head: -30, hR: A_WAIST, whL: [62, 24, 46], legR: [[-8, 8, 8], [-42, 20, 11]] });

// ---- scrap fail: A turns in and comes up under B, who cross-faces and swings behind
const FACE = O('head', [4, -6, 4], { name: 'Left forearm across the face' }), OVER = O('spine_03', [4, 6, 12], { name: 'Left arm over the back' });
const A_IN = W(A_TOP, { at: [20, 12, 22], pitch: 82, twist: 104, spine: 10, head: -4, whR: [-22, -18, 8],
  fpL: -40, fpR: -40, wfyL: 20, wfyR: 10, legL: [[44, 2, 26], [70, 14, 14]], legR: [[48, 8, 9], [74, 26, 10]] });
const B_STAY = W(B_UP, { at: [-12, -34, 37], yaw: 96, pitch: 56, spine: 8, head: -22, hyaw: 0, hL: FACE, hR: O('pelvis', [-6, 2, 14], { name: 'Right hand on the hip' }) });
const A_UP = W(A_IN, { at: [16, 8, 44], yaw: 184, pitch: 98, twist: 10, spine: 16, head: -30, whR: [-36, 28, 8], whL: [-36, -16, 8], fpL: -75, fpR: -75, wfyL: 190, wfyR: 178, legL: [[32, -10, 7], [64, -12, 11]], legR: [[32, 22, 7], [64, 24, 11]] });
const B_SPRAWL = W(B_STAY, { at: [-6, -36, 44], yaw: 108, pitch: 64, spine: 12, head: -14, hL: OVER, fpL: -65, fpR: -65, wfyL: 108, wfyR: 108, legL: [[-26, -68, 16], [-36, -102, 12], 0.99], legR: [[0, -74, 16], [8, -108, 12], 0.99] });
const A_CRAWL = W(A_UP, { at: [2, 4, 45], yaw: 182, pitch: 90, twist: 0, spine: 6, head: -26, whL: [-50, -18, 8], whR: [-52, 24, 8], legL: [[6, -20, 7], [40, -16, 11]], legR: [[6, 26, 7], [40, 22, 11]] });
const B_SWING = W(B_SPRAWL, { at: [2, -31, 46], yaw: 140, pitch: 66, spine: 18, head: -26, hR: O('spine_01', [-6, 14, 6], { name: 'Right hand on the far hip' }), whL: [-46, -28, 18],
  fpL: -20, wfyL: 170, legL: [[-24, -50, 36], [-14, -66, 14]], fpR: -75, wfyR: 135, legR: [[20, -38, 8], [44, -62, 11]] });
const A_SQUARE = W(A_CRAWL, { at: [-13, 2, 44], yaw: 180, pitch: 86, head: -24, whL: [-74, -20, 8], whR: [-74, 24, 8], wfyL: 192, wfyR: 168, legL: [[-12, -18, 7], [24, -16, 11]], legR: [[-12, 20, 7], [24, 18, 11]] });
const B_AROUND = W(B_SWING, { at: [7, -25, 49], yaw: 158, pitch: 64, spine: 20, head: -34, hR: WAIST2, hL: ELBOW2, fpL: 0, wfyL: 191, legL: [[-26, -35, 38], [-6, -50, 14]], fpR: -75, wfyR: 154, legR: [[22, -22, 8], [54, -32, 11]] });

export default liftToes(move({
  id: 'EscapeHipOverScrap', name: 'Scramble out of the hip over hold', side: 'R', from: 'HIPOVER_HOLD (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  // A is the held wrestler: the near-fall criteria and the flat shoulders are measured on the export (2026-12-01)
  // Count (2026-12-05): the criteria are written (as moves/br_peterson/EscapeHipOver.mjs), not measured. The measure left a gap
  // at the top of A's bridge (60 fps frames 23 to 28 male, 17 to 33 female): his back is flat to the mat there (the chest 10 to
  // 15 degrees from the ceiling) and the lower shoulder joint 25.0 to 25.4 cm up, a hair over the measure's 25.2 cm (23.8 female).
  // He is on his back in a bridge until the turn: frame 49 in the Success clip, 44 in the Fail clip.
  count: { bottom: 'A', down: 'auto', S: { criteria: [[0, 24.5]] }, F: { criteria: [[0, 22]] } },
  setup: Base.setup,
  success: [
    [23, null, B_DIVE, { easeB: 'out' }],
    [26, A_SHRIMP, null],
    [27, null, W(B_DIVE, { at: [-9, -28, 34], yaw: 78, head: -28, whL: [-28, 4, 40], whR: [8, 10, 38] })],
    [31, null, B_THROUGH],
    [32, A_SITUP, null],
    [35, null, B_TURN],
    [37, A_KNEEL, null],
    [39, null, B_SQUARE, { easeB: 'out' }],
    [42, A_COVER, null],
    // one settle into TOP, then both hold
    [48, null, OB, { ease: 'inout' }],
    [50, OA, null, { ease: 'inout' }],
    [62, OA, OB, { ease: 'out' }],
  ],
  defense: [
    [24, A_IN, null, { easeA: 'out' }],
    [25, null, B_STAY],
    [29, A_UP, null],
    [30, null, B_SPRAWL, { easeB: 'out' }],
    [35, A_CRAWL, null],
    [37, null, B_SWING],
    [41, A_SQUARE, null],
    [44, null, B_AROUND],
    // one settle onto the base and the ride, then both hold
    [48, BOT_A, null, { ease: 'inout' }],
    [52, null, RIDE_B, { ease: 'inout' }],
    [64, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  marks: { setup: [[12, 'Bridge', 'event']], success: [[23, 'Break'], [35, 'Scramble'], [42, 'Control']], defense: [[24, 'Break'], [30, 'Sprawl'], [44, 'Control']] },
}), { keep: [Base] });
