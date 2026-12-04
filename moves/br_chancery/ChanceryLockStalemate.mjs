// Head chancery, body lock: stalemate (right). From the lock (B's head under A's right armpit, A's hands locked under
// his chest) B steps the left foot up and drives up under the weight; A is lifted onto the feet with the lock still shut.
// `success` = "Stalemate Success (Neutral)": both stand up locked, A hangs back and B pushes in, and nothing moves; the
// referee breaks them (Whistle), the lock opens, the head comes out and both step back into the stance (NEUTRAL).
// `defense` = "Stalemate Fail (Top / Down)": there is no stalemate. As B comes up A back-steps and throws him past the
// right hip by the lock: B is run down onto the forearms and turned away, A runs round the hips with the chest on the
// back, steps over the leg and covers (TOP).
// Calmed 2026-12-03 (no squeeze before B rises, one push and no pull back in the standstill, which is held still; in
// the defense no attempt by B to rise in TOP: one settle, then the hold; A's feet come under him together and the left
// leg swings round over B in one arc: at most three steps; see CALM of tools/dsl.mjs).
// Calmed again 2026-12-03 (Success: B stands up on the right foot where the knee left the mat, its place of neutral,
// instead of stepping it in and back out: his steps are the left foot up and the left foot back, two).
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { toQ, V, up, FEET, TOES, CL_A, CL_B, cla, clb, flat, legs, behindCalm } from './poses.mjs';

const na = toQ(NA), nb = toQ(NB);
const LOCK_R = O('spine_03', [0, -6, -12.5], { name: 'Right hand keeps the lock' }), LOCK_L = O('spine_03', [-2, 8, -11.5], { name: 'Left hand keeps the lock' });
const B_HIP = O('thigh_l', [8, -4, 2.5], { name: 'Right hand on the hip' }), B_ARM = O('hand_r', [2, -4, 0.5], { name: 'Left hand on the locking wrist' });
const LOCK_UP = O('spine_03', [-2, 13, -5], { name: 'Left hand high on the ribs' });               // the lock when both are standing
const AL = [-20, 56, 14], AR = [-64, 24, 14];               // A's feet when he is up
const BL = [26, -30, 14], BR = [66, 20, 14];                // B's feet when he is up
const lockA = { ...cla, hR: LOCK_R, hL: LOCK_L }, lockB = { ...clb, hR: B_HIP, hL: B_ARM };
const upA = { ...lockA, ...FEET, hL: LOCK_UP, fL: AL, fR: AR }, upB = { ...lockB, ...FEET, fL: BL, fR: BR };
const upBS = { ...upB, fR: nb.fR };                         // standing in the Success: the right foot stays where the knee came up

// boundary: both half way up, B's left foot planted and the right knee leaving the mat, A on the feet over him
const A20 = V(upA, -32, 32, -16, 66, 47, { hL: LOCK_L, fpR: -20 });
const B20 = V(lockB, 46, 2, 178, 57, 60, { head: -4, fL: BL, fpL: 0, kL: [1, 0.3, 0.2], fR: [86, 17, 13], fpR: -55, kR: [1, -0.2, -0.5] });

