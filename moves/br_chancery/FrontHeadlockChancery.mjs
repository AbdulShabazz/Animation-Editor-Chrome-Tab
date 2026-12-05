// Front headlock to the head chancery (right). Setup: A snaps the head down; as B posts and comes back up and fights
// the hand under his chin, A steps round to the left and chops the left hand down to B's right arm.
// Follow-through: the left arm sinks under B's arm before he can pull the elbow in, B is jerked down onto the shoulder;
// A brings both feet round to the shoulder together, drops the hips and the chest, and B bases on the knees under him in the
// chancery (CHANCERY).
// Defense: B clamps the elbow to the ribs and feeds the hand inside onto A's belly, gets the hips back under him and
// steps the left foot up; A, lifted onto the feet, keeps only the head (CHANCERY_SCRAP).
// Calmed 2026-12-03 (no push and ride after the snap, one step of both feet together to the shoulder (three steps in all), no flattening and basing back
// up, no drive and sag at the end of the scrap: one settle, then the hold; see CALM of tools/dsl.mjs).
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
// blendOut (2026-12-04): the grip fades out over 60 frames after its last key, so that the last key's grip on the same
// place takes over while it still holds. tools/dsl.mjs keys a grip on the opponent's forearm 45 cm off (it places A's hands
// before B's arms are known), and while neither grip held fully the hand went toward that place: 8 cm per frame in the
// last 16 frames.
const OUTSIDE = O('lowerarm_r', [0, 6, 1.5], { name: 'Left hand slips outside the elbow', blendOut: 60 });
const BELLY = O('spine_01', [9, -4, -3.5], { name: 'Right hand inside on the belly' });
// A's feet: FRONTHEAD marks, the steps round to the left (setup), then the marks of CHANCERY
const L0 = [-98, 26, 13], R0 = [-104, -26, 13], L1 = [-82, 56, 13], R1 = [-98, 8, 13], L2 = cha.fL, R2 = cha.fR;
const up = (p, q, h = 20) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h];
const ML = [-28, -24, 8], MR = [-28, 24, 8], ML2 = [-16, -34, 8];
const bh = { ...fb, base: [30, 0], pel: [0, 0, 40], hL: ML, hR: MR };

// boundary: A has stepped round and the left hand is on the arm; B is posted on that arm with the head up
const A20 = V(fa, -50, 25, -25, 54, 61, { stw: -4, hR: CHIN, hL: CHOP, fL: L1, fR: R1 });
const B20 = V(bh, 35, 1, 178, 43, 76, { head: -12, hyaw: -15, hL: PEEL, hR: [-24, 26, 8] });

