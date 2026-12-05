// Escape from the tilt (right). A lies across B's lap on the left shoulder, chest up and away, head toward -x; B sits
// behind him with the left hand on A's left wrist and the right arm hooked around the top thigh.
// Setup: A gets the free hand on the grip, kicks, is tilted back and turns the hips down again, dragging the wrist to the hip.
// Follow-through: the wrist rips free, A posts it on the mat, kicks the leg out of the hook and turns the hips down away
// from B; B comes up to the knees and covers, A builds the base underneath (TOP, A underneath: the reversal series).
// Defense: B keeps the wrist, lifts the thigh and leans back: A is rocked onto the shoulder again (the hold).
// Calmed 2026-12-03 (Success: one settle key into the base, then a hold; no head and hip bobbing on the base.
// The setup and the Fail stay as written: br_holdfall's Escape*Pin wrappers reuse them, and their near-fall timing rests on the bridges.)
import { move } from '../../tools/dsl.mjs';
import { X, plant, O, TILT_HELD, BOT_A, RIDE_B } from './poses.mjs';

const A0 = plant(TILT_HELD[0]), B0 = plant(TILT_HELD[1]);
const A_END = plant(BOT_A), B_END = plant(RIDE_B);
const THIGH = TILT_HELD[1].hR;                                                     // B's hook around the thigh: one grip from frame 0

// ---- grips
const PEEL = O('hand_l', [2, 3, 3], { name: 'Right hand on the gripping hand' });
const WAIST = O('spine_01', [-2, -6, 13], { name: 'Right arm over the hips' });
const WAIST1 = O('spine_01', [-10, 13, -5], { name: 'Right arm around the waist' });
const WAIST2 = O('spine_01', [-8, 13, -7], { name: 'Right arm around the waist' });
const ARM = O('upperarm_l', [-3, -2, -11], { name: 'Left hand on the arm' });   // 2 cm up the arm: in reach of the female arm as A comes up (L10, 2026-12-04)
const CHEST = O('upperarm_r', [0, -6, 4], { name: 'Left hand on the top shoulder' });

// ---- setup
// the free hand comes to the grip, the hips turn down a little; B leans back and tilts him again
const A_PEEL = X(A0, { at: [2, -4, 35], twist: -128, spine: 18, head: 6, hyaw: 0, hR: PEEL, whL: [-27, 6, 46], wfR: [58, 6, 36] });
const B_LEAN = X(B0, { at: [10, -41, 18], pitch: 7, spine: 28, head: -14 });
const A_TILTED = X(A_PEEL, { at: [2, -7, 36], twist: -147, spine: 12, head: 14, hyaw: 20, whL: [-22, 2, 50], wfR: [52, 0, 48], wfL: [66, 14, 18] });
const B_SQZ = X(B0, { at: [10, -40, 18], pitch: 12, spine: 32, head: -8 });
// boundary: hips turned down hard, the wrist dragged to the hip, B pulled forward
const A_LOAD = X(A_PEEL, { at: [1, -2, 34], twist: -116, spine: 20, head: 0, hyaw: -10, whL: [-30, 11, 42], wfL: [66, 16, 12], wfR: [58, 10, 34] });
const B_HANG = X(B0, { at: [10, -38, 19], pitch: 22, spine: 32, head: -4 });

// ---- follow-through
const A_FREE = X(A_LOAD, { at: [0, 2, 33], twist: -100, pitch: 84, spine: 16, head: -6, whL: [-48, 28, 22], whR: [-40, 8, 50], wfR: [62, 14, 36] });
const B_GRAB = X(B0, { at: [10, -38, 20], pitch: 27, spine: 30, head: -6, whL: [-24, 0, 50], eL: null, wfR: [16, 8, 12] });
// the hand is posted, the hips turn down and slide off the lap, the leg kicks out of the hook
const A_POST = X(A_FREE, { at: [-4, 8, 30], twist: -68, pitch: 86, spine: 10, head: -14, whL: [-50, 28, 9], weL: [-0.3, 0, 1], whR: [-46, 22, 30], wfR: [68, 26, 22], wkR: [0, 0.6, -0.5], wfyR: 120, wfL: [62, 8, 11], wkL: [0.3, 1, -0.1] });
const B_UP1 = X(B_GRAB, { at: [9, -34, 30], yaw: 112, pitch: 42, spine: 26, head: -20, hR: WAIST, hL: CHEST, wfR: [30, -12, 12], wkR: [1, 0.2, -0.8], fpR: -40, wfyR: 60, wfL: [-30, -4, 12], wkL: [-1, 0, 0.3], wfyL: 160 });
// chest down, hands under the shoulders
const A_BELLY = X(A_POST, { at: [-12, 8, 27], twist: -28, pitch: 88, spine: 4, head: -18, whL: [-80, -12, 9], whR: [-64, 30, 9], wfL: [56, -2, 11], wfR: [58, 26, 11], fpL: -75, fpR: -75, wfyL: 180, wfyR: 170,
  wkL: [0, -0.2, -1], wkR: [0, 0.2, -1], weL: [0.3, -1, 0.3], weR: [0.4, 1, 0.2] });
const B_UP2 = X(B_UP1, { at: [9, -31, 42], yaw: 132, pitch: 58, spine: 22, head: -30, hR: WAIST, whL: [-36, -30, 30], wfR: [46, -24, 11], fpR: -70, wkR: [-0.2, 0.2, -1], wfyR: 140, wfL: [-22, -30, 14], fpL: 0, wkL: [-0.8, -0.2, 0.6],
  wfyL: 170 });
