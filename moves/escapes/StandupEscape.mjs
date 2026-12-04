// Standup and escape (right): from the bottom A clears the near arm, steps the outside (right) foot up and drives
// the back into B to get to the feet; B rides tight with the hands locked at the waist. Follow-through: A stands,
// takes the hands, thrusts the hips to break the lock, cuts away to the right and turns to face.
// Defense: B stays tight to the hips, steps up under A, lifts him off the mat and returns him to the base.
// Calmed 2026-12-03 (defense only: A no longer sinks below the base and comes back up on landing). Setup and
// follow-through are unchanged: moves/pins/ArmBarLate.mjs plays them with the roles exchanged.
// Calmed again 2026-12-03 (the cut lands the left foot on its place of neutral, so there is no last adjusting step: the
// right foot up, the left foot up and across, the right foot back; ArmBarLate plays the same follow-through).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { W, A0, B0, BOT_A, RIDE_B, LOCK_L, LOCK_R } from './poses.mjs';

// ---- setup
// near arm cleared: the left elbow is pulled in under the chest, weight goes back, right foot starts to step
const A_CLEAR = W(A0, { base: [-20, 0], pel: [0, 0, 49], pitch: 78, spine: 4, head: -24, hL: [40, 10, 26], eL: [-0.8, 0.3, -0.2], wfR: [-6, 20, 22], fpR: -40, kR: [1, -0.5, -0.3] });
const B_CHASE = W(B0, { base: [7, -21], yaw: 168, pel: [0, 0, 57], pitch: 58, spine: 18, head: -36, hL: O('lowerarm_l', [2, -3, 4], { name: 'Left hand slides to the forearm' }) });
// right foot planted, hands come off the mat: the right hand finds the hand at the waist, the left elbow stays tight
const A_STEP = W(A0, { base: [-19, 2], pel: [0, 0, 54], pitch: 62, spine: 8, head: -22, wfR: [-27, 22, 14], fpR: 0, wfyR: 170, kR: [1, -0.4, 0.3],
  hL: [36, 13, 40], eL: [-0.8, 0.3, -0.2], hR: O('hand_r', [-2, 3, 2], { name: 'Right hand on the wrist at the waist' }) });
const B_TIGHT = W(B0, { base: [10, -21], yaw: 172, pel: [0, 0, 59], pitch: 50, spine: 16, head: -34, hL: LOCK_L, hR: LOCK_R });
// boundary: back driven into B's chest, hips under the shoulders, left knee still on the mat
const A_DRIVE = W(A_STEP, { base: [-13, 3], pel: [0, 0, 60], pitch: 40, spine: 14, head: -18, hL: O('hand_l', [-2, -3, 2], { name: 'Left hand on the wrist at the waist' }), eL: null });
const B_RIDE = W(B0, { base: [17, -17], yaw: 176, pel: [0, 0, 60], pitch: 36, spine: 14, head: -26, hL: LOCK_L, hR: LOCK_R });

// ---- follow-through
const A_RISE = W(A_DRIVE, { base: [-15, 2], pel: [0, 0, 72], pitch: 30, spine: 16, head: -16, wfL: [-4, -17, 22], fpL: -35, kL: [1, 0.4, -0.2] });
const A_STAND = W(A_DRIVE, { base: [-17, 1], pel: [0, 0, 81], pitch: 22, spine: 16, head: -18, wfL: [-9, -18, 14], fpL: 0, wfyL: 195, kL: null, kR: null });
const B_STAND = W(B0, { base: [19, -15], yaw: 176, pel: [0, 0, 72], pitch: 26, spine: 12, head: -20, hL: LOCK_L, hR: LOCK_R,
  wfL: [4, -30, 14], wfR: [42, 4, 14], fpR: 0, wfyR: 160, kR: null });
