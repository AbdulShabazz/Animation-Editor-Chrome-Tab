// Head chancery, missed body lock: stalemate (right). From the missed lock (A upright with only the head, B on the knees
// with both of A's hips in his hands) B pulls the hips in and drives, A sags the hips back and cranks the head, B gathers
// himself for another drive.
// `success` = "Stalemate Success (Neutral)": B's drive is met by A's sprawl, A's push is met by B's grip, A circles
// half a step and nothing changes; the referee breaks them (Whistle), A lets the head go, B lets the hips go, both come
// up and step back into the stance (NEUTRAL).
// `defense` = "Stalemate Fail (Top / Down)": there is no stalemate. B drives through on the hips: A is knocked off the
// feet onto the seat beside him, the head slips out, A turns belly down over the right hip onto hands and knees and B
// follows the hips up onto the back (TOP with the roles exchanged: A underneath).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB, state } from '../../tools/poses_base.mjs';
import { toQ, Q, V, up, FEET, CN_A, CN_B, cna, cnb } from './poses.mjs';

const [TXA, TXB] = state('TOP', true), txa = toQ(TXA), txb = toQ(TXB), na = toQ(NA), nb = toQ(NB);
const HEAD = O('neck_01', [5, 3, -10.5], { name: 'Right arm keeps the head' }), POST = O('upperarm_r', [-2, 6, 6.5], { name: 'Left hand posts on the shoulder' });
const HIP_L = O('thigh_r', [10, -8, -4.5], { name: 'Left hand behind the thigh' }), HIP_R = O('thigh_l', [5, 6, 0.5], { name: 'Right hand on the hip' });
const hold = { ...cna, hR: HEAD, hL: POST }, hips = { ...cnb, hL: HIP_L, hR: HIP_R };
const AR1 = [-78, 12, 14], AL1 = [-18, 50, 14];             // A's feet after the sprawl step and the half step round
// TOP with the roles exchanged holds upperarm_l [-4, -2, -14] and spine_01 [-8, 13, -8]; B's hands close a hair off those
const WAIST = O('spine_01', [-8, 13, -7.5], { name: 'Right arm around the waist' }), ELBOW = O('upperarm_l', [-4, -2, -13.5], { name: 'Left hand on the elbow' });
const BL1 = [40, -36, 14];                                   // B's left foot after the first step of the drive
const SL = [-4, 58, 14], SR = [0, 36, 14];                   // A's feet when he is on the seat
const KNEE = O('calf_r', [0, -4, 0], { name: 'Left hand hooks the knee' }), NEAR_HIP = O('thigh_r', [8, -6, 6], { name: 'Right hand follows the hip' });

const A18 = V(hold, -34, 22, -12, 62, 34), B18 = V(hips, 45, 2, 178, 48, 51, { head: -8 });

