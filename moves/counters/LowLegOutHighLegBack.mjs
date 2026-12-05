// Low leg out, high leg back (hip heist, right): A, on the bottom with B riding the left side, sits out to the right
// hip, posts the right hand behind it and catches the wrist at the waist; the low (right) leg shoots out and through,
// the high (left) leg swings back and over, chest to the mat, facing B, who is thrown off and can only post; neutral.
// Defense: as the hips lift B hooks the waist deep, drives A back down onto the hip and forward to the base again.
// Calmed 2026-12-03 (B's knees stay on their places of TOP until he is bumped off instead of shuffling under him; the
// Fail drives once and settles once into the ride, A's hands post once on their places; the last steps into neutral land
// on their places at once; the lifting hips are held down where they are, without a rebound; see CALM of tools/dsl.mjs).
// Calmed again 2026-12-03 (the hips whip over on the planted right foot, which then slides through in one move instead of
// creeping out first, and the low foot lies 2 cm higher so that it does not touch down twice: at most three steps on
// both rigs).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { TOPX_A, TOPX_B, G } from './poses.mjs';
import { liftToes } from '../_toes.mjs';   // toes-down feet off the mat (L10, 2026-12-04)

const POST = [-14, 42, 8];                                 // right hand posted behind the right hip (pair space)
const WRIST = O('hand_r', [0, 0, 3], { name: 'Left hand on the wrist at the waist' });
const HIP = O('spine_01', [12, 12, 4], { name: 'Right arm across the back to the far hip' });
const HOOK = O('spine_01', [-14, 16, 2], { name: 'Right arm hooked deep around the waist' });
// A sitting on the right hip: the low (right) leg lies on the mat, the high (left) knee is up
const SIT = { fpL: 0, fpR: -30, fyL: 10, fyR: -40, kL: [0.5, 0.2, 0.9], kR: [0.7, -0.7, -0.1], eR: [-0.6, -0.5, 0.2] };
// B's knees behind A, planted on their places of TOP (TOPX_B) until he is bumped off
const BF = { fL: [-7.1, -47.7, 14], fR: [41.9, -24.8, 11] };