// the lock is broken: hips thrust forward, B's hands are pushed down and apart; A keeps the right wrist
const A_BREAK = W(A_STAND, { base: [-25, 1], pel: [0, 0, 82], pitch: 10, spine: 10, head: -14, hL: [10, 26, 78], eL: [-0.8, 0.5, 0.1] });
const B_BROKE = W(B_STAND, { base: [28, -16], pel: [0, 0, 66], pitch: 36, spine: 18, head: -24, whR: [-26, 18, 84], hL: O('thigh_l', [2, -6, 2], { name: 'Left hand slipping off the hip' }) });
// cut away: the left foot steps across onto its place of neutral, A turns to the right around the held wrist
const A_CUT = W(A_BREAK, { base: [-41, 12], yaw: 110, pel: [0, 0, 78], pitch: 26, spine: 18, stw: -14, head: -22, hyaw: -30, wfL: [-54, 17, 14], wfyL: 130, wfyR: 100, hL: [34, 16, 92], eL: null });
const B_REACH = W(B_STAND, { base: [26, -8], yaw: 176, pel: [0, 0, 68], pitch: 40, spine: 20, head: -26, whR: [-22, 14, 88], hL: [46, 12, 84] });
const A_FACE = W(A_CUT, { base: [-65, 5], yaw: 28, pel: [0, 0, 73], pitch: 30, spine: 22, stw: 0, head: -30, hyaw: 0, wfR: [-82, -14, 14], wfyR: 6, hL: [40, 16, 92], hR: [42, -14, 90] });
const B_BACK = W(B_STAND, { base: [48, -4], yaw: 180, pel: [0, 0, 72], pitch: 32, spine: 24, head: -32, hR: [42, -16, 90], hL: [42, 16, 92], wfR: [84, 17, 14], wfyR: 168, wfL: [20, -26, 20], fpL: -20 });

// ---- defense
// B steps up underneath and locks tight; A gets the feet under him but cannot peel the hands
const A_HALFUP = W(A_DRIVE, { base: [-14, 2], pel: [0, 0, 70], pitch: 34, spine: 16, head: -14, wfL: [-6, -17, 14], fpL: 0, wfyL: 195, kL: null, kR: null });
const B_UNDER = W(B0, { base: [16, -16], yaw: 176, pel: [0, 0, 66], pitch: 26, spine: 12, head: -20, hL: LOCK_L, hR: LOCK_R, wfR: [38, 4, 14], fpR: 0, wfyR: 160, kR: null });
// lifted: A's feet leave the mat, hips turned out over B's thigh
const A_LIFTED = W(A_HALFUP, { base: [-12, 4], pel: [0, 0, 100], pitch: 50, roll: 22, spine: 18, head: -4, fL: [8, 17, 42], fR: [-26, -16, 36], fpL: -30, fpR: -45, kL: [1, 0.3, 0.1], kR: [0.6, -0.3, -0.7] });
const B_LIFT = W(B_UNDER, { base: [18, -14], pel: [0, 0, 82], pitch: 2, spine: 4, head: -10 });
// returned: hands and knees reach for the mat, B's weight follows him down
const A_DOWN = W(A0, { base: [-22, 1], pel: [0, 0, 51], pitch: 86, spine: 4, head: -14, hL: [52, 20, 9], hR: [52, -20, 9], fpL: -40, fpR: -40, wfL: [12, -16, 13], wfR: [12, 16, 13] });
const B_DOWN = W(B_UNDER, { base: [12, -20], yaw: 170, pel: [0, 0, 62], pitch: 54, spine: 20, head: -34 });
const B_LAND = W(B0, { pel: [0, 0, 55], pitch: 62, hL: LOCK_L, hR: LOCK_R });

export default move({
  id: 'StandupEscape', name: 'Standup and escape', side: 'R', from: 'TOP (A bottom)', to: 'NEUTRAL', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 16, mode: 'avg', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, BOT_A, RIDE_B],
    [4, A_CLEAR, B_CHASE, { easeA: 'out' }],
    [8, A_STEP, B_TIGHT],
    [13, A_DRIVE, B_RIDE, { easeA: 'in' }],
  ],
  success: [
    [17, A_RISE, null],
    [21, A_STAND, B_STAND, { ease: 'out' }],
    [27, A_BREAK, B_BROKE, { ease: 'out' }],
    [34, A_CUT, null],
    [35, null, B_REACH],
    [42, A_FACE, B_BACK],
    [50, NA, NB, { ease: 'out' }],
  ],
  defense: [
    [18, A_HALFUP, B_UNDER],
    [24, A_LIFTED, B_LIFT, { ease: 'out' }],
    [31, A_DOWN, B_DOWN, { easeA: 'in' }],
    [36, null, B_LAND],
    [42, BOT_A, RIDE_B, { ease: 'out' }],
  ],
  marks: { success: [[21, 'On the feet'], [27, 'Grip broken'], [34, 'Cut away']], defense: [[24, 'Lift'], [31, 'Return to the mat']] },
});
