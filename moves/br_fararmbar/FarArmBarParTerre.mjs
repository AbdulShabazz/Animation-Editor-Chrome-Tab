// Far arm bar (right) from par terre. Mr Shabazz, 2026-12-04: "Create a new far-side arm bar turn from both Folkstyle
// Top / Down and Par Terre". The turn of FarArmBar from the par terre position (PARTERRE: B flat and defensive, A behind
// him covering the hips).
// Setup: A lets go of the hips and comes up off the knees onto B's left side in one move (the right knee swings round
// behind B's feet, the left foot steps up beside the waist: the plants of the referee's position); the right arm reaches
// over B's back and the far shoulder and hooks the far elbow, the left hand takes the near elbow. B stays flat, lifts the
// head and pulls the elbows in; the far elbow is pried off the mat (the boundary).
// Success: as FarArmBar. A pries the far arm up behind B's back and drives across the shoulders; B's face goes to the mat
// and he rolls over the far shoulder, toward the bar, onto his own barred arm, and comes down flat on the back with the arm
// folded behind him under A's chest, A chest to chest from B's right side: ARMBAR_FAR, where the Far Arm Bar Series starts.
// Fail: B rips the far arm out of the hook and posts it, pushes up, brings the knees under him and builds to the base; A's
// right arm goes round the waist (TOP). The late version for the Par Terre Series is FarArmBarParTerreLate.
import { move, D, O } from '../../tools/dsl.mjs';
import { PT_A, PT_B } from '../parterre/poses.mjs';
import { M, step, BAR_R, A_FL, A_FR, success, SUCCESS_MARKS, COUNT, A_BACK, A_SETTLE, B_RIP, B_UP, OA, OB, KB } from './poses.mjs';

// A's knees in the par terre position (pair space)
const PT_FL = [-53.6, 50, 12], PT_FR = [-58.2, -37.9, 12];
const NEAR_EL = O('lowerarm_l', [2, 0, 6], { name: 'Left hand on the near elbow' });
// A comes off the knees: the hands leave the hips, the right arm reaching over B's back, the feet on the way to the side
const A_UP = M(OA, { base: [-6, 12], yaw: -10, pel: [0, 0, 47], pitch: 64, spine: 16, head: -30, hL: [44, 6, 30], eL: [0.2, 0.6, -0.4], hR: [58, -20, 44], eR: [0.2, -0.6, 0.6] },
  { fL: step(PT_FL, A_FL, 8, 0.6), fR: step(PT_FR, A_FR, 12, 0.6) });
// on B's left side: the right arm over the far shoulder, hooked on the far elbow; the left hand on the near elbow
const A_HOOK = M(OA, { base: [6, 16], pel: [0, 0, 49], pitch: 72, spine: 14, head: -32, hL: NEAR_EL, hR: BAR_R, eR: [0.2, -0.6, 0.8] }, { fL: A_FL, fR: A_FR });
// boundary: chest on the shoulder blades, the far elbow pried off the mat
export const A0 = M(OA, { base: [12, 16], pel: [0, 0, 47], pitch: 76, spine: 12, head: -34, hL: NEAR_EL, hR: BAR_R, eR: [0.2, -0.6, 0.8] }, { fL: A_FL, fR: A_FR });
// B: the head up, the elbows in; the far elbow pulled tight to the ribs; then pried off the mat
const B_FEEL = D(PT_B, { head: -36, hyaw: 10 });
const B_TIGHT = D(PT_B, { head: -30, hyaw: 16, hR: [64, -20, 10], eR: [-0.4, -0.9, 0.1] });
export const B0 = D(PT_B, { head: -22, hyaw: 16, hR: [38, -26, 18], eR: [-0.5, -0.7, 0.8] });
// Success: the face goes to the mat, the far arm is pried up behind the back
const B_DOWN = D(PT_B, { pel: [0, 0, 17], spine: 2, head: -8, hyaw: 20, hL: [66, 26, 9], eL: [-0.4, 0.9, 0.1], hR: [22, -10, 31], eR: [-0.3, -1, 0.3] });

export const SETUP = [
  [0, PT_A, PT_B],
  [5, A_UP, null, { ease: 'out' }],
  [6, null, B_FEEL],
  [10, A_HOOK, null],
  [12, null, B_TIGHT],
  [16, A0, B0, { easeA: 'in' }],
];
// Fail: B rips the far arm out and posts it, pushes up and brings the knees under (FarArmBarParTerreLate goes on from here)
export const EARLY_FAIL = [
  [19, M(A0, { pel: [0, 0, 47], pitch: 72, head: -36 }, { fL: A_FL, fR: A_FR }), null, { ease: 'out' }],
  [20, null, B_RIP(B0, { twist: 8, pel: [0, 0, 17], hR: [56, -34, 9], eR: [-0.3, -1, 0.3] })],
  [23, null, D(KB, { twist: 2, pel: [-4, 0, 34], pitch: 82, spine: 4, head: -32, hyaw: 4, hL: [48, 22, 12], eL: [-1, 0.5, 0.2], hR: [54, -26, 10], eR: [-0.6, -1, 0.2],
    fL: [-54, 22, 18], fR: [-52, -24, 18], fpL: -75, fpR: -75, kL: [1, 0.3, -0.2], kR: [1, -0.3, -0.2] }), { easeB: 'out' }],
  [24, A_BACK(A0, 0.5), null],
];

export default move({
  id: 'FarArmBarParTerre', name: 'Far arm bar from par terre', side: 'R', from: 'PARTERRE', to: 'ARMBAR_FAR', failTo: 'TOP', actor: 'A',
  count: COUNT,
  calm: { keep: [24, 28] },   // B's keys of the roll (tipped 25 and 60 degrees): the bottom knee stays off the mat
  setup: SETUP,
  success: success(A0, B_DOWN),
  defense: [
    ...EARLY_FAIL,
    // up on the base, the hips sitting back into A; A settles into the ride
    [28, null, B_UP, { easeB: 'out' }],
    [30, A_SETTLE, null],
    [38, OA, OB, { ease: 'inout', reseat: true }],
  ],
  marks: { success: SUCCESS_MARKS, defense: [[20, 'Arm free'], [28, 'Base']] },
});
