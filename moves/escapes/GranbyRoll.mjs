// Granby roll (right): A posts into a high tripod, tucks the head and the right shoulder and threads the right arm
// under the chest; B rides the hips up with the waist locked. Follow-through: A rolls across the shoulders away from B,
// legs passing overhead, strips the arms, lands facing B and gets to the feet; B's hands follow the legs, then he
// steps back and squares up (NEUTRAL).
// Defense: B stays on the hips and steps with the roll so they stall on top; A is hauled back and flattened.
// Calmed 2026-12-03 (B no longer steps in after the legs and back out, nor drops the hands and raises them again; in the
// defense A's feet come down from the stall and slide back flat in one motion, without touching down in between).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { W, A0, B0, BOT_A, RIDE_B, FLAT_A, RIDE_FLAT_B } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const WAIST = O('spine_01', [-8, 13, -8]), ELBOW = O('upperarm_l', [-4, -2, -14]);
const HIP_R = O('spine_01', [0, 14, -4], { name: 'Right hand on the far hip' }), HIP_L = O('thigh_l', [2, -6, 0], { name: 'Left hand on the near hip' });

// ---- setup
// tripod: knees off the mat, hips high over the feet
const A_POST = W(A0, { base: [-20, 2], pel: [0, 0, 56], pitch: 98, spine: 6, head: -10, fpL: -45, fpR: -45, wfL: [12, -16, 13], wfR: [12, 16, 13], kL: [1, 0.3, -0.3], kR: [1, -0.3, -0.3] });
const B_UP1 = W(B0, { base: [5, -22], pel: [0, 0, 60], pitch: 58, spine: 18, head: -36, hR: WAIST, hL: ELBOW });
// the right shoulder dips, the right hand threads under the chest, the feet walk in
const A_DIP = W(A_POST, { base: [-17, 3], pel: [0, 0, 60], pitch: 112, twist: 18, spine: 22, head: 20, whR: [-60, -8, 16], whL: [-80, -22, 8], wfL: [6, -16, 13], wfR: [4, 16, 13], fpL: -50, fpR: -50 });
const B_UP2 = W(B0, { base: [6, -23], yaw: 168, pel: [0, 0, 64], pitch: 56, spine: 18, head: -36, hR: WAIST, hL: [46, 22, 40], wfR: [38, -22, 13], fpR: -40, kR: [1, 0, -0.3] });
// boundary: head tucked, right shoulder going to the mat, arm through, hips stacked high; B's chest on the hips
const A_TUCK = W(A_DIP, { base: [-15, 5], pel: [0, 0, 59], pitch: 128, twist: 45, spine: 40, head: 40, whR: [-50, -16, 12], whL: [-72, -24, 8], wfL: [2, -14, 14], wfR: [0, 16, 14], fpL: -55, fpR: -55 });
const B_HIGH = W(B_UP2, { base: [7, -22], yaw: 168, pel: [0, 0, 66], pitch: 52, spine: 18, head: -34, hR: HIP_R, hL: HIP_L });

// ---- follow-through
// over the right shoulder: the feet leave the mat, knees tucked
const A_ROLL1 = W(A_TUCK, { base: [-32, 12], pel: [0, 0, 59], pitch: 158, twist: 80, spine: 50, head: 45, whR: [-30, -12, 10], whL: [-64, 6, 20], wfL: [-8, -4, 50], wfR: [-10, 22, 44], fpL: -30, fpR: -30, kL: [0.8, 0.2, -0.6], kR: [0.8, -0.2, -0.6] });
const B_SLIP = W(B_HIGH, { base: [8, -22], yaw: 164, pel: [0, 0, 62], pitch: 50, spine: 18, head: -30, whR: [-28, 4, 62], whL: [-28, -22, 56] });
// across the upper back, legs passing overhead
const A_ROLL2 = W(A_ROLL1, { base: [-62, 22], pel: [0, 0, 64], pitch: 200, twist: 120, spine: 48, head: 22, whR: [-34, 2, 12], whL: [-60, 40, 14], wfL: [-74, 6, 92], wfR: [-78, 32, 86], fpL: -20, fpR: -20, kL: [-0.2, 0.2, -1], kR: [-0.2, -0.2, -1] });
// B's hands follow the legs; his feet stay where they are
const B_REACH = W(B_HIGH, { base: [4, -15], yaw: 158, pel: [0, 0, 64], pitch: 46, spine: 20, head: -32, whL: [-46, -2, 78], whR: [-38, 24, 74] });
// down onto the left shoulder and hip, legs landing on the far side
const A_ROLL3 = W(A_ROLL2, { base: [-84, 28], yaw: 0, pel: [0, 0, 53], pitch: 108, twist: -25, spine: 28, head: 0, whL: [-36, 44, 9], whR: [-34, 8, 9], wfL: [-116, 40, 30], wfR: [-112, 14, 36], fpL: -40, fpR: -40, wfyL: 0, wfyR: 0,
  kL: [1, 0.3, -0.2], kR: [1, -0.3, -0.2] });