export default move({
  id: 'FrontHeadlockChancery', name: 'Front headlock to head chancery', side: 'R', from: 'FRONTHEAD', to: 'CHANCERY', failTo: 'CHANCERY_SCRAP', actor: 'A',
  calm: { keep: [62] },                 // the head grip is held to 62 before the last key seats CHANCERY_SCRAP's (calm, 2026-12-03)
  setup: [
    [0, FA, FB0],                                        // the game's FRONTHEAD (FB0: B reaching for the knees; 2026-12-01)
    // snap: A drops the hips back and hangs on the head; B's hands slap the mat
    [4, V(fa, -67, 0, 0, 53, 70, { spine: 24, hR: CHIN }), null, { ease: 'out' }],
    [5, null, V(bh, 29, 0, 180, 38, 85, { head: 4 }), { ease: 'inout' }],          // (from the idle's place: 23 cm forward)
    // A steps the left foot out and round; B posts, comes back up and his left hand fights the hand under the chin
    [13, V(fa, -60, 9, -10, 55, 64, { hR: CHIN, fL: up(L0, L1) }), null],
    [15, null, V(bh, 34, 0, 179, 43, 75, { head: -14, hyaw: -10, hL: PEEL })],
    [16, V(fa, -56, 16, -16, 55, 63, { hR: CHIN, hL: CHOP, fL: L1 }), null],
    [18, V(fa, -53, 21, -21, 55, 62, { hR: CHIN, hL: CHOP, fL: L1, fR: up(R0, R1) }), null],
    [20, A20, B20, { easeA: 'in' }],
  ],
  success: [
    // the left arm sinks under the arm before the elbow comes in; B is jerked down onto the shoulder
    [23, V(fa, -47, 29, -29, 53, 60, { stw: -5, hR: CHIN, hL: HOOK, eL: null, eLw: [0.4, 0.8, -0.3], fL: L1, fR: R1 }), null, { ease: 'out' }],
    [25, null, V(bh, 35, 1, 178, 41, 80, { roll: 8, head: -2, hyaw: -15, hL: ML2, hR: [-26, 30, 26] })],
    // A brings both feet round to the shoulder together, the weight on the head and the arm
    [29, V(fa, -42, 35, -35, 53, 58, { stw: -6, hR: CHIN, hL: HOOK, eL: null, eLw: [0.4, 0.8, -0.3], fL: up(L1, L2), fR: up(R1, R2) }), null],
    [33, V(cha, -38, 40, -40, 52, 55, { hR: CHIN, hL: HOOK }), V(bh, 36, 0, 179, 42, 79, { roll: 6, head: -4, hyaw: -15, hL: ML2, hR: [-22, 36, 34] })],
    // hips in and down, the chest drops on the shoulder; B bases on the knees and blocks the hip. Then the hold
    [41, V(cha, -34, 42, -42, 48, 52, { hR: CHIN, hL: HOOK }), null, { ease: 'out' }],
    [44, null, V(chb, 40, 0, 180, 44, 76, { hR: HIP })],
    [72, CH_A, CH_B, { ease: 'out' }],
  ],
  defense: [
    // B clamps the elbow to the ribs and feeds the hand inside; A's left hand slips to the outside of the elbow
    [22, null, V(bh, 37, 1, 178, 43, 74, { head: -14, hyaw: -15, hL: PEEL, hR: [-14, 20, 30] }), { ease: 'out' }],
    [24, V(fa, -48, 27, -26, 54, 60, { stw: -4, hR: HEAD2, hL: OUTSIDE, fL: L1, fR: R1 }), null],
    // B sits the hips back under him and pushes on the belly; A is stood up over the head
    [29, V(fa, -45, 30, -25, 58, 56, { stw: -5, hR: HEAD2, hL: OUTSIDE, fL: L1, fR: R1 }), null],
    [33, null, V(bh, 45, 2, 176, 47, 61, { head: -12, hyaw: -15, hL: PEEL, hR: BELLY })],
    // A has to step up onto the feet to keep the head
    [35, V(fa, -40, 33, -24, 61, 51, { stw: -6, hR: HEAD2, hL: OUTSIDE, ...FEET, fpR: -40, fL: up(L1, csa.fL, 24), fR: R1 }), null],
    [39, V(csa, -35, 35, -24, 64, 47, { hR: HEAD2, hL: OUTSIDE, fR: up(R1, csa.fR, 22) }), V(csb, 46, 2, 176, 47, 58, { hR: BELLY, hL: PEEL, ...KNEEL, fL: [86, -15, 11] })],
    // B steps the left foot up; A sags back on the head. Then the hold
    [43, V(csa, -31, 36, -24, 66, 44, { hR: HEAD2, hL: OUTSIDE }), V(csb, 46, 2, 176, 48, 56, { hR: BELLY, hL: PEEL, fL: [50, -30, 24], fpL: -30 })],
    [47, null, V(csb, 46, 2, 176, 47, 57, { hR: BELLY, hL: PEEL })],
    [62, V(csa, -30, 36, -24, 64, 45, { hR: HEAD2, hL: OUTSIDE }), null],          // the grips held through the hold
    [70, CS_A, CS_B, { ease: 'out' }],
  ],
  marks: { setup: [[4, 'Snap', 'event']], success: [[23, 'Grip'], [41, 'Control']], defense: [[22, 'Break'], [43, 'Step up']] },
});
