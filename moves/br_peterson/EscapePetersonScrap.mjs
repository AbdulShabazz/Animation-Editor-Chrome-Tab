// Scramble out of the Peterson hold (right). The first frames are those of EscapePeterson: A, held on the back, bridges
// and works the trapped wrist. Here the hold breaks without a clean escape and both wrestlers fight for position.
// Scrap success: the wrist rips out and A sits up into B instead of turning away; B, with nothing left to hold, gets
// his feet under him and tries to run out on the hands, and A comes up to the knees behind him, takes the waist and
// breaks him back down to the base (TOP, A on top).
// Scrap fail: A turns in toward B and gets up to the knees, but B turns over faster, sprawls across his shoulders with
// the cross-face, and spins behind as A circles; A is left on hands and knees with B at his side (TOP, A underneath).
import { move } from '../../tools/dsl.mjs';
import Base, { A_PEEL, B_HANG } from './EscapePeterson.mjs';
import { W, O, A0, B0, BOT_A, RIDE_B, TOP_A, TOP_B, state } from './poses.mjs';

const [OA, OB] = state('TOP');
const WAIST2 = O('spine_01', [-8, 13, -9], { name: 'Right arm around the waist' }), ELBOW2 = O('upperarm_l', [-4, -2, -13], { name: 'Left hand on the elbow' });
const A_WAIST = O('spine_01', [8, -13, -9], { name: 'Right arm around the waist' }), A_ELBOW = O('upperarm_l', [4, 2, -13], { name: 'Left hand on the elbow' });

// ---- scrap success: A sits up into B, B runs out, A breaks him down from behind
const A_SIT1 = W(A_PEEL, { at: [2, 14, 20], yaw: 90, pitch: -58, twist: 0, spine: 26, head: -10, whR: [22, -20, 16], hL: O('spine_03', [-8, 6, 4], { name: 'Left hand on the back' }),
  fpL: 0, wfyL: 95, legL: [[-12, 32, 46], [-14, 54, 14]], legR: [[24, 30, 40], [22, 50, 14]] });
const B_SLIP = W(B_HANG, { at: [41, -28, 24], yaw: 0, pitch: -40, twist: 12, spine: 26, head: -10, whR: [26, -34, 46], whL: [16, -4, 44] });
const B_SQUAT = W(B_SLIP, { at: [40, -22, 34], yaw: 0, pitch: 16, twist: 0, spine: 30, head: -20, whR: [80, -36, 40], whL: [80, -4, 40], legL: [[62, -4, 44], [58, -6, 14]], legR: [[62, -38, 44], [56, -38, 14]] });
const A_SIT2 = W(A_SIT1, { at: [2, 16, 36], yaw: 50, pitch: 4, spine: 28, head: -14, whR: [26, -2, 46], whL: [12, 36, 44], fpR: -70, wfyR: 10, legR: [[-17, 16, 7], [-48, 26, 11]], wfyL: 60, legL: [[8, 46, 48], [10, 52, 14]] });
const B_RUN = W(B_SQUAT, { at: [36, -10, 48], yaw: 0, pitch: 84, spine: 12, head: -34, whR: [79, -27, 8], whL: [80, 13, 8], fpL: -50, fpR: -50, wfyL: 8, wfyR: -8, legL: [[46, 10, 22], [26, 10, 12]], legR: [[44, -24, 22], [24, -24, 12]] });
const A_KNEEL = W(A_SIT2, { at: [0, 18, 44], yaw: 24, pitch: 32, spine: 24, head: -24, whR: [44, -6, 56], whL: [36, 26, 50], wfyR: -10, legR: [[-12, 6, 7], [-44, 16, 11]], wfyL: 20, legL: [[28, 34, 40], [8, 48, 14]] });
const B_DRAGGED = W(B_RUN, { at: [27, -3, 46], yaw: 0, pitch: 82, spine: 4, head: -26, whR: [86, -22, 8], whL: [86, 22, 8], fpL: -75, fpR: -75, wfyL: 12, wfyR: -12, legL: [[24, 18, 7], [-12, 16, 11]], legR: [[24, -18, 7], [-12, -16, 11]] });
const A_COVER = W(TOP_A, { at: [-2, 19, 50], yaw: -8, pitch: 54, head: -30, hR: A_WAIST, whL: [62, 24, 46], legR: [[-8, 8, 8], [-42, 20, 11]] });
const B_FIGHT = W(TOP_B, { at: [23, 0, 45], pitch: 86, head: -20, whR: [70, -26, 8] });
const A_DRIVE = W(TOP_A, { at: [-5, 20, 52], pitch: 64, head: -40, hR: A_WAIST, hL: A_ELBOW });

// ---- scrap fail: A turns in and comes up, B sprawls across the shoulders and spins behind
const FACE = O('head', [-2, -8, 2], { name: 'Right forearm across the face' }), OVER = O('spine_03', [0, -6, 12], { name: 'Right arm over the back' });
const A_IN = W(A_PEEL, { at: [4, 14, 21], yaw: 272, pitch: 82, twist: 112, spine: 12, head: -4, whR: [26, -26, 8], hL: O('pelvis', [-4, 12, 8], { name: 'Left hand on the hip' }),
  fpL: -40, wfyL: 60, legL: [[26, 36, 24], [10, 62, 14]], fpR: -40, wfyR: 80, legR: [[30, 34, 9], [22, 66, 10]] });
