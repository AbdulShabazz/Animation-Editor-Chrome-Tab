// Front headlock, head chancery right (no contest): A sinks the weight on the head, feeds the right hand deeper under
// the chin and walks the feet round to the left, one step at a time, until he is at an angle beside B's right shoulder;
// on the way the left hand slides from the shoulder down the arm and hooks under it. A drops the hips and lays the chest
// on the shoulder: the head chancery (CHANCERY). B only braces: hands to the mat, the post moved wider as the weight
// comes round, the right hand to A's hip when the arm is hooked.
import { single, O } from '../../tools/dsl.mjs';
import { FA, FB, FB0 } from '../../tools/poses_base.mjs';
import { toQ, V, CH_A, CH_B, cha, chb } from './poses.mjs';

const fb = toQ(FB), WRAP = { eRw: [-0.4, -0.7, -0.5] }, fa = { ...toQ(FA), ...WRAP };       // WRAP: the right elbow stays outside B's head
// A's grips on the way (a hair off the grips of CHANCERY, so that the last key seats the position's own grips)
const CHIN = O('neck_01', [6, 5, -11.5], { name: 'Right hand deeper under the chin' });
const ELBOW = O('upperarm_r', [0, 7, -12], { name: 'Left hand slides down the arm' });
const HOOK = O('upperarm_r', [2, -5, -10.5], { name: 'Left arm hooks under the right arm' });
const HIP = O('thigh_l', [8, -6, 0.5], { name: 'Right hand finds the hip' });
// A's feet (pair space): FRONTHEAD marks, then the steps of the walk round to the left
const L0 = [-98, 26, 13], R0 = [-104, -26, 13], L1 = [-82, 56, 13], R1 = [-98, 8, 13], L2 = [-62, 78, 13], R2 = [-88, 38, 13], L3 = cha.fL, R3 = cha.fR;
const up = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 20];        // a stepping foot half way, lifted
// B's posts on the mat
const ML = [-28, -24, 8], MR = [-28, 24, 8], ML2 = [-18, -34, 8];
const bh = { ...fb, base: [30, 0], pel: [0, 0, 40], hL: ML, hR: MR };

export default single({
  id: 'FrontHeadlockChanceryShift', name: 'Front headlock, head chancery right', side: 'R', from: 'FRONTHEAD', to: 'CHANCERY', actor: 'A',
  keys: [
    [0, FA, FB0],                                        // the game's FRONTHEAD (FB0: B reaching for the knees; 2026-12-01)
    // A sinks the chest on the head; B lets go of the legs and braces on both hands
    [5, null, V(bh, 30, 0, 180, 40, 82, { head: -2 }), { ease: 'inout' }],         // (from the idle's place: 22 cm forward)
    [6, V(fa, -64, 0, 0, 55, 68, { spine: 24, eRw: null }), null],
    // the right hand is fed deeper under the chin
    [12, V(fa, -63, 2, -2, 55, 68, { spine: 26, hR: CHIN }), null],
    [14, null, V(bh, 31, 0, 180, 41, 80, { head: -6, hyaw: -8 })],
    // first step: the left foot goes out to the side, the chest starts to come round
    [18, V(fa, -60, 8, -8, 56, 66, { hR: CHIN, fL: up(L0, L1) }), null],
    [22, V(fa, -57, 14, -14, 55, 64, { hR: CHIN, hL: ELBOW, fL: L1 }), V(bh, 32, 0, 180, 41, 80, { head: -6, hyaw: -12, hL: ML2 })],
    // the right foot follows, the left hand slides down the arm to the elbow
    [27, V(fa, -52, 22, -22, 54, 62, { hR: CHIN, hL: ELBOW, fL: L1, fR: up(R0, R1) }), null],
    [31, V(fa, -48, 28, -28, 53, 60, { stw: -4, hR: CHIN, hL: ELBOW, fL: L1, fR: R1 }), V(bh, 34, 0, 180, 42, 79, { head: -8, hyaw: -15, hL: ML2 })],
    // second step: A is beside the shoulder, the left arm goes under B's arm
    [36, V(fa, -43, 34, -34, 53, 58, { stw: -6, hR: CHIN, hL: HOOK, eL: [-0.2, 0.9, -0.3], fL: up(L1, L2), fR: R1 }), null],
    [40, V(fa, -40, 38, -38, 52, 56, { spine: 26, stw: -6, hyaw: 10, hR: CHIN, hL: HOOK, eL: [-0.2, 0.9, -0.3], fL: L2, fR: R1 }),
         V(bh, 36, 0, 180, 43, 78, { head: -8, hyaw: -15, hL: ML2, hR: [-22, 34, 30] })],
    [45, V(cha, -37, 41, -41, 51, 54, { hR: CHIN, hL: HOOK, fL: L2, fR: up(R1, R2) }), null],
    // the hips come in and drop, the chest lies on the shoulder; B blocks the hip with the right hand
    [49, V(cha, -35, 42, -42, 50, 53, { hR: CHIN, hL: HOOK, fL: L2, fR: R2 }), V(chb, 38, 0, 180, 43, 78, { hR: HIP })],
    [55, V(cha, -34, 42, -42, 45, 56, { hR: CHIN, hL: HOOK, fL: up(L2, L3), fR: R2 }), null, { ease: 'out' }],
    [57, null, V(chb, 39, 0, 180, 41, 80, { head: 0, hR: HIP })],
    // B pushes back up under the weight, A lets the feet settle and squeezes
    [62, V(cha, -34, 42, -42, 47, 54, { hR: CHIN, hL: HOOK, fR: up(R2, R3) }), null],
    [64, null, V(chb, 40, 0, 180, 45, 74, { head: -10, hR: HIP })],
    [68, V(cha, -34, 42, -42, 49, 51, { hR: CHIN, hL: HOOK }), null],
    [74, CH_A, CH_B, { ease: 'out' }],
  ],
  marks: [[12, 'Grip', 'event'], [40, 'Arm hooked', 'event'], [55, 'Control', 'event']],
});
