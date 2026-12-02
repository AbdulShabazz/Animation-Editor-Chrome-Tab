// Head chancery scrap: body lock (right). From the scrap (A holds only the head, B's right arm is inside and he is
// rising) B pushes on the belly and comes up, A sags on the head and snaps him back down, lets go of the elbow and
// swims the left arm for B's right armpit while the right arm slides down the far side of the neck.
// Follow-through: the hands meet under the chest and the lock shuts with B's arm outside; A throws the legs back and
// drops the chest on the shoulders, B's left knee goes back to the mat and he fights the locking wrist (CHANCERY_LOCK).
// Defense: B pummels the right arm up through the gap and out, takes the hips and pulls his knees under; A's left arm
// is shut out and posts on the shoulder, he is stood up with nothing but the head (CHANCERY_NOLOCK).
import { move, O } from '../../tools/dsl.mjs';
import { V, up, CS_A, CS_B, csa, csb, CL_A, CL_B, cla, clb, CN_A, CN_B, cna, cnb } from './poses.mjs';

// grips on the way: a hair off the grips of the end positions, so that the last key seats the position's own grips
const REACH = O('spine_03', [0, 16, -4], { name: 'Left arm swims for the armpit' });
const SLIDE = O('neck_01', [8, 0, -12], { name: 'Right arm slides down the far side of the neck' });
const LOCK_R = O('spine_03', [0, -6, -12.5], { name: 'Right hand closes the lock' }), LOCK_L = O('spine_03', [-2, 8, -11.5], { name: 'Left hand closes the lock' });
const B_HIP = O('thigh_l', [8, -4, 2.5], { name: 'Right hand pushes on the hip' }), B_ARM = O('hand_r', [2, -4, 0.5], { name: 'Left hand fights the locking wrist' });
const HEAD = O('neck_01', [5, 3, -10.5], { name: 'Right arm keeps the head' }), POST = O('upperarm_r', [-2, 6, 6.5], { name: 'Left hand posts on the shoulder' });
const HIP_L = O('thigh_r', [10, -8, -4.5], { name: 'Left hand takes the thigh' }), HIP_R = O('thigh_l', [5, 6, 0.5], { name: 'Right hand takes the hip' });

// boundary: A's left arm is reaching under the armpit, the right arm is sliding off the neck; B's right arm starts to pummel
const A18 = V(csa, -30, 34, -20, 58, 52, { hL: REACH, hR: SLIDE });
const B18 = V(csb, 46, 2, 176, 47, 58, { head: -4, hR: [0, 24, 54] });

