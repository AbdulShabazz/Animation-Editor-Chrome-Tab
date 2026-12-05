// Far arm bar (right-hand ride), from the referee's position (folkstyle Top / Down). Mr Shabazz, 2026-12-04: "Create a new
// far-side arm bar turn from both Folkstyle Top / Down and Par Terre" (the Far Arm Bar Series had no entry).
// Setup: A's right arm leaves the waist, reaches over B's back and the far shoulder and hooks the far elbow; the left hand
// stays on the near arm. B feels it and sits back, then the far hand comes off the mat as A pulls the elbow back and B
// sinks onto the far shoulder, the knees still under him (the boundary).
// Success: A pries the far arm up behind B's back and drives across the shoulders; without the far post B tips over the
// far shoulder, toward the bar, onto his own barred arm. A lets the elbow go to B's weight, puts the right hand over the
// top hip and walks round to the head (the left foot, the right foot, then both feet together into the sprawl), the left
// arm going round the head. B comes down flat on the back with the arm folded behind him under A's chest: ARMBAR_FAR,
// where the Far Arm Bar Series starts (its hop-over then plays the near arm bar's ladder).
// Fail: B clamps the far elbow to his ribs, rips it out of the hook, posts the hand again and pushes back up to the base;
// A's right arm goes back round the waist (TOP). The late version for the Pin Series is FarArmBarLate.
import { move, D } from '../../tools/dsl.mjs';
import { M, BAR_R, NEAR, A_FL, A_FR, success, SUCCESS_MARKS, COUNT, A_BACK, A_SETTLE, B_RIP, B_UP, OA, OB } from './poses.mjs';

// A: the right arm reaching over the back, the hand above the far shoulder blade; then hooked on the far elbow
const A_REACH = M(OA, { base: [2, 18], pel: [0, 0, 57], pitch: 60, spine: 18, head: -34, hL: NEAR, hR: [65, -15, 66], eR: [0.2, -0.5, 0.8] }, { fL: A_FL, fR: A_FR });
const A_HOOK = M(OA, { base: [8, 17], pel: [0, 0, 53], pitch: 68, spine: 14, head: -34, hL: NEAR, hR: BAR_R, eR: [0.2, -0.6, 0.8] }, { fL: A_FL, fR: A_FR });
// boundary: the chest heavy on B's shoulders, the far elbow pulled back off the mat
export const A0 = M(OA, { base: [12, 18], pel: [0, 0, 50], pitch: 72, spine: 12, head: -34, hL: NEAR, hR: BAR_R, eR: [0.2, -0.6, 0.8] }, { fL: A_FL, fR: A_FR });
// B: sits back and lifts the head; the far elbow pulled off the mat; sunk onto the far shoulder, the knees still under
const B_FEEL = D(OB, { pel: [-4, 0, 44], pitch: 84, spine: -6, head: -40, hyaw: 6 });
const B_PULL = D(OB, { pel: [-2, 0, 44], pitch: 90, twist: 4, spine: -4, head: -36, hyaw: 10, hR: [56, -24, 14], eR: [-0.6, -0.8, 0.4] });
export const B0 = D(OB, { pel: [2, 0, 44], pitch: 97, twist: 12, spine: -2, head: -28, hyaw: 18, hL: [60, 26, 9], eL: [-0.5, 0.8, 0.1], hR: [40, -24, 18], eR: [-0.6, -0.8, 0.6] });
// Success: the far shoulder goes to the mat, the arm is pried up behind the back, the knees start to slide back
const B_DOWN = D(OB, { pel: [6, 0, 30], pitch: 96, twist: 22, spine: -2, head: -14, hyaw: 24, hL: [56, 28, 10], eL: [-0.5, 0.8, 0.2], hR: [24, -12, 30], eR: [-0.3, -1, 0.3],
  fL: [-48, 22, 12], fR: [-66, -18, 12], kL: [0.5, 0.4, -0.8], kR: [0.3, 0.35, -0.9] });
// the top (left) leg stays bent under him a little longer, clear of A's right knee behind it
const T25_LEGS = { fL: [-58, 18, 14], kL: [0.5, 0.6, -0.6] };

export const SETUP = [
  [0, OA, OB],
  [4, A_REACH, null, { ease: 'out' }],
  [6, null, B_FEEL],
  [10, A_HOOK, null],
  [12, null, B_PULL],
  [16, A0, B0, { easeA: 'in' }],
];
// Fail: B rips the arm out of the hook and pushes back up to the base (FarArmBarLate goes on from here into the stand-up)
export const EARLY_FAIL = [
  // A starts to drive, but B clamps the elbow to the ribs and rips it out of the hook; the hand reaches to post again
  [19, M(A0, { pel: [0, 0, 52], pitch: 70, head: -36 }, { fL: A_FL, fR: A_FR }), null, { ease: 'out' }],
  [20, null, B_RIP(B0, { pel: [0, 0, 44], pitch: 92, twist: 6 })],
  // the hand is posted wide and B pushes back up to the base; A's right arm goes back round the waist
  [23, null, B_UP, { easeB: 'out' }],
  [24, A_BACK(A0, 0.5), null],
];

export default move({
  id: 'FarArmBar', name: 'Far arm bar', side: 'R', from: 'TOP', to: 'ARMBAR_FAR', failTo: 'TOP', actor: 'A',
  count: COUNT,
  calm: { keep: [24, 28] },   // B's keys of the roll (tipped 25 and 60 degrees): the bottom knee stays off the mat
  setup: SETUP,
  success: success(A0, B_DOWN, T25_LEGS),
  defense: [
    ...EARLY_FAIL,
    // A settles into the ride again
    [30, A_SETTLE, null],
    [38, OA, OB, { ease: 'inout', reseat: true }],
  ],
  marks: { success: SUCCESS_MARKS, defense: [[20, 'Arm free'], [23, 'Base']] },
});