export default move({
  id: 'ChanceryNoLockStalemate', name: 'Head chancery missed lock, stalemate', side: 'R', from: 'CHANCERY_NOLOCK', to: 'NEUTRAL', failTo: 'TOP (A bottom)', actor: 'A',
  share: { frame: 19, mode: 'hold' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, CN_A, CN_B],
    // B pulls the hips in and drives; A gives a little and sags the hips back
    [4, null, V(hips, 44, 2, 178, 48, 50, { head: -10 })],
    [5, V(hold, -37, 22, -12, 61, 38), null],
    // A cranks the head down and hangs on it; B is bent again
    [9, V(hold, -36, 22, -12, 59, 42, { head: -30 }), null],
    [10, null, V(hips, 46, 2, 178, 46, 57, { head: 0 })],
    // B gets the hips back under the shoulders and loads
    [13, V(hold, -34, 22, -12, 62, 35), null],
    [14, null, V(hips, 46, 2, 178, 47, 54, { head: -4 })],
    [18, A18, B18],
  ],
  success: [
    // B drives; A throws the right foot back and sprawls on the head
    [21, null, V(hips, 42, 2, 178, 49, 48, { head: -12 }), { ease: 'out' }],
    [22, V(hold, -40, 22, -12, 60, 39, { fR: up(cna.fR, AR1, 20) }), null],
    [26, V(hold, -43, 22, -12, 59, 41, { fR: AR1 }), V(hips, 40, 2, 178, 47, 54, { head: -4 })],
    // A pushes back in off the back foot; B is bent under the crank but keeps the hips
    [32, V(hold, -37, 22, -12, 61, 38, { fR: AR1 }), null],
    [33, null, V(hips, 45, 2, 178, 46, 57, { head: 0 })],
    // A circles half a step to the left, B turns with him: nothing changes
    [38, V(hold, -36, 24, -15, 60, 40, { fR: AR1, fL: up(cna.fL, AL1, 20) }), null],
    [39, null, V(hips, 45, 3, 177, 48, 52, { head: -8 })],
    [44, V(hold, -36, 25, -16, 62, 36, { fR: AR1, fL: AL1 }), V(hips, 46, 3, 177, 47, 54, { head: -4 })],
    [50, V(hold, -37, 25, -16, 60, 39, { fR: AR1, fL: AL1 }), V(hips, 45, 3, 177, 48, 52, { head: -6 })],
    // the whistle: A lets the head go and straightens, B lets the hips go and sits up on the knees
    [54, V(hold, -40, 24, -14, 72, 28, { hR: [-6, 0, 100], hL: [-4, 42, 98], fR: AR1, fL: AL1 }), null],
    [56, null, V(cnb, 48, 2, 180, 47, 36, { head: -24, hL: [16, -18, 62], hR: [16, 18, 60] })],
    // both come up and step back
    [60, V(na, -47, 19, -9, 79, 24, { hR: [-15, 0, 98], hL: [-9, 37, 96], fL: AL1, fR: up(AR1, na.fR, 22) }), null],
    [62, null, V(cnb, 54, 1, 180, 54, 32, { head: -30, hL: [22, -17, 80], hR: [22, 17, 78], ...FEET, fpR: -60, kR: [1, -0.2, -0.6], fL: up(cnb.fL, nb.fL, 22) })],
    [66, V(na, -60, 8, -3, 79, 26, { hR: [-22, -12, 94], hL: [-20, 24, 94], fL: up(AL1, na.fL, 22) }), null],
    [68, null, V(nb, 62, 0, 180, 66, 34, { hL: [24, -16, 90], hR: [24, 16, 88], fpR: -35, fR: [86, 15, 13] })],
    [73, V(na, -68, 2, 0, 75, 28), null],
    [74, null, V(nb, 68, 0, 180, 72, 30)],
    [80, NA, NB, { ease: 'out' }],
  ],
  defense: [
    // B drives through on the hips with the head outside: A is rocked back onto the heels
    [21, null, V(hips, 40, 2, 178, 50, 48, { head: -12 }), { ease: 'out' }],
    [22, V(hold, -38, 23, -10, 58, 20, { head: -16, hR: [0, -4, 84], eR: null, eRw: [-0.2, -0.8, 0.4] }), null],
    // B steps the left foot up and runs across; A's feet leave the mat and he goes down onto the seat, the head slips out
    [25, null, V(hips, 30, 1, 178, 50, 52, { head: -8, hL: KNEE, fL: up(cnb.fL, BL1, 22), fpL: -40, kL: [1, 0.3, -0.2] })],
    [27, V(hold, -42, 34, -2, 41, 2, { spine: 32, head: -6, hR: [-36, 4, 98], eR: null, hL: [-26, 60, 50], fL: up(cna.fL, SL, 24), fR: up(cna.fR, SR, 26) }), null, { ease: 'in' }],
    [29, null, V(hips, 16, 0, 177, 47, 62, { head: 0, hL: KNEE, hR: NEAR_HIP, ...FEET, fpR: -75, kR: [1, -0.2, -0.8], fL: BL1, fR: [66, 4, 13] })],
    [31, Q({ ...cna, base: [-40, 48], yaw: 2, pel: [0, 0, 21], pitch: -16, spine: 36, head: 8, hR: [-48, 24, 32], hL: [-52, 64, 32], eR: null, eL: null,
      ...FEET, eLw: [-0.5, 0.6, -0.3], eRw: [-0.5, -0.6, -0.3], fL: SL, fR: SR }), null, { ease: 'out' }],
    [33, null, Q({ ...txb, base: [10, -4], yaw: 174, pel: [0, 0, 48], pitch: 64, head: -14, hR: NEAR_HIP, hL: [-28, 2, 34],
      fL: BL1, fR: [50, -14, 12] })],
    // A turns belly down over the right hip, the hips coming up over the knees; B drops across them and follows them up
    [36, Q({ ...txa, base: [-38, 42], pel: [0, 0, 24], pitch: 36, twist: 100, spine: 18, head: -10, hR: [-68, 29, 10], hL: [-62, 26, 46],
      kR: [-0.3, 0.9, -0.2], kL: [-0.5, 0.7, 0.5], fR: [8, 22, 12], fL: [2, 34, 16] }), null],
    [38, null, Q({ ...txb, base: [9, -12], yaw: 170, pel: [0, 0, 52], pitch: 62, head: -24, hR: [-28, 24, 48], hL: [-52, -6, 44],
      fL: up(BL1, txb.fL, 22), fR: txb.fR })],
    [41, Q({ ...txa, base: [-31, 21], pel: [0, 0, 38], pitch: 72, twist: 32, spine: 6, head: -20, hR: [-78, 30, 8], hL: [-74, -4, 28], fR: [12, 16, 11], fL: [10, 2, 18], kL: [0.6, 0.5, -0.4], kR: [0.3, -0.75, -0.55] }), null],
    [43, null, Q({ ...txb, base: [8, -18], yaw: 167, pel: [0, 0, 55], pitch: 60, hR: WAIST, hL: O('spine_03', [-2, -10, 8], { name: 'Left hand on the shoulder blade' }) })],
    // A is on hands and knees with B on his back: he tries to stand, B's weight keeps him down
    [47, Q({ ...txa, base: [-25, 4], pel: [0, 0, 43], pitch: 84 }), null],
    [49, null, Q({ ...txb, pel: [0, 0, 52], pitch: 64, hR: WAIST, hL: ELBOW })],
    [55, Q({ ...txa, base: [-19, 0], pel: [0, 0, 48], pitch: 88, head: -38 }), null],
    [57, null, Q({ ...txb, pel: [0, 0, 57], pitch: 59, hR: WAIST, hL: ELBOW })],
    [63, Q({ ...txa, base: [-23, 0], pel: [0, 0, 44], pitch: 86, head: -26 }), null],
    [65, null, Q({ ...txb, base: [5, -20], pel: [0, 0, 53], pitch: 64, hR: WAIST, hL: ELBOW })],
    [72, TXA, TXB, { ease: 'out' }],
  ],
  marks: {
    success: [[26, 'Sprawl'], [44, 'Stalemate'], [52, 'Whistle'], [56, 'Break']],
    defense: [[21, 'Drive'], [31, 'Mat'], [41, 'Escape'], [49, 'Control']],
  },
});
