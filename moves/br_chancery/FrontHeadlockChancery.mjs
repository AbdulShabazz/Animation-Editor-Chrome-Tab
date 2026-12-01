// Front headlock to the head chancery (right). Setup: A snaps the head down, B posts and drives the head back up and
// fights the hand under his chin; A rides the push, steps round to the left and chops the left hand down to B's right arm.
// Follow-through: the left arm sinks under B's arm before he can pull the elbow in; A walks to the shoulder, drops the
// hips and the chest and B, pulled down on the trapped arm, bases back up into the chancery (CHANCERY).
// Defense: B clamps the elbow to the ribs and feeds the hand inside onto A's belly, gets the hips back under him and
// steps the left foot up; A, lifted onto the feet, keeps only the head (CHANCERY_SCRAP).
import { move, O } from '../../tools/dsl.mjs';
import { FA, FB, FB0 } from '../../tools/poses_base.mjs';
import { toQ, V, KNEEL, FEET, CH_A, CH_B, cha, chb, CS_A, CS_B, csa, csb } from './poses.mjs';

const fb = toQ(FB), WRAP = { eRw: [-0.4, -0.7, -0.5] }, fa = { ...toQ(FA), ...WRAP };
const CHIN = O('neck_01', [6, 5, -11.5], { name: 'Right hand under the chin' });
const CHOP = O('upperarm_r', [0, 7, -12], { name: 'Left hand chops down the arm' });
const HOOK = O('upperarm_r', [2, -5, -10.5], { name: 'Left arm sinks under the right arm' });
const HIP = O('thigh_l', [8, -6, 0.5], { name: 'Right hand finds the hip' });
const PEEL = O('hand_r', [0, -4, 1.5], { name: 'Left hand fights the hand under the chin' });
const HEAD2 = O('neck_01', [5, 4, -10.5], { name: 'Right arm keeps the head' });
const OUTSIDE = O('lowerarm_r', [0, 6, 1.5], { name: 'Left hand slips outside the elbow' });
const BELLY = O('spine_01', [9, -4, -3.5], { name: 'Right hand inside on the belly' });
// A's feet: FRONTHEAD marks and the steps round to the left
const L0 = [-98, 26, 13], R0 = [-104, -26, 13], L1 = [-82, 56, 13], R1 = [-98, 8, 13], L2 = [-62, 78, 13], R2 = [-88, 38, 13];
const up = (p, q, h = 20) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h];
const ML = [-28, -24, 8], MR = [-28, 24, 8], ML2 = [-16, -34, 8];
const bh = { ...fb, base: [30, 0], pel: [0, 0, 40], hL: ML, hR: MR };

// boundary: A has stepped round and the left hand is on the arm; B is posted on that arm with the head up
const A20 = V(fa, -50, 25, -25, 54, 61, { stw: -4, hR: CHIN, hL: CHOP, fL: L1, fR: R1 });
const B20 = V(bh, 35, 1, 178, 43, 76, { head: -12, hyaw: -15, hL: PEEL, hR: [-24, 26, 8] });

