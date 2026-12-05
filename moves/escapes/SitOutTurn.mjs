// Sit out, turn in (right): A posts on the hands, shoots the legs through and sits out to the hips with the feet in
// front; B follows with the chest on the back and the arms around the body. Follow-through: A strips the hands,
// drops the right shoulder to the mat, turns in toward B, heists the hips back and comes up facing him.
// Defense: B chops the posting right arm, stays behind the hips and drags A back onto them; A has to rebuild the base.
// Calmed 2026-12-03 (B's right foot steps once into the stance, and in the setup his knee shifts with his left foot in
// one step instead of two; A's legs whip back to the knees in one motion and he rises to the feet in one, without
// dragging the right foot along the mat).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { W, A0, B0, BOT_A, RIDE_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

// ---- setup
// knees come off the mat, weight on the hands and the balls of the feet
const A_POST = W(A0, { base: [-23, 1], pel: [0, 0, 53], pitch: 80, spine: 8, head: -18, fpL: -40, fpR: -40, wfL: [14, -16, 13], wfR: [14, 16, 13], kL: [1, 0.3, -0.5], kR: [1, -0.3, -0.5] });
const B_DRIVE = W(B0, { base: [4, -21], pel: [0, 0, 58], pitch: 60, spine: 18, head: -36, hL: O('lowerarm_l', [2, -3, 4], { name: 'Left hand slides to the forearm' }) });
// the right leg shoots through, the hips drop; the right hand still carries the weight
const A_KICK = W(A0, { base: [-30, 8], pel: [0, 0, 32], pitch: 58, roll: -8, spine: 14, head: -14, whR: [-74, 30, 8], hL: O('hand_r', [-3, -2, 2], { name: 'Left hand on the wrist at the waist' }),
  wfR: [-74, 22, 17], fpR: 15, wfyR: 185, kR: [1, -0.2, 0.6], wfL: [-24, -22, 16], fpL: -20, kL: [0.6, 0.6, 0.6] });
const B_FOLLOW = W(B0, { base: [6, -16], yaw: 172, pel: [0, 0, 55], pitch: 54, spine: 18, head: -34, hR: O('spine_01', [-14, 8, 2], { name: 'Right arm around the waist' }),
  hL: O('spine_02', [-13, -8, 0], { name: 'Left arm around the chest' }), wfL: [-12, -40, 14], wfR: [46, -14, 11] });
// boundary: seated, feet in front, back on B's chest, both hands on B's wrists
const A_SIT = W(A0, { base: [-42, 12], pel: [0, 0, 19], pitch: -6, spine: 30, head: -8, hR: O('hand_r', [-3, 3, 2], { name: 'Right hand on the wrist' }), hL: O('hand_l', [-3, -3, 2], { name: 'Left hand on the wrist' }),
  wfL: [-92, -8, 14], wfR: [-96, 30, 14], fpL: 10, fpR: 10, wfyL: 185, wfyR: 175, kL: [0.4, 0.3, 1], kR: [0.4, -0.3, 1] });
const B_SIT = W(B_FOLLOW, { base: [8, -10], yaw: 176, pel: [0, 0, 52], pitch: 46, spine: 18, head: -30, wfR: [46, -14, 11] });

// ---- follow-through
// the hands are stripped and pinned to the hips; A scoots the hips away
const A_FIGHT = W(A_SIT, { base: [-48, 14], pel: [0, 0, 19], pitch: 6, spine: 30, head: -14 });
const B_STRIPPED = W(B_SIT, { base: [6, -10], pel: [0, 0, 52], pitch: 52, spine: 20, head: -28, whR: [-36, 26, 42], whL: [-44, -14, 50] });
// turn in: right elbow and shoulder to the mat, chest turns under B's arm, the legs start to whip back
const A_TURN = W(A_SIT, { base: [-60, 16], yaw: 30, pel: [0, 0, 21], pitch: 66, twist: 100, spine: 16, head: -16, whR: [-30, 40, 8], eR: [-0.2, -1, -0.4], hL: [40, 4, 40],
  wfR: [-98, 38, 18], fpR: -30, wfyR: 150, kR: [0.2, -1, 0.1], wfL: [-102, 2, 16], fpL: -30, wfyL: 120, kL: [0.3, 0.6, 0.8] });