export default liftToes(move({
  id: 'LowLegOutHighLegBack', name: 'Low leg out, high leg back (hip heist)', side: 'R', from: 'TOP (A bottom)', to: 'NEUTRAL', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 15, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, TOPX_A, TOPX_B],
    // A steps the inside foot up and throws the right hand back; B keeps the chest on the back
    // (start, 2026-12-04: from rest and on into the sit-out without a stop on this key; written 'out', the foot left
    // frame 0 at 9 cm a frame)
    [4, G(TOPX_A, { base: [-26, 4], pel: [0, 0, 42], pitch: 66, roll: 16, spine: 8, head: -26, fpL: -20, kL: [0.8, 0.2, 0.4] }, { fL: [-34, -22, 14], fR: [14, 16, 11], hL: [-72, -10, 22], hR: [-56, 36, 26] }), null, { ease: [0.5, 0, 0.75, 0.75] }],
    [6, null, G(TOPX_B, { base: [8, -18], yaw: 168, pel: [0, 0, 53], pitch: 60, spine: 20, head: -34 }, { ...BF, hR: [-30, 20, 44] })],
    // sit-out: on the right hip, the right hand reaching back for the post, left hand on B's wrist
    [9, G(TOPX_A, { base: [-34, 10], pel: [0, 0, 20], pitch: 0, roll: 34, spine: 22, stw: -20, head: -12, hyaw: -20, hL: WRIST, ...SIT }, { fL: [-66, -12, 14], fR: [-72, 22, 12], hR: [-18, 40, 22] }), null],
    [11, null, G(TOPX_B, { base: [4, -12], yaw: 172, pel: [0, 0, 52], pitch: 56, spine: 22, head: -30, hR: HIP }, BF)],
    // boundary: the hand is posted, the low leg is out, the hips start to come off the mat
    [14, G(TOPX_A, { base: [-36, 12], yaw: 176, pel: [0, 0, 22], pitch: 2, roll: 36, spine: 18, stw: -24, head: -10, hyaw: -30, hL: WRIST, ...SIT, fpR: -40 }, { fL: [-66, -12, 14], fR: [-90, 18, 12], hR: POST }),
         G(TOPX_B, { base: [2, -10], yaw: 174, pel: [0, 0, 51], pitch: 58, spine: 22, head: -28, hR: HIP }, BF), { easeA: 'in' }],
  ],
  success: [
    // hip heist: weight on the posted hand and the left foot, hips whip over, the right leg slides through
    [18, G(TOPX_A, { base: [-44, 16], yaw: 0, pel: [0, 0, 34], pitch: 35, twist: 110, roll: -30, spine: 14, stw: 10, head: -10, hyaw: 30, ...SIT, kL: [-0.6, -0.3, 0.7], kR: [-0.9, 0.2, -0.2], eR: [0.2, -0.6, 0.6] }, { fL: [-66, -12, 14], fR: [-90, 18, 12], hR: POST, hL: [-30, 30, 60] }), null, { ease: 'out' }],
    [19, null, G(TOPX_B, { base: [12, -12], yaw: 176, pel: [0, 0, 50], pitch: 50, spine: 20, head: -20, hL: [50, 16, 30] }, { ...BF, hR: [-22, 0, 50] })],
    // chest turning to the mat, the high leg swings back and over; B is bumped off and lunges after the hips
    [22, G(TOPX_A, { base: [-50, 22], yaw: 0, pel: [0, 0, 38], pitch: 52, twist: 70, roll: -14, spine: 10, stw: 8, head: -16, hyaw: 20, fpL: -50, fpR: -70, kL: [0.2, 0.6, 0.3], kR: [0.6, -0.2, -0.7], eR: [0.2, -0.6, 0.6] }, { fL: [-92, 26, 34], fR: [-104, 18, 12], hR: POST, hL: [-18, 44, 38] }), null],
    [23, null, G(TOPX_B, { base: [20, -10], yaw: 178, pel: [0, 0, 44], pitch: 60, spine: 20, head: -30, fpL: -75, kL: [1, 0.2, -0.8] }, { fL: [56, -26, 11], fR: [58, 6, 11], hL: [-34, -12, 40], hR: [-30, 4, 44] })],
    // facing B on the hands and toes; B comes up short and posts on the shoulders, head to head
    [27, G(TOPX_A, { base: [-62, 26], yaw: -10, pel: [0, 0, 42], pitch: 82, spine: 4, head: -36, fpL: -60, fpR: -60, kL: [0.6, 0.3, -0.7], kR: [0.6, -0.3, -0.7] }, { fL: [-106, 50, 13], fR: [-112, 18, 13], hL: [-12, 40, 8], hR: [-18, 4, 12] }), null, { ease: 'out' }],
    [28, null, G(TOPX_B, { base: [42, -4], yaw: 180, pel: [0, 0, 42], pitch: 48, spine: 20, head: -30, fpL: -75, kL: [1, 0.2, -0.8], hL: O('upperarm_r', [5, -2, 6], { name: 'Left hand posted on the shoulder' }), hR: O('upperarm_l', [5, 2, 6], { name: 'Right hand posted on the shoulder' }) }, { fL: [78, -20, 11], fR: [78, 12, 11] })],
    // A shoves off the mat and backs out; both come up
    [34, G(NA, { base: [-70, 16], yaw: -6, pel: [0, 0, 58], pitch: 50, spine: 20, head: -30, hL: [44, 16, 60], hR: [46, -12, 64] }, { fL: [-76, 36, 14], fR: [-100, 2, 14] }),
         G(TOPX_B, { base: [52, -4], yaw: 180, pel: [0, 0, 52], pitch: 40, spine: 22, head: -26, kL: null, fpL: 0 }, { fL: [38, -20, 14], fR: [86, 10, 11], hL: [16, -18, 56], hR: [18, 14, 60] })],
    [41, G(NA, { base: [-72, 6], yaw: -2, pel: [0, 0, 68], pitch: 36 }, { fL: [-54, 17, 14], fR: [-92, -12, 20] }),
         G(NB, { base: [62, -2], pel: [0, 0, 64], pitch: 40, hL: [40, 16, 80], hR: [40, -16, 78] }, { fL: [54, -17, 14], fR: [82, 14, 20] })],
    [49, NA, NB, { ease: 'out' }],
  ],
  defense: [
    // B hooks deep around the waist and drives the chest through the left shoulder
    [17, null, G(TOPX_B, { base: [2, -10], yaw: 172, pel: [0, 0, 50], pitch: 62, spine: 22, head: -30, hR: HOOK }, BF), { ease: 'out' }],
    // the hips are held down on the mat and A is folded forward over the legs
    [18, G(TOPX_A, { base: [-40, 12], yaw: 178, pel: [0, 0, 22], pitch: 24, roll: 22, spine: 28, stw: -8, head: 2, ...SIT }, { fL: [-70, -12, 14], fR: [-88, 18, 10], hR: [-40, 52, 8], hL: [-74, -4, 30] }), null],
    [23, G(TOPX_A, { base: [-38, 8], pel: [0, 0, 26], pitch: 52, roll: 10, spine: 22, head: -6, fpL: -40, fpR: -60, kL: [0.9, 0.3, -0.2], kR: [0.8, -0.5, -0.4] }, { fL: [-44, -22, 12], fR: [-52, 30, 11], hR: [-84, 22, 8], hL: [-84, -22, 8] }), null],
    // A turns back to the knees under B; B settles into the ride and holds it
    [30, G(TOPX_A, { base: [-28, 3], pel: [0, 0, 40], pitch: 76, roll: 4, spine: 4, head: -22 }, { fL: [4, -18, 11], fR: [14, 16, 11], hR: [-84, 22, 8], hL: [-84, -22, 8] }), TOPX_B],
    [37, TOPX_A, TOPX_B, { ease: 'out', reseat: true }],
  ],
  marks: { success: [[18, 'Low leg out'], [22, 'High leg back'], [27, 'Facing']], defense: [[17, 'Waist hooked']] },
}));
