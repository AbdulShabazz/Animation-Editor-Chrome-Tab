// Sit out and roll (right): A sits out to the hips; B follows and reaches the right arm over A's right shoulder to
// drag him back, and A clamps that arm to his chest with both hands. Follow-through: A drops the right shoulder and
// rolls through to the right under B, who is pulled over the top onto his back; A turns in chest to chest and B, who
// lands with the near shoulder still turned up, is pressed flat once (near fall).
// Defense: B posts the free left hand wide and sprawls the hips back, the roll stalls on A's shoulder and B covers.
// Calmed 2026-12-03 (no bridge after B lands and no rise of A's hips with it: B keeps a shoulder up and is pressed flat
// in one motion, his feet planted where NEARFALL has them; A's hips do not rise as he sits through; in the defense B's
// feet come back from the sprawl in one step each, without the shuffle on the cover).
import { move, D, O } from '../../tools/dsl.mjs';
import { PA, PB } from '../../tools/poses_base.mjs';
import { W, A0, B0, BOT_A, RIDE_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const WAIST = O('spine_01', [-8, 13, -8]), ELBOW = O('upperarm_l', [-4, -2, -14]);
const OVER = O('upperarm_r', [-9, -3, -6], { name: 'Right arm over the shoulder' });
const CLAMP_R = O('hand_r', [0, 2, 2], { name: 'Right hand clamps the wrist' }), CLAMP_L = O('lowerarm_r', [-2, -2, 2], { name: 'Left hand clamps the forearm' });

// ---- setup
const A_POST = W(A0, { base: [-23, 1], pel: [0, 0, 51], pitch: 88, spine: 8, head: -18, fpL: -40, fpR: -40, wfL: [14, -16, 13], wfR: [14, 16, 13], kL: [1, 0.3, -0.5], kR: [1, -0.3, -0.5] });
const B_DRIVE = W(B0, { base: [4, -21], pel: [0, 0, 58], pitch: 60, spine: 18, head: -36, hR: WAIST, hL: ELBOW });
// the right leg shoots through, the hips drop
const A_KICK = W(A0, { base: [-28, 8], pel: [0, 0, 32], pitch: 58, roll: -8, spine: 14, head: -14, whR: [-72, 30, 8], hL: [34, 16, 30],
  wfR: [-70, 24, 17], fpR: 15, wfyR: 185, kR: [1, -0.2, 0.6], wfL: [-22, -22, 16], fpL: -20, kL: [0.6, 0.6, 0.6] });
const B_FOLLOW = W(B0, { base: [5, -15], yaw: 172, pel: [0, 0, 55], pitch: 54, spine: 18, head: -34, hR: O('spine_02', [-10, 12, 0], { name: 'Right arm slides up the chest' }), hL: [44, 22, 44], wfL: [-12, -40, 14] });
// boundary: seated with the feet in front; B's right arm is over the right shoulder and clamped to the chest
const A_SIT = W(A0, { base: [-34, 16], yaw: 176, pel: [0, 0, 19], pitch: -4, spine: 30, head: -8, hR: CLAMP_R, hL: CLAMP_L, wfL: [-84, -6, 14], wfR: [-88, 30, 14], fpL: 10, fpR: 10, wfyL: 185, wfyR: 175,
  kL: [0.4, 0.3, 1], kR: [0.4, -0.3, 1] });
const B_SIT = W(B_FOLLOW, { base: [12, 2], yaw: 178, pel: [0, 0, 52], pitch: 40, spine: 16, head: -26, hR: OVER, eR: [0, -1, 0.5], hL: O('spine_02', [-10, -14, -2], { name: 'Left hand on the ribs' }), wfR: [48, 2, 11], wfL: [-8, -34, 14] });

// ---- follow-through
// the right shoulder drops back to the mat; B's weight comes over the top on the trapped arm
const A_BACK = W(A_SIT, { base: [-26, 24], yaw: 45, pel: [0, 0, 20], pitch: 78, twist: 150, spine: 20, head: 14, wfL: [-66, -2, 34], wfR: [-72, 20, 26], fpL: -20, fpR: -20, wfyL: 225, wfyR: 225, kL: [-0.4, 0.2, 1], kR: [-0.4, -0.2, 1] });
const B_OVER1 = D(B0, { base: [6, -14], yaw: 110, pel: [0, 0, 55], pitch: 68, twist: 36, spine: 16, head: -14, hyaw: 0, hR: OVER, eR: [0, -1, 0.5], hL: [34, 22, 42], fL: [-40, 18, 12], fR: [-40, -14, 12], fpL: -70, fpR: -70, fyL: 12, fyR: -12,
  kL: [1, 0.3, -0.6], kR: [1, -0.3, -0.6] });
// A is through underneath and on his right side; B goes over the shoulder onto his back
const A_SIDE = W(A_BACK, { base: [4, 58], yaw: 10, pel: [0, 0, 20], pitch: 84, twist: 80, spine: 14, head: 8, wfL: [-68, 56, 22], wfR: [-62, 38, 14], fpL: -30, fpR: -30, wfyL: 190, wfyR: 190, kL: [-0.3, 1, 0.3], kR: [-0.3, 1, 0] });
const B_OVER2 = D(B0, { base: [2, -4], yaw: 42, pel: [0, 0, 28], pitch: 80, twist: 120, spine: 8, head: 4, hyaw: 0, hR: OVER, hL: [44, 30, 34], fL: [-44, -8, 22], fR: [-40, 18, 14], fpL: 0, fpR: 0, fyL: 12, fyR: -12, kL: null, kR: null });
// A comes up on the right elbow and the knees and swings the chest across
const A_CROSS = D(PA, { base: [18, 64], yaw: -34, pel: [0, 0, 38], pitch: 66, twist: 36, spine: 12, head: -20, hL: CLAMP_L, hR: CLAMP_R, fL: [-56, 22, 13], fR: [-52, -24, 13], fpL: -50, fpR: -50 });
// A turns in on top, chest across the chest
const A_TOP1 = D(PA, { base: [31, 62], yaw: -72, pel: [0, 0, 33], pitch: 76, twist: 14, spine: 12, head: -24 });
// B lands on his back where NEARFALL has him, the near shoulder still turned up off the mat (not flat until the end)
const B_BACK1 = D(PB, { pel: [0, 0, 18], pitch: 86, twist: 160 });

// ---- defense
// B posts the left hand wide past A's shoulder and sprawls the hips back; the roll has nothing to pull over
const A_TRY = W(A_SIT, { base: [-35, 21], yaw: 128, pel: [0, 0, 21], pitch: 22, twist: 168, spine: 28, head: 2, wfL: [-76, 0, 22], wfR: [-80, 24, 16], fpL: 0, fpR: 0, wfyL: 215, wfyR: 215 });
const B_POST = W(B_SIT, { base: [18, -4], yaw: 170, pel: [0, 0, 42], pitch: 70, spine: 14, head: -30, hyaw: 0, hR: OVER, whL: [-34, -34, 9], wfL: [36, -44, 12], fpL: -60, kL: [0.5, 0.6, -0.7], wfR: [60, 0, 12], fpR: -60,
  kR: [0.5, -0.2, -0.9] });
// the arm is ripped free; A is left on the hip and B comes back onto the hips
const A_STUCK = W(A_SIT, { base: [-32, 16], yaw: 150, pel: [0, 0, 22], pitch: 34, roll: 14, spine: 22, head: -10, hR: [34, -22, 14], hL: [36, 14, 30], wfL: [-70, -4, 14], wfR: [-74, 28, 13], fpL: 0, fpR: 0 });
const B_FREE = W(B_SIT, { base: [10, -14], yaw: 168, pel: [0, 0, 52], pitch: 60, spine: 20, head: -34, hyaw: 0, hR: O('spine_01', [-6, 10, 4], { name: 'Right arm over the hips' }), hL: [48, 22, 34], wfL: [-7, -48, 14], wfR: [42, -25, 11] });
const A_REBASE = W(A0, { base: [-26, 4], yaw: 178, pel: [0, 0, 40], pitch: 80, spine: 4, head: -22, wfL: [10, -16, 12], wfR: [10, 16, 12] });
const B_COVER = W(B0, { base: [4, -19], pel: [0, 0, 57], pitch: 60, hR: WAIST, hL: ELBOW });

export default liftToes(move({
  id: 'SitRoll', name: 'Sit out and roll', side: 'R', from: 'TOP (A bottom)', to: 'NEARFALL', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 14, mode: 'mid', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, BOT_A, RIDE_B],
    [3, A_POST, B_DRIVE, { easeA: 'out' }],
    [7, A_KICK, B_FOLLOW],
    [12, A_SIT, B_SIT, { easeA: 'out' }],
  ],
  success: [
    [17, A_BACK, B_OVER1, { easeB: 'in' }],
    [22, A_SIDE, B_OVER2],
    [25, A_CROSS, null],
    [28, A_TOP1, B_BACK1, { easeB: 'out' }],
    [43, PA, PB, { ease: 'out', reseat: true }],
  ],
  defense: [
    [17, A_TRY, B_POST, { easeB: 'out' }],
    [23, A_STUCK, B_FREE],
    [29, A_REBASE, B_COVER],
    [35, BOT_A, RIDE_B, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[17, 'Shoulder down'], [22, 'Over the top'], [28, 'On the back']], defense: [[17, 'Hand posted'], [23, 'Arm free']] },
}));