export default move({
  id: 'FrontHeadlockChancery', name: 'Front headlock to head chancery', side: 'R', from: 'FRONTHEAD', to: 'CHANCERY', failTo: 'CHANCERY_SCRAP', actor: 'A',
  setup: [
    [0, FA, FB0],                                        // the game's FRONTHEAD (FB0: B reaching for the knees; 2026-12-01)
    // snap: A drops the hips back and hangs on the head; B's hands slap the mat
    [4, V(fa, -67, 0, 0, 53, 70, { spine: 24, hR: CHIN }), null, { ease: 'out' }],
    [5, null, V(bh, 29, 0, 180, 38, 85, { head: 4 }), { ease: 'inout' }],          // (from the idle's place: 23 cm forward)
    // B posts and drives the head up; A rides it
    [9, V(fa, -64, 2, -3, 59, 63, { hR: CHIN }), null],
    [10, null, V(bh, 33, 0, 180, 43, 74, { head: -16 })],
    // A steps the left foot out and round; B's left hand comes up to fight the hand under the chin
    [13, V(fa, -60, 9, -10, 57, 64, { hR: CHIN, fL: up(L0, L1) }), null],
    [15, null, V(bh, 34, 0, 179, 43, 75, { head: -14, hyaw: -10, hL: PEEL })],
    [16, V(fa, -56, 16, -16, 55, 63, { hR: CHIN, hL: CHOP, fL: L1 }), null],
    [18, V(fa, -53, 21, -21, 55, 62, { hR: CHIN, hL: CHOP, fL: L1, fR: up(R0, R1) }), null],
    [20, A20, B20, { easeA: 'in' }],
  ],
  success: [
    // the left arm sinks under the arm before the elbow comes in; B is jerked down onto the shoulder
    [23, V(fa, -47, 29, -29, 53, 60, { stw: -5, hR: CHIN, hL: HOOK, eL: null, eLw: [0.4, 0.8, -0.3], fL: L1, fR: R1 }), null, { ease: 'out' }],
    [25, null, V(bh, 35, 1, 178, 41, 80, { roll: 8, head: -2, hyaw: -15, hL: ML2, hR: [-26, 30, 26] })],
    // A walks to the shoulder: left foot, then right
    [28, V(fa, -43, 34, -34, 53, 58, { stw: -6, hR: CHIN, hL: HOOK, eL: null, eLw: [0.4, 0.8, -0.3], fL: up(L1, L2), fR: R1 }), null],
    [32, V(cha, -40, 38, -38, 52, 56, { hR: CHIN, hL: HOOK, fL: L2, fR: R1 }), V(bh, 36, 0, 179, 42, 79, { roll: 6, head: -4, hyaw: -15, hL: ML2, hR: [-22, 36, 34] })],
    [36, V(cha, -37, 41, -41, 51, 54, { hR: CHIN, hL: HOOK, fL: L2, fR: up(R1, R2) }), null],
    // hips in and down, the chest drops on the shoulder: B is flattened onto the trapped arm
    [40, V(cha, -35, 42, -42, 46, 56, { hR: CHIN, hL: HOOK, fL: L2, fR: R2 }), null, { ease: 'out' }],
    [42, null, V(chb, 38, 0, 180, 40, 82, { roll: 8, head: 2, hR: HIP })],
    // B fights back up to the knees and blocks the hip; A lets the feet settle
    [48, V(cha, -34, 42, -42, 47, 54, { hR: CHIN, hL: HOOK, fL: up(L2, cha.fL), fR: R2 }), null],
    [51, null, V(chb, 39, 0, 180, 44, 75, { head: -10, hR: HIP })],
    [56, V(cha, -34, 42, -42, 50, 51, { hR: CHIN, hL: HOOK, fR: up(R2, cha.fR) }), null],
    [60, null, V(chb, 40, 0, 180, 44, 75, { head: -12, hR: HIP })],
    [64, V(cha, -34, 42, -42, 46, 54, { hR: CHIN, hL: HOOK }), null],
    [66, null, V(chb, 40, 0, 180, 43, 78, { head: -2, hR: HIP })],
    [72, CH_A, CH_B, { ease: 'out' }],
  ],
  defense: [
    // B clamps the elbow to the ribs and feeds the hand inside; A's left hand slips to the outside of the elbow
    [22, null, V(bh, 37, 1, 178, 43, 74, { head: -14, hyaw: -15, hL: PEEL, hR: [-14, 20, 30] }), { ease: 'out' }],
    [24, V(fa, -48, 27, -26, 54, 60, { stw: -4, hR: HEAD2, hL: OUTSIDE, fL: L1, fR: R1 }), null],
    // B sits the hips back under him and pushes on the belly; A is stood up over the head
    [27, null, V(bh, 41, 2, 177, 45, 68, { head: -14, hyaw: -15, hL: PEEL, hR: BELLY })],
    [29, V(fa, -45, 30, -25, 58, 56, { stw: -5, hR: HEAD2, hL: OUTSIDE, fL: L1, fR: R1 }), null],
    [33, null, V(bh, 45, 2, 176, 47, 61, { head: -12, hyaw: -15, hL: PEEL, hR: BELLY })],
    // A has to step up onto the feet to keep the head
    [35, V(fa, -40, 33, -24, 61, 51, { stw: -6, hR: HEAD2, hL: OUTSIDE, ...FEET, fpR: -40, fL: up(L1, csa.fL, 24), fR: R1 }), null],
    [39, V(csa, -35, 35, -24, 64, 47, { hR: HEAD2, hL: OUTSIDE, fR: up(R1, csa.fR, 22) }), V(csb, 46, 2, 176, 47, 58, { hR: BELLY, hL: PEEL, ...KNEEL, fL: [86, -15, 11] })],
    // B steps the left foot up and drives; A sags back on the head
    [43, V(csa, -31, 36, -24, 66, 44, { hR: HEAD2, hL: OUTSIDE }), V(csb, 46, 2, 176, 48, 56, { hR: BELLY, hL: PEEL, fL: [50, -30, 24], fpL: -30 })],
    [47, null, V(csb, 46, 2, 176, 50, 53, { head: -10, hR: BELLY, hL: PEEL })],
    [50, V(csa, -30, 36, -24, 67, 42, { hR: HEAD2, hL: OUTSIDE }), null],
    [55, V(csa, -31, 36, -24, 61, 49, { hR: HEAD2, hL: OUTSIDE }), null],
    [57, null, V(csb, 46, 2, 176, 46, 60, { head: 0, hR: BELLY, hL: PEEL })],
    [62, V(csa, -30, 36, -24, 65, 44, { hR: HEAD2, hL: OUTSIDE }), null],
    [64, null, V(csb, 46, 2, 176, 48, 56, { hR: BELLY, hL: PEEL })],
    [70, CS_A, CS_B, { ease: 'out' }],
  ],
  marks: { setup: [[4, 'Snap', 'event']], success: [[23, 'Grip'], [40, 'Control']], defense: [[22, 'Break'], [43, 'Step up']] },
});
