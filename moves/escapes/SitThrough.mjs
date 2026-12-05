// Sit through (right): A posts the left hand and the right foot into a tripod and kicks the left leg through under
// the body; B drives his weight over the hips with the waist tight. Follow-through: the hips heist through and strip
// the arm, A turns the chest to the mat facing B and backs away to the feet while B has to sit back and square up.
// Defense: B drops his chest on A's hips in the middle of the kick and chops the posted arm; A is flattened.
// Calmed 2026-12-03 (no head turn on the mat after the flattening; B's feet step once each into the stance; A's right
// foot whips back to the knee and then rises into the stance in one motion each, without dragging along the mat).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { W, A0, B0, BOT_A, RIDE_B, FLAT_A, RIDE_FLAT_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const WAIST = O('spine_01', [-8, 13, -8]), ELBOW = O('upperarm_l', [-4, -2, -14]);

// ---- setup
// tripod: right foot stepped up outside, hips high, left knee off the mat
const A_TRIPOD = W(A0, { base: [-22, 2], pel: [0, 0, 54], pitch: 94, spine: 4, head: -22, wfR: [-16, 30, 14], fpR: 0, wfyR: 160, kR: [1, -0.6, 0.2], fpL: -40, wfL: [14, -16, 13], kL: [1, 0.3, -0.5] });
const B_LOAD = W(B0, { base: [4, -21], pel: [0, 0, 60], pitch: 60, spine: 18, head: -36, hR: WAIST, hL: ELBOW });
// the left knee threads under the right, the hips begin to turn, the right hand leaves the mat
const A_THREAD0 = W(A_TRIPOD, { base: [-23, 5], yaw: 176, pel: [0, 0, 47], pitch: 80, twist: -30, spine: 8, head: -16, hR: [40, -20, 36], wfL: [-22, -2, 18], fpL: -30, kL: [0.9, -0.5, -0.1] });
const B_LOAD2 = W(B0, { base: [3, -22], yaw: 164, pel: [0, 0, 58], pitch: 62, spine: 18, head: -36, hR: O('spine_01', [-6, 10, 4], { name: 'Right arm over the hips' }), hL: ELBOW });
// boundary: the left leg is half through, weight on the left hand and the right foot, belly turning out
const A_THREAD = W(A_THREAD0, { base: [-24, 9], yaw: 170, pel: [0, 0, 38], pitch: 66, twist: -65, spine: 10, head: -14, hyaw: -20, hR: [30, -24, 50], wfL: [-42, 30, 16], fpL: 0, wfyL: 110, kL: [0.5, -0.8, 0.3] });
const B_OVER = W(B0, { base: [2, -21], yaw: 162, pel: [0, 0, 55], pitch: 62, spine: 20, head: -34, hR: O('spine_01', [-4, 4, 12], { name: 'Right arm over the hips' }), hL: ELBOW });

// ---- follow-through
// heist: the hips are through, A sits on the left hip propped on the left hand, left leg kicked out long, belly out
// (the left hand a little closer than first written, [-72, 6, 8]: in reach after the shared key, 2026-12-01)
const A_HEIST = W(A_THREAD, { base: [-30, 14], yaw: 100, pel: [0, 0, 25], pitch: -2, twist: 0, roll: -26, spine: 20, head: -12, hyaw: -30, whL: [-66, 8, 9], hR: [34, -20, 56], wfL: [-46, 78, 14], fpL: 20, wfyL: 95, kL: [0.3, 0.2, 1] });
const B_STRIPPED = W(B0, { base: [13, -24], yaw: 168, pel: [0, 0, 54], pitch: 46, spine: 18, head: -28, whR: [-20, -8, 52], whL: [-30, -34, 44] });
// the turn: left hand comes off the mat, right hand reaches for it on the far side, the legs start to whip back
const A_TURN = W(A_HEIST, { base: [-40, 17], yaw: 70, pel: [0, 0, 29], pitch: 30, roll: -6, spine: 20, head: -22, hyaw: 0, hL: [30, 22, 40], hR: [40, -16, 24], wfL: [-72, 52, 17], fpL: -20, wfyL: 70, kL: [0.8, 0.5, 0.3],
  wfR: [-42, 2, 18], fpR: -30, wfyR: 60, kR: [1, -0.4, 0.2] });
// the chest comes over and down toward B on the right hand; the legs whip back out from under
const A_OVER = W(A_HEIST, { base: [-52, 18], yaw: 40, pel: [0, 0, 32], pitch: 66, roll: 0, spine: 14, head: -30, hyaw: 0, whR: [-4, 28, 9], whL: [-30, 62, 9], wfL: [-88, 6, 13], fpL: -50, wfyL: 40, kL: [1, 0.3, -0.4],
  wfR: [-72, -14, 18], fpR: -50, wfyR: 40, kR: [1, -0.3, -0.4] });