// the right foot steps back, the hands come to the guard
const B_STEP = W(B_REACH, { base: [8, -12], yaw: 166, pel: [0, 0, 64], pitch: 46, spine: 22, head: -32, hL: [44, 15, 74], hR: [44, -12, 70], wfR: [50, 0, 14], fpR: 0, wfyR: 165, kR: null });
// landed on the knees, facing B
const A_LAND = W(A_ROLL3, { base: [-90, 26], yaw: -8, pel: [0, 0, 40], pitch: 72, twist: 0, spine: 14, head: -34, whL: [-40, 40, 9], whR: [-42, 2, 9], wfL: [-126, 40, 11], wfR: [-126, 10, 11], fpL: -75, fpR: -75,
  kL: [1, 0.2, -0.8], kR: [1, -0.2, -0.8] });
const B_SET = W(B_STEP, { base: [26, -8], yaw: 176, pel: [0, 0, 68], pitch: 38, spine: 22, head: -32, hL: [44, 14, 76], hR: [44, -14, 72], wfL: [18, -28, 14], wfyL: 190 });
const A_UP = W(A_LAND, { base: [-80, 8], yaw: -4, pel: [0, 0, 64], pitch: 36, spine: 20, head: -32, hL: [44, 16, 72], hR: [44, -16, 70], wfL: [-56, 22, 14], fpL: 0, wfyL: 10, kL: null, wfR: [-112, -6, 13], fpR: -40, kR: null });
const B_BACK = W(B_SET, { base: [54, -3], yaw: 180, pel: [0, 0, 70], pitch: 34, spine: 24, head: -32, hL: [42, 16, 88], hR: [42, -16, 86], wfR: [84, 17, 14], wfyR: 168 });

// ---- defense
// B steps with the roll and hangs his weight on the hips: they stall on top of the shoulder
const A_STALL = W(A_TUCK, { base: [-26, 10], pel: [0, 0, 58], pitch: 146, twist: 64, spine: 46, head: 42, whR: [-34, -14, 10], whL: [-66, -8, 12], wfL: [-2, -8, 26], wfR: [-4, 20, 18], fpL: -50, fpR: -50 });
const B_STOP = W(B_HIGH, { base: [6, -8], yaw: 176, pel: [0, 0, 66], pitch: 50, spine: 18, head: -34, hR: O('spine_01', [4, 14, 0], { name: 'Right arm clamps the far hip' }), hL: O('thigh_l', [4, -6, 2], { name: 'Left hand on the near hip' }),
  wfL: [-16, -36, 14], wfR: [40, -2, 14], fpR: 0, wfyR: 170, kR: null });
// hauled back: the hips come down on the near side, A lands on the knees and the forearms
const A_BACK = W(A0, { base: [-22, 6], pel: [0, 0, 40], pitch: 96, twist: 20, spine: 20, head: 0, hL: [50, 24, 9], hR: [48, -16, 9], wfL: [16, -12, 15], wfR: [14, 20, 15], fpL: -70, fpR: -70 });
const B_SAG = W(B_STOP, { base: [6, -14], yaw: 170, pel: [0, 0, 54], pitch: 64, spine: 20, head: -36, hR: O('spine_01', [-4, 12, 6], { name: 'Right arm over the hips' }), hL: O('upperarm_l', [-4, -4, 4], { name: 'Left hand on the arm' }) });
// flattened
const A_FLAT1 = W(A0, { base: [-22, 2], pel: [0, 0, 20], pitch: 88, twist: 6, spine: -2, head: -10, hL: [58, 30, 9], hR: [58, -30, 9], eL: [-0.4, 1, 0.1], eR: [-0.4, -1, 0.1], wfL: [46, -18, 12], wfR: [46, 20, 12], fpL: -85, fpR: -85,
  kL: [0.1, 0.3, -1], kR: [0.1, -0.3, -1] });
const B_FLAT1 = W(RIDE_FLAT_B, { base: [4, -18], pel: [0, 0, 40], pitch: 74 });

export default liftToes(move({
  id: 'GranbyRoll', name: 'Granby roll', side: 'R', from: 'TOP (A bottom)', to: 'NEUTRAL', failTo: 'BROKEN (A bottom)', actor: 'A',
  setup: [
    [0, BOT_A, RIDE_B],
    [4, A_POST, B_UP1, { easeA: 'out' }],
    [8, A_DIP, B_UP2],
    [12, A_TUCK, B_HIGH],
  ],
  success: [
    [16, A_ROLL1, B_SLIP],
    [20, A_ROLL2, B_REACH],
    [24, A_ROLL3, B_STEP],
    [29, A_LAND, B_SET, { easeA: 'out' }],
    [36, A_UP, B_BACK],
    [43, NA, NB, { ease: 'out' }],
  ],
  defense: [
    [17, A_STALL, B_STOP, { ease: 'out' }],
    [24, A_BACK, B_SAG, { easeA: 'in' }],
    [30, A_FLAT1, B_FLAT1],
    [36, FLAT_A, RIDE_FLAT_B, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[16, 'Over the shoulder'], [20, 'Legs overhead'], [29, 'Facing']], defense: [[17, 'Roll stalled'], [30, 'Flattened']] },
}));
