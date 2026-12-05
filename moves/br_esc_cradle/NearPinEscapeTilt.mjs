// Tilt escape of the Near-Pin series (right; same setup as EscapeTilt). Both outcomes lead to Top / Down, so the winner
// ends on top.
// Success (A wins): B gets sloppy. He throws himself back to tilt A again, his hand slips off the wrist and he falls
// back alone; he sits up in a hurry and reaches across for the wrist. A is already sitting up, turned in on him: he
// catches the reaching arm at wrist and elbow and drags it across his chest. B is pulled forward across A's shins onto
// his hands and has to let the thigh go to post; A hooks the armpit, comes up on the knee behind him and covers the
// hips (TOP, A on top), and both settle into the ride. A clean arm-drag reversal, no leg chase.
// Fail (B wins): the follow-through of EscapeTilt, reused: A gets off the back and turns the hips down, but B comes
// up to the knees and stays on top (TOP, A underneath).
// Calmed 2026-12-03 (Success: the ride settles in one key and holds; no head and hip bobbing of both on the base).
import { move } from '../../tools/dsl.mjs';
import Base from './EscapeTilt.mjs';
import { X, plant, O, TILT_HELD, TOP_A, DOWN_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const [, A_LOAD, B_HANG] = Base.setup[Base.setup.length - 1];
const A_TOP = plant(TOP_A), B_DOWN = plant(DOWN_B);
const THIGH = TILT_HELD[1].hR;                                                     // B's hook around the thigh: one grip from frame 0

// ---- grips
const CATCH = O('hand_l', [0, 3, -2], { name: 'Left hand catches the slipping wrist' });
const ELBOW = O('lowerarm_l', [0, 3, 3], { name: 'Right hand on the elbow' });
const ARMPIT = O('upperarm_l', [2, 4, -4], { name: 'Left arm hooks the armpit' });
const ON_BACK = O('spine_03', [-4, -6, 10], { name: 'Right hand on the back' });
const OVER_BACK = O('spine_02', [2, -6, 10], { name: 'Right arm over the back' });
const T_WAIST = O('spine_01', [8, -13, -7], { name: 'Right arm around the waist' });
const T_ARM = O('upperarm_l', [4, 2, -13], { name: 'Left hand on the arm' });

// ---- B's mistake: he throws himself back to tilt again, the hand slides off the wrist and he falls back alone,
// arm in the air, with only the thigh still hooked
const B_SLOPPY = X(B_HANG, { at: [10, -41, 18], pitch: -12, spine: 20, head: 8, whL: [-22, -28, 80], eL: null, hR: THIGH });
// A is not tilted with him: the freed hand goes to the mat, the hooked leg is yanked up
const A_FREE = X(A_LOAD, { at: [1, 0, 33], twist: -108, spine: 20, head: -4, hyaw: 20, whL: [-42, 24, 20], whR: [-30, -6, 58], wfR: [46, -18, 56] });
// B sits up in a hurry and reaches across for the wrist again
const B_REGRAB = X(B_SLOPPY, { at: [11, -37, 20], yaw: 96, pitch: 34, spine: 30, head: -8, whL: [-4, 22, 50], weL: [-0.5, -0.5, 1], hR: THIGH });
// A is already sitting up, turned in on him: he catches the reaching arm at wrist and elbow
const A_SITIN = X(A_FREE, { yaw: -8, pitch: -52, twist: 36, at: [-3, 6, 27], spine: 30, head: -10, hyaw: -30, hL: CATCH, hR: ELBOW, wfR: [68, 4, 18], wkR: [0, 0, 1], wfyR: 10, fpR: 20, wfL: [68, 24, 14],
  wkL: [0, 0.2, 1], wfyL: 10, fpL: 20 });
const B_PULLED = X(B_REGRAB, { at: [14, -32, 27], yaw: 74, pitch: 50, spine: 26, head: -16, whL: [10, 36, 44], weL: [-0.5, -0.5, 1], whR: [46, -8, 36], eR: null, wfR: [8, 8, 12], wfL: [-28, 2, 12],
  wkL: [-0.9, -0.3, 0.5] });
// the drag: the arm goes through, B falls across A's shins onto his right hand; A hooks the armpit and leans onto the back
const A_DRAG = X(A_SITIN, { yaw: -20, pitch: 0, twist: 10, at: [-8, 9, 23], spine: 34, head: -24, hyaw: -20, hL: ARMPIT, hR: ON_BACK, wfR: [64, 4, 16], wfL: [64, 26, 14] });
const B_OVER = X(B_PULLED, { at: [18, -26, 36], yaw: 58, pitch: 62, spine: 20, head: -20, whL: [44, 38, 22], weL: [-0.3, 0.6, 1], whR: [58, -12, 9], wfR: [0, -6, 12], wkR: [1, 0.3, -0.6], fpR: -50, wfyR: 40,
  wfL: [-32, -2, 12], wkL: [-0.5, -0.8, 0.5] });
// both legs are drawn back from under him: A is up on the right knee behind B, arm over the back
const A_KNEEL = X(A_DRAG, { yaw: -12, pitch: 26, twist: 0, at: [-12, 18, 37], spine: 30, head: -28, hyaw: -10, wfR: [-34, 20, 12], wkR: [1, 0, -0.75], fpR: -70, wfyR: 0, wfL: [12, 48, 14], wkL: [0.6, 0.5, 0.6],
  fpL: 0, hL: ARMPIT, hR: OVER_BACK });
const B_HANDS = X(B_DOWN, { at: [19, -12, 38], yaw: 30, pitch: 82, spine: 10, head: -22, whL: [64, 24, 9], whR: [74, -20, 9], wfR: [-10, -14, 11], wfL: [-22, 10, 11], wkL: [0.6, -0.7, 0], wkR: [1, -0.1, -0.8] });
// behind: right arm around the waist, B turns away to all fours
const A_SPIN = X(A_TOP, { at: [-9, 28, 48], yaw: -18, pitch: 54, spine: 22, head: -34, wfR: [-38, 36, 12], wfL: [12, 56, 14], hR: T_WAIST, hL: [40, 22, 40] });
const B_TURTLE1 = X(B_DOWN, { at: [20, -5, 42], yaw: 12, pitch: 85, spine: 2, head: -26, whL: [78, 26, 8], whR: [84, -16, 8], wfL: [-16, 16, 11], wfR: [-14, -16, 11] });
const A_COVER = X(A_TOP, { at: [-8, 27, 51], pitch: 65, hR: T_WAIST, hL: T_ARM, wfR: [-42, 33, 11], wfL: [8, 54, 14] });

export default liftToes(move({
  id: 'NearPinEscapeTilt', name: 'Tilt escape (near-pin series)', side: 'R', from: 'TILT_HOLD (A held)', to: 'TOP', failTo: 'TOP (A bottom)', actor: 'A',
  // A is the held wrestler: the near-fall criteria and the flat shoulders are measured on the export (2026-12-01)
  count: { bottom: 'A', down: 'auto', criteria: 'auto' },
  calm: { keep: [50] },   // the Fail is EscapeTilt's Success: the same key kept as there (2026-12-03)
  setup: Base.setup,
  success: [
    [24, A_FREE, B_SLOPPY, { ease: 'out' }],
    [29, null, B_REGRAB, { ease: 'in' }],
    [30, A_SITIN, null, { ease: 'out' }],
    [34, null, B_PULLED],
    [35, A_DRAG, null, { ease: 'out' }],
    [38, null, B_OVER],
    [41, A_KNEEL, null],
    [43, null, B_HANDS],
    [48, A_SPIN, null],
    [49, null, B_TURTLE1],
    [55, A_COVER, null],
    // both settle into the ride (the position's own grips) and hold it
    [63, TOP_A, DOWN_B, { ease: 'inout' }],
    [76, TOP_A, DOWN_B, { ease: 'out' }],
  ],
  defense: Base.success,
  marks: { success: [[24, 'Grip slips'], [35, 'Arm drag'], [48, 'Behind'], [55, 'Control']], defense: Base.marks.success },
}), { keep: [Base] });