const B_SITBACK = W(B0, { base: [20, -14], yaw: 176, pel: [0, 0, 50], pitch: 40, spine: 20, head: -28, hL: [40, 18, 66], hR: [42, -12, 60], wfL: [-2, -40, 14] });
// on the knees facing B, hips already backing away
const A_FOURS = W(A_OVER, { base: [-84, 8], yaw: 6, pel: [0, 0, 45], pitch: 50, spine: 18, head: -34, hL: [42, 17, 54], hR: [40, -15, 48], wfL: [-120, 24, 11], wfR: [-120, -8, 11], fpL: -75, fpR: -75, wfyL: 10, wfyR: -4,
  kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] });
const B_RISE = W(B_SITBACK, { base: [42, -8], yaw: 180, pel: [0, 0, 62], pitch: 38, spine: 20, head: -30, hL: [44, 14, 70], hR: [44, -14, 64], wfR: [84, 17, 14], fpR: 0, wfyR: 168, kR: null });
const A_UP = W(A_FOURS, { base: [-78, 2], yaw: 0, pel: [0, 0, 64], pitch: 36, spine: 20, head: -32, hL: [44, 16, 72], hR: [44, -16, 70], wfL: [-54, 17, 14], fpL: 0, wfyL: 12, kL: null, wfR: [-102, -12, 16], fpR: -40, kR: null });
const B_BACK = W(B_RISE, { base: [60, -3], pel: [0, 0, 68], pitch: 36, spine: 22, head: -32, hL: [42, 16, 86], hR: [42, -16, 84], wfL: [54, -17, 14], wfyL: 192 });

// ---- defense
// B's chest drops on the turning hips and the left hand chops the posted arm
const A_STUFFED = W(A_THREAD, { base: [-23, 6], yaw: 176, pel: [0, 0, 27], pitch: 78, twist: -40, spine: 4, head: -8, hyaw: 0, hL: [50, 30, 9], eL: [-0.4, 1, 0.1], hR: [44, -26, 14], wfL: [-2, 22, 13], fpL: -60, kL: [0.4, -0.8, -0.4] });
const B_DROP = W(B0, { base: [-2, -18], yaw: 166, pel: [0, 0, 44], pitch: 76, spine: 14, head: -38, hR: O('spine_01', [-4, 4, 12], { name: 'Right arm over the hips' }), hL: O('lowerarm_l', [-2, 0, 6], { name: 'Left hand chops the posted arm' }),
  wfL: [-34, -48, 12], fpL: -65, kL: [0.4, 0.8, -0.6] });
const A_FLAT1 = W(A0, { base: [-22, 2], pel: [0, 0, 18], pitch: 86, twist: -12, spine: -2, head: -10, hL: [58, 30, 9], hR: [56, -30, 9], eL: [-0.4, 1, 0.1], eR: [-0.4, -1, 0.1],
  wfL: [40, -6, 12], wfR: [46, 22, 12], fpL: -85, fpR: -85, kL: [0.1, 0.3, -1], kR: [0.1, -0.3, -1] });
const B_SPRAWL = W(RIDE_FLAT_B, { base: [0, -18], pel: [0, 0, 38], pitch: 78, hR: O('spine_01', [-4, 4, 12], { name: 'Right arm over the hips' }) });

export default liftToes(move({
  id: 'SitThrough', name: 'Sit through', side: 'R', from: 'TOP (A bottom)', to: 'NEUTRAL', failTo: 'BROKEN (A bottom)', actor: 'A',
  setup: [
    [0, BOT_A, RIDE_B],
    // (start, 2026-12-04: A starts slower from rest and makes it up by this key; written 'out', the stepping foot and
    // its knee left frame 0 at up to 10 cm a frame)
    [4, A_TRIPOD, B_LOAD, { easeA: [0.55, 0, 0.65, 1] }],
    [8, A_THREAD0, B_LOAD2],
    [11, A_THREAD, B_OVER],
  ],
  success: [
    [16, A_HEIST, B_STRIPPED, { easeA: 'out' }],
    [19, A_TURN, null],
    [22, A_OVER, B_SITBACK],
    [28, A_FOURS, B_RISE, { easeA: 'out' }],
    [35, A_UP, B_BACK],
    [42, NA, NB, { ease: 'out' }],
  ],
  defense: [
    [16, A_STUFFED, B_DROP, { easeB: 'out' }],
    [22, A_FLAT1, B_SPRAWL],
    [32, FLAT_A, RIDE_FLAT_B, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[16, 'Hip heist'], [28, 'Facing']], defense: [[16, 'Weight on the hips'], [22, 'Flattened']] },
}), { except: ['A.L'] });