const B_TURNIN = W(B_HANG, { at: [40, -28, 28], yaw: 180, pitch: 52, twist: 250, spine: 20, head: -16, whR: [8, -40, 52], whL: [16, -8, 40], fpL: -40, fpR: -40, wfyL: 200, wfyR: 190, legL: [[60, -16, 10], [90, -6, 12]], legR: [[62, -42, 26], [92, -46, 13]] });
const A_UP = W(A_IN, { at: [2, 12, 32], yaw: 266, pitch: 80, twist: 16, spine: 10, head: -30, whR: [-22, -46, 8], whL: [22, -44, 8], fpL: -75, fpR: -75, wfyL: 270, wfyR: 270, legL: [[16, 44, 7], [18, 76, 11]], legR: [[-12, 43, 7], [-14, 76, 11]] });
const B_SPRAWL = W(B_TURNIN, { at: [36, -24, 46], yaw: 184, pitch: 66, twist: 352, spine: 14, head: -16, hR: OVER, whL: [-4, -52, 14], fpL: -65, fpR: -65, wfyL: 184, wfyR: 184, legL: [[68, -38, 16], [102, -40, 12], 0.99], legR: [[66, -12, 16], [100, -10, 12], 0.99] });
const A_CIRCLE = W(A_UP, { at: [-6, 8, 40], yaw: 238, pitch: 84, twist: 0, spine: 4, head: -26, whL: [-12, -56, 8], whR: [-58, -26, 8], wfyL: 240, wfyR: 240, legL: [[10, 34, 7], [26, 62, 11]], legR: [[-18, 38, 7], [0, 66, 11]] });
const B_SPIN = W(B_SPRAWL, { at: [26, -26, 44], yaw: 176, pitch: 68, twist: 0, spine: 18, head: -34, head: -22, hR: O('spine_01', [-6, 14, 6], { name: 'Right hand on the far hip' }), whL: [-20, -56, 20],
  fpL: -20, wfyL: 190, legL: [[4, -54, 36], [28, -58, 14]], fpR: -75, wfyR: 165, legR: [[38, -20, 8], [72, -28, 11]] });
const A_SQUARE = W(A_CIRCLE, { at: [-15, 4, 44], yaw: 208, pitch: 86, head: -24, whL: [-60, -42, 8], whR: [-80, 4, 8], wfyL: 215, wfyR: 195, legL: [[-6, -14, 7], [26, 4, 11]], legR: [[-20, 22, 7], [10, 40, 11]] });
const B_AROUND = W(B_SPIN, { at: [14, -24, 49], yaw: 170, pitch: 64, spine: 20, head: -36, hR: WAIST2, hL: ELBOW2, fpL: 0, wfyL: 191, legL: [[-24, -34, 38], [-3, -50, 14]], fpR: -75, wfyR: 154, legR: [[24, -20, 8], [58, -28, 11]] });
const A_BASE = W(A0, { at: [-21, 1, 45], yaw: 188, pitch: 86, head: -24 });
const B_RIDE = W(B0, { at: [8, -20, 53], yaw: 166, pitch: 63, head: -36, hR: WAIST2, hL: ELBOW2 });

export default move({
  id: 'EscapePetersonScrap', name: 'Scramble out of the Peterson hold', side: 'R', from: 'PETERSON_HOLD (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 21, mode: 'mid' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  // A is the held wrestler: the near-fall criteria and the flat shoulders are measured on the export (2026-12-01)
  count: { bottom: 'A', down: 'auto', criteria: 'auto' },
  setup: Base.setup,
  success: [
    [23, null, B_SLIP, { easeB: 'out' }],
    [26, A_SIT1, null],
    [28, null, B_SQUAT],
    [32, A_SIT2, null],
    [34, null, B_RUN],
    [37, A_KNEEL, null],
    [39, null, B_DRAGGED, { easeB: 'out' }],
    [42, A_COVER, null],
    [47, A_DRIVE, B_FIGHT],
    [54, W(TOP_A, { at: [-6, 20, 53], head: -34, hR: A_WAIST, hL: A_ELBOW }), W(TOP_B, { at: [22, 0, 45], head: -26 })],
    [62, OA, OB, { ease: 'out' }],
  ],
  defense: [
    [24, A_IN, null, { easeA: 'out' }],
    [25, null, B_TURNIN],
    [29, A_UP, null],
    [30, null, B_SPRAWL, { easeB: 'out' }],
    [35, A_CIRCLE, null],
    [37, null, B_SPIN],
    [41, A_SQUARE, null],
    [44, null, B_AROUND],
    [48, A_BASE, null],
    [50, null, B_RIDE],
    [57, W(A0, { at: [-22, 0, 45], head: -26 }), W(B0, { at: [7, -20, 53], head: -36, hR: WAIST2, hL: ELBOW2 })],
    [64, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  marks: { setup: [[12, 'Bridge', 'event']], success: [[23, 'Break'], [34, 'Scramble'], [42, 'Control']], defense: [[24, 'Break'], [30, 'Sprawl'], [44, 'Control']] },
});