export default move({
  id: 'ChanceryLockStalemate', name: 'Head chancery body lock, stalemate', side: 'R', from: 'CHANCERY_LOCK', to: 'NEUTRAL', failTo: 'TOP', actor: 'A',
  share: { frame: 22, mode: 'avg', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration, then the fewest validation findings, in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, CL_A, CL_B],
    // B gets the left foot up under him; A squeezes
    [4, null, V(lockB, 46, 2, 178, 46, 68, { head: -2, fL: up(clb.fL, BL, 22), fpL: -30, kL: [1, 0.3, 0] })],
    [8, null, V(lockB, 46, 2, 178, 48, 66, { head: -4, fL: BL, fpL: 0, kL: [1, 0.3, 0.2] })],
    [10, V(lockA, -30, 30, -14, 59, 53), null],
    // B drives up off the foot; A has to bring both feet under him together
    [13, null, V(lockB, 46, 2, 178, 53, 63, { head: -4, fL: BL, fpL: 0, kL: [1, 0.3, 0.2] })],
    [14, V(lockA, -31, 31, -15, 62, 51, { fL: up(cla.fL, AL, 22), fR: up(cla.fR, AR, 20) }), null],
    [17, V(lockA, -32, 32, -16, 64, 49, { fL: AL, fpL: 0, fR: AR }), null],
    [20, A20, B20],
  ],
  success: [
    // both stand up, still locked: B bent double with the head under the arm, the right leg long behind him
    [25, null, V(upBS, 46, 2, 178, 64, 61, { head: -2, fpR: -25 })],
    [30, null, V(upBS, 46, 2, 178, 68, 62, { head: -2 })],
    [32, V(upA, -32, 32, -16, 75, 40), null],
    // A hangs back on the lock, B is pulled onto the toes and pushes in: nothing moves, both hold still
    [38, V(upA, -36, 33, -16, 73, 43, { fR: up(AR, [-72, 26, 14], 20) }), null],
    [39, null, V(upBS, 43, 2, 178, 66, 64, { head: 0 })],
    [44, V(upA, -35, 32, -16, 74, 41, { fR: [-72, 26, 14] }), null],
    [51, V(upA, -35, 32, -16, 74, 41, { fR: [-72, 26, 14] }), V(upBS, 45, 2, 178, 67, 63, { head: -2 })],
    // the whistle: the lock opens, the head comes out and both straighten
    [57, V(upA, -39, 30, -14, 80, 28, { hR: [-22, -6, 112], hL: [-4, 48, 104], eR: null, eRw: [-0.4, -0.8, 0.2], fR: [-72, 26, 14] }), null],
    [59, null, V(upBS, 51, 2, 179, 74, 42, { head: -20, hR: [22, 20, 86], hL: [20, -18, 84] })],
    // they step back and square up (B steps the left foot back only)
    [64, V(na, -46, 20, -9, 80, 24, { hR: [-14, 2, 98], hL: [-8, 38, 96], fL: AL, fR: up([-72, 26, 14], na.fR, 22) }), null],
    [66, null, V(nb, 58, 1, 180, 80, 28, { hR: [28, 18, 92], hL: [28, -16, 92], fL: BL })],
    [71, V(na, -60, 8, -3, 79, 26, { hR: [-22, -12, 94], hL: [-20, 24, 94], fL: up(AL, na.fL, 22) }), null],
    [73, null, V(nb, 66, 0, 180, 76, 28, { fL: up(BL, nb.fL, 22) })],
    [78, V(na, -68, 2, 0, 75, 28), V(nb, 69, 0, 180, 74, 29)],
    [84, NA, NB, { ease: 'out' }],
  ],
  defense: [
    // A back-steps the left foot, sinks and throws B past the right hip by the lock; B's hands go to the mat
    [23, V(lockA, -28, 36, -30, 60, 56, { ...FEET, hR: O('neck_01', [2, -4, 7], { name: 'Right hand throws the head down' }), hL: O('spine_03', [2, 8, 10], { name: 'Left hand on the back' }), fL: AL, fR: up(AR, [-74, 40, 13], 20) }), null, { ease: 'in' }],
    [24, null, V(lockB, 42, 2, 186, 47, 82, { head: 4, hL: [-8, -32, 9], hR: [-12, 10, 10], fL: BL, fpL: 0, kL: [1, 0.3, 0.1], fR: [86, 17, 11], fpR: -75 })],
    // B is run down onto the forearms, turned away; the lock comes off and A is round the arm with the chest on his back
    [28, V(lockA, -14, 40, -48, 58, 64, { ...TOES, hR: O('spine_03', [4, -6, 10], { name: 'Right hand on the back' }), hL: O('spine_02', [4, 8, 10], { name: 'Left hand on the back' }),
      ...legs(-14, 40, -48, [-40, 24], [-42, -22, 20]) }), null],
    [29, null, flat(34, 0, 200, 38, { roll: 8, head: 4, hyaw: 20, fL: [-40, 22, 11], fR: [-56, -15, 11] })],
    // B is run round onto hands and knees, A covers from behind and settles (TOP)
    ...behindCalm(32),
  ],
  marks: {
    success: [[30, 'Standing'], [45, 'Stalemate'], [55, 'Whistle'], [59, 'Break']],
    defense: [[23, 'Snap'], [29, 'Mat'], [39, 'Behind'], [60, 'Control']],
  },
});
