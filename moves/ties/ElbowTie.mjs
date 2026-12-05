// Elbow tie (right): from the collar tie A drops the collar hand outside B's left arm and cups it behind the elbow while the
// left hand takes the collar; B feels the grip and pulls the elbow back. Follow-through: A sits back and snaps the elbow
// across and down to the right hip; B's left shoulder is dragged forward and B has to step to stay on the feet.
// Defense: B rips the elbow back to the ribs and posts on the shoulder; the collar grip comes off and both step back to
// neutral.
// Calmed 2026-12-03 (defense: no circling away, B's trail foot steps once instead of twice).
import { move, D, O } from '../../tools/dsl.mjs';
import { TA, TB, NA, NB } from '../../tools/poses_base.mjs';
import { X, DX, ET_A, ET_B } from './poses.mjs';
import { tieStart } from '../_start.mjs';   // the start: the hands on the elbows let go where they are held, from rest (2026-12-04)

const AL = [-29, 12], AR = [-71, -26], BL = [29, -12], BR = [71, 26];
const LET_GO = { ...TA.hL, blendOut: 2 }, LET_GO_B = { ...TB.hL, blendOut: 2 };   // TIE's own grips (2026-12-01: per-sex offset and elbow, see TA)
const B_POST_L = O('upperarm_r', [6, 4, -8], { name: 'Left hand pushes on the chest' });

// boundary: the elbow is cupped and the collar is held, A's weight starts back; B has the hips back and pulls the elbow home
const A12 = X({ base: [-50, -11], yaw: 5, pel: [-2, 0, 74], pitch: 37, spine: 22, head: -28, hR: ET_A.hR, hL: ET_A.hL,
  eR: [0, -0.8, -0.6], eL: [0.1, 0.8, 0.3] }, { fL: AL, fR: AR });
const B12 = X({ base: [52, 8], yaw: 180, pel: [-3, 0, 75], pitch: 40, spine: 22, head: -28, hL: B_POST_L, hR: ET_B.hR,
  eL: [-0.2, 0.5, -0.8] }, { fL: BL, fR: BR });

export default move({
  id: 'ElbowTie', name: 'Elbow tie', side: 'R', from: 'TIE', to: 'ELBOW_TIE', failTo: 'NEUTRAL', actor: 'A',
  setup: tieStart([
    [0, D(TA, { hL: LET_GO }), D(TB, { hL: LET_GO_B })],     // TA / TB; the hands on the elbows let go at once
    // the collar hand drops outside B's left arm, the left hand goes up for the collar; B pushes on the chest
    [4, DX(TA, { pel: [0, 0, 75], pitch: 37, spine: 23, eR: [0, -0.8, -0.6], eL: [0.2, 0.8, -0.4] }, { hR: [6, -30, 98], hL: [0, 20, 108] }), null],
    [6, null, DX(TB, { pel: [-1, 0, 76], pitch: 38, hL: B_POST_L, eL: [-0.2, 0.5, -0.8] }, { fL: BL, fR: BR })],
    [8, DX(TA, { base: [-49, -9], yaw: 3, pel: [0, 0, 75], pitch: 37, spine: 23, hR: ET_A.hR, hL: ET_A.hL, eR: [0, -0.8, -0.6], eL: [0.1, 0.8, 0.1] }, { fL: AL, fR: AR }), null],
    [9, null, DX(TB, { base: [50, 8], pel: [-2, 0, 76], pitch: 39, hL: B_POST_L, hR: ET_B.hR, eL: [-0.2, 0.5, -0.8] }, { fL: BL, fR: BR })],
    [12, A12, B12],
  ]),
  success: [
    // A sits back and snaps the elbow across and down; the shoulder comes with it
    [16, DX(ET_A, { base: [-52, -13], pel: [-2, 0, 71], pitch: 39 }), null, { ease: 'out' }],
    [18, null, DX(ET_B, { base: [48, 6], yaw: 172, pel: [0, 0, 73], pitch: 44, roll: -5, head: -24 }, { fL: [22, -8, 21], fR: BR, hL: [-16, -6, 94] })],
    [22, DX(ET_A, { pel: [-1, 0, 70], pitch: 40 }), null],
    // B is off line and falling onto the lead foot
    [24, null, DX(ET_B, { base: [44, 4], yaw: 162, pel: [2, 0, 70], pitch: 50, roll: -11, head: -16 }, { fL: [16, -4], fR: [71, 26, 14], hL: [-26, 2, 86] })],
    [30, DX(ET_A, { pel: [0, 0, 72], pitch: 37 }), null],
    [32, null, DX(ET_B, { base: [45, 4], yaw: 164, pel: [0, 0, 72], pitch: 47, roll: -9 }, { fL: [16, -4], fR: [68, 26, 20], hL: [-24, 2, 88] })],
    [38, ET_A, ET_B, { ease: 'out' }],
  ],
  defense: [
    // B rips the elbow back to the ribs and straightens the post arm; A's cup slips down the forearm
    [15, null, X({ base: [54, 9], yaw: 184, pel: [-3, 0, 76], pitch: 36, spine: 20, stw: 8, head: -30, hR: ET_B.hR, eL: [-0.7, 0.4, -0.6], eR: [0.2, -0.5, -0.8] },
      { fL: BL, fR: [80, 24, 20], hL: [34, -22, 98] }), { ease: 'out' }],
    [17, DX(A12, { base: [-47, -10], yaw: 3, pel: [0, 0, 73], pitch: 40, eR: [0.2, -0.6, -0.8] }, { fL: AL, fR: AR, hR: [6, -22, 94] }), null],
    // the collar grip comes off and both step straight back to neutral, one step per foot
    [22, X({ base: [-52, -6], yaw: 2, pel: [0, 0, 72], pitch: 36, spine: 24, head: -30 }, { fL: AL, fR: AR, hR: [-8, -20, 92], hL: [-6, 14, 96] }),
         X({ base: [60, 6], yaw: 182, pel: [0, 0, 74], pitch: 33, spine: 22, head: -32, hL: [40, 16, 92], hR: [42, -14, 94] }, { fL: [42, -10, 21], fR: [84, 17] })],
    [28, DX(NA, { base: [-60, -3], pel: [0, 0, 72], pitch: 33 }, { fL: [-42, 14, 21], fR: AR }), DX(NB, { base: [66, 3], yaw: 181, pel: [0, 0, 72], pitch: 31 }, { fL: [54, -17], fR: [84, 17] })],
    [33, DX(NA, { base: [-66, -1] }, { fL: [-54, 17], fR: [-78, -21, 21] }), DX(NB, { base: [69, 1], yaw: 180 }, { fL: [54, -17], fR: [84, 17] })],
    [38, NA, NB, { ease: 'out' }],
  ],
  marks: { setup: [[8, 'Elbow cupped']], success: [[16, 'Snap across'], [24, 'Off balance']], defense: [[15, 'Elbow back'], [22, 'Circle away']] },
});
