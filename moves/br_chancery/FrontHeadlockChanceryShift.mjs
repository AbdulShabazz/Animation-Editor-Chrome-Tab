// Front headlock, head chancery right (no contest): A sinks the weight on the head and feeds the right hand deeper
// under the chin, then walks the feet round to the left (the left foot, the right foot, then both together) until he is at an angle beside B's right
// shoulder; on the way the left hand slides from the shoulder down the arm and hooks under it. A drops the hips and
// lays the chest on the shoulder: the head chancery (CHANCERY). B only braces: hands to the mat, the post moved wider
// as the weight comes round, the right hand to A's hip when the arm is hooked.
// Calmed 2026-12-03 (three steps instead of six: the last one with both feet together, no separate sink before the grip, no push back up and
// squeeze at the end: one settle into the chancery, then the hold; see CALM of tools/dsl.mjs).
import { single, O } from '../../tools/dsl.mjs';
import { FA, FB, FB0 } from '../../tools/poses_base.mjs';
import { toQ, V, CH_A, CH_B, cha, chb } from './poses.mjs';

const fb = toQ(FB), WRAP = { eRw: [-0.4, -0.7, -0.5] }, fa = { ...toQ(FA), ...WRAP };       // WRAP: the right elbow stays outside B's head
// A's grips on the way (a hair off the grips of CHANCERY, so that the last key seats the position's own grips)
const CHIN = O('neck_01', [6, 5, -11.5], { name: 'Right hand deeper under the chin' });
const ELBOW = O('upperarm_r', [0, 7, -12], { name: 'Left hand slides down the arm' });
const HOOK = O('upperarm_r', [2, -5, -10.5], { name: 'Left arm hooks under the right arm' });
const HIP = O('thigh_l', [8, -6, 0.5], { name: 'Right hand finds the hip' });
// A's feet (pair space): FRONTHEAD marks, the first step of each foot, then the marks of CHANCERY (both together)
const L0 = [-98, 26, 13], R0 = [-104, -26, 13], L1 = [-76, 60, 13], R1 = [-94, 18, 13], L2 = cha.fL, R2 = cha.fR;
const up = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 20];        // a stepping foot half way, lifted
// B's posts on the mat
const ML = [-28, -24, 8], MR = [-28, 24, 8], ML2 = [-18, -34, 8];
const bh = { ...fb, base: [30, 0], pel: [0, 0, 40], hL: ML, hR: MR };

export default single({
  id: 'FrontHeadlockChanceryShift', name: 'Front headlock, head chancery right', side: 'R', from: 'FRONTHEAD', to: 'CHANCERY', actor: 'A',
  keys: [
    [0, FA, FB0],                                        // the game's FRONTHEAD (FB0: B reaching for the knees; 2026-12-01)
    // B lets go of the legs and braces on both hands
    [5, null, V(bh, 30, 0, 180, 40, 82, { head: -2 }), { ease: 'inout' }],         // (from the idle's place: 22 cm forward)
    // A sinks the chest on the head and feeds the right hand deeper under the chin
    [12, V(fa, -63, 2, -2, 55, 68, { spine: 26, hR: CHIN }), null],
    // first step of the left foot: out to the side, the chest starts to come round; B moves the left post wider
    [18, V(fa, -60, 8, -8, 56, 66, { hR: CHIN, fL: up(L0, L1) }), null],
    [22, null, V(bh, 32, 0, 180, 41, 80, { head: -6, hyaw: -12, hL: ML2 })],
    [23, V(fa, -56, 16, -16, 55, 64, { hR: CHIN, hL: ELBOW, fL: L1 }), null],
    // the right foot follows, the left hand slides down the arm to the elbow
    [28, V(fa, -51, 23, -23, 54, 62, { hR: CHIN, hL: ELBOW, fL: L1, fR: up(R0, R1) }), null],
    [32, V(fa, -47, 29, -29, 53, 60, { stw: -4, hR: CHIN, hL: ELBOW, fL: L1, fR: R1 }), null],
    // the left arm goes under B's arm; then both feet come round together and A is beside the shoulder; B's right hand comes up
    [36, V(fa, -43, 34, -34, 53, 58, { stw: -6, hR: CHIN, hL: HOOK, eL: [-0.2, 0.9, -0.3], fL: L1, fR: R1 }), null],
    [40, V(cha, -39, 39, -39, 52, 56, { hR: CHIN, hL: HOOK, fL: up(L1, L2), fR: up(R1, R2) }), V(bh, 36, 0, 180, 43, 78, { head: -8, hyaw: -15, hL: ML2, hR: [-22, 34, 30] })],
    [45, V(cha, -36, 41, -41, 51, 54, { hR: CHIN, hL: HOOK }), null],
    // the hips come in and drop, the chest lies on the shoulder; B blocks the hip with the right hand. Then the hold
    [49, null, V(chb, 38, 0, 180, 43, 78, { hR: HIP })],
    [51, V(cha, -34, 42, -42, 48, 52, { hR: CHIN, hL: HOOK }), null, { ease: 'out' }],
    [74, CH_A, CH_B, { ease: 'out' }],
  ],
  marks: [[12, 'Grip', 'event'], [40, 'Arm hooked', 'event'], [51, 'Control', 'event']],
});