const A_FOURS = X(A_END, { at: [-18, 4, 36], pitch: 87, twist: -8, head: -24, whL: [-78, -20, 8], whR: [-76, 24, 8], wfL: [38, -12, 11], wfR: [40, 18, 11] });
const B_ON = X(B_END, { at: [6, -25, 49], yaw: 152, pitch: 62, hR: WAIST1, hL: ARM, wfL: [-10, -44, 14], wfR: [42, -20, 11] });
const A_UP = X(A_END, { at: [-21, 1, 43], pitch: 86, head: -26, wfL: [20, -16, 11], wfR: [20, 16, 11] });
const B_RIDE1 = X(B_END, { at: [6, -21, 53], yaw: 162, pitch: 62, hR: WAIST1, hL: ARM });
const A_BACK = X(A_END, { at: [-19, 0, 45], pitch: 86, spine: -4, head: -40 });
const B_RIDE2 = X(B_END, { at: [7, -21, 55], pitch: 60, hR: WAIST2, hL: ARM });
const A_SET = X(A_END, { at: [-23, 0, 45], pitch: 85, head: -26 });
const B_SET = X(B_END, { at: [6, -20, 53], pitch: 63, hR: WAIST2, hL: ARM });
const A_READY = X(A_END, { at: [-22, 0, 44], pitch: 86, head: -22 });
const B_READY = X(B_END, { at: [6, -20, 55], pitch: 61, hR: WAIST2, hL: ARM });

// ---- defense
// A drags the wrist out to arm's length but B's hand stays on it; B lifts the thigh and leans back
const A_PULL = X(A_LOAD, { at: [1, 0, 34], twist: -106, spine: 20, head: -4, whL: [-38, 16, 38], wfR: [58, 12, 36] });
const B_KEEP = X(B0, { at: [10, -39, 19], pitch: 18, spine: 30, head: -6 });
const A_ROCKED = X(A_PEEL, { at: [2, -8, 37], twist: -148, spine: 12, head: 14, hyaw: 20, whL: [-22, 2, 50], wfR: [48, -4, 60], wfL: [64, 14, 20] });
const B_BACK = X(B0, { at: [10, -42, 18], pitch: 2, spine: 26, head: -16 });
// fully tilted: the back is exposed, the free leg kicks for the mat
const A_EXPOSED = X(A_ROCKED, { at: [2, -9, 37], twist: -158, spine: 8, head: 18, wfR: [46, -6, 62], wfL: [58, 18, 30] });
const B_SIT = X(B0, { at: [10, -42, 18], pitch: 5, spine: 28, head: -12 });
const A_FIGHT = X(A_PEEL, { at: [2, -5, 36], twist: -134, spine: 16, head: 8, hyaw: 10, whL: [-25, 5, 47], wfR: [54, 2, 44], wfL: [68, 12, 12] });
const B_UPRIGHT = X(B0, { at: [10, -40, 18], pitch: 16, spine: 31, head: -8 });
const A_AGAIN = X(A_PEEL, { at: [1, -3, 35], twist: -124, spine: 18, head: 2, hyaw: 0, whL: [-28, 8, 44], wfR: [58, 6, 36] });
const B_PULLS = X(B0, { at: [10, -41, 18], pitch: 9, spine: 28, head: -12 });
const A_SPENT = X(A_PEEL, { at: [2, -6, 35], twist: -142, spine: 14, head: 12, hyaw: 18, whL: [-24, 4, 48], wfR: [56, 2, 41] });

export default move({
  id: 'EscapeTilt', name: 'Escape from the tilt', side: 'R', from: 'TILT_HOLD (A held)', to: 'TOP (A bottom)', failTo: 'TILT_HOLD (A held)', actor: 'A',
  calm: { keep: [50] },   // A_UP stays a key, so the turn to the base follows the path it had before the settle was calmed (2026-12-03)
  setup: [
    [0, TILT_HELD[0], TILT_HELD[1]],
    [5, A_PEEL, null, { ease: 'out' }],
    [7, null, B_LEAN],
    [11, A_TILTED, null],
    [13, null, B_SQZ],
    [20, A_LOAD, B_HANG, { easeA: 'in' }],
  ],
  success: [
    [24, A_FREE, null, { ease: 'out' }],
    [25, null, B_GRAB, { ease: 'out' }],
    [29, A_POST, null],
    [31, null, B_UP1],
    [35, A_BELLY, null],
    [37, null, B_UP2],
    [43, A_FOURS, null],
    [44, null, B_ON],
    [50, A_UP, null],
    [51, null, B_RIDE1],
    // both settle into the position (its own grips) and hold it
    [57, BOT_A, RIDE_B, { ease: 'inout' }],
    [76, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  defense: [
    [23, A_PULL, null, { ease: 'out' }],
    [24, null, B_KEEP, { ease: 'out' }],
    [29, A_ROCKED, null],
    [30, null, B_BACK],
    [36, A_EXPOSED, null],
    [38, null, B_SIT],
    [44, A_FIGHT, null],
    [46, null, B_UPRIGHT],
    [52, A_AGAIN, null],
    [54, null, B_PULLS],
    [60, A_SPENT, null],
    [62, null, B_SQZ],
    [68, TILT_HELD[0], TILT_HELD[1], { ease: 'out' }],
  ],
  marks: { success: [[24, 'Break'], [29, 'Post'], [43, 'Base'], [57, 'Escape']], defense: [[23, 'Wrist pulled'], [29, 'Tilt'], [36, 'Exposure']] },
});