export default move({
  id: 'ChanceryBodyLock', name: 'Head chancery scrap, body lock', side: 'R', from: 'CHANCERY_SCRAP', to: 'CHANCERY_LOCK', failTo: 'CHANCERY_NOLOCK', actor: 'A',
  share: { frame: 19, mode: 'mid', ease: 'out' },   // the shared key after the boundary (tools/dsl.mjs): the least acceleration in a search over frame, value and timing, 2026-12-01
  setup: [
    [0, CS_A, CS_B],
    // B pushes on the belly and comes up; A is pulled tall
    [4, null, V(csb, 46, 2, 176, 50, 52, { head: -10 })],
    [5, V(csa, -30, 36, -24, 66, 43), null],
    // A sags on the head and snaps it back down
    [9, V(csa, -31, 36, -24, 60, 50, { head: -32 }), null, { ease: 'out' }],
    [10, null, V(csb, 46, 2, 176, 46, 61, { head: 0 })],
    // the left hand lets go of the elbow and goes round the outside of the arm
    [13, V(csa, -30, 35, -22, 59, 51, { hL: [10, 46, 60] }), null],
    [14, null, V(csb, 46, 2, 176, 48, 57, { head: -6 })],
    [18, A18, B18, { easeA: 'in' }],
  ],
  success: [
    // the hands meet under the chest: the lock is shut with B's right arm outside
    [21, V(csa, -30, 33, -18, 59, 52, { hR: LOCK_R, hL: LOCK_L, eR: null, eRw: [-0.6, -0.8, 0], eL: [0, 1, -0.2] }), null, { ease: 'out' }],
    [23, null, V(csb, 46, 2, 177, 47, 60, { head: -2, hR: B_HIP })],
    // A throws the legs back, right then left, and drops the chest on the shoulders
    [27, V(cla, -30, 32, -16, 57, 54, { hR: LOCK_R, hL: LOCK_L, fL: csa.fL, fR: up(csa.fR, cla.fR, 22) }), V(csb, 46, 2, 177, 46, 64, { head: 0, hR: B_HIP, hL: B_ARM, fL: up(csb.fL, clb.fL, 20), fpL: -40 })],
    [31, V(cla, -30, 31, -15, 55, 56, { hR: LOCK_R, hL: LOCK_L, fL: up(csa.fL, cla.fL, 22) }), V(clb, 46, 2, 178, 44, 70, { head: 2, hR: B_HIP, hL: B_ARM }), { ease: 'out' }],
    [36, V(cla, -30, 30, -14, 56, 55, { hR: LOCK_R, hL: LOCK_L }), null],
    // B pushes up against the weight and pulls at the arm; A squeezes him back down
    [39, null, V(clb, 46, 2, 178, 46, 67, { head: -8, hR: B_HIP, hL: B_ARM })],
    [43, V(cla, -30, 30, -14, 57, 54, { hR: LOCK_R, hL: LOCK_L }), null],
    [47, null, V(clb, 46, 2, 178, 44, 72, { head: 2, hR: B_HIP, hL: B_ARM })],
    [50, V(cla, -30, 30, -14, 53, 57, { hR: LOCK_R, hL: LOCK_L }), null],
    [56, null, V(clb, 46, 2, 178, 46, 68, { head: -4, hR: B_HIP, hL: B_ARM })],
    [59, V(cla, -30, 30, -14, 55, 55, { hR: LOCK_R, hL: LOCK_L }), null],
    [68, CL_A, CL_B, { ease: 'out' }],
  ],
  defense: [
    // B's right arm swims up through the gap before the hands meet
    [21, null, V(csb, 45, 2, 176, 47, 56, { head: -8, hR: [-6, 36, 76] }), { ease: 'out' }],
    [22, V(csa, -30, 34, -20, 60, 50, { hR: HEAD, hL: [10, 44, 72] }), null],
    // and comes down outside onto the hip; the left hand lets go of the wrist and takes the other hip
    [25, null, V(csb, 44, 2, 177, 47, 55, { head: -8, hR: HIP_R, hL: HIP_L, eL: [0.2, 0.6, -1] })],
    [26, V(csa, -32, 30, -18, 62, 42, { hR: HEAD, hL: POST, eR: null, eRw: [-0.4, -0.7, -0.4] }), null],
    // B pulls the left knee back under him and hugs the hips in; A is stood up and has to step
    [30, null, V(cnb, 45, 2, 178, 47, 54, { hR: HIP_R, hL: HIP_L, fL: up(csb.fL, cnb.fL, 20), fpL: -40 })],
    [31, V(cna, -33, 26, -15, 63, 36, { hR: HEAD, hL: POST, fL: csa.fL, fR: up(csa.fR, cna.fR, 22) }), null],
    [35, null, V(cnb, 46, 2, 178, 46, 55, { hR: HIP_R, hL: HIP_L })],
    [36, V(cna, -34, 23, -12, 62, 36, { hR: HEAD, hL: POST, fL: up(csa.fL, cna.fL, 22) }), null],
    // A sags the hips back to get the lock again, B's grip pulls them in: nothing for either
    [41, V(cna, -35, 22, -12, 59, 41, { hR: HEAD, hL: POST }), null],
    [43, null, V(cnb, 46, 2, 178, 46, 56, { head: -2, hR: HIP_R, hL: HIP_L })],
    [49, V(cna, -33, 22, -12, 63, 32, { hR: HEAD, hL: POST }), null],
    [51, null, V(cnb, 45, 2, 178, 48, 50, { head: -10, hR: HIP_R, hL: HIP_L })],
    [57, V(cna, -34, 22, -12, 61, 36, { hR: HEAD, hL: POST }), null],
    [59, null, V(cnb, 46, 2, 178, 46, 54, { hR: HIP_R, hL: HIP_L })],
    [66, CN_A, CN_B, { ease: 'out' }],
  ],
  marks: { setup: [[9, 'Snap', 'event']], success: [[21, 'Grip'], [31, 'Mat'], [50, 'Control']], defense: [[21, 'Break'], [25, 'Grip'], [36, 'Stand']] },
});