const B_FALL = W(B_SIT, { base: [6, -12], yaw: 172, pel: [0, 0, 45], pitch: 76, spine: 14, head: -30, whL: [-40, -30, 9], hR: O('neck_01', [-2, -4, 8], { name: 'Right hand on the neck' }) });
// on the knees, facing B
const A_KNEES = W(A_TURN, { base: [-84, 6], yaw: 6, pel: [0, 0, 45], pitch: 48, twist: 0, spine: 18, head: -34, hL: [42, 17, 54], hR: [40, -15, 48], eR: null,
  wfL: [-120, 22, 11], wfR: [-120, -10, 11], fpL: -75, fpR: -75, wfyL: 10, wfyR: -6, kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] });
const B_RISE = W(B_SIT, { base: [38, -8], yaw: 180, pel: [0, 0, 62], pitch: 38, spine: 20, head: -30, hL: [44, 14, 70], hR: [44, -14, 64], wfR: [84, 17, 14], fpR: 0, wfyR: 168, kR: null });
const A_UP = W(A_KNEES, { base: [-78, 2], yaw: 0, pel: [0, 0, 64], pitch: 36, spine: 20, head: -32, hL: [44, 16, 72], hR: [44, -16, 70], wfL: [-54, 17, 14], fpL: 0, wfyL: 12, kL: null, wfR: [-102, -14, 16], fpR: -40, kR: null });
const B_BACK = W(B_RISE, { base: [60, -3], pel: [0, 0, 68], pitch: 36, spine: 22, head: -32, hL: [42, 16, 86], hR: [42, -16, 84], wfL: [40, -19, 14], wfyL: 192 });

// ---- defense
// B chops the right arm above the elbow and steps behind the hips; A's turn has nothing to post on
const A_CHOPPED = W(A_SIT, { base: [-42, 13], yaw: 168, pel: [0, 0, 19], pitch: 4, roll: 12, spine: 30, stw: -16, head: -10, hyaw: -20, hR: [4, -34, 12] });
const B_CHOP = W(B_SIT, { base: [0, 0], yaw: 180, pel: [0, 0, 52], pitch: 56, spine: 20, head: -30, hR: O('lowerarm_r', [2, -2, 4], { name: 'Right hand chops the elbow' }) });
// dragged back onto the hips: A is rocked back against B's thighs, heels off the mat
const A_PULLED = W(A_SIT, { base: [-34, 10], pel: [0, 0, 20], pitch: -16, spine: 34, head: 0, hR: [16, -22, 34], wfL: [-78, -8, 20], wfR: [-80, 28, 22], fpL: 20, fpR: 20 });
const B_DRAG = W(B_SIT, { base: [12, -4], yaw: 178, pel: [0, 0, 56], pitch: 34, spine: 16, head: -26, hR: O('lowerarm_r', [2, -2, 4], { name: 'Right hand chops the elbow' }) });
// A tucks the feet back under and rocks onto the knees; B covers the hips
const A_TUCK = W(A0, { base: [-30, 6], pel: [0, 0, 30], pitch: 44, spine: 22, head: -12, hL: [44, 18, 12], hR: [44, -18, 14], wfL: [-22, -14, 13], wfR: [-24, 24, 13], fpL: -30, fpR: -30, kL: [1, 0.5, 0.2], kR: [1, -0.5, 0.2] });
const B_COVER = W(B0, { base: [8, -16], yaw: 170, pel: [0, 0, 56], pitch: 54, spine: 20, head: -34, hR: O('spine_01', [-8, 13, -8]), hL: O('upperarm_l', [-4, -2, -14]) });
const A_REBASE = W(A0, { base: [-24, 2], pel: [0, 0, 40], pitch: 82, spine: 2, head: -22 });

export default liftToes(move({
  id: 'SitOutTurn', name: 'Sit out, turn in', side: 'R', from: 'TOP (A bottom)', to: 'NEUTRAL', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 13, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, BOT_A, RIDE_B],
    [3, A_POST, B_DRIVE, { easeA: 'out' }],
    [7, A_KICK, B_FOLLOW],
    [12, A_SIT, B_SIT, { easeA: 'out' }],
  ],
  success: [
    [17, A_FIGHT, B_STRIPPED],
    [23, A_TURN, B_FALL, { easeA: 'in' }],
    [29, A_KNEES, B_RISE, { easeA: 'out' }],
    [36, A_UP, B_BACK],
    [43, NA, NB, { ease: 'out' }],
  ],
  defense: [
    [16, A_CHOPPED, B_CHOP, { easeB: 'out' }],
    [22, A_PULLED, B_DRAG],
    [28, A_TUCK, B_COVER],
    [33, A_REBASE, null],
    [38, BOT_A, RIDE_B, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[17, 'Hands stripped'], [23, 'Turn in'], [29, 'Facing']], defense: [[16, 'Arm chopped'], [22, 'Dragged back']] },
}));
