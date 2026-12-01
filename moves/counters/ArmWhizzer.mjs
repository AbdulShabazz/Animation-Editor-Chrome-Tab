// Arm whizzer: B is on a knee with A's leg (single leg, roles exchanged). A throws a hard overhook over the arm that is
// around the outside of the leg (the leg B holds here is A's LEFT, so it is the left arm), sits the hips back on it and
// shoves B's head down, then kicks the hips and the leg back; B is driven to the hands and both square up to neutral.
// Defense: B makes the overhooked arm limp, slips it out behind, regrips behind the knee and stays on the leg.
import { move, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { SGX_A, SGX_B, G } from './poses.mjs';
import { nearGrip } from '../legs/poses.mjs';

const AFL = [-12, 12, 14], AFR = [-68, -26, 14];        // A's feet at the start: left leg captured, right leg back
const BFL = [14, -14, 14], BFR = [74, 20, 12];          // B's feet at the start: left foot up, right knee down
const WHIZ = O('upperarm_r', [-6, -6, -10], { name: 'Whizzer over the arm' });
const HEAD = O('head', [3, 0, 9], { name: 'Hand on the head' });
const BACK_R = SGX_A.hR, BACK_L = SGX_A.hL, KNEE_L = SGX_B.hL, KNEE_R = SGX_B.hR;
const EW = [-0.4, 0.9, 0.1];                             // whizzer elbow: out and back, over the arm

export default move({
  id: 'ArmWhizzer', name: 'Arm whizzer', side: 'L', from: 'SINGLE (A held)', to: 'NEUTRAL', failTo: 'SINGLE (A held)', actor: 'A',
  setup: [
    [0, SGX_A, SGX_B],
    // the overhook goes in over the outside arm; B answers by driving in and pulling the knee tight
    [4, G(SGX_A, { pel: [-11, 0, 78], pitch: 42, spine: 23, stw: 8, head: -20, hL: WHIZ, eL: EW, hR: BACK_R }, { fL: AFL, fR: AFR }), null, { ease: 'out' }],
    [6, null, G(SGX_B, { base: [38, 6], pel: [0, 0, 52], pitch: 37, spine: 19, head: -34 }, { fL: BFL, fR: BFR })],
    // A hops the back foot away, sits the hips back onto the whizzer and puts the free hand on the head
    [9, G(SGX_A, { base: [-42, -4], pel: [-10, 0, 72], pitch: 50, spine: 22, stw: 12, head: -16, hL: WHIZ, eL: EW, hR: HEAD }, { fL: AFL, fR: [-84, -28, 14] }), null],
    [11, null, G(SGX_B, { base: [35, 7], pel: [0, 0, 50], pitch: 45, spine: 24, head: -14 }, { fL: BFL, fR: BFR })],
    // boundary: hips loaded far back, head pushed down, B stretched out on the leg
    [13, G(SGX_A, { base: [-48, -4], pel: [-10, 0, 64], pitch: 56, spine: 20, stw: 14, head: -12, hL: WHIZ, eL: EW, hR: HEAD, fpL: -25 }, { fL: AFL, fR: [-88, -28, 14] }),
         G(SGX_B, { base: [33, 7], pel: [0, 0, 48], pitch: 52, spine: 26, head: -2 }, { fL: BFL, fR: BFR }), { easeA: 'in' }],
  ],
  success: [
    // the leg is kicked back out of the hands and the hips drop; B falls onto the left hand and both knees
    [17, G(SGX_A, { base: [-54, -4], pel: [-8, 0, 56], pitch: 62, spine: 12, stw: 14, head: -14, hL: WHIZ, eL: EW, hR: HEAD, fpL: -40, fpR: -40 }, { fL: [-106, 20, 13], fR: [-102, -28, 13] }), null, { ease: 'out' }],
    [18, null, G(SGX_B, { base: [36, 4], pel: [0, 0, 44], pitch: 72, roll: 8, spine: 18, head: 8, fpL: -75, kL: [1, 0.1, -0.8] }, { fL: [56, -14, 11], fR: BFR, hL: [0, -22, 8], hR: [-22, 24, 40] })],
    // A's weight is on the shoulder and the head; B is flattened and tries to pull the arm back
    [23, G(SGX_A, { base: [-55, -2], pel: [-8, 0, 52], pitch: 64, spine: 10, stw: 16, head: -18, hL: WHIZ, eL: EW, hR: HEAD, fpL: -40, fpR: -40 }, { fL: [-106, 20, 13], fR: [-102, -28, 13] }), null],
    [24, null, G(SGX_B, { base: [38, 4], pel: [0, 0, 42], pitch: 76, roll: 10, spine: 14, head: 12, fpL: -75, kL: [1, 0.1, -0.8] }, { fL: [58, -14, 11], fR: BFR, hL: [2, -24, 8], hR: [-12, 26, 30] })],
    // A shoves off the head and backs out; B gets the arm back and comes up
    [29, G(NA, { base: [-62, -2], pel: [-4, 0, 62], pitch: 48, spine: 20, head: -26, hL: [40, 18, 70], hR: [44, -10, 64] }, { fL: [-56, 17, 20], fR: [-102, -28, 13] }), null],
    [30, null, G(SGX_B, { base: [48, 2], pel: [0, 0, 50], pitch: 52, spine: 22, head: -20, fpL: -75, kL: [1, 0.1, -0.8] }, { fL: [62, -15, 11], fR: [80, 19, 12], hL: [6, -20, 30], hR: [8, 22, 40] })],
    [36, G(NA, { base: [-70, 0], pel: [0, 0, 70], pitch: 34 }, { fL: [-54, 17, 14], fR: [-90, -20, 20] }),
         G(NB, { base: [64, 2], pel: [0, 0, 62], pitch: 42, hL: [40, 16, 80], hR: [40, -16, 76] }, { fL: [54, -17, 14], fR: [84, 17, 14] })],
    [43, NA, NB, { ease: 'out' }],
  ],
  defense: [
    // B turns the palm up and slides the arm back out of the overhook while staying low on the leg
    [16, null, G(SGX_B, { base: [34, 7], pel: [0, 0, 47], pitch: 46, spine: 20, stw: -16, head: -18, hL: KNEE_L, wR: [0, 0, 80] }, { fL: BFL, fR: BFR, hR: [14, 34, 40] }), { ease: 'out' }],
    // the whizzer closes on nothing; A, who was leaning on it, pitches forward and has to hop in
    // (A's grips on the back are a hair off the position's own until the last key, which seats them afresh: the Fail ends
    // exactly on the game's SINGLE with the roles exchanged; 2026-12-01)
    [18, nearGrip(G(SGX_A, { base: [-40, -4], pel: [-4, 0, 80], pitch: 44, spine: 28, stw: -6, head: -10, hR: BACK_R, shL: 20 }, { fL: AFL, fR: [-70, -26, 24], hL: [34, 26, 96] })), null, { ease: 'out' }],
    // B's arm circles back in behind the knee and pulls it to the chest
    [22, null, G(SGX_B, { base: [38, 8], pel: [0, 0, 50], pitch: 40, spine: 20, head: -32, hL: KNEE_L, hR: KNEE_R }, { fL: BFL, fR: BFR })],
    [24, nearGrip(G(SGX_A, { base: [-35, -4], pel: [-6, 0, 77], pitch: 43, spine: 25, head: -22, hL: BACK_L, hR: BACK_R }, { fL: AFL, fR: [-64, -26, 14] })), null],
    [30, nearGrip(G(SGX_A, { pel: [-6, 0, 79], pitch: 41 }, { fL: AFL, fR: [-66, -26, 14] })), G(SGX_B, { base: [39, 6], pel: [0, 0, 50], pitch: 39 }, { fL: BFL, fR: BFR })],
    [35, SGX_A, SGX_B, { ease: 'out' }],
  ],
  marks: { success: [[17, 'Leg kicked free'], [23, 'Head down']], defense: [[16, 'Limp arm'], [18, 'Whizzer lost']] },
});
