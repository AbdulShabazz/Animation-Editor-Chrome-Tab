// Wrist tie, baseball grip (right): from neutral B paws with the left hand; A steps in, catches the wrist with the right hand
// and stacks the left hand above it. B leans back and bends the arm to pull it home. Follow-through: A steps off line to the
// right and pulls the wrist to the hip; B's arm is straightened, the shoulder drops and B is dragged onto the lead foot.
// Defense: B turns the wrist out against the thumbs, rips the arm up and back and re-squares; A is left reaching.
// Calmed 2026-12-03 (follow-through: no sink and rise of A, no rocking of B's trunk after the arm is straight; one settle key each).
import { move, D, O } from '../../tools/dsl.mjs';
import { NA, NB } from '../../tools/poses_base.mjs';
import { X, DX, WT_A, WT_B, WT_GRIP_R, WT_GRIP_L } from './poses.mjs';

const AL = [-54, 17], AR = [-84, -17], AL1 = [-42, 6], BL = [54, -17], BR = [84, 17];

// boundary: both hands are on the wrist and A's weight is about to go back and to the right; B leans away with the arm bent
// and brings the free hand across to help
const A13 = X({ base: [-56, -8], yaw: 8, pel: [0, 0, 72], pitch: 35, spine: 22, stw: -12, head: -30, hR: WT_GRIP_R, hL: WT_GRIP_L,
  eR: [0, -0.7, -0.7], eL: [0.2, 0.6, -0.8] }, { fL: AL1, fR: AR });
const B13 = X({ base: [72, 0], yaw: 180, pel: [-2, 0, 71], pitch: 34, spine: 24, head: -32, eL: [0, 0.5, -1] }, { fL: BL, fR: BR, hL: [6, -14, 94], hR: [10, -4, 96] });

export default move({
  id: 'WristTieBaseball', name: 'Wrist tie, baseball grip', side: 'R', from: 'NEUTRAL', to: 'WRIST_TIE', failTo: 'NEUTRAL', actor: 'A',
  setup: [
    [0, NA, NB],
    // A steps the lead foot in as B's left hand comes out
    [4, X({ base: [-64, -3], yaw: 2, pel: [0, 0, 72], pitch: 32, spine: 25, stw: 4, head: -34 }, { fL: [-48, 12, 21], fR: AR, hR: [-12, -16, 98], hL: [-26, 14, 94] }), null],
    [5, null, X({ base: [68, 0], yaw: 180, pel: [0, 0, 72], pitch: 32, spine: 25, head: -34 }, { fL: BL, fR: BR, hL: [12, -12, 100], hR: [30, 16, 94] })],
    // right hand on the wrist
    [7, X({ base: [-60, -5], yaw: 4, pel: [0, 0, 72], pitch: 34, spine: 24, stw: 8, head: -32, hR: WT_GRIP_R, eR: [0, -0.7, -0.7] }, { fL: AL1, fR: AR, hL: [-22, 12, 96] }), null],
    [9, null, X({ base: [70, 0], yaw: 180, pel: [-1, 0, 72], pitch: 33, spine: 24, head: -33, eL: [0, 0.5, -1] }, { fL: BL, fR: BR, hL: [10, -13, 97], hR: [26, 10, 96] })],
    // left hand stacked above it
    [10, X({ base: [-58, -7], yaw: 6, pel: [0, 0, 72], pitch: 35, spine: 23, stw: -6, head: -31, hR: WT_GRIP_R, hL: WT_GRIP_L, eR: [0, -0.7, -0.7], eL: [0.2, 0.6, -0.8] }, { fL: AL1, fR: AR }), null],
    [13, A13, B13],
  ],
  success: [
    // A steps off line and hauls the wrist toward the hip
    [17, X({ base: [-54, -17], yaw: 18, pel: [-2, 0, 71], pitch: 36, spine: 22, stw: -12, head: -29, hyaw: -6, hR: WT_GRIP_R, hL: WT_GRIP_L,
      eR: [-0.3, -0.7, -0.6], eL: [0.3, 0.5, -0.8] }, { fL: AL1, fR: [-76, -34, 21] }), null, { ease: 'out' }],
    [19, null, X({ base: [62, 1], yaw: 174, pel: [0, 0, 72], pitch: 40, roll: -6, spine: 24, stw: -4, head: -30, hyaw: 6, eL: [0, 0.4, -1], eR: [0.2, -0.5, -0.8] },
      { fL: [42, -15, 21], fR: BR, hL: [-12, -24, 86], hR: [14, 8, 90] })],
    // the arm is straight, the shoulder is down and B is on the lead foot; both settle into the tie (one key each) and hold it
    [23, WT_A, null, { ease: 'inout' }],
    [25, null, WT_B, { ease: 'inout' }],
    [38, WT_A, WT_B, { ease: 'out', reseat: true }],     // the grips seated afresh: WristTieHold starts on WRIST_TIE (G1, 2026-12-04)
  ],
  defense: [
    // B turns the wrist out against the thumbs and rips the elbow up and back
    [16, null, X({ base: [73, 2], yaw: 186, pel: [-2, 0, 73], pitch: 30, spine: 22, stw: 12, head: -32, eL: [-0.5, 0.7, 0.2], wL: [20, 0, 60] },
      { fL: BL, fR: BR, hL: [22, -30, 110], hR: [26, 2, 98] }), { ease: 'out' }],
    // the grip is broken; A's hands close on air and the weight falls forward
    [18, DX(A13, { base: [-53, -7], yaw: 5, pel: [2, 0, 71], pitch: 40, stw: -6, head: -26 }, { fL: AL1, fR: AR, hR: [10, -18, 96], hL: [14, -8, 98] }), null],
    [22, null, X({ base: [72, 1], yaw: 183, pel: [0, 0, 72], pitch: 30, spine: 24, stw: 4, head: -34 }, { fL: BL, fR: BR, hL: [32, -18, 96], hR: [30, 14, 94] })],
    [24, X({ base: [-58, -3], yaw: 2, pel: [0, 0, 72], pitch: 34, spine: 24, head: -32 }, { fL: [-48, 12, 21], fR: AR, hR: [-10, -16, 94], hL: [-12, 14, 94] }), null],
    [29, DX(NA, { base: [-67, -1], pel: [0, 0, 72], pitch: 31 }, { fL: AL, fR: AR }), DX(NB, { base: [71, 0], pel: [0, 0, 72] }, { fL: BL, fR: BR })],
    [34, NA, NB, { ease: 'out' }],
  ],
  marks: { setup: [[7, 'Wrist'], [10, 'Baseball grip']], success: [[17, 'Off line'], [25, 'Arm straight']], defense: [[16, 'Rip'], [22, 'Square']] },
});
